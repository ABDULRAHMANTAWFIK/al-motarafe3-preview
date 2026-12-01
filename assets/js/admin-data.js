/* ============================================================
   المترافع — طبقة بيانات إدارة المنصة (Super Admin)
   كل دالة تنادي endpoint الإدارة الفعلي في الـ Backend
   (backend/src/modules/admin) في وضع API، وتعمل على عيّنات
   محلية قابلة للتعديل في الوضع التجريبي. الكتابات في وضع API
   تُرسل فعلاً وأي خطأ يظهر للمشرف — لا سقوط صامت للتجريبي.
   ============================================================ */
import * as api from './api.js';
import * as demo from './demo-admin-data.js';

async function mode() { return api.detectMode(); }

async function read(fn, demoFn) {
  if ((await mode()) === 'api') {
    try { return await fn(); } catch (e) {
      if (e.status === 401 || e.status === 403) throw e;
      console.warn('Admin API fallback to demo:', e.message);
    }
  }
  return demoFn();
}

async function write(fn, demoFn) {
  if ((await mode()) === 'api') return fn();
  return demoFn();
}

/* ---------- نظرة عامة ---------- */
export async function getStats() {
  return read(async () => {
    const d = await api.request('/admin/stats');
    return d.stats;
  }, () => ({
    workspaces_total: demo.demoAdminWorkspaces.length,
    offices: demo.demoAdminWorkspaces.filter((w) => w.type === 'office').length,
    personal_workspaces: demo.demoAdminWorkspaces.filter((w) => w.type === 'personal').length,
    users_total: 214,
    users_by_type: [
      { account_type: 'independent_lawyer', c: 141 },
      { account_type: 'office_owner', c: 38 },
      { account_type: 'secretary', c: 35 },
    ],
    verifications_pending: demo.demoVerifications.filter((u) => u.verification_status === 'pending').length,
    cases_total: demo.demoAdminWorkspaces.reduce((s, w) => s + w.cases_count, 0),
    clients_total: demo.demoAdminWorkspaces.reduce((s, w) => s + w.clients_count, 0),
    support_tickets_open: demo.demoTickets.filter((t) => t.status !== 'closed').length,
    import_requests_pending: demo.demoImports.filter((i) => ['requested', 'quoted', 'in_progress'].includes(i.status)).length,
  }));
}

/* ---------- تحققات النقابة ---------- */
export async function getVerifications(status = 'pending') {
  return read(async () => {
    const d = await api.request('/admin/verifications?status=' + encodeURIComponent(status));
    return d.users || [];
  }, () => demo.demoVerifications.filter((u) => u.verification_status === status));
}

export async function approveVerification(userId) {
  return write(
    () => api.request('/admin/verifications/' + userId + '/approve', { method: 'POST', body: {} }),
    () => {
      const u = demo.demoVerifications.find((x) => x.id === userId);
      if (u) { u.verification_status = 'approved'; u.verified_at = new Date().toISOString(); u.verified_by_name = demo.demoAdminUser.full_name; }
      return { ok: true, demo: true };
    },
  );
}

export async function rejectVerification(userId, reason) {
  return write(
    () => api.request('/admin/verifications/' + userId + '/reject', { method: 'POST', body: { reason } }),
    () => {
      const u = demo.demoVerifications.find((x) => x.id === userId);
      if (u) { u.verification_status = 'rejected'; u.verified_at = new Date().toISOString(); u.verified_by_name = demo.demoAdminUser.full_name; u.rejection_reason = reason; }
      return { ok: true, demo: true };
    },
  );
}

/* ---------- مساحات العمل ---------- */
export async function getWorkspaces(type = '') {
  return read(async () => {
    const q = type ? '?type=' + encodeURIComponent(type) : '';
    const d = await api.request('/admin/workspaces' + q);
    return d.workspaces || [];
  }, () => demo.demoAdminWorkspaces.filter((w) => !type || w.type === type));
}

/* ---------- إجازات المحاكم ---------- */
export async function getHolidays() {
  return read(async () => {
    const d = await api.request('/admin/holidays');
    return d.holidays || [];
  }, () => demo.demoHolidays.slice().sort((a, b) => a.holiday_date.localeCompare(b.holiday_date)));
}

export async function createHoliday(payload) {
  return write(
    async () => (await api.request('/admin/holidays', { method: 'POST', body: payload })).holiday,
    () => {
      const h = { id: 'ah' + Date.now(), ...payload };
      demo.demoHolidays.push(h);
      return h;
    },
  );
}

