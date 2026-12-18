function getCourseImage(course) {
  if (course.thumbnail_url && course.thumbnail_url.endsWith(".svg")) return course.thumbnail_url;
  const text = `${course.code || ""} ${course.name || ""} ${course.category_name || ""}`.toLowerCase();
  if (text.includes("python") || text.includes("py101")) return "/courses/python.svg";
  if (text.includes("java")) return "/courses/java.svg";
  if (text.includes("fastapi") || text.includes("api")) return "/courses/fastapi.svg";
  if (text.includes("sql") || text.includes("database")) return "/courses/sql.svg";
  if (text.includes("react") || text.includes("frontend")) return "/courses/react.svg";
  if (text.includes("cloud") || text.includes("aws") || text.includes("azure")) return "/courses/cloud.svg";
  return "/courses/default.svg";
}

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
      <div
        style={{
          background: "#f8fafc",
          borderBottom: "1px solid #e2e8f0",
          height: 116,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
      >
        <img
          src={getCourseImage(course)}
          alt={course.name}
          style={{ height: 68, width: 68, objectFit: "contain" }}
        />
      </div>
      <div className="course-tile-body">
        <div className="row-actions" style={{ justifyContent: "space-between" }}>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>
            {course.code}
          </span>
          <span className="tag">{course.category_name}</span>
        </div>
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
