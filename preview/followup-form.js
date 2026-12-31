/* ======================================================================
   MO FIT — المتابعة الشهرية (public, opened by the client's own code)
   Code format: MOFIT-<DDMMYYYY>-<client number>-<4 random chars>.
   The whole string is the key. Everything goes through two SECURITY DEFINER
   RPCs, so the browser never reads a table and never sees another client's row:
     followup_open(code)            -> {ok, name, no, month, months[]}
     followup_submit(code, answers) -> {ok, month, months[]}
   Rate limiting lives in the database (8 bad tries / 15 min / IP).
   ====================================================================== */
(function () {
  "use strict";
  const API = "https://bqxyyrmtufureewxneoe.supabase.co";
  const KEY = "sb_publishable_Z6LXvxb2BtSRhCzSkAoFfA_jtd9wiBh";
  const LS = "mofit_followup_code";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const ar = (n) => String(n).replace(/\d/g, (d) => AR[+d]);
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (m) => { const p = String(m).split("-"); return (MONTHS[(+p[1] || 1) - 1] || "") + " " + ar(p[0] || ""); };

  const view = $("#view");
  let code = "", phone = "", name = "", no = "", months = [], month = "";
  const A = {};

  async function rpc(fn, body) {
    const r = await fetch(API + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!r.ok) return { ok: false, error: "http_" + r.status };
    return await r.json();
  }

  function gate(err) {
    view.innerHTML = `<section class="card gate anim">
      <div class="step-h"><div class="em">🔑</div><div><h2>ادخل بكودك</h2><small>الكود اللي الكوتش بعتهولك على واتساب</small></div></div>
      <div class="f"><span class="lb">كودك<span class="hint">شكله زي MOFIT-14122026-001</span></span>
        <input class="codebox" id="fuCode" placeholder="MOFIT-00000000-000" autocomplete="off" spellcheck="false" value="${esc(code)}"></div>
      <div class="f"><span class="lb">رقم تليفونك<span class="hint">نفس الرقم اللي انت بعته للكوتش</span></span>
        <input type="tel" inputmode="tel" id="fuPhone" placeholder="01xxxxxxxxx" autocomplete="tel" value="${esc(phone)}"></div>
      <div class="err-top ${err ? "on" : ""}" id="fuErr">${err ? esc(err) : ""}</div>
      <div class="nav"><button class="btn primary" id="fuGo">افتح متابعتي</button></div>
      <p class="sub" style="margin-top:12px;text-align:center">الكود بيخصك انت بس. لو ضاع، كلّم الكوتش.</p>
    </section>`;
    const inp = $("#fuCode");
    inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
    $("#fuGo").onclick = go;
  }

  async function go() {
    const v = ($("#fuCode").value || "").trim().toUpperCase();
    const ph = ($("#fuPhone").value || "").trim();
    if (v.length < 6) return gate("اكتب الكود كامل");
    if (ph.replace(/\D/g, "").length < 8) return gate("اكتب رقم تليفونك زي ما بعتّه للكوتش");
    const btn = $("#fuGo"); btn.disabled = true; btn.textContent = "⏳ بنفتح…";
    const res = await rpc("followup_open", { p_code: v, p_phone: ph });
    btn.disabled = false; btn.textContent = "افتح متابعتي";
    if (!res || !res.ok) {
      if (res && res.error === "rate_limited") return gate("محاولات كتير غلط. استنى ربع ساعة وجرب تاني، أو كلّم الكوتش.");
      return gate("الكود أو الرقم مش مطابقين. راجع الرسالة اللي جاتلك من الكوتش، واكتب نفس الرقم اللي بعتّه له.");
    }
    code = v; phone = ph; name = res.name || ""; no = res.no || ""; months = res.months || []; month = res.month || "";
    try { localStorage.setItem(LS, code); } catch (e) { }
    form();
  }

  function scale(id, label, hint, lo, hi, ends) {
    const btns = [];
    for (let i = lo; i <= hi; i++) btns.push(`<button type="button" data-sc="${id}" data-v="${i}">${ar(i)}</button>`);
    return `<div class="f" data-f="${id}"><span class="lb">${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ""}</span>
      <div class="scale" role="group" aria-label="${esc(label)}">${btns.join("")}</div>
      ${ends ? `<span class="hint" style="display:flex;justify-content:space-between;margin-top:6px"><span>${esc(ends[0])}</span><span>${esc(ends[1])}</span></span>` : ""}
      <span class="err">اختار رقم</span></div>`;
  }

  function form() {
    view.innerHTML = `<section class="card anim">
      <div class="who"><div class="av">${esc((name || "?").slice(0, 1))}</div><div><b>أهلاً ${esc(name)}</b><small>كود ${esc(no)} · متابعة شهر ${esc(monthName(month))}</small></div></div>
      ${months.length ? `<div class="months">${months.slice(0, 6).map((m) => `<span>✓ ${esc(monthName(m))}</span>`).join("")}</div>` : ""}
      <div id="fuFields" style="margin-top:6px">
        <div class="f" data-f="weight_kg"><span class="lb">وزنك النهارده<span class="hint">أقرب رقم، وانت صاحي على الفاضي</span></span>
          <span class="unit"><em>كجم</em><input type="number" inputmode="decimal" data-in="weight_kg" min="25" max="300" placeholder="80"></span>
          <span class="err">اكتب وزنك</span></div>
        <div class="f" data-f="waist_cm"><span class="lb">محيط الوسط (اختياري)<span class="hint">عند السرة، من غير ما تشد الشريط</span></span>
          <span class="unit"><em>سم</em><input type="number" inputmode="decimal" data-in="waist_cm" min="40" max="200"></span></div>
        ${scale("train_days", "كام يوم تمرنت الشهر ده؟", "في الأسبوع، في المتوسط", 0, 7)}
        ${scale("diet_days", "كام يوم في الأسبوع التزمت بأكلك؟", "", 0, 7)}
        ${scale("energy", "طاقتك في التمرين كانت إيه؟", "", 1, 5, ["ضعيفة", "عالية"])}
        ${scale("hunger", "كنت جعان قد إيه أغلب الوقت؟", "", 1, 5, ["مش جعان", "جعان جداً"])}
        <div class="f" data-f="sleep_hours"><span class="lb">بتنام كام ساعة في اليوم؟</span>
          <div class="chips" role="group">${["أقل من ٥", "٥-٦", "٦-٧", "٧-٨", "أكتر من ٨"].map((o) => `<button type="button" class="chip" data-one="sleep_hours" data-val="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>
        <div class="f" data-f="stress"><span class="lb">التوتر عندك كان إيه؟</span>
          <div class="chips" role="group">${["قليل", "متوسط", "عالي"].map((o) => `<button type="button" class="chip" data-one="stress" data-val="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>
        <div class="f" data-f="pain"><span class="lb">في وجع أو إصابة الشهر ده؟</span>
          <div class="chips" role="group">${["مفيش", "وجع خفيف", "وجع مضايقني"].map((o) => `<button type="button" class="chip" data-one="pain" data-val="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>
        <div class="f" data-f="pain_where"><span class="lb">لو في وجع، فين؟<span class="hint">سيبه فاضي لو مفيش</span></span>
          <input type="text" data-in="pain_where" maxlength="300" placeholder="مثلاً: كتف يمين وقت الضغط"></div>
        <div class="f" data-f="proud"><span class="lb">إيه أحسن حاجة عملتها الشهر ده؟<span class="hint">ولو صغيرة، اكتبها</span></span>
          <textarea data-in="proud" maxlength="900" placeholder="مثلاً: مسبتش تمرين، أو بقيت آكل بروتين أكتر"></textarea></div>
        <div class="f" data-f="struggle"><span class="lb">إيه أصعب حاجة وقفتك؟<span class="hint">ده اللي بنبني عليه الشهر الجاي</span></span>
          <textarea data-in="struggle" maxlength="900" placeholder="مثلاً: الأكل بره البيت، أو مفيش وقت"></textarea></div>
        <div class="f" data-f="questions"><span class="lb">في حاجة عايز تسأل الكوتش عليها؟</span>
          <textarea data-in="questions" maxlength="900"></textarea></div>
      </div>
      <div class="err-top" id="fuErr2"></div>
      <div class="nav"><button class="btn primary" id="fuSend">ابعت متابعة ${esc(monthName(month))}</button></div>
    </section>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  view.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.in) { A[t.dataset.in] = t.value; const f = t.closest(".f"); if (f) f.classList.remove("bad"); }
  });
  view.addEventListener("click", (e) => {
    const sc = e.target.closest("[data-sc]");
    if (sc) {
      const id = sc.dataset.sc; A[id] = +sc.dataset.v;
      sc.parentNode.querySelectorAll("[data-sc]").forEach((b) => b.classList.toggle("on", b === sc));
      sc.closest(".f").classList.remove("bad");
      return;
    }
    const one = e.target.closest("[data-one]");
    if (one) {
      const id = one.dataset.one; A[id] = one.dataset.val;
      one.closest(".chips").querySelectorAll("[data-one]").forEach((b) => b.classList.toggle("on", b === one));
      one.closest(".f").classList.remove("bad");
      return;
    }
    if (e.target.closest("#fuSend")) send();
  });

  async function send() {
    const w = String(A.weight_kg || "").trim();
    const n = Number(w);
    if (!w || !isFinite(n) || n < 25 || n > 300) {
      const f = view.querySelector('[data-f="weight_kg"]');
      f.classList.add("bad"); f.scrollIntoView({ behavior: "smooth", block: "center" }); return;
    }
    const btn = $("#fuSend"); btn.disabled = true; btn.textContent = "⏳ بنبعت…";
    const res = await rpc("followup_submit", { p_code: code, p_phone: phone, p_answers: A });
    btn.disabled = false;
    if (!res || !res.ok) {
      const box = $("#fuErr2"); box.classList.add("on");
      box.textContent = res && res.error === "rate_limited" ? "محاولات كتير. استنى ربع ساعة وجرب تاني." : "مش عرفنا نبعت دلوقتي. جرّب تاني بعد شوية.";
      btn.textContent = "ابعت متابعة " + monthName(month);
      return;
    }
    months = res.months || months;
    view.innerHTML = `<section class="card done">
      <div class="tick">✅</div>
      <h2>وصلت للكوتش</h2>
      <p>شكراً ${esc(name)}. متابعة ${esc(monthName(res.month || month))} وصلت، والكوتش هيقراها ويظبط الشهر الجاي على أساسها.</p>
      ${months.length ? `<div class="months" style="justify-content:center">${months.map((m) => `<span>✓ ${esc(monthName(m))}</span>`).join("")}</div>` : ""}
      <p class="sub" style="margin-top:14px">تقدر تدخل تاني بنفس الكود في أي وقت لو حبيت تعدل الشهر ده.</p>
    </section>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  try { code = localStorage.getItem(LS) || ""; } catch (e) { }
  phone = "";   /* the phone is typed each time on purpose: it is the second key */
  gate("");
})();
