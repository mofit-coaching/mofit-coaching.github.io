/* MO FIT Vital Signs: additive layer on Iron & Ink. Remove the <script> and the <link> to revert.
   Real data only: workout_sessions (read), the client's own readiness answers (this device), existing coach alerts.
   No sensors, no HRV, no invented numbers. Never writes to Supabase, never changes the program. */
(function(){
  if(window.__vital) return; window.__vital=1;
  var NS='http://www.w3.org/2000/svg';
  function $(s,r){return (r||document).querySelector(s)}
  function reduced(){return (window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)||document.documentElement.classList.contains('ii-lite')}
  function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
  function dstr(d){var y=d.getFullYear(),m=('0'+(d.getMonth()+1)).slice(-2),x=('0'+d.getDate()).slice(-2);return y+'-'+m+'-'+x}
  function lastDays(n){var o=[],t=new Date();t.setHours(12,0,0,0);for(var i=n-1;i>=0;i--){var d=new Date(t);d.setDate(d.getDate()-i);o.push(dstr(d))}return o}
  /* ECG path: vals 0..1 per slot, 0 = flat rest day. Left-to-right in LTR box (traces are drawn direction:ltr). */
  function path(vals,w,h,pad){
    var n=vals.length,sw=(w-pad*2)/n,base=h*.64,amp=h*.56,d='M'+pad+' '+base;
    vals.forEach(function(v,i){
      var x=pad+i*sw;
      if(v<=0){d+=' L'+(x+sw).toFixed(1)+' '+base;return}
      var a=amp*(.3+.7*v);
      d+=' L'+(x+sw*.12).toFixed(1)+' '+base+' q'+(sw*.08).toFixed(1)+' '+(-h*.08).toFixed(1)+' '+(sw*.16).toFixed(1)+' 0'
       +' L'+(x+sw*.42).toFixed(1)+' '+base+' L'+(x+sw*.48).toFixed(1)+' '+(base+h*.1).toFixed(1)
       +' L'+(x+sw*.56).toFixed(1)+' '+(base-a).toFixed(1)+' L'+(x+sw*.64).toFixed(1)+' '+(base+h*.14).toFixed(1)
       +' L'+(x+sw*.72).toFixed(1)+' '+base+' q'+(sw*.1).toFixed(1)+' '+(-h*.1).toFixed(1)+' '+(sw*.2).toFixed(1)+' 0'
       +' L'+(x+sw).toFixed(1)+' '+base;
    });
    return d;
  }
  function svg(vals,w,h,cls,opt){
    opt=opt||{};var pad=4,d=path(vals,w,h,pad),extra='';
    if(opt.gapFrom!=null){var sw=(w-pad*2)/vals.length;extra='<rect class="vt-gap" x="'+(pad+opt.gapFrom*sw).toFixed(1)+'" y="'+(h*.2)+'" width="'+((vals.length-opt.gapFrom)*sw).toFixed(1)+'" height="'+(h*.6)+'" rx="4"/>'}
    var peak=opt.peak!=null?'<circle class="vt-peak" cx="'+(pad+(opt.peak+.56)*((w-pad*2)/vals.length)).toFixed(1)+'" cy="'+(h*.64-h*.56*(.3+.7*vals[opt.peak])).toFixed(1)+'" r="3.4"/>':'';
    return '<svg class="vt-svg '+(cls||'')+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true" direction="ltr">'+extra
      +'<line class="vt-base" x1="0" x2="'+w+'" y1="'+(h*.64)+'" y2="'+(h*.64)+'"/><path class="vt-line" pathLength="1" d="'+d+'"/>'+peak+'</svg>';
  }

  /* ---------- Home: 28-day pulse inside the streak card ---------- */
  function pulse(main){
    var card=$('.card.streak',main); if(!card) return;
    var W=window._hmSessions; if(!W) return;
    var days=lastDays(28),by={};W.forEach(function(s){if(!s.log_date)return;var o=by[s.log_date]||(by[s.log_date]={n:0,v:0});o.n++;o.v+=(+s.volume||0)});
    var sig=W.length+'|'+days[27],cur=$('[data-vt-pulse]',card);
    if(cur&&cur.getAttribute('data-sig')===sig) return; if(cur) cur.remove();
    var maxV=0;days.forEach(function(d){if(by[d]&&by[d].v>maxV)maxV=by[d].v});
    var vals=days.map(function(d){var o=by[d];if(!o)return 0;return maxV>0&&o.v>0?Math.max(.25,o.v/maxV):.45});
    var n=days.filter(function(d){return by[d]}).length,gap=0,run=0;days.forEach(function(d){if(by[d])run=0;else{run++;if(run>gap)gap=run}});
    var peak=-1;if(maxV>0&&n>=2){days.forEach(function(d,i){if(by[d]&&by[d].v===maxV)peak=i})}
    var tail=0;for(var i=27;i>=0&&!by[days[i]];i--)tail++;
    var box=document.createElement('div');box.className='vt-pulse';box.setAttribute('data-vt-pulse','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>نبض ٢٨ يوم</b><small>كل نبضة = يوم تمرين · الخط المستقيم = راحة</small></div>'
      +'<div class="vt-scr">'+svg(vals,336,92,'vt-big',{peak:peak>=0?peak:null,gapFrom:tail>=4&&n>0?28-tail:null})+'<i class="vt-sweep ii-fx"></i></div>'
      +'<div class="vt-tiles"><div><small>أيام تمرين</small><b>'+ar(n)+'<em>/٢٨</em></b></div><div><small>أطول راحة</small><b>'+ar(gap)+'<em>يوم</em></b></div>'
      +'<div><small>أعلى جلسة</small><b>'+(maxV>0?ar(Math.round(maxV).toLocaleString('en'))+'<em>كجم</em>':'—')+'</b></div></div>'
      +'<p class="vt-note">'+(tail>=4?'الخط المستقيم من '+ar(tail)+' أيام. رجّع النبض بتمرينة النهارده.':n?'الدايرة على أعلى جلسة في الفترة دي.':'لسه مفيش تمارين متسجلة. أول تمرينة بتبدأ النبض.')+'</p>';
    var h=$('.card-h',card);if(h&&h.nextSibling)card.insertBefore(box,h.nextSibling);else card.appendChild(box);
    /* compact copy at the bottom of the hero card so the pulse is visible without opening the drawer */
    var hero=$('.card.hero',main);if(hero){var o=$('[data-vt-hero]',hero);if(o)o.remove();
      var hb=document.createElement('div');hb.className='vt-hero';hb.setAttribute('data-vt-hero','1');
      hb.innerHTML='<div class="vt-hh"><b>نبضك ٢٨ يوم</b><small>'+ar(n)+' يوم تمرين</small></div><div class="vt-scr">'+svg(vals,336,52,'vt-sm',{gapFrom:tail>=4&&n>0?28-tail:null})+'</div>';
      hero.appendChild(hb);}
  }

  /* The readiness answers come in two shapes under the same key (Recovery Ring: e/s/z = 0..2, check-in sheet: sleep/energy/sore/stress = 1..5 + score). Read both. */
  var W3={e:40,s:35,z:25};
  function rd(r){
    if(!r||typeof r!=='object') return null;
    if(r.e!=null||r.s!=null||r.z!=null){var t=0,n=0;Object.keys(W3).forEach(function(k){if(r[k]!=null){t+=(r[k]+1)/3*W3[k];n+=W3[k]}});if(!n)return null;
      return {v:t/n,kind:'ring',pct:Math.round(t/n*100),f:[['طاقتك',r.e],['العضلات',r.s],['نومك',r.z]].filter(function(x){return x[1]!=null}).map(function(x){return [x[0],(x[1]+1)/3,x[1]]})}}
    if(+r.score>0) return {v:Math.max(0,(+r.score-1)/4),kind:'sheet',score:+r.score,f:FACT.map(function(f){var v=+r[f[0]]||3;return [f[1],v/5,v]})};
    return null;
  }
  /* ---------- Home: 7-day readiness trace inside the recovery card (own answers, this device) ---------- */
  function ready7(main){
    var card=$('.rd-card',main),c=(typeof S!=='undefined'&&S.client); if(!card||!c) return;
    var days=lastDays(7),vals=[],any=0;
    days.forEach(function(d){var v=0;try{var q=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+d)||'null'));if(q){v=Math.max(.2,q.v);any++}}catch(e){}vals.push(v)});
    /* no answered days: the readiness card now draws its own 7-day line (measured + answered),
       so an empty flat trace here would only look like a broken chart. Draw nothing. */
    if(!any){var stale=$('[data-vt-r7]',card);if(stale)stale.remove();return}
    var sig=vals.join(),cur=$('[data-vt-r7]',card);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var box=document.createElement('div');box.className='vt-r7';box.setAttribute('data-vt-r7','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>جاهزيتك ٧ أيام</b><small>من إجاباتك أنت على الموبايل ده. مش قياس جهاز.</small></div><div class="vt-scr">'+svg(vals,336,56,'vt-sm')+'</div>';
    var hero=$('.rd-hero',card);if(hero&&hero.parentNode)hero.parentNode.insertBefore(box,hero.nextSibling);
  }

  /* ---------- Home: why today's plan looks the way it does (the app's own rule, shown with the client's own answers) ---------- */
  var FACT=[['sleep','نومك'],['energy','طاقتك'],['sore','العضلات'],['stress','الهدوء']];
  function why(main){
    var ban=$('.ready',main)||$('[data-vt-r7]',main),c=(typeof S!=='undefined'&&S.client); if(!ban||!c) return;
    var r=null;try{r=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+dstr(new Date()))||'null'))}catch(e){} if(!r) return;
    var sig=r.f.map(function(f){return f[2]}).join()+r.kind,cur=$('[data-vt-why]',main);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var rule;
    if(r.kind==='ring') rule=r.pct<50?'خفّف النهارده: مجموعة أقل من كل تمرين وآخر مجموعة على RIR 3. الأوزان في برنامجك زي ما هي.':r.pct<75?'اتمرن عادي بس بتركيز: آخر مجموعة على RIR 2. الأوزان زي ما هي.':'جسمك مستعد. اشتغل على الأوزان المخططة.';
    else rule=r.score<2.8?'اليوم الخفيف شغال: مجموعة أقل في كل تمرين و RIR أعلى بواحد. الأوزان في برنامجك زي ما هي.':r.score<3.8?'مفيش تعديل. كمّل بالخطة بالظبط.':'يوم مناسب تحاول تكسر رقمك. الخطة زي ما هي.';
    var box=document.createElement('div');box.className='vt-why';box.setAttribute('data-vt-why','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>ليه الخطة كده النهارده؟</b></div>'+r.f.map(function(f){var k=f[1]<=.4?'bad':f[1]<.75?'mid':'good';return '<div class="vt-fr"><span>'+f[0]+'</span><i><u class="'+k+'" style="width:'+Math.round(f[1]*100)+'%"></u></i></div>'}).join('')
      +'<p class="vt-note">'+rule+' ده اقتراح من إجاباتك. كوتشك هو اللي يعدّل برنامجك.</p>';
    ban.parentNode.insertBefore(box,ban.nextSibling);
  }

  /* ---------- Coach: ward counters + a trace per client (real sessions, existing risk dots) ---------- */
  var WD={t:0,rows:null,busy:0};
  function loadWard(cb){
    if(WD.rows&&Date.now()-WD.t<60000) return cb();
    if(WD.busy) return; WD.busy=1;
    try{ sb.from('workout_sessions').select('client_id,log_date').gte('log_date',lastDays(14)[0]).then(function(r){WD.busy=0;WD.t=Date.now();WD.rows=r&&!r.error&&r.data?r.data:null;cb()},function(){WD.busy=0;WD.rows=null;cb()}); }catch(e){WD.busy=0}
  }
  function ward(main){
    var list=$('#cl',main); if(!list||!list.parentNode) return;
    var rows=list.querySelectorAll('.client'); if(!rows.length) return;
    var cnt={bad:0,mid:0,good:0};
    rows.forEach(function(r){var k=r.querySelector('.risk');var lv=k?(k.classList.contains('bad')?'bad':k.classList.contains('mid')?'mid':'good'):null;r.setAttribute('data-vt-lv',lv||'');if(lv)cnt[lv]++});
    var sig=cnt.bad+'/'+cnt.mid+'/'+cnt.good+'/'+rows.length+'/'+(WD.rows?WD.rows.length:'x');
    var bar=$('[data-vt-ward]',main);
    if(!bar||bar.getAttribute('data-sig')!==sig){
      if(bar)bar.remove();
      bar=document.createElement('div');bar.className='vt-ward';bar.setAttribute('data-vt-ward','1');bar.setAttribute('data-sig',sig);
      bar.innerHTML='<div class="vt-h"><b>غرفة المتابعة</b><small>من علامات الخطر الموجودة وتسجيلات التمرين</small></div><div class="vt-cn"><div class="al"><small>إنذار</small><b>'+ar(cnt.bad)+'</b></div><div class="wa"><small>متابعة</small><b>'+ar(cnt.mid)+'</b></div><div class="ok"><small>ثابت</small><b>'+ar(cnt.good)+'</b></div></div>';
      list.parentNode.insertBefore(bar,list);
    }
    loadWard(function(){
      if(!WD.rows) return; var days=lastDays(14),by={};
      WD.rows.forEach(function(s){(by[s.client_id]=by[s.client_id]||{})[s.log_date]=1});
      list.querySelectorAll('.client').forEach(function(r){
        var id=r.getAttribute('data-id'),m=by[id]||{},vals=days.map(function(d){return m[d]?.8:0}),tail=0;for(var i=13;i>=0&&!m[days[i]];i--)tail++;
        var s=vals.join(),cur=r.querySelector('[data-vt-mini]');if(cur&&cur.getAttribute('data-sig')===s)return;if(cur)cur.remove();
        var nm=r.querySelector('.nm');if(!nm)return;
        var w=document.createElement('div');w.className='vt-mini'+(r.getAttribute('data-vt-lv')==='bad'?' al':'');w.setAttribute('data-vt-mini','1');w.setAttribute('data-sig',s);
        w.innerHTML=svg(vals,168,26,'vt-xs',{gapFrom:tail>=4&&tail<14?14-tail:null});nm.appendChild(w);
      });
    });
  }

  function reg(){ if(!window.IIfx) return setTimeout(reg,300);
    IIfx.register('home',function(m){pulse(m);ready7(m);why(m)});
    IIfx.register('clients',ward);
    /* streak card is filled async after Home renders: poll briefly */
    var n=0,t=setInterval(function(){n++;try{if(typeof S!=='undefined'&&S.tab==='home'){var m=document.getElementById('main');if(m){pulse(m);ready7(m)}}}catch(e){} if(n>20)clearInterval(t)},700);
  }
  reg();
})();
