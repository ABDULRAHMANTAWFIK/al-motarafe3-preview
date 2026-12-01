/* ============================================================
   المترافع — طبقة البيانات الموحدة للشاشات
   كل دالة: تحاول الـ API أولاً في وضع API، وتسقط للبيانات
   التجريبية المحلية عند أي فشل — الشاشات لا تعرف الفرق.
   ============================================================ */
import * as api from './api.js';
import * as demo from './demo-data.js';

export async function mode() { return api.detectMode(); }
export function isDemo() { return api.getMode() === 'demo'; }

async function tryApi(fn, demoFn) {
  if ((await api.detectMode()) === 'api') {
    try { return await fn(); } catch (e) {
      if (e.status === 401) throw e;
      /* حالتا السماح/القفل لا تسقطان للتجريبي أبداً — بوابة الواجهة
         في app.js تتعامل معهما (شريط سماح / شاشة قفل). */
      if (e.code === 'SUBSCRIPTION_GRACE' || e.code === 'SUBSCRIPTION_LOCKED') throw e;
      console.warn('API fallback to demo:', e.message);
    }
  }
  return demoFn();
}

/* ---------- تطبيع أشكال الـ API ---------- */
const clientName = (id) => (demo.demoClients.find((c) => c.id === id)?.full_name) || '';

function normClient(c) {
  return {
    ...c,
    code: c.code || (c.extra_data && c.extra_data.code) || '',
    job: c.job || (c.extra_data && c.extra_data.job) || '',
    cases_count: c.cases_count ?? null,
    balance: c.balance ?? null,
    last_activity: c.last_activity || '',
  };
}

function normCase(k, clientsById = {}) {
  return {
    ...k,
    subject: k.subject || k.title || '',
    type_label: k.type_label || k.case_type_name || '',
    court: k.court || k.court_name || '',
    circuit: k.circuit || '',
    status_label: k.status_label || k.status || '',
    assigned_name: k.assigned_name || '',
    client_name: k.client_name || clientsById[k.client_id] || clientName(k.client_id),
  };
}

/* ---------- الموكلون ---------- */
export async function getClients(search = '') {
  return tryApi(async () => {
    const q = search ? '?search=' + encodeURIComponent(search) : '';
    const d = await api.request(api.ws('/clients' + q));
    return (d.clients || []).map(normClient);
  }, () => demo.demoClients.slice());
}

export async function getClient(id) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/clients/' + id));
    return normClient(d.client);
  }, () => demo.demoClients.find((c) => c.id === id) || demo.demoClients[0]);
}

export async function getClientTimeline(id) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/clients/' + id + '/timeline'));
    return d.timeline || [];
  }, () => demo.demoEntries.map((e, i) => ({
    id: 'ct' + i, event_date: demo.DEMO_TODAY, title: 'قيد في ملف الموكل', description: e.html.replace(/<[^>]+>/g, ''),
  })));
}

export async function getStatement(id) {
  return tryApi(async () => {
    return api.request(api.ws('/clients/' + id + '/statement'));
  }, () => demo.demoStatement[id] || { agreements: [], entries: [], totals: { balance: 0 } });
}

/* ---------- القضايا ---------- */
export async function getCases() {
  return tryApi(async () => {
    const [casesRes, clients] = await Promise.all([
      api.request(api.ws('/cases')),
      getClients().catch(() => []),
    ]);
    const byId = {};
    (clients || []).forEach((c) => { byId[c.id] = c.full_name; });
    return (casesRes.cases || []).map((k) => normCase(k, byId));
  }, () => demo.demoCases.map((k) => ({ ...k, client_name: clientName(k.client_id) })));
}

export async function getCase(id) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/cases/' + id));
    return { ...d, case: normCase(d.case || {}), opponents: d.opponents || [], timeline: d.timeline || [] };
  }, () => {
    const k = demo.demoCases.find((x) => x.id === id) || demo.demoCases[0];
    return {
      case: { ...k, client_name: clientName(k.client_id) },
      opponents: [{ id: 'o1', name: k.opponent, role: 'defendant' }],
      timeline: demo.demoCaseTimeline[k.id] || [],
    };
  });
}

