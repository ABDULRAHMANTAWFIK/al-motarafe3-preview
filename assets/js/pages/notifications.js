import { initPage, esc, fmtDateTime, toast } from '../app.js';
import * as data from '../data.js';

await initPage('notifications.html', async (main) => {
  const { notifications, unread_count } = await data.getNotifications();

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">الإشعارات — <span>${notifications.length} إشعاراً</span></div>
      <div class="d-ref">غير المقروء: <b id="unread-count">${unread_count}</b></div>
    </div>
    <div class="toolbar">
      <button class="btn" type="button" id="read-all">تعليم الكل كمقروء</button>
    </div>
    ${notifications.length ? `<ul class="notif-list" id="notif-list">
      ${notifications.map((n) => `
        <li class="${n.read_at ? '' : 'unread'}">
          <span class="n-dot"></span>
          <div class="n-body"><b>${esc(n.title || '')}</b><br>${esc(n.body || '')}</div>
          <span class="n-time">${esc(fmtDateTime(n.created_at))}</span>
        </li>`).join('')}
    </ul>` : '<div class="empty-note">لا إشعارات بعد</div>'}`;

  main.querySelector('#read-all').addEventListener('click', async () => {
    try {
      await data.markAllRead();
      main.querySelectorAll('#notif-list li').forEach((li) => li.classList.remove('unread'));
      const c = main.querySelector('#unread-count');
      if (c) c.textContent = '0';
      const dot = document.getElementById('nav-unread');
      if (dot) dot.classList.remove('show');
      toast('عُلّمت كل الإشعارات كمقروءة');
    } catch (e) { toast(e.message || 'تعذّر تنفيذ الإجراء', true); }
  });
});
