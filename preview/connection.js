/* ======================================================================
   MOFIT CONNECTION (كونيكشن) — one page for everything about the client's
   sources and readiness: the readiness card, the مصادرك panel, and the
   manual entry with the coach-sharing toggles.

   Why it exists: the same three things used to sit on the client Home as
   separate cards (steps, health, Google hero) plus the panel, which is the
   same subject spread over several screens. Mohammed asked for one page
   called كونيكشن and for the rest to come off the Home.

   Nothing is rewritten here: the readiness card is readiness.js, the panel
   is sources.js, and the manual entry / consent / shortcut controls are
   health.js. This file only gives them a page to live on and one way in.

   window.openConnection() opens it; window.closeConnection() closes it.
   ====================================================================== */
(function(){
if(window.__mfConn) return; window.__mfConn=1;

const st=document.createElement("style"); st.setAttribute("data-conn","1"); st.textContent=`
.conn-entry{display:flex;align-items:center;gap:11px;width:100%;text-align:start;cursor:pointer;
  border-radius:18px;padding:13px 14px;margin-bottom:14px;
  border:1px solid rgba(148,163,196,.22);
  background:linear-gradient(135deg,rgba(255,107,26,.10),rgba(148,163,196,.05));
  color:inherit;font:inherit;transition:transform .18s cubic-bezier(.2,.9,.2,1),border-color .18s}
.conn-entry:active{transform:scale(.99)}
.conn-entry .ce-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:1.05rem;
  background:linear-gradient(145deg,rgba(255,107,26,.28),rgba(255,179,71,.10));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35)}
.conn-entry .ce-t{flex:1;min-width:0}
.conn-entry .ce-t b{display:block;font:800 14.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.conn-entry .ce-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:2px;line-height:1.6}
.conn-entry .ce-chev{flex:none;color:#7E8AAB;font-size:1.1rem;font-weight:800}
#connPage{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;
  background:var(--bg,#070b14);color:var(--ink,#F4F7FE);animation:connIn .28s cubic-bezier(.22,1,.36,1) both}
@keyframes connIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
#connPage .cp-top{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px 10px;
  position:sticky;top:0;background:linear-gradient(180deg,var(--bg,#070b14) 70%,transparent);z-index:2}
#connPage .cp-back{flex:none;width:38px;height:38px;border-radius:12px;border:1px solid rgba(148,163,196,.25);
  background:rgba(148,163,196,.08);color:inherit;font-size:1.15rem;cursor:pointer;display:grid;place-items:center}
#connPage .cp-t{flex:1;min-width:0}
#connPage .cp-t b{display:block;font:800 17px/1.3 Outfit,system-ui,sans-serif}
#connPage .cp-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:1px}
#connPage .cp-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 14px 90px}
#connPage .cp-sec{margin:16px 2px 8px;font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;
  text-transform:uppercase;color:#7E8AAB}
@media(prefers-reduced-motion:reduce){#connPage{animation:none}.conn-entry{transition:none}}
`;

function style(){ if(!document.querySelector("style[data-conn]")) document.head.appendChild(st); }
function host(id){ return document.getElementById(id); }

function pageHTML(){
  return `<div class="cp-top">
      <button class="cp-back" id="cpBack" aria-label="إغلاق">×</button>
      <div class="cp-t"><b>كونيكشن</b><small>مصادرك · جاهزيتك · اللي بيوصلك من ساعتك</small></div>
    </div>
    <div class="cp-body">
      <div class="cp-sec">جاهزيتك النهارده</div>
      <div id="cReady"></div>
      <div class="cp-sec">مصادرك</div>
      <div id="cSources"></div>
      <div class="cp-sec">إدخال بإيدك وإعدادات المشاركة</div>
      <div id="cHealth"></div>
    </div>`;
}

function render(p){
  const rdy=host("cReady");
  if(rdy && typeof window.readinessCardHTML==="function"){
    rdy.innerHTML=window.readinessCardHTML(p);
    if(window.wireReadiness) window.wireReadiness(rdy,p);
  }
  if(typeof window.drawSources==="function") window.drawSources(p,"cSources");
  if(typeof window.drawHealth==="function") window.drawHealth(p,"cHealth");
}

function openConnection(){
  const p=(typeof S!=="undefined"&&S&&S.client)||null;
  if(!p) return;
  style();
  let pg=host("connPage");
  if(pg) return;
  pg=document.createElement("div");
  pg.id="connPage";
  pg.setAttribute("role","dialog");
  pg.setAttribute("aria-label","كونيكشن");
  pg.innerHTML=pageHTML();
  document.body.appendChild(pg);
  document.body.style.overflow="hidden";
  host("cpBack").onclick=closeConnection;
  render(p);
  pg.scrollTop=0;
  const b=pg.querySelector(".cp-body"); if(b) b.scrollTop=0;
}

function closeConnection(){
  const pg=host("connPage");
  if(pg) pg.remove();
  document.body.style.overflow="";
}

/* the entry row on the Home needs the styles too, not only the page */
style();

window.openConnection=openConnection;
window.closeConnection=closeConnection;
window.mfConnectionStyle=style;
})();
