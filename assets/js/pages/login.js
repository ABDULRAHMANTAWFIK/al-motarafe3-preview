import * as api from '../api.js';
import { esc, toast } from '../app.js';

const mode = await api.detectMode();
if (api.hasSession()) {
  const u = api.getUser();
  location.href = (u && u.account_type === 'platform_admin') ? 'admin.html' : 'index.html';
}

if (mode === 'demo') {
  document.body.classList.add('demo-mode');
  document.getElementById('demo-box').style.display = '';
  document.getElementById('api-note').textContent =
    'هذه النسخة تعمل الآن في وضع المعاينة (لا يوجد خادم API متصل). يمكنك الدخول بالبيانات التجريبية أو ضبط عنوان الـ API من الأسفل.';
}
if (new URLSearchParams(location.search).get('expired')) {
  showErr('انتهت جلستك — سجّل الدخول من جديد.');
}

const savedBase = api.getApiBase();
if (savedBase) document.getElementById('api-base').value = savedBase;

/* تبويبات دخول/تسجيل */
const tabLogin = document.getElementById('tab-login');
const tabReg = document.getElementById('tab-register');
const formLogin = document.getElementById('form-login');
const formReg = document.getElementById('form-register');
function switchTab(reg) {
  tabLogin.classList.toggle('on', !reg);
  tabReg.classList.toggle('on', reg);
  formLogin.style.display = reg ? 'none' : '';
  formReg.style.display = reg ? '' : 'none';
  hideMsgs();
}
tabLogin.addEventListener('click', () => switchTab(false));
tabReg.addEventListener('click', () => switchTab(true));

const errBox = document.getElementById('form-error');
const okBox = document.getElementById('form-ok');
function showErr(m) { errBox.textContent = m; errBox.classList.add('show'); okBox.classList.remove('show'); }
function hideMsgs() { errBox.classList.remove('show'); okBox.classList.remove('show'); }

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault(); hideMsgs();
  const phone = document.getElementById('login-phone').value.trim();
  const password = document.getElementById('login-password').value;
  if (mode === 'demo') {
    api.startDemoSession();
    location.href = 'index.html';
    return;
  }
  try {
    const res = await api.login(phone, password);
    if (res && res.totp_required) {
      challenge = { token: res.totp_token, demo: false };
      showChallenge({ name: (res.user && res.user.full_name) || 'بك', demo: false });
      return;
    }
    const user = res && res.user;
    location.href = (user && user.account_type === 'platform_admin') ? 'admin.html' : 'index.html';
  } catch (err) {
    showErr(err.message || 'تعذّر تسجيل الدخول');
  }
});

/* ---------- خطوة التحقق بخطوتين (تحدّي الدخول) ---------- */
const formTotp = document.getElementById('form-totp');
let challenge = null; // { token } لـ API أو { demo:true } لمحاكاة المعاينة
let totpUseRecovery = false;

function showChallenge({ name, demo }) {
  document.querySelector('.auth-tabs').style.display = 'none';
  formLogin.style.display = 'none';
  formReg.style.display = 'none';
  const demoBox = document.getElementById('demo-box');
  if (demoBox) demoBox.style.display = 'none';
  document.getElementById('totp-user-name').textContent = name || 'بك';
  document.getElementById('totp-demo-note').style.display = demo ? '' : 'none';
  formTotp.style.display = '';
  hideMsgs();
  setTimeout(() => document.getElementById('totp-code').focus(), 40);
}

function setTotpMode(recovery) {
  totpUseRecovery = recovery;
  document.getElementById('totp-code-field').style.display = recovery ? 'none' : '';
  document.getElementById('totp-recovery-field').style.display = recovery ? '' : 'none';
  document.getElementById('totp-use-recovery').style.display = recovery ? 'none' : '';
  document.getElementById('totp-use-code').style.display = recovery ? '' : 'none';
  const target = document.getElementById(recovery ? 'totp-recovery' : 'totp-code');
  if (target) target.focus();
}
document.getElementById('totp-use-recovery').addEventListener('click', (e) => { e.preventDefault(); setTotpMode(true); });
document.getElementById('totp-use-code').addEventListener('click', (e) => { e.preventDefault(); setTotpMode(false); });
document.getElementById('totp-back').addEventListener('click', (e) => { e.preventDefault(); location.href = 'login.html'; });

formTotp.addEventListener('submit', async (e) => {
  e.preventDefault(); hideMsgs();
  const code = document.getElementById('totp-code').value.replace(/\D/g, '');
  const recovery = document.getElementById('totp-recovery').value.trim();
  if (totpUseRecovery) {
    if (!recovery) { showErr('أدخل كود الاسترداد'); return; }
  } else if (!/^\d{6}$/.test(code)) {
    showErr('أدخل رمز التحقق المكوّن من ٦ أرقام');
    return;
  }
  if (challenge && challenge.demo) {
    // محاكاة المعاينة: أي رمز ٦ أرقام (أو كود استرداد) يُقبل للعرض
    api.startAdminDemoSession();
    location.href = 'admin.html';
    return;
  }
  if (!challenge || !challenge.token) { showErr('انتهت مهلة خطوة التحقق — سجّل الدخول من جديد'); return; }
  try {
    const user = await api.verifyTotpLogin(
      challenge.token,
      totpUseRecovery ? { recovery_code: recovery } : { code },
    );
    location.href = (user && user.account_type === 'platform_admin') ? 'admin.html' : 'index.html';
  } catch (err) {
    showErr(err.message || 'رمز التحقق غير صحيح');
  }
});

formReg.addEventListener('submit', async (e) => {
  e.preventDefault(); hideMsgs();
  const payload = {
    account_type: document.getElementById('reg-type').value,
    full_name: document.getElementById('reg-name').value.trim(),
    phone: document.getElementById('reg-phone').value.trim(),
    password: document.getElementById('reg-password').value,
  };
  const bar = document.getElementById('reg-bar').value.trim();
  if (bar) payload.bar_number = bar;
  if (mode === 'demo') {
    api.startDemoSession();
    location.href = 'index.html';
    return;
  }
  try {
    await api.register(payload);
    location.href = 'index.html';
  } catch (err) {
    showErr(err.message || 'تعذّر إنشاء الحساب');
  }
});

document.getElementById('demo-enter-btn').addEventListener('click', () => {
  api.startDemoSession();
  location.href = 'index.html';
});

document.getElementById('admin-demo-btn').addEventListener('click', () => {
  // إن كان التحقق بخطوتين مفعّلاً في محاكاة المعاينة، يُعرض تحدّي الدخول أولاً
  if (api.getDemoTotpEnabled()) {
    challenge = { demo: true };
    showChallenge({ name: 'مشرف المنصة', demo: true });
    return;
  }
  api.startAdminDemoSession();
  location.href = 'admin.html';
});

document.getElementById('save-base').addEventListener('click', () => {
  const v = document.getElementById('api-base').value.trim();
  api.setApiBase(v || null);
  toast(v ? 'حُفظ عنوان الـ API — أعد تحميل الصفحة لتفعيله' : 'أُلغي عنوان الـ API');
  setTimeout(() => location.reload(), 700);
});
