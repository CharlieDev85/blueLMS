package com.blueacademy.lms.controller;

import com.blueacademy.lms.dto.CreateAssignmentRequest;
import com.blueacademy.lms.model.AppClass;
import com.blueacademy.lms.model.Assignment;
import com.blueacademy.lms.model.Lesson;
import com.blueacademy.lms.repository.AppClassRepository;
import com.blueacademy.lms.repository.AssignmentRepository;
import com.blueacademy.lms.repository.LessonRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {
    private final AssignmentRepository assignmentRepository;
    private final AppClassRepository classRepository;
    private final LessonRepository lessonRepository;

    public AssignmentController(
            AssignmentRepository assignmentRepository,
            AppClassRepository classRepository,
            LessonRepository lessonRepository
    ) {
        this.assignmentRepository = assignmentRepository;
        this.classRepository = classRepository;
        this.lessonRepository = lessonRepository;
    }

    @GetMapping
    public List<Assignment> list() {
        return assignmentRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Assignment create(@Valid @RequestBody CreateAssignmentRequest request) {
        AppClass appClass = classRepository.findById(request.classId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Class not found"));
        Lesson lesson = lessonRepository.findById(request.lessonId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
        return assignmentRepository.save(new Assignment(appClass, lesson, request.dueDate()));
    }
}
