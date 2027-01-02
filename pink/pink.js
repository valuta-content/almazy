/* 🩷 Вкладка «За подруг». Живёт отдельно от синих: любая ошибка здесь прячет только её, синие остаются как были. */
(function(){
  try {
    var tg = window.Telegram && window.Telegram.WebApp, root = document.getElementById('root');
    if (!window.PINK_API || !tg || !tg.initData || !root) return;
    var view = null, busy = false, open = {};
    var page = null, bar = null, tab = 'blue', blueY = 0;
    var css = document.createElement('style');
    css.textContent = '.pg{display:inline-block;filter:hue-rotate(132deg) saturate(1.5)}' +
      'html.pkon{--bg:#fdeef5;--line:#f5d9e6;--soft:#fdeaf3;--gem:#e0488f;--accent:#be2470}html.pkon[data-theme="dark"]{--bg:#1e1219;--card:#2b1a24;--line:#47293a;--soft:#3a2130;--gem:#f472b6;--accent:#f9a8d4}' +
      '.ptabs{max-width:460px;margin:0 auto 14px;display:flex;gap:8px}.ptabs button{flex:1;min-height:48px;font:inherit;font-size:14px;font-weight:700;border-radius:14px;border:2px solid transparent;padding:8px 6px;cursor:pointer;background:var(--card);color:var(--muted)}' +
      '.ptabs button[aria-selected=true][data-tab=blue]{background:#2563eb;color:#fff}.ptabs button[aria-selected=true][data-tab=pink]{background:#db2777;color:#fff}' +
      '.ptabs [data-tab=blue]{border-color:#2563eb}.ptabs [data-tab=pink]{border-color:#db2777}' +
      '.pk .lnk{background:var(--soft);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}.pk .lnk .g{color:var(--accent);font-weight:700;white-space:nowrap}' +
      '.pk .imp{border:1px solid #db2777;border-radius:12px;padding:12px;font-size:14px;display:flex;flex-direction:column;gap:8px}.pk .two{display:flex;gap:8px}.pk .two button{flex:1;margin:0}.pk .rbtn{background:#db2777;min-height:44px}.pk .ghost{background:transparent;color:var(--fg);border:1px solid #db2777}.pk .rbtn[disabled]{background:var(--line)}' +
      '.pk .dots{display:flex;gap:6px}.pk .dots i{flex:1;height:8px;border-radius:4px;background:var(--line)}.pk .dots i.on{background:#db2777}.pk .sup{width:100%}';
    document.head.appendChild(css);
    var GEM = '<span class="pg">💎</span>';

    function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
    function day(t){ var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); }
    function days(n){ var a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' день' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' дня' : ' дней'); }
    function toast(t){ var e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(function(){ e.remove(); }, 2600); }
    function go(url){ try { if (/^https:\/\/t\.me\//.test(url) && tg.openTelegramLink) return tg.openTelegramLink(url); } catch(e){} try { tg.openLink(url); } catch(e){ location.href = url; } }
    function copy(t){
      var old = function(){ var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch(e){} a.remove(); toast(ok ? 'Ссылка скопирована' : 'Не получилось скопировать. Попробуй ещё раз'); };
      try { navigator.clipboard.writeText(t).then(function(){ toast('Ссылка скопирована'); }, old); } catch(e){ old(); }
    }
    var WHY = { pastdue:'Оплата клуба не прошла. Обмен откроется, когда она пройдёт', charge_soon:'Оплата клуба меньше чем через сутки. Обменяй после неё', no_sub:'Обмен работает, пока открыт клуб',
      balance:'Не хватает розовых алмазов', no_links:'Обмен временно закрыт. Алмазы на месте, попробуй позже' };

    var NO = { 'СЕЙЧАС В КЛУБЕ':'уже была в клубе или на пробной', 'ПОДАРОК ЗА НЕЁ УЖЕ БЫЛ':'подарок за неё уже был', 'ЛИМИТ 5 ПОДРУГ':'5 подруг уже набралось', 'ВОЗВРАТ':'вернула деньги', 'У ПРИГЛАСИВШЕЙ НЕТ ПОДПИСКИ':'твой клуб был закрыт' };
    function link(kind, title, sub, plus, url){
      return '<div class="lnk"><div class="top"><b>' + title + '</b><span class="g">+' + plus + ' ' + GEM + '</span></div><div class="desc">' + sub + '</div>' +
        (url ? '<button class="rbtn" style="margin:0" data-pk="copy" data-v="' + kind + '">Скопировать ссылку</button>' : '<div class="state wait">Ссылка появится скоро</div>') + '</div>';
    }
    function fold(k, title, body){ return '<details class="card fold" data-k="' + k + '"' + (open[k] ? ' open' : '') + '><summary><h2>' + title + '</h2><span class="chev"></span></summary>' + body + '</details>'; }
    function html(v){
      var dots = ''; for (var i = 0; i < v.max; i++) dots += '<i' + (i < v.friends ? ' class="on"' : '') + '></i>';
      var packs = v.packs.filter(function(p){ return p.days <= v.balance; });
      var h = '<div class="card hero"><div class="who">' + (v.name ? esc(v.name) + ', твои' : 'Твои') + ' розовые алмазы</div><div class="num">' + v.balance + ' ' + GEM + '</div><div class="desc">1 розовый алмаз = 1 день клуба</div></div>';
      h += '<div class="card"><h2>Позвать подругу</h2><div><div class="top" style="margin-bottom:6px"><span>Оплатили по твоей ссылке</span><b>' + v.friends + ' из ' + v.max + '</b></div><div class="dots">' + dots + '</div></div>';
      if (v.list && v.list.length) { h += '<div>'; v.list.forEach(function(f){ h += '<div class="row"><span class="t">' + esc(f.name) + '<br><span class="desc">' + (f.why ? 'не засчитана: ' + (NO[f.why] || 'напиши в поддержку') : f.kind === 'trial' ? 'пробная неделя' : 'сразу в клуб') + '</span></span><span class="v ' + (f.amount ? 'p' : '') + '">' + (f.amount ? '+' + f.amount : '0') + '</span></div>'; }); h += '</div>'; }
      if (v.friends >= v.max) h += '<div>Ты привела всех ' + v.max + ' подруг. Спасибо! 🤍</div>';
      else h += link('trial', 'Пробная неделя', 'Подруга попробует клуб 7 дней за 4,99 €', 5, v.links.trial) + link('club', 'Сразу в клуб', 'Если подруга готова на месяц или 3 месяца', 15, v.links.club) +
        '<div class="imp"><b>⚠️ Важно: когда приходят алмазы</b><ul><li>Только после <b>оплаты</b>. Если подруга просто открыла ссылку, алмазов не будет.</li><li>Это <b>твоя личная ссылка</b>, у других девочек она другая. Её можно отправить нескольким подругам: мы увидим имя каждой, кто оплатил.</li><li>Алмазы придут за <b>первых ' + v.max + ', кто оплатит</b>. За шестую и дальше алмазов нет.</li><li>Ссылка не сгорает. Передумала и решила позже? Пусть снова откроет <b>твою ссылку</b> и оплатит с неё.</li>' +
        '<li>Оплатила через сайт, рекламу или чужую ссылку: не засчитается.</li><li>Подруга сейчас уже в клубе или на пробной: не засчитается.</li><li>В момент её оплаты у тебя должен быть открыт клуб.</li></ul></div>';
      h += '</div><div class="card"><h2>Обменять на дни</h2>';
      if (v.block) h += '<div class="state wait">' + WHY[v.block] + '</div>';
      else if (!packs.length) h += '<div class="desc">Обмен откроется, когда накопишь ' + v.packs[0].days + ' розовых.</div>';
      else { h += (v.until ? '<div class="desc">Клуб оплачен до ' + day(v.until) + '. Обменяешь, и эта дата сдвинется на столько же дней.</div>' : '') + '<div class="two">';
        packs.forEach(function(p){ h += '<button class="rbtn" data-pk="redeem" data-v="' + p.days + '"' + (p.stock ? '' : ' disabled') + '>' + days(p.days) + '</button>'; }); h += '</div>'; }
      if (v.last) h += '<div class="lnk"><div class="desc">Обменяла ' + days(v.last.days) + ', но не нажала «Запустить» в боте?</div><button class="rbtn ghost" data-pk="last" style="margin:0">Открыть бота ещё раз</button></div>';
      h += '</div>';
      h += fold('how', 'Как это работает', '<ul><li>Подруга оплачивает по твоей ссылке, и алмазы приходят сами.</li><li>За одну подругу подарок один раз: 5 за пробную или 15, если она сразу вступила в клуб.</li><li>Если подруга уже была в клубе и вернулась по твоей ссылке, это тоже считается.</li>' +
        '<li>Алмазы приходят максимум за 5 подруг за всё время в клубе.</li><li>Меняй сразу или копи. Обмен отменить нельзя.</li><li>Не прошла карта: алмазы ждут 7 дней.</li><li>Подписка закончилась: алмазы сгорают.</li></ul>');
      if (v.history.length) { var r = '';
        v.history.forEach(function(x){ r += '<div class="row"><span class="t">' + esc(x.title) + '<br><span class="desc">' + day(x.date) + '</span></span><span class="v ' + (x.amount < 0 ? 'm' : 'p') + '">' + (x.amount < 0 ? '−' : '+') + Math.abs(x.amount) + '</span></div>'; });
        h += fold('hist', 'За что начислено <span class="cnt">· ' + v.history.length + '</span>', r); }
      h += fold('help', 'Вопросы по алмазам', '<div class="desc" style="margin-bottom:8px">Напиши в поддержку, если:</div><ul><li>подруга оплатила по твоей ссылке, а через час алмазов нет (сначала проверь блок «Важно»);</li><li>обменяла алмазы, а дата оплаты не сдвинулась;</li><li>не прошла карта и нужно больше 7 дней;</li><li>ссылка не открывается.</li></ul><div class="desc" style="margin-top:8px">Сразу пришли имя подруги и скрин оплаты.</div>');
      if (v.support) h += '<button class="sup" data-pk="help">💬 Поддержка: задать вопрос</button>';
      return h;
    }
    // Синяя вкладка — это приложение как есть. Розовая страница лежит рядом и ничего в нём не меняет.
    function show(t){
      if (t === tab) return;
      if (tab === 'blue') blueY = window.scrollY;
      tab = t; var p = t === 'pink';
      document.documentElement.classList.toggle('pkon', p); root.style.display = p ? 'none' : ''; if (page) page.style.display = p ? '' : 'none';
      if (bar) Array.prototype.forEach.call(bar.children, function(b){ b.setAttribute('aria-selected', b.getAttribute('data-tab') === t); });
      window.scrollTo(0, p ? 0 : blueY);
    }
    function place(){
      if (!view || !view.show) { show('blue'); if (bar) { bar.remove(); page.remove(); bar = page = null; } return; }
      if (bar) return;
      bar = document.createElement('div'); bar.className = 'ptabs'; bar.setAttribute('role', 'tablist');
      bar.innerHTML = '<button role="tab" data-tab="blue" aria-selected="true">💎 За активность</button><button role="tab" data-tab="pink" aria-selected="false">' + GEM + ' За подруг</button>';
      bar.onclick = function(e){ var b = e.target.closest('button'); if (b) show(b.getAttribute('data-tab')); };
      page = document.createElement('div'); page.className = 'wrap pk'; page.style.display = 'none'; page.addEventListener('click', click);
      page.addEventListener('toggle', function(e){ var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) open[k] = e.target.open; }, true);
      root.parentNode.insertBefore(bar, root); root.parentNode.insertBefore(page, root.nextSibling);
    }
    function draw(v){ if (!v || !v.ok) return; view = v; place(); if (page) page.innerHTML = html(v); }
    function ask(x){ return fetch(window.PINK_API + '?initData=' + encodeURIComponent(tg.initData) + (x || '')).then(function(r){ return r.json(); }); }
    function load(fresh){ if (fresh === true) { view = null; place(); } ask().then(draw).catch(function(){}); }
    function confirmBox(title, text, cb){
      var m = document.createElement('div'); m.className = 'modal pk';
      m.innerHTML = '<div class="box"><b>' + title + '</b><div class="desc">' + text + '</div><div class="btns"><button class="no">Отмена</button><button class="go" style="background:#db2777">Обменять</button></div></div>';
      document.body.appendChild(m); m.onclick = function(e){ if (e.target === m || e.target.className === 'no') m.remove(); if (e.target.className === 'go') { m.remove(); cb(); } };
    }
    function redeem(n){
      confirmBox('Обменять ' + n + ' ' + GEM + ' на ' + days(n) + '?', 'Откроется бот клуба. Нажми в нём «Запустить», и следующая оплата сдвинется на ' + days(n) + '. Отменить обмен нельзя.', function(){
        if (busy) return; busy = true;
        var nonce = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), tries = 0;
        // Связь оборвалась: повторяем то же нажатие, второй раз оно не спишет
        (function send(){ ask('&action=redeem&days=' + n + '&nonce=' + nonce).then(function(v){ busy = false; draw(v); var r = v.result || {};
          if (r.ok) { toast('Готово! Нажми «Запустить» в боте'); go(r.link); } else toast(WHY[r.reason] || 'Не получилось. Попробуй ещё раз'); })
          .catch(function(){ if (++tries < 3) return setTimeout(send, 1500); busy = false; toast('Нет связи. Проверь баланс и попробуй ещё раз'); load(); }); })();
      });
    }
    function click(e){
      var b = e.target.closest('button'); if (!b || b.disabled) return; var a = b.getAttribute('data-pk'), v = b.getAttribute('data-v');
      if (a === 'copy') copy(view.links[v]);
      if (a === 'redeem') redeem(Number(v));
      if (a === 'help') go(view.support);
      if (a === 'last') go(view.last.link);
    }
    window.PINK_RELOAD = load;
    load();
  } catch (e) {}
})();
