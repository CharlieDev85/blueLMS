package com.blueacademy.lms.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

@Entity
@Table(name = "assignments")
public class Assignment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(optional = false)
    private AppClass appClass;

    @NotNull
    @ManyToOne(optional = false)
    private Lesson lesson;

    private LocalDate dueDate;

    protected Assignment() {
    }

    public Assignment(AppClass appClass, Lesson lesson, LocalDate dueDate) {
        this.appClass = appClass;
        this.lesson = lesson;
        this.dueDate = dueDate;
    }

    public Long getId() {
        return id;
    }

    public AppClass getAppClass() {
        return appClass;
    }

    public void setAppClass(AppClass appClass) {
        this.appClass = appClass;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public void setLesson(Lesson lesson) {
        this.lesson = lesson;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }
}
