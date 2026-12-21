package com.studypartner.util;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tiny dependency-free JSON reader/writer helpers.
 * parse() returns Map, List, String, Long, Double, Boolean or null.
 */
public final class MiniJson {

    private final String text;
    private int pos;

    private MiniJson(String text) {
        this.text = text;
    }

    public static Object parse(String json) {
        if (json == null) {
            throw new IllegalArgumentException("JSON is empty");
        }

        MiniJson parser = new MiniJson(json);
        parser.skipWhitespace();
        Object value = parser.readValue();
        parser.skipWhitespace();

        if (parser.pos != json.length()) {
            throw new IllegalArgumentException(
                    "Unexpected data after JSON at " + parser.pos);
        }

        return value;
    }

    /** Parses model output that may be wrapped in markdown fences or prose. */
    public static Object parseLenient(String raw) {
        if (raw == null) {
            throw new IllegalArgumentException("JSON is empty");
        }

        String candidate = raw.trim();
        int first = candidate.indexOf('{');
        int last = candidate.lastIndexOf('}');

        if (first >= 0 && last > first) {
            candidate = candidate.substring(first, last + 1);
        }

        return parse(candidate);
    }

    public static String quote(String value) {
        StringBuilder out = new StringBuilder("\"");

        for (int index = 0; index < value.length(); index++) {
            char c = value.charAt(index);

            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                case '\b' -> out.append("\\b");
                case '\f' -> out.append("\\f");
                default -> {
                    if (c < 0x20) {
                        out.append(String.format("\\u%04x", (int) c));
                    } else {
                        out.append(c);
                    }
                }
            }
        }

        return out.append('"').toString();
    }

    /** Walks Map keys (String) and List indexes (Integer); null if absent. */
    public static Object path(Object node, Object... keys) {
        Object current = node;

        for (Object key : keys) {
            if (current instanceof Map<?, ?> map && key instanceof String name) {
                current = map.get(name);
            } else if (current instanceof List<?> list
                    && key instanceof Integer number) {
                current = number >= 0 && number < list.size()
                        ? list.get(number)
                        : null;
            } else {
                return null;
            }

            if (current == null) {
                return null;
            }
        }

        return current;
    }

    public static String asString(Object value) {
        return value instanceof String text ? text : null;
    }

    public static boolean asBoolean(Object value) {
        return value instanceof Boolean flag && flag;
    }

    private Object readValue() {
        if (pos >= text.length()) {
            throw new IllegalArgumentException("Unexpected end of JSON");
        }

        char c = text.charAt(pos);

        if (c == '{') {
            return readObject();
        }
        if (c == '[') {
            return readArray();
        }
        if (c == '"') {
            return readString();
        }
        if (text.startsWith("true", pos)) {
            pos += 4;
            return Boolean.TRUE;
        }
        if (text.startsWith("false", pos)) {
            pos += 5;
            return Boolean.FALSE;
        }
        if (text.startsWith("null", pos)) {
            pos += 4;
            return null;
        }

        return readNumber();
    }

    private Map<String, Object> readObject() {
        Map<String, Object> map = new LinkedHashMap<>();
        pos++;
        skipWhitespace();

        if (peek() == '}') {
            pos++;
            return map;
        }

        while (true) {
            skipWhitespace();

            if (peek() != '"') {
                throw new IllegalArgumentException(
                        "Expected string key at " + pos);
            }

            String key = readString();
            skipWhitespace();
            expect(':');
            skipWhitespace();
            map.put(key, readValue());
            skipWhitespace();

            char next = peek();
            pos++;

            if (next == '}') {
                return map;
            }
            if (next != ',') {
                throw new IllegalArgumentException(
                        "Expected , or } at " + (pos - 1));
            }
        }
    }

    private List<Object> readArray() {
        List<Object> list = new ArrayList<>();
        pos++;
        skipWhitespace();

        if (peek() == ']') {
            pos++;
            return list;
        }

        while (true) {
            skipWhitespace();
            list.add(readValue());
            skipWhitespace();

            char next = peek();
            pos++;

            if (next == ']') {
                return list;
            }
            if (next != ',') {
                throw new IllegalArgumentException(
                        "Expected , or ] at " + (pos - 1));
            }
        }
    }

    private String readString() {
        StringBuilder out = new StringBuilder();
        pos++;

        while (pos < text.length()) {
            char c = text.charAt(pos++);

            if (c == '"') {
                return out.toString();
            }

            if (c != '\\') {
                out.append(c);
                continue;
            }

            if (pos >= text.length()) {
                break;
            }

            char escape = text.charAt(pos++);

            switch (escape) {
                case '"' -> out.append('"');
                case '\\' -> out.append('\\');
                case '/' -> out.append('/');
                case 'b' -> out.append('\b');
                case 'f' -> out.append('\f');
                case 'n' -> out.append('\n');
                case 'r' -> out.append('\r');
                case 't' -> out.append('\t');
                case 'u' -> {
                    if (pos + 4 > text.length()) {
                        throw new IllegalArgumentException(
                                "Bad unicode escape at " + pos);
                    }
                    out.append((char) Integer.parseInt(
                            text.substring(pos, pos + 4), 16));
                    pos += 4;
                }
                default -> throw new IllegalArgumentException(
                        "Bad escape at " + (pos - 1));
            }
        }

        throw new IllegalArgumentException("Unterminated string");
    }

    private Object readNumber() {
        int start = pos;

        while (pos < text.length()
                && "+-0123456789.eE".indexOf(text.charAt(pos)) >= 0) {
            pos++;
        }

        if (start == pos) {
            throw new IllegalArgumentException(
                    "Unexpected character at " + pos);
        }

        String number = text.substring(start, pos);

        if (number.contains(".") || number.contains("e")
                || number.contains("E")) {
            return Double.valueOf(number);
        }

        return Long.valueOf(number);
    }

    private char peek() {
        if (pos >= text.length()) {
            throw new IllegalArgumentException("Unexpected end of JSON");
        }
        return text.charAt(pos);
    }

    private void expect(char expected) {
        if (peek() != expected) {
            throw new IllegalArgumentException(
                    "Expected " + expected + " at " + pos);
        }
        pos++;
    }

    private void skipWhitespace() {
        while (pos < text.length()
                && Character.isWhitespace(text.charAt(pos))) {
            pos++;
        }
    }
}
