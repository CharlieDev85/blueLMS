import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  Layers3,
  Plus,
  Users
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:8080/api";

// These TypeScript types describe the JSON objects returned by the Spring Boot API.
// They let VS Code/IntelliJ warn us if we try to use a field that does not exist.
type Level = {
  id: number;
  name: string;
  displayOrder: number;
};

type AppClass = {
  id: number;
  name: string;
  schedule: string;
  teacherName: string;
  level: Level;
};

type Lesson = {
  id: number;
  title: string;
  objective: string;
  overview: string;
  pdfUrl: string;
  level: Level;
};

type TaskType = "FLASHCARDS" | "MULTIPLE_CHOICE";

type LessonTask = {
  id: number;
  title: string;
  type: TaskType;
  contentJson: string;
  lesson: Lesson;
};

type Assignment = {
  id: number;
  dueDate: string;
  appClass: AppClass;
  lesson: Lesson;
};

type DashboardData = {
  levels: Level[];
  classes: AppClass[];
  lessons: Lesson[];
  tasks: LessonTask[];
  assignments: Assignment[];
};

type RequestState = {
  loading: boolean;
  message: string | null;
};

type AppView = "dashboard" | "task-builder";

type FlashcardInput = {
  imageFile: File | null;
  text: string;
  fileInputKey: number;
};

type MultipleChoiceQuestionInput = {
  question: string;
  options: [string, string, string];
  correctOptionIndex: number;
  inputKey: number;
};

type TaskForm = {
  lessonId: string;
  type: TaskType;
  title: string;
  flashcards: FlashcardInput[];
  multipleChoiceQuestions: MultipleChoiceQuestionInput[];
};

const MAX_FLASHCARDS = 10;
let nextFlashcardInputKey = 1;
let nextMultipleChoiceInputKey = 1;

function createEmptyFlashcard(): FlashcardInput {
  return {
    imageFile: null,
    text: "",
    fileInputKey: nextFlashcardInputKey++
  };
}

function createEmptyMultipleChoiceQuestion(): MultipleChoiceQuestionInput {
  return {
    question: "",
    options: ["", "", ""],
    correctOptionIndex: 0,
    inputKey: nextMultipleChoiceInputKey++
  };
}

function createEmptyTaskForm(): TaskForm {
  return {
    lessonId: "",
    type: "FLASHCARDS",
    title: "",
    flashcards: [createEmptyFlashcard()],
    multipleChoiceQuestions: [createEmptyMultipleChoiceQuestion()]
  };
}

const emptyData: DashboardData = {
  levels: [],
  classes: [],
  lessons: [],
  tasks: [],
  assignments: []
};

// A tiny helper for GET requests. The generic <T> tells TypeScript what shape
// we expect the JSON response to have, for example getJson<Level[]>("/levels").
async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

