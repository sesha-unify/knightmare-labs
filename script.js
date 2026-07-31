(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---- boot sequence: brief "lab" intro, once per session, reduced-motion safe ---- */
  (function bootSequence() {
    const boot = document.getElementById("bootSequence");
    if (!boot) return;
    const alreadyBooted = (() => { try { return sessionStorage.getItem("km-booted"); } catch (e) { return null; } })();
    if (reduceMotion || alreadyBooted) return; // leave display:none — content underneath is already visible
    try { sessionStorage.setItem("km-booted", "1"); } catch (e) { /* private browsing etc. */ }

    boot.classList.add("active");
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const statusEl = document.getElementById("bootStatus");
    const barFill = document.getElementById("bootBarFill");
    const messages = ["INITIALIZING LAB_OS", "CALIBRATING SIGNAL", "SYSTEM READY"];
    let msgIndex = 0;
    const msgTimer = setInterval(() => {
      msgIndex++;
      if (msgIndex < messages.length) statusEl.textContent = messages[msgIndex];
    }, 400);

    let done = false;
    const duration = 1100;
    const start = performance.now();
    function tick(now) {
      if (done) return;
      const progress = Math.min((now - start) / duration, 1);
      barFill.style.width = (progress * 100) + "%";
      if (progress < 1) requestAnimationFrame(tick);
      else finish();
    }
    requestAnimationFrame(tick);

    function finish() {
      if (done) return;
      done = true;
      clearInterval(msgTimer);
      boot.classList.add("done");
      document.documentElement.style.overflow = prevOverflow;
      setTimeout(() => { boot.style.display = "none"; }, 600);
    }
    // let anyone in a hurry skip straight to the site
    boot.addEventListener("click", finish, { once: true });
    window.addEventListener("keydown", finish, { once: true });
  })();

  /* ---- custom HUD cursor (desktop/hover-capable only) ---- */
  if (canHover && !reduceMotion) {
    const cursorEl = document.getElementById("customCursor");
    if (cursorEl) {
      document.body.classList.add("custom-cursor-active");
      const dot = cursorEl.querySelector(".custom-cursor-dot");
      const ring = cursorEl.querySelector(".custom-cursor-ring");
      let targetX = window.innerWidth / 2, targetY = window.innerHeight / 2;
      let ringX = targetX, ringY = targetY;
      window.addEventListener("pointermove", (e) => {
        targetX = e.clientX; targetY = e.clientY;
        cursorEl.classList.add("is-visible");
        cursorEl.classList.toggle("is-active", !!e.target.closest("a, button"));
      }, { passive: true });
      document.addEventListener("mouseleave", () => cursorEl.classList.remove("is-visible"));
      document.addEventListener("mouseenter", () => cursorEl.classList.add("is-visible"));
      (function raf() {
        dot.style.transform = `translate(${targetX}px, ${targetY}px)`;
        ringX += (targetX - ringX) * 0.18;
        ringY += (targetY - ringY) * 0.18;
        ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
        requestAnimationFrame(raf);
      })();
    }
  }

  /* ---- ambient background parallax: blobs drift opposite the cursor for a subtle sense of depth ---- */
  if (canHover && !reduceMotion) {
    const blobLayer = document.querySelector(".blob-layer");
    if (blobLayer) {
      window.addEventListener("pointermove", (e) => {
        const px = (e.clientX / window.innerWidth - 0.5) * 2;
        const py = (e.clientY / window.innerHeight - 0.5) * 2;
        blobLayer.style.transform = `translate(${(px * -14).toFixed(1)}px, ${(py * -14).toFixed(1)}px)`;
      }, { passive: true });
    }
  }

  /* ---- mobile nav toggle ---- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("main-nav");
  navToggle.setAttribute("aria-controls", "main-nav");
  function setNavOpen(open) {
    mainNav.classList.toggle("open", open);
    navToggle.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    // closed nav must leave the tab order / AT tree, not just fade out visually —
    // pointer-events:none alone still lets keyboard focus land on invisible links
    mainNav.toggleAttribute("inert", !open);
  }
  setNavOpen(false);
  navToggle.addEventListener("click", () => setNavOpen(!mainNav.classList.contains("open")));
  mainNav.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => setNavOpen(false))
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mainNav.classList.contains("open")) {
      setNavOpen(false);
      navToggle.focus();
    }
  });

  /* ---- scroll reveal for sections/cards/headings ---- */
  /* .reveal-wipe is intentionally not observed directly: a fully clip-path-hidden
     element always has zero IntersectionObserver overlap, so it would never self-trigger.
     Its reveal is driven by the ancestor .reveal-on-scroll instead (see CSS). */
  const revealTargets = document.querySelectorAll(".reveal-on-scroll, .timeline-item");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
  );
  revealTargets.forEach((el) => revealObserver.observe(el));

  /* ---- animated counters ---- */
  const counters = document.querySelectorAll("[data-count]");
  const easeOutQuad = (t) => t * (2 - t);

  function animateCounter(el) {
    const target = parseFloat(el.getAttribute("data-count"));
    const decimals = parseInt(el.getAttribute("data-decimal") || "0", 10);
    const suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const value = target * easeOutQuad(progress);
      el.textContent = value.toFixed(decimals) + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else if (!reduceMotion && typeof sparkleBurst === "function") {
        const r = el.getBoundingClientRect();
        sparkleBurst(r.left + r.width / 2, r.top + r.height / 2);
      }
    }
    requestAnimationFrame(tick);
  }

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 }
  );
  counters.forEach((el) => counterObserver.observe(el));

  /* ---- hero glow follows pointer (desktop only) ---- */
  const hero = document.getElementById("hero");
  if (canHover) {
    hero.addEventListener("pointermove", (e) => {
      const rect = hero.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty("--mx", x + "%");
      hero.style.setProperty("--my", y + "%");
    }, { passive: true });
  }

  /* ---- hero panel entrance (transition-based so JS parallax can take over cleanly) ---- */
  const heroPanel = hero.querySelector(".hero-panel");
  if (heroPanel) {
    requestAnimationFrame(() => requestAnimationFrame(() => heroPanel.classList.add("in")));
    heroPanel.addEventListener("transitionend", () => { heroPanel.style.transition = "none"; }, { once: true });
  }

  /* ---- sparkline draw-in ---- */
  const sparklinePolyline = document.querySelector(".sparkline polyline");
  if (sparklinePolyline && !reduceMotion) {
    const len = sparklinePolyline.getTotalLength();
    sparklinePolyline.style.strokeDasharray = String(len);
    sparklinePolyline.style.strokeDashoffset = String(len);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sparklinePolyline.style.strokeDashoffset = "0";
    }));
  }

  /* ---- cursor spotlight + 3D tilt/glare on cards (desktop only) ---- */
  let lastTiltCard = null;
  function resetTilt(card) {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  }
  if (canHover) {
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".showcase-card, .case-card, .note-card");
      if (card !== lastTiltCard) {
        if (lastTiltCard) resetTilt(lastTiltCard);
        lastTiltCard = card;
      }
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      card.style.setProperty("--mx", px + "px");
      card.style.setProperty("--my", py + "px");
      if (!reduceMotion) {
        const cx = (px / rect.width - 0.5) * 2;
        const cy = (py / rect.height - 0.5) * 2;
        card.style.setProperty("--rx", (cx * 7).toFixed(2) + "deg");
        card.style.setProperty("--ry", (-cy * 7).toFixed(2) + "deg");
      }
    }, { passive: true });
  }

  /* ---- magnetic buttons (desktop only): pull toward the cursor near the button ---- */
  /* single delegated listener (mirrors the card-tilt pattern above) instead of one
     document-level listener per button, so adding buttons doesn't add global listeners */
  if (canHover && !reduceMotion) {
    const magneticBtns = Array.from(document.querySelectorAll(".btn-primary, .btn-ghost"));
    const radius = 70;
    magneticBtns.forEach((btn) => {
      btn.style.transition = "transform .25s cubic-bezier(.34,1.56,.64,1), box-shadow .18s ease, background .25s ease, border-color .18s ease";
    });
    document.addEventListener("pointermove", (e) => {
      magneticBtns.forEach((btn) => {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const reach = Math.max(rect.width, rect.height) / 2 + radius;
        if (dist < reach) {
          const pull = 1 - dist / reach;
          btn.style.transform = `translate(${dx * 0.28 * pull}px, ${dy * 0.28 * pull}px)`;
        } else {
          btn.style.transform = "";
        }
      });
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      magneticBtns.forEach((btn) => { btn.style.transform = ""; });
    }, { passive: true });
  }

  /* ---- sparkle burst on interaction ---- */
  const sparkleColors = ["#8b5cf6", "#ff2ec4", "#21e6ff", "#ffb020"];
  function sparkleBurst(x, y) {
    if (reduceMotion) return;
    const count = 10;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 30 + Math.random() * 40;
      const size = 3 + Math.random() * 4;
      const color = sparkleColors[i % sparkleColors.length];
      s.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size}px;` +
        `background:${color};border-radius:50%;pointer-events:none;z-index:200;` +
        `box-shadow:0 0 ${size * 2}px ${color};` +
        `transform:translate(-50%,-50%);opacity:1;` +
        `transition:transform .6s cubic-bezier(.16,.8,.3,1), opacity .6s ease;`;
      document.body.appendChild(s);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        s.style.transform = `translate(${Math.cos(angle) * dist - size / 2}px, ${Math.sin(angle) * dist - size / 2}px) scale(0.2)`;
        s.style.opacity = "0";
      }));
      setTimeout(() => s.remove(), 650);
    }
  }
  document.querySelectorAll(".btn-primary").forEach((btn) => {
    btn.addEventListener("click", (e) => sparkleBurst(e.clientX, e.clientY));
  });

  /* ---- horizontal pinned showcase (desktop only) ---- */
  const showcaseWrap = document.getElementById("showcaseWrap");
  const showcaseTrack = document.getElementById("showcaseTrack");
  const showcaseSticky = showcaseWrap ? showcaseWrap.querySelector(".showcase-sticky") : null;
  const showcaseProgress = document.getElementById("showcaseProgress");
  const showcaseIndex = document.getElementById("showcaseIndex");
  // generate one dot per actual card instead of trusting a hand-typed count in the HTML,
  // so the two can never drift apart if cards are added/removed later
  let showcaseDots = [];
  if (showcaseProgress && showcaseTrack) {
    showcaseProgress.innerHTML = "";
    showcaseDots = Array.from(showcaseTrack.children).map(() => {
      const dot = document.createElement("span");
      dot.className = "showcase-dot";
      showcaseProgress.appendChild(dot);
      return dot;
    });
  }

  // pin-mode depends on viewport width, not just input capability — a hover-capable
  // window narrower than the desktop layout would otherwise get a 100vh sticky box
  // wrapped around a much shorter card row, leaving large dead space above/below
  let pinEnabled = false;
  function refreshPinMode() {
    if (!showcaseWrap) return;
    const enabled = canHover && !reduceMotion && window.innerWidth > 1024;
    if (enabled === pinEnabled) return;
    pinEnabled = enabled;
    showcaseWrap.classList.toggle("pin-mode", pinEnabled);
    if (!pinEnabled) showcaseTrack.style.transform = "";
  }
  refreshPinMode();

  function updateShowcase() {
    if (!pinEnabled || !showcaseWrap.classList.contains("pin-mode")) return;
    const rect = showcaseWrap.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const runway = rect.height - window.innerHeight;
    if (runway <= 0) return;
    const progress = clamp(-rect.top / runway, 0, 1);
    const maxTranslate = Math.max(showcaseTrack.scrollWidth - showcaseSticky.clientWidth, 0);
    showcaseTrack.style.transform = `translate3d(${-progress * maxTranslate}px,0,0)`;
    if (showcaseDots.length) {
      const activeDot = Math.min(showcaseDots.length - 1, Math.floor(progress * showcaseDots.length));
      showcaseDots.forEach((d, i) => d.classList.toggle("active", i === activeDot));
      // the rail counter reads as a 1-based card number, padded to match the "/06" total
      if (showcaseIndex) showcaseIndex.textContent = String(activeDot + 1).padStart(2, "0");
    }
  }

  /* ---- process timeline: scroll-scrubbed line fill + playhead ---- */
  const timelineWrap = document.getElementById("timelineWrap");
  const timelineEl = document.getElementById("timeline");
  const timelinePlayhead = document.getElementById("timelinePlayhead");

  // The rail spans first-node-centre to last-node-centre. Measured from the real nodes
  // rather than hardcoded, so it stays correct when the phase rows reflow (the meta
  // column stacks under 820px, which changes every item's height). Recomputed on
  // resize only — node geometry cannot change from scrolling alone.
  let railLen = 0;
  function measureTimelineRail() {
    if (!timelineEl) return;
    const nodes = timelineEl.querySelectorAll(".timeline-node");
    if (nodes.length < 2) return;
    // offsetTop, NOT getBoundingClientRect: .timeline-item carries an entrance
    // transform (translateY + rotateX) until it scrolls into view, and rects include
    // transforms — measuring through one put the rail ~28px below the first node.
    // offsetTop is layout-only, so it is correct whether or not the reveal has run.
    const offsetWithin = (el, ancestor) => {
      let y = 0;
      for (let n = el; n && n !== ancestor; n = n.offsetParent) y += n.offsetTop;
      return y;
    };
    const centreOf = (el) => offsetWithin(el, timelineEl) + el.offsetHeight / 2;
    const top = centreOf(nodes[0]);
    railLen = centreOf(nodes[nodes.length - 1]) - top;
    timelineEl.style.setProperty("--rail-top", top + "px");
    timelineEl.style.setProperty("--rail-len", railLen + "px");
  }
  measureTimelineRail();
  // A ResizeObserver is the only reliable trigger here: the rail band shifts whenever
  // the phase rows reflow, and the causes are not all observable events — the webfont
  // swap, the meta column stacking under 820px, and text rewrapping each change item
  // heights at moments no single load/resize hook catches. Measuring on fonts.ready
  // alone left the rail 31px short at 780px. Setting the two custom properties only
  // affects absolutely-positioned pseudo-elements, so this cannot feed back into itself.
  if (window.ResizeObserver && timelineEl) {
    new ResizeObserver(() => measureTimelineRail()).observe(timelineEl);
  }

  function updateTimelineScrub() {
    if (!timelineWrap || !timelineEl || !timelinePlayhead || reduceMotion) return;
    const rect = timelineWrap.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const vh = window.innerHeight;
    const startY = vh * 0.85;
    const endY = vh * 0.3;
    const progress = clamp((startY - rect.top) / (startY - endY), 0, 1);
    timelineEl.style.setProperty("--fill", progress.toFixed(4));
    timelinePlayhead.style.setProperty("--playhead-y", (progress * railLen) + "px");
    timelinePlayhead.style.opacity = progress > 0 ? "1" : "0";
  }

  /* ---- hero parallax on first scroll (desktop-feel everywhere, skipped for reduced motion) ---- */
  const heroCopy = hero.querySelector(".hero-copy");

  function updateHeroParallax() {
    if (reduceMotion) return;
    if (hero.getBoundingClientRect().bottom < 0) return;
    const progress = clamp(window.scrollY / (hero.offsetHeight * 0.9), 0, 1);
    heroCopy.style.transform = `translateY(${progress * 36}px)`;
    heroCopy.style.opacity = String(1 - progress * 0.85);
    if (heroPanel) {
      heroPanel.style.transform = `translateY(${progress * 22}px) scale(${1 - progress * 0.05})`;
      heroPanel.style.opacity = String(1 - progress * 0.7);
    }
  }

  /* ---- scroll progress bar ---- */
  const progressFill = document.getElementById("scrollProgressFill");
  function updateProgressBar() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const pct = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progressFill.style.width = pct + "%";
  }

  /* ---- header shrink on scroll ---- */
  const header = document.querySelector(".site-header");
  function updateHeaderState() {
    header.classList.toggle("scrolled", window.scrollY > 40);
  }

  /* ---- single rAF-throttled scroll dispatcher ---- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      // try/finally: one function throwing (e.g. after a future markup edit drops an id)
      // must never permanently wedge `ticking` and freeze every scroll-driven effect
      try {
        updateProgressBar();
        updateHeaderState();
        updateHeroParallax();
        updateShowcase();
        updateTimelineScrub();
        // pause the always-on blurred background loops once they're well out of view —
        // they're purely ambient atmosphere near the top of the page
        document.body.classList.toggle("deep-scroll", window.scrollY > window.innerHeight * 2.2);
      } finally {
        ticking = false;
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { refreshPinMode(); measureTimelineRail(); onScroll(); }, { passive: true });
  // re-measure once webfonts land: Poppins swapping in changes every phase row's height
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureTimelineRail);
  onScroll();

  /* ---- ambient particle field + glowing cursor trail (desktop, skipped under reduced motion / small screens) ---- */
  const fxCanvas = document.getElementById("fxCanvas");
  if (fxCanvas && !reduceMotion && window.matchMedia("(min-width: 761px)").matches) {
    const ctx = fxCanvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    function resizeCanvas() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      fxCanvas.width = vw * dpr;
      fxCanvas.height = vh * dpr;
      fxCanvas.style.width = vw + "px";
      fxCanvas.style.height = vh + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    let canvasResizeQueued = false;
    window.addEventListener("resize", () => {
      if (canvasResizeQueued) return;
      canvasResizeQueued = true;
      requestAnimationFrame(() => { resizeCanvas(); canvasResizeQueued = false; });
    }, { passive: true });

    const PARTICLE_COLORS = ["139,92,246", "255,46,196", "33,230,255", "255,176,32"];
    const particles = Array.from({ length: 42 }, spawnParticle);
    function spawnParticle() {
      const color = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
      return {
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: 0.8 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.05 - Math.random() * 0.14,
        // color+alpha never change after spawn — precompute the CSS color string once
        // instead of rebuilding a template literal for every particle on every frame
        rgb: `rgb(${color})`,
        alpha: 0.22 + Math.random() * 0.32,
      };
    }

    const trail = [];
    let trailSeq = 0;
    if (canHover) {
      window.addEventListener("pointermove", (e) => {
        // hue assigned once per point at creation (not derived from its shifting array
        // index at draw time), so a given trail dot's color no longer flickers as the
        // array shifts underneath it
        trailSeq++;
        const rgb = trailSeq % 2 === 0 ? "rgb(139,92,246)" : "rgb(33,230,255)";
        trail.push({ x: e.clientX, y: e.clientY, life: 1, rgb });
        if (trail.length > 24) trail.shift();
      }, { passive: true });
    }

    function drawFrame() {
      requestAnimationFrame(drawFrame);
      // document.body always overlaps the fixed full-viewport canvas whenever the tab is
      // open, so an IntersectionObserver on it never meaningfully differs from document.hidden
      if (document.hidden) return;
      ctx.clearRect(0, 0, vw, vh);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = vh + 10; p.x = Math.random() * vw; }
        if (p.x < -10) p.x = vw + 10;
        if (p.x > vw + 10) p.x = -10;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.rgb;
        ctx.shadowColor = p.rgb;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        t.life -= 0.045;
        if (t.life <= 0) { trail.splice(i, 1); continue; }
        ctx.globalAlpha = t.life * 0.5;
        ctx.fillStyle = t.rgb;
        ctx.shadowColor = t.rgb;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 3 * t.life + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(drawFrame);
  }
})();
