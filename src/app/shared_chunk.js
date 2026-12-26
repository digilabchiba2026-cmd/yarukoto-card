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
/* ---------- きせかえ（スキン）：アプリ版だけ ----------
   ・子どもが選び、その端末の中だけに保存（D.skins[子どもID]）。親子のやり取りには載せないので、Web版とも混ぜて使える
   ・将来の課金：free:false のスキンは D.owned に入っていないと鍵がかかる（購入はおうちの人の画面から） */
const SKINS=[
 {id:'mori',name:'もり',title:'せいちょうの木',u1:'花',u2:'実',msg:'せいちょうの木に 花が さいたよ。',big:'せいちょうの木に 実が なったよ！',say:'はなが さいたよ',sayBig:'きに みが なったよ',free:true},
 {id:'piyo',name:'ひよこ',title:'ひよこの ぴよ',u1:'ハート',u2:'メダル',msg:'ぴよが ハートを もらったよ。',big:'ぴよが メダルを もらったよ！',say:'ぴよが はーとを もらったよ',sayBig:'ぴよが めだるを もらったよ',free:true},
 {id:'umi',name:'うみ',title:'くじらの くうちゃん',u1:'おさかな',u2:'たから',msg:'おさかなの ともだちが ふえたよ。',big:'たからものを みつけたよ！',say:'おさかなの ともだちが ふえたよ',sayBig:'たからものを みつけたよ',free:true}];
