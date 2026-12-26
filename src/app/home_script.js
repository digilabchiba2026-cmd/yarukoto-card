{
const ICONS=['📒','📝','🎒','📚','✏️','🧹','👕','🪥','🛁','🍚','🧺','📨','⏰','🙋','👋','⭐','🏃','🎹'];
const STAMPS=['💮','👍','🌟','🎉','💯','😊','🌈','🙌'];
const WD=['にち','げつ','か','すい','もく','きん','ど'],WDK=['日','月','火','水','木','金','土'];
const pad=n=>String(n).padStart(2,'0');
const today=()=>LG.fmt(new Date());
const hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const app=$('app');
/* iPhoneアプリ版（Capacitor）のときだけ使う部分。Web版では APP=false */
const APP=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const PL=APP?(Capacitor.Plugins||{}):{};
const PUBLIC_URL='https://digilabchiba2026-cmd.github.io/yarukoto-card/';
const KEY='yarukoto.home.v1',DKEY='yarukoto.home.dev';
let STORE_OK=true;const mem={};
function ld(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):(mem[k]??d)}catch(e){STORE_OK=false;return mem[k]??d}}
function sv(k,v){mem[k]=v;const j=JSON.stringify(v);try{localStorage.setItem(k,j)}catch(e){STORE_OK=false}
  if(APP&&PL.Preferences)try{PL.Preferences.set({key:k,value:j}).catch(()=>{})}catch(e){}}

/* ---------- データ（このスマホの中だけに保存） ---------- */
function homeTemplates(){const T=(i,t,k)=>({icon:i,text:t,kana:k,where:'home'});return [
  {id:'h_am',name:'朝のしたく',cid:null,cls:null,days:[],tasks:[T('🪥','歯をみがく','はを みがく'),T('👕','着がえる','きがえる'),T('🍚','朝ごはんを食べる','あさごはんを たべる'),T('🎒','ランドセルを持つ','らんどせるを もつ')]},
  {id:'h_back',name:'帰ってから',cid:null,cls:null,days:[],tasks:[T('📨','お手紙を出す','おてがみを だす'),T('🧺','手をあらう','てを あらう'),T('📝','宿題をする','しゅくだいを する'),T('🎒','明日の準備をする','あしたの じゅんびを する')]},
  {id:'h_night',name:'寝る前',cid:null,cls:null,days:[],tasks:[T('🛁','おふろに入る','おふろに はいる'),T('🪥','歯をみがく','はを みがく'),T('⏰','目ざましをセットする','めざましを せっとする')]}]}
function fresh(){const S=LG.newState();S.v='home1';S.classes=[];S.templates=homeTemplates();S.pin='';return S}
let S=ld(KEY,null);if(!S||S.v!=='home1')S=fresh();
let V=S;
let D=Object.assign({child:null,place:'home',sound:true,kana:true,size:'m',hc:false,calm:false,speak:false},ld(DKEY,{}));
D.place='home';
const saveD=()=>sv(DKEY,D);
const save=()=>{sv(KEY,S)};
let R={r:'child',cid:null},parentOn=false,view='child',CD=today(),lastSig='',dragging=false,celebrateNow=false,armed=null,pick=ICONS[0],stamp=STAMPS[0],openPanel=null;
const ensured=new Set();
const kidOf=id=>S.children.find(c=>c.id===id);
const cid=()=>D.child;
const isT=()=>false;
const day=(c,d)=>(S.tasks[c]||{})[d]||[];
if(!kidOf(D.child)&&S.children.length)D.child=S.children[0].id;
R.cid=D.child;
function roleFor(op){
  if(isChildDev()||!parentOn)return {r:'child',cid:D.child};
  if(op.t==='cheer'||op.t==='resolveHelp')return {r:'family',cid:op.cid};
  return {r:'teacher',admin:true,classes:[]};
}
function doOp(op){
  op.id=uid();op.now=Date.now();op.today=today();
  const r=LG.applyOp(S,op,roleFor(op));
  if(r.err){toast(r.err);return false}
  markApplied(op.id);forward(op);
  LG.prune(S,today());save();syncSoon();return true;
}

/* ---------- 親機・子機の同期（中身は暗号化して中継役に預ける） ---------- */
const RELAY='@@RELAY@@';
const isChildDev=()=>S.mode==='child';
const HELPMSG=()=>isChildDev()?'おうちの ひとに しらせたよ':'おうちの ひとを よんでね';
const CHILD_FWD=['complete','undo','help','seen','ensure'];
const TPL_OPS=['tplSave','tplDays','tplDel'];
const b64u={
  enc(u8){u8=u8 instanceof Uint8Array?u8:new Uint8Array(u8);let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}};
