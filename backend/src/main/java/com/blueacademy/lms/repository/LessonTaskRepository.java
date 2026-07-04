package com.blueacademy.lms.repository;

import com.blueacademy.lms.model.LessonTask;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonTaskRepository extends JpaRepository<LessonTask, Long> {
    List<LessonTask> findByLessonId(Long lessonId);
}
