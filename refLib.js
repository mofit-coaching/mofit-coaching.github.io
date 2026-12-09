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
async function refAnalyse(video, onProgress) {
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
  series.forEach(s => {
    const v = s.pts.map(p => p.deg).sort((a, b) => a - b);
    const lo = v[Math.floor(v.length * 0.1)], hi = v[Math.floor(v.length * 0.9)], span = hi - lo;
    if (!work || span > work.span) work = { ...s, lo, hi, span };
  });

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

  return {
    ok: true, v: 1, duration: +(Number(video.duration) || 0).toFixed(2), fps: tr.fps || 6,
    samples: frames.length, expected,
    working: { name: work.name, joint: work.ib }, span, lo, hi,
    reps: reps.map((r, i) => ({ n: i + 1, start: r.start, bottom: r.bottom, end: r.end, deg: r.deg, top: r.top, vis: r.vis })),
    repCount: reps.length, tempo, descent, ascent,
    anglesAtBottom, warnings
  };
}

function refCss() {
  if (document.getElementById("refCss")) return;
  const st = document.createElement("style"); st.id = "refCss";
  st.textContent = `
.ref-root{position:fixed;inset:0;z-index:2200;background:#0B1220;color:#F1F5F9;display:flex;flex-direction:column;direction:rtl;font-family:inherit}
.ref-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #1E293B}
.ref-top b{flex:1;font-size:1rem}
.ref-body{flex:1;min-height:0;overflow:auto;padding:10px 12px calc(16px + env(safe-area-inset-bottom,0px))}
.ref-card{background:#111C31;border:1px solid #1E293B;border-radius:14px;padding:10px 12px;margin-bottom:10px}
.ref-card h3{margin:0 0 4px;font-size:.95rem;color:#F8FAFC}
.ref-card .meta{font-size:.78rem;color:#94A3B8;line-height:1.7}
.ref-card .meta b{color:#FDBA74}
.ref-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.ref-btn{border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:11px;padding:7px 11px;font-weight:700;font-size:.8rem;font-family:inherit;cursor:pointer}
.ref-btn.pri{background:#F97316;border-color:#F97316;color:#0B1220}
.ref-btn.dan{color:#FCA5A5;border-color:#7F1D1D}
.ref-in{flex:1;min-width:130px;border:1px solid #2B3750;background:#162036;color:#F1F5F9;border-radius:11px;padding:8px 10px;font-family:inherit;font-size:.85rem}
.ref-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px;margin:8px 0}
.ref-stat{background:#0F172A;border:1px solid #1E293B;border-radius:12px;padding:8px}
.ref-stat i{display:block;font-size:.68rem;color:#94A3B8;font-style:normal}
.ref-stat b{font-size:1.05rem;color:#22C55E;font-variant-numeric:tabular-nums}
.ref-tbl{width:100%;border-collapse:collapse;font-size:.76rem}
.ref-tbl th,.ref-tbl td{border-bottom:1px solid #1E293B;padding:5px 4px;text-align:right}
.ref-tbl th{color:#94A3B8;font-weight:700}
.ref-warn{font-size:.75rem;color:#FCD34D;line-height:1.7;margin:6px 0 0}
.ref-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.ref-chip{background:#0F172A;border:1px solid #1E293B;border-radius:999px;padding:4px 9px;font-size:.74rem;color:#CBD5E1}
.ref-chip b{color:#FDBA74}
.ref-vid{width:100%;border-radius:12px;background:#000;display:block;margin-bottom:8px}
.ref-bar{height:6px;background:#1E293B;border-radius:99px;overflow:hidden;margin-top:8px}
.ref-bar i{display:block;height:100%;background:#F97316;width:0%}`;
  document.head.appendChild(st);
}
const refEsc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function refAnalysisHtml(a) {
  if (!a || !a.ok) return `<p class="ref-warn">${refEsc((a && a.reason) || "مفيش تحليل محفوظ للفيديو ده")}</p>`;
  const reps = a.reps || [];
  return `
    <div class="ref-stats">
      <div class="ref-stat"><i>التكرارات</i><b>${a.repCount}</b></div>
      <div class="ref-stat"><i>الزمن للتكرار</i><b>${a.tempo != null ? a.tempo + "ث" : "—"}</b></div>
      <div class="ref-stat"><i>مدى الحركة</i><b>${a.span}°</b></div>
      <div class="ref-stat"><i>أقل زاوية</i><b>${a.lo}°</b></div>
      <div class="ref-stat"><i>أعلى زاوية</i><b>${a.hi}°</b></div>
    </div>
    <div class="meta">المفصل اللي بيتحرك في التمرين ده: <b>${refEsc(a.working.name)}</b> · النزول ${a.descent != null ? a.descent + "ث" : "—"} · الطلوع ${a.ascent != null ? a.ascent + "ث" : "—"}</div>
    ${reps.length ? `<table class="ref-tbl"><thead><tr><th>#</th><th>يبدأ</th><th>القاع</th><th>المدة</th><th>الزاوية عند القاع</th></tr></thead><tbody>
      ${reps.map(r => `<tr><td>${r.n}</td><td>${r.start}ث</td><td>${r.bottom}ث</td><td>${(r.end - r.start).toFixed(1)}ث</td><td>${r.deg}°</td></tr>`).join("")}
    </tbody></table>` : `<p class="ref-warn">مفيش تكرار كامل اتقرأ في الفيديو ده — يمكن اللقطة مش فيها الحركة كاملة.</p>`}
    ${a.anglesAtBottom && a.anglesAtBottom.length ? `<div class="ref-chips">${a.anglesAtBottom.map(x => `<span class="ref-chip">${refEsc(x.name)} <b>${x.deg}°</b></span>`).join("")}</div>` : ""}
    ${(a.warnings || []).length ? `<p class="ref-warn">${a.warnings.map(refEsc).join("<br>")}</p>` : ""}
    <p class="ref-warn" style="color:#64748B">الأرقام دي من تتبع الجسم على الفيديو نفسه (${a.samples} لقطة من ${a.expected} على ${a.fps} لقطة/ثانية). الزوايا بتتحسب على المستوى اللي قدام الكاميرا: لو التصوير من زاوية مختلفة عن المرجع، الفرق بيتأثر بزاوية التصوير.</p>`;
}

