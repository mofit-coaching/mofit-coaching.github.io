/* ======================================================================
   MOFIT — الكارديو والكارب (أدوات الكوتش + كارت العميل)
   1) حاسبة شدة الكارديو: أقصى نبض تقديري 208 − (0.7 × السن)، ومدى
      مرجعي للشدة كنسبة منه (61-66% لو الدهون فوق 35%، و57-64% لو تحت)
      من مراجعة منهجية لشدة أكسدة الدهون في السمنة. المدى ده نقطة بداية
      مرجعية، مش منطقة شخصية محسوبة، ومش معناه إن الكارديو هو اللي بينزل
      الدهون.
   2) البروتوكولات: كل مود صف مستقل (مود ١، ٢، ٣…) في
      profiles.cardio_plan.protocols، وكل صف ليه حالة: مسودة أو منشور.
      العميل مش بيشوف غير اللي الكوتش نشره بنفسه.
   3) كارت العميل: البروتوكولات المنشورة بتظهر في آخر قسم التمرين، وكل
      واحد ليه زرار «خلصته» بيسجّل client_events (kind=cardio) بالتاريخ
      والدقايق.
   4) حاسبة الكارب: مدى بداية بجم/كجم حسب الحمل التدريبي اليومي، مع
      البروتين والدهون جنبه، وفحص تعارض بين المدى والسعرات على الشاشة.

   كل الأرقام تقديرات مبنية على مراجع منشورة، مش قياس شخصي، والشاشة
   بتقول كده. مفيش أي وعد طبي أو نتيجة مضمونة في أي نص هنا.
   ====================================================================== */
