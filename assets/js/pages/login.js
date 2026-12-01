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
    const user = await api.login(phone, password);
    location.href = (user && user.account_type === 'platform_admin') ? 'admin.html' : 'index.html';
  } catch (err) {
    showErr(err.message || 'تعذّر تسجيل الدخول');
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
  api.startAdminDemoSession();
  location.href = 'admin.html';
});

document.getElementById('save-base').addEventListener('click', () => {
  const v = document.getElementById('api-base').value.trim();
  api.setApiBase(v || null);
  toast(v ? 'حُفظ عنوان الـ API — أعد تحميل الصفحة لتفعيله' : 'أُلغي عنوان الـ API');
  setTimeout(() => location.reload(), 700);
});
