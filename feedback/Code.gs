/**
 * „გონიერის“ შენიშვნების მიმღები.
 * ყოველი შენიშვნა ცხრილის ერთი სტრიქონია. სრული ჩანაწერი და სურათები Drive-ის საქაღალდეში ინახება, თვეების მიხედვით.
 * ჩართვა: 1) ცხრილში Extensions → Apps Script, 2) ეს კოდი ჩასვით და შეინახეთ, 3) აირჩიეთ setup და დააჭირეთ Run, 4) Deploy → New deployment → Web app.
 */
var SHEET = 'შენიშვნები', FOLDER = 'გონიერი: შენიშვნები', ZONE = 'Asia/Tbilisi';
/** დღეში საერთო რაოდენობა, დღეში ერთი ბრაუზერიდან და ერთი შენიშვნის ზომა სიმბოლოებში. */
var DAY = 500, PERSON = 60, MAX = 9000000;
var HEAD = ['ნომერი', 'გაგზავნის დრო', 'მიღების დრო', 'სტატუსი', 'ტიპი', 'სახელი და გვარი', 'ვინ არის', 'სკოლა', 'საკონტაქტო', 'ტექსტი', 'გვერდი', 'ადგილი', 'ცდა ან წრედი', 'ნაბიჯი', 'მონიშნული', 'პროგრამული შეცდომა', 'ბოლო მოქმედებები', 'ბრაუზერი', 'სისტემა', 'ეკრანი', 'ფანჯარა', 'შეხებით', 'კადრი/წმ', 'ვიდეობარათი', 'საიტზე დაყო, წთ', 'მერამდენე ვიზიტია', 'ბრაუზერის ნომერი', 'საიტის ვერსია', 'ეკრანის სურათი', 'სხვა სურათები', 'სრული ჩანაწერი', 'ჩვენი შენიშვნა'];
var KIND = { bug: 'ხარვეზი', unclear: 'ვერ გავიგე', idea: 'რჩევა' }, ROLE = { teacher: 'მასწავლებელი', student: 'მოსწავლე', other: 'სხვა' }, STATUS = ['ახალი', 'ვმუშაობთ', 'გასწორდა', 'განმეორებულია', 'არ დადასტურდა', 'გადაიდო'];

/** ერთხელ ეშვება ხელით: ცხრილს თავსართს უკეთებს, საქაღალდეს ქმნის და ნებართვებს ითხოვს. ხელახლა გაშვება ჩანაწერებს არ ეხება. */
function setup() {
  // თუ ნებართვების ფანჯარაში რომელიმე მოუნიშნავი დარჩა, Google მას თავიდან იკითხავს
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET, 0), props = PropertiesService.getScriptProperties();
  book.setSpreadsheetTimeZone(ZONE); sheet.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#e0ece7'); sheet.setFrozenRows(1);
  sheet.getRange(2, 5, sheet.getMaxRows() - 1, HEAD.length - 4).setNumberFormat('@'); sheet.getRange('B2:C').setNumberFormat('yyyy-mm-dd hh:mm:ss'); sheet.getRange('J2:J').setWrap(true); sheet.setColumnWidth(10, 420);
  sheet.getRange('D2:D').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).setAllowInvalid(true).build());
  if (!props.getProperty('folder')) props.setProperty('folder', DriveApp.createFolder(FOLDER).getId()); props.setProperty('book', book.getId());
  // საქაღალდეში ჩაწერას აქვე ვამოწმებთ, რომ ნებართვის ნაკლებობა პირველ შენიშვნამდე გამოჩნდეს
  child(DriveApp.getFolderById(props.getProperty('folder')), 'შემოწმება').createFile('შემოწმება.txt', 'მუშაობს', 'text/plain').setTrashed(true);
  Logger.log('მზადაა: ცხრილი და საქაღალდე მუშაობს.');
}

