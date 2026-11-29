/* ======================================================================
   Mofit PRO icon pack — 13 drawn glyphs for the coaching surface.
   Same contract as icons.js: 24px grid, 1.8 stroke, round joins,
   ember accent layer (class="a"). Merges into ICO / ICO_GRP on load,
   so ico('barbell') works anywhere the base set works.
   ====================================================================== */
(function(){
const _A='class="a"';
Object.assign(ICO,{
  barbell:`<path d="M1.5 12h21"/><rect x="4" y="6.5" width="2.6" height="11" rx="1"/><rect x="17.4" y="6.5" width="2.6" height="11" rx="1"/><rect x="7.4" y="8.5" width="1.8" height="7" rx=".8"/><rect x="14.8" y="8.5" width="1.8" height="7" rx=".8"/><rect ${_A} x="4.9" y="8.5" width=".8" height="7" rx=".4"/><rect ${_A} x="18.3" y="8.5" width=".8" height="7" rx=".4"/>`,
  kettlebell:`<path d="M8.6 12.4V8a3.4 3.4 0 016.8 0v4.4"/><circle cx="12" cy="15.6" r="5.4"/><path ${_A} d="M9.8 15.6a2.2 2.2 0 014.4 0c0 1.6-1 2.6-2.2 2.6s-2.2-1-2.2-2.6z"/>`,
  whistle:`<circle cx="9.5" cy="14.5" r="5.5"/><path d="M9.5 9h11.5l-1.6 3.2H9.5"/><circle ${_A} cx="9.5" cy="14.5" r="1.9"/>`,
  shaker:`<path d="M8.2 7h7.6l-.9 12.8a2 2 0 01-2 1.7h-1.8a2 2 0 01-2-1.7L8.2 7z"/><path d="M8.2 7L7.4 4.8h9.2L15.8 7M10.2 4.8V3h3.6v1.8"/><path ${_A} d="M8.7 12.2h6.6l-.5 7.6a2 2 0 01-2 1.7h-1.6a2 2 0 01-2-1.7z" opacity=".4"/>`,
  treadmill:`<path d="M2.5 19.5h19"/><path d="M5.5 19.5L9 9.5h5"/><path d="M14 9.5h3.5l2.5 10"/><path ${_A} d="M9 9.5h5v1.6H9z"/>`,
  bag:`<rect x="8" y="7.5" width="8" height="13" rx="4"/><path d="M12 7.5V3.5M8.5 3.5h7"/><path ${_A} d="M8 13.5h8v2H8z"/>`,
  pullup:`<path d="M2.5 4.5h19"/><path d="M6.5 4.5V8M17.5 4.5V8"/><circle cx="12" cy="11.5" r="2.6"/><path d="M12 14v3.5M8.5 21l3.5-3.5L15.5 21"/>`,
  jumprope:`<path d="M4.5 3.5v5M19.5 3.5v5"/><rect ${_A} x="3.4" y="2.5" width="2.2" height="4" rx="1"/><rect ${_A} x="18.4" y="2.5" width="2.2" height="4" rx="1"/><path d="M4.5 8.5c0 9.5 15 9.5 15 0"/>`,
  ropes:`<path d="M3 19c1.5-6 4-6 5.5-2.5S12 19 13.5 15.5 17 10 21 12"/><path ${_A} d="M3 14.5c1.5-5 4-5 5.5-1.8" opacity=".5"/>`,
  podium:`<path d="M2.5 21h19"/><path d="M3.5 21v-5.5h5V21M9.5 21V11h5v10M15.5 21V7h5v14"/><rect ${_A} x="9.5" y="11" width="5" height="2"/>`,
  bed:`<path d="M3 18V8"/><path d="M3 14.5h18V18"/><path d="M3 14.5c0-1.8 1.4-2.8 3.2-2.8H13c4.2 0 8 .9 8 2.8"/><circle ${_A} cx="6.8" cy="10.5" r="1.6"/>`,
  belt:`<path d="M2.5 10.5h19v5h-19z"/><rect ${_A} x="10" y="11.6" width="4" height="2.8" rx=".8"/><path d="M2.5 13h19"/>`,
  flex:`<path d="M4 20c2-1.2 3.5-1.7 6-1.7 3.5 0 6.5 1.4 9 .6.9-3.5-.6-7-4.2-8.4-1.4-.5-2.8-.4-4 .3L8 7.2 9.2 4.4 6.6 3 4.2 8.4c-.6 1.3-.4 2.7.6 3.6l2.3 2"/><path ${_A} d="M11 10.6c1.2-.8 2.6-.9 4-.3 2 .8 3.3 2.3 3.9 4.2-2.3.7-5.2.1-7.6-1.6z"/>`
});
Object.assign(ICO_GRP,{
  barbell:"lift",kettlebell:"lift",pullup:"lift",treadmill:"lift",bag:"lift",ropes:"lift",jumprope:"lift",flex:"lift",belt:"lift",
  whistle:"coach",podium:"fire",shaker:"food",bed:"rest"
});
})();
