/* ============================================================
   المترافع — طبقة الاتصال بالـ API
   - عنوان الـ API من window.MOTARAFE3_API أو localStorage
   - حفظ التوكن والجلسة في localStorage
   - 401 ⇒ مسح الجلسة وإظهار شاشة الدخول
   - وضع تجريبي تلقائي عند غياب الـ API أو فشل الاتصال به
   ============================================================ */

const LS = {
  base: 'motarafe3.apiBase',
  token: 'motarafe3.token',
  refresh: 'motarafe3.refresh',
  user: 'motarafe3.user',
  workspace: 'motarafe3.workspaceId',
  demo: 'motarafe3.demoSession',
  adminDemo: 'motarafe3.adminDemo',
};

let _mode = null; // 'api' | 'demo'
let _probePromise = null;

export function getApiBase() {
  const fromWindow = typeof window !== 'undefined' ? window.MOTARAFE3_API : null;
  const fromLs = localStorage.getItem(LS.base);
  const base = (fromWindow || fromLs || '').trim();
  return base ? base.replace(/\/+$/, '') : null;
}

export function setApiBase(url) {
  if (url) localStorage.setItem(LS.base, url.replace(/\/+$/, ''));
  else localStorage.removeItem(LS.base);
  _mode = null;
  _probePromise = null;
}

export function getToken() { return localStorage.getItem(LS.token); }
export function getUser() {
  try { return JSON.parse(localStorage.getItem(LS.user) || 'null'); } catch { return null; }
}
export function getWorkspaceId() { return localStorage.getItem(LS.workspace); }

/** دمج حقول في بيانات المستخدم المحفوظة محلياً (مثل totp_enabled بعد التفعيل). */
export function updateStoredUser(patch) {
  const u = getUser();
  if (!u) return;
  localStorage.setItem(LS.user, JSON.stringify({ ...u, ...patch }));
}

/* حالة التحقق بخطوتين في الوضع التجريبي (محاكاة محلية للمعاينة فقط). */
const LS_DEMO_TOTP = 'motarafe3.demoTotp';
export function getDemoTotpEnabled() {
  try { return JSON.parse(localStorage.getItem(LS_DEMO_TOTP) || 'null') === true; } catch { return false; }
}
export function setDemoTotpEnabled(on) {
  localStorage.setItem(LS_DEMO_TOTP, on ? 'true' : 'false');
}
export function setWorkspaceId(id) {
  if (id) localStorage.setItem(LS.workspace, id);
  else localStorage.removeItem(LS.workspace);
}

export function saveSession({ access_token, refresh_token, user }) {
  if (access_token) localStorage.setItem(LS.token, access_token);
  if (refresh_token) localStorage.setItem(LS.refresh, refresh_token);
  if (user) localStorage.setItem(LS.user, JSON.stringify(user));
  localStorage.removeItem(LS.demo);
  localStorage.removeItem(LS.adminDemo);
}

export function startDemoSession() {
  localStorage.setItem(LS.demo, '1');
  localStorage.removeItem(LS.adminDemo);
  localStorage.setItem(LS.user, JSON.stringify({
    id: 'demo-user', full_name: 'أ. أحمد الشريف', phone: '0100 000 0000',
    account_type: 'office_owner',
  }));
  setWorkspaceId('demo');
}

/** جلسة تجريبية لإدارة المنصة (platform_admin) — للمعاينة فقط. */
export function startAdminDemoSession() {
  localStorage.setItem(LS.demo, '1');
  localStorage.setItem(LS.adminDemo, '1');
  localStorage.setItem(LS.user, JSON.stringify({
    id: 'admin-demo', full_name: 'إدارة منصة المترافع', phone: '0100 000 0001',
    account_type: 'platform_admin',
  }));
  localStorage.removeItem(LS.workspace);
}

export function isAdminDemoSession() { return Boolean(localStorage.getItem(LS.adminDemo)); }

export function clearSession() {
  [LS.token, LS.refresh, LS.user, LS.workspace, LS.demo, LS.adminDemo].forEach((k) => localStorage.removeItem(k));
}

export function hasSession() {
  return Boolean(getToken() || localStorage.getItem(LS.demo));
}

export function isDemoSession() { return Boolean(localStorage.getItem(LS.demo)); }

