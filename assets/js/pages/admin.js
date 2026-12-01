/* ============================================================
   المترافع — إدارة المنصة (Super Admin)
   لوحة صاحب المنصة: نظرة عامة، تحققات النقابة، مساحات العمل،
   إجازات المحاكم، القوائم العامة، تذاكر الدعم، طلبات الاستيراد،
   وتشغيل توليد الإشعارات. كل الشاشات مربوطة بوحدة الإدارة
   الفعلية في الـ Backend (/admin) أو بعيّنات تجريبية محلية.
   الدخول: حساب platform_admin فقط — المستخدم العادي لا يصل هنا.
   ============================================================ */
import * as api from '../api.js';
import * as adm from '../admin-data.js';
import { esc, toast, fmtDate, fmtDateTime, money, statusMark } from '../app.js';
import { openForm, val } from '../forms.js';

/* ---------- حارس الدخول ---------- */
const mode = await api.detectMode();
const user = api.getUser();
if (!api.hasSession()) {
  location.href = 'login.html';
  await new Promise(() => {}); // إيقاف صامت أثناء التحويل
}
if (mode === 'api') {
  if (!user || user.account_type !== 'platform_admin') {
    location.href = 'index.html';
    await new Promise(() => {}); // إيقاف صامت أثناء التحويل
  }
} else if (!api.isAdminDemoSession()) {
  // وضع المعاينة: قسم الإدارة له دخول تجريبي خاص — نعرض شاشة حظر
  // واضحة هنا (لا ارتداد لشاشة الدخول حتى لا تحدث حلقة توجيه).
  document.body.classList.add('demo-mode');
  document.body.insertAdjacentHTML('afterbegin', `
  <div class="sheet-wrap login-wrap"><div class="sheet">
    <header class="letterhead" style="justify-content:center">
      <div class="lh-center">
        <div class="lh-brand">المترافع<span class="dot">.</span></div>
        <div class="lh-office">إدارة المنصة — دخول مقيد</div>
      </div>
    </header>
    <div class="empty-note" style="margin-top:22px">
      قسم إدارة المنصة متاح لحساب مشرف المنصة (platform_admin) فقط، ولا يظهر لمستخدمي المكاتب.
      في وضع المعاينة يمكنك الدخول التجريبي للإدارة لاستعراضه.
    </div>
    <div class="demo-enter" style="display:block;margin-top:16px">
      <button class="btn gold" type="button" id="blocked-admin-enter" style="width:100%;justify-content:center">دخول تجريبي لإدارة المنصة</button>
      <button class="btn ghost" type="button" id="blocked-office-enter" style="width:100%;justify-content:center;margin-top:10px">العودة إلى سجلّ المكتب</button>
    </div>
  </div></div>
  <div class="demo-badge"><span class="pulse"></span> وضع المعاينة — بيانات تجريبية</div>`);
  document.getElementById('blocked-admin-enter').addEventListener('click', () => {
    api.startAdminDemoSession();
    location.reload();
  });
  document.getElementById('blocked-office-enter').addEventListener('click', () => {
    api.startDemoSession();
    location.href = 'index.html';
  });
  await new Promise(() => {}); // إيقاف صامت — شاشة الحظر معروضة
}
if (mode === 'demo') document.body.classList.add('demo-mode');

/* ---------- تسميات ---------- */
const ACCOUNT_TYPES = {
  office_owner: 'صاحب مكتب محاماة', independent_lawyer: 'محامٍ مستقل',
  secretary: 'سكرتير', platform_admin: 'إدارة المنصة',
};
const TICKET_STATUS = { open: 'مفتوحة', in_progress: 'قيد المعالجة', waiting_user: 'بانتظار المستخدم', closed: 'مغلقة' };
const IMPORT_STATUS = { requested: 'مُقدَّم', quoted: 'مُسعَّر', in_progress: 'جارٍ التنفيذ', done: 'منجز', cancelled: 'ملغي' };
const NOTIF_TYPES = {
  hearing_reminder: 'تذكير جلسة غداً', deadline_reminder: 'تذكير ميعاد إجرائي',
  task_overdue: 'مهمة متأخرة', poa_expired: 'توكيل منتهٍ', poa_expiring_soon: 'توكيل يقترب انتهاؤه',
};
const CATALOG_LABELS = { courts: 'المحاكم', 'case-types': 'أنواع القضايا', 'document-categories': 'تصنيفات المستندات' };

