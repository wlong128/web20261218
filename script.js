// Bootstrap handles the responsive navigation; this file adds small page interactions.
// Add the deployed Google Apps Script Web App URL here to enable direct submission.
// Example: https://script.google.com/macros/s/DEPLOYMENT_ID/exec
const GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbz_4nu2DEylJM8FZKy6aZeq_85c5-6eo9VbyCM9JvIdDFdZELRkSlHzow9f9yKOj1Ub/exec';

document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Collapse the mobile menu after choosing a section.
  const nav = document.getElementById('mainNav');
  if (nav && window.bootstrap) {
    nav.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 992 && nav.classList.contains('show')) {
          window.bootstrap.Collapse.getOrCreateInstance(nav).hide();
        }
      });
    });
  }

  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  if (!form || !status) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    if (!GOOGLE_SHEETS_WEB_APP_URL) {
      status.textContent = '表單尚未連接 Google 試算表。請先在 script.js 設定 GOOGLE_SHEETS_WEB_APP_URL。';
      status.classList.add('show');
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const buttonLabel = submitButton.innerHTML;
    const payload = Object.fromEntries(values.entries());
    payload.submittedAt = new Date().toISOString();
    submitButton.disabled = true;
    submitButton.textContent = '送出中…';
    status.textContent = '正在送出訊息…';
    status.classList.add('show');

    // Submit as a normal browser form navigation. Apps Script ContentService
    // redirects after POST; iframe load is the most reliable signal available
    // to a static site without a CORS-enabled proxy/backend.
    const frameName = `sheetsSubmitFrame_${Date.now()}`;
    const frame = document.createElement('iframe');
    frame.name = frameName;
    frame.title = '表單送出結果';
    frame.hidden = true;
    document.body.appendChild(frame);

    const submitForm = document.createElement('form');
    submitForm.method = 'POST';
    submitForm.action = GOOGLE_SHEETS_WEB_APP_URL;
    submitForm.target = frameName;
    submitForm.hidden = true;
    Object.entries(payload).forEach(([name, value]) => {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      submitForm.appendChild(field);
    });
    document.body.appendChild(submitForm);

    let settled = false;
    const cleanup = () => {
      submitForm.remove();
      frame.remove();
      submitButton.disabled = false;
      submitButton.innerHTML = buttonLabel;
    };
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      status.textContent = '尚未確認試算表收到資料。請檢查 Apps Script 的 SHEET_ID 是否正確，並重新部署最新版本。';
      cleanup();
    }, 12000);

    // Ignore the initial about:blank load; report only after navigation starts.
    let submitted = false;
    frame.addEventListener('load', () => {
      if (!submitted || settled) return;
      settled = true;
      window.clearTimeout(timer);
      status.textContent = '已送出請求。請查看試算表確認資料列；若仍空白，請檢查 Apps Script 執行紀錄與 SHEET_ID。';
      form.reset();
      cleanup();
    });
    submitButton.disabled = true;
    submitButton.textContent = '送出中…';
    status.textContent = '正在送出訊息…';
    status.classList.add('show');
    submitted = true;
    submitForm.submit();
  });
});
