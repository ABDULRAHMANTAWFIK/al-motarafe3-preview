import { initPage, esc, money, fmtDateLong, fmtTime, statusMark } from '../app.js';
import * as data from '../data.js';
import { DEMO_TODAY, demoStats, demoEntries } from '../demo-data.js';

await initPage('index.html', async (main) => {
  const today = data.isDemo() ? DEMO_TODAY : new Date().toISOString().slice(0, 10);
  const [roll, deadlines, summary, cases, notifs] = await Promise.all([
    data.getRoll(today),
    data.getUpcomingDeadlines(30),
    data.getFinanceSummary().catch(() => null),
    data.getCases().catch(() => []),
    data.getNotifications().catch(() => ({ notifications: [] })),
  ]);

  const stats = data.isDemo() ? demoStats : {
    activeCases: (cases || []).filter((c) => !['judged', 'closed', 'archived'].includes(String(c.status))).length,
    weekHearings: (roll.hearings || []).length,
    overdueTasks: 0,
    clientsTotal: 0,
  };
  const outstanding = summary ? Number(summary.total_outstanding_balance || 0) : 0;

  const todayHearings = (roll.hearings || []).filter((h) => !h.hearing_date || String(h.hearing_date).slice(0, 10) === today);
  const hearingsRows = todayHearings.map((h, i) => `
    <tr>
      <td class="serial">${i + 1}</td>
      <td class="t-strong">${esc(fmtTime(h.hearing_time))}</td>
      <td><a class="row-link" href="case.html?id=${encodeURIComponent(h.case_id || '')}">${esc(h.case_label || ((h.case_number || '') + ' لسنة ' + (h.case_year || '')))}</a>
        <span class="t-sub">${esc(h.subject || h.case_subject || '')}</span></td>
      <td>${esc(h.client_name || '')}</td>
      <td>${esc(h.court || '')}</td>
      <td>${esc(h.assigned_name || '')}</td>
      <td>${statusMark(h.result || 'scheduled', h.purpose || h.result_label || 'جلسة')}</td>
    </tr>`).join('');

  const entries = data.isDemo()
    ? demoEntries.map((e) => `<li><span class="e-serial">قيد ${e.serial}</span><span class="e-time">${esc(e.when)}</span><p class="e-body">${e.html}</p></li>`).join('')
    : (notifs.notifications || []).slice(0, 5).map((n, i) => `
      <li><span class="e-serial">قيد ${i + 1}</span><span class="e-time">${esc(fmtDateLong(n.created_at))}</span>
      <p class="e-body"><b>${esc(n.title || '')}</b> ${esc(n.body || '')}</p></li>`).join('');

  const keptRows = (deadlines || []).slice(0, 4).map((d) => `
    <li>
      <div class="k-when">${esc(fmtDateLong(d.due_date))}</div>
      <div class="k-what">${esc(d.type_label || d.title || d.type || 'ميعاد')} — ${esc(d.case_label || ((d.case_number || '') + ' لسنة ' + (d.case_year || '')))}</div>
      <div class="k-left" style="color:${(d.days_remaining ?? 99) <= 10 ? 'var(--wine)' : 'var(--gold-deep)'}">متبقٍّ ${d.days_remaining ?? '—'} يوم</div>
    </li>`).join('');

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">${esc(fmtDateLong(today))} — <span>صفحة اليوم من سجلّ المكتب</span></div>
      <div class="d-ref">جلسات اليوم: <b>${todayHearings.length}</b> — مواعيد محفوظة قريبة: <b>${(deadlines || []).length}</b></div>
    </div>
    ${roll.holiday_warning ? `<div class="form-error show" style="margin-top:14px">تنبيه: تاريخ اليوم يوافق إجازة رسمية (${esc(typeof roll.holiday_warning === 'string' ? roll.holiday_warning : 'إجازة محكمة')})</div>` : ''}

    <section class="daybook" aria-label="أرقام اليوم">
      <div class="db-cell">
        <div class="db-num" data-count="${stats.activeCases}">0</div>
        <div class="db-label">قضية جارية في المكتب</div>
        <div class="db-note">من سجل قضايا المكتب</div>
      </div>
      <div class="db-cell">
        <div class="db-num" data-count="${todayHearings.length}">0</div>
        <div class="db-label">جلسة اليوم</div>
        <div class="db-note">كما في رول الجلسات</div>
      </div>
      <div class="db-cell">
        <div class="db-num"><span data-count="${Math.round(outstanding)}">0</span> <small>جنيه</small></div>
        <div class="db-label">أرصدة مستحقة على الموكلين</div>
        <div class="db-note">إجمالي الرصيد المستحق بالمكتب</div>
      </div>
      <div class="db-cell alert">
        <div class="db-num" data-count="${(deadlines || []).filter((d) => (d.days_remaining ?? 99) <= 10).length}">0</div>
        <div class="db-label">مواعيد إجرائية خلال 10 أيام</div>
        <div class="db-note">راجع قائمة المواعيد المحفوظة</div>
      </div>
    </section>

    <div class="sec-title">
      <span class="no">١</span><h2>جلسات اليوم</h2><span class="line"></span>
      <a class="more" href="hearings.html">فتح رول الجلسات كاملاً ←</a>
    </div>
    <p class="sec-sub">قيود اليوم كما وردت في أجندة المحكمة — تُراجع قبل خروج المحامي من المكتب.</p>
    ${hearingsRows ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>الساعة</th><th>القضية</th><th>الموكل</th><th>المحكمة والدائرة</th><th>المحامي</th><th>الحالة</th></tr></thead>
      <tbody>${hearingsRows}</tbody></table></div>`
    : '<div class="empty-note">لا جلسات مقيدة اليوم في السجل</div>'}

    <div class="cols">
      <div>
        <div class="sec-title"><span class="no">٢</span><h2>أحدث القيود في السجل</h2><span class="line"></span>
        <a class="more" href="notifications.html">كل الإشعارات ←</a></div>
        <ul class="entries">${entries || '<li><p class="e-body">لا قيود حديثة</p></li>'}</ul>
      </div>
      <aside class="side">
        <div class="sec-title"><span class="no">٣</span><h2>مواعيد محفوظة</h2><span class="line"></span></div>
        <ul class="kept">${keptRows || '<li><div class="k-what">لا مواعيد قريبة محفوظة</div></li>'}</ul>
      </aside>
    </div>`;
});
