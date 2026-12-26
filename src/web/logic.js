/* ===== 共通ロジック（Apps Script サーバーとブラウザの両方で同じものを使う） ===== */
var LG = (function () {
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var fmt = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var shift = function (ds, n) { var d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return fmt(d); };
  var wday = function (ds) { return new Date(ds + 'T12:00:00').getDay(); };
  var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
  var CHILD_OPS = ['complete', 'undo', 'help', 'seen', 'ensure'];
  var FAMILY_OPS = CHILD_OPS.concat(['add', 'move', 'toggle', 'del', 'copyPrev', 'cheer', 'resolveHelp', 'tplSave', 'tplDays', 'tplDel', 'tplApply', 'editChild']);
  var ADMIN_OPS = ['teachers', 'classes', 'appUrl'];

  function defaultClasses() {
    var a = [];
    for (var g = 1; g <= 6; g++) for (var k = 1; k <= 2; k++) a.push({ id: 'c' + g + k, name: g + '年' + k + '組' });
    a.push({ id: 'cOZ', name: 'おおぞら学級' });
    return a;
  }
  function newState() {
    var T = function (icon, text, kana, where) { return { icon: icon, text: text, kana: kana, where: where }; };
    return {
      v: 3, ver: 0, appUrl: '', classes: defaultClasses(), teachers: [], children: [], tasks: {}, help: [], cheers: [], log: [],
      templates: [
        { id: 'tpl_am', name: '朝のしたく', cid: null, cls: null, days: [], tasks: [T('📒', '連絡帳を出す', 'れんらくちょうを だす', 'school'), T('📝', '宿題を出す', 'しゅくだいを だす', 'school'), T('🎒', 'ランドセルをロッカーにしまう', 'らんどせるを ろっかーに しまう', 'school')] },
        { id: 'tpl_pm', name: '帰りのしたく', cid: null, cls: null, days: [], tasks: [T('📒', '連絡帳を書く', 'れんらくちょうを かく', 'school'), T('🎒', '教科書をランドセルに入れる', 'きょうかしょを らんどせるに いれる', 'school'), T('🧹', '机の中を整とんする', 'つくえの なかを せいとんする', 'school')] },
        { id: 'tpl_home', name: 'おうちで', cid: null, cls: null, days: [], tasks: [T('📨', 'お手紙をおうちの人にわたす', 'おてがみを おうちの ひとに わたす', 'home'), T('📝', '宿題をする', 'しゅくだいを する', 'home'), T('🎒', '明日の準備をする', 'あしたの じゅんびを する', 'home')] }
      ]
    };
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function newCode(S, seed) {
    var code = '', z = 0;
    do { code = ('00000' + hash(seed + ':' + z++).toString(36).toUpperCase()).slice(-6); }
    while (S.children.some(function (c) { return c.code === code; }));
    return code;
  }
  function list(S, cid, date) { S.tasks[cid] = S.tasks[cid] || {}; S.tasks[cid][date] = S.tasks[cid][date] || []; return S.tasks[cid][date]; }
  function curIdx(l) { return l.findIndex(function (x) { return !x.done; }); }
  function mkTask(src, id) {
    return { id: id, icon: String(src.icon || '⭐').slice(0, 4), text: String(src.text || '').slice(0, 40), kana: String(src.kana || '').slice(0, 60),
      where: ['school', 'home'].indexOf(src.where) >= 0 ? src.where : '', done: false, doneAt: null, place: null };
  }

  /* ---- 立場と見える範囲 ---- */
  function teacherOf(S, email, ownerEmail) {
    email = String(email || '').toLowerCase();
    if (!email) return null;
    if (email === String(ownerEmail || '').toLowerCase()) return { admin: true, classes: [] };
    var t = (S.teachers || []).find(function (x) { return x.email === email; });
    return t ? { admin: !!t.admin, classes: t.classes || [] } : null;
  }
  function roleOf(S, tinfo, code, pin) {
    if (tinfo) return { r: 'teacher', admin: !!tinfo.admin, classes: tinfo.classes || [] };
    code = String(code || '').toUpperCase();
    var c = S.children.find(function (x) { return x.code && x.code === code; });
    if (!c) return { r: 'none' };
    if (pin && String(pin) === c.fpin) return { r: 'family', cid: c.id };
    return { r: 'child', cid: c.id };
  }
  function canSee(S, role, cid) {
    if (role.r !== 'teacher') return role.cid === cid;
    if (role.admin) return true;
    var c = S.children.find(function (x) { return x.id === cid; });
    return !!c && (c.classes || []).some(function (k) { return role.classes.indexOf(k) >= 0; });
  }
  function tplApplies(tp, child) { return tp.cid ? tp.cid === child.id : tp.cls ? (child.classes || []).indexOf(tp.cls) >= 0 : true; }
  function canEditTpl(S, role, tp) {
    if (role.r === 'teacher') {
      if (role.admin) return true;
      if (tp.cid) return canSee(S, role, tp.cid);
      if (tp.cls) return role.classes.indexOf(tp.cls) >= 0;
      return false;
    }
    return role.r === 'family' && tp.cid === role.cid;
  }

  /* ---- 保存の単位：meta（クラス・先生・児童名簿・テンプレート）と、児童ごとの part ---- */
  function emptyPart() { return { flowers: [], tasks: {}, help: [], cheers: [], log: [] }; }
  function split(S, cids) {
    var ids = {}; S.children.forEach(function (c) { ids[c.id] = c; });
    var meta = { v: S.v, appUrl: S.appUrl || '', classes: S.classes, teachers: S.teachers, templates: S.templates,
      children: S.children.map(function (c) { return { id: c.id, name: c.name, code: c.code, fpin: c.fpin, classes: c.classes || [] }; }),
      log: S.log.filter(function (l) { return !ids[l.c]; }).slice(0, 100) };
    var parts = {};
    (cids || Object.keys(ids)).forEach(function (cid) {
      var c = ids[cid]; if (!c) return;
      parts[cid] = { flowers: c.flowers || [], tasks: S.tasks[cid] || {},
        help: S.help.filter(function (h) { return h.cid === cid; }), cheers: S.cheers.filter(function (h) { return h.cid === cid; }),
        log: S.log.filter(function (l) { return l.c === cid; }).slice(0, 150) };
    });
    return { meta: meta, parts: parts };
  }
  function merge(meta, parts) {
    var S = { v: meta.v, ver: 0, appUrl: meta.appUrl || '', classes: meta.classes || [], teachers: meta.teachers || [], templates: meta.templates || [],
      log: (meta.log || []).slice(), tasks: {}, help: [], cheers: [], children: [] };
    meta.children.forEach(function (c) {
      var p = parts[c.id];
      S.children.push(Object.assign({}, c, { flowers: p ? p.flowers : [] }));
      if (p) { S.tasks[c.id] = p.tasks; S.help = S.help.concat(p.help); S.cheers = S.cheers.concat(p.cheers); S.log = S.log.concat(p.log); }
    });
    S.log.sort(function (a, b) { return b.t - a.t; });
    return S;
  }
  function metaView(meta, role) {
    if (role.r === 'teacher') {
      if (role.admin) return meta;
      var vis = meta.children.filter(function (c) { return canSee(meta, role, c.id); });
      var visIds = vis.map(function (c) { return c.id; });
      return { v: meta.v, classes: meta.classes, teachers: [], children: vis, log: [],
        templates: meta.templates.filter(function (tp) { return tp.cid ? visIds.indexOf(tp.cid) >= 0 : tp.cls ? role.classes.indexOf(tp.cls) >= 0 : true; }) };
    }
    var c = meta.children.find(function (x) { return x.id === role.cid; });
    if (!c) return null;
    return { v: meta.v, classes: meta.classes, teachers: [], log: [],
      children: [{ id: c.id, name: c.name, code: c.code, classes: c.classes, fpin: role.r === 'family' ? c.fpin : undefined }],
      templates: meta.templates.filter(function (tp) { return tplApplies(tp, c); }) };
  }
  /* 画面へ返す内容。cv（画面が持っている版）より新しいものだけを入れる */
  function pack(meta, getPart, role, vers, cv) {
    cv = cv || {};
    var mv = role.r === 'none' ? null : metaView(meta, role);
    var res = { role: role, vers: { M: vers.M || 0 }, parts: {} };
    if (!mv) { res.meta = null; return res; }
    if (cv.M !== res.vers.M) res.meta = mv;
    mv.children.forEach(function (c) {
      var v = vers[c.id] || 0; res.vers[c.id] = v;
      if (cv[c.id] !== v) res.parts[c.id] = getPart(c.id) || emptyPart();
    });
    return res;
  }
  function prune(S, today) {
    if (today) {
      var cut = shift(today, -90);
      Object.keys(S.tasks).forEach(function (cid) { Object.keys(S.tasks[cid]).forEach(function (d) { if (d < cut) delete S.tasks[cid][d]; }); });
    }
    S.log = S.log.slice(0, 2000);
    var open = S.help.filter(function (h) { return !h.done; }), closed = S.help.filter(function (h) { return h.done; }).slice(-300);
    S.help = closed.concat(open);
    S.cheers = S.cheers.slice(-2000);
  }

  function applyOp(S, op, role) {
    var logs = [], now = op.now || Date.now();
    var log = function (cid, m) { var e = { t: now, c: cid || '', m: m }; S.log.unshift(e); logs.push(e); };
    var T = role.r === 'teacher', A = T && role.admin, F = role.r === 'family', C = role.r === 'child';
    var allowed = T ? null : C ? CHILD_OPS : F ? FAMILY_OPS : [];
    var deny = { err: 'この操作をする権限がありません' };
    if (allowed && allowed.indexOf(op.t) < 0) return deny;
    if (ADMIN_OPS.indexOf(op.t) >= 0 && !A) return deny;
    if (op.cid && op.t !== 'addChild' && !canSee(S, role, op.cid)) return deny;
    var kid = op.cid ? S.children.find(function (c) { return c.id === op.cid; }) : null;
    if (op.cid && !kid) return { err: '児童が見つかりません' };
    var who = T ? '先生' : F ? '保護者' : '本人';
    var pl = op.place === 'home' ? '家庭' : '学校';
    var clsIds = S.classes.map(function (c) { return c.id; });
    var validCls = function (a) { return uniq((a || []).filter(function (k) { return clsIds.indexOf(k) >= 0; })); };
    var bloom = function (date) {
      var l = (S.tasks[kid.id] || {})[date] || [];
      if (l.length && l.every(function (x) { return x.done; }) && kid.flowers.indexOf(date) < 0) {
        kid.flowers.push(date);
        var n = kid.flowers.length;
        log(kid.id, date + ' のタスクをすべて完了。花が咲きました（' + n + 'こめ）' + (n % 10 === 0 ? '。木に実がなりました' : ''));
      }
    };
    var unbloom = function (date) {
      var i = kid.flowers.indexOf(date);
      if (i >= 0) { kid.flowers.splice(i, 1); log(kid.id, date + ' の花をもどしました（未完了のタスクができたため）'); }
    };
    if (op.t === 'ensure') {
      var has = S.tasks[op.cid] && S.tasks[op.cid][op.date];
      if (!has && op.date >= op.today) {
        var wd = wday(op.date), tl = [];
        S.templates.forEach(function (tp) {
          if (tplApplies(tp, kid) && tp.days.indexOf(wd) >= 0)
            tp.tasks.forEach(function (x, k) { tl.push(mkTask(x, 'a_' + op.date + '_' + tp.id + '_' + k)); });
        });
        S.tasks[op.cid] = S.tasks[op.cid] || {};
        S.tasks[op.cid][op.date] = tl;
        if (tl.length) log(op.cid, op.date + ' にテンプレートから ' + tl.length + ' 件を自動セット');
      }
      return { ok: true, logs: logs };
    }
    var l = kid && op.date ? list(S, kid.id, op.date) : null;
    var k = l && op.tid ? l.findIndex(function (x) { return x.id === op.tid; }) : -1, t = k >= 0 ? l[k] : null;
    switch (op.t) {
      case 'complete':
        if (!t || t.done) break;
        t.done = true; t.doneAt = now; t.place = op.place;
        log(kid.id, '「' + t.text + '」を' + (C ? 'フリックで完了' : '完了にする') + '（' + pl + '・' + who + '）');
        bloom(op.date); break;
      case 'undo':
        var last = op.tid ? l.find(function (x) { return x.id === op.tid && x.done; }) : l.filter(function (x) { return x.done; }).sort(function (a, b) { return b.doneAt - a.doneAt; })[0];
        if (!last) break;
        last.done = false; last.doneAt = null; last.place = null;
        log(kid.id, '「' + last.text + '」をもどしました（' + pl + '・' + who + '）'); unbloom(op.date); break;
      case 'toggle':
        if (!t) break;
        if (t.done) { t.done = false; t.doneAt = null; t.place = null; log(kid.id, '「' + t.text + '」を未完了に戻す（' + who + '）'); unbloom(op.date); }
        else { t.done = true; t.doneAt = now; t.place = op.place; log(kid.id, '「' + t.text + '」を完了にする（' + pl + '・' + who + '）'); bloom(op.date); }
        break;
      case 'add':
        var nt = mkTask(op.task || {}, op.id); if (!nt.text) return { err: 'やることを入力してください' };
        var ci = curIdx(l), at = l.length;
        if (ci >= 0 && op.pos === 'now') at = ci; if (ci >= 0 && op.pos === 'next') at = ci + 1;
        l.splice(at, 0, nt); log(kid.id, '「' + nt.text + '」を' + (at + 1) + '番目に追加（' + who + '）'); break;
      case 'move':
        var j = k + (op.dir < 0 ? -1 : 1);
        if (!t || j < 0 || j >= l.length) break;
        l[k] = l[j]; l[j] = t; log(kid.id, '「' + t.text + '」を' + (j + 1) + '番目へ移動（' + who + '）'); break;
      case 'del':
        if (!t) break; l.splice(k, 1); log(kid.id, '「' + t.text + '」を削除（' + who + '）'); break;
      case 'copyPrev':
        var src = null;
        for (var b = 1; b <= 14 && !src; b++) { var pl2 = (S.tasks[kid.id] || {})[shift(op.date, -b)]; if (pl2 && pl2.length) src = pl2; }
        if (!src) return { err: 'コピーできる過去のタスクがありません' };
        src.forEach(function (x, i) { l.push(mkTask(x, op.id + '_' + i)); });
        log(kid.id, op.date + ' に過去のタスク ' + src.length + ' 件をコピー（' + who + '）'); break;
      case 'tplApply':
        var tp = S.templates.find(function (x) { return x.id === op.tplId; });
        if (!tp || !tplApplies(tp, kid)) return { err: 'テンプレートが見つかりません' };
        tp.tasks.forEach(function (x, i) { l.push(mkTask(x, op.id + '_' + i)); });
        log(kid.id, '「' + tp.name + '」を ' + op.date + ' に追加（' + tp.tasks.length + '件・' + who + '）'); break;
      case 'help':
        S.help.push({ id: op.id, cid: kid.id, date: op.date, tid: op.tid, text: t ? t.text : '', place: op.place, t: now, done: false });
        log(kid.id, '🙋「' + (t ? t.text : '') + '」でこまったボタン（' + pl + '）'); break;
      case 'resolveHelp':
        var h = S.help.find(function (x) { return x.id === op.hid; });
        if (!h) break; if (!canSee(S, role, h.cid)) return deny;
        h.done = true; h.by = T ? 'せんせい' : 'おうちのひと'; h.dt = now;
        log(h.cid, '「' + h.text + '」のこまったに対応（' + who + '）'); break;
      case 'cheer':
        S.cheers.push({ id: op.id, cid: kid.id, date: op.date, stamp: String(op.stamp || '💮').slice(0, 4), msg: String(op.msg || '').slice(0, 40), from: T ? 'せんせい' : 'おうちのひと', t: now, seen: false });
        log(kid.id, 'がんばりスタンプ ' + op.stamp + ' を送信（' + who + '）'); break;
      case 'seen':
        S.cheers.forEach(function (x) { if (x.cid === kid.id && (op.ids || []).indexOf(x.id) >= 0) x.seen = true; }); break;
      case 'tplSave':
        var nt2 = op.tpl || {}, scope = F ? 'child' : nt2.scope;
        var rec = { id: op.id, name: String(nt2.name || '').trim().slice(0, 20), cid: null, cls: null, days: [],
          tasks: (nt2.tasks || []).slice(0, 20).map(function (x) { return { icon: x.icon, text: String(x.text).slice(0, 40), kana: String(x.kana || '').slice(0, 60), where: x.where || '' }; }) };
        if (!rec.name) return { err: 'テンプレート名を入力してください' };
        if (!rec.tasks.length) return { err: 'この日のタスクが空です' };
        if (scope === 'child') { if (!kid) return deny; rec.cid = kid.id; }
        else if (scope === 'class') { if (clsIds.indexOf(nt2.cls) < 0) return { err: 'クラスを選んでください' }; rec.cls = nt2.cls; }
        if (!canEditTpl(S, role, rec)) return deny;
        S.templates.push(rec);
        log(kid ? kid.id : '', 'テンプレート「' + rec.name + '」を作成（' + who + '）'); break;
      case 'tplDays': case 'tplDel':
        var tq = S.templates.find(function (x) { return x.id === op.tplId; });
        if (!tq) break; if (!canEditTpl(S, role, tq)) return deny;
        if (op.t === 'tplDel') { S.templates = S.templates.filter(function (x) { return x !== tq; }); log(tq.cid || '', 'テンプレート「' + tq.name + '」を削除（' + who + '）'); }
        else tq.days = (op.days || []).filter(function (d) { return d >= 0 && d <= 6; });
        break;
      case 'addChild':
        var nm = String(op.name || '').trim().slice(0, 12); if (!nm) return { err: '名前を入力してください' };
        var cl = validCls(op.classes);
        if (!A && (!cl.length || cl.some(function (x) { return role.classes.indexOf(x) < 0; }))) return { err: '担当のクラスを選んでください' };
        var code = newCode(S, op.id);
        var cid = 'kid_' + op.id;
        S.children.push({ id: cid, name: nm, code: code, fpin: String(1000 + hash(op.id) % 9000), classes: cl, flowers: [] });
        S.tasks[cid] = {}; log(cid, '児童「' + nm + '」を登録'); break;
      case 'editChild':
        if (op.name && T) kid.name = String(op.name).trim().slice(0, 12);
        if (op.classes && T) {
          var nc = validCls(op.classes);
          if (!A) {
            var keep = (kid.classes || []).filter(function (x) { return role.classes.indexOf(x) < 0; });
            nc = uniq(keep.concat(nc.filter(function (x) { return role.classes.indexOf(x) >= 0; })));
          }
          if (!nc.length) return { err: 'クラスを1つ以上選んでください' };
          kid.classes = nc; log(kid.id, '所属クラスを変更（' + who + '）');
        }
        if (op.regen && T) { kid.code = newCode(S, op.id); log(kid.id, '登録コードを作り直しました（前の専用URLは使えなくなります）'); }
        if (op.fpin) { if (!/^\d{4,8}$/.test(op.fpin)) return { err: '家庭用PINは4〜8けたの数字にしてください' }; kid.fpin = String(op.fpin); log(kid.id, '家庭用PINを変更（' + who + '）'); }
        break;
      case 'delChild':
        S.children = S.children.filter(function (c) { return c !== kid; });
        delete S.tasks[kid.id];
        S.help = S.help.filter(function (x) { return x.cid !== kid.id; });
        S.cheers = S.cheers.filter(function (x) { return x.cid !== kid.id; });
        S.templates = S.templates.filter(function (x) { return x.cid !== kid.id; });
        S.log = S.log.filter(function (x) { return x.c !== kid.id; });
        log('', '児童「' + kid.name + '」を削除（' + who + '）');
        break;
      case 'appUrl':
        var u = String(op.url || '').trim().split('?')[0];
        if (u && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) return { err: '「https://script.google.com/」で始まり「/exec」で終わるURLを貼り付けてください' };
        S.appUrl = u; log('', 'アプリの公開URLを' + (u ? '登録' : '消去')); break;
      case 'teachers':
        S.teachers = (op.list || []).map(function (x) {
          return { email: String(x.email || '').trim().toLowerCase(), classes: validCls(x.classes), admin: !!x.admin };
        }).filter(function (x) { return /^[^@\s]+@[^@\s]+$/.test(x.email); })
          .filter(function (x, i, a) { return a.findIndex(function (y) { return y.email === x.email; }) === i; });
        log('', '先生の設定を更新'); break;
      case 'classes':
        var nl = (op.list || []).map(function (x) { return { id: String(x.id || '').slice(0, 30), name: String(x.name || '').trim().slice(0, 20) }; })
          .filter(function (x) { return x.id && x.name; });
        var ok = nl.map(function (x) { return x.id; });
        S.classes = nl;
        S.children.forEach(function (c) { c.classes = (c.classes || []).filter(function (x) { return ok.indexOf(x) >= 0; }); });
        S.teachers.forEach(function (x) { x.classes = x.classes.filter(function (y) { return ok.indexOf(y) >= 0; }); });
        S.templates = S.templates.filter(function (x) { return !x.cls || ok.indexOf(x.cls) >= 0; });
        log('', 'クラスの一覧を更新'); break;
      default: return { err: '不明な操作です' };
    }
    return { ok: true, logs: logs };
  }
  return { newState: newState, teacherOf: teacherOf, roleOf: roleOf, canSee: canSee, tplApplies: tplApplies, canEditTpl: canEditTpl,
    split: split, merge: merge, metaView: metaView, pack: pack, emptyPart: emptyPart, applyOp: applyOp, prune: prune,
    curIdx: curIdx, shift: shift, fmt: fmt };
})();
