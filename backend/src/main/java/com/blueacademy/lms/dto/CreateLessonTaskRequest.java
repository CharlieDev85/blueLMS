package com.blueacademy.lms.dto;

import com.blueacademy.lms.model.TaskType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateLessonTaskRequest(
        @NotNull Long lessonId,
        @NotBlank String title,
        @NotNull TaskType type,
        @NotBlank String contentJson
) {
}
