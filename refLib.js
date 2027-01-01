/* Mofit · مكتبة المرجع — coach reference library
   One clip per exercise, analysed on upload (rep count, rep timing, joint angles at the
   bottom of every rep) and reused for every client. Everything here is computed from
   pose tracking on the clip itself; nothing is estimated or invented. */
const REF_JOINTS = [
  ["الركبة الشمالية", 23, 25, 27], ["الركبة اليمنى", 24, 26, 28],
  ["الكوع الشمال", 11, 13, 15], ["الكوع اليمين", 12, 14, 16],
  ["الورك الشمال", 11, 23, 25], ["الورك اليمين", 12, 24, 26],
  ["الكتف الشمال", 23, 11, 13], ["الكتف اليمين", 24, 12, 14]];

let refModelReady = null;
async function refEnsure() {
  if (!window.apInit) {
    if (!window.apTrack) {
      await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "pose-auto.js?v=3"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    }
  }
  if (!refModelReady) refModelReady = apInit("lite", null, "VIDEO");
  return refModelReady;
}
let refImgReady = null;
async function refEnsureImg() {
  if (!window.apInit) {
    if (!window.apTrack) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "pose-auto.js?v=3"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  if (!refImgReady) refImgReady = apInit("lite", null, "IMAGE");
  return refImgReady;
}
const refAngle = (a, b, c) => {
  if (!a || !b || !c) return null;
  if (typeof apAngle === "function") return Math.round(apAngle({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, { x: c[0], y: c[1] }));
  const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  const d = v1[0] * v2[0] + v1[1] * v2[1], m1 = Math.hypot(v1[0], v1[1]), m2 = Math.hypot(v2[0], v2[1]);
  if (!m1 || !m2) return null;
  return Math.round(Math.acos(Math.max(-1, Math.min(1, d / (m1 * m2)))) * 180 / Math.PI);
};
const refVis = (lms, ia, ib, ic) => Math.min(lms[ia] ? lms[ia][2] : 0, lms[ib] ? lms[ib][2] : 0, lms[ic] ? lms[ic][2] : 0);

/* Rep counting on the joint that actually moves most in the clip.
   Hysteresis between 30% and 70% of the joint's own range: a rep is one full
   down-and-up cycle, recorded at its bottom (the position the coach marks). */
async function refAnalyse(video, onProgress, jointIdx) {
  await refEnsure();
  const tr = await apTrack(video, 6, onProgress);
  const frames = (tr && tr.frames) || [];
  const expected = Math.max(1, Math.round((Number(video.duration) || 0) * (tr.fps || 6)));
  if (frames.length < 6) return { ok: false, reason: "مقدرتش ألاقي جسم واضح في الفيديو ده", samples: frames.length };

  const series = REF_JOINTS.map(([name, ia, ib, ic]) => ({
    name, ia, ib, ic,
    pts: frames.map(f => ({ t: f.t, lms: f.lms, deg: refAngle(f.lms[ia], f.lms[ib], f.lms[ic]), vis: refVis(f.lms, ia, ib, ic) })).filter(p => p.deg != null)
  })).filter(s => s.pts.length >= 6);

  if (!series.length) return { ok: false, reason: "الجسم ظاهر بس الزوايا مش مقروءة — جرّب فيديو أوضح", samples: frames.length };

  let work = null;
  if (jointIdx != null && REF_JOINTS[jointIdx]) {
    const want = REF_JOINTS[jointIdx][0];
    const picked = series.find(s => s.name === want);
    if (picked) {
      const v = picked.pts.map(p => p.deg).sort((a, b) => a - b);
      work = { ...picked, lo: v[Math.floor(v.length * 0.1)], hi: v[Math.floor(v.length * 0.9)] };
      work.span = work.hi - work.lo;
      work.chosen = true;
    }
  }
  if (!work) series.forEach(s => {
    const v = s.pts.map(p => p.deg).sort((a, b) => a - b);
    const lo = v[Math.floor(v.length * 0.1)], hi = v[Math.floor(v.length * 0.9)], span = hi - lo;
    if (!work || span > work.span) work = { ...s, lo, hi, span };
  });
  if (!work) return { ok: false, reason: "مقدرتش أحدد المفصل اللي بيتحرك", samples: frames.length };

  const smooth = s => s.map((p, i) => {
    const w = s.slice(Math.max(0, i - 1), Math.min(s.length, i + 2));
    return { ...p, deg: Math.round(w.reduce((a, b) => a + b.deg, 0) / w.length) };
  });
  const pts = smooth(work.pts);
  const lo = work.lo, hi = work.hi, span = work.span;
  const downAt = lo + span * 0.3, upAt = lo + span * 0.7;

  const reps = [];
  let phase = "up", segStart = pts[0].t, lowPt = null;
  for (const p of pts) {
    if (phase === "up" && p.deg <= downAt) { phase = "down"; segStart = p.t; lowPt = p; }
    else if (phase === "down") {
      if (!lowPt || p.deg < lowPt.deg) lowPt = p;
      if (p.deg >= upAt) {
        reps.push({ start: +segStart.toFixed(2), bottom: +lowPt.t.toFixed(2), end: +p.t.toFixed(2), deg: lowPt.deg, top: Math.round(Math.max(...pts.filter(q => q.t >= segStart && q.t <= p.t).map(q => q.deg))), lms: lowPt.lms, vis: +lowPt.vis.toFixed(2) });
        phase = "up"; lowPt = null;
      }
    }
  }
  // a rep whose up-swing is cut off by the end of the clip still counts as a bottom, but says so
  let partial = false;
  if (phase === "down" && lowPt && lowPt.deg <= downAt) { partial = true; }

  const anglesAtBottom = REF_JOINTS.map(([name, ia, ib, ic]) => {
    const vals = reps.map(r => refAngle(r.lms[ia], r.lms[ib], r.lms[ic])).filter(v => v != null);
    return vals.length ? { name, deg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), n: vals.length } : null;
  }).filter(Boolean);

  const tempo = reps.length >= 1 ? +(reps.reduce((a, r) => a + (r.end - r.start), 0) / reps.length).toFixed(2) : null;
  const descent = reps.length ? +(reps.reduce((a, r) => a + (r.bottom - r.start), 0) / reps.length).toFixed(2) : null;
  const ascent = reps.length ? +(reps.reduce((a, r) => a + (r.end - r.bottom), 0) / reps.length).toFixed(2) : null;

  const warnings = [];
  if (frames.length < expected * 0.5) warnings.push("التتبع لقى الجسم في " + frames.length + " لقطة من " + expected + " — الحركة سريعة أو اللقطة مش واضحة، الأرقام تقريبية.");
  if (reps.some(r => r.vis < 0.5)) warnings.push("في تكرارات المفصل كان مش ظاهر فيها بوضوح — الزاوية عندها أقل ثقة.");
  if (span < 25) warnings.push("المدى اللي المفصل اتحرك فيه " + span + "° بس — يمكن الفيديو مش فيه حركة كاملة أو المفصل مش في الكادر.");
  if (partial) warnings.push("الفيديو بيخلص والتكرار الأخير لسه في النزول — متحسبش.");
  if (tr.diag && tr.diag.delegate) warnings.push("النموذج اشتغل على " + (tr.diag.delegate === "GPU" ? "كرت الرسوميات" : "المعالج") + ".");

  /* Compact per-frame angle series, stored with the analysis so the compare panel can find a frame
     at a given angle without rescanning the clip, and the chart and the mistake marking can read it
     straight from the row. Versioned: v is the format, so a later change can migrate instead of
     guessing what an old stored series means. Times to 0.01s, angles to 0.1°, joints in a fixed
     order named once in j. A joint that is not readable on a frame is null, never 0. */
  const seriesV1 = {
    v: 1, fps: tr.fps || 6,
    j: REF_JOINTS.map(x => x[0]),
    t: frames.map(f => +f.t.toFixed(2)),
    a: frames.map(f => REF_JOINTS.map(([n, ia, ib, ic]) => {
      const d = refAngle(f.lms[ia], f.lms[ib], f.lms[ic]);
      return d == null ? null : Math.round(d * 10) / 10;
    }))
  };
  return {
    ok: true, v: 1, duration: +(Number(video.duration) || 0).toFixed(2), fps: tr.fps || 6,
    series: seriesV1,
    samples: frames.length, expected,
    working: { name: work.name, joint: work.ib, chosen: !!work.chosen }, span, lo, hi,
    reps: reps.map((r, i) => ({ n: i + 1, start: r.start, bottom: r.bottom, end: r.end, deg: r.deg, top: r.top, vis: r.vis })),
    repCount: reps.length, tempo, descent, ascent,
    anglesAtBottom, warnings
  };
}

/* ---------- showcase page: مكتبة المرجع ---------- */
function refCss() {
  if (document.getElementById("refCss")) return;
  const st = document.createElement("style"); st.id = "refCss";
  st.textContent = `
.rfx{--rfx-bg:#0B1220;--rfx-card:#111C31;--rfx-line:#1E293B;--rfx-mut:#94A3B8;--rfx-ink:#F8FAFC;--rfx-acc:#F97316;display:flex;flex-direction:column;gap:14px;color:var(--rfx-ink,#F1F5F9)}
.rfx-hero{position:relative;overflow:hidden;border-radius:20px;padding:18px 16px;background:radial-gradient(120% 140% at 100% 0%,#1B2A45 0%,#0B1220 55%);border:1px solid var(--rfx-line)}
.rfx-hero h2{margin:0;font-size:1.35rem;letter-spacing:-.02em}
.rfx-hero p{margin:6px 0 0;color:var(--rfx-mut);font-size:.85rem;line-height:1.8;max-width:44ch}
.rfx-hero .rfx-kpi{display:flex;gap:18px;margin-top:14px}
.rfx-hero .rfx-kpi div{display:flex;flex-direction:column}
.rfx-hero .rfx-kpi b{font-size:1.3rem;font-variant-numeric:tabular-nums;color:var(--rfx-ink,#F8FAFC)}
.rfx-hero .rfx-kpi i{font-style:normal;font-size:.68rem;color:var(--rfx-mut)}
.rfx-grid{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:720px){.rfx-grid{grid-template-columns:1fr 1fr}}
@media(min-width:1100px){.rfx-grid{grid-template-columns:repeat(3,1fr)}}
.rfx-tile{position:relative;border-radius:18px;overflow:hidden;background:linear-gradient(160deg,#16223A,#0E1728);border:1px solid var(--rfx-line);cursor:pointer;transition:transform .15s ease,border-color .15s}
.rfx-tile:active{transform:scale(.99)}
.rfx-tile:hover{border-color:#334155}
.rfx-tile .body{padding:14px 14px 12px}
.rfx-tile h3{margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px}
.rfx-tile .sub{margin-top:2px;font-size:.74rem;color:var(--rfx-mut)}
.rfx-nums{display:flex;gap:14px;margin-top:12px}
.rfx-nums div{display:flex;flex-direction:column}
.rfx-nums b{font-size:1.25rem;color:#F8FAFC;font-variant-numeric:tabular-nums;line-height:1.1}
.rfx-nums i{font-style:normal;font-size:.64rem;color:var(--rfx-mut);margin-top:2px}
.rfx-nums b.acc{color:var(--rfx-acc)}
.rfx-tag{font-size:.64rem;font-weight:800;padding:3px 8px;border-radius:999px;background:rgba(249,115,22,.14);color:#FDBA74;border:1px solid rgba(249,115,22,.3)}
.rfx-tag.grey{background:rgba(148,163,184,.12);color:#CBD5E1;border-color:rgba(148,163,184,.25)}
.rfx-up{display:flex;gap:8px;margin-top:14px;align-items:center;flex-wrap:wrap}
.rfx-up .rfx-in{flex:1;min-width:180px}
.rfx-src{margin-top:10px;font-size:.7rem;color:var(--rfx-mut);line-height:1.6}
.rfx-src b{color:#E2E8F0}
.rfx-src a{color:#FDBA74;text-decoration:none}
.rfx-rights{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.rfx-chip{font-size:.6rem;font-weight:700;padding:3px 8px;border-radius:999px;border:1px solid rgba(148,163,184,.28);color:#CBD5E1;background:rgba(148,163,184,.1);text-transform:none}
.rfx-chip.lic{border-color:rgba(56,189,248,.32);color:#7DD3FC;background:rgba(56,189,248,.1)}
.rfx-chip.vet{border-color:rgba(250,204,21,.3);color:#FDE68A;background:rgba(250,204,21,.1)}
.rfx-note{margin-top:6px;font-size:.62rem;color:#94A3B8;line-height:1.6}
.rfx-note summary{cursor:pointer;color:#FDBA74;font-weight:700}
.rfx-stage{border-radius:20px;background:var(--rfx-card);border:1px solid var(--rfx-line);padding:12px}
.rfx-stage-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.rfx-stage-top h3{margin:0;font-size:1.05rem;flex:1}
.rfx-back{border:1px solid var(--rfx-line);background:#0F172A;color:#E2E8F0;border-radius:11px;padding:7px 11px;font-family:inherit;font-size:.78rem;font-weight:700;cursor:pointer}
.rfx-panes{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:820px){.rfx-panes{grid-template-columns:1fr 1fr}}
.rfx-pane{position:relative}
.rfx-pane .lbl{display:flex;justify-content:space-between;align-items:center;font-size:.72rem;color:var(--rfx-mut);margin-bottom:5px}
.rfx-pane .lbl b{color:#F8FAFC;font-size:.8rem}
.rfx-pane .lbl .deg{font-weight:800;color:#22C55E;font-variant-numeric:tabular-nums}
.rfx-wrap{position:relative;background:#000;border-radius:14px;overflow:hidden;border:1px solid var(--rfx-line)}
.rfx-wrap video{display:block;width:100%;height:100%;object-fit:contain;background:#000}
.rfx-wrap canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rfx-empty{display:flex;align-items:center;justify-content:center;min-height:150px;color:#64748B;font-size:.78rem;padding:12px;text-align:center;line-height:1.8}
.rfx-modes{display:flex;gap:6px;margin-top:12px;flex-wrap:wrap}
.rfx-modes .rfx-btn.on{background:#F97316;color:#0B1220;border-color:#F97316}
.rfx-ghost{display:none;margin-top:10px;border-radius:16px;overflow:hidden;background:#000}
.rfx-ghost.on{display:block}
.rfx-ghostpad{position:relative;width:100%;padding-top:56.25%}
.rfx-ghost video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.rfx-ghost video[data-p="gcv"]{mix-blend-mode:screen;opacity:.55;transform-origin:50% 50%}
.rfx-ghostbar{display:none;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:10px;border-radius:14px;background:#0F172A;border:1px solid var(--rfx-line)}
.rfx-ghostbar input[type=range]{flex:1;min-width:110px;accent-color:#F97316}
.rfx-ghostbar span{font-size:.74rem;color:#94A3B8}
.rfx-diff{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;padding:10px;border-radius:14px;background:#0F172A;border:1px solid var(--rfx-line)}
.rfx-diff b{font-size:2.6rem;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.rfx-shot{position:relative;aspect-ratio:16/9;height:auto;background:linear-gradient(135deg,#1B2A45,#0B1220);overflow:hidden}
.rfx-shot img{width:100%;height:100%;object-fit:cover;opacity:.9}
.rfx-cap{position:absolute;inset-inline-start:8px;bottom:8px;background:rgba(11,18,32,.74);color:#CBD5E1;font-size:.62rem;padding:3px 7px;border-radius:7px;max-width:88%;line-height:1.5}
.rfx-shot.empty{display:flex;align-items:center;justify-content:center}
.rfx-shot.empty span{font-size:1.6rem;font-weight:800;color:#334155}
.rfx-tl{display:flex;gap:4px;align-items:stretch;background:#0F172A;border:1px solid var(--rfx-line);border-radius:12px;padding:6px}
.rfx-seg{flex:1 1 0;min-width:0;border-radius:8px;background:linear-gradient(180deg,rgba(249,115,22,.22),rgba(249,115,22,.08));border:1px solid rgba(249,115,22,.35);padding:5px 4px;text-align:center}
.rfx-seg b{display:block;font-size:.82rem;color:#FDBA74;font-variant-numeric:tabular-nums}
.rfx-seg i{font-style:normal;font-size:.58rem;color:#94A3B8}
.rfx-diff span{font-size:.72rem;color:var(--rfx-mut)}
.rfx-joints{display:flex;gap:6px;overflow-x:auto;margin-top:10px;padding-bottom:2px;-webkit-overflow-scrolling:touch}
.rfx-j{flex:none;border:1px solid var(--rfx-line);background:#0F172A;color:#CBD5E1;border-radius:999px;padding:6px 11px;font-size:.74rem;font-weight:700;font-family:inherit;cursor:pointer;white-space:nowrap}
.rfx-j.on{background:rgba(249,115,22,.16);border-color:rgba(249,115,22,.45);color:#FDBA74}
.rfx-ana{margin-top:12px}
.rfx-ana h4{margin:0 0 8px;font-size:.82rem;color:var(--rfx-mut);font-weight:700}
.rfx-reps{display:flex;gap:6px;flex-wrap:wrap}
.rfx-rep{flex:none;min-width:52px;border-radius:10px;background:#0F172A;border:1px solid var(--rfx-line);padding:6px 8px;text-align:center}
.rfx-rep b{display:block;font-size:.9rem;color:#F8FAFC;font-variant-numeric:tabular-nums}
.rfx-rep i{font-style:normal;font-size:.6rem;color:var(--rfx-mut)}
.rfx-warn{margin-top:10px;font-size:.72rem;line-height:1.8;color:#FCD34D;background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.25);border-radius:12px;padding:9px 11px}
.rfx-note{margin-top:8px;font-size:.7rem;line-height:1.8;color:var(--rfx-mut,#94A3B8)}
.rfx-add{border-radius:16px;background:var(--rfx-card);border:1px solid var(--rfx-line);padding:0}
.rfx-add summary{cursor:pointer;list-style:none;padding:13px 14px;font-size:.85rem;font-weight:800;color:#E2E8F0}
.rfx-add summary::-webkit-details-marker{display:none}
.rfx-add .in{padding:0 14px 14px;display:flex;flex-direction:column;gap:8px}
.rfx-in{border:1px solid var(--rfx-line);background:#0F172A;color:#F1F5F9;border-radius:11px;padding:9px 11px;font-family:inherit;font-size:.85rem;width:100%}
.rfx-btn{border:1px solid var(--rfx-line);background:#0F172A;color:#E2E8F0;border-radius:12px;padding:9px 13px;font-weight:800;font-size:.82rem;font-family:inherit;cursor:pointer}
.rfx-btn.pri{background:var(--rfx-acc);border-color:var(--rfx-acc);color:#0B1220}
.rfx-bar{height:5px;background:#1E293B;border-radius:99px;overflow:hidden}
.rfx-bar i{display:block;height:100%;background:var(--rfx-acc);width:0%}
.rfx-pick{display:flex;gap:6px;margin-top:10px}
.rfx-pick select{flex:1;min-width:0;border:1px solid var(--rfx-line);background:#0F172A;color:#E2E8F0;border-radius:11px;padding:8px 10px;font-family:inherit;font-size:.8rem}`;
  document.head.appendChild(st);
}
const refEsc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// حقوق الاستخدام وتقييم المهارة حاجتين منفصلتين: الرخصة ما تحددش إن التمرين متقيّم من مختص.
const refRights = (r) => {
  const lic = `<span class="rfx-chip lic">حقوق الاستخدام: ${refEsc(r.source_license || "غير محددة")}</span>`;
  const vet = r.vetting === "verified"
    ? `<span class="rfx-chip vet">تقييم فني: موثّق</span>`
    : `<span class="rfx-chip vet">تقييم فني: غير موثّق</span>`;
  const note = r.reuse_note ? `<details class="rfx-note"><summary>شروط المصدر</summary>${refEsc(r.reuse_note)}</details>` : "";
  return `<div class="rfx-rights">${lic}${vet}</div>${note}`;
};
async function refList() { const { data } = await sb.from("form_references").select("*").order("exercise"); return data || []; }

/* how much of the storage bucket is actually in use: walked folder by folder, because the API only
   lists one level at a time. Numbers are real bytes, not an estimate. */
async function refStorageBytes() {
  const bucket = sb.storage.from("posing");
  let bytes = 0, files = 0;
  const walk = async prefix => {
    let offset = 0;
    for (;;) {
      const { data, error } = await bucket.list(prefix, { limit: 100, offset: offset });
      if (error || !data || !data.length) break;
      for (const it of data) {
        const isFolder = !it.id && !it.metadata;
        if (isFolder) await walk(prefix ? prefix + "/" + it.name : it.name);
        else {
          const sz = (it.metadata && (it.metadata.size || it.metadata.contentLength)) || 0;
          bytes += sz; files++;
        }
      }
      if (data.length < 100) break;
      offset += 100;
    }
  };
  try { await walk(""); } catch (e) {}
  return { bytes: bytes, files: files };
}
const REF_MB = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + " جيجا" : Math.round(b / 1048576 * 10) / 10 + " ميجا";

/* a still frame from the clip, at the rep bottom with the clearest body, as a small JPEG data URL */
async function refPoster(video, a) {
  try {
    const reps = (a && a.reps) || [];
    const pick = reps.length ? reps.reduce((x, y) => ((x.vis == null ? 1 : x.vis) >= (y.vis == null ? 1 : y.vis) ? x : y)) : null;
    const t = pick && pick.bottom != null ? pick.bottom : (Number(video.duration) || 0) * 0.4;
    await new Promise(ok => { video.addEventListener("seeked", ok, { once: true }); try { video.currentTime = t; } catch (e) {} setTimeout(ok, 3500); });
    const vw = video.videoWidth || 16, vh = video.videoHeight || 9;
    const W = 480, H = Math.max(120, Math.round(W * vh / vw));
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    c.getContext("2d").drawImage(video, 0, 0, W, H);
    const url = c.toDataURL("image/jpeg", 0.6);
    return url && url.length > 2000 ? url : null;
  } catch (e) { return null; }
}
async function refSigned(path) {
  for (let i = 0; i < 3; i++) {
    try { const { data } = await sb.storage.from("posing").createSignedUrl(path, 3600); if (data && data.signedUrl) return data.signedUrl; } catch (e) {}
    await new Promise(r => setTimeout(r, 700));
  }
  return null;
}

const REF_J = [["الركبة", 23, 25, 27], ["الركبة اليمنى", 24, 26, 28], ["الكوع", 11, 13, 15], ["الكوع اليمين", 12, 14, 16],
  ["الورك", 11, 23, 25], ["الورك اليمين", 12, 24, 26], ["الكتف", 23, 11, 13], ["الكتف اليمين", 24, 12, 14]];
const refDeg = (a, b, c) => {
  if (!a || !b || !c) return null;
  const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  const d = v1[0] * v2[0] + v1[1] * v2[1], m1 = Math.hypot(v1[0], v1[1]), m2 = Math.hypot(v2[0], v2[1]);
  if (!m1 || !m2) return null;
  return Math.round(Math.acos(Math.max(-1, Math.min(1, d / (m1 * m2)))) * 180 / Math.PI);
};

async function viewRefs(el) {
  refCss();
  const root = document.createElement("div"); root.className = "rfx"; el.appendChild(root);
  let open = null;

  const statTile = (l, v, acc) => `<div><b class="${acc ? "acc" : ""}">${v}</b><i>${l}</i></div>`;

  const renderGrid = async () => {
    open = null;
    /* The library sits behind two slow reads: the row set (every poster is a data URL, so it is
       hundreds of KB) and a folder-by-folder walk of the storage bucket. Painting nothing until both
       come back left the tab an empty box for seconds on a phone, so the shell is painted at once and
       the two reads run side by side. */
    if (root.isConnected) root.innerHTML = `<div class="rfx-hero"><h2>📚 مكتبة المرجع</h2>
        <p>مرجع واحد لكل تمرين. بيتحلّل مرة واحدة — تكرارات، إيقاع، زوايا المفاصل — ويفضل معاك لكل عميل.</p>
        <div class="rfx-kpi"><div><b>…</b><i>تمرين في المكتبة</i></div><div><b>…</b><i>متحلّل رقمياً</i></div><div><b>…</b><i>مستخدم من التخزين</i></div></div>
        <div class="rfx-note" style="margin-top:8px">بيحمّل المكتبة…</div></div>`;
    const storageP = refStorageBytes().catch(() => null);
    const rows = await refList();
    if (!root.isConnected) return;              /* tab was left while the list was loading */
    const total = rows.length, analysed = rows.filter(r => r.reps != null).length;
    let usedTxt = "—";
    try { const u = await storageP; if (u) usedTxt = u.files ? REF_MB(u.bytes) : "0 ميجا"; } catch (e) {}
    const tiles = rows.map(r => {
      const a = r.analysis || {};
      return `<div class="rfx-tile" data-ex="${refEsc(r.exercise)}">${r.poster ? `<div class="rfx-shot"><img src="${refEsc(r.poster)}" alt="${refEsc(r.exercise)}">${r.poster_note ? `<span class="rfx-cap">${refEsc(r.poster_note)}</span>` : ""}</div>` : `<div class="rfx-shot empty"><span>${refEsc(String(r.exercise).slice(0, 2))}</span></div>`}<div class="body">
        <h3>${refEsc(r.label || r.exercise)} ${r.video_path ? `<span class="rfx-tag">جاهز للمقارنة</span>` : `<span class="rfx-tag grey">لينك خارجي</span>`}</h3>
        <div class="sub">${a.working ? "المفصل: " + refEsc(a.working.name) : "من غير تحليل رقمي"}</div>
        <div class="rfx-nums">
          ${r.technique_only ? statTile("تكرار · مرجع تقنية", "—") : (r.reps != null ? statTile("تكرار", r.reps, true) : statTile("تكرار · مش متحسب", "—"))}
          ${r.technique_only ? "" : (a.tempo != null && r.reps != null && r.reps >= 3 ? statTile("ثانية/تكرار", a.tempo) : "")}
          ${a.span != null ? statTile("مدى الحركة", a.span + "°") : statTile("مدى الحركة", "—")}
        </div>
        ${r.source_name ? `<div class="rfx-src">مرجع <b>${refEsc(r.source_name)}</b>${r.source_credential ? " · " + refEsc(r.source_credential) : ""}${r.source_url ? ` · <a href="${refEsc(r.source_url)}" target="_blank" rel="noopener">المصدر</a>` : ""}</div>` : ""}${refRights(r)}
      </div></div>`;
    }).join("");

    if (!root.isConnected) return;
    root.innerHTML = `
      <div class="rfx-hero"><h2>📚 مكتبة المرجع</h2>
        <p>مرجع واحد لكل تمرين. بيتحلّل مرة واحدة — تكرارات، إيقاع، زوايا المفاصل — ويفضل معاك لكل عميل.</p>
        <div class="rfx-kpi">${statTile("تمرين في المكتبة", total)}${statTile("متحلّل رقمياً", analysed, true)}${statTile("مستخدم من التخزين", usedTxt)}</div>
        <div class="rfx-note" style="margin-top:6px">${usedTxt === "—" ? "" : "الفيديوهات في التخزين مش في قاعدة البيانات · حد الملف الواحد 50 ميجا · الخطة المجانية 1 جيجا · الحذف بيرجّع المساحة"}</div>
        <div class="rfx-up"><input class="rfx-in" data-r="hname" placeholder="اسم التمرين اللي هترفعه (مثال: سكوات)" maxlength="40"><button class="rfx-btn pri" data-r="hpick">⬆️ ارفع فيديو من جهازك</button></div>
        <div class="rfx-bar" data-r="hbar" style="display:none"><i></i></div>
        <div class="rfx-bar" data-r="hbar2" style="display:none;background:transparent;height:auto;color:#FDBA74;font-size:.74rem"></div>
        <input type="file" accept="video/*" data-r="hinp" style="display:none"></div>
      ${rows.length ? `<div class="rfx-grid">${tiles}</div>` : `<div class="rfx-stage"><div style="padding:6px 4px 2px">
          <div style="font-size:1.05rem;font-weight:800">المكتبة فاضية — ابدأ بتمرين واحد</div>
          <p class="rfx-note" style="font-size:.78rem">أول ما تضيف تمرين، الحتة دي بتتحول لمقارنة: فيديو المرجع جنب فيديو العميل، الزاوية مرسومة على الاتنين، والفرق بالدرجات في النص. وتحتهم تحليل المرجع: عدد التكرارات، إيقاع كل تكرار، وزوايا المفاصل عند القاع.</p>
          <div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:14px"><button class="rfx-btn pri" data-r="cta">➕ ضيف أول تمرين</button><span class="rfx-note" style="margin:0">يفتحلك الرفع على طول</span></div>
          <div class="rfx-note">ضيف من «➕ ضيف مرجع» تحت.</div>
        </div></div>`}
      <details class="rfx-add"><summary>➕ مرجع خارجي بلينك · واختيار المفصل</summary><div class="in">
        <div style="font-size:.72rem;color:var(--rfx-mut,#94A3B8);line-height:1.8">للرفع من جهازك استخدم الزرار البرتقالي فوق. من هنا: سجّل مرجع خارجي بلينك، أو اختار المفصل قبل الرفع.</div>
        <input class="rfx-in" data-r="name" placeholder="اسم التمرين" maxlength="40">
        <select class="rfx-in" data-r="joint"><option value="">المفصل: تلقائي (أكبر حركة في الفيديو)</option>${REF_JOINTS.map((j, i) => `<option value="${i}">المفصل: ${j[0]}</option>`).join("")}</select>
        <button class="rfx-btn pri" data-r="pick">ارفع فيديو وحلّله</button>
        <div class="rfx-bar" data-r="bar" style="display:none"><i></i></div>
        <div class="rfx-bar" data-r="bar2" style="display:none;background:transparent;height:auto;color:#FDBA74;font-size:.74rem"></div>
        <input type="file" accept="video/*" data-r="inp" style="display:none">
        <div style="height:1px;background:#1E293B;margin:6px 0"></div>
        <input class="rfx-in" data-r="xname" placeholder="اسم التمرين للمرجع الخارجي" maxlength="40">
        <input class="rfx-in" data-r="xsrc" placeholder="اسم المدرب" maxlength="60">
        <input class="rfx-in" data-r="xcred" placeholder="شهادته (مثال: DPT, CSCS)" maxlength="80">
        <input class="rfx-in" data-r="xurl" placeholder="لينك الفيديو" maxlength="300">
        <button class="rfx-btn" data-r="xadd">احفظ المرجع الخارجي</button>
      </div></details>`;

    root.querySelectorAll("[data-ex]").forEach(t => t.onclick = () => { open = t.dataset.ex; renderStage(); });
    const cta = root.querySelector('[data-r="cta"]');
    if (cta) cta.onclick = () => {
      const d = root.querySelector("details.rfx-add"); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "center" }); }
      const n = root.querySelector('[data-r="name"]'); if (n) setTimeout(() => n.focus(), 350);
    };
    const inp = root.querySelector('[data-r="inp"]');
    root.querySelector('[data-r="pick"]').onclick = () => {
      if (!root.querySelector('[data-r="name"]').value.trim()) return toast("اكتب اسم التمرين الأول");
      inp.click();
    };
    inp.onchange = ev => refUpload(ev.target.files && ev.target.files[0], ev.target, root, renderGrid);
    const hname = root.querySelector('[data-r="hname"]'), hpick = root.querySelector('[data-r="hpick"]'), hinp = root.querySelector('[data-r="hinp"]');
    if (hpick && hinp) {
      hpick.onclick = () => { if (!hname.value.trim()) { hname.focus(); return toast("اكتب اسم التمرين الأول"); } hinp.click(); };
      hinp.onchange = ev => refUpload(ev.target.files && ev.target.files[0], ev.target, root, renderGrid, { name: hname, bar: root.querySelector('[data-r="hbar"]'), bar2: root.querySelector('[data-r="hbar2"]') });
    }
    root.querySelector('[data-r="xadd"]').onclick = async () => {
      const ex = root.querySelector('[data-r="xname"]').value.trim(), src = root.querySelector('[data-r="xsrc"]').value.trim();
      const cred = root.querySelector('[data-r="xcred"]').value.trim(), url = root.querySelector('[data-r="xurl"]').value.trim();
      if (!ex || !src || !url) return toast("اسم التمرين واسم المدرب واللينك مطلوبين");
      if (!/^https?:\/\//i.test(url)) return toast("اللينك لازم يبدأ بـ http");
      const { error } = await sb.from("form_references").upsert({ exercise: ex, source_name: src, source_credential: cred || null, source_url: url, updated_at: new Date().toISOString() }, { onConflict: "exercise" });
      if (error) return toast("تعذر الحفظ");
      toast("✓ اتحفظ"); renderGrid();
    };
  };

  const refUpload = async (f, input, root, done, ui) => {
    if (input) input.value = "";
    if (!f) return;
    const nameEl = (ui && ui.name) || root.querySelector('[data-r="name"]');
    const name = (nameEl && nameEl.value || "").trim();
    if (!name) return toast("اكتب اسم التمرين الأول");
    if (f.size > 60 * 1024 * 1024) return toast("المرجع أكبر من ٦٠ ميجا");
    const bar = (ui && ui.bar) || root.querySelector('[data-r="bar"]'), msg = (ui && ui.bar2) || root.querySelector('[data-r="bar2"]');
    bar.style.display = ""; msg.style.display = ""; msg.textContent = "بيجهّز النموذج…"; bar.querySelector("i").style.width = "4%";
    const v = document.createElement("video");
    v.src = URL.createObjectURL(f); v.muted = true; v.playsInline = true; v.preload = "auto";
    v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
    document.body.appendChild(v);
    try {
      await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error("video")); setTimeout(ok, 8000); });
      if (!v.duration) throw new Error("duration");
      const jsel = root.querySelector('[data-r="joint"]');
      const jidx = jsel && jsel.value !== "" ? +jsel.value : null;
      const a = await refAnalyse(v, p => { bar.querySelector("i").style.width = Math.round(8 + p * 82) + "%"; msg.textContent = "بيحلّل " + Math.round(p * 100) + "%"; }, jidx);
      if (!a.ok) { msg.textContent = ""; bar.style.display = "none"; toast("⚠️ " + a.reason); return; }
      const ext = (f.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
      const path = `ref/${encodeURIComponent(name).replace(/%/g, "").slice(0, 30)}-${Date.now().toString(36)}.${ext}`;
      bar.querySelector("i").style.width = "94%"; msg.textContent = "بيرفع…";
      const { error: ue } = await sb.storage.from("posing").upload(path, f, { contentType: f.type || "video/mp4", upsert: false });
      if (ue) { msg.textContent = ""; bar.style.display = "none"; toast("تعذر رفع المرجع"); return; }
      const poster = await refPoster(v, a);
      const { error: ie } = await sb.from("form_references").upsert({ exercise: name, video_path: path, label: name, duration: a.duration, reps: a.repCount, analysis: a, poster, updated_at: new Date().toISOString() }, { onConflict: "exercise" });
      if (ie) { await sb.storage.from("posing").remove([path]); msg.textContent = ""; bar.style.display = "none"; toast("تعذر حفظ المرجع"); return; }
      toast("✓ اتحفظ — " + a.repCount + " تكرار اتقروا");
      if (done) done();
    } catch (e) {
      msg.textContent = ""; bar.style.display = "none"; toast("تعذر تحليل الفيديو ده");
    } finally { try { URL.revokeObjectURL(v.src); } catch (_) {} v.remove(); }
  };

  const renderStage = async () => {
    const rows = await refList();
    const row = rows.find(r => r.exercise === open);
    if (!row) return renderGrid();
    const a = row.analysis || null;
    const refUrl = row.video_path ? await refSigned(row.video_path) : null;
    /* المفصل بييجي من اسم التمرين مش من أول تاب في القايمة: بناخد اللي التحليل اختاره، وبعده خريطة التمرين */
    const startJoint = (() => {
      const w = a && a.working;
      if (w && w.joint != null) { const i = REF_J.findIndex(j => j[2] === w.joint); if (i >= 0) return i; }
      return 0;
    })();

    root.innerHTML = `<div class="rfx-stage">
      <div class="rfx-stage-top"><button class="rfx-back" data-r="back">→ المكتبة</button><h3>${refEsc(row.label || row.exercise)}</h3></div>
      <div class="rfx-modes"><button class="rfx-btn on" data-g="side">جنب بعض</button><button class="rfx-btn" data-g="ghost">شبح فوق بعض</button></div>
      <div class="rfx-panes">
        <div class="rfx-pane"><div class="lbl"><b>المرجع</b><span class="deg" data-p="rd">—</span></div>
          <div class="rfx-wrap" data-p="rw">${refUrl ? `<video crossorigin="anonymous" data-p="rv" playsinline preload="auto" controls></video>` : `<div class="rfx-empty">المرجع ده لينك خارجي${row.source_url ? ` — <a href="${refEsc(row.source_url)}" target="_blank" rel="noopener" style="color:#FDBA74">شوفه من مصدره</a>` : ""}<br>التحليل الرقمي بيشتغل على الملفات المرفوعة بس</div>`}<canvas data-p="rc"></canvas></div></div>
        <div class="rfx-pane"><div class="lbl"><b>العميل</b><span class="deg" data-p="cd">—</span></div>
          <div class="rfx-wrap" data-p="cw"><video crossorigin="anonymous" data-p="cv" playsinline preload="auto" controls></video><canvas data-p="cc"></canvas><div class="rfx-empty" data-p="cempty">اختار عميل من تحت، أو ارفع فيديو من جهازك بالزر ⬆️</div></div></div>
      </div>
      <div class="rfx-ghost" data-p="gw"><div class="rfx-ghostpad"><video data-p="gv" muted playsinline preload="auto"></video><video data-p="gcv" muted playsinline preload="auto"></video></div></div>
      <div class="rfx-ghostbar" data-p="gb">
        <button class="rfx-btn" data-p="gsync">▶ شغّل الاتنين</button>
        <button class="rfx-btn" data-p="galign">محاذاة على الجسم</button>
        <input type="range" data-p="gop" min="15" max="85" value="55" aria-label="شفافية العميل">
        <span data-p="gnote">المرجع تحت، العميل فوق بشفافية</span>
      </div>
      <div class="rfx-diff"><span>الفرق بين الزاويتين</span><b data-p="diff">—</b><button class="rfx-btn" data-p="sync" style="margin-inline-start:auto">▶ شغّل الاتنين</button></div>
      <div class="rfx-joints">${REF_J.map((j, i) => `<button class="rfx-j${i === startJoint ? " on" : ""}" data-j="${i}">${j[0]}</button>`).join("")}</div>
      <div class="rfx-pick"><select data-p="clients"></select><select data-p="clips"></select><button class="rfx-btn" data-p="cup" style="white-space:nowrap">⬆️ ارفع من جهازك</button><input type="file" accept="video/*" data-p="cinp" style="display:none"></div>
      <div class="rfx-ana"><h4>تحليل المرجع</h4>
        ${row.technique_only ? `<div class="rfx-note">الفيديو متقطع — مشاهد مقربة بين اللقطات الواسعة. ده مرجع تقنية للمشاهدة، مش مجموعة كاملة، فمفيش عدّ تكرارات ولا إيقاع عليه. مدى الحركة اللي تحت محسوب على الفيديو كله، فخد بالك إنه بيخلط اللقطات.</div>` : ""}
        ${a && a.ok ? `<div class="rfx-nums">${row.technique_only ? statTile("تكرار · مرجع تقنية", "—") : statTile("تكرار", a.repCount, true)}${row.technique_only || !(row.reps >= 3) ? "" : statTile("ثانية/تكرار", a.tempo != null ? a.tempo : "—")}${statTile("مدى الحركة", a.span + "°")}${row.technique_only ? "" : statTile("أقل زاوية في التكرارات", (a.reps && a.reps.length ? Math.min.apply(null, a.reps.map(r => r.deg)) : a.lo) + "°")}${row.technique_only ? "" : statTile("أعلى زاوية في التكرارات", (a.reps && a.reps.length ? Math.max.apply(null, a.reps.map(r => r.top)) : a.hi) + "°")}</div>
          ${row.technique_only ? "" : `<div class="rfx-tl" style="margin-top:10px">${(a.reps || []).map(r => `<div class="rfx-seg" style="flex:${Math.max(1, r.end - r.start).toFixed(2)}"><b>${r.deg}°</b><i>تكرار ${r.n}</i></div>`).join("")}</div>`}
          ${(a.warnings || []).length ? `<div class="rfx-warn">${a.warnings.map(refEsc).join("<br>")}</div>` : ""}
          <div class="rfx-note">مدى الحركة محسوب من ${a.lo}° لـ ${a.hi}° (بين ١٠٪ و٩٠٪ من اللقطات)، والزوايا اللي فوق دي زاوية المفصل عند قاع كل تكرار. الزوايا من تتبع الجسم على ${a.samples} لقطة من ${a.expected} (${a.fps} لقطة/ثانية). على المستوى اللي قدام الكاميرا — زاوية تصوير مختلفة بتغيّر الفرق.${a.editedAt ? " · معدّل يدوي" : ""}${a.working && a.working.chosen ? " · المفصل مختار يدوي" : ""}</div>` : `<div class="rfx-note">مفيش تحليل رقمي للمرجع ده.</div>`}
      </div>
      ${row.coach_note ? `<div class="rfx-note">📝 ${refEsc(row.coach_note)}</div>` : ""}
      ${row.source_name ? `<div class="rfx-src">مرجع <b>${refEsc(row.source_name)}</b>${row.source_credential ? " · " + refEsc(row.source_credential) : ""}${row.source_url ? ` · <a href="${refEsc(row.source_url)}" target="_blank" rel="noopener">المصدر</a>` : ""}</div>` : ""}${refRights(row)}
      ${a && a.ok ? `<details class="rfx-add" style="margin-top:10px"><summary>✏️ تعديل التحليل</summary><div class="in">
          <div style="display:flex;gap:8px"><input class="rfx-in" type="number" min="0" max="30" data-e="reps" value="${a.repCount}" placeholder="عدد التكرارات"><input class="rfx-in" type="number" min="0" max="180" data-e="lo" value="${a.lo}" placeholder="أقل زاوية"><input class="rfx-in" type="number" min="0" max="180" data-e="hi" value="${a.hi}" placeholder="أعلى زاوية"></div>
          <label class="rfx-note" style="display:flex;align-items:center;gap:8px;margin:8px 0 6px"><input type="checkbox" data-e="tech" ${row.technique_only ? "checked" : ""}> الفيديو متقطع (مرجع تقنية) — اعرضه من غير عدّ تكرارات</label>
          <input class="rfx-in" data-e="note" placeholder="ملاحظة للعميل" value="${refEsc(row.coach_note || "")}">
          <button class="rfx-btn pri" data-e="save">احفظ التعديل</button></div></details>` : ""}
      <div style="display:flex;gap:6px;margin-top:10px"><button class="rfx-btn" data-r="del" style="color:#FCA5A5">حذف المرجع</button></div>
    </div>`;

    root.querySelector('[data-r="back"]').onclick = renderGrid;
    root.querySelector('[data-r="del"]').onclick = async () => {
      if (!confirm("تشيل مرجع «" + row.exercise + "»؟ الفيديو نفسه هيتحذف من التخزين والمساحة ترجع.")) return;
      await sb.from("form_references").delete().eq("exercise", row.exercise);
      if (row.video_path) await sb.storage.from("posing").remove([row.video_path]);
      toast("✓ اتمسح"); renderGrid();
    };
    const saveBtn = root.querySelector('[data-e="save"]');
    if (saveBtn) saveBtn.onclick = async () => {
      const n = +root.querySelector('[data-e="reps"]').value, lo = +root.querySelector('[data-e="lo"]').value, hi = +root.querySelector('[data-e="hi"]').value;
      const note = root.querySelector('[data-e="note"]').value.trim();
      const na = Object.assign({}, a, { repCount: n, lo, hi, span: Math.abs(hi - lo), editedAt: new Date().toISOString() });
      const tech = !!(root.querySelector('[data-e="tech"]') || {}).checked;
      const { error } = await sb.from("form_references").update({ reps: n, technique_only: tech, analysis: na, coach_note: note || null, updated_at: new Date().toISOString() }).eq("exercise", row.exercise);
      if (error) return toast("تعذر الحفظ");
      toast("✓ التعديل اتحفظ"); renderStage();
    };

    /* ---- stage interaction: angle overlay on both panes + difference ---- */
    const loadInto = async (video, url) => {
      if (!video || !url) return false;
      for (let i = 0; i < 3; i++) {
        try { const b = await (await fetch(url)).blob(); video.src = URL.createObjectURL(b); return true; }
        catch (e) { await new Promise(r => setTimeout(r, 800)); }
      }
      try { video.src = url; } catch (e) {}
      return false;
    };
    const q = k => root.querySelector(`[data-p="${k}"]`);
    const rv = q("rv"), cv = q("cv"), rc = q("rc"), cc = q("cc");
    const st = { joint: startJoint, r: null, c: null };
    if (rv && refUrl) loadInto(rv, refUrl).then(ok => { if (!ok && q("rd")) q("rd").textContent = "تعذر التحميل"; });
    const fit = (wrap, video, canvas) => {
      if (!wrap || !video || !canvas) return;
      if (video.videoWidth && video.videoHeight) wrap.style.aspectRatio = video.videoWidth + "/" + video.videoHeight;
      const r = wrap.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.max(2, Math.round(r.width * dpr)); canvas.height = Math.max(2, Math.round(r.height * dpr));
    };
    const draw = (canvas, lms, spec) => {
      const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      const A = lms[spec[1]], B = lms[spec[2]], C = lms[spec[3]];
      if (!A || !B || !C) return null;
      const deg = refDeg(A, B, C);
      ctx.save();
      ctx.lineWidth = Math.max(2, W * 0.007); ctx.strokeStyle = "#22C55E"; ctx.fillStyle = "#22C55E";
      ctx.beginPath(); ctx.moveTo(A[0] * W, A[1] * H); ctx.lineTo(B[0] * W, B[1] * H); ctx.lineTo(C[0] * W, C[1] * H); ctx.stroke();
      [A, B, C].forEach(p => { ctx.beginPath(); ctx.arc(p[0] * W, p[1] * H, Math.max(3, W * 0.009), 0, Math.PI * 2); ctx.fill(); });
      ctx.font = "800 " + Math.round(W * 0.042) + "px system-ui,sans-serif"; ctx.fillStyle = "#FDE68A";
      const lx = Math.min(Math.max(B[0] * W + W * 0.02, W * 0.04), W * 0.82), ly = Math.min(Math.max(B[1] * H - H * 0.02, H * 0.12), H * 0.62);
      ctx.fillText(deg + "°", lx, ly);
      ctx.font = "600 " + Math.round(W * 0.026) + "px system-ui,sans-serif"; ctx.fillStyle = "rgba(253,230,138,.88)";
      ctx.fillText(REF_J[st.joint][0] + " · الزاوية على اللحظة دي", lx, ly + Math.round(W * 0.036));
      ctx.restore();
      return deg;
    };
    const updDiff = () => {
      const d = q("diff");
      const v = refVerdict();
      if (v && !v.ok) { d.textContent = "— · المفصل مش متتبَّع في المرجع"; d.style.color = "#94A3B8"; return; }
      if (st.r == null || st.c == null) { d.textContent = "—"; d.style.color = "#F8FAFC"; return; }
      const diff = st.c - st.r;
      d.textContent = (diff > 0 ? "+" : "") + diff + "°";
      d.style.color = Math.abs(diff) <= 5 ? "#22C55E" : Math.abs(diff) <= 12 ? "#FACC15" : "#F87171";
    };
    const refBlobs = {};
    const refLmsAt = async (url, t) => {
      if (!refBlobs[url]) refBlobs[url] = await (await fetch(url)).blob();
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(refBlobs[url]);
      v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
      document.body.appendChild(v);
      try {
        await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error("video")); setTimeout(ok, 6000); });
        await new Promise(ok => { v.addEventListener("seeked", ok, { once: true }); try { v.currentTime = t; } catch (e) {} setTimeout(ok, 4000); });
        const f = await apDetectFrame(v);
        return f && f.lms ? f.lms : null;
      } finally { try { URL.revokeObjectURL(v.src); } catch (e) {} v.remove(); }
    };
    const dbg = (m) => { try { (window.__refDbg = window.__refDbg || []).push(Date.now() + " " + m); } catch (e) {} };
    const detect = async (video, canvas, out, which) => {
      if (!video || !video.src || !canvas) { dbg("skip " + which); return; }
      try {
        dbg("start " + which + " t=" + (video.currentTime || 0).toFixed(2) + " src=" + String(video.src).slice(0, 12));
        out.textContent = "…";
        if (typeof apDetectFrame !== "function" || !window.apLandmarker) {
          if (!window.apInit) {
            try { await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "pose-auto.js?v=3"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); } catch (e) {}
          }
          for (let i = 0; i < 40 && typeof apInit !== "function"; i++) await new Promise(r => setTimeout(r, 200));
          if (typeof apInit === "function" && !window.apLandmarker) { try { await apInit("lite", null, "IMAGE"); } catch (e) { try { await apInit("lite", null, "VIDEO"); } catch (e2) {} } }
        }
        const url = video.currentSrc || video.src;
        dbg("before lmsAt " + which);
        const lmsRaw = await Promise.race([
          refLmsAt(url, video.currentTime || 0),
          new Promise(r => setTimeout(() => r("TIMEOUT"), 20000))
        ]);
        dbg("after lmsAt " + which + " -> " + (lmsRaw === "TIMEOUT" ? "TIMEOUT" : (lmsRaw ? "lms" + lmsRaw.length : "null")));
        if (lmsRaw === "TIMEOUT") { out.textContent = "انتهت المهلة"; return; }
        if (!lmsRaw) { out.textContent = "مفيش جسم في اللقطة دي"; st[which] = null; updDiff(); return; }
        const lms = lmsRaw.map(p => Array.isArray(p) ? [p[0], p[1], p[2] == null ? 1 : p[2]] : [p.x, p.y, p.visibility == null ? 1 : p.visibility]);
        fit(canvas.parentElement, video, canvas);
        const deg = draw(canvas, lms, REF_J[st.joint]);
        st[which] = deg;
        out.textContent = deg == null ? "—" : REF_J[st.joint][0] + " " + deg + "°";
        updDiff();
      } catch (e) { out.textContent = "خطأ: " + String((e && e.message) || e).slice(0, 60); st[which] = null; updDiff(); }
    };
    if (rv) {
      rv.addEventListener("loadedmetadata", () => { fit(q("rw"), rv, rc); ensureRefTrack(); });
      ["pause", "seeked"].forEach(e => rv.addEventListener(e, () => detect(rv, rc, q("rd"), "r")));
    }
    if (cv) {
      cv.addEventListener("loadedmetadata", () => fit(q("cw"), cv, cc));
      ["pause", "seeked"].forEach(e => cv.addEventListener(e, () => detect(cv, cc, q("cd"), "c")));
    }
    root.querySelectorAll("[data-j]").forEach(b => b.onclick = () => {
      st.joint = +b.dataset.j; st.r = st.c = null;
      root.querySelectorAll("[data-j]").forEach(x => x.classList.toggle("on", x === b));
      if (rc) rc.getContext("2d").clearRect(0, 0, rc.width, rc.height);
      if (cc) cc.getContext("2d").clearRect(0, 0, cc.width, cc.height);
      q("rd").textContent = "—"; q("cd").textContent = "—"; updDiff();
    });

    /* سلسلة مفصل المرجع: بنحلّلها بنفس الكود اللي بيحلّل كليب العميل، عشان الفرق بالدرجات
       مايتطبعش على سلسلة مرفوضة. النتيجة بتتحفظ في الجلسة بس، مش بتتكتب على الصف. */
    let refTrack = null, refTrackBusy = false;
    const refVerdict = () => {
      const R = refTrack && refTrack.reps;
      if (!refTrack) return null;
      if (R && R.count === 0 && R.reason) return { ok: false, reason: R.reason };
      return { ok: true };
    };
    const ensureRefTrack = async () => {
      if (refTrack || refTrackBusy || !rv || !rv.src) return;
      refTrackBusy = true;
      const df = q("diff"); const old = df ? df.textContent : "";
      try {
        if (typeof anAutoScript === "function") { try { await anAutoScript(); } catch (e) {} }
        if (typeof apInit === "function") { try { await apInit("lite", null, "IMAGE"); } catch (e) {} }
        const url = rv.currentSrc || rv.src;
        const v = document.createElement("video");
        v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
        v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
        document.body.appendChild(v);
        await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("load")); setTimeout(ok, 8000); });
        const tr = await apTrack(v, 6);
        v.remove();
        refTrack = MofitPoseResults.summarize(tr, { exercise: row.exercise });
        updDiff();
      } catch (e) { refTrack = null; }
      refTrackBusy = false;
      if (df && df.textContent === old) updDiff();
    };

    const syncBtn = q("sync");
    if (syncBtn) syncBtn.onclick = async () => {
      const playing = syncBtn.dataset.on === "1";
      if (playing) { try { rv.pause(); } catch (e) {} try { cv.pause(); } catch (e) {} syncBtn.dataset.on = ""; syncBtn.textContent = "▶ شغّل الاتنين"; return; }
      syncBtn.dataset.on = "1"; syncBtn.textContent = "⏸ وقّف الاتنين";
      try { await rv.play(); } catch (e) {}
      try { cv.currentTime = rv.currentTime || 0; await cv.play(); } catch (e) {}
    };
    const stopAll = () => { if (syncBtn) { syncBtn.dataset.on = ""; syncBtn.textContent = "▶ شغّل الاتنين"; } };
    if (rv) rv.addEventListener("pause", () => { try { cv && cv.pause(); } catch (e) {} stopAll(); });
    if (cv) cv.addEventListener("pause", () => { try { rv && rv.pause(); } catch (e) {} stopAll(); });

    /* ---- ghost overlay: the client drawn over the reference in one frame ---- */
    const gw = q("gw"), gv = q("gv"), gcv = q("gcv"), gb = q("gb"), gnote = q("gnote");
    const bodyBox = (lms) => {
      if (!lms) return null;
      const xs = [], ys = [];
      [11, 12, 23, 24].forEach(k => { const p = lms[k]; if (p && (p[2] == null ? 1 : p[2]) >= 0.3) { xs.push(p[0]); ys.push(p[1]); } });
      if (xs.length < 3) return null;
      const y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: Math.max(x1 - x0, 0.02), h: Math.max(y1 - y0, 0.02) };
    };
    const ghostPad = gw ? gw.querySelector(".rfx-ghostpad") : null;
    const fitGhost = () => { if (ghostPad && gv && gv.videoWidth) ghostPad.style.paddingTop = (gv.videoHeight / gv.videoWidth * 100).toFixed(2) + "%"; };
    const setMode = (m) => {
      root.querySelectorAll("[data-g]").forEach(b => b.classList.toggle("on", b.dataset.g === m));
      const panes = root.querySelector(".rfx-panes");
      if (panes) panes.style.display = m === "ghost" ? "none" : "";
      if (gw) gw.classList.toggle("on", m === "ghost");
      if (gb) gb.style.display = m === "ghost" ? "flex" : "none";
      if (m !== "ghost") return;
      if (gv && rv && rv.src && gv.src !== rv.src) { gv.dataset.seek = String(rv.currentTime || 0); gv.src = rv.src; }
      if (gcv && cv && cv.src && gcv.src !== cv.src) { gcv.dataset.seek = String(cv.currentTime || 0); gcv.src = cv.src; gcv.style.transform = ""; }
      fitGhost();
      if (gnote) gnote.textContent = (gcv && gcv.src) ? "المرجع تحت، العميل فوق بشفافية" : "اختار فيديو عميل من «جنب بعض» الأول";
    };
    root.querySelectorAll("[data-g]").forEach(b => b.onclick = () => setMode(b.dataset.g));
    if (gv) gv.addEventListener("loadedmetadata", () => { fitGhost(); try { gv.currentTime = +(gv.dataset.seek || 0); } catch (e) {} });
    if (gcv) gcv.addEventListener("loadedmetadata", () => { try { gcv.currentTime = +(gcv.dataset.seek || 0); } catch (e) {} });
    const gsync = q("gsync");
    if (gsync) gsync.onclick = async () => {
      if (gsync.dataset.on === "1") { try { gv.pause(); } catch (e) {} try { gcv.pause(); } catch (e) {} gsync.dataset.on = ""; gsync.textContent = "▶ شغّل الاتنين"; return; }
      gsync.dataset.on = "1"; gsync.textContent = "⏸ وقّف الاتنين";
      try { gcv.currentTime = gv.currentTime || 0; } catch (e) {}
      try { await gv.play(); } catch (e) {}
      try { await gcv.play(); } catch (e) {}
    };
    if (gv) gv.addEventListener("pause", () => { try { gcv.pause(); } catch (e) {} if (gsync) { gsync.dataset.on = ""; gsync.textContent = "▶ شغّل الاتنين"; } });
    const gop = q("gop");
    if (gop) gop.oninput = () => { if (gcv) gcv.style.opacity = gop.value / 100; };
    const galign = q("galign");
    if (galign) galign.onclick = async () => {
      if (!gv || !gcv || !gv.src || !gcv.src) { if (gnote) gnote.textContent = "محتاج المرجع وفيديو العميل"; return; }
      try { gv.pause(); gcv.pause(); } catch (e) {}
      if (gnote) gnote.textContent = "بيحاذي…";
      try {
        if (typeof anAutoScript === "function") { try { await anAutoScript(); } catch (e) {} }
        if (typeof apInit === "function") { try { await apInit("lite", null, "IMAGE"); } catch (e) {} }
        const tR = gv.currentTime || 0, tC = gcv.currentTime || 0;
        const norm = (lms) => lms ? lms.map(p => Array.isArray(p) ? [p[0], p[1], p[2] == null ? 1 : p[2]] : [p.x, p.y, p.visibility == null ? 1 : p.visibility]) : null;
        const lr = norm(await refLmsAt(gv.currentSrc || gv.src, tR));
        const lc = norm(await refLmsAt(gcv.currentSrc || gcv.src, tC));
        const br = bodyBox(lr), bc = bodyBox(lc);
        if (!br || !bc) { if (gnote) gnote.textContent = (!lr && !lc) ? "محرك التتبع مش محمّل — جرّب المحاذاة تاني" : "مفيش جسم واضح في اللقطة دي"; return; }
        /* كل فيديو بيتعرض بـ object-fit:contain، فالنقاط المتطبّعة بتتحول لمساحة المحتوى الفعلية
           قبل ما نحسب الإزاحة بالبكسل. التحريك بالبكسل مش بالنسبة عشان ميتضاعفش مع التكبير. */
        const rect = ghostPad.getBoundingClientRect();
        const cw = rect.width, ch = rect.height;
        const box = (vw, vh) => {
          const va = (vw || 1) / (vh || 1), ca = cw / ch;
          return va > ca ? { w: cw, h: cw / va } : { w: ch * va, h: ch };
        };
        const bR = box(gv.videoWidth, gv.videoHeight), bC = box(gcv.videoWidth, gcv.videoHeight);
        /* الحجم من أطول ضلع في علبة الجسم بالبكسل: في البنش الجسم نايم، فالطول الرأسي لوحده
           بيكاد يبقى صفر والنسبة بتطلع رقم عبيط. */
        const refSide = Math.max(br.w * bR.w, br.h * bR.h), cliSide = Math.max(bc.w * bC.w, bc.h * bC.h);
        const kk = refSide / cliSide;
        if (!isFinite(kk) || kk <= 0) { if (gnote) gnote.textContent = "مقدرتش أحسب الحجم — جرّب لقطة تانية"; return; }
        const cxC = (cw - bC.w) / 2 + bc.cx * bC.w, cyC = (ch - bC.h) / 2 + bc.cy * bC.h;
        const cxR = (cw - bR.w) / 2 + br.cx * bR.w, cyR = (ch - bR.h) / 2 + br.cy * bR.h;
        const dxPx = cxR - (cw / 2 + kk * (cxC - cw / 2)), dyPx = cyR - (ch / 2 + kk * (cyC - ch / 2));
        gcv.style.transform = "translate(" + dxPx.toFixed(1) + "px, " + dyPx.toFixed(1) + "px) scale(" + kk.toFixed(3) + ")";
        if (gnote) gnote.textContent = "متظبط · المرجع " + tR.toFixed(2) + "ث · العميل " + tC.toFixed(2) + "ث · حجم " + (Math.round(kk * 100) / 100) + "×";
      } catch (e) { if (gnote) gnote.textContent = "المحاذاة فشلت"; }
    };

    /* client + clip pickers */
    const cs = q("clients"), cps = q("clips");
    // لما الكوتش يغيّر العميل، الفيديو القديم لازم يمشي — وإلا بتفضل زاوية عميل تحته قايمة فاضية
    const clearClientPane = () => {
      try { cv.pause(); } catch (e) {}
      if (cv) { cv.removeAttribute("src"); try { cv.load(); } catch (e) {} }
      if (cc) { try { cc.getContext("2d").clearRect(0, 0, cc.width, cc.height); } catch (e) {} }
      const cw = q("cw");
      if (cw && !cw.querySelector('[data-p="cempty"]')) {
        const d = document.createElement("div"); d.className = "rfx-empty"; d.setAttribute("data-p", "cempty");
        d.textContent = "اختار عميل من تحت، أو ارفع فيديو من جهازك بالزر ⬆️"; cw.appendChild(d);
      }
      const cd = q("cd"); if (cd) cd.textContent = "—";
      const df = q("diff"); if (df) { df.textContent = "—"; df.style.color = "#F8FAFC"; }
      st.c = null; updDiff();
    };
    const clients = (S.coachClients || []).slice().sort((x, y) => String(x.full_name || "").localeCompare(String(y.full_name || ""), "ar"));
    cs.innerHTML = `<option value="">اختار عميل…</option>` + clients.map(c => `<option value="${c.id}">${refEsc(c.full_name || c.email || "")}</option>`).join("");
    cps.innerHTML = `<option value="">—</option>`;
    cs.onchange = async () => {
      clearClientPane();
      cps.innerHTML = `<option value="">…</option>`;
      if (!cs.value) { cps.innerHTML = `<option value="">—</option>`; return; }
      const { data } = await sb.from("posing_checkins").select("id,video_path,note,created_at").eq("client_id", cs.value).order("created_at", { ascending: false }).limit(20);
      const list = data || [];
      cps.innerHTML = list.length ? list.map((r, i) => `<option value="${refEsc(r.video_path)}">${refEsc((r.created_at || "").slice(0, 10))}${r.note ? " · " + refEsc(String(r.note).slice(0, 24)) : ""}</option>`).join("") : `<option value="">مفيش فيديوهات للعميل ده</option>`;
      if (list.length) { cps.value = list[0].video_path; cps.onchange(); }
    };
    const cup = q("cup"), cinp = q("cinp");
    if (cup && cinp) {
      cup.onclick = () => { if (!cs.value) return toast("اختار عميل الأول"); cinp.click(); };
      cinp.onchange = async ev => {
        const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if (!f) return;
        const cid = cs.value; if (!cid) return toast("اختار عميل الأول");
        if (f.size > 120 * 1024 * 1024) return toast("الفيديو أكبر من ١٢٠ ميجا");
        toast("بيرفع…");
        const ext = (f.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
        const up = await sb.storage.from("posing").upload(cid + "/coach-" + Date.now() + "." + ext, f, { contentType: f.type || "video/mp4", upsert: false });
        if (up.error) return toast("تعذر الرفع");
        const ins = await sb.from("posing_checkins").insert({ client_id: cid, video_path: (up.data && up.data.path) || "" });
        if (ins.error) return toast("اترفع بس مش اتحفظ");
        toast("✓ اترفع — اختار الفيديو من القائمة"); cs.onchange();
      };
    }
    cps.onchange = async () => {
      const p = cps.value;
      if (!p) return;
      q("cd").textContent = "…";
      const u = await refSigned(p);
      if (!u) { q("cd").textContent = "تعذر التحميل"; return toast("الفيديو مش متاح"); }
      const okLoad = await loadInto(cv, u); const em = q("cempty"); if (em) em.remove();
      if (!okLoad) { q("cd").textContent = "تعذر التحميل"; return toast("الفيديو مش متاح"); }
      q("cd").textContent = "…";
    };
  };

  await renderGrid();
}
window.viewRefs = viewRefs;
window.refAnalyse = refAnalyse;

