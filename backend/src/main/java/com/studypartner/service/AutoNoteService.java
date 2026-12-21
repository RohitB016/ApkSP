package com.studypartner.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.AiNoteRequest;
import com.studypartner.dto.response.AiNoteResult;
import com.studypartner.dto.response.AutoNoteStatusResponse;
import com.studypartner.entity.ActivityLog;
import com.studypartner.entity.Note;
import com.studypartner.entity.Subject;
import com.studypartner.entity.User;
import com.studypartner.repository.ActivityLogRepository;
import com.studypartner.repository.NoteRepository;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.util.MiniJson;

/**
 * Looks at what the student has been doing on the computer, asks Gemini
 * what they are studying and writes (or extends) an editable note.
 */
@Service
public class AutoNoteService {

    private static final Logger log =
            LoggerFactory.getLogger(AutoNoteService.class);

    private static final String GENERAL_SUBJECT = "General Study";
    private static final String NOTE_PREFIX = "AI Notes: ";
    private static final int MAX_TITLES = 25;
    private static final int MAX_NOTE_CHARS = 7_500_000;
    private static final int ID_BATCH = 500;

    private static final Set<String> IGNORED_APPS = Set.of(
            "explorer.exe", "taskmgr.exe", "searchhost.exe",
            "searchapp.exe", "startmenuexperiencehost.exe",
            "shellexperiencehost.exe", "lockapp.exe",
            "applicationframehost.exe", "textinputhost.exe",
            "systemsettings.exe"
    );

    private static final String HTML_RULES = """
            HTML rules for every "html" value: use only <h2>, <h3>, <p>, \
            <ul>, <ol>, <li>, <strong>, <em>, <code>, <pre>, <blockquote> \
            and <hr>. Never use tables, images, scripts, styles or links. \
            Write accurate, student-friendly study notes.""";

    private static final String AUTO_SYSTEM = """
            You are the study assistant inside StudyPartner. You receive \
            window titles captured from a student's computer while they \
            worked (format: app | title | seconds). Decide whether the \
            student is genuinely studying: lectures, tutorials, courses, \
            textbooks, documentation, papers, practice problems or coding \
            practice. Ignore entertainment, social media, chat, shopping, \
            file explorers, system windows and StudyPartner itself. \
            If they are studying, identify the SPECIFIC topic (for example \
            "TCP congestion control", not "Computer Networks") and write \
            helpful notes about that topic. Do not claim to know what is \
            inside the student's own documents; write general, correct \
            notes about the topic. \
            Respond with JSON only: {"studying": boolean, "subject": \
            string, "topic": string (max 80 chars), "html": string}. \
            "subject" must be exactly one of the student's subjects, or an \
            empty string if none fits. If studying is false return empty \
            strings for the other fields. Notes structure: Overview, Key \
            Concepts, Important Terms, a worked Example, Common Mistakes, \
            and 3 to 5 Quick Revision Questions. Keep it under 600 words. \
            """ + HTML_RULES;

    private static final String TOPIC_SYSTEM = """
            You are the study assistant inside StudyPartner. Write clear, \
            accurate study notes on the topic the student gives you. \
            Respond with JSON only: {"title": string (max 100 chars), \
            "html": string}. Structure: Overview, Key Concepts, Important \
            Terms, a worked Example, Common Mistakes and 3 to 5 Quick \
            Revision Questions. Keep it under 700 words. \
            """ + HTML_RULES;

    private static final String ENHANCE_SYSTEM = """
            You are the study assistant inside StudyPartner. The student \
            gives you their existing note and an instruction. Produce ONLY \
            the new section to append to the note (do not repeat the \
            existing note). Respond with JSON only: {"heading": string \
            (max 60 chars), "html": string}. \
            """ + HTML_RULES;

    private final ActivityLogRepository activityLogRepository;
    private final NoteRepository noteRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final GeminiService geminiService;
    private final LiveActivityService liveActivityService;

    @Value("${autonotes.enabled:true}")
    private boolean enabled;

    @Value("${autonotes.interval-ms:120000}")
    private long intervalMs;

