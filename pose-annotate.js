/* MOFIT video annotation studio (coach) + viewer (client).
   Coach opens a client's posing video, scrubs / slow-mo / frame-steps, draws
   (pen, line, arrow, angle with degrees, circle, text) on paused frames,
   groups drawings into timed "moments" (لقطات) with notes, and saves.
   Everything is stored as normalized vector JSON in posing_annotations —
   no video pixels are read or sent anywhere new; the video itself never
   leaves the existing private "posing" bucket. The client replays the
   drawings overlaid on their own video inside the app. */
"use strict";

const AN_COLORS = ["#F97316", "#FACC15", "#22C55E", "#38BDF8", "#EF4444", "#FFFFFF"];
const AN_SPEEDS = [0.25, 0.5, 1, 1.5];
const AN_FRAME = 1 / 30;

let AN = null; // active session

/* ---------- small helpers (local names, no clashes) ---------- */
const anFmt = t => { t = Math.max(0, +t || 0); const m = Math.floor(t / 60), s = t - m * 60; return m + ":" + s.toFixed(1).padStart(4, "0"); };
const anId = () => "m" + Date.now().toString(36) + Math.floor(Math.random() * 999);
const anEsc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- styles (self-injected, fixed dark studio palette, both themes) ---------- */
function anInjectStyles() {
  if (document.getElementById("anCss")) return;
  const st = document.createElement("style");
  st.id = "anCss";
  st.textContent = `
.an-root{position:fixed;inset:0;z-index:2000;background:#0B1220;color:#F1F5F9;display:flex;flex-direction:column;direction:rtl;font-family:inherit;overscroll-behavior:contain}
.an-top{display:flex;align-items:center;gap:8px;padding:10px 12px;flex:none}
.an-top b{font-size:1rem;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.an-btn{border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:8px 12px;font-size:.9rem;font-weight:700;cursor:pointer;font-family:inherit}
.an-btn:active{transform:scale(.96)}
.an-btn.primary{background:linear-gradient(135deg,#BF400B,#E2540A);border-color:#C2410C;color:#fff}
.an-btn:disabled{opacity:.5}
.an-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 8px}
.an-wrap{position:relative;max-width:100%;max-height:100%;background:#000;border-radius:14px;overflow:hidden}
.an-wrap video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.an-wrap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.an-scrub{flex:none;padding:4px 14px 0}
.an-scrub input{width:100%;accent-color:#F97316;margin:0}
.an-trans{flex:none;display:flex;align-items:center;gap:6px;padding:6px 12px;flex-wrap:wrap}
.an-time{font-size:.78rem;color:#94A3B8;font-variant-numeric:tabular-nums;direction:ltr}
.an-spd{border:1px solid #2B3750;background:transparent;color:#94A3B8;border-radius:999px;padding:4px 9px;font-size:.75rem;font-weight:700;cursor:pointer;font-family:inherit}
.an-spd.on{background:#F97316;border-color:#F97316;color:#fff}
.an-tools{flex:none;display:flex;align-items:center;gap:6px;padding:4px 12px;overflow-x:auto;-webkit-overflow-scrolling:touch}
.an-tool{flex:none;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:7px 10px;font-size:.82rem;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}
.an-tool.on{background:#F97316;border-color:#F97316;color:#fff}
.an-tool.an-auto-primary{background:linear-gradient(135deg,#BF400B,#E2540A);border:1px solid #FB923C;color:#fff;font-size:.96rem;padding:10px 16px;min-height:44px;box-shadow:0 6px 18px rgba(226,84,10,.34);animation:anAutoGlow 2.4s ease-in-out infinite}
@keyframes anAutoGlow{0%,100%{box-shadow:0 6px 16px rgba(226,84,10,.28);transform:translateY(0)}50%{box-shadow:0 8px 25px rgba(249,115,22,.55);transform:translateY(-1px)}}
.an-auto-hint{flex:none;text-align:center;color:#FDBA74;font-size:.78rem;font-weight:700;padding:3px 12px 5px;animation:anHintPulse 3s ease-in-out infinite}
@keyframes anHintPulse{0%,100%{opacity:.78}50%{opacity:1}}
.an-scan-progress{margin:4px 12px 8px;padding:10px 12px;border:1px solid #334155;border-radius:12px;background:#111B2D;display:flex;align-items:center;gap:9px;color:#E2E8F0;font-size:.85rem}.an-scan-progress[hidden],.an-scan-error[hidden]{display:none}.an-spinner{width:16px;height:16px;border:2px solid #475569;border-top-color:#FB923C;border-radius:50%;animation:anSpin .8s linear infinite;flex:none}@keyframes anSpin{to{transform:rotate(360deg)}}.an-scan-progress b{margin-inline-start:auto;color:#FDBA74}.an-progress-track{height:5px;position:absolute;left:12px;right:12px;bottom:2px;background:#334155;border-radius:5px;overflow:hidden}.an-progress-track i{display:block;height:100%;width:0;background:#FB923C;transition:width .15s}.an-scan-progress{position:relative;padding-bottom:14px}.an-scan-error{margin:4px 12px 8px;padding:10px;border:1px solid #7F1D1D;border-radius:12px;background:#2B1116;color:#FECACA}.an-scan-error button{margin-inline-start:8px;background:#E2540A;color:white;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer}.an-dot{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}
.an-dot.on{border-color:#fff;box-shadow:0 0 0 2px #F97316}
.an-moms{flex:none;display:flex;align-items:center;gap:6px;padding:4px 12px;overflow-x:auto;-webkit-overflow-scrolling:touch}
.an-mom{flex:none;display:inline-flex;align-items:center;gap:5px;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:999px;padding:5px 10px;font-size:.78rem;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;direction:ltr}
.an-mom.on{background:#F97316;border-color:#F97316;color:#fff}
.an-mom .x{border:none;background:transparent;color:inherit;cursor:pointer;font-size:.9rem;padding:0 2px;line-height:1}
.an-note{flex:none;padding:4px 12px 10px}
.an-note input{width:100%;box-sizing:border-box;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:9px 12px;font-size:.85rem;font-family:inherit}
.an-textbar{flex:none;display:flex;gap:6px;padding:6px 12px;background:#162036;border-top:1px solid #2B3750}
.an-textbar input{flex:1;border:1px solid #2B3750;background:#0B1220;color:#F1F5F9;border-radius:12px;padding:9px 12px;font-size:.85rem;font-family:inherit}
.an-vnote{flex:none;margin:0 12px 10px;background:#162036;border:1px solid #2B3750;border-radius:12px;padding:9px 12px;font-size:.85rem;line-height:1.6}
.an-vnote b{color:#F97316;display:block;margin-bottom:2px}
.an-chartbar{flex:none;padding:2px 12px}
.an-chartbar canvas{width:100%;height:70px;display:block;background:#0F1830;border:1px solid #2B3750;border-radius:10px;touch-action:none}
.an-chips{display:flex;align-items:center;gap:5px;overflow-x:auto;padding:2px 0 5px;-webkit-overflow-scrolling:touch}
.an-chip{flex:none;border:1px solid #2B3750;background:#162036;color:#94A3B8;border-radius:999px;padding:3px 9px;font-size:.72rem;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}
.an-chip.on{background:#38BDF8;border-color:#38BDF8;color:#0B1220}
.an-hint{flex:none;text-align:center;font-size:.75rem;color:#94A3B8;padding:0 12px calc(8px + env(safe-area-inset-bottom,0px))}
.an-exp-panel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(440px,94vw);z-index:2100;background:#111A2E;border:1px solid #2B3750;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 18px 50px rgba(0,0,0,.5);direction:rtl;font-family:inherit}
.an-exp-panel b{font-size:.95rem;color:#F1F5F9}
.an-exp-sub{font-size:.8rem;color:#94A3B8;line-height:1.5}
.an-exp-note{font-size:.72rem;color:#64748B;line-height:1.5}
.an-exp-panel a.an-btn{text-align:center;text-decoration:none}
@media (max-width:430px){.an-top{padding:8px 10px}.an-top b{font-size:.92rem}.an-trans{gap:4px;padding:6px 8px}.an-trans .an-btn{padding:7px 9px;min-width:0}.an-spd{padding:3px 7px;font-size:.7rem}.an-time{font-size:.7rem}.an-tool{padding:6px 9px;font-size:.78rem}}
`;
  document.head.appendChild(st);
}

/* ---------- overlay skeleton ---------- */
function anShell(title, saveLabel) {
  anInjectStyles();
  const root = document.createElement("div");
  root.className = "an-root";
  root.innerHTML = `
    <div class="an-top">
      <button class="an-btn" data-an="close">✕</button>
      <b>${anEsc(title)}</b>
      ${saveLabel ? `<button class="an-btn primary" data-an="save">${anEsc(saveLabel)}</button>` : ""}
    </div>
    <div class="an-stage"><div class="an-wrap">
      <video playsinline webkit-playsinline preload="auto" disablepictureinpicture></video>
      <canvas></canvas>
    </div></div>
    <div class="an-scrub"><input type="range" min="0" max="100" step="0.01" value="0"></div>
    <div class="an-chartbar" style="display:none"><div class="an-chips"></div><canvas></canvas></div>
    <div class="an-trans">
      <button class="an-btn" data-an="play" style="min-width:44px">▶</button>
      <button class="an-btn" data-an="back" title="فريم لورا">⟪</button>
      <button class="an-btn" data-an="fwd" title="فريم لقدام">⟫</button>
      <span class="an-time">0:00.0</span>
      <span style="flex:1"></span>
      ${AN_SPEEDS.map(s => `<button class="an-spd${s === 1 ? " on" : ""}" data-spd="${s}">×${s}</button>`).join("")}
    </div>
    <div class="an-tools"></div>
    <div class="an-auto-hint">اضغط 🤖 تحليل للتحليل التلقائي الكامل</div>
    <div class="an-scan-progress" data-an="scanprogress" hidden><span class="an-spinner"></span><span data-an="scanlabel">جاري تجهيز النموذج…</span><b data-an="scanpct">0٪</b><div class="an-progress-track"><i data-an="scanbar"></i></div></div>
    <div class="an-scan-error" data-an="scanerror" hidden></div>
    <div class="an-moms"></div>
    <div class="an-note"></div>
    <div class="an-textbar" style="display:none">
      <input type="text" placeholder="اكتب الملاحظة على الفيديو" maxlength="60">
      <button class="an-btn primary" data-an="textok">إضافة</button>
      <button class="an-btn" data-an="textno">إلغاء</button>
    </div>`;
  document.body.appendChild(root);
  document.body.style.overflow = "hidden";
  return root;
}

function anClose() {
  if (!AN) return;
  const needConfirm = AN.mode === "edit" && AN.dirty;
  if (needConfirm && !confirm("عندك رسم مش محفوظ، تقفل من غير حفظ؟")) return;
  cancelAnimationFrame(AN.raf);
  AN.root.remove();
  document.body.style.overflow = "";
  AN = null;
}

/* ---------- shared video wiring ---------- */

/* ---------- export: one file with the clip, the coach's drawing and his voice ---------- */
/* The studio draws on a transparent canvas over the <video>. Nothing composites them, so an
   export has to: copy the video frame, then the overlay, into a canvas that MediaRecorder can
   capture. The mic is recorded in the same pass, so what he says while the clip plays is the
   audio of the file he sends. Honest limits: the file is whatever the browser can encode (webm
   with opus on Chrome; Safari may refuse entirely and then we say so), it is re-encoded video
   so it is not pixel-identical to the original, and only the drawing of the moment visible at
   that time is baked in, which is what he sees on screen anyway. */
function anExportPanel(root) {
  const top = root.querySelector(".an-top");
  if (!top || top.querySelector('[data-an="exp"]')) return;
  const b = document.createElement("button");
  b.className = "an-btn";
  b.dataset.an = "exp";
  b.textContent = "🎬 تصدير";
  b.onclick = () => anExportAsk(root);
  top.insertBefore(b, top.querySelector('[data-an="save"]') || null);
}

function anExportAsk(root) {
  if (!AN || !AN.video) return;
  const v = AN.video;
  if (!v.duration || !isFinite(v.duration)) return toast("الفيديو لسه بيحمّل");
  const panel = document.createElement("div");
  panel.className = "an-exp-panel";
  panel.innerHTML = '<b>🎬 تصدير فيديو للمرسل</b>' +
    '<div class="an-exp-sub">' + anFmt(v.duration) + ' · الرسم اللي على الفيديو بيتحط في الملف زي ما هو</div>' +
    '<button class="an-btn primary" data-x="voice">🎙️ صدّر مع تعليقي الصوتي</button>' +
    '<button class="an-btn" data-x="silent">صدّر من غير صوت</button>' +
    '<button class="an-btn" data-x="cancel">إلغاء</button>' +
    '<div class="an-exp-note">مع الصوت: المايك بيسجل وانت بتتكلم على الفيديو وهو شغال. لو المتصفح رفض المايك، الملف بيتعمل من غير صوت وبنقولك.</div>';
  root.appendChild(panel);
  panel.querySelector('[data-x="cancel"]').onclick = () => panel.remove();
  panel.querySelector('[data-x="silent"]').onclick = () => { panel.remove(); anExportRun(root, false); };
  panel.querySelector('[data-x="voice"]').onclick = () => { panel.remove(); anExportRun(root, true); };
}

