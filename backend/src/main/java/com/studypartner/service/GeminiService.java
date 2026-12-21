package com.studypartner.service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.studypartner.util.MiniJson;

/**
 * Thin client for the Gemini API (free tier works).
 * The key is read from the GEMINI_API_KEY environment variable.
 */
@Service
public class GeminiService {

    private static final Logger log =
            LoggerFactory.getLogger(GeminiService.class);

    // Used automatically if the configured model is retired (HTTP 404).
    private static final List<String> FALLBACK_MODELS = List.of(
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.8-flash"
    );

    public enum Kind { NOT_CONFIGURED, RATE_LIMIT, BAD_RESPONSE, FAILED }

    public static class GeminiException extends RuntimeException {

        private static final long serialVersionUID = 1L;

        private final Kind kind;

        public GeminiException(Kind kind, String message) {
            super(message);
            this.kind = kind;
        }

        public Kind getKind() {
            return kind;
        }
    }

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${gemini.base-url:https://generativelanguage.googleapis.com/v1beta/models/}")
    private String baseUrl;

    @Value("${gemini.api-key:}")
    private String apiKey;

    @Value("${gemini.model:gemini-3.5-flash-lite}")
    private String configuredModel;

    private volatile String workingModel;

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public String getModel() {
        return workingModel != null ? workingModel : configuredModel;
    }

    /**
     * Sends one prompt and returns the model's JSON text output.
     */
    public String generateJson(String systemInstruction, String userPrompt) {
        if (!isConfigured()) {
            throw new GeminiException(Kind.NOT_CONFIGURED,
                    "Gemini API key is not set. Get a free key at "
                    + "https://aistudio.google.com/apikey and set "
                    + "GEMINI_API_KEY, then restart the backend.");
        }

        String body = "{\"systemInstruction\":{\"parts\":[{\"text\":"
                + MiniJson.quote(systemInstruction) + "}]},"
                + "\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":"
                + MiniJson.quote(userPrompt) + "}]}],"
                + "\"generationConfig\":"
                + "{\"responseMimeType\":\"application/json\"}}";

        List<String> models = new ArrayList<>();
        models.add(getModel());

        for (String fallback : FALLBACK_MODELS) {
            if (!models.contains(fallback)) {
                models.add(fallback);
            }
        }

        GeminiException lastNotFound = null;

        for (String model : models) {
            try {
                String text = callModel(model, body);
                workingModel = model;
                return text;
            } catch (ModelNotFound notFound) {
                log.warn("Gemini model {} is unavailable, trying next",
                        model);
                lastNotFound = new GeminiException(Kind.FAILED,
                        "No available Gemini model. Set GEMINI_MODEL to a "
                        + "current model such as gemini-3.5-flash-lite.");
            }
        }

        throw lastNotFound;
    }

    private static class ModelNotFound extends Exception {
        private static final long serialVersionUID = 1L;
    }

    private String callModel(String model, String body)
            throws ModelNotFound {

        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(baseUrl + model + ":generateContent"))
                .timeout(Duration.ofSeconds(90))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey.trim())
                .POST(HttpRequest.BodyPublishers.ofString(
                        body, StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> response;

        try {
            response = http.send(request,
                    HttpResponse.BodyHandlers.ofString(
                            StandardCharsets.UTF_8));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new GeminiException(Kind.FAILED,
                    "Gemini request was interrupted");
        } catch (IOException exception) {
            throw new GeminiException(Kind.FAILED,
                    "Could not reach Gemini: " + exception.getMessage());
        }

        int status = response.statusCode();

        if (status == 404) {
            throw new ModelNotFound();
        }

        if (status == 429) {
            throw new GeminiException(Kind.RATE_LIMIT,
                    "Gemini free-tier limit reached. "
                    + "Please wait a minute and try again.");
        }

        if (status < 200 || status >= 300) {
            throw new GeminiException(Kind.FAILED,
                    "Gemini returned HTTP " + status + ": "
                    + errorMessage(response.body()));
        }

        return extractText(response.body());
    }

    private String extractText(String responseBody) {
        Object root;

        try {
            root = MiniJson.parse(responseBody);
        } catch (IllegalArgumentException exception) {
            throw new GeminiException(Kind.BAD_RESPONSE,
                    "Gemini returned an unreadable response");
        }

        Object parts = MiniJson.path(
                root, "candidates", 0, "content", "parts");

        if (!(parts instanceof List<?> list) || list.isEmpty()) {
            Object block = MiniJson.path(
                    root, "promptFeedback", "blockReason");

            throw new GeminiException(Kind.BAD_RESPONSE,
                    block != null
                            ? "Gemini blocked this request: " + block
                            : "Gemini returned no content");
        }

        StringBuilder text = new StringBuilder();

        for (Object part : list) {
            if (MiniJson.asBoolean(MiniJson.path(part, "thought"))) {
                continue;
            }

            String piece = MiniJson.asString(MiniJson.path(part, "text"));

            if (piece != null) {
                text.append(piece);
            }
        }

        if (text.isEmpty()) {
            throw new GeminiException(Kind.BAD_RESPONSE,
                    "Gemini returned empty text");
        }

        return text.toString();
    }

    private String errorMessage(String body) {
        try {
            String message = MiniJson.asString(MiniJson.path(
                    MiniJson.parse(body), "error", "message"));

            if (message != null) {
                return message;
            }
        } catch (IllegalArgumentException ignored) {
            // fall through to raw body
        }

        return body == null ? "" : body.substring(
                0, Math.min(body.length(), 200));
    }
}
