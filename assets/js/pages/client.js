import { initPage, esc, money, fmtDate, statusMark, wireTabs } from '../app.js';
import * as data from '../data.js';

const id = new URLSearchParams(location.search).get('id') || '';

await initPage('clients.html', async (main) => {
  const [client, allCases, poas, statement, timeline] = await Promise.all([
    data.getClient(id),
    data.getCases().catch(() => []),
    data.getPoas(id).catch(() => []),
    data.getStatement(id).catch(() => ({ entries: [], totals: {} })),
    data.getClientTimeline(id).catch(() => []),
  ]);
  const myCases = (allCases || []).filter((k) => String(k.client_id) === String(client.id));
  const totals = statement.totals || {};
  const entries = statement.entries || [];

  const entryLabel = {
    fee_charge: 'أتعاب مستحقة', fee_payment: 'دفعة من الموكل', expense: 'مصروفات قضائية',
    expense_reimbursement: 'رد مصروفات', adjustment: 'تسوية',
  };

  main.innerHTML = `
    <div style="margin-top:26px">
      <div class="folder-tab">${esc(client.full_name)} <small>${esc(client.code || 'ملف موكل')}</small></div>
    </div>
    <div class="sheet case-sheet">
      <div class="case-head">
        <div>
          <h1>ملف الموكل — <span class="cno">${esc(client.full_name)}</span></h1>
          <p class="vs">${client.type === 'company' ? 'شركة' : 'فرد'} &nbsp;•&nbsp; موكل بالمكتب منذ <b>${esc(client.since || fmtDate(client.created_at))}</b></p>
        </div>
        <div class="case-stamps">
          <span class="stamp ${client.status === 'archived' ? 'wine' : 'olive'}">${client.status === 'archived' ? 'مؤرشف' : 'موكل نشط'}</span>
        </div>
      </div>

      <div class="sec-title" style="margin-top:14px"><span class="no">١</span><h2>بيانات على غلاف الملف</h2><span class="line"></span></div>
      <div class="cover-grid">
        <div class="cg-item"><span>${client.type === 'company' ? 'السجل التجاري' : 'الرقم القومي'}</span><b>${esc(client.type === 'company' ? (client.commercial_register || '—') : (client.national_id || '—'))}</b></div>
        <div class="cg-item"><span>رقم الهاتف</span><b>${esc(client.phone || '—')}</b></div>
        <div class="cg-item"><span>واتساب</span><b>${esc(client.whatsapp || client.phone || '—')}</b></div>
        <div class="cg-item"><span>العنوان</span><b>${esc(client.address || '—')}</b></div>
        ${client.job ? `<div class="cg-item"><span>المهنة / النشاط</span><b>${esc(client.job)}</b></div>` : ''}
        <div class="cg-item"><span>الرصيد المستحق</span><b>${client.balance != null ? money(client.balance) + ' جنيه' : (totals.balance != null ? money(totals.balance) + ' جنيه' : '—')}</b></div>
      </div>

      <div class="file-tabs" role="tablist">
        <button class="on" data-tab="cases" type="button">قضاياه (${myCases.length})</button>
        <button data-tab="poas" type="button">توكيلاته (${poas.length})</button>
        <button data-tab="fees" type="button">كشف الحساب</button>
        <button data-tab="record" type="button">قيود الملف</button>
      </div>

      <div class="tab-pane on" id="pane-cases">
        ${myCases.length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:560px">
          <thead><tr><th class="serial">م</th><th>القضية</th><th>المحكمة والدائرة</th><th>المحامي المسند</th><th>الحالة</th></tr></thead>
          <tbody>${myCases.map((k, i) => `
            <tr><td class="serial">${i + 1}</td>
              <td><a class="row-link" href="case.html?id=${encodeURIComponent(k.id)}">${esc(k.case_number)} لسنة ${esc(k.case_year)}</a><span class="t-sub">${esc(k.subject || '')}</span></td>
              <td>${esc(k.court || '—')}<span class="t-sub">${esc(k.circuit || '')}</span></td>
              <td>${esc(k.assigned_name || '—')}</td>
              <td>${statusMark(k.status, k.status_label)}</td></tr>`).join('')}
          </tbody></table></div>`
        : '<div class="empty-note">لا قضايا مقيدة لهذا الموكل بعد</div>'}
      </div>

      <div class="tab-pane" id="pane-poas">
        ${poas.length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:560px">
          <thead><tr><th class="serial">م</th><th>رقم التوكيل</th><th>جهة التوثيق</th><th>تاريخ الإصدار</th><th>النوع</th><th>الحالة</th></tr></thead>
          <tbody>${poas.map((p, i) => `
            <tr><td class="serial">${i + 1}</td>
              <td class="t-strong">${esc(p.poa_number)}</td>
              <td>${esc(p.notary_office || '—')}</td>
              <td>${esc(fmtDate(p.issue_date))}</td>
              <td>${p.type === 'general' ? 'عام' : 'خاص'}</td>
              <td>${statusMark(p.status === 'expiring' ? 'pending' : p.status, p.status === 'active' ? 'سارٍ' : (p.expiry_note || p.status))}</td></tr>`).join('')}
          </tbody></table></div>`
        : '<div class="empty-note">لا توكيلات مقيدة لهذا الموكل</div>'}
      </div>

      <div class="tab-pane" id="pane-fees">
        ${entries.length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:560px">
          <thead><tr><th class="serial">م</th><th>التاريخ</th><th>البيان</th><th>المبلغ</th><th>الرصيد الجاري</th></tr></thead>
          <tbody>${entries.map((e, i) => `
            <tr><td class="serial">${i + 1}</td>
              <td>${esc(fmtDate(e.entry_date))}</td>
              <td>${esc(entryLabel[e.entry_type] || e.entry_type)}<span class="t-sub">${esc(e.notes || '')}</span></td>
              <td class="amount">${money(e.amount_egp)} ج</td>
              <td class="amount">${e.running_balance != null ? money(e.running_balance) + ' ج' : '—'}</td></tr>`).join('')}
            <tr class="total-row"><td class="serial">∑</td><td colspan="3">الرصيد المستحق على الموكل</td><td class="amount">${money(totals.balance ?? 0)} ج</td></tr>
          </tbody></table></div>
          <div class="meter-cap" style="margin-top:8px">
            <span>أتعاب مستحقة: ${money(totals.charged_total ?? 0)} ج</span>
            <span>مدفوع: ${money(totals.paid_total ?? 0)} ج</span>
            <span>مصروفات: ${money(totals.expenses_total ?? 0)} ج</span>
          </div>`
        : '<div class="empty-note">لا حركات مالية مقيدة لهذا الموكل بعد</div>'}
      </div>

      <div class="tab-pane" id="pane-record">
        ${timeline.length ? `<ol class="timeline">${timeline.map((t, i) => `
          <li><span class="t-dot">${i + 1}</span>
            <div class="t-date">${esc(fmtDate(t.event_date || t.created_at))}</div>
            <div class="t-title">${esc(t.title || t.event_type || 'قيد')}</div>
            <p class="t-desc">${esc(t.description || '')}</p></li>`).join('')}</ol>`
        : '<div class="empty-note">لا قيود في ملف هذا الموكل بعد</div>'}
      </div>
    </div>`;
  wireTabs(main);
});
