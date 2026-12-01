import { initPage, esc, fmtDateLong, fmtTime, statusMark, todayISO } from '../app.js';
import * as data from '../data.js';
import { DEMO_TODAY } from '../demo-data.js';

await initPage('hearings.html', async (main) => {
  const defaultDate = data.isDemo() ? DEMO_TODAY : todayISO();

  main.innerHTML = `
    <div style="text-align:center;margin-top:26px">
      <div style="font-family:var(--font-head);font-weight:700;font-size:32px">رول الجلسات</div>
      <div style="font-size:14px;color:var(--ink-2);margin-top:2px" id="roll-sub">رول يوم واحد من سجلّ المكتب — جميع المحاكم والدوائر</div>
      <div style="display:flex;align-items:center;gap:14px;margin:14px auto 0;max-width:520px">
        <span style="flex:1;border-top:2.5px solid var(--ink)"></span>
        <span style="color:var(--gold-deep);font-family:var(--font-head);font-weight:700;font-size:15px">✦ رول لسنة 2026 ✦</span>
        <span style="flex:1;border-top:2.5px solid var(--ink)"></span>
      </div>
    </div>

    <div class="toolbar">
      <div class="f-field" style="margin:0;min-width:210px">
        <label for="roll-date">تاريخ الرول</label>
        <input class="inp" type="date" id="roll-date" value="${defaultDate}">
      </div>
      <button class="btn" type="button" id="roll-show">عرض الرول</button>
      <button class="btn gold" type="button" id="roll-week">رول الأسبوع التجريبي</button>
      <span class="spacer"></span>
      <button class="btn ghost" type="button" onclick="window.print()">طباعة الرول</button>
    </div>
    <div id="holiday-box"></div>
    <div id="roll-box"><p class="loading-note">جارٍ تحميل الرول...</p></div>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:20px;margin-top:8px">
      <div style="font-size:13px;color:var(--ink-faint);max-width:46ch">
        راجع مدير المكتب هذا الرول وقارنه بأجندات المحاكم قبل الاعتماد.
        أي تأجيل يطرأ يُقيَّد في سجلّ القضية ذات اليوم ويُعاد طبع الرول.
      </div>
      <div class="sign-line" style="margin-top:0">
        <div class="sign-box">
          <div class="s-space"><span class="sig">أحمد الشريف</span></div>
          <p>اعتماد مدير المكتب — أ. أحمد الشريف</p>
        </div>
      </div>
    </div>`;

  const box = main.querySelector('#roll-box');
  const holidayBox = main.querySelector('#holiday-box');
  const dateInput = main.querySelector('#roll-date');

  function table(rows) {
    if (!rows.length) return '<div class="empty-note">لا جلسات مقيدة في هذا التاريخ</div>';
    return `<div class="ledger-scroll" style="margin-top:8px"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>اليوم والتاريخ</th><th>الساعة</th><th>القضية</th><th>الموكل</th><th>المحكمة والدائرة</th><th>المحامي الحاضر</th><th>الحالة / الغرض</th></tr></thead>
      <tbody>${rows.map((h, i) => `
        <tr>
          <td class="serial">${i + 1}</td>
          <td class="t-strong">${esc(fmtDateLong(h.hearing_date))}</td>
          <td>${esc(fmtTime(h.hearing_time))}</td>
          <td><a class="row-link" href="case.html?id=${encodeURIComponent(h.case_id || '')}">${esc(h.case_label || ((h.case_number || '') + ' لسنة ' + (h.case_year || '')))}</a>
            <span class="t-sub">${esc(h.subject || h.case_subject || '')}</span></td>
          <td>${esc(h.client_name || '')}</td>
          <td>${esc(h.court || '')}</td>
          <td>${esc(h.assigned_name || '')}</td>
          <td>${statusMark(h.result || 'scheduled', h.purpose || h.result_label || 'جلسة')}</td>
        </tr>`).join('')}
      </tbody></table></div>`;
  }

  async function load(date) {
    box.innerHTML = '<p class="loading-note">جارٍ تحميل الرول...</p>';
    const { hearings, holiday_warning } = await data.getRoll(date);
    const rows = data.isDemo() ? hearings.filter((h) => h.hearing_date === date) : hearings;
    holidayBox.innerHTML = holiday_warning
      ? `<div class="form-error show" style="margin-top:12px">تنبيه إجازة: هذا التاريخ يوافق إجازة رسمية مسجلة (${esc(typeof holiday_warning === 'string' ? holiday_warning : 'إجازة محكمة')}) — راجع أجندة المحكمة.</div>`
      : '';
    box.innerHTML = table(rows);
    main.querySelector('#roll-sub').textContent =
      'رول ' + fmtDateLong(date) + ' — ' + rows.length + ' قيد في هذا الرول';
  }

  async function loadWeek() {
    const { hearings } = await data.getRoll(defaultDate);
    holidayBox.innerHTML = '';
    box.innerHTML = table(hearings);
    main.querySelector('#roll-sub').textContent =
      'رول الجلسات القادمة — ' + hearings.length + ' قيود في هذا الرول';
  }

  main.querySelector('#roll-show').addEventListener('click', () => load(dateInput.value || defaultDate));
  main.querySelector('#roll-week').addEventListener('click', loadWeek);
  if (data.isDemo()) await loadWeek();
  else await load(defaultDate);
});