const SECTIONS = [
  { id: 'overview', folio: '٠١', label: 'نظرة عامة' },
  { id: 'verifications', folio: '٠٢', label: 'تحققات النقابة' },
  { id: 'workspaces', folio: '٠٣', label: 'مساحات العمل' },
  { id: 'holidays', folio: '٠٤', label: 'إجازات المحاكم' },
  { id: 'catalogs', folio: '٠٥', label: 'القوائم العامة' },
  { id: 'tickets', folio: '٠٦', label: 'تذاكر الدعم' },
  { id: 'imports', folio: '٠٧', label: 'طلبات الاستيراد' },
  { id: 'generate', folio: '٠٨', label: 'توليد الإشعارات' },
];

/* ---------- الهيكل ---------- */
document.body.insertAdjacentHTML('afterbegin', `
<div class="sheet-wrap"><div class="sheet admin-sheet">
  <header class="admin-masthead">
    <div class="am-seal">إدارة<br>المنصة</div>
    <div class="am-center">
      <div class="am-brand">المترافع<span class="dot">.</span> — إدارة المنصة</div>
      <div class="am-sub">لوحة تحكم صاحب المنصة في كل المكاتب والحسابات — ليست سجلّ مكتب</div>
    </div>
    <div class="am-side">
      المشرف: ${esc(user.full_name || '')}<br>
      <a href="index.html">سجلّ المكتب ←</a> ·
      <a href="#" id="admin-logout">تسجيل الخروج</a>
    </div>
  </header>
  <nav class="index-nav admin-nav">
    ${SECTIONS.map((s) => `<a href="#${s.id}" data-sec="${s.id}"><span class="folio">${s.folio}</span> ${s.label}</a>`).join('')}
  </nav>
  <div class="mode-line" role="note">
    <span>وضع المعاينة — بيانات تجريبية: إجراءات الإدارة هنا تنعكس على عيّنات محلية فقط. عند ربط الـ API بحساب مشرف منصة تُنفَّذ على بيانات المنصة الحقيقية.</span>
  </div>
  <main id="admin-main"><div class="loading-note">جارٍ فتح سجلّ الإدارة...</div></main>
  <footer class="colophon">
    <span><span class="brand-line">المترافع</span> — إدارة المنصة</span>
    <span class="preview-note" id="admin-foot-note">بيانات تجريبية للعرض فقط</span>
  </footer>
</div></div>
<div class="demo-badge"><span class="pulse"></span> وضع المعاينة — بيانات تجريبية</div>
<div class="toast" id="toast" role="status"></div>`);

if (mode === 'api') {
  const note = document.getElementById('admin-foot-note');
  if (note) note.textContent = 'متصل بخادم المنصة — بيانات حقيقية';
  const line = document.querySelector('.mode-line');
  if (line) line.style.display = 'none';
}
document.getElementById('admin-logout').addEventListener('click', (e) => { e.preventDefault(); api.logout(); });

const main = document.getElementById('admin-main');
let current = (location.hash || '#overview').slice(1);
if (!SECTIONS.some((s) => s.id === current)) current = 'overview';

function paintNav() {
  document.querySelectorAll('.admin-nav a').forEach((a) => {
    a.classList.toggle('on', a.getAttribute('data-sec') === current);
  });
}
window.addEventListener('hashchange', () => {
  const next = (location.hash || '#overview').slice(1);
  if (SECTIONS.some((s) => s.id === next) && next !== current) {
    current = next;
    render();
  }
});

async function render() {
  paintNav();
  main.innerHTML = '<div class="loading-note">جارٍ التحميل...</div>';
  try {
    await RENDERERS[current](main);
  } catch (err) {
    main.innerHTML = `<div class="empty-note">تعذّر تحميل هذا القسم: ${esc(err.message || 'خطأ غير معروف')}</div>`;
  }
}

function dayline(title, ref) {
  return `<div class="dayline"><div class="d-date">${esc(title)}</div><div class="d-ref">${ref || ''}</div></div>`;
}