async function anExportRun(root, withVoice) {
  const v = AN.video, ov = root.querySelector(".an-wrap canvas");
  const W = v.videoWidth, H = v.videoHeight;
  if (!W || !H) return toast("مقدرتش أقرا أبعاد الفيديو");
  if (typeof MediaRecorder === "undefined" || !document.createElement("canvas").captureStream)
    return toast("المتصفح ده مش بيدعم تصدير الفيديو — جرّب من كروم");
  const out = document.createElement("canvas");
  out.width = W; out.height = H;
  const octx = out.getContext("2d");
  const stream = out.captureStream(30);
  let mic = null, micFailed = false;
  if (withVoice) {
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      mic.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch (e) { micFailed = true; }
  }
  const cands = withVoice
    ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
    : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  let mime = "";
  for (const m of cands) { if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) { mime = m; break; } }
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000, audioBitsPerSecond: 96000 } : { videoBitsPerSecond: 4000000 }); }
  catch (e) { if (mic) mic.getTracks().forEach(t => t.stop()); return toast("المتصفح رفض بدء التسجيل"); }

  const prog = document.createElement("div");
  prog.className = "an-exp-panel";
  prog.innerHTML = '<b>🎬 بنصدّر…</b><div class="an-exp-sub" data-x="msg">' + (micFailed ? "المايك مش متاح، بنسجل من غير صوت" : withVoice ? "اتكلم على الفيديو وهو شغال" : "من غير صوت") + '</div>' +
    '<div class="an-progress-track"><i data-x="bar" style="width:0%"></i></div>';
  root.appendChild(prog);
  const bar = prog.querySelector('[data-x="bar"]'), msg = prog.querySelector('[data-x="msg"]');

  const label = "MOFIT" + (AN.checkin && AN.checkin.exercise ? " · " + AN.checkin.exercise : "");
  let raf = 0, stopped = false;
  const paint = () => {
    if (stopped) return;
    octx.drawImage(v, 0, 0, W, H);
    if (ov) { try { octx.drawImage(ov, 0, 0, W, H); } catch (e) {} }
    const fs = Math.round(W * 0.026), pad = Math.round(W * 0.03);
    octx.save();
    octx.font = "700 " + fs + "px system-ui,sans-serif";
    const tw = octx.measureText(label).width;
    octx.fillStyle = "rgba(11,18,32,.62)";
    octx.fillRect(W - tw - pad * 2.2, H - fs - pad * 2.2, tw + pad * 1.4, fs + pad * 1.2);
    octx.fillStyle = "#F97316";
    octx.fillRect(W - tw - pad * 2.2, H - fs - pad * 2.2, Math.round(W * 0.008), fs + pad * 1.2);
    octx.fillStyle = "#F8FAFC";
    octx.textBaseline = "middle";
    octx.fillText(label, W - tw - pad * 1.5, H - fs / 2 - pad * 1.6);
    octx.restore();
    raf = requestAnimationFrame(paint);
  };

  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped$ = new Promise(r => rec.onstop = r);
  const finish = async () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    try { rec.stop(); } catch (e) {}
    await stopped$;
    if (mic) mic.getTracks().forEach(t => t.stop());
    stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
    prog.remove();
    const type = (mime || "video/webm").split(";")[0];
    v.muted = wasMuted;
    const blob = new Blob(chunks, { type });
    if (!blob.size) return toast("التصدير طلع فاضي — جرّب تاني");
    anExportDone(root, blob, type, micFailed);
  };
  v.pause();
  /* the video's own sound is not what the file needs (the mic is), and an unmuted play() after the
     awaits above can be refused because the tap's activation has expired by then. Muted playback is
     always allowed, so the export never dies on autoplay policy. */
  const wasMuted = v.muted;
  v.muted = true;
  try { v.currentTime = 0; await new Promise(r => { const h = () => { v.removeEventListener("seeked", h); r(); }; v.addEventListener("seeked", h); setTimeout(r, 1500); }); } catch (e) {}
  rec.start(250);
  paint();
  const onEnd = () => { v.removeEventListener("ended", onEnd); finish(); };
  v.addEventListener("ended", onEnd);
  const onTime = () => { const p = v.duration ? Math.min(1, v.currentTime / v.duration) : 0; bar.style.width = Math.round(p * 100) + "%"; };
  v.addEventListener("timeupdate", onTime);
  prog.querySelector('[data-x="cancel"]');
  const cancel = document.createElement("button");
  cancel.className = "an-btn"; cancel.textContent = "وقّف";
  cancel.onclick = () => { v.removeEventListener("ended", onEnd); v.removeEventListener("timeupdate", onTime); v.pause(); finish(); };
  prog.appendChild(cancel);
  v.play().catch(e => { toast("مش قادر يشغّل الفيديو للتصدير"); cancel.onclick(); });
}

function anExportDone(root, blob, type, micFailed) {
  const ext = type.indexOf("mp4") >= 0 ? "mp4" : "webm";
  const name = "mofit-" + (AN.checkin && AN.checkin.id ? String(AN.checkin.id).slice(0, 8) : "clip") + "-" + Date.now() + "." + ext;
  const file = new File([blob], name, { type });
  const url = URL.createObjectURL(blob);
  const mb = Math.round(blob.size / 1048576 * 10) / 10;
  const panel = document.createElement("div");
  panel.className = "an-exp-panel";
  panel.innerHTML = '<b>✅ الفيديو جاهز</b><div class="an-exp-sub">' + mb + ' ميجا · ' + anFmt(AN.video.duration) + (micFailed ? " · من غير صوت (المايك مش متاح)" : "") + '</div>' +
    '<button class="an-btn primary" data-x="share">📤 ابعته على واتساب</button>' +
    '<a class="an-btn" data-x="dl" download="' + anEsc(name) + '" href="' + url + '">⬇️ نزّل الملف</a>' +
    '<button class="an-btn" data-x="close">تمام</button>' +
    '<div class="an-exp-note">واتساب بيبعت الملف زي ما هو؛ لو الزرار مش موجود على المتصفح ده، نزّل الملف وابعته من المعرض.</div>';
  root.appendChild(panel);
  panel.querySelector('[data-x="close"]').onclick = () => { panel.remove(); URL.revokeObjectURL(url); };
  panel.querySelector('[data-x="share"]').onclick = async () => {
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: "MOFIT" });
      else if (navigator.share) await navigator.share({ files: [file], title: "MOFIT" });
      else toast("المتصفح مش بيدعم المشاركة — نزّل الملف");
    } catch (e) { if (e && e.name !== "AbortError") toast("المشاركة مقدرتش — نزّل الملف"); }
  };
}

function anWireVideo(root, url, onTick) {
  const video = root.querySelector("video");
  const canvas = root.querySelector("canvas");
  const wrap = root.querySelector(".an-wrap");
  const scrub = root.querySelector(".an-scrub input");
  const timeEl = root.querySelector(".an-time");
  const playBtn = root.querySelector('[data-an="play"]');
  const ctx = canvas.getContext("2d");

  /* Storage URLs come back without a CORS header, which taints the canvas: the pose model then
     throws "Tainted canvases may not be loaded" on every frame and the scan reports no body at all.
     Pull the bytes once and play them from a blob URL so detection can actually read frames. */
  const anBlobSrc = async (u) => {
    try {
      if (!u || /^(blob:|data:)/.test(u)) return u;
      const r = await fetch(u);
      if (!r.ok) return u;
      return URL.createObjectURL(await r.blob());
    } catch (e) { return u; }
  };
  video.src = url;
  anBlobSrc(url).then(src => { if (src !== url) video.src = src; }).catch(() => {});
  const anSizeCanvas = () => {
    const r = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(2, Math.round(r.width * dpr));
    canvas.height = Math.max(2, Math.round(r.height * dpr));
  };
  const anFit = () => {
    const st = root.querySelector(".an-stage").getBoundingClientRect();
    const ar = (video.videoWidth && video.videoHeight) ? video.videoWidth / video.videoHeight : 9 / 16;
    let w = st.width, h = w / ar;
    if (h > st.height) { h = st.height; w = h * ar; }
    wrap.style.width = Math.round(w) + "px";
    wrap.style.height = Math.round(h) + "px";
    anSizeCanvas();
  };
  video.addEventListener("loadedmetadata", () => {
    scrub.max = video.duration || 100;
    anFit();
  });
  window.addEventListener("resize", anFit);
  setTimeout(anFit, 60);

  const setPlaying = p => { playBtn.textContent = p ? "⏸" : "▶"; };
  playBtn.onclick = () => { if (video.paused) { video.play().catch(() => {}); } else video.pause(); };
  video.addEventListener("play", () => setPlaying(true));
  video.addEventListener("pause", () => setPlaying(false));
  video.addEventListener("ended", () => setPlaying(false));
  root.querySelector('[data-an="back"]').onclick = () => { video.pause(); video.currentTime = Math.max(0, video.currentTime - AN_FRAME); };
  root.querySelector('[data-an="fwd"]').onclick = () => { video.pause(); video.currentTime = Math.min(video.duration || 0, video.currentTime + AN_FRAME); };
  scrub.addEventListener("input", () => { video.currentTime = +scrub.value; });
  root.querySelectorAll("[data-spd]").forEach(b => b.onclick = () => {
    video.playbackRate = +b.dataset.spd;
    root.querySelectorAll("[data-spd]").forEach(x => x.classList.toggle("on", x === b));
  });

  const tick = () => {
    if (!AN) return;
    if (!video.seeking) scrub.value = video.currentTime;
    timeEl.textContent = anFmt(video.currentTime) + " / " + anFmt(video.duration);
    onTick(ctx, canvas, video);
    AN.raf = requestAnimationFrame(tick);
  };
  AN.raf = requestAnimationFrame(tick);
  return { video, canvas, wrap, anSizeCanvas };
}

