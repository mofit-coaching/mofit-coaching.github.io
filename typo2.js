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

    // dashboard: the greeting is the hero, and the wordmark goes huge once
    if (true) {
      // the need is the hero: pull the count out of the inbox line and set it at display scale
      var need = all('small,div,span,p', m).filter(function (e) {
        return e.children.length === 0 && /محتاجك دلوقتي|محتاجينك/.test(txt(e)) && txt(e).length < 60 && visible(e) && parseFloat(getComputedStyle(e).fontSize) < 18;
      })[0];
      if (need) {
        var nums = txt(need).match(/\d+/g) || [];
        var n = nums[nums.length - 1] || '';
        var listCount = nums.length > 1 ? nums[0] : '';
        need.classList.add('ty-hero');
        need.innerHTML = (n ? '<b style="font-size:clamp(30px,3vw,44px);font-weight:800;line-height:.9;letter-spacing:-.02em;margin-inline-end:8px;color:#F4F1EA">' + n + '</b>' : '') +
          '<span style="font-size:clamp(14px,1.1vw,18px);color:#A7B3C6">محتاجك دلوقتي' + (listCount ? ' من ' + listCount : '') + '</span>';
        need.style.setProperty('display', 'flex', 'important');
        need.style.setProperty('align-items', 'baseline', 'important');
        need.style.setProperty('justify-content', 'flex-end', 'important');
        need.style.setProperty('gap', '6px', 'important');
        done.push('need');
      }
      var lg = document.querySelector('#top .logo img, #top .logo svg, .logo img');
      if (lg) {
        lg.style.setProperty('height', '72px', 'important');
        lg.style.setProperty('width', 'auto', 'important');
        lg.style.setProperty('max-height', 'none', 'important');
        lg.classList.add('ty-logo-huge');
        done.push('logo72');
      }
    }

    // client home / panel head: the client's name is the hero
    var mail = all('div,span,bdi', m).filter(function (e) {
      return e.children.length === 0 && /@/.test(txt(e)) && txt(e).length < 44 && visible(e) && e.getBoundingClientRect().top < 420;
    })[0];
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
    var bdis = all('bdi', m).filter(function (e) { return visible(e) && txt(e).length > 2 && e.getBoundingClientRect().top < 320; });
    if (bdis.length) {
      var n = bdis[0];
      n.classList.add('ty-hero');
      n.style.setProperty('font-size', 'clamp(34px,3.4vw,54px)', 'important');
      n.style.setProperty('line-height', '0.98', 'important');
      n.style.setProperty('font-weight', '800', 'important');
      n.style.setProperty('letter-spacing', '-0.015em', 'important');
      done.push('name');
    }

    // القياسات: the block number earns display size
    var blk = all('div,span,b,strong', m).filter(function (e) {
      return e.children.length === 0 && /^البلوك\s*\d/.test(txt(e));
    })[0];
    if (blk) {
      blk.classList.add('ty-hero');
      blk.style.setProperty('font-size', 'clamp(26px,2.4vw,36px)', 'important');
      blk.style.setProperty('font-weight', '800', 'important');
      done.push('block');
    }
    return done.join(',');
  }

  // 2. THE GRID CARRIES DATA: a column strip whose filled cells are the weeks done.
  function gridBar() {
    var m = main();
    if (document.getElementById('ty-gridbar')) return 'exists';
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
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(' + total + ',1fr);gap:2px;margin:10px 0 4px;height:6px;direction:ltr';
    for (var i = 0; i < total; i++) {
      var c = document.createElement('i');
      c.style.cssText = 'display:block;height:6px;background:' + (i < current ? 'var(--ty-orange,#FF5A0A)' : 'rgba(167,179,198,.16)');
      bar.appendChild(c);
    }
    row.parentElement.insertBefore(bar, row);
    var cap = document.createElement('div');
    cap.textContent = 'الأسبوع ' + current + ' من ' + total;
    cap.style.cssText = 'font-size:11px;letter-spacing:.04em;color:#A7B3C6;margin-bottom:10px;direction:rtl;text-align:right';
    row.parentElement.insertBefore(cap, row);
    return 'bar:' + current + '/' + total;
  }

  // ORANGE IS RATIONED: keep one primary per screen plus anything fixed (the live bubble).
  function ration() {
    var m = main();
    var els = all('a,button,div,span', m).filter(function (e) {
      var st = getComputedStyle(e);
      var grad = /linear-gradient/.test(st.backgroundImage) && /255,\s*(90|179)/.test(st.backgroundImage);
      var solid = /rgb\(25[0-5],\s*(9[0-9]|1[0-9]{2}),\s*\d+\)/.test(st.backgroundColor);
      return (grad || solid) && visible(e) && e.getBoundingClientRect().width > 40 && st.position !== 'fixed';
    });
    els.slice(1).forEach(function (e) {
      e.style.setProperty('background', 'transparent', 'important');
      e.style.setProperty('border', '1px solid rgba(167,179,198,.28)', 'important');
      e.style.setProperty('color', '#F4F1EA', 'important');
      e.style.setProperty('box-shadow', 'none', 'important');
    });
    return 'ration:' + els.length;
  }

  // 3. THE [sure] REMOVALS, built in so the preview shows them gone.
  function sure() {
    var m = main(), out = [];
    // week chips: plates -> hairlines (eleven plates for eleven weeks)
    all('b,strong,button,span', m).forEach(function (e) {
      if (e.children.length === 0 && /(أسبوع|البداية|النهاية)/.test(txt(e)) && txt(e).length < 14 && visible(e)) {
        var c = getComputedStyle(e).backgroundColor;
        if (/rgb\(2[0-9]{2}/.test(c)) { e.classList.add('ty-primary'); return; }
        e.style.setProperty('background', 'transparent', 'important');
        e.style.setProperty('box-shadow', 'none', 'important');
        e.style.setProperty('border', '1px solid rgba(167,179,198,.22)', 'important');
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