let skinPick=false;
const skinOwned=sk=>sk.free||((D.owned||[]).indexOf(sk.id)>=0);
const SK=c=>{const id=((D.skins||{})[c||cid()])||'mori';const sk=SKINS.find(x=>x.id===id)||SKINS[0];return skinOwned(sk)?sk:SKINS[0]};
function applySkin(c){const sk=SK(c);if(sk.id==='mori')delete document.documentElement.dataset.skin;else document.documentElement.dataset.skin=sk.id}
const RING=[[150,40],[238,78],[270,160],[236,240],[64,240],[30,160],[62,78],[110,22],[190,22],[150,270]];
function medalRow(k,fresh,d){let o='';const m=Math.min(k,12);for(let i=0;i<m;i++){const x=150-(m-1)*12+i*24;o+=`<use href="#${d}" x="${x-11}" y="268" ${fresh&&i===m-1?'class="fl-new"':''}/>`}return o}
function piyo(n,fresh){
  const s=.62+.38*Math.min(n,20)/20,h=n%10,k=Math.floor(n/10),newBig=fresh&&n>0&&n%10===0;
  let hs='';for(let i=0;i<h;i++){const[x,y]=RING[i];hs+=`<use href="#ht" x="${x-12}" y="${y-12}" ${fresh&&i===h-1&&!newBig?'class="fl-new"':''}/>`}
  const egg=n<3,body=egg?`<ellipse cx="150" cy="170" rx="62" ry="78" fill="#fffaf0" stroke="#e7d9b8" stroke-width="3"/><ellipse cx="128" cy="140" rx="14" ry="22" fill="#fff" opacity=".8"/>${n>0?'<path d="M100 170 l14 -12 l12 12 l14 -14 l12 14 l14 -12 l12 12" stroke="#c9a56a" stroke-width="4" fill="none" stroke-linejoin="round"/>':''}${n>1?'<path d="M150 158 l-6 -16 l8 -8" stroke="#c9a56a" stroke-width="3" fill="none"/>':''}`
  :`<g transform="translate(150 175) scale(${s.toFixed(3)}) translate(-150 -175)">
     <path d="M126 232 l-8 18 M126 232 l0 20 M126 232 l8 18 M174 232 l-8 18 M174 232 l0 20 M174 232 l8 18" stroke="#f08a24" stroke-width="5" stroke-linecap="round"/>
     <ellipse cx="150" cy="185" rx="74" ry="62" fill="#ffd84d"/><ellipse cx="150" cy="200" rx="46" ry="34" fill="#ffe98a"/>
     <ellipse cx="86" cy="185" rx="20" ry="34" fill="#f7c52e" transform="rotate(20 86 185)"/><ellipse cx="214" cy="185" rx="20" ry="34" fill="#f7c52e" transform="rotate(-20 214 185)"/>
     <circle cx="150" cy="112" r="52" fill="#ffd84d"/><path d="M140 62 q4 -18 12 -4 q6 -16 10 2" fill="#ffd84d" stroke="#f0b800" stroke-width="3"/>
     <circle cx="130" cy="108" r="7" fill="#2a1d00"/><circle cx="170" cy="108" r="7" fill="#2a1d00"/><circle cx="132" cy="105" r="2.4" fill="#fff"/><circle cx="172" cy="105" r="2.4" fill="#fff"/>
     <circle cx="118" cy="126" r="9" fill="#ff9aa8" opacity=".7"/><circle cx="182" cy="126" r="9" fill="#ff9aa8" opacity=".7"/>
     <path d="M140 122 l10 12 l10 -12 z" fill="#f08a24"/>${n>=30?'<path d="M128 66 l8 -22 l14 14 l14 -14 l8 22 z" fill="#ffc83d" stroke="#b7791f" stroke-width="3"/>':''}</g>`;
  return `<svg viewBox="0 0 300 300" role="img" aria-label="ひよこの ぴよ。ハートが${h}こ、メダルが${k}こ">
  <defs><g id="ht"><path d="M12 21 C4 15 0 10 3 6 C6 1 11 2 12 6 C13 2 18 1 21 6 C24 10 20 15 12 21Z" fill="#ff6f91" stroke="#c2416a" stroke-width="1.2"/></g>
  <g id="md"><circle cx="11" cy="11" r="10" fill="#ffc83d" stroke="#b7791f" stroke-width="2"/><path d="M11 5 l2 4.5 l5 .5 l-4 3 l1.5 5 l-4.5 -2.8 l-4.5 2.8 l1.5 -5 l-4 -3 l5 -.5z" fill="#fff6c8"/></g></defs>
  <ellipse cx="150" cy="258" rx="110" ry="12" fill="#c9a56a" opacity=".35"/>${body}${hs}${medalRow(k,newBig,'md')}</svg>`;
}
function kujira(n,fresh){
  const s=.62+.38*Math.min(n,20)/20,h=n%10,k=Math.floor(n/10),newBig=fresh&&n>0&&n%10===0;
  let fs='';for(let i=0;i<h;i++){const[x,y]=RING[i];fs+=`<use href="#fi" x="${x-14}" y="${y-9}" ${fresh&&i===h-1&&!newBig?'class="fl-new"':''}/>`}
  return `<svg viewBox="0 0 300 300" role="img" aria-label="くじらの くうちゃん。おさかなが${h}ひき、たからが${k}こ">
  <defs><g id="fi"><path d="M4 9 q10 -10 20 0 q-10 10 -20 0z" fill="#ff9a3d"/><path d="M22 9 l6 -6 v12z" fill="#ff9a3d"/><circle cx="9" cy="8" r="1.6" fill="#1b2a21"/></g>
  <g id="tr"><path d="M11 1 l3 7 l7 .6 l-5.4 4.6 l1.7 7 l-6.3 -3.8 l-6.3 3.8 l1.7 -7 l-5.4 -4.6 l7 -.6z" fill="#ffe066" stroke="#c99a00" stroke-width="1.5"/></g></defs>
  <path d="M10 250 q35 -16 70 0 t70 0 t70 0 t70 0 v40 h-280z" fill="#9fd6f5" opacity=".55"/>
  <g transform="translate(150 170) scale(${s.toFixed(3)}) translate(-150 -170)">
   ${fresh?'<path d="M150 70 q-8 -30 -26 -36 M150 70 q0 -32 0 -44 M150 70 q8 -30 26 -36" stroke="#7cc4f2" stroke-width="6" fill="none" stroke-linecap="round"/>':''}
   <path d="M52 170 C52 110 110 80 160 84 C220 88 250 130 246 170 C242 210 200 232 150 232 C100 232 52 214 52 170Z" fill="#3b8fd6"/>
   <path d="M246 166 q24 -30 40 -24 q-10 22 -26 34 q16 12 26 34 q-16 6 -40 -24z" fill="#3b8fd6"/>
   <path d="M66 190 C90 226 200 230 236 190 C200 214 100 214 66 190Z" fill="#d9f0ff"/>
   <circle cx="104" cy="152" r="9" fill="#06202f"/><circle cx="107" cy="149" r="3" fill="#fff"/>
   <circle cx="92" cy="176" r="10" fill="#ff9aa8" opacity=".6"/><path d="M80 186 q16 10 32 0" stroke="#06202f" stroke-width="4" fill="none" stroke-linecap="round"/>
   <path d="M150 196 q10 24 34 22" stroke="#2a72b0" stroke-width="6" fill="none" stroke-linecap="round"/></g>
  ${fs}${medalRow(k,newBig,'tr')}</svg>`;
}
function grow(n,fresh,c){const sk=SK(c);return sk.id==='piyo'?piyo(n,fresh):sk.id==='umi'?kujira(n,fresh):tree(n,fresh)}
function skinPicker(){const c=cid(),cur=SK(c).id;
  return `<section class="skins" aria-labelledby="skh"><h2 id="skh">きせかえ</h2><p style="margin:0">すきな ものを えらんでね。</p>
   <div class="skgrid">${SKINS.map(sk=>{const own=skinOwned(sk);return `<button type="button" class="skb" data-act="skinset" data-skin="${sk.id}" aria-pressed="${cur===sk.id}" ${own?'':'aria-disabled="true"'}>
     <span class="skpv" data-pv="${sk.id}" aria-hidden="true">${sk.id==='piyo'?piyo(12,false):sk.id==='umi'?kujira(12,false):tree(12,false)}</span>
     <b>${esc(sk.name)}</b><small>${esc(sk.title)}</small>${own?'':'<small>🔒 おうちの ひとに たのんでね</small>'}</button>`}).join('')}</div>
   <button type="button" data-act="skinback">もどる</button></section>`}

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
  applySkin(c);const sk=SK(c);
  if(skinPick){app.innerHTML=`<div class="kid">${skinPicker()}</div>`;return}
  const rest=`つぎの ${sk.u2}まで あと ${10-n%10} こ`;
  if(!l.length)html+=`<div class="empty">きょうの やることは まだ ありません。<br>せんせいか おうちの ひとに きいてみよう。</div><div class="mini">${grow(n,false,c)}<div><b>${esc(sk.title)}</b><br>${sk.id==='mori'?`さいた 花：${n} こ`:`${esc(sk.u1)}：${n%10} こ`} ／ ${esc(sk.u2)}：${Math.floor(n/10)} こ<br>${tenDots(n)}<small>${rest}</small></div></div>`;
  else if(i<0){
    const fresh=celebrateNow,ms=fresh&&n%10===0;celebrateNow=false;
    const tc=V.cheers.filter(x=>x.cid===c&&x.date===td);
    html+=`<section class="cele" aria-live="polite"><h2>${ms?`${n}こめの ${esc(sk.u1)}！`:'ぜんぶ できたね！'}</h2>
     <p style="margin:0;font-weight:700">${esc(ms?sk.big:sk.msg)}</p>${grow(n,fresh,c)}
     <p class="cnt">${sk.id==='mori'?`さいた 花：${n} こ`:`${esc(sk.u1)}：${n%10} こ`} ／ ${esc(sk.u2)}：${Math.floor(n/10)} こ</p>${tenDots(n)}<p style="margin:0">${rest}</p>
     ${tc.length?`<div class="cheers">${tc.map(x=>`<div class="ch"><span class="st" aria-hidden="true">${esc(x.stamp)}</span><div><b>${esc(x.msg||'よく がんばったね')}</b><br><small>${esc(x.from)}より</small></div></div>`).join('')}</div>`:''}
     <div class="sub2"><button type="button" data-act="undo">↩ ひとつ もどす</button><button type="button" data-act="skin">🎨 きせかえ</button></div></section>`;
    if(fresh)setTimeout(()=>{ms?snd.fruit():snd.all();if(D.speak)speak(ms?sk.sayBig:'ぜんぶ できたね。'+sk.say)},50);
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
      <div class="sub2"><button type="button" data-act="undo" ${l.some(x=>x.done)?'':'disabled'}>↩ ひとつ もどす</button><button type="button" data-act="skin">🎨 きせかえ</button></div>
      <p class="next">${nx?`<span>つぎは：</span> ${esc(nx.icon)} ${esc(D.kana&&nx.kana?nx.kana:nx.text)}`:'<span>これで さいご！</span>'}</p>
      <div class="mini">${grow(n,false,c)}<div><b>${esc(sk.title)}</b><br>${sk.id==='mori'?`さいた 花：${n} こ`:`${esc(sk.u1)}：${n%10} こ`} ／ ${esc(sk.u2)}：${Math.floor(n/10)} こ<br>${tenDots(n)}<small>${rest}</small></div></div>`;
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

