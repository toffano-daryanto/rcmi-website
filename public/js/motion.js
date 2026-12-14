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
  const CAR = `<svg viewBox="0 0 44 22" aria-hidden="true">
    <rect x="1" y="4" width="4" height="14" rx="1" fill="#1b1b1e"/>
    <rect x="8" y="0.5" width="8" height="5" rx="1.5" fill="#0d0d0f"/><rect x="8" y="16.5" width="8" height="5" rx="1.5" fill="#0d0d0f"/>
    <rect x="28" y="1" width="7" height="4.5" rx="1.5" fill="#0d0d0f"/><rect x="28" y="16.5" width="7" height="4.5" rx="1.5" fill="#0d0d0f"/>
    <path d="M4 8h6l4-2.5h13l5 2.5h6c2.6 0 4 1.3 4 3s-1.4 3-4 3h-6l-5 2.5H14L10 14H4z" fill="#D6102B"/>
    <path d="M14 11h22" stroke="#BA9B61" stroke-width="1.2"/>
    <ellipse cx="21" cy="11" rx="4.2" ry="2.3" fill="#0d0d0f"/>
    <rect x="39.5" y="3" width="3" height="16" rx="1" fill="#D6102B"/>
  </svg>`;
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
    const s = el("rx-sweep", `<i></i><i></i><i></i><b>${CAR}</b>`);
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
