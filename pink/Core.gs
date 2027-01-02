/**
 * 🩷 Розовые алмазы: правила начисления и обмена.
 * Чистая логика без таблиц и интернета: одинаково работает в Apps Script, в предпросмотре и в проверках.
 * Синих алмазов здесь нет: отдельный скрипт, отдельная таблица.
 */
const PINK = {
  TRIAL: 5, FULL: 15, MAX_FRIENDS: 5,
  PACKS: [5, 15, 25],               // на сколько дней бывает один обмен
  KEEP_DAYS: 7,                     // сколько храним розовые, если не прошла карта
  LINKS_LOW: 5,                     // меньше стольких ссылок одного вида: пора пополнить
  OFFERS: { 35699: 'trial', 34544: 'full', 34587: 'full' }, // на эти тарифы ведут личные ссылки
  TERM: { 35699: 7, 34544: 31, 34587: 92, 36449: 31, 36450: 31, 36462: 31 }, // на сколько дней открывает клуб первая оплата
  DAY: 86400000,
};

function pinkEmpty_() { return { members: [], friends: [], ledger: [], access: [], links: [], events: [] }; }
function pinkId_(x) { return String(x === null || x === undefined ? '' : x).trim(); }

function pinkMember_(s, id) { return s.members.filter(function (m) { return pinkId_(m.id) === pinkId_(id); })[0] || null; }

// Личный код стоит в ссылке: ref_КОД_t (пробная), ref_КОД_m (месяц), ref_КОД_q (3 месяца)
function pinkInviter_(s, code) {
  const m = /^ref_([A-Za-z0-9]+)_[tmq]$/.exec(String(code || ''));
  return m ? s.members.filter(function (x) { return x.code === m[1]; })[0] || null : null;
}

function pinkBalance_(s, id) {
  return s.ledger.reduce(function (a, r) { return pinkId_(r.id) === pinkId_(id) ? a + r.amount : a; }, 0);
}
function pinkFriends_(s, id) {
  return s.friends.filter(function (f) { return pinkId_(f.inviter) === pinkId_(id) && f.status === 'НАЧИСЛЕНО'; });
}
function pinkAccess_(s, id) { return s.access.filter(function (a) { return pinkId_(a.id) === pinkId_(id); })[0] || null; }
// Девочка сейчас в клубе или на пробной. Бывшая, у которой доступ закончился, сюда не попадает.
function pinkHereNow_(s, id, now) {
  const a = pinkAccess_(s, id);
  return !!(a && a.until > now) || pinkActive_(pinkMember_(s, id), now);
}
function pinkOpen_(s, o, buyer, now) {
  const days = o.type === 'subscription_renew' && PINK.OFFERS[o.offer_id] === 'trial' ? 31 : PINK.TERM[o.offer_id] || 31;
  let a = pinkAccess_(s, buyer);
  if (!a) { a = { id: buyer, until: 0 }; s.access.push(a); } else a.dirty = true;
  a.until = Math.max(a.until || 0, now + days * PINK.DAY);
}
function pinkActive_(m, now) { return !!m && m.status === 'АКТИВНА' && (!m.until || m.until > now); }

/**
 * Оплата из Zenedu. Возвращает { result, ... }. Один и тот же заказ можно прислать сколько угодно раз.
 * o: { uuid, status, type, price, offer_id, payment_system_type, access_link, source_link:{code}, subscriber:{user_id, first_name} }
 */
