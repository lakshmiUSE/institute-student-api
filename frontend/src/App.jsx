import { useCallback, useEffect, useState } from "react";
import { api, getRole, getToken, setRole, setToken } from "./api.js";
import AuthGate from "./components/AuthGate.jsx";

import AdminLayout from "./admin/AdminLayout.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import StudentsPanel from "./admin/StudentsPanel.jsx";
import AcademicsPanel from "./admin/AcademicsPanel.jsx";
import ActivitiesPanel from "./admin/ActivitiesPanel.jsx";

import StudentLayout from "./student/StudentLayout.jsx";
import StudentDashboard from "./student/StudentDashboard.jsx";
import StudentProfile from "./student/StudentProfile.jsx";
import StudentCourses from "./student/StudentCourses.jsx";
import StudentAttendance from "./student/StudentAttendance.jsx";
import StudentFees from "./student/StudentFees.jsx";
import StudentExaminations from "./student/StudentExaminations.jsx";
import StudentResults from "./student/StudentResults.jsx";
import StudentNotifications from "./student/StudentNotifications.jsx";

export default function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [role, setCurrentRole] = useState(getRole());
  const [adminTab, setAdminTab] = useState("dashboard");
  const [studentTab, setStudentTab] = useState("dashboard");
  const [toasts, setToasts] = useState([]);

  // Admin state
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [feePayments, setFeePayments] = useState([]);

  // Student state
  const [studentDashboard, setStudentDashboard] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [studentCourses, setStudentCourses] = useState([]);
  const [studentAttendance, setStudentAttendance] = useState([]);
  const [studentFees, setStudentFees] = useState(null);
  const [studentExaminations, setStudentExaminations] = useState([]);
  const [studentResults, setStudentResults] = useState([]);
  const [studentNotifications, setStudentNotifications] = useState([]);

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
    setAuthed(false);
  }

  const refreshAll = useCallback(async () => {
    if (!getToken()) return;
    try {
      if (getRole() === "student") {
        const [dash, me, co, at, fe, ex, res, notifs] = await Promise.all([
          api.getStudentDashboard(),
          api.getStudentMe(),
          api.getStudentCourses(),
          api.getStudentAttendance(),
          api.getStudentFees(),
          api.getStudentExaminations(),
          api.getStudentExamResults(),
          api.getStudentNotifications(),
        ]);
        setStudentDashboard(dash);
        setStudentProfile(me);
        setStudentCourses(co);
        setStudentAttendance(at);
        setStudentFees(fe);
        setStudentExaminations(ex);
        setStudentResults(res);
        setStudentNotifications(notifs);
        return;
      }

      const [st, co, ba, en, at, fp] = await Promise.all([
        api.listStudents(),
        api.listCourses(),
        api.listBatches(),
        api.listEnrollments(),
        api.listAttendance(),
        api.listFeePayments(),
      ]);
      setStudents(st);
      setCourses(co);
      setBatches(ba);
      setEnrollments(en);
      setAttendance(at);
      setFeePayments(fp);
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

  if (!authed) {
    return (
      <AuthGate
        onAuthenticated={(nextRole) => {
          setCurrentRole(nextRole);
          setAdminTab("dashboard");
          setStudentTab("dashboard");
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
          onSelectTab={setStudentTab}
          onRefresh={refreshAll}
          onLogout={handleLogout}
        >
          {studentTab === "dashboard" && (
            <StudentDashboard dashboard={studentDashboard} onNavigate={setStudentTab} />
          )}
          {studentTab === "profile" && (
            <StudentProfile
              profile={studentProfile}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {studentTab === "courses" && <StudentCourses courses={studentCourses} />}
          {studentTab === "attendance" && <StudentAttendance attendance={studentAttendance} />}
          {studentTab === "fees" && <StudentFees fees={studentFees} />}
          {studentTab === "examinations" && (
            <StudentExaminations examinations={studentExaminations} />
          )}
          {studentTab === "results" && <StudentResults results={studentResults} />}
          {studentTab === "notifications" && (
            <StudentNotifications notifications={studentNotifications} />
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
            <AdminDashboard
              students={students}
              courses={courses}
              batches={batches}
              enrollments={enrollments}
              feePayments={feePayments}
              onNavigate={setAdminTab}
            />
          )}
          {adminTab === "students" && (
            <StudentsPanel
              students={students}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "academics" && (
            <AcademicsPanel
              students={students}
              courses={courses}
              batches={batches}
              enrollments={enrollments}
              onRefresh={refreshAll}
              onError={(msg) => pushToast(msg, "error")}
              onNotice={(msg) => pushToast(msg, "notice")}
            />
          )}
          {adminTab === "activities" && (
            <ActivitiesPanel
              students={students}
              courses={courses}
              batches={batches}
              enrollments={enrollments}
              attendance={attendance}
              feePayments={feePayments}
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
