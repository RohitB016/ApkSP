package com.studypartner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AiNoteRequest {

    @NotBlank(message = "Topic is required")
    @Size(max = 200, message = "Topic cannot exceed 200 characters")
    private String topic;

    private Long subjectId;

    @Size(max = 1000, message = "Details cannot exceed 1000 characters")
    private String details;

    public String getTopic() {
        return topic;
    }

    public void setTopic(String topic) {
        this.topic = topic;
    }

    public Long getSubjectId() {
        return subjectId;
    }

    public void setSubjectId(Long subjectId) {
        this.subjectId = subjectId;
    }

    public String getDetails() {
        return details;
    }

    public void setDetails(String details) {
        this.details = details;
    }
}
