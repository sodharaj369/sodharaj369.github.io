(function () {
  const root = document.documentElement;
  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  root.classList.add("js-ready");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // =========================================================
  // DYNAMIC YEARS, TENURE & PROJECT COUNTS
  // =========================================================
  (function updateDynamicTimeData() {
    const now = new Date();
    const nowYM = { y: now.getFullYear(), m: now.getMonth() + 1 };
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    function parseYM(str) {
      const parts = String(str || "").split("-").map(Number);
      if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
      return { y: parts[0], m: parts[1] };
    }

    function monthsBetween(startStr, endStr) {
      const start = parseYM(startStr);
      if (!start) return 0;
      const end = endStr ? parseYM(endStr) : nowYM;
      if (!end) return 0;
      return Math.max(0, (end.y - start.y) * 12 + (end.m - start.m));
    }

    function formatYearsValue(months, step) {
      const raw = months / 12;
      const stepped = step > 0 ? Math.floor(raw / step) * step : Math.floor(raw);
      return Number.isInteger(stepped) ? String(stepped) : stepped.toFixed(1);
    }

    function formatDuration(months) {
      const yrs = Math.floor(months / 12);
      const mos = months % 12;
      const parts = [];
      if (yrs > 0) parts.push(yrs + (yrs === 1 ? " yr" : " yrs"));
      if (mos > 0) parts.push(mos + (mos === 1 ? " mo" : " mos"));
      return parts.length ? parts.join(" ") : "< 1 mo";
    }

    function formatMonthYear(ymStr) {
      const ym = parseYM(ymStr);
      if (!ym) return "";
      return MONTHS[ym.m - 1] + " " + ym.y;
    }

    document.querySelectorAll("[data-years-since]").forEach((el) => {
      const months = monthsBetween(el.dataset.yearsSince);
      const step = parseFloat(el.dataset.yearsStep || "1");
      const valStr = formatYearsValue(months, step);
      const suffix = el.dataset.suffix !== undefined ? el.dataset.suffix : "+";
      const display =
        el.dataset.yearsFormat === "years" ? valStr + suffix + " years" : valStr + suffix;

      if (el.hasAttribute("data-count")) {
        el.dataset.count = valStr;
        el.dataset.decimals = valStr.includes(".") ? "1" : "0";
      }
      el.textContent = display;
    });

    document.querySelectorAll("[data-exp-start]").forEach((el) => {
      const startStr = el.dataset.expStart;
      const endStr = el.dataset.expEnd || "";
      const startLabel = formatMonthYear(startStr);
      const endLabel = endStr ? formatMonthYear(endStr) : "Present";
      const duration = formatDuration(monthsBetween(startStr, endStr));
      if (startLabel) {
        el.textContent = startLabel + " – " + endLabel + " · " + duration;
      }
    });

    const projectCards = document.querySelectorAll("#nxTrack .track-card");
    if (projectCards.length) {
      const countStr = String(projectCards.length);
      document.querySelectorAll("[data-project-count]").forEach((el) => {
        if (el.hasAttribute("data-count")) el.dataset.count = countStr;
        el.textContent = countStr;
      });
    }

    const totalQaYears = formatYearsValue(monthsBetween("2020-01"), 1) + "+ years";
    document
      .querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]')
      .forEach((meta) => {
        const content = meta.getAttribute("content");
        if (content) {
          meta.setAttribute("content", content.replace(/\b\d+\+ years\b/, totalQaYears));
        }
      });
  })();

  // =========================================================
  // SUBTLE CURSOR GLOW & CARD SPOTLIGHT SHEEN
  // =========================================================
  const cursorGlow = document.getElementById("cursorGlow");
  const isFineDesktop =
    window.matchMedia &&
    window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;

  if (cursorGlow && isFineDesktop && !reducedMotion) {
    let tx = -200;
    let ty = -200;
    let cx = -200;
    let cy = -200;
    let glowRaf = 0;

    function tickGlow() {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursorGlow.style.transform =
        "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";

      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        glowRaf = requestAnimationFrame(tickGlow);
      } else {
        glowRaf = 0;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        document.body.classList.add("cursor-active");
        if (!glowRaf) glowRaf = requestAnimationFrame(tickGlow);
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      document.body.classList.remove("cursor-active");
    });

    const spotlightCards = Array.from(
      document.querySelectorAll(".case-card, .track-card, .exp-card, .terminal, .portrait-card")
    );
    const rectCache = new WeakMap();

    spotlightCards.forEach((card) => {
      let cardRaf = 0;
      let latestX = 0;
      let latestY = 0;

      card.addEventListener("pointerenter", () => {
        rectCache.set(card, card.getBoundingClientRect());
      });

      card.addEventListener(
        "pointermove",
        (e) => {
          latestX = e.clientX;
          latestY = e.clientY;
          if (cardRaf) return;
          cardRaf = requestAnimationFrame(() => {
            cardRaf = 0;
            const r = rectCache.get(card) || card.getBoundingClientRect();
            rectCache.set(card, r);
            card.style.setProperty("--mx", latestX - r.left + "px");
            card.style.setProperty("--my", latestY - r.top + "px");
          });
        },
        { passive: true }
      );
    });

    window.addEventListener(
      "scroll",
      () => {
        spotlightCards.forEach((c) => rectCache.delete(c));
      },
      { passive: true }
    );
    window.addEventListener(
      "resize",
      () => {
        spotlightCards.forEach((c) => rectCache.delete(c));
      },
      { passive: true }
    );
  }

  // =========================================================
  // 0. SMOOTH SPLIT-DOOR PRELOADER (LCP-safe & bfcache-safe)
  // =========================================================
  const preloader = document.getElementById("sitePreloader");
  const loaderPct = document.getElementById("loaderPct");
  const loaderFill = document.getElementById("loaderFill");

  function openPreloader() {
    if (!preloader || preloader.classList.contains("is-opening")) return;
    if (loaderPct) loaderPct.textContent = "100%";
    if (loaderFill) loaderFill.style.transform = "scaleX(1)";
    preloader.classList.add("is-opening");
    setTimeout(() => {
      preloader.classList.add("is-done");
    }, 580);
  }

  if (preloader && !reducedMotion) {
    const seen = sessionStorage.getItem("rs_loader_seen") === "1";
    const duration = seen ? 220 : 460;
    const start = performance.now();

    function stepLoader(now) {
      const raw = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - raw, 2);
      if (loaderPct) loaderPct.textContent = String(Math.round(eased * 100)).padStart(2, "0") + "%";
      if (loaderFill) loaderFill.style.transform = "scaleX(" + eased.toFixed(4) + ")";
      if (raw < 1) {
        requestAnimationFrame(stepLoader);
      } else {
        sessionStorage.setItem("rs_loader_seen", "1");
        openPreloader();
      }
    }
    requestAnimationFrame(stepLoader);
    setTimeout(openPreloader, 1100);
  } else if (preloader) {
    preloader.classList.add("is-done");
  }

  window.addEventListener("pageshow", () => {
    if (preloader) {
      preloader.classList.add("is-opening", "is-done");
    }
  });

  // =========================================================
  // 1. COPY EMAIL + TOAST
  // =========================================================
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.copy || "sodharaj369@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        showToast("Copied " + email);
      } catch {
        window.location.href = "mailto:" + email;
      }
    });
  }

  // =========================================================
  // 2. INTERACTIVE 3-LAYER VERIFICATION TERMINAL (Staggered)
  // =========================================================
  const scenarioBtns = document.querySelectorAll(".scenario-btn");
  const termTitle = document.getElementById("termTitle");
  const termBody = document.getElementById("termBody");

  const scenarios = {
    payment: {
      title: "payment-retry-audit",
      steps: [
        {
          layer: "01 · Checkout & Retry Flow",
          detail: "Simulate gateway timeout during 3DS callback and execute controlled payment retry.",
        },
        {
          layer: "02 · Postman & Swagger REST",
          detail: "Assert idempotency keys prevent duplicate debits; verify refund & settlement state transitions.",
        },
        {
          layer: "03 · SQL Server Reconciliation",
          detail: "Correlate transaction_id, net amount, and gateway status across ledger & audit tables.",
        },
        {
          layer: "04 · Azure App Insights",
          detail: "Confirm zero unhandled exceptions or orphaned retry jobs prior to release sign-off.",
        },
      ],
    },
    api: {
      title: "integration-and-sql-sync",
      steps: [
        {
          layer: "01 · External System Exchange",
          detail: "Validate third-party webhooks, automated import/export file processing, and API contracts.",
        },
        {
          layer: "02 · Data Mapping & Deduplication",
          detail: "Verify record matching, config rules, boundary inputs, and duplicate record handling.",
        },
        {
          layer: "03 · SQL Server Integrity",
          detail: "Query SQL Server directly to ensure persisted database state matches API payloads.",
        },
        {
          layer: "04 · BrowserStack Cross-Platform",
          detail: "Confirm web & mobile UIs render synchronized backend truth across target browsers.",
        },
      ],
    },
    prod: {
      title: "production-incident-rca",
      steps: [
        {
          layer: "01 · Application Insights Telemetry",
          detail: "Trace request IDs, dependency latencies, and API error payloads around incident timestamp.",
        },
        {
          layer: "02 · Data & Repro Correlation",
          detail: "Reconstruct failing payload and audit affected SQL Server records to isolate root cause.",
        },
        {
          layer: "03 · Regression Suite Update",
          detail: "Codify edge case into structured API / Playwright / Appium regression checks.",
        },
        {
          layer: "04 · Azure DevOps Release Gate",
          detail: "Validate deployment pipeline and post-deploy smoke checks before production rollout.",
        },
      ],
    },
    deploy: {
      title: "post-deploy-smoke-audit",
      steps: [
        {
          layer: "01 · Auth & Environment Gate",
          detail: "Verify target baseUrl login, required dashboard menus, and test config before validation.",
        },
        {
          layer: "02 · Booking Lifecycle (Create · Modify · Repeat)",
          detail: "Run continuous Playwright session with automatic popup dismissal and slot-conflict retry.",
        },
        {
          layer: "03 · Reports & CSV/Excel Export Check",
          detail: "Confirm bookings appear in Daily Report & Booking List and verify generated CSV exports.",
        },
        {
          layer: "04 · Audit Report & Release Sign-Off",
          detail: "Inspect HTML/Excel audit summary and validation screenshots to approve or block release.",
        },
      ],
    },
  };

  function renderScenario(key) {
    const data = scenarios[key] || scenarios.payment;
    if (termTitle) termTitle.textContent = data.title;
    if (!termBody) return;
    termBody.replaceChildren();
    data.steps.forEach((step, idx) => {
      const row = document.createElement("div");
      row.className = "trace-row";
      row.style.setProperty("--step-d", idx * 55 + "ms");

      const l = document.createElement("span");
      l.className = "trace-layer";
      l.textContent = step.layer;

      const d = document.createElement("span");
      d.className = "trace-detail";
      d.textContent = step.detail;

      row.append(l, d);
      termBody.appendChild(row);
    });
  }

  renderScenario("payment");

  scenarioBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scenarioBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      renderScenario(btn.dataset.scenario || "payment");
    });
  });

  // =========================================================
  // 3. LERPED SMOOTH SCROLL CHOREOGRAPHY (Liquid-smooth physics)
  // =========================================================
  const header = document.getElementById("siteHeader");
  const heroSticky = document.getElementById("heroSticky");
  const casesSection = document.getElementById("chapter-cases");
  const trackStage = document.getElementById("chapter-builds");
  const trackEl = document.getElementById("nxTrack");
  const trackPrev = document.getElementById("trackPrev");
  const trackNext = document.getElementById("trackNext");
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const hudIndex = document.getElementById("hudIndex");
  const hudName = document.getElementById("hudName");
  const hudDots = document.getElementById("hudDots");

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  // Build Floating Section Dots
  const dotBtns = [];
  if (hudDots && chapters.length) {
    chapters.forEach((ch, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "hud-dot" + (idx === 0 ? " active" : "");
      dot.setAttribute("aria-label", "Jump to " + (ch.dataset.chapter || "section"));
      dot.addEventListener("click", () => {
        if (idx === 0) {
          window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
        } else {
          ch.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
        }
      });
      hudDots.appendChild(dot);
      dotBtns.push(dot);
    });
  }

  // Horizontal Travel Math (rAF-batched desktop-only to avoid mobile forced reflow)
  let travelRaf = 0;
  function scheduleTrackTravel() {
    if (!trackEl || window.innerWidth < 1024 || travelRaf) return;
    travelRaf = requestAnimationFrame(() => {
      travelRaf = 0;
      if (!trackEl || window.innerWidth < 1024) return;
      const cards = trackEl.querySelectorAll(".track-card");
      if (!cards.length) return;
      const lastCard = cards[cards.length - 1];
      const trackRect = trackEl.getBoundingClientRect();
      const lastRect = lastCard.getBoundingClientRect();
      const padLeft = parseFloat(getComputedStyle(trackEl).paddingLeft) || 28;
      const travel = Math.max(0, lastRect.right - trackRect.left - (window.innerWidth - padLeft) + 28);
      trackEl.style.setProperty("--h-travel", travel.toFixed(1) + "px");
    });
  }

  window.addEventListener("load", scheduleTrackTravel, { passive: true });
  window.addEventListener("resize", scheduleTrackTravel, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleTrackTravel);
  }

  function scrollTrackBy(dir) {
    if (!trackStage) return;
    if (window.innerWidth < 1024) {
      const vp = trackStage.querySelector(".track-viewport");
      if (vp) vp.scrollBy({ left: dir * 320, behavior: "smooth" });
      return;
    }
    const maxScroll = Math.max(1, trackStage.offsetHeight - window.innerHeight);
    window.scrollBy({ top: dir * (maxScroll * 0.25), behavior: "smooth" });
  }

  if (trackPrev) trackPrev.addEventListener("click", () => scrollTrackBy(-1));
  if (trackNext) trackNext.addEventListener("click", () => scrollTrackBy(1));

  if (trackStage) {
    trackStage.addEventListener(
      "wheel",
      (e) => {
        if (window.innerWidth < 1024 || reducedMotion) return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
          e.preventDefault();
          window.scrollBy(0, e.deltaX);
        }
      },
      { passive: false }
    );
  }

  // Lerp State for Smooth Transitions (reads batched before writes)
  const scrollProgress = document.getElementById("scrollProgress");
  let targetHeroP = 0;
  let currHeroP = 0;
  let targetTrackP = 0;
  let currTrackP = 0;
  let lastScrollY = window.scrollY;
  let scrollSyncRaf = 0;
  let animRaf = 0;
  let isInitialSync = true;

  function applyHeroProgress(val) {
    const target = heroSticky || root;
    target.style.setProperty("--p-hero", val.toFixed(4));
  }

  function applyTrackProgress(val) {
    const target = trackStage || root;
    target.style.setProperty("--p-track", val.toFixed(4));
  }

  function computeScrollTargets() {
    scrollSyncRaf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight || 800;
    const isDesktop = window.innerWidth >= 1024;

    // 1. Batch all layout reads first
    const docScrollHeight = document.documentElement.scrollHeight;
    const casesTop = casesSection && isDesktop && !reducedMotion ? casesSection.getBoundingClientRect().top : 0;
    const trackTop = trackStage && isDesktop ? trackStage.getBoundingClientRect().top : 0;
    const trackTotal = trackStage && isDesktop ? Math.max(1, trackStage.offsetHeight - vh) : 1;
    const chapterTops = chapters.map((ch) => ch.getBoundingClientRect().top);

    // 2. Pure math & state updates
    const docMax = Math.max(1, docScrollHeight - vh);
    const pct = clamp01(y / docMax);

    targetHeroP = casesSection && isDesktop && !reducedMotion ? clamp01((vh - casesTop) / vh) : 0;
    targetTrackP = trackStage && isDesktop ? clamp01(clamp01(-trackTop / trackTotal) / 0.88) : 0;

    let activeIdx = 0;
    if (y + vh >= docScrollHeight - 48 && chapters.length) {
      activeIdx = chapters.length - 1;
    } else {
      chapterTops.forEach((top, idx) => {
        if (top <= vh * 0.45) activeIdx = idx;
      });
    }

    // 3. Batch DOM writes
    if (scrollProgress) {
      scrollProgress.style.transform = "scaleX(" + pct.toFixed(4) + ")";
    }

    if (header) {
      if (isDesktop && y > 140 && y > lastScrollY + 4) {
        header.classList.add("is-hidden");
      } else if (y < lastScrollY - 2 || y <= 140) {
        header.classList.remove("is-hidden");
      }
    }
    lastScrollY = y;

    const activeCh = chapters[activeIdx];
    if (activeCh) {
      if (hudIndex) hudIndex.textContent = String(activeIdx + 1).padStart(2, "0");
      if (hudName) hudName.textContent = activeCh.dataset.chapter || "Overview";
      dotBtns.forEach((d, i) => d.classList.toggle("active", i === activeIdx));

      const activeId = activeCh.getAttribute("id");
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === "#" + activeId);
      });
    }

    if (isInitialSync) {
      isInitialSync = false;
      currHeroP = targetHeroP;
      currTrackP = targetTrackP;
      applyHeroProgress(currHeroP);
      applyTrackProgress(currTrackP);
      return;
    }

    if (!animRaf) {
      animRaf = requestAnimationFrame(stepLerp);
    }
  }

  function scheduleScrollSync() {
    if (!scrollSyncRaf) {
      scrollSyncRaf = requestAnimationFrame(computeScrollTargets);
    }
  }

  function stepLerp() {
    const ease = reducedMotion ? 1 : 0.14;
    currHeroP += (targetHeroP - currHeroP) * ease;
    currTrackP += (targetTrackP - currTrackP) * ease;

    applyHeroProgress(currHeroP);
    applyTrackProgress(currTrackP);

    const settled =
      Math.abs(targetHeroP - currHeroP) < 0.0008 &&
      Math.abs(targetTrackP - currTrackP) < 0.0008;

    if (!settled) {
      animRaf = requestAnimationFrame(stepLerp);
    } else {
      currHeroP = targetHeroP;
      currTrackP = targetTrackP;
      applyHeroProgress(currHeroP);
      applyTrackProgress(currTrackP);
      animRaf = 0;
    }
  }

  window.addEventListener("scroll", scheduleScrollSync, { passive: true });
  window.addEventListener("resize", scheduleScrollSync, { passive: true });
  scheduleScrollSync();

  // =========================================================
  // 4. SMOOTH INTERSECTION REVEALS + KPI COUNT-UP
  // =========================================================
  const revealEls = document.querySelectorAll(".reveal");
  if (!reducedMotion && "IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const kpiVals = document.querySelectorAll(".kpi-val[data-count]");
  if (!reducedMotion && "IntersectionObserver" in window && kpiVals.length) {
    const kpiIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          kpiIo.unobserve(el);
          const target = parseFloat(el.dataset.count || "0");
          const decimals = parseInt(el.dataset.decimals || "0", 10);
          const suffix = el.dataset.suffix || "";
          const start = performance.now();
          const dur = 600;

          function tick(now) {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = (target * eased).toFixed(decimals) + suffix;
            if (t < 1) {
              requestAnimationFrame(tick);
            } else {
              el.textContent = target.toFixed(decimals) + suffix;
            }
          }
          requestAnimationFrame(tick);
        });
      },
      { threshold: 0.2 }
    );
    kpiVals.forEach((el) => kpiIo.observe(el));
  }
})();