/* ---------- ١) نظرة عامة ---------- */
async function renderOverview(el) {
  const s = await adm.getStats();
  const byType = (s.users_by_type || []).map((r) =>
    `<li><div class="k-when">${esc(ACCOUNT_TYPES[r.account_type] || r.account_type)}</div>
     <div class="k-what">عدد الحسابات المسجلة من هذا النوع</div>
     <div class="k-left">${r.c} حساب</div></li>`).join('');
  el.innerHTML = `
    ${dayline('نظرة عامة على المنصة', 'أرقام حية من قاعدة بيانات المنصة')}
    <section class="daybook" aria-label="أرقام المنصة">
      <div class="db-cell"><div class="db-num" data-count="${s.workspaces_total}">0</div>
        <div class="db-label">مساحة عمل</div><div class="db-note">${s.offices} مكتباً + ${s.personal_workspaces} شخصية</div></div>
      <div class="db-cell"><div class="db-num" data-count="${s.users_total}">0</div>
        <div class="db-label">مستخدم مسجل</div><div class="db-note">بكل أنواع الحسابات</div></div>
      <div class="db-cell ${s.verifications_pending ? 'alert' : ''}"><div class="db-num" data-count="${s.verifications_pending}">0</div>
        <div class="db-label">تحقق نقابة معلّق</div><div class="db-note"><a href="#verifications">مراجعة الطابور ←</a></div></div>
      <div class="db-cell"><div class="db-num" data-count="${s.cases_total}">0</div>
        <div class="db-label">قضية على المنصة</div><div class="db-note">لدى ${s.clients_total} موكلاً</div></div>
    </section>
    <div class="cols" style="margin-top:26px">
      <div>
        <div class="sec-title"><span class="no">أ</span><h2>تنبيهات تشغيلية</h2><span class="line"></span></div>
        <ul class="kept">
          <li><div class="k-when">تذاكر دعم مفتوحة</div><div class="k-what">بانتظار رد الإدارة أو المستخدم</div>
            <div class="k-left" style="color:var(--wine)">${s.support_tickets_open} تذكرة</div></li>
          <li><div class="k-when">طلبات استيراد جارية</div><div class="k-what">مُقدَّمة أو مُسعَّرة أو قيد التنفيذ</div>
            <div class="k-left" style="color:var(--gold-deep)">${s.import_requests_pending} طلب</div></li>
          <li><div class="k-when">تحققات معلّقة</div><div class="k-what">حسابات محامين بانتظار قرار القبول أو الرفض</div>
            <div class="k-left" style="color:var(--wine)">${s.verifications_pending} طلب</div></li>
        </ul>
      </div>
      <div class="side">
        <div class="sec-title"><span class="no">ب</span><h2>المستخدمون حسب النوع</h2><span class="line"></span></div>
        <ul class="kept">${byType || '<li><span class="k-what">لا بيانات</span></li>'}</ul>
      </div>
    </div>`;
  animateAdminCounters(el);
}

function animateAdminCounters(root) {
  root.querySelectorAll('[data-count]').forEach((c) => {
    c.textContent = Number(c.getAttribute('data-count') || 0).toLocaleString('en-US');
  });
}

