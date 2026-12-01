import { initPage, esc, money, toast } from '../app.js';
import * as data from '../data.js';
import { openForm, val } from '../forms.js';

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
      <span class="spacer"></span>
      <button class="btn gold" id="new-client" type="button">+ موكل جديد</button>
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

  main.querySelector('#new-client').addEventListener('click', () => {
    const overlay = openForm({
      title: 'قيد موكل جديد في السجلّ',
      submitLabel: 'قيد الموكل',
      body: `
        <div class="f-grid">
          <div class="f-field"><label for="nc-name">الاسم الكامل *</label>
            <input class="inp" id="nc-name" type="text" required placeholder="اسم الموكل أو اسم الشركة"></div>
          <div class="f-field"><label for="nc-type">نوع الموكل</label>
            <select class="inp" id="nc-type">
              <option value="individual">فرد</option>
              <option value="company">شركة / جهة</option>
            </select></div>
          <div class="f-field" data-for="individual"><label for="nc-national">الرقم القومي</label>
            <input class="inp" id="nc-national" type="text" inputmode="numeric" placeholder="14 رقماً"></div>
          <div class="f-field" data-for="company" style="display:none"><label for="nc-register">السجل التجاري</label>
            <input class="inp" id="nc-register" type="text" placeholder="رقم السجل التجاري"></div>
          <div class="f-field" data-for="company" style="display:none"><label for="nc-tax">البطاقة الضريبية</label>
            <input class="inp" id="nc-tax" type="text" placeholder="رقم البطاقة الضريبية"></div>
          <div class="f-field"><label for="nc-phone">رقم الهاتف</label>
            <input class="inp" id="nc-phone" type="tel" placeholder="01xxxxxxxxx"></div>
          <div class="f-field"><label for="nc-whatsapp">رقم الواتساب</label>
            <input class="inp" id="nc-whatsapp" type="tel" placeholder="إن اختلف عن الهاتف"></div>
          <div class="f-field"><label for="nc-job">المهنة / النشاط</label>
            <input class="inp" id="nc-job" type="text" placeholder="مثال: تاجر — محل أدوات كهربائية"></div>
          <div class="f-field"><label for="nc-address">العنوان</label>
            <input class="inp" id="nc-address" type="text" placeholder="المحافظة — المركز — الشارع"></div>
        </div>
        <div class="f-field"><label for="nc-notes">ملاحظات سرية على الملف</label>
          <textarea class="inp" id="nc-notes" placeholder="لا تظهر إلا لمن له صلاحية الملاحظات السرية"></textarea></div>`,
      onSubmit: async (form) => {
        const type = val(form, '#nc-type');
        const payload = {
          type,
          full_name: val(form, '#nc-name'),
          phone: val(form, '#nc-phone') || undefined,
          whatsapp: val(form, '#nc-whatsapp') || undefined,
          address: val(form, '#nc-address') || undefined,
          private_notes: val(form, '#nc-notes') || undefined,
        };
        const job = val(form, '#nc-job');
        if (job) payload.extra_data = { job };
        if (type === 'company') {
          payload.commercial_register = val(form, '#nc-register') || undefined;
          payload.tax_id = val(form, '#nc-tax') || undefined;
        } else {
          payload.national_id = val(form, '#nc-national') || undefined;
        }
        const created = await data.createClient(payload);
        clients.unshift(created);
        const head = main.querySelector('.d-date span');
        if (head) head.textContent = clients.length + ' موكلاً';
        searchInput.value = '';
        render();
        toast(data.isDemo()
          ? 'قُيّد الموكل «' + created.full_name + '» في السجلّ (وضع المعاينة — حفظ محلي للعرض)'
          : 'قُيّد الموكل «' + created.full_name + '» في سجلّ المكتب');
      },
    });
    const typeSel = overlay.querySelector('#nc-type');
    const syncType = () => {
      overlay.querySelectorAll('[data-for]').forEach((f) => {
        f.style.display = f.getAttribute('data-for') === typeSel.value ? '' : 'none';
      });
    };
    typeSel.addEventListener('change', syncType);
    syncType();
  });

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