export async function deleteHoliday(id) {
  return write(
    () => api.request('/admin/holidays/' + id, { method: 'DELETE' }),
    () => {
      const i = demo.demoHolidays.findIndex((h) => h.id === id);
      if (i >= 0) demo.demoHolidays.splice(i, 1);
      return { ok: true, demo: true };
    },
  );
}

/* ---------- القوائم العامة ---------- */
export const CATALOG_KINDS = ['courts', 'case-types', 'document-categories'];

export async function getCatalog(kind) {
  return read(async () => {
    const d = await api.request('/admin/catalog/' + kind);
    return d.items || [];
  }, () => (demo.demoCatalogs[kind] || []).slice());
}

export async function createCatalogItem(kind, payload) {
  return write(
    async () => (await api.request('/admin/catalog/' + kind, { method: 'POST', body: payload })).item,
    () => {
      const item = { id: 'ac' + Date.now(), workspace_id: null, is_active: true, ...payload };
      demo.demoCatalogs[kind].push(item);
      return item;
    },
  );
}

export async function setCatalogItemActive(kind, id, isActive) {
  return write(
    async () => (await api.request('/admin/catalog/' + kind + '/' + id, { method: 'PATCH', body: { is_active: isActive } })).item,
    () => {
      const item = (demo.demoCatalogs[kind] || []).find((x) => x.id === id);
      if (item) item.is_active = isActive;
      return item;
    },
  );
}

/* ---------- تذاكر الدعم ---------- */
export async function getTickets(status = '') {
  return read(async () => {
    const q = status ? '?status=' + encodeURIComponent(status) : '';
    const d = await api.request('/admin/support/tickets' + q);
    return d.tickets || [];
  }, () => demo.demoTickets.filter((t) => !status || t.status === status)
    .map((t) => ({ ...t, messages_count: t.messages.length })));
}

export async function getTicket(id) {
  return read(async () => {
    const d = await api.request('/admin/support/tickets/' + id);
    return d;
  }, () => {
    const t = demo.demoTickets.find((x) => x.id === id);
    if (!t) throw new Error('التذكرة غير موجودة');
    const { messages, ...ticket } = t;
    return { ticket, messages };
  });
}

export async function replyTicket(id, body) {
  return write(
    () => api.request('/admin/support/tickets/' + id + '/messages', { method: 'POST', body: { body } }),
    () => {
      const t = demo.demoTickets.find((x) => x.id === id);
      if (!t) throw new Error('التذكرة غير موجودة');
      if (t.status === 'closed') throw new Error('التذكرة مغلقة — غيّر حالتها أولاً لإعادة فتحها');
      t.messages.push({
        id: 'tm' + Date.now(), sender_user_id: demo.demoAdminUser.id,
        sender_name: demo.demoAdminUser.full_name, sender_type: 'platform_admin',
        body, created_at: new Date().toISOString(),
      });
      if (t.status === 'open') t.status = 'waiting_user';
      t.updated_at = new Date().toISOString();
      return { ok: true, demo: true, ticket_status: t.status };
    },
  );
}

export async function setTicketStatus(id, status) {
  return write(
    async () => (await api.request('/admin/support/tickets/' + id + '/status', { method: 'PATCH', body: { status } })).ticket,
    () => {
      const t = demo.demoTickets.find((x) => x.id === id);
      if (t) { t.status = status; t.updated_at = new Date().toISOString(); }
      return t;
    },
  );
}

/* ---------- طلبات الاستيراد ---------- */
export async function getImports(status = '') {
  return read(async () => {
    const q = status ? '?status=' + encodeURIComponent(status) : '';
    const d = await api.request('/admin/imports' + q);
    return d.import_requests || [];
  }, () => demo.demoImports.filter((i) => !status || i.status === status));
}

export async function updateImport(id, patch) {
  return write(
    async () => (await api.request('/admin/imports/' + id, { method: 'PATCH', body: patch })).import_request,
    () => {
      const r = demo.demoImports.find((x) => x.id === id);
      if (r) { Object.assign(r, patch); r.updated_at = new Date().toISOString(); }
      return r;
    },
  );
}

/* ---------- توليد الإشعارات ---------- */
export async function generateNotifications() {
  return write(
    () => api.request('/admin/notifications/generate', { method: 'POST', body: {} }),
    () => ({
      ok: true, demo: true, created: 5, skipped_duplicates: 3, workspaces: demo.demoAdminWorkspaces.filter((w) => w.is_active).length,
      by_type: { hearing_reminder: 2, deadline_reminder: 1, task_overdue: 1, poa_expiring_soon: 1 },
    }),
  );
}
