package com.blueacademy.lms.config;

import com.blueacademy.lms.model.AppClass;
import com.blueacademy.lms.model.Assignment;
import com.blueacademy.lms.model.Lesson;
import com.blueacademy.lms.model.LessonTask;
import com.blueacademy.lms.model.Level;
import com.blueacademy.lms.model.TaskType;
import com.blueacademy.lms.repository.AppClassRepository;
import com.blueacademy.lms.repository.AssignmentRepository;
import com.blueacademy.lms.repository.LessonRepository;
import com.blueacademy.lms.repository.LessonTaskRepository;
import com.blueacademy.lms.repository.LevelRepository;
import java.time.LocalDate;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {
    @Bean
    CommandLineRunner seedData(
            LevelRepository levelRepository,
            AppClassRepository classRepository,
            LessonRepository lessonRepository,
            LessonTaskRepository lessonTaskRepository,
            AssignmentRepository assignmentRepository
    ) {
        return args -> {
            Level basicOne = levelRepository.save(new Level("Basic 1", 1));
            Level intermediate = levelRepository.save(new Level("Intermediate", 2));
            Level advanced = levelRepository.save(new Level("Advanced", 3));

            AppClass morning = classRepository.save(new AppClass("Basic 1 - Morning", "Mon/Wed 8:00 AM", "Teacher Ana", basicOne));
            AppClass evening = classRepository.save(new AppClass("Intermediate - Evening", "Tue/Thu 7:00 PM", "Teacher Carlos", intermediate));

            Lesson introductions = lessonRepository.save(new Lesson(
                    "Introductions and Classroom Language",
                    "Students introduce themselves, ask simple questions, and use key classroom phrases.",
                    "A beginner-friendly lesson focused on greetings, names, countries, and practical classroom expressions.",
                    "https://example.com/lessons/basic-1-introductions.pdf",
                    basicOne
            ));
            Lesson travel = lessonRepository.save(new Lesson(
                    "Travel Plans and Future Intentions",
                    "Students describe plans, compare travel options, and practice future forms.",
                    "A communicative lesson where students discuss upcoming trips, preferences, and travel arrangements.",
                    "https://example.com/lessons/intermediate-travel.pdf",
                    intermediate
            ));
            lessonRepository.save(new Lesson(
                    "Debate: Technology and Learning",
                    "Students defend opinions with evidence and respond to counterarguments.",
                    "An advanced discussion lesson about the benefits and risks of technology in education.",
                    "https://example.com/lessons/advanced-technology-debate.pdf",
                    advanced
            ));

            lessonTaskRepository.save(new LessonTask(
                    "Useful classroom phrases",
                    TaskType.FLASHCARDS,
                    "{\"cards\":[{\"imageUrl\":\"https://placehold.co/320x220?text=Repeat\",\"text\":\"Repeat, please.\"},{\"imageUrl\":\"https://placehold.co/320x220?text=Spell\",\"text\":\"How do you spell that?\"}]}",
                    introductions
            ));
            lessonTaskRepository.save(new LessonTask(
                    "Future travel choices",
                    TaskType.MULTIPLE_CHOICE,
                    "{\"question\":\"Which sentence correctly talks about a future plan?\",\"options\":[\"I went to Antigua tomorrow.\",\"I am going to visit Antigua next weekend.\",\"I visit Antigua yesterday.\"],\"correctAnswer\":\"I am going to visit Antigua next weekend.\"}",
                    travel
            ));

            assignmentRepository.save(new Assignment(morning, introductions, LocalDate.now().plusDays(7)));
            assignmentRepository.save(new Assignment(evening, travel, LocalDate.now().plusDays(10)));
        };
    }
}
