/* ============================================================
   المترافع — إدارة المنصة (Super Admin)
   لوحة صاحب المنصة: نظرة عامة، تحققات النقابة، مساحات العمل،
   إجازات المحاكم، القوائم العامة، تذاكر الدعم، طلبات الاستيراد،
   توليد الإشعارات، الأمان والتحقق بخطوتين، والاشتراكات والمدفوعات
   (المرحلة ٣: حالات فعلية، فواتير، أحداث دفع، تصحيح حالات).
   كل الشاشات مربوطة بوحدة الإدارة الفعلية في الـ Backend (/admin)
   أو بعيّنات تجريبية محلية.
   الدخول: حساب platform_admin فقط — المستخدم العادي لا يصل هنا.
   ============================================================ */
import * as api from '../api.js';
import * as adm from '../admin-data.js';
import { esc, toast, fmtDate, fmtDateTime, money, statusMark, SUB_STATUS_LABEL, INVOICE_STATUS_LABEL } from '../app.js';
import { openForm, val } from '../forms.js';
import { drawQr } from '../qr.js';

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
      <button class="btn ghost" type="button" id="blocked-office-enter" style="width:100%;justify-content:center;margin-top:10px">العودة إلى تطبيق المكتب</button>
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

/* ============================================================
   بوابة التحقق بخطوتين الإلزامية لحساب مشرف المنصة
   اللوحة خاصة بصاحب المنصة وحده: لا يُفتح أي قسم إدارة قبل
   تفعيل التحقق بخطوتين (Google Authenticator) على حسابه.
   حالة التفعيل من الخادم (GET /auth/me ⇒ user.totp_enabled)
   أو من محاكاة المعاينة المحلية في الوضع التجريبي.
   ============================================================ */
async function adminTotpEnabled() {
  if (mode === 'demo') return api.getDemoTotpEnabled();
  try {
    const d = await api.fetchMe();
    if (d && d.user) {
      api.updateStoredUser({ totp_enabled: Boolean(d.user.totp_enabled) });
      return Boolean(d.user.totp_enabled);
    }
  } catch { /* عند تعذّر الوصول للخادم نعتمد البيانات المحفوظة عند الدخول */ }
  return Boolean(user && user.totp_enabled);
}

if (!(await adminTotpEnabled())) {
  document.body.insertAdjacentHTML('afterbegin', `
  <div class="sheet-wrap login-wrap"><div class="sheet">
    <header class="letterhead" style="justify-content:center">
      <div class="lh-center">
        <div class="lh-brand">المترافع<span class="dot">.</span></div>
        <div class="lh-office">إدارة المنصة — خطوة أمان إلزامية قبل الدخول</div>
      </div>
    </header>
    <div id="totp-gate-body" style="margin-top:18px"></div>
    <div class="checkline" style="margin-top:16px">
      <span>المشرف: ${esc(user.full_name || '')}</span>
      <a href="#" id="gate-logout">تسجيل الخروج</a>
    </div>
  </div></div>
  <div class="demo-badge"><span class="pulse"></span> وضع المعاينة — بيانات تجريبية</div>
  <div class="toast" id="toast" role="status"></div>`);
  document.getElementById('gate-logout').addEventListener('click', (e) => { e.preventDefault(); api.logout(); });
  wireTotpSetup(document.getElementById('totp-gate-body'), {
    mandatory: true,
    onEnabled: () => location.reload(),
  });
  await new Promise(() => {}); // إيقاف صامت — لا أقسام إدارة قبل إتمام الإعداد
}

/* ---------- معالج إعداد التحقق بخطوتين (مشترك: البوابة وقسم الأمان) ---------- */
function recoveryCodesHTML(codes) {
  return `
    <div class="form-ok show">فُعّل التحقق بخطوتين على حسابك بنجاح.</div>
    <div class="conflict-box" style="display:block;margin-top:12px">
      <p>⚠ <b>أكواد الاسترداد تُعرض مرة واحدة فقط — الآن.</b>
      احفظها في مكان آمن خارج الهاتف (ورقة في خزنة المكتب مثلاً).
      كل كود يُستخدم مرة واحدة بدلاً من رمز التطبيق إن فقدت هاتفك،
      وإعادة توليدها تلغي هذه الأكواد نهائياً.</p>
    </div>
    <div class="recovery-grid" dir="ltr">
      ${codes.map((c) => `<span class="recovery-code">${esc(c)}</span>`).join('')}
    </div>`;
}

