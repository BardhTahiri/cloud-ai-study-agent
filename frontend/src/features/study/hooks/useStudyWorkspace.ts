import { useEffect, useState } from "react";
import {
  createCourse,
  deleteStudyTask,
  getStudyTask,
  listCourses,
  listStudyTasks,
} from "../../../api/client";
import type { Course, StudyTask } from "../../../types/study";

export function useStudyWorkspace() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [courseId, setCourseId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;
  const activeTasks = tasks.filter((task) =>
    ["pending", "processing"].includes(task.status),
  );
  const activeTaskKey = activeTasks.map((task) => task.id).join(",");
  const completedCount = tasks.filter(
    (task) => task.status === "completed",
  ).length;

  async function loadWorkspace() {
    setIsLoading(true);
    setError("");
    try {
      const [courseData, taskData] = await Promise.all([
        listCourses(),
        listStudyTasks(),
      ]);
      setCourses(courseData);
      setTasks(taskData);
      setCourseId((current) => current || courseData[0]?.id || "");
      setSelectedTaskId((current) => current ?? taskData[0]?.id ?? null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your workspace.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, []);

  useEffect(() => {
    if (!activeTaskKey) return;
    let cancelled = false;
    let isPolling = false;
    const timer = window.setInterval(async () => {
      if (isPolling) return;
      isPolling = true;
      try {
        const updates = await Promise.all(
          activeTaskKey.split(",").map(getStudyTask),
        );
        if (!cancelled) {
          setTasks((current) =>
            current.map(
              (task) => updates.find((update) => update.id === task.id) ?? task,
            ),
          );
        }
      } catch (err) {
        if (!cancelled)
          setError(
            err instanceof Error
              ? err.message
              : "Could not refresh task progress.",
          );
      } finally {
        isPolling = false;
      }
    }, 1800);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeTaskKey]);

  async function handleCreateCourse(name: string): Promise<boolean> {
    if (isCreatingCourse) return false;
    if (name.trim().length < 2) {
      setError("Use at least two characters for the course name.");
      return false;
    }
    setIsCreatingCourse(true);
    setError("");
    try {
      const course = await createCourse({
        name: name.trim(),
        description: "Created from the study dashboard.",
      });
      setCourses((current) => [...current, course]);
      setCourseId(course.id);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create course.");
      return false;
    } finally {
      setIsCreatingCourse(false);
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (deletingTaskId) return;
    setDeletingTaskId(taskId);
    setError("");
    try {
      await deleteStudyTask(taskId);
      setTasks((current) => current.filter((task) => task.id !== taskId));
      setSelectedTaskId((current) =>
        current === taskId
          ? (tasks.find((task) => task.id !== taskId)?.id ?? null)
          : current,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove this package.",
      );
    } finally {
      setDeletingTaskId(null);
    }
  }

  function addTask(task: StudyTask) {
    setTasks((current) => [
      task,
      ...current.filter((item) => item.id !== task.id),
    ]);
    setSelectedTaskId(task.id);
  }
  return {
    courses,
    tasks,
    selectedTask,
    selectedTaskId,
    setSelectedTaskId,
    courseId,
    setCourseId,
    isLoading,
    isCreatingCourse,
    deletingTaskId,
    error,
    setError,
    activeTasks,
    completedCount,
    loadWorkspace,
    handleCreateCourse,
    handleDeleteTask,
    addTask,
  };
}
