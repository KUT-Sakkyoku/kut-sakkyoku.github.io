/* =========================================
   楽曲ページの試聴プレイヤー
   ----------------------------------------
   ・ページ内の「再生ボタン」を押すと、画面下のバーで再生します
   ・mp3ファイルが見つからないときは、バーにメッセージを出します
   ・このファイルは編集しないでください
   ========================================= */
(function () {
  const bar = document.getElementById('player');
  if (!bar) return;

  // --- 画面の部品 ---
  const audio   = new Audio();
  const elArt   = document.getElementById('playerArt');
  const elTitle = document.getElementById('playerTitle');
  const elArtist= document.getElementById('playerArtist');
  const btnPlay = document.getElementById('playBtn');
  const btnPrev = document.getElementById('prevBtn');
  const btnNext = document.getElementById('nextBtn');
  const btnClose= document.getElementById('closeBtn');
  const seek    = document.getElementById('seek');
  const vol     = document.getElementById('vol');
  const elCur   = document.getElementById('curTime');
  const elDur   = document.getElementById('durTime');
  const elError = document.getElementById('playerError');

  // --- 再生できる曲を集める（data-src が書かれているものだけ） ---
  // .track（楽曲一覧）と .songs li（アルバムの収録曲）の両方が対象
  const items = [...document.querySelectorAll('[data-src]')].filter(el => el.dataset.src);
  if (!items.length) return;

  let index = -1;          // いま選ばれている曲の番号
  let seeking = false;     // シークバーを操作中かどうか

  audio.preload = 'none';
  audio.volume = 0.8;

  const fmt = s => {
    if (!isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + String(r).padStart(2, '0');
  };

  function showError(msg) {
    elError.textContent = msg;
    elError.hidden = false;
  }
  function clearError() {
    elError.hidden = true;
    elError.textContent = '';
  }

  function paintButtons() {
    items.forEach((el, i) => {
      const b = el.querySelector('.track-play');
      const on = (i === index && !audio.paused);
      el.classList.toggle('is-current', i === index);
      el.classList.toggle('is-playing', on);
      if (b) {
        const name = el.dataset.title || 'この曲';
        b.setAttribute('aria-label', on ? name + ' を一時停止' : name + ' を再生');
        b.setAttribute('aria-pressed', String(on));
      }
    });
    bar.classList.toggle('is-playing', !audio.paused);
    btnPlay.setAttribute('aria-label', audio.paused ? '再生' : '一時停止');
  }

  function load(i) {
    const el = items[i];
    if (!el) return;
    index = i;
    clearError();
    bar.hidden = false;
    document.body.classList.add('player-open');

    elTitle.textContent  = el.dataset.title  || '(曲名未設定)';
    elArtist.textContent = el.dataset.artist || '';

    // 一覧側にジャケット画像があれば、再生バーにも同じ画像を出す
    const art = el.querySelector('img.track-art');
    elArt.innerHTML = art ? '<img src="' + art.getAttribute('src') + '" alt="">' : '♪';

    audio.src = el.dataset.src;
    elDur.textContent = '0:00';
    elCur.textContent = '0:00';
    seek.value = 0;
  }

  function play(i) {
    if (i !== index) load(i);
    audio.play().catch(() => {
      // 自動再生がブロックされた場合など
      paintButtons();
    });
  }

  function toggle(i) {
    if (i === index && !audio.paused) { audio.pause(); return; }
    play(i);
  }

  function step(dir) {
    if (!items.length) return;
    play((index + dir + items.length) % items.length);
  }

  // --- 一覧の再生ボタン ---
  items.forEach((el, i) => {
    const b = el.querySelector('.track-play');
    if (b) b.addEventListener('click', () => toggle(i));
  });

  // --- 再生バーのボタン ---
  btnPlay.addEventListener('click', () => {
    if (index < 0) { play(0); return; }
    audio.paused ? audio.play().catch(() => {}) : audio.pause();
  });
  btnPrev.addEventListener('click', () => {
    // 3秒以上再生していたら曲の先頭に戻す（音楽プレイヤーの一般的な動き）
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    step(-1);
  });
  btnNext.addEventListener('click', () => step(1));
  btnClose.addEventListener('click', () => {
    audio.pause();
    audio.removeAttribute('src');
    bar.hidden = true;
    document.body.classList.remove('player-open');
    index = -1;
    paintButtons();
  });

  // --- シークバー ---
  const seekTo = () => {
    if (isFinite(audio.duration)) audio.currentTime = (seek.value / 1000) * audio.duration;
  };
  seek.addEventListener('input', () => {
    seeking = true;
    if (isFinite(audio.duration)) elCur.textContent = fmt((seek.value / 1000) * audio.duration);
  });
  seek.addEventListener('change', () => { seekTo(); seeking = false; });

  // --- 音量 ---
  vol.addEventListener('input', () => { audio.volume = vol.value / 100; });

  // --- 音声の状態に合わせて画面を更新 ---
  audio.addEventListener('loadedmetadata', () => { elDur.textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    if (seeking) return;
    elCur.textContent = fmt(audio.currentTime);
    if (isFinite(audio.duration) && audio.duration > 0) {
      seek.value = Math.round((audio.currentTime / audio.duration) * 1000);
    }
  });
  audio.addEventListener('play',  paintButtons);
  audio.addEventListener('pause', paintButtons);
  audio.addEventListener('ended', () => {
    // 最後の曲まで来たら止める。途中なら次の曲へ
    if (index < items.length - 1) step(1); else paintButtons();
  });
  audio.addEventListener('error', () => {
    const name = (items[index] && items[index].dataset.src) || '';
    showError('この曲の音声ファイルが見つかりません（' + name + '）。music フォルダにファイルがあるか、ファイル名が合っているか確認してください。');
    paintButtons();
  });

  // --- キーボード操作（スペースで再生/一時停止）---
  document.addEventListener('keydown', e => {
    if (bar.hidden) return;
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'BUTTON' || t === 'A') return;
    if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
  });
})();
