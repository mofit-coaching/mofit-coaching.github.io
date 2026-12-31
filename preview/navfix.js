/* navfix: in the scrolling tab strip, a tab that is only partly in view is dimmed, so it reads as "scroll for more" instead of a clipped label. */
(function(){
  var nav=null, io=null, mo=null;
  function watch(){
    nav=document.getElementById("nav"); if(!nav||!("IntersectionObserver" in window)) return;
    if(io) io.disconnect();
    io=new IntersectionObserver(function(es){
      es.forEach(function(e){ e.target.classList.toggle("nf-cut", e.intersectionRatio<0.98); });
    },{root:nav,threshold:[0,0.5,0.98,1]});
    var bs=nav.querySelectorAll("button");
    for(var i=0;i<bs.length;i++) io.observe(bs[i]);
  }
  function arm(){
    nav=document.getElementById("nav"); if(!nav){ setTimeout(arm,400); return; }
    watch();
    if(mo) mo.disconnect();
    mo=new MutationObserver(function(){ clearTimeout(arm._t); arm._t=setTimeout(watch,60); });
    mo.observe(nav,{childList:true});
  }
  arm();
})();
