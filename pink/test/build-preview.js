// Собирает предпросмотр из НЕИЗМЕНЁННОГО index.html: node pink/test/build-preview.js <куда>
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
let h = rd('index.html');
const mock = `<script>
${rd('pink/Core.gs')}
(function(){
  var D=864e5, me='1', n=0, names=['Маша','Ира','Катя','Лена','Оля','Вика','Даша'], last=null, renew=null;
  var S; function reset(){ n=0; last=null; S=pinkEmpty_(); S.access.push({id:'77',until:Date.now()-20*D});
    S.members.push({id:'1',name:'Аня',code:'anya',status:'АКТИВНА',until:Date.now()+20*D,trial:'https://t.me/valutacontenta_bot?start=ref_TEST_t',club:'https://valuta-content.github.io/almazy/club.html?c=TEST'});
    PINK.PACKS.forEach(function(d){for(var i=0;i<20;i++)S.links.push({days:d,url:'https://t.me/valutacontenta_bot?start=TEST'+d+i,who:''});}); }
  reset();
  var blue={ok:true,first_name:'Аня',name:'Аня',balance:87,cancel_hours:24,support:'https://t.me/',
    earn:[{name:'ДЗ к уроку',amount:15,note:'за каждый урок, хэштег #дз_урокN'},{name:'Итоги недели',amount:10,note:'раз в неделю, #итоги'}],
    tasks:[{name:'Эфир',amount:10,period:'month',limit:1,used:0,open:false,code:true,available:false,done:false}],
    rewards:[{name:'Урок по ИИ',price:150,desc:'Доп. урок: как запускать рекламу с ИИ-агентом'},{name:'Личный разбор аккаунта',price:300,desc:'Разбор твоего аккаунта и рекомендации'}],
    history:[{date:'26.12.2026',ts:2,title:'Итоги недели',amount:10},{date:'21.12.2026',ts:1,title:'Рилс или пост во «Взаимном активе»',amount:2}],faq:[{q:'Когда приходят алмазы?',a:'Обычно в течение 5 минут.'}],rules:[]};
  var down=false;
  window.ALMAZY_API='blue'; window.PINK_API='pink';
  window.fetch=function(u){ var q=new URLSearchParams(u.split('?')[1]||''), v;
    if(u.indexOf('pink')===0){ if(down) return Promise.reject(new Error('down'));
      var r=q.get('action')==='redeem'?pinkRedeem_(S,me,q.get('days'),q.get('nonce'),Date.now()):null; if(r&&r.ok&&!r.repeat)S.members[0].until+=r.days*D; v=pinkView_(S,me,Date.now()); v.result=r; v.support='https://t.me/'; if(r)setTimeout(stat,0);
    } else v=blue; return Promise.resolve({json:function(){return Promise.resolve(JSON.parse(JSON.stringify(v)));}}); };
  function opened(u){ say(u.indexOf('share')>0?'Откроется выбор чата в Telegram, и ссылка уйдёт подруге.':'Откроется бот клуба, где нужно нажать «Запустить». Оплата сдвинулась.'); }
  window.Telegram={WebApp:{initData:'x',ready:function(){},expand:function(){},openTelegramLink:opened,openLink:opened,showConfirm:function(t,cb){cb(false);}}};
  function say(t){ document.getElementById('tsay').textContent=t; }
  function stat(){ var m=S.members[0],d=new Date(m.until); document.getElementById('tuntil').textContent=m.status==='НЕТ'?'подписки нет':d.toLocaleDateString('ru-RU'); }
  function order(o){ return Object.assign({uuid:'o'+Math.random(),status:'paid',type:'subscription_start',payment_system_type:'wayforpay',access_link:null},o); }
  var A={
    trial:function(){ last=order({price:4.99,offer_id:35699,source_link:{code:'ref_anya_t'},subscriber:{user_id:100+n,first_name:names[n++%7]}}); return pay(last); },
    month:function(){ last=order({price:34.99,offer_id:34544,source_link:{code:'ref_anya_m'},subscriber:{user_id:100+n,first_name:names[n++%7]}}); return pay(last); },
    renew:function(){ if(!last) return 'Сначала нажми «Подруга: пробная».'; return pay(order({price:34.99,offer_id:35699,type:'subscription_renew',source_link:{code:'ref_anya_t'},subscriber:last.subscriber})); },
    twice:function(){ if(!last) return 'Сначала нажми «Подруга: пробная».'; return pay(last); },
    old:function(){ return pay(order({price:4.99,offer_id:35699,source_link:{code:'ref_anya_t'},subscriber:{user_id:77,first_name:'Бывшая участница'}})); },
    refund:function(){ if(!last) return 'Сначала нажми «Подруга: пробная» или «Подруга: сразу в клуб».'; return pay(Object.assign({},last,{status:'refunded'})); },
    card:function(){ var m=S.members[0]; m.status=m.status==='ПРОСРОЧЕНА'?'АКТИВНА':'ПРОСРОЧЕНА'; return m.status==='АКТИВНА'?'Оплата прошла, обмен снова открыт.':'Карта Ани не прошла: обмен закрыт, алмазы целы. Нажми ещё раз, чтобы оплата прошла.'; },
    down:function(){ down=!down; return down?'Розовые «сломались»: розовая вкладка пропала, синие работают как раньше. Нажми ещё раз, чтобы починить.':'Розовые снова работают.'; },
    reset:function(){ reset(); down=false; return 'Начали сначала.'; } };
  function pay(o){ var r=pinkOrder_(S,o,Date.now()), nm=o.subscriber.first_name; 
    return ({'НАЧИСЛЕНО':nm+' оплатила. Аня получила +'+r.amount+'.','ПРОДЛЕНИЕ':nm+' осталась после пробной, списалось 34,99 €. Второго подарка нет.','УЖЕ ОБРАБОТАН':'Zenedu прислал ту же оплату второй раз. Ничего не добавилось.','ПОДАРОК ЗА НЕЁ УЖЕ БЫЛ':'За эту девочку подарок уже был. Второго нет.','СЕЙЧАС В КЛУБЕ':nm+' и так сейчас в клубе. Подарка нет.','ВОЗВРАТ ПРОБНОЙ, АЛМАЗЫ ОСТАЮТСЯ':nm+' ушла после пробной. Розовые у Ани остаются.','ЛИМИТ 5 ПОДРУГ':'Это уже шестая подруга. Подарка нет.','ВОЗВРАТ':nm+' вернула деньги. Алмазы сняты: '+r.taken+'.'})[r.result]||r.result; }
  document.addEventListener('DOMContentLoaded',function(){ stat(); document.getElementById('tpan').addEventListener('click',function(e){ var b=e.target.closest('[data-t]'); if(!b)return; say(A[b.dataset.t]()); stat(); window.PINK_RELOAD(b.dataset.t==='down'); }); });
})();
</script>`;
const panel = `<section id="tpan" class="card"><b>Тестовая версия. Это не настоящее приложение</b><div class="desc">Оплаты и девочки придуманные. Нажми, что случилось, и посмотри, что изменится у Ани.</div>
<div class="tb"><button data-t="trial">Подруга: пробная</button><button data-t="month">Подруга: сразу в клуб</button><button data-t="renew">Осталась после пробной</button><button data-t="old">Бывшая вернулась</button><button data-t="refund">Подруга ушла с возвратом</button><button data-t="twice">Оплата пришла дважды</button><button data-t="card">У Ани не прошла карта</button><button data-t="down">Сломать розовые</button><button data-t="reset">Начать сначала</button></div>
<div id="tsay" role="status">Начни с «Подруга: пробная».</div><div class="desc">Следующая оплата Ани: <b id="tuntil"></b></div></section>`;
const css = `<style>#tpan{max-width:460px;margin:0 auto 14px;border:2px dashed #db2777}.tb{display:flex;flex-wrap:wrap;gap:8px}.tb button{font:inherit;font-size:13px;font-weight:600;min-height:40px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--fg);padding:8px 11px;cursor:pointer}#tsay{font-weight:600;min-height:44px}</style>`;
h = h.replace(/<script src="https:\/\/telegram[^]*?<\/script>\s*<script src="config[^]*?<\/script>/, () => mock)
  .replace('<title>Мои алмазы</title>', '<title>Розовые алмазы: тестовая версия</title>\n<meta name="claude:search" content="Тестовый предпросмотр раздела «Розовые алмазы» в приложении клуба: личные ссылки для подруг, баланс и обмен на дни. Кнопки сверху разыгрывают придуманные оплаты, чтобы проверить начисления.">')
  .replace('</head>', css + '</head>').replace('<body>', () => '<body>\n' + panel)
  .replace('</body>', () => '<script>' + rd('pink/pink.js') + '</script>\n</body>');
fs.writeFileSync(process.argv[2], h);