function pinkOrder_(s, o, now) {
  const uuid = pinkId_(o && o.uuid);
  const buyer = pinkId_(o && o.subscriber && o.subscriber.user_id);
  if (!uuid) return { result: 'НЕТ НОМЕРА ЗАКАЗА' };
  if (o.status === 'refunded') return pinkRefund_(s, o, now);
  if (o.status !== 'paid') return { result: 'НЕ ОПЛАЧЕН' };
  if (s.events.some(function (e) { return e.key === uuid + ':paid'; })) return { result: 'УЖЕ ОБРАБОТАН' };
  // Покупка без Telegram ID: не запоминаем как обработанную, чтобы её разобрали вручную
  if (!buyer) return { result: 'НЕТ TELEGRAM ID' };

  const hereNow = pinkHereNow_(s, buyer, now);
  const gifted = s.friends.some(function (f) { return pinkId_(f.id) === buyer && (f.status === 'НАЧИСЛЕНО' || f.status === 'ВОЗВРАТ'); });
  const finish = function (result, extra) {
    s.events.push({ key: uuid + ':paid', date: now, result: result });
    if (result !== 'БЕСПЛАТНЫЙ ДОСТУП') pinkOpen_(s, o, buyer, now);
    return Object.assign({ result: result }, extra || {});
  };

  const inviter = pinkInviter_(s, o.source_link && o.source_link.code);
  if (o.type !== 'subscription_start') return finish('ПРОДЛЕНИЕ');
  if (o.access_link || !o.payment_system_type || !(Number(o.price) > 0)) return finish('БЕСПЛАТНЫЙ ДОСТУП');
  if (!inviter) return finish('НЕ ПО ЛИЧНОЙ ССЫЛКЕ');

  const kind = PINK.OFFERS[o.offer_id];
  const row = {
    date: now, id: buyer, name: pinkId_(o.subscriber.first_name) || 'Подруга', inviter: inviter.id, inviterName: inviter.name,
    kind: kind || '', amount: 0, order: uuid, status: '',
  };
  const no = function (why) { row.status = why; s.friends.push(row); return finish(why, { inviter: inviter.id }); };
  if (!kind) return no('ДРУГОЙ ТАРИФ');
  if (buyer === pinkId_(inviter.id)) return no('САМА СЕБЕ');
  if (gifted) return no('ПОДАРОК ЗА НЕЁ УЖЕ БЫЛ');
  if (hereNow) return no('СЕЙЧАС В КЛУБЕ');
  if (!pinkActive_(inviter, now)) return no('У ПРИГЛАСИВШЕЙ НЕТ ПОДПИСКИ');
  if (pinkFriends_(s, inviter.id).length >= PINK.MAX_FRIENDS) return no('ЛИМИТ 5 ПОДРУГ');

  row.amount = kind === 'trial' ? PINK.TRIAL : PINK.FULL;
  row.status = 'НАЧИСЛЕНО';
  s.friends.push(row);
  s.ledger.push({ date: now, id: inviter.id, name: inviter.name, title: row.name + (kind === 'trial' ? ' на пробной' : ' в клубе'), amount: row.amount, key: uuid });
  return finish('НАЧИСЛЕНО', { inviter: inviter.id, amount: row.amount });
}

// Вернули деньги. За пробную алмазы остаются. За вступление сразу в клуб снимаем не больше, чем осталось на балансе.
function pinkRefund_(s, o, now) {
  const uuid = pinkId_(o.uuid);
  const key = uuid + ':refund';
  if (s.events.some(function (e) { return e.key === key; })) return { result: 'УЖЕ ОБРАБОТАН' };
  s.events.push({ key: key, date: now, result: 'ВОЗВРАТ' });
  // Возврат пришёл раньше самой оплаты: оплату потом не засчитываем
  if (!s.events.some(function (e) { return e.key === uuid + ':paid'; })) s.events.push({ key: uuid + ':paid', date: now, result: 'ВОЗВРАТ РАНЬШЕ ОПЛАТЫ' });
  const f = s.friends.filter(function (x) { return x.order === uuid && x.status === 'НАЧИСЛЕНО'; })[0];
  if (!f) return { result: 'ВОЗВРАТ БЕЗ БОНУСА' };
  if (f.kind === 'trial') return { result: 'ВОЗВРАТ ПРОБНОЙ, АЛМАЗЫ ОСТАЮТСЯ', taken: 0 };
  f.status = 'ВОЗВРАТ'; f.dirty = true;
  const take = Math.min(f.amount, Math.max(0, pinkBalance_(s, f.inviter)));
  if (take) s.ledger.push({ date: now, id: f.inviter, name: f.inviterName, title: f.name + ': оплату вернули', amount: -take, key: key });
  return { result: 'ВОЗВРАТ', taken: take };
}

// Можно ли сейчас менять. Пустая строка = можно.
function pinkBlock_(m, now) {
  if (!m) return 'no_sub';
  if (m.status === 'ПРОСРОЧЕНА') return 'pastdue';
  if (!pinkActive_(m, now) || !m.until) return 'no_sub';
  if (m.until - now < PINK.DAY) return 'charge_soon'; // списание вот-вот: обмен мог бы разойтись с оплатой
  return '';
}

/**
 * Обмен на дни. nonce — номер нажатия: повтор того же нажатия отдаёт ту же ссылку и второй раз не списывает.
 */
