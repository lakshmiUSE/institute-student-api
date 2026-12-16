import { useCallback, useEffect, useState } from "react";
import { api, getRole, getToken, setRole, setToken } from "./api.js";
import AuthGate from "./components/AuthGate.jsx";

import AdminLayout from "./admin/AdminLayout.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import EnrollmentsPanel from "./admin/EnrollmentsPanel.jsx";
import StudentsPanel from "./admin/StudentsPanel.jsx";
import ProgramsPanel from "./admin/ProgramsPanel.jsx";
import CoursesPanel from "./admin/CoursesPanel.jsx";
import GroupsPanel from "./admin/GroupsPanel.jsx";
import MentorsPanel from "./admin/MentorsPanel.jsx";
import PaymentsPanel from "./admin/PaymentsPanel.jsx";

import StudentLayout from "./student/StudentLayout.jsx";
import StudentDashboard from "./student/StudentDashboard.jsx";
import StudentCourses from "./student/StudentCourses.jsx";
import CourseLearningPage from "./student/CourseLearningPage.jsx";
import StudentProgress from "./student/StudentProgress.jsx";
import StudentProfile from "./student/StudentProfile.jsx";

export default function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [role, setCurrentRole] = useState(getRole());
  const [adminTab, setAdminTab] = useState("dashboard");
  const [studentTab, setStudentTab] = useState("dashboard");
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Admin state
  const [adminStats, setAdminStats] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [groups, setGroups] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [payments, setPayments] = useState([]);

  // Student state
  const [studentDashboard, setStudentDashboard] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [studentPrograms, setStudentPrograms] = useState([]);
  const [studentCourses, setStudentCourses] = useState([]);

  const pushToast = useCallback((message, type = "notice") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  function handleLogout() {
    setToken("");
    setRole("");
    setActiveCourseId(null);
    setAuthed(false);
  }

  const refreshAll = useCallback(async () => {
    if (!getToken()) return;
    try {
      if (getRole() === "student") {
        const [dash, prof, progs, co] = await Promise.all([
          api.getStudentDashboard(),
          api.getStudentProfile(),
          api.getStudentPrograms(),
          api.getStudentCourses(),
        ]);
        setStudentDashboard(dash);
        setStudentProfile(prof);
        setStudentPrograms(progs);
        setStudentCourses(co);
        return;
      }

      const [stats, enr, st, progs, co, cats, grps, ments, pays] = await Promise.all([
        api.getAdminDashboard(),
        api.listAdminEnrollments(),
        api.listAdminStudents(),
        api.listAdminPrograms(),
        api.listAdminCourses(),
        api.listAdminCategories(),
        api.listAdminGroups(),
        api.listAdminMentors(),
        api.listAdminPayments(),
      ]);
      setAdminStats(stats);
      setEnrollments(enr);
      setStudents(st);
      setPrograms(progs);
      setCourses(co);
      setCategories(cats);
      setGroups(grps);
      setMentors(ments);
      setPayments(pays);
    } catch (err) {
      if (err.message.toLowerCase().includes("credentials")) {
        handleLogout();
      } else {
        pushToast(err.message, "error");
      }
    }
  }, [pushToast]);

  useEffect(() => {
    if (authed) {
      refreshAll();
    }
  }, [authed, refreshAll]);

  function openCourseLearning(courseId) {
    setActiveCourseId(courseId);
    setStudentTab("courses");
  }

  if (!authed) {
    return (
      <AuthGate
        onAuthenticated={(nextRole) => {
          setCurrentRole(nextRole);
          setAdminTab("dashboard");
          setStudentTab("dashboard");
          setActiveCourseId(null);
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <>
      {role === "student" ? (
        <StudentLayout
          profile={studentProfile}
          activeTab={studentTab}
          onSelectTab={(tab) => {
            setActiveCourseId(null);
            setStudentTab(tab);
          }}
          onRefresh={refreshAll}
          onLogout={handleLogout}
        >
          {activeCourseId ? (
            <CourseLearningPage
              courseId={activeCourseId}
              onBack={() => setActiveCourseId(null)}
              onProgressUpdated={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          ) : (
            <>
              {studentTab === "dashboard" && (
                <StudentDashboard
                  dashboard={studentDashboard}
                  onNavigate={setStudentTab}
                  onOpenCourse={openCourseLearning}
                />
              )}
              {studentTab === "courses" && (
                <StudentCourses courses={studentCourses} onOpenCourse={openCourseLearning} />
              )}
              {studentTab === "progress" && (
                <StudentProgress
                  programs={studentPrograms}
                  courses={studentCourses}
                  onOpenCourse={openCourseLearning}
                />
              )}
              {studentTab === "profile" && (
                <StudentProfile
                  profile={studentProfile}
                  onRefresh={refreshAll}
                  onError={(msg) => pushToast(msg, "error")}
                  onNotice={(msg) => pushToast(msg, "notice")}
                />
              )}
            </>
          )}
        </StudentLayout>
      ) : (
        <AdminLayout
          activeTab={adminTab}
          onSelectTab={setAdminTab}
          onRefresh={refreshAll}
          onLogout={handleLogout}
        >
          {adminTab === "dashboard" && (
            <AdminDashboard stats={adminStats} onNavigate={setAdminTab} />
          )}
          {adminTab === "enrollments" && (
            <EnrollmentsPanel
              enrollments={enrollments}
              programs={programs}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "students" && (
            <StudentsPanel
              students={students}
              programs={programs}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "programs" && (
            <ProgramsPanel
              programs={programs}
              courses={courses}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "courses" && (
            <CoursesPanel
              courses={courses}
              categories={categories}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "groups" && (
            <GroupsPanel
              groups={groups}
              mentors={mentors}
              students={students}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "mentors" && (
            <MentorsPanel
              mentors={mentors}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "payments" && (
            <PaymentsPanel
              payments={payments}
              enrollments={enrollments}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
        </AdminLayout>
      )}

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type === "error" ? "toast-error" : ""}`}>
              <span>{t.message}</span>
              <button
                type="button"
                className="toast-close"
                aria-label="Close notification"
                onClick={() => dismissToast(t.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
