#!/usr/bin/env python3
"""Arabic E-number dictionary for the MOFIT product catalogue.

Standard additive names as printed on Egyptian labels (Arabic), with the class the
additive belongs to. Used to show "المضافات" on a product page.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))

# (e_number, arabic name, english name, class)
ADDITIVES = [
    ("E100", "كوركمين (كركم)", "Curcumin", "ملونات"),
    ("E101", "ريبوفلافين (فيتامين ب2)", "Riboflavin", "ملونات"),
    ("E102", "تارترازين", "Tartrazine", "ملونات"),
    ("E104", "أصفر كينولين", "Quinoline Yellow", "ملونات"),
    ("E110", "أصفر غروب الشمس", "Sunset Yellow FCF", "ملونات"),
    ("E120", "كارمين (قرمز)", "Carmines", "ملونات"),
    ("E122", "أزوروبين", "Azorubine", "ملونات"),
    ("E124", "بونسو 4آر", "Ponceau 4R", "ملونات"),
    ("E127", "إريثروسين", "Erythrosine", "ملونات"),
    ("E129", "ألورا ريد", "Allura Red", "ملونات"),
    ("E131", "أزرق براءنت", "Patent Blue V", "ملونات"),
    ("E132", "إنديجوتين", "Indigotine", "ملونات"),
    ("E133", "أزرق بريليانت", "Brilliant Blue FCF", "ملونات"),
    ("E140", "كلوروفيل", "Chlorophylls", "ملونات"),
    ("E141", "معقدات نحاس الكلوروفيل", "Copper chlorophyllins", "ملونات"),
    ("E150A", "كراميل عادي", "Plain caramel", "ملونات"),
    ("E150C", "كراميل الأمونيا", "Ammonia caramel", "ملونات"),
    ("E150D", "كراميل كبريتيت الأمونيوم", "Sulphite ammonia caramel", "ملونات"),
    ("E160A", "بيتا كاروتين", "Carotenes", "ملونات"),
    ("E160C", "مستخلص الفلفل الأحمر (كابسانثين)", "Paprika extract", "ملونات"),
    ("E161B", "لوتين", "Lutein", "ملونات"),
    ("E162", "بيتانين (أحمر البنجر)", "Beetroot Red", "ملونات"),
    ("E163", "أنثوسيانين", "Anthocyanins", "ملونات"),
    ("E170", "كربونات الكالسيوم", "Calcium carbonate", "ملونات"),
    ("E171", "ثاني أكسيد التيتانيوم", "Titanium dioxide", "ملونات"),
    ("E172", "أكسيدات الحديد", "Iron oxides", "ملونات"),
    ("E200", "حمض السوربيك", "Sorbic acid", "مواد حافظة"),
    ("E202", "سوربات البوتاسيوم", "Potassium sorbate", "مواد حافظة"),
    ("E210", "حمض البنزويك", "Benzoic acid", "مواد حافظة"),
    ("E211", "بنزوات الصوديوم", "Sodium benzoate", "مواد حافظة"),
    ("E220", "ثاني أكسيد الكبريت", "Sulphur dioxide", "مواد حافظة"),
    ("E223", "ميتابيسلفيت الصوديوم", "Sodium metabisulphite", "مواد حافظة"),
    ("E234", "نيسين", "Nisin", "مواد حافظة"),
    ("E235", "ناتاميسين", "Natamycin", "مواد حافظة"),
    ("E250", "نتريت الصوديوم", "Sodium nitrite", "مواد حافظة"),
    ("E251", "نترات الصوديوم", "Sodium nitrate", "مواد حافظة"),
    ("E260", "حمض الخليك", "Acetic acid", "منظمات حموضة"),
    ("E262", "أسيتات الصوديوم", "Sodium acetates", "منظمات حموضة"),
    ("E270", "حمض اللاكتيك", "Lactic acid", "منظمات حموضة"),
    ("E282", "بروبيونات الكالسيوم", "Calcium propionate", "مواد حافظة"),
    ("E296", "حمض الماليك", "Malic acid", "منظمات حموضة"),
    ("E300", "حمض الأسكوربيك (فيتامين ج)", "Ascorbic acid", "مضادات أكسدة"),
    ("E301", "أسكوربات الصوديوم", "Sodium ascorbate", "مضادات أكسدة"),
    ("E306", "مستخلص التوكوفيرول", "Tocopherol-rich extract", "مضادات أكسدة"),
    ("E307", "ألفا توكوفيرول", "Alpha-tocopherol", "مضادات أكسدة"),
    ("E320", "بيوتيل هيدروكسي أنيسول", "BHA", "مضادات أكسدة"),
    ("E321", "بيوتيل هيدروكسي تولوين", "BHT", "مضادات أكسدة"),
    ("E322", "ليسيثين", "Lecithins", "مستحلبات"),
    ("E325", "لاكتات الصوديوم", "Sodium lactate", "منظمات حموضة"),
    ("E330", "حمض الستريك", "Citric acid", "منظمات حموضة"),
    ("E331", "سترات الصوديوم", "Sodium citrates", "منظمات حموضة"),
    ("E332", "سترات البوتاسيوم", "Potassium citrates", "منظمات حموضة"),
    ("E333", "سترات الكالسيوم", "Calcium citrates", "منظمات حموضة"),
    ("E338", "حمض الفوسفوريك", "Phosphoric acid", "منظمات حموضة"),
    ("E339", "فوسفات الصوديوم", "Sodium phosphates", "مثبتات"),
    ("E340", "فوسفات البوتاسيوم", "Potassium phosphates", "مثبتات"),
    ("E341", "فوسفات الكالسيوم", "Calcium phosphates", "مثبتات"),
    ("E400", "حمض الألجينيك", "Alginic acid", "مثبتات"),
    ("E401", "ألجينات الصوديوم", "Sodium alginate", "مثبتات"),
    ("E407", "كاراجينان", "Carrageenan", "مثبتات"),
    ("E410", "صمغ الخروب", "Locust bean gum", "مثبتات"),
    ("E412", "صمغ الجوار", "Guar gum", "مثبتات"),
    ("E414", "صمغ الأكاسيا (الصمغ العربي)", "Acacia gum", "مثبتات"),
    ("E415", "صمغ الزانثان", "Xanthan gum", "مثبتات"),
    ("E418", "صمغ الجيلان", "Gellan gum", "مثبتات"),
    ("E420", "سوربيتول", "Sorbitol", "محليات"),
    ("E421", "مانيتول", "Mannitol", "محليات"),
    ("E422", "جليسرول", "Glycerol", "مرطبات"),
    ("E425", "كونجاك", "Konjac gum", "مثبتات"),
    ("E440", "بكتين", "Pectins", "مثبتات"),
    ("E441", "جيلاتين", "Gelatine", "مثبتات"),
    ("E442", "فوسفات الأمونيوم", "Ammonium phosphatides", "مستحلبات"),
    ("E444", "سكروز أسيتات أيزوبيوتيرات", "Sucrose acetate isobutyrate", "مثبتات"),
    ("E445", "أسترات الصمغ", "Glycerol esters of wood rosins", "مثبتات"),
    ("E450", "ثنائي فوسفات", "Diphosphates", "مثبتات"),
    ("E451", "ثلاثي فوسفات", "Triphosphates", "مثبتات"),
    ("E452", "بولي فوسفات", "Polyphosphates", "مثبتات"),
    ("E460", "سليلوز دقيق", "Cellulose", "مثبتات"),
    ("E461", "ميثيل سليلوز", "Methyl cellulose", "مثبتات"),
    ("E463", "كربوكسي ميثيل سليلوز", "Hydroxypropyl cellulose", "مثبتات"),
    ("E464", "هيدروكسي بروبيل ميثيل سليلوز", "Hydroxypropyl methyl cellulose", "مثبتات"),
    ("E466", "كربوكسي ميثيل سليلوز الصوديوم", "Sodium carboxy methyl cellulose", "مثبتات"),
    ("E471", "أحادي وثنائي الجليسرين", "Mono- and diglycerides of fatty acids", "مستحلبات"),
    ("E472E", "إسترات الأحماض الدهنية", "Diacetyltartaric acid esters", "مستحلبات"),
    ("E475", "إسترات البولي جليسرول", "Polyglycerol esters of fatty acids", "مستحلبات"),
    ("E476", "بولي جليسرول بولي ريسينوليت", "Polyglycerol polyricinoleate", "مستحلبات"),
    ("E481", "ستيرويل لاكتيلات الصوديوم", "Sodium stearoyl-2-lactylate", "مستحلبات"),
    ("E500", "كربونات الصوديوم", "Sodium carbonates", "عوامل رفع"),
    ("E501", "كربونات البوتاسيوم", "Potassium carbonates", "عوامل رفع"),
    ("E503", "كربونات الأمونيوم", "Ammonium carbonates", "عوامل رفع"),
    ("E508", "كلوريد البوتاسيوم", "Potassium chloride", "مثبتات"),
    ("E509", "كلوريد الكالسيوم", "Calcium chloride", "مثبتات"),
    ("E511", "كلوريد المغنيسيوم", "Magnesium chloride", "مثبتات"),
    ("E551", "ثاني أكسيد السيليكون", "Silicon dioxide", "مضادات تكتل"),
    ("E553B", "تالك", "Talc", "مضادات تكتل"),
    ("E575", "غلوكونو دلتا لاكتون", "Glucono-delta-lactone", "منظمات حموضة"),
    ("E620", "حمض الجلوتاميك", "Glutamic acid", "معززات نكهة"),
    ("E621", "جلوتامات أحادي الصوديوم", "Monosodium glutamate", "معززات نكهة"),
    ("E627", "غوانيلات الصوديوم", "Disodium guanylate", "معززات نكهة"),
    ("E631", "إينوزينات الصوديوم", "Disodium inosinate", "معززات نكهة"),
    ("E635", "ريبونوكليوتيدات الصوديوم", "Disodium ribonucleotides", "معززات نكهة"),
    ("E900", "بولي ديميثيل سيلوكسان", "Dimethyl polysiloxane", "مضادات رغوة"),
    ("E901", "شمع العسل", "Beeswax", "مواد تلميع"),
    ("E903", "شمع الكارنوبا", "Carnauba wax", "مواد تلميع"),
    ("E904", "شيلاك", "Shellac", "مواد تلميع"),
    ("E905", "شمع البارافين", "Microcrystalline wax", "مواد تلميع"),
    ("E914", "شمع البولي إيثيلين المؤكسد", "Oxidised polyethylene wax", "مواد تلميع"),
    ("E920", "إل-سيستين", "L-cysteine", "محسنات دقيق"),
    ("E927B", "كرباميد", "Carbamide", "محسنات دقيق"),
    ("E950", "أسيسولفام ك", "Acesulfame K", "محليات"),
    ("E951", "أسبارتام", "Aspartame", "محليات"),
    ("E952", "سيكلامات", "Cyclamates", "محليات"),
    ("E954", "سكارين", "Saccharin", "محليات"),
    ("E955", "سكرالوز", "Sucralose", "محليات"),
    ("E957", "ثوماتين", "Thaumatin", "محليات"),
    ("E960", "ستيفيول جليكوسيدات (ستيفيا)", "Steviol glycosides", "محليات"),
    ("E961", "نيوتام", "Neotame", "محليات"),
    ("E962", "ملح أسبارتام-أسيسولفام", "Salt of aspartame-acesulfame", "محليات"),
    ("E965", "مالتيتول", "Maltitol", "محليات"),
    ("E967", "إكسيليتول", "Xylitol", "محليات"),
    ("E968", "إريثريتول", "Erythritol", "محليات"),
    ("E999", "مستخلص الكيلايا", "Quillaia extract", "مضادات رغوة"),
    ("E1101", "بروتياز", "Trienzyme", "إنزيمات"),
    ("E1105", "ليسوزيم", "Lysozyme", "مواد حافظة"),
    ("E1200", "بولي دكستروز", "Polydextrose", "مثبتات"),
    ("E1400", "نشا معدل", "Modified starch", "مثبتات"),
    ("E1422", "أديبات النشا أسيتات", "Acetylated distarch adipate", "مثبتات"),
    ("E1442", "هيدروكسي بروبيل ثنائي نشا فوسفات", "Hydroxypropyl distarch phosphate", "مثبتات"),
    ("E1450", "نشا أوكتينيل سكسينات الصوديوم", "Starch sodium octenyl succinate", "مثبتات"),
    ("E1520", "بروبيلين جليكول", "Propylene glycol", "مرطبات"),
]

# OFF tags carry sub-forms (e322i, e500ii, e150d ...). Collapse to the parent entry.
PARENT = {}
for e, *_ in ADDITIVES:
    PARENT[e] = e


def canonical(tag):
    t = tag.upper().replace("EN:", "").strip()
    if t in PARENT:
        return t
    # e322i -> e322, e500ii -> e500, e450i -> e450, e331iii -> e331
    import re
    m = re.match(r"^(E\d+)([IVX]+)$", t)
    if m:
        return m.group(1)
    return None


def main():
    import subprocess
    rows = []
    for e, ar, en, cls in ADDITIVES:
        rows.append((e, ar, en, cls))
    out = os.path.join(HERE, "002_additives.sql")
    with open(out, "w", encoding="utf-8") as f:
        f.write("-- E-number dictionary (Arabic names)\n")
        for e, ar, en, cls in rows:
            esc = lambda s: s.replace("'", "''")
            f.write("insert into additives(e_number,name_ar,name_en,class_ar,source) values "
                    "('%s','%s','%s','%s','قاموس المضافات — أسماء الملصقات المصرية') "
                    "on conflict (e_number) do nothing;\n" % (e, esc(ar), esc(en), esc(cls)))
    json.dump([{"e": e, "ar": ar, "en": en, "class": cls} for e, ar, en, cls in rows],
              open(os.path.join(HERE, "data", "additives.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("wrote %d additives -> %s" % (len(rows), out))


if __name__ == "__main__":
    main()