/** يحدد الوضع مرة واحدة: API متاح فعلاً أم تجريبي. */
export function detectMode() {
  if (_mode) return Promise.resolve(_mode);
  if (_probePromise) return _probePromise;
  _probePromise = (async () => {
    const base = getApiBase();
    if (!base) { _mode = 'demo'; return _mode; }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(base + '/health', { signal: ctrl.signal });
      clearTimeout(t);
      _mode = res.ok ? 'api' : 'demo';
    } catch {
      _mode = 'demo';
    }
    return _mode;
  })();
  return _probePromise;
}

export function getMode() { return _mode; }

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message || ('خطأ ' + status));
    this.status = status;
    this.body = body;
    this.code = (body && body.error && body.error.code) || null;
  }
}

/* آخر حالة حظر اشتراك رصدتها الطبقة (SUBSCRIPTION_GRACE/LOCKED) —
   بوابة الواجهة في app.js تقرأها وتستمع للحدث المرافق. */
let _subBlock = null;
export function getSubscriptionBlock() { return _subBlock; }

/** طلب HTTP إلى الـ API. يرمي ApiError، وعلى 401 يمسح الجلسة ويحوّل لشاشة الدخول. */
export async function request(path, { method = 'GET', body, auth = true, raw = false } = {}) {
  const base = getApiBase();
  if (!base) throw new ApiError(0, 'لا يوجد عنوان API مضبوط');
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = 'Bearer ' + getToken();
  const res = await fetch(base + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && auth) {
    clearSession();
    if (!location.pathname.endsWith('login.html')) {
      location.href = 'login.html?expired=1';
    }
    throw new ApiError(401, 'انتهت الجلسة');
  }
  if (raw) return res;
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const code = data && data.error && data.error.code;
    if (code === 'SUBSCRIPTION_GRACE' || code === 'SUBSCRIPTION_LOCKED') {
      _subBlock = code;
      try {
        window.dispatchEvent(new CustomEvent('motarafe3:subscription-block', { detail: { code } }));
      } catch { /* بيئة بلا نوافذ */ }
    }
    const msg = (data && (data.error?.message || data.message || data.error)) || ('خطأ ' + res.status);
    throw new ApiError(res.status, typeof msg === 'string' ? msg : 'طلب غير ناجح', data);
  }
  return data;
}

/** مسارات مساحة العمل الحالية. */
export function ws(path) {
  const id = getWorkspaceId();
  return '/workspaces/' + encodeURIComponent(id) + path;
}

/**
 * بدء الدخول. إن كان الحساب مفعّلاً للتحقق بخطوتين يعيد
 * { totp_required: true, totp_token, user } دون إنشاء أي جلسة —
 * وتُكمل الواجهة الخطوة الثانية عبر verifyTotpLogin.
 * وإلا تُحفظ الجلسة ويعيد { user }.
 */
export async function login(phone, password) {
  const data = await request('/auth/login', {
    method: 'POST', auth: false, body: { phone, password, device_type: 'web' },
  });
  if (data && data.totp_required) {
    return { totp_required: true, totp_token: data.totp_token, user: data.user };
  }
  saveSession(data);
  await pickWorkspace();
  return { user: data.user };
}

/** خطوة الدخول الثانية: رمز TOTP من التطبيق أو كود استرداد (يُستهلك). */
export async function verifyTotpLogin(totpToken, { code, recovery_code } = {}) {
  const body = { totp_token: totpToken };
  if (code) body.code = code;
  if (recovery_code) body.recovery_code = recovery_code;
  const data = await request('/auth/totp/verify', { method: 'POST', auth: false, body });
  saveSession(data);
  await pickWorkspace();
  return data.user;
}

/** بياناتي الحالية من الخادم (تشمل totp_enabled) + عضوياتي. */
export async function fetchMe() {
  return request('/auth/me');
}

export async function register(payload) {
  const data = await request('/auth/register', {
    method: 'POST', auth: false, body: payload,
  });
  saveSession(data);
  if (data.personal_workspace?.id) setWorkspaceId(data.personal_workspace.id);
  else await pickWorkspace();
  return data.user;
}

async function pickWorkspace() {
  try {
    const data = await request('/workspaces/mine');
    const list = data.workspaces || [];
    const office = list.find((w) => w.type === 'office') || list[0];
    if (office) setWorkspaceId(office.id);
  } catch { /* تُضبط لاحقاً من الإعدادات */ }
}

export async function logout() {
  try {
    if (_mode === 'api' && getToken()) await request('/auth/logout', { method: 'POST' });
  } catch { /* تجاهل */ }
  clearSession();
  location.href = 'login.html';
}
