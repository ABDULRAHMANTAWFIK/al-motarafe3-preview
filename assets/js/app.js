/* ============================================================
   المترافع — هيكل التطبيق المشترك (ترويسة + فهرس + تذييل)
   وأدوات العرض المشتركة بين الشاشات.
   ============================================================ */
import * as api from './api.js';
import * as data from './data.js';

export const NAV = [
  { href: 'index.html', folio: '٠١', label: 'سجل اليوم' },
  { href: 'clients.html', folio: '٠٢', label: 'سجل الموكلين' },
  { href: 'cases.html', folio: '٠٣', label: 'ملفات القضايا' },
  { href: 'hearings.html', folio: '٠٤', label: 'رول الجلسات' },
  { href: 'tasks.html', folio: '٠٥', label: 'المهام' },
  { href: 'notifications.html', folio: '٠٦', label: 'الإشعارات', badge: 'notif' },
  { href: 'settings.html', folio: '٠٧', label: 'إعدادات المكتب' },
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
      <span class="folio">${n.folio}</span> ${n.label}
      ${n.badge === 'notif' ? '<span class="unread-dot" id="nav-unread"></span>' : ''}
    </a>`).join('');
  return `
  <div class="sheet-wrap"><div class="sheet">
    <header class="letterhead">
      <div class="seal" aria-hidden="true">
        <div class="s-top">مكتب الشريف</div><div class="s-rule"></div>${SEAL_SVG}
        <div class="s-rule"></div><div class="s-bot">للمحاماة والاستشارات</div><div class="s-city">بني سويف</div>
      </div>
      <div class="lh-center">
        <div class="lh-brand">المترافع<span class="dot">.</span></div>
        <div class="lh-office">مكتب الشريف للمحاماة والاستشارات القانونية</div>
        <div class="lh-meta">
          <span>شارع الجمهورية — بني سويف</span><i>•</i>
          <span>هاتف: 082 235 4410</span><i>•</i>
          <span>office@almotarafe3.com</span>
        </div>
      </div>
      <div class="lh-side left">
        <b>سجلّ قيد المكتب</b><br>
        قيد رقم 47 لسنة 2026<br>
        ${user ? 'المستخدم: ' + esc(user.full_name) + '<br>' : ''}
        <a href="#" id="logout-link" style="color:var(--wine);font-weight:700">تسجيل الخروج ←</a>
      </div>
    </header>
    <nav class="index-nav">${nav}</nav>
    <div class="mode-line" role="note">
      <span>وضع المعاينة — بيانات تجريبية: لا يوجد خادم API متصل بهذه النسخة، وكل ما تراه بيانات عرض. اربط عنوان الـ API من صفحة الإعدادات للعمل على بياناتك الحقيقية.</span>
    </div>
    <main id="page-main"></main>
    <footer class="colophon">
      <span><span class="brand-line">المترافع</span> — سجلّ إدارة مكاتب المحاماة</span>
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
export async function initPage(active, render) {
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
  try {
    await render(main);
  } catch (err) {
    main.innerHTML = `<div class="empty-note">تعذّر تحميل هذه الصفحة: ${esc(err.message || 'خطأ غير معروف')}</div>`;
  }
  animateCounters(main);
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
