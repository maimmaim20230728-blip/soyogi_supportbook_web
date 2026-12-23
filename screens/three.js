'use strict';
/* 画面: きょう いちばん 大事な 3つ
   ・3行だけ書いて、大きく見せる(.ov)。引率する人・今日だけ会う人に渡す最短のカード
   ・書くと自動保存(input はフォーム部品のネイティブイベント) */
(function(){
  window.SCREENS.register('three', {
    render: function(c, api){
      var T = api.T, S = window.SBOOK;
      var t = S.loadThree(api);
      c.appendChild(api.el('h1', 'scr-title', T('screen.three.title')));
      c.appendChild(api.el('p', 'hint', T('screen.three.intro')));
      /* 書くたびに同期で保存(3行なので軽い) */
      var warned = false;
      var inputs = [], clearBtn = null, undoRow = null;
      function filled(){ return t.lines.some(function(x){ return x.trim(); }); }
      /* からにした前の中身(無ければ null) */
      function prevThree(){
        var p = api.load(S.KEY_THREE_PREV, null);
        return (p && Array.isArray(p.lines) && p.lines.join('').trim()) ? p : null;
      }
      function paintClear(){
        if(!clearBtn) return;
        clearBtn.classList.toggle('hidden', !filled());
        undoRow.classList.toggle('hidden', filled() || !prevThree());
      }
      function typed(){
        /* 新しく書きはじめたら「元に もどす」は終わり(書いた字を上書きしない) */
        if(filled()) api.remove(S.KEY_THREE_PREV);
        persist(); paintClear();
      }
      function persist(){
        if(!S.saveThree(api, t)){ if(!warned){ api.toast(T('common.storageFull')); warned = true; } }
        else warned = false;
      }
      for(var i = 0; i < 3; i++){
        (function(n){
          var f = api.el('div', 'field');
          f.setAttribute('data-nodirty', '');   // 書くたびに保存される欄=戻るボタンで「まだ保存していません」を出さない(2026-09-29)
          var id = 'sb-three-' + (n + 1);
          var lab = api.el('label', null, T('screen.three.line').replace('{n}', String(n + 1)));
          lab.setAttribute('for', id);
          var inp = api.el('input');
          inp.type = 'text'; inp.id = id;
          inp.setAttribute('dir', 'auto');   // 書いた文字の向きに合わせる(ar 画面でも日本語は左から)
          inp.placeholder = T('screen.three.p' + (n + 1));
          inp.value = t.lines[n];
          inp.addEventListener('input', function(){ t.lines[n] = inp.value; typed(); });
          inp.addEventListener('change', function(){ t.lines[n] = inp.value; typed(); });
          inputs.push(inp);
          f.appendChild(lab); f.appendChild(inp);
          c.appendChild(f);
        })(i);
      }
      var show = api.el('button', 'big-btn primary'); show.id = 'sb-three-show';
      show.appendChild(api.el('span', 'ico', '👀')); show.appendChild(api.el('span', 'lbl', T('screen.three.show')));
      api.Tap.bind(show, function(){
        S.saveThree(api, t);
        var lines = t.lines.filter(function(x){ return x.trim(); });
        if(!lines.length){ api.toast(T('screen.three.empty')); return; }
        var ov = api.el('div', 'ov sb-show');
        ov.setAttribute('data-sb', 'three');
        ov.appendChild(api.el('div', 'show-head', T('screen.three.head')));
        /* 今日の日付(0.5.0)。書いた日が今日でないときは「書いた日」も添える(古いカードを今日の分と思わせない) */
        var now = Date.now();
        var dt = api.el('p', 'hint sb-date', T('common.today') + ': ' + S.fmtDate(api.lang, now));
        dt.setAttribute('dir', 'auto');
        ov.appendChild(dt);
        if(t.updated && !S.sameDay(t.updated, now)){
          var wr = api.el('p', 'hint sb-date sb-written', T('screen.three.written').split('{date}').join(S.fmtDate(api.lang, t.updated)));
          wr.setAttribute('dir', 'auto');
          ov.appendChild(wr);
        }
        for(var k = 0; k < lines.length; k++){
          var line = api.el('div', 'three-big');
          line.appendChild(api.el('span', 'three-num', String(k + 1)));
          var txt = api.el('span', null, lines[k]);
          txt.setAttribute('dir', 'auto');
          line.appendChild(txt);
          ov.appendChild(line);
        }
        ov.appendChild(api.el('p', 'hint sb-by', T('screen.show.by')));
        var close = api.el('button', 'ov-close', T('common.close'));
        api.Tap.bind(close, function(){ S.closeOv(); });
        ov.appendChild(close);
        S.openOv(ov);
      });
      c.appendChild(show);

      clearBtn = api.el('button', 'btn wide sb-three-clear', T('screen.three.clear')); clearBtn.id = 'sb-three-clear'; clearBtn.type = 'button';
      api.Tap.bind(clearBtn, function(){
        if(!filled()) return;
        /* 先に控えを残せたときだけ消す */
        var old = S.loadThree(api);
        if(!api.save(S.KEY_THREE_PREV, { v:1, lines:t.lines.slice(), updated:old.updated })){ api.toast(T('common.storageFull')); return; }
        var before = t.lines.slice();
        t.lines = ['', '', ''];
        if(!S.saveThree(api, t)){ t.lines = before; api.toast(T('common.storageFull')); return; }
        for(var i = 0; i < 3; i++) inputs[i].value = '';
        paintClear();
      });
      c.appendChild(clearBtn);
      undoRow = api.el('div', 'note sb-three-undo');
      undoRow.setAttribute('role', 'status');
      undoRow.appendChild(api.el('p', 'sb-three-cleared', T('screen.three.cleared')));
      var undo = api.el('button', 'btn wide', T('screen.three.undo')); undo.id = 'sb-three-undo'; undo.type = 'button';
      api.Tap.bind(undo, function(){
        var p = prevThree();
        if(!p || filled()) return;
        var lines = [String(p.lines[0] || ''), String(p.lines[1] || ''), String(p.lines[2] || '')];
        if(!api.save(S.KEY_THREE, { v:1, lines:lines, updated:(typeof p.updated === 'number' && p.updated) ? p.updated : Date.now() })){ api.toast(T('common.storageFull')); return; }
        t = S.loadThree(api);
        for(var i = 0; i < 3; i++) inputs[i].value = t.lines[i];
        api.remove(S.KEY_THREE_PREV);
        paintClear();
      });
      undoRow.appendChild(undo);
      c.appendChild(undoRow);
      paintClear();
    }
  });
})();