/* ---------- stroke drawing (normalized coords -> canvas px) ---------- */
function anStroke(ctx, W, H, s, dim) {
  if (s.k === "skeleton") return anSkeleton(ctx, W, H, s, dim);
  ctx.save();
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
  ctx.lineWidth = Math.max(2, (s.w || 0.011) * W);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 3;
  const X = p => p[0] * W, Y = p => p[1] * H;
  if (s.k === "pen" && s.pts.length > 1) {
    ctx.beginPath(); ctx.moveTo(X(s.pts[0]), Y(s.pts[0]));
    for (let i = 1; i < s.pts.length; i++) ctx.lineTo(X(s.pts[i]), Y(s.pts[i]));
    ctx.stroke();
  } else if ((s.k === "line" || s.k === "arrow") && s.a && s.b) {
    ctx.beginPath(); ctx.moveTo(X(s.a), Y(s.a)); ctx.lineTo(X(s.b), Y(s.b)); ctx.stroke();
    if (s.k === "arrow") {
      const ang = Math.atan2(Y(s.b) - Y(s.a), X(s.b) - X(s.a)), hl = Math.max(10, W * 0.035);
      ctx.beginPath();
      ctx.moveTo(X(s.b), Y(s.b));
      ctx.lineTo(X(s.b) - hl * Math.cos(ang - 0.45), Y(s.b) - hl * Math.sin(ang - 0.45));
      ctx.moveTo(X(s.b), Y(s.b));
      ctx.lineTo(X(s.b) - hl * Math.cos(ang + 0.45), Y(s.b) - hl * Math.sin(ang + 0.45));
      ctx.stroke();
    }
  } else if (s.k === "circle" && s.o && s.r) {
    ctx.beginPath(); ctx.ellipse(X(s.o), Y(s.o), s.r * W, s.r * W, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (s.k === "angle" && s.p1 && s.v && s.p2) {
    ctx.beginPath(); ctx.moveTo(X(s.p1), Y(s.p1)); ctx.lineTo(X(s.v), Y(s.v)); ctx.lineTo(X(s.p2), Y(s.p2)); ctx.stroke();
    const a1 = Math.atan2(Y(s.p1) - Y(s.v), X(s.p1) - X(s.v));
    const a2 = Math.atan2(Y(s.p2) - Y(s.v), X(s.p2) - X(s.v));
    let d = Math.abs(a1 - a2) * 180 / Math.PI; if (d > 180) d = 360 - d;
    const r = W * 0.09;
    let s0 = Math.min(a1, a2), s1 = Math.max(a1, a2);
    if (s1 - s0 > Math.PI) { const t = s0; s0 = s1; s1 = t + Math.PI * 2; }
    ctx.beginPath(); ctx.arc(X(s.v), Y(s.v), r, s0, s1); ctx.stroke();
    ctx.font = `800 ${Math.max(13, W * 0.045)}px system-ui,sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const mid = (s0 + s1) / 2, lx = X(s.v) + Math.cos(mid) * (r + W * 0.05), ly = Y(s.v) + Math.sin(mid) * (r + W * 0.05);
    ctx.shadowBlur = 4; ctx.fillText(Math.round(d) + "°", lx, ly);
  } else if (s.k === "text" && s.at && s.text) {
    ctx.font = `800 ${Math.max(14, W * 0.048)}px system-ui,sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowBlur = 4;
    ctx.fillText(s.text, X(s.at), Y(s.at));
  }
  ctx.restore();
}

/* ---------- auto-pose view rendering (self-contained: clients render the
   saved skeleton/angles/track from JSON only, the model is never loaded) ---------- */
const ANS_BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[28,30],[30,32],[0,11],[0,12]];
const ANS_MARKABLE = [11,12,13,14,15,16,23,24,25,26,27,28];
const ANS_LM = { 11:"الكتف الشمال",12:"الكتف اليمين",13:"الكوع الشمال",14:"الكوع اليمين",15:"الرسغ الشمال",16:"الرسغ اليمين",23:"الورك الشمال",24:"الورك اليمين",25:"الركبة الشمالية",26:"الركبة اليمنى",27:"الكاحل الشمال",28:"الكاحل اليمين" };
/* ---------- biomechanics overlay: gravity line, relative joint torque, motion intensity ----------
   Pure math on saved landmarks (also used by clients, no model). Distances are measured in
   pixel space; torque is RELATIVE (moment arm x distal mass share, as % of trunk length x body
   weight) because the real body weight and any bar load are not known. */
const ANB_SEG = [ // [mass share, a, b] : segment centre = midpoint(a,b)
  [0.081, 7, 8], [0.497, "sh", "hp"],
  [0.028, 11, 13], [0.028, 12, 14], [0.022, 13, 15], [0.022, 14, 16],
  [0.1, 23, 25], [0.1, 24, 26], [0.0465, 25, 27], [0.0465, 26, 28], [0.0145, 27, 31], [0.0145, 28, 32]];
const ANB_ANG = [["الكوع", 11, 13, 15, 12, 14, 16], ["الركبة", 23, 25, 27, 24, 26, 28], ["الكتف", 23, 11, 13, 24, 12, 14], ["الورك", 11, 23, 25, 12, 24, 26]];
function anbPts(lms, ar) {
  const f = i => { const p = lms[i]; return p && (p[2] == null ? 1 : p[2]) >= 0.4 ? { x: p[0] * ar, y: p[1] } : null; };
  const mid = (a, b) => (a && b) ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a || b || null);
  return { f, mid };
}
function anbAnalyze(lms, ar) {
  const { f, mid } = anbPts(lms, ar);
  const sh = mid(f(11), f(12)), hp = mid(f(23), f(24));
  if (!sh || !hp) return null;
  const trunk = Math.hypot(sh.x - hp.x, sh.y - hp.y);
  if (trunk < 0.02) return null;
  const pt = k => k === "sh" ? sh : k === "hp" ? hp : f(k);
  // whole-body centre of mass
  let M = 0, cx = 0, cy = 0;
  const segC = [];
  for (const [m, a, b] of ANB_SEG) {
    const c = mid(pt(a), pt(b)); segC.push(c);
    if (c) { M += m; cx += m * c.x; cy += m * c.y; }
  }
  if (M < 0.5) return null;
  const com = { x: cx / M, y: cy / M };
  const feet = [27, 28, 29, 30, 31, 32].map(f).filter(Boolean);
  const ground = feet.length ? Math.max(...feet.map(p => p.y)) : Math.max(sh.y, hp.y) + trunk * 1.6;
  const bos = feet.length ? [Math.min(...feet.map(p => p.x)), Math.max(...feet.map(p => p.x))] : null;
  // joint torque (relative): distal mass share x horizontal arm to its centre of mass
  const dist = idx => { let m = 0, x = 0, y = 0; idx.forEach(i => { const c = segC[i]; if (c) { m += ANB_SEG[i][0]; x += ANB_SEG[i][0] * c.x; y += ANB_SEG[i][0] * c.y; } }); return m > 0 ? { m, x: x / m, y: y / m } : null; };
  const L = { elbow: [[4], [5]], shoulder: [[2, 4], [3, 5]], knee: [[8, 10], [9, 11]], hip: [[1, 0, 2, 3, 4, 5], [1, 0, 2, 3, 4, 5]] };
  // indices: 0 head,1 trunk,2 Larm,3 Rarm,4 Lfore,5 Rfore,6 Lthigh,7 Rthigh,8 Lshank,9 Rshank,10 Lfoot,11 Rfoot
  const defs = [
    ["الكوع", 13, dist([4]), 0], ["الكوع", 14, dist([5]), 1],
    ["الكتف", 11, dist([2, 4]), 0], ["الكتف", 12, dist([3, 5]), 1],
    ["الركبة", 25, dist([8, 10]), 0], ["الركبة", 26, dist([9, 11]), 1],
    ["الورك", 23, dist([1, 0, 2, 3, 4, 5]), 0], ["الورك", 24, dist([1, 0, 2, 3, 4, 5]), 1]];
  const torques = [];
  for (const [name, j, d, side] of defs) {
    const J = f(j); if (!J || !d) continue;
    const arm = d.x - J.x;
    torques.push({ name, side, j, arm, val: Math.abs(arm) * d.m / trunk * 100, from: J, to: { x: d.x, y: J.y } });
  }
  return { com, ground, bos, trunk, torques, inside: bos ? (com.x >= bos[0] && com.x <= bos[1]) : null };
}
function anbAngles(lms) {
  const out = [];
  for (const [nm, a, b, c, a2, b2, c2] of ANB_ANG) {
    [[a, b, c, 0], [a2, b2, c2, 1]].forEach(([i, j, k, side]) => {
      const A = lms[i], B = lms[j], C = lms[k]; if (!A || !B || !C) return;
      if (Math.min(A[2] ?? 1, B[2] ?? 1, C[2] ?? 1) < 0.4) return;
      let d = Math.abs((Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(A[1] - B[1], A[0] - B[0])) * 180 / Math.PI);
      if (d > 180) d = 360 - d;
      out.push({ name: nm, side, j, deg: Math.round(d) });
    });
  }
  return out;
}
const ANB_SIDE = ["الشمال", "اليمين"];
/* per-frame speed of limbs (trunk lengths per second) */
function anbSpeeds(frames, ar) {
  const J = [15, 16, 27, 28];
  const out = [];
  for (let i = 0; i < frames.length; i++) {
    const a = frames[i], p = frames[i - 1];
    let v = null;
    if (p && a.t > p.t) {
      const A = anbAnalyze(a.lms, ar); const tr = A ? A.trunk : null;
      if (tr) {
        let s = 0, n = 0;
        J.forEach(k => { const u = a.lms[k], w = p.lms[k]; if (u && w && (u[2] ?? 1) > 0.4 && (w[2] ?? 1) > 0.4) { s += Math.hypot((u[0] - w[0]) * ar, u[1] - w[1]) / tr / (a.t - p.t); n++; } });
        if (n) v = s / n;
      }
    }
    out.push(v);
  }
  return out;
}
/* extra series for the chart: relative torque per joint + movement intensity */
function anbSeries(frames, ar) {
  const m = {}, add = (n, t, v, u) => { (m[n] = m[n] || { name: n, unit: u, pts: [] }).pts.push([t, v]); };
  const sp = anbSpeeds(frames, ar);
  frames.forEach((fr, i) => {
    const A = anbAnalyze(fr.lms, ar); if (!A) return;
    A.torques.forEach(q => add("عزم " + q.name + " " + ANB_SIDE[q.side], fr.t, +q.val.toFixed(1), "%"));
    if (sp[i] != null) add("شدة الحركة", fr.t, +sp[i].toFixed(2), "/s");
  });
  return Object.values(m).filter(s => s.pts.length > 3);
}
function anbSpeedColor(v) { // 0..2.5 trunk/s : blue -> yellow -> red
  const k = Math.max(0, Math.min(1, v / 2.5));
  return "hsl(" + Math.round(210 - k * 210) + ",95%," + Math.round(55 + (1 - Math.abs(k - .5) * 2) * 0) + "%)";
}
function anbOverlay(ctx, W, H, lms, track, t) {
  if (!lms) return;
  const ar = W / H;
  const A = anbAnalyze(lms, ar); if (!A) return;
  const X = x => x / ar * W, Y = y => y * H;
  const fs = Math.max(11, W / 46);
  ctx.save();
  ctx.font = `700 ${fs}px system-ui,sans-serif`; ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 3;
  // motion trails (wrists + ankles), coloured by speed
  if (track && track.frames && t != null) {
    const fr = track.frames.filter(f => f.t <= t && f.t > t - 1.2);
    [15, 16, 27, 28].forEach(k => {
      for (let i = 1; i < fr.length; i++) {
        const a = fr[i - 1].lms[k], b = fr[i].lms[k]; if (!a || !b || (a[2] ?? 1) < 0.4 || (b[2] ?? 1) < 0.4) continue;
        const sp = Math.hypot((b[0] - a[0]) * ar, b[1] - a[1]) / A.trunk / Math.max(0.02, fr[i].t - fr[i - 1].t);
        ctx.strokeStyle = anbSpeedColor(sp); ctx.globalAlpha = 0.25 + 0.75 * i / fr.length; ctx.lineWidth = Math.max(2, W / 150) * (0.5 + i / fr.length);
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(a[0] * W, a[1] * H); ctx.lineTo(b[0] * W, b[1] * H); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }
  // gravity line through the centre of mass + base of support
  const cx = X(A.com.x), cy = Y(A.com.y), gy = Y(A.ground);
  const ok = A.inside !== false;
  ctx.strokeStyle = ok ? "#22C55E" : "#EF4444"; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = Math.max(2, W / 260);
  ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(cx, Math.max(0, cy - A.trunk * H * 1.2)); ctx.lineTo(cx, gy); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(5, W / 90), 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#0A1020"; ctx.stroke();
  if (A.bos) { ctx.fillStyle = ok ? "rgba(34,197,94,.9)" : "rgba(239,68,68,.9)"; ctx.fillRect(X(A.bos[0]), gy, Math.max(2, X(A.bos[1]) - X(A.bos[0])), Math.max(3, W / 200)); }
  ctx.fillStyle = ok ? "#86EFAC" : "#FCA5A5";
  ctx.fillText("↓ g", Math.min(W - fs * 3, cx + 8), Math.min(H - 6, gy - 6));
  // torque arms: horizontal arm from joint to the centre of its distal mass
  const shown = [];
  A.torques.forEach(q => {
    const x1 = X(q.from.x), x2 = X(q.to.x), y = Y(q.from.y);
    if (Math.abs(x2 - x1) < 4) return;
    const k = Math.min(1, q.val / 18);
    ctx.strokeStyle = `rgba(${Math.round(250)},${Math.round(204 - 140 * k)},${Math.round(21 + 20 * k)},.95)`;
    ctx.lineWidth = Math.max(2, W / 200 * (1 + k * 1.6));
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    const dir = x2 > x1 ? 1 : -1, hs = Math.max(6, W / 70);
    ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - dir * hs, y - hs * .6); ctx.lineTo(x2 - dir * hs, y + hs * .6); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    shown.push(q);
  });
  // labels: angle + torque per joint, stacked away from overlaps
  const angs = anbAngles(lms), placed = [];
  const byJ = {}; angs.forEach(a => { byJ[a.j] = a; });
  const labelJ = {}; A.torques.forEach(q => { labelJ[q.j] = q; }); angs.forEach(a => { if (!labelJ[a.j]) labelJ[a.j] = null; });
  Object.keys(labelJ).forEach(j => {
    const p = lms[j]; if (!p) return;
    const a = byJ[j], q = labelJ[j];
    const txt = (a ? a.deg + "°" : "") + (q ? (a ? "  " : "") + "τ" + q.val.toFixed(0) : "");
    if (!txt) return;
    const tw = ctx.measureText(txt).width;
    let lx = p[0] * W < W / 2 ? p[0] * W - tw - 14 : p[0] * W + 14, ly = p[1] * H - 8;
    lx = Math.max(4, Math.min(W - tw - 8, lx));
    let n = 0; while (placed.some(o => Math.abs(o.ly - ly) < fs * 1.4 && Math.abs(o.lx - lx) < tw + 10) && n++ < 8) ly += fs * 1.4;
    placed.push({ lx, ly });
    ctx.shadowBlur = 0; ctx.fillStyle = "rgba(10,16,32,.8)"; ctx.beginPath(); ctx.roundRect(lx - 4, ly - fs * 1.0, tw + 8, fs * 1.35, 5); ctx.fill();
    ctx.fillStyle = "#FACC15"; ctx.fillText(txt, lx, ly);
  });
  // legend
  const lg = ["● مركز الثقل + خط الجاذبية" + (A.inside === false ? " (خارج قاعدة الارتكاز)" : ""), "τ = عزم نسبي (ذراع × وزن الجزء)", "ذيل ملون = سرعة الحركة"];
  ctx.shadowBlur = 0; ctx.font = `600 ${Math.max(10, W / 58)}px system-ui,sans-serif`;
  const lh = Math.max(13, W / 46), lw = Math.max(...lg.map(s => ctx.measureText(s).width)) + 14;
  ctx.fillStyle = "rgba(10,16,32,.7)"; ctx.beginPath(); ctx.roundRect(W - lw - 6, 6, lw, lh * lg.length + 8, 6); ctx.fill();
  ctx.direction = "rtl"; ctx.textAlign = "right";
  ctx.fillStyle = "#E2E8F0"; lg.forEach((s, i) => ctx.fillText(s, W - 13, 6 + lh * (i + 1)));
  ctx.restore();
}

function anSkeleton(ctx, W, H, s, dim, quiet) {
  const lms = s.lms || [];
  const P = i => { const p = lms[i]; return p ? { x: p[0] * W, y: p[1] * H, v: p[2] == null ? 1 : p[2] } : null; };
  ctx.save();
  if (dim) ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(2, W / 300);
  ctx.strokeStyle = s.c || "rgba(56,189,248,.9)";
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 3;
  for (const pr of ANS_BONES) {
    const a = P(pr[0]), b = P(pr[1]);
    if (!a || !b || Math.min(a.v, b.v) < 0.3) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const jm = {}; (s.joints || []).forEach(j => { jm[j.i] = j; });
  for (const i of ANS_MARKABLE) {
    const p = P(i); if (!p || p.v < 0.3) continue;
    const j = jm[i];
    ctx.fillStyle = j ? (j.verdict === "good" ? "#22C55E" : "#EF4444") : "rgba(255,255,255,.4)";
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, W / 130), 0, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#0A1020"; ctx.stroke();
    if (j && j.note) {
      ctx.font = `700 ${Math.max(12, W * 0.036)}px system-ui,sans-serif`;
      ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.shadowBlur = 4;
      ctx.fillStyle = j.verdict === "good" ? "#22C55E" : "#FCA5A5";
      const gs = Math.max(12, W * 0.036), tx = Math.max(4, Math.min(W - 12 - ctx.measureText(j.note).width - gs, p.x + 10));
      if (typeof mofitCanvasGlyph === "function" && mofitCanvasGlyph(ctx, j.verdict === "good" ? "check" : "x", tx + gs / 2, p.y - 10 - gs * 0.35, gs, j.verdict === "good" ? "#22C55E" : "#FCA5A5")) ctx.fillText(j.note, tx + gs * 1.2, p.y - 10);
      else ctx.fillText((j.verdict === "good" ? "✓ " : "✕ ") + j.note, tx, p.y - 10);
    }
  }
  if (!quiet && s.angles && s.angles.length) {
    const fs = Math.max(13, W / 42), lh = fs * 1.55;
    ctx.font = `700 ${fs}px system-ui,sans-serif`;
    ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.shadowBlur = 0;
    const placed = [];
    for (const an of s.angles) {
      const p = P(an.joint); if (!p) continue;
      const label = an.deg + "° " + an.name;
      const tw = ctx.measureText(label).width;
      const goLeft = p.x < W / 2;
      let lx = goLeft ? p.x - tw - 18 : p.x + 18;
      let ly = p.y - 12;
      lx = Math.max(4, Math.min(W - tw - 10, lx));
      let tries = 0;
      while (placed.some(q => Math.abs(q.ly - ly) < lh && !(q.lx > lx + tw + 12 || lx > q.lx + q.tw + 12)) && tries++ < 6) ly += lh;
      placed.push({ lx, ly, tw, label });
    }
    for (const q of placed) {
      ctx.fillStyle = "rgba(10,16,32,.78)";
      ctx.beginPath(); ctx.roundRect(q.lx - 6, q.ly - fs * 1.05, q.tw + 12, lh, 6); ctx.fill();
    }
    ctx.fillStyle = "#FACC15";
    for (const q of placed) ctx.fillText(q.label, q.lx, q.ly);
  }
  ctx.restore();
  if (!quiet && !dim && s.lms) { try { anbOverlay(ctx, W, H, s.lms, null, null); } catch (_) {} }
}
function anContainDraw(ctx, canvas, img) {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const iw = img.width, ih = img.height; if (!iw || !ih) return null;
  const sc = Math.min(W / iw, H / ih), w = iw * sc, h = ih * sc;
  const rect = { x: (W - w) / 2, y: (H - h) / 2, w, h };
  ctx.drawImage(img, rect.x, rect.y, w, h);
  return rect;
}
/* draw normalized strokes mapped into a contained photo rect (letterboxed) */
function anPhotoStrokes(ctx, W, H, rect, strokes, dim) {
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(rect.w / W, rect.h / H);
  (strokes || []).forEach(s => anStroke(ctx, W, H, s, dim));
  ctx.restore();
}
function anTrackFrameAt(track, t) {
  const fr = track.frames; if (!fr || !fr.length) return null;
  let lo = 0, hi = fr.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fr[mid].t <= t) lo = mid; else hi = mid - 1; }
  return fr[lo];
}
function anChartDraw(canvas, track, curT, selName) {
  if (!canvas) return;
  const r = canvas.getBoundingClientRect();
  if (r.width < 10) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.width = Math.max(2, Math.round(r.width * dpr));
  const H = canvas.height = Math.max(2, Math.round(r.height * dpr));
  const ctx = canvas.getContext("2d");
  const ser = (track.series || []).find(x => x.name === selName);
  const dur = Math.max(0.01, ...track.frames.map(f => f.t));
  if (!ser || !ser.pts.length) return;
  let mn = Infinity, mx = -Infinity; ser.pts.forEach(pt => { mn = Math.min(mn, pt[1]); mx = Math.max(mx, pt[1]); });
  const unit = ser.unit || "°", span = unit === "°" ? 10 : (unit === "%" ? 2 : 0.2);
  if (mx - mn < span) { mn = Math.max(0, mn - span / 2); mx = mx + span / 2; if (unit === "°") mx = Math.min(180, mx); }
  const X = t => (t / dur) * W, Y = d => H - 6 * dpr - ((d - mn) / (mx - mn)) * (H - 22 * dpr);
  ctx.strokeStyle = "rgba(148,163,184,.15)"; ctx.lineWidth = 1;
  for (let g = 0; g <= 2; g++) { const y = Y(mn + (mx - mn) * g / 2); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = "#F97316"; ctx.lineWidth = 2 * dpr; ctx.beginPath();
  ser.pts.forEach((pt, i) => { const x = X(pt[0]), y = Y(pt[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
  ctx.fillStyle = "#94A3B8"; ctx.font = `700 ${11 * dpr}px system-ui,sans-serif`;
  ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  const fmt = v => (unit === "°" ? Math.round(v) : +v.toFixed(1)) + unit; ctx.fillText(fmt(mx), 4 * dpr, 12 * dpr); ctx.fillText(fmt(mn), 4 * dpr, H - 2 * dpr);
  ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 1.5 * dpr;
  ctx.beginPath(); ctx.moveTo(X(curT), 0); ctx.lineTo(X(curT), H); ctx.stroke();
  /* the rep the mistake marker points at, banded on the chart so it can be found again */
  const mk = (typeof AN !== "undefined" && AN && AN.auto && AN.auto.mistakes && AN.auto.mistakes.mark) || null;
  if (mk) {
    const x0 = X(mk.t0), x1 = X(mk.t1);
    ctx.fillStyle = "rgba(244,63,94,.16)"; ctx.fillRect(x0, 0, Math.max(2, x1 - x0), H);
    ctx.strokeStyle = "#F43F5E"; ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath(); ctx.moveTo(X(mk.tBottom), 0); ctx.lineTo(X(mk.tBottom), H); ctx.stroke();
    ctx.fillStyle = "#F43F5E"; ctx.font = `800 ${10 * dpr}px system-ui,sans-serif`;
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
    ctx.fillText("غلطة " + mk.n, W - 4 * dpr, H - 6 * dpr);
  }
}
function anShowChart(root, video) {
  const bar = root.querySelector(".an-chartbar");
  if (!bar || !AN.auto || !AN.auto.track || !AN.auto.track.series || !AN.auto.track.series.length) return;
  bar.style.display = "";
  if (AN.chartSel == null || !AN.auto.track.series.some(x => x.name === AN.chartSel)) AN.chartSel = AN.auto.track.series[0].name;
  const chips = bar.querySelector(".an-chips");
  chips.innerHTML = AN.auto.track.series.map(x => `<button class="an-chip${x.name === AN.chartSel ? " on" : ""}" data-chip="${anEsc(x.name)}">${anEsc(x.name)}</button>`).join("")
    + `<span style="flex:1"></span><button class="an-chip${AN.showSkel !== false ? " on" : ""}" data-an="skel">🦴 هيكل</button><button class="an-chip" data-an="chartx">✕</button>`;
  chips.querySelectorAll("[data-chip]").forEach(b => b.onclick = () => { AN.chartSel = b.dataset.chip; anShowChart(root, video); });
  chips.querySelector('[data-an="skel"]').onclick = () => { AN.showSkel = AN.showSkel === false ? true : false; anShowChart(root, video); };
  chips.querySelector('[data-an="chartx"]').onclick = () => { bar.style.display = "none"; };
  const cnv = bar.querySelector("canvas");
  cnv.onpointerdown = e => {
    const r = cnv.getBoundingClientRect();
    const fr = AN.auto.track.frames;
    const dur = video.duration || (fr.length ? fr[fr.length - 1].t : 0);
    if (dur > 0) { video.pause(); video.currentTime = Math.min(dur, Math.max(0, (e.clientX - r.left) / r.width * dur)); }
  };
  anChartTick(root, video.currentTime);
}
/* The automatic mistake marking: one fault, the one that repeats most in the set, marked on the
   frame where it happens. The analysis itself lives in mistakes.js and reads the same measured
   series the counter uses, so a clip the counter refuses prints that refusal instead of a fault. */
function anMistakeShow(root, video) {
  const bar = root.querySelector(".an-chartbar");
  if (!bar || !window.MofitMistakes || !AN.auto.track) return;
  let M = null;
  try { M = MofitMistakes.analyze(AN.auto.track, { exercise: (AN.checkin && AN.checkin.exercise) || "" }); } catch (e) { M = null; }
  AN.auto.mistakes = M || null;
  const old = root.querySelector(".mm-card"); if (old) old.remove();
  if (!M) return;
  const el = MofitMistakes.card(M, t => { try { video.pause(); video.currentTime = t; } catch (e) {} });
  bar.insertAdjacentElement("afterend", el);
}
function anChartTick(root, curT) {
  const bar = root && root.querySelector(".an-chartbar");
  if (!bar || bar.style.display === "none" || !AN || !AN.auto || !AN.auto.track) return;
  anChartDraw(bar.querySelector("canvas"), AN.auto.track, curT, AN.chartSel);
}
function anLoadScript(src) {
  return new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = src + (src.includes("?") ? "&" : "?") + "v=pose-scan-20261210d"; sc.onload = res; sc.onerror = rej;
    document.head.appendChild(sc);
  });
}
/* One shared load for pose-auto.js. The auto scan and the compare panel used to inject it
   independently, so the second <script> re-declared AP_BUNDLE and died with
   "Identifier 'AP_BUNDLE' has already been declared" while the first copy carried on. */
let anAutoScriptP = null;
function anAutoScript() {
  if (window.apInit) return Promise.resolve();
  if (!anAutoScriptP) anAutoScriptP = anLoadScript("pose-auto.js?v=miss8-20261210").catch(e => { anAutoScriptP = null; throw e; });
  return anAutoScriptP;
}
const anPhotoCache = {};
function anPhotoImg(path) {
  let e = anPhotoCache[path];
  if (!e) {
    e = anPhotoCache[path] = { img: new Image(), ok: false };
    poseUrl(path).then(u => { if (!u) return; e.img.onload = () => { e.ok = true; }; e.img.src = u; });
  }
  return e.ok ? e.img : null;
}
function anJointNote(root, j) {
  AN.jointNote = j;
  const bar = root.querySelector(".an-textbar");
  const inp = bar.querySelector("input");
  inp.placeholder = "ملاحظة على " + (j.name || "المفصل") + " (اختياري)";
  inp.value = j.note || "";
  bar.style.display = "";
  setTimeout(() => inp.focus(), 50);
}

/* ---------- tools row (edit mode) ---------- */
const AN_TOOLS = [["pen", "✏️ قلم"], ["line", "— خط"], ["arrow", "➶ سهم"], ["angle", "📐 زاوية"], ["circle", "◯ دايرة"], ["text", "🅣 كتابة"], ["mark", "🦴 صحّح"]];
function anDrawTools(root) {
  const t = root.querySelector(".an-tools");
  t.innerHTML = AN_TOOLS.map(([k, l]) => `<button class="an-tool${AN.tool === k ? " on" : ""}" data-tool="${k}">${l}</button>`).join("")
    + `<span style="flex:none;width:4px"></span>`
    + AN_COLORS.map(c => `<button class="an-dot${AN.color === c ? " on" : ""}" data-col="${c}" style="background:${c}" aria-label="لون"></button>`).join("")
    + `<span style="flex:none;width:4px"></span>
       <button class="an-tool" data-an="undo" title="تراجع">↩ تراجع</button>
       <button class="an-tool" data-an="clear" title="مسح اللقطة">🗑 مسح</button>
       <span style="flex:none;width:4px"></span>
       <button class="an-tool an-auto-primary" data-an="auto" title="تحليل تلقائي كامل للفيديو: زوايا، عزم، جاذبية، شدة">🤖 تحليل</button>
       <button class="an-tool" data-an="track" title="تتبع الزوايا في الفيديو كله">📈 تتبع</button>
       <button class="an-tool" data-an="photo" title="تحليل صورة من الجهاز">📷 صورة</button>
       <button class="an-tool" data-an="variant" title="دقة النموذج">⚙️ خفيف</button>
       <button class="an-tool" data-an="cmp" title="قارن الفيديو ده بمرجع للتمرين جنب بعض">⚖️ مقارنة</button>
       <input type="file" data-an="photoinp" accept="image/*" style="display:none">`;
  t.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => { AN.tool = b.dataset.tool; AN.pending = []; anDrawTools(root); });
  t.querySelectorAll("[data-col]").forEach(b => b.onclick = () => { AN.color = b.dataset.col; anDrawTools(root); });
  t.querySelector('[data-an="undo"]').onclick = () => { const m = anCur(); if (m && m.strokes.length) { m.strokes.pop(); AN.dirty = true; } };
  t.querySelector('[data-an="clear"]').onclick = () => { const m = anCur(); if (m && m.strokes.length && confirm("تمسح كل رسم اللقطة دي؟")) { m.strokes = []; AN.dirty = true; } };
  t.querySelector('[data-an="auto"]').onclick = () => AN.autoGo && AN.autoGo();
  t.querySelector('[data-an="track"]').onclick = () => AN.trackGo && AN.trackGo();
  t.querySelector('[data-an="photo"]').onclick = () => AN.photoGo && AN.photoGo();
  t.querySelector('[data-an="photoinp"]').addEventListener("change", ev => AN.photoPicked && AN.photoPicked(ev));
  t.querySelector('[data-an="variant"]').onclick = () => AN.variantGo && AN.variantGo();
  const cmpBtn = t.querySelector('[data-an="cmp"]');
  if (cmpBtn) cmpBtn.onclick = () => {
    const v = root.querySelector("video"); if (!v || !v.src) return;
    const tr = (AN && AN.auto && AN.auto.track)
      || (AN && AN.moments && (AN.moments.find(m => m.id === "__track") || {}).track)
      || null;
    openCompare(v.src, (AN && AN.checkin && AN.checkin.exercise) || "", AN && AN.checkin && AN.checkin.id, tr);
  };
  const vb = t.querySelector('[data-an="variant"]');
  if (vb && AN.auto) vb.textContent = AN.auto.variant === "lite" ? "⚙️ خفيف" : "⚙️ عالية";
}

/* ---------- moments ---------- */
const anCur = () => AN ? AN.moments.find(m => m.id === AN.curId) || null : null;
function anNewMoment(t) {
  const m = { id: anId(), t: Math.round((+t || 0) * 10) / 10, note: "", strokes: [] };
  AN.moments.push(m);
  AN.moments.sort((a, b) => a.t - b.t);
  AN.curId = m.id;
  AN.dirty = true;
  return m;
}
function anDrawMoms(root, edit) {
  const bar = root.querySelector(".an-moms");
  bar.innerHTML = (edit ? `<button class="an-mom" data-an="addmom">＋ لقطة هنا</button>` : "")
    + AN.moments.map(m => `<button class="an-mom${m.id === AN.curId ? " on" : ""}" data-mom="${m.id}">${m.photo ? "📷" : "⏱ " + anFmt(m.t)}${m.note ? " 💬" : ""}${edit ? `<span class="x" data-momx="${m.id}">✕</span>` : ""}</button>`).join("")
    + (!edit && !AN.moments.length ? `<span class="an-hint">مفيش لقطات</span>` : "");
  bar.querySelectorAll("[data-mom]").forEach(b => b.onclick = e => {
    if (e.target.dataset.momx) return;
    AN.curId = b.dataset.mom;
    const m = anCur();
    if (m) { AN.video.pause(); if (m.photo) { AN.photoShow = m; } else { AN.photoShow = null; AN.video.currentTime = m.t; } }
    anDrawMoms(root, edit);
    if (edit) anDrawNote(root);
  });
  bar.querySelectorAll("[data-momx]").forEach(x => x.onclick = () => {
    const m = AN.moments.find(mm => mm.id === x.dataset.momx);
    if (!m || !confirm("تحذف اللقطة دي بكل رسمها؟")) return;
    AN.moments = AN.moments.filter(mm => mm !== m);
    if (AN.curId === m.id) AN.curId = AN.moments[0]?.id || null;
    AN.dirty = true;
    anDrawMoms(root, true); anDrawNote(root);
  });
  const add = bar.querySelector('[data-an="addmom"]');
  if (add) add.onclick = () => {
    AN.video.pause();
    anNewMoment(AN.video.currentTime);
    anDrawMoms(root, true); anDrawNote(root);
    toast("✓ لقطة جديدة عند " + anFmt(AN.video.currentTime));
  };
}
function anDrawNote(root) {
  const box = root.querySelector(".an-note");
  const m = anCur();
  box.innerHTML = m ? `<input type="text" placeholder="ملاحظة على اللقطة دي (اختياري)" maxlength="120" value="${anEsc(m.note || "")}">` : "";
  const inp = box.querySelector("input");
  if (inp) inp.oninput = () => { m.note = inp.value.trim(); AN.dirty = true; const chip = root.querySelector(`[data-mom="${m.id}"]`); if (chip) chip.innerHTML = `⏱ ${anFmt(m.t)}${m.note ? " 💬" : ""}<span class="x" data-momx="${m.id}">✕</span>`; };
}

/* ---------- coach studio ---------- */
/* an open tab never re-fetches scripts: if a newer pose-annotate.js is live, reload once onto it */
async function anFreshCheck() {
  try {
    const cur = [...document.scripts].find(s => /pose-annotate\.js/.test(s.src));
    const cv = cur && (cur.src.match(/[?&]v=([\w.-]+)/) || [])[1];
    if (!cv) return false;
    const t = await (await fetch("./index.html?cb=" + Date.now(), { cache: "no-store" })).text();
    const nv = (t.match(/pose-annotate\.js\?v=([\w.-]+)/) || [])[1];
    if (!nv || nv === cv || sessionStorage.getItem("mofit-an-reloaded-" + nv)) return false;
    sessionStorage.setItem("mofit-an-reloaded-" + nv, "1");
    toast("🔄 في نسخة أحدث، بحدّث الصفحة… افتح الفيديو تاني بعدها");
    setTimeout(() => { (navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}) : Promise.resolve()).finally(() => location.reload()); }, 900);
    return true;
  } catch (_) { return false; }
}

