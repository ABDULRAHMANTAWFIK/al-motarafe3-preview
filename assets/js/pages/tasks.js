import { initPage, esc, fmtDateTime, statusMark, toast } from '../app.js';
import * as data from '../data.js';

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
  const [mine, all] = await Promise.all([data.getMyTasks(), data.getAllTasks()]);
  const overdueCount = (all || []).filter((t) => t.is_overdue).length;

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">المهام — <span>مهامي ومهام المكتب</span></div>
      <div class="d-ref">${overdueCount ? 'مهام متأخرة تحتاج متابعة فورية: <b>' + overdueCount + '</b>' : 'لا مهام متأخرة الآن'}</div>
    </div>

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

  main.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await data.closeTask(btn.getAttribute('data-close'));
        toast(data.isDemo() ? 'أُغلقت المهمة (وضع المعاينة — تغيير محلي)' : 'أُغلقت المهمة وسُجلت في السجل');
        btn.closest('tr').style.opacity = '.55';
        btn.remove();
      } catch (e) { toast(e.message || 'تعذّر إغلاق المهمة', true); }
    });
  });
});
