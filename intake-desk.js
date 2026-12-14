/* ======================================================================
   MO FIT — الاستمارات (coach side of the public intake form)
   Additive module, same pattern as desk-rules.js: adds one coach-only tab
   and routes it through viewHome. Nothing existing is edited.
     - reads public.intake_submissions (coach RLS only)
     - shows every submission newest-first, opens one as a sheet
     - "جديد" until the coach opens it, then "اتشاف"
     - tells the coach whether that person already has a profile in the app
     - copies a plain-text summary he can paste while building the program
   The public form itself is /intake.html (intake-form.js).
   ====================================================================== */
(function () {
  if (typeof S === "undefined" || typeof tabs !== "function" || typeof sb === "undefined") return;
  "use strict";

  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FORM_URL = (location.origin || "https://mofit-coaching.github.io") + "/form";
  const AR_D = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const ar = (n) => String(n).replace(/\d/g, (d) => AR_D[+d]);

  /* same order and wording as the public form, so the coach reads it the way it was asked */
  const GROUPS = [
    { t: "بياناتك", em: "🙋", f: [["full_name", "الاسم"], ["phone", "واتساب"], ["email", "الإيميل"], ["sex", "النوع"], ["age", "السن"], ["height_cm", "الطول"], ["weight_kg", "الوزن"], ["target_weight_kg", "الوزن المستهدف"], ["city", "المدينة"]] },
    { t: "هدفك", em: "🎯", f: [["goal", "الهدف"], ["focus_areas", "عايز يتغير"], ["deadline", "ميعاد مستعجل"], ["tried_before", "جرّب قبل كده"], ["blocker", "أكبر عائق"]] },
    { t: "تمرينه", em: "🏋️", f: [["level", "المستوى"], ["place", "هيتمرن فين"], ["days_per_week", "أيام/أسبوع"], ["minutes_per_day", "دقايق/يوم"], ["available_days", "الأيام"], ["preferred_time", "وقت التمرين"], ["split_pref", "شكل التمرين"], ["week_stable", "ثبات الأسبوع"], ["liked_exercises", "بيحب"], ["disliked_exercises", "مش بيحب"], ["needs_explaining", "محتاج شرح"], ["other_sports", "رياضة تانية"]] },
    { t: "صحته", em: "🩺", f: [["conditions", "حالات صحية"], ["health_notes", "ملاحظات"], ["chest_pain", "ألم صدر"], ["dizzy", "دوخة/إغماء"], ["meds", "أدوية"], ["surgery", "عمليات"], ["family_history", "تاريخ عائلي للقلب"], ["smoker", "تدخين"], ["doctor_clearance", "الدكتور منع الرياضة"]] },
    { t: "إصاباته", em: "🦴", f: [["injuries", "إصابات"], ["pain_areas", "أماكن الوجع"], ["pain_treatment", "علاج الوجع"]] },
    { t: "يومه", em: "🌙", f: [["job", "الشغل/الدراسة"], ["job_activity", "شكل الشغل"], ["sleep_hours", "النوم"], ["stress", "التوتر"], ["water", "المياه"], ["daily_steps", "الخطوات"]] },
    { t: "أكله", em: "🍽️", f: [["meals_per_day", "وجبات/يوم"], ["breakfast", "الفطار"], ["cooking", "مين بيطبخ"], ["food_dislikes", "مش بيحب"], ["allergies", "حساسية"], ["sugary_drinks", "مشروبات سكرية"], ["caffeine", "شاي/قهوة"], ["delivery_per_week", "دليفري/أسبوع"], ["sweets_per_week", "حلويات/أسبوع"], ["budget", "الميزانية"], ["fasting", "صيام"], ["past_diets", "أنظمة جربها"], ["supplements", "مكملات"], ["favorite_food", "مش ممكن يستغنى عنه"]] }
  ];

  let rows = null, busy = false;
  /* the push notification links here: index.html?intake=<id> opens that one submission */
  const DEEP = (new URLSearchParams(location.search).get("intake") || "").trim();
  let deepDone = false, deepOpened = false;

  function rel(ts) {
    if (!ts) return "";
    const d = (Date.now() - new Date(ts).getTime()) / 1000;
    if (d < 90) return "دلوقتي";
    if (d < 3600) return "من " + ar(Math.round(d / 60)) + " دقيقة";
    if (d < 86400) return "من " + ar(Math.round(d / 3600)) + " ساعة";
    if (d < 86400 * 7) return "من " + ar(Math.round(d / 86400)) + " يوم";
    return new Date(ts).toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
  }
  const digits = (s) => String(s || "").replace(/[^\d]/g, "");
  const last9 = (s) => digits(s).slice(-9);

  function profileFor(r) {
    const list = (S.coachClients || []);
    return list.find((c) => (r.phone && last9(c.phone) && last9(c.phone) === last9(r.phone)) ||
      (r.email && c.email && String(c.email).toLowerCase() === String(r.email).toLowerCase())) || null;
  }
  function waLink(r) {
    const d = digits(r.phone);
    const num = d.startsWith("0") ? "2" + d : d.startsWith("20") ? d : "20" + d;
    const msg = "أهلاً " + (String(r.full_name || "").split(" ")[0] || "") + " 👋 أنا محمد علي كوتش MO FIT. وصلتني استمارتك، وعايز أتكلم معاك في تفاصيل برنامجك.";
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
  }

  async function load(force) {
    if (rows && !force) return rows;
    const { data, error } = await sb.from("intake_submissions").select("*").order("created_at", { ascending: false }).limit(200);
    if (!error) rows = data || [];
    return rows || [];
  }

  function navCount() {
    const n = (rows || []).filter((r) => r.status === "new").length;
    const b = document.querySelector('#nav [data-tab="intake"] span');
    if (b) b.textContent = n ? "الاستمارات (" + ar(n) + ")" : "الاستمارات";
  }

  function summary(r) {
    const bits = [];
    if (r.goal) bits.push("🎯 " + r.goal);
    if (r.level) bits.push("🏋️ " + r.level);
    if (r.days_per_week) bits.push("📅 " + ar(r.days_per_week) + " أيام");
    if (r.weight_kg) bits.push("⚖️ " + r.weight_kg + " كجم");
    return bits.join(" · ");
  }

  function rowHTML(r) {
    const p = profileFor(r);
    const seen = r.status !== "new";
    /* plain blocks, not the app's .item/.nm (those are a grid and squeezed the name) */
    return `<div data-open="${esc(r.id)}" style="padding:12px 2px;border-top:1px solid rgba(148,163,184,.18);cursor:pointer">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <b style="font-size:.98rem">${esc(r.full_name || "بدون اسم")}</b>
        ${seen ? "" : '<span class="pill acc">جديد</span>'}
        ${p ? `<span class="pill ${p.active ? "good" : "navy"}">${p.active ? "عميل مفعّل" : "مسجل · مستني تفعيل"}</span>` : '<span class="pill">مش مسجل في التطبيق</span>'}
      </div>
      <div style="margin-top:5px;font-size:.79rem;line-height:1.6;opacity:.85">${esc(summary(r))}</div>
      <div style="margin-top:3px;font-size:.72rem;opacity:.6">${esc(rel(r.created_at))}${r.sex === "أنثى" ? " · ♀ راجع نظام السيدات" : ""}</div>
    </div>`;
  }

  function detailHTML(r) {
    const p = profileFor(r);
    const secs = GROUPS.map((g) => {
      const lines = g.f.map(([id, label]) => {
        let v = r[id];
        if (v == null || v === "" || (Array.isArray(v) && !v.length)) return "";
        if (id === "weight_kg" || id === "target_weight_kg") v = v + " كجم";
        if (id === "height_cm") v = v + " سم";
        if (id === "age") v = ar(v) + " سنة";
        if (id === "days_per_week") v = ar(v) + " أيام";
        if (id === "minutes_per_day") v = ar(v) + " دقيقة";
        if (id === "meals_per_day") v = ar(v) + " وجبات";
        return `<div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:.85rem">
          <span style="flex:0 0 38%;opacity:.62">${esc(label)}</span>
          <span style="flex:1;font-weight:600;white-space:pre-wrap">${esc(v)}</span></div>`;
      }).filter(Boolean).join("");
      if (!lines) return "";
      return `<div style="margin-top:14px"><div style="font-weight:800;font-size:.9rem;margin-bottom:2px">${g.em} ${esc(g.t)}</div>${lines}</div>`;
    }).join("");
    return `<div class="card-h"><div class="ic acc">📋</div><h2>${esc(r.full_name || "استمارة")}<small>${esc(rel(r.created_at))} · ${esc(r.source || "intake")}</small></h2></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        ${r.phone ? `<a class="btn sm primary" style="text-align:center" target="_blank" rel="noopener" href="${esc(waLink(r))}">💬 واتساب</a>` : "<span></span>"}
        <button class="btn sm navy" id="idCopy">📋 نسخ الملخص</button>
      </div>
      ${p ? `<p class="hint" style="margin:0 0 6px">مسجل في التطبيق: ${esc(p.full_name || p.email || "")} · ${p.active ? "مفعّل" : "مستني تفعيل"}${p.phone ? " · " + esc(p.phone) : ""}</p>` : `<p class="hint" style="margin:0 0 6px">مش مسجل في التطبيق لحد دلوقتي.</p>`}
      ${secs}
      <div style="margin-top:14px;padding:10px 12px;border-radius:12px;background:rgba(37,211,102,.08);border:1px solid rgba(37,211,102,.3);font-size:.8rem">
        ✅ وافق على الاستخدام والتواصل ${r.consent ? "(" + new Date(r.created_at).toLocaleDateString("ar-EG") + ")" : "—"}${r.marketing_optin ? " · موافق على محتوى واتساب" : ""}
      </div>`;
  }

  function copyText(r) {
    const out = ["استمارة MO FIT — " + (r.full_name || "") + " (" + new Date(r.created_at).toLocaleDateString("ar-EG") + ")"];
    GROUPS.forEach((g) => {
      const lines = g.f.map(([id, label]) => (r[id] == null || r[id] === "" ? "" : label + ": " + r[id])).filter(Boolean);
      if (lines.length) out.push("", "[" + g.t + "]", ...lines);
    });
    return out.join("\n");
  }

  async function openOne(id) {
    const r = (rows || []).find((x) => x.id === id);
    if (!r) return;
    const body = openSheet(detailHTML(r));
    body.querySelector("#idCopy").onclick = () => navigator.clipboard.writeText(copyText(r)).then(() => toast("✓ اتنسخ")).catch(() => toast("تعذر النسخ"));
    if (r.status === "new") {
      r.status = "seen";
      sb.from("intake_submissions").update({ status: "seen" }).eq("id", r.id).then(() => navCount());
    }
  }

  async function render(el) {
    el.innerHTML = `<div class="card"><div class="card-h"><div class="ic acc">📋</div><h2>الاستمارات<small>كل اللي املا استمارة الانضمام، من الأحدث للأقدم</small></h2></div>
      <p class="hint" style="margin:0 0 10px">الاستمارة بتتملا من لينك عام قبل التسجيل. ابعت اللينك لأي حد مهتم، وأول ما يملاها هتلاقيها هنا.</p>
      <div class="row" style="gap:8px"><button class="btn sm navy grow" id="idLink">🔗 انسخ لينك الاستمارة</button><a class="btn sm grow" href="form/" target="_blank" rel="noopener">👁 شوف الاستمارة</a></div>
      <div id="idList" style="margin-top:8px"><p class="hint">بيتم التحميل…</p></div></div>`;
    el.querySelector("#idLink").onclick = () => navigator.clipboard.writeText(FORM_URL).then(() => toast("✓ اتنسخ: " + FORM_URL)).catch(() => toast(FORM_URL));
    if (busy) return;
    busy = true;
    const data = await load(true);
    busy = false;
    const list = el.querySelector("#idList");
    if (!list) return;
    if (!data.length) {
      list.innerHTML = '<p class="hint" style="text-align:center;padding:14px 0">مفيش استمارات لسه. انسخ اللينك وابعته لأول حد مهتم 🙂</p>';
    } else {
      const fresh = data.filter((r) => r.status === "new").length;
      list.innerHTML = `<div class="pill ${fresh ? "acc" : "navy"}" style="margin-bottom:4px">${ar(data.length)} استمارة · ${ar(fresh)} جديد</div>` + data.map(rowHTML).join("");
      list.querySelectorAll("[data-open]").forEach((n) => { n.onclick = () => openOne(n.dataset.open); });
    }
    navCount();
    if (DEEP && !deepOpened) {
      deepOpened = true;
      openOne(DEEP);
      try { history.replaceState(null, "", location.pathname); } catch (e) { }
    }
  }

  window.INTAKE_DESK = { render, load };

  /* tab + icon + route, exactly like desk-rules.js does it */
  const _t = tabs;
  tabs = function () {
    const t = _t();
    if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client && !t.some((x) => x[0] === "intake")) {
      const i = t.findIndex((x) => x[0] === "clients");
      t.splice(i >= 0 ? i + 1 : 0, 0, ["intake", "الاستمارات"]);
    }
    return t;
  };
  if (typeof ICON !== "undefined") ICON.intake = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z"/><path d="M8 6H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2"/><path d="M8 12h8"/><path d="M8 16h5"/></svg>';
  const _v = viewHome;
  viewHome = async function (el) {
    if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client) {
      if (DEEP && !deepDone) {                 // arrived from the push: land on the tab itself
        deepDone = true; S.tab = "intake";
        if (typeof window.render === "function") return window.render();
      }
      if (S.tab === "intake") return render(el);
    }
    return _v.apply(this, arguments);
  };
})();
