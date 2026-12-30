/* MOFIT screen bundle: train (build 20261230-lightstates1) */

/* ---- anims.js ---- */
;/* ======================================================================
   Mofit Lottie moments - lottie-web (MIT, vendored lottie.min.js).
   Animations are self-authored JSON (lottie-star.json, lottie-dumbbell.json),
   no external artwork, no license concerns.
   - scan(root): floating gold star badge on league winner cards
     (adds next to the crown SVG, never replaces it).
   - empty(root): rocking dumbbell on the rest-day empty state.
   Emoji/SVG stays as fallback when lottie/json is unavailable or the user
   prefers reduced motion.
   ====================================================================== */
(function(){
const MYV=((document.currentScript&&document.currentScript.src||"").split("?v=")[1]||"").split("&")[0];
if(!document.getElementById("mofit-lottie-css")){ const st=document.createElement("style"); st.id="mofit-lottie-css";
st.textContent=".lg-star{position:absolute;top:8px;inset-inline-start:8px;width:44px;height:44px;pointer-events:none;z-index:3;filter:drop-shadow(0 2px 8px rgba(255,179,0,.5))}.empty .big.lottie-on{width:72px;height:72px;margin:0 auto}"; document.head.appendChild(st); }
const cache={};
const rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function load(name){
  if(!cache[name]) cache[name]=fetch("lottie-"+name+".json").then(r=>r.ok?r.json():null).catch(()=>null);
  return cache[name];
}
let llib=0; const lcbs=[];
function ensureLottie(cb){
  if(typeof lottie!=="undefined") return cb();
  lcbs.push(cb);
  if(llib) return; llib=1;
  const s=document.createElement("script"); s.src="lottie.min.js"+(MYV?"?v="+MYV:"");
  s.onload=()=>{ llib=2; lcbs.splice(0).forEach(f=>{ try{f();}catch(_){ } }); };
  s.onerror=()=>{ llib=0; lcbs.length=0; };
  document.head.appendChild(s);
}
function mount(el,name,clear){
  if(!el||el.dataset.lt||rm()) return;
  if(typeof lottie==="undefined"){ el.dataset.lt="pending"; ensureLottie(()=>{ delete el.dataset.lt; mount(el,name,clear); }); return; }
  el.dataset.lt=name;
  load(name).then(data=>{
    if(!data||!el.isConnected) return;
    if(clear!==false) el.textContent="";
    el.classList.add("lottie-on");
    try{ lottie.loadAnimation({container:el,renderer:"svg",loop:true,autoplay:true,animationData:data}); }catch(e){}
  });
}
function scan(root){
  if(!root||!root.querySelectorAll) return;
  root.querySelectorAll(".lg-win").forEach(card=>{
    if(card.dataset.ltStar) return; card.dataset.ltStar="1";
    const s=document.createElement("span"); s.className="lg-star"; s.setAttribute("aria-hidden","true");
    card.appendChild(s); mount(s,"star");
  });
}
function empty(root){ const b=root&&root.querySelector?root.querySelector(".empty .big"):null; if(b) mount(b,"dumbbell"); }
window.mofitLottie={scan,empty,mount};
})();


/* ---- warmup2.js ---- */
;/* ======================================================================
   MOFIT — إحماء حسب عضلات اليوم (warm-up derived from the day's muscles)
   - العضلات بتتقرا من تمارين اليوم نفسه (muscleOf + muscleVol)، مش من
     تاج يدوي، فاليوم اللي فيه صدر وكتف بياخد إحماء صدر وكتف.
   - كل عضلة ليها بلوك: تحريك للمفصل + تنشيط، مع سبب مختصر.
   - الكوتش يقدر يعدّل إحماء أي يوم ويحفظه؛ الحفظ في profiles.warmup_plan
     على شكل {"1":{items:[{n,d}]}}، ولو مفيش حفظ بيظهر الافتراضي.
   - العميل بيشوفه في أول قسم التمرين بنفس شكل الكارت القديم (wu-*)،
     ونفس التوصيل (wireWarmup) شغال من غير تغيير.
   - مفيش إحماء بيكرر تمرين من تمارين اليوم، ومفيش أدوات غير وزن الجسم
     أو باند خفيف أو حاجة موجودة أصلاً في الجيم.
   ====================================================================== */