const rid=()=>b64u.enc(crypto.getRandomValues(new Uint8Array(18)));
const keyCache={};
async function keyOf(k){return keyCache[k]??=await crypto.subtle.importKey('raw',b64u.dec(k),'AES-GCM',false,['encrypt','decrypt'])}
async function seal(k,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(k),new TextEncoder().encode(JSON.stringify(obj)));return b64u.enc(iv)+'.'+b64u.enc(ct)}
async function unseal(k,s){const[i,c]=s.split('.');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.dec(i)},await keyOf(k),b64u.dec(c));return JSON.parse(new TextDecoder().decode(pt))}
async function pinHash(pin){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('yarukoto:'+pin));return b64u.enc(h)}
async function relay(url,body){const r=await fetch(url,{method:'POST',body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw new Error(j.err||'relay');return j}
const appliedSet=()=>new Set(S.applied||[]);
function markApplied(id){S.applied=(S.applied||[]);S.applied.push(id);if(S.applied.length>3000)S.applied=S.applied.slice(-2000)}
/* 自分の操作を相手に回す */
function forward(op){
  const o=JSON.parse(JSON.stringify(op));
  if(isChildDev()){if(CHILD_FWD.includes(o.t)){S.outbox=S.outbox||[];S.outbox.push({ops:[o]})}return}
  const P=S.pair||{};S.out=S.out||{};
  const q=(cid,x)=>{if(P[cid]){(S.out[cid]=S.out[cid]||[]).push({ops:[x]})}};
  if(o.t==='delChild'){if(P[o.cid]){(S.out[o.cid]=S.out[o.cid]||[]).push({unpair:true});P[o.cid].gone=true}return}
  if(TPL_OPS.includes(o.t)){Object.keys(P).forEach(cid=>{const x=Object.assign({},o);if(o.t==='tplSave'&&o.tpl&&o.tpl.scope==='all')delete x.cid;else if(o.t==='tplSave'&&x.cid!==cid)return;q(cid,x)});return}
  if(o.cid)q(o.cid,o);
}
/* 相手の操作を取りこむ（子機から来た操作は、子どもができる操作だけ受け付ける） */
function applyRemote(ops,from,cid){
  const seen=appliedSet();let n=0;
  for(const op of ops||[]){if(!op||!op.id||seen.has(op.id))continue;
    const role=from==='c'?{r:'child',cid}:(op.t==='cheer'||op.t==='resolveHelp')?{r:'family',cid:(S.children[0]||{}).id}:{r:'teacher',admin:true,classes:[]};
    try{LG.applyOp(S,op,role)}catch(e){}markApplied(op.id);seen.add(op.id);n++}
  if(n)LG.prune(S,today());return n;
}
function buildSnap(cid,days){
  const k=kidOf(cid);if(!k)return null;const from=LG.shift(today(),-(days??7)),tasks={};
  Object.entries(S.tasks[cid]||{}).forEach(([d,l])=>{if(d>=from)tasks[d]=l});
  return {kid:{id:k.id,name:k.name,code:'',fpin:'',classes:[],flowers:k.flowers},tasks,templates:S.templates.filter(t=>LG.tplApplies(t,k)),
    cheers:S.cheers.filter(x=>x.cid===cid).slice((days??7)<7?-10:-30),help:S.help.filter(x=>x.cid===cid&&!x.done).concat(S.help.filter(x=>x.cid===cid&&x.done).slice(-5))};
}
function applySnap(sn,ack){
  const keep={mode:'child',link:S.link,pinH:S.pinH||'',outbox:S.outbox||[],sentLog:S.sentLog||[],lastIn:S.lastIn||0,applied:S.applied||[]};
  const N=fresh();N.children=[sn.kid];N.tasks={[sn.kid.id]:sn.tasks||{}};N.templates=sn.templates||[];N.cheers=sn.cheers||[];N.help=sn.help||[];
  S=Object.assign(N,keep);V=S;D.child=sn.kid.id;R.cid=D.child;saveD();
  const role={r:'child',cid:sn.kid.id};
  keep.sentLog.filter(x=>x.seq>ack).concat(keep.outbox).forEach(m=>(m.ops||[]).forEach(op=>{try{LG.applyOp(S,op,role)}catch(e){}}));
}
let syncing=false,syncAgain=false,syncErrAt=0,syncOkAt=0,syncTimer=null;
function syncSoon(ms){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,ms||1200)}
async function syncNow(){
  if(syncing){syncAgain=true;return}
  const hasLink=isChildDev()?!!S.link:Object.keys(S.pair||{}).length>0;if(!hasLink||!navigator.onLine)return;
  syncing=true;let changed=false;
  try{
    if(isChildDev()){const L=S.link;
      const g=await relay(L.r,{a:'get',box:L.p,since:S.lastIn||0});
      for(const m of g.msgs){let o=null;try{o=await unseal(L.k,m.data)}catch(e){}
        if(o){if(o.unpair)S.unpaired=true;else if(o.snap)applySnap(o.snap,o.ack||0);else applyRemote(o.ops,'p');changed=true}
        S.lastIn=m.seq;save()}
      S.outbox=S.outbox||[];
      while(S.outbox.length){const m=S.outbox[0];const data=await seal(L.k,{from:'c',ops:m.ops});if(data.length>44000){S.outbox.shift();save();continue}
        const r=await relay(L.r,{a:'put',box:L.c,data});
        S.sentLog=(S.sentLog||[]).concat({seq:r.seq,ops:m.ops}).slice(-300);S.outbox.shift();save()}
    }else{
      let anyErr=false;
      for(const cid of Object.keys(S.pair||{})){const P=S.pair[cid];
       try{
        if(!P.gone){const g=await relay(P.r,{a:'get',box:P.c,since:P.lastIn||0});
          for(const m of g.msgs){let o=null;try{o=await unseal(P.k,m.data)}catch(e){}
            if(o&&applyRemote(o.ops,'c',cid))changed=true;P.lastIn=m.seq;P.lastAt=Date.now();save()}}
        const q=(S.out||{})[cid]||[];
        while(q.length){const x=q[0];let body;
          if(x.snap){let days=7,data=null;
            while(days>=0){const sn=buildSnap(cid,days);if(!sn)break;data=await seal(P.k,{from:'p',snap:sn,ack:P.lastIn||0});if(data.length<=44000)break;data=null;days=days>3?3:days-1}
            if(!data){q.shift();save();continue}
            await relay(P.r,{a:'put',box:P.p,data});q.shift();save();continue}
          if(x.unpair)body={unpair:true};else body={from:'p',ops:x.ops};
          const data=await seal(P.k,body);if(data.length>44000){q.shift();save();continue}
          await relay(P.r,{a:'put',box:P.p,data});q.shift();save()}
        if(P.gone){delete S.pair[cid];if(S.out)delete S.out[cid];save()}
       }catch(e){anyErr=true}
      }
      if(anyErr)throw new Error('partial');
    }
    syncOkAt=Date.now();syncErrAt=0;
  }catch(e){syncErrAt=Date.now()}
  finally{syncing=false}
  if(changed)afterSync();
  if(syncAgain){syncAgain=false;syncSoon(300)}
}
function afterSync(){
  if(view==='parent'&&parentOn&&$('rows'))drawParent();
  else if(view==='child'){if(dragging||!$('modal').hidden)return;if(sigChild()!==lastSig)renderChild()}
}
async function makePair(cid){
  if(!RELAY||RELAY.startsWith('@@'))return null;
  const P={k:b64u.enc(crypto.getRandomValues(new Uint8Array(32))),p:'b'+rid(),c:'b'+rid(),r:RELAY,lastIn:0,at:Date.now()};
  S.pair=S.pair||{};S.pair[cid]=P;S.out=S.out||{};S.out[cid]=[{snap:true}];save();syncNow();
  return pairLink(cid);
}
function pairLink(cid){const P=(S.pair||{})[cid],k=kidOf(cid);if(!P||!k)return '';
  const info={v:1,r:P.r,k:P.k,p:P.p,c:P.c,id:cid,n:k.name,h:S.pinH||''};
  return (APP?PUBLIC_URL:location.origin+location.pathname)+'#pair='+b64u.enc(new TextEncoder().encode(JSON.stringify(info)))}
function readPairHash(){
  if(!location.hash.startsWith('#pair='))return null;
  try{const o=JSON.parse(new TextDecoder().decode(b64u.dec(location.hash.slice(6))));if(o&&o.v===1&&o.k&&o.p&&o.c&&o.r&&o.id)return o}catch(e){}
  return 'bad';
}

//@@SHARED@@

/* ---------- iPhoneアプリだけの機能（ふるえ・毎日のおしらせ・QR読み取り） ---------- */
if(APP&&PL.Haptics){const H=PL.Haptics,w=(name,h)=>{const f=snd[name];if(!f)return;snd[name]=function(){if(D.vib!==false)try{Promise.resolve(h()).catch(()=>{})}catch(e){}return f.apply(this,arguments)}};
  w('flick',()=>H.impact({style:'MEDIUM'}));w('all',()=>H.notification({type:'SUCCESS'}));w('undo',()=>H.impact({style:'LIGHT'}));w('bell',()=>H.notification({type:'WARNING'}))}
const NT_DEF={am:'07:00',pm:'16:30'};
function natSet(ch){if(!APP)return '';const N=D.nt||{};
  return `<div style="display:grid;gap:8px;border-top:2px dashed var(--line);padding-top:10px"><span style="font-weight:700">毎日のおしらせ（このiPhoneに通知します）</span>
   ${[['am','朝'],['pm','夕方']].map(([k,l])=>{const x=N[k]||{};return `<div class="bar" style="margin:0;align-items:center"><label class="ck"><input type="checkbox" id="n-${k}" ${x.on?'checked':''}>${l}にしらせる</label><label class="sr" for="n-${k}-t">${l}の時刻</label><input type="time" id="n-${k}-t" value="${esc(x.t||NT_DEF[k])}" style="font:inherit;padding:.3em;border:2px solid var(--line);border-radius:8px"></div>`}).join('')}
   ${ch('s-vib','さわったときに ふるえる',D.vib!==false)}</div>`}
async function natSchedule(ask){if(!APP||!PL.LocalNotifications)return;const LN=PL.LocalNotifications;
  try{await LN.cancel({notifications:[{id:101},{id:102}]})}catch(e){}
  const N=D.nt||{},list=[];
  [['am',101],['pm',102]].forEach(([k,id])=>{const x=N[k];if(x&&x.on){const t=/^\d\d:\d\d$/.test(x.t||'')?x.t:NT_DEF[k];const[h,m]=t.split(':').map(Number);
    list.push({id,title:'やることカード',body:'やることの じかんだよ。カードを ひらこう！',schedule:{on:{hour:h,minute:m},allowWhileIdle:true}})}});
  if(!list.length)return;
  try{let p=await LN.checkPermissions();if(p.display!=='granted'&&ask)p=await LN.requestPermissions();
    if(p.display!=='granted'){if(ask)toast('iPhoneの「設定」で、やることカードの通知をオンにしてください');return}
    await LN.schedule({notifications:list});if(ask)toast('おしらせを設定しました')}catch(e){if(ask)toast('おしらせを設定できませんでした')}}
function usePairText(t){const m=String(t||'').match(/#pair=[A-Za-z0-9_=-]+/);if(!m){toast('「つなぐリンク」ではないようです');return}
  location.hash=m[0];route()}
function scanPair(){const BS=PL.CapacitorBarcodeScanner;if(!BS){toast('この端末ではQRコードを読み取れません');return}
  BS.scanBarcode({hint:0,scanInstructions:'おうちの人のスマホのQRコードを写してください',scanButton:false,scanText:'',cameraDirection:1,scanOrientation:3})
   .then(r=>usePairText(r&&r.ScanResult))
   .catch(err=>{const m=String(err&&(err.code||err.message)||err);if(/cancel/i.test(m))return;toast(/denied|access|permission/i.test(m)?'カメラが使えません。iPhoneの「設定」でカメラを許可してください':'読み取れませんでした。もう一度ためしてください')})}

/* ---------- 最初の設定・子どもがいないとき ---------- */
function renderNoKid(){
  if(!S.children.length)return renderSetup();
  D.child=S.children[0].id;saveD();renderChild();
}
function renderSetup(){
  app.innerHTML=`<form class="gate" id="setupf" style="max-width:480px;text-align:start"><h2 style="margin:0">はじめに（おうちの方へ）</h2>
   <p style="margin:0">「やることカード」は、お子さんが やることを1つずつ確かめながら進めるためのアプリです。データはこのスマホの中に保存されます。子どものスマホとつなぐときは、中身を暗号化してやり取りします。</p>
   <label>お子さんの名前（ニックネームでもかまいません）<input id="su-name" maxlength="12" required autocomplete="off"></label>
   <label>おうちの方用の暗証番号（4けた）<input id="su-pin" inputmode="numeric" maxlength="8" required placeholder="例：2580" autocomplete="off"></label>
   <p class="note">暗証番号は、お子さんが「おうちの人」の画面を開けないようにするためのものです。お子さんには教えないでください。きょうだいは、あとから追加できます。</p>
   ${STORE_OK?'':'<p class="err">このブラウザでは保存ができない設定になっています。閉じると内容が消えます。</p>'}
   <button class="primary" type="submit">はじめる（おうちの人のスマホ）</button>
   ${APP?`<div class="note"><b>子どものiPhoneで使うとき</b><br>ここでは何も入力せず、下のボタンを押して、おうちの人のスマホに出ている「つなぐQRコード」を写してください。
     <div class="seg" style="margin-top:8px"><button type="button" class="primary" data-act="scanpair">QRコードを読み取る</button></div>
     <details style="margin-top:8px"><summary>リンクを貼り付けてつなぐ</summary><label class="sr" for="pairtxt">つなぐリンク</label><textarea id="pairtxt" rows="3" style="width:100%;font:inherit;font-size:.8rem;margin-top:6px;border:2px solid var(--line);border-radius:10px;padding:.4em;background:var(--panel);color:var(--ink)" placeholder="おうちの人から届いた「つなぐリンク」を貼り付けます"></textarea><button type="button" data-act="pastepair">つなぐ</button></details></div>`
   :`<div class="note"><b>子どものスマホで使うとき</b><br>ここでは何も入力せず、おうちの人のスマホで作った「つなぐリンク」をこのスマホで開くか、そのQRコードを読み取ってください。</div>`}</form>`;
}
/* ---------- 子機にするとき ---------- */
function renderPair(info){
  if(info==='bad'){app.innerHTML=`<div class="gate"><h2 style="margin:0">リンクが正しくありません</h2><p>おうちの人のスマホで、もう一度「つなぐリンク」を作ってください。</p><button type="button" class="primary" data-act="pairCancel">もどる</button></div>`;return}
  const has=S.children.length&&!isChildDev();
  app.innerHTML=`<div class="gate" style="text-align:start;max-width:480px"><h2 style="margin:0">このスマホを「${esc(info.n)}さん」用にしますか？</h2>
   <p style="margin:0">おうちの人のスマホとつながり、やることが自動で届きます。終わったことや「こまった」も、おうちの人のスマホに自動で伝わります。</p>
   ${has?'<p class="err">このスマホにある今の内容（おうちの人の画面のデータ）は消えます。おうちの人のスマホでは、この操作をしないでください。</p>':''}
   <button type="button" class="primary" data-act="pairOk">つなぐ</button><button type="button" data-act="pairCancel">やめる</button></div>`;
}
function renderChildGate(){
  app.innerHTML=`<form class="gate" id="cgate"><h2 style="margin:0">せってい（おうちの人）</h2><p style="margin:0">おうちの人の暗証番号を入力してください。</p>
  <label class="sr" for="cpin">暗証番号</label><input id="cpin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"><p class="err" id="cperr" role="alert"></p><button class="primary" type="submit">ひらく</button></form>`;
  $('cpin').focus();
}
function renderChildSettings(){
  const k=S.children[0]||{name:''};
  const st=syncErrAt?'今は つながっていません（電波を確認してください）':syncOkAt?`最後に確認：${hm(syncOkAt)}`:'確認中…';
  app.innerHTML=`<div class="con fam"><div class="chead"><h2>${esc(k.name)}さん用（子どものスマホ）</h2><p class="note" style="margin:0">やることの追加や変更は、おうちの人のスマホで行います。</p></div>
   <div class="bar"><button type="button" class="primary" data-act="lock">おわる（子どもの画面へ）</button><button type="button" data-act="syncNow">いますぐ確認する</button></div>
   <section class="box"><h3>おうちの人のスマホとのつながり</h3><p style="margin:0">${S.unpaired?'つながりが解除されました。おうちの人のスマホで、もう一度「つなぐリンク」を作ってください。':st}</p></section>
   <section class="box"><h3>このスマホの設定</h3><div class="set" id="set"></div></section>
   <details class="box"><summary>つながりを解除する</summary><p>このスマホの「やることカード」のデータを消して、最初の画面にもどします。</p><button type="button" class="del ${armed==='wipe'?'arm':''}" data-act="wipe">${armed==='wipe'?'本当に解除して消す':'解除して消す'}</button></details></div>`;
  const ch=(id,lab,on)=>`<label class="ck"><input type="checkbox" id="${id}" ${on?'checked':''}>${lab}</label>`;
  $('set').innerHTML=`${ch('s-sound','効果音を鳴らす',D.sound)}${ch('s-kana','ふりがな（よみがな）を表示',D.kana)}${ch('s-speak','カードやメッセージを自動で読み上げる',D.speak)}${ch('s-hc','白黒の高コントラスト表示',D.hc)}${ch('s-calm','動きを少なくする',D.calm)}
    <div><span style="font-weight:700">文字の大きさ</span><div class="seg">${[['m','ふつう'],['l','大きい'],['xl','とても大きい']].map(([v,t])=>`<button type="button" data-size="${v}" aria-pressed="${D.size===v}">${t}</button>`).join('')}</div></div>${natSet(ch)}`;
}

/* ---------- おうちの人の画面 ---------- */
function renderGate(){
  app.innerHTML=`<form class="gate" id="gate"><h2 style="margin:0">おうちの人の画面</h2><p style="margin:0">暗証番号を入力してください。</p>
  <label class="sr" for="pin">暗証番号</label><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"><p class="err" id="perr" role="alert"></p><button class="primary" type="submit">ひらく</button>
  <details style="text-align:start;margin-top:8px"><summary>暗証番号を忘れたとき</summary><p style="margin:8px 0">番号を知る方法はありません。これまでの内容をすべて消して、最初からやり直すことができます。</p><button type="button" class="del ${armed==='forget'?'arm':''}" data-act="forget" ${armed==='forget'?'':''}>${armed==='forget'?'本当に全部消して最初から':'全部消して最初からやり直す'}</button></details></form>`;
  const p=$('pin');if(p)p.focus();
}
const dLabel=()=>{const d=new Date(CD+'T12:00:00');return `${d.getMonth()+1}月${d.getDate()}日（${WDK[d.getDay()]}）${CD===today()?'・今日':''}`};
const dayNav=()=>`<div class="daynav" role="group" aria-label="日付をえらぶ"><button type="button" data-act="dprev">◀ 前の日</button><label class="sr" for="dsel">日付</label><input type="date" id="dsel" value="${CD}"><button type="button" data-act="dnext">次の日 ▶</button>${CD!==today()?'<button type="button" data-act="today">今日へ</button>':''}</div>`;
function renderParent(){
  if(!parentOn)return renderGate();
  const c=kidOf(D.child);if(!c)return renderSetup();
  if(CD>=today())ensureDay(c.id,CD);
  const kidTabs=S.children.length>1?`<div class="tabs" role="tablist" aria-label="お子さんをえらぶ">${S.children.map(k=>`<button type="button" role="tab" data-act="kid" data-cid="${esc(k.id)}" aria-selected="${k.id===c.id}">${esc(k.name)}</button>`).join('')}</div>`:'';
  app.innerHTML=`<div class="con fam"><div class="chead"><h2>${esc(c.name)}さんの やること</h2><p class="note" style="margin:0">おうちの人の画面です。子どものスマホとのやり取りは暗号化されています。</p></div>
   ${kidTabs}
   <div class="bar">${dayNav()}<button type="button" class="primary" data-act="lock">おわる（子どもの画面へ）</button></div>
   <div id="pairtop"></div><div id="alerts"></div><h3 class="subh">${dLabel()}</h3>
   <section class="box"><h3>進み具合</h3><div id="sum"></div>
     <h3 style="margin-top:16px">がんばりスタンプを送る</h3>
     <form id="cheerf" class="add"><div class="icons" id="stamps">${STAMPS.map(x=>`<button type="button" data-stamp="${x}" aria-pressed="${x===stamp}" aria-label="スタンプ ${x}">${x}</button>`).join('')}</div>
       <label>ひとこと（ひらがな推奨・40字まで）<input id="c-msg" maxlength="40" placeholder="例：きょうも さいごまで できたね！"></label>
       <button class="primary" type="submit">送る</button></form>
     <ul class="sent" id="sent"></ul></section>
   <section class="box"><h3>やることリスト</h3><ol class="rows" id="rows"></ol>
     <p class="note" style="margin-top:12px">↑↓で順番を変えられます。点線の枠が、いま子どもの画面に出ているものです。</p></section>
   <section class="box"><h3>やることを追加する</h3>
     <form class="add" id="add">
       <div><span style="font-weight:700;font-size:.9rem">絵（字を読まなくてもわかる目印）</span><div class="icons" id="icons">${ICONS.map(x=>`<button type="button" data-icon="${x}" aria-pressed="${x===pick}" aria-label="絵 ${x}">${x}</button>`).join('')}</div></div>
       <label>やること<input id="a-text" required maxlength="40" placeholder="例：明日の時間割をそろえる"></label>
       <details><summary>くわしく（よみがな・入れる位置）</summary>
       <label>よみがな（ふりがな表示・読み上げに使います）<input id="a-kana" maxlength="60" placeholder="例：あしたの じかんわりを そろえる"></label>
       <label>入れる位置<select id="a-pos"><option value="end">いちばん最後</option><option value="now">いまのものの前（割り込み）</option><option value="next">いまのものの次</option></select></label></details>
       <button class="primary" type="submit">追加する</button></form></section>
   <section class="box"><h3>よく使うセット</h3><ul class="tpl" id="tpls"></ul>
     <form id="tplf" class="add"><label>いまのリストを「セット」として保存<input id="t-name" maxlength="20" placeholder="例：土曜日の朝"></label>
       ${S.children.length>1?`<label>だれ用？<select id="t-for"><option value="child">${esc(c.name)}さん用</option><option value="all">きょうだい全員</option></select></label>`:''}
       <button type="submit">保存する</button></form>
     <p class="note" style="margin-top:12px">曜日ボタンをオンにすると、毎週その曜日にリストが空のとき自動で入ります。</p></section>
   <section class="box" id="pairbox"></section>
   <details class="box"><summary>この1週間と記録を見る</summary><h3>この1週間</h3><div class="week" id="week"></div><h3 style="margin-top:16px">記録</h3><ul class="log" id="log"></ul></details>
   <details class="box" ${openPanel==='kids'?'open':''}><summary>お子さんの追加・名前の変更</summary><div id="kids" style="margin-top:12px"></div>
     <form id="kidf" class="bar" style="margin:12px 0 0"><label>きょうだいを追加（名前）<input id="k-name" maxlength="12" required></label><button type="submit">追加</button></form></details>
   <details class="box" ${openPanel==='set'?'open':''}><summary>このスマホの設定・暗証番号</summary><div class="set" id="set" style="margin-top:12px"></div></details>
   <details class="box" ${openPanel==='bk'?'open':''}><summary>データの引っこし・バックアップ</summary><div id="bk" style="margin-top:12px"></div></details>
   <p class="note">ホーム画面に追加すると、アプリのように開けます。iPhone：共有ボタン →「ホーム画面に追加」。Android：右上のメニュー →「ホーム画面に追加」。</p></div>`;
  drawParent();
}
function drawParent(){
  const c=kidOf(D.child);if(!c||!$('rows'))return;
  const open=S.help.filter(h=>!h.done);
  $('alerts').innerHTML=open.length?`<section class="box alert" role="alert"><h3>🙋 こまっています</h3><ul>${open.map(h=>`<li><span>${esc((kidOf(h.cid)||{}).name||'')}：「${esc(h.text)}」（${hm(h.t)}）</span><button type="button" class="primary" data-act="resolve" data-hid="${esc(h.id)}" data-cid="${esc(h.cid)}">対応した</button></li>`).join('')}</ul></section>`:'';
  const l=day(c.id,CD),i=LG.curIdx(l),dn=l.filter(x=>x.done).length,n=c.flowers.length;
  $('sum').innerHTML=`<div class="sum"><span><b>${dn}</b> / ${l.length} 完了</span><span>${!l.length?'やることなし':i<0?'🌸 すべて完了':'いま：'+esc(l[i].icon)+' '+esc(l[i].text)}</span><span>花 ${n}こ・実 ${Math.floor(n/10)}こ（次の実まであと${10-n%10}）</span></div><div class="meter" aria-hidden="true"><i style="width:${l.length?dn/l.length*100:0}%"></i></div>`;
  $('sent').innerHTML=S.cheers.filter(x=>x.cid===c.id&&x.date===CD).map(x=>`<li>${esc(x.stamp)} ${esc(x.msg)}（${hm(x.t)}）${x.seen?'<b> ✓ 読んだ</b>':' 未読'}</li>`).join('');
  $('rows').innerHTML=l.length?l.map((t,k)=>`<li class="row ${t.done?'isdone':''} ${k===i?'isnow':''}" data-id="${esc(t.id)}">
    <span class="no">${k+1}</span><span class="emo" aria-hidden="true">${esc(t.icon)}</span>
    <div class="tx"><b>${esc(t.text)}</b>${t.kana?`<small>${esc(t.kana)}</small>`:''}<div class="tags">${t.done?`<span class="tag ok">✓ ${hm(t.doneAt)} 完了</span>`:k===i?'<span class="tag now">▶ いま表示中</span>':'<span class="tag">まだ</span>'}</div></div>
    <div class="ctl"><button type="button" data-act="row" data-a="up" aria-label="${k+1}番を上へ" ${k===0?'disabled':''}>↑</button><button type="button" data-act="row" data-a="down" aria-label="${k+1}番を下へ" ${k===l.length-1?'disabled':''}>↓</button><button type="button" data-act="row" data-a="tog">${t.done?'未完了に戻す':'完了にする'}</button><button type="button" data-act="row" data-a="del" class="del ${armed===t.id?'arm':''}">${armed===t.id?'本当に削除':'削除'}</button></div></li>`).join(''):'<li class="empty">この日のやることはまだありません。下から追加するか、「よく使うセット」から入れてください。</li>';
  $('tpls').innerHTML=S.templates.filter(t=>LG.tplApplies(t,c)).map(t=>`<li><div class="hd"><b>${esc(t.name)}</b><span class="tag">${t.cid?esc(c.name)+'さん用':'全員用'}</span></div>
    <span class="ic" aria-label="${t.tasks.length}件">${t.tasks.map(x=>esc(x.icon)).join(' ')}</span>
    <div class="days" role="group" aria-label="${esc(t.name)}を毎週自動で入れる曜日">${[1,2,3,4,5,6,0].map(w=>`<button type="button" data-act="tday" data-tid="${esc(t.id)}" data-d="${w}" aria-pressed="${t.days.includes(w)}">${WDK[w]}</button>`).join('')}</div>
    <div class="seg"><button type="button" class="primary" data-act="tapply" data-tid="${esc(t.id)}">この日に追加</button><button type="button" class="del ${armed===t.id?'arm':''}" data-act="tdel" data-tid="${esc(t.id)}">${armed===t.id?'本当に削除':'削除'}</button></div></li>`).join('')||'<li>まだありません</li>';
  let w='';for(let k=6;k>=0;k--){const ds=LG.shift(today(),-k),wl=day(c.id,ds),wd=wl.filter(x=>x.done).length,dd=new Date(ds+'T12:00:00'),f=c.flowers.includes(ds);
    w+=`<div class="wk"><span>${dd.getMonth()+1}/${dd.getDate()}（${WDK[dd.getDay()]}）</span><div class="meter"><i style="width:${wl.length?wd/wl.length*100:0}%"></i></div><span>${wd}/${wl.length}</span><span>${f?'🌸':''}</span></div>`}
  $('week').innerHTML=w;
  const lg=S.log.filter(x=>x.c===c.id).slice(0,50);
  $('log').innerHTML=lg.length?lg.map(x=>{const d=new Date(x.t);return`<li><time>${d.getMonth()+1}/${d.getDate()}<br>${hm(x.t)}</time><span>${esc(x.m).replace(/（学校・|（家庭・/g,'（').replace(/先生/g,'おうちの人')}</span></li>`}).join(''):'<li>まだ記録はありません</li>';
  $('kids').innerHTML=`<ul class="kids">${S.children.map(k=>`<li><form class="bar kname" data-cid="${esc(k.id)}" style="margin:0"><label>名前<input value="${esc(k.name)}" maxlength="12" required></label><button type="submit">変更</button>${S.children.length>1?`<button type="button" class="del ${armed===k.id?'arm':''}" data-act="kdel" data-cid="${esc(k.id)}">${armed===k.id?'本当に削除':'削除'}</button>`:''}</form></li>`).join('')}</ul>`;
  drawPair(c);
  const ch=(id,lab,on)=>`<label class="ck"><input type="checkbox" id="${id}" ${on?'checked':''}>${lab}</label>`;
  if(!$('set').children.length)$('set').innerHTML=`${ch('s-sound','効果音を鳴らす',D.sound)}${ch('s-kana','ふりがな（よみがな）を表示',D.kana)}${ch('s-speak','カードやメッセージを自動で読み上げる',D.speak)}${ch('s-hc','白黒の高コントラスト表示',D.hc)}${ch('s-calm','動きを少なくする',D.calm)}
    <div><span style="font-weight:700">文字の大きさ</span><div class="seg">${[['m','ふつう'],['l','大きい'],['xl','とても大きい']].map(([v,t])=>`<button type="button" data-size="${v}" aria-pressed="${D.size===v}">${t}</button>`).join('')}</div></div>${natSet(ch)}
    <form id="pinf" class="bar" style="margin:0"><label>暗証番号を変更<input id="s-pin" inputmode="numeric" maxlength="8" placeholder="新しい番号（4〜8けた）"></label><button type="submit">変更</button></form>`;
  if(!$('bk').children.length)$('bk').innerHTML=`<p style="margin:0 0 8px">機種変更のときや、もしものときのために、データを文字にして保存できます。</p>
    <div class="seg"><button type="button" data-act="export">バックアップの文字を作る</button></div>
    <label style="display:grid;gap:4px;margin-top:10px;font-weight:700">バックアップの文字<textarea id="bk-text" rows="4" style="font:inherit;font-size:.8rem;border:2px solid var(--line);border-radius:10px;padding:.5em;background:var(--panel);color:var(--ink)" placeholder="ここに「バックアップの文字」が出ます。新しいスマホでは、ここに貼り付けて「読み込む」を押します。"></textarea></label>
    <div class="seg" style="margin-top:8px"><button type="button" data-act="copybk">コピー</button><button type="button" data-act="import" class="${armed==='imp'?'del arm':''}">${armed==='imp'?'本当に読み込む（今のデータは消えます）':'読み込む'}</button></div>
    <div class="danger"><span>このスマホのデータを全部消す</span><div class="seg"><button type="button" class="del ${armed==='wipe'?'arm':''}" data-act="wipe">${armed==='wipe'?'本当に全部消す':'全部消す'}</button></div></div>`;
}
function drawPair(c){
  const P=(S.pair||{})[c.id],top=$('pairtop'),bot=$('pairbox');if(!bot)return;const on=P&&!P.gone;
  const el=on?bot:top;(on?top:bot).innerHTML='';(on?top:bot).hidden=true;el.hidden=false;if(!on)el.className='box';
  const ready=RELAY&&!RELAY.startsWith('@@');
  if(!P||P.gone){el.innerHTML=`<h3>${esc(c.name)}さんのスマホとつなぐ</h3>
    <p style="margin:0 0 8px">${esc(c.name)}さんのスマホ（またはタブレット）をつなぐと、ここで入れたやることが自動で届き、終わったことや「こまった」がこのスマホに自動で反映されます。</p>
    ${ready?`<button type="button" class="primary" data-act="mkpair" data-cid="${esc(c.id)}">つなぐリンクを作る</button>`:'<p class="note">中継の準備中のため、まだつなげません。</p>'}`;return}
  const link=pairLink(c.id),st=syncErrAt?'今は つながっていません（電波を確認してください）':P.lastAt?`最後に届いた記録：${new Date(P.lastAt).getMonth()+1}/${new Date(P.lastAt).getDate()} ${hm(P.lastAt)}`:'まだ記録は届いていません';
  let qr='';try{if(window.qrcode){const q=qrcode(0,'L');q.addData(link);q.make();qr=q.createSvgTag({cellSize:3,margin:2,scalable:true})}}catch(e){}
  el.innerHTML=`<h3>${esc(c.name)}さんのスマホ</h3><p style="margin:0 0 8px"><b>つないであります。</b> ${st}</p>
    <details ${openPanel==='pair'?'open':''}><summary>つなぐリンク・QRコードを表示</summary>
      <p style="margin:8px 0">${esc(c.name)}さんのスマホで、このQRコードを読み取るか、リンクを送って開いてください。</p>
      ${qr?`<div style="width:220px;max-width:100%;background:#fff;padding:6px;border-radius:8px" aria-label="つなぐためのQRコード" role="img">${qr}</div>`:''}
      <textarea readonly rows="3" style="width:100%;font:inherit;font-size:.75rem;margin-top:8px;border:2px solid var(--line);border-radius:10px;padding:.4em;background:var(--panel);color:var(--ink)" onfocus="this.select()">${esc(link)}</textarea>
      <div class="seg"><button type="button" data-act="copylink" data-text="${esc(link)}">リンクをコピー</button><button type="button" data-act="sharelink" data-text="${esc(link)}">LINEなどで送る</button></div>
      ${APP?`<p class="note">${esc(c.name)}さんもiPhoneアプリを使うときは、${esc(c.name)}さんのアプリの最初の画面で「QRコードを読み取る」を押して、このQRコードを写します。</p>`:''}
      <p class="note">このリンクには、${esc(c.name)}さんの記録を読むための鍵が入っています。家族以外には送らないでください。</p></details>
    <div class="seg" style="margin-top:10px"><button type="button" data-act="resnap" data-cid="${esc(c.id)}">子どものスマホの内容をそろえる</button><button type="button" class="${armed==='rp'+c.id?'del arm':''}" data-act="repair" data-cid="${esc(c.id)}">${armed==='rp'+c.id?'本当に作り直す':'リンクを作り直す'}</button><button type="button" class="del ${armed==='up'+c.id?'arm':''}" data-act="unpair" data-cid="${esc(c.id)}">${armed==='up'+c.id?'本当に解除':'つながりを解除'}</button></div>`;
}
function arm(id){if(armed===id)return true;armed=id;rerender();setTimeout(()=>{if(armed===id){armed=null;rerender()}},3000);return false}
function rerender(){if(view==='parent'&&isChildDev()){renderChildSettings();return}if(view==='parent'){const t=$('bk-text'),v=t?t.value:'',k=$('bk');if(k)k.innerHTML='';drawParent();if($('bk-text'))$('bk-text').value=v}}
const enc=s=>btoa(unescape(encodeURIComponent(s))),dec=s=>decodeURIComponent(escape(atob(s.trim())));

/* ---------- 操作 ---------- */
app.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const a=b.dataset.act,c=cid();
  if(b.dataset.icon){pick=b.dataset.icon;$('icons').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.icon===pick));return}
  if(b.dataset.stamp){stamp=b.dataset.stamp;$('stamps').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.stamp===stamp));return}
  if(b.dataset.size){D.size=b.dataset.size;saveD();applyD();$('set').querySelectorAll('[data-size]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.size===D.size));return}
  const td=today(),l=day(c,td),cur=l[LG.curIdx(l)];
  switch(a){
    case 'go':ac();cur&&fly($('card'),cur);break;
    case 'say':cur&&speak(cur.kana||cur.text);break;
    case 'help':if(cur&&doOp({t:'help',cid:c,date:td,tid:cur.id,place:'home'})){snd.bell();renderChild();speak(HELPMSG())}break;
    case 'skin':skinPick=true;renderChild();window.scrollTo(0,0);break;
    case 'skinback':skinPick=false;renderChild();break;
    case 'skinset':{const sk=SKINS.find(x=>x.id===b.dataset.skin);if(!sk)break;
      if(!skinOwned(sk)){toast('おうちの ひとに たのんでね');break}
      D.skins=D.skins||{};D.skins[c]=sk.id;saveD();skinPick=false;snd.flick();renderChild();toast(sk.name+'に きせかえたよ');break}
    case 'undo':{const last=l.filter(x=>x.done).sort((a,b)=>b.doneAt-a.doneAt)[0];if(last&&doOp({t:'undo',cid:c,date:td,tid:last.id,place:'home'})){snd.undo();renderChild();toast('ひとつ もどしたよ')}break}
    case 'pairOk':{const info=readPairHash();if(!info||info==='bad')return;const N=fresh();N.mode='child';N.link=info;N.pinH=info.h||'';N.children=[{id:info.id,name:info.n,code:'',fpin:'',classes:[],flowers:[]}];N.tasks={[info.id]:{}};
      S=N;V=S;save();D.child=info.id;R.cid=info.id;saveD();parentOn=false;view='child';history.replaceState(null,'',location.pathname);route();syncNow();toast('つながりました');break}
    case 'pairCancel':history.replaceState(null,'',location.pathname);route();break;
    case 'mkpair':{const id=b.dataset.cid;makePair(id).then(u=>{if(!u)return toast('中継の準備ができていません');openPanel='pair';drawParent()});break}
    case 'repair':{const id=b.dataset.cid;if(!arm('rp'+id))return;armed=null;makePair(id).then(()=>{drawParent();toast('新しいリンクを作りました。子どものスマホで開き直してください')});break}
    case 'resnap':{const id=b.dataset.cid;S.out=S.out||{};(S.out[id]=S.out[id]||[]).push({snap:true});save();syncNow().then(()=>{drawParent();toast('子どものスマホに今の内容を送りました')});break}
    case 'unpair':{const id=b.dataset.cid;if(!arm('up'+id))return;armed=null;S.out=S.out||{};(S.out[id]=S.out[id]||[]).push({unpair:true});S.pair[id].gone=true;save();syncNow().then(()=>drawParent());drawParent();break}
    case 'scanpair':scanPair();break;
    case 'pastepair':usePairText(($('pairtxt')||{}).value);break;
    case 'copylink':{const t=b.dataset.text;try{navigator.clipboard.writeText(t).then(()=>toast('コピーしました'),()=>toast('長押しで選んでコピーしてください'))}catch(err){}break}
    case 'sharelink':{const t=b.dataset.text;if(navigator.share)navigator.share({title:'やることカード',text:'このリンクを子どものスマホで開いてください',url:t}).catch(()=>{});else toast('共有ボタンが使えないので、コピーして送ってください');break}
    case 'syncNow':syncNow().then(()=>renderChildSettings());break;
    case 'mail':ac();openMail();break;
    case 'pick':D.child=b.dataset.cid;saveD();R.cid=D.child;renderChild();break;
    case 'kid':D.child=b.dataset.cid;saveD();R.cid=D.child;renderParent();break;
    case 'today':CD=today();renderParent();break;
    case 'dprev':CD=LG.shift(CD,-1);renderParent();break;
    case 'dnext':CD=LG.shift(CD,1);renderParent();break;
    case 'lock':parentOn=false;view='child';route();break;
    case 'resolve':doOp({t:'resolveHelp',hid:b.dataset.hid,cid:b.dataset.cid});drawParent();break;
    case 'row':{const id=b.closest('li').dataset.id,x=b.dataset.a;
      if(x==='del'&&!arm(id))return;armed=null;
      doOp(x==='up'||x==='down'?{t:'move',cid:c,date:CD,tid:id,dir:x==='up'?-1:1}:x==='tog'?{t:'toggle',cid:c,date:CD,tid:id,place:'home'}:{t:'del',cid:c,date:CD,tid:id});
      drawParent();const nb=document.querySelector(`li[data-id="${CSS.escape(id)}"] button[data-a="${x}"]`);nb&&!nb.disabled&&nb.focus();break}
    case 'tday':{const t=S.templates.find(x=>x.id===b.dataset.tid),w=+b.dataset.d;doOp({t:'tplDays',tplId:t.id,days:t.days.includes(w)?t.days.filter(x=>x!==w):t.days.concat(w)});drawParent();break}
    case 'tapply':if(doOp({t:'tplApply',cid:c,date:CD,tplId:b.dataset.tid})){drawParent();toast('追加しました')}break;
    case 'tdel':if(!arm(b.dataset.tid))return;armed=null;doOp({t:'tplDel',tplId:b.dataset.tid});drawParent();break;
    case 'kdel':{const id=b.dataset.cid;if(!arm(id))return;armed=null;openPanel='kids';doOp({t:'delChild',cid:id});if(!kidOf(D.child))D.child=S.children[0].id;saveD();renderParent();break}
    case 'export':$('bk-text').value=enc(JSON.stringify(S));$('bk-text').select();toast('バックアップの文字を作りました。コピーして、メモやメールに保存してください');break;
    case 'copybk':{const t=$('bk-text').value;if(!t)return toast('先に「バックアップの文字を作る」を押してください');try{navigator.clipboard.writeText(t).then(()=>toast('コピーしました'),()=>{$('bk-text').select();toast('文字を選んだので、長押しでコピーしてください')})}catch(err){$('bk-text').select()}break}
    case 'import':{let n;try{n=JSON.parse(dec($('bk-text').value));if(!n||n.v!=='home1'||!Array.isArray(n.children))throw 0}catch(err){return toast('バックアップの文字が正しくありません')}
      if(!arm('imp'))return;armed=null;S=n;V=S;save();D.child=S.children[0]&&S.children[0].id;saveD();openPanel='bk';toast('読み込みました');renderParent();break}
    case 'forget':if(armed!=='forget'){armed='forget';renderGate();app.querySelector('details').open=true;setTimeout(()=>{if(armed==='forget'){armed=null;if(view==='parent'&&!parentOn){renderGate()}}},4000);return}armed=null;S=fresh();V=S;save();D.child=null;saveD();parentOn=false;view='child';route();toast('最初からやり直します');break;
    case 'wipe':if(!arm('wipe'))return;armed=null;S=fresh();V=S;save();D.child=null;saveD();parentOn=false;view='child';route();break;
  }
});
app.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,c=cid();
  if(f.id==='setupf'){const name=$('su-name').value.trim(),pin=$('su-pin').value.trim();
    if(!/^\d{4,8}$/.test(pin))return toast('暗証番号は4〜8けたの数字にしてください');
    parentOn=true;if(doOp({t:'addChild',name})){S.pin=pin;pinHash(pin).then(h=>{S.pinH=h;save()});save();D.child=S.children[S.children.length-1].id;saveD();R.cid=D.child;view='parent';route();toast('はじめましょう！まず、やることを追加してください')}}
  else if(f.id==='gate'){if($('pin').value.trim()===S.pin){parentOn=true;CD=today();renderParent()}else{$('perr').textContent='番号がちがいます';$('pin').select()}}
  else if(f.id==='add'){const text=$('a-text').value.trim();if(!text)return;
    if(doOp({t:'add',cid:c,date:CD,pos:$('a-pos').value,task:{icon:pick,text,kana:$('a-kana').value.trim(),where:'home'}})){$('a-text').value='';$('a-kana').value='';drawParent();toast('追加しました')}}
  else if(f.id==='cheerf'){if(doOp({t:'cheer',cid:c,date:CD,stamp,msg:$('c-msg').value.trim()})){$('c-msg').value='';drawParent();toast('スタンプを送りました')}}
  else if(f.id==='tplf'){const v=$('t-for')?$('t-for').value:'child';if(doOp({t:'tplSave',cid:c,tpl:{name:$('t-name').value.trim(),tasks:day(c,CD),scope:v}})){$('t-name').value='';drawParent();toast('セットを保存しました')}}
  else if(f.id==='kidf'){const n=$('k-name').value.trim();if(doOp({t:'addChild',name:n})){openPanel='kids';renderParent();toast(`${n}さんを追加しました`)}}
  else if(f.classList.contains('kname')){const n=f.querySelector('input').value.trim();if(n&&doOp({t:'editChild',cid:f.dataset.cid,name:n})){openPanel='kids';renderParent();toast('名前を変更しました')}}
  else if(f.id==='pinf'){const v=$('s-pin').value.trim();if(!/^\d{4,8}$/.test(v))return toast('4〜8けたの数字にしてください');S.pin=v;pinHash(v).then(h=>{S.pinH=h;save()});save();$('s-pin').value='';toast('暗証番号を変更しました。つないでいる子どものスマホでは、前の番号のままです')}
  else if(f.id==='cgate'){pinHash($('cpin').value.trim()).then(h=>{if(S.pinH&&h===S.pinH){parentOn=true;renderChildSettings()}else{$('cperr').textContent='番号がちがいます';$('cpin').select()}})}
});
app.addEventListener('change',e=>{const t=e.target;
  if(t.id==='dsel'){CD=t.value||today();renderParent();return}
  if(t.id==='s-vib'){D.vib=t.checked;saveD();return}
  if(/^n-(am|pm)(-t)?$/.test(t.id)){const k=t.id.slice(2,4);D.nt=D.nt||{};const x=D.nt[k]=D.nt[k]||{t:NT_DEF[k]};
    if(t.type==='checkbox'){x.on=t.checked;const ti=$('n-'+k+'-t');if(ti&&ti.value)x.t=ti.value}else{x.t=t.value||NT_DEF[k]}saveD();natSchedule(t.type==='checkbox'?t.checked:!!x.on);return}
  if(t.id==='s-sound'){D.sound=t.checked;if(D.sound)snd.flick()}else if(t.id==='s-kana')D.kana=t.checked;else if(t.id==='s-speak')D.speak=t.checked;else if(t.id==='s-hc')D.hc=t.checked;else if(t.id==='s-calm')D.calm=t.checked;else return;
  saveD();applyD()});

