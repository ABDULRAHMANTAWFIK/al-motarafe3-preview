/* ============================================================
   المترافع — هيكل التطبيق المشترك (ترويسة زجاجية + تنقّل أقراص)
   وأدوات العرض المشتركة بين الشاشات — اتجاه التصميم v2.
   ============================================================ */
import * as api from './api.js';
import * as data from './data.js';

export const NAV = [
  { href: 'index.html', label: 'اليوم' },
  { href: 'clients.html', label: 'الموكلون' },
  { href: 'cases.html', label: 'القضايا' },
  { href: 'hearings.html', label: 'رول الجلسات' },
  { href: 'tasks.html', label: 'المهام' },
  { href: 'notifications.html', label: 'الإشعارات', badge: 'notif' },
  { href: 'subscription.html', label: 'الاشتراك' },
  { href: 'settings.html', label: 'إعدادات المكتب' },
];

const SEAL_SVG = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
  <circle cx="24" cy="6.5" r="2.2"/><line x1="24" y1="9" x2="24" y2="37"/>
  <line x1="9" y1="12" x2="39" y2="12"/>
  <line x1="9" y1="12" x2="4.5" y2="23"/><line x1="9" y1="12" x2="13.5" y2="23"/>
  <path d="M2.5 23 Q9 29.5 15.5 23"/>
  <line x1="39" y1="12" x2="34.5" y2="23"/><line x1="39" y1="12" x2="43.5" y2="23"/>
  <path d="M32.5 23 Q39 29.5 45.5 23"/><line x1="16" y1="40.5" x2="32" y2="40.5"/></svg>`;

function shellHTML(active) {
  const user = api.getUser();
  const nav = NAV.map((n) => `
    <a href="${n.href}" class="${n.href === active ? 'on' : ''}">
      ${n.label}
      ${n.badge === 'notif' ? '<span class="unread-dot" id="nav-unread"></span>' : ''}
    </a>`).join('');
  const initial = user && user.full_name ? esc(user.full_name.trim().charAt(0)) : '؟';
  return `
  <div class="sheet-wrap"><div class="sheet">
    <header class="topbar">
      <div class="tb-row">
        <a class="tb-brand" href="index.html">
          <span class="tb-logo">${SEAL_SVG}</span>
          <span class="tb-names">
            <span class="tb-name">المترافع<span class="dot">.</span></span>
            <span class="tb-office">مكتب الشريف للمحاماة والاستشارات القانونية</span>
          </span>
        </a>
        <div class="tb-side">
          ${user ? `<span class="tb-user"><span class="tb-avatar">${initial}</span><span>${esc(user.full_name)}</span></span>` : ''}
          <a href="#" id="logout-link" class="tb-logout">تسجيل الخروج</a>
        </div>
      </div>
      <nav class="index-nav">${nav}</nav>
    </header>
    <div class="mode-line" role="note">
      <span>وضع المعاينة — بيانات تجريبية: لا يوجد خادم API متصل بهذه النسخة، وكل ما تراه بيانات عرض. اربط عنوان الـ API من صفحة الإعدادات للعمل على بياناتك الحقيقية.</span>
    </div>
    <main id="page-main"></main>
    <footer class="colophon">
      <span><span class="brand-line">المترافع</span> — منصة إدارة مكاتب المحاماة</span>
      <span class="preview-note" id="foot-note">بيانات تجريبية للعرض فقط</span>
    </footer>
  </div></div>
  <div class="demo-badge"><span class="pulse"></span> وضع المعاينة — بيانات تجريبية</div>
  <div class="toast" id="toast" role="status"></div>`;
}

/**
 * يهيئ الصفحة: حارس الجلسة، رسم الهيكل، ثم استدعاء render(main).
 * في وضع API بلا جلسة ⇒ شاشة الدخول. في الوضع التجريبي بلا جلسة
 * ⇒ شاشة الدخول أيضاً (فيها زر دخول المعاينة بنقرة واحدة).
 */
export async function initPage(active, render, opts = {}) {
  const mode = await api.detectMode();
  if (!api.hasSession()) {
    location.href = 'login.html';
    return;
  }
  if (mode === 'demo') document.body.classList.add('demo-mode');
  document.body.insertAdjacentHTML('afterbegin', shellHTML(active));
  if (mode === 'api') {
    const note = document.getElementById('foot-note');
    if (note) note.textContent = 'متصل بخادم المكتب — بيانات حقيقية';
  }
  const logout = document.getElementById('logout-link');
  if (logout) logout.addEventListener('click', (e) => { e.preventDefault(); api.logout(); });
  refreshUnreadBadge();
  const main = document.getElementById('page-main');

  /* بوابة الاشتراك (المرحلة ٣): سماح ⇒ شريط تنبيه فوق الصفحة مع بقاء
     قوائم «الشكل» ظاهرة؛ قفل ⇒ شاشة تجديد + دعم تحل محل الصفحة كلها.
     صفحة الاشتراك نفسها تتجاوز البوابة (skipSubscriptionGate). */
  if (!opts.skipSubscriptionGate) {
    window.addEventListener('motarafe3:subscription-block', async (e) => {
      const code = e.detail && e.detail.code;
      if (code === 'SUBSCRIPTION_LOCKED') {
        renderLockScreen(main, await data.getSubscription().catch(() => null));
      } else if (code === 'SUBSCRIPTION_GRACE') {
        const fresh = await data.getSubscription().catch(() => null);
        if (fresh) showGraceBanner(fresh.subscription);
      }
    });
    const gate = await checkSubscriptionGate(main);
    if (gate === 'locked') return;
  }

  try {
    await render(main);
  } catch (err) {
    if (err && err.code === 'SUBSCRIPTION_LOCKED') {
      renderLockScreen(main, await data.getSubscription().catch(() => null));
    } else if (err && err.code === 'SUBSCRIPTION_GRACE') {
      main.innerHTML = `
        <div class="empty-note" style="text-align:right">
          <b>هذه الصفحة غير متاحة في فترة السماح.</b><br>
          ترى الآن قوائم بياناتك فقط (الموكلون، القضايا، المهام...) دون فتح ملفاتها —
          <a class="row-link" href="subscription.html">جدّد اشتراكك</a> لاستعادة الوصول الكامل فوراً.
        </div>`;
    } else {
      main.innerHTML = `<div class="empty-note">تعذّر تحميل هذه الصفحة: ${esc(err.message || 'خطأ غير معروف')}</div>`;
    }
  }
  animateCounters(main);
}

/* ---------- بوابة الاشتراك: سماح / قفل ---------- */
export const SUB_STATUS_LABEL = {
  trial: 'تجريبي', active: 'نشط', grace: 'فترة سماح', locked: 'مقفل', cancelled: 'ملغي',
};
export const INVOICE_STATUS_LABEL = {
  pending: 'معلّقة', paid: 'مدفوعة', failed: 'فاشلة', refunded_exception: 'استرداد استثنائي',
};

/** أيام متبقية حتى تاريخ ISO (بالتواريخ فقط). */
export function daysUntil(iso, fromIso) {
  if (!iso) return null;
  const a = new Date(String(iso).slice(0, 10) + 'T12:00:00');
  const b = new Date(String(fromIso || todayISO()).slice(0, 10) + 'T12:00:00');
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

async function checkSubscriptionGate(main) {
  let subData = null;
  try { subData = await data.getSubscription(); } catch { return null; }
  const s = subData && subData.subscription;
  if (!s) return null;
  if (s.access === 'grace') { showGraceBanner(s); return 'grace'; }
  if (s.access === 'locked') { renderLockScreen(main, subData); return 'locked'; }
  return null;
}

export function showGraceBanner(s) {
  if (document.getElementById('sub-banner')) return;
  const main = document.getElementById('page-main');
  if (!main) return;
  const div = document.createElement('div');
  div.className = 'sub-banner';
  div.id = 'sub-banner';
  div.setAttribute('role', 'alert');
  div.innerHTML = `
    <span>أنت الآن في <b>فترة السماح</b> — ترى قوائم بياناتك فقط دون فتحها أو تعديلها أو تنزيلها
    ${s && s.grace_ends_at ? `، وتنتهي الفترة في <b>${esc(fmtDate(s.grace_ends_at))}</b>` : ''}.
    بياناتك محفوظة بالكامل ولا تُحذف أبداً.</span>
    <a class="btn gold small" href="subscription.html">تجديد الاشتراك الآن</a>`;
  main.parentNode.insertBefore(div, main);
}

const LOCK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="10" width="15" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"/></svg>`;