export async function getCaseDocuments(caseId) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/documents?case_id=' + encodeURIComponent(caseId)));
    return d.documents || [];
  }, () => demo.demoDocuments[caseId] || []);
}

/* ---------- الجلسات والمواعيد ---------- */
export async function getRoll(date) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/hearings/roll?date=' + encodeURIComponent(date)));
    return { hearings: d.hearings || [], holiday_warning: d.holiday_warning || null };
  }, () => ({ hearings: demo.demoRoll.slice(), holiday_warning: null }));
}

export async function getUpcomingDeadlines(days = 30) {
  return tryApi(async () => {
    const d = await api.request(api.ws('/deadlines/upcoming?days=' + days));
    return d.deadlines || [];
  }, () => demo.demoDeadlines.slice());
}

/* ---------- المهام ---------- */
export async function getMyTasks() {
  return tryApi(async () => {
    const d = await api.request(api.ws('/tasks/mine'));
    return d.tasks || [];
  }, () => demo.demoTasks.filter((t) => t.mine));
}

export async function getAllTasks() {
  return tryApi(async () => {
    const d = await api.request(api.ws('/tasks'));
    return d.tasks || [];
  }, () => demo.demoTasks.slice());
}

export async function closeTask(id) {
  if ((await api.detectMode()) === 'api') {
    return api.request(api.ws('/tasks/' + id + '/close'), { method: 'POST', body: {} });
  }
  return { ok: true, demo: true };
}

/* ---------- التوكيلات ---------- */
export async function getPoas(clientId) {
  return tryApi(async () => {
    const q = clientId ? '?client_id=' + encodeURIComponent(clientId) : '';
    const d = await api.request(api.ws('/poas' + q));
    return d.poas || [];
  }, () => demo.demoPoas.filter((p) => !clientId || p.client_id === clientId));
}

/* ---------- الحسابات ---------- */
export async function getFinanceSummary() {
  return tryApi(async () => {
    const d = await api.request(api.ws('/finance/summary'));
    return d.summary;
  }, () => demo.demoFinanceSummary);
}

/* ---------- الإشعارات ---------- */
export async function getNotifications() {
  return tryApi(async () => {
    const d = await api.request('/notifications');
    return { notifications: d.notifications || [], unread_count: d.unread_count || 0 };
  }, () => {
    const list = demo.demoNotifications.slice();
    return { notifications: list, unread_count: list.filter((n) => !n.read_at).length };
  });
}

export async function markAllRead() {
  if ((await api.detectMode()) === 'api') {
    return api.request('/notifications/read-all', { method: 'POST' });
  }
  demo.demoNotifications.forEach((n) => { n.read_at = n.read_at || new Date().toISOString(); });
  return { ok: true, demo: true };
}

/* ---------- المساحات والأعضاء والأذونات ---------- */
export async function getWorkspaces() {
  return tryApi(async () => {
    const d = await api.request('/workspaces/mine');
    return d.workspaces || [];
  }, () => [demo.demoWorkspace]);
}

export async function getMembers() {
  return tryApi(async () => {
    const d = await api.request('/workspaces/' + api.getWorkspaceId() + '/members');
    return d.members || [];
  }, () => demo.demoMembers.slice());
}

export async function addMember(payload) {
  if ((await api.detectMode()) === 'api') {
    return api.request('/workspaces/' + api.getWorkspaceId() + '/members', { method: 'POST', body: payload });
  }
  const m = {
    id: 'm' + Date.now(), user_id: 'u' + Date.now(), full_name: payload.full_name || 'عضو جديد',
    phone: payload.phone, role: payload.role, account_type: payload.role === 'secretary' ? 'secretary' : 'independent_lawyer',
    seat_price_egp: payload.seat_price_egp ?? (payload.role === 'secretary' ? 0 : 100),
    seat_payer: payload.seat_payer || 'workspace', status: 'active',
  };
  demo.demoMembers.push(m);
  return { member: m, demo: true };
}