/** خطوة مسح الرمز + تأكيد أول رمز. setupData من totpSetup(). */
function renderTotpConfirmStep(container, setupData, { onEnabled, doneLabel = 'حفظت الأكواد — متابعة' } = {}) {
  container.innerHTML = `
    <div class="qr-wrap">
      <canvas class="qr-canvas" id="tz-qr" width="216" height="216"></canvas>
      <div class="qr-side">
        <p style="font-size:14px;color:var(--ink-2)">
          ١) افتح تطبيق <b>Google Authenticator</b> على هاتفك واختر «إضافة حساب» ← «مسح رمز QR».<br>
          ٢) أو أدخل مفتاح الإعداد يدوياً في التطبيق:
        </p>
        <div class="totp-secret" dir="ltr">${esc(setupData.secret || '')}</div>
        <p style="font-size:14px;color:var(--ink-2)">٣) أدخل الرمز الحالي من التطبيق (٦ أرقام) لتأكيد التفعيل:</p>
        <form id="tz-confirm-form">
          <div class="f-field">
            <label>رمز التأكيد من التطبيق</label>
            <input class="inp otp-input" id="tz-code" type="text" inputmode="numeric" dir="ltr"
                   maxlength="6" autocomplete="one-time-code" placeholder="______">
          </div>
          <div class="form-error" id="tz-error"></div>
          <div class="modal-actions">
            <button class="btn gold" type="submit">تأكيد وتفعيل التحقق بخطوتين</button>
          </div>
        </form>
      </div>
    </div>`;
  try { drawQr(container.querySelector('#tz-qr'), setupData.otpauth_url, 216); } catch { /* يبقى المفتاح اليدوي متاحاً */ }
  container.querySelector('#tz-confirm-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = container.querySelector('#tz-error');
    errBox.classList.remove('show');
    const code = container.querySelector('#tz-code').value.replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      errBox.textContent = 'أدخل الرمز المكوّن من ٦ أرقام كما يظهر في التطبيق';
      errBox.classList.add('show');
      return;
    }
    try {
      const res = await adm.totpConfirm(code);
      container.innerHTML = recoveryCodesHTML(res.recovery_codes || [])
        + `<div class="modal-actions" style="margin-top:14px">
             <button class="btn gold" type="button" id="tz-done">${esc(doneLabel)}</button>
           </div>`;
      container.querySelector('#tz-done').addEventListener('click', () => { if (onEnabled) onEnabled(); });
      toast('فُعّل التحقق بخطوتين');
    } catch (err) {
      errBox.textContent = err.message || 'تعذّر تأكيد الرمز';
      errBox.classList.add('show');
    }
  });
}