/* ---------- ٢) تحققات النقابة ---------- */
let verifStatus = 'pending';
async function renderVerifications(el) {
  const users = await adm.getVerifications(verifStatus);
  const tabs = [['pending', 'قيد المراجعة'], ['approved', 'مقبول'], ['rejected', 'مرفوض']]
    .map(([v, l]) => `<button type="button" class="btn small ${verifStatus === v ? 'gold' : 'ghost'}" data-vtab="${v}">${l}</button>`).join('');
  el.innerHTML = `
    ${dayline('تحققات النقابة', 'قرارات القبول والرفض تُحفظ في سجلّ التدقيق بالمنصة')}
    <div class="toolbar">${tabs}<span class="spacer"></span><span>المعروض: <b>${users.length}</b></span></div>
    ${users.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>المحامي</th><th>نوع الحساب</th><th>رقم القيد بالنقابة</th><th>كارنيه النقابة</th><th>تاريخ الطلب</th><th>الحالة</th>${verifStatus === 'pending' ? '<th>قرار الإدارة</th>' : '<th>قرار بواسطة</th>'}</tr></thead>
      <tbody>${users.map((u, i) => `
        <tr>
          <td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(u.full_name)}<span class="t-sub">${esc(u.phone || '')}${u.email ? ' — ' + esc(u.email) : ''}</span></td>
          <td>${esc(ACCOUNT_TYPES[u.account_type] || u.account_type)}</td>
          <td>${esc(u.bar_number || '—')}</td>
          <td>${u.bar_card_document_id ? 'مرفق بالحساب' : '<span style="color:var(--wine)">غير مرفق</span>'}</td>
          <td>${fmtDate(u.created_at)}</td>
          <td>${statusMark(u.verification_status, { pending: 'قيد المراجعة', approved: 'مقبول', rejected: 'مرفوض' }[u.verification_status])}</td>
          ${verifStatus === 'pending' ? `<td>
            <button class="btn small gold" type="button" data-approve="${u.id}">قبول</button>
            <button class="btn small danger" type="button" data-reject="${u.id}">رفض</button></td>`
          : `<td>${esc(u.verified_by_name || '—')}<span class="t-sub">${u.verified_at ? fmtDate(u.verified_at) : ''}</span></td>`}
        </tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا حسابات في هذه الحالة الآن</div>'}`;

  el.querySelectorAll('[data-vtab]').forEach((b) => b.addEventListener('click', () => {
    verifStatus = b.getAttribute('data-vtab');
    renderVerifications(el);
  }));
  el.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await adm.approveVerification(b.getAttribute('data-approve'));
      toast('قُبل التحقق وفُعّل الحساب');
      renderVerifications(el);
    } catch (e) { toast(e.message || 'تعذّر القبول', true); }
  }));
  el.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-reject');
    const u = users.find((x) => x.id === id);
    openForm({
      title: 'رفض تحقق — ' + (u ? u.full_name : ''),
      submitLabel: 'تأكيد الرفض',
      body: `<div class="f-field"><label>سبب الرفض (إلزامي — يُحفظ في سجلّ التدقيق)</label>
        <textarea class="inp" id="rej-reason" rows="3" required minlength="3" placeholder="مثال: صورة الكارنيه غير واضحة — يُعاد رفعها"></textarea></div>`,
      onSubmit: async (form) => {
        const reason = val(form, '#rej-reason');
        if (reason.length < 3) throw new Error('سبب الرفض إلزامي (٣ أحرف على الأقل)');
        await adm.rejectVerification(id, reason);
        toast('رُفض التحقق وسُجّل السبب');
        renderVerifications(el);
      },
    });
  }));
}

/* ---------- ٣) مساحات العمل ---------- */
let wsType = '';
async function renderWorkspaces(el) {
  const list = await adm.getWorkspaces(wsType);
  el.innerHTML = `
    ${dayline('مساحات العمل على المنصة', 'مكاتب ومساحات شخصية — بلا أي وصول لمحتوى ملفاتها')}
    <div class="toolbar">
      <label style="font-weight:600">النوع:</label>
      <select class="inp" id="ws-type" style="width:auto">
        <option value="" ${wsType === '' ? 'selected' : ''}>الكل</option>
        <option value="office" ${wsType === 'office' ? 'selected' : ''}>مكاتب محاماة</option>
        <option value="personal" ${wsType === 'personal' ? 'selected' : ''}>مساحات شخصية</option>
      </select>
      <span class="spacer"></span><span>الإجمالي: <b>${list.length}</b></span>
    </div>
    ${list.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>مساحة العمل</th><th>النوع</th><th>المالك</th><th>أعضاء</th><th>قضايا</th><th>موكلون</th><th>الحالة</th><th>منذ</th></tr></thead>
      <tbody>${list.map((w, i) => `
        <tr><td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(w.name)}</td>
          <td>${w.type === 'office' ? 'مكتب محاماة' : 'شخصية'}</td>
          <td>${esc(w.owner_name || '')}<span class="t-sub">${esc(w.owner_phone || '')}</span></td>
          <td>${w.members_count}</td><td>${w.cases_count}</td><td>${w.clients_count}</td>
          <td>${statusMark(w.is_active ? 'active' : 'expired', w.is_active ? 'نشطة' : 'موقوفة')}</td>
          <td>${fmtDate(w.created_at)}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا مساحات عمل بهذا النوع</div>'}`;
  el.querySelector('#ws-type').addEventListener('change', (e) => { wsType = e.target.value; renderWorkspaces(el); });
}

