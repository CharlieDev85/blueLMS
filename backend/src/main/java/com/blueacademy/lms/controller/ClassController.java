package com.blueacademy.lms.controller;

import com.blueacademy.lms.dto.CreateClassRequest;
import com.blueacademy.lms.model.AppClass;
import com.blueacademy.lms.model.Level;
import com.blueacademy.lms.repository.AppClassRepository;
import com.blueacademy.lms.repository.LevelRepository;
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
@RequestMapping("/api/classes")
public class ClassController {
    private final AppClassRepository classRepository;
    private final LevelRepository levelRepository;

    public ClassController(AppClassRepository classRepository, LevelRepository levelRepository) {
        this.classRepository = classRepository;
        this.levelRepository = levelRepository;
    }

    @GetMapping
    public List<AppClass> list() {
        return classRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppClass create(@Valid @RequestBody CreateClassRequest request) {
        Level level = levelRepository.findById(request.levelId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found"));
        return classRepository.save(new AppClass(request.name(), request.schedule(), request.teacherName(), level));
    }
}
