package com.blueacademy.lms.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateClassRequest(
        @NotBlank String name,
        String schedule,
        String teacherName,
        @NotNull Long levelId
) {
}