    @Value("${autonotes.min-gap-ms:300000}")
    private long minGapMs;

    @Value("${autonotes.min-seconds:120}")
    private long minSeconds;

    @Value("${autonotes.lookback-hours:12}")
    private long lookbackHours;

    private final Object lock = new Object();
    private final ConcurrentHashMap<Long, Long> lastRunMs =
            new ConcurrentHashMap<>();
    private volatile long pausedUntilMs = 0;
    private volatile long lastSchedulerMs = 0;

    private record LastRun(
            long atMs,
            boolean generated,
            String message,
            Long noteId) {
    }

    private final ConcurrentHashMap<Long, LastRun> lastResults =
            new ConcurrentHashMap<>();

    public AutoNoteService(
            ActivityLogRepository activityLogRepository,
            NoteRepository noteRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository,
            GeminiService geminiService,
            LiveActivityService liveActivityService) {
        this.activityLogRepository = activityLogRepository;
        this.noteRepository = noteRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.geminiService = geminiService;
        this.liveActivityService = liveActivityService;
    }

    public boolean isEnabled() {
        return enabled;
    }

    // ------------------------------------------------------------------
    // Automatic background run
    // ------------------------------------------------------------------

    @Scheduled(
            fixedDelayString = "${autonotes.interval-ms:120000}",
            initialDelayString = "${autonotes.initial-delay-ms:60000}")
    public void scheduledRun() {
        lastSchedulerMs = System.currentTimeMillis();

        if (!enabled) {
            return;
        }

        boolean useAi = geminiService.isConfigured();

        if (useAi && System.currentTimeMillis() < pausedUntilMs) {
            return;
        }

        try {
            Map<Long, List<ActivityLog>> byUser = loadCandidates(null);

            for (Map.Entry<Long, List<ActivityLog>> entry
                    : byUser.entrySet()) {

                Long userId = entry.getKey();
                long last = lastRunMs.getOrDefault(userId, 0L);

                if (System.currentTimeMillis() - last < minGapMs) {
                    continue;
                }

                try {
                    AiNoteResult result = useAi
                            ? processUser(userId, entry.getValue(), false)
                            : writeStudyLog(userId, entry.getValue(), false);

                    if (result.generated()) {
                        log.info("Auto notes: {}", result.message());
                    }
                } catch (GeminiService.GeminiException exception) {
                    log.warn("Auto notes skipped: {}",
                            exception.getMessage());

                    if (exception.getKind()
                            == GeminiService.Kind.RATE_LIMIT) {
                        pausedUntilMs =
                                System.currentTimeMillis() + 300_000;
                        return;
                    }
                }
            }
        } catch (RuntimeException exception) {
            log.warn("Auto notes run failed", exception);
        }
    }

    // ------------------------------------------------------------------
    // Manual: "analyse what I studied now"
    // ------------------------------------------------------------------

    public AiNoteResult generateForUser(String email) {
        User user = findUser(email);

        Map<Long, List<ActivityLog>> byUser = loadCandidates(user.getId());
        List<ActivityLog> activities = byUser.get(user.getId());

        if (activities == null || activities.isEmpty()) {
            return AiNoteResult.none(
                    "No new activity to analyse yet. Keep the tracker "
                    + "running while you study, then try again.");
        }

        return geminiService.isConfigured()
                ? processUser(user.getId(), activities, true)
                : writeStudyLog(user.getId(), activities, true);
    }

    // ------------------------------------------------------------------
    // Manual: notes on a typed topic
    // ------------------------------------------------------------------