(function () {
  if (window.mofitCardio) return;
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { if (v === "" || v == null) return null; const x = +v; return isFinite(x) ? x : null; };
  const fmt = (v, d = 0) => (v == null || v === "" || isNaN(v)) ? "—" : (+v).toLocaleString("en-US", { maximumFractionDigits: d });
  const isoToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const isoAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const uid = () => "cp" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  const say = m => (typeof toast === "function" ? toast(m) : null);

  /* ---------- الأنواع: مود جديد = صف جديد هنا ---------- */
  const MODES = [
    ["walk", "مشي", "🚶", "مشي عادي، أسهل حاجة على المفاصل"],
    ["incline", "مشي بميل", "⛰", "مشي على المشاية بميل، نفس الشدة بمجهود أقل"],
    ["run", "جري", "🏃", "جري مستمر"],
    ["interval", "فترات", "⚡", "سريع وهادي بالتبادل، بعد إحماء ٥ دقايق"]
  ];
  const modeRow = k => MODES.find(m => m[0] === k) || MODES[0];
  const modeLabel = k => modeRow(k)[1];
  const modeIcon = k => modeRow(k)[2];
  const CUE = "مؤشر بديل للشدة لو النبض مش مريح: يقدر يتكلم بجمل قصيرة متقطعة، أو مجهود 5-6 من 10";

  /* ---------- الحساب ---------- */
  function hrMax(age) { return 208 - 0.7 * (+age || 0); }
  function zoneBand(bf) { return (bf != null && +bf > 35) ? [0.61, 0.66] : [0.57, 0.64]; }
  function zoneBpm(age, bf) {
    const m = hrMax(age), b = zoneBand(bf);
    return { max: Math.round(m), lo: Math.round(m * b[0]), hi: Math.round(m * b[1]),
      pct: Math.round(b[0] * 100) + "-" + Math.round(b[1] * 100) + "%", band: b };
  }

  /* ---------- قراءة الاستمارة ---------- */
  const ST = { intake: null, forId: null, marks: [], marksFor: null, flags: [] };
  const digits = s => String(s || "").replace(/\D/g, "");
  const last9 = s => digits(s).slice(-9);

  async function loadIntake(p) {
    if (!p || typeof sb === "undefined") return null;
    if (ST.forId === p.id) return ST.intake;
    ST.forId = p.id; ST.intake = null;
    try {
      const { data } = await sb.from("intake_submissions")
        .select("full_name,phone,email,age,sex,weight_kg,goal,level,days_per_week,minutes_per_day,conditions,health_notes,injuries,pain_areas,chest_pain,dizzy,doctor_clearance,created_at")
        .order("created_at", { ascending: false }).limit(40);
      const list = data || [];
      ST.intake = list.find(r => (r.phone && last9(p.phone) && last9(r.phone) === last9(p.phone)) ||
        (r.email && p.email && String(r.email).toLowerCase() === String(p.email).toLowerCase())) || null;
    } catch (e) { ST.intake = null; }
    return ST.intake;
  }

  /* كل علامة هنا بتتعرض للكوتش يراجعها، ومحدش بيعتبرها تصريح طبي */
  function flagsOf(inx) {
    const F = [];
    if (!inx) return F;
    const pain = String(inx.pain_areas || "") + " " + String(inx.injuries || "");
    if (pain.trim() && !/^\s*مفيش/.test(pain)) F.push("joint");
    const med = String(inx.conditions || "") + " " + String(inx.health_notes || "") +
      ((inx.chest_pain === "أيوه") ? " ألم صدر" : "") + ((inx.dizzy === "أيوه") ? " دوخة" : "") +
      ((inx.doctor_clearance === "أيوه") ? " منع رياضة" : "");
    if (/قلب|ضغط|ألم صدر|منع رياضة|سكر|ربو|دوخة/.test(med)) F.push("medical");
    return F;
  }

  /* ---------- خطة مقترحة (مسودة، مش منشورة) ---------- */
  function suggest(i) {
    const z = zoneBpm(i.age, i.bf);
    const joint = (i.flags || []).indexOf("joint") >= 0;
    const med = (i.flags || []).indexOf("medical") >= 0;
    const known = i.known !== false;
    const fat = (i.bf != null && +i.bf > 35);
    const mode = (joint || med) ? "walk" : (fat ? "incline" : "run");
    const minutes = (joint || med || fat) ? 30 : 40;
    const sessions = (joint || med) ? 3 : 4;
    const why = [];
    why.push("أقصى نبض تقديري = 208 − (0.7 × " + fmt(i.age) + ") = " + z.max + " نبضة");
    why.push("مدى الشدة المرجعي = " + z.pct + " من أقصى النبض التقديري = " + z.lo + "-" + z.hi + " نبضة. ده مرجع للبداية من مراجعة علمية، مش منطقة شخصية محسوبة");
    if (med) why.push("في حالة صحية مسجلة في الاستمارة: راجعها واطلب موافقة الدكتور قبل أي مجهود، والاقتراح هنا مشي فقط");
    else if (joint) why.push("في إصابة أو وجع مسجل: مشي بدون ميل وجري لحد ما الوجع يهدى");
    else if (!known) why.push("الاستمارة مش موجودة، فالإصابات والحالات الصحية غير معروفة. ده مش معناه إن العميل سليم، راجعها قبل النشر");
    else if (fat) why.push("الدهون فوق 35%: مشي بميل أسهل على المفاصل من الجري بنفس الشدة");
    else why.push("مفيش إصابة أو حالة صحية مسجلة في الاستمارة، وده مش تأكيد إن مفيش: راجعها بنفسك");
    why.push("جرعة البداية: " + sessions + " مرات × " + minutes + " دقيقة = " + (sessions * minutes) + " دقيقة في الأسبوع، ومعاهم خطوات يومية");
    why.push(CUE);
    return { z, mode, minutes, sessions, why, joint, med, fat, known };
  }

  /* ---------- بروتوكولات العميل ---------- */
  function protocolsOf(p) {
    const cp = (p && p.cardio_plan) || {};
    if (Array.isArray(cp.protocols) && cp.protocols.length) {
      return cp.protocols.map((x, i) => ({
        id: x.id || ("cp" + i), name: x.name || ("مود " + (i + 1)),
        mode: x.mode || "walk", minutes: +x.minutes || 30, sessions: +x.sessions || 3,
        hr_low: x.hr_low != null ? +x.hr_low : null, hr_high: x.hr_high != null ? +x.hr_high : null,
        note: x.note || "", added_at: x.added_at || null,
        published: x.published === true
      }));
    }
    /* الشكل القديم (نوع واحد) كان ظاهر للعميل أصلاً، فبيتقرا كمنشور */
    if (cp.type) return [{
      id: "legacy", name: cp.type, mode: "walk", minutes: +cp.minutes || 30,
      sessions: +cp.sessions || 3, hr_low: null, hr_high: null, note: cp.notes || "", published: true
    }];
    return [];
  }
  const publishedOf = p => protocolsOf(p).filter(x => x.published);

  async function savePlan(p, protocols, calc, steps) {
    const first = protocols.filter(x => x.published)[0] || protocols[0] || null;
    const plan = protocols.length ? {
      v: 2, protocols: protocols, calc: calc || null, updated_at: new Date().toISOString(),
      /* نسخة مسطّحة عشان كارت الرئيسية القديم يفضل شغال */
      type: first ? modeLabel(first.mode) : null, intensity: "low",
      sessions: first ? first.sessions : 0, minutes: first ? first.minutes : 0,
      notes: first ? (first.note || null) : null
    } : null;
    const upd = { cardio_plan: plan };
    if (steps !== undefined) upd.steps_goal = steps;
    const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
    if (error) { say(error.message); return false; }
    if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
    return true;
  }

  /* ======================================================================
     كوتش
     ====================================================================== */
  function coachHTML(p) {
    return `<div class="card cpx" id="cpxCard">
      <div class="card-h"><div class="ic acc">🏃</div><h2>حاسبة شدة الكارديو<small>بتقرا من بيانات العميل واستمارته، وانت اللي بتقرر وتنشر</small></h2></div>
      <div class="grid3">
        <label class="f">السن<input id="cxAge" inputmode="numeric" value="${esc(p.age ?? "")}"></label>
        <label class="f">النوع<select id="cxSex"><option value=""></option>${["ذكر", "أنثى"].map(s => `<option ${p.sex === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <label class="f">الوزن (كجم)<input id="cxW" inputmode="decimal" value="${esc(p.start_weight ?? "")}"></label>
        <label class="f">دهون الجسم %<input id="cxBF" inputmode="decimal" value="${esc(p.body_fat_pct ?? "")}" placeholder="لو متسجلة"></label>
        <label class="f">أيام التمرين/أسبوع<input id="cxDays" inputmode="numeric" value="${esc(p.training_days ?? "")}"></label>
        <label class="f">دقايق التمرين<input id="cxLen" inputmode="numeric" value="" placeholder="60"></label>
        <label class="f">👣 هدف الخطوات اليومي<input id="cxSteps" inputmode="numeric" step="500" value="${esc(p.steps_goal ?? "")}" placeholder="مثلاً 8000"></label>
      </div>
      <div class="cpx-flags" id="cxFlags"></div>
      <div id="cxOut"></div>
      <div class="row" style="margin-top:10px">
        <button class="btn primary grow" id="cxMake">➕ اعمل مسودة مود</button>
        <button class="btn grow" id="cxInt">⚡ ضيف فترات (اختياري)</button>
      </div>
      <p class="hint" style="margin:8px 0 0">الأرقام دي نقطة بداية من مرجع علمي، مش قياس شخصي. المسودة مش بتوصل للعميل غير لما تنشرها بنفسك.</p>
    </div>
    <div class="card cpx" id="cpxList"></div>
    <div class="card" id="cpxMarks"></div>
    <div class="card cpx" id="cpxCarb"></div>`;
  }

  function readInputs(p) {
    const v = id => { const el = $("#" + id); return el ? el.value : ""; };
    return {
      age: num(v("cxAge")), sex: v("cxSex") || null, weight: num(v("cxW")), bf: num(v("cxBF")),
      days: num(v("cxDays")), len: num(v("cxLen")), steps: num(v("cxSteps")),
      flags: (ST.flags || []), known: !!ST.intake
    };
  }

  function renderOut(p) {
    const i = readInputs(p), out = $("#cxOut");
    if (!out) return;
    if (!i.age) { out.innerHTML = `<p class="hint" style="margin:10px 0 0">اكتب السن الأول عشان الحساب يطلع.</p>`; return; }
    const s = suggest(i);
    out.innerHTML = `<div class="cpx-out">
      <div class="cpx-n"><b class="num">${s.z.max}</b><small>أقصى نبض تقديري</small></div>
      <div class="cpx-n acc"><b class="num">${s.z.lo}-${s.z.hi}</b><small>مدى مرجعي (${s.z.pct})</small></div>
      <div class="cpx-n"><b>${modeIcon(s.mode)} ${modeLabel(s.mode)}</b><small>اقتراح المود</small></div>
      <div class="cpx-n"><b class="num">${s.sessions} × ${s.minutes}</b><small>مرات × دقيقة</small></div>
      <div class="cpx-n"><b class="num">${s.sessions * s.minutes}</b><small>دقيقة/الأسبوع</small></div>
    </div>
    <ul class="cpx-why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>`;
  }

  function renderFlags(p) {
    const host = $("#cxFlags");
    if (!host) return;
    const inx = ST.intake;
    const F = ST.flags || [];
    if (!inx) {
      host.innerHTML = `<div class="cpx-chips">
        <span class="pill cpx-bad">⚠ الاستمارة مش موجودة: الإصابات والحالات الصحية غير معروفة</span>
        <span class="cpx-muted">ده مش معناه إن العميل سليم. اسأله قبل ما تنشر أي بروتوكول.</span></div>`;
      return;
    }
    const chips = [];
    if (inx.pain_areas && !/^مفيش/.test(String(inx.pain_areas))) chips.push("وجع: " + inx.pain_areas);
    if (inx.injuries && !/^مفيش/.test(String(inx.injuries))) chips.push("إصابات: " + String(inx.injuries).slice(0, 60));
    if (inx.conditions && !/^مفيش/.test(String(inx.conditions))) chips.push("حالات صحية: " + inx.conditions);
    if (inx.chest_pain === "أيوه") chips.push("ألم صدر");
    if (inx.doctor_clearance === "أيوه") chips.push("دكتور منع الرياضة");
    host.innerHTML = `<div class="cpx-chips">
      ${chips.length ? chips.map(c => `<span class="pill acc-soft">${esc(c)}</span>`).join("") : `<span class="cpx-muted">الاستمارة مفيهاش إصابة أو حالة صحية مكتوبة. راجعها بنفسك، المكتوب مش تصريح طبي.</span>`}
      ${F.indexOf("medical") >= 0 ? `<span class="pill cpx-bad">⚠ محتاج موافقة الدكتور قبل أي مجهود</span>` : ""}
    </div>`;
  }

  function listHTML(p) {
    const pr = protocolsOf(p);
    const rows = pr.length ? pr.map((x, i) => `<div class="cpx-edit" data-i="${i}">
      <div class="between" style="margin-bottom:8px"><b>${modeIcon(x.mode)} مود ${i + 1}</b>
        <span class="row" style="gap:6px">
          ${x.published ? `<span class="pill good">ظاهر للعميل</span>` : `<span class="pill">مسودة · مش ظاهر</span>`}
          <button class="btn sm ${x.published ? "" : "primary"}" data-pub="${i}">${x.published ? "إخفاء" : "انشر للعميل"}</button>
          <button class="btn sm danger" data-del="${i}">حذف</button>
        </span></div>
      <div class="grid2">
        <label class="f">الاسم<input data-k="name" value="${esc(x.name)}"></label>
        <label class="f">النوع<select data-k="mode">${MODES.map(m => `<option value="${m[0]}" ${x.mode === m[0] ? "selected" : ""}>${m[1]}</option>`).join("")}</select></label>
        <label class="f">دقايق كل مرة<input data-k="minutes" inputmode="numeric" value="${esc(x.minutes)}"></label>
        <label class="f">مرات في الأسبوع<input data-k="sessions" inputmode="numeric" value="${esc(x.sessions)}"></label>
        <label class="f">أقل نبض<input data-k="hr_low" inputmode="numeric" value="${esc(x.hr_low ?? "")}"></label>
        <label class="f">أعلى نبض<input data-k="hr_high" inputmode="numeric" value="${esc(x.hr_high ?? "")}"></label>
      </div>
      <label class="f">ملاحظة للعميل<input data-k="note" maxlength="120" value="${esc(x.note)}" placeholder="مثلاً: بعد التمرين على المشاية"></label>
    </div>`).join("") : `<p class="hint" style="margin:0">مفيش بروتوكول لسه. اضغط «اعمل مسودة مود» فوق، أو ضيف مود يدوي.</p>`;
    return `<div class="card-h"><div class="ic dark">🎯</div><h2>بروتوكولات العميل<small>${pr.length ? pr.length + " مود · العميل بيشوف المنشور بس" : "مود ١، ٢، ٣… كل واحد صف"}</small></h2></div>
      <div id="cpxRows">${rows}</div>
      <div class="row" style="margin-top:10px"><button class="btn grow" id="cxAddRow">+ ضيف مود</button><button class="btn primary grow" id="cxSaveAll">حفظ البروتوكولات</button></div>`;
  }

  function marksHTML(p) {
    const all = ((typeof S !== "undefined" && S.events) || []).filter(e => e.client_id === p.id && e.kind === "cardio");
    const rows = all.sort((a, b) => String(b.event_date).localeCompare(String(a.event_date))).slice(0, 8);
    return `<div class="card-h"><div class="ic acc">✅</div><h2>اللي العميل سجّله<small>آخر ٣٠ يوم</small></h2></div>
      ${rows.length ? rows.map(e => `<div class="cpx-mark"><b>${esc((e.data && (e.data.name || modeLabel(e.data.mode))) || "كارديو")}</b>
        <small>${esc(String(e.event_date))} · ${fmt(e.data && e.data.minutes)} دقيقة</small></div>`).join("")
        : `<p class="hint" style="margin:0">لسه مسجلش حاجة.</p>`}`;
  }

  /* ---------- حاسبة الكارب ---------- */
  function carbBand(i) {
    const days = +i.days || 0, len = +i.len || 0;
    const perDayH = (days * len) / 60 / 7;
    const goal = String(i.goal || "");
    if (/تنشيف|خسارة/.test(goal)) return { lo: 2, hi: 5, label: "تنشيف مع تمرين مقاومة", src: "Ruiz-Castellano 2021" };
    if (perDayH >= 2) return { lo: 6, hi: 10, label: "حمل تدريبي عالي (٢+ ساعة/يوم)", src: "Thomas 2016" };
    if (perDayH >= 0.75) return { lo: 5, hi: 7, label: "حمل متوسط (~ساعة/يوم)", src: "Thomas 2016" };
    return { lo: 4, hi: 7, label: "تمرين مقاومة", src: "Slater & Phillips 2011" };
  }

  function kcalEstimate(i) {
    if (i.kcal) return { kcal: i.kcal, src: "الرقم اللي كتبته" };
    const male = i.sex === "ذكر";
    if (!i.weight) return { kcal: null, src: "" };
    let bmr = null;
    if (i.height && i.age) bmr = 10 * i.weight + 6.25 * i.height - 5 * i.age + (male ? 5 : -161);
    else if (i.bf) bmr = 370 + 21.6 * (i.weight * (1 - i.bf / 100));
    if (!bmr) return { kcal: null, src: "" };
    const act = 1.375 + (Math.min(+i.days || 0, 6) / 6) * 0.3;
    let kcal = bmr * act;
    if (/تنشيف|خسارة/.test(String(i.goal || ""))) kcal *= 0.8;
    else if (/عضل|تضخيم/.test(String(i.goal || ""))) kcal *= 1.1;
    return { kcal: Math.round(kcal / 10) * 10, src: "تقدير Mifflin-St Jeor × النشاط" };
  }

  function carbOut(i) {
    const band = carbBand(i), kc = kcalEstimate(i), w = +i.weight || 0;
    const cut = /تنشيف|خسارة/.test(String(i.goal || ""));
    const pLo = cut ? 2.2 : 1.2, pHi = cut ? 3.0 : 2.0;
    const pMid = (pLo + pHi) / 2;
    const P = w ? Math.round(w * pMid) : null;
    const kcal = kc.kcal;
    const F = kcal ? Math.round(kcal * 0.25 / 9) : null;
    const C = (kcal && P != null && F != null) ? Math.max(0, Math.round((kcal - P * 4 - F * 9) / 4)) : null;
    return { band, kc, w, pLo, pHi, P, F, C, kcal, cut };
  }

  function carbHTML(p) {
    return `<div class="card-h"><div class="ic acc">🍚</div><h2>حاسبة الكارب<small>مدى بداية لحمل تدريبي معين، مش احتياج شخصي دقيق</small></h2></div>
      <div class="grid3">
        <label class="f">الوزن (كجم)<input id="cbW" inputmode="decimal" value="${esc(p.start_weight ?? "")}"></label>
        <label class="f">دهون الجسم %<input id="cbBF" inputmode="decimal" value="${esc(p.body_fat_pct ?? "")}"></label>
        <label class="f">الهدف<select id="cbGoal">${["تنشيف (خسارة دهون)", "ثبات الوزن", "زيادة عضل"].map(g => `<option ${String(p.goal || "").indexOf(g.split(" ")[0]) === 0 ? "selected" : ""}>${g}</option>`).join("")}</select></label>
        <label class="f">أيام التمرين/أسبوع<input id="cbDays" inputmode="numeric" value="${esc(p.training_days ?? "")}"></label>
        <label class="f">دقايق التمرين<input id="cbLen" inputmode="numeric" value="" placeholder="60"></label>
        <label class="f">سعرات (فاضي = تقدير)<input id="cbKcal" inputmode="numeric" value="" placeholder="${esc(p.manual_kcal ?? "تقدير")}"></label>
      </div>
      <div id="cbOut"></div>
      <div class="row" style="margin-top:10px"><button class="btn navy grow" id="cbSave">احفظ كأهداف للعميل</button></div>
      <p class="hint" style="margin:8px 0 0">المدى مش رقم دقيق، وبيتظبط على الحمل الفعلي والنوم والتدريب. لو الرقم مش داخل في سعرات العميل، الشاشة بتقولك قبل ما تحفظ.</p>`;
  }

  function renderCarb(p) {
    const host = $("#cbOut");
    if (!host) return;
    const i = {
      weight: num($("#cbW") && $("#cbW").value), bf: num($("#cbBF") && $("#cbBF").value),
      goal: $("#cbGoal") ? $("#cbGoal").value : "", days: num($("#cbDays") && $("#cbDays").value),
      len: num($("#cbLen") && $("#cbLen").value), kcal: num($("#cbKcal") && $("#cbKcal").value),
      age: p.age, sex: p.sex, height: p.height_cm
    };
    const o = carbOut(i);
    if (!o.w) { host.innerHTML = `<p class="hint" style="margin:10px 0 0">اكتب الوزن الأول.</p>`; return; }
    const gLo = Math.round(o.w * o.band.lo), gHi = Math.round(o.w * o.band.hi);
    const fits = o.C == null ? null : (o.C < gLo ? "low" : o.C > gHi ? "high" : "in");
    const gapG = o.C == null ? 0 : (fits === "low" ? gLo - o.C : fits === "high" ? o.C - gHi : 0);
    host.innerHTML = `<div class="cpx-out">
        <div class="cpx-n acc"><b class="num">${o.band.lo}-${o.band.hi}</b><small>جم كارب/كجم (بداية)</small></div>
        <div class="cpx-n"><b class="num">${fmt(gLo)}-${fmt(gHi)}</b><small>جم كارب/يوم</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.P)}</b><small>بروتين (${o.pLo}-${o.pHi} جم/كجم)</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.F)}</b><small>دهون (٢٥٪)</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.kcal)}</b><small>سعرات</small></div>
      </div>
      <ul class="cpx-why">
        <li>الحمل اليومي: ${fmt(i.days)} أيام × ${fmt(i.len)} دقيقة ← مدى «${esc(o.band.label)}» (${o.band.src})</li>
        <li>${o.C == null ? "كمّل السعرات (أو السن والطول) عشان يطلع اللي بيدخل في سعرات العميل." :
        "اللي بيدخل في سعرات العميل: <b class='num'>" + fmt(o.C) + "</b> جم كارب مع " + fmt(o.P) + " جم بروتين و" + fmt(o.F) + " جم دهون (" + esc(o.kc.src) + ")"}</li>
      </ul>
      ${fits === "low" ? `<div class="cpx-warn"><b>تعارض لازم تحله:</b> المدى بيطلب ${fmt(gLo)}-${fmt(gHi)} جم كارب، لكن بعد البروتين ${fmt(o.P)} جم والدهون ${fmt(o.F)} جم، السعرات (${fmt(o.kcal)}) بتسمح بـ ${fmt(o.C)} جم بس، أي أقل من المدى بـ ${fmt(gapG)} جم (~${fmt(gapG * 4)} سعرة). يا تقلل البروتين أو الدهون، يا ترفع السعرات، يا تمشي على الرقم الأقل وتكتب السبب.</div>` : ""}
      ${fits === "high" ? `<div class="cpx-warn"><b>سعرات أعلى من المدى:</b> السعرات بتسمح بـ ${fmt(o.C)} جم كارب، وده أعلى من المدى بـ ${fmt(gapG)} جم. الزيادة دي متاحة للكارب أو للدهون، مش لازم تستهلكها كلها.</div>` : ""}
      ${fits === "in" ? `<p class="hint" style="margin:8px 0 0">الرقم اللي بيدخل في السعرات جوه المدى، فمفيش تعارض.</p>` : ""}
      <p class="cpx-src">المصادر: Thomas 2016 (ACSM/AND/DC) لمدى الكارب حسب الحمل · Slater &amp; Phillips 2011 لتمرين المقاومة (٤-٧ جم/كجم) · Ruiz-Castellano 2021 للتنشيف (٢-٥ جم/كجم) · البروتين 1.2-2.0 جم/كجم (ACSM) و2.2-3.0 في التنشيف</p>`;
  }

  /* ---------- توصيل الكوتش ---------- */
  function wireCoach(p) {
    if (!$("#cpxCard")) return;
    ST.flags = flagsOf(ST.intake);
    renderOut(p); renderFlags(p);
    const listHost = $("#cpxList");
    if (listHost) { listHost.innerHTML = listHTML(p); wireList(p); }
    const mkHost = $("#cpxMarks");
    if (mkHost) mkHost.innerHTML = marksHTML(p);
    const carbHost = $("#cpxCarb");
    if (carbHost) { carbHost.innerHTML = carbHTML(p); wireCarb(p); }

    ["cxAge", "cxSex", "cxW", "cxBF", "cxDays", "cxLen"].forEach(id => {
      const el = $("#" + id); if (el) el.addEventListener("change", () => { renderOut(p); if ($("#cbOut")) renderCarb(p); });
    });
    const intakeFill = inx => {
      if (!inx) return;
      const setIf = (id, v) => { const el = $("#" + id); if (el && !el.value && v != null && v !== "") el.value = v; };
      setIf("cxAge", inx.age); setIf("cxDays", inx.days_per_week); setIf("cxLen", inx.minutes_per_day);
      setIf("cxW", inx.weight_kg);
      ST.flags = flagsOf(inx);
      renderFlags(p); renderOut(p);
    };
    if (ST.intake) intakeFill(ST.intake);
    else loadIntake(p).then(inx => { intakeFill(inx); renderFlags(p); renderOut(p); });

    const mkProto = (mode, minutes, sessions, name) => {
      const i = readInputs(p), z = zoneBpm(i.age || 30, i.bf);
      return { id: uid(), name: name || ("مود " + (protocolsOf(p).length + 1) + " · " + modeLabel(mode)), mode, minutes, sessions, hr_low: z.lo, hr_high: z.hi, note: "", added_at: new Date().toISOString(), published: false };
    };

    const pushAndSave = async proto => {
      const pr = protocolsOf(p).concat([proto]);
      const i = readInputs(p);
      if (await savePlan(p, pr, { age: i.age, sex: i.sex, weight: i.weight, bf: i.bf, days: i.days, len: i.len, flags: i.flags, known: i.known, at: new Date().toISOString() }, i.steps)) {
        say("✓ اتحفظت مسودة، انشرها لما تكون جاهز");
        const host = $("#cpxList");
        const c = (typeof S !== "undefined" && S.client && S.client.id === p.id) ? S.client : p;
        if (host) { host.innerHTML = listHTML(c); wireList(c); }
      }
    };

    $("#cxMake").onclick = () => {
      const i = readInputs(p);
      if (!i.age) return say("اكتب السن الأول");
      const s = suggest(i);
      pushAndSave(mkProto(s.mode, s.minutes, s.sessions));
    };
    $("#cxInt").onclick = () => {
      const i = readInputs(p), z = zoneBpm(i.age || 30, i.bf);
      const proto = mkProto("interval", 20, 1, "فترات · مرة في الأسبوع");
      proto.hr_low = Math.round(z.max * 0.8); proto.hr_high = Math.round(z.max * 0.9);
      proto.note = "٥ دقايق إحماء، بعدها ٣٠ ثانية سريع / ٩٠ ثانية هادي";
      pushAndSave(proto);
    };
  }

  function wireList(p) {
    const host = $("#cpxList"); if (!host) return;
    /* بعد refreshClient بيبقى S.client هو النسخة الجديدة، فبنرسم منها */
    const live = () => (typeof S !== "undefined" && S.client && S.client.id === p.id) ? S.client : p;
    const collect = () => {
      const pr = protocolsOf(p);
      $$(".cpx-edit", host).forEach(row => {
        const i = +row.dataset.i, x = pr[i]; if (!x) return;
        $$("[data-k]", row).forEach(el => {
          const k = el.dataset.k, v = el.value;
          x[k] = (k === "minutes" || k === "sessions" || k === "hr_low" || k === "hr_high") ? num(v) : v.trim();
        });
        if (!x.name) x.name = "مود " + (i + 1) + " · " + modeLabel(x.mode);
      });
      return pr;
    };
    const redraw = () => { const c = live(); host.innerHTML = listHTML(c); wireList(c); const mk = $("#cpxMarks"); if (mk) mk.innerHTML = marksHTML(c); };

    $$("[data-del]", host).forEach(b => b.onclick = async () => {
      const pr = collect(); pr.splice(+b.dataset.del, 1);
      if (await savePlan(p, pr, null, num($("#cxSteps") && $("#cxSteps").value) ?? undefined)) { redraw(); say("✓ اتحذف"); }
    });

    $$("[data-pub]", host).forEach(b => b.onclick = async () => {
      const pr = collect(), x = pr[+b.dataset.pub]; if (!x) return;
      x.published = !x.published;
      if (await savePlan(p, pr, null, num($("#cxSteps") && $("#cxSteps").value) ?? undefined)) {
        redraw(); say(x.published ? "✓ ظهر للعميل" : "✓ اتشال من عند العميل");
      }
    });

    const add = $("#cxAddRow");
    if (add) add.onclick = () => {
      const pr = collect();
      const z = zoneBpm(num($("#cxAge") && $("#cxAge").value) || 30, num($("#cxBF") && $("#cxBF").value));
      pr.push({ id: uid(), name: "مود " + (pr.length + 1), mode: "walk", minutes: 30, sessions: 3, hr_low: z.lo, hr_high: z.hi, note: "", added_at: new Date().toISOString(), published: false });
      const c = live(); host.innerHTML = listHTML(c); wireList(c);
    };
    const save = $("#cxSaveAll");
    if (save) save.onclick = async () => {
      const pr = collect();
      const i = readInputs(p);
      if (await savePlan(p, pr, { age: i.age, sex: i.sex, weight: i.weight, bf: i.bf, days: i.days, len: i.len, flags: i.flags, known: i.known, at: new Date().toISOString() }, i.steps)) {
        say("✓ اتحفظت البروتوكولات");
        redraw();
      }
    };
  }

  function wireCarb(p) {
    ["cbW", "cbBF", "cbGoal", "cbDays", "cbLen", "cbKcal"].forEach(id => {
      const el = $("#" + id); if (el) el.addEventListener("change", () => renderCarb(p));
    });
    renderCarb(p);
    const btn = $("#cbSave");
    if (!btn) return;
    btn.onclick = async () => {
      const i = {
        weight: num($("#cbW").value), bf: num($("#cbBF").value), goal: $("#cbGoal").value,
        days: num($("#cbDays").value), len: num($("#cbLen").value), kcal: num($("#cbKcal").value),
        age: p.age, sex: p.sex, height: p.height_cm
      };
      const o = carbOut(i);
      if (!o.kcal || o.C == null) return say("محتاج الوزن وسعرات (أو سن وطول) عشان أحسب");
      const gLo = Math.round(o.w * o.band.lo), gHi = Math.round(o.w * o.band.hi);
      const conflict = o.C < gLo ? "المدى بيطلب " + fmt(gLo) + "-" + fmt(gHi) + " جم كارب وسعراتك بتسمح بـ " + fmt(o.C) + " جم بس. " : o.C > gHi ? "سعراتك بتسمح بأكتر من المدى. " : "";
      const msg = (conflict ? "⚠ " + conflict + "\n\n" : "") + "هحفظ السعرات " + fmt(o.kcal) + " · كارب " + fmt(o.C) + " جم · بروتين " + fmt(o.P) + " جم · دهون " + fmt(o.F) + " جم في بيانات العميل. البروتين والكارب والدهون في التطبيق هيتظبطوا على الأرقام دي. تمام؟";
      if (!confirm(msg)) return;
      const upd = {
        manual_kcal: o.kcal, protein_gpk: Math.round((o.P / o.w) * 100) / 100,
        p_pct: Math.round((o.P * 4 / o.kcal) * 1000) / 1000,
        c_pct: Math.round((o.C * 4 / o.kcal) * 1000) / 1000,
        f_pct: Math.round((o.F * 9 / o.kcal) * 1000) / 1000
      };
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) return say(error.message);
      if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
      say("✓ اتحفظت كأهداف");
    };
  }

  /* ======================================================================
     العميل
     ====================================================================== */
  async function loadMarks(p) {
    if (ST.marksFor === p.id && ST.marks.length) return ST.marks;
    try {
      const { data } = await sb.from("client_events").select("id,event_date,ref,data")
        .eq("client_id", p.id).eq("kind", "cardio").gte("event_date", isoAgo(27))
        .order("event_date", { ascending: false });
      ST.marks = data || []; ST.marksFor = p.id;
    } catch (e) { ST.marks = []; }
    return ST.marks;
  }

  function clientRowHTML(x, i, marks, isCoach) {
    const today = isoToday();
    const mine = (marks || []).filter(m => String(m.ref) === String(x.id));
    const doneToday = mine.some(m => String(m.event_date) === today);
    const week = mine.filter(m => String(m.event_date) >= isoAgo(6)).length;
    const goal = +x.sessions || 0;
    const hr = (x.hr_low && x.hr_high) ? x.hr_low + "-" + x.hr_high : null;
    return `<div class="cpx-p" data-p="${esc(x.id)}">
      <div class="between"><b>${modeIcon(x.mode)} ${esc(x.name || modeLabel(x.mode))}</b>
        ${goal ? `<span class="pill ${week >= goal ? "good" : ""}">${fmt(week)} من ${fmt(goal)} الأسبوع ده</span>` : ""}</div>
      <div class="cpx-nums">
        <div class="cpx-n acc"><b class="num">${fmt(x.minutes)}</b><small>دقيقة</small></div>
        <div class="cpx-n"><b>${esc(modeLabel(x.mode))}</b><small>النوع</small></div>
        <div class="cpx-n"><b class="num">${hr || "—"}</b><small>نبضة/دقيقة</small></div>
      </div>
      ${hr ? `<p class="cpx-cue">${esc(CUE)}</p>` : ""}
      ${x.note ? `<p class="hint" style="margin:6px 0 0">📝 ${esc(x.note)}</p>` : ""}
      ${isCoach ? `<p class="hint" style="margin:8px 0 0">ده اللي العميل بيشوفه، والزرار عنده هو.</p>`
        : (doneToday
          ? `<div class="cpx-done">✓ متسجل النهارده · ${fmt(x.minutes)} دقيقة</div>`
          : `<button class="btn primary block cpx-btn" data-done="${esc(x.id)}">خلصته ✓</button>`)}
    </div>`;
  }

  function clientCardHTML(p, isCoach) {
    const pr = publishedOf(p);
    if (!pr.length) return "";
    const steps = +p.steps_goal || 0;
    const marks = (ST.marksFor === p.id) ? ST.marks : [];
    return `<div class="card cpx" id="cpxClient">
      <div class="card-h"><div class="ic acc">🏃</div><h2>الكارديو<small>آخر حاجة في تمرين النهارده</small></h2></div>
      <div id="cpxClientRows">${pr.map((x, i) => clientRowHTML(x, i, marks, isCoach)).join("")}</div>
      ${steps ? `<p class="hint" style="margin:10px 0 0">👣 ومعاهم ${fmt(steps)} خطوة في اليوم.</p>` : ""}
      <p class="hint" style="margin:6px 0 0">النبض ده مدى مرجعي للبداية، وبيختلف من شخص للتاني. الكوتش بيظبطه معاك.</p>
    </div>`;
  }

  function wireClient(host, p, refresh) {
    const isCoach = (typeof S !== "undefined" && S.me && S.me.role === "coach");
    const draw = () => {
      const rows = $("#cpxClientRows", host);
      if (!rows) return;
      const pr = publishedOf(p);
      rows.innerHTML = pr.map((x, i) => clientRowHTML(x, i, ST.marksFor === p.id ? ST.marks : [], isCoach)).join("");
      $$("[data-done]", rows).forEach(b => b.onclick = () => markDone(p, pr.find(x => String(x.id) === String(b.dataset.done)), draw, refresh));
    };
    draw();
    loadMarks(p).then(() => draw());
  }

  async function markDone(p, proto, redraw, refresh) {
    if (!proto) return;
    const row = {
      client_id: p.id, kind: "cardio", event_date: isoToday(), ref: String(proto.id),
      data: { name: proto.name, mode: proto.mode, minutes: +proto.minutes || null, sessions: proto.sessions, hr_low: proto.hr_low, hr_high: proto.hr_high }
    };
    let res;
    if (typeof dbWrite === "function") res = await dbWrite({ op: "upsert", table: "client_events", row, onConflict: "client_id,kind,event_date,ref" });
    else res = await sb.from("client_events").upsert(row, { onConflict: "client_id,kind,event_date,ref" });
    if (res && res.error) return say("مش قادر أسجل: " + res.error.message);
    ST.marks = [{ id: "local", event_date: row.event_date, ref: row.ref, data: row.data }]
      .concat(ST.marks.filter(m => !(String(m.ref) === row.ref && String(m.event_date) === row.event_date)));
    ST.marksFor = p.id;
    say(res && res.queued ? "📴 اتحفظ على الموبايل" : "✓ تمام، الكوتش شافها");
    redraw && redraw();
    if (typeof refresh === "function") setTimeout(refresh, 300);
  }

  /* ---------- ستايل ---------- */
  if (!document.getElementById("cpxCss")) {
    const st = document.createElement("style");
    st.id = "cpxCss";
    st.textContent = `
.cpx-flags{margin:10px 0 0}
.cpx-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cpx-muted{font-size:.78rem;color:var(--slate)}
.cpx-bad{background:var(--bad-soft);color:#991B1B}
.cpx-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px;margin-top:12px;
  background:linear-gradient(135deg,#0F172A,#1E293B);border-radius:16px;padding:12px}
.cpx-out .cpx-n{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:8px 10px;text-align:center}
.cpx-out .cpx-n b{display:block;color:#fff !important;font-size:1.05rem;line-height:1.25}
.cpx-out .cpx-n.acc b{color:var(--acc2)}
.cpx-out .cpx-n small{display:block;color:#94A3B8 !important;font-size:.68rem;margin-top:2px}
.cpx-why{margin:10px 0 0;padding-inline-start:18px;font-size:.8rem;color:var(--slate);line-height:1.7}
.cpx-why li{margin-bottom:2px}
.cpx-warn{margin-top:10px;background:var(--acc-soft);border:1px solid var(--acc-line);color:#9A3412;border-radius:12px;padding:10px 12px;font-size:.8rem;line-height:1.7}
.cpx-edit{border:1px solid var(--soft);border-radius:14px;padding:10px 12px;margin-bottom:10px;background:var(--soft2)}
.cpx-edit .f{margin-bottom:6px}
.cpx-p{border:1px solid var(--soft);border-radius:16px;padding:12px;margin-bottom:10px;background:#fff}
.cpx-p:last-child{margin-bottom:0}
.cpx-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.cpx-nums .cpx-n{background:var(--soft2);border-radius:12px;padding:8px;text-align:center}
.cpx-nums .cpx-n b{display:block;font-size:1rem;line-height:1.2}
.cpx-nums .cpx-n.acc b{color:var(--acc);font-size:1.3rem}
.cpx-nums .cpx-n small{display:block;font-size:.68rem;color:var(--slate);margin-top:2px}
.cpx-cue{margin:8px 0 0;font-size:.74rem;color:var(--slate);background:var(--soft2);border-radius:10px;padding:7px 9px;line-height:1.6}
.cpx-btn{margin-top:10px}
.cpx-done{margin-top:10px;background:var(--good-soft);color:#166534;border-radius:12px;padding:9px 12px;font-weight:800;text-align:center;font-size:.86rem}
.cpx-mark{display:flex;flex-direction:column;gap:1px;border-bottom:1px solid var(--soft);padding:7px 0}
.cpx-mark:last-child{border-bottom:0}
.cpx-mark small{color:var(--slate);font-size:.74rem}
.cpx-src{margin:10px 0 0;font-size:.68rem;color:var(--slate);line-height:1.6;border-top:1px dashed var(--soft);padding-top:8px}
@media(max-width:360px){.cpx-nums{grid-template-columns:1fr 1fr}}
`;
    document.head.appendChild(st);
  }

  window.mofitCardio = {
    coachHTML, wireCoach, clientCardHTML, wireClient, protocolsOf, publishedOf,
    zoneBpm, modeLabel, suggest, carbBand, carbOut
  };
  window.cardioEditorHTML = function (p) { return coachHTML(p); };
  window.wireCardioEditor = function (p) { wireCoach(p); };
})();