/** شاشة القفل الكامل: تجديد + دعم فقط — تحل محل محتوى الصفحة. */
export function renderLockScreen(main, subData) {
  if (!main) return;
  const s = (subData && subData.subscription) || {};
  main.innerHTML = `
  <div class="lock-wrap"><div class="lock-card">
    <div class="lock-badge">${LOCK_SVG}</div>
    <h2>مساحة العمل مقفلة</h2>
    <p class="lock-text">
      انتهى اشتراكك وانقضت فترة السماح${s.current_period_end ? ` (آخر فترة مدفوعة انتهت في <b>${esc(fmtDate(s.current_period_end))}</b>)` : ''}.
      <b>بياناتك محفوظة بالكامل ولا تُحذف أبداً</b> مهما طالت مدة التوقف —
      جدّد اشتراكك في أي وقت لتستعيد كل ملفاتك وقضاياك وحساباتك كما هي تماماً.
    </p>
    <a class="btn gold" href="subscription.html">تجديد الاشتراك الآن</a>
    <div class="lock-support">
      <h3>تحتاج مساعدة؟ — الدعم الفني</h3>
      <form id="lock-support-form">
        <div class="f-field"><label for="ls-subject">موضوع الرسالة</label>
          <input class="inp" id="ls-subject" type="text" required minlength="3" value="مساعدة في تجديد الاشتراك"></div>
        <div class="f-field"><label for="ls-body">رسالتك</label>
          <textarea class="inp" id="ls-body" required placeholder="اكتب ما تحتاجه وسيرد عليك فريق المنصة"></textarea></div>
        <div class="form-error" id="ls-error"></div>
        <div class="form-ok" id="ls-ok"></div>
        <button class="btn" type="submit">إرسال إلى الدعم</button>
      </form>
    </div>
    ${data.isDemo() ? demoSubSwitcherHTML(s.status || 'locked') : ''}
  </div></div>`;
  const form = main.querySelector('#lock-support-form');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = main.querySelector('#ls-error');
    const ok = main.querySelector('#ls-ok');
    err.classList.remove('show'); ok.classList.remove('show');
    try {
      await data.createSupportTicket(
        main.querySelector('#ls-subject').value.trim(),
        main.querySelector('#ls-body').value.trim(),
      );
      ok.textContent = data.isDemo()
        ? 'أُرسلت رسالتك (وضع المعاينة — محاكاة محلية، لا تصل لدعم حقيقي).'
        : 'أُرسلت تذكرتك إلى الدعم الفني — ستجد الرد في تذاكرك عند تجديد الدخول.';
      ok.classList.add('show');
      form.reset();
    } catch (err2) {
      err.textContent = err2.message || 'تعذّر إرسال الرسالة';
      err.classList.add('show');
    }
  });
  wireDemoSubSwitcher(main);
}