async function openAnnotateStudio(checkin, videoUrl, moments, onSaved) {
  if (await anFreshCheck()) return;
  if (AN) anClose();
  /* A Supabase signed URL carries no CORS header, so the video taints the canvas and the pose
     model throws "Tainted canvases may not be loaded" on every frame — the scan then reports no
     body. Download the bytes through the SDK (CORS-enabled) and play from a blob URL instead. */
  try {
    if (checkin && checkin.video_path && typeof sb !== "undefined" && sb) {
      const dl = await sb.storage.from("posing").download(checkin.video_path);
      if (dl && dl.data) videoUrl = URL.createObjectURL(dl.data);
    }
  } catch (e) { console.warn("annotator: blob download failed, using signed url", e); }
  AN = { mode: "edit", checkin, wasEmpty: !(moments || []).length, moments: (moments || []).map(m => ({ ...m, strokes: (m.strokes || []).map(s => ({ ...s })) })), curId: null, tool: "pen", color: AN_COLORS[0], dirty: false, pending: [], drawing: null, textAt: null, jointNote: null, photoShow: null, chartSel: null, showSkel: true, auto: null };
  AN.curId = AN.moments[0]?.id || null;
  const root = AN.root = anShell("🎯 تحليل الفيديو", "حفظ التحليل");
  root.querySelector('[data-an="close"]').onclick = anClose;
  anDrawTools(root);
  anDrawMoms(root, true);
  anDrawNote(root);

  const { video, canvas } = anWireVideo(root, videoUrl, (ctx, cnv) => {
    const W = cnv.width, H = cnv.height;
    ctx.clearRect(0, 0, W, H);
    const m = anCur();
    if (m && m.photo) {
      video.style.visibility = "hidden";
      const img = anPhotoImg(m.photo);
      if (img) { const rc = anContainDraw(ctx, cnv, img); if (rc) { AN.photoRect = { x: rc.x / W, y: rc.y / H, w: rc.w / W, h: rc.h / H }; anPhotoStrokes(ctx, W, H, rc, m.strokes); if (AN.drawing) anStroke(ctx, W, H, AN.drawing); } }
      anChartTick(root, video.currentTime);
      return;
    }
    video.style.visibility = "";
    AN.photoRect = null;
    if (m) m.strokes.forEach(s => anStroke(ctx, W, H, s));
    if (AN.auto && AN.auto.skel && AN.auto.skel.lms && !(m && (m.strokes || []).some(s => s.k === "skeleton")))
      anSkeleton(ctx, W, H, { lms: AN.auto.skel.lms, angles: AN.auto.skel.angles, joints: AN.auto.skel.joints });
    if (AN.auto && AN.auto.track && AN.showSkel !== false) {
      const cb = root.querySelector(".an-chartbar");
      if (cb && cb.style.display !== "none") {
        const f = anTrackFrameAt(AN.auto.track, video.currentTime);
        if (f && Math.abs(f.t - video.currentTime) < 0.4) { anSkeleton(ctx, W, H, { lms: f.lms, joints: [], angles: [] }, false, true); try { anbOverlay(ctx, W, H, f.lms, AN.auto.track, video.currentTime); } catch (_) {} }
      }
    }
    /* the automatic mistake marker rides on the same overlay canvas, so it is in the export too */
    try { if (AN.auto && AN.auto.mistakes && window.MofitMistakes) MofitMistakes.draw(ctx, W, H, AN.auto.track, AN.auto.mistakes, video.currentTime); } catch (_) {}
    anChartTick(root, video.currentTime);
    if (AN.drawing) anStroke(ctx, W, H, AN.drawing);
    // live angle guides while collecting points
    if (AN.tool === "angle" && AN.pending.length) {
      const pts = AN.pending;
      ctx.save(); ctx.strokeStyle = AN.color; ctx.fillStyle = AN.color; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      pts.forEach(p => { ctx.beginPath(); ctx.arc(p[0] * W, p[1] * H, 5, 0, Math.PI * 2); ctx.fill(); });
      if (pts.length === 2) { ctx.beginPath(); ctx.moveTo(pts[0][0] * W, pts[0][1] * H); ctx.lineTo(pts[1][0] * W, pts[1][1] * H); ctx.stroke(); }
      ctx.restore();
    }
  });
  AN.video = video;
  anExportPanel(root);
/* studio: auto-pose wiring, inserted right after AN.video = video; */
AN.auto = { mode: "off", variant: "lite", track: null };
const anRestoreAuto = () => {
  const t = AN.moments.find(x => x.id === "__track");
  if (t && t.track) { AN.auto.track = t.track; AN.moments = AN.moments.filter(x => x !== t); anDrawMoms(root, true); anShowChart(root, video); }
};
video.addEventListener("loadedmetadata", anRestoreAuto, { once: true });

const anEnsureAuto = async mode => {
  if (!window.apInit) {
    toast("⏳ بيحمّل نموذج التحليل أول مرة (~١٧ ميجا، بعدها بيشتغل فوراً حتى أوفلاين)…");
    await anAutoScript();
  }
  return apInit(AN.auto.variant, null, mode);
};

AN.variantGo = async () => {
  if (AN.auto.mode === "tracking") return;
  AN.auto.variant = AN.auto.variant === "lite" ? "full" : "lite";
  anDrawTools(root);
  if (AN.auto.mode !== "off") {
    try { await anEnsureAuto("IMAGE"); toast(AN.auto.variant === "lite" ? "النموذج الخفيف جاهز" : "نموذج الدقة العالية جاهز (~٩ ميجا زيادة أول مرة)"); }
    catch (e) { toast("تعذر تحميل النموذج، اتأكد من النت"); }
  } else {
    toast(AN.auto.variant === "lite" ? "النموذج الخفيف هيشتغل مع أول تحليل" : "الدقة العالية هتشتغل مع أول تحليل (~٩ ميجا زيادة أول مرة)");
  }
};

const anAutoOff = silent => {
  AN.auto.mode = "off";
  AN.auto.skel = null;
  if (!silent) toast("اتقفل التحليل التلقائي");
};

AN.autoGo = async () => {
  if (AN.auto.mode === "tracking") return toast("استنى التحليل يخلص الأول");
  if (AN.auto.mode === "loading") return;
  /* one tap = full automatic analysis of the whole video (angles, torque, gravity, intensity) */
  if (video.duration > 0) { anAutoOff(true); return AN.trackGo(); }
  if (AN.auto.mode !== "off") { anAutoOff(); return; }
  video.pause();
  AN.auto.mode = "loading";
  try { await anEnsureAuto("IMAGE"); }
  catch (e) { AN.auto.mode = "off"; return toast("تعذر تحميل النموذج، اتأكد من النت وجرب تاني"); }
  AN.auto.mode = "photo";
  toast("📷 وجه الكاميرا لشخص واحد واضح، والتحليل هيظهر لحظياً");
  anAutoFrame();
};

/* detect on the current paused frame; keeps verdicts when the frame barely moved */
const anAutoFrame = async () => {
  if (!AN || AN.auto.mode !== "photo") return;
  try {
    const det = await apDetect(video);
    if (!AN || AN.auto.mode !== "photo") return;
    if (det && det.landmarks) {
      const keep = AN.auto.skel && Math.abs(AN.auto.skel.t - video.currentTime) < 0.05;
      AN.auto.skel = { t: video.currentTime, lms: apPack(det.landmarks), angles: apComputeAngles(det.landmarks), joints: keep ? AN.auto.skel.joints : [] };
    } else {
      AN.auto.skel = { t: video.currentTime, lms: null };
      toast("مش لاقي جسم واضح في اللقطة دي");
    }
  } catch (e) { /* keep previous overlay */ }
};
video.addEventListener("pause", anAutoFrame);
video.addEventListener("seeked", anAutoFrame);

/* move the live detection into the current moment as a saved skeleton stroke */
const anSyncSkel = () => {
  if (!AN.auto.skel || !AN.auto.skel.lms) return null;
  const m = anCur() || ensureMom();
  m.strokes = (m.strokes || []).filter(s => s.k !== "skeleton");
  const sk = { k: "skeleton", lms: AN.auto.skel.lms, angles: AN.auto.skel.angles, joints: AN.auto.skel.joints || [] };
  m.strokes.push(sk);
  AN.dirty = true;
  AN.auto.skel = null;
  return sk;
};

AN.trackGo = async () => {
  if (AN.auto.mode === "tracking") return;
  AN.auto.mode = "tracking";
  const progress = root.querySelector('[data-an="scanprogress"]');
  const label = root.querySelector('[data-an="scanlabel"]');
  const pct = root.querySelector('[data-an="scanpct"]');
  const bar = root.querySelector('[data-an="scanbar"]');
  const errorBox = root.querySelector('[data-an="scanerror"]');
  const go = root.querySelector('[data-an="auto"]');
  if (errorBox) { errorBox.hidden = true; errorBox.replaceChildren(); }
  if (progress) progress.hidden = false;
  if (go) { go.disabled = true; go.textContent = "⏳ جاري التحليل"; }
  let track = null;
  try {
    if (label) label.textContent = "جاري تجهيز النموذج…";
    if (video && video.readyState < 2) await new Promise(r => { video.addEventListener("loadeddata", r, { once: true }); setTimeout(r, 8000); });
    await anEnsureAuto("VIDEO");
    const fps = /iPhone|iPad|Android/i.test(navigator.userAgent) ? 5 : 6;
    const tCoarse = performance.now();
    const res = await apTrack(video, fps, (p, stage) => {
      if (label) label.textContent = stage === "warming" ? "جاري تجهيز النموذج…" : "جاري تحليل الفيديو";
      if (pct) pct.textContent = Math.round(p * 100) + "٪";
      if (bar) bar.style.width = Math.round(p * 100) + "%";
    });
    const ar = (video.videoWidth && video.videoHeight) ? video.videoWidth / video.videoHeight : 0.5625;
    track = { fps: res.fps, ar, frames: res.frames, errors: res.errors.length, series: apSeries(res.frames).map(x => ({ ...x, unit: "°" })).concat(anbSeries(res.frames, ar)), seriesV1: anSeriesV1(res.frames, res.fps) };
    track.msCoarse = Math.round(performance.now() - tCoarse);
    /* Second pass: the coarse scan reads the clip every 1/6 s, so the true bottom of a rep sits
       between two samples. Now that the reps are known, only those moments are measured again,
       five times denser: about nine frames per rep instead of re-reading the whole clip. The
       counter, the chart and the 25 degree floor keep reading the coarse frames; only the fault
       check uses these, so a denser reading cannot move a number the coach already saw. */
    try {
      const S0 = (window.MofitPoseResults && MofitPoseResults.summarize) ? MofitPoseResults.summarize(track, { exercise: (AN.checkin && AN.checkin.exercise) || "" }) : null;
      const reps0 = (S0 && S0.reps && S0.reps.list) || [];
      const raw = [];
      reps0.forEach(r => { for (let k = -4; k <= 4; k++) { const tt = +(r.tBottom + k * 0.05).toFixed(3); if (tt > 0.05 && tt < (video.duration || 0) - 0.05) raw.push(tt); } });
      const dtimes = raw.filter((v, i) => raw.indexOf(v) === i).sort((a, b) => a - b);
      if (dtimes.length && typeof apTrackTimes === "function") {
        if (label) label.textContent = "جاري تدقيق لحظة كل عدّة";
        if (pct) pct.textContent = "…";
        const d0 = performance.now();
        const dres = await apTrackTimes(video, dtimes, p => { if (bar) bar.style.width = Math.round(p * 100) + "%"; });
        if (dres && dres.frames && dres.frames.length) {
          track.dense = dres.frames;
          track.msDense = Math.round(performance.now() - d0);
          track.denseAsked = dtimes.length;
          track.densePh = dres.ph || null;
        }
      }
    } catch (e) { console.warn("MOFIT dense pass skipped", e); }
    if (res.errors.length) console.warn("MOFIT pose scan detection errors:", res.errors.length, res.errors.slice(0, 3));
  } catch (e) {
    AN.auto.mode = "off";
    if (progress) progress.hidden = true;
    if (go) { go.disabled = false; go.textContent = "🤖 تحليل"; }
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = "تعذر تحليل الفيديو أو تحميل النموذج. اتأكد من الاتصال وجرب تاني. "; const retry = document.createElement("button"); retry.textContent = "إعادة المحاولة"; retry.onclick = () => AN.trackGo(); errorBox.appendChild(retry); }
    console.error("MOFIT pose scan failed", e);
    return;
  }
  AN.auto.mode = "off";
  if (progress) progress.hidden = true;
  if (go) { go.disabled = false; go.textContent = "🤖 تحليل"; }
  if (!track.frames.length) {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = "مفيش جسم واضح اتحدد في الفيديو. جرّب تاني بفيديو الجسم فيه واضح وكامل. "; const retry = document.createElement("button"); retry.textContent = "إعادة المحاولة"; retry.onclick = () => AN.trackGo(); errorBox.appendChild(retry); }
    return;
  }
  AN.auto.track = track;
  AN.chartSel = null;
  AN.dirty = true;
  anShowChart(root, video);
  anMistakeShow(root, video);
  const chip = document.createElement("button"); chip.className = "an-tool"; chip.textContent = "📊 النتيجة"; chip.onclick = () => window.MofitPoseResults && MofitPoseResults.open(track, { exercise: (AN && AN.checkin && AN.checkin.exercise) || "", onSeek: t => { video.currentTime = t; } });
  root.querySelector(".an-tools")?.appendChild(chip);
  if (window.MofitPoseResults) MofitPoseResults.open(track, { exercise: (AN && AN.checkin && AN.checkin.exercise) || "", onSeek: t => { video.currentTime = t; } });
  if (errorBox && track.errors) { errorBox.hidden = false; errorBox.textContent = `التحليل خلص مع ${track.errors} أخطاء في بعض اللقطات. ممكن تعيد المحاولة لو النتيجة ناقصة. `; const retry = document.createElement("button"); retry.textContent = "إعادة المحاولة"; retry.onclick = () => AN.trackGo(); errorBox.appendChild(retry); }
  toast("✓ التحليل خلص: " + track.frames.length + " لقطة. اختار الزاوية أو العزم أو الشدة من فوق");
};

