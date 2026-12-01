import { initPage, esc, money, fmtDate, fmtSize, statusMark, wireTabs, toast } from '../app.js';
import * as data from '../data.js';
import * as api from '../api.js';
import { openForm, val } from '../forms.js';

const id = new URLSearchParams(location.search).get('id') || 'k1';

await initPage('cases.html', async (main) => {
  const detail = await data.getCase(id);
  const k = detail.case;
  const docs = await data.getCaseDocuments(k.id).catch(() => []);
  const statement = k.client_id
    ? await data.getStatement(k.client_id).catch(() => ({ entries: [], totals: {} }))
    : { entries: [], totals: {} };
  const deadlines = (await data.getUpcomingDeadlines(60).catch(() => []))
    .filter((d) => d.case_id && String(d.case_id) === String(k.id));
  const poas = k.client_id ? await data.getPoas(k.client_id).catch(() => []) : [];
  const poa = poas[0];

  const entryLabel = {
    fee_charge: 'أتعاب مستحقة', fee_payment: 'دفعة من الموكل', expense: 'مصروفات قضائية',
    expense_reimbursement: 'رد مصروفات', adjustment: 'تسوية',
  };
  const docTag = (mime) => {
    if (!mime) return '<span class="doc-tag doc">مستند</span>';
    if (mime.includes('pdf')) return '<span class="doc-tag">PDF</span>';
    if (mime.startsWith('image/')) return '<span class="doc-tag img">صورة</span>';
    if (mime.includes('word') || mime.includes('document')) return '<span class="doc-tag doc">DOC</span>';
    return '<span class="doc-tag doc">ملف</span>';
  };

  main.innerHTML = `
    <div style="margin-top:26px">
      <div class="folder-tab">ملف قضية ${esc(k.case_number)} <small>لسنة ${esc(k.case_year)} — ${esc(k.type_label || '')}</small></div>
    </div>
    <div class="sheet case-sheet">
      <div class="case-head">
        <div>
          <h1>قضية <span class="cno">${esc(k.case_number)} لسنة ${esc(k.case_year)}</span> — ${esc(k.subject || '')}</h1>
          <p class="vs">الموكل: <b>${k.client_id ? `<a class="row-link" href="client.html?id=${encodeURIComponent(k.client_id)}">${esc(k.client_name || '')}</a>` : esc(k.client_name || '—')}</b>
          ${detail.opponents?.length ? ' &nbsp;•&nbsp; الخصم: <b>' + esc(detail.opponents.map((o) => o.name).join('، ')) + '</b>' : ''}
          &nbsp;•&nbsp; فُتح الملف في ${esc(fmtDate(k.filed_date || k.created_at))}</p>
        </div>
        <div class="case-stamps">
          <span class="stamp gold">قُيّدت</span>
          ${String(k.status) === 'judged' ? '<span class="stamp wine">صدر الحكم</span>' : ''}
        </div>
      </div>

      <div class="cols" style="margin-top:18px">
        <div>
          <div class="sec-title" style="margin-top:4px"><span class="no">١</span><h2>بيانات على غلاف الملف</h2><span class="line"></span></div>
          <div class="cover-grid">
            <div class="cg-item"><span>رقم القضية</span><b>${esc(k.case_number)} لسنة ${esc(k.case_year)}</b></div>
            <div class="cg-item"><span>نوع القضية</span><b>${esc(k.type_label || '—')}</b></div>
            <div class="cg-item"><span>المحكمة</span><b>${esc(k.court || '—')}</b></div>
            <div class="cg-item"><span>الدائرة</span><b>${esc(k.circuit || '—')}</b></div>
            <div class="cg-item"><span>الموكل</span><b>${esc(k.client_name || '—')}</b></div>
            <div class="cg-item"><span>الخصم</span><b>${esc(detail.opponents?.map((o) => o.name).join('، ') || k.opponent || '—')}</b></div>
            <div class="cg-item"><span>قيمة المطالبة</span><b>${k.claim_amount ? money(k.claim_amount) + ' جنيه' : '—'}</b></div>
            <div class="cg-item"><span>تاريخ القيد</span><b>${esc(fmtDate(k.filed_date || k.created_at))}</b></div>
            <div class="cg-item"><span>المحامي المسند</span><b>${esc(k.assigned_name || '—')}</b></div>
            <div class="cg-item"><span>الحالة</span><b>${esc(k.status_label || k.status || '—')}</b></div>
          </div>

          <div class="file-tabs" role="tablist">
            <button class="on" data-tab="record" type="button">سجلّ القضية</button>
            <button data-tab="docs" type="button">المستندات (${docs.length})</button>
            <button data-tab="fees" type="button">حساب الأتعاب</button>
          </div>

          <div class="tab-pane on" id="pane-record">
            ${detail.timeline?.length ? `<ol class="timeline">${detail.timeline.map((t, i) => `
              <li class="${t.final || t.event_type === 'judgment' ? 'final' : ''}">
                <span class="t-dot">${i + 1}</span>
                <div class="t-date">${esc(fmtDate(t.event_date || t.created_at))}</div>
                <div class="t-title">${esc(t.title || t.event_type || 'قيد')}</div>
                <p class="t-desc">${esc(t.description || '')}</p></li>`).join('')}</ol>`
            : '<div class="empty-note">لا قيود في سجلّ هذه القضية بعد</div>'}
          </div>

          <div class="tab-pane" id="pane-docs">
            ${docs.length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:520px">
              <thead><tr><th class="serial">م</th><th>المستند</th><th>النوع</th><th>تاريخ الإرفاق</th><th>الحجم</th><th></th></tr></thead>
              <tbody>${docs.map((d, i) => `
                <tr><td class="serial">${i + 1}</td>
                  <td class="t-strong">${esc(d.name)}</td>
                  <td>${docTag(d.mime_type)}</td>
                  <td>${esc(fmtDate(d.created_at))}${d.source === 'scan' ? '<span class="t-sub">بالماسح الضوئي</span>' : ''}</td>
                  <td>${esc(fmtSize(d.size_bytes))}</td>
                  <td>${data.isDemo() ? '' : `<button class="btn ghost small" data-download="${esc(d.id)}" type="button">تنزيل</button>`}</td></tr>`).join('')}
              </tbody></table></div>
              <p style="font-size:12.5px;color:var(--ink-faint);margin-top:10px">كل مستند يُحفظ داخل ملف الموكل والقضية معاً، وما يُمسح من تطبيق الأندرويد يظهر هنا تلقائياً.</p>`
            : '<div class="empty-note">لا مستندات مرفقة بهذا الملف بعد</div>'}
          </div>

          <div class="tab-pane" id="pane-fees">
            ${(statement.entries || []).length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:520px">
              <thead><tr><th class="serial">م</th><th>التاريخ</th><th>البيان</th><th>المبلغ</th><th>الرصيد الجاري</th></tr></thead>
              <tbody>${statement.entries.map((e, i) => `
                <tr><td class="serial">${i + 1}</td>
                  <td>${esc(fmtDate(e.entry_date))}</td>
                  <td>${esc(entryLabel[e.entry_type] || e.entry_type)}<span class="t-sub">${esc(e.notes || '')}</span></td>
                  <td class="amount">${money(e.amount_egp)} ج</td>
                  <td class="amount">${e.running_balance != null ? money(e.running_balance) + ' ج' : '—'}</td></tr>`).join('')}
                <tr class="total-row"><td class="serial">∑</td><td colspan="3">رصيد الموكل الكلي المستحق</td><td class="amount">${money(statement.totals?.balance ?? 0)} ج</td></tr>
              </tbody></table></div>
              <p style="font-size:12.5px;color:var(--ink-faint);margin-top:10px">كشف حساب الموكل الموحّد عبر كل قضاياه — التفاصيل الكاملة في ملف الموكل.</p>`
            : '<div class="empty-note">لا حركات مالية على موكل هذه القضية بعد</div>'}
          </div>
        </div>

        <aside class="side">
          <div class="sec-title" style="margin-top:4px"><span class="no">٢</span><h2>المواعيد المحفوظة</h2><span class="line"></span></div>
          ${deadlines.length ? deadlines.map((d) => `
            <div style="border:1.5px solid var(--wine);background:var(--wine-bg);padding:14px 16px 11px;margin-bottom:12px;position:relative">
              <div style="font-size:12.5px;font-weight:700;color:var(--wine)">${esc(d.type_label || d.title || 'ميعاد إجرائي')}</div>
              <div style="font-family:var(--font-head);font-weight:700;font-size:21px;margin:3px 0">${esc(fmtDate(d.due_date))}</div>
              <div style="font-size:13px;color:var(--ink-2)">متبقٍّ ${d.days_remaining ?? '—'} يوم من اليوم</div>
            </div>`).join('')
          : '<p style="font-size:13.5px;color:var(--ink-faint)">لا مواعيد إجرائية محفوظة لهذه القضية.</p>'}

          ${poa ? `<div class="sec-title"><span class="no">٣</span><h2>توكيل القضية</h2><span class="line"></span></div>
          <div class="cover-grid" style="grid-template-columns:1fr">
            <div class="cg-item"><span>رقم التوكيل</span><b>${esc(poa.poa_number)}</b></div>
            <div class="cg-item"><span>جهة التوثيق</span><b>${esc(poa.notary_office || '—')}</b></div>
            <div class="cg-item"><span>تاريخ التوكيل</span><b>${esc(fmtDate(poa.issue_date))}</b></div>
            <div class="cg-item"><span>الحالة</span><b>${poa.status === 'active' ? 'سارٍ' : esc(poa.expiry_note || poa.status)}</b></div>
          </div>` : ''}

          <div class="sec-title"><span class="no">٤</span><h2>إجراءات سريعة</h2><span class="line"></span></div>
          <div style="display:flex;flex-direction:column;gap:9px">
            <button class="btn gold" type="button" id="new-hearing">+ جلسة جديدة لهذه القضية</button>
            <a class="btn" href="hearings.html">فتح رول الجلسات</a>
            <a class="btn ghost" href="tasks.html">مهام مرتبطة بالمكتب</a>
            <button class="btn ghost" type="button" onclick="window.print()">طباعة ملف القضية</button>
          </div>
        </aside>
      </div>
    </div>`;
  wireTabs(main);

  main.querySelector('#new-hearing').addEventListener('click', () => {
    openForm({
      title: 'قيد جلسة جديدة — قضية ' + k.case_number + ' لسنة ' + k.case_year,
      submitLabel: 'قيد الجلسة',
      body: `
        <div class="f-grid">
          <div class="f-field"><label for="ch-date">تاريخ الجلسة *</label>
            <input class="inp" id="ch-date" type="date" required></div>
          <div class="f-field"><label for="ch-time">الوقت</label>
            <input class="inp" id="ch-time" type="time"></div>
          <div class="f-field"><label for="ch-chamber">الدائرة</label>
            <input class="inp" id="ch-chamber" type="text" value="${esc(k.circuit || '')}" placeholder="دائرة نظر الجلسة"></div>
          <div class="f-field"><label for="ch-roll">رقم الرول</label>
            <input class="inp" id="ch-roll" type="text" placeholder="اختياري"></div>
          <div class="f-field"><label for="ch-purpose">الغرض من الحضور</label>
            <input class="inp" id="ch-purpose" type="text" placeholder="مثال: تقديم مستندات الدخل"></div>
        </div>`,
      onSubmit: async (form) => {
        const payload = {
          hearing_date: val(form, '#ch-date'),
          hearing_time: val(form, '#ch-time') || undefined,
          chamber: val(form, '#ch-chamber') || undefined,
          roll_number: val(form, '#ch-roll') || undefined,
          purpose: val(form, '#ch-purpose') || undefined,
        };
        const res = await data.createHearing(k.id, payload);
        if (data.isDemo()) {
          const list = main.querySelector('.timeline');
          if (list) {
            const n = list.children.length + 1;
            list.insertAdjacentHTML('beforeend', `
              <li><span class="t-dot">${n}</span>
                <div class="t-date">${esc(fmtDate(payload.hearing_date))}</div>
                <div class="t-title">تحديد جلسة</div>
                <p class="t-desc">جلسة قُيّدت من ملف القضية${payload.purpose ? ' — ' + esc(payload.purpose) : ''}، وتظهر في رول الجلسات.</p></li>`);
          }
        }
        if (res && res.holiday_warning) {
          return { warnings: [res.holiday_warning.message || 'تاريخ الجلسة يوافق إجازة رسمية للمحاكم'], okMessage: 'قُيّدت الجلسة في سجلّ القضية والرول.' };
        }
        toast(data.isDemo() ? 'قُيّدت الجلسة في سجلّ القضية (وضع المعاينة — حفظ محلي للعرض)' : 'قُيّدت الجلسة في سجلّ القضية والرول');
      },
    });
  });

  main.querySelectorAll('[data-download]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.request(api.ws('/documents/' + btn.getAttribute('data-download') + '/download'), { raw: true });
        if (!res.ok) throw new Error('تعذّر التنزيل');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = '';
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      } catch (e) { toast(e.message || 'تعذّر تنزيل المستند', true); }
    });
  });
});