/* مبدّل حالة الاشتراك التجريبية — للمعاينة فقط، يعيد تحميل الصفحة */
export function demoSubSwitcherHTML(current) {
  const opts = [
    ['trial', 'تجريبي'], ['active', 'نشط'], ['grace', 'فترة سماح'], ['locked', 'مقفل'],
  ];
  return `
    <div class="demo-switcher">
      <span class="ds-label">حالة الاشتراك في المعاينة (للعرض فقط):</span>
      <span class="chips">${opts.map(([v, l]) => `<button type="button" class="chip ${v === current ? 'on' : ''}" data-demo-sub="${v}">${l}</button>`).join('')}</span>
    </div>`;
}
export function wireDemoSubSwitcher(root) {
  if (!data.isDemo()) return;
  root.querySelectorAll('[data-demo-sub]').forEach((b) => {
    b.addEventListener('click', () => { data.setDemoSubStatus(b.getAttribute('data-demo-sub')); location.reload(); });
  });
}

async function refreshUnreadBadge() {
  try {
    const { unread_count } = await data.getNotifications();
    const dot = document.getElementById('nav-unread');
    if (dot && unread_count > 0) {
      dot.textContent = unread_count;
      dot.classList.add('show');
    }
  } catch { /* تجاهل */ }
}

/* ---------- أدوات عرض ---------- */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function money(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('en-US');
}

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
export function arNum(n) {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return esc(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtDateLong(iso) {
  if (!iso) return '—';
  const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return esc(iso);
  return `${DAYS[d.getDay()]} ${fmtDate(iso)}`;
}
export function fmtTime(t) {
  if (!t) return '';
  const [h, m] = String(t).slice(0, 5).split(':').map(Number);
  if (Number.isNaN(h)) return esc(t);
  const period = h < 12 ? 'صباحاً' : 'مساءً';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${period}`;
}
export function fmtDateTime(iso) {
  if (!iso) return '—';
  const s = String(iso);
  const timePart = s.includes('T') ? s.slice(11, 16) : '';
  return fmtDate(s) + (timePart ? ' — ' + fmtTime(timePart) : '');
}
export function todayISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function fmtSize(bytes) {
  const v = Number(bytes);
  if (!Number.isFinite(v) || v <= 0) return '—';
  if (v < 1024) return v + ' B';
  if (v < 1024 * 1024) return Math.round(v / 1024) + ' KB';
  return (v / (1024 * 1024)).toFixed(1) + ' MB';
}

let toastTimer = null;
export function toast(msg, isErr = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 3400);
}

export function animateCounters(root = document) {
  const counters = root.querySelectorAll('[data-count]');
  if (!counters.length) return;
  const run = (el) => {
    const target = parseFloat(el.getAttribute('data-count'));
    const t0 = performance.now(); const dur = 900;
    const step = (ts) => {
      const p = Math.min((ts - t0) / dur, 1);
      const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } });
    }, { threshold: 0.3 });
    counters.forEach((c) => io.observe(c));
  } else {
    counters.forEach(run);
  }
}

/** تبويبات ملف (سجل/مستندات/حساب) داخل أي صفحة. */
export function wireTabs(root = document) {
  const btns = root.querySelectorAll('.file-tabs button[data-tab]');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => b.classList.remove('on'));
      btn.classList.add('on');
      root.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('on'));
      const pane = root.querySelector('#pane-' + btn.getAttribute('data-tab'));
      if (pane) pane.classList.add('on');
    });
  });
}

export function statusMark(status, label) {
  const s = String(status || '');
  let cls = 'ink';
  if (['active', 'done', 'approved', 'completed'].includes(s)) cls = 'olive';
  if (['judged', 'expired', 'overdue', 'returned'].includes(s)) cls = 'wine';
  if (['new', 'in_progress', 'pending'].includes(s)) cls = 'gold';
  return `<span class="mark ${cls}">${esc(label || s)}</span>`;
}
