// MTN Business interaction pattern, implemented without third-party dependencies.
// Whole-banner crossfade, configurable autoplay, dots, swipe, hover/focus pause.
(function (root) {
  function createCarousel(slider, env = window) {
    const doc = env.document;
    const slides = [...slider.querySelectorAll('[data-slide]')];
    const dots = [...slider.querySelectorAll('[data-slide-to]')];
    const pause = slider.querySelector('[data-slide-pause]');
    const status = slider.querySelector('[data-slide-status]');
    const stage = slider.querySelector('.slider-stage');
    const motion = env.matchMedia('(prefers-reduced-motion: reduce)');
    const seconds = Math.min(30, Math.max(3, Number(slider.dataset.sliderInterval) || 6));
    let current = 0, timer = null, hovered = false, pointer = null;
    let paused = slider.dataset.sliderAutoplay === 'false' || motion.matches;
    const listeners = [];
    const on = (el, type, handler) => {
      el.addEventListener(type, handler);
      listeners.push(() => el.removeEventListener(type, handler));
    };
    const show = (index, announce = false) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = false; // Remain layered for a genuine outgoing/incoming crossfade.
        slide.classList.toggle('is-active', i === current);
        slide.setAttribute('aria-hidden', String(i !== current));
        slide.inert = i !== current; // Fading-out links must not receive focus or clicks.
      });
      dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
      if (env.CustomEvent && doc.dispatchEvent) {
        doc.dispatchEvent(new env.CustomEvent('andnet:slidechange', { detail: { id: slides[current].dataset.slide } }));
      }
      if (announce) status.textContent = slides[current].getAttribute('aria-label');
    };
    const schedule = () => {
      env.clearTimeout(timer); timer = null;
      pause.textContent = paused ? 'Play' : 'Pause';
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      pause.setAttribute('aria-pressed', String(paused));
      if (!paused && !hovered && !doc.hidden && !slider.contains(doc.activeElement)) {
        timer = env.setTimeout(() => { show(current + 1); schedule(); }, seconds * 1000);
      }
    };
    const manual = (index) => { show(index, true); schedule(); };
    dots.forEach((dot, i) => on(dot, 'click', () => manual(i)));
    on(pause, 'click', () => { paused = !paused; schedule(); });
    on(slider, 'pointerenter', (event) => {
      if (event.pointerType === 'mouse') { hovered = true; schedule(); }
    });
    on(slider, 'pointerleave', () => { hovered = false; schedule(); });
    on(slider, 'focusin', schedule);
    on(slider, 'focusout', () => env.queueMicrotask(schedule));
    on(doc, 'visibilitychange', schedule);
    on(motion, 'change', () => {
      if (motion.matches) paused = true;
      schedule(); // Never silently override an explicit Pause when preferences change.
    });
    on(slider, 'keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
      const targets = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
      if (Object.hasOwn(targets, event.key)) {
        const focused = doc.activeElement;
        event.preventDefault(); manual(targets[event.key]);
        if (dots.includes(focused)) dots[current].focus();
        else slider.focus(); // Keep keyboard users in the carousel when the old CTA becomes inert.
      }
    });
    on(stage, 'pointerdown', (event) => {
      if (!['touch', 'pen'].includes(event.pointerType) || event.isPrimary === false) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    on(stage, 'pointerup', (event) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      pointer = null;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.25) manual(current + (dx < 0 ? 1 : -1));
    });
    on(stage, 'pointercancel', () => { pointer = null; });
    slider.querySelector('[data-slider-controls]').hidden = false;
    show(0); schedule();
    slider.classList.add('is-enhanced');
    return {
      get current() { return current; },
      destroy() { env.clearTimeout(timer); listeners.forEach((off) => off()); },
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createCarousel };
  else root.document.querySelectorAll('[data-slider]').forEach((slider) => createCarousel(slider, root));
})(typeof window === 'undefined' ? globalThis : window);
