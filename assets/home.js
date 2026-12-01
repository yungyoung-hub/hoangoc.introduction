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
  document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => setTimeout(() => { split(); setWord(); }, 0)));

  split();
  onScroll();
})();
