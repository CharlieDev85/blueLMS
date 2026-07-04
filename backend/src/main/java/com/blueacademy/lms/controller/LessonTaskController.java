package com.blueacademy.lms.controller;

import com.blueacademy.lms.dto.CreateLessonTaskRequest;
import com.blueacademy.lms.model.Lesson;
import com.blueacademy.lms.model.LessonTask;
import com.blueacademy.lms.model.TaskType;
import com.blueacademy.lms.repository.LessonRepository;
import com.blueacademy.lms.repository.LessonTaskRepository;
import jakarta.validation.Valid;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/lesson-tasks")
public class LessonTaskController {
    private static final int MAX_FLASHCARDS = 10;
    private static final Path TASK_IMAGE_UPLOAD_DIR = Path.of("uploads", "task-images");

    private final LessonTaskRepository lessonTaskRepository;
    private final LessonRepository lessonRepository;
    private final ObjectMapper objectMapper;

    public LessonTaskController(
            LessonTaskRepository lessonTaskRepository,
            LessonRepository lessonRepository,
            ObjectMapper objectMapper
    ) {
        this.lessonTaskRepository = lessonTaskRepository;
        this.lessonRepository = lessonRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<LessonTask> list(@RequestParam(required = false) Long lessonId) {
        if (lessonId == null) {
            return lessonTaskRepository.findAll();
        }
        return lessonTaskRepository.findByLessonId(lessonId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LessonTask create(@Valid @RequestBody CreateLessonTaskRequest request) {
        Lesson lesson = lessonRepository.findById(request.lessonId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
        return lessonTaskRepository.save(new LessonTask(request.title(), request.type(), request.contentJson(), lesson));
    }

    @PostMapping("/flashcards")
    @ResponseStatus(HttpStatus.CREATED)
    public LessonTask createFlashcards(
            @RequestParam Long lessonId,
            @RequestParam String title,
            @RequestParam List<String> cardTexts,
            @RequestParam List<MultipartFile> cardImages
    ) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
        validateFlashcards(cardTexts, cardImages);

        try {
            Files.createDirectories(TASK_IMAGE_UPLOAD_DIR);
            List<Map<String, String>> cards = new ArrayList<>();

            for (int index = 0; index < cardImages.size(); index++) {
                MultipartFile image = cardImages.get(index);
                String imageUrl = storeTaskImage(image);

                cards.add(Map.of(
                        "imageUrl", imageUrl,
                        "text", cardTexts.get(index).trim()
                ));
            }

            String contentJson = objectMapper.writeValueAsString(Map.of("cards", cards));
            return lessonTaskRepository.save(new LessonTask(title, TaskType.FLASHCARDS, contentJson, lesson));
        } catch (JacksonException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save flashcard content", exception);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store flashcard images", exception);
        }
    }

    private void validateFlashcards(List<String> cardTexts, List<MultipartFile> cardImages) {
        if (cardTexts.isEmpty() || cardImages.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add at least one flashcard");
        }
        if (cardTexts.size() > MAX_FLASHCARDS || cardImages.size() > MAX_FLASHCARDS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Flashcard tasks can have up to 10 cards");
        }
        if (cardTexts.size() != cardImages.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each flashcard needs one image and one text value");
        }

        for (int index = 0; index < cardImages.size(); index++) {
            MultipartFile image = cardImages.get(index);
            String text = cardTexts.get(index);

            if (text == null || text.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each flashcard needs text");
            }
            validateImageFile(image);
        }
    }

    private String storeTaskImage(MultipartFile image) throws IOException {
        Files.createDirectories(TASK_IMAGE_UPLOAD_DIR);
        String storedFileName = UUID.randomUUID() + "-" + cleanFileName(image.getOriginalFilename());
        Path storedFilePath = TASK_IMAGE_UPLOAD_DIR.resolve(storedFileName);
        image.transferTo(storedFilePath);
        return "/uploads/task-images/" + storedFileName;
    }

    private void validateImageFile(MultipartFile image) {
        String contentType = image.getContentType();
        if (image.isEmpty() || contentType == null || !contentType.startsWith("image/")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an image file");
        }
    }

    private String cleanFileName(String originalFileName) {
        if (originalFileName == null || originalFileName.isBlank()) {
            return "task-image";
        }
        return originalFileName.replaceAll("[^a-zA-Z0-9._-]", "-");
    }
}