/** معالج الإعداد الكامل من زر البدء حتى عرض أكواد الاسترداد. */
function wireTotpSetup(container, { mandatory = false, onEnabled } = {}) {
  container.innerHTML = `
    <div class="ledger-box">
      <h3>حماية لوحة الإدارة بالتحقق بخطوتين</h3>
      <p style="font-size:14px;color:var(--ink-2);margin-bottom:10px">
        لوحة إدارة المنصة خاصة بصاحب المنصة وحده، ولا يدخلها أي حساب آخر.
        لذلك الدخول إليها محمي — إضافة لكلمة المرور — برمز متجدد من تطبيق
        <b>Google Authenticator</b> على هاتفك الشخصي.
        ${mandatory ? '<b>إتمام هذا الإعداد إلزامي قبل فتح أي قسم من أقسام الإدارة.</b>' : ''}
      </p>
      ${mode === 'demo' ? '<p class="hint">وضع المعاينة: محاكاة كاملة للتدفق — الرمز المرسوم شكلي، وأي رمز من ٦ أرقام يُقبل هنا للعرض فقط.</p>' : ''}
      <div class="modal-actions">
        <button class="btn gold" type="button" id="tz-start">بدء إعداد التحقق بخطوتين</button>
      </div>
      <div id="tz-step" style="margin-top:14px"></div>
    </div>`;
  container.querySelector('#tz-start').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'جارٍ تجهيز مفتاح الإعداد...';
    try {
      const setupData = await adm.totpSetup();
      btn.style.display = 'none';
      renderTotpConfirmStep(container.querySelector('#tz-step'), setupData, { onEnabled });
    } catch (err) {
      toast(err.message || 'تعذّر بدء الإعداد', true);
      btn.disabled = false;
      btn.textContent = 'بدء إعداد التحقق بخطوتين';
    }
  });
}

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
  { id: 'security', folio: '٠٩', label: 'الأمان والتحقق بخطوتين' },
  { id: 'subscriptions', folio: '١٠', label: 'الاشتراكات والمدفوعات' },
];

