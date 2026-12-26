/* ---------- 表示設定・音 ---------- */
function applyD(){const r=document.documentElement;r.dataset.size=D.size;r.dataset.hc=D.hc?'on':'off';r.dataset.calm=D.calm?'on':'off'}
const calm=()=>D.calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
let tmr;function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(tmr);tmr=setTimeout(()=>e.classList.remove('on'),2600)}
let AC=null;
function ac(){try{AC??=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){AC=null}return AC}
function tone(f,st,dur,type,vol){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+st;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.05)}
const snd={
 flick(){if(D.sound){[1046.5,1318.5,1568,2093].forEach((f,i)=>tone(f,i*.07,.35,'triangle',.22));tone(3136,.32,.3,'sine',.07)}},
 all(){if(D.sound){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,i*.14,.28,'square',.07));[523.25,659.25,783.99,1046.5,1318.5].forEach(f=>tone(f,.62,1.4,'triangle',.1))}},
 fruit(){if(D.sound){this.all();[1568,1760,2093,2637].forEach((f,i)=>tone(f,1.9+i*.1,.5,'triangle',.12))}},
 undo(){if(D.sound){tone(660,0,.15,'sine',.12);tone(520,.1,.2,'sine',.1)}},
 bell(){if(D.sound){tone(880,0,.6,'sine',.15);tone(1174.7,.18,.8,'sine',.12)}}};
function speak(txt){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='ja-JP';u.rate=.9;speechSynthesis.speak(u)}catch(e){toast('この端末では読み上げが使えません')}}