/* dedicated coach tab: المراجع (own page, not inside a client's tabs) */
(function () {
  if (typeof tabs !== "function" || typeof viewHome !== "function") return;
  const _t = tabs;
  tabs = function () {
    const t = _t();
    try {
      if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client && !t.some(x => x[0] === "refs")) {
        const i = t.findIndex(x => x[0] === "videos");
        t.splice(i >= 0 ? i : Math.min(t.length, 3), 0, ["refs", "المراجع"]);
      }
    } catch (e) {}
    setTimeout(fixNavIcon, 0);
    return t;
  };
  const _v = viewHome;
  viewHome = async function (el) {
    try {
      if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client && S.tab === "refs") return viewRefs(el);
    } catch (e) {}
    return _v.apply(this, arguments);
  };
  const fixNavIcon = () => {
    try {
      document.querySelectorAll('#nav button[data-tab="refs"]').forEach(b => {
        if (b.textContent.indexOf("undefined") > -1) b.innerHTML = '<span aria-hidden="true">📚</span><span>المراجع</span>';
      });
    } catch (e) {}
  };
  try {
    const obs = new MutationObserver(fixNavIcon);
    const attach = () => { const n = document.getElementById("nav"); if (n) { obs.observe(n, { childList: true, subtree: true }); fixNavIcon(); return true; } return false; };
    if (!attach()) document.addEventListener("DOMContentLoaded", attach);
  } catch (e) {}
})();

/* the nav icon map (ICON) is built by views.js, which loads after this file:
   wait for it, then set the tab's icon and keep the button clean. */
const REF_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5"/><path d="M9 8h6"/></svg>';
(function () {
  let n = 0;
  const t = setInterval(() => {
    try { if (typeof ICON !== "undefined" && ICON) ICON.refs = REF_ICON_SVG; } catch (e) {}
    try {
      document.querySelectorAll('#nav button[data-tab="refs"]').forEach(b => {
        if (b.textContent.indexOf("undefined") > -1) b.innerHTML = REF_ICON_SVG + '<span>المراجع</span>';
      });
    } catch (e) {}
    if (++n > 240) clearInterval(t);
  }, 100);
})();

/* keep the tab label clean whatever renders the nav */
try {
  const fix = () => { try { document.querySelectorAll('#nav button[data-tab="refs"]').forEach(b => { if (b.textContent.indexOf("undefined") > -1) b.innerHTML = '<span aria-hidden="true">📚</span><span>المراجع</span>'; }); } catch (e) {} };
  let k = 0; const iv = setInterval(() => { fix(); if (++k > 60) clearInterval(iv); }, 250);
} catch (e) {}