AN.photoGo = () => {
  if (AN.auto.mode === "tracking") return;
  root.querySelector('[data-an="photoinp"]').click();
};
AN.photoPicked = async ev => {
  const f = ev.target.files && ev.target.files[0];
  ev.target.value = "";
  if (!f) return;
  let bmp;
  try { bmp = await createImageBitmap(f); }
  catch (e) { return toast("الصورة دي مش مدعومة"); }
  const mx = 1600, sc = Math.min(1, mx / Math.max(bmp.width, bmp.height));
  const oc = document.createElement("canvas");
  oc.width = Math.max(2, Math.round(bmp.width * sc));
  oc.height = Math.max(2, Math.round(bmp.height * sc));
  oc.getContext("2d").drawImage(bmp, 0, 0, oc.width, oc.height);
  toast("🤖 بحلّل الصورة…");
  let det = null;
  try { await anEnsureAuto("IMAGE"); det = await apDetect(oc); }
  catch (e) { return toast("تعذر تحميل النموذج، اتأكد من النت وجرب تاني"); }
  if (!det || !det.landmarks) return toast("مش لاقي جسم واضح في الصورة — لازم صورة شخص واحد كامل وواضح");
  const blob = await new Promise(r => oc.toBlob(r, "image/jpeg", 0.85));
  if (!blob) return toast("تعذر تجهيز الصورة");
  const path = "ann/" + checkin.client_id + "/" + checkin.id + "-" + Date.now().toString(36) + ".jpg";
  toast("⏳ برفع الصورة…");
  const { error: ue } = await sb.storage.from("posing").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (ue) return toast("تعذر رفع الصورة، جرّب تاني");
  const lms = apPack(det.landmarks);
  const m = { id: anId(), t: 0, photo: path, note: "", strokes: [{ k: "skeleton", lms, angles: apComputeAngles(det.landmarks), joints: [] }] };
  AN.moments.push(m);
  AN.moments.sort((a, b) => (a.photo ? -1 : a.t) - (b.photo ? -1 : b.t));
  AN.curId = m.id;
  AN.dirty = true;
  anDrawMoms(root, true);
  anDrawNote(root);
  AN.photoShow = m;
  toast("✓ الصورة اتحللت — فعّل 🦴 صحّح وعلّم على المفاصل");
};

  if (AN.curId) { const m = anCur(); video.addEventListener("loadedmetadata", () => { video.currentTime = m.t; }, { once: true }); }

  /* pointer drawing */
  const pos = e => { const r = canvas.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  const ensureMom = () => { let m = anCur(); if (!m) { video.pause(); m = anNewMoment(video.currentTime); anDrawMoms(root, true); anDrawNote(root); } return m; };
  canvas.addEventListener("pointerdown", e => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    video.pause();
    let p = pos(e);
    const tool = AN.tool;
    if (anCur() && anCur().photo && AN.photoRect) { const r = AN.photoRect; p = [Math.min(1, Math.max(0, (p[0] - r.x) / r.w)), Math.min(1, Math.max(0, (p[1] - r.y) / r.h))]; }
    if (tool === "mark") {
      const sk = anSyncSkel() || (anCur() && (anCur().strokes || []).find(x => x.k === "skeleton"));
      if (!sk) { toast("حلّل اللقطة ب🤖 أو صورة ب📷 الأول، وبعدين علّم على المفاصل"); return; }
      const r0 = canvas.getBoundingClientRect();
      let hx = e.clientX - r0.left, hy = e.clientY - r0.top, hw = r0.width, hh = r0.height;
      if (anCur() && anCur().photo && AN.photoRect) { const r = AN.photoRect; hx -= r.x * r0.width; hy -= r.y * r0.height; hw = r.w * r0.width; hh = r.h * r0.height; }
      const i = window.apHit ? apHit(sk.lms, hx, hy, hw, hh) : null;
      if (i == null) return;
      sk.joints = sk.joints || [];
      const j = sk.joints.find(x => x.i === i);
      if (!j) { const nj = { i, name: ANS_LM[i] || ("نقطة " + i), verdict: "fix", note: "" }; sk.joints.push(nj); AN.dirty = true; anJointNote(root, nj); }
      else if (j.verdict === "fix") { j.verdict = "good"; AN.dirty = true; anJointNote(root, j); }
      else { sk.joints = sk.joints.filter(x => x !== j); AN.dirty = true; }
      return;
    }
    if (tool === "pen") { const m = ensureMom(); AN.drawing = { k: "pen", c: AN.color, w: 0.011, pts: [p] }; }
    else if (tool === "line" || tool === "arrow") { AN.drawing = { k: tool, c: AN.color, w: 0.011, a: p, b: p }; }
    else if (tool === "circle") { AN.drawing = { k: "circle", c: AN.color, w: 0.011, o: p, r: 0 }; }
    else if (tool === "angle") {
      AN.pending.push(p);
      if (AN.pending.length === 3) {
        const m = ensureMom();
        m.strokes.push({ k: "angle", c: AN.color, w: 0.011, p1: AN.pending[0], v: AN.pending[1], p2: AN.pending[2] });
        AN.pending = []; AN.dirty = true;
      }
    } else if (tool === "text") {
      AN.textAt = p;
      const bar = root.querySelector(".an-textbar");
      bar.style.display = "";
      const inp = bar.querySelector("input"); inp.value = ""; setTimeout(() => inp.focus(), 50);
    }
  });
  canvas.addEventListener("pointermove", e => {
    if (!AN.drawing) return;
    const p = pos(e), d = AN.drawing;
    if (d.k === "pen") d.pts.push(p);
    else if (d.k === "line" || d.k === "arrow") d.b = p;
    else if (d.k === "circle") { const r = canvas.getBoundingClientRect(); d.r = Math.min(0.9, Math.hypot((p[0] - d.o[0]) * r.width, (p[1] - d.o[1]) * r.height) / Math.max(1, r.width)); }
  });
  const commit = () => {
    if (!AN || !AN.drawing) return;
    const d = AN.drawing;
    AN.drawing = null;
    const ok = d.k === "pen" ? d.pts.length > 2 : d.k === "circle" ? d.r > 0.01 : (d.a && d.b && Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 0.01);
    if (ok) { ensureMom().strokes.push(d); AN.dirty = true; }
  };
  canvas.addEventListener("pointerup", commit);
  canvas.addEventListener("pointercancel", () => { AN && (AN.drawing = null); });

  const bar = root.querySelector(".an-textbar");
  bar.querySelector('[data-an="textok"]').onclick = () => {
    const v = bar.querySelector("input").value.trim();
    if (AN.jointNote) { AN.jointNote.note = v.slice(0, 120); AN.jointNote = null; AN.dirty = true; bar.querySelector("input").placeholder = "اكتب الملاحظة على الفيديو"; bar.style.display = "none"; return; }
    if (v && AN.textAt) { ensureMom().strokes.push({ k: "text", c: AN.color, at: AN.textAt, text: v.slice(0, 60) }); AN.dirty = true; }
    AN.textAt = null; bar.style.display = "none";
  };
  bar.querySelector('[data-an="textno"]').onclick = () => { AN.textAt = null; AN.jointNote = null; bar.querySelector("input").placeholder = "اكتب الملاحظة على الفيديو"; bar.style.display = "none"; };

  /* save */
  root.querySelector('[data-an="save"]').onclick = async b => {
    const btn = b.target; btn.disabled = true; btn.textContent = "بيحفظ…";
    try {
      const clean = AN.moments.filter(m => (m.strokes && m.strokes.length) || (m.note || "").trim())
        .map(m => m.photo
          ? { id: m.id, t: m.t, photo: m.photo, note: (m.note || "").trim() || null, strokes: m.strokes }
          : { id: m.id, t: m.t, note: (m.note || "").trim() || null, strokes: m.strokes });
      /* Same compact, versioned per-frame angle series the reference library stores, so a client
         clip and a reference can be matched frame to frame without either being rescanned. */
      if (AN.auto && AN.auto.track && AN.auto.track.frames && AN.auto.track.frames.length) {
        const seriesV1 = AN.auto.track.seriesV1 || anSeriesV1(AN.auto.track.frames, AN.auto.track.fps);
        clean.push({ id: "__track", t: 0, note: null, strokes: [], track: { fps: AN.auto.track.fps, frames: AN.auto.track.frames, series: AN.auto.track.series, seriesV1 } });
      }
      let error;
      if (clean.length) {
        ({ error } = await sb.from("posing_annotations").upsert({ checkin_id: AN.checkin.id, client_id: AN.checkin.client_id, moments: clean, updated_at: new Date().toISOString() }, { onConflict: "checkin_id" }));
      } else {
        ({ error } = await sb.from("posing_annotations").delete().eq("checkin_id", AN.checkin.id));
      }
      if (error) { btn.disabled = false; btn.textContent = "حفظ التحليل"; return toast("تعذر الحفظ، جرّب تاني"); }
      await sb.from("posing_checkins").update({ reviewed_at: new Date().toISOString() }).eq("id", AN.checkin.id);
      if (AN.wasEmpty) {
        const cid = AN.checkin.client_id;
        try { await sb.from("messages").insert({ client_id: cid, sender_role: "coach", kind: "text", body: "🎯 حطيتلك تحليل بالرسم على الفيديو — افتح تبويب «بوزينج» واضغط «شوف تحليل الكوتش بالرسم»" }); } catch (_) {}
      }
      AN.dirty = false;
      toast("✓ اتحفظ التحليل، العميل هيشوفه");
      const cb = onSaved; anClose(); if (cb) cb();
    } catch (e) { btn.disabled = false; btn.textContent = "حفظ التحليل"; toast("تعذر الحفظ، جرّب تاني"); }
  };
}

