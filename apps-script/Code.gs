/** @OnlyCurrentDoc */

/**
 * Alpha Xi Christmas Party · RSVPs, visits, and the memory wall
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

// The page only ever gets Name and Memory. Everything else stays in this Sheet.
// Untick "Show on page" to take a memory off the site without deleting it.
const PARTY_YEAR = 2026;
const MEMORIES_SHEET = 'Memories';
const MEMORIES_HEADERS = [
  'Timestamp', 'Name', 'Memory', 'Show on page', 'Host notes', 'Party year', "RSVP'd",
  'RSVP name on device', 'Device', 'Browser', 'Operating system', 'Screen', 'Time zone',
  'Language', 'Came from', 'Words', 'Memory ID',
];
const COL = { NAME: 1, MEMORY: 2, SHOW: 3, YEAR: 5 }; // zero-based positions in the list above
const MAX_NAME = 60;
const MAX_MEMORY = 600;
const MAX_PER_10_MIN = 30; // stops a flood of junk posts

// Run this once from the editor (pick "setup" in the toolbar, click Run) to authorize the script.
function setup() {
  getSheet_(RSVP_SHEET, RSVP_HEADERS);
  getSheet_(VISITS_SHEET, VISITS_HEADERS);
  getSheet_(MEMORIES_SHEET, MEMORIES_HEADERS);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.type === 'visit') return logVisit_(p);
    if (p.type === 'memory') return logMemory_(p);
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

function logMemory_(p) {
  // Hidden field that people never see; only bots fill it in
  if (p.website) return reply_({ ok: true });

  const name = oneLine_(p.name, MAX_NAME);
  const memory = String(p.memory || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_MEMORY);
  if (name.length < 2) return reply_({ ok: false, error: 'Please add your name.' });
  if (memory.length < 2) return reply_({ ok: false, error: 'Please add your memory.' });

  const sheet = getSheet_(MEMORIES_SHEET, MEMORIES_HEADERS);

  // A second tap or a retry after a slow connection shouldn't post twice
  const repeat = memoryRows_(sheet).some(function (r) {
    return String(r[COL.NAME]) === name && String(r[COL.MEMORY]) === memory;
  });
  if (repeat) return reply_({ ok: true });

  const cache = CacheService.getScriptCache();
  const recent = Number(cache.get('recent-memories') || 0);
  if (recent >= MAX_PER_10_MIN) return reply_({ ok: false, error: 'The wall is busy. Please try again in a few minutes.' });
  cache.put('recent-memories', String(recent + 1), 600);

  const rsvpName = oneLine_(p.rsvp, 80);
  const row = [
    new Date(), text_(name), text_(memory), true, '', PARTY_YEAR, isOnRsvpList_([name, rsvpName]) ? 'Yes' : 'No',
    text_(rsvpName), text_(oneLine_(p.device, 20)), text_(oneLine_(p.browser, 40)), text_(oneLine_(p.os, 40)),
    text_(oneLine_(p.screen, 20)), text_(oneLine_(p.timezone, 60)), text_(oneLine_(p.language, 20)),
    text_(oneLine_(p.referrer, 200)), memory.split(/\s+/).length, Utilities.getUuid(),
  ];
  sheet.appendRow(row);
  sheet.getRange(sheet.getLastRow(), COL.SHOW + 1).insertCheckboxes().setValue(true);
  return reply_({ ok: true });
}

// The site reads the memory wall from <web app URL>?action=memories.
// Opening the plain web app URL in a browser just confirms the script is live.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action !== 'memories') return reply_({ ok: true, message: 'The party script is running.' });

  const memories = memoryRows_(getSheet_(MEMORIES_SHEET, MEMORIES_HEADERS))
    .filter(function (r) { return r[COL.SHOW] === true && Number(r[COL.YEAR]) === PARTY_YEAR && r[COL.MEMORY] !== ''; })
    .map(function (r) { return { name: String(r[COL.NAME]), memory: String(r[COL.MEMORY]) }; })
    .reverse(); // newest first
  return reply_({ ok: true, memories: memories });
}

function memoryRows_(sheet) {
  const count = sheet.getLastRow() - 1;
  return count > 0 ? sheet.getRange(2, 1, count, MEMORIES_HEADERS.length).getValues() : [];
}

function isOnRsvpList_(names) {
  const tidy = function (n) { return oneLine_(n, 80).toLowerCase(); };
  const wanted = names.map(tidy).filter(String);
  const sheet = getSheet_(RSVP_SHEET, RSVP_HEADERS);
  const count = sheet.getLastRow() - 1;
  if (count < 1) return false;
  return sheet.getRange(2, 2, count, 1).getValues().some(function (r) { return wanted.indexOf(tidy(r[0])) !== -1; });
}

function oneLine_(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// A leading apostrophe makes Sheets keep the value exactly as typed, so "=SUM(A1)"
// can't run as a formula and "12/26" isn't turned into a date. It isn't displayed.
function text_(value) {
  return value === '' ? '' : "'" + value;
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
