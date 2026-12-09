const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export function getToken() {
  return localStorage.getItem("ims_token") || sessionStorage.getItem("ims_token") || "";
}

export function setToken(token, remember = true) {
  localStorage.removeItem("ims_token");
  sessionStorage.removeItem("ims_token");
  if (token) {
    (remember ? localStorage : sessionStorage).setItem("ims_token", token);
  }
}

export function getRole() {
  return localStorage.getItem("ims_role") || sessionStorage.getItem("ims_role") || "admin";
}

export function setRole(role, remember = true) {
  localStorage.removeItem("ims_role");
  sessionStorage.removeItem("ims_role");
  if (role) {
    (remember ? localStorage : sessionStorage).setItem("ims_role", role);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof URLSearchParams)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = data?.detail || `Request failed (${res.status})`;
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }
  return data;
}

export const api = {
  baseUrl: API_BASE,

  registerAdmin: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  loginAdmin: (username, password) =>
    request("/auth/login", {
      method: "POST",
      body: new URLSearchParams({ username, password }),
    }),

  registerStudentAccount: (payload) =>
    request("/auth/student/register", { method: "POST", body: JSON.stringify(payload) }),

  loginStudent: (studentId, password, rememberMe = false) =>
    request("/auth/student/login", {
      method: "POST",
      body: new URLSearchParams({
        username: studentId,
        password,
        remember_me: String(rememberMe),
      }),
    }),

  forgotStudentPassword: (payload) =>
    request("/auth/student/forgot-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Students & Reports
  listStudents: () => request("/students"),
  createStudent: (payload) =>
    request("/students", { method: "POST", body: JSON.stringify(payload) }),
  updateStudent: (id, payload) =>
    request(`/students/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deactivateStudent: (id) => request(`/students/${id}`, { method: "DELETE" }),
  getStudentReport: (id) => request(`/students/${id}/report`),

  // Courses, Batches, Enrollments
  listCourses: () => request("/courses"),
  createCourse: (payload) =>
    request("/courses", { method: "POST", body: JSON.stringify(payload) }),
  listBatches: () => request("/batches"),
  createBatch: (payload) =>
    request("/batches", { method: "POST", body: JSON.stringify(payload) }),
  listEnrollments: () => request("/enrollments"),
  createEnrollment: (payload) =>
    request("/enrollments", { method: "POST", body: JSON.stringify(payload) }),

  // Attendance, Fees, Exams
  listAttendance: () => request("/attendance"),
  markAttendance: (payload) =>
    request("/attendance", { method: "POST", body: JSON.stringify(payload) }),
  listFeePayments: () => request("/fees/payments"),
  recordFeePayment: (payload) =>
    request("/fees/payments", { method: "POST", body: JSON.stringify(payload) }),
  getFeeSummary: (enrollmentId) => request(`/fees/enrollments/${enrollmentId}`),
  createExam: (payload) =>
    request("/examinations", { method: "POST", body: JSON.stringify(payload) }),
  addExamMark: (examId, payload) =>
    request(`/examinations/${examId}/marks`, { method: "POST", body: JSON.stringify(payload) }),
  listExamResults: (examId) => request(`/examinations/${examId}/results`),

  // Student Portal
  getStudentDashboard: () => request("/student/dashboard"),
  getStudentMe: () => request("/student/me"),
  updateStudentMe: (payload) =>
    request("/student/me", { method: "PUT", body: JSON.stringify(payload) }),
  getStudentCourses: () => request("/student/courses"),
  getStudentAttendance: () => request("/student/attendance"),
  getStudentFees: () => request("/student/fees"),
  getStudentExaminations: () => request("/student/examinations"),
  getStudentExamResults: () => request("/student/exams/results"),
  getStudentNotifications: () => request("/student/notifications"),
  getStudentReportSelf: () => request("/student/report"),
};

