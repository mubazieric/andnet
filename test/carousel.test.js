const test = require('node:test');
const assert = require('node:assert/strict');
const { createCarousel } = require('../public/js/carousel');
const { seed, updatedContent } = require('../lib/store');
const render = require('../lib/render');

class Element {
  constructor() {
    this.events = new Map();
    this.attrs = {};
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      toggle: (name, yes) => yes ? this.classes.add(name) : this.classes.delete(name),
    };
  }
  addEventListener(type, fn) {
    if (!this.events.has(type)) this.events.set(type, new Set());
    this.events.get(type).add(fn);
  }
  removeEventListener(type, fn) { this.events.get(type)?.delete(fn); }
  emit(type, event = {}) { this.events.get(type)?.forEach((fn) => fn({ target: this, ...event })); }
  setAttribute(key, value) { this.attrs[key] = value; }
  getAttribute(key) { return this.attrs[key]; }
}

function fixture({ reduced = false, autoplay = true, interval = '6' } = {}) {
  const slider = new Element(), doc = new Element(), motion = new Element();
  const stage = new Element(), pause = new Element(), status = new Element(), controls = new Element();
  const slides = Array.from({ length: 4 }, (_, i) => {
    const el = new Element();
    el.dataset = { slide: ['logo', 'cctv', 'internet', 'solar'][i] };
    el.setAttribute('aria-label', `Slide ${i + 1}`);
    return el;
  });
  const dots = slides.map(() => new Element());
  dots.forEach((dot) => { dot.focus = () => { doc.activeElement = dot; }; });
  slider.dataset = { sliderInterval: interval, sliderAutoplay: String(autoplay) };
  const elements = [slider, stage, pause, ...slides, ...dots];
  slider.focus = () => { doc.activeElement = slider; slider.emit('focusin'); };
  slider.contains = (el) => elements.includes(el);
  slider.querySelectorAll = (s) => s === '[data-slide]' ? slides : dots;
  slider.querySelector = (s) => ({
    '.slider-stage': stage, '[data-slide-pause]': pause,
    '[data-slide-status]': status, '[data-slider-controls]': controls,
  })[s];
  motion.matches = reduced;
  doc.hidden = false;
  doc.dispatchEvent = (event) => { doc.emit(event.type, event); return true; };
  const timers = new Map();
  let nextId = 0;
  const env = {
    document: doc, matchMedia: () => motion, queueMicrotask: (fn) => fn(),
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    setTimeout: (fn, ms) => { const id = ++nextId; timers.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => timers.delete(id),
  };
  const carousel = createCarousel(slider, env);
  const tick = () => {
    assert.equal(timers.size, 1);
    const [id, timer] = [...timers][0];
    timers.delete(id); timer.fn();
  };
  return { carousel, slider, doc, motion, stage, pause, status, controls, slides, dots, timers, tick };
}

test('whole-slide autoplay uses 6 seconds, loops, and layers outgoing slides inertly for crossfade', () => {
  const f = fixture();
  assert.equal([...f.timers.values()][0].ms, 6000);
  assert.equal(f.carousel.current, 0);
  f.tick();
  assert.equal(f.carousel.current, 1);
  assert.equal(f.slides[0].hidden, false);
  assert.equal(f.slides[0].inert, true);
  assert.equal(f.slides[0].attrs['aria-hidden'], 'true');
  assert.ok(!f.slides[0].classes.has('is-active'));
  assert.ok(f.slides[1].classes.has('is-active'));
  assert.equal(f.slides[1].inert, false);
  assert.equal(f.status.textContent, undefined); // Autoplay does not spam screen readers.
  f.tick(); f.tick(); f.tick();
  assert.equal(f.carousel.current, 0);
  f.carousel.destroy();
  assert.equal(f.timers.size, 0);
});

test('dots reset autoplay rather than permanently pausing; explicit pause remains sticky', () => {
  const f = fixture();
  f.dots[2].emit('click');
  assert.equal(f.carousel.current, 2);
  assert.equal(f.status.textContent, 'Slide 3');
  assert.equal(f.timers.size, 1);
  f.pause.emit('click');
  assert.equal(f.timers.size, 0);
  f.dots[0].emit('click');
  assert.equal(f.timers.size, 0);
  f.pause.emit('click');
  assert.equal(f.timers.size, 1);
});

test('mouse hover, keyboard focus and background tabs suspend and resume without duplicate timers', () => {
  const f = fixture();
  f.slider.emit('pointerenter', { pointerType: 'mouse' });
  assert.equal(f.timers.size, 0);
  f.slider.emit('pointerleave');
  assert.equal(f.timers.size, 1);
  f.doc.activeElement = f.dots[0];
  f.slider.emit('focusin');
  assert.equal(f.timers.size, 0);
  f.doc.activeElement = null;
  f.slider.emit('focusout');
  assert.equal(f.timers.size, 1);
  f.doc.hidden = true; f.doc.emit('visibilitychange');
  assert.equal(f.timers.size, 0);
  f.doc.hidden = false; f.doc.emit('visibilitychange');
  assert.equal(f.timers.size, 1);
  f.slider.emit('pointerenter', { pointerType: 'touch' });
  assert.equal(f.timers.size, 1);
});

test('reduced motion and disabled autoplay start paused, with manual navigation available', () => {
  for (const options of [{ reduced: true }, { autoplay: false }]) {
    const f = fixture(options);
    assert.equal(f.timers.size, 0);
    f.dots[3].emit('click');
    assert.equal(f.carousel.current, 3);
    assert.equal(f.timers.size, 0);
  }
  const f = fixture();
  f.motion.matches = true; f.motion.emit('change');
  assert.equal(f.timers.size, 0);
  f.motion.matches = false; f.motion.emit('change');
  assert.equal(f.timers.size, 0);
});

test('keyboard supports wraparound, Home/End, and roves focus without hijacking modified keys', () => {
  const f = fixture();
  const key = (key, extra = {}) => f.slider.emit('keydown', { key, preventDefault() {}, ...extra });
  key('ArrowLeft'); assert.equal(f.carousel.current, 3);
  key('Home'); assert.equal(f.carousel.current, 0);
  key('End'); assert.equal(f.carousel.current, 3);
  f.doc.activeElement = f.dots[3];
  key('ArrowRight'); assert.equal(f.carousel.current, 0);
  assert.equal(f.doc.activeElement, f.dots[0]);
  key('ArrowRight', { ctrlKey: true }); assert.equal(f.carousel.current, 0);
  f.doc.activeElement = f.slides[0];
  key('ArrowRight');
  assert.equal(f.doc.activeElement, f.slider);
  assert.equal(f.timers.size, 0);
});

test('horizontal swipes advance both ways; vertical scroll, short drags and cancellations do not', () => {
  const f = fixture();
  const swipe = (dx, dy) => {
    f.stage.emit('pointerdown', { pointerType: 'touch', pointerId: 1, clientX: 150, clientY: 200 });
    f.stage.emit('pointerup', { pointerId: 1, clientX: 150 + dx, clientY: 200 + dy });
  };
  swipe(-100, 5); assert.equal(f.carousel.current, 1);
  swipe(100, 5); assert.equal(f.carousel.current, 0);
  swipe(80, 180); assert.equal(f.carousel.current, 0);
  swipe(20, 2); assert.equal(f.carousel.current, 0);
  f.stage.emit('pointerdown', { pointerType: 'touch', pointerId: 1, clientX: 150, clientY: 200 });
  f.stage.emit('pointercancel');
  f.stage.emit('pointerup', { pointerId: 1, clientX: 0, clientY: 200 });
  assert.equal(f.carousel.current, 0);
});

test('MTN timing migration runs once and preserves custom timings and autoplay', () => {
  const old = structuredClone(seed);
  old._threeSecondSlideshowUpdate = true; // Exercise the historical timing migration separately.
  old._sixSecondSlideshowRestore = true;
  old.slideshow.interval = '7';
  old.slideshow.autoplay = false;
  const c = updatedContent(old);
  assert.equal(c.slideshow.interval, '6');
  assert.equal(c.slideshow.autoplay, false);
  c.slideshow.interval = '7';
  assert.equal(updatedContent(c).slideshow.interval, '7');
  old.slideshow.interval = '15';
  assert.equal(updatedContent(old).slideshow.interval, '15');
});

test('server renders full-width artwork, CTA trays, dots and a usable no-JS first slide', () => {
  const html = render.home(updatedContent(null));
  assert.equal((html.match(/class="slide-backdrop"/g) || []).length, 3);
  assert.equal((html.match(/class="slide-action"/g) || []).length, 4);
  assert.ok(html.includes('data-slider-transition="3000"'));
  assert.ok(html.includes('data-slider-interval="6"'));
  assert.ok(html.includes('/js/carousel.js?v=22'));
  assert.ok(html.includes('/css/carousel.css?v=17'));
  assert.ok(!html.includes('class="wrap hero-grid"'));
  assert.equal((html.match(/ hidden inert/g) || []).length, 3);
});

test('requested 3-second interval migrates once without changing playback preferences or later edits', () => {
  const old = updatedContent(null);
  delete old._threeSecondSlideshowUpdate;
  old.slideshow.interval = '6';
  old.slideshow.autoplay = false;
  const next = updatedContent(old);
  assert.equal(next.slideshow.interval, '3');
  assert.equal(next.slideshow.autoplay, false);
  next.slideshow.interval = '10';
  assert.equal(updatedContent(next).slideshow.interval, '10');
});

test('3-second configuration remains supported and missing interval defaults to 6 seconds', () => {
  for (const [interval, expected] of [['3', 3000], ['', 6000]]) {
    const f = fixture({ interval });
    assert.equal([...f.timers.values()][0].ms, expected);
    f.tick();
    assert.equal(f.carousel.current, 1);
    f.carousel.destroy();
  }
});

test('restoring 6 seconds updates saved content once and preserves subsequent admin edits', () => {
  const old = updatedContent(null);
  delete old._sixSecondSlideshowRestore;
  old.slideshow.interval = '3';
  old.slideshow.autoplay = false;
  const next = updatedContent(old);
  assert.equal(next.slideshow.interval, '6');
  assert.equal(next.slideshow.autoplay, false);
  next.slideshow.interval = '10';
  assert.equal(updatedContent(next).slideshow.interval, '10');
});

test('slide changes announce the current offering to the visible navigation', () => {
  const f = fixture(), seen = [];
  f.doc.addEventListener('andnet:slidechange', (event) => seen.push(event.detail.id));
  f.tick(); f.tick(); f.tick(); f.tick();
  assert.deepEqual(seen, ['cctv', 'internet', 'solar', 'logo']);
  f.carousel.destroy();
});
