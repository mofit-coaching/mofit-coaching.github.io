/* MOFIT pose results panel (coach + client).
   Shows the summary of a finished whole-video scan: rep summary, joint angles,
   relative joint torque, gravity line stability and movement intensity.
   Pure math on the saved landmark frames: no model, no network, no DB.

   Input track: { fps, ar, frames: [{ t, lms: [[x,y,vis], ...33] }] }
   (the same object AN.auto.track holds in pose-annotate.js; track.series is not needed)

   API (window.MofitPoseResults):
     summarize(track)              -> plain summary object (testable)
     render(host, track, opts)     -> draws the panel inside host
     open(track, opts)             -> full-height sheet with a close button
     close()
   opts: { onSeek(t) } called when the user taps a rep row or the chart. */
(function () {
  "use strict";
  var CSS_ID = "mpr-css";

  /* ---------- math ---------- */
  var SEG = [[0.081, 7, 8], [0.497, "sh", "hp"], [0.028, 11, 13], [0.028, 12, 14], [0.022, 13, 15], [0.022, 14, 16],
    [0.1, 23, 25], [0.1, 24, 26], [0.0465, 25, 27], [0.0465, 26, 28], [0.0145, 27, 31], [0.0145, 28, 32]];
  var JOINTS = [["الركبة", 23, 25, 27, 24, 26, 28], ["الورك", 11, 23, 25, 12, 24, 26],
    ["الكوع", 11, 13, 15, 12, 14, 16], ["الكتف", 23, 11, 13, 24, 12, 14]];
  var SIDE = ["الشمال", "اليمين"];
  /* The primary joint is a fact about the exercise, not something to infer from the clip.
     Left to pick whichever joint happened to cycle, the counter measured a knee on a bench press
     and an elbow on a leg press: both numbers were coincidences, and a coincidence in front of a
     client is the failure this table removes. Whole library, most specific rule first, and an
     exercise that is not in the table is refused instead of guessed. */
  var EX_JOINT = [
    ["LEG CURL", "الركبة"], ["LEG EXTENSION", "الركبة"], ["LEG PRESS", "الركبة"], ["HACK SQUAT", "الركبة"],
    ["BULGARIAN", "الركبة"], ["LUNGE", "الركبة"], ["SQUAT", "الركبة"], ["STEP UP", "الركبة"],
    ["LEG RAISE", "الورك"], ["DEADLIFT", "الورك"], ["RDL", "الورك"], ["ROMANIAN", "الورك"],
    ["HIP THRUST", "الورك"], ["GOOD MORNING", "الورك"], ["SWING", "الورك"], ["HYPEREXTENSION", "الورك"],
    ["BENCH", "الكوع"], ["PUSH UP", "الكوع"], ["PUSHUP", "الكوع"], ["PRESS", "الكوع"],
    ["ROW", "الكوع"], ["PULLDOWN", "الكوع"], ["PULL UP", "الكوع"], ["PULLUP", "الكوع"],
    ["CHIN UP", "الكوع"], ["CURL", "الكوع"], ["DIP", "الكوع"], ["FLY", "الكوع"], ["RAISE", "الكوع"],
    ["EXTENSION", "الكوع"], ["TRICEP", "الكوع"], ["BICEP", "الكوع"], ["LAT ", "الكوع"],
    ["FACE PULL", "الكوع"], ["UPRIGHT ROW", "الكوع"],
    ["سكوات", "الركبة"], ["لانج", "الركبة"], ["رفعة ميتة", "الورك"], ["بنش", "الكوع"],
    ["سحب", "الكوع"], ["ضغط", "الكوع"], ["بايسبس", "الكوع"], ["ترايسبس", "الكوع"]
  ];
  function jointForExercise(name) {
    var s = String(name == null ? "" : name).toUpperCase()
      .replace(/[أإآ]/g, "ا").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return null;
    for (var i = 0; i < EX_JOINT.length; i++) if (s.indexOf(EX_JOINT[i][0]) >= 0) return EX_JOINT[i][1];
    return null;
  }
  var MINV = 0.4;
  /* below this the shoulders are too close together in the frame for the span to say anything about rotation */
  var TURN_MIN_SPAN = 0.06;
  /* House rule for every doubt check in this file: never let it silently delete measured output. When
     something looks wrong, degrade the specific span or mark it, and only fall back to a whole-clip
     verdict for the case the check was built for. Measured on real clips, in order: zeroing the whole
     count on a turning guess deleted five good reps on a side-on lat pulldown; doubting only the
     collapsed stretch then counted five phantom reps on a rotating selfie; a floor on the span plus the
     whole-clip verdict is the version that has been measured to get both right. */
  var TURN_RULE = "degrade the span, never the measured count";

  function pts(lms, ar) {
    var f = function (i) { var p = lms[i]; return p && (p[2] == null ? 1 : p[2]) >= MINV ? { x: p[0] * ar, y: p[1] } : null; };
    var mid = function (a, b) { return (a && b) ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a || b || null); };
    return { f: f, mid: mid };
  }
  function frameAnalyze(lms, ar) {
    var P = pts(lms, ar), f = P.f, mid = P.mid;
    var sh = mid(f(11), f(12)), hp = mid(f(23), f(24));
    if (!sh || !hp) return null;
    var trunk = Math.hypot(sh.x - hp.x, sh.y - hp.y);
    if (trunk < 0.02) return null;
    var pt = function (k) { return k === "sh" ? sh : k === "hp" ? hp : f(k); };
    var M = 0, cx = 0, cy = 0, segC = [];
    SEG.forEach(function (s) {
      var c = mid(pt(s[1]), pt(s[2])); segC.push(c);
      if (c) { M += s[0]; cx += s[0] * c.x; cy += s[0] * c.y; }
    });
    if (M < 0.5) return null;
    var com = { x: cx / M, y: cy / M };
    var feet = [27, 28, 29, 30, 31, 32].map(f).filter(Boolean);
    var bos = feet.length ? [Math.min.apply(0, feet.map(function (p) { return p.x; })), Math.max.apply(0, feet.map(function (p) { return p.x; }))] : null;
    var dist = function (idx) {
      var m = 0, x = 0;
      idx.forEach(function (i) { var c = segC[i]; if (c) { m += SEG[i][0]; x += SEG[i][0] * c.x; } });
      return m > 0 ? { m: m, x: x / m } : null;
    };
    var defs = [["الكوع", 13, dist([4])], ["الكوع", 14, dist([5])], ["الكتف", 11, dist([2, 4])], ["الكتف", 12, dist([3, 5])],
      ["الركبة", 25, dist([8, 10])], ["الركبة", 26, dist([9, 11])],
      ["الورك", 23, dist([1, 0, 2, 3, 4, 5])], ["الورك", 24, dist([1, 0, 2, 3, 4, 5])]];
    var torques = [];
    defs.forEach(function (d, i) {
      var J = f(d[1]); if (!J || !d[2]) return;
      torques.push({ name: d[0], side: i % 2, val: Math.abs(d[2].x - J.x) * d[2].m / trunk * 100 });
    });
    var off = null, inside = null;
    if (bos) { var c0 = (bos[0] + bos[1]) / 2; off = (com.x - c0) / trunk * 100; inside = com.x >= bos[0] && com.x <= bos[1]; }
    return { trunk: trunk, com: com, off: off, inside: inside, torques: torques, sh: sh, hp: hp };
  }
  function ang(lms, a, b, c) {
    var A = lms[a], B = lms[b], C = lms[c]; if (!A || !B || !C) return null;
    if (Math.min(A[2] == null ? 1 : A[2], B[2] == null ? 1 : B[2], C[2] == null ? 1 : C[2]) < MINV) return null;
    var d = Math.abs((Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(A[1] - B[1], A[0] - B[0])) * 180 / Math.PI);
    return d > 180 ? 360 - d : d;
  }
  function stats(a) {
    if (!a.length) return null;
    var mn = Infinity, mx = -Infinity, s = 0;
    a.forEach(function (v) { if (v < mn) mn = v; if (v > mx) mx = v; s += v; });
    return { min: mn, max: mx, avg: s / a.length, n: a.length };
  }
  function smooth(a, k) { // moving average that skips nulls
    return a.map(function (_, i) {
      var s = 0, n = 0;
      for (var j = Math.max(0, i - k); j <= Math.min(a.length - 1, i + k); j++) if (a[j] != null) { s += a[j]; n++; }
      return n ? s / n : null;
    });
  }

  function summarize(track, opts) {
    var fr = (track && track.frames) || [], ar = (track && track.ar) || 0.5625;
    var out = { frames: fr.length, dur: 0, angles: [], torque: [], reps: null, gravity: null, intensity: null, primary: null };
    if (!fr.length) return out;
    /* which joint to measure comes from the exercise, never from the clip */
    var want = jointForExercise(opts && opts.exercise) || jointForExercise(opts && opts.exerciseAlt);
    out.joint = want || null;
    out.dur = fr[fr.length - 1].t - fr[0].t;

    /* Framing. A clip that cuts between shots, or that loses the torso and hips, is a technique
       reference and not a set: close-up inserts poison the joint series for the whole clip. Shot
       breaks are read from the body box (shoulders to hips): a jump in its size or its centre
       between two frames is a cut. The longest continuous shot keeps its angles; the count is
       refused rather than invented. */
    var vis = function (p) { return p ? (p[2] == null ? 1 : p[2]) : 0; };
    var torsoOK = fr.map(function (f) { return vis(f.lms[11]) >= MINV && vis(f.lms[12]) >= MINV && vis(f.lms[23]) >= MINV && vis(f.lms[24]) >= MINV; });
    var boxes = fr.map(function (f) {
      var xs = [], ys = [];
      [11, 12, 23, 24].forEach(function (k) { var p = f.lms[k]; if (p && vis(p) >= MINV) { xs.push(p[0] * ar); ys.push(p[1]); } });
      if (xs.length < 3) return null;
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      return { s: Math.max(x1 - x0, y1 - y0), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    });
    var breaks = 0, segs = [], segStart = 0;
    for (var bi = 1; bi < boxes.length; bi++) {
      var ba = boxes[bi - 1], bb = boxes[bi], jump = false;
      if (ba && bb && ba.s > 0.02) {
        if (Math.abs(bb.s - ba.s) / ba.s > 0.45) jump = true;
        if (Math.abs(bb.cx - ba.cx) > 0.3 || Math.abs(bb.cy - ba.cy) > 0.3) jump = true;
      }
      if (jump) { breaks++; segs.push([segStart, bi - 1]); segStart = bi; }
    }
    segs.push([segStart, fr.length - 1]);
    var missing = torsoOK.filter(function (x) { return !x; }).length;
    out.framing = { breaks: breaks, torsoMissingPct: fr.length ? Math.round(missing / fr.length * 100) : 0 };
    var montage = breaks >= 2;
    if (montage) {
      var longest = segs[0];
      segs.forEach(function (sg) { if (sg[1] - sg[0] > longest[1] - longest[0]) longest = sg; });
      out.framing.montage = true;
      out.framing.segments = segs.length;
      out.framing.wideFrom = Math.round(fr[longest[0]].t * 100) / 100;
      out.framing.wideTo = Math.round(fr[longest[1]].t * 100) / 100;
      out.techniqueOnly = true;
      fr = fr.slice(longest[0], longest[1] + 1);
    }

    /* angles per joint and side */
    var series = {}; // key -> [value per frame]
    JOINTS.forEach(function (j) {
      [[j[1], j[2], j[3], 0], [j[4], j[5], j[6], 1]].forEach(function (q) {
        series[j[0] + "|" + q[3]] = fr.map(function (f) { return ang(f.lms, q[0], q[1], q[2]); });
      });
    });
    JOINTS.forEach(function (j) {
      [0, 1].forEach(function (s) {
        var st = stats(series[j[0] + "|" + s].filter(function (v) { return v != null; }));
        if (st && st.n >= 3) out.angles.push({ name: j[0], side: s, min: st.min, max: st.max, avg: st.avg, rom: st.max - st.min, n: st.n });
      });
    });

    /* per-frame analysis */
    var an = fr.map(function (f) { return frameAnalyze(f.lms, ar); });

    /* torque: peak + average per joint+side */
    var tq = {};
    an.forEach(function (A, i) {
      if (!A) return;
      A.torques.forEach(function (q) {
        var k = q.name + "|" + q.side; (tq[k] = tq[k] || []).push({ v: q.val, t: fr[i].t });
      });
    });
    Object.keys(tq).forEach(function (k) {
      var arr = tq[k]; if (arr.length < 3) return;
      var pk = arr.reduce(function (m, x) { return x.v > m.v ? x : m; }, arr[0]);
      var avg = arr.reduce(function (s, x) { return s + x.v; }, 0) / arr.length;
      var p = k.split("|");
      out.torque.push({ name: p[0], side: +p[1], peak: pk.v, peakT: pk.t, avg: avg });
    });

    /* gravity line: COM versus base of support */
    var ins = 0, tot = 0, offs = [], worst = null;
    an.forEach(function (A, i) {
      if (!A || A.inside == null) return;
      tot++; if (A.inside) ins++;
      offs.push(Math.abs(A.off));
      if (!worst || Math.abs(A.off) > Math.abs(worst.off)) worst = { off: A.off, t: fr[i].t };
    });
    if (tot >= 3) {
      var pct = ins / tot * 100;
      out.gravity = { insidePct: pct, avgOff: offs.reduce(function (s, v) { return s + v; }, 0) / offs.length, worst: worst, frames: tot,
        label: pct >= 85 ? "ثابت" : pct >= 60 ? "متوسط" : "مايل", tone: pct >= 85 ? "ok" : pct >= 60 ? "mid" : "bad" };
    }

    /* intensity: mean limb speed in trunk-lengths per second */
    var sp = [];
    for (var i = 1; i < fr.length; i++) {
      var A = an[i], a = fr[i], p = fr[i - 1], v = null;
      if (A && a.t > p.t) {
        var s = 0, n = 0;
        [15, 16, 27, 28].forEach(function (k) {
          var u = a.lms[k], w = p.lms[k];
          if (u && w && (u[2] == null ? 1 : u[2]) > MINV && (w[2] == null ? 1 : w[2]) > MINV) {
            s += Math.hypot((u[0] - w[0]) * ar, u[1] - w[1]) / A.trunk / (a.t - p.t); n++;
          }
        });
        if (n) v = s / n;
      }
      sp.push(v);
    }
    var spv = sp.filter(function (v) { return v != null; });
    if (spv.length >= 3) {
      var sorted = spv.slice().sort(function (x, y) { return x - y; });
      var avgS = spv.reduce(function (s, v) { return s + v; }, 0) / spv.length;
      var p90 = sorted[Math.floor(sorted.length * 0.9)];
      out.intensity = { avg: avgS, peak: p90, level: avgS < 0.35 ? 0 : avgS < 0.9 ? 1 : avgS < 1.6 ? 2 : 3,
        label: ["خفيفة", "متوسطة", "عالية", "قصوى"][avgS < 0.35 ? 0 : avgS < 0.9 ? 1 : avgS < 1.6 ? 2 : 3] };
    }

    /* Which side to read. A mirror or a bad angle leaves one arm far less visible than the other, and
       averaging the two mixes a clean reading with a guess. The side is now locked for the whole clip
       by median visibility: flipping side inside one rep measures the left elbow against the right one
       between frames, and that by itself produces a 150 to 160 degree swing that is not a movement.
       The one exception is a sustained loss of the chosen side, never a single frame, and every switch
       is timestamped so a jump in the series can be traced to a switch instead of guessed at. */
    var JVI = { "الركبة": [[23, 25, 27], [24, 26, 28]], "الكوع": [[11, 13, 15], [12, 14, 16]], "الورك": [[11, 23, 25], [12, 24, 26]] };
    var lmsVis = function (lms, ix) { var m = 1; for (var k = 0; k < ix.length; k++) { var p = lms[ix[k]]; m = Math.min(m, p ? (p[2] == null ? 1 : p[2]) : 0); } return m; };
    var SIDE_MIN = 0.5;      /* below this the chosen side is not readable on that frame */
    var SIDE_LOW_SEC = 0.75; /* it has to stay unreadable this long before a switch is allowed */
    var medianOf = function (arr) {
      var v = arr.filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; });
      return v.length ? v[Math.floor(v.length / 2)] : 0;
    };
    var cand = [];
    ["الركبة", "الكوع", "الورك"].forEach(function (nm) {
      var a0 = series[nm + "|0"], a1 = series[nm + "|1"];
      if (!a0) return;
      var ix = JVI[nm] || [];
      var vL = fr.map(function (f) { return ix.length ? lmsVis(f.lms, ix[0]) : 1; });
      var vR = fr.map(function (f) { return ix.length ? lmsVis(f.lms, ix[1]) : 1; });
      var cur = medianOf(vL) >= medianOf(vR);
      var sideOf = new Array(fr.length), switches = [], lowAt = -1;
      for (var i = 0; i < fr.length; i++) {
        var vc = cur ? vL[i] : vR[i];
        if (vc < SIDE_MIN) { if (lowAt < 0) lowAt = i; } else lowAt = -1;
        if (lowAt >= 0 && fr[i].t - fr[lowAt].t >= SIDE_LOW_SEC) {
          var vo = cur ? vR[i] : vL[i];
          if (vo >= SIDE_MIN) { cur = !cur; switches.push({ t: Math.round(fr[lowAt].t * 100) / 100, side: cur ? "شمال" : "يمين" }); lowAt = -1; }
        }
        sideOf[i] = cur;
      }
      var visSum = 0, visN = 0, leftN = 0, clearN = 0;
      var comb = a0.map(function (v, i) {
        var w = a1 ? a1[i] : null, L = sideOf[i];
        var pick = L ? v : w, vv = L ? vL[i] : vR[i];
        if (vv >= SIDE_MIN) clearN++;
        if (pick != null) { visSum += vv; visN++; if (L) leftN++; }
        return pick;
      });
      var sm = smooth(comb, 1), vals = sm.filter(function (v) { return v != null; });
      var st = stats(vals);
      if (st && st.n >= 6) cand.push({ name: nm, sm: sm, st: st, rom: st.max - st.min,
        side: leftN >= (visN - leftN) ? "شمال" : "يمين", vis: visN ? Math.round(visSum / visN * 100) / 100 : null,
        switches: switches,
        /* the joint is only countable while the side we picked is actually readable */
        readFrac: fr.length ? clearN / fr.length : 0,
        turning: fr.length ? (clearN / fr.length) < 0.6 : true });
    });
    if (want) cand = cand.filter(function (c) { return c.name === want; });
    /* Shoulder-span collapse still gets measured, but it is reported as bodyTurn instead of deleting a
       count. The check now judges the joint that is actually measured on the side that was actually
       picked: if the knee is readable at 0.66 to 0.94, the shoulder leaving frame says nothing about
       whether the knee is countable. A guard that refuses well-shot clips while the measured joint is
       plainly visible is not protecting anyone, it is deleting output. */
    var spans = [];
    fr.forEach(function (f, i) {
      var a = f.lms[11], b = f.lms[12];
      if (a && b && Math.min(a[2] == null ? 1 : a[2], b[2] == null ? 1 : b[2]) >= MINV) spans.push({ i: i, w: Math.abs(a[0] - b[0]) });
    });
    var bodyTurn = false;
    if (spans.length >= 6) {
      var ws = spans.map(function (x) { return x.w; }).sort(function (x, y) { return x - y; });
      var s10 = ws[Math.floor(ws.length * 0.1)], s90 = ws[Math.floor(ws.length * 0.9)];
      if (s90 >= TURN_MIN_SPAN && s90 > 0 && s10 / s90 < 0.45) bodyTurn = true;
    }
    /* Plausibility: a joint cannot travel further than its own anatomy. A rep whose travel is past that
       is a broken series, not a measurement, so it is refused instead of printed. Smoke alarm only. */
    var MAXTRAVEL = { "الركبة": 120, "الكوع": 160, "الورك": 130 };
    var repClear = function () { return true; };
    var JV = { "الركبة": [23, 25, 27], "الكوع": [11, 13, 15], "الورك": [11, 23, 25] };
    var repVis = function (name, i0, i1) {
      var ix = JV[name] || [], sum = 0, n = 0;
      for (var k = i0; k <= i1; k++) {
        var f = fr[k]; if (!f || !f.lms) continue;
        ix.forEach(function (j) { var q = f.lms[j]; if (q) { sum += (q[2] == null ? 1 : q[2]); n++; } });
      }
      return n ? sum / n : 1;
    };
    var cycles = function (c) {
      var reps = [];
      c.broken = false;
      if (c.rom < 25) return reps;
      var lo = c.st.min + c.rom * 0.35, hi = c.st.max - c.rom * 0.35;
      /* A rep starts at the top of the movement, not at whichever frame first happened to be high.
         Starting at the crossing let the setup and the unrack fold into the first descent: on a real
         48 second clip that produced a single 21 second "rep" followed by six true ones. The start is
         now the highest frame of the high stretch before the descent, so a plateau before the first
         rep belongs to no rep at all. */
      var state = null, startI = 0, hiMaxI = 0, hiMaxV = -Infinity, lastHiI = 0, minV = Infinity, minI = 0;
      c.sm.forEach(function (v, i) {
        if (v == null) return;
        if (state == null) {
          if (v >= hi) { state = "high"; hiMaxI = i; hiMaxV = v; lastHiI = i; }
          else if (v <= lo) { state = "low"; minV = v; minI = i; }
          return;
        }
        if (state === "high") {
          if (v > hiMaxV) { hiMaxV = v; hiMaxI = i; }
          /* The rep starts at the LAST frame still at the top, not the highest one. On a clip that
             holds the lockout for seconds the highest frame sits at the beginning of the hold, which
             made a 2.5 second rep look 6.7 seconds long and the length filter then deleted it. */
          if (v >= hi) lastHiI = i;
          if (v <= lo) { state = "low"; startI = lastHiI; minV = v; minI = i; }
        } else {
          if (v < minV) { minV = v; minI = i; }
          if (v >= hi) {
            reps.push({ t0: fr[startI].t, t1: fr[i].t, tBottom: fr[minI].t, bottom: minV, dur: fr[i].t - fr[startI].t, down: fr[minI].t - fr[startI].t, up: fr[i].t - fr[minI].t, i0: startI, i1: i });
            state = "high"; hiMaxI = i; hiMaxV = v; lastHiI = i; minV = v; minI = i;
          }
        }
      });
      /* A rep has to have a descent. When a clip opens with the joint already at the bottom the state
         machine used to emit a sub-second "rep" with down = 0 (start and bottom on the same frame):
         that fragment is why the same clip counted 7 on one scan and 8 on the next. */
      /* Every filter below is counted, not silent. Two of them had already been caught deleting
         real reps (the rotation guard and the length filter), so the pass now reports what it threw
         away instead of quietly shortening the set. */
      var drop = { flat: 0, short: 0, nodescent: 0, lowvis: 0, travel: 0 };
      var kept = reps.filter(function (r) {
        /* A bottom under 25 degrees on a knee or an elbow is not a position a human reaches: the
           series has collapsed at the deepest point. That is a fault in the reading, not proof the
           rep did not happen, so the rep stays and is flagged deep instead of being deleted. It is
           the third filter caught deleting real reps, on his own clip and on the bench reference. */
        if (r.bottom < 15) { drop.flat++; c.deepN = (c.deepN || 0) + 1; return false; }
        if (r.bottom < 25) { r.deep = true; c.deepN = (c.deepN || 0) + 1; }
        if (r.dur < 0.6) { drop.short++; return false; }
        if (r.down < 0.15) { drop.nodescent++; return false; }
        if (repVis(c.name, r.i0, r.i1) < 0.5) { drop.lowvis++; return false; }
        return true;
      });
      /* A rep far longer than the set's own rhythm is flagged, not deleted: the start is now taken
         from the last frame at the top, which is the honest re-derivation, and if it still looks long
         the count keeps it and says so. Only a set where every rep is long is refused as broken. */
      if (kept.length >= 3) {
        var ds = kept.map(function (r) { return r.dur; }).sort(function (a, b) { return a - b; });
        var med = ds[Math.floor(ds.length / 2)];
        kept.forEach(function (r) { if (r.dur > med * 2.5) { r.long = true; c.longN = (c.longN || 0) + 1; } });
        if (kept.every(function (r) { return r.long; })) { c.broken = true; return []; }
      }
      var maxT = MAXTRAVEL[c.name] || 160, found = kept.length, impl = 0;
      kept = kept.filter(function (r) {
        var mx = -Infinity, mn = Infinity;
        for (var k = r.i0; k <= r.i1; k++) { var v = c.sm[k]; if (v == null) continue; if (v > mx) mx = v; if (v < mn) mn = v; }
        r.travel = (mx > mn) ? Math.round(mx - mn) : 0;
        if (r.travel > maxT) { impl++; drop.travel++; return false; }
        return true;
      });
      c.dropped = drop; c.found = found; c.implausible = impl; c.maxTravel = maxT;
      /* A series that keeps landing on angles the joint cannot reach is not tracking that joint at
         all. Judged on the shape of the whole set, not one reading: when more than a third of the
         cycles bottom out at an impossible angle the count is refused and the reason names the joint.
         Measured on the bench reference (two of three cycles bottom under 25 degrees, range 170) and
         on his clip (one of nine, range 174, count verified by hand at nine). */
      if (reps.length && (c.deepN || 0) / reps.length > 0.34) { c.unusable = true; return []; }
      if (found && impl / found > 0.5) { c.broken = true; return []; }
      return kept;
    };
    var best = null;
    cand.forEach(function (c) {
      var rp = c.turning ? [] : cycles(c);
      if (!best || rp.length > best.reps.length || (rp.length === best.reps.length && c.rom > best.c.rom)) best = { c: c, reps: rp };
    });
    var P = best ? best.c : null;
    if (P) {
      out.primary = { name: P.name, rom: P.rom, sm: P.sm, t: fr.map(function (f) { return f.t; }) };
      var reps = best.reps;
      var res = { name: P.name, count: reps.length, list: reps, rom: P.rom, turning: P.turning, bodyTurn: bodyTurn,
        side: P.side, vis: P.vis, sideSwitches: P.switches, readFrac: Math.round(P.readFrac * 100) / 100,
        dropped: P.dropped || null, longReps: P.longN || 0, deepReps: P.deepN || 0 };
      if (!reps.length) {
        res.reason = P.unusable ? ("مفصل " + P.name + " مش متتبَّع في الفيديو ده — القراية بتوصل لزوايا مستحيلة، فالعدد مش موثوق. صوّر من الجانب والجسم كله في الكادر.")
          : P.broken ? ("سلسلة الزاوية على " + P.name + " بتتحرك أكتر من اللي المفصل يقدر عليه (أكتر من " + P.maxTravel + "°) — دي قراية مكسورة مش عدد.")
          : P.turning ? ("المفصل اللي بنقيسه (" + P.name + ") مش ظاهر كفاية في جزء كبير من الفيديو، فمقدرناش نأكد دورة كاملة.")
          : P.rom < 25 ? ("المفصل اللي بنقيسه (" + P.name + ") اتحرك " + n0(P.rom) + "° بس — أقل من اللازم لعدّ عدّة.")
          : "مفيش دورة كاملة (نزول وطلوع) واضحة على " + P.name + " في الفيديو ده.";
      }
      if (reps.length) {
        var bs = reps.map(function (r) { return r.bottom; });
        var bavg = bs.reduce(function (s, v) { return s + v; }, 0) / bs.length;
        var sd = Math.sqrt(bs.reduce(function (s, v) { return s + (v - bavg) * (v - bavg); }, 0) / bs.length);
        res.avgDur = reps.reduce(function (s, r) { return s + r.dur; }, 0) / reps.length;
        res.avgBottom = bavg;
        res.consistency = Math.max(0, Math.min(100, 100 - sd / Math.max(10, P.rom) * 100 * 2));
        res.avgDown = reps.reduce(function (s, r) { return s + r.down; }, 0) / reps.length;
        res.avgUp = reps.reduce(function (s, r) { return s + r.up; }, 0) / reps.length;
        /* A hole between two reps wider than the set's own rhythm is a question, not a rest: twice now
           a real rep has been found by eye inside one. Report the window instead of leaving it to be
           noticed. */
        if (reps.length >= 2) {
          var durs = reps.map(function (r) { return r.dur; }).sort(function (a2, b2) { return a2 - b2; });
          var medRep = durs[Math.floor(durs.length / 2)];
          res.gaps = [];
          for (var gi = 1; gi < reps.length; gi++) {
            var g = reps[gi].t0 - reps[gi - 1].t1;
            if (g > medRep * 1.5) res.gaps.push({ from: Math.round(reps[gi - 1].t1 * 100) / 100, to: Math.round(reps[gi].t0 * 100) / 100, sec: Math.round(g * 100) / 100 });
          }
        }
        if (P.implausible) res.note = "شيلنا " + P.implausible + " عدّة سلسلتها مكسورة (حركة أكتر من " + P.maxTravel + "°).";
      }
      out.reps = res;
      if (montage) { out.reps = { name: P.name, count: 0, list: [], rom: P.rom, turning: false, side: P.side, vis: P.vis, techniqueOnly: true,
        reason: "الفيديو متقطع (مشاهد مقربة) — ده مرجع تقنية مش مجموعة كاملة، فمش بنعدّ عليه. الزوايا تحت محسوبة على أطول مشهد بس." }; }
    } else {
      out.reps = { name: want || null, count: 0, list: [], rom: null, turning: false, side: null, vis: null,
        reason: !want
          ? "التمرين مش متسجل على الفيديو، فمش هنخمّن المفصل المسؤول. سجّل اسم التمرين ونعدّ تاني."
          : ("مفيش قراية كفاية لمفصل " + want + " في الفيديو ده — العدد مش مؤكد، ومش بنخمّن.") };
    }
    return out;
  }

  /* ---------- view ---------- */
  var CSS = "" +
    ".mpr-sheet{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:rgba(3,7,18,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:mprFade .35s ease}" +
    ".mpr-sheet>.mpr{margin-top:auto;max-height:92vh;overflow:auto;border-radius:26px 26px 0 0;animation:mprUp .55s cubic-bezier(.2,.9,.25,1)}" +
    "@media(min-width:900px){.mpr-sheet>.mpr{margin:auto;width:min(980px,94vw);border-radius:26px}}" +
    ".mpr{direction:rtl;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;color:#E5EEF9;padding:18px 16px 28px;background:radial-gradient(120% 80% at 80% -10%,rgba(56,189,248,.20),transparent 60%),radial-gradient(90% 70% at 0% 110%,rgba(34,197,94,.16),transparent 60%),#070D1A;border:1px solid rgba(56,189,248,.28);box-shadow:0 0 60px rgba(56,189,248,.18),inset 0 0 0 1px rgba(255,255,255,.03);box-sizing:border-box}" +
    ".mpr *{box-sizing:border-box}" +
    ".mpr-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}" +
    ".mpr-title{font-size:19px;font-weight:900;letter-spacing:.2px;display:flex;align-items:center;gap:8px}" +
    ".mpr-title i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#22C55E;box-shadow:0 0 12px #22C55E;animation:mprPulse 1.6s infinite}" +
    ".mpr-x{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;border-radius:12px;padding:6px 12px;font-size:15px;cursor:pointer}" +
    ".mpr-hero{display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-bottom:12px}" +
    "@media(max-width:560px){.mpr-hero{grid-template-columns:1fr}}" +
    ".mpr-card{position:relative;border-radius:20px;padding:14px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.09);overflow:hidden;opacity:0;transform:translateY(14px);animation:mprIn .6s cubic-bezier(.2,.9,.25,1) forwards;animation-delay:var(--d,0s)}" +
    ".mpr-card:before{content:'';position:absolute;inset:-1px;border-radius:inherit;background:conic-gradient(from var(--a,0deg),transparent 0 70%,rgba(56,189,248,.55) 85%,transparent 100%);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);padding:1px;animation:mprSpin 6s linear infinite;pointer-events:none}" +
    "@property --a{syntax:'<angle>';inherits:false;initial-value:0deg}" +
    ".mpr-h{font-size:13px;font-weight:800;color:#93C5FD;margin-bottom:10px;display:flex;align-items:center;gap:6px}" +
    ".mpr-big{font-size:74px;line-height:1;font-weight:900;color:#fff;text-shadow:0 0 28px rgba(56,189,248,.8),0 0 60px rgba(56,189,248,.35)}" +
    ".mpr-bigl{font-size:15px;font-weight:700;color:#BAE6FD;margin-top:4px}" +
    ".mpr-kv{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".mpr-chip{background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.3);border-radius:12px;padding:6px 10px;font-size:12.5px;font-weight:700}" +
    ".mpr-chip b{color:#fff;font-size:15px;margin-inline-start:4px}" +
    ".mpr-ring{display:flex;align-items:center;gap:14px}" +
    ".mpr-ring svg{width:112px;height:112px;flex:none;filter:drop-shadow(0 0 10px var(--c,#22C55E))}" +
    ".mpr-ring .tr{stroke:rgba(255,255,255,.1)}.mpr-ring .fg{stroke:var(--c,#22C55E);stroke-linecap:round;transition:stroke-dashoffset 1.4s cubic-bezier(.2,.9,.25,1)}" +
    ".mpr-ring .num{font-size:25px;font-weight:900;fill:#fff}" +
    ".mpr-lbl{font-size:22px;font-weight:900;color:var(--c,#22C55E);text-shadow:0 0 14px var(--c,#22C55E)}" +
    ".mpr-note{font-size:12px;color:#94A3B8;line-height:1.55;margin-top:6px}" +
    ".mpr-tone-ok{--c:#22C55E}.mpr-tone-mid{--c:#FACC15}.mpr-tone-bad{--c:#F43F5E}" +
    ".mpr-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}" +
    "@media(max-width:700px){.mpr-grid{grid-template-columns:1fr}}" +
    ".mpr-wide{grid-column:1/-1}" +
    ".mpr-row{display:grid;grid-template-columns:112px 1fr 84px;gap:8px;align-items:center;margin:7px 0;font-size:12.5px}" +
    ".mpr-row .nm{font-weight:800;color:#E2E8F0;white-space:nowrap}" +
    ".mpr-bar{position:relative;height:12px;border-radius:8px;background:rgba(255,255,255,.07);overflow:hidden}" +
    ".mpr-bar i{position:absolute;top:0;bottom:0;border-radius:8px;width:0;background:linear-gradient(90deg,#0EA5E9,#38BDF8,#A7F3D0);box-shadow:0 0 12px rgba(56,189,248,.7);transition:width 1.1s cubic-bezier(.2,.9,.25,1)}" +
    ".mpr-bar.t i{background:linear-gradient(90deg,#F59E0B,#F43F5E);box-shadow:0 0 12px rgba(244,63,94,.6)}" +
    ".mpr-row .vl{text-align:left;direction:ltr;font-weight:900;color:#fff;white-space:nowrap}" +
    ".mpr-sub{font-size:11px;color:#94A3B8;font-weight:600}" +
    ".mpr-reps{display:flex;flex-direction:column;gap:6px;margin-top:10px}" +
    ".mpr-rep{display:grid;grid-template-columns:38px 1fr auto auto;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);cursor:pointer;font-size:12.5px;transition:background .2s,transform .2s}" +
    ".mpr-rep:hover,.mpr-rep:active{background:rgba(56,189,248,.16);transform:scale(1.01)}" +
    ".mpr-rep .n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:#0EA5E9;color:#031322;box-shadow:0 0 12px rgba(14,165,233,.8)}" +
    ".mpr-rep b{color:#fff}" +
    ".mpr-spark{width:100%;height:96px;display:block}" +
    ".mpr-spark .ln{fill:none;stroke:#38BDF8;stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 0 5px #38BDF8);stroke-dasharray:var(--len,2000);stroke-dashoffset:var(--len,2000);animation:mprDraw 2s ease-out .4s forwards}" +
    ".mpr-spark .dot{fill:#22C55E;filter:drop-shadow(0 0 6px #22C55E)}" +
    ".mpr-gauge{display:flex;gap:6px;margin-top:10px}" +
    ".mpr-gauge span{flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.08);transition:background .5s,box-shadow .5s}" +
    ".mpr-gauge span.on{box-shadow:0 0 14px currentColor}" +
    ".mpr-empty{padding:22px;text-align:center;color:#94A3B8;font-weight:700}" +
    ".mpr-foot{margin-top:12px;font-size:11.5px;color:#64748B;line-height:1.6}" +
    "@keyframes mprIn{to{opacity:1;transform:none}}" +
    "@keyframes mprUp{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}" +
    "@keyframes mprFade{from{opacity:0}to{opacity:1}}" +
    "@keyframes mprPulse{50%{transform:scale(1.5);opacity:.55}}" +
    "@keyframes mprSpin{to{--a:360deg}}" +
    "@keyframes mprDraw{to{stroke-dashoffset:0}}";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n0(v) { return Math.round(v); }
  function n1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style"); s.id = CSS_ID; s.textContent = CSS; document.head.appendChild(s);
  }
  function ring(pct, tone, caption) {
    var r = 46, C = 2 * Math.PI * r;
    return '<svg viewBox="0 0 112 112"><circle class="tr" cx="56" cy="56" r="' + r + '" fill="none" stroke-width="10"/>' +
      '<circle class="fg" cx="56" cy="56" r="' + r + '" fill="none" stroke-width="10" transform="rotate(-90 56 56)" stroke-dasharray="' + C.toFixed(1) +
      '" stroke-dashoffset="' + C.toFixed(1) + '" data-to="' + (C * (1 - pct / 100)).toFixed(1) + '"/>' +
      '<text class="num" x="56" y="63" text-anchor="middle" data-count="' + n0(pct) + '" data-suf="٪">0٪</text></svg>';
  }
  function spark(P, reps) {
    var W = 320, H = 96, pad = 8, t = P.t, v = P.sm;
    var idx = []; v.forEach(function (x, i) { if (x != null) idx.push(i); });
    if (idx.length < 2) return "";
    var t0 = t[0], t1 = t[t.length - 1] || 1, vmin = Infinity, vmax = -Infinity;
    idx.forEach(function (i) { vmin = Math.min(vmin, v[i]); vmax = Math.max(vmax, v[i]); });
    var X = function (tt) { return pad + (tt - t0) / Math.max(0.001, t1 - t0) * (W - 2 * pad); };
    var Y = function (a) { return pad + (1 - (a - vmin) / Math.max(1, vmax - vmin)) * (H - 2 * pad); };
    var d = idx.map(function (i, k) { return (k ? "L" : "M") + X(t[i]).toFixed(1) + " " + Y(v[i]).toFixed(1); }).join(" ");
    var dots = (reps || []).map(function (r) { return '<circle class="dot" cx="' + X(r.tBottom).toFixed(1) + '" cy="' + Y(r.bottom).toFixed(1) + '" r="4.5"/>'; }).join("");
    return '<svg class="mpr-spark" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" data-t0="' + t0 + '" data-t1="' + t1 + '"><path class="ln" d="' + d + '" style="--len:' + Math.ceil(W * 3) + '"/>' + dots + "</svg>";
  }

  function build(S) {
    var h = "", d = 0, delay = function () { d += 0.09; return "--d:" + d.toFixed(2) + "s"; };
    if (!S.frames || S.frames < 3) return '<div class="mpr-empty">مفيش نتيجة تحليل لسه. دوس 🤖 تحليل الأول</div>';
    var R = S.reps, G = S.gravity, I = S.intensity;
    /* hero */
    h += '<div class="mpr-hero">';
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🔁 ملخص العدّات</div>';
    if (R && R.count) {
      h += '<div class="mpr-big" data-count="' + R.count + '">0</div><div class="mpr-bigl">عدّة (' + esc(R.name) + ')</div><div class="mpr-kv">' +
        '<span class="mpr-chip">متوسط العدّة<b>' + n1(R.avgDur) + 'ث</b></span>' +
        '<span class="mpr-chip">نزول<b>' + n1(R.avgDown) + 'ث</b></span><span class="mpr-chip">طلوع<b>' + n1(R.avgUp) + 'ث</b></span>' +
        '<span class="mpr-chip">أعمق زاوية<b>' + n0(R.avgBottom) + '°</b></span>' +
        '<span class="mpr-chip">ثبات العدّات<b>' + n0(R.consistency) + '٪</b></span></div>';
      var cnt = [];
      if (R.dropped) {
        if (R.dropped.nodescent) cnt.push(R.dropped.nodescent + " من غير نزول");
        if (R.dropped.short) cnt.push(R.dropped.short + " أقصر من ٠.٦ ث");
        if (R.dropped.lowvis) cnt.push(R.dropped.lowvis + " المفصل مش باين");
        if (R.dropped.flat) cnt.push(R.dropped.flat + " أعمق من ٢٥°");
        if (R.dropped.travel) cnt.push(R.dropped.travel + " حركة مستحيلة");
      }
      if (R.longReps) cnt.push(R.longReps + " عدّة طويلة بشكل غريب");
      if (R.deepReps) cnt.push(R.deepReps + " عدّة المفصل مش مقروء في أعمق نقطة");
      if (cnt.length) h += '<div class="mpr-note">الفحص استبعد: ' + cnt.join(" · ") + ".</div>";
      if (R.gaps && R.gaps.length) h += '<div class="mpr-note">ممكن يكون فيه عدّة ناقصة: المسافة بين ' + n1(R.gaps[0].from) + ' و ' + n1(R.gaps[0].to) + ' ث أطول من إيقاع المجموعة (' + n1(R.gaps[0].sec) + ' ث).</div>';
    } else {
      h += '<div class="mpr-big">0</div><div class="mpr-bigl">مفيش عدّات واضحة</div><div class="mpr-note">' + ((R && R.reason) ? R.reason + " الزوايا والعزم تحت لسه شغالين. شوف الخطوات اللي فوق قبل ما تصوّر تاني." : "الحركة في الفيديو صغيرة أو الجسم مش باين كفاية. جرّب فيديو من الجنب والجسم كله باين.") + '</div>';
    }
    h += "</div>";
    h += '<div class="mpr-card mpr-tone-' + (G ? G.tone : "mid") + '" style="' + delay() + '"><div class="mpr-h">⚖️ خط الجاذبية</div>';
    if (G) {
      h += '<div class="mpr-ring">' + ring(G.insidePct, G.tone) + '<div><div class="mpr-lbl">' + G.label + '</div><div class="mpr-sub">مركز الثقل جوه قاعدة الرجلين في ' + n0(G.insidePct) + '٪ من الفيديو</div></div></div>' +
        '<div class="mpr-note">أبعد ميل: ' + n0(Math.abs(G.worst.off)) + '٪ من طول الجذع ' + (G.worst.off > 0 ? "لقدّام" : "لورا") + ' عند ' + n1(G.worst.t) + 'ث.</div>';
    } else h += '<div class="mpr-note">الرجلين مش باينين كفاية لحساب خط الجاذبية.</div>';
    h += "</div></div>";

    /* grid */
    h += '<div class="mpr-grid">';
    /* intensity */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🔥 شدة الحركة</div>';
    if (I) {
      var cols = ["#38BDF8", "#22C55E", "#FACC15", "#F43F5E"];
      h += '<div class="mpr-lbl" style="--c:' + cols[I.level] + '">' + I.label + '</div><div class="mpr-gauge">' +
        cols.map(function (c, i) { return '<span style="color:' + c + '" data-on="' + (i <= I.level ? 1 : 0) + '" data-bg="' + c + '"></span>'; }).join("") + "</div>" +
        '<div class="mpr-kv"><span class="mpr-chip">المتوسط<b>' + n1(I.avg) + '</b></span><span class="mpr-chip">القمة<b>' + n1(I.peak) + '</b></span></div>' +
        '<div class="mpr-note">السرعة بوحدة «طول الجذع في الثانية» عشان تتقارن بين الفيديوهات حتى لو الكاميرا بعيدة أو قريبة.</div>';
    } else h += '<div class="mpr-note">مفيش بيانات كفاية لحساب الشدة.</div>';
    h += "</div>";
    /* rep chart */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">📈 منحنى ' + esc(S.primary ? S.primary.name : "الزاوية") + ' والعدّات</div>' +
      (S.primary ? spark(S.primary, R && R.list) : '<div class="mpr-note">مفيش منحنى.</div>') +
      '<div class="mpr-note">النقط الخضرا هي أعمق نقطة في كل عدّة. دوس على المنحنى للانتقال في الفيديو.</div></div>';
    /* angles */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">📐 الزوايا (أقل / متوسط / أكبر)</div>';
    if (S.angles.length) {
      S.angles.forEach(function (a) {
        h += '<div class="mpr-row"><div class="nm">' + a.name + " " + SIDE[a.side] + '</div><div class="mpr-bar"><i data-l="' + (a.min / 180 * 100).toFixed(1) + '" data-w="' + ((a.max - a.min) / 180 * 100).toFixed(1) + '"></i></div><div class="vl">' + n0(a.min) + "–" + n0(a.max) + "°</div></div>";
      });
      h += '<div class="mpr-note">الشريط بيبين مدى الحركة من 0° لـ 180°. المتوسط: ' + S.angles.slice(0, 4).map(function (a) { return a.name + " " + SIDE[a.side] + " " + n0(a.avg) + "°"; }).join("، ") + "</div>";
    } else h += '<div class="mpr-note">المفاصل مش باينة كفاية.</div>';
    h += "</div>";
    /* torque */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🏋️ العزم على المفاصل (نسبي)</div>';
    if (S.torque.length) {
      var tmax = Math.max.apply(0, S.torque.map(function (q) { return q.peak; }));
      S.torque.slice().sort(function (a, b) { return b.peak - a.peak; }).forEach(function (q) {
        h += '<div class="mpr-row"><div class="nm">' + q.name + " " + SIDE[q.side] + '</div><div class="mpr-bar t"><i data-l="0" data-w="' + (q.peak / tmax * 100).toFixed(1) + '"></i></div><div class="vl">' + n0(q.peak) + '٪</div></div>';
      });
      var top = S.torque.reduce(function (m, q) { return q.peak > m.peak ? q : m; }, S.torque[0]);
      h += '<div class="mpr-note">أعلى حمل على ' + top.name + " " + SIDE[top.side] + " عند " + n1(top.peakT) + 'ث. العزم نسبي (ذراع العزم × وزن الجزء ÷ طول الجذع)، مش نيوتن متر، لأن وزن الجسم والحديد مش معروفين.</div>';
    } else h += '<div class="mpr-note">مفيش بيانات كفاية.</div>';
    h += "</div>";
    /* rep list */
    if (R && R.list.length) {
      h += '<div class="mpr-card mpr-wide" style="' + delay() + '"><div class="mpr-h">📋 تفاصيل كل عدّة (دوس للانتقال)</div><div class="mpr-reps">';
      R.list.forEach(function (r, i) {
        h += '<div class="mpr-rep" data-seek="' + r.tBottom.toFixed(2) + '"><span class="n">' + (i + 1) + '</span><span>من ' + n1(r.t0) + "ث لـ " + n1(r.t1) + 'ث</span><span>أعمق زاوية <b>' + n0(r.bottom) + '°</b></span><span>المدة <b>' + n1(r.dur) + 'ث</b></span></div>';
      });
      h += "</div></div>";
    }
    h += "</div>";
    h += '<div class="mpr-foot">الأرقام تقديرية من تحليل الفيديو على الجهاز، ومش بديل لتقييم المدرب. أفضل نتيجة بتيجي من فيديو جنبي والجسم كله باين.</div>';
    return h;
  }

  function animate(host) {
    var cnt = host.querySelectorAll("[data-count]");
    cnt.forEach(function (el) {
      var to = +el.getAttribute("data-count"), suf = el.getAttribute("data-suf") || "", t0 = performance.now(), dur = 1200;
      (function tick(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(to * e) + suf;
        if (k < 1) requestAnimationFrame(tick); else el.textContent = to + suf;
      })(t0);
    });
    setTimeout(function () {
      host.querySelectorAll(".fg").forEach(function (c) { c.setAttribute("stroke-dashoffset", c.getAttribute("data-to")); });
      host.querySelectorAll(".mpr-bar i").forEach(function (i) { i.style.insetInlineStart = i.getAttribute("data-l") + "%"; i.style.width = Math.max(2, +i.getAttribute("data-w")) + "%"; });
      host.querySelectorAll(".mpr-gauge span").forEach(function (s, k) {
        setTimeout(function () { if (s.getAttribute("data-on") === "1") { s.classList.add("on"); s.style.background = s.getAttribute("data-bg"); } }, k * 160);
      });
    }, 350);
  }

  function render(host, track, opts) {
    injectCss(); opts = opts || {};
    var S = summarize(track, opts);
    host.classList.add("mpr");
    host.innerHTML = '<div class="mpr-top"><div class="mpr-title"><i></i>نتيجة التحليل</div>' + (opts.onClose ? '<button class="mpr-x" data-x>✕ قفل</button>' : "") + "</div>" + build(S);
    var x = host.querySelector("[data-x]"); if (x) x.onclick = opts.onClose;
    host.querySelectorAll("[data-seek]").forEach(function (el) { el.onclick = function () { if (opts.onSeek) opts.onSeek(+el.getAttribute("data-seek")); }; });
    var sp = host.querySelector(".mpr-spark");
    if (sp) sp.onpointerdown = function (e) {
      var r = sp.getBoundingClientRect(), k = (e.clientX - r.left) / r.width;
      if (opts.onSeek) opts.onSeek(+sp.getAttribute("data-t0") + (+sp.getAttribute("data-t1") - +sp.getAttribute("data-t0")) * Math.max(0, Math.min(1, k)));
    };
    animate(host);
    return S;
  }
  var sheet = null;
  function close() { if (sheet) { sheet.remove(); sheet = null; } }
  function open(track, opts) {
    close(); injectCss(); opts = opts || {};
    sheet = document.createElement("div"); sheet.className = "mpr-sheet";
    var box = document.createElement("div"); sheet.appendChild(box);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
    document.body.appendChild(sheet);
    render(box, track, { onSeek: opts.onSeek, onClose: close, exercise: opts.exercise, exerciseAlt: opts.exerciseAlt });
    return summarize(track, opts);
  }
  window.MofitPoseResults = { summarize: summarize, render: render, open: open, close: close };
})();
