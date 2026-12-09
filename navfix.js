/* Coach nav: the strip holds up to 11 tabs, so make it obviously scrollable and
   keep the active tab in view. Presentation only; no tab is removed or renamed. */
(function () {
  const css = `
  @media(max-width:899px){
    #nav{ -webkit-mask-image:linear-gradient(to left,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);
          mask-image:linear-gradient(to left,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%); }
    #nav::after{content:"";position:sticky;left:0;flex:none;width:14px;margin-inline-start:-14px;pointer-events:none}
  }`;
  try { const st = document.createElement("style"); st.id = "navFixCss"; st.textContent = css; document.head.appendChild(st); } catch (e) {}

  const reveal = () => {
    try {
      const nav = document.getElementById("nav"); if (!nav) return;
      const on = nav.querySelector("button.on");
      if (!on) return;
      const nr = nav.getBoundingClientRect(), br = on.getBoundingClientRect();
      if (br.left < nr.left + 8 || br.right > nr.right - 8) {
        nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
      }
    } catch (e) {}
  };
  let n = 0;
  const t = setInterval(() => {
    try {
      const nav = document.getElementById("nav");
      if (nav && !nav.dataset.navFix) { nav.dataset.navFix = "1"; nav.addEventListener("click", () => setTimeout(reveal, 120)); }
      reveal();
    } catch (e) {}
    if (++n > 120) clearInterval(t);
  }, 150);
})();
