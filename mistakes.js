/* MOFIT automatic mistake marking (coach video tool).
   Finds the one fault that repeats most in a set and marks the frame where it happens.

   Where the numbers come from: the same measured joint series the rep counter uses
   (MofitPoseResults.summarize on the saved landmark frames). Nothing here guesses. A check
   either fires on a reading taken off that series, or it is named as not measured. A clip whose
   series is refused by the counter prints the counter's refusal instead of a fault, and a set
   with fewer than three readable reps prints nothing at all: "most common" is not a claim you
   can make from one rep.

   Limits this module states out loud, on the card, every time: the reading is a camera-plane
   joint angle at 5 to 6 frames per second, so a single frame is plus or minus 7 degrees and the
   thresholds below sit well clear of that. Bar path, elbow flare, back rounding and knee valgus
   are not in the series at all, so they are listed as not measured rather than dropped silently.

   API (window.MofitMistakes):
     analyze(track, opts)                -> finding (pure, testable)
     draw(ctx, W, H, track, finding, t)  -> paints the marker on the studio overlay canvas
     card(finding, onSeek)               -> DOM element for the studio
     section(finding)                    -> HTML for the results sheet
   opts: { exercise }   the tagged exercise name, same string the rep counter takes. */
(function () {
  "use strict";

  var TRIPLE = {
    "الركبة": [[23, 25, 27], [24, 26, 28]],
    "الكوع": [[11, 13, 15], [12, 14, 16]],
    "الورك": [[11, 23, 25], [12, 24, 26]]
  };
  var FAM = { "الركبة": "knee", "الكوع": "elbow", "الورك": "hip" };

  /* Thresholds. Every one of them is a spread between reps of the same set, never a single frame,
     and every one sits far above the plus or minus 7 degree single-frame reading error. */
  var MIN_REPS = 3;
  var DEPTH_SPREAD = 20;   /* degrees between the deepest and the shallowest rep bottom */
  var TOP_SPREAD = 22;     /* degrees between the highest and the lowest rep top */
  var FAST_DOWN_SEC = 0.55;
  var FAST_DOWN_RATIO = 0.5;

  var NAME = {
    knee: { depth: "العمق مش ثابت", top: "الوقفة فوق مش ثابتة", tempo: "نزول سريع من غير تحكم" },
    elbow: { depth: "الرجوع مش كامل كل عدّة", top: "القفل فوق مش ثابت", tempo: "نزول سريع من غير تحكم" },
    hip: { depth: "مدى الحركة مش ثابت", top: "الوقوف مش ثابت", tempo: "نزول سريع من غير تحكم" }
  };
  var FIX = {
    knee: {
      depth: "انزل لنفس العمق كل عدّة: علّم على النقطة اللي وصلتها في أعمق عدّة، وكل عدّة تنزل لها.",
      top: "قف لنفس الطول كل عدّة، مش عدّة كاملة وعدّة ناقصة.",
      tempo: "انزل بتحكم في حوالي ثانيتين، من غير ما تسيب الوزن ينزل بسرعة."
    },
    elbow: {
      depth: "رجّع البار لنفس النقطة كل عدّة، مش عدّة لصدرك وعدّة نص الطريق.",
      top: "اقفل الكوع لنفس الطول كل عدّة قبل العدّة اللي بعدها.",
      tempo: "انزل بتحكم في حوالي ثانيتين، من غير ما تسيب الوزن ينزل بسرعة."
    },
    hip: {
      depth: "انزل لنفس النقطة كل عدّة، مش عدّة كاملة وعدّة نص.",
      top: "اقف كامل في آخر كل عدّة، مش نص وقفة.",
      tempo: "انزل بتحكم، من غير ما تسيب الوزن يشدّك لتحت."
    }
  };
  var BLIND = {
    knee: "مسار الركبة على الجنب، ثبات الكعب، تقويس الضهر",
    elbow: "مسار البار، فتح الكوع، تقويس الضهر",
    hip: "تقويس الضهر، البار بعيد عن الجسم، مسار الركبة"
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function med(a) { var v = a.filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; }); return v.length ? v[Math.floor(v.length / 2)] : 0; }
  function r0(v) { return Math.round(v); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  function frameNear(track, t) {
    var fr = (track && track.frames) || [];
    if (!fr.length) return null;
    var lo = 0, hi = fr.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (fr[mid].t <= t) lo = mid; else hi = mid - 1; }
    return fr[lo];
  }

  /* ---------- the analysis ---------- */
  function analyze(track, opts) {
    opts = opts || {};
    var R = window.MofitPoseResults;
    if (!R || !R.summarize) return null;
    if (!track || !track.frames || !track.frames.length) return { ok: false, why: "مفيش تحليل للفيديو ده لسه." };
    var S = null;
    try { S = R.summarize(track, { exercise: opts.exercise || "" }); } catch (e) { S = null; }
    if (!S) return { ok: false, why: "التحليل مقدرش يقرا الفيديو ده." };
    var RR = S && S.reps;
    if (!RR || !RR.count) return { ok: false, why: (RR && RR.reason) || "مفيش عدّات مقروءة في الفيديو ده." };
    var list = RR.list || [];
    if (list.length < MIN_REPS)
      return { ok: false, why: "المجموعة فيها " + list.length + " عدّة مقروءة بس — مش هنقول \"غلطة متكررة\" من أقل من " + MIN_REPS + ".", count: list.length };

    /* seeded randomness, shared by the dense fit and the noise resample below */
    var seeded = function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    var gaussOf = function (r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); };
    var joint = RR.name || "";
    var fam = FAM[joint] || "elbow";
    var P = S.primary || null;
    var checks = [];
    var baseNote = "", bandNote = "", bSpread = 0, bottoms = [];
    /* A rep the counter flagged as deep (bottom under 25 degrees on a knee or an elbow) is a
       collapsed reading, not a position a human reached, so it is left out of the comparison and
       named. Including it printed "the deepest rep went to 16 degrees" on his own bench clip,
       which is exactly the undefendable number this tool must never show. */
    var clean = [];
    list.forEach(function (r, i) { if (!r.deep) clean.push(i); });

    /* top of every rep, read off the same smoothed series the counter used */
    var tops = list.map(function (r) {
      var mx = -Infinity, ti = r.i1;
      if (P && P.sm) for (var k = r.i0; k <= r.i1; k++) { var v = P.sm[k]; if (v != null && v > mx) { mx = v; ti = k; } }
      return { v: isFinite(mx) ? mx : null, t: (P && P.t) ? P.t[ti] : r.t1, i: ti };
    });

    /* How much the series moves between two samples at an extreme. The clip is sampled at 5 to 6
       frames per second, so the true bottom or top sits somewhere between two samples and the
       reading can miss it by about half a step. A difference between reps that is not clearly
       bigger than that step is measurement, not technique, and it must not become a fault: on a
       coach's own demo clip a hair-trigger fault costs more than a missed one. */
    var stepAt = function (idx) {
      if (!P || !P.sm) return 0;
      var v = P.sm[idx], a = P.sm[idx - 1], b = P.sm[idx + 1];
      if (v == null) return 0;
      var d = 0;
      if (a != null) d = Math.max(d, Math.abs(v - a));
      if (b != null) d = Math.max(d, Math.abs(v - b));
      return d;
    };
    var botIdx = list.map(function (r) { var bi = r.i0, bv = Infinity; if (P && P.sm) for (var k = r.i0; k <= r.i1; k++) { var v = P.sm[k]; if (v != null && v < bv) { bv = v; bi = k; } } return bi; });
    var cleanSteps = [];
    clean.forEach(function (i) { cleanSteps.push(stepAt(botIdx[i])); });
    var medStep = med(cleanSteps);

    /* The true turning point of a rep sits between two samples. A parabola through the three samples
       around the raw extreme estimates where the joint actually turned and how deep it got, which is
       finer resolution than the frame rate without inventing data. The fit is only used when its
       vertex lands between the samples and in a range a joint can reach; otherwise the raw reading
       stands and says so. `sharp` is how far the vertex sits below the raw minimum: a sharp turn is
       read closely, a flat bottom is not. */
    /* One rep's bottom, as the tracker reads it. A single frame is worth ±7, but the number that
     matters here is how far the bottom of the SAME depth lands rep to rep: resampling a coach's own
     bench set (six copies of his deepest rep, so the depth never changes) moved the reported bottom
     by ±10 to ±15 degrees. The card states this number, so it has to be the rep-level one. */
  var SIGMA = 12;
    /* Below this a difference is not called at all. The noise test on a coach's own bench set
       showed a set that never changed depth producing spreads of 23 to 43 degrees, so only a
       gross difference (a half rep, a collapsed lock) clears the tracker at this frame rate. */
    var GROSS = 40;
    var refine = function (idx, rep) {
      if (!P || !P.sm) return { v: null, sharp: 0, ok: false };
      /* both neighbours have to belong to this rep: at the very first or last sample of a rep the
         neighbour is the adjacent rep's top, and a parabola across that boundary invents a bottom */
      if (rep && (idx <= rep.i0 || idx >= rep.i1)) return { v: null, sharp: 0, ok: false };
      var y0 = P.sm[idx - 1], y1 = P.sm[idx], y2 = P.sm[idx + 1];
      if (y1 == null) return { v: null, sharp: 0, ok: false };
      if (y0 == null || y2 == null) return { v: y1, sharp: 0, ok: false };
      var a = (y0 + y2) / 2 - y1, b = (y2 - y0) / 2;
      if (Math.abs(a) < 1e-6) return { v: y1, sharp: 0, ok: false };
      var dx = -b / (2 * a);
      if (dx < -1 || dx > 1) return { v: y1, sharp: Math.abs(a), ok: false };
      var v = y1 - (b * b) / (4 * a);
      if (!isFinite(v) || v < 0 || v > 180) return { v: y1, sharp: Math.abs(a), ok: false };
      return { v: v, sharp: Math.abs(a), ok: true };
    };
    /* Uncertainty of each rep's bottom: a fitted vertex is worth about one frame reading, while an
       unfitted bottom is only good to half a step between samples. The guard is twice the larger of
       the two, so a difference has to be bigger than the measurement can explain. */
    var botU = list.map(function (r, i) {
      var f = refine(botIdx[i], list[i]);
      return f.ok ? SIGMA : Math.max(SIGMA, stepAt(botIdx[i]) / 2);
    });
    var botVal = list.map(function (r, i) {
      var f = refine(botIdx[i], list[i]);
      return f.v != null ? f.v : r.bottom;
    });

    /* ---------- dense bottoms ----------
       When the scan has re-measured a short window around every bottom at five times the coarse
       density (track.dense), the turning point is fitted on those points and its uncertainty comes
       from how well the parabola explains them, instead of from a constant. Nothing else in the
       tool reads these frames: the counter, the chart and the 25 degree floor keep reading the
       coarse ones, so a denser fault reading cannot move a number the coach already saw. */
    var solve3 = function (M, V) {
      var d = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      if (!isFinite(d) || Math.abs(d) < 1e-12) return null;
      var col = function (k) { return M.map(function (row, i) { return row.map(function (v, j) { return j === k ? V[i] : v; }); }); };
      var dx = function (X) { return X[0][0] * (X[1][1] * X[2][2] - X[1][2] * X[2][1]) - X[0][1] * (X[1][0] * X[2][2] - X[1][2] * X[2][0]) + X[0][2] * (X[1][0] * X[2][1] - X[1][1] * X[2][0]); };
      return [dx(col(0)) / d, dx(col(1)) / d, dx(col(2)) / d];
    };
    var densePts = null;
    try {
      if (track.dense && track.dense.length >= 6 && typeof apSeries === "function") {
        var dsr = apSeries(track.dense), nm = (S.primary && S.primary.name) || "";
        for (var q = 0; q < dsr.length; q++) if (dsr[q].name === nm) { densePts = dsr[q].pts; break; }
      }
    } catch (e) { densePts = null; }
    var denseFit = function (rep) {
      if (!densePts) return null;
      var pts = densePts.filter(function (p) { return Math.abs(p[0] - rep.tBottom) <= 0.28; });
      if (pts.length < 5) return null;
      var x0 = rep.tBottom, n = pts.length, S1 = 0, S2 = 0, S3 = 0, S4 = 0, T0 = 0, T1 = 0, T2 = 0;
      pts.forEach(function (p) { var x = p[0] - x0, y = p[1], x2 = x * x; S1 += x; S2 += x2; S3 += x2 * x; S4 += x2 * x2; T0 += y; T1 += x * y; T2 += x2 * y; });
      var sol = solve3([[S4, S3, S2], [S3, S2, S1], [S2, S1, n]], [T2, T1, T0]);
      if (!sol) return null;
      var a = sol[0], b = sol[1], c = sol[2];
      if (!(a > 0) || !isFinite(a)) return null;
      var xv = -b / (2 * a), v = c - (b * b) / (4 * a);
      if (!isFinite(v) || Math.abs(xv) > 0.3 || v < 0 || v > 180) return null;
      var ss = 0;
      pts.forEach(function (p) { var x = p[0] - x0, e = p[1] - (a * x * x + b * x + c); ss += e * e; });
      var sd = Math.sqrt(ss / Math.max(1, n - 3));
      /* the fit's own wobble, put back into the points 12 times: the spread of the fitted vertex is
         this reading's uncertainty, and it is the number the guard is built from */
      var rnd = seeded(97 + Math.round(rep.tBottom * 1000)), vs = [];
      for (var t = 0; t < 12; t++) {
        var A1 = 0, A2 = 0, A3 = 0, A4 = 0, B0 = 0, B1 = 0, B2 = 0;
        pts.forEach(function (p) { var x = p[0] - x0, y = (a * x * x + b * x + c) + sd * gaussOf(rnd), x2 = x * x; A1 += x; A2 += x2; A3 += x2 * x; A4 += x2 * x2; B0 += y; B1 += x * y; B2 += x2 * y; });
        var s2 = solve3([[A4, A3, A2], [A3, A2, A1], [A2, A1, n]], [B2, B1, B0]);
        if (s2 && s2[0] > 0) vs.push(s2[2] - (s2[1] * s2[1]) / (4 * s2[0]));
      }
      vs.sort(function (p, q2) { return p - q2; });
      var u = vs.length > 2 ? Math.max(SIGMA / 2, (vs[vs.length - 1] - vs[0]) / 2) : SIGMA;
      return { v: v, u: u, n: n, sd: sd };
    };
    var denseUsed = 0;
    clean.forEach(function (i) {
      var f = denseFit(list[i]);
      if (f) { botVal[i] = f.v; botU[i] = f.u; denseUsed++; }
    });
    var uMed = med(clean.map(function (i) { return botU[i]; }));
    var stepGuard = Math.max(14, uMed * 2);

    /* ---------- the band, measured on this clip instead of assumed ----------
       A fixed plus or minus 7 degrees was a guess about the tracker, and the test proved it: with
       that guard a set whose depth never changed still fired 3 times out of 8. So the clip is
       re-measured with its own landmark jitter put back (5-frame residual on the arms and hips,
       which is how much the tracker wanders between neighbouring samples), and a check only fires
       if the same spread shows up in most of the resamples. If it does not, the card says the
       difference is inside the reading's own wobble and names the band. */
    var NOISE = (function () {
      var idx = [11, 12, 13, 14, 15, 16, 23, 24], sx = [], sy = [];
      idx.forEach(function (j) {
        [0, 1].forEach(function (c) {
          var v = [], i, ok = true;
          for (i = 0; i < track.frames.length; i++) { var p = track.frames[i].lms && track.frames[i].lms[j]; if (!p) { ok = false; break; } v.push(p[c]); }
          if (!ok || v.length < 7) return;
          var res = [];
          for (i = 2; i < v.length - 2; i++) { var m = (v[i - 2] + v[i - 1] + v[i] + v[i + 1] + v[i + 2]) / 5; res.push(v[i] - m); }
          var sd = 0; res.forEach(function (d) { sd += d * d; }); sd = Math.sqrt(sd / Math.max(1, res.length));
          (c ? sy : sx).push(sd);
        });
      });
      return { x: med(sx) || 0, y: med(sy) || 0 };
    })();
    var jittered = function (k, seed) {
      var r = seeded(seed), out = [];
      track.frames.forEach(function (f) {
        out.push({ t: f.t, lms: f.lms.map(function (p) { return [p[0] + k * gaussOf(r) * NOISE.x, p[1] + k * gaussOf(r) * NOISE.y, p[2]]; }) });
      });
      return { fps: track.fps, ar: track.ar, frames: out, errors: 0, series: [] };
    };
    /* the same two spreads read off any measured set, so a resample is compared like for like */
    var spreadOf = function (S2) {
      var R2 = S2 && S2.reps, L2 = (R2 && R2.list) || [], P2 = S2 && S2.primary;
      if (!P2 || !P2.sm || L2.length < MIN_REPS) return null;
      var c2 = [], i;
      for (i = 0; i < L2.length; i++) if (!L2[i].deep) c2.push(i);
      if (c2.length < MIN_REPS) return null;
      var botAt = function (r) { var k = r.i0, bv = Infinity; for (var j = r.i0; j <= r.i1; j++) { var v = P2.sm[j]; if (v != null && v < bv) { bv = v; k = j; } } return k; };
      var rf2 = function (k, r) {
        if (!r || k <= r.i0 || k >= r.i1) return { v: null, ok: false };
        var y0 = P2.sm[k - 1], y1 = P2.sm[k], y2 = P2.sm[k + 1];
        if (y1 == null || y0 == null || y2 == null) return { v: y1 == null ? null : y1, ok: false };
        var a = (y0 + y2) / 2 - y1, b = (y2 - y0) / 2;
        if (Math.abs(a) < 1e-6) return { v: y1, ok: false };
        var dx = -b / (2 * a);
        if (dx < -1 || dx > 1) return { v: y1, ok: false };
        var vv = y1 - (b * b) / (4 * a);
        if (!isFinite(vv) || vv < 0 || vv > 180) return { v: y1, ok: false };
        return { v: vv, ok: true };
      };
      var bv = c2.map(function (i) { var f = rf2(botAt(L2[i]), L2[i]); return f.v != null ? f.v : L2[i].bottom; });
      var tv2 = c2.map(function (i) { var r = L2[i], mx = -Infinity; for (var j = r.i0; j <= r.i1; j++) { var v = P2.sm[j]; if (v != null && v > mx) mx = v; } return isFinite(mx) ? mx : null; }).filter(function (v) { return v != null; });
      return { b: Math.max.apply(null, bv) - Math.min.apply(null, bv), t: tv2.length >= MIN_REPS ? Math.max.apply(null, tv2) - Math.min.apply(null, tv2) : 0 };
    };
    var K = 8, HOLD = 7;
    var gate = function (key, thr) {
      /* timing is a clock, not a landmark reading, so landmark jitter cannot move it */
      if (key === "tempo") return { ok: K, of: K, pass: true };
      var hit = 0;
      for (var s = 1; s <= K; s++) {
        var S2 = null;
        try { S2 = R.summarize(jittered(1, s * 7919), { exercise: opts.exercise || "" }); } catch (e) { S2 = null; }
        var sp = spreadOf(S2);
        if (!sp) continue;
        if (key === "depth" && sp.b >= thr) hit++;
        if (key === "top" && sp.t >= thr) hit++;
      }
      return { ok: hit, of: K, pass: hit >= HOLD };
    };
    var tStepG = 0;

    /* 1. the bottom of every rep is not the same depth.
       A rep the counter flagged as deep (bottom under 25 degrees on a knee or an elbow) is a
       collapsed reading, not a position a human reached, so it is left out of the comparison and
       named. Including it printed "the deepest rep went to 16 degrees" on his own bench clip,
       which is exactly the undefendable number this tool must never show. */
    var skipped = list.length - clean.length;
    if (skipped) baseNote = (baseNote ? baseNote + " " : "") + (skipped === 1 ? "عدّة واحدة" : skipped + " عدّات") + " قرايتها مش متتبَّعة (نزلت لزاوية مستحيلة) فمش داخلة في المقارنة.";
    var bottoms = clean.map(function (i) { return botVal[i]; });
    if (bottoms.length >= MIN_REPS) {
      var bMin = Math.min.apply(null, bottoms), bMax = Math.max.apply(null, bottoms);
      var bSpread = bMax - bMin, bMed = med(bottoms), rom = RR.rom || 0;
      if (bSpread >= Math.max(GROSS, DEPTH_SPREAD, stepGuard) && (!rom || bSpread / rom >= 0.15)) {
        var shallow = clean[0];
        clean.forEach(function (i) { if (botVal[i] > botVal[shallow]) shallow = i; });
        /* counted against the deepest rep, which is the coach's own best rep in that set, and only
           when the gap is bigger than the sampling step: "did not get as low as your deepest rep"
           is a statement about the set, while "differs from the median" would also count the
           deepest rep as the odd one out. */
        var dGuard = Math.max(12, uMed * 2);
        var hitD = clean.filter(function (i) { return botVal[i] - bMin > dGuard; });
        checks.push({
          key: "depth", n: hitD.length, label: NAME[fam].depth, fix: FIX[fam].depth, pri: 1,
          rep: shallow,
          detail: "أعمق عدّة نزلت لـ" + r0(bMin) + "°، والعدّة " + (shallow + 1) + " نزلت لـ" + r0(bMax) + "° بس (" + r0(bSpread) + "° فرق)."
        });
      } else if (bSpread > 0) {
        /* kept aside: it only belongs on the card when nothing else fired, otherwise it reads as a
           contradiction next to a named fault */
        bandNote = "العدّات نزلت لزوايا مختلفة بفرق " + r0(bSpread) + "°، وأقل من " + GROSS + "° مش مقاس بالدقة دي (قراية الكاميرا نفسها ±" + r0(uMed) + "°) — مش هنسمّيه غلطة.";
      }
    }

    /* 2. the top of every rep is not the same height */
    var tv = clean.map(function (i) { return tops[i].v; }).filter(function (v) { return v != null; });
    if (tv.length >= MIN_REPS) {
      var tMin = Math.min.apply(null, tv), tMax = Math.max.apply(null, tv), tSpread = tMax - tMin, tMed = med(tv);
      var tStep = med(clean.map(function (i) { return tops[i].v != null ? stepAt(tops[i].i) : 0; }));
      tStepG = tStep;
      if (tSpread >= Math.max(GROSS, TOP_SPREAD, tStep * 2)) {
        var lowTop = clean[0], lowV = Infinity;
        clean.forEach(function (i) { if (tops[i].v != null && tops[i].v < lowV) { lowV = tops[i].v; lowTop = i; } });
        var hitT = clean.filter(function (i) { return tops[i].v != null && Math.abs(tops[i].v - tMed) >= Math.max(10, tSpread * 0.25); });
        checks.push({
          key: "top", n: hitT.length, label: NAME[fam].top, fix: FIX[fam].top, pri: 2,
          rep: lowTop,
          detail: "أعلى قفل " + r0(tMax) + "°، والعدّة " + (lowTop + 1) + " وقفت عند " + r0(lowV) + "° (" + r0(tSpread) + "° فرق)."
        });
      }
    }

    /* 3. a rep dropped much faster than the rest of the set */
    var downs = list.map(function (r) { return r.down; });
    var dMed = med(downs);
    var fast = [];
    list.forEach(function (r, i) { if (r.down <= Math.max(0.3, dMed * FAST_DOWN_RATIO) && r.down < FAST_DOWN_SEC) fast.push(i); });
    if (fast.length >= 2 || (fast.length === 1 && list.length <= 4)) {
      var worst = fast.reduce(function (a, i) { return list[i].down < list[a].down ? i : a; }, fast[0]);
      checks.push({
        key: "tempo", n: fast.length, label: NAME[fam].tempo, fix: FIX[fam].tempo, pri: 3,
        rep: worst,
        detail: "العدّة " + (worst + 1) + " نزلت في " + f1(list[worst].down) + "ث، ومتوسط نزول المجموعة " + f1(dMed) + "ث."
      });
    }

    /* every check has to survive the clip's own noise before it is allowed to name a fault */
    var dropped = [];
    checks = checks.filter(function (c) {
      var thr = c.key === "depth" ? Math.max(GROSS, stepGuard) : c.key === "top" ? Math.max(GROSS, tStepG * 2) : 0;
      var g = gate(c.key, thr);
      c.gate = g;
      if (!g.pass) dropped.push(c);
      return g.pass;
    });
    if (!checks.length && bandNote) baseNote = (baseNote ? baseNote + " " : "") + bandNote;
    if (dropped.length) baseNote = (baseNote ? baseNote + " " : "") + "شفنا فرق في " + dropped.map(function (c) { return c.label; }).join(" و") + " بس ما ثبتش لما أعدنا القياس بنفس اهتزاز التراكينج — مش هنسمّيه غلطة.";

    var base = {
      ok: true, count: list.length, joint: joint, side: RR.side || "يمين", rom: rom,
      blind: BLIND[fam] + "، وأي حاجة برة مستوى الكاميرا",
      dense: { pts: densePts ? densePts.length : 0, reps: denseUsed, band: uMed },
      checked: "العمق، ثبات القفل، سرعة النزول — والفروق أقل من " + GROSS + "° مش مقاسة بالدقة دي (قراية الكاميرا ±" + r0(uMed) + "°)", version: 2
    };
    if (baseNote) base.note = baseNote;
    if (!checks.length) {
      base.mark = null;
      base.why = "مفيش غلطة متكررة في اللي بنقيسه: العمق فرقه " + (bottoms.length >= MIN_REPS ? r0(bSpread) + "°" : "مش مقاس") + "، والقفل " + (tv.length ? r0(Math.max.apply(null, tv) - Math.min.apply(null, tv)) + "°" : "—") + "، والنزول منتظم.";
      return base;
    }
    checks.sort(function (a, b) { return (b.n - a.n) || (a.pri - b.pri); });
    var win = checks[0], r = list[win.rep];
    base.finding = { key: win.key, label: win.label, fix: win.fix, detail: win.detail, n: win.n };
    base.others = checks.slice(1).map(function (c) { return { label: c.label, n: c.n, rep: c.rep + 1 }; });
    base.mark = {
      n: win.rep + 1, t0: r.t0, t1: r.t1, tBottom: r.tBottom,
      joint: joint, side: base.side, key: win.key, label: win.label
    };
    return base;
  }

  /* ---------- drawing on the overlay canvas ---------- */
  function draw(ctx, W, H, track, M, t) {
    var mk = M && M.mark;
    if (!mk || !track) return;
    if (t < mk.t0 - 0.25 || t > mk.t1 + 0.25) return;
    var f = frameNear(track, t);
    if (!f || !f.lms) return;
    var tri = (TRIPLE[mk.joint] || [])[mk.side === "شمال" ? 0 : 1];
    if (!tri) return;
    var P = function (i) { var p = f.lms[i]; if (!p) return null; var v = p[2] == null ? 1 : p[2]; return v >= 0.3 ? { x: p[0] * W, y: p[1] * H } : null; };
    var a = P(tri[0]), v = P(tri[1]), b = P(tri[2]);
    if (!v) return;
    var R = Math.max(22, W * 0.05);
    var RED = "#F43F5E", DARK = "rgba(10,16,32,.86)";
    ctx.save();
    ctx.lineCap = "round";
    /* the arc across the measured joint */
    if (a && b) {
      var a1 = Math.atan2(a.y - v.y, a.x - v.x), a2 = Math.atan2(b.y - v.y, b.x - v.x);
      var d = a2 - a1;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      ctx.strokeStyle = RED; ctx.lineWidth = Math.max(3, W * 0.007);
      ctx.shadowColor = "rgba(244,63,94,.75)"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(v.x, v.y, R, a1, a1 + d, d < 0); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(244,63,94,.55)"; ctx.lineWidth = Math.max(1.5, W * 0.003);
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(a.x, a.y); ctx.moveTo(v.x, v.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* ring on the joint itself */
    ctx.fillStyle = RED; ctx.shadowColor = "rgba(244,63,94,.9)"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(v.x, v.y, Math.max(5, W * 0.009), 0, 7); ctx.fill();
    ctx.shadowBlur = 0;

    /* the callout: two short lines, sized to the frame, because the studio shows a portrait clip
       in a narrow column and a single long line ran off the edge of the canvas */
    var fs = Math.max(13, Math.round(W * 0.030));
    var FONT = function (z) { return "800 " + z + "px system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif"; };
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.font = FONT(fs);
    var maxW = W * 0.88;
    var L1 = "غلطة " + mk.n, L2 = mk.label;
    var w1 = ctx.measureText(L1).width, w2 = ctx.measureText(L2).width;
    while (fs > 11 && Math.max(w1, w2) + fs * 2 > maxW) { fs -= 1; ctx.font = FONT(fs); w1 = ctx.measureText(L1).width; w2 = ctx.measureText(L2).width; }
    var lines = [L1];
    if (w2 + fs * 2 <= maxW) lines.push(L2);
    var lh = fs * 1.32, padX = fs * 0.5, padY = fs * 0.36;
    var bw = Math.min(maxW, Math.max.apply(null, lines.map(function (t) { return ctx.measureText(t).width; })) + padX * 2);
    var bh = lh * lines.length + padY * 2;
    var bx = Math.min(W - bw - 4, Math.max(4, v.x - bw / 2));
    var by = v.y - R - bh - fs * 0.7;
    if (by < 4) by = Math.min(H - bh - 4, v.y + R + fs * 0.7);
    ctx.fillStyle = DARK;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, Math.min(12, bh / 2)); ctx.fill();
    ctx.strokeStyle = "rgba(244,63,94,.85)"; ctx.lineWidth = Math.max(1.5, W * 0.0025); ctx.stroke();
    ctx.fillStyle = "#FEE2E2";
    lines.forEach(function (t, i) { ctx.fillText(t, bx + bw - padX, by + padY + lh * (i + 0.5)); });
    /* leader line from the box down to the joint */
    ctx.strokeStyle = "rgba(244,63,94,.8)"; ctx.lineWidth = Math.max(1.5, W * 0.0025);
    ctx.beginPath();
    var lx = Math.min(bx + bw - padX, Math.max(bx + padX, v.x));
    ctx.moveTo(lx, by + (by < v.y ? bh : 0));
    ctx.lineTo(v.x, v.y - Math.max(6, W * 0.009));
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- studio card ---------- */
  var CSS_ID = "mm-css";
  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style"); s.id = CSS_ID;
    s.textContent =
      ".mm-card{direction:rtl;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;margin:8px 10px 2px;padding:12px 13px;border-radius:16px;background:linear-gradient(160deg,rgba(244,63,94,.13),rgba(255,255,255,.03));border:1px solid rgba(244,63,94,.38);color:#E5EEF9;text-align:right;box-shadow:0 0 24px rgba(244,63,94,.14)}" +
      ".mm-h{font-size:11.5px;font-weight:800;color:#FDA4AF;letter-spacing:.2px;display:flex;align-items:center;gap:6px;justify-content:flex-start;direction:rtl}" +
      ".mm-nm{font-size:16.5px;font-weight:900;color:#fff;margin:6px 0 3px;line-height:1.3}" +
      ".mm-dt{font-size:12.5px;color:#CBD5E1;line-height:1.6}" +
      ".mm-fx{font-size:12.5px;color:#FDE68A;line-height:1.6;margin-top:6px}" +
      ".mm-ot{font-size:11.5px;color:#94A3B8;margin-top:6px;line-height:1.55}" +
      ".mm-bl{font-size:11px;color:#64748B;margin-top:8px;line-height:1.55;border-top:1px dashed rgba(148,163,184,.25);padding-top:7px}" +
      ".mm-go{margin-top:9px;border:1px solid rgba(244,63,94,.5);background:rgba(244,63,94,.16);color:#fff;border-radius:11px;padding:7px 12px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer}" +
      ".mm-sec{direction:rtl;margin-bottom:12px;padding:14px;border-radius:20px;background:linear-gradient(160deg,rgba(244,63,94,.14),rgba(255,255,255,.02));border:1px solid rgba(244,63,94,.4);text-align:right;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif}" +
      ".mm-sec .mm-h{font-size:12px}" +
      ".mm-sec .mm-nm{font-size:20px}" +
      ".mm-sec .mm-dt,.mm-sec .mm-fx{font-size:13.5px}";
    document.head.appendChild(s);
  }

  function body(M) {
    if (!M) return "";
    if (!M.ok) return '<div class="mm-dt">' + esc(M.why) + "</div>";
    var h = "";
    if (!M.mark) {
      h += '<div class="mm-nm" style="color:#A7F3D0">مفيش غلطة متكررة</div>';
      h += '<div class="mm-dt">' + esc(M.why) + "</div>";
    } else {
      h += '<div class="mm-nm">' + esc(M.finding.label) + "</div>";
      h += '<div class="mm-dt">' + esc(M.finding.detail) + " · في " + M.finding.n + " من " + M.count + " عدّات.</div>";
      h += '<div class="mm-fx">اللي تعمله: ' + esc(M.finding.fix) + "</div>";
    }
    if (M.others && M.others.length) h += '<div class="mm-ot">وكان كمان: ' + M.others.map(function (o) { return esc(o.label) + " في " + o.n + " عدّة"; }).join(" · ") + "</div>";
    if (M.note) h += '<div class="mm-ot">' + esc(M.note) + "</div>";
    h += '<div class="mm-bl">اللي بنقيسه: ' + esc(M.checked) + " على مفصل " + esc(M.joint) + ". مش مقيس هنا: " + esc(M.blind) + ". القراية زاوية على مستوى الكاميرا، فالفريم الواحد فيها ±٧°.</div>";
    return h;
  }

  function card(M, onSeek) {
    css();
    var el = document.createElement("div");
    el.className = "mm-card";
    el.innerHTML = '<div class="mm-h">🎯 أشهر غلطة في المجموعة</div>' + body(M);
    if (M && M.ok && M.mark && onSeek) {
      var b = document.createElement("button");
      b.className = "mm-go";
      b.textContent = "شوف العدّة " + M.mark.n + " عند " + f1(M.mark.tBottom) + "ث";
      b.onclick = function () { onSeek(M.mark.tBottom); };
      el.appendChild(b);
    }
    return el;
  }

  function section(M) {
    if (!M) return "";
    return '<div class="mm-sec"><div class="mm-h">🎯 أشهر غلطة في المجموعة</div>' + body(M) +
      (M.ok && M.mark ? '<button class="mm-go" data-mseek="' + M.mark.tBottom + '">شوف العدّة ' + M.mark.n + " عند " + f1(M.mark.tBottom) + "ث</button>" : "") +
      "</div>";
  }

  /* analyze runs a noise resample, so the same track is not measured twice for the same view */
  var memo = typeof WeakMap === "function" ? new WeakMap() : null;
  var cached = function (track, opts) {
    var ex = (opts && opts.exercise) || "";
    if (!memo || !track || typeof track !== "object") return analyze(track, opts);
    var hit = memo.get(track);
    if (hit && hit.ex === ex) return hit.M;
    var M = analyze(track, opts);
    memo.set(track, { ex: ex, M: M });
    return M;
  };
  window.MofitMistakes = { analyze: cached, draw: draw, card: card, section: section, version: "miss7-20261210" };
})();
