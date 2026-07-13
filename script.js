(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---- mobile nav toggle ---- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("main-nav");
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => {
      mainNav.classList.remove("open");
      navToggle.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    })
  );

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
    });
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
    });
  }

  /* ---- magnetic buttons (desktop only): pull toward the cursor near the button ---- */
  if (canHover && !reduceMotion) {
    document.querySelectorAll(".btn-primary, .btn-ghost").forEach((btn) => {
      const radius = 70;
      btn.style.transition = "transform .25s cubic-bezier(.34,1.56,.64,1), box-shadow .18s ease, background .25s ease, border-color .18s ease";
      document.addEventListener("pointermove", (e) => {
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
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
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
  const showcaseDots = showcaseWrap ? Array.from(showcaseWrap.querySelectorAll(".showcase-dot")) : [];
  const pinEnabled = canHover && !reduceMotion && showcaseWrap;
  if (pinEnabled) showcaseWrap.classList.add("pin-mode");

  function updateShowcase() {
    if (!pinEnabled || !showcaseWrap.classList.contains("pin-mode")) return;
    const rect = showcaseWrap.getBoundingClientRect();
    const runway = rect.height - window.innerHeight;
    if (runway <= 0) return;
    const progress = clamp(-rect.top / runway, 0, 1);
    const maxTranslate = Math.max(showcaseTrack.scrollWidth - showcaseSticky.clientWidth, 0);
    showcaseTrack.style.transform = `translate3d(${-progress * maxTranslate}px,0,0)`;
    if (showcaseDots.length) {
      const activeDot = Math.min(showcaseDots.length - 1, Math.floor(progress * showcaseDots.length));
      showcaseDots.forEach((d, i) => d.classList.toggle("active", i === activeDot));
    }
  }

  /* ---- process timeline: scroll-scrubbed line fill + playhead ---- */
  const timelineWrap = document.getElementById("timelineWrap");
  const timelineEl = document.getElementById("timeline");
  const timelinePlayhead = document.getElementById("timelinePlayhead");

  function updateTimelineScrub() {
    if (!timelineWrap || reduceMotion) return;
    const rect = timelineWrap.getBoundingClientRect();
    const vh = window.innerHeight;
    const startY = vh * 0.85;
    const endY = vh * 0.3;
    const progress = clamp((startY - rect.top) / (startY - endY), 0, 1);
    timelineEl.style.setProperty("--fill", progress.toFixed(4));
    const lineHeight = timelineEl.offsetHeight - 16;
    timelinePlayhead.style.setProperty("--playhead-y", (progress * lineHeight) + "px");
    timelinePlayhead.style.opacity = progress > 0 ? "1" : "0";
  }

  /* ---- hero parallax on first scroll (desktop-feel everywhere, skipped for reduced motion) ---- */
  const heroCopy = hero.querySelector(".hero-copy");

  function updateHeroParallax() {
    if (reduceMotion) return;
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
      updateProgressBar();
      updateHeaderState();
      updateHeroParallax();
      updateShowcase();
      updateTimelineScrub();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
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
    window.addEventListener("resize", resizeCanvas, { passive: true });

    const PARTICLE_COLORS = ["139,92,246", "255,46,196", "33,230,255", "255,176,32"];
    const particles = Array.from({ length: 42 }, spawnParticle);
    function spawnParticle() {
      return {
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: 0.8 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.05 - Math.random() * 0.14,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        alpha: 0.22 + Math.random() * 0.32,
      };
    }

    const trail = [];
    if (canHover) {
      window.addEventListener("pointermove", (e) => {
        trail.push({ x: e.clientX, y: e.clientY, life: 1 });
        if (trail.length > 24) trail.shift();
      }, { passive: true });
    }

    let canvasVisible = true;
    new IntersectionObserver(
      (entries) => { canvasVisible = entries[0].isIntersecting; },
      { threshold: 0 }
    ).observe(document.body);

    function drawFrame() {
      requestAnimationFrame(drawFrame);
      if (!canvasVisible || document.hidden) return;
      ctx.clearRect(0, 0, vw, vh);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = vh + 10; p.x = Math.random() * vw; }
        if (p.x < -10) p.x = vw + 10;
        if (p.x > vw + 10) p.x = -10;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color},${p.alpha})`;
        ctx.shadowColor = `rgba(${p.color},0.8)`;
        ctx.shadowBlur = 6;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        t.life -= 0.045;
        if (t.life <= 0) { trail.splice(i, 1); continue; }
        const hue = i % 2 === 0 ? "139,92,246" : "33,230,255";
        ctx.beginPath();
        ctx.fillStyle = `rgba(${hue},${t.life * 0.5})`;
        ctx.shadowColor = `rgba(${hue},0.8)`;
        ctx.shadowBlur = 8;
        ctx.arc(t.x, t.y, 3 * t.life + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(drawFrame);
  }
})();