/** მისამართის ბრაუზერში გახსნისას ჩანს, რომ სკრიპტი ჩართულია. */
function doGet() { return answer({ ok: true, name: 'gonieri-feedback', version: 1 }); }
function doPost(e) { try { return answer(accept(e && e.postData ? e.postData.contents : '')); } catch (x) { console.error(x); return answer({ ok: false, why: String(x).slice(0, 200) }); } }
function answer(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** drop: ბრაუზერმა ეს შენიშვნა ხელახლა აღარ უნდა გამოგზავნოს. */
function accept(raw) {
  if (!raw || raw.length > MAX) return { ok: false, drop: true, why: 'size' };
  var r; try { r = JSON.parse(raw); } catch (x) { return { ok: false, drop: true, why: 'json' }; }
  if (r.format !== 'gonieri-feedback' || r.version !== 1 || !/^[\w-]{6,60}$/.test(r.id || '') || !KIND[r.kind] || typeof r.text !== 'string' || !r.text.trim()) return { ok: false, drop: true, why: 'format' };
  var props = PropertiesService.getScriptProperties(), sheet = SpreadsheetApp.openById(props.getProperty('book')).getSheetByName(SHEET);
  if (known(sheet, r.id)) return { ok: true, again: true }; if (!allowed(String((r.visitor || {}).id || '?'))) return { ok: false, why: 'limit' };
  var got = new Date(), month = Utilities.formatDate(got, ZONE, 'yyyy-MM'), name = Utilities.formatDate(got, ZONE, 'yyyy-MM-dd HH-mm') + ' ' + r.id.slice(0, 8), shot = '', images = [], full = '';
  // Drive თუ მიუწვდომელია, შენიშვნა მაინც არ იკარგება: მონაცემები ცხრილში იწერება, სურათები კი ვერ შეინახება
  try {
    var dir = child(DriveApp.getFolderById(props.getProperty('folder')), month); shot = image(dir, r.shot, name + ' ეკრანი'); images = (Array.isArray(r.images) ? r.images : []).slice(0, 3).map(function (m, i) { return image(dir, m, name + ' სურათი ' + (i + 1)); }).filter(String);
    delete r.shot; delete r.images; r.received = got.toISOString(); r.files = { shot: shot, images: images }; full = dir.createFile(name + '.json', JSON.stringify(r), 'application/json').getUrl();
  } catch (x) { console.error(x); delete r.shot; delete r.images; full = 'Drive-ის შეცდომა: ' + String(x).slice(0, 200) + '\n' + JSON.stringify(r); }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { if (known(sheet, r.id)) return { ok: true, again: true }; sheet.appendRow(row(r, got, shot, images, full)); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  return { ok: true };
}
function row(r, got, shot, images, full) {
  var w = r.who || {}, p = r.place || {}, d = r.device || {}, t = r.time || {}, v = r.visitor || {}, marks = function (l, n) { return (Array.isArray(l) ? l : []).slice(-n).map(function (m) { return m.t + ' წმ: ' + m.what; }).join('\n'); };
  return [r.id, date(t.sent) || got, got, STATUS[0], KIND[r.kind], w.name, ROLE[w.role] || w.role, w.school, w.contact, r.text, p.title, (p.hash || '') + (p.heading ? '\n' + p.heading : ''), p.experiment, p.step, p.selected, marks(r.faults, 5), marks(r.steps, 25), d.browser, d.system, d.screen, d.window, d.touch ? 'კი' : 'არა', d.fps, d.gpu, Math.round((t.session || 0) / 6) / 10, v.visits, String(v.id || '').slice(0, 8), (r.site || {}).build, shot, images.join('\n'), full, ''].map(safe);
}
/** „=“-ით დაწყებული ტექსტი ცხრილმა ფორმულად არ უნდა აღიქვას, „2/4“ კი თარიღად. */
function safe(x) { if (x === undefined || x === null) return ''; if (typeof x !== 'string') return typeof x === 'number' || typeof x === 'boolean' || x instanceof Date ? x : JSON.stringify(x).slice(0, 2000); var s = x.slice(0, 45000); return /^\s*[=+\-@\d]/.test(s) ? "'" + s : s; }
function date(s) { var d = new Date(s); return isNaN(d.getTime()) || Math.abs(d.getTime() - Date.now()) > 366 * 864e5 ? null : d; }
function known(sheet, id) { return sheet.getLastRow() > 1 && !!sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); }
function child(dir, name) { var l = dir.getFoldersByName(name); return l.hasNext() ? l.next() : dir.createFolder(name); }
/** მხოლოდ JPEG, PNG და WebP სურათი ინახება, სხვა ფაილი არა. */
function image(dir, data, name) { var m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+\/=]+)$/.exec(typeof data === 'string' ? data : ''); if (!m) return ''; return dir.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], name + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]))).getUrl(); }
/** უცხო გამოგზავნილით ცხრილი რომ არ გაივსოს. */
function allowed(who) {
  var c = CacheService.getScriptCache(), day = Utilities.formatDate(new Date(), ZONE, 'yyyyMMdd'), keys = ['all' + day, 'one' + day + who.slice(0, 60)], n = c.getAll(keys), all = Number(n[keys[0]] || 0), one = Number(n[keys[1]] || 0); if (all >= DAY || one >= PERSON) return false;
  var next = {}; next[keys[0]] = String(all + 1); next[keys[1]] = String(one + 1); c.putAll(next, 21600); return true;
}