/* ---------- 画面切りかえ ---------- */
const baseRenderChild=renderChild;
renderChild=function(){
  if(!S.children.length)return renderSetup();
  if(!kidOf(D.child)){D.child=S.children[0].id;saveD()}R.cid=D.child;
  baseRenderChild();
  if(S.children.length>1&&!$('modal').querySelector('.mbox:not([hidden])')){const k=app.querySelector('.kid');if(k)k.insertAdjacentHTML('afterbegin',`<div class="seg" role="group" aria-label="だれが つかう？">${S.children.map(x=>`<button type="button" data-act="pick" data-cid="${esc(x.id)}" ${x.id===D.child?'class="primary" aria-pressed="true"':'aria-pressed="false"'}>${esc(x.name)}</button>`).join('')}</div>`)}
};
function route(){
  $('nav-child').setAttribute('aria-current',view==='child'?'page':'false');$('nav-con').setAttribute('aria-current',view==='parent'?'page':'false');
  $('nav-con').textContent=isChildDev()?'せってい':'おうちの人';
  const ph=readPairHash();if(ph)return renderPair(ph);
  if(!S.children.length)return renderSetup();
  if(isChildDev())return view==='parent'?(parentOn?renderChildSettings():renderChildGate()):renderChild();
  view==='parent'?renderParent():renderChild()}
$('nav-child').onclick=()=>{view='child';parentOn=false;$('modal').hidden=true;route()};
$('nav-con').onclick=()=>{view='parent';CD=today();route()};
document.addEventListener('keydown',e=>{if(view==='child'&&e.key==='ArrowRight'&&!e.target.closest('input,select,textarea')&&$('modal').hidden){const g=app.querySelector('[data-act=go]');g&&g.click()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='child'&&S.children.length)renderChild()});
window.addEventListener('hashchange',route);
window.addEventListener('online',()=>syncSoon(300));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()});
let lastTouch=Date.now(),lastPoll=0;
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{lastTouch=Date.now()},{passive:true}));
/* 画面を使っている間（最後の操作から10分以内）は20秒おき、それ以外は4分おきに確認 */
setInterval(()=>{if(document.hidden)return;const busy=Date.now()-lastTouch<600000,gap=busy?20000:240000;if(Date.now()-lastPoll>=gap){lastPoll=Date.now();syncNow()}},5000);
applyD();route();syncNow();natSchedule(false);
}
