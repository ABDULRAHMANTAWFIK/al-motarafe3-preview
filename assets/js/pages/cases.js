import { initPage, esc, money, fmtDate, statusMark, toast } from '../app.js';
import * as data from '../data.js';
import { openForm, val } from '../forms.js';

const CASE_TYPES = ['مدني', 'تجاري', 'عمال', 'أحوال شخصية', 'جنائي', 'إداري', 'تنفيذ', 'أخرى'];
const COURTS = ['محكمة بني سويف الابتدائية', 'محكمة الجيزة الابتدائية', 'محكمة الأسرة ببني سويف', 'محكمة بني سويف الاقتصادية', 'مجلس الدولة — بني سويف', 'محكمة استئناف بني سويف'];
const OPP_ROLES = [
  ['defendant', 'مدعى عليه'], ['plaintiff', 'مدعٍ'], ['accused', 'متهم'],
  ['victim', 'مجني عليه'], ['intervener', 'متدخل'], ['other', 'أخرى'],
];
const CLIENT_ROLES = [
  ['plaintiff', 'مدعٍ'], ['defendant', 'مدعى عليه'], ['victim', 'مجني عليه'],
  ['accused', 'متهم'], ['intervener', 'متدخل'], ['other', 'أخرى'],
];

await initPage('cases.html', async (main) => {
  const [cases, clients] = await Promise.all([data.getCases(), data.getClients()]);
  let activeStatus = 'all';

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">ملفات القضايا — <span>${cases.length} ملفاً</span> في سجلّ المكتب</div>
      <div class="d-ref">كل ملف فيه سجلّه الزمني ومستنداته وحسابه في مكان واحد</div>
    </div>
    <div class="toolbar">
      <label class="field-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
        <input id="case-search" type="text" placeholder="ابحث برقم القضية أو الموكل أو الموضوع...">
      </label>
      <div class="chips" role="group" aria-label="تصفية بالحالة">
        <button class="chip on" data-filter="all" type="button">الكل</button>
        <button class="chip" data-filter="active" type="button">جارية</button>
        <button class="chip" data-filter="judged" type="button">صدر الحكم</button>
      </div>
      <span class="spacer"></span>
      <button class="btn gold" id="new-case" type="button">+ قضية جديدة</button>
    </div>
    <div class="sec-title">
      <span class="no">١</span><h2>قيود القضايا</h2><span class="line"></span>
      <span class="more">يظهر الآن <b id="visible-count">${cases.length}</b> ملف</span>
    </div>
    <div class="ledger-scroll">
      <table class="ledger" id="cases-table">
        <thead><tr>
          <th class="serial">م</th><th>القضية</th><th>الموكل</th><th>المحكمة والدائرة</th>
          <th>المحامي المسند</th><th>قيمة المطالبة</th><th>الحالة</th>
        </tr></thead>
        <tbody id="cases-body"></tbody>
      </table>
    </div>
    <div class="empty-note" id="no-results" style="display:none">لا ملفات مطابقة — جرّب كلمة بحث أخرى</div>`;

  const body = main.querySelector('#cases-body');
  const countEl = main.querySelector('#visible-count');
  const emptyEl = main.querySelector('#no-results');
  const searchInput = main.querySelector('#case-search');

  function render() {
    const q = searchInput.value.trim();
    const rows = cases.filter((k) => {
      const okStatus = activeStatus === 'all' || String(k.status) === activeStatus
        || (activeStatus === 'active' && !['judged', 'closed', 'archived'].includes(String(k.status)));
      const hay = [k.case_number, k.case_year, k.subject, k.client_name, k.court].filter(Boolean).join(' ');
      return okStatus && (!q || hay.includes(q));
    });
    body.innerHTML = rows.map((k, i) => `
      <tr>
        <td class="serial">${i + 1}</td>
        <td><a class="row-link" href="case.html?id=${encodeURIComponent(k.id)}">${esc(k.case_number)} لسنة ${esc(k.case_year)}</a>
          <span class="t-sub">${esc(k.subject || '')}${k.type_label ? ' — ' + esc(k.type_label) : ''}</span></td>
        <td>${k.client_id ? `<a class="row-link" href="client.html?id=${encodeURIComponent(k.client_id)}">${esc(k.client_name || '')}</a>` : esc(k.client_name || '—')}</td>
        <td>${esc(k.court || '—')}${k.circuit ? '<span class="t-sub">' + esc(k.circuit) + '</span>' : ''}</td>
        <td>${esc(k.assigned_name || '—')}</td>
        <td class="amount">${k.claim_amount ? money(k.claim_amount) + ' ج' : '—'}</td>
        <td>${statusMark(k.status, k.status_label)}</td>
      </tr>`).join('');
    countEl.textContent = rows.length;
    emptyEl.style.display = rows.length ? 'none' : '';
  }
  searchInput.addEventListener('input', render);

  function oppRowHTML() {
    return `<div class="opp-row">
      <div class="f-field"><label>اسم الخصم *</label>
        <input class="inp opp-name" type="text" placeholder="الاسم الكامل للخصم"></div>
      <div class="f-field"><label>صفته</label>
        <select class="inp opp-role">${OPP_ROLES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <div class="f-field"><label>رقمه القومي</label>
        <input class="inp opp-nid" type="text" inputmode="numeric" placeholder="اختياري"></div>
      <button class="btn ghost small opp-remove" type="button">حذف</button>
    </div>`;
  }

  main.querySelector('#new-case').addEventListener('click', () => {
    const overlay = openForm({
      title: 'فتح ملف قضية جديد',
      submitLabel: 'فتح الملف وقيد القضية',
      body: `
        <div class="f-grid">
          <div class="f-field"><label for="nk-client">الموكل *</label>
            <select class="inp" id="nk-client" required>
              <option value="">— اختر الموكل صاحب الملف —</option>
              ${clients.map((c) => `<option value="${esc(c.id)}">${esc(c.full_name)}${c.code ? ' (' + esc(c.code) + ')' : ''}</option>`).join('')}
            </select></div>
          <div class="f-field"><label for="nk-role">صفة الموكل في القضية</label>
            <select class="inp" id="nk-role">${CLIENT_ROLES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
          <div class="f-field"><label for="nk-number">رقم القضية *</label>
            <input class="inp" id="nk-number" type="text" required placeholder="مثال: 4521"></div>
          <div class="f-field"><label for="nk-year">سنة القضية *</label>
            <input class="inp" id="nk-year" type="number" required min="1950" max="2100" value="2026"></div>
          <div class="f-field"><label for="nk-subject">موضوع القضية</label>
            <input class="inp" id="nk-subject" type="text" placeholder="مثال: تعويض عن إتلاف محل تجاري"></div>
          <div class="f-field"><label for="nk-type">نوع القضية</label>
            <select class="inp" id="nk-type">${CASE_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}</select></div>
          <div class="f-field"><label for="nk-court">المحكمة</label>
            <input class="inp" id="nk-court" type="text" list="courts-list" placeholder="اختر أو اكتب اسم المحكمة">
            <datalist id="courts-list">${COURTS.map((c) => `<option value="${c}"></option>`).join('')}</datalist></div>
          <div class="f-field"><label for="nk-chamber">الدائرة</label>
            <input class="inp" id="nk-chamber" type="text" placeholder="مثال: الدائرة 3 مدني كلي"></div>
          <div class="f-field"><label for="nk-claim">قيمة المطالبة (جنيه)</label>
            <input class="inp" id="nk-claim" type="number" min="0" placeholder="اختياري"></div>
          <div class="f-field"><label for="nk-filing">تاريخ القيد</label>
            <input class="inp" id="nk-filing" type="date"></div>
        </div>
        <div class="f-field"><label>الخصوم</label>
          <div id="opp-list">${oppRowHTML()}</div>
          <button class="btn ghost small" type="button" id="opp-add">+ إضافة خصم آخر</button>
          <div class="hint">إن طابق اسم خصمٍ موكلاً حالياً بالمكتب يظهر تنبيه تعارض مصالح بعد القيد — القيد لا يُمنع، لكن راجعه قبل المتابعة.</div>
        </div>
        <div class="f-field">
          <div class="checkline"><label><input type="checkbox" id="nk-has-hearing"> تحديد جلسة أولى الآن</label></div>
          <div class="f-grid" id="nk-hearing-fields" style="display:none">
            <div class="f-field"><label for="nk-h-date">تاريخ الجلسة الأولى</label>
              <input class="inp" id="nk-h-date" type="date"></div>
            <div class="f-field"><label for="nk-h-time">الوقت</label>
              <input class="inp" id="nk-h-time" type="time"></div>
            <div class="f-field"><label for="nk-h-roll">رقم الرول</label>
              <input class="inp" id="nk-h-roll" type="text" placeholder="اختياري"></div>
          </div>
        </div>
        <div class="f-field"><label for="nk-notes">ملاحظات على الملف</label>
          <textarea class="inp" id="nk-notes" placeholder="أي ملاحظات افتتاحية على القضية"></textarea></div>`,
      onSubmit: async (form) => {
        const opponents = [...form.querySelectorAll('.opp-row')].map((row) => ({
          full_name: row.querySelector('.opp-name').value.trim(),
          role: row.querySelector('.opp-role').value,
          national_id: row.querySelector('.opp-nid').value.trim() || undefined,
        })).filter((o) => o.full_name);
        const payload = {
          client_id: val(form, '#nk-client'),
          case_number: val(form, '#nk-number'),
          case_year: Number(val(form, '#nk-year')) || undefined,
          subject: val(form, '#nk-subject') || undefined,
          type_label: val(form, '#nk-type'),
          court: val(form, '#nk-court') || undefined,
          chamber: val(form, '#nk-chamber') || undefined,
          client_role: val(form, '#nk-role'),
          claim_amount: Number(val(form, '#nk-claim')) || undefined,
          filing_date: val(form, '#nk-filing') || undefined,
          notes: val(form, '#nk-notes') || undefined,
          opponents,
        };
        if (form.querySelector('#nk-has-hearing').checked && val(form, '#nk-h-date')) {
          payload.first_hearing = {
            hearing_date: val(form, '#nk-h-date'),
            hearing_time: val(form, '#nk-h-time') || undefined,
            roll_number: val(form, '#nk-h-roll') || undefined,
          };
        }
        const res = await data.createCase(payload);
        cases.unshift(res.case);
        const head = main.querySelector('.d-date span');
        if (head) head.textContent = cases.length + ' ملفاً';
        searchInput.value = '';
        render();
        if (res.conflict_alerts && res.conflict_alerts.length) {
          return {
            okMessage: 'فُتح ملف القضية ' + res.case.case_number + ' لسنة ' + res.case.case_year + ' وقُيّد في السجلّ.',
            warnings: res.conflict_alerts.map((a) => a.message),
          };
        }
        toast(data.isDemo()
          ? 'فُتح ملف القضية ' + res.case.case_number + ' لسنة ' + res.case.case_year + ' (وضع المعاينة — حفظ محلي للعرض)'
          : 'فُتح ملف القضية وقُيّد في سجلّ المكتب');
      },
    });
    const oppList = overlay.querySelector('#opp-list');
    overlay.querySelector('#opp-add').addEventListener('click', () => {
      oppList.insertAdjacentHTML('beforeend', oppRowHTML());
      wireOppRemove();
    });
    function wireOppRemove() {
      oppList.querySelectorAll('.opp-remove').forEach((b) => {
        b.onclick = () => { if (oppList.children.length > 1) b.closest('.opp-row').remove(); };
      });
    }
    wireOppRemove();
    const hToggle = overlay.querySelector('#nk-has-hearing');
    hToggle.addEventListener('change', () => {
      overlay.querySelector('#nk-hearing-fields').style.display = hToggle.checked ? '' : 'none';
    });
  });

  main.querySelectorAll('.chip[data-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      main.querySelectorAll('.chip[data-filter]').forEach((c) => c.classList.remove('on'));
      chip.classList.add('on');
      activeStatus = chip.getAttribute('data-filter');
      render();
    });
  });
  render();
});
