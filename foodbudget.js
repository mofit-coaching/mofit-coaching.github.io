/* MOFIT food budget: what a food costs in the Egyptian market, and which
   budget level it belongs to (اقتصادي / متوسط / مرتفع).

   Every price below is a real shelf or market price, with the source and the
   date it was read, in EGP. Nothing is estimated: a food whose price we do not
   have simply gets no badge and no cost, and it never enters a budget level.
   Prices are per kg for weight foods and per piece for counted foods (an egg,
   a loaf, a tuna can). Update the numbers here when the market moves; the
   level cuts live in FB_TIERS.

   Metric: EGP per 100 kcal. Calories are what a plan is built on, so a food
   that is cheap per kilo but gives almost no calories still costs a lot per
   calorie (tomato), and a food that looks expensive per kilo can be cheap per
   calorie (olive oil). The badge on each row is that level. */

const FB_TIERS=[
  { i:"1", ar:"اقتصادي", e:"💸", max:2.5,  cls:"good" },
  { i:"2", ar:"متوسط",   e:"💰", max:7,    cls:"acc-soft" },
  { i:"3", ar:"مرتفع",   e:"💎", max:Infinity, cls:"navy" }
];
const FB_ASOF="ديسمبر ٢٠٢٦";

/* kg: EGP per kilo for weight foods. pp: EGP per piece for counted foods,
   with ure matching the unit names that price applies to. */
const FB_CATS=[
  { ar:"زيت زيتون", kg:779,  src:"Carrefour/Spinneys (mealbudget) 2026-09", re:/زيت\s*زيتون|olive\s*oil/i },
  { ar:"سمنة",      kg:120.9,src:"الأسواق 2026-11-29", re:/سمنة|سمن\b|ghee/i },
  { ar:"زيت",       kg:94.56,src:"زيت عباد الشمس 2026-11-29", re:/زيت|oil/i },
  { ar:"أرز",       kg:34.9, src:"الأسواق 2026-11-29", re:/ارز|أرز|rice/i },
  { ar:"مكرونة",    kg:29.5, src:"الأسواق 2026-11-29", re:/مكرونة|معكرونة|مكرونه|pasta|macaroni|اسباجيت|سباجيت|شعريه|شعرية/i },
  { ar:"عدس",       kg:65.2, src:"الأسواق 2026-11-29", re:/عدس|lentil/i },
  { ar:"فول",       kg:56.9, src:"الأسواق 2026-11-29", re:/فول(?!\s*سوداني)|fava|ful\b|bean\s*medames/i },
  { ar:"حمص",       kg:81,   src:"حمص معلب Spinneys (mealbudget) 2026-09", re:/حمص|chickpea/i },
  { ar:"دقيق",      kg:28.5, src:"الأسواق 2026-11-29", re:/دقيق|طحين|flour/i },
  { ar:"شوفان",     kg:44.75,src:"المهلاوي (FillOffer) 2026-11", re:/شوفان|oats/i },
  { ar:"سكر",       kg:34.2, src:"الأسواق 2026-11-29", re:/سكر(?!\s*(دايت|ستيفيا|بديل))|sugar/i },
  { ar:"بيض",       pp:4.6,  src:"كرتونة ١١٩–١٤٥ ج (٣٠ بيضة) 2026-12-09", re:/(^|[^اأإآ])بيض(?!اء)|egg/i },
  { ar:"فراخ",      kg:100,  src:"دواجن طازجة 2026-12-09", re:/فراخ|دجاج|دجاجة|صدور|وراك|chicken/i },
  { ar:"كبدة",      kg:465,  src:"الطريق 2026-12-09", re:/كبدة|كبده|liver/i },
  { ar:"لحمة",      kg:433,  src:"الأسواق 2026-11-29", re:/لحمة|لحمه|لحم|بتلو|كندوز|مفروم|ستيك|beef|steak|veal/i },
  { ar:"ضاني",      kg:425,  src:"الطريق 2026-12-09", re:/ضاني|ضأن|خروف|lamb|mutton/i },
  { ar:"سلمون",     kg:1452, src:"سلمون معلب Spinneys (mealbudget) 2026-09", re:/سلمون|salmon/i },
  { ar:"بلطي",      kg:83,   src:"الطريق 2026-12-09", re:/بلطي|بلطى|tilapia/i },
  { ar:"تونة",      kg:378, pp:70, ure:/علبة|علبه|كان|can/i, src:"صن شاين ١٨٥ جم = ٧٠ ج 2026-09-25", re:/تونة|تونس|tuna/i },
  { ar:"سمك فيليه", kg:200,  src:"الطريق 2026-12-09 (١٠٠–٣٠٠)", re:/فيليه\s*سمك|سمك\s*فيليه|fish\s*fillet/i },
  { ar:"جبنة قريش", kg:160,  src:"Carrefour/Spinneys (mealbudget) 2026-10", re:/قريش|cottage/i },
  { ar:"جبنة رومي", kg:316.29,src:"الأسواق 2026-11-25", re:/جبن[ةه]?\s*(رومي|رومى)|romy|roumy/i },
  { ar:"جبنة شيدر", kg:212,  src:"Spinneys (mealbudget) 2026-09", re:/جبن[ةه]?\s*شيدر|cheddar/i },
  { ar:"جبنة",      kg:154.2,src:"الأسواق 2026-11-25", re:/جبنة|جبنه|جبن|cheese/i },
  { ar:"زبادي",     kg:80.6, src:"علبة ١٨٠ جم = ١٤.٥ ج 2026-11-25", re:/زبادي|زبادى|يوغرت|yogurt|yoghurt/i },
  { ar:"لبن",       kg:53.5, src:"لبن معبأ 2026-11-25", re:/لبن|حليب|milk/i },
  { ar:"بطاطس",     kg:32.5, src:"الطريق 2026-12-09", re:/بطاطس|بطاطا(?!\s*حلو)|potato/i },
  { ar:"طماطم",     kg:16,   src:"الطريق 2026-12-09", re:/طماطم|بندورة|tomato/i },
  { ar:"بصل",       kg:19,   src:"الطريق 2026-12-09", re:/بصل|onion/i },
  { ar:"جزر",       kg:17.5, src:"الطريق 2026-12-09", re:/جزر|carrot/i },
  { ar:"كوسة",      kg:11,   src:"الطريق 2026-12-09", re:/كوسة|كوسه|zucchini|squash/i },
  { ar:"باذنجان",   kg:8.5,  src:"الطريق 2026-12-09", re:/باذنجان|eggplant|aubergine/i },
  { ar:"خيار",      kg:22.5, src:"الزمان 2026-12-09", re:/خيار|cucumber/i },
  { ar:"فلفل",      kg:13.5, src:"الطريق 2026-12-09", re:/فلفل(?!\s*(اسود|أسود|ابيض|أبيض|شطة|شطه))|pepper/i },
  { ar:"موز",       kg:28,   src:"الزمان 2026-12-09", re:/موز|banana/i },
  { ar:"تفاح",      kg:65,   src:"الزمان 2026-12-09", re:/تفاح|apple/i },
  { ar:"برتقان",    kg:17.5, src:"الطريق 2026-12-09", re:/برتقان|برتقال|orange/i },
  { ar:"يوسفي",     kg:22.5, src:"الطريق 2026-12-09", re:/يوسفي|ماندرين|mandarin|tangerine/i },
  { ar:"ليمون",     kg:27.5, src:"الطريق 2026-12-09", re:/ليمون|lemon/i },
  { ar:"جوافة",     kg:22.5, src:"الزمان 2026-12-09", re:/جوافة|جوافه|guava/i },
  { ar:"مانجا",     kg:55,   src:"الزمان 2026-12-09", re:/مانجا|مانجو|mango/i },
  { ar:"عنب",       kg:27.5, src:"الزمان 2026-12-09", re:/عنب|grape/i },
  { ar:"لوز",       kg:1255, src:"Carrefour/Gourmet (mealbudget) 2026-10", re:/لوز|almond/i },
  { ar:"واي بروتين",kg:1000, src:"MF Supps 2026-06 (٩٠٠–١٢٠٠ ج/كجم)", re:/واي|whey|بروتين\s*مسحوق|protein\s*powder/i },
  { ar:"عيش",       kg:25, pp:2, ure:/رغيف|رغيفه|عيش|خبز|فينو|baladi|loaf/i, src:"سعر الرغيف ٨٠ جم = ٢ ج (وزارة التموين) 2026-03", re:/عيش(?!\s*الغراب)|خبز|رغيف|فينو|توست|bread|toast/i }
];

