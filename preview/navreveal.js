/* Coach nav: keep the active tab fully in view in the scrolling strip (11 tabs).
   Presentation only; works alongside navfix.js which dims partly-visible tabs. */
(function () {
  const reveal = () => {
    try {
      const nav = document.getElementById("nav"); if (!nav) return;
      const on = nav.querySelector("button.on"); if (!on) return;
      const nr = nav.getBoundingClientRect(), br = on.getBoundingClientRect();
      if (br.left < nr.left + 6 || br.right > nr.right - 6) {
        nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
      }
    } catch (e) {}
  };
  let n = 0;
  const t = setInterval(() => {
    try {
      const nav = document.getElementById("nav");
      if (nav && !nav.dataset.rvHook) { nav.dataset.rvHook = "1"; nav.addEventListener("click", () => setTimeout(reveal, 150)); }
      reveal();
    } catch (e) {}
    if (++n > 120) clearInterval(t);
  }, 150);
})();
