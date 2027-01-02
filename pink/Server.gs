/**
 * 🩷 Розовые алмазы: таблица, приём оплат из Zenedu, ответы приложению.
 * ОТДЕЛЬНЫЙ проект Apps Script в ОТДЕЛЬНОЙ таблице. Таблицу «Алмазы» (синие) он не открывает и не меняет.
 * Чат клуба не читает: getUpdates здесь вызывать нельзя, иначе синие алмазы потеряют сообщения.
 */
const PINK_SHEETS = {
  members: ['Участницы', [['id', 'Telegram ID'], ['name', 'Имя'], ['code', 'Код'], ['trial', 'Ссылка на пробную'], ['club', 'Ссылка сразу в клуб'], ['status', 'Подписка (АКТИВНА / ПРОСРОЧЕНА / НЕТ)'], ['until', 'Следующая оплата', 1], ['since', 'Просрочена с', 1]]],
  friends: ['Подруги', [['date', 'Дата', 1], ['id', 'Telegram ID подруги'], ['name', 'Подруга'], ['inviter', 'Telegram ID пригласившей'], ['inviterName', 'Кто привёл'], ['kind', 'Тариф'], ['amount', 'Алмазы', 2], ['order', 'Заказ'], ['status', 'Итог']]],
  ledger: ['Розовые', [['date', 'Дата', 1], ['id', 'Telegram ID'], ['name', 'Участница'], ['title', 'За что'], ['amount', 'Алмазы', 2], ['key', 'Служебное']]],
  links: ['Ссылки обмена', [['days', 'Дней', 2], ['url', 'Одноразовая ссылка'], ['who', 'Telegram ID'], ['name', 'Кому'], ['when', 'Когда', 1], ['key', 'Служебное']]],
  events: ['Заказы', [['key', 'Заказ'], ['date', 'Дата', 1], ['result', 'Итог']]],
};
const PINK_SEEN = 'Уже были', PINK_RAW = 'Входящие', PINK_SET = 'Настройки';
const PINK_SET_ROWS = [['Тестовый режим (ДА / НЕТ)', 'ДА'], ['Кто видит в тестовом режиме (Telegram ID через запятую)', '']];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🩷 Розовые').addItem('1. Создать листы', 'pinkSetup').addItem('2. Ввести токен бота', 'pinkToken')
    .addItem('3. Показать секретный код для адреса', 'pinkSecret').addToUi();
}

function pinkSetup() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('Europe/Warsaw');
  const make = function (name, head) {
    if (ss.getSheetByName(name)) return;
    const sh = ss.insertSheet(name);
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@'); // Telegram ID и ссылки только текстом
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#fde4ef');
    sh.setFrozenRows(1);
  };
  Object.keys(PINK_SHEETS).forEach(function (k) {
    const cols = PINK_SHEETS[k][1];
    make(PINK_SHEETS[k][0], cols.map(function (c) { return c[1]; }));
    const sh = ss.getSheetByName(PINK_SHEETS[k][0]);
    cols.forEach(function (c, i) { if (c[2]) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(c[2] === 1 ? 'dd.MM.yyyy HH:mm' : '0'); });
  });
  make(PINK_SEEN, ['Telegram ID']);
  make(PINK_RAW, ['Дата', 'Итог', 'Сообщение']);
  if (!ss.getSheetByName(PINK_SET)) { make(PINK_SET, ['Параметр', 'Значение']); ss.getSheetByName(PINK_SET).getRange(2, 1, PINK_SET_ROWS.length, 2).setValues(PINK_SET_ROWS); }
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid().replace(/-/g, ''));
}

function pinkToken() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Токен бота', 'Вставь токен бота алмазов из BotFather:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() === ui.Button.OK) PropertiesService.getScriptProperties().setProperty('BOT_TOKEN', r.getResponseText().trim());
}
function pinkSecret() { SpreadsheetApp.getUi().alert(PropertiesService.getScriptProperties().getProperty('SECRET') || 'Сначала пункт 1'); }

// ---------- Таблица ↔ состояние ----------

