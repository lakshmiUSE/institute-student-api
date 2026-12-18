import CourseTile from "./CourseTile.jsx";

export default function StudentCourses({ courses, onOpenCourse }) {
  return (
    <div className="form-stack" style={{ gap: 16 }}>
      <div className="panel-header" style={{ borderBottom: "none", marginBottom: 0 }}>
        <span className="panel-title">Courses ({courses.length})</span>
      </div>
      {courses.length > 0 ? (
        <div className="course-grid">
          {courses.map((c) => (
            <CourseTile key={c.id} course={c} onOpen={onOpenCourse} />
          ))}
        </div>
      ) : (
        <section className="panel">
          <p className="topbar-sub">No courses have been assigned to your account yet.</p>
        </section>
      )}
    </div>
  );
}
