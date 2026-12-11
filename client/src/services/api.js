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

function bunnyRequest(method, url, headers, body = null, onProgress = null) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, String(value)));
    if (onProgress && xhr.upload) xhr.upload.onprogress = onProgress;
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr);
      else {
        const error = new Error(`Video upload request failed (${xhr.status}).`);
        error.status = xhr.status;
        reject(error);
      }
    };
    xhr.onerror = () => reject(new Error('Network connection interrupted during video upload.'));
    xhr.ontimeout = () => reject(new Error('Video upload request timed out.'));
    xhr.timeout = 120000;
    xhr.send(body);
  });
}

function encodeTusMetadata(value) {
  return btoa(unescape(encodeURIComponent(value)));
}

const TUS_ENDPOINT = 'https://video.bunnycdn.com/tusupload';
const TUS_VERSION = '1.0.0';
const TUS_CHUNK_SIZE = 8 * 1024 * 1024;

export async function uploadProjectVideo({ projectId, file, title, onProgress }) {
  if (!file) throw new Error('Choose a video first.');
  const projectKey = `xlnc_bunny_upload_${projectId}`;
  const fingerprint = `${file.name}:${file.size}:${file.lastModified}`;
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(projectKey) || 'null'); } catch { saved = null; }

  let credentials;
  if (saved && saved.fingerprint === fingerprint) {
    credentials = await request(`/admin/projects/${projectId}/video-upload/${saved.videoId}/credentials`, { method: 'POST', body: JSON.stringify({}) });
  } else {
    if (saved) throw new Error('A different video upload is unfinished. Resume it with the same file or remove the pending upload first.');
    credentials = await request(`/admin/projects/${projectId}/video-upload`, {
      method: 'POST',
      body: JSON.stringify({ title, fileName: file.name, mimeType: file.type || 'video/mp4', sizeBytes: file.size }),
    });
    saved = { fingerprint, videoId: credentials.videoId, uploadUrl: '', fileName: file.name };
    sessionStorage.setItem(projectKey, JSON.stringify(saved));
  }

  if (!saved.uploadUrl) {
    const metadata = `filetype ${encodeTusMetadata(file.type || 'video/mp4')} title ${encodeTusMetadata(title || file.name)}`;
    const create = await bunnyRequest('POST', TUS_ENDPOINT, {
      'Tus-Resumable': TUS_VERSION,
      'Upload-Length': file.size,
      'Upload-Metadata': metadata,
      AuthorizationSignature: credentials.signature,
      AuthorizationExpire: credentials.expirationTime,
      VideoId: credentials.videoId,
      LibraryId: credentials.libraryId,
    });
    const location = create.getResponseHeader('Location');
    if (!location) throw new Error('Video service did not return a resumable upload link.');
    saved.uploadUrl = new URL(location, TUS_ENDPOINT).toString();
    sessionStorage.setItem(projectKey, JSON.stringify(saved));
  }
  const uploadUrl = saved.uploadUrl;

  let offset = 0;
  let retries = 0;
  let authRefreshes = 0;
  while (offset < file.size) {
    try {
      const authHeaders = {
        'Tus-Resumable': TUS_VERSION,
        AuthorizationSignature: credentials.signature,
        AuthorizationExpire: credentials.expirationTime,
        VideoId: credentials.videoId,
        LibraryId: credentials.libraryId,
      };
      const head = await bunnyRequest('HEAD', uploadUrl, authHeaders);
      offset = Number(head.getResponseHeader('Upload-Offset') || 0);
      if (!Number.isFinite(offset) || offset < 0 || offset > file.size) throw new Error('Video service returned an invalid resume position.');
      if (offset === file.size) break;

      const end = Math.min(offset + TUS_CHUNK_SIZE, file.size);
      const chunk = file.slice(offset, end);
      await bunnyRequest('PATCH', uploadUrl, {
        ...authHeaders,
        'Content-Type': 'application/offset+octet-stream',
        'Upload-Offset': offset,
      }, chunk, (event) => {
        if (event.lengthComputable) onProgress?.(Math.min(99, Math.round(((offset + event.loaded) / file.size) * 100)));
      });
      offset = end;
      retries = 0;
      onProgress?.(Math.min(99, Math.round((offset / file.size) * 100)));
    } catch (error) {
      if (retries > 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.min(1000 * (2 ** retries), 15000)));
      retries += 1;
      if ((error.status === 401 || error.status === 403) && authRefreshes < 2) {
        credentials = await request(`/admin/projects/${projectId}/video-upload/${saved.videoId}/credentials`, { method: 'POST', body: JSON.stringify({}) });
        authRefreshes += 1;
      }
    }
  }

  const result = await request(`/admin/projects/${projectId}/video-upload/${saved.videoId}/complete`, { method: 'POST', body: JSON.stringify({}) });
  sessionStorage.removeItem(projectKey);
  onProgress?.(100);
  return result;
}

export function clearProjectVideoUpload(projectId) {
  sessionStorage.removeItem(`xlnc_bunny_upload_${projectId}`);
}

export const api = {
  getHomeSettings: () => request('/home-settings'),
  uploadHomeHero: (fd) => request('/admin/home-settings/hero', { method: 'POST', body: fd }),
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
