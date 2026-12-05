(() => {
  // Logo → CCTV → Internet → Solar. Pause on interaction and honour reduced motion.
  const slider = document.querySelector('[data-slider]');
  if (slider) {
    const slides = [...slider.querySelectorAll('[data-slide]')];
    const dots = [...slider.querySelectorAll('[data-slide-to]')];
    const pause = slider.querySelector('[data-slide-pause]');
    const status = slider.querySelector('[data-slide-status]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const seconds = Math.min(30, Math.max(3, Number(slider.dataset.sliderInterval) || 7));
    let current = 0, paused = motion.matches || slider.dataset.sliderAutoplay === 'false', timer = null, hover = false;
    const show = (index, announce = false) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((s, i) => { s.hidden = i !== current; });
      dots.forEach((d, i) => d.setAttribute('aria-current', String(i === current)));
      slides.forEach((s, i) => {
        const heading = s.querySelector('h1, h2');
        if (heading) {
          const replacement = document.createElement(i === current ? 'h1' : 'h2');
          replacement.textContent = heading.textContent;
          heading.replaceWith(replacement);
        }
      });
      if (announce) status.textContent = slides[current].getAttribute('aria-label');
    };
    const schedule = () => {
      clearInterval(timer); timer = null;
      pause.textContent = paused ? 'Play' : 'Pause';
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      if (!paused && !hover && !document.hidden && !slider.contains(document.activeElement)) {
        timer = setInterval(() => show(current + 1), seconds * 1000);
      }
    };
    const manual = (index) => { paused = true; show(index, true); schedule(); };
    slider.querySelector('[data-slider-controls]').hidden = false;
    slider.querySelector('[data-slide-prev]').addEventListener('click', () => manual(current - 1));
    slider.querySelector('[data-slide-next]').addEventListener('click', () => manual(current + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => manual(i)));
    pause.addEventListener('click', () => { paused = !paused; schedule(); });
    slider.addEventListener('mouseenter', () => { hover = true; schedule(); });
    slider.addEventListener('mouseleave', () => { hover = false; schedule(); });
    slider.addEventListener('focusin', schedule);
    slider.addEventListener('focusout', () => queueMicrotask(schedule));
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', () => { paused = motion.matches; schedule(); });
    show(0); schedule();
  }
  // Reveal only when supported and requested; a no-JS visitor still sees all content.
  if (window.IntersectionObserver && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const targets = [...document.querySelectorAll('[data-reveal]')];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px 60px 0px', threshold: .08 });
    targets.forEach((el) => observer.observe(el));
    document.documentElement.classList.add('has-motion');
  }

  // Mobile menu
  const btn = document.querySelector('[data-menu]');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    });
    nav.addEventListener('click', (ev) => {
      if (ev.target.closest('a')) { btn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        btn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); btn.focus();
      }
    });
  }

  // Product filters and search
  const box = document.querySelector('[data-filters]');
  if (box) {
    const chips = [...box.querySelectorAll('.chip')];
    const search = box.querySelector('[data-search]');
    const cards = [...document.querySelectorAll('.product')];
    const blocks = [...document.querySelectorAll('[data-block]')];
    const empty = document.querySelector('[data-empty]');
    let cat = 'all';
    const normalizeSearch = (s) => s.toLowerCase().replace(/[‑–—-]/g, ' ').replace(/\bwi\s*fi\b/g, 'wifi');
    const apply = () => {
      const q = normalizeSearch((search?.value || '').trim());
      let shown = 0;
      cards.forEach((c) => {
        const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || normalizeSearch(c.dataset.name).includes(q));
        c.hidden = !ok; if (ok) shown++;
      });
      blocks.forEach((b) => { b.hidden = !b.querySelector('.product:not([hidden])'); });
      if (empty) empty.hidden = shown > 0;
    };
    chips.forEach((ch) => ch.addEventListener('click', () => {
      cat = ch.dataset.cat;
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === ch)));
      apply();
    }));
    search?.addEventListener('input', apply);
    if (search) search.value = new URLSearchParams(location.search).get('q') || '';
    const hash = location.hash.slice(1);
    const pre = chips.find((c) => c.dataset.cat === hash);
    if (pre) pre.click();
    else apply();
  }

  // Prefill contact form from ?product= or ?topic=
  const form = document.querySelector('[data-contact]');
  const params = new URLSearchParams(location.search);
  if (form) {
    const product = params.get('product');
    const topic = params.get('topic');
    const sel = form.querySelector('select[name="topic"]');
    if (product) {
      sel.value = 'Buying equipment';
      form.elements.body.value = `I'd like a price for: ${product}\n\n`;
    } else if (topic) {
      const t = topic.toLowerCase();
      sel.value = t.includes('cctv') ? 'CCTV cameras' : t.includes('solar') ? 'Solar installation' : t.includes('internet') ? 'Internet installation' : t.includes('market') || t.includes('web') ? 'Website or social media' : sel.value;
    }

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const status = form.querySelector('.form-status');
      const name = form.elements.name.value.trim(), body = form.elements.body.value.trim(), phone = form.elements.phone.value.trim(), email = form.elements.email.value.trim();
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      let msg = '';
      if (!name) { form.elements.name.setAttribute('aria-invalid', 'true'); msg = 'Add your name.'; }
      else if (!phone && !email) { form.elements.phone.setAttribute('aria-invalid', 'true'); msg = 'Add a phone number or email so we can reply.'; }
      else if (!body) { form.elements.body.setAttribute('aria-invalid', 'true'); msg = 'Tell us what you need.'; }
      if (msg) { status.className = 'form-status err'; status.textContent = msg; return; }
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true; submit.textContent = 'Sending…';
      try {
        const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Message not sent. Call us instead.');
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Message sent. We\u2019ll get back to you soon.';
      } catch (err) {
        status.className = 'form-status err'; status.textContent = err.message;
      } finally {
        submit.disabled = false; submit.textContent = 'Send message';
      }
    });
  }

  // Newsletter
  document.querySelectorAll('[data-subscribe]').forEach((f) => {
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const status = f.parentElement.querySelector('.form-status');
      try {
        const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.elements.email.value }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Sign-up failed. Try again.');
        f.reset(); status.className = 'form-status ok'; status.textContent = 'You\u2019re signed up.';
      } catch (err) { status.className = 'form-status err'; status.textContent = err.message; }
    });
  });
})();
