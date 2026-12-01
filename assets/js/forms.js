/* ============================================================
   المترافع — نافذة نماذج منبثقة (اتجاه التصميم v2)
   بطاقة بيضاء كبيرة الحواف فوق ستارة نيليّة ضبابية. تُستخدم
   لنماذج الإضافة في كل الشاشات (موكل/قضية/جلسة/تأجيل/مهمة)
   بنفس أسلوب نماذج الإعدادات: f-grid وf-field وinp وform-error وform-ok.
   ============================================================ */
import { esc } from './app.js';

/**
 * يفتح نافذة نموذج.
 * - title: عنوان القيد
 * - body: HTML حقول النموذج (تُوضع داخل <form>)
 * - submitLabel: نص زر الحفظ
 * - onSubmit(form): دالة غير متزامنة تُستدعى عند الإرسال.
 *   • تعيد undefined/null ⇒ نجاح: تُغلق النافذة.
 *   • تعيد {warnings:[...], okMessage} ⇒ نجاح مع تنبيهات (مثل تعارض
 *     المصالح): تبقى النافذة مفتوحة وتعرض التنبيهات وزر إغلاق.
 *   • ترمي Error ⇒ يُعرض في صندوق الخطأ وتبقى النافذة مفتوحة.
 */
export function openForm({ title, body, submitLabel = 'حفظ القيد', onSubmit }) {
  closeForm();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'form-modal';
  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <h3>${esc(title)}</h3>
        <button type="button" class="modal-x" data-close aria-label="إغلاق">✕</button>
      </div>
      <form novalidate>
        ${body}
        <div class="form-error" data-error></div>
        <div class="form-ok" data-ok></div>
        <div class="conflict-box" data-warnings style="display:none"></div>
        <div class="modal-actions">
          <button class="btn gold" type="submit" data-submit>${esc(submitLabel)}</button>
          <button class="btn ghost" type="button" data-close>إلغاء</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  const form = overlay.querySelector('form');
  const errBox = overlay.querySelector('[data-error]');
  const okBox = overlay.querySelector('[data-ok]');
  const warnBox = overlay.querySelector('[data-warnings]');
  const submitBtn = overlay.querySelector('[data-submit]');

  function onKey(e) { if (e.key === 'Escape') closeForm(); }
  document.addEventListener('keydown', onKey);
  overlay._cleanup = () => document.removeEventListener('keydown', onKey);

  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeForm(); });
  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeForm));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    errBox.classList.remove('show');
    okBox.classList.remove('show');
    warnBox.style.display = 'none';
    submitBtn.disabled = true;
    const original = submitBtn.textContent;
    submitBtn.textContent = 'جارٍ القيد...';
    try {
      const result = onSubmit ? await onSubmit(form) : null;
      if (result && (result.warnings?.length || result.okMessage)) {
        if (result.okMessage) { okBox.textContent = result.okMessage; okBox.classList.add('show'); }
        if (result.warnings?.length) {
          warnBox.innerHTML = result.warnings.map((w) => `<p>⚠ ${esc(w)}</p>`).join('');
          warnBox.style.display = '';
        }
        submitBtn.style.display = 'none';
        const cancel = overlay.querySelector('.modal-actions [data-close]');
        if (cancel) { cancel.textContent = 'إغلاق'; cancel.classList.add('gold'); cancel.classList.remove('ghost'); }
        return;
      }
      closeForm();
    } catch (err) {
      errBox.textContent = err.message || 'تعذّر حفظ القيد';
      errBox.classList.add('show');
      submitBtn.disabled = false;
      submitBtn.textContent = original;
    }
  });

  const first = overlay.querySelector('input, select, textarea');
  if (first) setTimeout(() => first.focus(), 40);
  return overlay;
}

export function closeForm() {
  const overlay = document.getElementById('form-modal');
  if (overlay) {
    if (overlay._cleanup) overlay._cleanup();
    overlay.remove();
  }
  document.body.style.overflow = '';
}

/** قيمة حقل داخل النموذج (نصاً مقصوصاً). */
export function val(form, selector) {
  const el = form.querySelector(selector);
  return el ? el.value.trim() : '';
}
