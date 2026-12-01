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

export async function getSessions() {
  return tryApi(async () => {
    const d = await api.request('/auth/sessions');
    return d.sessions || [];
  }, () => [{ id: 's1', device_name: 'متصفح المعاينة', device_type: 'web', created_at: demo.DEMO_TODAY, current: true }]);
}
