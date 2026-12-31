(function () {
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function main() { return document.getElementById('main') || document.body; }
  function visible(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }

  // 1. THE HERO: one piece of type at display scale per screen.
  function hero() {
    var m = main();
    var screen = txt(m).slice(0, 4000);
    var done = [];

    // dashboard: the logo moment is the hero (one screen, huge), plus the need count at display size
    if (true) {
      var lg = document.querySelector('#top .logo');
      var act = document.querySelector('#nav button.on');
      var isDash = !!(act && act.getAttribute('data-tab') === 'inbox');
      if (lg && !isDash) {
        lg.style.removeProperty('height'); lg.style.removeProperty('width');
        lg.style.removeProperty('background-size'); lg.style.removeProperty('background-position');
        lg.classList.remove('ty-logo-huge');
      }
      if (lg && isDash) {
        var lh = window.innerWidth < 560 ? 40 : 72;
        lg.style.setProperty('height', lh + 'px', 'important');
        lg.style.setProperty('width', Math.round(lh * 2.75) + 'px', 'important');
        lg.style.setProperty('background-size', 'contain', 'important');
        lg.style.setProperty('background-position', 'right center', 'important');
        lg.classList.add('ty-logo-huge');
        done.push('logo72');
      }
      // the need count: "N عملاء مفقّلين من M" -> N at display size, label small, M kept
      var st = all('div,span,p', m).filter(function (e) {
        return e.children.length === 0 && /مفقّلين/.test(txt(e)) && /\d/.test(txt(e)) && visible(e) && parseFloat(getComputedStyle(e).fontSize) < 18;
      })[0];
      if (st) {
        var nums = txt(st).match(/\d+/g) || [];
        var n = nums[0] || '';
        var tot = nums[1] || '';
        var host = st.parentElement || st;
        host.style.setProperty('display','flex','important');host.style.setProperty('align-items','baseline','important');host.style.setProperty('gap','8px','important');host.style.setProperty('justify-content','flex-end','important');
        host.innerHTML = '<b class="ty-need-n">' + n + '</b>' +
          '<span class="ty-need-l">' + (tot ? 'من ' + tot + ' ' : '') + 'محتاجينك دلوقتي</span>';
        done.push('need');
      }
    }

    // client home / panel head: the client's name is the hero
    var wide = window.innerWidth >= 560;
    var mail = false ? all('div,span,bdi', m).filter(function (e) {
      return e.children.length === 0 && /@/.test(txt(e)) && txt(e).length < 44 && visible(e) && e.getBoundingClientRect().top < 640;
    })[0] : null;
    if (mail) {
      var box = mail.parentElement;
      var cand = all('div,span,bdi,b,strong', box).filter(function (e) {
        return e.children.length === 0 && txt(e).length > 2 && !/@|\d{5}/.test(txt(e)) && visible(e);
      })[0];
      if (cand) {
        cand.classList.add('ty-hero');
        cand.style.setProperty('font-size', 'clamp(30px,3vw,46px)', 'important');
        cand.style.setProperty('line-height', '1', 'important');
        cand.style.setProperty('font-weight', '800', 'important');
        cand.style.setProperty('letter-spacing', '-.015em', 'important');
        done.push('panelname');
      }
    }
    // the client's name in the panel head: match the header's client name exactly
    var hn = document.querySelector('#top bdi');
    var hnT = hn ? txt(hn) : '';
    if (false && hnT) {
      var cand2 = all('bdi,b,strong,span,div', m).filter(function (e) {
        return e.children.length === 0 && txt(e) === hnT && visible(e);
      })[0];
      if (cand2) {
        cand2.classList.add('ty-hero');
        cand2.style.setProperty('font-size', 'clamp(30px,3vw,46px)', 'important');
        cand2.style.setProperty('line-height', '1', 'important');
        cand2.style.setProperty('font-weight', '800', 'important');
        cand2.style.setProperty('letter-spacing', '-.015em', 'important');
        done.push('panelname');
      }
    }
    var bdis = all('#top bdi', document).filter(function (e) { return visible(e) && txt(e).length > 2; });
    if (bdis.length) {
      var n = bdis[0];
      n.classList.add('ty-hero');
      n.style.setProperty('font-size', wide ? 'clamp(30px,3vw,40px)' : 'clamp(26px,7vw,34px)', 'important');
      n.style.setProperty('line-height', '0.98', 'important');
      n.style.setProperty('font-weight', '800', 'important');
      n.style.setProperty('letter-spacing', '-0.015em', 'important');
      done.push('name');
    }

    // القياسات: the block number earns display size
    var blk = all('b,strong,div,span', m).filter(function (e) {
      var t = txt(e);
      return /البلوك\s*\d/.test(t) && t.length < 26 && visible(e);
    })[0];
    if (blk && window.innerWidth >= 560) {
      var leaf = all('span,em,i,b', blk).filter(function (x) { return x.children.length === 0 && /البلوك/.test(txt(x)); })[0];
      var tgt = leaf || blk;
      tgt.style.setProperty('font-size', window.innerWidth >= 560 ? 'clamp(24px,2vw,30px)' : '19px', 'important');
      tgt.style.setProperty('margin-top', '8px', 'important');
      tgt.style.setProperty('font-weight', '800', 'important');
      tgt.style.setProperty('line-height', '1', 'important');
      tgt.style.setProperty('letter-spacing', '-.01em', 'important');
      done.push('block');
    }
    return done.join(',');
  }

  // 2. THE GRID CARRIES DATA: a column strip whose filled cells are the weeks done.
  function gridBar() {
    var m = main();
    if (document.getElementById('ty-gridbar') || document.getElementById('ty-gridcap')) return 'exists';
    var labels = all('b,strong,button,span', m).filter(function (e) {
      return e.children.length === 0 && /(أسبوع|البداية|النهاية)/.test(txt(e)) && txt(e).length < 14 && visible(e);
    });
    var groups = {};
    labels.forEach(function (e) { var p = e.parentElement; if (!p) return; var k = labels.indexOf(p); var key = p.className + '|' + Math.round(p.getBoundingClientRect().top); (groups[key] = groups[key] || []).push(p); });
    var best = null;
    Object.keys(groups).forEach(function (k) { if (!best || groups[k].length > best.length) best = groups[k]; });
    if (!best || best.length < 5) return 'no-chips';
    var chips = best;
    var row = chips[0].parentElement;
    var total = Math.max(12, chips.length);
    var current = 1;
    var act = chips.filter(function (e) {
      var c = getComputedStyle(e).backgroundColor;
      return /rgb\(2[0-9]{2},\s*(9[0-9]|1[0-9]{2})/.test(c) || /rgb\(255/.test(c);
    })[0];
    var idx = act ? chips.indexOf(act) : 0;
    if (idx > 0) current = idx;
    var bar = document.createElement('div');
    bar.id = 'ty-gridbar';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(' + total + ',1fr);gap:2px;margin:10px 0 4px;height:6px;direction:rtl';
    for (var i = 0; i < total; i++) {
      var c = document.createElement('i');
      c.style.cssText = 'display:block;height:6px;background:' + (i < current ? 'var(--ty-orange,#FF5A0A)' : 'rgba(167,179,198,.16)');
      bar.appendChild(c);
    }
    row.parentElement.insertBefore(bar, row);
    var cap = document.createElement('div');cap.id = 'ty-gridcap';
    cap.textContent = 'الأسبوع ' + current + ' من ' + total;
    cap.style.cssText = 'font-size:11px;letter-spacing:.04em;color:#A7B3C6;margin-bottom:10px;direction:rtl;text-align:right';
    row.parentElement.insertBefore(cap, row);
    return 'bar:' + current + '/' + total;
  }

  // light theme: the ink this pass paints with, and a state ring the
  // flattening layers cannot take away. Dark keeps the values it always had.
  function light() { return document.documentElement.classList.contains('ii-light'); }
  function isState(e) {
    var cl = (typeof e.className === 'string') ? e.className : '';
    if (/(^|\s)(on|active|sel|selected|current|now|today|checked|is-on|is-active|picked|chosen|cur|live|dayon)(\s|$)/.test(cl)) return true;
    if (e.getAttribute) {
      if (e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-current')) return true;
    }
    return !!(e.closest && e.closest('[role="tablist"],[role="radiogroup"]'));
  }
  // a ring is border + inset shadow: it survives a layer that wipes backgrounds
  function stateRing(e) {
    e.style.setProperty('border', '1px solid rgba(194,65,12,.8)', 'important');
    e.style.setProperty('box-shadow', 'inset 0 0 0 1.5px rgba(194,65,12,.55)', 'important');
    e.style.setProperty('font-weight', '800', 'important');
  }

  // ORANGE IS RATIONED: keep one primary per screen plus anything fixed (the live bubble).
  function ration() {
    var m = main();
    var lit = light();
    var els = all('a,button,div,span', m).filter(function (e) {
      var st = getComputedStyle(e);
      var grad = /linear-gradient/.test(st.backgroundImage) && /255,\s*(90|179)/.test(st.backgroundImage);
      var solid = /rgb\(25[0-5],\s*(9[0-9]|1[0-9]{2}),\s*\d+\)/.test(st.backgroundColor);
      return (grad || solid) && visible(e) && e.getBoundingClientRect().width > 40 && st.position !== 'fixed';
    });
    els.slice(1).forEach(function (e) {
      e.style.setProperty('background', 'transparent', 'important');
      e.style.setProperty('box-shadow', 'none', 'important');
      if (lit) {
        // the plate is gone in light too, but the ink has to be the light theme's:
        // cream on cream paper is what made these controls read as empty.
        e.style.setProperty('color', '#14110D', 'important');
        e.style.setProperty('border', '1px solid ' + (isState(e) ? 'rgba(194,65,12,.8)' : 'rgba(20,17,13,.24)'), 'important');
        if (isState(e)) stateRing(e);
      } else {
        e.style.setProperty('border', '1px solid rgba(167,179,198,.28)', 'important');
        e.style.setProperty('color', '#F4F1EA', 'important');
      }
    });
    return 'ration:' + els.length;
  }

  // 3. THE [sure] REMOVALS, built in so the preview shows them gone.
  function sure() {
    var m = main(), out = [];
    var lit = light();
    // week chips: plates -> hairlines (eleven plates for eleven weeks)
    all('b,strong,button,span', m).forEach(function (e) {
      if (e.closest && e.closest('.mf-wktabs')) return;   // the week tabs are already a strip
      if (e.children.length === 0 && /(أسبوع|البداية|النهاية)/.test(txt(e)) && txt(e).length < 14 && visible(e)) {
        var c = getComputedStyle(e).backgroundColor;
        if (/rgb\(2[0-9]{2}/.test(c)) { e.classList.add('ty-primary'); return; }
        e.style.setProperty('background', 'transparent', 'important');
        e.style.setProperty('box-shadow', 'none', 'important');
        e.style.setProperty('border', '1px solid rgba(167,179,198,.22)', 'important');
        if (lit) {
          // the chip keeps its own colour, which can be the dark theme's white:
          // on cream paper that is an empty chip. Light takes the paper's ink.
          e.style.setProperty('color', '#14110D', 'important');
          if (isState(e)) stateRing(e);
        }
        out.push('chip');
      }
    });
    // the coach-mode explainer card: a one-line note in a panel
    var card = all('div', m).filter(function (e) {
      var t = txt(e);
      return t.indexOf('وضع الكوتش') === 0 && t.length < 140 && e.getBoundingClientRect().height > 60;
    })[0];
    if (card) { card.style.setProperty('display', 'none', 'important'); out.push('coachcard'); }
    return out.length ? 'sure:' + out.length : 'sure:0';
  }

  window.MOFIT_TYPO2 = { run: function () { return hero() + ' | ' + gridBar() + ' | ' + sure() + ' | ' + ration(); } };
  function allRun() { try { return window.MOFIT_TYPO2.run(); } catch (e) { return 'err ' + e.message; } }
  allRun();
  if (!window.MOFIT_TYPO2_TIMER) { window.MOFIT_TYPO2_TIMER = setInterval(function () { try { window.MOFIT_TYPO2.run(); } catch (e) {} }, 1200); }
  return 'armed';
})()
