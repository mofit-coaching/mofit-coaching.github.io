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
    if (/أهلاً|اهلا/.test(screen)) {
      var greet = all('div,h1,h2,p,span', m).filter(function (e) {
        return e.children.length <= 1 && /أهلاً|اهلا/.test(txt(e)) && visible(e) && e.getBoundingClientRect().top < 260;
      })[0];
      if (greet) {
        greet.classList.add('ty-hero');
        greet.style.setProperty('font-size', 'clamp(30px,3.2vw,46px)', 'important');
        greet.style.setProperty('line-height', '1.05', 'important');
        done.push('greet');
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

  window.MOFIT_TYPO2 = { run: function () { return hero() + ' | ' + gridBar() + ' | ' + sure(); } };
  try { return window.MOFIT_TYPO2.run(); } catch (e) { return 'err ' + e.message; }
})()