/* ---------- client viewer ---------- */
async function openAnnotateViewer(checkin, videoUrl, moments) {
  if (AN) anClose();
  AN = { mode: "view", checkin, moments: (moments || []).map(m => ({ ...m })), curId: null, photoShow: null, chartSel: null, showSkel: true, auto: null };
  AN.curId = AN.moments[0]?.id || null;
  const root = AN.root = anShell("🎯 تحليل الكوتش", "");
  root.querySelector('[data-an="close"]').onclick = anClose;
  root.querySelector(".an-tools").remove();
  root.querySelector(".an-note").remove();
  const autoHint = root.querySelector(".an-auto-hint"); if (autoHint) autoHint.remove();
  const hint = document.createElement("div");
  hint.className = "an-hint";
  hint.textContent = "اضغط على لقطة عشان توقف عندها";
  root.appendChild(hint);
  anDrawMoms(root, false);

  const noteBox = document.createElement("div");
  noteBox.className = "an-vnote"; noteBox.style.display = "none";
  root.insertBefore(noteBox, hint);

  const { video } = anWireVideo(root, videoUrl, (ctx, cnv) => {
    const W = cnv.width, H = cnv.height;
    ctx.clearRect(0, 0, W, H);
    const ct = video.currentTime;
    if (AN.photoShow) {
      video.style.visibility = "hidden";
      const img = anPhotoImg(AN.photoShow.photo);
      if (img) { const rc = anContainDraw(ctx, cnv, img); if (rc) { AN.photoRect = { x: rc.x / W, y: rc.y / H, w: rc.w / W, h: rc.h / H }; anPhotoStrokes(ctx, W, H, rc, AN.photoShow.strokes); } }
      return;
    }
    video.style.visibility = "";
    if (AN.auto && AN.auto.track && AN.showSkel !== false) {
      const cb = root.querySelector(".an-chartbar");
      if (cb && cb.style.display !== "none") {
        const f = anTrackFrameAt(AN.auto.track, ct);
        if (f && Math.abs(f.t - ct) < 0.4) anSkeleton(ctx, W, H, { lms: f.lms, joints: [], angles: [] }, false, true);
      }
    }
    anChartTick(root, ct);
    let note = null;
    AN.moments.forEach(m => {
      const d = ct - m.t;
      if (d >= -0.15 && d <= 3) {
        const alpha = d > 2.5 ? Math.max(0, 1 - (d - 2.5) * 2) : 1;
        ctx.save(); ctx.globalAlpha = alpha;
        (m.strokes || []).forEach(s => anStroke(ctx, W, H, s));
        ctx.restore();
        if (m.note && d >= -0.15) note = { t: m.t, text: m.note };
      }
    });
    if (note) { noteBox.innerHTML = `<b>📝 ملاحظة الكوتش عند ${anFmt(note.t)}</b>${anEsc(note.text)}`; noteBox.style.display = ""; }
    else noteBox.style.display = "none";
  });
  AN.video = video;
  AN.auto = { mode: "off", track: null };
  video.addEventListener("play", () => { AN.photoShow = null; });
  video.addEventListener("loadedmetadata", () => {
    const t = AN.moments.find(x => x.id === "__track");
    if (t && t.track) { AN.auto.track = t.track; AN.moments = AN.moments.filter(x => x !== t); anShowChart(root, video); }
  }, { once: true });
  if (AN.curId) { const m = AN.moments[0]; video.addEventListener("loadedmetadata", () => { video.currentTime = m.t; }, { once: true }); }
}