function pinkRows_(ss, name, n) {
  const sh = ss.getSheetByName(name);
  const last = sh ? sh.getLastRow() : 0;
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues();
}
function pinkLoad_(ss) {
  const s = pinkEmpty_();
  s.size = {};
  Object.keys(PINK_SHEETS).forEach(function (k) {
    const cols = PINK_SHEETS[k][1];
    s[k] = pinkRows_(ss, PINK_SHEETS[k][0], cols.length).map(function (r) {
      const o = {};
      cols.forEach(function (c, i) {
        o[c[0]] = c[2] === 1 ? (r[i] instanceof Date ? r[i].getTime() : 0) : c[2] === 2 ? Number(r[i]) || 0 : String(r[i]).trim();
      });
      return o;
    });
    s.size[k] = s[k].length;
  });
  s.seen = pinkRows_(ss, PINK_SEEN, 1).map(function (r) { return String(r[0]).trim(); }).filter(String);
  s.size.seen = pinkRows_(ss, PINK_SEEN, 1).length;
  s.seenStart = s.seen.length;
  return s;
}
// Дописываем новые строки и обновляем изменённые. Чужие строки не переписываем.
function pinkSave_(ss, s) {
  Object.keys(PINK_SHEETS).forEach(function (k) {
    const cols = PINK_SHEETS[k][1], sh = ss.getSheetByName(PINK_SHEETS[k][0]);
    const row = function (o) { return cols.map(function (c) { const v = o[c[0]]; return c[2] === 1 ? (v ? new Date(v) : '') : v === undefined || v === null ? '' : v; }); };
    s[k].forEach(function (o, i) { if (o.dirty && i < s.size[k]) sh.getRange(i + 2, 1, 1, cols.length).setValues([row(o)]); });
    const add = s[k].slice(s.size[k]);
    if (add.length) sh.getRange(s.size[k] + 2, 1, add.length, cols.length).setValues(add.map(row));
  });
  const seen = s.seen.slice(s.seenStart);
  if (seen.length) ss.getSheetByName(PINK_SEEN).getRange(s.size.seen + 2, 1, seen.length, 1).setValues(seen.map(function (x) { return [x]; }));
  SpreadsheetApp.flush();
}
function pinkLocked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = SpreadsheetApp.getActive(), s = pinkLoad_(ss);
    const r = fn(s, ss);
    pinkSave_(ss, s);
    return r;
  } finally { lock.releaseLock(); }
}

// ---------- Оплаты из Zenedu ----------

// Форму сообщения сверим на тестовой доставке, поэтому ищем заказ в нескольких местах
function pinkFindOrder_(b) {
  return [b && b.order, b && b.data && b.data.order, b && b.data, b && b.payload, b].filter(function (x) { return x && x.uuid && x.status; })[0] || null;
}
function doPost(e) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  // HtmlService, а не ContentService: тот отвечает переадресацией 302, и Zenedu может счесть это ошибкой
  const done = function () { return HtmlService.createHtmlOutput('ok'); };
  if (!secret || !e || !e.parameter || e.parameter.key !== secret) return done();
  const text = String((e.postData && e.postData.contents) || '');
  let result = '';
  try {
    const order = pinkFindOrder_(JSON.parse(text));
    result = order ? pinkLocked_(function (s) { return pinkOrder_(s, order, Date.now()); }).result : 'НЕ ЗАКАЗ';
  } catch (err) { result = 'ОШИБКА: ' + err; }
  try { SpreadsheetApp.getActive().getSheetByName(PINK_RAW).appendRow([new Date(), result, text.slice(0, 45000)]); } catch (err) {}
  return done();
}

// ---------- Приложение ----------

function doGet(e) {
  let out;
  try { out = pinkHandle_((e && e.parameter) || {}); } catch (err) { out = { ok: false, error: 'server' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function pinkHandle_(p) {
  const token = PropertiesService.getScriptProperties().getProperty('BOT_TOKEN');
  const user = token && verify_(p.initData || '', token);
  if (!user) return { ok: false, error: 'bad_auth' };
  const ss = SpreadsheetApp.getActive();
  const set = pinkRows_(ss, PINK_SET, 2);
  const test = !set[0] || String(set[0][1]).trim().toUpperCase() !== 'НЕТ';
  const allowed = String((set[1] || [])[1] || '').split(/[\s,;]+/);
  if (test && allowed.indexOf(String(user.id)) < 0) return { ok: true, show: false };
  let result = null;
  if (p.action === 'redeem') result = pinkLocked_(function (s) { return pinkRedeem_(s, user.id, p.days, String(p.nonce || '').slice(0, 40), Date.now()); });
  const v = pinkView_(pinkLoad_(ss), user.id, Date.now());
  v.result = result;
  return v;
}
function pinkDaily() { pinkLocked_(function (s) { return pinkBurn_(s, Date.now()); }); }

// Проверка, что данные действительно пришли от Telegram (подпись токеном бота)
function verify_(initData, token) {
  if (!initData) return null;
  let hash = '';
  const rest = [];
  initData.split('&').forEach(function (p) {
    const i = p.indexOf('=');
    if (i < 0) return;
    const k = decodeURIComponent(p.slice(0, i));
    const v = decodeURIComponent(p.slice(i + 1).replace(/\+/g, '%20'));
    if (k === 'hash') hash = v; else rest.push([k, v]);
  });
  if (!hash) return null;
  rest.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  const dcs = rest.map(function (kv) { return kv[0] + '=' + kv[1]; }).join('\n');
  const bytes = function (s) { return Utilities.newBlob(s).getBytes(); };
  const secret = Utilities.computeHmacSha256Signature(bytes(token), bytes('WebAppData'));
  const sig = Utilities.computeHmacSha256Signature(bytes(dcs), secret);
  const hex = sig.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  if (hex !== hash) return null;
  const obj = {};
  rest.forEach(function (kv) { obj[kv[0]] = kv[1]; });
  if (Date.now() / 1000 - Number(obj.auth_date) > 86400) return null; // ссылка старше суток
  try { return JSON.parse(obj.user); } catch (e) { return null; }
}
