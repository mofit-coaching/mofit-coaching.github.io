/* ======================================================================
   MO FIT — المتابعة الشهرية (coach side)
   Additive module like intake-desk.js: one coach-only tab «المتابعة», routed
   through viewHome. Reads profiles.followup_code and followup_entries (coach RLS).
     - every client with their permanent code, ready to copy or send on WhatsApp
     - how many months they have sent and which month was last
     - opening a client shows every month newest-first, nothing overwritten
     - a flag on any code that is being hammered or is locked out (5 failed
       attempts in 24h, counted in the database by followup_attempt_summary)
   The public page is /followup (followup-form.js).
   ====================================================================== */
(function () {
  if (typeof S === "undefined" || typeof tabs !== "function" || typeof sb === "undefined") return;
  "use strict";

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const ar = (n) => String(n).replace(/\d/g, (d) => AR[+d]);
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (m) => { const p = String(m || "").split("-"); return (MONTHS[(+p[1] || 1) - 1] || "") + " " + ar(p[0] || ""); };
  const PAGE = (location.origin || "https://mofit-coaching.github.io") + "/followup";
  const digits = (s) => String(s || "").replace(/[^\d]/g, "");

  let clients = null, entries = null, watch = null, busy = false;

  async function load(force) {
    if (clients && entries && watch && !force) return;
    const [p, e, a] = await Promise.all([
      sb.from("profiles").select("id,full_name,client_no,followup_code,phone,active,role").eq("role", "client").order("client_no"),
      sb.from("followup_entries").select("*").order("month", { ascending: false }).limit(500),
      sb.rpc("followup_attempt_summary")
    ]);
    clients = p.data || [];
    entries = e.data || [];
    watch = {};
    ((a && a.data) || []).forEach((r) => {
      const k = String((r && r.code) || "").toUpperCase();
      if (k) watch[k] = { n: Number(r.attempts) || 0, locked: !!r.locked };
    });
  }

  /* failed attempts in the last 24h for one code, from followup_attempt_summary */
  const watchOf = (code) => (watch || {})[String(code || "").toUpperCase()] || null;

  /* filled chips: solid colour + fixed text colour, so they read the same on
     the light paper theme and the dark one (the theme vars flip to pale reds) */
  function flagPill(w) {
    if (!w) return "";
    if (w.locked) return `<span class="pill" style="background:#DC2626;color:#fff">🔒 الكود مقفول · ${ar(w.n)} محاولة غلط</span>`;
    return `<span class="pill" style="background:#F59E0B;color:#1A1207">⚠️ ${ar(w.n)} محاولات غلط</span>`;
  }
  const flagChip = (txt, locked) => `<span class="pill" style="background:${locked ? "#DC2626" : "#F59E0B"};color:${locked ? "#fff" : "#1A1207"}">${txt}</span>`;

  const byClient = (id) => (entries || []).filter((x) => x.client_id === id);

  function waLink(c, code) {
    const d = digits(c.phone || "");
    const num = d ? (d.startsWith("0") ? "2" + d : d.startsWith("20") ? d : "20" + d) : "";
    const msg = "أهلاً " + String(c.full_name || "").split(" ")[0] + " 👋\nدي متابعة MO FIT الشهرية. ادخل من هنا:\n" + PAGE
      + "\n\nكودك: " + code
      + "\nولازم تكتب معاه نفس رقم التليفون اللي انت بعتّهولي، عشان الصفحة تتأكد إنه انت.";
    return num ? "https://wa.me/" + num + "?text=" + encodeURIComponent(msg) : "https://wa.me/?text=" + encodeURIComponent(msg);
  }

  function clientRow(c) {
    const list = byClient(c.id);
    const last = list[0];
    return `<div style="padding:12px 2px;border-top:1px solid rgba(148,163,184,.18)">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <b style="font-size:.98rem">${esc(c.full_name || "بدون اسم")}</b>
        <span class="pill ${c.active ? "good" : "navy"}">${c.active ? "مفعّل" : "مستني"}</span>
        <span class="pill">${list.length ? ar(list.length) + " متابعة" : "مفيش متابعة"}</span>
        ${last ? `<span class="pill acc">آخر شهر: ${esc(monthName(last.month))}</span>` : ""}
        ${flagPill(watchOf(c.followup_code))}
      </div>
      <div style="margin-top:7px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <code style="direction:ltr;font:700 .82rem/1 ui-monospace,monospace;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)">${esc(c.followup_code || "—")}</code>
        <button class="btn sm navy" data-copy="${esc(c.followup_code || "")}">📋 نسخ</button>
        <a class="btn sm primary" target="_blank" rel="noopener" href="${esc(waLink(c, c.followup_code || ""))}">💬 ابعتله</a>
        ${list.length ? `<button class="btn sm" data-open="${esc(c.id)}">📄 شوف المتابعات</button>` : ""}
      </div>
      ${c.phone ? "" : `<div style="margin-top:7px;display:flex;gap:7px;align-items:center;flex-wrap:wrap">
        <span class="pill acc">مفيش رقم مسجل — الكود مش هيفتح من غيره</span>
        <input data-phone="${esc(c.id)}" placeholder="01xxxxxxxxx" inputmode="tel" style="flex:1;min-width:130px;padding:9px 11px;border-radius:10px;background:rgba(8,13,26,.6);border:1px solid rgba(255,255,255,.16);color:#fff;font-size:.85rem">
        <button class="btn sm primary" data-savephone="${esc(c.id)}">حفظ الرقم</button>
      </div>`}
    </div>`;
  }

  function detailHTML(c) {
    const list = byClient(c.id);
    const block = (e) => {
      const rows = [
        ["الوزن", e.weight_kg ? e.weight_kg + " كجم" : ""],
        ["محيط الوسط", e.waist_cm ? e.waist_cm + " سم" : ""],
        ["أيام تمرين/أسبوع", e.train_days != null ? ar(e.train_days) : ""],
        ["أيام التزام بالأكل", e.diet_days != null ? ar(e.diet_days) : ""],
        ["الطاقة", e.energy != null ? ar(e.energy) + "/٥" : ""],
        ["الجوع", e.hunger != null ? ar(e.hunger) + "/٥" : ""],
        ["النوم", e.sleep_hours || ""],
        ["التوتر", e.stress || ""],
        ["وجع", e.pain || ""],
        ["مكان الوجع", e.pain_where || ""],
        ["أحسن حاجة", e.proud || ""],
        ["أصعب حاجة", e.struggle || ""],
        ["أسئلة", e.questions || ""]
      ].filter((r) => r[1] !== "" && r[1] != null);
      return `<div style="margin-top:14px;border:1px solid rgba(148,163,184,.2);border-radius:14px;padding:12px">
        <div style="font:800 .92rem/1.3 Changa,sans-serif;margin-bottom:6px">🗓 ${esc(monthName(e.month))}</div>
        ${rows.map(([k, v]) => `<div style="display:flex;gap:10px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.1);font-size:.83rem">
          <span style="flex:0 0 40%;opacity:.62">${esc(k)}</span><span style="flex:1;font-weight:600;white-space:pre-wrap">${esc(v)}</span></div>`).join("")}
      </div>`;
    };
    return `<div class="card-h"><div class="ic acc">🗓</div><h2>${esc(c.full_name || "")}<small>${esc(c.followup_code || "")} · ${ar(list.length)} متابعة</small></h2></div>
      ${list.length ? list.map(block).join("") : '<p class="hint">لسه مفيش متابعات من العميل ده.</p>'}`;
  }

  async function render(el) {
    el.innerHTML = `<div class="card"><div class="card-h"><div class="ic acc">🗓</div><h2>المتابعة الشهرية<small>كل عميل بكوده، ومتابعاته شهر بشهر</small></h2></div>
      <p class="hint" style="margin:0 0 10px">ابعت لكل عميل كوده، وهو بيدخل بيه على صفحة المتابعة ويسجل شهره. كل شهر بيتحفظ لوحده ومش بيغطي اللي قبله.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><a class="btn sm navy" href="followup" target="_blank" rel="noopener" style="text-align:center">👁 شوف الصفحة</a><button class="btn sm navy" id="fuCopyLink">🔗 انسخ لينك المتابعة</button></div>
      <div id="fuList" style="margin-top:8px"><p class="hint">بيتم التحميل…</p></div></div>`;
    el.querySelector("#fuCopyLink").onclick = () => navigator.clipboard.writeText(PAGE).then(() => toast("✓ اتنسخ: " + PAGE)).catch(() => toast(PAGE));
    if (busy) return;
    busy = true; await load(true); busy = false;
    const box = el.querySelector("#fuList"); if (!box) return;
    const withCode = (clients || []).filter((c) => c.followup_code);
    const sent = withCode.filter((c) => byClient(c.id).length).length;
    const hits = withCode.map((c) => watchOf(c.followup_code)).filter(Boolean);
    const lockedN = hits.filter((w) => w.locked).length;
    const alert = hits.length
      ? `<div style="margin:8px 0 2px;padding:10px 12px;border-radius:12px;background:rgba(220,38,38,.08);border:1px solid rgba(220,38,38,.32);border-inline-start:4px solid #DC2626">
          ${flagChip(lockedN ? "🔒 " + ar(lockedN) + " كود مقفول دلوقتي" : "⚠️ في أكواد بتتحاول غلط", !!lockedN)}
          <div style="font-size:.78rem;opacity:.78;margin-top:4px;line-height:1.5">الكود بيقفل لوحده بعد ${ar(5)} محاولات غلط في ${ar(24)} ساعة، وبيرجع يفتح تاني لوحده بعدها. صاحب الكود المقفول مش هيقدر يفتح صفحة المتابعة لحد ما الوقت يعدي.</div>
        </div>`
      : "";
    box.innerHTML = `<div class="pill navy" style="margin-bottom:4px">${ar(withCode.length)} عميل · ${ar(sent)} بعتوا متابعة</div>` + alert + withCode.map(clientRow).join("");
    box.querySelectorAll("[data-copy]").forEach((b) => {
      b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast("✓ اتنسخ")).catch(() => toast(b.dataset.copy));
    });
    box.querySelectorAll("[data-savephone]").forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.savephone;
        const inp = box.querySelector('[data-phone="' + id + '"]');
        const v = (inp.value || "").trim();
        if (v.replace(/\D/g, "").length < 8) return toast("الرقم مش صحيح");
        b.disabled = true;
        const { error } = await sb.from("profiles").update({ phone: v }).eq("id", id);
        b.disabled = false;
        if (error) return toast("تعذر الحفظ");
        toast("✓ اتسجل"); await load(true); render(el);
      };
    });
    box.querySelectorAll("[data-open]").forEach((b) => {
      b.onclick = () => {
        const c = (clients || []).find((x) => x.id === b.dataset.open);
        if (c) openSheet(detailHTML(c));
      };
    });
  }

  window.FOLLOWUP_DESK = { render, load };

  const _t = tabs;
  tabs = function () {
    const t = _t();
    if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client && !t.some((x) => x[0] === "followup")) {
      const i = t.findIndex((x) => x[0] === "intake");
      t.splice(i >= 0 ? i + 1 : 0, 0, ["followup", "المتابعة"]);
    }
    return t;
  };
  if (typeof ICON !== "undefined") ICON.followup = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="M8 15h3M8 18h7"/></svg>';
  const _v = viewHome;
  viewHome = async function (el) {
    if (typeof S !== "undefined" && S.me && S.me.role === "coach" && !S.client && S.tab === "followup") return render(el);
    return _v.apply(this, arguments);
  };
})();
