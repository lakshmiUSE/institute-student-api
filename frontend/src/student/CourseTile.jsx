export default function CourseTile({ course, onOpen }) {
  const statusLabel =
    course.status === "completed"
      ? "Completed"
      : course.status === "in_progress"
      ? "In Progress"
      : "Not Started";

  const buttonLabel =
    course.status === "completed"
      ? "Review Course"
      : course.status === "in_progress"
      ? "Continue Learning"
      : "Start Course";

  return (
    <div className="course-tile" onClick={() => onOpen(course.id)}>
      <div className="course-thumb">
        <span className="course-thumb-code">{course.code}</span>
        <span className="tag">{course.category_name}</span>
      </div>
      <div className="course-tile-body">
        <div style={{ fontSize: 16, fontWeight: 700, color: "#0f2a57" }}>
          {course.name}
        </div>
        <div className="topbar-sub">
          {course.completed_lessons} / {course.total_lessons} lessons • {statusLabel}
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${course.status === "completed" ? "done" : ""}`}
            style={{ width: `${course.completion_percentage}%` }}
          />
        </div>
        <div className="row-actions" style={{ justifyContent: "space-between", marginTop: "auto" }}>
          <span className="mono" style={{ fontWeight: 700 }}>{course.completion_percentage}%</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(course.id);
            }}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