// This helper sends JSON to Spring Boot. It is reused by every form below.
async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Save failed: ${response.status}`);
  }

  return response.json();
}

// File uploads cannot be sent as ordinary JSON. FormData is the browser object
// that packages text fields plus files for a multipart/form-data request.
async function postFormData<T>(path: string, payload: FormData): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    body: payload
  });

  if (!response.ok) {
    throw new Error(`Save failed: ${response.status}`);
  }

  return response.json();
}

export function App() {
  // useState stores values that can change and cause React to re-render the page.
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestState, setRequestState] = useState<RequestState>({
    loading: false,
    message: null
  });
  const [activeView, setActiveView] = useState<AppView>("dashboard");

  // Form state: each object below mirrors one form in the UI.
  const [levelForm, setLevelForm] = useState({ name: "", displayOrder: "" });
  const [classForm, setClassForm] = useState({
    name: "",
    schedule: "",
    teacherName: "",
    levelId: ""
  });
  const [lessonForm, setLessonForm] = useState({
    title: "",
    objective: "",
    overview: "",
    levelId: "",
    pdfFile: null as File | null
  });
  const [lessonFileInputKey, setLessonFileInputKey] = useState(0);
  const [taskForm, setTaskForm] = useState<TaskForm>(createEmptyTaskForm);
  const [assignmentForm, setAssignmentForm] = useState({
    classId: "",
    lessonId: "",
    dueDate: ""
  });

  // loadDashboardData fetches all backend collections and stores them together.
  // We call it when the app first opens and again after successful form submits.
  async function loadDashboardData() {
    setLoading(true);
    try {
      const [levels, classes, lessons, tasks, assignments] = await Promise.all([
        getJson<Level[]>("/levels"),
        getJson<AppClass[]>("/classes"),
        getJson<Lesson[]>("/lessons"),
        getJson<LessonTask[]>("/lesson-tasks"),
        getJson<Assignment[]>("/assignments")
      ]);
      setData({ levels, classes, lessons, tasks, assignments });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  // useEffect runs after the component is rendered. The empty dependency array
  // means "run once when the app first loads."
  useEffect(() => {
    loadDashboardData();
  }, []);

  // useMemo calculates a value from existing state. Here it avoids recalculating
  // the next assignment unless the assignments array changes.
  const nextAssignment = useMemo(() => data.assignments[0], [data.assignments]);

  async function runCreateAction(successMessage: string, action: () => Promise<void>) {
    setRequestState({ loading: true, message: null });
    try {
      await action();
      await loadDashboardData();
      setRequestState({ loading: false, message: successMessage });
    } catch (err) {
      setRequestState({
        loading: false,
        message: err instanceof Error ? err.message : "Something went wrong"
      });
    }
  }

  async function handleCreateLevel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCreateAction("Level created.", async () => {
      await postJson<Level>("/levels", {
        name: levelForm.name,
        displayOrder: Number(levelForm.displayOrder)
      });
      setLevelForm({ name: "", displayOrder: "" });
    });
  }

  async function handleCreateClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCreateAction("Class created.", async () => {
      await postJson<AppClass>("/classes", {
        name: classForm.name,
        schedule: classForm.schedule,
        teacherName: classForm.teacherName,
        levelId: Number(classForm.levelId)
      });
      setClassForm({ name: "", schedule: "", teacherName: "", levelId: "" });
    });
  }

  async function handleCreateLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCreateAction("Lesson created.", async () => {
      if (!lessonForm.pdfFile) {
        throw new Error("Choose a PDF file before saving the lesson.");
      }

      const formData = new FormData();
      formData.append("title", lessonForm.title);
      formData.append("objective", lessonForm.objective);
      formData.append("overview", lessonForm.overview);
      formData.append("levelId", lessonForm.levelId);
      formData.append("pdfFile", lessonForm.pdfFile);

      await postFormData<Lesson>("/lessons", formData);
      setLessonForm({ title: "", objective: "", overview: "", levelId: "", pdfFile: null });
      setLessonFileInputKey((currentKey) => currentKey + 1);
    });
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCreateAction("Task created.", async () => {
      if (taskForm.type === "FLASHCARDS") {
        const filledCards = taskForm.flashcards.filter((card) => card.imageFile && card.text.trim());

        if (filledCards.length === 0) {
          throw new Error("Add at least one flashcard with an image and text.");
        }

        const formData = new FormData();
        formData.append("lessonId", taskForm.lessonId);
        formData.append("title", taskForm.title);

        // Spring receives repeated FormData keys as lists, keeping image/text rows aligned by order.
        filledCards.forEach((card) => {
          formData.append("cardTexts", card.text.trim());
          formData.append("cardImages", card.imageFile as File);
        });

        await postFormData<LessonTask>("/lesson-tasks/flashcards", formData);
      } else {
        await postJson<LessonTask>("/lesson-tasks", {
          lessonId: Number(taskForm.lessonId),
          title: taskForm.title,
          type: taskForm.type,
          contentJson: JSON.stringify(buildTaskContent(taskForm))
        });
      }

      setTaskForm(createEmptyTaskForm());
    });
  }

  async function handleCreateAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCreateAction("Assignment created.", async () => {
      await postJson<Assignment>("/assignments", {
        classId: Number(assignmentForm.classId),
        lessonId: Number(assignmentForm.lessonId),
        dueDate: assignmentForm.dueDate || null
      });
      setAssignmentForm({ classId: "", lessonId: "", dueDate: "" });
    });
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand-mark">
          <GraduationCap size={24} />
          <span>Blue LMS</span>
        </div>
        <nav>
          <button
            className={`nav-link ${activeView === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveView("dashboard")}
            type="button"
          >
            <Layers3 size={18} />
            Dashboard
          </button>
          <button
            className={`nav-link ${activeView === "task-builder" ? "active" : ""}`}
            onClick={() => setActiveView("task-builder")}
            type="button"
          >
            <FileText size={18} />
            Task Builder
          </button>
        </nav>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Blue Academy</p>
            <h1>{activeView === "dashboard" ? "Learning operations dashboard" : "Task builder"}</h1>
          </div>
          {activeView === "dashboard" ? (
            <a className="primary-action" href="#manage">
              <Plus size={18} />
              New content
            </a>
          ) : (
            <button className="primary-action" onClick={() => setActiveView("dashboard")} type="button">
              <Layers3 size={18} />
              Dashboard
            </button>
          )}
        </header>

        {error && (
          <div className="status-panel error">
            Backend unavailable. Start Spring Boot on port 8080, then refresh. Detail: {error}
          </div>
        )}

        {requestState.message && (
          <div className={`status-panel ${requestState.message.includes("failed") ? "error" : "success"}`}>
            {requestState.message}
          </div>
        )}

        {loading ? (
          <div className="status-panel">Loading LMS data...</div>
        ) : activeView === "task-builder" ? (
          <TaskBuilderPage
            data={data}
            requestState={requestState}
            taskForm={taskForm}
            setTaskForm={setTaskForm}
            handleCreateTask={handleCreateTask}
          />
        ) : (
          <>
            <section className="metric-grid" id="overview">
              <MetricCard label="Levels" value={data.levels.length} icon={<Layers3 size={22} />} />
              <MetricCard label="Classes" value={data.classes.length} icon={<Users size={22} />} />
              <MetricCard label="Lessons" value={data.lessons.length} icon={<BookOpen size={22} />} />
              <MetricCard label="Tasks" value={data.tasks.length} icon={<FileText size={22} />} />
              <MetricCard label="Assignments" value={data.assignments.length} icon={<CalendarDays size={22} />} />
            </section>

            <section className="form-grid" id="manage">
              <FormPanel title="Create level">
                <form className="admin-form" onSubmit={handleCreateLevel}>
                  <TextField
                    label="Level name"
                    value={levelForm.name}
                    onChange={(value) => setLevelForm({ ...levelForm, name: value })}
                    placeholder="Basic 2"
                  />
                  <TextField
                    label="Display order"
                    type="number"
                    value={levelForm.displayOrder}
                    onChange={(value) => setLevelForm({ ...levelForm, displayOrder: value })}
                    placeholder="4"
                  />
                  <SubmitButton disabled={requestState.loading} label="Save level" />
                </form>
              </FormPanel>

              <FormPanel title="Create class">
                <form className="admin-form" onSubmit={handleCreateClass}>
                  <TextField
                    label="Class name"
                    value={classForm.name}
                    onChange={(value) => setClassForm({ ...classForm, name: value })}
                    placeholder="Basic 2 - Evening"
                  />
                  <TextField
                    label="Schedule"
                    value={classForm.schedule}
                    onChange={(value) => setClassForm({ ...classForm, schedule: value })}
                    placeholder="Mon/Wed 7:00 PM"
                  />
                  <TextField
                    label="Teacher"
                    value={classForm.teacherName}
                    onChange={(value) => setClassForm({ ...classForm, teacherName: value })}
                    placeholder="Teacher Andrea"
                  />
                  <SelectField
                    label="Level"
                    value={classForm.levelId}
                    onChange={(value) => setClassForm({ ...classForm, levelId: value })}
                    options={data.levels.map((level) => ({ value: String(level.id), label: level.name }))}
                  />
                  <SubmitButton disabled={requestState.loading || data.levels.length === 0} label="Save class" />
                </form>
              </FormPanel>

              <FormPanel title="Create lesson">
                <form className="admin-form" onSubmit={handleCreateLesson}>
                  <TextField
                    label="Lesson title"
                    value={lessonForm.title}
                    onChange={(value) => setLessonForm({ ...lessonForm, title: value })}
                    placeholder="Daily routines"
                  />
                  <TextAreaField
                    label="Objective"
                    value={lessonForm.objective}
                    onChange={(value) => setLessonForm({ ...lessonForm, objective: value })}
                    placeholder="Students describe daily routines and practice frequency adverbs."
                  />
                  <TextAreaField
                    label="Overview"
                    value={lessonForm.overview}
                    onChange={(value) => setLessonForm({ ...lessonForm, overview: value })}
                    placeholder="Short teacher-facing summary of the lesson flow and communicative goal."
                  />
                  <FileField
                    label="PDF file"
                    accept="application/pdf"
                    inputKey={lessonFileInputKey}
                    fileName={lessonForm.pdfFile?.name}
                    onChange={(file) => setLessonForm({ ...lessonForm, pdfFile: file })}
                  />
                  <SelectField
                    label="Level"
                    value={lessonForm.levelId}
                    onChange={(value) => setLessonForm({ ...lessonForm, levelId: value })}
                    options={data.levels.map((level) => ({ value: String(level.id), label: level.name }))}
                  />
                  <SubmitButton disabled={requestState.loading || data.levels.length === 0} label="Save lesson" />
                </form>
              </FormPanel>

              <FormPanel title="Assign lesson">
                <form className="admin-form" onSubmit={handleCreateAssignment}>
                  <SelectField
                    label="Class"
                    value={assignmentForm.classId}
                    onChange={(value) => setAssignmentForm({ ...assignmentForm, classId: value })}
                    options={data.classes.map((appClass) => ({ value: String(appClass.id), label: appClass.name }))}
                  />
                  <SelectField
                    label="Lesson"
                    value={assignmentForm.lessonId}
                    onChange={(value) => setAssignmentForm({ ...assignmentForm, lessonId: value })}
                    options={data.lessons.map((lesson) => ({ value: String(lesson.id), label: lesson.title }))}
                  />
                  <TextField
                    label="Due date"
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(value) => setAssignmentForm({ ...assignmentForm, dueDate: value })}
                  />
                  <SubmitButton
                    disabled={requestState.loading || data.classes.length === 0 || data.lessons.length === 0}
                    label="Assign lesson"
                  />
                </form>
              </FormPanel>
            </section>

            <section className="workspace-grid">
              <Panel title="Active classes" id="classes">
                {data.classes.map((appClass) => (
                  <article className="list-item" key={appClass.id}>
                    <div>
                      <h3>{appClass.name}</h3>
                      <p>
                        {appClass.schedule} · {appClass.teacherName}
                      </p>
                    </div>
                    <span>{appClass.level.name}</span>
                  </article>
                ))}
              </Panel>

              <Panel title="Lesson library" id="lessons">
                {data.lessons.map((lesson) => (
                  <article className="lesson-item" key={lesson.id}>
                    <div className="lesson-heading">
                      <h3>{lesson.title}</h3>
                      <span>{lesson.level.name}</span>
                    </div>
                    {lesson.overview && <p className="lesson-overview">{lesson.overview}</p>}
                    <p>{lesson.objective}</p>
                    {lesson.pdfUrl && (
                      <a className="pdf-link" href={formatPdfUrl(lesson.pdfUrl)} target="_blank" rel="noreferrer">
                        Open PDF
                      </a>
                    )}
                    <TaskList tasks={data.tasks.filter((task) => task.lesson.id === lesson.id)} />
                  </article>
                ))}
              </Panel>
            </section>

            <section className="assignment-strip" id="assignments">
              <div>
                <p className="eyebrow">Next assignment</p>
                <h2>{nextAssignment?.lesson.title ?? "No assignments yet"}</h2>
                <p>
                  {nextAssignment
                    ? `${nextAssignment.appClass.name} due ${nextAssignment.dueDate}`
                    : "Create an assignment from a lesson and class."}
                </p>
              </div>
              <a className="secondary-action" href="#manage">
                Assign lesson
              </a>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

// Small presentational components keep the main App JSX easier to scan.
function TaskBuilderPage({
  data,
  requestState,
  taskForm,
  setTaskForm,
  handleCreateTask
}: {
  data: DashboardData;
  requestState: RequestState;
  taskForm: TaskForm;
  setTaskForm: (taskForm: TaskForm) => void;
  handleCreateTask: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  return (
    <section className="task-builder-layout">
      <section className="task-editor">
        <div className="task-editor-header">
          <div>
            <p className="eyebrow">Manual task authoring</p>
            <h2>Create a task</h2>
          </div>
        </div>

        <div className="task-type-grid" aria-label="Task types">
          {taskTypeOptions.map((option) => (
            <button
              className={`task-type-card ${taskForm.type === option.value ? "active" : ""}`}
              key={option.value}
              onClick={() => setTaskForm({ ...taskForm, type: option.value })}
              type="button"
            >
              <strong>{option.label}</strong>
              <span>{option.description}</span>
            </button>
          ))}
        </div>

        <form className="task-builder-form" onSubmit={handleCreateTask}>
          <SelectField
            label="Lesson"
            value={taskForm.lessonId}
            onChange={(value) => setTaskForm({ ...taskForm, lessonId: value })}
            options={data.lessons.map((lesson) => ({ value: String(lesson.id), label: lesson.title }))}
          />
          <TextField
            label="Task title"
            value={taskForm.title}
            onChange={(value) => setTaskForm({ ...taskForm, title: value })}
            placeholder="Key vocabulary"
          />
          <TaskFields taskForm={taskForm} setTaskForm={setTaskForm} />
          <SubmitButton disabled={requestState.loading || data.lessons.length === 0} label="Save task" />
        </form>
      </section>

      <Panel title="Existing tasks" id="task-list">
        <TaskList tasks={data.tasks} />
      </Panel>
    </section>
  );
}

function MetricCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Panel({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section className="panel" id={id}>
      <header>
        <h2>{title}</h2>
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function FormPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="form-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        required
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        required
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function FileField({
  label,
  accept,
  inputKey,
  fileName,
  onChange
}: {
  label: string;
  accept: string;
  inputKey: number;
  fileName?: string;
  onChange: (file: File | null) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        key={inputKey}
        required
        accept={accept}
        type="file"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {fileName && <small>{fileName}</small>}
    </label>
  );
}

const taskTypeOptions: Array<{ value: TaskType; label: string; description: string }> = [
  {
    value: "FLASHCARDS",
    label: "Flashcards",
    description: "Upload up to 10 image and text cards."
  },
  {
    value: "MULTIPLE_CHOICE",
    label: "Multiple choice",
    description: "Create several questions with answer options."
  }
];

function TaskFields({
  taskForm,
  setTaskForm
}: {
  taskForm: TaskForm;
  setTaskForm: (taskForm: TaskForm) => void;
}) {
  if (taskForm.type === "FLASHCARDS") {
    return <FlashcardFields taskForm={taskForm} setTaskForm={setTaskForm} />;
  }

  return <MultipleChoiceFields taskForm={taskForm} setTaskForm={setTaskForm} />;
}

function MultipleChoiceFields({
  taskForm,
  setTaskForm
}: {
  taskForm: TaskForm;
  setTaskForm: (taskForm: TaskForm) => void;
}) {
  function updateQuestion(index: number, updates: Partial<MultipleChoiceQuestionInput>) {
    // Each edit replaces only one question object, keeping React state predictable.
    const nextQuestions = taskForm.multipleChoiceQuestions.map((question, questionIndex) =>
      questionIndex === index ? { ...question, ...updates } : question
    );
    setTaskForm({ ...taskForm, multipleChoiceQuestions: nextQuestions });
  }

  function updateOption(questionIndex: number, optionIndex: number, value: string) {
    const question = taskForm.multipleChoiceQuestions[questionIndex];
    const nextOptions = [...question.options] as [string, string, string];
    nextOptions[optionIndex] = value;
    updateQuestion(questionIndex, { options: nextOptions });
  }

  function addQuestion() {
    setTaskForm({
      ...taskForm,
      multipleChoiceQuestions: [...taskForm.multipleChoiceQuestions, createEmptyMultipleChoiceQuestion()]
    });
  }

  function removeQuestion(index: number) {
    const nextQuestions = taskForm.multipleChoiceQuestions.filter((_, questionIndex) => questionIndex !== index);
    setTaskForm({
      ...taskForm,
      multipleChoiceQuestions: nextQuestions.length > 0 ? nextQuestions : [createEmptyMultipleChoiceQuestion()]
    });
  }

  return (
    <div className="multiple-choice-builder">
      <div className="flashcard-builder-heading">
        <span>Questions</span>
        <small>{taskForm.multipleChoiceQuestions.length}</small>
      </div>

      {taskForm.multipleChoiceQuestions.map((question, questionIndex) => (
        <div className="multiple-choice-question" key={question.inputKey}>
          <div className="multiple-choice-question-heading">
            <strong>Question {questionIndex + 1}</strong>
            <button
              className="text-button"
              disabled={taskForm.multipleChoiceQuestions.length === 1}
              onClick={() => removeQuestion(questionIndex)}
              type="button"
            >
              Remove
            </button>
          </div>

          <TextAreaField
            label="Question"
            value={question.question}
            onChange={(value) => updateQuestion(questionIndex, { question: value })}
            placeholder="Which sentence is correct?"
          />

          <div className="multiple-choice-options">
            {question.options.map((option, optionIndex) => (
              <div className="multiple-choice-option" key={`${question.inputKey}-${optionIndex}`}>
                <label className="correct-checkbox">
                  <input
                    checked={question.correctOptionIndex === optionIndex}
                    onChange={() => updateQuestion(questionIndex, { correctOptionIndex: optionIndex })}
                    type="checkbox"
                  />
                  <span>Correct</span>
                </label>
                <TextField
                  label={`Option ${String.fromCharCode(65 + optionIndex)}`}
                  value={option}
                  onChange={(value) => updateOption(questionIndex, optionIndex, value)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      <button className="secondary-form-action" onClick={addQuestion} type="button">
        <Plus size={16} />
        Add question
      </button>
    </div>
  );
}

function FlashcardFields({
  taskForm,
  setTaskForm
}: {
  taskForm: TaskForm;
  setTaskForm: (taskForm: TaskForm) => void;
}) {
  function updateFlashcard(index: number, updates: Partial<FlashcardInput>) {
    // React state is immutable: create a new array instead of changing the existing row directly.
    const nextFlashcards = taskForm.flashcards.map((card, cardIndex) =>
      cardIndex === index ? { ...card, ...updates } : card
    );
    setTaskForm({ ...taskForm, flashcards: nextFlashcards });
  }

  function addFlashcard() {
    if (taskForm.flashcards.length >= MAX_FLASHCARDS) {
      return;
    }
    setTaskForm({ ...taskForm, flashcards: [...taskForm.flashcards, createEmptyFlashcard()] });
  }

  function removeFlashcard(index: number) {
    const nextFlashcards = taskForm.flashcards.filter((_, cardIndex) => cardIndex !== index);
    setTaskForm({ ...taskForm, flashcards: nextFlashcards.length > 0 ? nextFlashcards : [createEmptyFlashcard()] });
  }

  return (
    <div className="flashcard-builder">
      <div className="flashcard-builder-heading">
        <span>Flashcards</span>
        <small>
          {taskForm.flashcards.length}/{MAX_FLASHCARDS}
        </small>
      </div>

      {taskForm.flashcards.map((card, index) => (
        <div className="flashcard-row" key={card.fileInputKey}>
          <label className="field">
            <span>Image {index + 1}</span>
            <input
              required
              accept="image/*"
              type="file"
              onChange={(event) => updateFlashcard(index, { imageFile: event.target.files?.[0] ?? null })}
            />
            {card.imageFile && <small>{card.imageFile.name}</small>}
          </label>

          <TextField
            label="Text"
            value={card.text}
            onChange={(value) => updateFlashcard(index, { text: value })}
            placeholder="Repeat, please."
          />

          <button
            className="text-button"
            disabled={taskForm.flashcards.length === 1}
            onClick={() => removeFlashcard(index)}
            type="button"
          >
            Remove
          </button>
        </div>
      ))}

      <button
        className="secondary-form-action"
        disabled={taskForm.flashcards.length >= MAX_FLASHCARDS}
        onClick={addFlashcard}
        type="button"
      >
        <Plus size={16} />
        Add flashcard
      </button>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select required value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select one</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SubmitButton({ disabled, label }: { disabled: boolean; label: string }) {
  return (
    <button className="form-submit" disabled={disabled} type="submit">
      <Plus size={16} />
      {label}
    </button>
  );
}

function TaskList({ tasks }: { tasks: LessonTask[] }) {
  if (tasks.length === 0) {
    return <p className="empty-note">No tasks yet.</p>;
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <article className="task-preview" key={task.id}>
          <div className="task-preview-heading">
            <strong>{task.title}</strong>
            <span>{formatTaskType(task.type)}</span>
          </div>
          <TaskContent task={task} />
        </article>
      ))}
    </div>
  );
}

function TaskContent({ task }: { task: LessonTask }) {
  const content = parseTaskContent(task.contentJson);

  if (task.type === "FLASHCARDS") {
    const cards = Array.isArray(content.cards) ? content.cards : [];
    return (
      <div className="flashcard-preview-grid">
        {cards.map((card: Record<string, string>, index: number) => (
          <figure className="flashcard-preview-card" key={`${card.imageUrl}-${index}`}>
            {card.imageUrl && <img alt={card.text ?? "Flashcard"} src={formatBackendFileUrl(card.imageUrl)} />}
            <figcaption>{card.text}</figcaption>
          </figure>
        ))}
      </div>
    );
  }

  if (Array.isArray(content.questions)) {
    return (
      <ul className="compact-list">
        {content.questions.map((question: Record<string, any>, index: number) => (
          <li key={`${question.question}-${index}`}>
            <strong>{question.question}</strong>
            {typeof question.correctAnswer === "string" && ` Correct: ${question.correctAnswer}`}
          </li>
        ))}
      </ul>
    );
  }

  return <p>{typeof content.question === "string" ? content.question : "Multiple-choice task"}</p>;
}

function buildTaskContent(taskForm: TaskForm) {
  if (taskForm.type === "FLASHCARDS") {
    return {
      cards: taskForm.flashcards.map((card) => ({ text: card.text }))
    };
  }

  return {
    questions: taskForm.multipleChoiceQuestions.map((question) => ({
      question: question.question,
      options: question.options,
      correctOptionIndex: question.correctOptionIndex,
      correctAnswer: question.options[question.correctOptionIndex]
    }))
  };
}

function parseTaskContent(contentJson: string): Record<string, any> {
  try {
    return JSON.parse(contentJson);
  } catch {
    return {};
  }
}

function formatTaskType(type: TaskType) {
  return type
    .toLowerCase()
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function formatPdfUrl(pdfUrl: string) {
  return formatBackendFileUrl(pdfUrl);
}

function formatBackendFileUrl(fileUrl: string) {
  return fileUrl.startsWith("http") ? fileUrl : `http://localhost:8080${fileUrl}`;
}
