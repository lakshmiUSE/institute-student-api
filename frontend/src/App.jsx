import { useCallback, useEffect, useState } from "react";
import { api, getRole, getToken, setRole, setToken } from "./api.js";
import AuthGate from "./components/AuthGate.jsx";
import StudentsPanel from "./components/StudentsPanel.jsx";
import AcademicsPanel from "./components/AcademicsPanel.jsx";
import ActivitiesPanel from "./components/ActivitiesPanel.jsx";
import StudentPortal from "./components/StudentPortal.jsx";

export default function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [role, setCurrentRole] = useState(getRole());
  const [tab, setTab] = useState("students");
  const [toasts, setToasts] = useState([]);

  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [feePayments, setFeePayments] = useState([]);

  const [studentProfile, setStudentProfile] = useState(null);
  const [studentEnrollments, setStudentEnrollments] = useState([]);
  const [studentAttendance, setStudentAttendance] = useState([]);
  const [studentFees, setStudentFees] = useState(null);
  const [studentExamResults, setStudentExamResults] = useState([]);
  const [studentReport, setStudentReport] = useState(null);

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

  const refreshAll = useCallback(async () => {
    if (!getToken()) return;
    try {
      if (getRole() === "student") {
        const [me, en, at, fe, ex, rep] = await Promise.all([
          api.getStudentMe(),
          api.getStudentEnrollments(),
          api.getStudentAttendance(),
          api.getStudentFees(),
          api.getStudentExamResults(),
          api.getStudentReportSelf(),
        ]);
        setStudentProfile(me);
        setStudentEnrollments(en);
        setStudentAttendance(at);
        setStudentFees(fe);
        setStudentExamResults(ex);
        setStudentReport(rep);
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
        setToken("");
        setRole("");
        setAuthed(false);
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
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-title">Institute Ledger</span>
          <span className="brand-sub">API: {api.baseUrl}</span>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={refreshAll}>
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setToken("");
              setRole("");
              setAuthed(false);
            }}
          >
            Sign Out
          </button>
        </div>
      </header>

      {role === "admin" && (
        <nav className="nav-strip">
          <button
            type="button"
            className={`nav-tab ${tab === "students" ? "active" : ""}`}
            onClick={() => setTab("students")}
          >
            Students & Reports
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === "academics" ? "active" : ""}`}
            onClick={() => setTab("academics")}
          >
            Courses, Batches & Enrollments
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === "activities" ? "active" : ""}`}
            onClick={() => setTab("activities")}
          >
            Attendance, Fees & Exams
          </button>
        </nav>
      )}

      <main className="main-content">
        {role === "student" ? (
          <StudentPortal
            profile={studentProfile}
            enrollments={studentEnrollments}
            attendance={studentAttendance}
            fees={studentFees}
            examResults={studentExamResults}
            report={studentReport}
            onRefresh={refreshAll}
            onError={(msg) => pushToast(msg, "error")}
            onNotice={(msg) => pushToast(msg, "notice")}
          />
        ) : (
          <>
            {tab === "students" && (
          <StudentsPanel
            students={students}
            onRefresh={refreshAll}
            onError={(msg) => pushToast(msg, "error")}
            onNotice={(msg) => pushToast(msg, "notice")}
          />
        )}

        {tab === "academics" && (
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

        {tab === "activities" && (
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
          </>
        )}
      </main>

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`toast ${t.type === "error" ? "toast-error" : ""}`}
            >
              <div className="toast-body">
                <span className="toast-tag">[{t.type === "error" ? "ERR" : "OK"}]</span>
                <span>{t.message}</span>
              </div>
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
    </div>
  );
}

