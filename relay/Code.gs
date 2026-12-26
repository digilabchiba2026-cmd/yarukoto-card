/**
 * やることカード（家庭用）中継役 — Google Apps Script
 * 親のスマホと子どものスマホの間で、暗号化された記録を一時的に預かるだけの中継です。
 * ・中身はスマホ側で暗号化されており、この中継（とこのアカウントの持ち主）には読めません。
 * ・預かった記録は30日たつと自動で消えます（毎日1回の自動整理）。
 * ・最初に一度、エディタから setup を実行してください。
 */
var SHEET = 'box';
var KEEP_DAYS = 30;
var MAX_DATA = 45000;

function sheet_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('SSID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('やることカード_中継データ（暗号化済み・編集しないでください）');
    ss.getSheets()[0].setName(SHEET);
    p.setProperty('SSID', ss.getId());
  }
  return ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet() { return out_({ ok: true, app: 'yarukoto-relay' }); }

function doPost(e) {
  var q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return out_({ err: 'bad request' }); }
  var box = String(q.box || '');
  if (!/^b[A-Za-z0-9_-]{20,64}$/.test(box)) return out_({ err: 'bad box' });
  var props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache();
  if (q.a === 'put') {
    var data = String(q.data || '');
    if (!data || data.length > MAX_DATA || !/^[A-Za-z0-9_.-]+$/.test(data)) return out_({ err: 'bad data' });
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var seq = Number(props.getProperty('s_' + box) || 0) + 1;
      props.setProperty('s_' + box, String(seq));
      sheet_().appendRow(['x' + box, seq, Date.now(), 'x' + data]);
      cache.put('s_' + box, String(seq), 21600);
      return out_({ ok: true, seq: seq });
    } finally { lock.releaseLock(); }
  }
  if (q.a === 'get') {
    var since = Number(q.since || 0);
    var latest = cache.get('s_' + box);
    if (latest === null) { latest = props.getProperty('s_' + box) || '0'; cache.put('s_' + box, latest, 21600); }
    latest = Number(latest);
    if (latest <= since) return out_({ ok: true, msgs: [], latest: latest });
    var sh = sheet_(), n = sh.getLastRow();
    if (!n) return out_({ ok: true, msgs: [], latest: latest });
    var key = 'x' + box;
    var msgs = sh.getRange(1, 1, n, 4).getValues()
      .filter(function (r) { return r[0] === key && Number(r[1]) > since; })
      .slice(0, 100)
      .map(function (r) { return { seq: Number(r[1]), data: String(r[3]).slice(1) }; });
    return out_({ ok: true, msgs: msgs, latest: latest });
  }
  return out_({ err: 'bad action' });
}

/** 30日より古い記録を消す（毎日自動で動きます） */
function cleanup() {
  var sh = sheet_(), n = sh.getLastRow();
  if (!n) return;
  var cut = Date.now() - KEEP_DAYS * 86400000;
  var rows = sh.getRange(1, 1, n, 4).getValues().filter(function (r) { return Number(r[2]) >= cut; });
  sh.clearContents();
  if (rows.length) sh.getRange(1, 1, rows.length, 4).setValues(rows);
}

/** 最初に一度だけ実行：データ用シートの作成と、毎日の自動整理の設定 */
function setup() {
  sheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cleanup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(3).create();
  Logger.log('準備ができました');
}
