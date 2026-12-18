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

const ADMIN_TAB_LIST = [
  "dashboard",
  "enrollments",
  "students",
  "programs",
  "courses",
  "groups",
  "mentors",
  "payments",
];

function parsePath(pathname, currentRole) {
  const parts = pathname.split("/").filter(Boolean);
  if (currentRole === "student") {
    if (parts[0] === "courses" && parts[1] && !Number.isNaN(Number(parts[1]))) {
      return { tab: "courses", courseId: Number(parts[1]) };
    }
    if (["dashboard", "courses", "progress", "profile"].includes(parts[0])) {
      return { tab: parts[0], courseId: null };
    }
    return { tab: "dashboard", courseId: null };
  }
  if (parts[0] === "admin" && ADMIN_TAB_LIST.includes(parts[1])) {
    return { tab: parts[1], courseId: null };
  }
  return { tab: "dashboard", courseId: null };
}

export default function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [role, setCurrentRole] = useState(getRole());
  const initialRoute = parsePath(window.location.pathname, getRole());
  const [adminTab, setAdminTab] = useState(getRole() === "admin" ? initialRoute.tab : "dashboard");
  const [studentTab, setStudentTab] = useState(getRole() === "student" ? initialRoute.tab : "dashboard");
  const [activeCourseId, setActiveCourseId] = useState(initialRoute.courseId);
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

  function navigate(path) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
  }

  function handleLogout() {
    setToken("");
    setRole("");
    setActiveCourseId(null);
    setAuthed(false);
    navigate("/");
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

  useEffect(() => {
    function onPopState() {
      const parsed = parsePath(window.location.pathname, getRole());
      if (getRole() === "student") {
        setStudentTab(parsed.tab);
        setActiveCourseId(parsed.courseId);
      } else {
        setAdminTab(parsed.tab);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function selectStudentTab(tab) {
    setActiveCourseId(null);
    setStudentTab(tab);
    navigate(`/${tab}`);
  }

  function selectAdminTab(tab) {
    setAdminTab(tab);
    navigate(`/admin/${tab}`);
  }

  function openCourseLearning(courseId) {
    setActiveCourseId(courseId);
    setStudentTab("courses");
    navigate(`/courses/${courseId}`);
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
          navigate(nextRole === "student" ? "/dashboard" : "/admin/dashboard");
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
          onSelectTab={selectStudentTab}
          onRefresh={refreshAll}
          onLogout={handleLogout}
        >
          {activeCourseId ? (
            <CourseLearningPage
              courseId={activeCourseId}
              onBack={() => selectStudentTab("courses")}
              onProgressUpdated={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          ) : (
            <>
              {studentTab === "dashboard" && (
                <StudentDashboard
                  dashboard={studentDashboard}
                  onNavigate={selectStudentTab}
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
          onSelectTab={selectAdminTab}
          onRefresh={refreshAll}
          onLogout={handleLogout}
        >
          {adminTab === "dashboard" && (
            <AdminDashboard stats={adminStats} onNavigate={selectAdminTab} />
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
