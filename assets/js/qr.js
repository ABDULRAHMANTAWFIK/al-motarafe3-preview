/* ============================================================
   المترافع — رسم رمز QR على Canvas محلياً
   يُستخدم لرمز إعداد التحقق بخطوتين: يُرسم من otpauth URL
   داخل المتصفح بالمكتبة المضمّنة — السر لا يغادر الجهاز.
   ============================================================ */
import qrcode from './vendor/qrcode.js';

/**
 * يرسم رمز QR للنص المعطى على عنصر canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {string} text
 * @param {number} size الحجم المستهدف بالبكسل (يُقرَّب لمضاعفات الوحدة)
 */
export function drawQr(canvas, text, size = 216) {
  if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  }
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 2; // منطقة هدوء حول الرمز
  const total = count + quiet * 2;
  const cell = Math.max(2, Math.floor(size / total));
  const px = cell * total;
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = '#1D1D2B';
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    }
  }
  return px;
}
