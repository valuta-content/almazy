// node pink/test/run.js
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../Core.gs'), 'utf8') + ';this.PINK=PINK;', ctx);
const C = ctx, D = 86400000, T = Date.UTC(2027, 0, 5);
function st() {
  const s = C.pinkEmpty_();
  s.members.push({ id: '1', name: 'Аня', code: 'anya', status: 'АКТИВНА', until: T + 20 * D }, { id: '2', name: 'Катя', code: 'katya', status: 'АКТИВНА', until: T + 20 * D });
  s.access.push({ id: '90', until: T - 20 * D }, { id: '91', until: T + 5 * D });
  [5, 15, 25].forEach(d => { for (let i = 0; i < 3; i++) s.links.push({ days: d, url: 'L' + d + '-' + i, who: '' }); });
  return s;
}
let n = 0;
const ord = (b, x) => Object.assign({ uuid: 'u' + (++n), status: 'paid', type: 'subscription_start', price: 4.99, offer_id: 35699, payment_system_type: 'wayforpay', access_link: null, source_link: { code: 'ref_anya_t' }, subscriber: { user_id: b, first_name: 'Маша' } }, x);
const month = { price: 34.99, offer_id: 34544, source_link: { code: 'ref_anya_m' } };
let ok = 0, bad = 0;
const t = (name, f) => { try { f(); ok++; console.log('✓ ' + name); } catch (e) { bad++; console.log('✗ ' + name + '\n   ' + e.message); } };
const bal = (s, id) => C.pinkBalance_(s, id || '1');
const go = (s, o, now) => C.pinkOrder_(s, o, now || T).result;