async function refList() {
  const { data, error } = await sb.from("form_references").select("*").order("exercise");
  if (error) return [];
  return data || [];
}
async function refSigned(path) {
  const { data } = await sb.storage.from("posing").createSignedUrl(path, 3600);
  return data && data.signedUrl;
}

async function openRefLib() {
  refCss();
  if (document.getElementById("refRoot")) return;
  const root = document.createElement("div");
  root.className = "ref-root"; root.id = "refRoot";
  root.innerHTML = `<div class="ref-top"><button class="ref-btn" data-r="close">✕</button><b>📚 مكتبة المرجع</b></div><div class="ref-body" data-r="body"></div>`;
  document.body.appendChild(root);
  document.body.style.overflow = "hidden";
  const body = root.querySelector('[data-r="body"]');
  root.querySelector('[data-r="close"]').onclick = () => { root.remove(); document.body.style.overflow = ""; };

  const renderList = async () => {
    body.innerHTML = `<div class="ref-card"><h3>➕ ضيف مرجع لتمرين</h3>
        <div class="meta">فيديو واحد لكل تمرين، بيتحلل مرة واحدة ويتفضل محفوظ وبيتستخدم مع كل عميل.</div>
        <div class="ref-row"><input class="ref-in" data-r="name" placeholder="اسم التمرين (مثلاً: سكوات)" maxlength="40">
          <button class="ref-btn pri" data-r="pick">اختار فيديو وحلّله</button></div>
        <input type="file" accept="video/*" data-r="inp" style="display:none">
        <div class="ref-bar" data-r="bar" style="display:none"><i></i></div></div>
      <div data-r="list"><p class="meta">⏳ جاري التحميل…</p></div>`;
    const rows = await refList();
    const list = body.querySelector('[data-r="list"]');
    if (!rows.length) { list.innerHTML = `<div class="ref-card"><div class="meta">لسه مفيش مراجع. ضيف أول واحد من فوق.</div></div>`; }
    else list.innerHTML = rows.map(r => {
      const a = r.analysis || {};
      const bits = [];
      if (r.reps != null) bits.push(`<b>${r.reps}</b> تكرار`);
      if (a.tempo != null) bits.push(`<b>${a.tempo}ث</b> للتكرار`);
      if (a.span != null) bits.push(`مدى <b>${a.span}°</b>`);
      if (a.working) bits.push(`المفصل <b>${refEsc(a.working.name)}</b>`);
      if (r.duration) bits.push(`${r.duration}ث`);
      return `<div class="ref-card"><h3>${refEsc(r.exercise)}</h3><div class="meta">${bits.join(" · ") || "من غير تحليل"}</div>
        <div class="ref-row"><button class="ref-btn pri" data-open="${refEsc(r.video_path)}" data-ex="${refEsc(r.exercise)}">▶ اعرض التحليل</button>
        <button class="ref-btn dan" data-del="${refEsc(r.exercise)}" data-path="${refEsc(r.video_path)}">🗑</button></div></div>`;
    }).join("");

    list.querySelectorAll("[data-open]").forEach(b => b.onclick = () => renderDetail(b.dataset.open, b.dataset.ex));
    list.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("تشيل مرجع «" + b.dataset.del + "»؟")) return;
      await sb.from("form_references").delete().eq("exercise", b.dataset.del);
      if (b.dataset.path) await sb.storage.from("posing").remove([b.dataset.path]);
      toast("✓ اتمسح"); renderList();
    });

    const inp = body.querySelector('[data-r="inp"]');
    body.querySelector('[data-r="pick"]').onclick = () => {
      if (!body.querySelector('[data-r="name"]').value.trim()) return toast("اكتب اسم التمرين الأول");
      inp.click();
    };
    inp.onchange = async ev => {
      const f = ev.target.files && ev.target.files[0]; ev.target.value = "";
      if (!f) return;
      const name = body.querySelector('[data-r="name"]').value.trim();
      if (f.size > 60 * 1024 * 1024) return toast("المرجع أكبر من ٦٠ ميجا");
      const bar = body.querySelector('[data-r="bar"]'); bar.style.display = ""; bar.querySelector("i").style.width = "4%";
      const v = document.createElement("video");
      v.src = URL.createObjectURL(f); v.muted = true; v.playsInline = true; v.preload = "auto";
      v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
      document.body.appendChild(v);
      try {
        await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error("video")); setTimeout(ok, 8000); });
        if (!v.duration) throw new Error("duration");
        toast("⏳ بيحلل المرجع… سيبه دقيقة");
        const a = await refAnalyse(v, p => { bar.querySelector("i").style.width = Math.round(10 + p * 80) + "%"; });
        if (!a.ok) { toast("⚠️ " + a.reason); return; }
        const ext = (f.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
        const path = `ref/${encodeURIComponent(name).replace(/%/g, "").slice(0, 30)}-${Date.now().toString(36)}.${ext}`;
        bar.querySelector("i").style.width = "94%";
        const { error: ue } = await sb.storage.from("posing").upload(path, f, { contentType: f.type || "video/mp4", upsert: false });
        if (ue) { toast("تعذر رفع المرجع"); return; }
        const { error: ie } = await sb.from("form_references").upsert({ exercise: name, video_path: path, label: name, duration: a.duration, reps: a.repCount, analysis: a, updated_at: new Date().toISOString() }, { onConflict: "exercise" });
        if (ie) { await sb.storage.from("posing").remove([path]); toast("تعذر حفظ المرجع"); return; }
        toast("✓ اتحفظ — " + a.repCount + " تكرار اتقروا");
        renderList();
      } catch (e) {
        toast("تعذر تحليل الفيديو ده");
      } finally {
        try { URL.revokeObjectURL(v.src); } catch (_) {}
        v.remove();
      }
    };
  };

  const renderDetail = async (path, exercise) => {
    const rows = await refList();
    const row = rows.find(r => r.exercise === exercise) || { exercise, analysis: null };
    const url = await refSigned(path);
    body.innerHTML = `<div class="ref-card"><h3>${refEsc(exercise)}</h3>
        ${url ? `<video class="ref-vid" src="${refEsc(url)}" controls playsinline preload="metadata"></video>` : `<p class="ref-warn">الفيديو مش متاح</p>`}
        ${refAnalysisHtml(row.analysis)}</div>
      <div class="ref-row"><button class="ref-btn" data-r="back">↩ رجوع للمكتبة</button></div>`;
    body.querySelector('[data-r="back"]').onclick = renderList;
  };

  renderList();
}
window.openRefLib = openRefLib;
window.refAnalyse = refAnalyse;