const FB_WT=/^(جم|جرام|جرامات|مل|مللي|مليلتر|g|gram|grams|ml)$/i;

/* first category whose pattern matches the food name */
function fbCat(name){
  const n=String(name||"");
  for(const c of FB_CATS){ if(c.re.test(n)) return c; }
  return null;
}
/* price of 100 of the food's own units, or null when we cannot price it */
function fbPer100(cat, unit){
  const u=String(unit||"جم").trim();
  if(FB_WT.test(u)) return cat.kg!=null? cat.kg/10 : null;
  if(cat.pp==null) return null;
  if(cat.ure && !cat.ure.test(u)) return null;
  return cat.pp*100;
}
function fbTier(c100){
  if(!(c100>=0)) return null;
  return FB_TIERS.find(t=>c100<=t.max)||FB_TIERS[FB_TIERS.length-1];
}
/* a row from the foods table: its values are per 100 of its unit */
function fbPrice(food){
  const c=fbCat(food&&food.name); if(!c) return null;
  const per=fbPer100(c,food.unit); if(per==null) return null;
  const k=+food.kcal||0; if(k<=0) return null;
  const perUnit=per/100, kcalUnit=k/100;
  const c100=100*perUnit/kcalUnit;
  return { cat:c, perUnit, c100, tier:fbTier(c100) };
}
/* a plan or log row: qty pieces and the kcal of that whole qty */
function fbRow(row){
  if(!row) return null;
  const c=fbCat(row.food_name||row.name); if(!c) return null;
  const per=fbPer100(c,row.unit); if(per==null) return null;
  const q=+row.qty||0; if(!(q>0)) return null;
  const perUnit=per/100, cost=q*perUnit;
  const k=+row.kcal||0, kpu=k/q;
  const c100=kpu>0? 100*perUnit/kpu : null;
  return { cat:c, cost, perUnit, c100, tier:c100!=null?fbTier(c100):null };
}
/* total estimated cost of a list of plan/log rows, and how many had no price */
function fbTotal(rows){
  let cost=0, known=0, unknown=0;
  (rows||[]).forEach(r=>{ const x=fbRow(r); if(x){ cost+=x.cost; known++; } else unknown++; });
  return { cost, known, unknown };
}
function fbMoney(v){ return fmt(v, v>=100?0:1)+" ج.م"; }
/* the small badge shown next to a food name */
function fbBadge(food){
  const p=(food&&+food.qty>0)? fbRow(food) : fbPrice(food); if(!p||!p.tier) return "";
  return `<span class="pill ${p.tier.cls}" title="${esc(p.cat.ar)} · ${fbMoney(p.c100)} لكل ١٠٠ سعرة (${esc(p.cat.src)})">${p.tier.e}</span>`;
}