    public AiNoteResult generateFromTopic(
            String email, AiNoteRequest request) {

        User user = findUser(email);

        Subject subject = request.getSubjectId() != null
                ? subjectRepository
                        .findByIdAndUser_Id(
                                request.getSubjectId(), user.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Subject not found"))
                : generalSubject(user);

        String prompt = "Topic: " + request.getTopic().trim() + "\n"
                + "Subject: " + subject.getName() + "\n"
                + (request.getDetails() == null
                        || request.getDetails().isBlank()
                        ? ""
                        : "Extra instructions: "
                                + request.getDetails().trim() + "\n");

        Object json = parseModelJson(
                geminiService.generateJson(TOPIC_SYSTEM, prompt));

        String html = sanitizeHtml(
                MiniJson.asString(MiniJson.path(json, "html")));

        if (html.isBlank()) {
            return AiNoteResult.none(
                    "Gemini did not return any notes. Please try again.");
        }

        String title = cut(NOTE_PREFIX + firstNonBlank(
                MiniJson.asString(MiniJson.path(json, "title")),
                request.getTopic()), 200);

        Note note = new Note();
        note.setTitle(title);
        note.setContent(html);
        note.setUser(user);
        note.setSubject(subject);
        note.setAiGenerated(true);

        Note saved = noteRepository.save(note);

        return new AiNoteResult(
                true,
                "Notes created: " + saved.getTitle(),
                saved.getId(),
                saved.getTitle(),
                subject.getId(),
                subject.getName(),
                request.getTopic().trim()
        );
    }

    // ------------------------------------------------------------------
    // Manual: extend an existing note
    // ------------------------------------------------------------------

    public AiNoteResult enhanceNote(
            String email, Long noteId, String instruction) {

        User user = findUser(email);

        Note note = noteRepository
                .findByIdAndUser_Id(noteId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Note not found"));

        String prompt = "Instruction: " + instruction.trim() + "\n\n"
                + "Existing note titled \"" + note.getTitle() + "\":\n"
                + plainText(note.getContent(), 15000);

        Object json = parseModelJson(
                geminiService.generateJson(ENHANCE_SYSTEM, prompt));

        String html = sanitizeHtml(
                MiniJson.asString(MiniJson.path(json, "html")));

        if (html.isBlank()) {
            return AiNoteResult.none(
                    "Gemini did not return anything to add. Try again.");
        }

        String heading = cut(firstNonBlank(
                MiniJson.asString(MiniJson.path(json, "heading")),
                "AI addition"), 60);

        String existing = asHtml(note.getContent());

        String merged = existing + "<hr><h2>" + escapeHtml(heading)
                + "</h2>" + html;

        if (merged.length() > MAX_NOTE_CHARS) {
            return AiNoteResult.none(
                    "This note is too large to extend further.");
        }

        noteRepository.updateContent(
                note.getId(), merged, LocalDateTime.now());

        return new AiNoteResult(
                true,
                "Added \"" + heading + "\" to your note.",
                note.getId(),
                note.getTitle(),
                null,
                null,
                null
        );
    }

    // ------------------------------------------------------------------
    // Core: analyse recent activity
    // ------------------------------------------------------------------

    private Map<Long, List<ActivityLog>> loadCandidates(Long onlyUserId) {
        OffsetDateTime since =
                OffsetDateTime.now().minusHours(lookbackHours);

        List<ActivityLog> all = activityLogRepository
                .findByNotesProcessedIsNullAndStartedAtAfterAndCategoryNotOrderByStartedAtAsc(
                        since, "Distraction");

        Map<Long, List<ActivityLog>> byUser = new LinkedHashMap<>();
        List<Long> ignoredIds = new ArrayList<>();

        for (ActivityLog activity : all) {
            Long userId = activity.getUser().getId();

            if (onlyUserId != null && !onlyUserId.equals(userId)) {
                continue;
            }

            if (isIgnored(activity)) {
                ignoredIds.add(activity.getId());
                continue;
            }

            byUser.computeIfAbsent(userId, key -> new ArrayList<>())
                    .add(activity);
        }

        markProcessed(ignoredIds);

        return byUser;
    }

    private AiNoteResult processUser(
            Long userId, List<ActivityLog> activities, boolean force) {

        synchronized (lock) {
            long totalSeconds = 0;
            Map<String, Long> seconds = new HashMap<>();
            Map<String, Integer> votes = new HashMap<>();
            List<Long> ids = new ArrayList<>();

            for (ActivityLog activity : activities) {
                long duration = activity.getDurationSeconds() == null
                        ? 0
                        : activity.getDurationSeconds();

                totalSeconds += duration;
                ids.add(activity.getId());

                seconds.merge(
                        activity.getAppName() + " | "
                                + activity.getWindowTitle(),
                        duration,
                        Long::sum);

                Subject subject = activity.getSubject() != null
                        ? activity.getSubject()
                        : activity.getSuggestedSubject();

                if (subject != null) {
                    votes.merge(subject.getName(), 1, Integer::sum);
                }
            }

            if (!force && totalSeconds < minSeconds) {
                return AiNoteResult.none("Not enough activity yet.");
            }

            User user = userRepository.findById(userId).orElse(null);

            if (user == null) {
                return AiNoteResult.none("User not found.");
            }

            List<Subject> subjects = subjectRepository
                    .findAllByUser_IdOrderByCreatedAtDesc(userId);

            lastRunMs.put(userId, System.currentTimeMillis());

            String prompt = buildPrompt(
                    userId, subjects, seconds, totalSeconds);

            Object json;

            try {
                json = parseModelJson(
                        geminiService.generateJson(AUTO_SYSTEM, prompt));
            } catch (ResponseStatusException exception) {
                markProcessed(ids);
                return remember(userId, AiNoteResult.none(
                        "Gemini's answer could not be read. "
                        + "It will try again with new activity."));
            } catch (GeminiService.GeminiException exception) {
                if (exception.getKind()
                        == GeminiService.Kind.BAD_RESPONSE) {
                    // Blocked or empty answer: do not retry the same batch.
                    markProcessed(ids);
                    return remember(userId,
                            AiNoteResult.none(exception.getMessage()));
                }

                throw exception;
            }

            // The model answered, so these records are done either way.
            markProcessed(ids);

            boolean studying = MiniJson.asBoolean(
                    MiniJson.path(json, "studying"));

            String topic = cut(firstNonBlank(
                    MiniJson.asString(MiniJson.path(json, "topic")), ""),
                    80);

            String html = sanitizeHtml(
                    MiniJson.asString(MiniJson.path(json, "html")));

            if (!studying || topic.isBlank() || html.isBlank()) {
                return remember(userId, AiNoteResult.none(
                        "Checked your recent windows: no study activity "
                        + "was detected (entertainment or system windows "
                        + "are ignored)."));
            }

            Subject subject = resolveSubject(
                    user,
                    subjects,
                    MiniJson.asString(MiniJson.path(json, "subject")),
                    votes
            );

            AiNoteResult result =
                    saveOrAppend(user, subject, topic, html);

            liveActivityService.setTopic(
                    userId, topic, subject.getName());

            return remember(userId, result);
        }
    }

    private String buildPrompt(
            Long userId,
            List<Subject> subjects,
            Map<String, Long> seconds,
            long totalSeconds) {

        StringBuilder prompt = new StringBuilder();

        prompt.append("Student's subjects: ");

        if (subjects.isEmpty()) {
            prompt.append("(none yet)");
        } else {
            for (int index = 0; index < subjects.size(); index++) {
                if (index > 0) {
                    prompt.append(", ");
                }
                prompt.append(subjects.get(index).getName());
            }
        }

        List<String> recentTopics = recentAiTopics(userId);

        if (!recentTopics.isEmpty()) {
            prompt.append("\nTopics already noted recently: ");
            prompt.append(String.join("; ", recentTopics));
            prompt.append("\nIf the student is continuing one of these, ")
                    .append("return that exact topic text and write only ")
                    .append("NEW details rather than repeating basics.");
        }

        prompt.append("\nTracked time in this batch: ")
                .append(totalSeconds / 60)
                .append(" minutes.\nWindow titles:\n");

        List<Map.Entry<String, Long>> sorted =
                new ArrayList<>(seconds.entrySet());
        sorted.sort((a, b) -> Long.compare(b.getValue(), a.getValue()));

        int count = 0;

        for (Map.Entry<String, Long> entry : sorted) {
            if (count++ >= MAX_TITLES) {
                break;
            }

            prompt.append("- ")
                    .append(cut(entry.getKey(), 220))
                    .append(" | ")
                    .append(entry.getValue())
                    .append("s\n");
        }

        return prompt.toString();
    }

    private List<String> recentAiTopics(Long userId) {
        List<String> topics = new ArrayList<>();

        for (Note note : noteRepository
                .findAllByUser_IdOrderByUpdatedAtDesc(userId)) {

            if (!Boolean.TRUE.equals(note.getAiGenerated())) {
                continue;
            }

            String title = note.getTitle();

            if (title != null && title.startsWith(NOTE_PREFIX)) {
                topics.add(title.substring(NOTE_PREFIX.length()));
            }

            if (topics.size() >= 12) {
                break;
            }
        }

        return topics;
    }

    private AiNoteResult saveOrAppend(
            User user, Subject subject, String topic, String html) {

        String title = cut(NOTE_PREFIX + topic, 200);
        String stamp = LocalDateTime.now().format(
                DateTimeFormatter.ofPattern(
                        "d MMM yyyy, HH:mm", Locale.ENGLISH));

        Optional<Note> existing = noteRepository
                .findFirstByUser_IdAndSubject_IdAndTitleAndAiGeneratedTrue(
                        user.getId(), subject.getId(), title);

        if (existing.isPresent()) {
            Note note = existing.get();

            String current = asHtml(note.getContent());

            String merged = current + "<hr><p><em>Updated " + stamp
                    + "</em></p>" + html;

            if (merged.length() <= MAX_NOTE_CHARS) {
                noteRepository.updateContent(
                        note.getId(), merged, LocalDateTime.now());
            }

            return new AiNoteResult(
                    true,
                    "Updated your notes on \"" + topic + "\"",
                    note.getId(),
                    note.getTitle(),
                    subject.getId(),
                    subject.getName(),
                    topic
            );
        }

        Note note = new Note();
        note.setTitle(title);
        note.setContent(html);
        note.setUser(user);
        note.setSubject(subject);
        note.setAiGenerated(true);

        Note saved = noteRepository.save(note);

        return new AiNoteResult(
                true,
                "Created notes on \"" + topic + "\"",
                saved.getId(),
                saved.getTitle(),
                subject.getId(),
                subject.getName(),
                topic
        );
    }

    // ------------------------------------------------------------------
    // No Gemini key: keep a readable "Study Log" note instead
    // ------------------------------------------------------------------

    private AiNoteResult writeStudyLog(
            Long userId, List<ActivityLog> activities, boolean force) {

        synchronized (lock) {
            long totalSeconds = 0;
            Map<String, Long> seconds = new HashMap<>();
            List<Long> ids = new ArrayList<>();
            OffsetDateTime first = null;
            OffsetDateTime last = null;

            for (ActivityLog activity : activities) {
                long duration = activity.getDurationSeconds() == null
                        ? 0
                        : activity.getDurationSeconds();

                totalSeconds += duration;
                ids.add(activity.getId());

                seconds.merge(
                        activity.getAppName() + "\u0001"
                                + activity.getWindowTitle(),
                        duration,
                        Long::sum);

                if (first == null
                        || activity.getStartedAt().isBefore(first)) {
                    first = activity.getStartedAt();
                }

                if (last == null
                        || activity.getEndedAt().isAfter(last)) {
                    last = activity.getEndedAt();
                }
            }

            if (!force && totalSeconds < minSeconds) {
                return AiNoteResult.none("Not enough activity yet.");
            }

            User user = userRepository.findById(userId).orElse(null);

            if (user == null) {
                return AiNoteResult.none("User not found.");
            }

            lastRunMs.put(userId, System.currentTimeMillis());

            DateTimeFormatter clock = DateTimeFormatter.ofPattern("HH:mm");

            StringBuilder html = new StringBuilder();
            html.append("<h3>")
                    .append(first.format(clock))
                    .append(" – ")
                    .append(last.format(clock))
                    .append(" · ")
                    .append(Math.max(1, totalSeconds / 60))
                    .append(" min tracked</h3><ul>");

            List<Map.Entry<String, Long>> sorted =
                    new ArrayList<>(seconds.entrySet());
            sorted.sort((a, b) -> Long.compare(b.getValue(), a.getValue()));

            int count = 0;

            for (Map.Entry<String, Long> entry : sorted) {
                if (count++ >= 15 || entry.getValue() < 10) {
                    break;
                }

                String[] parts = entry.getKey().split("\u0001", 2);
                long minutes = entry.getValue() / 60;

                html.append("<li><p><strong>")
                        .append(escapeHtml(cut(parts[0], 60)))
                        .append("</strong> — ")
                        .append(escapeHtml(cut(
                                parts.length > 1 ? parts[1] : "", 140)))
                        .append(" <em>(")
                        .append(minutes > 0
                                ? minutes + " min"
                                : entry.getValue() + " s")
                        .append(")</em></p></li>");
            }

            html.append("</ul>");

            Subject subject = generalSubject(user);

            String title = "Study Log: " + LocalDate.now().format(
                    DateTimeFormatter.ofPattern(
                            "d MMM yyyy", Locale.ENGLISH));

            Optional<Note> existing = noteRepository
                    .findFirstByUser_IdAndSubject_IdAndTitle(
                            userId, subject.getId(), title);

            Long noteId;

            if (existing.isPresent()) {
                Note note = existing.get();
                String merged = asHtml(note.getContent()) + html;

                if (merged.length() <= MAX_NOTE_CHARS) {
                    noteRepository.updateContent(
                            note.getId(), merged, LocalDateTime.now());
                }

                noteId = note.getId();
            } else {
                Note note = new Note();
                note.setTitle(title);
                note.setContent(html.toString());
                note.setUser(user);
                note.setSubject(subject);
                note.setAiGenerated(false);

                noteId = noteRepository.save(note).getId();
            }

            markProcessed(ids);

            return remember(userId, new AiNoteResult(
                    true,
                    "Study Log updated (add a free Gemini key to get "
                            + "AI-written notes on what you study).",
                    noteId,
                    title,
                    subject.getId(),
                    subject.getName(),
                    null
            ));
        }
    }

    // ------------------------------------------------------------------
    // Status for the dashboard
    // ------------------------------------------------------------------

    public AutoNoteStatusResponse status(String email) {
        User user = findUser(email);

        List<ActivityLog> pending = activityLogRepository
                .findByNotesProcessedIsNullAndStartedAtAfterAndCategoryNotOrderByStartedAtAsc(
                        OffsetDateTime.now().minusHours(lookbackHours),
                        "Distraction");

        long seconds = 0;
        long records = 0;

        for (ActivityLog activity : pending) {
            if (!user.getId().equals(activity.getUser().getId())
                    || isIgnored(activity)) {
                continue;
            }

            records++;
            seconds += activity.getDurationSeconds() == null
                    ? 0
                    : activity.getDurationSeconds();
        }

        LastRun last = lastResults.get(user.getId());
        boolean ai = geminiService.isConfigured();

        long now = System.currentTimeMillis();
        long next = lastSchedulerMs == 0
                ? now + intervalMs
                : lastSchedulerMs + intervalMs;

        return new AutoNoteStatusResponse(
                ai,
                geminiService.getModel(),
                enabled,
                !enabled ? "OFF" : ai ? "AI" : "LOG",
                seconds,
                records,
                minSeconds,
                last == null ? 0 : last.atMs(),
                last != null && last.generated(),
                last == null ? "" : last.message(),
                last == null ? null : last.noteId(),
                next,
                now
        );
    }

    private AiNoteResult remember(Long userId, AiNoteResult result) {
        lastResults.put(userId, new LastRun(
                System.currentTimeMillis(),
                result.generated(),
                result.message(),
                result.noteId()));

        return result;
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private Subject resolveSubject(
            User user,
            List<Subject> subjects,
            String suggested,
            Map<String, Integer> votes) {

        if (suggested != null && !suggested.isBlank()) {
            for (Subject subject : subjects) {
                if (subject.getName().equalsIgnoreCase(suggested.trim())) {
                    return subject;
                }
            }
        }

        String bestName = null;
        int bestVotes = 0;

        for (Map.Entry<String, Integer> entry : votes.entrySet()) {
            if (entry.getValue() > bestVotes) {
                bestVotes = entry.getValue();
                bestName = entry.getKey();
            }
        }

        if (bestName != null) {
            for (Subject subject : subjects) {
                if (subject.getName().equalsIgnoreCase(bestName)) {
                    return subject;
                }
            }
        }

        return generalSubject(user);
    }

    private Subject generalSubject(User user) {
        for (Subject subject : subjectRepository
                .findAllByUser_IdOrderByCreatedAtDesc(user.getId())) {

            if (subject.getName().equalsIgnoreCase(GENERAL_SUBJECT)) {
                return subject;
            }
        }

        Subject created = new Subject();
        created.setName(GENERAL_SUBJECT);
        created.setDescription(
                "Created automatically for AI-generated notes");
        created.setUser(user);

        return subjectRepository.save(created);
    }

    private void markProcessed(List<Long> ids) {
        for (int from = 0; from < ids.size(); from += ID_BATCH) {
            int to = Math.min(from + ID_BATCH, ids.size());
            activityLogRepository.markNotesProcessed(
                    new ArrayList<>(ids.subList(from, to)));
        }
    }

    private boolean isIgnored(ActivityLog activity) {
        String app = activity.getAppName();

        if (app != null
                && IGNORED_APPS.contains(app.toLowerCase(Locale.ROOT))) {
            return true;
        }

        String title = activity.getWindowTitle() == null
                ? ""
                : activity.getWindowTitle().toLowerCase(Locale.ROOT);

        return title.contains("studypartner")
                || title.contains("localhost:5173");
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
    }

    private Object parseModelJson(String raw) {
        try {
            return MiniJson.parseLenient(raw);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Gemini returned an answer that could not be read");
        }
    }

    private static final java.util.regex.Pattern HTML_START =
            java.util.regex.Pattern.compile(
                    "^\\s*<(p|h[1-6]|ul|ol|pre|blockquote|hr|div|img)[\\s>/]",
                    java.util.regex.Pattern.CASE_INSENSITIVE);

    /** Older notes are plain text; turn them into paragraphs first. */
    static String asHtml(String content) {
        if (content == null || content.isBlank()) {
            return "";
        }

        if (HTML_START.matcher(content).find()) {
            return content;
        }

        StringBuilder out = new StringBuilder();

        for (String block : content.split("\\n{2,}")) {
            out.append("<p>")
                    .append(escapeHtml(block).replace("\n", "<br>"))
                    .append("</p>");
        }

        return out.toString();
    }

    static String plainText(String html, int max) {
        if (html == null) {
            return "";
        }

        String text = html
                .replaceAll("(?is)<img[^>]*>", " [image] ")
                .replaceAll("(?is)<[^>]+>", " ")
                .replaceAll("\\s+", " ")
                .trim();

        return cut(text, max);
    }

    static String sanitizeHtml(String html) {
        if (html == null) {
            return "";
        }

        return html
                .replaceAll("(?is)<(script|style|iframe|object|embed)"
                        + "[^>]*>.*?</\\1>", "")
                .replaceAll("(?is)<(script|style|iframe|object|embed)"
                        + "[^>]*/?>", "")
                .replaceAll("(?i)\\son\\w+\\s*=\\s*(\"[^\"]*\"|'[^']*'"
                        + "|[^\\s>]+)", "")
                .replaceAll("(?i)javascript:", "")
                .trim();
    }

    private static String escapeHtml(String text) {
        return text
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");
    }

    private static String firstNonBlank(String first, String fallback) {
        return first != null && !first.isBlank()
                ? first.trim()
                : fallback;
    }

    private static String cut(String text, int max) {
        if (text == null) {
            return "";
        }

        return text.length() > max ? text.substring(0, max) : text;
    }
}
