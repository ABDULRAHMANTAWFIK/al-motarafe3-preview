import { initPage, esc, money } from '../app.js';
import * as data from '../data.js';

await initPage('clients.html', async (main) => {
  const clients = await data.getClients();
  let activeType = 'all';

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">سجلّ الموكلين — <span>${clients.length} موكلاً</span> لكلٍّ منهم ملف شامل</div>
      <div class="d-ref">قضاياهم ومستنداتهم وتوكيلاتهم وحسابهم في قيدٍ واحد</div>
    </div>

    <div class="toolbar">
      <label class="field-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
        <input id="client-search" type="text" placeholder="ابحث في السجل بالاسم أو الرقم القومي أو الهاتف...">
      </label>
      <div class="chips" role="group" aria-label="تصفية بالنوع">
        <button class="chip on" data-filter="all" type="button">الكل</button>
        <button class="chip" data-filter="individual" type="button">أفراد</button>
        <button class="chip" data-filter="company" type="button">شركات</button>
      </div>
    </div>

    <div class="sec-title">
      <span class="no">١</span><h2>قيود الموكلين</h2><span class="line"></span>
      <span class="more">يظهر الآن <b id="visible-count">${clients.length}</b> قيد</span>
    </div>
    <div class="ledger-scroll">
      <table class="ledger" id="clients-table">
        <thead><tr>
          <th class="serial">م</th><th>الموكل</th><th>الرقم القومي / السجل التجاري</th>
          <th>رقم الهاتف</th><th>عدد القضايا</th><th>الرصيد المستحق</th><th>آخر قيد</th>
        </tr></thead>
        <tbody id="clients-body"></tbody>
      </table>
    </div>
    <div class="empty-note" id="no-results" style="display:none">لا قيود مطابقة في السجل — جرّب كلمة بحث أخرى</div>`;

  const body = main.querySelector('#clients-body');
  const countEl = main.querySelector('#visible-count');
  const emptyEl = main.querySelector('#no-results');
  const searchInput = main.querySelector('#client-search');

  function render() {
    const q = searchInput.value.trim();
    const rows = clients.filter((c) => {
      const okType = activeType === 'all' || c.type === activeType;
      const hay = [c.full_name, c.national_id, c.commercial_register, c.phone, c.code].filter(Boolean).join(' ');
      return okType && (!q || hay.includes(q));
    });
    body.innerHTML = rows.map((c, i) => `
      <tr data-type="${esc(c.type || 'individual')}">
        <td class="serial">${i + 1}</td>
        <td><a class="row-link" href="client.html?id=${encodeURIComponent(c.id)}">${esc(c.full_name)}</a>
          <span class="t-sub">${esc(c.code || '')}${c.job ? ' — ' + esc(c.job) : ''}</span></td>
        <td>${esc(c.type === 'company' ? ('سجل تجاري ' + (c.commercial_register || '—')) : (c.national_id || '—'))}</td>
        <td>${esc(c.phone || '—')}</td>
        <td>${c.cases_count == null ? '—' : (c.cases_count === 0 ? 'بانتظار أول قضية' : c.cases_count + ' قضايا')}</td>
        <td class="amount">${c.balance == null ? '—' : (Number(c.balance) > 0 ? money(c.balance) + ' ج' : 'لا يوجد')}</td>
        <td>${esc(c.last_activity || '—')}</td>
      </tr>`).join('');
    countEl.textContent = rows.length;
    emptyEl.style.display = rows.length ? 'none' : '';
  }
  searchInput.addEventListener('input', render);
  main.querySelectorAll('.chip[data-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      main.querySelectorAll('.chip[data-filter]').forEach((c) => c.classList.remove('on'));
      chip.classList.add('on');
      activeType = chip.getAttribute('data-filter');
      render();
    });
  });
  render();
});
