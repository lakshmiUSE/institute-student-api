const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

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

  // Auth
  login: (identifier, password, role, rememberMe = false) =>
    request("/auth/login", {
      method: "POST",
      body: new URLSearchParams({
        username: identifier,
        password,
        role,
        remember_me: String(rememberMe),
      }),
    }),
  getMe: () => request("/auth/me"),
  logout: () => request("/auth/logout", { method: "POST" }),

  // Public Enrollment
  getPublicCategories: () => request("/categories"),
  getPublicPrograms: () => request("/programs"),
  submitPublicEnrollment: (payload) =>
    request("/enrollments", { method: "POST", body: JSON.stringify(payload) }),

  // Student Portal
  getStudentDashboard: () => request("/student/dashboard"),
  getStudentProfile: () => request("/student/profile"),
  updateStudentProfile: (payload) =>
    request("/student/profile", { method: "PATCH", body: JSON.stringify(payload) }),
  getStudentPrograms: () => request("/student/programs"),
  getStudentCourses: () => request("/student/courses"),
  getStudentCourseDetail: (courseId) => request(`/student/courses/${courseId}`),
  getStudentCourseLessons: (courseId) => request(`/student/courses/${courseId}/lessons`),
  markLessonProgress: (lessonId, isCompleted = true) =>
    request(`/student/lessons/${lessonId}/progress`, {
      method: "PUT",
      body: JSON.stringify({ is_completed: isCompleted }),
    }),

  // Admin Dashboard
  getAdminDashboard: () => request("/admin/dashboard"),

  // Admin Enrollments
  listAdminEnrollments: (statusFilter = "", search = "") => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status_filter", statusFilter);
    if (search) params.set("search", search);
    const qs = params.toString();
    return request(`/admin/enrollments${qs ? `?${qs}` : ""}`);
  },
  updateEnrollmentStatus: (id, payload) =>
    request(`/admin/enrollments/${id}/status`, { method: "PATCH", body: JSON.stringify(payload) }),
  createStudentAccount: (id, payload) =>
    request(`/admin/enrollments/${id}/create-account`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Admin Students
  listAdminStudents: () => request("/admin/students"),
  getAdminStudent: (id) => request(`/admin/students/${id}`),
  updateAdminStudent: (id, payload) =>
    request(`/admin/students/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  assignStudentProgram: (id, programId) =>
    request(`/admin/students/${id}/enrollments`, {
      method: "POST",
      body: JSON.stringify({ program_id: programId }),
    }),

  // Admin Categories
  listAdminCategories: () => request("/admin/categories"),
  createCategory: (payload) =>
    request("/admin/categories", { method: "POST", body: JSON.stringify(payload) }),
  updateCategory: (id, payload) =>
    request(`/admin/categories/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, { method: "DELETE" }),

  // Admin Courses & Lessons
  listAdminCourses: (categoryId = "") =>
    request(`/admin/courses${categoryId ? `?category_id=${categoryId}` : ""}`),
  createCourse: (payload) =>
    request("/admin/courses", { method: "POST", body: JSON.stringify(payload) }),
  updateCourse: (id, payload) =>
    request(`/admin/courses/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteCourse: (id) => request(`/admin/courses/${id}`, { method: "DELETE" }),
  listCourseLessons: (courseId) => request(`/admin/courses/${courseId}/lessons`),
  createLesson: (courseId, payload) =>
    request(`/admin/courses/${courseId}/lessons`, { method: "POST", body: JSON.stringify(payload) }),
  deleteLesson: (lessonId) => request(`/admin/lessons/${lessonId}`, { method: "DELETE" }),

  // Admin Programs
  listAdminPrograms: () => request("/admin/programs"),
  createProgram: (payload) =>
    request("/admin/programs", { method: "POST", body: JSON.stringify(payload) }),
  updateProgram: (id, payload) =>
    request(`/admin/programs/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteProgram: (id) => request(`/admin/programs/${id}`, { method: "DELETE" }),
  addProgramCourse: (programId, payload) =>
    request(`/admin/programs/${programId}/courses`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  removeProgramCourse: (programId, courseId) =>
    request(`/admin/programs/${programId}/courses/${courseId}`, { method: "DELETE" }),

  // Admin Groups & Mentors
  listAdminGroups: () => request("/admin/groups"),
  createGroup: (payload) =>
    request("/admin/groups", { method: "POST", body: JSON.stringify(payload) }),
  updateGroup: (id, payload) =>
    request(`/admin/groups/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteGroup: (id) => request(`/admin/groups/${id}`, { method: "DELETE" }),
  addGroupMembers: (groupId, studentIds) =>
    request(`/admin/groups/${groupId}/members`, {
      method: "POST",
      body: JSON.stringify({ student_ids: studentIds }),
    }),
  removeGroupMember: (groupId, studentId) =>
    request(`/admin/groups/${groupId}/members/${studentId}`, { method: "DELETE" }),
  assignGroupMentor: (groupId, mentorId) =>
    request(`/admin/groups/${groupId}/mentor`, {
      method: "PUT",
      body: JSON.stringify({ mentor_id: mentorId }),
    }),

  listAdminMentors: () => request("/admin/mentors"),
  createMentor: (payload) =>
    request("/admin/mentors", { method: "POST", body: JSON.stringify(payload) }),
  updateMentor: (id, payload) =>
    request(`/admin/mentors/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteMentor: (id) => request(`/admin/mentors/${id}`, { method: "DELETE" }),

  // Admin Payments
  listAdminPayments: () => request("/admin/payments"),
  createPayment: (payload) =>
    request("/admin/payments", { method: "POST", body: JSON.stringify(payload) }),
  updatePaymentStatus: (id, paymentStatus) =>
    request(`/admin/payments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ payment_status: paymentStatus }),
    }),
};
