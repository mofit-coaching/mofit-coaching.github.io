/* ======================================================================
   MO FIT loading screens — tiny controller.
   const done = MOLoad.show('pulse'|'ember'|'plates', 'رسالة اختيارية');
   ... later: done();   // fades the loader out and removes it
   ====================================================================== */
window.MOLoad=(function(){
  const ECG='M0 60 H70 l10-14 12 30 14-52 12 40 10-16 H150 l9-12 11 26 13-44 12 34 9-12 H300';
  const FLAME='M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.3-5 3.4-7.8.4 1.9 1.4 3 2.6 3.6C11.3 7.4 12.6 4.6 15.2 3c-.4 2.6.6 4.4 1.9 6.2 1 1.4 1.4 2.8 1.4 4.6C18.5 18.4 15.9 21 12 21z';
  const CORE='M12 21c-1.8 0-3-1.2-3-2.9 0-1.7 1.3-2.5 2-4 .9 1.3 2.9 2.1 3.6 3.6.6 1.6-.6 3.3-2.6 3.3z';
  function stage(kind){
    if(kind==='pulse') return `<div class="mk-stage"><svg viewBox="0 0 300 96" preserveAspectRatio="none"><path class="ecg-base" d="${ECG}"/><path class="ecg" d="${ECG}"/></svg></div>`;
    if(kind==='ember') return `<div class="mk-stage"><svg viewBox="0 0 24 24"><path class="fl" d="${FLAME}"/><path class="fl f2" d="${FLAME}" transform="translate(0 0) scale(1)"/><path class="fl-core" d="${CORE}"/></svg><i class="spark"></i><i class="spark"></i><i class="spark"></i></div>`;
    return `<div class="mk-stage"><div class="bar"></div><i class="pl p1"></i><i class="pl p2"></i><i class="pl p3"></i><i class="pl p4"></i></div><div class="track"><i></i></div>`;
  }
  function show(kind,msg){
    if(!['pulse','ember','plates'].includes(kind)) kind='pulse';
    const el=document.createElement('div');
    el.className='moload mk-'+kind;
    el.setAttribute('role','status');
    el.innerHTML=stage(kind)+`<div class="mk-wm" aria-label="MO FIT"><span>MO</span><span class="f">FIT</span></div><div class="mk-sub">${msg||''}</div>`;
    document.body.appendChild(el);
    let gone=false;
    return function(){ if(gone) return; gone=true; el.classList.add('out'); setTimeout(()=>el.remove(),500); };
  }
  return {show};
})();
