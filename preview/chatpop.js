/* MO FIT chat pop: adds a minimize button and a floating bubble. Does not touch messages, Supabase or chat.js logic. */
(function(){ if(window.__chatpop) return; window.__chatpop=true;
  const root=document.documentElement; let bub=null, last=null;
  function ensure(){ if(bub) return; bub=document.createElement("button"); bub.type="button"; bub.className="cp-bub"; bub.setAttribute("aria-label","افتح المحادثة"); bub.onclick=restore; document.body.appendChild(bub); }
  function restore(){ const s=document.getElementById("sheet"); root.classList.remove("cp-minimized"); if(s) s.classList.remove("cp-mini"); document.body.style.overflow=""; }
  function minimize(){ const s=document.getElementById("sheet"); if(!s) return; ensure(); const av=s.querySelector(".mav"); bub.textContent=(av&&av.textContent.trim())||"💬"; s.classList.add("cp-mini"); root.classList.add("cp-minimized"); document.body.style.overflow=""; }
  function decorate(){ const s=document.getElementById("sheet"); if(!s||!s.classList.contains("msgr")){ if(root.classList.contains("cp-minimized")) root.classList.remove("cp-minimized"); if(s&&s.classList.contains("cp-mini")) s.classList.remove("cp-mini"); return; }
    const h=s.querySelector(".chat-h"); if(!h||h.querySelector(".cp-min")) return;
    const b=document.createElement("button"); b.type="button"; b.className="cp-min"; b.setAttribute("aria-label","تصغير"); b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>'; b.onclick=minimize; h.appendChild(b); }
  function arm(){ const sh=document.getElementById("sheet"); if(!sh){ setTimeout(arm,300); return; } new MutationObserver(decorate).observe(sh,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]}); decorate(); }
  arm();
  const vv=window.visualViewport; if(vv){ const kb=()=>{ const d=Math.max(0,Math.round(window.innerHeight-vv.height-vv.offsetTop)); root.style.setProperty("--cp-kb",(d>80?d:0)+"px"); }; vv.addEventListener("resize",kb); vv.addEventListener("scroll",kb); }
  window.__chatpopMinimize=minimize; window.__chatpopRestore=restore;
})();
