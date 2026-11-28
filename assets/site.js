// Mobile menu toggle. The site works without JavaScript on wide screens.
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".nav");
  const btn = nav && nav.querySelector(".menu-btn");
  if (!btn) return;
  const set = (open) => {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Close" : "Menu";
  };
  btn.addEventListener("click", () => set(!nav.classList.contains("open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) { set(false); btn.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("open") && !nav.contains(e.target)) set(false);
  });
});

// Front-page slideshow: crossfades every data-interval ms. Pauses on the pause button,
// while a control has keyboard focus, when the tab is hidden, and for reduced motion.
document.addEventListener("DOMContentLoaded", () => {
  const show = document.querySelector(".slideshow");
  if (!show) return;
  const slides = [...show.querySelectorAll(".slide")];
  const dots = [...show.querySelectorAll(".slide-dot")]; // optional
  const pause = show.querySelector(".slide-pause");
  const interval = +show.dataset.interval || 7000;
  show.style.setProperty("--interval", interval + "ms");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0, timer = null, paused = reduce, held = false;

  const go = (n) => {
    current = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {
      const on = i === current;
      s.classList.toggle("is-active", on);
      s.setAttribute("aria-hidden", String(!on));
      if (on) s.querySelector("img").loading = "eager";
    });
    // Credits sit outside the slides so they keep their own grey; CSS fades them in (after a pause) and out.
    show.querySelectorAll(".slide-credit").forEach((c) => {
      const on = +c.dataset.slide === current;
      c.classList.toggle("is-on", on);
      c.setAttribute("aria-hidden", String(!on));
    });
    dots.forEach((d, i) => (i === current ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
    // Restart the progress bar animation on the active dot.
    show.classList.remove("is-playing"); void show.offsetWidth; schedule();
  };
  const schedule = () => {
    clearTimeout(timer);
    const playing = !paused && !held && !document.hidden;
    show.classList.toggle("is-playing", playing);
    if (playing) timer = setTimeout(() => go(current + 1), interval);
  };
  const setPaused = (p) => {
    paused = p;
    pause.setAttribute("aria-pressed", String(p));
    pause.setAttribute("aria-label", p ? "Play the slideshow" : "Pause the slideshow");
    schedule();
  };

  // Preload the other slides once the page has loaded.
  window.addEventListener("load", () => slides.forEach((s) => (s.querySelector("img").loading = "eager")));
  dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
  pause.addEventListener("click", () => setPaused(!paused));
  const nav = show.querySelector(".slide-nav");
  nav.addEventListener("focusin", () => { held = true; schedule(); });
  nav.addEventListener("focusout", () => { held = false; schedule(); });
  document.addEventListener("visibilitychange", schedule);
  setPaused(paused);
});

// Fixed header: switch to the solid band once the page has scrolled a little.
(() => {
  const header = document.querySelector(".site-header");
  if (!header) return;
  let ticking = false;
  const update = () => { header.classList.toggle("is-scrolled", window.scrollY > 24); ticking = false; };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

/* News timeline: cards below the fold fade up as they scroll into view. */
(() => {
  const items = document.querySelectorAll(".tl-item");
  if (!items.length || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("shown"); e.target.classList.remove("pending"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("pending"); io.observe(el); } });
})();
