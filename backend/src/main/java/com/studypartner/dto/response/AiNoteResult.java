package com.studypartner.dto.response;

public record AiNoteResult(
        boolean generated,
        String message,
        Long noteId,
        String title,
        Long subjectId,
        String subjectName,
        String topic
) {

    public static AiNoteResult none(String message) {
        return new AiNoteResult(false, message, null, null, null, null, null);
    }
}