export async function getGrants() {
  return tryApi(async () => {
    const d = await api.request('/workspaces/' + api.getWorkspaceId() + '/grants');
    return d.grants || [];
  }, () => demoGrants.slice());
}

export const demoGrants = [
  { id: 'g1', user_id: 'u5', user_name: 'هبة محمود — السكرتارية', resource_type: 'client', resource_label: 'محمود عبدالعزيز حسن', actions: ['view', 'add_document'], status: 'active' },
];

export async function addGrant(payload) {
  if ((await api.detectMode()) === 'api') {
    return api.request('/workspaces/' + api.getWorkspaceId() + '/grants', { method: 'POST', body: payload });
  }
  const g = { id: 'g' + Date.now(), status: 'active', ...payload };
  demoGrants.push(g);
  return { grant: g, demo: true };
}

/* ---------- إنشاء: موكل / قضية / جلسة / مهمة ----------
   الكتابات لا تسقط للتجريبي عند فشل الـ API (كبقية الكتابات):
   في وضع API تُرسل فعلاً وأي خطأ يظهر للمستخدم. */
export async function createClient(payload) {
  if ((await api.detectMode()) === 'api') {
    const d = await api.request(api.ws('/clients'), { method: 'POST', body: payload });
    return normClient(d.client);
  }
  const c = {
    id: 'c' + Date.now(),
    type: payload.type || 'individual',
    full_name: payload.full_name,
    national_id: payload.national_id || null,
    commercial_register: payload.commercial_register || null,
    tax_id: payload.tax_id || null,
    phone: payload.phone || '',
    whatsapp: payload.whatsapp || '',
    address: payload.address || '',
    job: (payload.extra_data && payload.extra_data.job) || '',
    code: 'C-' + (1095 + demo.demoClients.length),
    since: 'ديسمبر 2026',
    cases_count: 0, balance: 0,
    last_activity: 'أُضيف الآن من سجلّ الموكلين',
    status: 'active',
  };
  demo.demoClients.unshift(c);
  return normClient(c);
}

/* مطابقة تعارض المصالح في الوضع التجريبي — نفس قاعدة الـ Backend:
   خصم يطابق موكلاً نشطاً بالرقم القومي أو بالاسم الكامل. */
function demoConflictAlerts(opponents) {
  const alerts = [];
  for (const opp of opponents || []) {
    for (const c of demo.demoClients) {
      if (c.status !== 'active') continue;
      const byId = Boolean(opp.national_id && c.national_id && opp.national_id === c.national_id);
      const byName = c.full_name.trim().toLowerCase() === String(opp.full_name || '').trim().toLowerCase();
      if (byId || byName) {
        alerts.push({
          opponent_name: opp.full_name,
          matched_client_id: c.id,
          matched_client_name: c.full_name,
          match_type: byId ? 'national_id' : 'name',
          message: `تنبيه تعارض مصالح: الخصم «${opp.full_name}» يطابق الموكل الحالي «${c.full_name}»`,
        });
      }
    }
  }
  return alerts;
}

