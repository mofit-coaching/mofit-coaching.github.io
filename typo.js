/* MOFIT typographic pass — preview only (branch typo-pass).
   Tags, per screen: one hero, one primary action, the grid's progress value,
   and the one screen where the logo is huge. No layout order is touched. */
(function(){
  var W=window.MOFIT_TYPO={};
  function txt(e){return (e.textContent||"").trim()}
  function vis(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0}
  function pick(sel,re){return [].slice.call(document.querySelectorAll(sel)).filter(function(e){return vis(e)&&(!re||re.test(txt(e)))}).sort(function(a,b){return parseFloat(getComputedStyle(b).fontSize)-parseFloat(getComputedStyle(a).fontSize)})[0]}
  function clear(cls){[].forEach.call(document.querySelectorAll("."+cls),function(e){e.classList.remove(cls)})}

  W.run=function(){
    var main=document.querySelector("#main"); if(!main) return;
    /* progress -> the grid's density (0..1) */
    var on=main.querySelector(".scroller .chip.on");
    var m=on&&txt(on).match(/(\d+)/);
    var w=m?Math.min(26,parseInt(m[1],10)):0;
    main.style.setProperty("--wk",(w?w/26:0.5).toFixed(3));

    /* one hero: the biggest name/title on the screen */
    clear("ty-hero"); clear("ty-stepdown"); clear("ty-primary");
    var cands=[].slice.call(main.querySelectorAll("h1,h2,.cli-name,.cname,.cl-name,[class*=name]"))
      .filter(function(e){return vis(e)&&txt(e).length>1&&txt(e).length<40});
    var hero=cands.sort(function(a,b){return parseFloat(getComputedStyle(b).fontSize)-parseFloat(getComputedStyle(a).fontSize)})[0];
    if(hero){hero.classList.add("ty-hero"); var p=hero.parentElement; if(p)p.classList.add("ty-stepdown")}

    /* one primary action: the first action the coach would take on this screen */
    var acts=[].slice.call(main.querySelectorAll(".btn")).filter(function(e){return vis(e)&&/محادثة|رد|ابعت|احفظ|سجل|أضف|اضافة/.test(txt(e))});
    if(acts[0]) acts[0].classList.add("ty-primary");

    /* the logo: huge on the dashboard only, small elsewhere */
    var home=document.querySelector("#nav button[data-tab=home].on,#nav button[data-tab=home][aria-current]");
    var logo=[].slice.call(document.querySelectorAll("img,svg")).filter(function(e){return /logo|wordmark|wm/i.test((e.getAttribute("src")||"")+(e.className||""))})[0];
    if(logo){logo.classList.toggle("ty-logo-huge",!!home); if(!home)logo.classList.add("ty-logo")}
  };
  document.addEventListener("DOMContentLoaded",function(){setTimeout(W.run,600)});
  setInterval(W.run,2500);
})();
