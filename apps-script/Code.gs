/** @OnlyCurrentDoc */

/**
 * Alpha Xi Christmas Party · RSVP and visit collector
 *
 * The @OnlyCurrentDoc line above limits this script to the one Sheet it lives in,
 * instead of asking for access to all of your spreadsheets. Google treats that smaller
 * permission as non-sensitive, so it's far less likely to block the authorization.
 *
 * Paste this into the Google Sheet's Apps Script editor (Extensions → Apps Script),
 * run setup once to authorize, then Deploy → New deployment → Web app.
 * After changing it later: Deploy → Manage deployments → Edit (pencil) →
 * Version: New version → Deploy. The web app URL stays the same.
 * Full steps are in README.md.
 */

const RSVP_SHEET = 'RSVPs';
const RSVP_HEADERS = ['Timestamp', 'Name'];

const VISITS_SHEET = 'Visits';
const VISITS_HEADERS = ['Timestamp', 'Event', 'Visitor ID', 'Device'];
const VISIT_EVENTS = ['Page view', 'Unlocked', 'Wrong passcode'];

// Run this once from the editor (pick "setup" in the toolbar, click Run) to authorize the script.
function setup() {
  getSheet_(RSVP_SHEET, RSVP_HEADERS);
  getSheet_(VISITS_SHEET, VISITS_HEADERS);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.type === 'visit') return logVisit_(p);
    return logRsvp_(p);
  } finally {
    lock.releaseLock();
  }
}

function logRsvp_(p) {
  let name = String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return reply_({ ok: false, error: 'Name is required' });

  // Stop names like "=SUM(...)" from being treated as spreadsheet formulas
  if (/^[=+\-@]/.test(name)) name = "'" + name;

  getSheet_(RSVP_SHEET, RSVP_HEADERS).appendRow([new Date(), name]);
  return reply_({ ok: true });
}

function logVisit_(p) {
  const event = String(p.event || '');
  if (VISIT_EVENTS.indexOf(event) === -1) return reply_({ ok: false, error: 'Unknown event' });

  // Random device code from the site; keep it short, plain, and starting with a letter
  let visitor = String(p.visitor || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
  if (!/^[a-z]/i.test(visitor)) visitor = 'v' + visitor;
  const device = p.device === 'Phone' ? 'Phone' : 'Computer';

  getSheet_(VISITS_SHEET, VISITS_HEADERS).appendRow([new Date(), event, visitor, device]);
  return reply_({ ok: true });
}

// Lets you open the web app URL in a browser to check it's live.
function doGet() {
  return reply_({ ok: true, message: 'RSVP endpoint is running.' });
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
