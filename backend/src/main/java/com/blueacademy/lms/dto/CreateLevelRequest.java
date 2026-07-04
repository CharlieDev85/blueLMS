package com.blueacademy.lms.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateLevelRequest(@NotBlank String name, Integer displayOrder) {
}
