import { initPage, esc, money, fmtDate, toast } from '../app.js';
import * as data from '../data.js';
import * as api from '../api.js';

const ROLE_LABEL = { owner: 'مالك المكتب', manager: 'مدير', lawyer: 'محامٍ', secretary: 'سكرتير' };
const ACTION_LABEL = {
  view: 'عرض', edit: 'تعديل', download: 'تنزيل', print: 'طباعة',
  add_document: 'إضافة مستند', add_note: 'إضافة ملحوظة',
};
const ACTIONS = Object.keys(ACTION_LABEL);

await initPage('settings.html', async (main) => {
  const [workspaces, members, grants, clients, cases, sessions] = await Promise.all([
    data.getWorkspaces().catch(() => []),
    data.getMembers().catch(() => []),
    data.getGrants().catch(() => []),
    data.getClients().catch(() => []),
    data.getCases().catch(() => []),
    data.getSessions().catch(() => []),
  ]);
  const ws = workspaces.find((w) => String(w.id) === String(api.getWorkspaceId())) || workspaces[0] || {};

  main.innerHTML = `
    <div class="dayline">
      <div class="d-date">إعدادات المكتب — <span>${esc(ws.name || 'مساحة العمل')}</span></div>
      <div class="d-ref">الأعضاء والصلاحيات وأذونات الموارد من صفحة واحدة</div>
    </div>

    <div class="sec-title"><span class="no">١</span><h2>أعضاء المكتب</h2><span class="line"></span></div>
    ${members.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>العضو</th><th>الهاتف</th><th>الدور</th><th>سعر المقعد</th><th>الدافع</th><th>الحالة</th></tr></thead>
      <tbody id="members-body">${members.map(memberRow).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا أعضاء بعد</div>'}

    <div class="ledger-box">
      <h3>إضافة عضو إلى المكتب</h3>
      <form id="member-form">
        <div class="f-grid">
          <div class="f-field"><label for="mf-name">الاسم الكامل (لإنشاء سكرتير جديد)</label>
            <input class="inp" id="mf-name" type="text" placeholder="مثال: هبة محمود"></div>
          <div class="f-field"><label for="mf-phone">رقم الهاتف *</label>
            <input class="inp" id="mf-phone" type="tel" required placeholder="01xxxxxxxxx"></div>
          <div class="f-field"><label for="mf-role">الدور</label>
            <select class="inp" id="mf-role">
              <option value="lawyer">محامٍ — مقعد 100 جنيه</option>
              <option value="secretary">سكرتير — بلا مقعد مدفوع</option>
              <option value="manager">مدير</option>
            </select></div>
          <div class="f-field"><label for="mf-pass">كلمة مرور مؤقتة (عند إنشاء سكرتير جديد)</label>
            <input class="inp" id="mf-pass" type="text" placeholder="تُسلَّم للسكرتير مباشرة"></div>
        </div>
        <div class="form-error" id="mf-error"></div>
        <div class="form-ok" id="mf-ok"></div>
        <button class="btn gold" type="submit">+ إضافة العضو</button>
        <span style="font-size:12.5px;color:var(--ink-faint);margin-inline-start:10px">المحامي المسجل أصلاً يُربط بهاتفه؛ والسكرتير يُنشأ فوراً برقمه وكلمة مرور مؤقتة.</span>
      </form>
    </div>

    <div class="sec-title"><span class="no">٢</span><h2>أذونات الموارد الصريحة</h2><span class="line"></span></div>
    <p class="sec-sub">إذن لعضو بعينه على موكل أو قضية بعينها — هكذا يرى السكرتير ملف موكل واحداً دون بقية السجل.</p>
    ${grants.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>العضو</th><th>المورد</th><th>الأفعال الممنوحة</th><th>الحالة</th></tr></thead>
      <tbody id="grants-body">${grants.map(grantRow).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا أذونات صريحة ممنوحة بعد</div>'}

    <div class="ledger-box">
      <h3>منح إذن جديد</h3>
      <form id="grant-form">
        <div class="f-grid">
          <div class="f-field"><label for="gf-user">العضو</label>
            <select class="inp" id="gf-user" required>
              ${members.map((m) => `<option value="${esc(m.user_id || m.id)}">${esc(m.full_name)} — ${esc(ROLE_LABEL[m.role] || m.role)}</option>`).join('')}
            </select></div>
          <div class="f-field"><label for="gf-type">نوع المورد</label>
            <select class="inp" id="gf-type">
              <option value="client">ملف موكل</option>
              <option value="case">قضية</option>
            </select></div>
          <div class="f-field"><label for="gf-resource">المورد</label>
            <select class="inp" id="gf-resource" required></select></div>
          <div class="f-field"><label>الأفعال</label>
            <div class="checkline">
              ${ACTIONS.map((a) => `<label><input type="checkbox" name="gf-action" value="${a}" ${a === 'view' ? 'checked' : ''}> ${ACTION_LABEL[a]}</label>`).join('')}
            </div></div>
        </div>
        <div class="form-error" id="gf-error"></div>
        <div class="form-ok" id="gf-ok"></div>
        <button class="btn gold" type="submit">منح الإذن</button>
      </form>
    </div>

    <div class="sec-title"><span class="no">٣</span><h2>الاتصال والأجهزة</h2><span class="line"></span></div>
    <div class="ledger-box">
      <h3>عنوان الـ API</h3>
      <div class="f-grid">
        <div class="f-field"><label for="api-base">رابط خادم المترافع (API)</label>
          <input class="inp" id="api-base" type="url" dir="ltr" placeholder="https://api.example.com" value="${esc(api.getApiBase() || '')}">
          <div class="hint">عند ضبطه وتوفر الخادم، تتحول هذه النسخة من وضع المعاينة إلى بياناتك الحقيقية تلقائياً.</div></div>
      </div>
      <button class="btn" type="button" id="save-base">حفظ العنوان وإعادة التحميل</button>
      <h3 style="margin-top:22px">أجهزتي المسجلة</h3>
      ${sessions.length ? `<div class="ledger-scroll"><table class="ledger" style="min-width:480px">
        <thead><tr><th class="serial">م</th><th>الجهاز</th><th>النوع</th><th>منذ</th></tr></thead>
        <tbody>${sessions.map((s, i) => `<tr><td class="serial">${i + 1}</td><td class="t-strong">${esc(s.device_name || 'جهاز')}</td><td>${esc(s.device_type || 'web')}</td><td>${esc(fmtDate(s.created_at))}</td></tr>`).join('')}</tbody></table></div>`
      : '<p style="font-size:13.5px;color:var(--ink-faint)">لا جلسات مسجلة.</p>'}
    </div>`;

  function memberRow(m, i) {
    return `<tr><td class="serial">${(i ?? 0) + 1}</td>
      <td class="t-strong">${esc(m.full_name)}</td>
      <td>${esc(m.phone || '—')}</td>
      <td>${esc(ROLE_LABEL[m.role] || m.role)}</td>
      <td class="amount">${m.seat_price_egp == null ? '—' : money(m.seat_price_egp) + ' ج'}</td>
      <td>${m.seat_payer === 'member' ? 'العضو نفسه' : 'المكتب'}</td>
      <td>${m.status === 'active' ? '<span class="mark olive">نشط</span>' : '<span class="mark wine">' + esc(m.status) + '</span>'}</td></tr>`;
  }
  function grantRow(g, i) {
    const member = members.find((m) => String(m.user_id) === String(g.user_id));
    const label = g.resource_label
      || (g.resource_type === 'client'
        ? (clients.find((c) => String(c.id) === String(g.resource_id))?.full_name || g.resource_id)
        : (() => { const k = cases.find((x) => String(x.id) === String(g.resource_id)); return k ? (k.case_number + ' لسنة ' + k.case_year) : g.resource_id; })());
    return `<tr><td class="serial">${(i ?? 0) + 1}</td>
      <td class="t-strong">${esc(g.user_name || member?.full_name || g.user_id)}</td>
      <td>${g.resource_type === 'client' ? 'ملف موكل' : 'قضية'}: ${esc(label)}</td>
      <td>${(g.actions || []).map((a) => ACTION_LABEL[a] || a).join('، ')}</td>
      <td>${g.status === 'active' ? '<span class="mark olive">سارٍ</span>' : esc(g.status)}</td></tr>`;
  }

  /* تعبئة قائمة الموارد حسب النوع */
  const resSel = main.querySelector('#gf-resource');
  const typeSel = main.querySelector('#gf-type');
  function fillResources() {
    const list = typeSel.value === 'client'
      ? clients.map((c) => ({ id: c.id, label: c.full_name }))
      : cases.map((k) => ({ id: k.id, label: k.case_number + ' لسنة ' + k.case_year + ' — ' + (k.subject || '') }));
    resSel.innerHTML = list.map((r) => `<option value="${esc(r.id)}">${esc(r.label)}</option>`).join('');
  }
  typeSel.addEventListener('change', fillResources);
  fillResources();

  main.querySelector('#member-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = main.querySelector('#mf-error'); const ok = main.querySelector('#mf-ok');
    err.classList.remove('show'); ok.classList.remove('show');
    const payload = {
      phone: main.querySelector('#mf-phone').value.trim(),
      role: main.querySelector('#mf-role').value,
    };
    const name = main.querySelector('#mf-name').value.trim();
    const pass = main.querySelector('#mf-pass').value.trim();
    if (name) payload.full_name = name;
    if (pass) payload.temp_password = pass;
    try {
      const res = await data.addMember(payload);
      ok.textContent = data.isDemo()
        ? 'أُضيف العضو إلى قائمة المكتب (وضع المعاينة — حفظ محلي للعرض).'
        : 'أُضيف العضو إلى المكتب بنجاح.';
      ok.classList.add('show');
      const body = main.querySelector('#members-body');
      if (body && res.member) body.insertAdjacentHTML('beforeend', memberRow(res.member, body.children.length));
      e.target.reset();
    } catch (err2) {
      err.textContent = err2.message || 'تعذّرت إضافة العضو';
      err.classList.add('show');
    }
  });

  main.querySelector('#grant-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = main.querySelector('#gf-error'); const ok = main.querySelector('#gf-ok');
    err.classList.remove('show'); ok.classList.remove('show');
    const actions = [...main.querySelectorAll('input[name="gf-action"]:checked')].map((i) => i.value);
    if (!actions.length) {
      err.textContent = 'اختر فعلاً واحداً على الأقل للإذن.';
      err.classList.add('show');
      return;
    }
    const payload = {
      user_id: main.querySelector('#gf-user').value,
      resource_type: typeSel.value,
      resource_id: resSel.value,
      actions,
    };
    try {
      const res = await data.addGrant(payload);
      ok.textContent = data.isDemo()
        ? 'مُنح الإذن (وضع المعاينة — حفظ محلي للعرض).'
        : 'مُنح الإذن بنجاح وسيسري فوراً.';
      ok.classList.add('show');
      const body = main.querySelector('#grants-body');
      if (body && res.grant) {
        const g = { ...res.grant, resource_label: resSel.selectedOptions[0]?.textContent || '' };
        body.insertAdjacentHTML('beforeend', grantRow(g, body.children.length));
      }
    } catch (err2) {
      err.textContent = err2.message || 'تعذّر منح الإذن';
      err.classList.add('show');
    }
  });

  main.querySelector('#save-base').addEventListener('click', () => {
    const v = main.querySelector('#api-base').value.trim();
    api.setApiBase(v || null);
    toast(v ? 'حُفظ عنوان الـ API — إعادة تحميل' : 'أُلغي عنوان الـ API');
    setTimeout(() => location.reload(), 700);
  });
});
