import { useEffect, useState } from "react";
import { api } from "../api.js";

function toEmbedUrl(rawUrl) {
  if (!rawUrl) return "";
  const url = rawUrl.trim();
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname.startsWith("/embed/")) return url;
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      const parts = u.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "live") && parts[1]) {
        return `https://www.youtube.com/embed/${parts[1]}`;
      }
    }
    if (host === "drive.google.com" && u.pathname.includes("/file/d/")) {
      const parts = u.pathname.split("/");
      const idx = parts.indexOf("d");
      if (idx >= 0 && parts[idx + 1]) {
        return `https://drive.google.com/file/d/${parts[idx + 1]}/preview`;
      }
    }
  } catch {
    return url;
  }
  return url;
}

export default function CourseLearningPage({
  courseId,
  onBack,
  onProgressUpdated,
  onError,
  onNotice,
}) {
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  async function loadCourse() {
    try {
      const [detail, lessonList] = await Promise.all([
        api.getStudentCourseDetail(courseId),
        api.getStudentCourseLessons(courseId),
      ]);
      setCourse(detail);
      setLessons(lessonList);
      // Resume at first incomplete lesson if available
      const firstIncomplete = lessonList.findIndex((l) => !l.is_completed);
      if (firstIncomplete >= 0) {
        setSelectedIndex(firstIncomplete);
      }
    } catch (err) {
      onError(err.message);
    }
  }

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const currentLesson = lessons[selectedIndex] || null;

  async function handleToggleComplete(completed) {
    if (!currentLesson) return;
    try {
      const res = await api.markLessonProgress(currentLesson.id, completed);
      setLessons((prev) =>
        prev.map((l) => (l.id === currentLesson.id ? { ...l, is_completed: completed } : l))
      );
      setCourse((prev) => (prev ? { ...prev, ...res.course_progress } : prev));
      onNotice(completed ? "Lesson marked as completed." : "Lesson marked incomplete.");
      onProgressUpdated();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <section className="panel">
        <div className="panel-header">
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
              ← Back to Courses
            </button>
            <h2 style={{ fontSize: 18, marginTop: 10, color: "#0f2a57" }}>
              {course?.name || "Loading course..."}
            </h2>
            <div className="topbar-sub">
              {course?.category_name} • {course?.completed_lessons || 0} / {course?.total_lessons || 0} lessons completed ({course?.completion_percentage || 0}%)
            </div>
          </div>
          <span className="tag">{course?.completion_percentage || 0}%</span>
        </div>
        {course?.description && <p style={{ marginBottom: 10 }}>{course.description}</p>}
        <div className="progress-track">
          <div
            className={`progress-fill ${course?.completion_percentage >= 100 ? "done" : ""}`}
            style={{ width: `${course?.completion_percentage || 0}%` }}
          />
        </div>
      </section>

      {lessons.length === 0 ? (
        <section className="panel">
          <p className="topbar-sub">Lessons for this subject will be added soon.</p>
        </section>
      ) : (
        <div className="learning-layout">
          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">
                Lesson {selectedIndex + 1}: {currentLesson?.title}
              </span>
              <span className={currentLesson?.is_completed ? "tag tag-present" : "tag tag-muted"}>
                {currentLesson?.is_completed ? "COMPLETED" : "PENDING"}
              </span>
            </div>

            {currentLesson?.video_url && (
              <iframe
                key={currentLesson.id}
                className="video-frame"
                src={toEmbedUrl(currentLesson.video_url)}
                title={currentLesson.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}

            {currentLesson?.description && (
              <p className="topbar-sub" style={{ marginTop: 12 }}>
                {currentLesson.description}
              </p>
            )}

            <div
              className="row-actions"
              style={{ marginTop: 16, justifyContent: "space-between" }}
            >
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={selectedIndex === 0}
                  onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                >
                  ← Previous Lesson
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={selectedIndex >= lessons.length - 1}
                  onClick={() => setSelectedIndex((i) => Math.min(lessons.length - 1, i + 1))}
                >
                  Next Lesson →
                </button>
              </div>

              <button
                type="button"
                className="btn"
                onClick={() => handleToggleComplete(!currentLesson?.is_completed)}
              >
                {currentLesson?.is_completed ? "Completed ✓" : "Mark as Completed"}
              </button>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">Course Lessons ({lessons.length})</span>
            </div>
            <div className="lesson-list">
              {lessons.map((lesson, idx) => (
                <button
                  key={lesson.id}
                  type="button"
                  className={`lesson-item ${idx === selectedIndex ? "active" : ""}`}
                  onClick={() => setSelectedIndex(idx)}
                >
                  <span>
                    <strong className="mono">{idx + 1}.</strong> {lesson.title}
                  </span>
                  <span className={lesson.is_completed ? "tag tag-present" : "tag tag-muted"}>
                    {lesson.is_completed ? "✓" : `${lesson.duration_minutes}m`}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
