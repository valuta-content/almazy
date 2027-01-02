/* 🩷 Раздел «Розовые алмазы». Живёт отдельно от синих: любая ошибка здесь прячет только этот раздел. */
(function(){
  try {
    var tg = window.Telegram && window.Telegram.WebApp, root = document.getElementById('root');
    if (!window.PINK_API || !tg || !tg.initData || !root) return;
    var view = null, busy = false, box = null, open = {};
    var css = document.createElement('style');
    css.textContent = '.pk h2{color:#db2777}.pk{--gem:#ec4899;--accent:#db2777}.pk .pnum{font-size:36px;font-weight:800;line-height:1;white-space:nowrap}' +
      '.pk .phead{display:flex;justify-content:space-between;align-items:center;gap:12px}' +
      '.pk .lnk{background:rgba(236,72,153,.09);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px}' +
      '.pk .lnk .top b{min-width:0}.pk .lnk .g{color:#db2777;font-weight:700;white-space:nowrap}' +
      '.pk .two{display:flex;gap:8px}.pk .two button{flex:1;margin:0;min-height:44px}.pk .ghost{background:transparent;color:var(--fg);border:1px solid #ec4899}' +
      '.pk .rbtn{background:#db2777}.pk .rbtn.ghost{background:transparent}.pk .rbtn[disabled]{background:var(--line)}' +
      '.pk .dots{display:flex;gap:6px}.pk .dots i{flex:1;height:6px;border-radius:3px;background:var(--line)}.pk .dots i.on{background:#ec4899}' +
      '.pk details>summary h2{font-size:13px}.pk details{border-top:1px solid var(--line);padding-top:10px}.pk details[open]>summary{margin-bottom:8px}.pk p{margin:0}';
    document.head.appendChild(css);

    function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
    function day(t){ var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); }
    function days(n){ var a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' день' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' дня' : ' дней'); }
    function toast(t){ var e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(function(){ e.remove(); }, 2600); }
    function go(url){ try { if (/^https:\/\/t\.me\//.test(url) && tg.openTelegramLink) return tg.openTelegramLink(url); } catch(e){} try { tg.openLink(url); } catch(e){ location.href = url; } }
    function copy(t){
      var old = function(){ var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch(e){} a.remove(); toast(ok ? 'Ссылка скопирована' : 'Не получилось скопировать. Нажми «Отправить»'); };
      try { navigator.clipboard.writeText(t).then(function(){ toast('Ссылка скопирована'); }, old); } catch(e){ old(); }
    }
    var WHY = { pastdue:'Оплата клуба не прошла. Обмен откроется, когда она пройдёт', charge_soon:'Оплата клуба меньше чем через сутки. Обменяй после неё', no_sub:'Обмен работает с активной подпиской',
      balance:'Не хватает розовых алмазов', no_links:'Обмен временно закрыт. Алмазы на месте, попробуй позже' };

    function link(kind, title, sub, plus, url){
      return '<div class="lnk"><div class="top"><b>' + title + '</b><span class="g">+' + plus + ' 🩷</span></div><div class="desc">' + sub + '</div>' +
        (url ? '<div class="two"><button class="rbtn" data-pk="share" data-v="' + kind + '">Отправить</button><button class="rbtn ghost" data-pk="copy" data-v="' + kind + '">Скопировать</button></div>' : '<div class="state wait">Ссылка появится скоро</div>') + '</div>';
    }
    function html(v){
      var dots = ''; for (var i = 0; i < v.max; i++) dots += '<i' + (i < v.friends ? ' class="on"' : '') + '></i>';
      var full = v.friends >= v.max;
      var packs = v.packs.filter(function(p){ return p.days <= v.balance; });
      var h = '<div class="phead"><div><h2>Розовые алмазы</h2><div class="desc">1 розовый = 1 день клуба</div></div><div class="pnum">' + v.balance + ' 🩷</div></div>' +
        '<div><div class="top" style="margin-bottom:6px"><span>Мои подруги</span><b>' + v.friends + ' из ' + v.max + '</b></div><div class="dots">' + dots + '</div></div>';
      if (full) h += '<div class="desc">Ты привела всех ' + v.max + ' подруг. Спасибо! 🤍</div>';
      else h += link('trial', 'Пробная неделя', 'Подруга попробует клуб 7 дней за 4,99 €', 5, v.links.trial) +
        link('club', 'Сразу в клуб', 'Если подруга уже готова на месяц или 3 месяца', 15, v.links.club);
      if (packs.length) {
        if (v.block) h += '<div class="state wait">' + WHY[v.block] + '</div>';
        else { h += '<div><b>Обменять на дни</b>' + (v.until ? '<div class="desc">Следующая оплата ' + day(v.until) + '. Она сдвинется на столько же дней.</div>' : '') + '</div><div class="two">';
          packs.forEach(function(p){ h += '<button class="rbtn" data-pk="redeem" data-v="' + p.days + '"' + (p.stock ? '' : ' disabled') + '>' + days(p.days) + '</button>'; }); h += '</div>'; }
      }
      if (v.last) h += '<div class="lnk"><div class="desc">Обменяла ' + days(v.last.days) + ', но не нажала «Запустить» в боте?</div><button class="rbtn ghost" data-pk="last" style="margin:0">Открыть бота ещё раз</button></div>';
      h += '<details class="fold" data-k="how"' + (open.how ? ' open' : '') + '><summary><h2>Как это работает</h2><span class="chev"></span></summary><ul>' +
        '<li>Отправь подруге свою ссылку. Она оплачивает по ней, и розовые приходят сами.</li><li>За одну подругу подарок один раз: 5 за пробную или 15, если она сразу вступила в клуб.</li>' +
        '<li>Подруга должна быть новой: раньше не была ни в клубе, ни на пробной.</li><li>Можно привести до 5 подруг за всё время в клубе.</li><li>Меняй сразу или копи. Обмен отменить нельзя.</li><li>Закончилась подписка: розовые сгорают.</li></ul></details>';
      if (v.history.length) { h += '<details class="fold" data-k="hist"' + (open.hist ? ' open' : '') + '><summary><h2>История <span class="cnt">· ' + v.history.length + '</span></h2><span class="chev"></span></summary>';
        v.history.forEach(function(x){ h += '<div class="row"><span class="t">' + esc(x.title) + '<br><span class="desc">' + day(x.date) + '</span></span><span class="v ' + (x.amount < 0 ? 'm' : 'p') + '">' + (x.amount < 0 ? '−' : '+') + Math.abs(x.amount) + '</span></div>'; }); h += '</details>'; }
      return h;
    }
    function place(){
      if (!view || !view.show) { if (box) box.remove(); return; }
      if (!box) { box = document.createElement('div'); box.className = 'card pk'; box.addEventListener('click', click);
        box.addEventListener('toggle', function(e){ var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) open[k] = e.target.open; }, true); }
      var hero = root.querySelector('.hero');
      if (hero && hero.nextSibling !== box) hero.parentNode.insertBefore(box, hero.nextSibling);
    }
    function draw(v){ if (!v || !v.ok) return; view = v; place(); if (box && v.show) box.innerHTML = html(v); }
    function ask(x){ return fetch(window.PINK_API + '?initData=' + encodeURIComponent(tg.initData) + (x || '')).then(function(r){ return r.json(); }); }
    function load(fresh){ if (fresh === true) { view = null; place(); } ask().then(draw).catch(function(){}); }
    function confirmBox(title, text, cb){
      var m = document.createElement('div'); m.className = 'modal pk';
      m.innerHTML = '<div class="box"><b>' + title + '</b><div class="desc">' + text + '</div><div class="btns"><button class="no">Отмена</button><button class="go" style="background:#db2777">Обменять</button></div></div>';
      document.body.appendChild(m); m.onclick = function(e){ if (e.target === m || e.target.className === 'no') m.remove(); if (e.target.className === 'go') { m.remove(); cb(); } };
    }
    function redeem(n){
      confirmBox('Обменять ' + n + ' 🩷 на ' + days(n) + '?', 'Откроется бот клуба. Нажми в нём «Запустить», и следующая оплата сдвинется на ' + days(n) + '. Отменить обмен нельзя.', function(){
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
      e.stopPropagation();
      if (a === 'copy') copy(view.links[v]);
      if (a === 'share') go('https://t.me/share/url?url=' + encodeURIComponent(view.links[v]) + '&text=' + encodeURIComponent(v === 'trial' ? 'Я сейчас в клубе «Валюта контента». Попробуй неделю за 4,99 € 🤍' : 'Я сейчас в клубе «Валюта контента». Присоединяйся 🤍'));
      if (a === 'redeem') redeem(Number(v));
      if (a === 'last') go(view.last.link);
    }
    new MutationObserver(function(){ try { place(); } catch(e){} }).observe(root, { childList: true });
    window.PINK_RELOAD = load;
    load();
  } catch (e) {}
})();
