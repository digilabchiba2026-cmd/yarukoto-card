"""やることカードのビルド
  python3 tools/build.py web   … src/web から index.html（Web版・学校配布版。仕様は固定）
  python3 tools/build.py app   … src/app から ios-app/www/index.html（iPhoneアプリ版）
  中継先を変えるときは 3つ目に URL を渡す（テスト用）
"""
import sys,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args=[a for a in sys.argv[1:] if not a.startswith('--')]
if not args or args[0] not in ('web','app'): sys.exit('使い方: python3 tools/build.py web|app [中継URL]')
APP=args[0]=='app'
SRC=os.path.join(ROOT,'src','app' if APP else 'web')
RELAY_DEFAULT='https://script.google.com/macros/s/AKfycbwOLx_oy4ezmXLQPCaQHh_0_P-onYDtsCmeCnwsROF_h43aA7F1BCN6aBPhYqlDHqZm/exec'
relay=args[1] if len(args)>1 else RELAY_DEFAULT
P=lambda f:os.path.join(SRC,f)
style=open(P('home_style.css.html')).read()
logic=open(P('logic.js')).read()
chunk=open(P('shared_chunk.js')).read()
a=chunk.index('function renderNoKid(){'); b=chunk.index('function renderChild(){'); chunk=chunk[:a]+chunk[b:]
for x,y in [('しらせたよ。すこし まっててね',"'+HELPMSG()+'"),("${esc(hp.by)}が きづいたよ","おうちの ひとが きづいたよ")]:
    assert x in chunk; chunk=chunk.replace(x,y)
script=open(P('home_script.js')).read().replace('//@@SHARED@@',chunk).replace("const RELAY='@@RELAY@@';","const RELAY='"+relay+"';")
head='''<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#2f7d4f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="やることカード">
<title>やることカード（家庭用）</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="description" content="お子さんの「やること」を1枚ずつカードで見せるアプリ。">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=BIZ+UDPGothic:wght@400;700&display=swap" rel="stylesheet">
'''
body='''</head>
<body>
<header>
  <h1>やることカード<br><span>おうちで使う版</span></h1>
  <nav aria-label="画面の切りかえ">
    <button type="button" id="nav-child">こども</button>
    <button type="button" id="nav-con">おうちの人</button>
  </nav>
</header>
<main id="app"><p class="loading">よみこみちゅう…</p></main>
<div class="modal" id="modal" hidden></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>
'''+open(P('qrcode.js')).read()+'''
</script>
'''
if APP:
    # アプリ版：外部フォントとPWAの指定を外し、保存データを戻してから起動する
    for x in ['<link rel="manifest" href="manifest.webmanifest">\n','<link rel="preconnect" href="https://fonts.googleapis.com">\n','<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n','<link href="https://fonts.googleapis.com/css2?family=BIZ+UDPGothic:wght@400;700&display=swap" rel="stylesheet">\n','<meta name="apple-mobile-web-app-capable" content="yes">\n']:
        assert x in head,x; head=head.replace(x,'')
    head=head.replace('<meta name="viewport" content="width=device-width,initial-scale=1">','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">')
    head=head.replace('<title>やることカード（家庭用）</title>','<title>やることカード</title>')
    body=body.replace('<h1>やることカード<br><span>おうちで使う版</span></h1>','<h1>やることカード</h1>')
    boot="""window.__YRK=function(){
"""+script+"""
};
(async function(){
  try{const C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.Preferences){
    for(const k of ['yarukoto.home.v1','yarukoto.home.dev']){let has=null;try{has=localStorage.getItem(k)}catch(e){}
      if(has==null){const r=await C.Plugins.Preferences.get({key:k});if(r&&r.value){try{localStorage.setItem(k,r.value)}catch(e){}}}}}}catch(e){}
  window.__YRK();
})();"""
    # Capacitorの橋渡し（registerPlugin）を入れて、iPhoneの機能をJSから呼べるようにする
    core=open(os.path.join(ROOT,'ios-app','node_modules','@capacitor','core','dist','capacitor.js')).read()
    core=re.sub(r'\n//# sourceMappingURL=.*','',core)
    reg="""(function(){try{var C=window.Capacitor;if(C&&C.registerPlugin&&C.isNativePlatform&&C.isNativePlatform()){
  ['Haptics','LocalNotifications','Preferences','CapacitorBarcodeScanner'].forEach(function(n){try{C.registerPlugin(n)}catch(e){}});}}catch(e){}})();"""
    html=head+style+body+'<script>\n'+core+'\n'+reg+'\n</script>\n<script>\n'+logic+'\n</script>\n<script>\n'+boot+'\n</script>\n</body>\n</html>\n'
    out=os.path.join(ROOT,'ios-app','www','index.html')
else:
    html=head+style+body+'<script>\n'+logic+'\n</script>\n<script>\n'+script+'\n</script>\n</body>\n</html>\n'
    out=os.path.join(ROOT,'index.html')
open(out,'w').write(html)
print('wrote',out)
print('built, relay=',relay)
