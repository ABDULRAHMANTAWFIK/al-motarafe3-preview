/* ============================================================
   المترافع — صفحة اشتراك المكتب (المرحلة ٣)
   الحالة الفعلية من الـ Backend (تجريبي/نشط/سماح/مقفل)، تفصيل
   المستحقات كما يحسبها الخادم، موافقة التجديد التلقائي، ودفع
   عبر IFrame فواتيرك المدمج داخل الصفحة — التفعيل يتم حصراً
   بتأكيد فواتيرك (Webhook) لا بإغلاق نافذة الدفع.
   في وضع المعاينة: محاكاة كاملة بحالة قابلة للتبديل ودفع شكلي.
   ============================================================ */
import {
  initPage, esc, money, fmtDate, toast,
  SUB_STATUS_LABEL, INVOICE_STATUS_LABEL, daysUntil,
  demoSubSwitcherHTML, wireDemoSubSwitcher,
} from '../app.js';
import * as data from '../data.js';
import * as api from '../api.js';
import { DEMO_TODAY } from '../demo-data.js';

const PAY_METHODS = [
  [2, 'بطاقة بنكية'],
  [3, 'فوري'],
  [4, 'ميزة'],
];
const CYCLE_LABEL = { monthly: 'شهري', annual: 'سنوي' };

let cycle = 'monthly';
let payMethod = 2;
let subData = null;
let upgradeData = null;
let wsRole = null;
let wsName = '';

function todayRef() { return data.isDemo() ? DEMO_TODAY : null; }

function statusNote(s) {
  const left = daysUntil(s.trial_ends_at, todayRef());
  if (s.status === 'trial') {
    return `فترة تجريبية مجانية كاملة الصلاحيات — تنتهي في ${fmtDate(s.trial_ends_at)}`
      + (left != null && left >= 0 ? ` (متبقٍّ ${left === 0 ? 'اليوم الأخير' : left + (left === 1 ? ' يوم' : ' أيام')})` : '');
  }
  if (s.status === 'active') return `اشتراك نشط — الفترة الحالية تنتهي في ${fmtDate(s.current_period_end)}.`;
  if (s.status === 'grace') {
    return `انتهى الاشتراك وأنت في فترة السماح حتى ${fmtDate(s.grace_ends_at)}: ترى قوائم بياناتك فقط دون فتحها أو تعديلها — جدّد الآن لاستعادة الوصول الكامل.`;
  }
  if (s.status === 'locked') return 'مساحة العمل مقفلة لانتهاء الاشتراك وفترة السماح — بياناتك محفوظة بالكامل ولا تُحذف أبداً، والتجديد يعيدها كما هي.';
  return '';
}

function statusCls(status) {
  return { trial: 'gold', active: 'olive', grace: 'gold', locked: 'wine', cancelled: 'ink' }[status] || 'ink';
}

function invoiceMark(inv) {
  const cls = { paid: 'olive', pending: 'gold', failed: 'wine', refunded_exception: 'ink' }[inv.status] || 'ink';
  return `<span class="mark ${cls}">${esc(INVOICE_STATUS_LABEL[inv.status] || inv.status)}</span>`;
}

