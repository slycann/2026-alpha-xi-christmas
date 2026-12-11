/** @OnlyCurrentDoc */

/**
 * Alpha Xi Christmas Party · RSVP collector
 *
 * The @OnlyCurrentDoc line above limits this script to the one Sheet it lives in,
 * instead of asking for access to all of your spreadsheets. Google treats that smaller
 * permission as non-sensitive, so it's far less likely to block the authorization.
 *
 * Paste this into the Google Sheet's Apps Script editor (Extensions → Apps Script),
 * run setup once to authorize, then Deploy → New deployment → Web app.
 * Full steps are in README.md.
 */

const SHEET_NAME = 'RSVPs';

// Run this once from the editor (pick "setup" in the toolbar, click Run) to authorize the script.
function setup() {
  getSheet_();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const raw = (e && e.parameter && e.parameter.name) || '';
    let name = String(raw).replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name) return reply_({ ok: false, error: 'Name is required' });

    // Stop names like "=SUM(...)" from being treated as spreadsheet formulas
    if (/^[=+\-@]/.test(name)) name = "'" + name;

    const sheet = getSheet_();
    sheet.appendRow([new Date(), name]);
    return reply_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Lets you open the web app URL in a browser to check it's live.
function doGet() {
  return reply_({ ok: true, message: 'RSVP endpoint is running.' });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Timestamp', 'Name']);
    sheet.setFrozenRows(1);
    sheet.getRange('A1:B1').setFontWeight('bold');
  }
  return sheet;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
