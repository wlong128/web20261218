/**
 * Google Apps Script receiver for the portfolio contact form.
 * Supports both GET and POST requests.
 * Deploy as a Web app: Execute as you; access for anyone.
 */
const SHEET_ID = '15ABBbE6Ypy_Bq1ZFIKzCjpRJYgDE1jBlgPiZiuYvMTs';
const SHEET_NAME = '聯絡表單';

// Test the deployed /exec URL in a browser. This should display a short message.
function doGet(e) {
  if (e && e.parameter && e.parameter.name) {
    return saveContact_(e);
  }
  return ContentService.createTextOutput(
    'Contact form receiver is online. Submit the website form to add a row.'
  );
}

// The website submits ordinary form fields with POST.
function doPost(e) {
  return saveContact_(e);
}

// Shared GET/POST handler. GET is also supported for simple diagnostics or
// integrations that can only send query parameters.
function saveContact_(e) {
  try {
    const data = (e && e.parameter) ? e.parameter : {};
    if (!data.name || !data.email || !data.purpose || !data.message) {
      throw new Error('缺少必要欄位。請確認表單有傳送 name、email、purpose、message。');
    }

    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['提交時間', '姓名', '聯絡 Email', '聯絡目的', '訊息內容']);
      sheet.setFrozenRows(1);
    }

    sheet.appendRow([
      data.submittedAt ? new Date(data.submittedAt) : new Date(),
      safeCell_(data.name),
      safeCell_(data.email),
      safeCell_(data.purpose),
      safeCell_(data.message)
    ]);
    SpreadsheetApp.flush();

    return ContentService
      .createTextOutput('OK：聯絡資料已寫入試算表「' + SHEET_NAME + '」。')
      .setMimeType(ContentService.MimeType.TEXT);
  } catch (error) {
    console.error(error.stack || error);
    // Re-throw so Apps Script marks the execution as failed and exposes details.
    throw error;
  }
}

// Keep user-entered strings from being interpreted as spreadsheet formulas.
function safeCell_(value) {
  const text = String(value == null ? '' : value).trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
