// RCMI motion for the "Garage" theme: intro splash (once per visit), a race-car cursor (mouse only),
// a race "sweep" when the page changes, scroll-in reveals and image zoom on hover.
// Off with the classic theme and for visitors who ask their device for reduced motion.
(() => {
  const theme = document.getElementById("theme-garage");
  if (!theme || theme.media === "not all") return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  const root = document.documentElement;
  root.classList.add("motion");
  const CAR = `<svg viewBox="0 0 48 24" aria-hidden="true">
    <rect x="9" y="0.6" width="7" height="4" rx="1.4" fill="#0d0d0f"/><rect x="9" y="19.4" width="7" height="4" rx="1.4" fill="#0d0d0f"/>
    <rect x="32" y="1.2" width="6.5" height="3.6" rx="1.4" fill="#0d0d0f"/><rect x="32" y="19.2" width="6.5" height="3.6" rx="1.4" fill="#0d0d0f"/>
    <path d="M4 5.2Q4 3.4 6 3.4H31Q40 3.8 44.5 8Q46.6 10 46.6 12T44.5 16Q40 20.2 31 20.6H6Q4 20.6 4 18.8Z" fill="#D6102B"/>
    <path d="M7 6.5h11M7 8.5h11M7 10.5h11M7 13.5h11M7 15.5h11M7 17.5h11" stroke="#8E0A1C" stroke-width=".8"/>
    <rect x="18.5" y="6.4" width="7" height="11.2" rx="1.6" fill="#B30D24"/>
    <path d="M25.5 6.6L32.5 7.6Q34.4 12 32.5 16.4L25.5 17.4Q24.4 12 25.5 6.6Z" fill="#101013"/>
    <path d="M20 4.1h5M20 19.9h5" stroke="#101013" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M42.2 7.4l2 1.6M42.2 16.6l2-1.6" stroke="#101013" stroke-width="1.1" stroke-linecap="round"/>
    <rect x="0.6" y="2.2" width="3.4" height="19.6" rx="1" fill="#141416"/>
    <rect x="0.6" y="2.2" width="3.4" height="2.2" rx=".8" fill="#D6102B"/><rect x="0.6" y="19.6" width="3.4" height="2.2" rx=".8" fill="#D6102B"/>
  </svg>`;
  // Side-view line drawing of a 1980s wedge supercar (original artwork) for the page-change sweep
  const SIDE = `<svg viewBox="0 0 200 52" aria-hidden="true" fill="none" stroke="#D6102B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"> <path d="M6 39 C10 35 22 33.5 34 32.5 L70 29 C76 26.5 84 21 94 18.2 C102 16.4 114 16.2 121 17.6 C134 19.4 152 20.6 170 21.6 L183 22.6 L184.5 36"/> <path d="M6 39 L33 39.5"/> <path d="M33 39.5 C34 28.5 58 28.5 59 39.5"/> <path d="M59 39.5 L138 39.5"/> <path d="M138 39.5 C139 27.8 166 27.8 167 39.5"/> <path d="M167 39.5 L184.5 38"/> <path d="M86 25.2 C91 21.6 97 19.6 104 19 L116 18.8 C119 21 121 23.5 122 26.4"/> <path d="M106 19 L107.5 27"/> <path d="M124 27.5 C130 26.8 136 27 141 28.6"/> <path d="M84 26 L86 38"/> <path d="M168 21.4 L171 9.5 M181 22.4 L183 9"/> <path d="M161 10 L194 7.6"/> <path d="M193.6 7.6 L194.6 14"/> <path d="M36.5 41.5 C40 49 52 49 55.5 41.5" stroke-width="1.6" opacity=".7"/> <path d="M141.5 41.5 C145 49 160 49 163.5 41.5" stroke-width="1.6" opacity=".7"/> </svg>`;
  const el = (cls, html) => { const d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; return d; };

  // 1) Intro splash — once per browser session
  let seen = false;
  try { seen = !!sessionStorage.getItem("rcmi-intro"); sessionStorage.setItem("rcmi-intro", "1"); } catch (e) {}
  if (!seen) {
    const intro = el("rx-intro", `<div class="rx-intro-in"><img src="/img/logo-white.png" alt="RCMI"><p>Small scale · Big passion</p></div><span class="rx-streak"></span>`);
    document.body.appendChild(intro);
    setTimeout(() => intro.remove(), 2200);
  }

  // 2) Race-car cursor (mouse/trackpad only)
  if (matchMedia("(pointer: fine)").matches) {
    const car = el("rx-car", CAR);
    document.body.appendChild(car);
    let x = -100, y = -100, tx = x, ty = y, ang = 0, tang = 0, live = false;
    addEventListener("mousemove", (e) => {
      const dx = e.clientX - tx, dy = e.clientY - ty;
      if (Math.abs(dx) + Math.abs(dy) > 2) tang = Math.atan2(dy, dx);
      tx = e.clientX; ty = e.clientY;
      if (!live) { x = tx; y = ty; live = true; car.classList.add("on"); }
    }, { passive: true });
    document.addEventListener("mouseleave", () => { live = false; car.classList.remove("on"); });
    const tick = () => {
      x += (tx + 22 - x) * 0.16; y += (ty + 20 - y) * 0.16;
      let d = tang - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); ang += d * 0.14;
      car.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${ang}rad)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 3) Race sweep when the page (route) changes
  const page = () => location.hash.split("?")[0].split("/").slice(0, 2).join("/");
  let last = page();
  addEventListener("hashchange", () => {
    const now = page(); if (now === last) return; last = now;
    const s = el("rx-sweep", `<i></i><i></i><i></i><b>${SIDE}</b>`);
    document.body.appendChild(s); setTimeout(() => s.remove(), 900);
    const main = document.getElementById("main");
    if (main) { main.classList.remove("rx-enter"); void main.offsetWidth; main.classList.add("rx-enter"); }
  });

  // 4) Scroll-in reveal for headings, cards and photos
  const SEL = "#main h1, #main h2, #main .kicker, #main .pcard, #main .ct-card, #main .ig-card, #main .hs-text > *, #main .pn-stats > div, #main .gcard, #main .news-card, #main .ncard, #main .feat, #main .tile, #main .shop-head";
  const io = new IntersectionObserver((list) => {
    for (const en of list) if (en.isIntersecting) { en.target.classList.add("rx-in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
  let queued = false;
  const scan = () => {
    queued = false;
    document.querySelectorAll(SEL).forEach((n, i) => {
      if (n.classList.contains("rx-r") || n.closest("dialog, .mcard")) return;
      n.classList.add("rx-r"); n.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(n);
    });
  };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(scan); } }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
