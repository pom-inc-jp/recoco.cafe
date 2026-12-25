// 最初の写真と写真だけの表示は既存のHTMLを使う。
(() => {
  const script = document.currentScript, box = script.parentElement;
  if (!box.classList.contains('film')) return;
  const { pc, phone, photoPos, labels } = JSON.parse(script.dataset.film);
  const photos = box.querySelectorAll(':scope > img');
  const mobile = matchMedia('(max-width: 760px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.createElement('div');
  controls.className = 'film-controls';
  const events = new AbortController(), options = { signal: events.signal, passive: true };
  let current, next, waiting, timer, started, visible = false, paused = false;
  let loaded = document.readyState === 'complete';
  const active = () => loaded && visible && !document.hidden && !paused;
  const mod = (n, length) => (n % length + length) % length;

  function placeControls() {
    if (mobile.matches) box.parentElement.after(controls);
    else box.append(controls);
  }
  // Safari がメタデータで先読みを止めた場合だけ、消音再生で読み込みを促す。
  function prime(v) {
    clearTimeout(v.primeTimer);
    v.onsuspend = null;
    if (!v.oncanplay || v.readyState >= 3 || v.priming) return;
    v.retry = true;
    if (!active()) return;
    const attempt = v.priming = v.play();
    attempt.catch(() => {
      if (v.priming !== attempt) return;
      v.priming = null;
      // 先読みの拒否は本再生の失敗ではない。切り替え時に一度だけ再試行する。
      if (waiting && v.retry) prime(v);
    });
    if (waiting) v.retry = false;
  }
  function stopPrime(v) {
    clearTimeout(v.primeTimer);
    v.onsuspend = null;
    if (!v.priming) return;
    v.priming = null;
    v.pause();
    if (v.currentTime > 0) v.currentTime = 0;
  }
  function release(v) {
    stopPrime(v);
    v.onerror = v.oncanplay = v.onended = v.onprogress = v.oncanplaythrough = v.onplaying = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
  }
  function discard(scene) {
    clearTimeout(scene.posterTimer);
    scene.remove();
    scene.videos.forEach(release);
  }
  function fallback() {
    clearTimeout(timer);
    observer.disconnect();
    events.abort();
    box.querySelectorAll('.scene').forEach(discard);
    controls.remove();
    photos[0].removeAttribute('aria-hidden');
    box.classList.remove('film');
    delete box.movieStep;
  }

  function create(step, initial = false) {
    // 写真の次は、スマホでは1本ずつ3回、PCでは3本ずつ全組。
    const small = mobile.matches, period = small ? 4 : 1 + pc.length / 3;
    const n = Math.floor(step / period), slot = mod(step, period);
    const clips = !slot ? [] : small ? [phone[mod(3 * n + slot - 1, phone.length)]]
      : pc.slice(3 * (slot - 1), 3 * slot);
    const scene = document.createElement('div');
    scene.className = 'scene';
    scene.step = step;
    scene.videos = [];
    scene.ready = initial;
    scene.hidden = !initial;
    if (!slot && !initial) {
      const i = mod(n, photos.length), photo = photos[i].cloneNode();
      photo.removeAttribute('class');
      photo.alt = photo.dataset.alt || photo.alt;
      photo.removeAttribute('aria-hidden');
      if (small) photo.style.objectPosition = photoPos[i];
      photo.fetchPriority = 'low';
      photo.loading = 'eager';
      scene.append(photo);
      photo.decode().then(() => ready(scene), () => fail(scene));
    }
    scene.posters = clips.map(m => {
      const img = new Image();
      img.alt = m.alt;
      img.style.objectPosition = m.pos;
      img.fetchPriority = 'low';
      img.dataset.url = '/top-video-v2/' + m.file + '.jpg';
      scene.append(img);
      return img;
    });
    box.append(scene);
    return scene;
  }

  function ready(scene) {
    scene.ready = true;
    if (scene === next && waiting) finish();
  }
  function fail(scene) {
    scene.failed = true;
    if (scene === current) fallback();
    else if (scene === next && waiting) finish();
  }
  function prepare(scene) {
    if (!loaded || scene.ready || !scene.posters.length || scene.videos.length) return;
    let left = scene.posters.length;
    scene.videos = scene.posters.map(img => {
      const v = document.createElement('video');
      v.muted = v.playsInline = true;
      v.setAttribute('aria-label', img.alt);
      v.style.objectPosition = img.style.objectPosition;
      v.onerror = () => fail(scene);
      v.onended = () => {
        if (scene === current && !waiting && active() && scene.videos.every(x => x.ended)) move(1, true);
      };
      v.onplaying = () => { if (scene === current) arm(); };
      v.onprogress = v.oncanplaythrough = () => { if (scene === current) preload(); };
      v.oncanplay = () => {
        v.oncanplay = null;
        stopPrime(v);
        if (!--left) ready(scene);
      };
      v.primeTimer = setTimeout(() => prime(v), 1500);
      v.onsuspend = () => {
        v.onsuspend = null;
        clearTimeout(v.primeTimer);
        v.primeTimer = setTimeout(() => prime(v), 250);
      };
      v.preload = 'auto';
      img.replaceWith(v);
      v.src = img.dataset.url.replace(/\.jpg$/, '.mp4');
      return v;
    });
  }

  // 先読み中は現在のタイマーを触らず、次の1場面だけを保持する。
  function preload() {
    if (!active() || next || !current.ready) return;
    // 再生直後に回線を奪わないよう、各動画に再生の余裕ができてから読む。
    if (current.videos.some(v => (mobile.matches || v.readyState < 4) && (!v.buffered.length ||
      v.buffered.end(0) < Math.min(v.duration - 0.05, v.currentTime + 1.5)))) return;
    next = create(current.step + 1);
    prepare(next);
  }
  function move(delta, auto = false) {
    clearTimeout(timer);
    timer = null;
    const base = waiting === 'manual' ? next.step : current.step;
    const step = delta ? base + delta : 0;
    if (!next || delta !== 1 || next.step !== step) {
      if (next) discard(next);
      next = create(step);
    }
    waiting = auto ? 'auto' : 'manual';
    sync();
  }
  function finish() {
    if (!loaded || !waiting || (waiting === 'auto' && !active())) return;
    if (next.failed) return fallback();
    if (!next.ready) {
      if (!next.videos.length) return; // 写真はデコード完了後に表示
      for (const v of next.videos) if (v.retry) prime(v);
      // 4秒は切り替え要求から。先読みの経過時間は含めない。
      if (timer) return;
      // 代替用のJPEGは動画と回線を取り合わないよう、待ちが長引いた時だけ読む。
      const scene = next;
      scene.posterTimer ??= setTimeout(() => {
        scene.posters.forEach((img, i) => { img.src = scene.videos[i].poster = img.dataset.url; });
      }, 1800);
      started = performance.now();
      timer = setTimeout(() => {
        next.videos.forEach((v, i) => { v.replaceWith(next.posters[i]); release(v); });
        next.videos = [];
        const posters = scene.posters;
        scene.posters = [];
        Promise.all(posters.map(img => img.decode())).then(() => ready(scene), () => fail(scene));
      }, next.waitLeft ?? 4000);
      return;
    }
    clearTimeout(timer);
    timer = null;
    clearTimeout(next.posterTimer);
    const old = current, scene = current = next;
    next = waiting = null;
    scene.hidden = false;
    photos[0].setAttribute('aria-hidden', 'true');
    old.setAttribute('aria-hidden', 'true');
    old.videos.forEach(v => v.pause());
    const fade = scene.animate({ opacity: [0, 1] }, { duration: 720, easing: 'ease-in-out' });
    fade.onfinish = fade.oncancel = () => discard(old);
    if (scene.children.length === 3 && !mobile.matches) for (const v of scene.children) {
      v.animate({ clipPath: ['inset(0 50%)', 'inset(0)'] }, { duration: 850, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    sync();
  }

  function arm() {
    if (!active() || waiting) return;
    clearTimeout(timer);
    const videos = current.videos;
    let delay = current.left ?? 3600;
    if (videos.length) {
      if (videos.every(v => v.ended)) return move(1, true);
      const left = videos.map(v => Number.isFinite(v.duration) ? v.duration - v.currentTime : 4);
      delay = 1000 * (Math.max(0, ...left) + 3);
    }
    started = performance.now();
    timer = setTimeout(() => move(1, true), delay);
  }
  function sync() {
    if (!current.isConnected) return;
    if (timer) {
      const elapsed = performance.now() - started;
      if (waiting) next.waitLeft = (next.waitLeft ?? 4000) - elapsed;
      else if (!current.videos.length) current.left = (current.left ?? 3600) - elapsed;
      clearTimeout(timer);
      timer = null;
    }
    if (!active()) {
      current.videos.forEach(v => v.pause());
      for (const v of next?.videos || []) if (v.priming) {
        stopPrime(v);
        v.retry = true;
      }
    }
    if (waiting) {
      prepare(next);
      return finish();
    }
    if (!active()) return;
    for (const v of current.videos) {
      if (!v.ended && v.paused) v.play().catch(e => {
        if (e.name !== 'AbortError' && v.isConnected && current.contains(v)) fallback();
      });
    }
    arm();
    preload();
  }

  current = create(0, true);
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  observer.observe(box);
  document.addEventListener('visibilitychange', sync, options);
  mobile.addEventListener('change', () => { placeControls(); move(0); }, options);
  reduce.addEventListener('change', fallback, options);
  box.movieStep = move;
  if (!box.hasAttribute('data-slides')) {
    let start;
    box.addEventListener('touchstart', e => { start = e.touches.length === 1 && e.touches[0]; }, options);
    box.addEventListener('touchend', e => {
      if (!start) return;
      const end = e.changedTouches[0], dx = end.clientX - start.clientX;
      if (Math.abs(dx) >= Math.max(40, Math.abs(end.clientY - start.clientY) * 1.2)) move(dx < 0 ? 1 : -1);
      start = null;
    }, options);
  }
  const icon = path => `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;
  const pauseIcon = icon('M6 4h4v16H6zm8 0h4v16h-4z'), playIcon = icon('M6 3v18l15-9z');
  function button(i, html, click) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', labels[i]); b.innerHTML = html; b.onclick = click; controls.append(b); }
  button(0, icon('M15 5l-7 7 7 7 1.5-1.5L11 12l5.5-5.5z'), () => move(-1));
  button(1, pauseIcon, function () { paused = !paused; this.innerHTML = paused ? playIcon : pauseIcon; this.setAttribute('aria-label', labels[paused ? 3 : 1]); sync(); });
  button(2, icon('M9 5l7 7-7 7-1.5-1.5L13 12 7.5 6.5z'), () => move(1));
  placeControls();
  window.addEventListener('load', () => setTimeout(() => { loaded = true; sync(); }, 0), { once: true, signal: events.signal });
  sync();
})();