export async function createCase(payload) {
  if ((await api.detectMode()) === 'api') {
    const body = {
      client_id: payload.client_id,
      case_number: payload.case_number,
      case_year: payload.case_year,
      chamber: payload.chamber || undefined,
      client_role: payload.client_role || 'plaintiff',
      subject: payload.subject || undefined,
      filing_date: payload.filing_date || undefined,
      notes: payload.notes || undefined,
      opponents: (payload.opponents || []).length ? payload.opponents : undefined,
      first_hearing: payload.first_hearing || undefined,
    };
    const d = await api.request(api.ws('/cases'), { method: 'POST', body });
    const clients = await getClients().catch(() => []);
    const byId = {};
    clients.forEach((c) => { byId[c.id] = c.full_name; });
    return {
      case: normCase(d.case || {}, byId),
      opponents: d.opponents || [],
      conflict_alerts: d.conflict_alerts || [],
      first_hearing: d.first_hearing || null,
    };
  }
  const client = demo.demoClients.find((c) => c.id === payload.client_id);
  const alerts = demoConflictAlerts(payload.opponents);
  const k = {
    id: 'k' + Date.now(),
    client_id: payload.client_id,
    case_number: payload.case_number,
    case_year: payload.case_year,
    subject: payload.subject || '',
    type_label: payload.type_label || '',
    court: payload.court || '',
    circuit: payload.chamber || '',
    opponent: (payload.opponents && payload.opponents[0] && payload.opponents[0].full_name) || '',
    status: 'active', status_label: 'جارية',
    assigned_name: '',
    claim_amount: payload.claim_amount || null,
    filed_date: demo.DEMO_TODAY,
  };
  demo.demoCases.unshift(k);
  if (client) client.cases_count = (client.cases_count || 0) + 1;
  if (payload.first_hearing) {
    demo.demoRoll.push({
      id: 'h' + Date.now(),
      hearing_date: payload.first_hearing.hearing_date,
      hearing_time: payload.first_hearing.hearing_time || '',
      case_id: k.id,
      case_label: k.case_number + ' لسنة ' + k.case_year,
      subject: k.subject,
      client_name: client ? client.full_name : '',
      court: [k.court, k.circuit].filter(Boolean).join(' — '),
      assigned_name: '',
      purpose: 'أول جلسة — قُيّدت مع فتح الملف',
    });
  }
  return {
    case: { ...k, client_name: client ? client.full_name : '' },
    opponents: payload.opponents || [],
    conflict_alerts: alerts,
    first_hearing: payload.first_hearing || null,
  };
}

export async function createHearing(caseId, payload) {
  if ((await api.detectMode()) === 'api') {
    const body = {
      hearing_date: payload.hearing_date,
      hearing_time: payload.hearing_time || undefined,
      chamber: payload.chamber || undefined,
      roll_number: payload.roll_number || undefined,
    };
    return api.request(api.ws('/cases/' + caseId + '/hearings'), { method: 'POST', body });
  }
  const k = demo.demoCases.find((x) => x.id === caseId);
  const entry = {
    id: 'h' + Date.now(),
    hearing_date: payload.hearing_date,
    hearing_time: payload.hearing_time || '',
    case_id: caseId,
    case_label: k ? k.case_number + ' لسنة ' + k.case_year : '',
    subject: k ? k.subject : '',
    client_name: k ? clientName(k.client_id) : '',
    court: [payload.court || (k && k.court) || '', payload.chamber || (k && k.circuit) || ''].filter(Boolean).join(' — '),
    assigned_name: k ? k.assigned_name : '',
    purpose: payload.purpose || 'جلسة جديدة',
  };
  demo.demoRoll.push(entry);
  return { hearing: entry, holiday_warning: null };
}

export async function adjournHearing(hearingId, payload) {
  if ((await api.detectMode()) === 'api') {
    const body = {
      new_date: payload.new_date,
      new_time: payload.new_time || undefined,
      reason: payload.reason || undefined,
      result_notes: payload.result_notes || undefined,
    };
    return api.request(api.ws('/hearings/' + hearingId + '/adjourn'), { method: 'POST', body });
  }
  const entry = demo.demoRoll.find((h) => h.id === hearingId);
  if (entry) {
    entry.hearing_date = payload.new_date;
    if (payload.new_time) entry.hearing_time = payload.new_time;
    entry.purpose = (entry.purpose || 'جلسة') + ' (بعد تأجيل)';
  }
  return { hearing: entry || null, next_hearing: entry || null, holiday_warning: null };
}