t('пробная даёт 5', () => { const s = st(); A.equal(go(s, ord(10)), 'НАЧИСЛЕНО'); A.equal(bal(s), 5); });
t('месяц сразу даёт 15', () => { const s = st(); go(s, ord(10, month)); A.equal(bal(s), 15); });
t('3 месяца сразу дают 15', () => { const s = st(); go(s, ord(10, { price: 69.99, offer_id: 34587, source_link: { code: 'ref_anya_q' } })); A.equal(bal(s), 15); });
t('один заказ прислали дважды: начислено один раз', () => { const s = st(), o = ord(10); go(s, o); A.equal(go(s, o), 'УЖЕ ОБРАБОТАН'); A.equal(bal(s), 5); });
t('пробная сама продлилась на месяц по той же ссылке: второго бонуса нет', () => { const s = st(); go(s, ord(10)); A.equal(go(s, ord(10, { type: 'subscription_renew', price: 34.99 })), 'ПРОДЛЕНИЕ'); A.equal(bal(s), 5); });
t('после пробной взяла клуб по второй ссылке: второго бонуса нет', () => { const s = st(); go(s, ord(10)); A.equal(go(s, ord(10, month)), 'ПОДАРОК ЗА НЕЁ УЖЕ БЫЛ'); A.equal(bal(s), 5); });
t('бывшая вернулась на пробную: 5, сразу в клуб: 15', () => { const s = st(); A.equal(go(s, ord(90)), 'НАЧИСЛЕНО'); A.equal(bal(s), 5); const z = st(); go(z, ord(90, month)); A.equal(bal(z), 15); });
t('бывшая ушла и вернулась ещё раз: второго подарка нет, даже по чужой ссылке', () => { const s = st(); go(s, ord(90)); A.equal(go(s, ord(90, { source_link: { code: 'ref_katya_t' } }), T + 90 * D), 'ПОДАРОК ЗА НЕЁ УЖЕ БЫЛ'); A.equal(bal(s, '2'), 0); });
t('подруга сейчас в клубе или на пробной: подарка нет', () => { const s = st(); A.equal(go(s, ord(91)), 'СЕЙЧАС В КЛУБЕ'); A.equal(go(s, ord(2)), 'СЕЙЧАС В КЛУБЕ'); A.equal(bal(s), 0); });
t('пришла с рекламы на пробную, ушла, вернулась по ссылке подруги: подарок есть', () => { const s = st(); go(s, ord(10, { source_link: null })); A.equal(go(s, ord(10, month), T + 3 * D), 'СЕЙЧАС В КЛУБЕ'); const z = st(); go(z, ord(10, { source_link: null })); A.equal(go(z, ord(10, { ...month }), T + 10 * D), 'НАЧИСЛЕНО'); });
t('купила сама себе: бонуса нет', () => { const s = st(); A.equal(go(s, ord(1)), 'САМА СЕБЕ'); A.equal(bal(s), 0); });
t('бесплатный доступ не считается оплатой', () => { const s = st(); A.equal(go(s, ord(10, { access_link: { id: 1 }, price: 69.99, payment_system_type: null })), 'БЕСПЛАТНЫЙ ДОСТУП'); A.equal(bal(s), 0); });
t('ждёт оплаты: ничего; потом оплатила: начислено', () => { const s = st(), o = ord(10, { status: 'pending' }); go(s, o); A.equal(bal(s), 0); o.status = 'paid'; go(s, o); A.equal(bal(s), 5); });
t('оплата через сайт или рекламу никому не начисляется', () => { const s = st(); go(s, ord(10, { source_link: { code: 'site_trial' } })); go(s, ord(11, { source_link: null })); A.equal(bal(s), 0); });
t('две девочки позвали одну: бонус той, по чьей ссылке оплата', () => { const s = st(); go(s, ord(10, { source_link: { code: 'ref_katya_t' } })); A.equal(bal(s, '2'), 5); A.equal(bal(s), 0); });
t('шестая подруга не считается', () => { const s = st(); for (let i = 0; i < 5; i++) go(s, ord(10 + i)); A.equal(go(s, ord(20)), 'ЛИМИТ 5 ПОДРУГ'); A.equal(bal(s), 25); });
t('у пригласившей закончилась подписка: бонуса нет', () => { const s = st(); s.members[0].status = 'НЕТ'; go(s, ord(10)); A.equal(bal(s), 0); });
t('нет Telegram ID: не теряем, можно обработать позже', () => { const s = st(), o = ord(null); A.equal(go(s, o), 'НЕТ TELEGRAM ID'); o.subscriber.user_id = 10; A.equal(go(s, o), 'НАЧИСЛЕНО'); });
t('пробная: отменила или вернула деньги, алмазы остаются', () => { const s = st(), o = ord(10); go(s, o); go(s, { ...o, status: 'refunded' }); A.equal(bal(s), 5); A.equal(C.pinkFriends_(s, '1').length, 1); });
t('клуб сразу и возврат денег: алмазы сняты, место освободилось', () => { const s = st(), o = ord(10, month); go(s, o); go(s, { ...o, status: 'refunded' }); go(s, { ...o, status: 'refunded' }); A.equal(bal(s), 0); A.equal(C.pinkFriends_(s, '1').length, 0); });
t('возврат после обмена: в минус не уходит', () => { const s = st(), o = ord(10, month); go(s, o); C.pinkRedeem_(s, '1', 15, 'a', T); go(s, { ...o, status: 'refunded' }); A.equal(bal(s), 0); });
t('возврат пришёл раньше оплаты: бонуса нет', () => { const s = st(), o = ord(10); go(s, { ...o, status: 'refunded' }); go(s, o); A.equal(bal(s), 0); });
t('обмен списывает и даёт ссылку', () => { const s = st(); go(s, ord(10)); const r = C.pinkRedeem_(s, '1', 5, 'a', T); A.equal(r.link, 'L5-0'); A.equal(bal(s), 0); });
t('двойное нажатие: списано один раз, ссылка та же', () => { const s = st(); go(s, ord(10)); go(s, ord(11)); const a = C.pinkRedeem_(s, '1', 5, 'a', T), b = C.pinkRedeem_(s, '1', 5, 'a', T); A.equal(a.link, b.link); A.equal(bal(s), 5); });
t('разные девочки получают разные ссылки', () => { const s = st(); go(s, ord(10)); go(s, ord(11, { source_link: { code: 'ref_katya_t' } })); A.notEqual(C.pinkRedeem_(s, '1', 5, 'a', T).link, C.pinkRedeem_(s, '2', 5, 'a', T).link); });
t('накопила 25 и обменяла разом', () => { const s = st(); for (let i = 0; i < 5; i++) go(s, ord(10 + i)); A.ok(C.pinkRedeem_(s, '1', 25, 'a', T).ok); A.equal(bal(s), 0); });
t('не хватает алмазов: отказ', () => A.equal(C.pinkRedeem_(st(), '1', 5, 'a', T).reason, 'balance'));
t('чужое количество дней (например 100): отказ', () => A.equal(C.pinkRedeem_(st(), '1', 100, 'a', T).reason, 'bad_pack'));
t('ссылки кончились: алмазы целы', () => { const s = st(); s.links = []; go(s, ord(10)); A.equal(C.pinkRedeem_(s, '1', 5, 'a', T).reason, 'no_links'); A.equal(bal(s), 5); });
t('карта не прошла: обмен закрыт, алмазы целы', () => { const s = st(); go(s, ord(10)); s.members[0].status = 'ПРОСРОЧЕНА'; A.equal(C.pinkRedeem_(s, '1', 5, 'a', T).reason, 'pastdue'); A.equal(bal(s), 5); });
t('до списания меньше суток: обмен закрыт', () => { const s = st(); go(s, ord(10)); s.members[0].until = T + D / 2; A.equal(C.pinkRedeem_(s, '1', 5, 'a', T).reason, 'charge_soon'); });
t('подписка закончилась: сгорают; карта не прошла: ждём 7 дней', () => {
  const s = st(); go(s, ord(10)); go(s, ord(11, { source_link: { code: 'ref_katya_t' } }));
  s.members[0].status = 'НЕТ'; Object.assign(s.members[1], { status: 'ПРОСРОЧЕНА', since: T });
  C.pinkBurn_(s, T + 3 * D); A.equal(bal(s), 0); A.equal(bal(s, '2'), 5);
  C.pinkBurn_(s, T + 8 * D); A.equal(bal(s, '2'), 0); C.pinkBurn_(s, T + 9 * D); A.equal(bal(s, '2'), 0);
});
t('без подписки раздел не виден', () => A.equal(C.pinkView_(st(), '777', T).show, false));
console.log('\n' + ok + ' из ' + (ok + bad)); process.exit(bad ? 1 : 0);
