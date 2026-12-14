/* ======================================================================
   MO FIT — استمارة الانضمام (public intake form)
   - Standalone page: no login, no app bundle. Answers go to
     public.intake_submissions (anon INSERT only; the coach reads them
     from the "الاستمارات" tab inside the app, see intake-desk.js).
   - One question per row, plain Egyptian Arabic, a hint under anything a
     beginner might not know, and a progress bar because the form is long.
   - Answers are kept in localStorage while filling, so a phone call or a
     reload does not lose them. Cleared after a successful submit.
   - Nothing is sent until the consent box is ticked (not pre-ticked).
   ====================================================================== */
(function () {
  "use strict";

  const SUPABASE_URL = "https://bqxyyrmtufureewxneoe.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Z6LXvxb2BtSRhCzSkAoFfA_jtd9wiBh";
  const COACH_WA = "201093047225";
  const DRAFT_KEY = "mofit_intake_draft";
  const DRAFT_DAYS = 7;


  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const AR_D = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const ar = (n) => String(n).replace(/\d/g, (d) => AR_D[+d]);
  const toLatin = (v) => String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => AR_D.indexOf(d)).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776);

  /* ---------------- questions ----------------
     t: text | tel | email | num | one (single choice) | many (multi) | area | check
     req: required                                                              */
  const STEPS = [
    { k: "who", em: "🙋", t: "بياناتك", s: "الأساسيات اللي الكوتش بيبدأ منها", f: [
      { id: "full_name", l: "اسمك", t: "text", req: 1, ph: "محمد أحمد", h: "زي ما تحب الكوتش يناديك" },
      { id: "phone", l: "رقم الواتساب", t: "tel", req: 1, ph: "01xxxxxxxxx", h: "الرقم اللي عليه واتساب، والكوتش هيكلمك عليه" },
      { id: "email", l: "الإيميل", t: "email", ph: "example@mail.com", h: "اختياري، بس مفيد لو حبيت تدخل التطبيق بعدين" },
      { id: "sex", l: "النوع", t: "one", req: 1, o: ["ذكر", "أنثى"], h: "بنحتاجه في حساب احتياج جسمك من الأكل" },
      { id: "age", l: "سنك", t: "num", req: 1, unit: "سنة", min: 12, max: 90 },
      { id: "height_cm", l: "طولك", t: "num", req: 1, unit: "سم", min: 120, max: 220 },
      { id: "weight_kg", l: "وزنك الحالي", t: "num", req: 1, unit: "كجم", min: 30, max: 250, h: "لو مش متأكد، اكتب أقرب رقم" },
      { id: "target_weight_kg", l: "الوزن اللي عايز توصله", t: "num", unit: "كجم", min: 30, max: 250, h: "لو مش عارف، سيبه فاضي" },
      { id: "city", l: "محافظتك أو مدينتك", t: "text", ph: "السويس", h: "بيساعدنا نعرف الأكل والجيم المتاح ليك" }
    ] },

    { k: "goal", em: "🎯", t: "هدفك", s: "عايز توصل لإيه، وإيه اللي وقف في طريقك", f: [
      { id: "goal", l: "هدفك الأساسي إيه؟", t: "one", req: 1, wide: 1, o: [
        "تنشيف وخسارة دهون", "تضخيم وبناء عضل", "جسم مشدود (دهون أقل وعضل أكتر)",
        "قوة وأرقام أعلى في التمارين", "صحة ولياقة عامة", "رجوع بعد انقطاع طويل"
      ] },
      { id: "focus_areas", l: "إيه أكتر حاجة نفسك تتغير؟", t: "many", o: [
        "الكرش والوسط", "الصدر", "الظهر والكتف", "الدراعات", "الرجل", "الأرداف", "جسمي كله"
      ], h: "اختار حاجة أو أكتر" },
      { id: "deadline", l: "في مناسبة أو ميعاد مستعجل عليه؟", t: "text", ph: "فرح في مارس مثلاً", h: "لو مفيش، سيبه فاضي" },
      { id: "tried_before", l: "جربت إيه قبل كده؟", t: "many", o: [
        "دايت لوحده", "تمرين في الجيم لوحده", "كوتش أونلاين", "مكملات", "مفيش، دي أول مرة"
      ] },
      { id: "blocker", l: "إيه أكتر حاجة وقفت في طريقك قبل كده؟", t: "one", req: 1, wide: 1, o: [
        "مفيش وقت", "الأكل", "مش بعرف أبدأ منين", "الالتزام والانتظام",
        "إصابات ووجع", "السفر والشغل", "مفيش حاجة، أنا منتظم"
      ], h: "ده أهم سؤال في الاستمارة، عشان البرنامج يتعمل حوالين الحاجة دي" }
    ] },

    { k: "train", em: "🏋️", t: "تمرينك", s: "عشان نظبط عدد الأيام والتمارين على حياتك", f: [
      { id: "level", l: "مستواك في التمرين؟", t: "one", req: 1, wide: 1, o: [
        "مبتدئ تماماً (متمرنتش قبل كده أو بقالي وقت طويل)", "مبتدئ (بقالي شهور بتمرن)",
        "متوسط (سنة أو أكتر بانتظام)", "متقدم"
      ] },
      { id: "place", l: "هتمرن فين؟", t: "one", req: 1, wide: 1, o: [
        "جيم كامل", "جيم بسيط", "البيت ومعايا أوزان أو أدوات", "البيت من غير أدوات"
      ] },
      { id: "days_per_week", l: "كام يوم تقدر تتمرن في الأسبوع؟", t: "one", req: 1, o: ["٢", "٣", "٤", "٥", "٦"], h: "الواقعي أحسن من الكتير، بنبني على اللي هتعمله فعلاً" },
      { id: "minutes_per_day", l: "كل يوم كام دقيقة عندك للتمرين؟", t: "one", req: 1, o: ["٣٠", "٤٥", "٦٠", "٩٠", "١٢٠"] },
      { id: "available_days", l: "أنهي أيام تناسبك؟", t: "many", o: ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"], h: "اختار الأيام اللي فعلاً فاضية عندك" },
      { id: "preferred_time", l: "بتحب تتمرن إمتى؟", t: "one", o: ["الصبح", "بعد الضهر", "بالليل", "مرن، بيتغير"] },
      { id: "split_pref", l: "بتحب شكل التمرين يكون إزاي؟", t: "one", wide: 1, o: [
        "كل يوم جزء مختلف من الجسم (صدر يوم، ظهر يوم…)",
        "كل يوم الجسم كله",
        "الكوتش يقرر"
      ], h: "لو مش عارف، اختار «الكوتش يقرر»" },
      { id: "liked_exercises", l: "في تمرين بتحبه؟", t: "text", ph: "بحب البنش والسكوات" },
      { id: "disliked_exercises", l: "وفي تمرين بتكرهه أو مش مرتاح فيه؟", t: "text", ph: "مش بحب العقلة", h: "بنحاول نستبدله بحاجة بنفس الفايدة" },
      { id: "needs_explaining", l: "لما تشوف تمرين جديد، محتاج حد يشرحلك؟", t: "one", wide: 1, o: [
        "محتاج شرح لكل تمرين", "عارف الأساسيات", "عارف التمارين كويس"
      ], h: "بيحدد كام تفصيلة نحطها تحت كل تمرين في برنامجك" },
      { id: "week_stable", l: "أسبوعك ثابت ولا بيتغير؟", t: "one", wide: 1, o: [
        "ثابت، عارف أيامي", "بيتغير كل شوية", "مش متأكد"
      ], h: "لو أسبوعك بيتغير، بنحط خطة مرنة تكمّل عليها" },
      { id: "other_sports", l: "بتلعب رياضة أو نشاط تاني؟", t: "text", ph: "كورة مرة في الأسبوع", h: "لو مفيش، سيبه فاضي" }
    ] },

    { k: "health", em: "🩺", t: "صحتك", s: "عشان نختار تمرين وأكل آمنين عليك", note: "لو عندك أي حالة صحية أو إصابة، محتاجين موافقة دكتورك قبل ما نبدأ. الاستمارة دي مش تشخيص ولا بديل عن الدكتور.", f: [
      { id: "conditions", l: "عندك أي حالة صحية اتشخصت من دكتور؟", t: "many", o: [
        "مفيش", "ضغط", "سكر", "قلب", "ربو أو حساسية في الصدر", "غدة درقية",
        "كوليسترول أو دهون عالية", "أنيميا", "حساسية أكل", "حاجة تانية"
      ], h: "اختار كل اللي ينطبق" },
      { id: "health_notes", l: "لو في حاجة تانية، اكتبها", t: "area", ph: "أي تفاصيل تحب الكوتش يعرفها" },
      { id: "chest_pain", l: "بتحس بألم في الصدر وانت مرتاح أو وقت المجهود؟", t: "one", o: ["لا", "أيوه"] },
      { id: "dizzy", l: "حصل إنك دوخت أو أغمى عليك خلال آخر ١٢ شهر؟", t: "one", o: ["لا", "أيوه"] },
      { id: "meds", l: "بتاخد أي أدوية بانتظام؟", t: "area", ph: "اسم الدواء، أو اكتب «مفيش»", h: "في أدوية بتأثر على الوزن والمياه في الجسم" },
      { id: "surgery", l: "عملت أي عملية جراحية قبل كده؟", t: "text", ph: "نوع العملية وإمتى", h: "لو مفيش، سيبه فاضي" },
      { id: "family_history", l: "في حد في عيلتك عنده مشاكل في القلب؟", t: "one", o: ["لا", "أيوه", "مش عارف"] },
      { id: "smoker", l: "بتدخن؟", t: "one", o: ["لا", "سجائر", "شيشة", "فيب"] },
      { id: "doctor_clearance", l: "في دكتور قالك إن الرياضة خطر عليك؟", t: "one", req: 1, o: ["لا", "أيوه"] }
    ] },

    { k: "pain", em: "🦴", t: "إصاباتك", s: "أي وجع أو إصابة بتتكرر، عشان نتجنبها", f: [
      { id: "injuries", l: "عندك إصابة حاليّة أو قديمة؟", t: "area", ph: "مثلاً: قطع في الرباط، ديسك، كسر قديم", h: "اكتبها بالتفصيل لو تقدر، أو اكتب «مفيش»" },
      { id: "pain_areas", l: "في مكان بوجعك بشكل متكرر؟", t: "many", o: [
        "مفيش", "رقبة", "كتف", "كوع", "معصم", "ضهر سفلي", "وسط الضهر", "ركبة", "كاحل", "مفاصل تانية"
      ] },
      { id: "pain_treatment", l: "لو في وجع، بتعمل إيه؟", t: "one", wide: 1, o: [
        "رحت دكتور", "بعمل علاج طبيعي", "بسترخي وبستنى يخف", "مفيش حاجة"
      ] }
    ] },

    { k: "life", em: "🌙", t: "يومك", s: "النوم والتوتر والمشي بيغيروا احتياجك من الأكل", f: [
      { id: "job", l: "بتشتغل أو بتدرس إيه؟", t: "text", ph: "طالب هندسة، أو محاسب", h: "لو مفيش، سيبه فاضي" },
      { id: "job_activity", l: "شغلك شكله إيه؟", t: "one", wide: 1, o: [
        "قعدة معظم اليوم", "وقوف معظم اليوم", "مشي وتحرك كتير", "مختلط", "مفيش شغل حالياً"
      ] },
      { id: "sleep_hours", l: "بتنام كام ساعة في اليوم؟", t: "one", o: ["أقل من ٥", "٥-٦", "٦-٧", "٧-٨", "أكتر من ٨"] },
      { id: "stress", l: "مستوى التوتر عندك؟", t: "one", o: ["قليل", "متوسط", "عالي"] },
      { id: "water", l: "بتشرب مياه قد إيه في اليوم؟", t: "one", o: ["أقل من لتر", "١-٢ لتر", "٢-٣ لتر", "أكتر من ٣ لتر"] },
      { id: "daily_steps", l: "خطواتك اليومية قد إيه تقريباً؟", t: "one", wide: 1, o: [
        "أقل من ٣ آلاف", "٣-٦ آلاف", "٦-١٠ آلاف", "أكتر من ١٠ آلاف", "مش عارف"
      ], h: "لو مش عارف، افتح تطبيق الصحة في تليفونك وشوف متوسط الأسبوع" }
    ] },

    { k: "food", em: "🍽️", t: "أكلك", s: "عشان نظام الأكل يبقى حاجة تقدر تعيش بيها", f: [
      { id: "meals_per_day", l: "كام وجبة في اليوم تحب تاكل؟", t: "one", req: 1, o: ["٢", "٣", "٤", "٥", "مش مهم"] },
      { id: "breakfast", l: "بتفطر؟", t: "one", o: ["كل يوم", "ساعات", "نادراً", "مش بفطر خالص"] },
      { id: "cooking", l: "مين بيطبخ في البيت؟", t: "one", wide: 1, o: [
        "أنا بطبخ", "حد بيطبخ في البيت", "أكل بره أو دليفري أغلب الوقت"
      ] },
      { id: "food_dislikes", l: "في أكل مش بتحبه أو مش هتاكله؟", t: "area", ph: "مش بحب السمك، مش بشرب لبن" },
      { id: "allergies", l: "عندك حساسية من أكل معين؟", t: "text", ph: "حساسية من المكسرات", h: "لو مفيش، سيبه فاضي" },
      { id: "sugary_drinks", l: "بتشرب مشروبات فيها سكر قد إيه؟", t: "one", wide: 1, o: [
        "مفيش", "١-٢ في اليوم", "٣-٤ في اليوم", "أكتر من ٤"
      ], h: "بيبسي، عصير، شاي بسكر…" },
      { id: "delivery_per_week", l: "بتطلب دليفري كام مرة في الأسبوع؟", t: "one", o: ["مفيش", "١-٢", "٣-٤", "كل يوم تقريباً"] },
      { id: "sweets_per_week", l: "حلويات وسكريات كام مرة في الأسبوع؟", t: "one", o: ["مفيش", "١-٢", "٣-٤", "كل يوم"] },
      { id: "budget", l: "ميزانيتك للأكل إيه؟", t: "one", wide: 1, o: ["اقتصادي", "متوسط", "مرتفع"], h: "عشان نختار أكل متاح في حدودك، مش أكل مش هتلاقيه" },
      { id: "fasting", l: "بتصوم أيام معينة؟", t: "one", wide: 1, o: ["لا", "أيام معينة في الأسبوع", "رمضان بس", "تاني"] },
      { id: "past_diets", l: "جربت نظام أكل قبل كده؟", t: "many", o: [
        "كيتو", "صيام متقطع", "حساب كالوري", "أكل مصري مخفف", "مفيش"
      ] },
      { id: "caffeine", l: "بتشرب شاي أو قهوة كام مرة في اليوم؟", t: "one", o: ["مفيش", "١-٢", "٣-٤", "أكتر من ٤"] },
      { id: "supplements", l: "بتاخد مكملات؟", t: "text", ph: "بروتين، كرياتين…", h: "لو مفيش، سيبه فاضي" },
      { id: "favorite_food", l: "في أكل مش ممكن تستغنى عنه؟", t: "text", ph: "الكشري يوم الجمعة", h: "بنحطه في خطتك بدل ما نمنعه" }
    ] },

    { k: "agree", em: "✅", t: "الموافقة", s: "آخر خطوة، وبعدها الكوتش بيبدأ", f: [
      { id: "consent", t: "check", req: 1,
        l: "أوافق إن MO FIT يستخدم البيانات اللي كتبتها عشان يجهزلي برنامج تمرين ونظام غذائي، وإن الكوتش يتواصل معايا على واتساب. البيانات دي هتفضل سرية ومش هتتشارك مع أي حد تاني." },
      { id: "marketing_optin", t: "check",
        l: "موافق كمان أستلم نصائح ومحتوى من MO FIT على واتساب.", h: "اختياري، ومش شرط للاشتراك" }
    ], note: "البرنامج مش بديل عن استشارة دكتور. لو عندك حالة صحية أو إصابة، لازم موافقة دكتورك الأول." }
  ];

  const NUMF = ["age", "height_cm", "weight_kg", "target_weight_kg", "days_per_week", "minutes_per_day", "meals_per_day"];
  const ARRF = ["focus_areas", "tried_before", "conditions", "pain_areas", "past_diets"];
  const ALL = STEPS.reduce((a, s) => a.concat(s.f), []);

  /* ---------------- state ---------------- */
  const A = {};
  let step = -1;          // -1 = welcome
  let busy = false;

  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!d || !d.a) return;
      if (Date.now() - (d.ts || 0) > DRAFT_DAYS * 864e5) return;
      Object.keys(d.a).forEach((k) => { A[k] = d.a[k]; });
      if (typeof d.step === "number" && d.step >= 0 && d.step < STEPS.length) step = d.step;
    } catch (e) { /* a broken draft is simply ignored */ }
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ a: A, step, ts: Date.now() })); } catch (e) { }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { } }

  /* ---------------- render ---------------- */
  const view = $("#view");
  const bar = $("#bar");

  function setBar() {
    if (step < 0) { bar.classList.add("hidden"); return; }
    bar.classList.remove("hidden");
    const n = step + 1, tot = STEPS.length, pct = Math.round((n / tot) * 100);
    $("#barN").textContent = "خطوة " + ar(n) + " من " + ar(tot) + " · " + STEPS[step].t;
    $("#barFill").style.width = pct + "%";
    $("#barPct").textContent = ar(pct) + "٪";
  }

  function welcome() {
    step = -1; setBar();
    view.innerHTML = `<section class="welcome"><div class="wcard">
      <h1>يلا نبدأ نجهز <b>برنامجك</b></h1>
      <p>الاستمارة دي بتوصل للكوتش محمد علي على طول، وهو بيبني منها تمرينك وأكلك. كل سؤال فيها بيوفر عليك رسالة، ويخلي البرنامج على مقاسك من أول مرة.</p>
      <div class="wlist">
        <div><i>🙋</i>بياناتك وهدفك</div>
        <div><i>🏋️</i>خبرتك في التمرين والأدوات اللي عندك</div>
        <div><i>🩺</i>صحتك وإصاباتك</div>
        <div><i>🍽️</i>يومك وأكلك وميزانيتك</div>
      </div>
      <div class="nav"><button class="btn primary" id="start">يلا نبدأ</button></div>
      <p class="sub" style="margin-top:12px;text-align:center">الاستمارة بتاخد ٦-٨ دقايق، وتقدر ترجع لأي خطوة قبل الإرسال.</p>
    </div></section>`;
    $("#start").onclick = () => { step = 0; render(); };
  }

  function fieldHTML(f) {
    const v = A[f.id];
    const req = f.req ? ' <b class="req">*</b>' : "";
    const hint = f.h ? `<span class="hint">${esc(f.h)}</span>` : "";
    const lab = `<span class="lb">${esc(f.l)}${req}${hint}</span>`;

    if (f.t === "check") {
      const on = !!v;
      return `<div class="f" data-f="${f.id}"><label class="consent ${on ? "on" : ""}" data-check="${f.id}">
        <input type="checkbox" ${on ? "checked" : ""} data-cb="${f.id}" aria-label="${esc(f.l)}">
        <span>${esc(f.l)}${f.h ? `<small>${esc(f.h)}</small>` : ""}</span></label>
        <span class="err">لازم توافق على النقطة دي عشان نكمل</span></div>`;
    }

    if (f.t === "one") {
      return `<div class="f" data-f="${f.id}">${lab}<div class="chips" role="group" aria-label="${esc(f.l)}">${f.o.map((o) =>
        `<button type="button" class="chip ${f.wide ? "wide" : ""} ${v === o ? "on" : ""}" data-one="${f.id}" data-val="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join("")}</div>
        <span class="err">اختار إجابة عشان نكمل</span></div>`;
    }

    if (f.t === "many") {
      const arr = Array.isArray(v) ? v : [];
      return `<div class="f" data-f="${f.id}">${lab}<div class="chips" role="group" aria-label="${esc(f.l)}">${f.o.map((o) =>
        `<button type="button" class="chip ${arr.indexOf(o) > -1 ? "on" : ""}" data-many="${f.id}" data-val="${esc(o)}" aria-pressed="${arr.indexOf(o) > -1}">${esc(o)}</button>`).join("")}</div>
        <span class="err">اختار إجابة عشان نكمل</span></div>`;
    }

    if (f.t === "area") {
      return `<div class="f" data-f="${f.id}">${lab}<textarea data-in="${f.id}" placeholder="${esc(f.ph || "")}" maxlength="600">${esc(v || "")}</textarea>
        <span class="err">اكتب إجابة عشان نكمل</span></div>`;
    }

    const type = f.t === "num" ? "number" : f.t === "tel" ? "tel" : f.t === "email" ? "email" : "text";
    const mode = f.t === "num" ? ' inputmode="decimal"' : f.t === "tel" ? ' inputmode="tel"' : "";
    const box = f.unit
      ? `<span class="unit"><em>${esc(f.unit)}</em><input type="${type}"${mode} data-in="${f.id}" value="${esc(v == null ? "" : v)}" placeholder="${esc(f.ph || "")}" ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""}></span>`
      : `<input type="${type}"${mode} data-in="${f.id}" value="${esc(v == null ? "" : v)}" placeholder="${esc(f.ph || "")}" maxlength="${f.t === "text" || f.t === "tel" || f.t === "email" ? 120 : 20}" ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""}>`;
    return `<div class="f" data-f="${f.id}">${lab}${box}<span class="err">${esc(errFor(f))}</span></div>`;
  }

  function errFor(f) {
    if (f.t === "num") return "اكتب رقم صحيح" + (f.min != null ? " من " + f.min + " لـ " + f.max : "");
    if (f.t === "tel") return "الرقم مش صحيح، اكتبه زي 01012345678";
    if (f.t === "email") return "الإيميل مش صحيح";
    return "اكتب إجابة عشان نكمل";
  }

  function render() {
    if (step < 0) return welcome();
    const s = STEPS[step];
    setBar();
    view.innerHTML = `<section class="card anim">
      <div class="step-h"><div class="em">${s.em}</div><div><h2>${esc(s.t)}</h2><small>${esc(s.s)}</small></div></div>
      ${s.note ? `<div class="note">${esc(s.note)}</div>` : ""}
      <div id="fields">${s.f.map(fieldHTML).join("")}</div>
      <div class="err-top" id="topErr"></div>
      <div class="nav">
        <button class="btn ghost" id="back">رجوع</button>
        <button class="btn primary" id="next">${step === STEPS.length - 1 ? "إرسال الاستمارة" : "التالي"}</button>
      </div>
    </section>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
    $("#back").onclick = () => { step = Math.max(0, step - 1); saveDraft(); render(); };
    $("#next").onclick = () => (step === STEPS.length - 1 ? submit() : nextStep());
  }

  /* ---------------- input handling (delegated, so typing never re-renders) ---------------- */
  view.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.in) {
      A[t.dataset.in] = t.value;
      const wrap = t.closest(".f"); if (wrap) wrap.classList.remove("bad");
      saveDraft();
    }
  });
  view.addEventListener("click", (e) => {
    const one = e.target.closest("[data-one]");
    if (one) {
      const id = one.dataset.one, val = one.dataset.val;
      A[id] = A[id] === val ? "" : val;
      one.closest(".chips").querySelectorAll("[data-one]").forEach((b) => {
        const on = A[id] === b.dataset.val; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      });
      one.closest(".f").classList.remove("bad");
      saveDraft();
      return;
    }
    const many = e.target.closest("[data-many]");
    if (many) {
      const id = many.dataset.many, val = many.dataset.val;
      const arr = Array.isArray(A[id]) ? A[id].slice() : [];
      const i = arr.indexOf(val);
      if (i > -1) arr.splice(i, 1); else arr.push(val);
      A[id] = arr;
      many.classList.toggle("on", i === -1);
      many.setAttribute("aria-pressed", i === -1);
      many.closest(".f").classList.remove("bad");
      saveDraft();
    }
  });
  view.addEventListener("change", (e) => {
    const cb = e.target.closest("[data-cb]");
    if (!cb) return;
    A[cb.dataset.cb] = cb.checked;
    cb.closest("[data-check]").classList.toggle("on", cb.checked);
    cb.closest(".f").classList.remove("bad");
    saveDraft();
  });

  /* ---------------- validation ---------------- */
  const digits = (s) => String(s || "").replace(/[^\d]/g, "");
  function normPhone(v) {
    let d = digits(toLatin(v));
    if (d.startsWith("0020")) d = d.slice(4);
    else if (d.startsWith("20") && d.length >= 12) d = d.slice(2);
    if (d.length === 10 && d[0] === "1") d = "0" + d;
    return d;
  }
  function validStep() {
    const s = STEPS[step];
    let firstBad = null;
    s.f.forEach((f) => {
      const raw = A[f.id];
      let ok = true;
      if (f.t === "check") ok = !f.req || !!raw;   /* an optional checkbox never blocks */
      else if (f.req) {
        if (f.t === "many") ok = Array.isArray(raw) && raw.length > 0;
        else ok = raw != null && String(raw).trim() !== "";
      }
      const txt = String(raw == null ? "" : raw).trim();
      if (ok && f.t === "num" && txt !== "") {
        const n = Number(toLatin(txt));
        ok = isFinite(n) && (f.min == null || n >= f.min) && (f.max == null || n <= f.max);
      }
      if (ok && f.t === "tel" && txt !== "") { const d = normPhone(txt); ok = d.length >= 10 && d.length <= 14; }
      if (ok && f.t === "email" && txt !== "") ok = /^\S+@\S+\.\S+$/.test(txt);
      const el = view.querySelector('[data-f="' + f.id + '"]');
      if (!ok) { if (el) el.classList.add("bad"); if (!firstBad) firstBad = el; }
      else if (el) el.classList.remove("bad");
    });
    if (firstBad) { firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); return false; }
    return true;
  }
  function nextStep() {
    if (!validStep()) return;
    step = Math.min(STEPS.length - 1, step + 1);
    saveDraft(); render();
  }

  /* ---------------- submit ---------------- */
  function payload() {
    const p = { consent: !!A.consent, marketing_optin: !!A.marketing_optin };
    ALL.forEach((f) => {
      if (f.id === "consent" || f.id === "marketing_optin") return;
      let v = A[f.id];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) return;
      if (ARRF.indexOf(f.id) > -1) v = Array.isArray(v) ? v.join("، ") : String(v);
      else if (NUMF.indexOf(f.id) > -1) { const n = Number(toLatin(String(v)).replace(/[^\d.]/g, "")); if (!isFinite(n)) return; v = n; }
      else v = String(v).trim().slice(0, 900);
      p[f.id] = v;
    });
    p.phone = normPhone(A.phone);
    if (!p.phone) delete p.phone;
    const src = new URLSearchParams(location.search).get("src") || localStorage.getItem("mofit_src") || "intake";
    p.source = String(src).slice(0, 40);
    p.answers = A;
    return p;
  }

  function waLink(name, goal) {
    const msg = "السلام عليكم كوتش 👋\nأنا " + (name || "") + " واملت استمارة MO FIT."
      + (goal ? "\n🎯 هدفي: " + goal : "") + "\nمستني ردك.";
    return "https://wa.me/" + COACH_WA + "?text=" + encodeURIComponent(msg);
  }

  async function submit() {
    if (busy) return;
    if (!validStep()) return;
    const btn = $("#next"), top = $("#topErr");
    busy = true; btn.disabled = true; btn.textContent = "⏳ بنبعت…";
    const p = payload();
    /* plain REST call with Prefer: return=minimal - the anon key may only INSERT,
       and asking for the row back would need a SELECT policy we deliberately do not have */
    let error = null;
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/intake_submissions", {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": "Bearer " + SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(p)
      });
      if (!res.ok) error = { message: await res.text() };
    } catch (e) { error = e; }
    busy = false;
    if (error) {
      console.warn(error);
      btn.disabled = false; btn.textContent = "إرسال الاستمارة";
      top.classList.add("on");
      top.innerHTML = 'مش عرفنا نبعت الاستمارة دلوقتي. جرّب تاني، أو ابعتلنا على واتساب وهناخد بياناتك منك هناك:'
        + '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(waLink(A.full_name, A.goal)) + '">💬 كلّم الكوتش على واتساب</a>';
      return;
    }
    clearDraft();
    done(p);
  }

  function done(p) {
    setBar(); bar.classList.add("hidden");
    view.innerHTML = `<section class="card done">
      <div class="tick">✅</div>
      <h2>استمارتك وصلت للكوتش</h2>
      <p>شكراً ${esc((p.full_name || "").split(" ")[0])}. الكوتش محمد علي هيقرا استمارتك ويجهز برنامجك ونظام أكلك.</p>
      <div class="steps-n">
        <div><b>١</b><span>الكوتش بيراجع استمارتك (٤٨ ساعة كحد أقصى).</span></div>
        <div><b>٢</b><span>هيكلمك على واتساب على ${esc(p.phone || "رقمك")} يتفق معاك على تفاصيل الاشتراك.</span></div>
        <div><b>٣</b><span>أول ما الاشتراك يتأكد، حسابك في التطبيق بيتفعّل وبرنامجك يبدأ.</span></div>
      </div>
      <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(p.full_name, p.goal))}">💬 كلّم الكوتش على واتساب</a>
      <p class="sub" style="margin-top:14px">لو حبيت تضيف حاجة، ابعتها في نفس المحادثة.</p>
    </section>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- boot ---------------- */
  loadDraft();
  if (step >= 0 && Object.keys(A).length) render(); else welcome();
})();
