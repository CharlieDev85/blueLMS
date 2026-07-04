package com.blueacademy.lms.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record CreateAssignmentRequest(
        @NotNull Long classId,
        @NotNull Long lessonId,
        LocalDate dueDate
) {
}
