// Проверка Server.gs на поддельной таблице: node pink/test/server.js
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), crypto = require('crypto');
const sheets = {}, props = { BOT_TOKEN: 't0k' };
function mk(name) {
  const g = []; let writes = 0;
  const sh = { g, getMaxRows: () => 1000, getLastRow: () => { let l = 0; g.forEach((r, i) => { if (r && r.some(v => v !== '' && v !== undefined)) l = i + 1; }); return l; }, setFrozenRows() {},
    appendRow(r) { g[sh.getLastRow()] = r; },
    getRange(r, c, n, m) { const o = { setNumberFormat: () => o, setFontWeight: () => o, setBackground: () => o,
      setValues(v) { v.forEach((row, i) => { g[r - 1 + i] = g[r - 1 + i] || []; row.forEach((x, j) => g[r - 1 + i][c - 1 + j] = x); }); return o; },
      getValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => { const v = (g[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })) }; return o; } };
  return sheets[name] = sh;
}
const ss = { setSpreadsheetTimeZone() {}, getSheetByName: n => sheets[n] || null, insertSheet: mk };
const ctx = vm.createContext({ console, Date, SpreadsheetApp: { getActive: () => ss, flush() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => props[k] = v }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  HtmlService: { createHtmlOutput: x => x }, ContentService: { MimeType: {}, createTextOutput: x => ({ setMimeType: () => JSON.parse(x) }) },
  Utilities: { getUuid: () => 'aa-bb', newBlob: s => ({ getBytes: () => Buffer.from(s) }), computeHmacSha256Signature: (d, k) => [...crypto.createHmac('sha256', Buffer.from(k)).update(Buffer.from(d)).digest()] } });
['Core.gs', 'Server.gs'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx));
const init = id => { const o = { auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: 'А' }) };
  const k = crypto.createHmac('sha256', 'WebAppData').update('t0k').digest();
  const h = crypto.createHmac('sha256', k).update(Object.keys(o).sort().map(x => x + '=' + o[x]).join('\n')).digest('hex');
  return Object.entries({ ...o, hash: h }).map(([a, b]) => a + '=' + encodeURIComponent(b)).join('&'); };
ctx.pinkSetup();
sheets['Участницы'].appendRow(['1', 'Аня', 'anya', 'Т', 'К', 'АКТИВНА', new Date(Date.now() + 2e9), '']);
sheets['Ссылки обмена'].appendRow([5, 'L1', '', '', '', '']);
const get = (id, x) => ctx.doGet({ parameter: { initData: init(id), ...x } });
const post = (o, key = 'aabb') => ctx.doPost({ parameter: { key }, postData: { contents: JSON.stringify(o) } });
const order = { uuid: 'z1', status: 'paid', type: 'subscription_start', price: 4.99, offer_id: 35699, payment_system_type: 'wayforpay', access_link: null, source_link: { code: 'ref_anya_t' }, subscriber: { user_id: 10, first_name: 'Маша' } };
A.equal(get(1).show, false);                                   // тестовый режим: никто не видит
sheets['Настройки'].g[2][1] = '1';
A.equal(get(1).balance, 0); A.equal(get(2).show, false);       // видит только разрешённая
post(order, 'чужой'); A.equal(get(1).balance, 0);              // без секрета ничего не начислить
post({ event: 'order.paid', data: order }); post(order);
A.equal(get(1).balance, 5); A.equal(get(1).friends, 1);
let r = get(1, { action: 'redeem', days: '5', nonce: 'n' }); A.equal(r.result.link, 'L1'); A.equal(r.balance, 0);
r = get(1, { action: 'redeem', days: '5', nonce: 'n' }); A.equal(r.result.link, 'L1'); A.equal(r.balance, 0);
A.equal(sheets['Розовые'].getLastRow(), 3); A.equal(sheets['Ссылки обмена'].g[1][2], '1');
A.equal(ctx.doGet({ parameter: { initData: init(1).replace('%22id%22%3A1', '%22id%22%3A2') } }).error, 'bad_auth'); // подделка
ctx.doPost({ parameter: { key: 'aabb' }, postData: { contents: 'мусор' } }); A.match(sheets['Входящие'].g[3][1], /ОШИБКА/);
A.ok(!sheets['Начисления']);
console.log('Server.gs: всё сошлось');
