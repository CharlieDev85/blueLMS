package com.blueacademy.lms.controller;

import com.blueacademy.lms.model.Lesson;
import com.blueacademy.lms.model.Level;
import com.blueacademy.lms.repository.LessonRepository;
import com.blueacademy.lms.repository.LevelRepository;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/lessons")
public class LessonController {
    private final LessonRepository lessonRepository;
    private final LevelRepository levelRepository;

    public LessonController(LessonRepository lessonRepository, LevelRepository levelRepository) {
        this.lessonRepository = lessonRepository;
        this.levelRepository = levelRepository;
    }

    @GetMapping
    public List<Lesson> list() {
        return lessonRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Lesson create(
            @RequestParam String title,
            @RequestParam String objective,
            @RequestParam String overview,
            @RequestParam Long levelId,
            @RequestParam MultipartFile pdfFile
    ) {
        Level level = levelRepository.findById(levelId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found"));
        String pdfUrl = storePdf(pdfFile);
        return lessonRepository.save(new Lesson(title, objective, overview, pdfUrl, level));
    }

    private String storePdf(MultipartFile pdfFile) {
        if (pdfFile.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PDF file is required");
        }
        if (!"application/pdf".equalsIgnoreCase(pdfFile.getContentType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PDF files are allowed");
        }

        String originalFilename = pdfFile.getOriginalFilename() == null ? "lesson.pdf" : pdfFile.getOriginalFilename();
        String safeFilename = originalFilename.replaceAll("[^a-zA-Z0-9._-]", "-");
        String storedFilename = UUID.randomUUID() + "-" + safeFilename;
        Path uploadDirectory = Path.of("uploads", "lessons");
        Path target = uploadDirectory.resolve(storedFilename);

        try {
            Files.createDirectories(uploadDirectory);
            Files.copy(pdfFile.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store PDF file", ex);
        }

        return "/uploads/lessons/" + storedFilename;
    }
}