/* ---------- ٤) إجازات المحاكم ---------- */
async function renderHolidays(el) {
  const holidays = await adm.getHolidays();
  el.innerHTML = `
    ${dayline('إجازات المحاكم الرسمية', 'تُستخدم في تنبيهات التأجيل وحساب المواعيد على المنصة كلها')}
    <div class="ledger-box">
      <h3>إضافة إجازة رسمية</h3>
      <form id="holiday-form">
        <div class="f-grid">
          <div class="f-field"><label>تاريخ الإجازة</label><input class="inp" id="hol-date" type="date" required></div>
          <div class="f-field"><label>اسم الإجازة</label><input class="inp" id="hol-name" type="text" required minlength="2" placeholder="مثال: عيد الفطر المبارك"></div>
        </div>
        <div class="modal-actions"><button class="btn gold" type="submit">قيد الإجازة</button></div>
      </form>
    </div>
    ${holidays.length ? `<div class="ledger-scroll"><table class="ledger" style="margin-top:18px">
      <thead><tr><th class="serial">م</th><th>التاريخ</th><th>الإجازة</th><th></th></tr></thead>
      <tbody>${holidays.map((h, i) => `
        <tr><td class="serial">${i + 1}</td><td class="t-strong">${fmtDate(h.holiday_date)}</td>
        <td>${esc(h.name)}</td>
        <td><button class="btn small danger" type="button" data-del-holiday="${h.id}">حذف</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا إجازات مقيدة</div>'}`;
  el.querySelector('#holiday-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = { holiday_date: val(el, '#hol-date'), name: val(el, '#hol-name') };
    if (!payload.holiday_date || payload.name.length < 2) { toast('أكمل تاريخ الإجازة واسمها', true); return; }
    try {
      await adm.createHoliday(payload);
      toast('قُيّدت الإجازة الرسمية');
      renderHolidays(el);
    } catch (err) { toast(err.message || 'تعذّر قيد الإجازة', true); }
  });
  el.querySelectorAll('[data-del-holiday]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await adm.deleteHoliday(b.getAttribute('data-del-holiday'));
      toast('حُذفت الإجازة');
      renderHolidays(el);
    } catch (err) { toast(err.message || 'تعذّر الحذف', true); }
  }));
}

