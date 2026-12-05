(() => {
  // Visible, working CCTV / Internet / Solar navigation. Normal links work without JS.
  const offeringLinks = [...document.querySelectorAll('[data-offering-link]')];
  const setOfferingActive = (id) => offeringLinks.forEach((link) => {
    if (link.dataset.offeringLink === id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const offeringFromHash = () => {
    const id = location.hash.slice(1).replace(/-products$/, '');
    return id === 'wireless' ? 'internet' : id;
  };
  offeringLinks.forEach((link) => link.addEventListener('click', () => {
    const id = link.dataset.offeringLink;
    setOfferingActive(id);
    // A catalogue group may be hidden by a previous filter, even when the hash is unchanged.
    const category = id === 'internet' ? 'wireless' : id;
    [...document.querySelectorAll('.chip[data-cat]')].find((chip) => chip.dataset.cat === category)?.click();
  }));
  window.addEventListener('hashchange', () => setOfferingActive(offeringFromHash()));
  setOfferingActive(offeringFromHash());
  const header = document.querySelector('[data-header]');
  if (header && window.ResizeObserver) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--header-h', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    }).observe(header);
  }
  const hero = document.querySelector('[data-slider]');
  const syncHeroOffering = () => {
    if (hero && hero.getBoundingClientRect().bottom > (header?.getBoundingClientRect().height || 0)) {
      setOfferingActive(hero.querySelector('.is-active')?.dataset.slide);
    }
  };
  document.addEventListener('andnet:slidechange', syncHeroOffering);
  if (window.IntersectionObserver) {
    const sections = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      if (visible.length) setOfferingActive(visible[0].target.dataset.offeringSection);
    }, { rootMargin: '-25% 0px -45% 0px' });
    document.querySelectorAll('[data-offering-section]').forEach((section) => sections.observe(section));
    if (hero) new IntersectionObserver(syncHeroOffering).observe(hero);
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
    offeringLinks.forEach((link) => link.addEventListener('click', () => {
      btn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open');
    }));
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
      setOfferingActive(cat === 'wireless' ? 'internet' : cat);
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === ch)));
      apply();
    }));
    search?.addEventListener('input', apply);
    if (search) search.value = new URLSearchParams(location.search).get('q') || '';
    const syncCategoryHash = () => {
      const pre = chips.find((c) => c.dataset.cat === location.hash.slice(1));
      if (pre) pre.click();
      else apply();
    };
    window.addEventListener('hashchange', syncCategoryHash);
    syncCategoryHash();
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
