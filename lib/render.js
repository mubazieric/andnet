// Server-rendered public pages (fast, SEO-friendly, no build step).
const { icon } = require('./icons');
const { pillars: defaultPillars } = require('../data/offerings');

const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '').trim()) ? String(v).trim() : d);
const safeUrl = (u) => {
  const s = String(u || '').trim();
  return /^(\/media\/[a-z0-9]+|\/images\/[a-z0-9/_-]+\.(?:webp|png|jpg|jpeg|svg)|https?:\/\/[^\s"'<>]+)$/i.test(s) ? s : '';
};
const digits = (s) => String(s || '').replace(/\D/g, '');
// Full-size image links must also work outside our page's fallback handler.
const fullImageUrl = (url) => safeUrl(url).replace(/^(\/images\/[a-z0-9/_-]+)\.webp$/i, '$1.jpg');
const telHref = (p) => {
  let d = digits(p);
  if (d.startsWith('0')) d = '256' + d.slice(1);
  return 'tel:+' + d;
};
const waLink = (c, text) => {
  let d = digits(c.contact.whatsapp || c.contact.phones?.[0]);
  if (d.startsWith('0')) d = '256' + d.slice(1);
  return d ? `https://wa.me/${d}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';
};
const paras = (s) => String(s || '').split(/\n{2,}/).map((p) => `<p>${e(p).replace(/\n/g, '<br>')}</p>`).join('');

const NODE_ICONS = { home: 'house', house: 'house', office: 'building-2', school: 'school', shop: 'store', store: 'store', camera: 'cctv', cctv: 'cctv', gate: 'door-closed', hotel: 'hotel', farm: 'tractor', hospital: 'hospital', church: 'church', phone: 'smartphone', bank: 'landmark' };
const nodeIcon = (label) => NODE_ICONS[String(label).toLowerCase().trim()] || 'circle-dot';

function themeVars(c) {
   const k = c.brand.colors || {};
   // Upgrade the original monochrome palette even when the old values have
   // already been saved in the database. Deliberate admin colour edits still win.
   const upgraded = { navy: ['#1B2C3C', '#075134'], slate: ['#2B4359', '#217044'], signal: ['#6083A3', '#008746'], mist: ['#B8C0CA', '#DDEFE1'], ink: ['#1B1B1B', '#153C28'], paper: ['#F7F7F7', '#EDF7EF'] };
   const color = (key) => {
     const [oldValue, newValue] = upgraded[key];
     const value = hex(k[key], newValue);
     return value.toLowerCase() === oldValue.toLowerCase() ? newValue : value;
   };
   return `:root{--navy:${color('navy')};--slate:${color('slate')};--signal:${color('signal')};--mist:${color('mist')};--ink:${color('ink')};--paper:${color('paper')};}`;
}

function logo(c, variant = '') {
  const custom = safeUrl(c.brand.logo);
  const src = custom || '/images/andnet-symbol.webp';
  const sep = src.includes('?') ? '&' : '?';
  return `<img class="logo-img${variant ? ' logo-img-light' : ''}" src="${e(src)}${sep}v=12" alt="${e(c.brand.name)}">`;
}

function header(c, page) {
  const home = page === 'home' ? '' : '/';
  return `
<a class="skip" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="${e(c.brand.name)} home">${logo(c)}<span class="brand-lockup"><strong>${e(c.brand.name)}</strong><span>${e(c.brand.tagline)}</span></span></a>
     ${searchForm()}
      <nav class="nav" id="nav" aria-label="Main">
         <a href="/gallery">Gallery</a>
        <a href="${home}#marketing">Online marketing</a>
        <a href="${home}#contact">Contact us</a>
    </nav>
    <button class="menu-btn" type="button" aria-controls="nav" aria-expanded="false" data-menu>
      <span class="sr">Menu</span><span class="bars" aria-hidden="true"></span>
    </button>
  </div>
  <nav class="offering-nav" aria-label="CCTV, Internet and Solar"><div class="wrap">
    ${coreOfferings(c).map((p) => `<a href="${e(page === 'home' ? `#${p.id}-products` : `/products#${p.category}`)}" data-offering-link="${e(p.id)}">${safeUrl(c.navigationImages?.[p.id]) ? `<img class="offering-client-icon" src="${e(safeUrl(c.navigationImages[p.id]))}" alt="">` : icon(p.icon)}<span>${e(p.title)}</span></a>`).join('')}
  </div></nav>
</header>`;
}

function searchForm(value = '') {
  return `<form class="site-search" action="/search" method="get" role="search">
    <label class="sr" for="site-search">Search products, services and solutions</label>
    <input id="site-search" type="search" name="q" value="${e(value)}" placeholder="Search products & services…" maxlength="120" required>
    <button type="submit" aria-label="Search">${icon('search')}</button>
  </form>`;
}

function heroSlideshow(c) {
  const settings = c.slideshow || {};
  const seconds = Math.min(30, Math.max(3, Number(settings.interval) || 6));
  const slides = [
    { id: 'logo', label: c.brand.name, markup: safeUrl(settings.logoImage) ? `<img class="hero-circle-logo" src="${e(safeUrl(settings.logoImage))}" alt="${e(c.brand.name)}">` : logo(c), heading: c.hero.heading, text: c.hero.subheading },
    ...['cctv', 'internet', 'solar'].map((id) => {
      const src = safeUrl(settings[`${id}Image`]) || SERVICE_EXPLAINERS[id].image;
      const label = settings[`${id}Caption`] || (id === 'cctv' ? 'CCTV installation & remote access' : id === 'internet' ? 'Internet connections' : 'Solar power & battery backup');
      const service = c.services.find((s) => s.id === id);
      return { id, label, src, backdrop: SERVICE_IMAGES[id], heading: service?.title || label, text: service?.summary || label, markup: `<img src="${e(src)}" alt="${e(SERVICE_EXPLAINERS[id].alt)}" loading="eager">` };
    }),
  ];
  return `<div class="hero-slideshow" data-slider data-slider-autoplay="${settings.autoplay !== false}" data-slider-interval="${seconds}" data-slider-transition="3000" role="region" aria-roledescription="carousel" aria-label="Andnet, CCTV, Internet and Solar" tabindex="0">
    <div class="slider-stage">
      ${slides.map((s, i) => `<div class="hero-slide${i ? '' : ' is-active'}" id="hero-slide-${s.id}" data-slide="${s.id}" role="group" aria-roledescription="slide" aria-label="${i + 1} of 4: ${e(s.label)}" aria-hidden="${i !== 0}"${i ? ' hidden inert' : ''}>
         ${s.backdrop ? `<img class="slide-backdrop" src="${e(s.backdrop)}" alt="" loading="eager" aria-hidden="true">` : ''}
         <div class="slide-content wrap"><div class="slide-copy"><${i ? 'h2' : 'h1'}>${e(s.heading)}</${i ? 'h2' : 'h1'}><div class="lede hero-intro">${paras(s.text)}</div></div>
         <div class="slide-image">${s.markup}</div>
         </div>
          <div class="slide-action"><span>${e(s.label)}</span><a class="btn btn-primary" href="${i ? `#${s.id}` : '#contact'}">${i ? 'Explore ' + e(i === 1 ? 'CCTV' : i === 2 ? 'Internet' : 'Solar') : e(c.hero.primaryCta)} ${icon('arrow-right')}</a>${i ? ` <a class="slide-full-image" href="${e(fullImageUrl(s.src))}" target="_blank" rel="noopener" aria-label="Open ${e(s.label)} at full size">View diagram ${icon('arrow-up-right')}</a>` : ''}</div>
      </div>`).join('')}
    </div>
    <div class="slider-controls" data-slider-controls hidden>
      <div class="slider-dots" role="group" aria-label="Choose slide">${slides.map((s, i) => `<button type="button" data-slide-to="${i}" aria-label="${i + 1}: ${e(s.label)}" aria-controls="hero-slide-${s.id}" aria-current="${i === 0 ? 'true' : 'false'}"><span class="sr">${i + 1}</span></button>`).join('')}</div>
      <button type="button" class="slider-pause" data-slide-pause>Pause</button>
    </div>
    <p class="sr" data-slide-status role="status" aria-live="polite"></p>
    <p class="sr">Use the slide dots, left and right arrow keys, or swipe to change slides. Automatic playback pauses while you hover or use the slideshow with a keyboard.</p>
  </div>`;
}

function categoriesFor(c) {
  const order = ['cctv', 'wireless', 'solar', 'security'];
  return [...(c.productCategories || [])].sort((a, b) => {
    const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length;
    return rank(a.id) - rank(b.id);
  });
}

function coreOfferings(c) {
  return defaultPillars.map((p) => ({ ...p, ...(c.pillars || []).find((saved) => saved.id === p.id) }));
}

function productHighlights(c) {
  const cats = categoriesFor(c);
  return `<section class="catalog product-highlights" id="products"><div class="wrap">
    <h2 class="sr">CCTV, Internet and Solar products</h2>
    <div class="offering-product-grid">${coreOfferings(c).map((p) => {
      const cat = cats.find((item) => item.id === p.category);
      const count = c.products.filter((item) => item.category === p.category).length;
      return `<div class="offering-highlight" id="${e(p.id)}-products">
        <header class="offering-heading"><h2>${e(p.title)}</h2><p>${e(p.promise)}</p></header>
        <a class="category-offer" href="/products#${e(p.category)}" aria-label="Explore ${e(p.title)}: ${count} ${count === 1 ? 'product' : 'products'}">
          <img src="${e(CATEGORY_IMAGES[p.category] || CATEGORY_IMAGES.cctv)}" alt="${e(cat?.name || p.title)} equipment examples" loading="eager">
          <span class="category-offer-top"><span class="category-offer-icon" aria-hidden="true">${icon(p.icon)}</span><span class="category-offer-count">${count} ${count === 1 ? 'product' : 'products'}</span></span>
          <span class="category-offer-copy"><span><strong>${e(cat?.name || p.title)}</strong><span>${e(cat?.intro || p.promise)}</span></span><span class="category-offer-arrow" aria-hidden="true">${icon('arrow-up-right')}</span></span>
        </a>
      </div>`;
    }).join('')}</div>
    <p class="center more"><a class="btn btn-ghost" href="/products">See all ${c.products.length} products</a></p>
  </div></section>`;
}

function serviceCards(service) {
  if (!Array.isArray(service.items) || !service.items.length) return '';
  return `<div class="service-item-grid">${service.items.map((item, i) => `<article class="service-item-card" id="service-${e(service.id)}-${i}">
    ${safeUrl(item.image) ? `<img class="supplied-service-icon" src="${e(safeUrl(item.image))}${/^\/images\/service-icons\/[a-z-]+\.webp$/.test(item.image) ? '?v=2' : ''}" alt="" loading="lazy">` : `<span class="detail-icon" aria-hidden="true">${icon(item.icon || 'check')}</span>`}
    <h3>${e(item.title)}</h3>${paras(item.description)}
  </article>`).join('')}</div>`;
}

function solutionDetails(c) {
  const groups = c.solutions || require('../data/dec6-content').solutions;
  return `<section class="solution-details" id="solutions"><div class="wrap">
    <div class="section-head"><h2>Solutions</h2></div>
    <nav class="detail-nav" aria-label="Solution categories">${groups.map((p) => `<a href="#pillar-${e(p.id)}">${e(p.title)}</a>`).join('')}</nav>
    ${groups.map((p) => `<section class="solution-group" id="pillar-${e(p.id)}">
      <header class="detail-group-heading"><h3>${e(p.title)}</h3><p>${e(p.promise)}</p></header>
      <div class="solution-detail-grid">${(p.items || []).map((item, i) => `<article class="solution-detail-card" id="solution-${e(p.id)}-${i}">
        <span class="detail-icon" aria-hidden="true">${icon(item.icon || 'check')}</span>
        <h4>${e(item.title)}</h4>${paras(item.description)}
      </article>`).join('')}</div>
      ${p.note ? `<p class="detail-note">${e(p.note)}</p>` : ''}
      <a class="btn btn-primary" href="/?topic=${encodeURIComponent(p.title)}#contact">Plan my ${e(p.title)} system ${icon('arrow-right')}</a>
    </section>`).join('')}
  </div></section>`;
}

function heroDiagram(c) {
  const labels = (c.hero.nodes || []).filter(Boolean).slice(0, 6);
  const pos = [[118, 112], [442, 100], [486, 292], [418, 452], [140, 456], [72, 290]];
  const cx = 280, cy = 276;
  const lines = labels.map((_, i) => `<path class="link" d="M${cx} ${cy} L${pos[i][0]} ${pos[i][1]}" style="--d:${i * 0.35}s"/>`).join('');
  const nodes = labels.map((l, i) => {
    const [x, y] = pos[i];
    const w = Math.min(150, Math.max(100, 56 + l.length * 10.5));
    return `<g class="node" transform="translate(${x - w / 2} ${y - 24})" style="--d:${0.4 + i * 0.12}s">
      <rect width="${w}" height="48" rx="24"/>
      <g transform="translate(15 12)" class="node-ico">${icon(nodeIcon(l), 'icon').replace('<svg', '<svg width="24" height="24"')}</g>
      <text x="48" y="30">${e(l)}</text></g>`;
  }).join('');
  return `<svg class="signal" viewBox="0 0 560 540" role="img" aria-label="${e(c.brand.name)} connects ${e(labels.join(', '))}">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="var(--signal)" stop-opacity=".55"/><stop offset="1" stop-color="var(--signal)" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="250" class="ring-static"/>
    <circle cx="${cx}" cy="${cy}" r="170" class="ring-static"/>
    <circle cx="${cx}" cy="${cy}" r="90" class="ring-static"/>
    <g class="pulses"><circle cx="${cx}" cy="${cy}" r="60" class="pulse"/><circle cx="${cx}" cy="${cy}" r="60" class="pulse p2"/><circle cx="${cx}" cy="${cy}" r="60" class="pulse p3"/></g>
    <circle cx="${cx}" cy="${cy}" r="120" fill="url(#glow)"/>
    ${lines}
    <g class="tower"><circle cx="${cx}" cy="${cy}" r="46"/><g transform="translate(${cx - 18} ${cy - 18})">${icon('radio-tower', 'icon').replace('<svg', '<svg width="36" height="36"')}</g></g>
    ${nodes}
  </svg>`;
}

const CATEGORY_IMAGES = { wireless: '/images/products/client-wifi-routers.webp', cctv: '/images/products/client-hd-cameras.webp', solar: '/images/products/client-solar-panels.webp', security: '/images/access.webp' };
const SERVICE_IMAGES = { internet: '/images/products/client-wifi-routers.webp', cctv: '/images/products/client-hd-cameras.webp', solar: '/images/products/client-solar-panels.webp', marketing: '/images/social-media-platforms.webp' };

const SERVICE_EXPLAINERS = {
  internet: {
    image: '/images/internet-connections-diagram.webp',
    alt: 'Client-supplied diagram showing internet connections to a router and wired or wireless connections to devices',
    heading: 'Fibre, microwave & broadband connections',
    points: [
      ['Fibre internet', 'We install and configure fibre connections where coverage is available, with optical cabling bringing the connection to your premises.'],
      ['Microwave links', 'Point-to-point wireless links connect suitable sites using aligned antennas. We assess line of sight and signal before installation.'],
      ['Broadband & Wi-Fi', 'We set up available broadband connections, routers, wired Ethernet and Wi-Fi so your phones, computers and other devices can connect.'],
    ],
    note: 'Connection type and speeds depend on provider coverage and the site survey. Diagram is illustrative; fibre uses optical cabling, while wireless links use suitable receivers.',
  },
  cctv: {
    image: '/images/cctv-remote-access-diagram.webp',
    alt: 'Client-supplied CCTV installation diagram showing cameras, PoE switch, recorder, router and mobile or desktop viewing',
    heading: 'See your cameras, even when you’re away',
    points: [
      ['Installed as one system', 'We connect compatible cameras, recording equipment and network hardware, then test recording and playback.'],
      ['Mobile viewing', 'View live video and recordings through a compatible mobile app, with access configured for authorised users.'],
      ['Desktop & remote access', 'We set up supported desktop software or browser access. Remote viewing needs a working internet connection and compatible equipment.'],
    ],
    note: 'Illustrative setup. Equipment, apps and remote-access features vary with the system selected.',
  },
  solar: {
    image: '/images/solar-system-diagram.webp',
    alt: 'Client-supplied solar system diagram showing panels feeding an inverter, household loads and battery storage',
    heading: 'Solar by day. Battery power when the sun goes down.',
    points: [
      ['When sunshine is sufficient', 'We install suitable hybrid / pass-through inverter systems configured to supply connected loads directly from solar, without drawing on the batteries when solar output covers demand.'],
      ['Store the extra energy', 'Available surplus solar energy can charge the batteries, subject to the inverter settings and battery capacity.'],
      ['When solar output falls', 'At night or when sunlight is insufficient, the system can use stored battery energy to power connected loads, within its configured operating limits.'],
    ],
    note: 'We size the panels, inverter and batteries for your loads. Battery runtime depends on usage and available charge. Diagram percentages and appliances are illustrative, not guaranteed capacity or output.',
  },
};

function serviceExplanation(id) {
  const detail = SERVICE_EXPLAINERS[id];
  if (!detail) return '';
  return `<div class="service-explanation">
    <h3>${e(detail.heading)}</h3>
    <dl>${detail.points.map(([title, text]) => `<div><dt>${e(title)}</dt><dd>${e(text)}</dd></div>`).join('')}</dl>
    <p class="diagram-note">${e(detail.note)}</p>
  </div>`;
}

function serviceVisual(s) {
  const src = safeUrl(s.image) || SERVICE_IMAGES[s.id] || '/images/internet.webp';
  const supplied = src.startsWith('/images/products/client-') || src === '/images/social-media-platforms.webp';
  const alt = src === '/images/social-media-platforms.webp' ? 'Client-supplied chart of social media platforms for online marketing' : `${s.title}${supplied ? ' supplied equipment photo' : ' illustration'}`;
  return `<div class="service-photo${supplied ? ' service-photo-client' : ''}"><img src="${e(src)}" alt="${e(alt)}" loading="lazy"></div><span class="service-photo-badge">${icon(s.icon || 'check')} ${e(s.title)}</span>`;
}
const PRODUCT_IMAGES = {
  'wireless-routers': '/images/products/wireless-router.webp',
  'range-extenders': '/images/products/range-extenders.webp',
  'access-points': '/images/products/wireless-ap.webp',
  'wireless-adapters': '/images/products/wireless-adapters.webp',
  'wireless-bridges': '/images/products/wireless-bridge.webp',
  'wifi-devices': '/images/products/wifi-devices.webp',
  'wireless-cameras-net': '/images/products/wireless-cameras-net.webp',
  'dome-cameras': '/images/products/cctv-dome.webp',
  'bullet-cameras': '/images/products/cctv-bullet.webp',
  'ptz-cameras': '/images/products/ptz-cameras.webp',
  'box-cameras': '/images/products/box-cameras.webp',
  '360-cameras': '/images/products/360-cameras.webp',
  'wireless-cameras': '/images/products/wireless-cameras.webp',
  'ip-cameras': '/images/products/cctv-ip.webp',
  'thermal-cameras': '/images/products/thermal-cameras.webp',
  'anpr-cameras': '/images/products/anpr-cameras.webp',
  'covert-cameras': '/images/products/covert-cameras.webp',
  surveillance: '/images/products/surveillance.webp',
  'access-control': '/images/products/security-access.webp',
  'intrusion-detection': '/images/products/intrusion-detection.webp',
  'perimeter-security': '/images/products/perimeter-security.webp',
  locks: '/images/products/locks.webp',
  'security-lighting': '/images/products/security-lighting.webp',
  safes: '/images/products/safes.webp',
  'vehicle-security': '/images/products/vehicle-security.webp',
  'visitor-management': '/images/products/visitor-management.webp',
  'emergency-comms': '/images/products/emergency-comms.webp',
};
function productCard(c, p, cats) {
   const cat = cats.find((x) => x.id === p.category);
   const rawImg = safeUrl(p.image) || PRODUCT_IMAGES[p.id] || CATEGORY_IMAGES[p.category] || '/images/wireless.webp';
   const img = rawImg.startsWith('/images/') ? `${rawImg}${rawImg.includes('?') ? '&' : '?'}v=7` : rawImg;
   const wa = waLink(c, `Hello ${c.brand.name}, I'm interested in: ${p.name}. Please share the price and availability.`);
     return `<article class="product product-offer${p.reference ? ' product-reference' : ''}" id="product-${e(p.id)}" data-reveal data-cat="${e(p.category)}" data-name="${e((p.name + ' ' + p.description + ' ' + (cat ? cat.name : '')).toLowerCase())}">
      <div class="product-media"><img src="${e(img)}" alt="${e(p.name)}" loading="lazy"></div>
    <div class="product-heading">
      ${cat ? `<p class="product-cat">${e(cat.name)}</p>` : ''}
      <h3>${e(p.name)}</h3>
    </div>
    <div class="product-offer-space" aria-hidden="true"></div>
    <div class="product-offer-details">
         <p class="product-desc">${e(p.description)}</p>
         ${p.features?.length ? `<ul class="product-features">${p.features.map((feature) => `<li>${e(feature)}</li>`).join('')}</ul>` : ''}
         ${p.featureNote ? `<p class="product-feature-note">${e(p.featureNote)}</p>` : ''}
       ${p.reference ? `<p class="model-note">Reference model · ${p.availability === 'in-stock' ? 'availability confirmed by Andnet' : p.availability === 'out-of-stock' ? 'currently unavailable' : 'stock &amp; pricing on request'}.${safeUrl(p.source) ? ` <a href="${e(safeUrl(p.source))}" target="_blank" rel="noopener">Manufacturer details</a>` : ''}</p>` : p.availability === 'out-of-stock' ? '<p class="model-note">Currently unavailable — ask about alternatives.</p>' : p.availability === 'in-stock' ? '<p class="model-note">Availability confirmed by Andnet.</p>' : ''}
      <p class="product-photo-note">${p.clientPhoto ? 'Product range · supplied photo' : p.reference ? 'Manufacturer product image' : 'Illustrative image'}</p>
    <div class="product-foot">
      <div class="product-price"><span class="price-label">${p.price ? 'Price' : 'Ask for a quotation'}</span><span class="price">${p.price ? e(p.price) : 'Price on request'}</span></div>
      <a class="product-arrow" href="/?product=${encodeURIComponent(p.name)}#contact" aria-label="Send an enquiry about ${e(p.name)}">${icon('arrow-right')}</a>
    </div>
      <div class="product-actions">
        ${wa ? `<a class="btn btn-sm btn-wa" href="${e(wa)}" target="_blank" rel="noopener" aria-label="Ask about ${e(p.name)} on WhatsApp">${icon('message-circle')}WhatsApp</a>` : ''}
      </div>
    </div>
  </article>`;
}

function filters(cats, products, withSearch) {
  const count = (id) => products.filter((p) => p.category === id).length;
  return `<div class="filters" data-filters>
    <div class="chips" role="group" aria-label="Filter products by category">
      <button type="button" class="chip" aria-pressed="true" data-cat="all">All <span>${products.length}</span></button>
      ${cats.map((k) => `<button type="button" class="chip" aria-pressed="false" data-cat="${e(k.id)}">${icon(k.icon || 'package')}${e(k.name)} <span>${count(k.id)}</span></button>`).join('')}
    </div>
    ${withSearch ? `<label class="search">${icon('search')}<span class="sr">Search products</span><input type="search" placeholder="Search products" data-search></label>` : ''}
  </div>`;
}

function contactForm(c) {
  const topics = ['Internet installation', 'CCTV cameras', 'Solar installation', 'Security systems', 'Buying equipment', 'Website or social media', 'Something else'];
  return `<form class="contact-form" method="post" action="/api/contact" data-contact novalidate>
    <h3>Send us a message</h3>
    <p class="form-note">We reply during working hours, usually the same day.</p>
    <div class="field-row">
      <label class="field"><span>Your name</span><input name="name" autocomplete="name" required maxlength="120"></label>
      <label class="field"><span>Phone number</span><input name="phone" type="tel" autocomplete="tel" maxlength="40" placeholder="07…"></label>
    </div>
    <label class="field"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email" maxlength="160"></label>
    <label class="field"><span>What do you need?</span>
      <select name="topic">${topics.map((t) => `<option>${e(t)}</option>`).join('')}</select></label>
    <label class="field"><span>Tell us about your building or project</span><textarea name="body" rows="5" required maxlength="4000"></textarea></label>
    <label class="hp" aria-hidden="true">Company<input name="company" tabindex="-1" autocomplete="off"></label>
    <button class="btn btn-primary btn-block" type="submit">Send message</button>
    <p class="form-status" role="status" aria-live="polite"></p>
  </form>`;
}

function footer(c) {
  const s = c.social || {};
  const socials = [['facebook', 'facebook'], ['instagram', 'instagram'], ['x', 'twitter'], ['linkedin', 'linkedin'], ['youtube', 'youtube'], ['tiktok', 'music-2']]
    .filter(([k]) => safeUrl(s[k]))
    .map(([k, ic]) => `<a href="${e(safeUrl(s[k]))}" target="_blank" rel="noopener" aria-label="${k}">${icon(ic)}</a>`).join('');
  const mapQuery = c.contact.mapQuery;
  const mapSrc = mapQuery ? `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed` : '';
  const mapLink = mapQuery ? `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}` : '';
  return `<footer class="site-footer">
  ${mapSrc ? `<div class="footer-map">
    <div class="wrap footer-map-inner">
      <div class="footer-map-frame"><iframe title="Map to ${e(c.brand.name)}" src="${e(mapSrc)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
      <div class="footer-map-copy">
        <h4>Find us</h4>
        <p>${e(c.contact.address)}<br>${e(c.contact.city)}</p>
        ${mapLink ? `<a href="${e(mapLink)}" target="_blank" rel="noopener">Open in Maps ${icon('arrow-up-right')}</a>` : ''}
      </div>
    </div>
  </div>` : ''}
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <a class="brand brand-light" href="/">${logo(c, 'light')}</a>
      <p>${e(c.brand.tagline)}</p>
      ${socials ? `<div class="socials">${socials}</div>` : ''}
    </div>
    <div>
      <h4>Services</h4>
      <ul>${c.services.map((sv) => `<li><a href="/#${e(sv.id)}">${e(sv.title)}</a></li>`).join('')}<li><a href="/products">All products</a></li></ul>
    </div>
    <div>
      <h4>Call or email</h4>
      <ul class="plain">
        ${(c.contact.phones || []).map((p) => `<li><a href="${telHref(p)}">${e(p)}</a></li>`).join('')}
        ${c.contact.email ? `<li><a href="mailto:${e(c.contact.email)}">${e(c.contact.email)}</a></li>` : ''}
      </ul>
    </div>
  </div>
  <div class="wrap footer-base"><span>© ${new Date().getFullYear()} ${e(c.brand.name)}. All rights reserved.</span></div>
</footer>`;
}

function layout(c, { page, title, description, body }) {
  const og = safeUrl(c.seo.ogImage) || safeUrl(c.brand.logo);
  const wa = waLink(c, `Hello ${c.brand.name}, I'd like to ask about your services.`);
  const ld = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.brand.name, description: c.seo.description,
    telephone: c.contact.phones?.[0], email: c.contact.email,
    address: { '@type': 'PostalAddress', streetAddress: c.contact.address, addressLocality: 'Fort Portal', addressCountry: 'UG' },
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
 <meta name="theme-color" content="#fff9ee">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="website">
${og ? `<meta property="og:image" content="${e(og)}">` : ''}
 <link rel="icon" href="/images/andnet-icon.png?v=16" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Karla:wght@400;500;600;700&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css?v=15">
 <link rel="stylesheet" href="/css/cis.css?v=21">
 <link rel="stylesheet" href="/css/carousel.css?v=17">
 <link rel="stylesheet" href="/css/offers.css?v=18">
 <link rel="stylesheet" href="/css/picture-first.css?v=22">
 <link rel="stylesheet" href="/css/category-first.css?v=23">
 <link rel="stylesheet" href="/css/service-details.css?v=24">
 <link rel="stylesheet" href="/css/dec7.css?v=27">
 <script src="/js/image-fallback.js?v=27"></script>
<style>${themeVars(c)}</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body class="page-${page}">
${header(c, page)}
<main id="main">${body}</main>
${footer(c)}
${wa ? `<a class="wa-float" href="${e(wa)}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${icon('message-circle')}</a>` : ''}
 <script src="/js/carousel.js?v=22" defer></script>
 <script src="/js/site.js?v=22" defer></script>
</body>
</html>`;
}

function home(c) {
  const wa = waLink(c, `Hello ${c.brand.name}, I'd like to book a free site survey.`);
  const tests = (c.testimonials || []).filter((t) => t.quote);
  const nl = c.newsletter || {};
  const order = ['cctv', 'internet', 'solar', 'marketing'];
  const orderedServices = [...c.services].sort((a, b) => {
    const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length;
    return rank(a.id) - rank(b.id);
  });

  const body = `
 <section class="hero" id="top">
    <div class="hero-grid">
      ${heroSlideshow(c)}
   </div>
  </section>

  <nav class="section-nav" aria-label="Products, Services and Solutions"><div class="wrap">
    <a href="#products">Products</a><a href="#services">Services</a><a href="#solutions">Solutions</a>
  </div></nav>

  ${productHighlights(c)}

 <div id="services">
 <div class="wrap services-section-heading"><h2>Services</h2>
   <nav class="detail-nav" aria-label="Service categories">${coreOfferings(c).map((p) => `<a href="#${e(p.id)}">${e(p.title)}</a>`).join('')}</nav>
 </div>
 ${orderedServices.map((s, i) => `
  <section class="service ${i % 2 ? 'service-alt' : ''}${s.id === 'solar' ? ' service-solar' : ''}${['cctv', 'internet', 'solar'].includes(s.id) ? ' service-text-only service-with-items' : ''}" id="${e(s.id)}"${order.slice(0, 3).includes(s.id) ? ` data-offering-section="${e(s.id)}"` : ''}>
   <div class="wrap service-grid">
     <div class="service-head" data-reveal>
       <span class="eyebrow">0${i + 1} / WHAT WE DO</span>
       <h2>${e(s.title)}</h2>
        <div class="service-summary">${paras(s.summary)}</div>
       <a class="btn btn-primary" href="/?topic=${encodeURIComponent(s.title)}#contact">${s.id === 'marketing' ? 'Talk to us about your website' : 'Book a free site survey'}</a>
     </div>
       ${serviceCards(s)}
       ${!['cctv', 'internet', 'solar'].includes(s.id) ? `<div class="service-showcase" data-reveal>
         ${serviceVisual(s)}
      </div>` : ''}
  </div>
</section>`).join('')}
 </div>

   ${solutionDetails(c)}

${tests.length ? `<section class="testimonials"><div class="wrap">
  <div class="section-head"><h2>What our customers say</h2></div>
  <div class="quote-grid">${tests.map((t) => `<figure class="quote"><blockquote>${e(t.quote)}</blockquote><figcaption><strong>${e(t.name)}</strong>${t.role ? `<span>${e(t.role)}</span>` : ''}</figcaption></figure>`).join('')}</div>
</div></section>` : ''}

<section class="contact" id="contact">
  <div class="wrap contact-grid">
    <div class="contact-info">
      <p class="eyebrow">Contact us</p>
      <h2>${e(c.cta.heading)}</h2>
      <p class="lede">${e(c.cta.text)}</p>
      <ul class="contact-list">
        ${(c.contact.phones || []).length ? `<li>${icon('phone')}<div><span>Call</span>${c.contact.phones.map((p) => `<a href="${telHref(p)}">${e(p)}</a>`).join('<br>')}</div></li>` : ''}
        ${wa ? `<li>${icon('message-circle')}<div><span>WhatsApp</span><a href="${e(wa)}" target="_blank" rel="noopener">Start a chat</a></div></li>` : ''}
        ${c.contact.email ? `<li>${icon('mail')}<div><span>Email</span><a href="mailto:${e(c.contact.email)}">${e(c.contact.email)}</a></div></li>` : ''}
        ${c.contact.hours ? `<li>${icon('clock')}<div><span>Open</span>${e(c.contact.hours)}</div></li>` : ''}
      </ul>
    </div>
    <div class="contact-side">
      ${contactForm(c)}
      ${nl.enabled ? `<div class="newsletter">
        <h4>${e(nl.heading)}</h4><p>${e(nl.text)}</p>
        <form data-subscribe class="subscribe"><label class="sr" for="nl-email">Email address</label>
          <input id="nl-email" name="email" type="email" placeholder="Your email" required>
          <button class="btn btn-light btn-sm" type="submit">Sign up</button></form>
        <p class="form-status" role="status" aria-live="polite"></p>
      </div>` : ''}
    </div>
  </div>
</section>`;

  return layout(c, { page: 'home', title: c.seo.title, description: c.seo.description, body });
}

function products(c) {
  const cats = categoriesFor(c);
  const body = `
 <section class="page-hero">
   <div class="wrap page-hero-inner">
     <div><p class="eyebrow">Explore the possibilities</p>
     <h1>Products</h1>
      <p class="lede">CCTV, internet and solar product ranges from ${e(c.brand.name)}. Supplied photos show examples; confirm the exact model, current availability and price before ordering.</p>
      </div><img src="/images/products/client-hd-cameras.webp" alt="Example CCTV equipment" fetchpriority="high">
   </div>
 </section>
<section class="catalog catalog-page">
  <div class="wrap">
    ${filters(cats, c.products, true)}
    ${cats.map((k) => {
      const list = c.products.filter((p) => p.category === k.id);
      if (!list.length) return '';
      return `<div class="cat-block" id="${e(k.id)}" data-block="${e(k.id)}">
        <div class="cat-block-head">${icon(k.icon || 'package', 'icon cat-icon')}<div><h2>${e(k.name)}</h2><p>${e(k.intro)}</p></div></div>
        <div class="product-grid">${list.map((p) => productCard(c, p, cats)).join('')}</div></div>`;
    }).join('')}
    ${(() => {
      const orphan = c.products.filter((p) => !cats.find((k) => k.id === p.category));
      return orphan.length ? `<div class="cat-block" data-block="other"><div class="cat-block-head"><div><h2>Other products</h2></div></div><div class="product-grid">${orphan.map((p) => productCard(c, p, cats)).join('')}</div></div>` : '';
    })()}
    <p class="empty" hidden data-empty>No products match your search. Try another word, or <a href="/#contact">ask us directly</a>.</p>
  </div>
</section>
<section class="band">
  <div class="wrap band-inner">
    <div><h2>Need help choosing?</h2><p>Book a free site survey and we'll recommend equipment that fits your building and budget.</p></div>
    <a class="btn btn-light" href="/#contact">${e(c.cta.button)}</a>
  </div>
</section>`;
  return layout(c, { page: 'products', title: `Products | ${c.brand.name}`, description: `Wireless routers, access points, CCTV cameras, access control and security systems from ${c.brand.name}, Fort Portal.`, body });
}

function notFound(c) {
  return layout(c, { page: 'notfound', title: `Page not found | ${c.brand.name}`, description: c.seo.description, body: `
<section class="page-hero"><div class="wrap"><h1>Page not found</h1><p class="lede">This page doesn't exist. Go back to the <a href="/">home page</a> or <a href="/products">browse products</a>.</p></div></section>` });
}

function searchResults(c, input) {
  const query = String(typeof input === 'string' ? input : '').trim().slice(0, 120);
  const normalize = (text) => String(text).toLowerCase().normalize('NFKD')
    .replace(/[‑–—-]/g, ' ').replace(/\bfiber\b/g, 'fibre').replace(/\bwi\s*fi\b/g, 'wifi');
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const entries = [
    ...c.products.map((p) => ({ title: p.name, text: [p.description, ...(p.features || []), p.featureNote || ''].join(' '), kind: 'Product', href: `/products#product-${encodeURIComponent(p.id)}` })),
    ...c.services.map((s) => ({
      title: s.title, text: [s.summary, ...(s.steps || []), ...(s.items || []).flatMap((item) => [item.title, item.description])].join(' '),
      kind: 'Service', href: `/#${encodeURIComponent(s.id)}`,
    })),
    ...c.services.flatMap((s) => (s.items || []).map((item, i) => ({
      title: `${s.title}: ${item.title}`, text: item.description, kind: 'Service', href: `/#service-${encodeURIComponent(s.id)}-${i}`,
    }))),
    ...(c.solutions || []).flatMap((p) => (p.items || []).map((item, i) => ({
      title: `${p.title}: ${item.title}`, text: `${item.description} ${p.note || ''}`, kind: 'Solution', href: `/#solution-${encodeURIComponent(p.id)}-${i}`,
    }))),
    ...(c.pillars || defaultPillars).flatMap((p) => ['products', 'services', 'solutions'].flatMap((type) => p[type].map((item) => ({
      title: `${p.title}: ${item}`, text: `${item} — ${p.promise}. Ask us about the suitable equipment, installation and availability.`,
      kind: type === 'products' ? 'Product range' : type === 'services' ? 'Service' : 'Solution',
      href: type === 'products' ? `/products#${encodeURIComponent(p.category)}` : type === 'services' ? `/#${encodeURIComponent(p.id)}` : `/#pillar-${encodeURIComponent(p.id)}`,
    })))),
  ];
  const matches = terms.length ? entries.filter((item) => {
    const text = normalize(`${item.title} ${item.text}`);
    return terms.every((term) => text.includes(term));
  }) : [];
  const body = `<section class="page-hero"><div class="wrap"><p class="eyebrow">Products · Services · Solutions</p><h1>Search</h1><p class="lede">${query ? `Results for “${e(query)}”` : 'Use the search bar above to find cameras, routers, solar equipment or installation services.'}</p></div></section>
    <section class="search-results"><div class="wrap">
      <p role="status">${query ? `${matches.length} result${matches.length === 1 ? '' : 's'} found.` : 'Try “solar batteries”, “fibre”, “CCTV” or “Wi-Fi”.'}</p>
      ${query && !matches.length ? `<p>No matches. Try a different word, or <a href="/#contact">contact us for help</a>.</p>` : ''}
      <div class="search-result-grid">${matches.map((item) => `<article class="search-result"><p class="eyebrow">${item.kind}</p><h2><a href="${e(item.href)}">${e(item.title)}</a></h2><p>${e(item.text.slice(0, 240))}${item.text.length > 240 ? '…' : ''}</p></article>`).join('')}</div>
    </div></section>`;
  // Populate the single global form while preserving escaped user input.
  const html = layout(c, { page: 'search', title: `Search | ${c.brand.name}`, description: 'Search Andnet products, services and solutions.', body });
  return html.replace('name="q" value=""', () => `name="q" value="${e(query)}"`);
}

function gallery(c) {
  const items = (c.gallery || []).filter((item) => safeUrl(item.image));
  const groups = [['cctv', 'CCTV'], ['wireless', 'Internet'], ['solar', 'Solar']];
  const body = `<section class="page-hero"><div class="wrap"><h1>Gallery</h1><p class="lede">Explore our CCTV, Internet and Solar pictures.</p><p>These supplied photographs show product examples, not completed installation projects or a guarantee of stock.</p></div></section>
    <section class="gallery-section"><div class="wrap">
    <nav class="detail-nav" aria-label="Gallery categories">${groups.map(([id, title]) => `<a href="#gallery-${id}">${title}</a>`).join('')}</nav>
    ${groups.map(([id, title]) => `<section id="gallery-${id}"><h2>${title}</h2><div class="gallery-grid">${items.filter((item) => item.category === id).map((item) => `<figure class="gallery-card"><a href="${e(fullImageUrl(item.image))}" target="_blank" rel="noopener" aria-label="Open ${e(item.title)} at full size"><img src="${e(safeUrl(item.image))}" alt="${e(item.title)}" loading="lazy"></a><figcaption><h3>${e(item.title)}</h3>${paras(item.caption)}</figcaption></figure>`).join('')}</div></section>`).join('')}
    ${!items.length ? '<p>More photographs will be added soon.</p>' : ''}
    </div></section>`;
  return layout(c, { page: 'gallery', title: `Gallery | ${c.brand.name}`, description: 'Client-supplied CCTV, Internet and Solar photographs from Andnet Solutions.', body });
}

module.exports = { home, products, gallery, notFound, searchResults, e };
