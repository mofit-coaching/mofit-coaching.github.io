/* ======================================================================
   MOFIT — بطاقة الصعود (boarding pass share card)
   A marketing asset for social: the 12-week journey as a boarding pass.
   Renders as inline SVG from the client's own numbers, and exports a PNG
   at 1080x1080 with no server and no library.
   ====================================================================== */
(function(){
  "use strict";
  if(window.mofitPass) return;
  function val(id,def){ var el=document.getElementById(id); return el&&el.value?el.value:def; }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function svg(o){
    var W=1080,H=1080;
    var bars=""; for(var i=0;i<22;i++){ var h=[46,32,42,20,46,28,38,46,24,42,33,46,21,40,46,30,44,26,46,35,46,19][i]; bars+='<rect x="'+(700+i*13)+'" y="'+(770+(46-h))+'" width="4" height="'+h+'" rx="2" fill="#DCE8F7" opacity=".55"/>'; }
    var qr=""; for(var y=0;y<12;y++){ for(var x=0;x<12;x++){ if((x*7+y*5+x*y)%3) qr+='<rect x="'+(x*9)+'" y="'+(y*9)+'" width="7" height="7" fill="#0a0a0a"/>'; } }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="100%" style="display:block;width:100%;height:auto" font-family="Cairo,Tahoma,sans-serif">'
    +'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1220"/><stop offset="1" stop-color="#162036"/></linearGradient>'
    +'<clipPath id="cardclip"><rect x="56" y="56" width="968" height="968" rx="34"/></clipPath><radialGradient id="gl"><stop offset="0" stop-color="#FF6B1A" stop-opacity=".38"/><stop offset="1" stop-color="#FF6B1A" stop-opacity="0"/></radialGradient></defs>'
    +'<rect width="1080" height="1080" fill="#05080f"/><g clip-path="url(#cardclip)"><circle cx="180" cy="120" r="360" fill="url(#gl)"/></g>'
    +'<rect x="56" y="56" width="968" height="968" rx="34" fill="url(#bg)" stroke="rgba(255,255,255,.14)"/>'
    +'<text x="960" y="150" text-anchor="end" font-size="52" font-weight="700" fill="#fff">MO <tspan fill="#FF6B1A">FIT</tspan></text>'
    +'<text x="120" y="146" font-size="20" fill="#8FA4BE" letter-spacing="4">BOARDING PASS · رحلة '+esc(o.months)+' أسبوع</text>'
    +'<text x="120" y="300" font-size="22" fill="#7E93AE" letter-spacing="3">FROM</text>'
    +'<text x="120" y="360" font-size="52" font-weight="700" fill="#fff">مكانك الحالي</text>'
    +'<text x="960" y="300" text-anchor="end" font-size="22" fill="#7E93AE" letter-spacing="3">TO</text>'
    +'<text x="960" y="360" text-anchor="end" font-size="52" font-weight="700" fill="#FF8C3A">نسختك الجديدة</text>'
    +'<path d="M540 300 L576 330 L540 360 L532 336 L492 332 L532 326 Z" fill="#FF8C3A"/>'
    +'<g font-size="20" fill="#7E93AE" letter-spacing="3">'
    +'<text x="120" y="470">PASSENGER</text><text x="400" y="470">GOAL</text><text x="640" y="470">DAYS</text><text x="860" y="470">DURATION</text></g>'
    +'<g font-size="34" font-weight="700" fill="#fff">'
    +'<text x="120" y="520">'+esc(o.name)+'</text><text x="400" y="520">'+esc(o.goal)+'</text>'
    +'<text x="640" y="520">'+esc(o.days)+' أيام</text><text x="860" y="520">'+esc(o.months)+' أسبوع</text></g>'
    +'<line x1="56" y1="580" x2="1024" y2="580" stroke="rgba(255,255,255,.16)" stroke-width="3" stroke-dasharray="10 10"/>'
    +'<text x="120" y="680" font-size="40" font-weight="700" fill="#fff">ابدأ رحلتك من أول أسبوع</text>'
    +'<text x="120" y="716" font-size="21" fill="#93A8C2">برنامج على هدفك · متابعة أسبوعية</text>'
    +'<text x="120" y="746" font-size="21" fill="#93A8C2">خطة أكل من أكلنا المصري</text>'
    +'<rect x="120" y="770" width="330" height="66" rx="14" fill="#FF6B1A"/><text x="285" y="813" text-anchor="middle" font-size="26" font-weight="800" fill="#160700">اطلع بطاقتك ←</text>'
    +'<rect x="690" y="620" width="230" height="230" rx="18" fill="#fff"/><g transform="translate(715,645)">'+qr+'</g>'
    +bars
    +'<text x="960" y="960" text-anchor="end" font-size="18" fill="#5E7592" letter-spacing="4">MO FIT · 2026</text>'
    +'</svg>';
  }
  function mount(sel){
    var host=document.querySelector(sel); if(!host) return;
    function paint(){
      host.innerHTML=svg({name:val("nm","أحمد سامي"),goal:val("goal","تضخيم"),days:val("dys","4"),months:(+val("mon","6"))*4});
    }
    ["nm","goal","dys","mon"].forEach(function(id){ var el=document.getElementById(id); if(el) el.oninput=el.onchange=paint; });
    paint();
  }
  function download(name){
    var s=svg({name:val("nm","أحمد سامي"),goal:val("goal","تضخيم"),days:val("dys","4"),months:(+val("mon","6"))*4});
    var img=new Image();
    img.onload=function(){
      var c=document.createElement("canvas"); c.width=1080; c.height=1080;
      c.getContext("2d").drawImage(img,0,0);
      var a=document.createElement("a"); a.download=name+".png"; a.href=c.toDataURL("image/png"); a.click();
    };
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s);
  }
  window.mofitPass={mount:mount,svg:svg,download:download};
})();