/* ---------- side-by-side compare against a reference clip ---------- */
const CMP_ANG = [["الركبة الشمالية", 23, 25, 27], ["الركبة اليمنى", 24, 26, 28],
  ["الكوع الشمال", 11, 13, 15], ["الكوع اليمين", 12, 14, 16],
  ["الورك الشمال", 11, 23, 25], ["الورك اليمين", 12, 24, 26],
  ["الكتف الشمال", 23, 11, 13], ["الكتف اليمين", 24, 12, 14]];
const cmpAngle = (a, b, c) => {
  const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
  const d = v1[0] * v2[0] + v1[1] * v2[1];
  const m1 = Math.hypot(v1[0], v1[1]), m2 = Math.hypot(v2[0], v2[1]);
  if (!m1 || !m2) return null;
  return Math.round(Math.acos(Math.max(-1, Math.min(1, d / (m1 * m2)))) * 180 / Math.PI);
};
const AN_CMPJ = [["الركبة الشمالية", 23, 25, 27], ["الركبة اليمنى", 24, 26, 28], ["الكوع الشمال", 11, 13, 15], ["الكوع اليمين", 12, 14, 16], ["الورك الشمال", 11, 23, 25], ["الورك اليمين", 12, 24, 26], ["الكتف الشمال", 23, 11, 13], ["الكتف اليمين", 24, 12, 14]];
/* The compact, versioned per-frame angle series (same shape the reference library stores): eight
   joints in a fixed order, frame times to 0.01s, angles to 0.1 degrees, null where a joint is not
   readable. Built when a clip is analysed so the compare panel and the chart read numbers, not
   pixels. */
function anSeriesV1(frames, fps) {
  const pf = frames || [];
  return {
    v: 1, fps: fps || 6,
    j: AN_CMPJ.map(x => x[0]),
    t: pf.map(f => +(+f.t).toFixed(2)),
    a: pf.map(f => AN_CMPJ.map(([n, ia, ib, ic]) => {
      const A = f.lms && f.lms[ia], B = f.lms && f.lms[ib], C = f.lms && f.lms[ic];
      if (!A || !B || !C) return null;
      const v1 = [A[0] - B[0], A[1] - B[1]], v2 = [C[0] - B[0], C[1] - B[1]];
      const d = v1[0] * v2[0] + v1[1] * v2[1], m1 = Math.hypot(v1[0], v1[1]), m2 = Math.hypot(v2[0], v2[1]);
      if (!m1 || !m2) return null;
      return Math.round(Math.acos(Math.max(-1, Math.min(1, d / (m1 * m2)))) * 1800 / Math.PI) / 10;
    }))
  };
}
let cmpModel = null;
async function cmpEnsure() {
  if (cmpModel) return cmpModel;
  if (!window.apInit) await anAutoScript();
  cmpModel = apInit("lite", null, "IMAGE");
  return cmpModel;
}
function cmpCss() {
  if (document.getElementById("cmpCss")) return;
  const st = document.createElement("style"); st.id = "cmpCss";
  st.textContent = `
.cmp-root{position:fixed;inset:0;z-index:2100;background:#0B1220;color:#F1F5F9;display:flex;flex-direction:column;direction:rtl;font-family:inherit;overscroll-behavior:contain}
.cmp-top{display:flex;align-items:center;gap:8px;padding:10px 12px}
.cmp-top b{flex:1;font-size:1rem}
.cmp-diff{font-weight:800;color:#FDBA74;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}
.cmp-pick{display:flex;gap:6px;padding:0 12px 6px;flex-wrap:wrap}
.cmp-pick select,.cmp-pick input[type=text]{flex:1;min-width:120px;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:8px 10px;font-family:inherit;font-size:.85rem}
.cmp-pick button{border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:8px 12px;font-weight:700;font-family:inherit;font-size:.85rem;cursor:pointer}
.cmp-grid{flex:1;min-height:0;display:flex;gap:8px;padding:0 12px;align-items:stretch}
.cmp-pane{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.cmp-lbl{font-size:.78rem;color:#94A3B8;font-weight:700}
.cmp-wrap{position:relative;width:100%;background:#000;border-radius:12px;overflow:hidden}
.cmp-wrap video{display:block;width:100%;height:100%;object-fit:contain}
.cmp-wrap canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.cmp-deg{font-size:.85rem;font-weight:800;color:#22C55E;font-variant-numeric:tabular-nums}
.cmp-foot{display:flex;gap:6px;align-items:center;padding:8px 12px calc(10px + env(safe-area-inset-bottom,0px));flex-wrap:wrap}
.cmp-foot select{border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:12px;padding:8px 10px;font-family:inherit;font-size:.85rem}
.cmp-foot span{font-size:.75rem;color:#94A3B8}
.cmp-hint{padding:0 12px 8px;font-size:.8rem;font-weight:700;line-height:1.6;color:#FCA5A5}
.cmp-hint:empty{display:none}
.cmp-hint b{color:#FDE68A}
.cmp-hint button{margin-inline-start:6px;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:10px;padding:4px 8px;font-family:inherit;font-size:.75rem;font-weight:700;cursor:pointer}
@media (max-width:560px){.cmp-grid{flex-direction:column}.cmp-pane{flex:none}.cmp-wrap{max-height:34vh}.cmp-pick{flex-direction:column;align-items:stretch}.cmp-pick select,.cmp-pick input[type=text],.cmp-pick button{width:100%}}`;
  document.head.appendChild(st);
}
function cmpSlug(v) { return String(v || "").trim().replace(/\s+/g, "-").slice(0, 40); }

