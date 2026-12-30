import axios from 'axios';
import { session } from './session';

export const API_BASE = `${import.meta.env.VITE_API_URL || ''}/api/v1`;

export const http = axios.create({ baseURL: API_BASE, timeout: 30000 });

http.interceptors.request.use((config) => {
  const s = session.get();
  if (s.accessToken) config.headers.Authorization = `Bearer ${s.accessToken}`;
  if (s.schoolId && !config.headers['X-School-Id']) config.headers['X-School-Id'] = s.schoolId;
  if (s.yearId && !config.headers['X-Academic-Year']) config.headers['X-Academic-Year'] = s.yearId;
  if (s.language) config.headers['Accept-Language'] = s.language;
  return config;
});

// One refresh at a time; concurrent 401s wait for it.
let refreshing = null;
async function refreshTokens() {
  const { refreshToken } = session.get();
  const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken }, { timeout: 30000 });
  // Logged out while the answer was on its way: do not log in again.
  if (session.get().refreshToken === refreshToken) session.set({ accessToken: data.data.accessToken, refreshToken: data.data.refreshToken });
}

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { response, config } = error;
    // A refused file download carries its error code inside a file.
    if (response?.data instanceof Blob)
      response.data = await response.data
        .text()
        .then(JSON.parse)
        .catch(() => null);
    const { accessToken, refreshToken } = session.get();
    if (response?.status !== 401 || !accessToken) return Promise.reject(normalize(error));
    if (config._retried || !refreshToken) {
      session.clear('SESSION_EXPIRED');
      return Promise.reject(normalize(error));
    }
    config._retried = true;
    try {
      refreshing = refreshing || refreshTokens().finally(() => (refreshing = null));
      await refreshing;
    } catch (err) {
      // Only a clear "no" from the server ends the session. When the connection drops or the server restarts, the
      // user stays logged in and sees "no internet, try again".
      const refused = err.response && err.response.status < 500 && err.response.status !== 429;
      // Another tab may have refreshed at the same moment: use its new tokens.
      const renewed = session.get().refreshToken && session.get().refreshToken !== refreshToken;
      if (!renewed) {
        if (refused) session.clear('SESSION_EXPIRED');
        return Promise.reject(refused ? normalize(error) : normalize(err));
      }
    }
    return http(config);
  },
);

// Every error becomes { code, params, fields, status } so screens can translate it.
export function normalize(error) {
  const e = new Error(error.message);
  const body = error.response?.data?.error;
  // A server that is restarting, or the proxy in front of it, answers 502–504: to the user that is a connection problem.
  const unreachable = !error.response || [502, 503, 504].includes(error.response.status);
  e.status = error.response?.status ?? 0;
  e.code = unreachable ? 'NETWORK' : body?.code || 'INTERNAL';
  e.params = body?.params || {};
  e.fields = body?.fields || {};
  return e;
}

// Photos and Excel files need longer than 30 s on a slow connection.
const forBody = (body, config) => (body instanceof FormData ? { timeout: 120000, ...config } : config);

// Extra settings for one request: the academic year it is about, when that is not the one on screen.
export const inYear = (yearId) => (yearId ? { headers: { 'X-Academic-Year': yearId } } : undefined);

// The name in a Content-Disposition header: attachment; filename="class-1.xlsx"; filename*=UTF-8''%E0%A4%95.xlsx (the second
// one holds every script, so it comes first). Empty when there is none.
export function fileName(header) {
  const coded = /filename\*\s*=\s*UTF-8'[^']*'([^;\s]+)/i.exec(header ?? '');
  try {
    if (coded) return decodeURIComponent(coded[1]);
  } catch {
    // written wrongly: the plain name
  }
  const plain = /filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;\s]+))/i.exec(header ?? '');
  return plain ? (plain[2] ?? plain[1].replace(/\\(.)/g, '$1')) : '';
}

export const api = {
  get: (url, params, config) => http.get(url, { ...config, params }).then((r) => r.data),
  post: (url, body, config) => http.post(url, body, forBody(body, config)).then((r) => r.data),
  put: (url, body, config) => http.put(url, body, forBody(body, config)).then((r) => r.data),
  patch: (url, body, config) => http.patch(url, body, config).then((r) => r.data),
  delete: (url) => http.delete(url).then((r) => r.data),
  // Authenticated file download (Excel exports), under the name the server gives it.
  async download(url, params, filename, config) {
    const res = await http.get(url, { ...config, params, responseType: 'blob', timeout: 120000 });
    const href = URL.createObjectURL(res.data);
    const a = Object.assign(document.createElement('a'), { href, download: fileName(res.headers['content-disposition']) || filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Some phones start reading the file only after this function has returned.
    setTimeout(() => URL.revokeObjectURL(href), 60000);
  },
};
