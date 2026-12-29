/* =========================================================
   script.js: page switching, mobile menu, atom, background
   Loaded with "defer", so the HTML is ready when this runs.
   ========================================================= */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const header = document.querySelector(".site-header");
  const nav = document.getElementById("site-nav");
  const toggle = document.querySelector(".menu-toggle");
  const pages = Array.from(document.querySelectorAll("[data-page]"));
  const baseTitle = document.title;

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- One page at a time ----------
     The address decides what is shown. A link may point at a page
     (#research) or at a block inside one (#skills).               */
  function showPage(isFirstLoad) {
    const oldNames = { about: "education", writing: "projects", "research-interests": "research" };
    const hash = location.hash.slice(1);
    const id = oldNames[hash] || hash;
    const target = id ? document.getElementById(id) : null;

    if (target && target.id === "main") return;   // skip link

    const page = (target && target.closest("[data-page]")) || pages[0];

    pages.forEach((item) => { item.hidden = item !== page; });

    nav.querySelectorAll("a").forEach((link) => {
      if (link.getAttribute("href") === "#" + page.id) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    const heading = page.querySelector("h1");
    document.title = page === pages[0]
      ? baseTitle
      : heading.textContent + " | Ravi Kant Jha";

    if (!isFirstLoad) heading.focus({ preventScroll: true });

    requestAnimationFrame(() => {
      if (target && target !== page && page.contains(target)) {
        target.scrollIntoView({ behavior: "instant" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    });
  }

  window.addEventListener("hashchange", () => showPage(false));
  showPage(true);

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Atom and background ---------- */
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const atom = document.querySelector(".atom");
  const orbit = atom.querySelector(".atom-orbit");
  const electrons = atom.querySelectorAll(".electron");
  const starts = [0, 2, 4];
  const speeds = [0.003, -0.003, 0.003];

  function moveElectrons(time) {
    /* the path follows the orbit size set in the CSS */
    const a = orbit.offsetWidth / 2;
    const b = orbit.offsetHeight / 2;
    if (!a) return;                                  // Home is hidden
    electrons.forEach((electron, i) => {
      const t = starts[i] + time * speeds[i];
      electron.style.transform =
        `translate(-50%, -50%) translate(${a * Math.cos(t)}px, ${b * Math.sin(t)}px)`;
    });
  }

  const canvas = document.getElementById("scienceCanvas");
  const ctx = canvas.getContext("2d");
  const mouse = { x: null, y: null, radius: 140 };
  let particles = [];
  let width = 0;

  function createParticles() {
    const count = window.innerWidth < 700 ? 35 : Math.min(90, Math.floor(window.innerWidth / 15));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      size: Math.random() * 1.5 + 0.5
    }));
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    /* New particles only when the width changes, so phones do not
       reshuffle them when the address bar slides away */
    if (width !== canvas.width) {
      width = canvas.width;
      createParticles();
    }
    if (still) drawBackground(0);
  }

  function drawBackground(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((p, i) => {
      if (!still) {
        p.x = (p.x + p.vx + canvas.width) % canvas.width;
        p.y = (p.y + p.vy + canvas.height) % canvas.height;
      }

      let near = false;
      if (mouse.x !== null) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < mouse.radius) {
          near = true;
          const force = (mouse.radius - d) / mouse.radius * 0.35;
          p.x += dx / d * force;
          p.y += dy / d * force;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(36, 75, 99, ${near ? 0.35 : 0.17})`;
      ctx.fill();

      for (let k = i + 1; k < particles.length; k++) {
        const q = particles[k];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 135) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(36, 75, 99, ${(1 - d / 135) * 0.12})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    });

    /* faint wave */
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 12) {
      const y = canvas.height * 0.72 + Math.sin(x * 0.008 + time * 0.00025) * 18;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(155, 96, 69, 0.045)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.documentElement.addEventListener("mouseleave", () => { mouse.x = mouse.y = null; });
  resize();

  function animate(time) {
    moveElectrons(time);
    drawBackground(time);
    requestAnimationFrame(animate);
  }

  /* Visitors who ask for reduced motion get a still picture */
  if (still) requestAnimationFrame(() => moveElectrons(0));
  else requestAnimationFrame(animate);
})();