(function () {
  if (window.mofitWarmup) return;
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = m => (typeof toast === "function" ? toast(m) : null);
  const mColorOf = m => (typeof mColor === "function" ? mColor(m) : "#F97316");
  const niceOf = d => (typeof niceDate === "function" ? niceDate(d) : String(d || ""));

  /* ---------- مكتبة الإحماء لكل عضلة ---------- */
  const WARM = {
    "صدر": {
      mob: [["فتح الصدر ديناميكي على الحيطة", "10 لكل ناحية"], ["دوران أعلى الضهر على الجنب", "6 لكل ناحية"]],
      act: [["Scap push-up على الحيطة", "2 × 10"], ["فتح باند خفيف أمام الصدر", "15"]],
      why: "بيفتح الكتف الأمامي ويثبّت لوح الكتف قبل الضغط"
    },
    "ضهر": {
      mob: [["Cat-camel", "8 ببطء"], ["Thread the needle", "6 لكل ناحية"]],
      act: [["Band pull-apart", "2 × 15"], ["تعليق على العقلة مع سحب لوح الكتف", "8"]],
      why: "بيشغّل لوح الكتف عشان السحب يبقى من الضهر مش من الدراع"
    },
    "أكتاف": {
      mob: [["Band dislocates", "10"], ["دوائر دراع كبيرة", "10 لكل اتجاه"]],
      act: [["Band external rotation", "12 لكل دراع"], ["Prone Y على بنش مائل", "10"]],
      why: "بيجهّز الروتيتور كاف، وهو أكتر مفصل بيتصاب في الجيم"
    },
    "باي": {
      mob: [["دوران الكوع والرسغ", "10 لكل اتجاه"]],
      act: [["Band curl خفيف", "20"]],
      why: "بيدفّي وتر الكوع قبل الأوزان"
    },
    "تراي": {
      mob: [["إطالة التراي ديناميكية فوق الراس", "8 لكل دراع"]],
      act: [["Band pushdown خفيف", "20"]],
      why: "بيحمي الكوع في الضغط والتراي"
    },
    "أمامية": {
      mob: [["مرجحة الرجل قدام وورا", "10 لكل رجل"], ["Walking lunge مع رفع الدراع", "6 لكل رجل"]],
      act: [["سكوات بوزن الجسم بتمبو 3-1-1", "10"], ["قعدة سكوات ثابتة تحت", "20 ثانية"]],
      why: "بيفتح الحوض والكاحل وبيعلّم الجسم العمق الصح"
    },
    "خلفية/أرداف": {
      mob: [["World's greatest stretch", "4 لكل ناحية"], ["تبديل الحوض 90/90", "8"]],
      act: [["Glute bridge مع وقفة ثانيتين", "2 × 12"], ["مشي جانبي بباند", "10 خطوات لكل ناحية"]],
      why: "بيصحّي الجلوت والخلفية ويحمي أسفل الضهر في السحب والأوزان التقيلة"
    },
    "سمانة": {
      mob: [["Ankle rocks ناحية الحيطة", "10 لكل رجل"]],
      act: [["Pogo خفيف", "20"]],
      why: "مرونة الكاحل = سكوات أعمق وركبة أأمن"
    },
    "بطن": {
      mob: [["Cat-camel", "6"]],
      act: [["Dead bug", "8 لكل ناحية"], ["Plank مع شد البطن", "20-30 ثانية"]],
      why: "ثبات الجذع قبل أي حمل"
    }
  };
  const LOWER = new Set(["أمامية", "خلفية/أرداف", "سمانة"]);

  const norm = s => String(s || "").toUpperCase().replace(/\s+/g, " ").trim();

  /* ---------- الإحماء الافتراضي لليوم ---------- */
  function derived(p, exs) {
    const vol = (typeof muscleVol === "function") ? muscleVol(exs.map(e => [e.name, e.sets])) : {};
    const groups = Object.entries(vol).sort((a, b) => b[1] - a[1]).map(([m]) => m).filter(m => WARM[m]).slice(0, 4);
    const tot = Object.values(vol).reduce((a, b) => a + b, 0) || 1;
    const lowShare = groups.reduce((a, m) => a + (LOWER.has(m) ? vol[m] : 0), 0) / tot;
    const raise = lowShare > 0.6
      ? ["عجلة ثابتة أو مشي على ميل", "4 دقايق لحد ما الجسم يدفى ويتعرّق خفيف"]
      : lowShare < 0.3
        ? ["مشي سريع أو دراجة + دوائر دراعات", "4 دقايق لحد ما النفس يسرع شوية"]
        : ["أي كارديو خفيف (مشي/دراجة/إليبتكال)", "4 دقايق للجسم كله"];
    const working = new Set(exs.map(e => norm(e.name)));
    const seen = new Set();
    const blocks = groups.map((m, i) => {
      const w = WARM[m];
      const picks = [];
      const push = (tag, x) => { if (working.has(norm(x[0])) || seen.has(norm(x[0]))) return; seen.add(norm(x[0])); picks.push([tag, x[0], x[1]]); };
      w.mob.slice(0, i === 0 ? 2 : 1).forEach(x => push("mob", x));
      w.act.slice(0, i === 0 ? 2 : 1).forEach(x => push("act", x));
      return { m, why: w.why, items: picks };
    }).filter(b => b.items.length);
    const items = blocks.reduce((a, b) => a + b.items.length, 0);
    return { vol, groups, raise, blocks, mins: Math.round(4 + items * 0.6), custom: false };
  }

  /* ---------- المحفوظ من الكوتش ---------- */
  function stored(p, day) {
    const all = (p && p.warmup_plan) || null;
    const one = all && all[String(day)];
    return (one && Array.isArray(one.items) && one.items.length) ? one : null;
  }

  function planFor(p, exs, day) {
    const d = derived(p, exs);
    const s = stored(p, day);
    if (!s) return d;
    return { vol: d.vol, groups: d.groups, mins: Math.round(4 + s.items.length * 0.6), custom: true, note: s.note || "", stored: s, raise: d.raise, blocks: d.blocks };
  }

  /* ======================================================================
     كارت العميل (نفس بنية الكارت القديم عشان نفس التوصيل يشتغل)
     ====================================================================== */
  function clientHTML(p, exs, dayNo) {
    const W = planFor(p, exs, dayNo);
    if (!W.groups.length && !W.stored) return "";
    const key = "mofit_wu_" + p.id + "_" + (typeof today === "function" ? today() : "") + "_" + dayNo;
    let done = []; try { done = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { }
    let n = 0;
    const row = (id, t, d, tag) => {
      n++;
      const on = done.indexOf(id) >= 0;
      return `<button class="wu-i ${on ? "on" : ""}" data-wu="${id}"><span class="wu-c">${on ? "✓" : ""}</span><span class="wu-t"><b>${esc(t)}</b><small>${esc(d)}</small></span>${tag ? `<span class="wu-tag ${tag}">${tag === "mob" ? "مرونة" : "تنشيط"}</span>` : ""}</button>`;
    };
    let step = 0;
    const sec = (t, sub, body, color) => {
      step++;
      return `<section class="wu-s" style="--mc:${color || "var(--acc)"}"><header><span class="wu-n">${step}</span><div><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div></header>${body}</section>`;
    };
    const parts = [sec("تسخين عام", W.raise[1], row("raise", W.raise[0], "لحد ما تحس بدفا وتعرّق خفيف"))];
    if (W.stored) {
      parts.push(sec("إحماء اليوم", W.note || "مظبوط من الكوتش", W.stored.items.map((x, i) => row("c" + i, x.n, x.d || "")).join("")));
    } else {
      W.blocks.forEach(b => parts.push(sec(b.m, b.why, b.items.map(([k, t, d], j) => row(b.m + j, t, d, k)).join(""), mColorOf(b.m))));
    }
    parts.push(sec("مجموعات التهيئة", "جوه أول تمرين لكل عضلة، بأوزان خفيفة وعدات قليلة", `<p class="hint" style="margin:0">الأوزان محسوبة من وزن شغلك الأسبوع اللي فات، ومابتتحسبش في التسجيل.</p>`));
    const pct = Math.round(done.length / n * 100);
    const title = W.stored ? (W.stored.items.slice(0, 2).map(x => x.n).join(" · ") + (W.stored.items.length > 2 ? ` +${W.stored.items.length - 2}` : "")) : (W.groups.slice(0, 3).join(" · ") + (W.groups.length > 3 ? ` +${W.groups.length - 3}` : ""));
    return `<details class="card wu" ${pct < 100 ? "open" : ""} data-wukey="${key}" data-wun="${n}">
      <summary><div class="wu-hero"><div class="wu-map">${typeof anatomySVG === "function" ? anatomySVG(W.vol, { dark: true }) : ""}</div>
        <div class="wu-meta"><span class="wu-k">إحماء النهارده${W.stored ? " · مظبوط من الكوتش" : ""}</span><b class="wu-title">${esc(title)}</b>
        <small>${W.mins} دقيقة · ${n} خطوات · مبني على العضلات اللي هتشتغل في اليوم ده</small>
        <div class="wu-prog"><i style="width:${pct}%"></i></div>
        <small class="wu-pt">${pct === 100 ? "✅ جاهز – يلا على أول تمرين" : pct ? `${pct}% خلصت` : "دوس على كل خطوة لما تخلّصها"}</small></div></div></summary>
      <div class="wu-body">${parts.join("")}</div></details>`;
  }

  /* ======================================================================
     محرر الكوتش ليوم واحد
     ====================================================================== */
  function coachHTML(p, exs, day) {
    const W = planFor(p, exs, day);
    const items = W.stored ? W.stored.items : W.blocks.reduce((a, b) => a.concat(b.items.map(([k, n, d]) => ({ n: n, d: d, k: k }))), []);
    const rows = items.map((x, i) => `<div class="cpx-edit" data-i="${i}">
        <div class="grid2">
          <label class="f">الحركة<input data-k="n" value="${esc(x.n)}"></label>
          <label class="f">الجرعة<input data-k="d" value="${esc(x.d || "")}" placeholder="2 × 10"></label>
        </div>
        <button class="btn sm danger" data-del="${i}">حذف</button></div>`).join("");
    return `<div class="card-h"><div class="ic acc">🔥</div><h2>إحماء يوم ${day}<small>${W.stored ? "نسخة معدّلة منك" : "افتراضي مبني على عضلات اليوم: " + W.groups.join(" · ")}</small></h2></div>
      <p class="hint" style="margin:0 0 8px">${W.stored ? "اللي تحت ده اللي العميل بيشوفه بدل الافتراضي." : "ده الافتراضي اللي العميل بيشوفه. لو عدّلت أي حاجة واحفظت، بيتحفظ ليوم " + day + " بس."}</p>
      <div id="wuRows">${rows || `<p class="hint" style="margin:0">مفيش حركات.</p>`}</div>
      <div class="row" style="margin-top:10px">
        <button class="btn grow" id="wuAdd">+ ضيف حركة</button>
        <button class="btn primary grow" id="wuSave">احفظ إحماء اليوم</button>
        ${W.stored ? `<button class="btn grow" id="wuReset">رجّع الافتراضي</button>` : ""}
      </div>`;
  }

  async function saveDay(p, day, items) {
    const plan = Object.assign({}, (p && p.warmup_plan) || {});
    plan[String(day)] = { items: items, at: new Date().toISOString() };
    const { error } = await sb.from("profiles").update({ warmup_plan: plan }).eq("id", p.id);
    if (error) { say(error.message); return false; }
    if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
    return true;
  }

  async function clearDay(p, day) {
    const plan = Object.assign({}, (p && p.warmup_plan) || {});
    delete plan[String(day)];
    const { error } = await sb.from("profiles").update({ warmup_plan: plan }).eq("id", p.id);
    if (error) { say(error.message); return false; }
    if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
    return true;
  }

  /* الكوتش: يتنادى من تبويب التمرين بعد محرر الكارديو */
  function coachInto(host, p, day) {
    if (!host) return;
    const exs = (typeof S !== "undefined" ? S.program : []).filter(e => e.day_no === day);
    if (!exs.length) { host.innerHTML = `<div class="card"><div class="card-h"><div class="ic acc">🔥</div><h2>إحماء يوم ${day}<small>مفيش تمارين في اليوم ده</small></h2></div><p class="hint" style="margin:0">ضيف تمارين الأول، وبعدها الإحماء هيتولد لوحده من العضلات.</p></div>`; return; }
    const draw = () => {
      const live = (typeof S !== "undefined" && S.client && S.client.id === p.id) ? S.client : p;
      host.innerHTML = coachHTML(live, exs, day);
      wire(live, exs, day, draw);
    };
    draw();
  }

  function wire(p, exs, day, redraw) {
    const host = $("#wuRows");
    const collect = () => $$(".cpx-edit", host).map(r => {
      const n = r.querySelector('[data-k="n"]').value.trim();
      const d = r.querySelector('[data-k="d"]').value.trim();
      return n ? { n: n, d: d } : null;
    }).filter(Boolean);
    $$("[data-del]", host).forEach(b => b.onclick = () => { const i = +b.dataset.del; const cur = collect(); cur.splice(i, 1); host.innerHTML = cur.map((x, k) => `<div class="cpx-edit" data-i="${k}"><div class="grid2"><label class="f">الحركة<input data-k="n" value="${esc(x.n)}"></label><label class="f">الجرعة<input data-k="d" value="${esc(x.d || "")}"></label></div><button class="btn sm danger" data-del="${k}">حذف</button></div>`).join(""); wire(p, exs, day, redraw); });
    $("#wuAdd") && ($("#wuAdd").onclick = () => {
      const cur = collect().concat([{ n: "", d: "" }]);
      host.innerHTML = cur.map((x, k) => `<div class="cpx-edit" data-i="${k}"><div class="grid2"><label class="f">الحركة<input data-k="n" value="${esc(x.n)}"></label><label class="f">الجرعة<input data-k="d" value="${esc(x.d || "")}"></label></div><button class="btn sm danger" data-del="${k}">حذف</button></div>`).join("");
      wire(p, exs, day, redraw);
    });
    $("#wuSave") && ($("#wuSave").onclick = async () => {
      const items = collect();
      if (!items.length) return say("محتاج حركة واحدة على الأقل");
      if (await saveDay(p, day, items)) { say("✓ اتحفظ إحماء يوم " + day); redraw(); }
    });
    $("#wuReset") && ($("#wuReset").onclick = async () => {
      if (!confirm("هيتمسح تعديلك على يوم " + day + " ويرجع الافتراضي. تمام؟")) return;
      if (await clearDay(p, day)) { say("✓ رجع الافتراضي"); redraw(); }
    });
  }

  /* ---------- التصدير ---------- */
  window.mofitWarmup = { clientHTML, coachInto, coachHTML, planFor, derived, WARM };
  /* views.js بينادي warmupCardHTML(p,exs,day) و wireWarmup بعدها */
  window.warmupCardHTML = function (p, exs, dayNo) { return clientHTML(p, exs, dayNo); };
})();
