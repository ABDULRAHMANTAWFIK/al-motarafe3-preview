import { initPage, esc, fmtDateLong, fmtTime, statusMark, todayISO, toast } from '../app.js';
import * as data from '../data.js';
import { openForm, val } from '../forms.js';
import { DEMO_TODAY } from '../demo-data.js';

await initPage('hearings.html', async (main) => {
  const defaultDate = data.isDemo() ? DEMO_TODAY : todayISO();
  const cases = await data.getCases().catch(() => []);
  let view = data.isDemo() ? 'week' : 'date';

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
      <button class="btn gold" type="button" id="new-hearing">+ جلسة جديدة</button>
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
      <thead><tr><th class="serial">م</th><th>اليوم والتاريخ</th><th>الساعة</th><th>القضية</th><th>الموكل</th><th>المحكمة والدائرة</th><th>المحامي الحاضر</th><th>الحالة / الغرض</th><th></th></tr></thead>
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
          <td>${h.id && h.result !== 'adjourned' ? `<button class="btn ghost small" type="button" data-adjourn="${esc(h.id)}" data-label="${esc(h.case_label || ((h.case_number || '') + ' لسنة ' + (h.case_year || '')))}">تأجيل</button>` : ''}</td>
        </tr>`).join('')}
      </tbody></table></div>`;
  }

  function wireAdjourn() {
    box.querySelectorAll('[data-adjourn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hearingId = btn.getAttribute('data-adjourn');
        const label = btn.getAttribute('data-label');
        openForm({
          title: 'تأجيل جلسة — قضية ' + label,
          submitLabel: 'قيد التأجيل',
          body: `
            <div class="f-grid">
              <div class="f-field"><label for="aj-date">تاريخ الجلسة الجديدة *</label>
                <input class="inp" id="aj-date" type="date" required></div>
              <div class="f-field"><label for="aj-time">الوقت</label>
                <input class="inp" id="aj-time" type="time"></div>
              <div class="f-field"><label for="aj-reason">سبب التأجيل</label>
                <input class="inp" id="aj-reason" type="text" placeholder="مثال: للاطلاع وتبادل المستندات"></div>
              <div class="f-field"><label for="aj-notes">ملاحظات الجلسة المنقضية</label>
                <input class="inp" id="aj-notes" type="text" placeholder="ما تم في الجلسة المؤجلة"></div>
            </div>`,
          onSubmit: async (form) => {
            const res = await data.adjournHearing(hearingId, {
              new_date: val(form, '#aj-date'),
              new_time: val(form, '#aj-time') || undefined,
              reason: val(form, '#aj-reason') || undefined,
              result_notes: val(form, '#aj-notes') || undefined,
            });
            await reload();
            if (res && res.holiday_warning) {
              return { warnings: [res.holiday_warning.message || 'التاريخ الجديد يوافق إجازة رسمية للمحاكم'], okMessage: 'قُيّد التأجيل وأُنشئت الجلسة التالية في السجلّ.' };
            }
            toast(data.isDemo() ? 'قُيّد التأجيل في الرول (وضع المعاينة — حفظ محلي للعرض)' : 'قُيّد التأجيل وأُنشئت الجلسة التالية');
          },
        });
      });
    });
  }

  async function reload() {
    if (view === 'week') await loadWeek();
    else await load(dateInput.value || defaultDate);
  }

  async function load(date) {
    view = 'date';
    box.innerHTML = '<p class="loading-note">جارٍ تحميل الرول...</p>';
    const { hearings, holiday_warning } = await data.getRoll(date);
    const rows = data.isDemo() ? hearings.filter((h) => h.hearing_date === date) : hearings;
    holidayBox.innerHTML = holiday_warning
      ? `<div class="form-error show" style="margin-top:12px">تنبيه إجازة: هذا التاريخ يوافق إجازة رسمية مسجلة (${esc(typeof holiday_warning === 'string' ? holiday_warning : 'إجازة محكمة')}) — راجع أجندة المحكمة.</div>`
      : '';
    box.innerHTML = table(rows);
    wireAdjourn();
    main.querySelector('#roll-sub').textContent =
      'رول ' + fmtDateLong(date) + ' — ' + rows.length + ' قيد في هذا الرول';
  }

  async function loadWeek() {
    view = 'week';
    const { hearings } = await data.getRoll(defaultDate);
    holidayBox.innerHTML = '';
    box.innerHTML = table(hearings);
    wireAdjourn();
    main.querySelector('#roll-sub').textContent =
      'رول الجلسات القادمة — ' + hearings.length + ' قيود في هذا الرول';
  }

  main.querySelector('#new-hearing').addEventListener('click', () => {
    openForm({
      title: 'قيد جلسة جديدة في الرول',
      submitLabel: 'قيد الجلسة',
      body: `
        <div class="f-grid">
          <div class="f-field"><label for="nh-case">القضية *</label>
            <select class="inp" id="nh-case" required>
              <option value="">— اختر القضية —</option>
              ${cases.map((k) => `<option value="${esc(k.id)}">${esc(k.case_number)} لسنة ${esc(k.case_year)} — ${esc(k.subject || '')} (${esc(k.client_name || '')})</option>`).join('')}
            </select></div>
          <div class="f-field"><label for="nh-purpose">الغرض من الحضور</label>
            <input class="inp" id="nh-purpose" type="text" placeholder="مثال: مرافعة — المذكرة جاهزة"></div>
          <div class="f-field"><label for="nh-date">تاريخ الجلسة *</label>
            <input class="inp" id="nh-date" type="date" required value="${defaultDate}"></div>
          <div class="f-field"><label for="nh-time">الوقت</label>
            <input class="inp" id="nh-time" type="time"></div>
          <div class="f-field"><label for="nh-chamber">الدائرة</label>
            <input class="inp" id="nh-chamber" type="text" placeholder="إن اختلفت عن دائرة الملف"></div>
          <div class="f-field"><label for="nh-roll">رقم الرول</label>
            <input class="inp" id="nh-roll" type="text" placeholder="اختياري"></div>
        </div>`,
      onSubmit: async (form) => {
        const res = await data.createHearing(val(form, '#nh-case'), {
          hearing_date: val(form, '#nh-date'),
          hearing_time: val(form, '#nh-time') || undefined,
          chamber: val(form, '#nh-chamber') || undefined,
          roll_number: val(form, '#nh-roll') || undefined,
          purpose: val(form, '#nh-purpose') || undefined,
        });
        await reload();
        if (res && res.holiday_warning) {
          return { warnings: [res.holiday_warning.message || 'تاريخ الجلسة يوافق إجازة رسمية للمحاكم'], okMessage: 'قُيّدت الجلسة في الرول.' };
        }
        toast(data.isDemo() ? 'قُيّدت الجلسة في الرول (وضع المعاينة — حفظ محلي للعرض)' : 'قُيّدت الجلسة في رول المكتب');
      },
    });
  });

  main.querySelector('#roll-show').addEventListener('click', () => load(dateInput.value || defaultDate));
  main.querySelector('#roll-week').addEventListener('click', loadWeek);
  if (data.isDemo()) await loadWeek();
  else await load(defaultDate);
});
