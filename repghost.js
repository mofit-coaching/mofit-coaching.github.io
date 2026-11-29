/* ======================================================================
   MOFIT Rep Ghost (rg-*) — شبح العدة المثالية
   After a Form Lab scan, the client's rep plays next to a glowing ghost of
   the ideal rep, with a live form score that follows the movement.

   The ghost is a hand-authored ideal template per movement pattern (same
   coaching heuristics the Form Lab checks already use: full depth, controlled
   tempo, stable trunk). The live score compares the tracked joint angles of
   the client, frame by frame, with the ghost at the same rep phase
   (0 = extended start, 0.5 = most-flexed point, 1 = extended again — the
   same order pose-results detects reps). Advisory only, never medical.

   Session-only like the rest of Form Lab: works on the in-memory track and
   the local video blob. No network, no DB, nothing uploaded.
   Scoped: window.RepGhost + rg* only. Loaded lazily by formlab.js.
   ====================================================================== */
(function () {
  "use strict";

  const MINV = 0.4;
  const rgEsc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rgN = v => (v == null || isNaN(v)) ? "—" : Math.round(v);
  const rgEn = s => `<span translate="no" lang="en">${rgEsc(s)}</span>`;

  /* ---------------- ideal-rep templates ----------------
     Template space: side view, facing right, y up, body ≈ 1.55 units tall.
     pose: joint -> [x,y] per keyframe. Keys always run extended -> most
     flexed -> extended, matching rep detection (t0, tBottom, t1). */
  const K3 = [0, 0.5, 1];
  const K5 = [0, 0.3, 0.5, 0.7, 1];

  const RG_T = {
    squat: {
      keys: K3,
      pose: {
        head:  [[0.00, 1.52], [0.13, 1.04], [0.00, 1.52]],
        sh:    [[-0.02, 1.33], [0.09, 0.86], [-0.02, 1.33]],
        hip:   [[0.00, 0.88], [-0.10, 0.44], [0.00, 0.88]],
        knee:  [[0.03, 0.45], [0.14, 0.46], [0.03, 0.45]],
        ankle: [[0.06, 0.00], [0.06, 0.00], [0.06, 0.00]],
        elbow: [[0.06, 1.08], [0.15, 0.64], [0.06, 1.08]],
        wrist: [[0.10, 1.28], [0.12, 0.88], [0.10, 1.28]],
      },
      score: [["knee", 2], ["tilt", 1]],
    },
    deadlift: {
      keys: K3,
      pose: {
        head:  [[0.01, 1.52], [0.15, 1.09], [0.01, 1.52]],
        sh:    [[-0.01, 1.33], [0.11, 0.92], [-0.01, 1.33]],
        hip:   [[0.00, 0.88], [-0.24, 0.62], [0.00, 0.88]],
        knee:  [[0.05, 0.45], [0.14, 0.42], [0.05, 0.45]],
        ankle: [[0.02, 0.00], [0.02, 0.00], [0.02, 0.00]],
        elbow: [[0.04, 1.08], [0.14, 0.60], [0.04, 1.08]],
        wrist: [[0.08, 0.80], [0.16, 0.28], [0.08, 0.80]],
      },
      score: [["tilt", 2], ["knee", 1]],
    },
    hinge: {
      keys: K3,
      pose: {
        head:  [[0.01, 1.52], [0.22, 1.30], [0.01, 1.52]],
        sh:    [[-0.01, 1.33], [0.18, 1.12], [-0.01, 1.33]],
        hip:   [[0.00, 0.88], [-0.20, 0.86], [0.00, 0.88]],
        knee:  [[0.04, 0.45], [0.04, 0.45], [0.04, 0.45]],
        ankle: [[0.02, 0.00], [0.02, 0.00], [0.02, 0.00]],
        elbow: [[0.04, 1.08], [0.18, 0.88], [0.04, 1.08]],
        wrist: [[0.08, 0.80], [0.18, 0.64], [0.08, 0.80]],
      },
      score: [["tilt", 2], ["knee", 1]],
    },
    lunge: {
      keys: K5,
      pose: {
        head:   [[0.01, 1.52], [0.02, 1.34], [0.03, 1.19], [0.02, 1.34], [0.01, 1.52]],
        sh:     [[-0.01, 1.33], [0.01, 1.15], [0.02, 1.01], [0.01, 1.15], [-0.01, 1.33]],
        hip:    [[0.00, 0.88], [0.01, 0.70], [0.02, 0.55], [0.01, 0.70], [0.00, 0.88]],
        knee:   [[0.03, 0.45], [0.18, 0.44], [0.30, 0.44], [0.18, 0.44], [0.03, 0.45]],
        ankle:  [[0.00, 0.00], [0.26, 0.00], [0.26, 0.00], [0.26, 0.00], [0.00, 0.00]],
        knee2:  [[-0.03, 0.45], [-0.16, 0.32], [-0.28, 0.16], [-0.16, 0.32], [-0.03, 0.45]],
        ankle2: [[-0.06, 0.00], [-0.42, 0.02], [-0.42, 0.02], [-0.42, 0.02], [-0.06, 0.00]],
        elbow:  [[0.02, 1.08], [0.03, 0.90], [0.04, 0.78], [0.03, 0.90], [0.02, 1.08]],
        wrist:  [[0.03, 0.86], [0.04, 0.68], [0.05, 0.55], [0.04, 0.68], [0.03, 0.86]],
      },
      score: [["knee", 2], ["tilt", 1]],
    },
    bench: {
      keys: K3,
      pose: {
        head:  [[-0.58, 0.58], [-0.58, 0.58], [-0.58, 0.58]],
        sh:    [[-0.40, 0.56], [-0.40, 0.56], [-0.40, 0.56]],
        hip:   [[0.05, 0.52], [0.05, 0.52], [0.05, 0.52]],
        knee:  [[0.40, 0.30], [0.40, 0.30], [0.40, 0.30]],
        ankle: [[0.52, 0.00], [0.52, 0.00], [0.52, 0.00]],
        elbow: [[-0.38, 0.82], [-0.20, 0.48], [-0.38, 0.82]],
        wrist: [[-0.36, 1.08], [-0.20, 0.74], [-0.36, 1.08]],
      },
      score: [["elbow", 2], ["shoulder", 1]],
    },
    ohp: {
      keys: K3,
      pose: {
        head:  [[0.01, 1.52], [0.01, 1.52], [0.01, 1.52]],
        sh:    [[-0.01, 1.33], [-0.01, 1.33], [-0.01, 1.33]],
        hip:   [[0.00, 0.88], [0.00, 0.88], [0.00, 0.88]],
        knee:  [[0.03, 0.45], [0.03, 0.45], [0.03, 0.45]],
        ankle: [[0.00, 0.00], [0.00, 0.00], [0.00, 0.00]],
        elbow: [[0.02, 1.47], [0.20, 1.10], [0.02, 1.47]],
        wrist: [[0.02, 1.62], [0.14, 1.36], [0.02, 1.62]],
      },
      score: [["elbow", 2], ["tilt", 1]],
    },
    curl: {
      keys: K3,
      pose: {
        head:  [[0.01, 1.52], [0.01, 1.52], [0.01, 1.52]],
        sh:    [[-0.01, 1.33], [-0.01, 1.33], [-0.01, 1.33]],
        hip:   [[0.00, 0.88], [0.00, 0.88], [0.00, 0.88]],
        knee:  [[0.03, 0.45], [0.03, 0.45], [0.03, 0.45]],
        ankle: [[0.00, 0.00], [0.00, 0.00], [0.00, 0.00]],
        elbow: [[0.04, 1.08], [0.05, 1.08], [0.04, 1.08]],
        wrist: [[0.05, 0.82], [0.16, 1.18], [0.05, 0.82]],
      },
      score: [["elbow", 2], ["tilt", 1]],
    },
  };
  /* pattern models reuse the nearest detailed template */
  const RG_ALIAS = { squat: "squat", deadlift: "deadlift", hinge: "hinge", lunge: "lunge", bench: "bench", hpress: "bench", ohp: "ohp", vpress: "ohp", curl: "curl", extend: "curl" };
  const rgTemplate = model => RG_T[RG_ALIAS[model]] || null;
  const rgAvailable = model => !!rgTemplate(model);

  const RG_EDGES = [["head", "sh"], ["sh", "hip"], ["hip", "knee"], ["knee", "ankle"], ["sh", "elbow"], ["elbow", "wrist"], ["hip", "knee2"], ["knee2", "ankle2"]];

  /* ---------------- angle math ---------------- */
  const rgAngle = (A, B, C) => {
    if (!A || !B || !C) return null;
    let d = Math.abs((Math.atan2(C.y - B.y, C.x - B.x) - Math.atan2(A.y - B.y, A.x - B.x)) * 180 / Math.PI);
    return d > 180 ? 360 - d : d;
  };
  const P = a => ({ x: a[0], y: a[1] });
  /* ghost angles at phase p (template space, y up) */
  function rgGhostAngles(T, p) {
    const s = rgPoseAt(T, p);
    const sh = P(s.sh), hp = P(s.hip), kn = P(s.knee), an = P(s.ankle), el = P(s.elbow), wr = P(s.wrist);
    return {
      knee: rgAngle(hp, kn, an),
      elbow: rgAngle(sh, el, wr),
      shoulder: rgAngle(hp, sh, el),
      tilt: Math.abs(Math.atan2(sh.x - hp.x, sh.y - hp.y) * 180 / Math.PI),
    };
  }
  /* client angles from one track frame (lms normalized, y down, x*ar) */
  function rgClientAngles(lms, ar) {
    const g = i => { const q = lms[i]; return q && (q[2] == null ? 1 : q[2]) >= MINV ? { x: q[0] * ar, y: q[1] } : null; };
    const mid = (a, b) => (a && b) ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a || b || null);
    const sh = mid(g(11), g(12)), hp = mid(g(23), g(24));
    if (!sh || !hp) return null;
    const kn = mid(g(25), g(26)), an = mid(g(27), g(28)), el = mid(g(13), g(14)), wr = mid(g(15), g(16));
    return {
      knee: rgAngle(hp, kn, an),
      elbow: rgAngle(sh, el, wr),
      shoulder: rgAngle(hp, sh, el),
      tilt: Math.abs(Math.atan2(sh.x - hp.x, hp.y - sh.y) * 180 / Math.PI),
    };
  }

  const RG_JLBL = { knee: "الركبة", tilt: "ميل الجذع", elbow: "الكوع", shoulder: "زاوية الكتف" };

  /* ---------------- pose interpolation ---------------- */
  function rgPoseAt(T, p) {
    const ks = T.keys;
    let i = 0;
    while (i < ks.length - 2 && p > ks[i + 1]) i++;
    let f = (p - ks[i]) / ((ks[i + 1] - ks[i]) || 1);
    f = Math.max(0, Math.min(1, f));
    f = f * f * (3 - 2 * f); /* smoothstep between keyframes */
    const out = {};
    for (const j in T.pose) {
      const a = T.pose[j][i], b = T.pose[j][i + 1];
      out[j] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    return out;
  }

  /* ---------------- drawing ---------------- */
  function rgProject(cv) {
    const W = cv.width, H = cv.height, u = H * 0.56;
    return { X: x => W * 0.5 + x * u, Y: y => H * 0.96 - y * u };
  }
  function rgDrawGhost(cv, T, p) {
    const ctx = cv.getContext("2d");
    const { X, Y } = rgProject(cv);
    ctx.clearRect(0, 0, cv.width, cv.height);
    /* floor */
    ctx.strokeStyle = "rgba(148,163,184,.35)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, Y(0)); ctx.lineTo(cv.width - 8, Y(0)); ctx.stroke();
    const s = rgPoseAt(T, p);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(250,204,21,.95)"; ctx.shadowColor = "rgba(250,204,21,.9)"; ctx.shadowBlur = 10;
    ctx.lineWidth = Math.max(3, cv.width / 60);
    RG_EDGES.forEach(([a, b]) => {
      if (!s[a] || !s[b]) return;
      ctx.beginPath(); ctx.moveTo(X(s[a][0]), Y(s[a][1])); ctx.lineTo(X(s[b][0]), Y(s[b][1])); ctx.stroke();
    });
    ctx.shadowBlur = 0;
    ["knee", "elbow", "hip", "sh", "ankle", "wrist", "knee2", "ankle2"].forEach(j => {
      if (!s[j]) return;
      ctx.beginPath(); ctx.fillStyle = "#FDE68A"; ctx.arc(X(s[j][0]), Y(s[j][1]), Math.max(3, cv.width / 80), 0, Math.PI * 2); ctx.fill();
    });
    /* head */
    const hd = s.head, shp = s.sh;
    if (hd && shp) {
      const r = Math.max(6, cv.width / 26);
      const dx = hd[0] - shp[0], dy = hd[1] - shp[1], L = Math.hypot(dx, dy) || 1;
      ctx.beginPath(); ctx.fillStyle = "rgba(250,204,21,.95)"; ctx.shadowColor = "rgba(250,204,21,.9)"; ctx.shadowBlur = 8;
      ctx.arc(X(hd[0]) + dx / L * r * 0.6, Y(hd[1]) - dy / L * r * 0.6, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
  }

  const RG_LM_EDGES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  const rgFrameAt = (track, t) => {
    const fr = track.frames;
    if (!fr.length) return null;
    let best = fr[0], bd = 1e9;
    for (const f of fr) { const d = Math.abs(f.t - t); if (d < bd) { bd = d; best = f; } }
    return bd > 0.45 ? null : best;
  };
  /* client skeleton over the video (canvas matches video pixels) */
  function rgDrawClientOv(cv, lms) {
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!lms) return;
    const W = cv.width, H = cv.height;
    ctx.lineWidth = Math.max(2, W / 160); ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(56,189,248,.9)"; ctx.shadowColor = "rgba(56,189,248,.8)"; ctx.shadowBlur = 6;
    RG_LM_EDGES.forEach(([a, b]) => {
      const p = lms[a], q = lms[b];
      if (!p || !q || Math.min(p[2] == null ? 1 : p[2], q[2] == null ? 1 : q[2]) < MINV) return;
      ctx.beginPath(); ctx.moveTo(p[0] * W, p[1] * H); ctx.lineTo(q[0] * W, q[1] * H); ctx.stroke();
    });
    ctx.shadowBlur = 0;
    [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => {
      const p = lms[i];
      if (!p || (p[2] == null ? 1 : p[2]) < MINV) return;
      ctx.beginPath(); ctx.fillStyle = "#F97316"; ctx.arc(p[0] * W, p[1] * H, Math.max(3, W / 90), 0, Math.PI * 2); ctx.fill();
    });
  }
  /* client skeleton on a dark canvas, projected like the ghost (no video):
     normalized lms -> template world via trunk scale, hip anchored at (0, 0.88) */
  function rgDrawClientDark(cv, lms, ar) {
    const ctx = cv.getContext("2d");
    const { X, Y } = rgProject(cv);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = "rgba(148,163,184,.35)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, Y(0)); ctx.lineTo(cv.width - 8, Y(0)); ctx.stroke();
    if (!lms) return;
    const g = i => { const q = lms[i]; return q && (q[2] == null ? 1 : q[2]) >= MINV ? { x: q[0] * ar, y: q[1] } : null; };
    const mid = (a, b) => (a && b) ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a || b || null);
    const sh = mid(g(11), g(12)), hp = mid(g(23), g(24));
    if (!sh || !hp) return;
    const trunk = Math.hypot(sh.x - hp.x, sh.y - hp.y);
    if (trunk < 0.02) return;
    const k = 0.45 / trunk;
    const w = pt => [(pt.x - hp.x) * k, 0.88 - (pt.y - hp.y) * k];
    const pts = {};
    [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32].forEach(i => { const q = g(i); if (q) pts[i] = w(q); });
    ctx.lineCap = "round"; ctx.lineWidth = Math.max(3, cv.width / 60);
    ctx.strokeStyle = "rgba(56,189,248,.95)"; ctx.shadowColor = "rgba(56,189,248,.9)"; ctx.shadowBlur = 10;
    RG_LM_EDGES.forEach(([a, b]) => {
      if (!pts[a] || !pts[b]) return;
      ctx.beginPath(); ctx.moveTo(X(pts[a][0]), Y(pts[a][1])); ctx.lineTo(X(pts[b][0]), Y(pts[b][1])); ctx.stroke();
    });
    ctx.shadowBlur = 0;
  }

  /* ---------------- CSS ---------------- */
  let rgCssDone = false;
  function rgCss() {
    if (rgCssDone) return; rgCssDone = true;
    const st = document.createElement("style"); st.id = "rgCss"; st.textContent = `
.rg-stage{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 10px}
.rg-cell{display:flex;flex-direction:column;gap:5px}
.rg-tag{font-size:.78rem;font-weight:900;padding:4px 10px;border-radius:999px;align-self:flex-start}
.rg-me{background:#E0F2FE;color:#075985;border:1.5px solid #7DD3FC}
.rg-g{background:#FFFBEB;color:#92400E;border:1.5px solid #FDE68A}
.rg-box{position:relative;border-radius:14px;overflow:hidden;background:#0B1220;aspect-ratio:3/4;display:flex;align-items:center;justify-content:center}
.rg-box video{width:100%;height:100%;object-fit:contain;display:block}
.rg-box canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.rg-box canvas.rg-solo{position:static}
.rg-live{display:flex;align-items:center;gap:12px;border:1.5px solid var(--soft2,#E2E8F0);border-radius:16px;padding:10px 12px;background:var(--card,#fff)}
.rg-num{flex:none;width:58px;height:58px;border-radius:18px;display:grid;place-items:center;font-weight:900;font-size:1.3rem;color:#fff;background:#94A3B8;transition:background .25s}
.rg-num.ok{background:linear-gradient(135deg,#22C55E,#15803D);box-shadow:0 8px 16px -8px rgba(34,197,94,.8)}
.rg-num.mid{background:linear-gradient(135deg,#FACC15,#CA8A04);box-shadow:0 8px 16px -8px rgba(250,204,21,.8)}
.rg-num.bad{background:linear-gradient(135deg,#F43F5E,#BE123C);box-shadow:0 8px 16px -8px rgba(244,63,94,.8)}
.rg-mid{flex:1;min-width:0}
.rg-mid b{display:block;font-size:.9rem;color:var(--navy)}
.rg-mid small{color:var(--slate);font-size:.78rem;line-height:1.5;display:block}
.rg-bar{position:absolute;inset:auto 0 0 0;height:4px;border-radius:0 0 16px 16px;background:#E2E8F0;overflow:hidden}
.rg-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#FACC15,#22C55E);transition:width .2s}
.rg-live{position:relative;overflow:hidden}
.rg-reps{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;direction:ltr}
.rg-rep{flex:none;border:1.5px solid var(--soft2,#E2E8F0);background:var(--soft,#F1F5F9);border-radius:12px;padding:8px 12px;font-weight:800;font-size:.82rem;cursor:pointer;color:var(--navy);font-family:inherit;min-height:40px}
.rg-rep.on{background:linear-gradient(135deg,#F97316,#EA580C);color:#fff;border-color:#EA580C}
`; document.head.appendChild(st);
  }

  /* ---------------- the ghost sheet ---------------- */
  function rgOpen(o) {
    rgCss();
    const T = rgTemplate(o.model);
    if (!T) { if (typeof toast === "function") toast("الشبح لسه مش جاهز للتمرين ده"); return; }
    const reps = (o.reps || []).filter(r => r && r.t1 > r.t0 && r.tBottom > r.t0 && r.tBottom < r.t1);
    if (!reps.length) { if (typeof toast === "function") toast("مفيش عدات واضحة — حلّل مجموعة فيها عدات الأول"); return; }
    const track = o.track, ar = (track && track.ar) || 0.5625;
    let ri = Math.min(o.repIndex || 0, reps.length - 1);
    let playing = true, slow = false, clk = 0, lastTs = 0;

    const body = openSheet(`<div class="between" style="margin-bottom:6px"><b style="font-size:1.05rem">👻 شبح العدة المثالية — ${rgEn(o.exName || "")}</b><button class="btn sm ghost" id="rgX">✕</button></div>
      <div class="hint" style="margin-bottom:8px">عدّتك جنب الشبح المثالي لحظة بلحظة — والتقييم الحي بيقيس قربك منه أثناء الحركة.</div>
      <div class="rg-stage">
        <div class="rg-cell"><span class="rg-tag rg-g">الشبح 👻</span><div class="rg-box"><canvas id="rgG" class="rg-solo"></canvas></div></div>
        <div class="rg-cell"><span class="rg-tag rg-me">أنت</span><div class="rg-box" id="rgMeBox">${o.videoURL ? `<video src="${o.videoURL}" muted playsinline loop preload="auto"></video><canvas id="rgMe"></canvas>` : `<canvas id="rgMe" class="rg-solo"></canvas>`}</div></div>
      </div>
      <div class="rg-live"><div class="rg-num" id="rgNum">—</div><div class="rg-mid"><b>التقييم الحي</b><small id="rgWorst">شغّل العدة وتابع الفرق بينك وبين الشبح</small></div><div class="rg-bar"><i id="rgBar"></i></div></div>
      ${reps.length > 1 ? `<div class="rg-reps" id="rgReps">${reps.map((r, i) => `<button class="rg-rep${i === ri ? " on" : ""}" data-i="${i}">عدة ${i + 1}</button>`).join("")}</div>` : ""}
      <div class="row" style="display:flex;gap:8px;margin-top:12px">
        <button class="btn navy grow" id="rgPlay">⏸ إيقاف</button>
        <button class="btn grow" id="rgSpeed">🐢 إبطاء ٠.٥x</button>
      </div>
      ${o.onBack ? `<button class="btn ghost block" id="rgBack" style="margin-top:8px">→ رجوع لنتيجة التحليل</button>` : ""}
      <p class="fl-note">👻 الشبح بيمثّل أداء مثالي استرشادي للحركة دي (مدى كامل وتحكم وثبات)، مش مقياس طبي. التقييم الحي بيقارن زواياك بزوايا الشبح في نفس لحظة العدة — فرق صغير أثناء الحركة طبيعي. الفيديو على موبايلك وما بيترفعش.</p>`);

    const v = body.querySelector("video");
    const cvMe = body.querySelector("#rgMe"), cvG = body.querySelector("#rgG");
    const elNum = body.querySelector("#rgNum"), elWorst = body.querySelector("#rgWorst"), elBar = body.querySelector("#rgBar");
    const sizeCv = cv => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(220, Math.round(r.width)); cv.height = Math.max(293, Math.round(r.width * 4 / 3)); };
    sizeCv(cvG); if (!v) sizeCv(cvMe);

    const rep = () => reps[ri];
    const phaseAt = t => { const r = rep(); return t <= r.tBottom ? 0.5 * (t - r.t0) / ((r.tBottom - r.t0) || 1) : 0.5 + 0.5 * (t - r.tBottom) / ((r.t1 - r.tBottom) || 1); };

    if (v) {
      const sync = () => { if (v.videoWidth && (cvMe.width !== v.videoWidth || cvMe.height !== v.videoHeight)) { cvMe.width = v.videoWidth; cvMe.height = v.videoHeight; } };
      v.addEventListener("loadedmetadata", () => { sync(); v.currentTime = rep().t0; v.play().catch(() => {}); }, { once: true });
      v.addEventListener("timeupdate", sync);
      if (v.readyState >= 1) { sync(); v.currentTime = rep().t0; v.play().catch(() => {}); }
    } else { clk = 0; lastTs = performance.now(); }

    const curT = now => {
      if (v) return v.currentTime;
      const r = rep();
      const dt = (now - lastTs) / 1000 * (slow ? 0.5 : 1); lastTs = now;
      if (playing) { clk += dt; const d = r.t1 - r.t0; if (clk >= d) clk = 0; }
      return r.t0 + clk;
    };

    const setPlay = p => {
      playing = p;
      body.querySelector("#rgPlay").textContent = playing ? "⏸ إيقاف" : "▶ تشغيل";
      if (v) { if (playing) v.play().catch(() => {}); else v.pause(); }
    };
    body.querySelector("#rgPlay").onclick = () => setPlay(!playing);
    body.querySelector("#rgSpeed").onclick = e => {
      slow = !slow;
      e.currentTarget.textContent = slow ? "⚡ سرعة عادية 1x" : "🐢 إبطاء ٠.٥x";
      if (v) v.playbackRate = slow ? 0.5 : 1;
    };
    body.querySelector("#rgX").onclick = () => { if (o.onBack) o.onBack(); else closeSheet(); };
    if (o.onBack) body.querySelector("#rgBack").onclick = () => o.onBack();
    body.querySelectorAll(".rg-rep").forEach(b => b.onclick = () => {
      ri = +b.dataset.i; clk = 0; lastTs = performance.now();
      body.querySelectorAll(".rg-rep").forEach(x => x.classList.toggle("on", x === b));
      if (v) { v.currentTime = rep().t0; if (playing) v.play().catch(() => {}); }
    });

    const tick = now => {
      if (!body.isConnected) { if (v) try { v.pause(); } catch (_) {} return; }
      const r = rep();
      let t = curT(now || performance.now());
      if (v && playing && t >= r.t1 - 0.03) { v.currentTime = r.t0; t = r.t0; }
      if (t < r.t0) t = r.t0;
      const ph = Math.max(0, Math.min(1, phaseAt(t)));
      rgDrawGhost(cvG, T, ph);
      const fr = track ? rgFrameAt(track, t) : null;
      if (v) rgDrawClientOv(cvMe, fr ? fr.lms : null); else rgDrawClientDark(cvMe, fr ? fr.lms : null, ar);
      /* live score */
      const ca = fr ? rgClientAngles(fr.lms, ar) : null;
      if (ca) {
        const ga = rgGhostAngles(T, ph);
        let lost = 0, worst = null;
        T.score.forEach(([k, w]) => {
          if (ca[k] == null || ga[k] == null) return;
          const d = Math.abs(ca[k] - ga[k]);
          const pen = Math.min(w === 2 ? 18 : 10, d * (w === 2 ? 0.9 : 0.7));
          lost += pen;
          if (!worst || d > worst.d) worst = { k, d, mine: ca[k], his: ga[k] };
        });
        const sc = Math.max(5, Math.min(100, Math.round(100 - lost)));
        elNum.textContent = sc;
        elNum.className = "rg-num " + (sc >= 80 ? "ok" : sc >= 60 ? "mid" : "bad");
        elBar.style.width = sc + "%";
        if (worst && worst.d >= 4) {
          const dir = worst.mine < worst.his ? "أقل" : "أكتر";
          elWorst.textContent = "أكبر فرق دلوقتي: " + RG_JLBL[worst.k] + " " + rgN(worst.d) + "° " + dir + " من الشبح (أنت " + rgN(worst.mine) + "° · الشبح " + rgN(worst.his) + "°)";
        } else elWorst.textContent = "👻 مطابق للشبح في اللقطة دي — كمّل بنفس الإحساس";
      } else {
        elNum.textContent = "—"; elNum.className = "rg-num"; elBar.style.width = "0";
        elWorst.textContent = "الجسم مش واضح في اللقطة دي";
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return body;
  }

  window.RepGhost = { open: rgOpen, available: rgAvailable, templateFor: rgTemplate, _angles: rgGhostAngles, _poseAt: rgPoseAt };
})();
