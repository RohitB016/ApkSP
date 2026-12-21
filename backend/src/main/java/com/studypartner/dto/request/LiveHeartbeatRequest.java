package com.studypartner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LiveHeartbeatRequest {

    @NotBlank
    @Size(max = 20)
    private String state;

    @Size(max = 150)
    private String appName;

    @Size(max = 1000)
    private String windowTitle;

    private Long processId;

    @Size(max = 20)
    private String category;

    private Long suggestedSubjectId;

    @Size(max = 100)
    private String suggestedSubjectName;

    @Size(max = 40)
    private String segmentStartedAt;

    public LiveHeartbeatRequest() {
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getAppName() {
        return appName;
    }

    public void setAppName(String appName) {
        this.appName = appName;
    }

    public String getWindowTitle() {
        return windowTitle;
    }

    public void setWindowTitle(String windowTitle) {
        this.windowTitle = windowTitle;
    }

    public Long getProcessId() {
        return processId;
    }

    public void setProcessId(Long processId) {
        this.processId = processId;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Long getSuggestedSubjectId() {
        return suggestedSubjectId;
    }

    public void setSuggestedSubjectId(Long suggestedSubjectId) {
        this.suggestedSubjectId = suggestedSubjectId;
    }

    public String getSuggestedSubjectName() {
        return suggestedSubjectName;
    }

    public void setSuggestedSubjectName(String suggestedSubjectName) {
        this.suggestedSubjectName = suggestedSubjectName;
    }

    public String getSegmentStartedAt() {
        return segmentStartedAt;
    }

    public void setSegmentStartedAt(String segmentStartedAt) {
        this.segmentStartedAt = segmentStartedAt;
    }
}
