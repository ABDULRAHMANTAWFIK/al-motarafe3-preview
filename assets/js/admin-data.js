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

/* ============================================================
   التحقق بخطوتين (TOTP — Google Authenticator) لحساب المشرف
   المسارات الفعلية في الـ Backend (auth/routes.js):
   GET /auth/me (user.totp_enabled) • POST /auth/totp/setup
   POST /auth/totp/confirm {code} • POST /auth/totp/disable {password}
   لا يوجد مسار مستقل لإعادة توليد أكواد الاسترداد — إعادة التوليد
   تتم عبر التعطيل ثم الإعداد من جديد (الـ Backend يحذف الأكواد
   القديمة ويولّد ١٠ جديدة عند التأكيد).
   في الوضع التجريبي: محاكاة محلية كاملة بنفس الأشكال.
   ============================================================ */

function demoBase32Secret() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let s = '';
  const buf = new Uint8Array(32);
  crypto.getRandomValues(buf);
  buf.forEach((b) => { s += alphabet[b % 32]; });
  return s;
}

function demoRecoveryCodes() {
  const codes = [];
  for (let i = 0; i < 10; i += 1) {
    const buf = new Uint8Array(5);
    crypto.getRandomValues(buf);
    const raw = [...buf].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    codes.push(raw.slice(0, 5) + '-' + raw.slice(5));
  }
  return codes;
}

export async function getTotpStatus() {
  return read(async () => {
    const d = await api.fetchMe();
    if (d && d.user) api.updateStoredUser({ totp_enabled: Boolean(d.user.totp_enabled) });
    return { enabled: Boolean(d && d.user && d.user.totp_enabled) };
  }, () => ({ enabled: api.getDemoTotpEnabled(), demo: true }));
}

/** بدء الإعداد: يعيد { secret, otpauth_url } — التفعيل لا يتم إلا بالتأكيد. */
export async function totpSetup() {
  return write(
    () => api.request('/auth/totp/setup', { method: 'POST', body: {} }),
    () => {
      const secret = demoBase32Secret();
      const label = encodeURIComponent('AlMotarafe3:' + demo.demoAdminUser.phone.replace(/\s/g, ''));
      return {
        secret,
        otpauth_url: `otpauth://totp/${label}?secret=${secret}&issuer=AlMotarafe3&algorithm=SHA1&digits=6&period=30`,
        enabled: false, demo: true,
      };
    },
  );
}

/** تأكيد الإعداد برمز من التطبيق: يعيد أكواد الاسترداد (تُعرض مرة واحدة). */
export async function totpConfirm(code) {
  return write(
    async () => {
      const d = await api.request('/auth/totp/confirm', { method: 'POST', body: { code } });
      api.updateStoredUser({ totp_enabled: true });
      return d;
    },
    () => {
      if (!/^\d{6}$/.test(String(code || '').replace(/\D/g, ''))) {
        throw new Error('في وضع المعاينة يُقبل أي رمز من ٦ أرقام — أدخل ٦ أرقام للمتابعة');
      }
      api.setDemoTotpEnabled(true);
      return { enabled: true, recovery_codes: demoRecoveryCodes(), demo: true };
    },
  );
}

/** تعطيل التحقق بخطوتين بكلمة المرور (يحذف السر وأكواد الاسترداد). */
export async function totpDisable(password) {
  return write(
    async () => {
      const d = await api.request('/auth/totp/disable', { method: 'POST', body: { password } });
      api.updateStoredUser({ totp_enabled: false });
      return d;
    },
    () => {
      if (!password) throw new Error('أدخل كلمة المرور للتعطيل (في المعاينة: أي كلمة مرور)');
      api.setDemoTotpEnabled(false);
      return { enabled: false, demo: true };
    },
  );
}

/* ---------- الاشتراكات والمدفوعات (المرحلة ٣) ---------- */
export async function getAdminSubscriptions(status = '') {
  return read(async () => {
    const q = status ? '?status=' + encodeURIComponent(status) : '';
    const d = await api.request('/admin/subscriptions' + q);
    return d.subscriptions || [];
  }, () => demo.demoAdminSubscriptions
    .map((s) => ({ ...s }))
    .filter((s) => !status || s.effective_status === status));
}

export async function getAdminSubscription(id) {
  return read(async () => {
    return api.request('/admin/subscriptions/' + encodeURIComponent(id));
  }, () => {
    const s = demo.demoAdminSubscriptions.find((x) => x.id === id);
    if (!s) throw new Error('الاشتراك غير موجود في بيانات المعاينة');
    const invIds = (s.invoices || []).map((i) => i.id);
    return {
      subscription: { ...s },
      items: s.items || [],
      invoices: s.invoices || [],
      payment_events: demo.demoAdminPaymentEvents.filter((e) => invIds.includes(e.invoice_id)),
    };
  });
}

export async function getAdminPayments() {
  return read(async () => {
    const d = await api.request('/admin/payments');
    return d.payment_events || [];
  }, () => demo.demoAdminPaymentEvents.slice());
}

/** تصحيح حالة فاتورة يدوياً — الاستثناءان الموثقان في الشروط فقط. */
export async function setAdminInvoiceStatus(invoiceId, status, note) {
  return write(
    () => api.request('/admin/invoices/' + encodeURIComponent(invoiceId) + '/status', {
      method: 'PATCH', body: { status, note: note || undefined },
    }),
    () => {
      for (const s of demo.demoAdminSubscriptions) {
        const inv = (s.invoices || []).find((i) => i.id === invoiceId);
        if (!inv) continue;
        inv.status = status;
        if (status === 'paid') {
          inv.paid_at = '2026-12-01T12:00';
          if (s.kind === 'workspace_plan' && inv.period_end) {
            s.status = 'active';
            s.effective_status = 'active';
            s.current_period_start = inv.period_start;
            s.current_period_end = inv.period_end;
            s.grace_ends_at = null;
          }
        }
        demo.demoAdminPaymentEvents.unshift({
          id: 'pe' + Date.now(), invoice_id: inv.id, provider: 'fawaterk',
          provider_ref: inv.fawaterk_invoice_ref || null,
          event_type: status === 'paid' ? 'admin_mark_paid' : 'admin_mark_' + status,
          payload: JSON.stringify({ note: note || null }),
          signature_valid: null, processed_at: '2026-12-01T12:00', created_at: '2026-12-01T12:00',
          invoice_amount: inv.amount_egp, invoice_status: status,
        });
        const ev = demo.demoAdminPaymentEvents.find((e) => e.invoice_id === inv.id && e.signature_valid !== null);
        if (ev) ev.invoice_status = status;
        return { invoice: inv, demo: true };
      }
      throw new Error('الفاتورة غير موجودة في بيانات المعاينة');
    },
  );
}
