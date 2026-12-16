/* motion-kit.js — light, shared motion for Toffano's sites.
   Scroll reveals, page/screen transitions, hover & tap feel, number counters and chart draw-in.
   - No dependencies, no inline styles or <style> tags (works with strict Content-Security-Policy).
   - Does nothing for visitors who ask for reduced motion.
   - Leaves alone anything that already animates (CSS animations, existing reveal classes, GSAP).
   - Never hides content without a fallback: if anything goes wrong, everything stays visible. */
(function () {
  'use strict';
  if (window.__motionKit) return;
  window.__motionKit = 1;
  var mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) return;
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  var EASE = 'cubic-bezier(.2,.7,.2,1)';
  var t0 = performance.now(), lastNav = t0;
  var seen = new WeakSet();

  // things we never touch
  var SKIP = 'input,textarea,select,option,table,thead,tbody,tr,td,th,svg *,canvas,video,iframe,[contenteditable],' +
    '.reveal,[data-reveal],[data-anim],[data-aos],[data-motion],[data-no-motion],.no-motion,.toast,[role=dialog],[aria-modal],dialog';
  // blocks that reveal on scroll
  var BLOCKS = 'main section,section,article,.card,.panel,.tile,.box,.stat,.kpi,[class*="card"],[class*="tile"],li.item,.grid>*,.row>.col';
  // controls that lift and press
  var PRESS = 'button,.btn,a.button,[role=button],.card,[class*="card"],.tile';

  function skipped(el) {
    if (!el || el.nodeType !== 1 || seen.has(el)) return true;
    if (el.closest(SKIP)) return true;
    var cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.position === 'sticky' || cs.display === 'none' || cs.display === 'contents') return true;
    if (cs.animationName && cs.animationName !== 'none') return true;
    if (el.style.opacity || el.style.transform || el.style.translate || el.style.visibility) return true; // already driven by the page's own motion (e.g. GSAP)
    return false;
  }
  // only reveal the outermost matching block, so nested cards don't double-animate
  function hasRevealAncestor(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.__mkReveal) return true;
    return false;
  }
  var recent = function () { var n = performance.now(); return n - t0 < 1200 || n - lastNav < 700; };

  /* ---------- scroll reveals ---------- */
  var io = new IntersectionObserver(function (entries) {
    var i = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var el = e.target, d = Math.min(i++, 6) * 60;
      var a = el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
        { duration: 600, delay: d, easing: EASE, fill: 'backwards' });
      a.onfinish = a.oncancel = function () { el.style.opacity = ''; };
      el.style.opacity = '';
      counters(el); charts(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  function reveal(el) {
    if (skipped(el) || hasRevealAncestor(el)) return;
    if (el.querySelector(BLOCKS)) return;          // reveal the smallest blocks (cards), not whole sections around them
    var r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 24 || r.height > innerHeight * 2.5) return;
    seen.add(el); el.__mkReveal = 1;
    var inView = r.top < innerHeight && r.bottom > 0;
    if (inView) {
      if (recent()) { // first screen or just after a page change: gentle entrance
        el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
          { duration: 450, delay: Math.max(0, Math.min(400, (r.top / innerHeight) * 300)), easing: EASE, fill: 'backwards' });
      }
      counters(el); charts(el);
      return;
    }
    el.style.opacity = '0';           // below the fold: hidden until it scrolls in
    io.observe(el);
  }

  /* ---------- hover & tap ---------- */
  function press(el) {
    if (el.__mkPress || el.closest(SKIP) || el.closest('nav,header,.nav,.tabbar,.tabs')) return;
    var cs = getComputedStyle(el);
    if (cs.position === 'fixed' || (cs.transform && cs.transform !== 'none')) return;
    el.__mkPress = 1;
    var card = el.matches('.card,[class*="card"],.tile');
    el.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || el.disabled) return;
      el.animate([{ translate: '0 0' }, { translate: card ? '0 -4px' : '0 -2px' }], { duration: 180, easing: EASE, fill: 'forwards' });
    });
    el.addEventListener('pointerleave', function () {
      el.animate([{ translate: card ? '0 -4px' : '0 -2px' }, { translate: '0 0' }], { duration: 220, easing: EASE, fill: 'forwards' });
    });
    el.addEventListener('pointerdown', function () {
      if (el.disabled) return;
      el.animate([{ scale: '1' }, { scale: card ? '.985' : '.96' }, { scale: '1' }], { duration: 260, easing: EASE });
    });
  }

  /* ---------- number counters ---------- */
  var NUM = /^([^\d\-]{0,4})(-?[\d.,]+)([^\d]{0,6})$/;
  function counters(root) {
    var els = root.querySelectorAll ? root.querySelectorAll('b,strong,span,div,p,h1,h2,h3,h4,dd,[data-count]') : [];
    var n = 0;
    for (var i = 0; i < els.length && n < 12; i++) {
      var el = els[i];
      if (el.__mkCount || el.children.length || el.closest(SKIP)) continue;
      var txt = (el.textContent || '').trim();
      if (txt.length > 18) continue;
      var m = NUM.exec(txt); if (!m) continue;
      var fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 22 && !el.hasAttribute('data-count')) continue;
      el.__mkCount = 1; n++;
      count(el, txt, m);
    }
  }
  function count(el, txt, m) {
    var raw = m[2], thou = /\.\d{3}(\D|$)/.test(raw) && !/,\d{1,2}$/.test(raw) ? '.' : ',';
    var dec = thou === '.' ? ',' : '.';
    var clean = raw.split(thou).join('').replace(dec, '.');
    var val = parseFloat(clean); if (!isFinite(val) || val === 0) return;
    var places = (clean.split('.')[1] || '').length;
    var fmt = function (v) {
      var s = Math.abs(v).toFixed(places).split('.');
      s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, raw.indexOf(thou) >= 0 ? thou : '');
      return (v < 0 ? '-' : '') + s.join(dec);
    };
    var start = performance.now(), last = txt;
    (function step(now) {
      if ((el.textContent || '').trim() !== last) return;          // the app changed it: stop
      var k = Math.min(1, (now - start) / 1100), e = 1 - Math.pow(1 - k, 3);
      last = k < 1 ? m[1] + fmt(val * e) + m[3] : txt;
      el.textContent = last;
      if (k < 1) requestAnimationFrame(step);
    })(start);
  }

  /* ---------- chart draw-in (SVG lines and bars) ---------- */
  function charts(root) {
    var svgs = root.tagName === 'svg' ? [root] : root.querySelectorAll ? root.querySelectorAll('svg') : [];
    for (var i = 0; i < svgs.length; i++) {
      var svg = svgs[i];
      if (svg.__mkChart) continue;
      var r = svg.getBoundingClientRect();
      if (r.width < 160 || r.height < 60) continue;                // icons and logos stay as they are
      svg.__mkChart = 1;
      svg.querySelectorAll('polyline,path').forEach(function (p) {
        var cs = getComputedStyle(p);
        if (cs.fill !== 'none' || !p.getTotalLength) return;
        var L = p.getTotalLength(); if (L < 40) return;
        p.animate([{ strokeDasharray: L + ' ' + L, strokeDashoffset: L }, { strokeDasharray: L + ' ' + L, strokeDashoffset: 0 }],
          { duration: 1100, easing: EASE });
      });
      svg.querySelectorAll('rect').forEach(function (b, j) {
        var h = +b.getAttribute('height'); if (!(h > 2)) return;
        b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'bottom';
        b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 700, delay: Math.min(j, 20) * 25, easing: EASE, fill: 'backwards' });
      });
    }
  }

  /* ---------- page & screen transitions ---------- */
  function screenFade() {
    lastNav = performance.now();
    var root = document.querySelector('main,#app,#view,#root,.app,.page') || document.body;
    root.animate([{ opacity: .35, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
  }
  addEventListener('hashchange', screenFade);
  addEventListener('popstate', function () { lastNav = performance.now(); });
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    history[k] = function () { var r = orig.apply(this, arguments); if (k === 'pushState') screenFade(); return r; };
  });
  // smooth fade between separate pages (browsers that support cross-document view transitions)
  try {
    if (document.adoptedStyleSheets && window.CSSStyleSheet) {
      var sh = new CSSStyleSheet();
      sh.replaceSync('@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}');
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sh);
    }
  } catch (e) {}

  /* ---------- scan now and whenever the page changes ---------- */
  var queued = false;
  function scan(root) {
    root = root || document.body;
    if (!root.querySelectorAll) return;
    var b = root.querySelectorAll(BLOCKS);
    for (var i = 0; i < b.length && i < 400; i++) reveal(b[i]);
    var p = root.querySelectorAll(PRESS);
    for (var j = 0; j < p.length && j < 400; j++) press(p[j]);
  }
  function rescan() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; scan(); }); }
  function init() {
    scan();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { rescan(); break; }
    }).observe(document.body, { childList: true, subtree: true });
    // safety net: never leave anything hidden
    setInterval(function () {
      document.querySelectorAll('[style*="opacity: 0"]').forEach(function (el) {
        if (el.__mkReveal && el.getBoundingClientRect().top < innerHeight) { el.style.opacity = ''; io.unobserve(el); }
      });
    }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Toffano's visitor counter: one tiny beacon per page view to toffanodaryanto.com, no cookies. */
(function(){try{if(window.__tdv)return;window.__tdv=1;
  var U='https://toffanodaryanto.com/api/v',last='';
  function path(){var h=location.hash||'';return location.pathname+(h.indexOf('#/')===0?h.split('?')[0]:'');}
  function send(){var p=path();if(p===last)return;last=p;var b=JSON.stringify({p:p,r:document.referrer||''});
    if(navigator.sendBeacon&&navigator.sendBeacon(U,new Blob([b],{type:'text/plain'})))return;
    try{fetch(U,{method:'POST',body:b,mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain'}});}catch(e){}}
  ['pushState','replaceState'].forEach(function(k){var o=history[k];if(!o)return;history[k]=function(){var r=o.apply(this,arguments);setTimeout(send,0);return r;};});
  addEventListener('popstate',send);addEventListener('hashchange',send);
  if(document.readyState==='complete')send();else addEventListener('load',send);
}catch(e){}})();
