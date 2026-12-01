/* Home page: rotating role word, word-by-word statement, category focus, parallax 3D objects, intro clip slot */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = () => document.documentElement.lang === 'vi' ? 'vi' : 'en';

  /* ---------- Rotating word after "Senior Graphic Designer for" ---------- */
  const WORDS = {
    en: ['campaigns', 'brands', 'interactive ads', 'events', 'packaging'],
    vi: ['chiến dịch', 'thương hiệu', 'quảng cáo tương tác', 'sự kiện', 'bao bì'],
  };
  const rot = document.getElementById('h-rot');
  let wi = 0;
  const setWord = () => { if (rot) rot.textContent = WORDS[lang()][wi % WORDS.en.length]; };
  setWord();
  if (rot && !reduce) setInterval(() => {
    rot.classList.add('out');
    setTimeout(() => { wi++; setWord(); rot.classList.remove('out'); rot.classList.add('in'); setTimeout(() => rot.classList.remove('in'), 450); }, 320);
  }, 2200);

  /* ---------- Statement: words light up as you scroll through it ---------- */
  const st = document.getElementById('h-statement');
  let words = [];
  function split() {
    if (!st) return;
    const walker = document.createTreeWalker(st, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.textContent.trim()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((p) => {
        if (!p.trim()) { f.append(p); return; }
        const s = document.createElement('span'); s.className = 'sw'; s.textContent = p; f.append(s);
      });
      n.replaceWith(f);
    });
    words = [...st.querySelectorAll('.sw, .ava')];
    paint();
  }
  function paint() {
    if (!st || !words.length) return;
    if (reduce) { words.forEach((w) => w.classList.add('on')); return; }
    const r = st.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.35)));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }

  /* ---------- Category list: row nearest the middle of the screen is in focus ---------- */
  const rows = [...document.querySelectorAll('.hc')];
  const FILES = window.FILES || {};
  rows.forEach((li) => {
    const c = li.querySelector('.hc-count');
    const n = (window.LIB_COUNTS || {})[li.dataset.cat] || (FILES[li.dataset.cat] || []).length;
    if (c && n) c.textContent = String(n).padStart(2, '0');
  });
  // A strip of real pieces per row, rendered twice for a seamless loop; images load the first time the row lights up
  const MOCK = window.MOCKUPS || {};
  const isVid = (p) => /\.(mp4|webm|mov)$/i.test(p);
  const poster = (p) => 'assets/posters/' + p.split('/').pop().replace(/\.[^.]+$/, '') + '.jpg';
  rows.forEach((li) => {
    const files = (FILES[li.dataset.cat] || []).filter((f) => !/gieoque/i.test(f));
    const srcs = [];
    files.forEach((f) => {
      const m = MOCK[f] || MOCK[f.normalize('NFC')];
      const src = isVid(f) ? poster(f) : (m && m[0]) || f;
      if (!srcs.includes(src)) srcs.push(src);
    });
    const pick = srcs.slice(0, 12);
    if (!pick.length) return;
    // Pieces stream out from behind the word: the left half runs left, the right half runs right
    const half = Math.ceil(pick.length / 2);
    const L = pick.slice(0, half), R = pick.length > 1 ? pick.slice(half) : pick;
    const imgs = (list) => list.map((p) => `<img data-src="${encodeURI(p.normalize('NFC'))}" alt="" decoding="async">`).join('');
    const side = (cls, list) => { const set = imgs(list.length < 3 ? list.concat(list, list) : list); return `<span class="hc-side ${cls}"><span class="hc-track">${set}${set}</span></span>`; };
    li.querySelector('a').insertAdjacentHTML('afterbegin', `<span class="hc-run" aria-hidden="true">${side('l', L)}${side('r', R)}</span>`);
  });
  // Leave a hole in the middle of each strip as wide as the word, so pieces never run under the text
  function holes() {
    rows.forEach((li) => {
      const a = li.querySelector('a');
      const parts = [...a.querySelectorAll('.hc-ic, .hc-name, .hc-count')].filter((el) => el.offsetWidth);
      if (!parts.length) return;
      const l = Math.min(...parts.map((el) => el.getBoundingClientRect().left));
      const r = Math.max(...parts.map((el) => el.getBoundingClientRect().right));
      li.style.setProperty('--hole', Math.ceil(r - l + 32) + 'px');
    });
  }
  holes();
  if (document.fonts) document.fonts.ready.then(holes);
  addEventListener('resize', holes);

  /* ---------- Brands: each row rendered twice for a seamless loop ---------- */
  document.querySelectorAll('.bm-row').forEach((ul) => {
    [...ul.children].forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.append(c); });
  });

  const loadRow = (li) => li.querySelectorAll('.hc-track img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
  let hoverRow = null;
  function focusRows() {
    if (!rows.length) return;
    let best = null, bd = Infinity;
    const mid = innerHeight * 0.5;
    rows.forEach((li) => {
      const r = li.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bd) { bd = d; best = li; }
    });
    const on = hoverRow || best;
    rows.forEach((li) => li.classList.toggle('is-on', li === on));
    if (on) loadRow(on);
  }
  rows.forEach((li) => {
    li.addEventListener('mouseenter', () => { hoverRow = li; focusRows(); });
    li.addEventListener('mouseleave', () => { hoverRow = null; focusRows(); });
  });

  /* ---------- Parallax on the floating 3D objects and cards ---------- */
  const floaters = [...document.querySelectorAll('.h-hero [data-depth]')];
  let mx = 0, my = 0, sy = 0, raf = 0;
  function move() {
    raf = 0;
    floaters.forEach((el) => {
      const d = +el.dataset.depth;
      el.style.setProperty('--px', (mx * d).toFixed(1) + 'px');
      el.style.setProperty('--py', (my * d - sy * d * 0.02).toFixed(1) + 'px');
    });
  }
  if (!reduce && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(move);
    }, { passive: true });
  }

  function onScroll() {
    paint(); focusRows();
    sy = Math.min(scrollY, innerHeight);
    if (!reduce && !raf) raf = requestAnimationFrame(move);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* ---------- Intro clip: plays once assets/intro/intro.mp4 exists ---------- */
  const v = document.getElementById('intro-video');
  if (v && v.dataset.intro) {
    v.addEventListener('loadeddata', () => {
      v.hidden = false; v.controls = true;
      document.getElementById('clip-soon').hidden = true;
      v.closest('.clip-frame').classList.add('has-video');
      new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: 0.4 }).observe(v);
    }, { once: true });
    v.preload = 'auto';
    v.src = v.dataset.intro;
  }

  /* ---------- Language changes rebuild the statement and the rotating word ---------- */
  document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => setTimeout(() => { split(); setWord(); holes(); }, 0)));

  /* ---------- Splash: take it out of the page once it has slid away ---------- */
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.remove(), document.documentElement.classList.contains('no-splash') ? 0 : 2100);

  split();
  onScroll();
})();
