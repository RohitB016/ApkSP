package com.studypartner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AiEnhanceRequest {

    @NotBlank(message = "Instruction is required")
    @Size(max = 500, message = "Instruction cannot exceed 500 characters")
    private String instruction;

    public String getInstruction() {
        return instruction;
    }

    public void setInstruction(String instruction) {
        this.instruction = instruction;
    }
}