await initPage('subscription.html', async (main) => {
  async function load() {
    subData = await data.getSubscription();
    upgradeData = await data.getPersonalUpgrade().catch(() => null);
    const wss = await data.getWorkspaces().catch(() => []);
    const ws = wss.find((w) => String(w.id) === String(api.getWorkspaceId())) || wss[0] || {};
    wsRole = ws.role || null;
    wsName = ws.name || '';
  }

  async function refresh() {
    await load();
    paint();
  }

  function paint() {
    const s = subData.subscription;
    const charges = subData.charges[cycle];
    const obl = subData.my_obligation_egp || { scope: 'none', monthly: 0, annual: 0 };
    const due = cycle === 'annual' ? obl.annual : obl.monthly;
    const canPay = subData.payments_configured && obl.scope !== 'none' && due > 0;
    const up = upgradeData && upgradeData.personal_upgrade;

    main.innerHTML = `
    <div class="dayline">
      <div class="d-date">اشتراك المكتب — <span>${esc(wsName || 'مساحة العمل')}</span></div>
      <div class="d-ref">التسعير والفوترة من خادم المنصة — والدفع عبر بوابة فواتيرك</div>
    </div>

    ${data.isDemo() ? demoSubSwitcherHTML(s.status) : ''}

    <div class="sub-hero">
      <div class="sub-hero-top">
        <div>
          <div class="sub-status">حالة الاشتراك: <span class="mark ${statusCls(s.status)} on-dark">${esc(SUB_STATUS_LABEL[s.status] || s.status)}</span></div>
          <div class="sub-note">${esc(statusNote(s))}</div>
        </div>
        ${s.status === 'trial' ? '<span class="sub-pill">تجربة مجانية — ٣ أيام</span>' : ''}
      </div>
      <div class="sub-cells">
        <div class="sub-cell"><div class="sc-num">${esc(SUB_STATUS_LABEL[s.status] || s.status)}</div><div class="sc-label">الحالة الفعلية</div></div>
        <div class="sub-cell"><div class="sc-num">${esc(fmtDate(s.status === 'trial' ? s.trial_ends_at : s.current_period_end))}</div><div class="sc-label">${s.status === 'trial' ? 'نهاية التجربة' : 'نهاية الفترة الحالية'}</div></div>
        <div class="sub-cell"><div class="sc-num">${esc(fmtDate(s.grace_ends_at))}</div><div class="sc-label">نهاية فترة السماح</div></div>
        <div class="sub-cell"><div class="sc-num">${s.auto_renew ? 'مفعّل' : 'غير مفعّل'}</div><div class="sc-label">التجديد التلقائي${s.has_saved_card_token ? ' — بطاقة محفوظة' : ''}</div></div>
      </div>
    </div>

    <div class="sec-title"><span class="no">١</span><h2>تفصيل المستحقات</h2><span class="line"></span>
      <span class="chips" role="group" aria-label="دورة الفوترة">
        <button class="chip ${cycle === 'monthly' ? 'on' : ''}" data-cycle="monthly" type="button">شهري</button>
        <button class="chip ${cycle === 'annual' ? 'on' : ''}" data-cycle="annual" type="button">سنوي — شهران مجاناً</button>
      </span>
    </div>
    <div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>البند</th><th>على حساب</th><th>المبلغ</th></tr></thead>
      <tbody>
        ${charges.items.map((it, i) => `<tr><td class="serial">${i + 1}</td><td class="t-strong">${esc(it.description)}</td><td>المكتب</td><td class="amount">${money(it.amount_egp)} ج</td></tr>`).join('')}
        <tr class="total-row"><td></td><td>إجمالي فاتورة المكتب (${CYCLE_LABEL[cycle]})</td><td></td><td class="amount">${money(charges.workspace_total_egp)} ج</td></tr>
      </tbody></table></div>
    ${charges.member_charges && charges.member_charges.length ? `
    <p class="sec-sub" style="margin-top:14px">مقاعد اختار مدير المكتب أن يدفعها أصحابها بأنفسهم — لا تدخل فاتورة المكتب:</p>
    <div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>العضو</th><th>المبلغ (${CYCLE_LABEL[cycle]})</th></tr></thead>
      <tbody>${charges.member_charges.map((m, i) => `<tr><td class="serial">${i + 1}</td><td class="t-strong">${esc(m.full_name)}</td><td class="amount">${money(m.amount_egp)} ج</td></tr>`).join('')}</tbody>
    </table></div>` : ''}

    <div class="ledger-box">
      <h3>${obl.scope === 'member_seat' ? 'المستحق عليك شخصياً' : 'الدفع والتجديد'}</h3>
      ${obl.scope === 'none'
        ? '<p style="font-size:14px;color:var(--ink-2)">لا يوجد مبلغ مستحق عليك في هذه المساحة — اشتراك المساحة يديره مالك المكتب ومديروه.</p>'
        : `<p style="font-size:14px;color:var(--ink-2)">
            المستحق ${obl.scope === 'member_seat' ? 'عليك (مقعدك الذي تدفعه بنفسك)' : 'على مكتبك'} للدورة ${cycle === 'annual' ? 'السنوية' : 'الشهرية'}:
            <b>${money(due)} جنيه</b>${cycle === 'annual' ? ' (بسعر ١٠ شهور — شهران مجاناً)' : ''}.
          </p>
          <div class="f-field" style="max-width:340px"><label>وسيلة الدفع</label>
            <div class="chips" role="group" aria-label="وسيلة الدفع">
              ${PAY_METHODS.map(([v, l]) => `<button class="chip ${payMethod === v ? 'on' : ''}" data-method="${v}" type="button">${l}</button>`).join('')}
            </div></div>
          <button class="btn gold" id="pay-btn" type="button" ${canPay ? '' : 'disabled style="opacity:.55;cursor:not-allowed"'}>
            دفع ${money(due)} ج — تجديد ${CYCLE_LABEL[cycle]}</button>
          ${subData.payments_configured ? '' : '<div class="form-error show" style="margin-top:12px">بوابة الدفع غير مضبوطة على الخادم بعد — سيُتاح الدفع فور ضبطها عند الإطلاق.</div>'}
          <p class="hint" style="margin-top:10px;font-size:12.5px;color:var(--ink-faint)">
            التفعيل لا يتم بمجرد إغلاق نافذة الدفع: يُفعَّل اشتراكك تلقائياً فور تأكيد بوابة فواتيرك
            استلام المبلغ، وقد يستغرق انعكاس الحالة هنا لحظات — حدّث الصفحة إن تأخرت.
            لا توجد أي استردادات وفق شروط الاستخدام.
          </p>`}
    </div>

    <div class="ledger-box">
      <h3>التجديد التلقائي</h3>
      ${wsRole === 'owner' ? `
      <div class="switch-row">
        <label class="switch"><input type="checkbox" id="auto-renew" ${s.auto_renew ? 'checked' : ''}><span class="track"></span></label>
        <div>
          <b>أوافق على تجديد اشتراكي تلقائياً</b> وخصم قيمته من بطاقتي المحفوظة عبر فواتيرك عند كل دورة.
          <div class="hint">${s.has_saved_card_token ? 'توجد بطاقة محفوظة لحسابك لدى فواتيرك.' : 'لا توجد بطاقة محفوظة بعد — تُحفظ بطاقتك عند إتمام عملية دفع بالبطاقة عبر بوابة فواتيرك.'} يمكنك إيقاف الموافقة في أي وقت من هنا.</div>
        </div>
      </div>` : `
      <p style="font-size:14px;color:var(--ink-2)">التجديد التلقائي ${s.auto_renew ? '<b>مفعّل</b>' : '<b>غير مفعّل</b>'} — ضبطه متاح لمالك مساحة العمل فقط.</p>`}
    </div>

    ${up ? `
    <div class="sec-title"><span class="no">٢</span><h2>ترقية الشغل الخاص</h2><span class="line"></span></div>
    <div class="ledger-box" style="margin-top:0">
      ${up.is_active ? `
        <div class="form-ok show">ترقية الشغل الخاص مفعّلة على حسابك${up.activated_at ? ' منذ ' + esc(fmtDate(up.activated_at)) : ''} — يمكنك إضافة شغلك الخاص بجانب شغل مكاتبك، وهي تُشترى مرة واحدة فقط.</div>`
      : `
        <p style="font-size:14px;color:var(--ink-2)">
          إن كنت محامياً إضافياً في مكتب (مقعد ١٠٠ ج) وتريد إضافة شغلك الخاص إلى حسابك نفسه،
          فعّل هذه الترقية مقابل <b>${money(up.price_egp)} جنيه — مرة واحدة فقط</b> مهما تعددت مكاتبك.
        </p>
        ${upgradeData.pending_invoice ? '<p class="hint" style="font-size:12.5px;color:var(--ink-faint)">لديك فاتورة ترقية معلّقة — إتمام الدفع أدناه يفعّلها (ستُلغى المحاولة السابقة تلقائياً).</p>' : ''}
        <button class="btn" id="upgrade-btn" type="button" ${subData.payments_configured || data.isDemo() ? '' : 'disabled style="opacity:.55;cursor:not-allowed"'}>شراء الترقية — ${money(up.price_egp)} ج</button>`}
    </div>` : ''}

    <div class="sec-title"><span class="no">٣</span><h2>فواتير الاشتراك</h2><span class="line"></span></div>
    ${subData.invoices && subData.invoices.length ? `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="serial">م</th><th>التاريخ</th><th>الدورة والفترة</th><th>المبلغ</th><th>الحالة</th><th>مرجع فواتيرك</th></tr></thead>
      <tbody>${subData.invoices.map((inv, i) => `<tr>
        <td class="serial">${i + 1}</td>
        <td>${esc(fmtDate(inv.created_at))}</td>
        <td>${inv.billing_cycle ? CYCLE_LABEL[inv.billing_cycle] : '—'}${inv.period_start ? `<span class="t-sub">${esc(fmtDate(inv.period_start))} ← ${esc(fmtDate(inv.period_end))}</span>` : ''}</td>
        <td class="amount">${money(inv.amount_egp)} ج</td>
        <td>${invoiceMark(inv)}</td>
        <td>${esc(inv.fawaterk_invoice_id || '—')}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty-note">لا فواتير بعد — تُنشأ أول فاتورة عند أول عملية دفع.</div>'}
    `;

    wireDemoSubSwitcher(main);

    main.querySelectorAll('[data-cycle]').forEach((b) => b.addEventListener('click', () => {
      cycle = b.getAttribute('data-cycle');
      paint();
    }));
    main.querySelectorAll('[data-method]').forEach((b) => b.addEventListener('click', () => {
      payMethod = Number(b.getAttribute('data-method'));
      paint();
    }));

    const payBtn = main.querySelector('#pay-btn');
    if (payBtn) payBtn.addEventListener('click', async () => {
      payBtn.disabled = true;
      try {
        const res = await data.subscriptionCheckout(cycle, payMethod);
        openPayModal({
          title: `دفع اشتراك المترافع — ${CYCLE_LABEL[cycle]}`,
          amount: due,
          checkout: res,
          onDemoPaid: async () => {
            await data.completeDemoSubscriptionPayment(res.invoice.id);
            toast('تمت محاكاة الدفع بنجاح — الاشتراك نشط الآن (وضع المعاينة)');
          },
        });
      } catch (err) {
        toast(err.message || 'تعذّر بدء عملية الدفع', true);
      } finally {
        payBtn.disabled = false;
      }
    });

    const renewToggle = main.querySelector('#auto-renew');
    if (renewToggle) renewToggle.addEventListener('change', async () => {
      try {
        const updated = await data.setAutoRenew(renewToggle.checked);
        subData.subscription = { ...subData.subscription, ...updated };
        toast(renewToggle.checked ? 'فُعّل التجديد التلقائي' : 'أُوقف التجديد التلقائي');
        paint();
      } catch (err) {
        renewToggle.checked = !renewToggle.checked;
        toast(err.message || 'تعذّر حفظ الموافقة', true);
      }
    });

    const upBtn = main.querySelector('#upgrade-btn');
    if (upBtn) upBtn.addEventListener('click', async () => {
      upBtn.disabled = true;
      try {
        const res = await data.upgradeCheckout(payMethod);
        openPayModal({
          title: 'شراء ترقية الشغل الخاص',
          amount: up.price_egp,
          checkout: res,
          onDemoPaid: async () => {
            upgradeData = await data.completeDemoUpgradePayment();
            toast('تمت محاكاة الدفع — ترقية الشغل الخاص مفعّلة (وضع المعاينة)');
          },
        });
      } catch (err) {
        toast(err.message || 'تعذّر بدء شراء الترقية', true);
      } finally {
        upBtn.disabled = false;
      }
    });
  }

  /* ---------- نافذة الدفع المدمجة (IFrame فواتيرك) ---------- */
  function openPayModal({ title, amount, checkout, onDemoPaid }) {
    document.querySelectorAll('.modal-overlay.pay-overlay').forEach((o) => o.remove());
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay pay-overlay';
    const pay = checkout.payment || {};
    const pd = pay.payment_data || {};
    let body = '';
    if (checkout.demo) {
      body = `
        <div class="pay-demo">
          <div class="pd-row"><span>البند</span><b>${esc(title)}</b></div>
          <div class="pd-row"><span>المبلغ</span><b>${money(amount)} جنيه</b></div>
          <div class="pd-row"><span>رقم فاتورة فواتيرك (تجريبي)</span><b dir="ltr">${esc(pay.invoice_id || '—')}</b></div>
          <p class="pd-note">هذه نافذة دفع تجريبية للمعاينة — في النسخة الحقيقية تظهر هنا بوابة فواتيرك
          المدمجة بنفس المكان دون مغادرة الصفحة، ولا يُخصم أي مبلغ هنا.</p>
          <div class="modal-actions">
            <button class="btn gold" type="button" id="demo-pay-ok">محاكاة دفع ناجح</button>
            <button class="btn ghost" type="button" data-close>إغلاق دون دفع</button>
          </div>
        </div>`;
    } else if (pay.redirect_to) {
      body = `
        <iframe class="pay-frame" src="${esc(pay.redirect_to)}" title="بوابة دفع فواتيرك" allow="payment *"></iframe>
        <p class="hint" style="font-size:12.5px;color:var(--ink-faint);margin-top:10px">
          أكمل الدفع داخل النافذة أعلاه. بعد إتمام الدفع أغلق النافذة —
          التفعيل يتم بتأكيد فواتيرك (قد يستغرق لحظات) لا بمجرد الإغلاق.
        </p>
        <div class="modal-actions"><button class="btn" type="button" data-close>إغلاق النافذة وتحديث الحالة</button></div>`;
    } else if (pd.fawryCode) {
      body = `
        <div class="pay-code"><span>كود الدفع عبر فوري</span><b dir="ltr">${esc(pd.fawryCode)}</b>
        ${pd.expireDate ? `<small>صالح حتى ${esc(fmtDate(pd.expireDate))}</small>` : ''}</div>
        <p class="hint" style="font-size:12.5px;color:var(--ink-faint)">ادفع ${money(amount)} جنيه بأي منفذ فوري بهذا الكود — يُفعَّل اشتراكك فور تأكيد فواتيرك الاستلام.</p>
        <div class="modal-actions"><button class="btn" type="button" data-close>إغلاق وتحديث الحالة</button></div>`;
    } else if (pd.meezaReference) {
      body = `
        <div class="pay-code"><span>رقم مرجع ميزة</span><b dir="ltr">${esc(pd.meezaReference)}</b></div>
        <p class="hint" style="font-size:12.5px;color:var(--ink-faint)">أتمم الدفع بمرجع ميزة أعلاه — يُفعَّل اشتراكك فور تأكيد فواتيرك الاستلام.</p>
        <div class="modal-actions"><button class="btn" type="button" data-close>إغلاق وتحديث الحالة</button></div>`;
    } else {
      body = `
        <div class="empty-note">لم تُرجع بوابة الدفع رابطاً أو كوداً لهذه المحاولة — تحقق من «فواتير الاشتراك» بالأسفل بعد لحظات، أو تواصل مع الدعم إن استمرت الحالة معلّقة.</div>
        <div class="modal-actions"><button class="btn" type="button" data-close>إغلاق</button></div>`;
    }
    overlay.innerHTML = `
      <div class="modal-card pay-card">
        <div class="modal-head"><h3>${esc(title)}</h3><button class="modal-x" type="button" data-close aria-label="إغلاق">✕</button></div>
        ${body}
      </div>`;
    document.body.appendChild(overlay);

    let closed = false;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    async function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      await refresh().catch(() => {});
      if (!checkout.demo) {
        toast('حُدّثت حالة الاشتراك — التفعيل يظهر هنا فور تأكيد فواتيرك الدفع، حدّث الصفحة إن تأخر.');
      }
    }
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    const okBtn = overlay.querySelector('#demo-pay-ok');
    if (okBtn) okBtn.addEventListener('click', async () => {
      okBtn.disabled = true;
      try { if (onDemoPaid) await onDemoPaid(); } catch { /* الحالة تُقرأ عند التحديث */ }
      await close();
    });
  }

  await load();
  paint();
}, { skipSubscriptionGate: true });
