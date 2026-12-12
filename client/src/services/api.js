const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('xlnc_admin_token');
}
export function setAuthToken(token) {
  if (token) localStorage.setItem('xlnc_admin_token', token);
  else localStorage.removeItem('xlnc_admin_token');
}

export async function downloadAdminBackup() {
  const response = await fetch(`${API_BASE}/admin/export`, { headers: { Authorization: `Bearer ${getAuthToken()}` } });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `xlnc-prime-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  chatAssistant: (messages) => request('/chat', { method: 'POST', body: JSON.stringify({ messages }) }),
  getHomeSettings: () => request('/home-settings'),
  uploadHomeHero: (fd) => request('/admin/home-settings/hero', { method: 'POST', body: fd }),
  uploadHomeVideo: (fd) => request('/admin/home-settings/video', { method: 'POST', body: fd }),
  unpublishHomeVideo: () => request('/admin/home-settings/video', { method: 'DELETE' }),
  saveHomeContent: (home_content) => request('/admin/home-settings/content', { method: 'PUT', body: JSON.stringify({ home_content }) }),
  getProjects: () => request('/projects'),
  getProjectBySlug: (slug) => request(`/projects/${slug}`),
  getConstructionProgress: (projectSlug = 'all') =>
    request(`/construction-progress?projectSlug=${encodeURIComponent(projectSlug)}`),
  submitEnquiry: (payload) =>
    request('/enquiries', { method: 'POST', body: JSON.stringify(payload) }),
  adminLogin: (credentials) =>
    request('/admin/login', { method: 'POST', body: JSON.stringify(credentials) }),
  verifyAdmin: () => request('/admin/verify'),
  createProject: (fd) => request('/admin/projects', { method: 'POST', body: fd }),
  updateProject: (id, fd) => request(`/admin/projects/${id}`, { method: 'PUT', body: fd }),
  deleteProject: (id) => request(`/admin/projects/${id}`, { method: 'DELETE' }),
  uploadProjectMedia: (pid, fd) => request(`/admin/projects/${pid}/media`, { method: 'POST', body: fd }),
  deleteMedia: (id) => request(`/admin/media/${id}`, { method: 'DELETE' }),
  uploadBrochure: (pid, fd) => request(`/admin/projects/${pid}/brochure`, { method: 'POST', body: fd }),
  deleteBrochure: (pid) => request(`/admin/projects/${pid}/brochure`, { method: 'DELETE' }),
  deleteProjectVideo: (pid) => request(`/admin/projects/${pid}/video`, { method: 'DELETE' }),
  getProjectVideo: (pid) => request(`/admin/projects/${pid}/video`),
  linkProjectVideo: (pid, videoId) => request(`/admin/projects/${pid}/video/link`, { method: 'POST', body: JSON.stringify({ videoId }) }),
  publishProgressUpdate: (pid, fd) => request(`/admin/projects/${pid}/progress`, { method: 'POST', body: fd }),
  deleteProgressUpdate: (id) => request(`/admin/progress/${id}`, { method: 'DELETE' }),
  updateProgressUpdate: (id, payload) => request(`/admin/progress/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  getEnquiries: () => request('/admin/enquiries'),
  updateEnquiryStatus: (id, status) =>
    request(`/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
