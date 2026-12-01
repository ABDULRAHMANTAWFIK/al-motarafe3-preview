import { initPage, esc, money, fmtDate, statusMark } from '../app.js';
import * as data from '../data.js';

await initPage('cases.html', async (main) => {
  const cases = await data.getCases();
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
