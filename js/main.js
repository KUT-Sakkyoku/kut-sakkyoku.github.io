/* =========================================
   作曲同好会 公式サイト スクリプト
   1. 背景の音波アニメーション
   2. スクロールでヘッダーの色を変える
   3. スマホ用メニュー
   4. スクロールでふわっと表示
   ========================================= */

/* ---------- 1. 背景の音波アニメーション ---------- */
(function () {
  const canvas = document.getElementById('waves');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr;

  // 波の設定（高さ・波長・速さ・透明度）
  const waves = [
    { amp: 38, len: 0.0045, speed: 0.6, y: 0.55, alpha: 0.18, width: 2 },
    { amp: 26, len: 0.0070, speed: -0.9, y: 0.60, alpha: 0.14, width: 1.5 },
    { amp: 52, len: 0.0030, speed: 0.4, y: 0.66, alpha: 0.10, width: 3 },
    { amp: 18, len: 0.0110, speed: 1.3, y: 0.50, alpha: 0.20, width: 1 }
  ];

  // ふわふわ浮かぶ光の粒
  const dots = Array.from({ length: 28 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 1 + Math.random() * 3,
    v: 0.0002 + Math.random() * 0.0005,
    a: 0.2 + Math.random() * 0.4
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(t) {
    const time = t / 1000;
    ctx.clearRect(0, 0, w, h);

    // 光の粒
    dots.forEach(d => {
      if (!reduce) { d.y -= d.v; if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); } }
      ctx.beginPath();
      ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${d.a})`;
      ctx.fill();
    });

    // 音波（ゆっくり強弱がつく）
    waves.forEach((wv, i) => {
      const pulse = 0.75 + 0.25 * Math.sin(time * 0.8 + i);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = wv.y * h
          + Math.sin(x * wv.len + time * wv.speed) * wv.amp * pulse
          + Math.sin(x * wv.len * 2.3 - time * wv.speed * 0.7) * wv.amp * 0.3;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(255,255,255,${wv.alpha})`;
      ctx.lineWidth = wv.width;
      ctx.stroke();
    });

    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(draw);
})();

/* ---------- 2. ヘッダー ---------- */
(function () {
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();

/* ---------- 3. スマホ用メニュー ----------
   メニューを開いている間は、背後のページがスクロールしないように固定します。
   （固定しないと、メニューが浮いたまま後ろの内容だけが動いてしまいます）
*/
(function () {
  const btn = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  const body = document.body;
  let savedY = 0;   // メニューを開いたときのスクロール位置

  function lock() {
    if (body.classList.contains('nav-open')) return;
    savedY = window.scrollY || window.pageYOffset || 0;
    body.style.top = '-' + savedY + 'px';
    body.classList.add('nav-open');
  }
  // restore=true のときだけ、元のスクロール位置に戻します。
  // メニュー内のリンクを押したときは、そのままページ内移動させたいので戻しません。
  function unlock(restore) {
    if (!body.classList.contains('nav-open')) return;
    body.classList.remove('nav-open');
    body.style.top = '';
    if (restore) {
      // このサイトは「なめらかスクロール」を使っているので、そのままだと
      // 閉じたときに元の位置までスルスル戻ってしまいます。ここだけ一瞬で戻します。
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, savedY);
      html.style.scrollBehavior = prev;
    }
  }

  function setOpen(open, restore) {
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    nav.classList.toggle('is-open', open);
    open ? lock() : unlock(restore !== false);
  }

  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));

  nav.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      const href = a.getAttribute('href') || '';
      if (href.startsWith('#')) {
        // 同じページ内へのリンク。位置を戻さずに閉じて、飛び先へ自分でスクロールします
        const target = document.querySelector(href);
        setOpen(false, false);
        if (target) {
          requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        }
      } else {
        setOpen(false, false);   // 別ページへ移動するので位置は戻しません
      }
    });
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

  // 画面を横向きにするなどして幅が広がったら、開いたままにせず閉じます
  window.addEventListener('resize', () => {
    if (window.innerWidth > 820) setOpen(false);
  });
})();

/* ---------- 5. メニュー：今見ている場所に下線を出す ---------- */
(function () {
  const nav = document.getElementById('nav');
  const links = [...nav.querySelectorAll('a')];
  const indicator = nav.querySelector('.nav-indicator');
  // 同じページ内へのリンク（#で始まるもの）だけが、スクロール連動の対象
  const items = links
    .filter(a => (a.getAttribute('href') || '').startsWith('#'))
    .map(a => ({ link: a, target: document.querySelector(a.getAttribute('href')) }))
    .filter(i => i.target);
  if (!items.length) return;
  let current = items[0];
  let lockUntil = 0; // クリック直後のスクロール中は自動切り替えを止める

  function moveIndicator() {
    if (!current) return;
    indicator.style.width = current.link.offsetWidth + 'px';
    indicator.style.transform = `translateX(${current.link.offsetLeft}px)`;
  }

  function setActive(item) {
    if (!item) return;
    current = item;
    links.forEach(a => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
    item.link.classList.add('is-active');
    item.link.setAttribute('aria-current', 'true');
    moveIndicator();
  }

  function onScroll() {
    if (Date.now() < lockUntil) return;
    // メニューを開いている間はページを固定しているので、現在地の判定を止めます
    // （止めないと、いま見ていた場所ではなく「ホーム」に下線が移ってしまいます）
    if (document.body.classList.contains('nav-open')) return;
    const line = window.innerHeight * 0.35; // 画面の上から35%の位置を基準にする
    let best = items[0], bestTop = -Infinity;
    items.forEach(i => {
      const top = Math.round(i.target.getBoundingClientRect().top);
      // 基準線より上にきた中で一番下にあるもの。同じ高さ（PCで横並びの班）は今の選択を優先
      if (top <= line && (top > bestTop || (top === bestTop && i === current))) { best = i; bestTop = top; }
    });
    // ページの一番下まで来たら最後の項目
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) best = items[items.length - 1];
    if (best !== current) setActive(best);
  }

  links.forEach(a => a.addEventListener('click', () => {
    const item = items.find(i => i.link === a);
    setActive(item);
    lockUntil = Date.now() + 900;
  }));

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', moveIndicator);
  if (document.fonts) document.fonts.ready.then(moveIndicator); // 文字の幅が確定してから線の位置を合わせる
  setActive(current);
  onScroll();
})();

/* ---------- 4. スクロールで表示 ---------- */
(function () {
  const targets = document.querySelectorAll('.title, .lead, .news, .team-body, .timeline li, .member, .join');
  if (!('IntersectionObserver' in window)) return;
  targets.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  targets.forEach(el => io.observe(el));
})();