export async function createTask(payload) {
  if ((await api.detectMode()) === 'api') {
    const d = await api.request(api.ws('/tasks'), { method: 'POST', body: payload });
    return d.task || d;
  }
  const member = demo.demoMembers.find((m) => m.user_id === payload.assignee_user_id);
  const k = payload.case_id ? demo.demoCases.find((x) => x.id === payload.case_id) : null;
  const t = {
    id: 'tk' + Date.now(),
    title: payload.title,
    type: payload.type || 'custom',
    description: payload.description || '',
    case_label: k ? k.case_number + ' لسنة ' + k.case_year : '',
    assignee_name: member ? member.full_name : '',
    due_at: payload.due_at || '',
    priority: payload.priority || 2,
    status: 'new', status_label: 'جديدة',
    mine: payload.assignee_user_id === 'u1',
  };
  demo.demoTasks.unshift(t);
  return t;
}

export async function getSessions() {
  return tryApi(async () => {
    const d = await api.request('/auth/sessions');
    return d.sessions || [];
  }, () => [{ id: 's1', device_name: 'متصفح المعاينة', device_type: 'web', created_at: demo.DEMO_TODAY, current: true }]);
}

/* ---------- الاشتراك والدفع (المرحلة ٣) ----------
   قراءة حالة الاشتراك في وضع API لا تسقط للتجريبي عند أي خطأ —
   الحالة تحكم بوابة السماح/القفل في app.js فلا يجوز أن تكذب.
   والكتابات (دفع/موافقة/ترقية) تُرسل فعلاً في وضع API كسائر الكتابات. */
export async function getSubscription() {
  if ((await api.detectMode()) === 'api') {
    return api.request(api.ws('/subscription'));
  }
  return demo.getDemoSubscription();
}

export async function subscriptionCheckout(cycle, paymentMethodId) {
  if ((await api.detectMode()) === 'api') {
    return api.request(api.ws('/subscription/checkout'), {
      method: 'POST', body: { cycle, payment_method_id: paymentMethodId || 2 },
    });
  }
  return demo.demoSubscriptionCheckout(cycle);
}

/** بعد إغلاق نافذة الدفع التجريبية بزر «محاكاة دفع ناجح» فقط. */
export async function completeDemoSubscriptionPayment(invoiceId) {
  return demo.demoCompleteSubscriptionPayment(invoiceId);
}

export async function setAutoRenew(enabled) {
  if ((await api.detectMode()) === 'api') {
    const d = await api.request(api.ws('/subscription/auto-renew'), {
      method: 'PATCH', body: { enabled: Boolean(enabled) },
    });
    return d.subscription;
  }
  return demo.setDemoAutoRenew(enabled);
}

export async function getPersonalUpgrade() {
  if ((await api.detectMode()) === 'api') {
    return api.request('/personal-upgrade');
  }
  return demo.getDemoPersonalUpgrade();
}

export async function upgradeCheckout(paymentMethodId) {
  if ((await api.detectMode()) === 'api') {
    return api.request('/personal-upgrade/checkout', {
      method: 'POST', body: { payment_method_id: paymentMethodId || 2 },
    });
  }
  return demo.demoUpgradeCheckout();
}

export async function completeDemoUpgradePayment() {
  return demo.demoCompleteUpgradePayment();
}

/** تبديل حالة الاشتراك التجريبية (للمعاينة فقط — يعيد الحالة الجديدة). */
export function setDemoSubStatus(status) {
  return demo.setDemoSubStatus(status);
}

/* ---------- تذاكر الدعم (جهة المستخدم) ---------- */
export async function createSupportTicket(subject, body) {
  if ((await api.detectMode()) === 'api') {
    const payload = { subject, body };
    const wsId = api.getWorkspaceId();
    if (wsId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(wsId)) {
      payload.workspace_id = wsId;
    }
    return api.request('/support/tickets', { method: 'POST', body: payload });
  }
  return { ticket: { id: 'tk-demo-' + Date.now(), subject, status: 'open' }, demo: true };
}