/* ---------- ٥) القوائم العامة ---------- */
let catalogKind = 'courts';
async function renderCatalogs(el) {
  const items = await adm.getCatalog(catalogKind);
  const tabs = adm.CATALOG_KINDS.map((k) =>
    `<button type="button" class="btn small ${catalogKind === k ? 'gold' : 'ghost'}" data-ctab="${k}">${CATALOG_LABELS[k]}</button>`).join('');
  el.innerHTML = `
    ${dayline('القوائم العامة للمنصة', 'صفوف مشتركة بين كل المكاتب — التعطيل لا يحذف حتى لا تنكسر سجلات مرتبطة')}
    <div class="toolbar">${tabs}</div>
    <div class="ledger-box">
      <h3>إضافة إلى ${CATALOG_LABELS[catalogKind]}</h3>
      <form id="catalog-form">
        <div class="f-grid">
          <div class="f-field"><label>الاسم</label><input class="inp" id="cat-name" type="text" required minlength="2" placeholder="اسم العنصر الجديد"></div>
          ${catalogKind === 'courts' ? '<div class="f-field"><label>المحافظة</label><input class="inp" id="cat-gov" type="text" placeholder="مثال: بني سويف"></div>' : ''}
        </div>
        <div class="modal-actions"><button class="btn gold" type="submit">إضافة للقائمة</button></div>
      </form>
    </div>
    ${items.length ? `<div class="ledger-scroll"><table class="ledger" style="margin-top:18px">
      <thead><tr><th class="serial">م</th><th>الاسم</th>${catalogKind === 'courts' ? '<th>المحافظة</th>' : ''}<th>الحالة</th><th></th></tr></thead>
      <tbody>${items.map((it, i) => `
        <tr><td class="serial">${i + 1}</td><td class="t-strong">${esc(it.name)}</td>
        ${catalogKind === 'courts' ? `<td>${esc(it.governorate || '—')}</td>` : ''}
        <td>${statusMark(it.is_active ? 'active' : 'expired', it.is_active ? 'مفعّل' : 'معطّل')}</td>
        <td><button class="btn small ${it.is_active ? 'danger' : 'gold'}" type="button" data-toggle-cat="${it.id}" data-active="${it.is_active ? '1' : '0'}">${it.is_active ? 'تعطيل' : 'تفعيل'}</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">القائمة فارغة</div>'}`;
  el.querySelectorAll('[data-ctab]').forEach((b) => b.addEventListener('click', () => {
    catalogKind = b.getAttribute('data-ctab');
    renderCatalogs(el);
  }));
  el.querySelector('#catalog-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = { name: val(el, '#cat-name') };
    if (payload.name.length < 2) { toast('اسم العنصر قصير', true); return; }
    if (catalogKind === 'courts') { const g = val(el, '#cat-gov'); if (g) payload.governorate = g; }
    try {
      await adm.createCatalogItem(catalogKind, payload);
      toast('أُضيف العنصر إلى القائمة العامة');
      renderCatalogs(el);
    } catch (err) { toast(err.message || 'تعذّرت الإضافة', true); }
  });
  el.querySelectorAll('[data-toggle-cat]').forEach((b) => b.addEventListener('click', async () => {
    const next = b.getAttribute('data-active') !== '1';
    try {
      await adm.setCatalogItemActive(catalogKind, b.getAttribute('data-toggle-cat'), next);
      toast(next ? 'فُعّل العنصر' : 'عُطّل العنصر (يبقى في السجلات المرتبطة)');
      renderCatalogs(el);
    } catch (err) { toast(err.message || 'تعذّر تغيير الحالة', true); }
  }));
}

/* ---------- ٦) تذاكر الدعم ---------- */
let ticketStatus = '';
let openTicketId = null;
async function renderTickets(el) {
  if (openTicketId) return renderTicketDetail(el, openTicketId);
  const tickets = await adm.getTickets(ticketStatus);
  const tabs = [['', 'الكل'], ['open', 'مفتوحة'], ['in_progress', 'قيد المعالجة'], ['waiting_user', 'بانتظار المستخدم'], ['closed', 'مغلقة']]
    .map(([v, l]) => `<button type="button" class="btn small ${ticketStatus === v ? 'gold' : 'ghost'}" data-ttab="${v}">${l}</button>`).join('');
  el.innerHTML = `
    ${dayline('تذاكر الدعم — جهة الإدارة', 'رد الإدارة على تذكرة مفتوحة ينقلها تلقائياً إلى «بانتظار المستخدم»')}
    <div class="toolbar">${tabs}<span class="spacer"></span><span>المعروض: <b>${tickets.length}</b></span></div>
    ${tickets.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>موضوع التذكرة</th><th>من</th><th>مساحة العمل</th><th>رسائل</th><th>الحالة</th><th>آخر تحديث</th></tr></thead>
      <tbody>${tickets.map((t, i) => `
        <tr class="clickable" data-open-ticket="${t.id}" style="cursor:pointer">
          <td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(t.subject)}</td>
          <td>${esc(t.user_name || '')}<span class="t-sub">${esc(t.user_phone || '')}</span></td>
          <td>${esc(t.workspace_name || '—')}</td>
          <td>${t.messages_count ?? ''}</td>
          <td>${statusMark(t.status, TICKET_STATUS[t.status])}</td>
          <td>${fmtDateTime(t.updated_at)}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا تذاكر بهذه الحالة</div>'}`;
  el.querySelectorAll('[data-ttab]').forEach((b) => b.addEventListener('click', () => {
    ticketStatus = b.getAttribute('data-ttab');
    renderTickets(el);
  }));
  el.querySelectorAll('[data-open-ticket]').forEach((r) => r.addEventListener('click', () => {
    openTicketId = r.getAttribute('data-open-ticket');
    renderTickets(el);
  }));
}

