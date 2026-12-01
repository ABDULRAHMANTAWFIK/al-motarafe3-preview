import { initPage, esc, fmtDateTime, statusMark, toast } from '../app.js';
import * as data from '../data.js';
import { openForm, val } from '../forms.js';

const TASK_TYPES = [
  ['custom', 'مهمة عامة'],
  ['appeal_filing', 'إيداع طعن'],
  ['fee_payment', 'دفع رسوم'],
  ['announcement', 'إعلان خصم'],
  ['memo_filing', 'إيداع مذكرة'],
  ['judgment_copy', 'استلام صورة حكم'],
  ['field_errand', 'مأمورية / مشوار'],
];

function taskRow(t, i, { withAssignee, closable }) {
  const overdue = t.is_overdue || (t.status !== 'done' && t.status !== 'completed' && t.due_at && new Date(t.due_at) < new Date() && t.status_label === 'متأخرة');
  return `<tr>
    <td class="serial">${i + 1}</td>
    <td><span class="t-strong">${esc(t.title)}</span>
      ${t.case_label || t.case_number ? `<span class="t-sub">قضية ${esc(t.case_label || ((t.case_number || '') + ' لسنة ' + (t.case_year || '')))}</span>` : ''}</td>
    ${withAssignee ? `<td>${esc(t.assignee_name || '—')}</td>` : ''}
    <td>${esc(fmtDateTime(t.due_at))}</td>
    <td>${t.priority === 1 ? '<span class="mark wine">عاجلة</span>' : t.priority === 3 ? '<span class="mark ink">منخفضة</span>' : '<span class="mark gold">عادية</span>'}</td>
    <td>${overdue ? '<span class="mark wine">متأخرة</span>' : statusMark(t.status, t.status_label)}</td>
    <td>${closable && !['done', 'completed', 'closed'].includes(String(t.status))
      ? `<button class="btn ghost small" data-close="${esc(t.id)}" type="button">إغلاق المهمة</button>` : ''}</td>
  </tr>`;
}

await initPage('tasks.html', async (main) => {
  const [members, cases] = await Promise.all([
    data.getMembers().catch(() => []),
    data.getCases().catch(() => []),
  ]);

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">المهام — <span>مهامي ومهام المكتب</span></div>
      <div class="d-ref" id="tasks-ref">جارٍ تحميل المهام...</div>
    </div>
    <div class="toolbar">
      <span class="spacer"></span>
      <button class="btn gold" id="new-task" type="button">+ مهمة جديدة</button>
    </div>
    <div id="tasks-sections"><p class="loading-note">جارٍ تحميل المهام...</p></div>`;

  const sections = main.querySelector('#tasks-sections');

  function wireClose() {
    sections.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await data.closeTask(btn.getAttribute('data-close'));
          toast(data.isDemo() ? 'أُغلقت المهمة (وضع المعاينة — تغيير محلي)' : 'أُغلقت المهمة وسُجلت في السجل');
          btn.closest('tr').style.opacity = '.55';
          btn.remove();
        } catch (e) { toast(e.message || 'تعذّر إغلاق المهمة', true); }
      });
    });
  }

  async function renderAll() {
    const [mine, all] = await Promise.all([data.getMyTasks(), data.getAllTasks()]);
    const overdueCount = (all || []).filter((t) => t.is_overdue).length;
    main.querySelector('#tasks-ref').innerHTML = overdueCount
      ? 'مهام متأخرة تحتاج متابعة فورية: <b>' + overdueCount + '</b>'
      : 'لا مهام متأخرة الآن';
    sections.innerHTML = `
      <div class="sec-title"><span class="no">١</span><h2>مهامي</h2><span class="line"></span></div>
      ${mine.length ? `<div class="ledger-scroll"><table class="ledger">
        <thead><tr><th class="serial">م</th><th>المهمة</th><th>الاستحقاق</th><th>الأولوية</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${mine.map((t, i) => taskRow(t, i, { withAssignee: false, closable: true })).join('')}</tbody></table></div>`
      : '<div class="empty-note">لا مهام مسندة إليّ الآن</div>'}

      <div class="sec-title"><span class="no">٢</span><h2>لوحة مهام المكتب</h2><span class="line"></span></div>
      <p class="sec-sub">كل مهام المكتب ومسندة لمن — لوحة متابعة المدير.</p>
      ${all.length ? `<div class="ledger-scroll"><table class="ledger">
        <thead><tr><th class="serial">م</th><th>المهمة</th><th>المسند إليه</th><th>الاستحقاق</th><th>الأولوية</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${all.map((t, i) => taskRow(t, i, { withAssignee: true, closable: false })).join('')}</tbody></table></div>`
      : '<div class="empty-note">لا مهام في المكتب بعد</div>'}`;
    wireClose();
  }

  main.querySelector('#new-task').addEventListener('click', () => {
    openForm({
      title: 'إسناد مهمة جديدة',
      submitLabel: 'قيد المهمة وإسنادها',
      body: `
        <div class="f-grid">
          <div class="f-field"><label for="nt-title">عنوان المهمة *</label>
            <input class="inp" id="nt-title" type="text" required placeholder="مثال: إيداع مذكرة الدفاع — قضية 4521"></div>
          <div class="f-field"><label for="nt-type">نوع المهمة</label>
            <select class="inp" id="nt-type">${TASK_TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
          <div class="f-field"><label for="nt-assignee">المسند إليه *</label>
            <select class="inp" id="nt-assignee" required>
              <option value="">— اختر عضو المكتب —</option>
              ${members.map((m) => `<option value="${esc(m.user_id || m.id)}">${esc(m.full_name)}</option>`).join('')}
            </select></div>
          <div class="f-field"><label for="nt-case">قضية مرتبطة</label>
            <select class="inp" id="nt-case">
              <option value="">— بلا قضية —</option>
              ${cases.map((k) => `<option value="${esc(k.id)}">${esc(k.case_number)} لسنة ${esc(k.case_year)} — ${esc(k.subject || '')}</option>`).join('')}
            </select></div>
          <div class="f-field"><label for="nt-due">موعد الاستحقاق</label>
            <input class="inp" id="nt-due" type="datetime-local"></div>
          <div class="f-field"><label for="nt-priority">الأولوية</label>
            <select class="inp" id="nt-priority">
              <option value="1">عاجلة</option>
              <option value="2" selected>عادية</option>
              <option value="3">منخفضة</option>
            </select></div>
        </div>
        <div class="f-field"><label for="nt-desc">وصف المهمة</label>
          <textarea class="inp" id="nt-desc" placeholder="تفاصيل التنفيذ وأي مستندات مطلوبة"></textarea></div>`,
      onSubmit: async (form) => {
        const dueRaw = val(form, '#nt-due');
        const payload = {
          title: val(form, '#nt-title'),
          type: val(form, '#nt-type'),
          assignee_user_id: val(form, '#nt-assignee'),
          priority: Number(val(form, '#nt-priority')) || 2,
          description: val(form, '#nt-desc') || undefined,
        };
        const caseId = val(form, '#nt-case');
        if (caseId) payload.case_id = caseId;
        if (dueRaw) payload.due_at = new Date(dueRaw).toISOString();
        await data.createTask(payload);
        await renderAll();
        toast(data.isDemo() ? 'قُيّدت المهمة وأُسندت (وضع المعاينة — حفظ محلي للعرض)' : 'قُيّدت المهمة وأُسندت إلى العضو');
      },
    });
  });

  await renderAll();
});