/* ---------- せいちょうの木（花と実） ---------- */
const FP0=Array.from({length:40},(_,i)=>{const r=Math.sqrt((i+.5)/40)*.88,a=i*2.39996;return[150+r*104*Math.cos(a),114+r*80*Math.sin(a)]});
const FP=FP0.map((_,i)=>FP0[(i*17+29)%40]);
const FRP=[[70,150],[230,150],[110,48],[196,52],[150,182],[58,108],[244,106],[150,26],[92,182],[210,182],[34,140],[266,138]];
const FC=['#ff7aa8','#ffc83d','#ff9a3d','#f06292','#fff3a0','#c792ea'];
function tree(n,fresh){
  const s=.62+.38*Math.min(n,20)/20,shown=Math.min(n,40),fr=Math.min(Math.floor(n/10),FRP.length),newFruit=fresh&&n>0&&n%10===0;
  let fl='';for(let i=0;i<shown;i++){const[x,y]=FP[i];fl+=`<use href="#fl" x="${(x-15).toFixed(1)}" y="${(y-15).toFixed(1)}" fill="${FC[i%FC.length]}" ${fresh&&i===shown-1&&!newFruit?'class="fl-new"':''}/>`}
  let fu='';for(let i=0;i<fr;i++){const[x,y]=FRP[i];fu+=`<use href="#fr" x="${x-16}" y="${y-16}" ${newFruit&&i===fr-1?'class="fl-new"':''}/>`}
  return `<svg viewBox="0 0 300 300" role="img" aria-label="せいちょうの木。花が${n}こ、実が${Math.floor(n/10)}こ">
  <defs><g id="fl"><g transform="translate(15 15) scale(1.3)">${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-6.5" rx="5" ry="7" transform="rotate(${a})" stroke="#0003" stroke-width=".6"/>`).join('')}<circle r="4" fill="#f5a400" stroke="#0003" stroke-width=".6"/></g></g>
  <g id="fr"><circle cx="16" cy="18" r="13" fill="#e23b3b" stroke="#9e1c1c" stroke-width="1.5"/><circle cx="11" cy="13" r="4" fill="#fff" opacity=".55"/><path d="M16 6 q2-6 8-6 q-2 6-8 6" fill="#3f9a5a"/><path d="M16 5v4" stroke="#6b4423" stroke-width="2"/></g>
  <radialGradient id="cn" cx=".38" cy=".3"><stop offset="0" stop-color="#7fd39f"/><stop offset="1" stop-color="#2f7d4f"/></radialGradient></defs>
  <ellipse cx="150" cy="282" rx="120" ry="14" fill="#8ab872" opacity=".55"/>
  <path d="M138 284 C142 240 140 220 128 196 L146 200 L150 176 L158 200 L174 192 C160 222 158 244 164 284Z" fill="#8a5a36"/>
  <path d="M150 284 C152 250 151 226 152 200" stroke="#a8754c" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g transform="translate(150 200) scale(${s.toFixed(3)}) translate(-150 -200)">
   <circle cx="98" cy="128" r="58" fill="url(#cn)"/><circle cx="204" cy="126" r="58" fill="url(#cn)"/><circle cx="150" cy="92" r="72" fill="url(#cn)"/><circle cx="150" cy="148" r="56" fill="url(#cn)"/>
   <path d="M108 70 q30 -26 70 -10" stroke="#ffffff55" stroke-width="7" fill="none" stroke-linecap="round"/>
   ${fl}${fu}
  </g></svg>`;
}
const tenDots=n=>`<span class="ten" aria-hidden="true">${Array.from({length:10},(_,i)=>`<i class="${i<n%10?'on':''}"></i>`).join('')}</span>`;

/* ---------- こども画面 ---------- */
function sigChild(){const c=cid(),k=kidOf(c);if(!k)return'';return JSON.stringify([day(c,today()),k.flowers.length,V.cheers.filter(x=>x.cid===c).map(x=>x.id+x.seen),V.help.filter(h=>h.cid===c).map(h=>h.id+h.done)])}
function ensureDay(c,d){const k=c+'|'+d;if(ensured.has(k)||(V.tasks[c]&&V.tasks[c][d])||d<today())return;ensured.add(k);doOp({t:'ensure',cid:c,date:d})}
function renderNoKid(){
  if(isT()){app.innerHTML=`<div class="empty">児童がまだ登録されていません。<br>「先生・保護者」画面の「児童の管理」から追加してください。</div>`;return}
  app.innerHTML=`<form class="gate" id="codef"><h2 style="margin:0">この たんまつは まだ とうろく されていません</h2>
   <p style="margin:0">せんせいから もらった URL を ひらくか、<br>とうろくコード（6もじ）を いれてね。</p>
   <label class="sr" for="code">とうろくコード</label><input id="code" autocomplete="off" maxlength="8" autocapitalize="characters">
   <p class="err" id="cerr" role="alert"></p><button class="primary" type="submit">とうろく する</button></form>`;
}
function renderChild(){
  if(!V||R.r==='none'||!kidOf(cid()))return renderNoKid();
  const c=cid(),k=kidOf(c),td=today();ensureDay(c,td);
  const l=day(c,td),i=LG.curIdx(l),n=k.flowers.length,d=new Date();
  lastSig=sigChild();
  const unseen=V.cheers.filter(x=>x.cid===c&&!x.seen);
  let html=`<div><p class="date">${d.getMonth()+1}がつ ${d.getDate()}にち（${WD[d.getDay()]}）</p><h2>${esc(k.name)}さんの きょうの やること</h2></div>`;
  if(unseen.length)html+=`<button class="mail" type="button" data-act="mail">📬 メッセージが ${unseen.length}こ とどいたよ！</button>`;
  if(l.length)html+=`<ol class="dots" aria-label="すすみぐあい ${l.filter(x=>x.done).length} / ${l.length}">${l.map((t,j)=>`<li class="${t.done?'on':''} ${j===i?'now':''}" aria-label="${j+1}ばんめ ${t.done?'おわり':j===i?'いま':'まだ'}">${t.done?'✓':j+1}</li>`).join('')}</ol>`;
  const rest=`つぎの 実まで あと ${10-n%10} こ`;
  if(!l.length)html+=`<div class="empty">きょうの やることは まだ ありません。<br>せんせいか おうちの ひとに きいてみよう。</div><div class="mini">${tree(n,false)}<div><b>せいちょうの木</b><br>さいた 花：${n} こ ／ 実：${Math.floor(n/10)} こ<br>${tenDots(n)}<small>${rest}</small></div></div>`;
  else if(i<0){
    const fresh=celebrateNow,ms=fresh&&n%10===0;celebrateNow=false;
    const tc=V.cheers.filter(x=>x.cid===c&&x.date===td);
    html+=`<section class="cele" aria-live="polite"><h2>${ms?`${n}こめの 花！`:'ぜんぶ できたね！'}</h2>
     <p style="margin:0;font-weight:700">${ms?'せいちょうの木に 実が なったよ！':'せいちょうの木に 花が さいたよ。'}</p>${tree(n,fresh)}
     <p class="cnt">さいた 花：${n} こ ／ 実：${Math.floor(n/10)} こ</p>${tenDots(n)}<p style="margin:0">${rest}</p>
     ${tc.length?`<div class="cheers">${tc.map(x=>`<div class="ch"><span class="st" aria-hidden="true">${esc(x.stamp)}</span><div><b>${esc(x.msg||'よく がんばったね')}</b><br><small>${esc(x.from)}より</small></div></div>`).join('')}</div>`:''}
     <button type="button" data-act="undo">↩ ひとつ もどす</button></section>`;
    if(fresh)setTimeout(()=>{ms?snd.fruit():snd.all();if(D.speak)speak(ms?'じゅっこめの はな。きに みが なったよ':'ぜんぶ できたね。はなが さいたよ')},50);
  } else {
    const t=l[i],nx=l[i+1];
    const hp=V.help.filter(h=>h.cid===c&&h.tid===t.id).slice(-1)[0];
    const wait=hp&&!hp.done,okh=hp&&hp.done&&Date.now()-hp.dt<20*60000;
    html+=`<section class="stage" aria-label="いまの やること">${nx?'<div class="peek" aria-hidden="true"></div>':''}
      <article class="card" id="card" aria-live="polite" aria-atomic="true">
        <div class="ok-stamp" id="stamp" aria-hidden="true">できた！</div>
        ${t.where?`<span class="where">${t.where==='home'?'🏠 おうちで':'🏫 がっこうで'}</span>`:''}
        <div class="emo" aria-hidden="true">${esc(t.icon)}</div>
        ${D.kana&&t.kana?`<p class="kana">${esc(t.kana)}</p>`:''}
        <p class="ttext">${esc(t.text)}</p>
        <p class="hint"><span>おわったら みぎへ</span><span class="arr" aria-hidden="true">➜</span><span>スワイプ</span></p>
      </article></section>
      ${wait?'<p class="hstat wait" role="status">🙋 しらせたよ。すこし まっててね</p>':okh?`<p class="hstat ok" role="status">✅ ${esc(hp.by)}が きづいたよ</p>`:''}
      <div class="acts"><button type="button" data-act="say">🔊 よむ</button><button class="go" type="button" data-act="go">できた！</button><button class="helpb" type="button" data-act="help" ${wait?'disabled':''}>🙋 こまった</button></div>
      <div class="sub2"><button type="button" data-act="undo" ${l.some(x=>x.done)?'':'disabled'}>↩ ひとつ もどす</button></div>
      <p class="next">${nx?`<span>つぎは：</span> ${esc(nx.icon)} ${esc(D.kana&&nx.kana?nx.kana:nx.text)}`:'<span>これで さいご！</span>'}</p>
      <div class="mini">${tree(n,false)}<div><b>せいちょうの木</b><br>さいた 花：${n} こ ／ 実：${Math.floor(n/10)} こ<br>${tenDots(n)}<small>${rest}</small></div></div>`;
  }
  app.innerHTML=`<div class="kid">${html}</div>`;
  const card=$('card');if(card)bindCard(card,l[i]);
  if(i>=0&&D.speak&&!unseen.length)speak(l[i].kana||l[i].text);
}
function bindCard(card,t){
  let sx=0,dx=0,t0=0;const st=$('stamp');
  card.addEventListener('pointerdown',e=>{dragging=true;sx=e.clientX;dx=0;t0=performance.now();card.setPointerCapture(e.pointerId);card.style.transition='none';ac()});
  card.addEventListener('pointermove',e=>{if(!dragging)return;dx=Math.max(-40,e.clientX-sx);card.style.transform=`translateX(${dx}px) rotate(${dx/28}deg)`;st.style.opacity=Math.min(1,Math.max(0,dx/120))});
  const end=()=>{if(!dragging)return;dragging=false;const v=dx/Math.max(1,performance.now()-t0);
    if(dx>110||(dx>45&&v>.6))fly(card,t);else{card.style.transition='transform .25s';card.style.transform='';st.style.opacity=0}};
  card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
}
function fly(card,t){
  if(card&&!calm()){dragging=true;$('stamp').style.opacity=1;card.style.transition='transform .32s ease-in,opacity .32s';card.style.transform='translateX(115vw) rotate(24deg)';card.style.opacity='.3';setTimeout(()=>{dragging=false;complete(t)},300)}
  else complete(t);
}
function complete(t){
  const c=cid(),before=kidOf(c).flowers.length;
  if(!doOp({t:'complete',cid:c,date:today(),tid:t.id,place:D.place}))return renderChild();
  if(kidOf(c).flowers.length>before)celebrateNow=true;else snd.flick();
  renderChild();
}
function openMail(){
  const c=cid(),m=V.cheers.filter(x=>x.cid===c&&!x.seen)[0],box=$('modal');
  if(!m){box.hidden=true;return renderChild()}
  box.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mmsg"><div class="big" aria-hidden="true">${esc(m.stamp)}</div><p id="mmsg">${esc(m.msg||'よく がんばったね！')}</p><span class="from">${esc(m.from)}より</span>
   <div class="row2"><button type="button" data-m="say">🔊 よむ</button><button type="button" class="primary" data-m="ok" data-id="${esc(m.id)}">よんだよ</button></div></div>`;
  box.hidden=false;box.querySelector('[data-m=ok]').focus();snd.bell();
  if(D.speak)speak(`${m.from}より。${m.msg||'よく がんばったね'}`);
}
$('modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const c=cid(),m=V.cheers.find(x=>x.cid===c&&!x.seen);
  if(b.dataset.m==='say'&&m)speak(`${m.from}より。${m.msg||'よく がんばったね'}`);
  if(b.dataset.m==='ok'){doOp({t:'seen',cid:c,ids:[b.dataset.id]});openMail()}});
$('modal').addEventListener('keydown',e=>{if(e.key==='Escape'){$('modal').hidden=true;renderChild()}});