async function renderTicketDetail(el, id) {
  const { ticket, messages } = await adm.getTicket(id);
  el.innerHTML = `
    ${dayline('تذكرة دعم', `<button class="btn small ghost" type="button" id="ticket-back">→ كل التذاكر</button>`)}
    <div class="ledger-box">
      <h3>${esc(ticket.subject)}</h3>
      <div class="checkline">
        <span>من: <b>${esc(ticket.user_name || '')}</b> (${esc(ticket.user_phone || '')})</span>
        <span>مساحة العمل: <b>${esc(ticket.workspace_name || '—')}</b></span>
        <span>فُتحت: <b>${fmtDateTime(ticket.created_at)}</b></span>
      </div>
      <div class="f-field" style="max-width:320px">
        <label>حالة التذكرة</label>
        <select class="inp" id="ticket-status">
          ${Object.entries(TICKET_STATUS).map(([v, l]) => `<option value="${v}" ${ticket.status === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
    </div>
    <ul class="notif-list" style="margin-top:18px">
      ${messages.map((m) => `
        <li class="${m.sender_type === 'platform_admin' ? '' : 'unread'}">
          <span class="n-dot"></span>
          <div class="n-body"><b>${esc(m.sender_name || '')}</b> — ${m.sender_type === 'platform_admin' ? 'إدارة المنصة' : 'المستخدم'}<br>${esc(m.body)}</div>
          <span class="n-time">${esc(fmtDateTime(m.created_at))}</span>
        </li>`).join('')}
    </ul>
    <div class="ledger-box">
      <h3>رد إدارة المنصة</h3>
      <form id="ticket-reply-form">
        <div class="f-field"><label>نص الرد</label>
          <textarea class="inp" id="ticket-reply" rows="3" required placeholder="اكتب رد الإدارة على صاحب التذكرة"></textarea></div>
        <div class="modal-actions"><button class="btn gold" type="submit">إرسال الرد</button></div>
      </form>
    </div>`;
  el.querySelector('#ticket-back').addEventListener('click', () => { openTicketId = null; renderTickets(el); });
  el.querySelector('#ticket-status').addEventListener('change', async (e) => {
    try {
      await adm.setTicketStatus(id, e.target.value);
      toast('حُدّثت حالة التذكرة');
      renderTicketDetail(el, id);
    } catch (err) { toast(err.message || 'تعذّر تغيير الحالة', true); }
  });
  el.querySelector('#ticket-reply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = val(el, '#ticket-reply');
    if (!body) { toast('اكتب نص الرد أولاً', true); return; }
    try {
      await adm.replyTicket(id, body);
      toast('أُرسل رد الإدارة');
      renderTicketDetail(el, id);
    } catch (err) { toast(err.message || 'تعذّر إرسال الرد', true); }
  });
}

/* ---------- ٧) طلبات الاستيراد ---------- */
let importStatus = '';
async function renderImports(el) {
  const list = await adm.getImports(importStatus);
  const tabs = [['', 'الكل'], ...Object.entries(IMPORT_STATUS)]
    .map(([v, l]) => `<button type="button" class="btn small ${importStatus === v ? 'gold' : 'ghost'}" data-itab="${v}">${l}</button>`).join('');
  el.innerHTML = `
    ${dayline('طلبات استيراد البيانات', 'خدمة إدارية مدفوعة برسم رمزي — التسعير والحالة من الإدارة فقط')}
    <div class="toolbar">${tabs}<span class="spacer"></span><span>المعروض: <b>${list.length}</b></span></div>
    ${list.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>مساحة العمل</th><th>مقدّم الطلب</th><th>الحالة</th><th>الرسم المسعّر</th><th>ملاحظات</th><th>تاريخ الطلب</th><th></th></tr></thead>
      <tbody>${list.map((r, i) => `
        <tr><td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(r.workspace_name || '')}</td>
          <td>${esc(r.requested_by_name || '')}<span class="t-sub">${esc(r.requested_by_phone || '')}</span></td>
          <td>${statusMark(r.status, IMPORT_STATUS[r.status])}</td>
          <td class="amount">${r.quoted_fee_egp != null ? money(r.quoted_fee_egp) + ' ج' : '— لم يُسعَّر'}</td>
          <td>${esc(r.notes || '—')}</td>
          <td>${fmtDate(r.created_at)}</td>
          <td><button class="btn small" type="button" data-edit-import="${r.id}">تسعير / حالة</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا طلبات استيراد بهذه الحالة</div>'}`;
  el.querySelectorAll('[data-itab]').forEach((b) => b.addEventListener('click', () => {
    importStatus = b.getAttribute('data-itab');
    renderImports(el);
  }));
  el.querySelectorAll('[data-edit-import]').forEach((b) => b.addEventListener('click', () => {
    const r = list.find((x) => x.id === b.getAttribute('data-edit-import'));
    if (!r) return;
    openForm({
      title: 'طلب استيراد — ' + (r.workspace_name || ''),
      submitLabel: 'حفظ التسعير والحالة',
      body: `
        <div class="f-grid">
          <div class="f-field"><label>الرسم المسعّر (جنيه)</label>
            <input class="inp" id="imp-fee" type="number" min="0" step="0.01" value="${r.quoted_fee_egp ?? ''}" placeholder="مثال: 750"></div>
          <div class="f-field"><label>حالة الطلب</label>
            <select class="inp" id="imp-status">
              ${Object.entries(IMPORT_STATUS).map(([v, l]) => `<option value="${v}" ${r.status === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select></div>
        </div>
        <div class="f-field"><label>ملاحظات الإدارة</label>
          <textarea class="inp" id="imp-notes" rows="2" maxlength="2000">${esc(r.notes || '')}</textarea></div>`,
      onSubmit: async (form) => {
        const feeRaw = val(form, '#imp-fee');
        const patch = { status: val(form, '#imp-status'), notes: val(form, '#imp-notes') };
        if (feeRaw !== '') {
          const fee = Number(feeRaw);
          if (!Number.isFinite(fee) || fee < 0) throw new Error('الرسم يجب أن يكون رقماً غير سالب');
          patch.quoted_fee_egp = fee;
          if (patch.status === 'requested') patch.status = 'quoted';
        }
        await adm.updateImport(r.id, patch);
        toast('حُفظ تسعير طلب الاستيراد وحالته');
        renderImports(el);
      },
    });
  }));
}

/* ---------- ٨) توليد الإشعارات ---------- */
async function renderGenerate(el) {
  el.innerHTML = `
    ${dayline('توليد الإشعارات التلقائية', 'نفس مهمة npm run notify المجدولة — تشغيل يدوي عند الحاجة')}
    <div class="ledger-box">
      <h3>تشغيل التوليد الآن</h3>
      <p style="font-size:14px;color:var(--ink-2);margin-bottom:12px">
        يفحص كل مساحات العمل ويولّد: تذكير جلسة غداً، ميعاد إجرائي خلال ٣ أيام أو متأخر،
        مهمة متأخرة، توكيل منتهٍ أو ينتهي خلال ٣٠ يوماً — مع منع التكرار في اليوم نفسه.
      </p>
      <div class="modal-actions"><button class="btn gold" type="button" id="gen-run">تشغيل توليد الإشعارات</button></div>
      <div id="gen-result"></div>
    </div>`;
  el.querySelector('#gen-run').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'جارٍ التوليد...';
    try {
      const r = await adm.generateNotifications();
      const byType = Object.entries(r.by_type || {}).map(([t, c]) =>
        `<li><div class="k-when">${esc(NOTIF_TYPES[t] || t)}</div><div class="k-left">${c} إشعار</div></li>`).join('');
      el.querySelector('#gen-result').innerHTML = `
        <div class="form-ok show" style="margin-top:14px">
          اكتمل التوليد: أُنشئ <b>${r.created ?? 0}</b> إشعاراً جديداً، وتُجاوز <b>${r.skipped_duplicates ?? 0}</b> مكرراً،
          عبر <b>${r.workspaces ?? 0}</b> مساحة عمل.
        </div>
        ${byType ? `<ul class="kept" style="margin-top:10px">${byType}</ul>` : ''}`;
      toast('اكتمل توليد الإشعارات');
    } catch (err) {
      toast(err.message || 'تعذّر تشغيل التوليد', true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'تشغيل توليد الإشعارات';
    }
  });
}

const RENDERERS = {
  overview: renderOverview,
  verifications: renderVerifications,
  workspaces: renderWorkspaces,
  holidays: renderHolidays,
  catalogs: renderCatalogs,
  tickets: renderTickets,
  imports: renderImports,
  generate: renderGenerate,
};

render();
