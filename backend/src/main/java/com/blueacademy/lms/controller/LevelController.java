package com.blueacademy.lms.controller;

import com.blueacademy.lms.dto.CreateLevelRequest;
import com.blueacademy.lms.model.Level;
import com.blueacademy.lms.repository.LevelRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/levels")
public class LevelController {
    private final LevelRepository levelRepository;

    public LevelController(LevelRepository levelRepository) {
        this.levelRepository = levelRepository;
    }

    @GetMapping
    public List<Level> list() {
        return levelRepository.findAll();
    }

    @PostMapping
    public Level create(@Valid @RequestBody CreateLevelRequest request) {
        return levelRepository.save(new Level(request.name(), request.displayOrder()));
    }
}
