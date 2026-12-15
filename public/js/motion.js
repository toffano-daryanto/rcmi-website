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