function pinkRedeem_(s, id, days, nonce, now) {
  const m = pinkMember_(s, id);
  days = Number(days);
  if (PINK.PACKS.indexOf(days) < 0) return { ok: false, reason: 'bad_pack' };
  if (!nonce) return { ok: false, reason: 'bad_request' };
  const key = 'redeem:' + pinkId_(id) + ':' + nonce;
  const again = s.links.filter(function (l) { return l.key === key; })[0];
  if (again) return { ok: true, repeat: true, days: again.days, link: again.url };
  const why = pinkBlock_(m, now);
  if (why) return { ok: false, reason: why };
  if (pinkBalance_(s, id) < days) return { ok: false, reason: 'balance' };
  const l = s.links.filter(function (x) { return x.days === days && !x.who; })[0];
  if (!l) return { ok: false, reason: 'no_links' };
  l.who = pinkId_(id); l.name = m.name; l.when = now; l.key = key; l.dirty = true;
  s.ledger.push({ date: now, id: m.id, name: m.name, title: 'Обмен на ' + days + ' дней', amount: -days, key: key });
  return { ok: true, days: days, link: l.url };
}

// Раз в день: подписки нет — розовые сгорают; не прошла карта — ждём KEEP_DAYS дней.
function pinkBurn_(s, now) {
  let n = 0;
  s.members.forEach(function (m) {
    const b = pinkBalance_(s, m.id);
    if (b <= 0) return;
    const gone = m.status === 'НЕТ' || (m.status === 'АКТИВНА' && m.until && now - m.until > PINK.KEEP_DAYS * PINK.DAY);
    const late = m.status === 'ПРОСРОЧЕНА' && m.since && now - m.since > PINK.KEEP_DAYS * PINK.DAY;
    if (!gone && !late) return;
    s.ledger.push({ date: now, id: m.id, name: m.name, title: 'Подписка закончилась', amount: -b, key: 'burn:' + m.id + ':' + now });
    n++;
  });
  return n;
}

// Подруги, которые оплатили по её ссылке, и почему кого-то не засчитали
function pinkFriendList_(s, id) {
  const mine = s.friends.filter(function (f) { return pinkId_(f.inviter) === pinkId_(id) && f.status !== 'САМА СЕБЕ'; });
  const good = mine.filter(function (f) { return f.status === 'НАЧИСЛЕНО'; }).map(function (f) { return pinkId_(f.id); });
  return mine.filter(function (f) { return f.status === 'НАЧИСЛЕНО' || good.indexOf(pinkId_(f.id)) < 0; })
    .map(function (f) { return { name: f.name, date: f.date, kind: f.kind, amount: f.status === 'НАЧИСЛЕНО' ? f.amount : 0, why: f.status === 'НАЧИСЛЕНО' ? '' : f.status }; });
}

// Что видит участница
function pinkView_(s, id, now) {
  const m = pinkMember_(s, id);
  if (!m || !m.code || m.status === 'НЕТ') return { ok: true, show: false };
  const mine = function (r) { return pinkId_(r.id) === pinkId_(id); };
  return {
    ok: true, show: true, name: m.name,
    balance: pinkBalance_(s, id),
    list: pinkFriendList_(s, id),
    friends: pinkFriends_(s, id).length, max: PINK.MAX_FRIENDS,
    until: m.until || null, block: pinkBlock_(m, now),
    links: { trial: m.trial || '', club: m.club || '' },
    packs: PINK.PACKS.map(function (d) { return { days: d, stock: s.links.some(function (l) { return l.days === d && !l.who; }) }; }),
    history: s.ledger.filter(mine).map(function (r) { return { date: r.date, title: r.title, amount: r.amount }; }).reverse(),
    last: s.links.filter(function (l) { return l.who === pinkId_(id) && now - l.when < 3 * PINK.DAY; })
      .sort(function (a, b) { return b.when - a.when; }).slice(0, 1).map(function (l) { return { days: l.days, link: l.url }; })[0] || null,
  };
}

// Что проверить человеку: пустой список = всё хорошо
function pinkAlerts_(s) {
  const out = [];
  PINK.PACKS.forEach(function (d) {
    const n = s.links.filter(function (l) { return l.days === d && !l.who; }).length;
    if (n < PINK.LINKS_LOW) out.push('Осталось ссылок на ' + d + ' дней: ' + n);
  });
  s.members.forEach(function (m) { if (pinkBalance_(s, m.id) < 0) out.push('Минус на балансе: ' + m.name); });
  return out;
}
