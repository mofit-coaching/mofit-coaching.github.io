/* dashfix: coach dashboard stat cards use the same data as the tabs.
   Before: "رسائل" = unread count read once at render (the unread fetch had not finished yet, so it stayed 0),
   "اشتراكات" = only clients needing attention (so 0 when all 5 are fine, while the tab said 5 ساري).
   Now: رسائل = unread, refreshed when the unread fetch lands or a message arrives;
        اشتراكات = active subscriptions (same rule as the tab), with the renewal count under it. */
(function(){
  function setStat(st,key,val,cap){
    var cards=st.querySelectorAll(".stat");
    for(var i=0;i<cards.length;i++){
      var l=cards[i].querySelector(".l");
      if(!l||l.textContent.indexOf(key)===-1) continue;
      var v=cards[i].querySelector(".v"); if(v) v.textContent=val;
      var s=cards[i].querySelector(".s");
      if(!s){ s=document.createElement("div"); s.className="s"; s.setAttribute("data-df","1"); cards[i].appendChild(s); }
      /* the acc card is the dark orange one: its caption is light in every theme */
      if(cards[i].classList.contains("acc")) s.style.color="rgba(255,255,255,.95)";
      s.textContent=cap; return;
    }
  }
  function fix(){
    try{
      if(typeof S==="undefined"||typeof CHAT==="undefined"||!S.me||S.me.role!=="coach"||S.client) return;
      var st=document.querySelector("#main .inbst"); if(!st) return;
      var C=S.coachClients||[], un=0, k;
      for(k in CHAT.unread) un+=CHAT.unread[k]||0;
      var act=0, renew=0;
      C.forEach(function(c){ var s=subStatus(c); if(!s) return; if(s.cls==="good") act++; else renew++; });
      setStat(st,"رسائل",un,un?"غير مقروءة":"كلها مقروءة");
      setStat(st,"اشتراكات",act,renew?("ساري · "+renew+" محتاج متابعة"):"ساري · مفيش حاجة محتاجة تجديد");
    }catch(e){}
  }
  window.dashFixStats=fix;
  if(typeof viewInbox==="function"){
    var _v=viewInbox;
    viewInbox=async function(el){ var r=await _v.apply(this,arguments); fix(); setTimeout(fix,700); setTimeout(fix,2500); return r; };
  }
  if(typeof chatBadge==="function"){
    var _b=chatBadge;
    chatBadge=function(){ var r=_b.apply(this,arguments); fix(); return r; };
  }
})();
