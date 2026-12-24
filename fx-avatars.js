/* MOFIT client avatars: two-letter Latin initials in a filled rounded square, wrapped in the
   site's orange-outlined frame. One treatment everywhere a client name appears up top (coach
   list, clients screen, inbox, chat, subscriptions, client home). Each client keeps the same
   colour every time - it comes from the person's own id, never from their position in a list -
   and every fill clears AA against white text (4.60:1 at worst). Latin capitals only: Arabic
   names are transliterated letter by letter, so "محمد علي" reads MA. Display only, no data is
   read or written. */
(function(){
  if(window.__fxAv||typeof window.initials!=="function") return; window.__fxAv=1;

  /* the site palette, taken dark enough that white initials clear AA on every one */
  const PAL=["#C25100","#6B58FF","#028377","#E60350","#046DF9","#913CB5","#098738","#B3261E"];

  /* Arabic letter -> Latin, for the first letter of a name word */
  const AR={"ا":"A","أ":"A","إ":"A","آ":"A","ٱ":"A","ب":"B","ت":"T","ث":"T","ج":"J","ح":"H","خ":"K",
    "د":"D","ذ":"D","ر":"R","ز":"Z","س":"S","ش":"S","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"A","غ":"G",
    "ف":"F","ق":"Q","ك":"K","ل":"L","م":"M","ن":"N","ه":"H","و":"W","ي":"Y","ى":"Y","ة":"H","ئ":"E",
    "ؤ":"O","ء":""};
  const DIAC=/[\u064B-\u0652\u0670\u0640]/g;

  function letter(w){                       /* first letter of a word, in Latin capitals */
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) return ch.toUpperCase();
      if(AR[ch]) return AR[ch];
    }
    return "";
  }
  function firstTwo(w){                     /* a single word -> its first two letters */
    let out="";
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) out+=ch.toUpperCase();
      else if(AR[ch]) out+=AR[ch];
      if(out.length>=2) break;
    }
    return out;
  }
  /* role labels are not names: a chat with the coach shows the coach, not "AL" */
  const LABEL={"الكوتش":"K","كوتش":"K","العميل":"C","عميل":"C","coach":"K","client":"C"};

  function makeInitials(p){
    const name=((p&&p.full_name)||"").trim();
    if(LABEL[name]) return LABEL[name];
    const mail=((p&&p.email)||"").trim();
    const words=(name||mail.split("@")[0]||"?").split(/[\s._\-]+/).filter(Boolean);
    let txt=words.length>=2 ? letter(words[0])+letter(words[1]) : firstTwo(words[0]);
    if(txt.length<2){                       /* last resort: the mailbox */
      const local=(mail.split("@")[0]||"").replace(/[^A-Za-z]/g,"").toUpperCase();
      txt=(txt+local+"?").slice(0,2);
    }
    return txt.slice(0,2);
  }

  const CSS=`.av{position:relative;background:transparent!important;background-image:none!important;box-shadow:none!important;border:1px solid rgba(255,122,26,.68);border-radius:30%}
.av>.avi{position:absolute;inset:3px;border-radius:inherit;display:grid;place-items:center;color:#fff;font-weight:800;letter-spacing:.02em;line-height:1;font-style:normal;background:var(--a1,#C25100);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);overflow:hidden}
.av>.avi.two{font-size:.9em}
@keyframes fxAvIn{from{scale:.6;opacity:0}to{scale:1;opacity:1}}
.av>.avi{animation:fxAvIn .55s var(--spring,cubic-bezier(.34,1.56,.64,1)) both}
@media(prefers-reduced-motion:reduce){.av>.avi{animation:none}}`;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }

  window.initials=function(p){
    const txt=makeInitials(p);
    const col=PAL[hash(String((p&&(p.id||p.email))||txt))%PAL.length];
    const safe=typeof window.esc==="function"?window.esc(txt):txt.replace(/[&<>"']/g,"");
    return `<i class="avi${txt.length>1?" two":""}" style="--a1:${col}">${safe}</i>`;
  };
})();
