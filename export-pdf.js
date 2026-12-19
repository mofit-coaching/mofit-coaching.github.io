/* ======================================================================
   MOFIT — تصدير البرنامج وخطة الأكل PDF (كوتش)
   - زرار واحد للعميل: PDF للتمرين وPDF للتغذية، بهوية MO FIT، عربي RTL،
     غلاف فيه اللوجو وخط النبض (نفس مسار الموقع، ثابت).
   - كل يوم تمرين في صفحة، وكل وجبة متقسمة على صفحة واحدة (مفيش تقسيم).
   - اسم الملف: W-001-14122026-محمد.pdf / D-001-14122026-محمد.pdf
   - رقم العميل ثابت ومتسلسل من profiles.client_no.
   - الحفظ: لو المتصفح بيدعم File System Access بنسأله مرة واحدة على فولدر
     وبنحفظ فيه على طول؛ لو مش متاح بننزّل الملف عادي.
   - البيانات بتتقري لحظة التصدير من قاعدة البيانات، مش نسخة قديمة.
   ====================================================================== */
(function () {
  if (window.mofitExport) return;
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = m => (typeof toast === "function" ? toast(m) : null);
  const num = v => (v == null || v === "" || isNaN(+v)) ? null : +v;

  const NAVY = "#0B1220", NAVY2 = "#111C31", ACC = "#F97316", ACC2 = "#FB923C", INK = "#0F172A", SLATE = "#64748B", SOFT = "#E2E8F0";
  const LOGO = "graffiti/logo-big.webp?v=metali1";
  const ECG = "M10 65 H110 L124 30 L142 100 L158 48 L170 65 H310";
  const PAGE_W = 794, PAGE_H = 1123, PAD = 40;

  const css = `
.xp-wrap{position:absolute;left:-99999px;top:0;width:${PAGE_W}px}
.xp-page{width:${PAGE_W}px;height:${PAGE_H}px;background:#0B1220;position:relative;overflow:hidden;
  font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;color:#E2E8F0;direction:rtl;box-sizing:border-box;padding:${PAD}px}
.xp-page *{box-sizing:border-box}
.xp-cover{background:radial-gradient(120% 70% at 50% 0,#16233C 0,${NAVY} 55%,#05070D 100%);color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:0 60px}
.xp-cover img{width:300px;max-width:78%;filter:drop-shadow(0 18px 40px rgba(0,0,0,.55))}
.xp-ecg{width:320px;margin:26px auto 0}
.xp-cover h1{font-family:"IBM Plex Sans Arabic",sans-serif;font-size:34px;margin:34px 0 6px;font-weight:700;letter-spacing:0;direction:rtl;unicode-bidi:plaintext}
.xp-cover .who{font-size:20px;color:#FDBA74;font-weight:700;margin-top:6px}
.xp-cover .meta{font-size:13px;color:#94A3B8;margin-top:14px;line-height:1.9}
.xp-cover .no{position:absolute;top:34px;right:44px;font-size:13px;color:#94A3B8}
.xp-cover .tag{position:absolute;bottom:40px;left:0;right:0;font-size:11px;color:#64748B;letter-spacing:.18em}
.xp-hd{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid ${ACC};padding-bottom:10px;margin-bottom:16px}
.xp-hd b{font-family:Outfit,sans-serif;font-size:22px;letter-spacing:.5px;color:#fff}
.xp-hd b i{color:${ACC};font-style:normal}
.xp-hd small{display:block;color:#94A3B8;font-size:11px;font-weight:600}
.xp-hd .r{text-align:left;font-size:12px;color:#94A3B8}
.xp-hd .r b{display:block;font-size:14px;color:#fff;font-family:inherit}
.xp-day{margin-bottom:14px;border:1px solid rgba(255,255,255,.09);border-radius:14px;overflow:hidden;break-inside:avoid;background:#111C31}
.xp-day>h2{margin:0;background:linear-gradient(90deg,#182742,#111C31);border-bottom:1px solid rgba(249,115,22,.4);padding:9px 14px;font-size:14.5px;display:flex;justify-content:space-between;align-items:center;color:#FDBA74}
.xp-day>h2 span{font-size:11px;color:#94A3B8;font-weight:700}
table.xp-t{width:100%;border-collapse:collapse;font-size:11.5px}
table.xp-t th{background:#0E1A2D;color:#94A3B8;font-size:10.5px;font-weight:700;padding:6px 8px;text-align:right;border-bottom:1px solid rgba(255,255,255,.09)}
table.xp-t td{padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:top;color:#E2E8F0}
.xp-page table.xp-t td,.xp-page table.xp-t td.xp-ex{background:transparent !important;color:#E2E8F0 !important;border-radius:0 !important;box-shadow:none !important}
.xp-page table.xp-t th{background:#0E1A2D !important;color:#94A3B8 !important;border-radius:0 !important}
table.xp-t tr:last-child td{border-bottom:0}
table.xp-t td.xp-n{text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}
table.xp-t td.xp-ex{font-weight:700;color:#fff !important}
table.xp-t td .xp-sub{display:block;color:#94A3B8;font-weight:500;font-size:10.5px;margin-top:2px}
.xp-wu{background:#0E1A2D;border-top:1px dashed rgba(255,255,255,.12);padding:8px 14px;font-size:11px;color:#CBD5E1;line-height:1.8}
.xp-wu b{color:#FDBA74}
.xp-meal{border:1px solid rgba(255,255,255,.09);border-radius:14px;overflow:hidden;margin-bottom:12px;break-inside:avoid;background:#111C31}
.xp-meal>h2{margin:0;background:linear-gradient(90deg,#182742,#111C31);border-bottom:1px solid rgba(249,115,22,.4);padding:8px 14px;font-size:13.5px;display:flex;justify-content:space-between;color:#FDBA74}
.xp-meal>h2 span{font-size:11px;color:#94A3B8;font-weight:700}
.xp-dayhead{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(249,115,22,.45);background:linear-gradient(90deg,rgba(249,115,22,.18),rgba(249,115,22,.04));border-radius:12px;padding:9px 14px;margin:2px 0 10px;color:#FDBA74;font-size:15px}
.xp-dayhead span{font-size:11px;color:#94A3B8;font-weight:700}
.xp-tot{display:flex;gap:8px;margin:0 0 14px}
.xp-tot div{flex:1;border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:8px;text-align:center;background:#111C31}
.xp-tot b{display:block;font-size:16px;color:#FB923C}
.xp-tot span{font-size:10.5px;color:#94A3B8}
.xp-ft{position:absolute;bottom:18px;left:0;right:0;text-align:center;font-size:10px;color:#64748B}
.xp-pn{position:absolute;bottom:18px;left:44px;font-size:10px;color:#94A3B8;direction:ltr}
`;

  function injectCss() {
    if (document.getElementById("xpCss")) return;
    const st = document.createElement("style"); st.id = "xpCss"; st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- أدوات ---------- */
  const dmy = d => { const x = d || new Date(); return String(x.getDate()).padStart(2, "0") + String(x.getMonth() + 1).padStart(2, "0") + x.getFullYear(); };
  const arDate = d => (d || new Date()).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
  const firstName = s => String(s || "عميل").trim().split(/\s+/)[0] || "عميل";
  const clientNo = p => (p && p.client_no != null) ? +p.client_no : null;
  const noStr = p => { const n = clientNo(p); return n == null ? "000" : String(n).padStart(3, "0"); };
  const fileName = (kind, p) => `${kind}-${noStr(p)}-${dmy()}-${firstName(p.full_name)}.pdf`;
  const N = (v, d) => (v == null || v === "" || isNaN(+v)) ? "—" : (+v).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });

  const cover = (kind, title, p, sub) => `<div class="xp-page xp-cover">
      <div class="no">${kind}-${noStr(p)}</div>
      <img src="${LOGO}" alt="MO FIT" crossorigin="anonymous">
      <svg class="xp-ecg" viewBox="0 0 320 130" aria-hidden="true"><path d="${ECG}" fill="none" stroke="#FF6B1A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h1>${esc(title)}</h1>
      <div class="who">${esc(p.full_name || "")}</div>
      <div class="meta">${esc(sub || "")}<br>${esc(arDate())} · كود العميل ${noStr(p)}</div>
      <div class="tag">MO FIT · COACHING</div>
    </div>`;

  const header = (p, sub) => `<div class="xp-hd"><div><b>MO<i>FIT</i></b><small>${esc(sub)}</small></div>
      <div class="r"><b>${esc(p.full_name || "")}</b>${noStr(p)} · ${esc(arDate())}</div></div>`;

  /* ---------- بناء صفحات التمرين ---------- */
  function workoutPages(p, days, plan) {
    const pages = [];
    const wrap = document.createElement("div"); wrap.className = "xp-wrap";
    document.body.appendChild(wrap);
    const newPage = () => {
      const el = document.createElement("div"); el.className = "xp-page";
      el.innerHTML = header(p, "برنامج التمرين") + `<div class="xp-body"></div>`;
      wrap.appendChild(el); pages.push(el); return el.querySelector(".xp-body");
    };
    let body = newPage();
    const fit = el => {
      const used = body.getBoundingClientRect().height;
      const need = el.getBoundingClientRect().height;
      return used + need <= PAGE_H - PAD * 2 - 40;
    };
    days.forEach(d => {
      const exs = d.exs;
      const rows = exs.map((e, i) => `<tr>
          <td class="xp-n">${i + 1}</td>
          <td class="xp-ex">${esc(e.name)}${e.notes ? `<span class="xp-sub">${esc(e.notes)}</span>` : ""}</td>
          <td class="xp-n">${N(e.sets)}</td>
          <td class="xp-n">${esc(e.target_reps || "—")}</td>
          <td class="xp-n">${esc(e.target_rir || "—")}</td>
          <td class="xp-n">${e.rest_sec ? N(e.rest_sec) + " ث" : "—"}</td>
          <td class="xp-n">${esc(e.tempo || "—")}</td>
        </tr>`).join("");
      const wu = plan ? plan[d.day] : null;
      const wuHtml = wu ? `<div class="xp-wu"><b>إحماء اليوم:</b> ${esc(wu.map(x => x.n + (x.d ? " (" + x.d + ")" : "")).join(" · "))}</div>` : "";
      const block = document.createElement("div");
      block.className = "xp-day";
      block.innerHTML = `<h2><b>يوم ${d.day}${d.label ? " · " + esc(d.label) : ""}</b><span>${exs.length} تمرين · ${exs.reduce((a, e) => a + (+e.sets || 0), 0)} مجموعة</span></h2>
        <table class="xp-t"><tr><th style="width:26px">#</th><th>التمرين</th><th style="width:44px">مجموعات</th><th style="width:58px">عدات</th><th style="width:40px">RIR</th><th style="width:56px">راحة</th><th style="width:58px">تمبو</th></tr>${rows}</table>${wuHtml}`;
      body.appendChild(block);
      if (!fit(block)) { block.remove(); body = newPage(); body.appendChild(block); }
    });
    wrap.remove();
    return pages;
  }

  /* ---------- بناء صفحات التغذية ---------- */
  /* الخطة ممكن تكون ليومين: يوم تمرين ويوم راحة. كل يوم بيتطبع لوحده
     بأكله وبإجماليه وبعنوانه، فالصفحة بتقول للعميل هو بياكل أنهي واحد. */
  function dietPages(p, plan) {
    const pages = [];
    const wrap = document.createElement("div"); wrap.className = "xp-wrap";
    document.body.appendChild(wrap);
    const newPage = () => {
      const el = document.createElement("div"); el.className = "xp-page";
      el.innerHTML = header(p, "خطة التغذية") + `<div class="xp-body"></div>`;
      wrap.appendChild(el); pages.push(el); return el.querySelector(".xp-body");
    };
    let body = newPage();
    const meals = Math.max(1, Math.min(+p.meals_per_day || 3, 8));
    const fit = el => body.getBoundingClientRect().height + el.getBoundingClientRect().height <= PAGE_H - PAD * 2 - 40;
    const typeOf = i => (typeof planType === "function" ? planType(i) : (i.day_type === "rest" ? "rest" : "train"));
    const groups = [["train", plan.filter(i => typeOf(i) === "train")], ["rest", plan.filter(i => typeOf(i) === "rest")]];
    let started = false;
    groups.forEach(([kind, rows]) => {
      if (!rows.length) return;
      if (started) body = newPage();
      started = true;
      const t = (typeof targets === "function") ? targets(p, kind) : {};
      const tot = { kcal: 0, P: 0, C: 0, F: 0 };
      rows.forEach(i => { tot.kcal += +i.kcal || 0; tot.P += +i.protein || 0; tot.C += +i.carbs || 0; tot.F += +i.fat || 0; });
      const dayHead = document.createElement("div");
      dayHead.className = "xp-dayhead";
      dayHead.innerHTML = `<b>${kind === "rest" ? "يوم راحة" : "يوم تمرين"}</b><span>${rows.length} صنف · ${N(tot.kcal)} سعرة</span>`;
      body.appendChild(dayHead);
      const totEl = document.createElement("div");
      totEl.className = "xp-tot";
      totEl.innerHTML = `<div><b>${N(tot.kcal)}</b><span>سعر${t.kcal ? " · الهدف " + N(t.kcal) : ""}</span></div>
        <div><b>${N(tot.P)}</b><span>بروتين${t.P ? " · " + N(t.P) : ""}</span></div>
        <div><b>${N(tot.C)}</b><span>كارب${t.C ? " · " + N(t.C) : ""}</span></div>
        <div><b>${N(tot.F)}</b><span>دهون${t.F ? " · " + N(t.F) : ""}</span></div>`;
      body.appendChild(totEl);
      const maxMeal = Math.max(meals, ...rows.map(i => +i.meal_no || 1));
      for (let m = 1; m <= maxMeal; m++) {
        const mp = rows.filter(i => +i.meal_no === m); if (!mp.length) continue;
        const s = mp.reduce((a, i) => ({ kcal: a.kcal + (+i.kcal || 0) }), { kcal: 0 });
        const block = document.createElement("div");
        block.className = "xp-meal";
        block.innerHTML = `<h2><b>${esc((typeof mealName === "function" ? mealName(p, m) : "وجبة " + m))}</b><span>${N(s.kcal)} سعرة</span></h2>
          <table class="xp-t"><tr><th>الصنف</th><th style="width:74px">الكمية</th><th style="width:52px">سعرات</th><th style="width:46px">بروتين</th><th style="width:44px">كارب</th><th style="width:44px">دهون</th></tr>
          ${mp.map(i => `<tr><td>${esc(i.food_name)}${i.notes ? `<span class="xp-sub">${esc(i.notes)}</span>` : ""}</td><td class="xp-n">${N(i.qty, 2)} ${esc(i.unit || "جم")}</td><td class="xp-n">${N(i.kcal)}</td><td class="xp-n">${N(i.protein, 1)}</td><td class="xp-n">${N(i.carbs, 1)}</td><td class="xp-n">${N(i.fat, 1)}</td></tr>`).join("")}</table>`;
        body.appendChild(block);
        if (!fit(block)) { block.remove(); body = newPage(); body.appendChild(block); }
      }
    });
    wrap.remove();
    return pages;
  }

  /* ---------- تحويل الصفحات لـ PDF ---------- */
  async function loadLibs() {
    const get = src => new Promise((res, rej) => {
      if (document.querySelector(`script[src="${src}"]`)) return res();
      const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    await get("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
    await get("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js");
    if (!window.html2canvas || !(window.jspdf && window.jspdf.jsPDF)) throw new Error("libs");
  }

  async function waitForPdfFonts() {
    if (!document.fonts || !document.fonts.load) return;
    await document.fonts.load('700 34px "IBM Plex Sans Arabic"', "برنامج التمرين");
    await document.fonts.load('600 14px "IBM Plex Sans Arabic"', "خطة التغذية");
    await document.fonts.load('400 16px "IBM Plex Sans Arabic"', "خطة التغذية");
    await document.fonts.ready;
  }

  async function pagesToPdf(pages, name, btn) {
    await loadLibs();
    await waitForPdfFonts();
    const holder = document.createElement("div");
    holder.className = "xp-wrap"; holder.style.left = "0"; holder.style.top = "0"; holder.style.opacity = "0";
    holder.style.position = "fixed"; holder.style.pointerEvents = "none"; holder.style.zIndex = "-1";
    document.body.appendChild(holder);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    for (let i = 0; i < pages.length; i++) {
      const clone = pages[i].cloneNode(true);
      const ft = document.createElement("div"); ft.className = "xp-ft"; ft.textContent = "MO FIT · " + (S.client && S.client.full_name ? S.client.full_name : "");
      const pn = document.createElement("div"); pn.className = "xp-pn"; pn.textContent = (i + 1) + " / " + pages.length;
      clone.appendChild(ft); clone.appendChild(pn);
      holder.appendChild(clone);
      if (btn) btn.textContent = `بجهّز الصفحة ${i + 1} من ${pages.length}…`;
      await new Promise(r => setTimeout(r, 30));
      const canvas = await window.html2canvas(clone, { scale: 2, backgroundColor: "#0B1220", useCORS: true, logging: false });
      const img = canvas.toDataURL("image/jpeg", 0.92);
      if (i) pdf.addPage();
      pdf.addImage(img, "JPEG", 0, 0, 210, 297);
      clone.remove();
    }
    holder.remove();
    const blob = pdf.output("blob");
    return { blob: blob, name: name };
  }

  /* ---------- الحفظ: فولدر محفوظ / اختيار ملف / تنزيل ---------- */
  const DB = "mofitExportDB", STORE = "dirs";
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(STORE); } catch (e) { } };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function dirGet() { try { const db = await idb(); return await new Promise(res => { const t = db.transaction(STORE, "readonly").objectStore(STORE).get("folder"); t.onsuccess = () => res(t.result || null); t.onerror = () => res(null); }); } catch (e) { return null; } }
  async function dirSet(h) { try { const db = await idb(); await new Promise(res => { const t = db.transaction(STORE, "readwrite").objectStore(STORE).put(h, "folder"); t.onsuccess = res; t.onerror = res; }); } catch (e) { } }
  async function dirClear() { try { const db = await idb(); await new Promise(res => { const t = db.transaction(STORE, "readwrite").objectStore(STORE).delete("folder"); t.onsuccess = res; t.onerror = res; }); } catch (e) { } }

  const canFolder = () => typeof window.showDirectoryPicker === "function";
  const canFile = () => typeof window.showSaveFilePicker === "function";

  async function pickFolder() {
    if (!canFolder()) return say("المتصفح ده مش بيدعم اختيار فولدر. الملفات هتنزل في Downloads عادي.");
    try {
      const h = await window.showDirectoryPicker({ mode: "readwrite", id: "mofit-pdf" });
      const ok = await h.queryPermission({ mode: "readwrite" });
      if (ok !== "granted") { const r = await h.requestPermission({ mode: "readwrite" }); if (r !== "granted") return say("محتاج إذن الكتابة في الفولدر"); }
      await dirSet(h);
      say("✓ الفولدر اتحفظ: " + h.name);
      refreshCard();
    } catch (e) { }
  }

  async function save(blob, name) {
    if (canFolder()) {
      const h = await dirGet();
      if (h) {
        try {
          const perm = await h.queryPermission({ mode: "readwrite" });
          const p2 = perm === "granted" ? "granted" : await h.requestPermission({ mode: "readwrite" });
          if (p2 === "granted") {
            const fh = await h.getFileHandle(name, { create: true });
            const w = await fh.createWritable(); await w.write(blob); await w.close();
            return { where: "folder", label: h.name };
          }
        } catch (e) { }
      }
    }
    if (canFile()) {
      try {
        const fh = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: "PDF", accept: { "application/pdf": [".pdf"] } }] });
        const w = await fh.createWritable(); await w.write(blob); await w.close();
        return { where: "file", label: fh.name };
      } catch (e) { if (e && e.name === "AbortError") return { where: "abort" }; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
    return { where: "download", label: name };
  }

  /* ---------- قراءة البيانات لحظة التصدير ---------- */
  async function loadLive(p) {
    const [pe, di, pr] = await Promise.all([
      sb.from("program_exercises").select("*").eq("client_id", p.id).order("day_no").order("position"),
      sb.from("diet_plan_items").select("*").eq("client_id", p.id).order("meal_no").order("position"),
      sb.from("profiles").select("*").eq("id", p.id).single()
    ]);
    if (pe.error) throw pe.error;
    const live = pr.data || p;
    const prog = pe.data || [], diet = di.error ? [] : (di.data || []);
    const byDay = {};
    prog.forEach(e => { (byDay[e.day_no] = byDay[e.day_no] || []).push(e); });
    const days = Object.keys(byDay).sort((a, b) => a - b).map(d => ({ day: +d, label: (byDay[d][0] || {}).day_label || "", exs: byDay[d] }));
    let plan = null;
    if (window.mofitWarmup) {
      plan = {};
      days.forEach(d => {
        try {
          const W = window.mofitWarmup.planFor(live, d.exs, d.day);
          plan[d.day] = W.stored ? W.stored.items : (W.blocks || []).reduce((a, b) => a.concat(b.items.map(([k, n, dd]) => ({ n: n, d: dd }))), []);
        } catch (e) { }
      });
    }
    return { live: live, days: days, diet: diet, plan: plan };
  }

  /* ---------- الواجهة ---------- */
  function cardHTML(p) {
    const no = clientNo(p);
    return `<div class="card-h"><div class="ic acc">📄</div><h2>تصدير للعميل PDF<small>${no != null ? "كود العميل " + noStr(p) : "كود العميل لسه مش متحدد"}</small></h2></div>
      <p class="hint" style="margin:0 0 10px">بيتصدّر من البرنامج والخطة الحالية لحظة الضغط. الملفات: <b dir="ltr">W-${noStr(p)}-${dmy()}-${esc(firstName(p.full_name))}.pdf</b> و<b dir="ltr">D-${noStr(p)}-${dmy()}-${esc(firstName(p.full_name))}.pdf</b></p>
      <div class="row">
        <button class="btn primary grow" id="xpW">📄 برنامج التمرين</button>
        <button class="btn navy grow" id="xpD">🥗 خطة الأكل</button>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="btn grow" id="xpPreviewW">👁 معاينة التمرين</button>
        <button class="btn grow" id="xpPreviewD">👁 معاينة الأكل</button>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="btn grow" id="xpFolder">${canFolder() ? "📁 اختار فولدر الحفظ (مرة واحدة)" : "📁 فولدر الحفظ غير متاح في المتصفح ده"}</button>
        <span class="hint grow" id="xpWhere" style="margin:0"></span>
      </div>
      <p class="hint" style="margin:8px 0 0">${canFolder() ? "لو اخترت فولدر، الملفات بتتحفظ فيه على طول. لو لأ، بتنزل في Downloads." : "المتصفح ده مش بيدعم اختيار فولدر، فالملفات هتنزل في Downloads."}</p>`;
  }

  function refreshCard() {
    const host = $("#xpCard"); if (!host) return;
    dirGet().then(h => {
      const w = $("#xpWhere");
      if (w) w.textContent = h ? "الفولدر المحفوظ: " + h.name : (canFolder() ? "مفيش فولدر محفوظ" : "");
    });
  }

  async function run(kind, btn) {
    const p = (typeof S !== "undefined" && S.client) ? S.client : null;
    if (!p) return say("افتح عميل الأول");
    const old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "بجهّز…"; }
    try {
      const d = await loadLive(p);
      const isW = kind === "W";
      if (isW && !d.days.length) { say("العميل ده مالوش برنامج لسه"); return; }
      if (!isW && !d.diet.length) { say("العميل ده مالوش خطة أكل لسه"); return; }
      injectCss();
      const pages = isW
        ? [htmlCover("برنامج التمرين", d.live, d.days.length + " أيام تدريب · " + (d.live.split_name || "")), ...workoutPages(d.live, d.days, d.plan)]
        : [htmlCover("خطة التغذية", d.live, dietSub(d)), ...dietPages(d.live, d.diet)];
      const name = fileName(kind, d.live);
      const out = await pagesToPdf(pages, name, btn);
      const res = await save(out.blob, name);
      if (res.where === "abort") say("اتلغى الحفظ");
      else if (res.where === "folder") say("✓ اتحفظ في فولدر " + res.label + " · " + name);
      else if (res.where === "file") say("✓ اتحفظ · " + name);
      else say("✓ اتنزّل في Downloads · " + name);
    } catch (e) {
      say("تعذر تجهيز الملف. جرّب تاني.");
      console.error(e);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = old; }
    }
  }

  const dietSub = d => {
    const typeOf = i => (typeof planType === "function" ? planType(i) : (i.day_type === "rest" ? "rest" : "train"));
    const tr = d.diet.filter(i => typeOf(i) === "train").length, rs = d.diet.filter(i => typeOf(i) === "rest").length;
    const parts = []; if (tr) parts.push("يوم تمرين"); if (rs) parts.push("يوم راحة");
    return (parts.join(" + ") || "خطة يومية") + " · " + N(+d.live.meals_per_day || 3) + " وجبات";
  };
  function htmlCover(title, p, sub) {
    const d = document.createElement("div");
    d.className = "xp-page xp-cover";
    d.innerHTML = `<div class="no">${noStr(p)}</div>
      <img src="${LOGO}" alt="MO FIT" crossorigin="anonymous">
      <svg class="xp-ecg" viewBox="0 0 320 130"><path d="${ECG}" fill="none" stroke="#FF6B1A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h1>${esc(title)}</h1><div class="who">${esc(p.full_name || "")}</div>
      <div class="meta">${esc(sub || "")}<br>${esc(arDate())} · كود العميل ${noStr(p)}</div>
      <div class="tag">MO FIT · COACHING</div>`;
    return d;
  }

  async function preview(kind) {
    const p = (typeof S !== "undefined" && S.client) ? S.client : null;
    if (!p) return say("افتح عميل الأول");
    const d = await loadLive(p);
    const isW = kind === "W";
    const pages = isW
      ? [htmlCover("برنامج التمرين", d.live, d.days.length + " أيام تدريب · " + (d.live.split_name || "")), ...workoutPages(d.live, d.days, d.plan)]
      : [htmlCover("خطة التغذية", d.live, dietSub(d)), ...dietPages(d.live, d.diet)];
    const w = window.open("", "_blank");
    if (!w) return say("المتصفح منع فتح نافذة المعاينة");
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(fileName(kind, d.live).replace(/\.pdf$/, ""))}</title>
      <link rel="stylesheet" href="${new URL("fonts.css", document.baseURI).href}">
      <style>${css} body{background:#0B1220;margin:0;padding:20px}.xp-wrap{position:static!important;left:auto!important;width:auto!important}
      .xp-page{margin:0 auto 18px;box-shadow:0 10px 30px rgba(0,0,0,.5)}</style></head><body>
      <div class="xp-wrap">${pages.map(x => x.outerHTML).join("")}</div></body></html>`);
    w.document.close();
  }

  function mount(host, p) {
    if (!host) return;
    host.innerHTML = cardHTML(p);
    refreshCard();
    $("#xpW").onclick = e => run("W", e.currentTarget);
    $("#xpD").onclick = e => run("D", e.currentTarget);
    $("#xpPreviewW").onclick = () => preview("W");
    $("#xpPreviewD").onclick = () => preview("D");
    $("#xpFolder").onclick = pickFolder;
  }

  window.mofitExport = { mount, run, preview, fileName, clientNo, noStr };
})();
