/* Andnet admin portal — edit website content, read messages, manage images. */
(() => {
  'use strict';

  // ---------- helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  }
  const ico = (name) => h('img', { src: `/icons/${name}.svg`, alt: '' });
  const imageUrl = (value) => /^(\/media\/[a-z0-9]+|\/images\/[a-z0-9/_-]+\.(?:webp|png|jpg|jpeg|svg)|https?:\/\/[^\s"'<>]+)$/i.test(String(value || '')) ? value : '';
  const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item-' + Date.now().toString(36);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; };
  const fmtDate = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  async function api(path, opts = {}) {
    const o = { headers: { 'X-Admin-Request': '1' }, credentials: 'same-origin', ...opts };
    if (opts.json !== undefined) { o.body = JSON.stringify(opts.json); o.headers['Content-Type'] = 'application/json'; delete o.json; }
    const res = await fetch('/api/admin' + path, o);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/login') { showLogin(); throw new Error(data.error || 'Sign in again.'); }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }
  let toastTimer;
  function toast(msg, bad) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = 'toast'), 3200);
  }

  // ---------- state ----------
  let saved = null;   // last saved content
  let draft = null;   // working copy
  let dirty = false;
  let current = 'dashboard';
  let iconList = null;

  const markDirty = () => { dirty = true; $('#savebar').hidden = false; };
  const markClean = () => { dirty = false; $('#savebar').hidden = true; };
  function syncBrand() {
    const value = saved?.brand?.logo || '/images/andnet-symbol.webp';
    const src = /^(\/media\/[a-z0-9]+|\/images\/[a-z0-9/_-]+\.(webp|png|jpg|jpeg|svg)|https?:\/\/[^\s"'<>]+)$/i.test(value) ? value : '/images/andnet-symbol.webp';
    document.querySelectorAll('.admin-logo').forEach((img) => { img.src = src; img.alt = `${saved?.brand?.name || 'Andnet Solutions'} logo`; });
  }

  // ---------- field types ----------
  const F = {
    text: (f, obj) => {
      const input = h('input', { value: getPath(obj, f.key) ?? '', placeholder: f.placeholder || '', oninput: (e) => { setPath(obj, f.key, e.target.value); markDirty(); f.onChange?.(e.target.value); } });
      return wrap(f, input);
    },
    textarea: (f, obj) => {
      const ta = h('textarea', { rows: f.rows || 4, oninput: (e) => { setPath(obj, f.key, e.target.value); markDirty(); } });
      ta.value = getPath(obj, f.key) ?? '';
      return wrap(f, ta);
    },
    bool: (f, obj) => h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: !!getPath(obj, f.key), onchange: (e) => { setPath(obj, f.key, e.target.checked); markDirty(); f.onChange?.(e.target.checked); } }),
      f.label),
    select: (f, obj) => {
      const opts = typeof f.options === 'function' ? f.options() : f.options;
      const val = getPath(obj, f.key);
      const sel = h('select', { onchange: (e) => { setPath(obj, f.key, e.target.value); markDirty(); f.onChange?.(e.target.value); } },
        opts.map((o) => h('option', { value: o.value, selected: o.value === val }, o.label)));
      return wrap(f, sel);
    },
    color: (f, obj) => {
      const v = getPath(obj, f.key) || '#000000';
      const txt = h('input', { value: v, maxlength: 7, oninput: (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { picker.value = e.target.value; setPath(obj, f.key, e.target.value); markDirty(); } } });
      const picker = h('input', { type: 'color', value: v, oninput: (e) => { txt.value = e.target.value.toUpperCase(); setPath(obj, f.key, e.target.value.toUpperCase()); markDirty(); } });
      return wrap(f, h('div', { class: 'color-row' }, picker, txt));
    },
    icon: (f, obj) => {
      const prev = h('span', { class: 'icon-prev' }, ico(getPath(obj, f.key) || 'circle'));
      const input = h('input', { value: getPath(obj, f.key) || '', placeholder: 'e.g. wifi', oninput: (e) => { set(e.target.value.trim()); } });
      const set = (v) => { setPath(obj, f.key, v); prev.firstChild.src = `/icons/${v || 'circle'}.svg`; input.value = v; markDirty(); f.onChange?.(v); };
      return wrap({ ...f, help: f.help || 'Pick an icon, or type its name from lucide.dev/icons.' }, h('div', { class: 'icon-row' }, prev, input, h('button', { type: 'button', class: 'b b-ghost', onclick: () => openIconPicker(set) }, 'Browse')));
    },
    image: (f, obj) => {
      const prev = h('div', { class: 'img-prev' }, 'No image');
      const url = h('input', { placeholder: 'Upload, choose from library, or paste a https:// link', oninput: (e) => set(e.target.value.trim()) });
      const show = (v) => { prev.style.backgroundImage = v ? `url("${v.replace(/"/g, '')}")` : ''; prev.classList.toggle('has', !!v); };
      const set = (v) => { setPath(obj, f.key, v); show(v); if (url.value !== v) url.value = v; markDirty(); f.onChange?.(v); };
      const v0 = getPath(obj, f.key) || ''; url.value = v0; show(v0);
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => {
        const fl = e.target.files[0]; if (!fl) return;
        try { const r = await uploadFile(fl); set(r.url); toast('Image uploaded. Save changes to publish it.'); } catch (err) { toast(err.message, true); }
        e.target.value = '';
      } });
      return wrap(f, h('div', { class: 'img-field' }, prev, h('div', { style: { flex: 1, minWidth: 0 } },
        h('div', { class: 'img-tools' },
          h('button', { type: 'button', class: 'b b-ghost b-sm', onclick: () => file.click() }, ico('upload'), 'Upload'),
          h('button', { type: 'button', class: 'b b-ghost b-sm', onclick: () => openMediaPicker(set) }, ico('image'), 'Library'),
          h('button', { type: 'button', class: 'b b-text b-sm b-danger', onclick: () => set('') }, 'Remove')),
        url, file)));
    },
    strings: (f, obj) => {
      const box = h('div', { class: 'strings' });
      const arr = () => { let a = getPath(obj, f.key); if (!Array.isArray(a)) { a = []; setPath(obj, f.key, a); } return a; };
      const draw = () => {
        box.replaceChildren();
        arr().forEach((s, i) => box.append(h('div', { class: 'str-row' },
          h('input', { value: s, 'aria-label': `${f.label} ${i + 1}`, oninput: (e) => { arr()[i] = e.target.value; markDirty(); } }),
          h('button', { type: 'button', class: 'b b-text b-sm', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: () => { const a = arr(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; markDirty(); draw(); } }, '↑'),
          h('button', { type: 'button', class: 'b b-text b-sm b-danger', 'aria-label': 'Remove', onclick: () => { arr().splice(i, 1); markDirty(); draw(); } }, '✕'))));
        if (!f.max || arr().length < f.max) box.append(h('button', { type: 'button', class: 'b b-ghost b-sm', onclick: () => { arr().push(''); markDirty(); draw(); box.querySelector('.str-row:last-of-type input')?.focus(); } }, ico('plus'), f.addLabel || 'Add line'));
      };
      draw();
      return wrap(f, box);
    },
    list: (f, obj) => {
      const box = h('div');
      const arr = () => { let a = getPath(obj, f.key); if (!Array.isArray(a)) { a = []; setPath(obj, f.key, a); } return a; };
      let filter = '', category = '';
      const openSet = new Set();
      const tools = h('div', { class: 'list-tools' },
        f.searchable ? h('input', { type: 'search', 'aria-label': `Search ${f.label.toLowerCase()}`, placeholder: `Search ${f.label.toLowerCase()}`, oninput: (e) => { filter = e.target.value.toLowerCase(); draw(); } }) : null,
        f.categoryFilter ? h('select', { 'aria-label': 'Filter products by category', onchange: (e) => { category = e.target.value; draw(); } }, h('option', { value: '' }, 'All categories'), catOptions().map((c) => h('option', { value: c.value }, c.label))) : null,
        h('button', { type: 'button', class: 'b b-primary', onclick: () => {
          const it = f.newItem ? f.newItem() : {};
          if (f.categoryFilter && category) it.category = category;
          filter = '';
          const search = tools.querySelector('input[type="search"]');
          if (search) search.value = '';
          arr().unshift(it); openSet.clear(); openSet.add(it); markDirty(); draw();
        } }, ico('plus'), f.addLabel || 'Add'));
      const items = h('div');
      const draw = () => {
        items.replaceChildren();
        const a = arr();
        if (!a.length) items.append(h('p', { class: 'empty' }, f.emptyText || 'Nothing here yet. Add the first one.'));
        let shown = 0;
        a.forEach((it, i) => {
          const title = f.title(it);
          if ((filter && !JSON.stringify(it).toLowerCase().includes(filter)) || (category && it.category !== category)) return;
          shown++;
          const sum = h('summary', {}, f.thumb ? f.thumb(it) : null, h('span', {}, title || 'Untitled'), f.meta ? h('span', { class: 'meta' }, f.meta(it)) : null, f.badge?.(it) ? h('span', { class: 'star' }, f.badge(it)) : null);
          const body = h('div', { class: 'item-body' });
          const det = h('details', { class: 'item', open: openSet.has(it), ontoggle: (e) => { e.target.open ? openSet.add(it) : openSet.delete(it); if (e.target.open && !body.childElementCount) fill(); } }, sum, body);
          const refreshTitle = () => { sum.children[f.thumb ? 1 : 0].textContent = f.title(it) || 'Untitled'; };
          const fill = () => {
            f.fields.forEach((ff) => body.append(F[ff.type || 'text']({ ...ff, onChange: () => { refreshTitle(); if (f.thumb) sum.firstChild.replaceWith(f.thumb(it)); } }, it)));
            body.append(h('div', { class: 'item-actions' },
              h('button', { type: 'button', class: 'b b-text b-sm', disabled: i === 0, onclick: () => { [a[i - 1], a[i]] = [a[i], a[i - 1]]; markDirty(); draw(); } }, ico('chevron-up'), 'Move up'),
              h('button', { type: 'button', class: 'b b-text b-sm', disabled: i === a.length - 1, onclick: () => { [a[i + 1], a[i]] = [a[i], a[i + 1]]; markDirty(); draw(); } }, ico('chevron-down'), 'Move down'),
              h('button', { type: 'button', class: 'b b-text b-sm', onclick: () => { const c = clone(it); if (c.id) c.id = c.id + '-copy'; if (c.name) c.name += ' (copy)'; a.splice(i + 1, 0, c); openSet.add(c); markDirty(); draw(); } }, ico('copy'), 'Duplicate'),
              h('button', { type: 'button', class: 'b b-text b-sm b-danger', onclick: () => { if (confirm(`Delete "${f.title(it) || 'this item'}"? You can still discard before saving.`)) { a.splice(i, 1); markDirty(); draw(); } } }, ico('trash-2'), 'Delete')));
          };
          if (det.open) fill();
          items.append(det);
        });
        if (a.length && !shown) items.append(h('p', { class: 'empty' }, 'No matching items. Try another search or category.'));
      };
      draw();
      box.append(tools, items);
      return box;
    },
  };
  function wrap(f, control) {
    return h('label', { class: 'f' }, h('span', {}, f.label), control, f.help ? h('small', {}, f.help) : null);
  }

  // ---------- content sections ----------
  const catOptions = () => (draft.productCategories || []).map((c) => ({ value: c.id, label: c.name }));
  const SECTIONS = [
    { id: 'dashboard', label: 'Overview', icon: 'layout-dashboard', view: viewDashboard },
    { id: 'messages', label: 'Messages', icon: 'inbox', view: viewMessages },
    { group: 'CCTV · Internet · Solar' },
    { id: 'products', label: 'Products', icon: 'package', intro: 'Manage CCTV, Internet and Solar product ranges, supplied photos and benefit lists. The homepage leads with category cards, not individual products. Confirm exact models, features, prices and stock before making availability claims.', cards: [
      { fields: [{ key: 'products', type: 'list', label: 'Products', searchable: true, categoryFilter: true, addLabel: 'Add product',
        title: (p) => p.name, meta: (p) => (draft.productCategories.find((c) => c.id === p.category) || {}).name || 'No category',
        badge: (p) => [p.featured ? 'Featured' : '', p.reference ? 'Reference model' : ''].filter(Boolean).join(' · '),
        thumb: (p) => h('span', { class: 'thumb', style: p.image ? { backgroundImage: `url("${p.image}")` } : {} }, p.image ? null : ico(p.icon || 'package')),
        newItem: () => ({ id: 'product-' + Date.now().toString(36), name: 'New product', category: draft.productCategories[0]?.id || '', description: '', icon: 'package', image: '', price: '', featured: false, reference: false, availability: 'on-request', source: '' }),
        fields: [
          { key: 'name', label: 'Product name' },
          { key: 'category', label: 'Category', type: 'select', options: catOptions },
           { key: 'description', label: 'Short description', type: 'textarea', rows: 3 },
           { key: 'features', label: 'Product benefits', type: 'strings', addLabel: 'Add benefit' },
           { key: 'featureNote', label: 'Feature conditions / compatibility', type: 'textarea', rows: 3, help: 'State model, power, network and recording requirements. Do not guarantee uninterrupted wireless recording.' },
          { key: 'price', label: 'Price', placeholder: 'e.g. UGX 250,000', help: 'Leave empty to show "Price on request".' },
          { key: 'image', label: 'Photo', type: 'image', help: 'Use the correct product photo. Manufacturer reference images are displayed uncropped. Without a custom image, a relevant fallback illustration is used.' },
          { key: 'reference', label: 'Manufacturer reference model (not a stock guarantee)', type: 'bool' },
          { key: 'source', label: 'Manufacturer product page', placeholder: 'https://…', help: 'Shown as Manufacturer details for reference models.' },
          { key: 'availability', label: 'Availability', type: 'select', options: [{ value: 'on-request', label: 'Confirm stock and pricing on request' }, { value: 'in-stock', label: 'Availability confirmed by Andnet' }, { value: 'out-of-stock', label: 'Currently unavailable' }] },
          { key: 'icon', label: 'Icon', type: 'icon' },
           { key: 'featured', label: 'Featured product flag', type: 'bool', help: 'Retained for catalogue management; the homepage now shows the three categories.' },
        ] }] },
    ] },
    { id: 'categories', label: 'Product categories', icon: 'tags', intro: 'Groups that organise the products page. Deleting a category doesn\u2019t delete its products; they move to "Other products".', cards: [
      { fields: [{ key: 'productCategories', type: 'list', label: 'Categories', addLabel: 'Add category', title: (c) => c.name,
        thumb: (c) => h('span', { class: 'thumb' }, ico(c.icon || 'package')),
        newItem: () => ({ id: 'category-' + Date.now().toString(36), name: 'New category', icon: 'package', intro: '' }),
        fields: [{ key: 'name', label: 'Category name' }, { key: 'intro', label: 'One-line description', type: 'textarea', rows: 2 }, { key: 'icon', label: 'Icon', type: 'icon' }, { key: 'id', label: 'Link name', help: 'Used in the web address, e.g. /products#cctv. Lowercase letters and dashes only. Changing it unlinks products in this category.' }] }] },
    ] },
    { id: 'offerings', label: 'Offering labels & search terms', icon: 'columns-3', intro: 'Titles and short labels appear above the category pictures. Keep CCTV / Security, Internet / Connectivity and Solar / Reliable power. Legacy lists remain searchable. Edit detailed service cards and solution guides in their separate sections.', cards: [
      { fields: [{ key: 'pillars', type: 'list', label: 'CCTV / Internet / Solar overview', addLabel: 'Add offering', title: (p) => p.title,
        newItem: () => ({ id: 'offering', title: 'New offering', promise: '', icon: 'package', category: '', products: [], services: [], solutions: [] }),
        fields: [{ key: 'title', label: 'Title' }, { key: 'promise', label: 'Short label' }, { key: 'products', label: 'Product ranges', type: 'strings', addLabel: 'Add product range' }, { key: 'services', label: 'Services', type: 'strings', addLabel: 'Add service' }, { key: 'solutions', label: 'Solutions', type: 'strings', addLabel: 'Add solution' }, { key: 'id', label: 'Service link ID', help: 'Keep cctv, internet or solar to match the primary menu.' }, { key: 'category', label: 'Product category ID', help: 'Use cctv, wireless or solar to open the matching catalogue group.' }, { key: 'icon', label: 'Icon', type: 'icon' }] }] },
    ] },
    { id: 'services', label: 'Installation & support', icon: 'briefcase', intro: 'Titles and summaries also appear in the hero. The three core headings are CCTV, Internet and Solar. Edit the service cards and supplied CCTV icons below. Only online marketing has a standalone service image.', cards: [
      { fields: [{ key: 'services', type: 'list', label: 'Services', addLabel: 'Add service', title: (s) => s.title, thumb: (s) => h('span', { class: 'thumb' }, ico(s.icon || 'check')),
        newItem: () => ({ id: 'service-' + Date.now().toString(36), icon: 'check', title: 'New service', summary: '', steps: [], image: '' }),
        fields: [
          { key: 'title', label: 'Title' }, { key: 'summary', label: 'Introduction / hero copy', type: 'textarea', rows: 5 },
          { key: 'items', label: 'Service cards', type: 'list', addLabel: 'Add service card', title: (item) => item.title,
            newItem: () => ({ title: 'New service card', description: '', icon: 'check', image: '' }),
            fields: [{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description', type: 'textarea', rows: 5 }, { key: 'image', label: 'Supplied icon (optional)', type: 'image' }, { key: 'icon', label: 'Fallback icon', type: 'icon' }] },
          { key: 'icon', label: 'Icon', type: 'icon' },
          { key: 'image', label: 'Standalone photo', type: 'image', help: 'Displayed for online marketing. The core offerings use the service-card icons above.' },
          { key: 'id', label: 'Link name', help: 'Used for menu links like /#internet. Lowercase letters and dashes only.' },
        ] }] },
      ] },
    { id: 'solutions', label: 'Solution guides', icon: 'monitor', intro: 'Practical CCTV, Internet and Solar guides. The duplicate diagram cards were removed; diagrams remain in the hero. Keep coverage and compatibility notes accurate.', cards: [
      { fields: [{ key: 'solutions', type: 'list', label: 'Solution categories', addLabel: 'Add category', title: (item) => item.title,
        newItem: () => ({ id: 'solution-' + Date.now().toString(36), title: 'New solution category', promise: '', note: '', items: [] }),
        fields: [
          { key: 'title', label: 'Title' }, { key: 'promise', label: 'Short label' },
          { key: 'note', label: 'Coverage / compatibility note', type: 'textarea', rows: 3 },
          { key: 'items', type: 'list', label: 'Solution guides', addLabel: 'Add guide', title: (item) => item.title,
            newItem: () => ({ title: 'New guide', description: '', icon: 'check' }),
            fields: [{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description', type: 'textarea', rows: 5 }, { key: 'icon', label: 'Icon', type: 'icon' }] },
          { key: 'id', label: 'Link ID', help: 'Keep cctv, internet or solar for the three core categories.' },
        ] }] },
    ] },
    { group: 'Website presentation' },
    { id: 'gallery', label: 'Gallery', icon: 'images', intro: 'Manage the public Gallery menu. Current images are supplied product examples. Add genuine project photos with accurate captions; do not label catalogue examples as completed installations.', cards: [
      { fields: [{ key: 'gallery', label: 'Gallery pictures', type: 'list', addLabel: 'Add picture', title: (item) => item.title,
        newItem: () => ({ title: 'New picture', category: 'cctv', image: '', caption: '' }),
        fields: [{ key: 'title', label: 'Title / image description' }, { key: 'category', label: 'Category', type: 'select', options: catOptions }, { key: 'image', label: 'Picture', type: 'image' }, { key: 'caption', label: 'Caption', type: 'textarea', rows: 3 }] }] },
    ] },
    { id: 'hero', label: 'Homepage & slideshow', icon: 'panel-top', intro: 'Text and images move together: Logo → CCTV → Internet → Solar. The first slide uses its own circular logo and introduction below. Other slide titles and descriptions come from Installation & support.', cards: [
      { fields: [
        { key: 'hero.heading', label: 'Headline' },
         { key: 'hero.subheading', label: 'Intro text', type: 'textarea' },
         { key: 'slideshow.logoImage', label: 'First-slide logo', type: 'image', help: 'Separate from the header logo. The supplied circular design is displayed without a square frame.' },
        { key: 'hero.primaryCta', label: 'Main button text', help: 'Scrolls to the contact form.' },
       ] },
       { title: 'Offering navigation icons', fields: ['cctv', 'internet', 'solar'].map((id) => ({ key: `navigationImages.${id}`, label: `${id === 'cctv' ? 'CCTV' : id[0].toUpperCase() + id.slice(1)} navigation icon`, type: 'image' })) },
      { title: 'Slideshow playback', help: 'MTN Business-style full-width banners crossfade over 3 seconds. The requested default is 6 seconds between transitions. Dots, swipes and arrow keys change slides; hover and keyboard focus temporarily pause autoplay. Reduced-motion visitors start paused.', fields: [
        { key: 'slideshow.autoplay', label: 'Rotate slides automatically', type: 'bool' },
        { key: 'slideshow.interval', label: 'Time between transitions', type: 'select', options: ['3', '5', '6', '7', '10', '15'].map((n) => ({ value: n, label: `${n} seconds${n === '6' ? ' (default)' : ''}` })) },
      ] },
      ...['cctv', 'internet', 'solar'].map((id, i) => ({ title: `Slide ${i + 2}: ${id === 'cctv' ? 'CCTV' : id[0].toUpperCase() + id.slice(1)}`, fields: [
        { key: `slideshow.${id}Image`, label: 'Slide image', type: 'image', help: 'The full image is shown without cropping. Clear text is important for diagrams. Removing a custom image restores the original supplied diagram.' },
        { key: `slideshow.${id}Caption`, label: 'Slide caption / image description', help: 'Also used as the accessible image description.' },
      ] })),
    ] },
    { id: 'search', label: 'Website search', icon: 'search', view: viewSearch },
    { id: 'about', label: 'Archived About copy', icon: 'info', intro: 'Retained for reference only. The duplicate About section was removed at the client’s request. Edit the visible company introduction under the slideshow instead.', cards: [
      { fields: [
        { key: 'about.heading', label: 'Heading' },
        { key: 'about.intro', label: 'About text', type: 'textarea', rows: 5, help: 'Leave a blank line between paragraphs.' },
        { key: 'about.vision', label: 'Vision', type: 'textarea', rows: 3 },
        { key: 'about.values', label: 'Values', type: 'strings', addLabel: 'Add value' },
      ] },
    ] },
    { id: 'testimonials', label: 'Customer reviews', icon: 'quote', intro: 'The reviews section only appears once you add at least one review. Use real quotes from real customers, with their permission.', cards: [
      { fields: [{ key: 'testimonials', type: 'list', label: 'Reviews', addLabel: 'Add review', title: (t) => t.name || 'New review', emptyText: 'No reviews yet. The section is hidden on the website until you add one.',
        newItem: () => ({ quote: '', name: '', role: '' }),
        fields: [{ key: 'quote', label: 'What they said', type: 'textarea', rows: 3 }, { key: 'name', label: 'Customer name' }, { key: 'role', label: 'Business or town', placeholder: 'e.g. Owner, Mountains of the Moon Lodge' }] }] },
    ] },
    { id: 'contact', label: 'Contact details', icon: 'phone', intro: 'Shown in the contact section, footer and on WhatsApp buttons.', cards: [
      { fields: [
        { key: 'contact.phones', label: 'Phone numbers', type: 'strings', addLabel: 'Add number', help: 'Shown under Contact us and in the footer, not in the header.' },
         { key: 'contact.whatsapp', label: 'WhatsApp number', help: 'With country code, digits only, e.g. 256705196159.' },
        { key: 'contact.email', label: 'Email' },
        { key: 'contact.address', label: 'Street address' },
        { key: 'contact.city', label: 'Town and region' },
        { key: 'contact.hours', label: 'Opening hours', placeholder: 'Mon – Sat, 08:00 – 17:30' },
        { key: 'contact.mapQuery', label: 'Footer map location', help: 'Address or place name for the footer map. Leave empty to hide it.' },
      ] },
      { title: 'Contact section text', fields: [{ key: 'cta.heading', label: 'Heading' }, { key: 'cta.text', label: 'Text', type: 'textarea', rows: 3 }, { key: 'cta.button', label: 'Button text on the products page' }] },
    ] },
    { id: 'brand', label: 'Brand & colours', icon: 'palette', cards: [
      { fields: [
        { key: 'brand.name', label: 'Business name' },
        { key: 'brand.tagline', label: 'Tagline', help: 'Shown immediately below the business name in the header, and in the footer.' },
        { key: 'brand.logo', label: 'Logo', type: 'image', help: 'Upload a replacement logo for the public website. Without an upload, the supplied Andnet logo is shown.' },
      ] },
      { title: 'Green website theme', help: 'Defaults match the CCTV / Internet / Solar design. Edit the public website colours here; the backoffice retains its consistent green interface.', colors: true, fields: [
        { key: 'brand.colors.navy', label: 'Forest green (headings and buttons)', type: 'color' },
        { key: 'brand.colors.slate', label: 'Secondary green (links)', type: 'color' },
        { key: 'brand.colors.signal', label: 'Primary green (header, hero and category bars)', type: 'color' },
        { key: 'brand.colors.mist', label: 'Mist (soft text on dark)', type: 'color' },
        { key: 'brand.colors.ink', label: 'Ink (text and footer)', type: 'color' },
        { key: 'brand.colors.paper', label: 'Paper (light backgrounds)', type: 'color' },
      ] },
    ] },
    { id: 'seo', label: 'Google & sharing', icon: 'search', cards: [
      { help: 'How your site appears on Google and when shared on WhatsApp or Facebook.', fields: [
        { key: 'seo.title', label: 'Page title', help: 'About 50–60 characters.' },
        { key: 'seo.description', label: 'Description', type: 'textarea', rows: 3, help: 'About 150 characters.' },
        { key: 'seo.ogImage', label: 'Sharing image', type: 'image', help: '1200 × 630 pixels works best.' },
      ] },
      { title: 'Social media', help: 'Full links, e.g. https://facebook.com/andnetsolutions. Empty ones are hidden.', fields: ['facebook', 'instagram', 'x', 'tiktok', 'linkedin', 'youtube'].map((k) => ({ key: `social.${k}`, label: k === 'x' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1) })) },
      { title: 'Newsletter sign-up', fields: [{ key: 'newsletter.enabled', label: 'Show newsletter sign-up under Contact us', type: 'bool' }, { key: 'newsletter.heading', label: 'Heading' }, { key: 'newsletter.text', label: 'Text' }] },
    ] },
    { group: 'Settings' },
    { id: 'subscribers', label: 'Subscribers', icon: 'users', view: viewSubscribers },
    { id: 'media', label: 'Image library', icon: 'image', view: viewMedia },
    { id: 'account', label: 'Password', icon: 'key-round', view: viewAccount },
  ];

  // ---------- views ----------
  function viewContent(sec, root) {
    if (sec.intro) root.append(h('p', { class: 'intro' }, sec.intro));
    sec.cards.forEach((card) => {
      const c = h('section', { class: 'card' });
      if (card.title) c.append(h('h2', {}, card.title));
      if (card.help) c.append(h('p', { class: 'help' }, card.help));
      const fieldsBox = card.colors ? h('div', { class: 'colors' }) : c;
      card.fields.forEach((f) => fieldsBox.append(F[f.type || 'text'](f, draft)));
      if (card.colors) c.append(fieldsBox);
      root.append(c);
    });
  }

  async function viewDashboard(root) {
    const s = await api('/stats');
    const galleryCount = (draft.gallery || []).filter((item) => imageUrl(item.image)).length;
    const serviceCount = (draft.services || []).reduce((total, service) => total + (service.items || []).length, 0);
    const solutionCount = (draft.solutions || []).reduce((total, group) => total + (group.items || []).length, 0);
    const previewLink = (href, label) => h('a', { class: 'b b-ghost b-sm', href, target: '_blank', rel: 'noopener' }, label);
    root.append(
      h('p', { class: 'intro' }, 'Manage the gallery, slideshow, products, services and solution guides. Counts reflect your current draft; save changes before checking the live previews.'),
      h('div', { class: 'stats' },
        h('a', { class: 'stat', href: '#messages' }, h('strong', {}, String(s.unread)), h('span', {}, `New message${s.unread === 1 ? '' : 's'}`)),
        h('a', { class: 'stat', href: '#products' }, h('strong', {}, String(draft.products.length)), h('span', {}, 'Products')),
        h('a', { class: 'stat', href: '#gallery' }, h('strong', {}, String(galleryCount)), h('span', {}, 'Gallery pictures')),
        h('a', { class: 'stat', href: '#services' }, h('strong', {}, String(serviceCount)), h('span', {}, 'Service cards')),
        h('a', { class: 'stat', href: '#solutions' }, h('strong', {}, String(solutionCount)), h('span', {}, 'Solution guides')),
        h('a', { class: 'stat', href: '#subscribers' }, h('strong', {}, String(s.subscribers)), h('span', {}, 'Newsletter subscribers')),
        h('a', { class: 'stat', href: '#media' }, h('strong', {}, String(s.uploads)), h('span', {}, 'Uploaded images'))),
      h('section', { class: 'card' }, h('h2', {}, 'CCTV · Internet · Solar'),
        h('p', { class: 'help' }, 'Manage the same three core offerings shown on the public website.'),
        h('div', { class: 'dashboard-pillars' }, (draft.pillars || []).map((p) => h('article', { class: 'dashboard-pillar' },
          imageUrl(draft.navigationImages?.[p.id]) ? h('img', { class: 'dashboard-offering-icon', src: imageUrl(draft.navigationImages[p.id]), alt: '' }) : ico(p.icon || 'package'), h('strong', {}, p.title),
          h('span', {}, `${draft.products.filter((product) => product.category === p.category).length} catalogue products`),
          h('small', {}, `${(draft.services.find((s) => s.id === p.id)?.items || []).length} services · ${(draft.solutions?.find((s) => s.id === p.id)?.items || []).length} solutions`),
          h('small', {}, `${(draft.gallery || []).filter((item) => item.category === p.category && imageUrl(item.image)).length} gallery pictures`),
          h('div', { class: 'dashboard-edit-links', 'aria-label': `${p.title} editors` },
            h('a', { href: '#products' }, 'Products'), h('a', { href: '#services' }, 'Services'),
            h('a', { href: '#solutions' }, 'Solutions'), h('a', { href: '#gallery' }, 'Gallery')),
          previewLink(`/products#${encodeURIComponent(p.category)}`, `Preview ${p.title}`)))),
        h('p', { class: 'help dashboard-note' }, 'Slideshow order: Logo → CCTV → Internet → Solar. Website search updates automatically when content is saved.')),
      h('section', { class: 'card' }, h('h2', {}, 'Branding & slideshow'),
        h('div', { class: 'dashboard-branding' },
          h('div', { class: 'dashboard-brand-preview' },
            imageUrl(draft.brand.logo) ? h('img', { src: imageUrl(draft.brand.logo), alt: 'Current header logo' }) : null,
            h('div', {}, h('h3', {}, 'Header logo & tagline'), h('p', { class: 'help' }, draft.brand.tagline), h('a', { href: '#brand' }, 'Edit header branding'))),
          h('div', { class: 'dashboard-brand-preview' },
            imageUrl(draft.slideshow?.logoImage || draft.brand.logo) ? h('img', { class: 'dashboard-circle-logo', src: imageUrl(draft.slideshow?.logoImage || draft.brand.logo), alt: 'Current first-slide logo' }) : null,
            h('div', {}, h('h3', {}, 'First-slide logo & introduction'), h('p', { class: 'help' }, 'The circular slide logo is separate from the header logo. Edit the company introduction and offering navigation images here.'), h('a', { href: '#hero' }, 'Edit slideshow & navigation icons')))),
        h('p', { class: 'help dashboard-note' }, 'The duplicate About section is no longer public. Its old copy is archived for reference only.')),
      h('section', { class: 'card' }, h('h2', {}, 'Gallery & live previews'),
        h('p', { class: 'help' }, `${galleryCount} gallery pictures. Supplied product examples are not installation-project photographs; use accurate captions when adding new images.`),
        h('div', { class: 'dashboard-edit-links' }, h('a', { href: '#gallery' }, 'Manage gallery pictures'), h('a', { href: '#media' }, 'Upload images')),
        h('div', { class: 'dashboard-previews' }, previewLink('/', 'Preview homepage'), previewLink('/gallery', 'Preview gallery'), previewLink('/products', 'Preview catalogue'))),
      h('section', { class: 'card' }, h('h2', {}, 'Common tasks'), h('p', { class: 'help' }, 'Jump straight to the things you change most.'),
        h('div', { class: 'quick' },
          [['gallery', 'Manage gallery', 'Pictures, categories, captions and display order'], ['hero', 'Slideshow & navigation icons', 'Circular logo, introduction, supplied icons and playback'], ['products', 'Manage products', 'Supplied photos, benefits, stock and prices'], ['services', 'Installation & support', 'Service cards, supplied green CCTV icons and hero copy'], ['solutions', 'Solution guides', 'CCTV viewing, Internet options including Starlink, and solar operation'], ['offerings', 'Offering labels & search terms', 'Category labels and retained search terms, not duplicate public lists'], ['brand', 'Header logo, tagline & green theme', 'Header branding is separate from the first-slide logo'], ['contact', 'Contact details & footer map', 'Phone, WhatsApp, email and location']]
            .map(([id, t, d]) => h('button', { type: 'button', onclick: () => go(id) }, h('strong', {}, t), h('span', {}, d))))),
      s.storage === 'files' ? h('section', { class: 'card' }, h('h2', {}, 'Storage note'), h('p', { class: 'help' }, 'This copy is saving to local files. On Railway, add a PostgreSQL database so changes, messages and images survive redeploys (see README).')) : null);
  }

  function viewSearch(root) {
    root.append(h('section', { class: 'card' },
      h('h2', {}, 'Search products, services and solutions'),
      h('p', {}, 'The public search bar automatically searches catalogue names and benefits, service cards, solution guides and retained offering terms. There is no separate search index to rebuild.'),
      h('p', { class: 'help' }, 'Save your content first, then test a search below. Results open on the public website in a new tab.'),
      h('form', { action: '/search', method: 'get', target: '_blank', rel: 'noopener', class: 'admin-search-preview' },
        h('label', { class: 'f' }, h('span', {}, 'Test a website search'), h('input', { type: 'search', name: 'q', placeholder: 'e.g. solar batteries or CCTV', maxlength: 120, required: true })),
        h('button', { class: 'b b-primary', type: 'submit' }, 'Open search results'))));
  }

  async function viewMessages(root) {
    const list = await api('/messages');
    if (!list.length) { root.append(h('p', { class: 'empty' }, 'No messages yet. Messages from the website contact form will appear here.')); return; }
    root.append(h('p', { class: 'intro' }, `${list.filter((m) => !m.read).length} unread of ${list.length}.`));
    list.forEach((m) => {
      const phoneIntl = (m.phone || '').replace(/\D/g, '').replace(/^0/, '256');
      const card = h('article', { class: 'msg' + (m.read ? '' : ' unread') },
        h('div', { class: 'msg-head' }, h('strong', {}, m.name), m.topic ? h('span', { class: 'topic' }, m.topic) : null, h('time', {}, fmtDate(m.createdAt))),
        h('div', { class: 'msg-contact' }, [m.phone, m.email].filter(Boolean).join('  |  ')),
        h('p', {}, m.body),
        h('div', { class: 'msg-actions' },
          m.phone ? h('a', { class: 'b b-ghost b-sm', href: 'tel:+' + phoneIntl }, ico('phone'), 'Call') : null,
          m.phone ? h('a', { class: 'b b-ghost b-sm', href: `https://wa.me/${phoneIntl}`, target: '_blank', rel: 'noopener' }, ico('message-circle'), 'WhatsApp') : null,
          m.email ? h('a', { class: 'b b-ghost b-sm', href: `mailto:${m.email}?subject=${encodeURIComponent('Re: your message to ' + (draft?.brand?.name || 'us'))}` }, ico('mail'), 'Email') : null,
          h('button', { type: 'button', class: 'b b-text b-sm', onclick: async () => { await api(`/messages/${m.id}`, { method: 'PATCH', json: { read: !m.read } }); refreshBadge(); render(); } }, ico(m.read ? 'mail' : 'mail-open'), m.read ? 'Mark as unread' : 'Mark as read'),
          h('button', { type: 'button', class: 'b b-text b-sm b-danger', onclick: async () => { if (!confirm('Delete this message for good?')) return; await api(`/messages/${m.id}`, { method: 'DELETE' }); toast('Message deleted.'); refreshBadge(); render(); } }, ico('trash-2'), 'Delete')));
      root.append(card);
    });
  }

  async function viewSubscribers(root) {
    const list = await api('/subscribers');
    root.append(h('div', { class: 'list-tools' }, h('p', { class: 'intro', style: { margin: 0, flex: 1 } }, `${list.length} people signed up for your newsletter.`),
      list.length ? h('a', { class: 'b b-ghost', href: '/api/admin/subscribers.csv' }, 'Download CSV') : null));
    if (!list.length) { root.append(h('p', { class: 'empty' }, 'No subscribers yet.')); return; }
    root.append(h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', {}, 'Email'), h('th', {}, 'Signed up'), h('th', {}, ''))),
      h('tbody', {}, list.map((s) => h('tr', {}, h('td', {}, s.email), h('td', {}, fmtDate(s.createdAt)),
        h('td', { style: { textAlign: 'right' } }, h('button', { type: 'button', class: 'b b-text b-sm b-danger', onclick: async () => { if (!confirm(`Remove ${s.email}?`)) return; await api('/subscribers/' + encodeURIComponent(s.email), { method: 'DELETE' }); render(); } }, 'Remove')))))));
  }

  async function uploadFile(file) {
    const fd = new FormData(); fd.append('file', file);
    return api('/uploads', { method: 'POST', body: fd });
  }
  function dropZone(onDone) {
    const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: (e) => handle(e.target.files) });
    const zone = h('div', { class: 'drop' }, 'Drag images here or ', h('button', { type: 'button', class: 'b b-ghost b-sm', onclick: () => input.click() }, 'choose files'), h('div', { style: { fontSize: '13px', marginTop: '.4rem' } }, 'PNG, JPG, WebP, GIF or SVG, up to 5 MB each.'), input);
    const handle = async (files) => {
      let last;
      for (const f of files) { try { last = await uploadFile(f); } catch (err) { toast(err.message, true); } }
      if (last) { toast('Uploaded.'); onDone(last); }
    };
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); handle(e.dataTransfer.files); });
    return zone;
  }
  async function mediaGrid(onPick) {
    const list = await api('/uploads');
    if (!list.length) return h('p', { class: 'empty' }, 'No images uploaded yet.');
    return h('div', { class: 'media-grid' }, list.map((u) => h('div', { class: 'media' },
      onPick ? h('button', { type: 'button', class: 'pick', onclick: () => onPick(`/media/${u.id}`), 'aria-label': `Use ${u.name}` }, h('div', { class: 'im', style: { backgroundImage: `url(/media/${u.id})` } }))
        : h('a', { href: `/media/${u.id}`, target: '_blank', rel: 'noopener' }, h('div', { class: 'im', style: { backgroundImage: `url(/media/${u.id})` } })),
      h('div', { class: 'cap' }, h('span', { title: u.name }, u.name || u.id),
        onPick ? null : h('button', { type: 'button', class: 'b b-text b-sm b-danger', onclick: async () => { if (!confirm('Delete this image? Anything using it will show no image.')) return; await api('/uploads/' + u.id, { method: 'DELETE' }); render(); } }, '✕')))));
  }
  async function viewMedia(root) {
    root.append(h('p', { class: 'intro' }, 'Images you upload here can be used for products, services, your logo and more.'), dropZone(() => render()), await mediaGrid());
  }

  function viewAccount(root) {
    const err = h('p', { class: 'err', role: 'alert' });
    const form = h('form', { class: 'card', onsubmit: async (e) => {
      e.preventDefault(); err.textContent = '';
      const fd = Object.fromEntries(new FormData(form));
      if (fd.next !== fd.repeat) { err.textContent = 'The new passwords don\u2019t match.'; return; }
      try { await api('/password', { method: 'POST', json: { current: fd.current, next: fd.next } }); form.reset(); toast('Password changed.'); } catch (x) { err.textContent = x.message; }
    } },
      h('h2', {}, 'Change password'), h('p', { class: 'help' }, 'Use at least 10 characters. This replaces the password set in Railway.'),
      h('label', { class: 'f' }, h('span', {}, 'Current password'), h('input', { name: 'current', type: 'password', autocomplete: 'current-password', required: true })),
      h('label', { class: 'f' }, h('span', {}, 'New password'), h('input', { name: 'next', type: 'password', autocomplete: 'new-password', minlength: 10, required: true })),
      h('label', { class: 'f' }, h('span', {}, 'Repeat new password'), h('input', { name: 'repeat', type: 'password', autocomplete: 'new-password', required: true })),
      h('button', { class: 'b b-primary', type: 'submit' }, 'Change password'), err);
    const reset = h('section', { class: 'card' }, h('h2', {}, 'Restore original content'), h('p', { class: 'help' }, 'Puts all website text, products and colours back to the original set-up. Messages, subscribers and uploaded images are kept.'),
      h('button', { type: 'button', class: 'b b-ghost b-danger', onclick: async () => {
        if (!confirm('Replace all website content with the original version? This cannot be undone.')) return;
        saved = await api('/content/reset', { method: 'POST' }); draft = clone(saved); syncBrand(); markClean(); toast('Original content restored.');
      } }, 'Restore original content'));
    root.append(form, reset);
  }

  // ---------- pickers ----------
  const dlg = $('#picker');
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  async function openIconPicker(onPick) {
    if (!iconList) iconList = await api('/icons');
    $('#picker-title').textContent = 'Choose an icon';
    const grid = h('div', { class: 'icon-grid' });
    const suggested = ['wifi', 'router', 'radio-tower', 'satellite-dish', 'rss', 'cable', 'network', 'cctv', 'webcam', 'camera', 'scan-eye', 'eye', 'shield-check', 'shield-alert', 'lock-keyhole', 'fingerprint', 'siren', 'lightbulb', 'vault', 'car', 'id-card', 'phone-call', 'monitor', 'megaphone', 'globe', 'code', 'wrench', 'life-buoy', 'clipboard-list', 'badge-check', 'package', 'zap', 'server', 'hard-drive', 'smartphone', 'laptop'];
    const draw = (q) => {
      const names = q ? iconList.filter((n) => n.includes(q)).slice(0, 180) : suggested;
      grid.replaceChildren(...names.map((n) => h('button', { type: 'button', title: n, onclick: () => { onPick(n); dlg.close(); } }, h('img', { src: `/icons/${n}.svg`, alt: '', loading: 'lazy' }), n)));
      if (!names.length) grid.append(h('p', { class: 'help' }, 'No icons match. Try another word, like "camera" or "lock".'));
    };
    const search = h('input', { type: 'search', placeholder: 'Search 1,500 icons, e.g. camera, lock, wifi', style: { width: '100%', font: 'inherit', padding: '.65rem .8rem', border: '1.5px solid var(--line)', borderRadius: '8px' }, oninput: (e) => draw(e.target.value.trim().toLowerCase()) });
    $('#picker-body').replaceChildren(search, grid);
    draw('');
    dlg.showModal(); search.focus();
  }
  async function openMediaPicker(onPick) {
    $('#picker-title').textContent = 'Choose an image';
    const body = $('#picker-body');
    const pick = (url) => { onPick(url); dlg.close(); };
    body.replaceChildren(dropZone((r) => pick(r.url)), h('p', { class: 'help' }, 'Loading…'));
    dlg.showModal();
    body.lastChild.replaceWith(await mediaGrid(pick));
  }

  // ---------- navigation ----------
  function buildMenu() {
    const nav = $('#menu');
    nav.replaceChildren(...SECTIONS.map((s) => (s.group ? h('div', { class: 'menu-group' }, s.group)
      : h('a', { class: 'menu-item', href: '#' + s.id, 'data-id': s.id }, ico(s.icon), s.label, s.id === 'messages' ? h('span', { class: 'badge', id: 'unread', hidden: true }) : null))));
  }
  async function refreshBadge() {
    try { const s = await api('/stats'); const b = $('#unread'); b.textContent = s.unread; b.hidden = !s.unread; } catch {}
  }
  function go(id) { location.hash = id; }
  async function render() {
    const sec = SECTIONS.find((s) => s.id === current) || SECTIONS[0];
    document.querySelectorAll('.menu-item').forEach((a) => (a.dataset.id === sec.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $('#view-title').textContent = sec.label;
    document.title = `${sec.label} | Andnet admin`;
    const root = $('#view');
    root.replaceChildren(h('p', { class: 'help' }, 'Loading…'));
    const box = h('div');
    try {
      if (sec.view) await sec.view(box); else viewContent(sec, box);
      root.replaceChildren(box);
    } catch (err) { root.replaceChildren(h('p', { class: 'empty' }, err.message)); }
    $('#side').classList.remove('open');
  }
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1) || 'dashboard';
    if (id === current) return;
    current = id; render(); $('#view').focus({ preventScroll: true }); window.scrollTo(0, 0);
  });

  // ---------- save ----------
  async function save() {
    const btn = $('#save');
    // tidy ids
    draft.products.forEach((p) => { if (!p.id) p.id = slug(p.name); });
    draft.productCategories.forEach((c) => { c.id = slug(c.id || c.name); });
    draft.services.forEach((s) => { s.id = slug(s.id || s.title); });
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      saved = await api('/content', { method: 'PUT', json: draft });
      draft = clone(saved); syncBrand(); markClean(); toast('Saved. Your website is updated.');
      if (!SECTIONS.find((s) => s.id === current)?.view) render();
    } catch (err) { toast(err.message, true); }
    finally { btn.disabled = false; btn.textContent = 'Save changes'; }
  }
  $('#save').addEventListener('click', save);
  $('#discard').addEventListener('click', () => { if (!confirm('Discard all unsaved changes?')) return; draft = clone(saved); markClean(); render(); });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (dirty) save(); } });
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  $('#menu-toggle').addEventListener('click', () => $('#side').classList.toggle('open'));

  // ---------- auth ----------
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; $('[name="password"]').focus(); }
  async function start() {
    $('#login').hidden = true; $('#app').hidden = false;
    buildMenu();
    saved = await api('/content'); draft = clone(saved); syncBrand(); markClean();
    current = location.hash.slice(1) || 'dashboard';
    render(); refreshBadge();
  }
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    $('#login-err').textContent = '';
    try { await api('/login', { method: 'POST', json: fd }); e.target.reset(); start(); }
    catch (err) { $('#login-err').textContent = err.message; }
  });
  $('#logout').addEventListener('click', async () => {
    if (dirty && !confirm('You have unsaved changes. Sign out anyway?')) return;
    await api('/logout', { method: 'POST' }).catch(() => {}); markClean(); showLogin();
  });

  fetch('/api/admin/session').then((r) => r.json()).then((s) => (s.authed ? start() : showLogin())).catch(showLogin);
})();