/* ---------- الهيكل ---------- */
document.body.insertAdjacentHTML('afterbegin', `
<div class="sheet-wrap"><div class="sheet admin-sheet">
  <header class="admin-masthead">
    <div class="am-seal">إدارة<br>المنصة</div>
    <div class="am-center">
      <div class="am-brand">المترافع<span class="dot">.</span> — إدارة المنصة</div>
      <div class="am-sub">لوحة تحكم صاحب المنصة في كل المكاتب والحسابات — ليست واجهة مكتب</div>
    </div>
    <div class="am-side">
      المشرف: ${esc(user.full_name || '')}<br>
      <a href="index.html">تطبيق المكتب ←</a> ·
      <a href="#" id="admin-logout">تسجيل الخروج</a>
    </div>
  </header>
  <nav class="index-nav admin-nav">
    ${SECTIONS.map((s) => `<a href="#${s.id}" data-sec="${s.id}">${s.label}</a>`).join('')}
  </nav>
  <div class="mode-line" role="note">
    <span>وضع المعاينة — بيانات تجريبية: إجراءات الإدارة هنا تنعكس على عيّنات محلية فقط. عند ربط الـ API بحساب مشرف منصة تُنفَّذ على بيانات المنصة الحقيقية.</span>
  </div>
  <main id="admin-main"><div class="loading-note">جارٍ فتح لوحة الإدارة...</div></main>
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

/* ---------- ٩) الأمان والتحقق بخطوتين ---------- */
async function renderSecurity(el) {
  let status = { enabled: Boolean(user && user.totp_enabled) };
  try { status = await adm.getTotpStatus(); } catch { /* نبقي المحفوظ */ }
  const enabled = Boolean(status.enabled);
  el.innerHTML = `
    ${dayline('الأمان والتحقق بخطوتين', 'لوحة الإدارة لحساب مشرف المنصة وحده — والدخول محمي بـ Google Authenticator')}
    <div class="ledger-box">
      <h3>حالة التحقق بخطوتين (TOTP)</h3>
      <div class="checkline" style="margin-bottom:10px">
        <span>الحالة الحالية:</span>
        ${enabled
          ? statusMark('active', 'مفعّل — الدخول يتطلب رمز التطبيق أو كود استرداد')
          : statusMark('expired', 'غير مفعّل — أكمل الإعداد بالأسفل (إلزامي للإدارة)')}
      </div>
      <p style="font-size:14px;color:var(--ink-2)">
        عند تفعيله لا يكتمل تسجيل دخولك بكلمة المرور وحدها: تُطلب خطوة ثانية برمز
        من ٦ أرقام من تطبيق Google Authenticator على هاتفك (يتجدد كل ٣٠ ثانية)،
        أو بكود استرداد يُستخدم مرة واحدة إن فقدت الهاتف.
      </p>
      ${enabled ? `
      <div class="modal-actions" style="margin-top:12px">
        <button class="btn" type="button" id="sec-regen">إعادة توليد أكواد الاسترداد</button>
        <button class="btn danger" type="button" id="sec-disable">تعطيل التحقق بخطوتين</button>
      </div>
      <p class="hint" style="margin-top:8px">
        إعادة التوليد تلغي الأكواد الحالية نهائياً وتتطلب تأكيد كلمة المرور وإعادة مسح رمز QR
        وتأكيد رمز جديد — لأن الخادم لا يحتفظ بنسخة قابلة للعرض من الأكواد.
      </p>` : ''}
    </div>
    <div id="sec-flow" style="margin-top:16px"></div>`;

  const flow = el.querySelector('#sec-flow');
  if (!enabled) {
    wireTotpSetup(flow, { onEnabled: () => renderSecurity(el) });
    return;
  }

  el.querySelector('#sec-disable').addEventListener('click', () => {
    openForm({
      title: 'تعطيل التحقق بخطوتين',
      submitLabel: 'تعطيل نهائي',
      body: `
        <div class="conflict-box" style="display:block">
          <p>⚠ <b>تحذير:</b> التعطيل يزيل حماية الخطوة الثانية عن لوحة إدارة المنصة كلها،
          ويحذف مفتاح الإعداد وأكواد الاسترداد الحالية. سيُطلب منك إتمام الإعداد من جديد
          قبل فتح أي قسم إدارة في المرة القادمة.</p>
        </div>
        <div class="f-field"><label>كلمة المرور الحالية للتأكيد</label>
          <input class="inp" id="sec-dis-pw" type="password" required autocomplete="current-password"></div>`,
      onSubmit: async (form) => {
        const pw = val(form, '#sec-dis-pw');
        if (!pw) throw new Error('أدخل كلمة المرور الحالية');
        await adm.totpDisable(pw);
        toast('عُطّل التحقق بخطوتين — سيُطلب إعداده مجدداً عند الدخول القادم');
        setTimeout(() => location.reload(), 900);
      },
    });
  });

  el.querySelector('#sec-regen').addEventListener('click', () => {
    flow.innerHTML = `
      <div class="ledger-box">
        <h3>إعادة توليد أكواد الاسترداد</h3>
        <div class="conflict-box" style="display:block">
          <p>⚠ ستُلغى أكواد الاسترداد الحالية ومفتاح الإعداد الحالي فور تأكيد كلمة المرور،
          ثم تُكمل إعادة الإعداد (مسح QR جديد + تأكيد رمز) لتوليد ١٠ أكواد جديدة.
          لا تتوقف في المنتصف: حتى تُكمل، يبقى التحقق بخطوتين معطّلاً وسيُطلب إعداده عند الدخول القادم.</p>
        </div>
        <form id="regen-pw-form">
          <div class="f-field"><label>كلمة المرور الحالية</label>
            <input class="inp" id="regen-pw" type="password" required autocomplete="current-password"></div>
          <div class="form-error" id="regen-error"></div>
          <div class="modal-actions">
            <button class="btn gold" type="submit">تأكيد كلمة المرور وبدء إعادة الإعداد</button>
          </div>
        </form>
        <div id="regen-step" style="margin-top:14px"></div>
      </div>`;
    flow.querySelector('#regen-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = flow.querySelector('#regen-error');
      errBox.classList.remove('show');
      const pw = flow.querySelector('#regen-pw').value;
      if (!pw) {
        errBox.textContent = 'أدخل كلمة المرور الحالية';
        errBox.classList.add('show');
        return;
      }
      try {
        await adm.totpDisable(pw);
        const setupData = await adm.totpSetup();
        flow.querySelector('#regen-pw-form').style.display = 'none';
        renderTotpConfirmStep(flow.querySelector('#regen-step'), setupData, {
          doneLabel: 'حفظت الأكواد الجديدة — إنهاء',
          onEnabled: () => renderSecurity(el),
        });
      } catch (err) {
        errBox.textContent = err.message || 'تعذّرت إعادة التوليد';
        errBox.classList.add('show');
      }
    });
  });
}

/* ---------- ١٠) الاشتراكات والمدفوعات (المرحلة ٣) ---------- */
const SUB_KIND_LABEL = { workspace_plan: 'خطة مساحة عمل', personal_upgrade: 'ترقية شغل خاص' };
const PAY_EVENT_LABEL = {
  webhook_paid: 'Webhook — دفع مؤكد ومفعّل',
  webhook_paid_duplicate: 'Webhook — دفع مكرر (متجاهَل)',
  webhook_amount_mismatch: 'Webhook — اختلاف مبلغ (لم يُفعَّل)',
  webhook_unknown: 'Webhook — حدث غير مصنّف',
  webhook_invalid_signature: 'Webhook — توقيع غير صالح (مرفوض)',
  browser_return_ignored: 'عودة متصفح — لا تفعيل منها أبداً',
  admin_mark_paid: 'تصحيح إدارة — تعليم مدفوعة',
  admin_mark_failed: 'تصحيح إدارة — تعليم فاشلة',
  admin_mark_refunded_exception: 'تصحيح إدارة — استرداد استثنائي',
};
let subStatusFilter = '';
let subDetailId = null;

function invoiceMarkAdmin(inv) {
  const cls = { paid: 'olive', pending: 'gold', failed: 'wine', refunded_exception: 'ink' }[inv.status] || 'ink';
  return `<span class="mark ${cls}">${esc(INVOICE_STATUS_LABEL[inv.status] || inv.status)}</span>`;
}
function sigMark(v) {
  if (v === true) return '<span class="mark olive">توقيع صالح</span>';
  if (v === false) return '<span class="mark wine">توقيع غير صالح</span>';
  return '<span class="mark ink">—</span>';
}

async function renderSubscriptions(el) {
  if (subDetailId) { await renderSubscriptionDetail(el, subDetailId); return; }
  const [list, events] = await Promise.all([
    adm.getAdminSubscriptions(subStatusFilter),
    adm.getAdminPayments().catch(() => []),
  ]);
  const tabs = [['', 'الكل'], ['trial', 'تجريبي'], ['active', 'نشط'], ['grace', 'سماح'], ['locked', 'مقفل'], ['cancelled', 'ملغي']]
    .map(([v, l]) => `<button type="button" class="btn small ${subStatusFilter === v ? 'gold' : 'ghost'}" data-stab="${v}">${l}</button>`).join('');
  el.innerHTML = `
    ${dayline('اشتراكات المنصة', 'الحالة الفعلية محسوبة من التواريخ في الخادم — والتفعيل لا يتم إلا بـ Webhook موقّع أو تصحيح إدارة موثّق هنا')}
    <div class="toolbar">${tabs}<span class="spacer"></span><span>المعروض: <b>${list.length}</b></span></div>
    ${list.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>المساحة / الحساب</th><th>النوع</th><th>الحالة الفعلية</th><th>نهاية الفترة / التجربة</th><th>تجديد تلقائي</th><th>أُنشئ</th><th></th></tr></thead>
      <tbody>${list.map((s, i) => `
        <tr><td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(s.workspace_name || '— (حساب)')}<span class="t-sub">${esc(s.owner_name || '')} — ${esc(s.owner_phone || '')}</span></td>
          <td>${esc(SUB_KIND_LABEL[s.kind] || s.kind)}</td>
          <td>${statusMark(s.effective_status, SUB_STATUS_LABEL[s.effective_status] || s.effective_status)}${s.effective_status !== s.status ? `<span class="t-sub">المخزّنة: ${esc(SUB_STATUS_LABEL[s.status] || s.status)}</span>` : ''}</td>
          <td>${fmtDate(s.status === 'trial' || s.effective_status === 'trial' ? s.trial_ends_at : s.current_period_end)}</td>
          <td>${s.auto_renew ? '<span class="mark olive">مفعّل</span>' : '<span class="mark ink">غير مفعّل</span>'}</td>
          <td>${fmtDate(s.created_at)}</td>
          <td><button class="btn small" type="button" data-sub-detail="${s.id}">التفاصيل</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا اشتراكات بهذه الحالة</div>'}

    <div class="sec-title"><span class="no">ب</span><h2>أحداث الدفع الأخيرة</h2><span class="line"></span></div>
    ${events.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>الوقت</th><th>الحدث</th><th>مبلغ الفاتورة</th><th>حالة الفاتورة</th><th>التوقيع</th></tr></thead>
      <tbody>${events.slice(0, 30).map((e, i) => `
        <tr><td class="serial">${i + 1}</td>
          <td>${fmtDateTime(e.created_at)}</td>
          <td>${esc(PAY_EVENT_LABEL[e.event_type] || e.event_type)}</td>
          <td class="amount">${e.invoice_amount != null ? money(e.invoice_amount) + ' ج' : '—'}</td>
          <td>${e.invoice_status ? esc(INVOICE_STATUS_LABEL[e.invoice_status] || e.invoice_status) : '—'}</td>
          <td>${sigMark(e.signature_valid)}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا أحداث دفع مسجلة بعد</div>'}`;
  el.querySelectorAll('[data-stab]').forEach((b) => b.addEventListener('click', () => {
    subStatusFilter = b.getAttribute('data-stab');
    renderSubscriptions(el);
  }));
  el.querySelectorAll('[data-sub-detail]').forEach((b) => b.addEventListener('click', () => {
    subDetailId = b.getAttribute('data-sub-detail');
    renderSubscriptions(el);
  }));
}

async function renderSubscriptionDetail(el, id) {
  const d = await adm.getAdminSubscription(id);
  const s = d.subscription;
  el.innerHTML = `
    ${dayline('اشتراك — ' + (s.workspace_name || s.owner_name || ''), 'بنود الفوترة وفواتيرها وأحداث الدفع المرتبطة بها')}
    <div class="toolbar"><button class="btn ghost small" type="button" id="sub-back">→ كل الاشتراكات</button>
      <span class="spacer"></span>${statusMark(s.effective_status, SUB_STATUS_LABEL[s.effective_status] || s.effective_status)}</div>
    <div class="ledger-box">
      <h3>بيانات الاشتراك</h3>
      <div class="f-grid">
        <div class="f-field"><label>النوع</label><div>${esc(SUB_KIND_LABEL[s.kind] || s.kind)}</div></div>
        <div class="f-field"><label>المالك</label><div>${esc(s.owner_name || '—')} — ${esc(s.owner_phone || '')}</div></div>
        <div class="f-field"><label>نهاية التجربة</label><div>${fmtDate(s.trial_ends_at)}</div></div>
        <div class="f-field"><label>الفترة الحالية</label><div>${fmtDate(s.current_period_start)} ← ${fmtDate(s.current_period_end)}</div></div>
        <div class="f-field"><label>نهاية السماح</label><div>${fmtDate(s.grace_ends_at)}</div></div>
        <div class="f-field"><label>التجديد التلقائي / بطاقة محفوظة</label><div>${s.auto_renew ? 'موافقة مسجلة' : 'بلا موافقة'} / ${s.fawaterk_token_ref ? 'توجد بطاقة' : 'لا توجد'}</div></div>
      </div>
    </div>

    <div class="sec-title"><span class="no">١</span><h2>بنود الفوترة</h2><span class="line"></span></div>
    ${d.items.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>البند</th><th>الدافع</th><th>المبلغ</th></tr></thead>
      <tbody>${d.items.map((it, i) => `<tr><td class="serial">${i + 1}</td><td>${esc(it.description)}</td><td>${it.payer === 'member' ? 'العضو نفسه' : 'المكتب'}</td><td class="amount">${money(it.amount_egp)} ج</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا بنود فوترة مسجلة بعد (اشتراك تجريبي لم يدفع بعد)</div>'}

    <div class="sec-title"><span class="no">٢</span><h2>الفواتير وتصحيح الحالات</h2><span class="line"></span></div>
    <p class="sec-sub">التصحيح اليدوي للاستثناءين الموثقين في الشروط فقط (ازدواج خصم / خصم بلا تفعيل) — وكل تصحيح يُسجَّل في سجل التدقيق وأحداث الدفع، وتعليم «مدفوعة» يفعّل الاشتراك بنفس مسار الـ Webhook.</p>
    ${d.invoices.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>التاريخ</th><th>الدورة والفترة</th><th>المبلغ</th><th>الحالة</th><th>مرجع فواتيرك</th><th>تصحيح</th></tr></thead>
      <tbody>${d.invoices.map((inv, i) => `
        <tr><td class="serial">${i + 1}</td>
          <td>${fmtDate(inv.created_at)}</td>
          <td>${inv.billing_cycle ? (inv.billing_cycle === 'annual' ? 'سنوي' : 'شهري') : 'مرة واحدة'}${inv.period_start ? `<span class="t-sub">${fmtDate(inv.period_start)} ← ${fmtDate(inv.period_end)}</span>` : ''}</td>
          <td class="amount">${money(inv.amount_egp)} ج</td>
          <td>${invoiceMarkAdmin(inv)}</td>
          <td>${esc(inv.fawaterk_invoice_id || '—')}</td>
          <td>${inv.status !== 'paid' ? `<button class="btn small" type="button" data-fix-invoice="${inv.id}">تصحيح الحالة</button>` : '<span class="mark olive">مقفلة بالدفع</span>'}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا فواتير لهذا الاشتراك بعد</div>'}

    <div class="sec-title"><span class="no">٣</span><h2>أحداث الدفع على فواتيره</h2><span class="line"></span></div>
    ${d.payment_events.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>الوقت</th><th>الحدث</th><th>التوقيع</th><th>عولج</th></tr></thead>
      <tbody>${d.payment_events.map((e, i) => `
        <tr><td class="serial">${i + 1}</td><td>${fmtDateTime(e.created_at)}</td>
          <td>${esc(PAY_EVENT_LABEL[e.event_type] || e.event_type)}</td>
          <td>${sigMark(e.signature_valid)}</td>
          <td>${e.processed_at ? fmtDateTime(e.processed_at) : '—'}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا أحداث دفع على فواتير هذا الاشتراك</div>'}`;
  el.querySelector('#sub-back').addEventListener('click', () => {
    subDetailId = null;
    renderSubscriptions(el);
  });
  el.querySelectorAll('[data-fix-invoice]').forEach((b) => b.addEventListener('click', () => {
    const inv = d.invoices.find((x) => x.id === b.getAttribute('data-fix-invoice'));
    if (!inv) return;
    openForm({
      title: 'تصحيح حالة فاتورة — ' + money(inv.amount_egp) + ' ج',
      submitLabel: 'تطبيق التصحيح',
      body: `
        <div class="f-field"><label>الحالة الجديدة</label>
          <select class="inp" id="fix-status">
            <option value="paid">مدفوعة — تفعيل الاشتراك بفترة الفاتورة</option>
            <option value="failed">فاشلة</option>
            <option value="refunded_exception">استرداد استثنائي (ازدواج خصم / خصم بلا تفعيل)</option>
          </select>
          <div class="hint">تعليم «مدفوعة» يمر بمسار تفعيل الـ Webhook نفسه ويُسجَّل في التدقيق — لا تستخدمه إلا بعد التحقق من الدفع فعلياً لدى فواتيرك.</div></div>
        <div class="f-field"><label>ملاحظة التصحيح</label>
          <textarea class="inp" id="fix-note" rows="2" maxlength="500" placeholder="سبب التصحيح ومرجعه"></textarea></div>`,
      onSubmit: async (form) => {
        await adm.setAdminInvoiceStatus(inv.id, val(form, '#fix-status'), val(form, '#fix-note'));
        toast('صُحّحت حالة الفاتورة وسُجّل التصحيح');
        renderSubscriptionDetail(el, id);
      },
    });
  }));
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
  security: renderSecurity,
  subscriptions: renderSubscriptions,
};

render();