async function openCompare(clientUrl, clientEx, checkinId, clientTrack) {
  cmpCss();
  if (document.getElementById("cmpRoot")) return;
  const root = document.createElement("div");
  root.className = "cmp-root"; root.id = "cmpRoot";
  root.innerHTML = `
    <div class="cmp-top"><button class="an-btn" data-c="close">✕</button><b>⚖️ مقارنة بمرجع</b><span class="cmp-diff" data-c="diff">—</span></div>
    <div class="cmp-pick">
      <select data-c="sel"><option value="">اختار مرجع محفوظ…</option></select>
      <input type="text" data-c="cex" list="cmpEx" placeholder="تمرين فيديو العميل" maxlength="40" translate="no">
      <datalist id="cmpEx"></datalist>
      <input type="text" data-c="name" placeholder="اسم التمرين للمرجع الجديد" maxlength="40">
      <button data-c="up">ارفع مرجع</button>
      <input type="file" data-c="inp" accept="video/*" style="display:none">
    </div>
    <div class="cmp-hint" data-c="hint"></div>
    <div class="cmp-grid">
      <div class="cmp-pane"><div class="cmp-lbl">العميل</div>
        <div class="cmp-wrap" data-c="cw"><video data-c="cv" playsinline preload="auto" controls></video><canvas data-c="cc"></canvas></div>
        <div class="cmp-deg" data-c="cd">—</div></div>
      <div class="cmp-pane"><div class="cmp-lbl">المرجع</div>
        <div class="cmp-wrap" data-c="rw"><video data-c="rv" playsinline preload="auto" controls></video><canvas data-c="rc"></canvas></div>
        <div class="cmp-deg" data-c="rd">—</div></div>
    </div>
    <div class="cmp-foot"><select data-c="joint">${CMP_ANG.map((a, i) => `<option value="${i}">${a[0]}</option>`).join("")}</select>
      <span data-c="matInfo"></span></div>`;
  document.body.appendChild(root);
  document.body.style.overflow = "hidden";

  const q = sel => root.querySelector(`[data-c="${sel}"]`);
  const cv = q("cv"), rv = q("rv"), cc = q("cc"), rc = q("rc");
  cv.src = clientUrl;
  if (clientUrl && !/^(blob:|data:)/.test(clientUrl)) { // signed URL would taint the canvas; swap in a blob when fetch allows
    fetch(clientUrl).then(r => (r.ok ? r.blob() : null)).then(b => { if (b) cv.src = URL.createObjectURL(b); }).catch(() => {});
  }
  const state = { cDeg: null, rDeg: null, joint: 0, clientEx: clientEx || "", refEx: "", clientTrack: clientTrack || null, refAnalysis: null };
  q("cex").value = state.clientEx;
  const close = () => { root.remove(); document.body.style.overflow = ""; };
  q("close").onclick = close;

  const fit = (wrap, video, canvas) => {
    if (video.videoWidth && video.videoHeight) wrap.style.aspectRatio = video.videoWidth + "/" + video.videoHeight;
    const r = wrap.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(2, Math.round(r.width * dpr));
    canvas.height = Math.max(2, Math.round(r.height * dpr));
  };
  [["cw", cv, cc], ["rw", rv, rc]].forEach(([w, v, c]) => {
    v.addEventListener("loadedmetadata", () => fit(q(w), v, c));
    window.addEventListener("resize", () => fit(q(w), v, c));
  });

  /* Rep boundaries for the compare panel. Both sides are read from the stored per-frame angle
     series (client: the track's series, reference: the series saved with the reference) and from
     the SAME joint, so the same footage lands on the same frame — a live count from one joint
     against a stored count from another joint would put the reference near the frame, never on it.
     The thresholds are the app's rep counter's own (both sides of a joint averaged, 3-frame
     smoothing, 35% / 65% of the range, 0.6 s minimum per rep, 25° minimum range), so the panel
     cannot contradict the count a client already sees. Nothing is rescanned. */
  const cmpSeriesReps = (ser, k) => {
    if (!ser || !ser.t || !ser.a || !ser.t.length) return null;
    const pair = [k - (k % 2), k - (k % 2) + 1];
    const raw = [];
    for (let i = 0; i < ser.t.length; i++) {
      const row = ser.a[i]; if (!row) continue;
      const a1 = row[pair[0]], a2 = row[pair[1]];
      const v = a1 != null && a2 != null ? (a1 + a2) / 2 : (a1 != null ? a1 : a2);
      if (v != null) raw.push({ t: ser.t[i], deg: v });
    }
    if (raw.length < 6) return null;
    const sm = raw.map((p, i) => {
      const w = raw.slice(Math.max(0, i - 1), Math.min(raw.length, i + 2));
      return { t: p.t, deg: w.reduce((x, y) => x + y.deg, 0) / w.length };
    });
    const vals = sm.map(p => p.deg);
    const mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rom = mx - mn;
    if (rom < 25) return { rom: Math.round(rom), reps: [] };
    const lo = mn + rom * 0.35, hi = mx - rom * 0.35;
    const reps = [];
    let state = null, start = null, minV = Infinity, minT = null;
    sm.forEach(p => {
      if (state == null) { state = p.deg >= hi ? "high" : p.deg <= lo ? "low" : null; if (state) { start = p.t; minV = p.deg; minT = p.t; } return; }
      if (state === "high" && p.deg <= lo) { state = "low"; minV = p.deg; minT = p.t; }
      else if (state === "low") {
        if (p.deg < minV) { minV = p.deg; minT = p.t; }
        if (p.deg >= hi) {
          if (minV >= 25 && p.t - start >= 0.6) reps.push({ start, bottom: minT, end: p.t });
          state = "high"; start = p.t; minV = p.deg; minT = p.t;
        }
      }
    });
    return { rom: Math.round(rom), reps };
  };
  const matchPhase = () => {
    const info = q("matInfo");
    const say = m => { if (info) info.textContent = m; };
    const tr = state.clientTrack;
    if (!tr || !((tr.seriesV1 && tr.seriesV1.t && tr.seriesV1.t.length) || (tr.frames && tr.frames.length))) return say("فيديو العميل ملوش تتبع محفوظ — اضغط «📈 تتبع» الأول، والمطابقة بتقرا من التتبع مش من الفيديو");
    const cSer = (tr.seriesV1 && tr.seriesV1.t && tr.seriesV1.t.length) ? tr.seriesV1 : anSeriesV1(tr.frames, tr.fps);
    const row = state.refRows && state.refRows[q("sel").value];
    if (!row) return say("اختار مرجع الأول");
    const rSer = row.analysis && row.analysis.series;
    if (!rSer || !rSer.t || !rSer.t.length) return say("المرجع مالوش سلسلة زوايا محفوظة — أعد تحليله من مكتبة المراجع");
    const k = state.joint;
    const name = (CMP_ANG[k] || ["المفصل"])[0];
    const cM = cmpSeriesReps(cSer, k), rM = cmpSeriesReps(rSer, k);
    if (!cM) return say("مفيش زوايا مقروءة للمفصل ده في فيديو العميل");
    if (!rM) return say("مفيش زوايا مقروءة للمفصل ده في المرجع");
    if (!cM.reps.length) return say(`المفصل ${name} مش متحرك في فيديو العميل (مداه ${cM.rom}°) — المطابقة بالمرحلة محتاجة مفصل بيتحرك`);
    if (!rM.reps.length) return say(`المفصل ${name} مش متحرك في المرجع (مداه ${rM.rom}°) — اختار مفصل تاني من تحت`);
    const t = q("cv").currentTime;
    const ci = cM.reps.findIndex(r => t >= r.start - 0.06 && t <= r.end + 0.06);
    if (ci < 0) return say(`المؤشر على ${t.toFixed(1)} ث، برّه التكرارات المقروءة (${cM.reps[0].start.toFixed(1)}–${cM.reps[cM.reps.length - 1].end.toFixed(1)} ث) — حط المؤشر جوّه تكرار`);
    const c = cM.reps[ci];
    const down = t <= c.bottom;
    const span = down ? c.bottom - c.start : c.end - c.bottom;
    const f = span > 0 ? Math.min(1, Math.max(0, (t - (down ? c.start : c.bottom)) / span)) : 0;
    const ri = Math.min(ci, rM.reps.length - 1);
    const r = rM.reps[ri];
    const rs = down ? r.bottom - r.start : r.end - r.bottom;
    const tRef = down ? r.start + f * rs : r.bottom + f * rs;
    const dur = q("rv").duration || 0;
    q("rv").currentTime = Math.max(0, Math.min(tRef, dur || tRef));
    const pct = Math.round(f * 100);
    let msg = `العميل: ${down ? "نزول" : "صعود"} ${pct}٪ من التكرار ${ci + 1} من ${cM.reps.length} · المرجع: التكرار ${ri + 1} ${down ? "نزول" : "صعود"} ${pct}٪ (${tRef.toFixed(1)} ث) · ${name}`;
    if (cM.reps.length !== rM.reps.length) msg += ` · عدد التكرارات مختلف (${cM.reps.length} مقابل ${rM.reps.length}) فالمطابقة على نفس رقم التكرار`;
    say(msg);
  };
  window.__anMatchPhase = matchPhase;
  const drawAngle = (ctx, canvas, lms, spec) => {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const [name, ia, ib, ic] = spec;
    const A = lms[ia], B = lms[ib], C = lms[ic];
    if (!A || !B || !C) return null;
    const deg = cmpAngle(A, B, C);
    ctx.save();
    ctx.strokeStyle = "#22C55E"; ctx.fillStyle = "#22C55E"; ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath(); ctx.moveTo(A.x * W, A.y * H); ctx.lineTo(B.x * W, B.y * H); ctx.lineTo(C.x * W, C.y * H); ctx.stroke();
    [A, B, C].forEach(p => { ctx.beginPath(); ctx.arc(p.x * W, p.y * H, Math.max(3, W * 0.008), 0, Math.PI * 2); ctx.fill(); });
    ctx.font = "800 " + Math.round(W * 0.045) + "px system-ui,sans-serif";
    ctx.fillStyle = "#FDE68A";
    ctx.fillText(deg + "°", B.x * W + W * 0.02, B.y * H - H * 0.02);
    ctx.restore();
    return deg;
  };

  const cmpNorm = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  /* A degree difference is only a measurement when both clips show the same movement. Comparing a
     squat reference against a lat pulldown still produces two plausible angles and a tidy number,
     and that number would be read as a comparison of form. It is never printed unless the two
     exercise names match: a different exercise says so and offers the matching reference, and a
     clip with no exercise recorded says the number is a reading of that frame, not a comparison. */
  const updateDiff = () => {
    const d = q("diff"), hint = q("hint");
    const c = cmpNorm(state.clientEx), r = cmpNorm(state.refEx);
    const same = !!c && !!r && c === r;
    if (!same) {
      d.textContent = r ? "مش مقارنة" : "—";
      d.style.color = "#F87171";
      if (!r) { hint.innerHTML = ""; return; }
      const match = c ? [...q("sel").options].find(o => cmpNorm(o.textContent) === c) : null;
      hint.innerHTML = c
        ? `المرجع <b>${anEsc(state.refEx)}</b> مش تمرين الفيديو (<b>${anEsc(state.clientEx)}</b>) — مفيش فرق درجات هنا.`
          + (match ? ` <button data-c="usematch">استخدم مرجع ${anEsc(match.textContent)}</button>` : " مفيش مرجع مسجل للتمرين ده — ارفعه من فوق.")
        : `فيديو العميل مالوش تمرين متسجل، والمرجع <b>${anEsc(state.refEx)}</b> حركة تانية. الرقم اللي تحت قراية زاوية على اللقطة، مش مقارنة. اكتب اسم التمرين فوق عشان المقارنة تشتغل.`;
      const ub = hint.querySelector("[data-c=usematch]");
      if (ub) ub.onclick = () => { q("sel").value = match.value; state.refEx = match.textContent; showRef(match.value); updateDiff(); };
      return;
    }
    hint.innerHTML = "";
    if (state.cDeg == null || state.rDeg == null) { d.textContent = "—"; d.style.color = "#FDBA74"; return; }
    const diff = state.cDeg - state.rDeg;
    d.textContent = `الفرق ${diff > 0 ? "+" : ""}${diff}°`;
    d.style.color = Math.abs(diff) <= 5 ? "#22C55E" : Math.abs(diff) <= 12 ? "#FACC15" : "#F87171";
  };

  const detect = async (video, canvas, degEl, which) => {
    try {
      degEl.textContent = cmpModel ? "…" : "بيحمّل الموديل…";
      await cmpEnsure();
      const det = await apDetect(video);
      if (!det || !det.landmarks) { degEl.textContent = "مفيش جسم واضح في اللقطة دي"; state[which] = null; updateDiff(); return; }
      const spec = CMP_ANG[state.joint];
      fit(canvas.parentElement, video, canvas);
      const deg = drawAngle(canvas.getContext("2d"), canvas, det.landmarks, spec);
      state[which] = deg;
      degEl.textContent = deg == null ? "الزاوية مش باينة" : deg + "° · " + spec[0];
      updateDiff();
    } catch (e) { degEl.textContent = "تعذر التحليل"; state[which] = null; updateDiff(); }
  };

  cv.addEventListener("seeked", () => detect(cv, cc, q("cd"), "cDeg"));
  cv.addEventListener("pause", () => detect(cv, cc, q("cd"), "cDeg"));
  rv.addEventListener("seeked", () => detect(rv, rc, q("rd"), "rDeg"));
  rv.addEventListener("pause", () => detect(rv, rc, q("rd"), "rDeg"));
  /* A viewport change (phone, rotate, panel resize) leaves both canvases at their old pixel size,
     so the drawn angle sits off the video until the next seek. Re-fit and re-read on resize. */
  let rzT = null;
  window.addEventListener("resize", () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      [[q("cw"), cv, cc], [q("rw"), rv, rc]].forEach(([w, v, c]) => { if (v.videoWidth) fit(w, v, c); });
      if (state.cDeg != null) detect(cv, cc, q("cd"), "cDeg");
      if (state.rDeg != null) detect(rv, rc, q("rd"), "rDeg");
    }, 250);
  });
  q("joint").onchange = e => { state.joint = +e.target.value; state.cDeg = state.rDeg = null; cc.getContext("2d").clearRect(0, 0, cc.width, cc.height); rc.getContext("2d").clearRect(0, 0, rc.width, rc.height); q("cd").textContent = q("rd").textContent = "—"; updateDiff(); };

  const pickMatch = () => {
    const c = cmpNorm(state.clientEx);
    if (!c) return false;
    const o = [...q("sel").options].find(x => cmpNorm(x.textContent) === c);
    if (!o) return false;
    q("sel").value = o.value; state.refEx = o.textContent;
    showRef(o.value); updateDiff();
    return true;
  };
  const loadRefs = async () => {
    const { data } = await sb.from("form_references").select("exercise,video_path,analysis").order("exercise");
    state.refRows = {}; (data || []).forEach(r => { state.refRows[r.video_path] = r; });
    const sel = q("sel");
    sel.innerHTML = `<option value="">اختار مرجع محفوظ…</option>` + (data || []).map(r => `<option value="${anEsc(r.video_path)}">${anEsc(r.exercise)}</option>`).join("");
    const dl = document.getElementById("cmpEx");
    if (dl) dl.innerHTML = (data || []).map(r => `<option value="${anEsc(r.exercise)}"></option>`).join("");
    if (state.clientEx && pickMatch()) { /* the clip is tagged: start on its own reference */ }
    return data || [];
  };
  /* The reference side needs the same treatment as the client clip: a Supabase signed URL comes
     back without a CORS header, the video taints the canvas, and the pose model refuses every
     frame — the reference angle then silently reads "تعذر التحليل" and the whole comparison is
     one-sided. Pull the bytes through the SDK (CORS-enabled) and play them from a blob URL. */
  let refObj = null;
  const showRef = async path => {
    if (refObj) { try { URL.revokeObjectURL(refObj); } catch (e) {} refObj = null; }
    if (!path) { rv.removeAttribute("src"); rv.load(); q("rd").textContent = "—"; state.rDeg = null; updateDiff(); return; }
    q("rd").textContent = "…"; state.rDeg = null; updateDiff();
    try {
      const dl = await sb.storage.from("posing").download(path);
      if (dl && dl.data) { refObj = URL.createObjectURL(dl.data); rv.src = refObj; return; }
    } catch (e) { console.warn("compare: blob download failed, using signed url", e); }
    const { data } = await sb.storage.from("posing").createSignedUrl(path, 3600);
    if (data && data.signedUrl) rv.src = data.signedUrl;
    else q("rd").textContent = "تعذر تحميل المرجع";
  };
  q("sel").onchange = e => {
    const o = e.target.selectedOptions[0];
    state.refEx = o && o.value ? o.textContent : "";
    showRef(e.target.value);
    updateDiff();
  };
  q("cex").oninput = e => { state.clientEx = e.target.value; updateDiff(); };
  /* The tag is what lets the panel know whether the two clips show the same movement, so it is
     saved on the clip itself (posing_checkins.exercise, nullable) instead of being retyped every
     time. Saved only when the coach actually changes it and the clip exists. */
  q("cex").onchange = async e => {
    const v = e.target.value.trim();
    state.clientEx = v; updateDiff();
    if (!checkinId) return;
    const { error } = await sb.from("posing_checkins").update({ exercise: v || null }).eq("id", checkinId);
    if (error) toast("تعذر حفظ التمرين");
    else toast(v ? "✓ التمرين اتحفظ على الفيديو" : "✓ اتشال التمرين من الفيديو");
  };
  q("up").onclick = () => q("inp").click();
  q("inp").onchange = async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = "";
    if (!f) return;
    const name = q("name").value.trim();
    if (!name) return toast("اكتب اسم التمرين الأول");
    if (f.size > 50 * 1024 * 1024) return toast("المرجع أكبر من 50 ميجا");
    const ext = (f.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
    const ct = f.type || "video/mp4";
    const path = `ref/${cmpSlug(name)}-${Date.now().toString(36)}.${ext}`;
    toast("⏳ بيرفع المرجع…");
    const { error: ue } = await sb.storage.from("posing").upload(path, f, { contentType: ct, upsert: false });
    if (ue) return toast("تعذر رفع المرجع");
    const { error: ie } = await sb.from("form_references").upsert({ exercise: name, video_path: path, updated_at: new Date().toISOString() }, { onConflict: "exercise" });
    if (ie) { await sb.storage.from("posing").remove([path]); return toast("تعذر حفظ المرجع"); }
    toast("✓ المرجع اتحفظ");
    await loadRefs(); q("sel").value = path; showRef(path);
  };
  loadRefs();
}

/* test hook (harmless in production) */
window.__anDebug = () => AN;
