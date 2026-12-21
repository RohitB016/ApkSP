
package com.studypartner.dto.response;

import java.time.LocalDateTime;

public class NoteResponse {

    private Long id;
    private Long subjectId;
    private String subjectName;
    private String title;
    private String content;
    private boolean aiGenerated;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public NoteResponse(
            Long id,
            Long subjectId,
            String subjectName,
            String title,
            String content,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            boolean aiGenerated) {

        this.id = id;
        this.subjectId = subjectId;
        this.subjectName = subjectName;
        this.title = title;
        this.content = content;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.aiGenerated = aiGenerated;
    }

    public Long getId() {
        return id;
    }

    public Long getSubjectId() {
        return subjectId;
    }

    public String getSubjectName() {
        return subjectName;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public boolean isAiGenerated() {
        return aiGenerated;
    }
}
