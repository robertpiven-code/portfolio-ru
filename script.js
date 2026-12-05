/* =============================================================================
   PORTFOLIO v2 — script.js
   Lenis smooth scroll · Custom cursor · Reveals · Video modal (Play button)
   · Video facade (project pages, YouTube + Vimeo) · Email copy-on-click
============================================================================= */

'use strict';

/* ─── 1. LENIS SMOOTH SCROLL ─────────────────────────────────────────────── */
let lenis = null;

if (typeof Lenis !== 'undefined') {
  lenis = new Lenis({
    lerp: 0.5,            // скорость "догона" — чем меньше, тем плавнее, но и медленнее
    wheelMultiplier: 1,    // сколько страница едет за один щелчок колеса — 1 = как обычно
    touchMultiplier: 1.5,
    smoothWheel: true,
    syncTouch: false,      // на телефонах — родной скролл, без надстройки
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}

/* ─── 2. CUSTOM CURSOR ───────────────────────────────────────────────────── */
(function initCursor() {
  if (!window.matchMedia('(hover: hover)').matches) return;

  const ring = document.getElementById('cursor');
  const dot  = document.getElementById('cursorDot');
  if (!ring || !dot) return;

  let mouseX = 0, mouseY = 0;
  let dotX = 0, dotY = 0;
  let ringX = 0, ringY = 0;

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animate() {
    dotX  += (mouseX - dotX)  * 0.6;
    dotY  += (mouseY - dotY)  * 0.6;
    ringX += (mouseX - ringX) * 0.13;
    ringY += (mouseY - ringY) * 0.13;

    dot.style.transform  = `translate(calc(${dotX}px - 50%), calc(${dotY}px - 50%))`;
    ring.style.transform = `translate(calc(${ringX}px - 50%), calc(${ringY}px - 50%))`;

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  const targets = 'a, button, .video-frame, .video-facade, .project-card';

  document.addEventListener('pointerover', (e) => {
    if (e.target.closest(targets)) document.body.classList.add('cursor-hover');
  });
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest(targets)) document.body.classList.remove('cursor-hover');
  });

  document.addEventListener('pointerleave', () => {
    ring.style.opacity = '0';
    dot.style.opacity  = '0';
  });
  document.addEventListener('pointerenter', () => {
    ring.style.opacity = '1';
    dot.style.opacity  = '1';
  });
}());

/* ─── 3. SCROLL REVEALS ──────────────────────────────────────────────────── */
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  els.forEach((el) => observer.observe(el));
}());

/* ─── 4. VIDEO MODAL (главная страница, .video-frame + .play-btn) ────────── */
(function initVideoModal() {
  const modal    = document.getElementById('videoModal');
  const frameBox = document.getElementById('modalFrame');
  const closeBtn = document.getElementById('modalClose');
  const videoBox = document.querySelector('.video-frame');
  const playBtn  = document.querySelector('.play-btn');

  if (!modal || !frameBox || !videoBox) return;

  const videoId = videoBox.dataset.videoId;
  const mp4     = videoBox.dataset.mp4;
  const poster  = videoBox.dataset.poster || '';
  let lastFocused = null;

  function openModal() {
    if (!videoId && !mp4) return;

    lastFocused = document.activeElement;

    // Свой файл играем локально, без внешних сервисов
    if (mp4) {
      frameBox.innerHTML = `
        <video class="modal__video" src="${mp4}"${poster ? ` poster="${poster}"` : ''}
               controls autoplay playsinline preload="auto"></video>`;
    } else {
      frameBox.innerHTML = `
        <iframe
          src="https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&modestbranding=1"
          title="Showreel"
          frameborder="0"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>`;
    }

    modal.hidden = false;
    // Force reflow so the opacity transition actually runs
    void modal.offsetWidth;
    modal.classList.add('is-open');

    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';

    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove('is-open');

    window.setTimeout(() => {
      modal.hidden = true;
      frameBox.innerHTML = ''; // stops playback
    }, 280);

    if (lenis) lenis.start();
    document.body.style.overflow = '';

    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  if (playBtn) playBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  // Click on the dark backdrop closes
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Esc closes
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}());

/* ─── 5. VIDEO FACADE (страницы проектов) ────────────────────────────────── */
/* Поддерживает ДВА сервиса:
     data-video-id="..."  → YouTube   (постер можно взять с img.youtube.com/vi/ID/maxresdefault.jpg)
     data-vimeo-id="..."  → Vimeo     (постер можно взять с vumbnail.com/ID.jpg)
   Обрабатывает ВСЕ .video-facade на странице. */
(function initVideoFacades() {
  const facades = document.querySelectorAll('.video-facade, .video-frame');
  if (!facades.length) return;

  // Возвращает HTML для iframe или null, если ID не задан
  function buildIframe(facade) {
    const ytId    = facade.dataset.videoId;
    const vimeoId = facade.dataset.vimeoId;
    const mp4     = facade.dataset.mp4;

    // Свой MP4 — отдаём напрямую, работает и без VPN, и с ним
    if (mp4) {
      const video = document.createElement('video');
      video.className = 'video-facade__player';
      video.src = mp4;
      video.controls = true;
      video.autoplay = true;
      video.preload = 'auto';
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      const posterImg = facade.querySelector('img');
      const poster = facade.dataset.poster || (posterImg ? posterImg.getAttribute('src') : '');
      if (poster) video.poster = poster;
      return video;
    }

    let src = '';

    if (ytId) {
      src = `https://www.youtube.com/embed/${ytId}?autoplay=1&controls=1&rel=0&modestbranding=1`;
    } else if (vimeoId) {
      src = `https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`;
    } else {
      return null;
    }

    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = 'Video';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    iframe.allowFullscreen = true;
    iframe.setAttribute('frameborder', '0');
    iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;';

    return iframe;
  }

  function wire(facade) {
    // Проверяем, есть ли вообще ID — иначе клик не вешаем
    if (!facade.dataset.videoId && !facade.dataset.vimeoId && !facade.dataset.mp4) return;

    const posterHTML = facade.innerHTML; // запоминаем исходную разметку (постер + кнопка)

    function play() {
      if (facade.querySelector('iframe') || facade.querySelector('video')) return; // уже играет

      const iframe = buildIframe(facade);
      if (!iframe) return;

      facade.innerHTML = '';
      facade.appendChild(iframe);
    }

    facade.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      play();
    });

    // Фикс для bfcache: при возврате «назад/вперёд» браузер иногда восстанавливает
    // страницу с уже подставленным iframe — возвращаем постер, чтобы клик снова работал.
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        facade.innerHTML = posterHTML;
      }
    });
  }

  facades.forEach(wire);

  // видео, добавленные из videos.json уже после загрузки страницы
  document.addEventListener('facade:add', (e) => wire(e.detail));
}());

/* ─── 6. EMAIL — КОПИРОВАНИЕ ПО КЛИКУ ────────────────────────────────────── */
/* Клик копирует адрес в буфер и показывает тост. Кому нужно открыть почтовый
   клиент — Cmd/Ctrl/Shift + клик (сработает обычный mailto).
   Тост создаётся прямо в JS, разметку менять не нужно. */
(function initEmailCopy() {
  const link = document.getElementById('emailLink');
  if (!link) return;

  const EMAIL = 'robertpiven@gmail.com';

  let toast = null;
  let toastTimer = null;

  function showToast(text) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'email-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = text;
    void toast.offsetWidth;          // reflow, чтобы анимация проигрывалась повторно
    toast.classList.add('is-open');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-open'), 2400);
  }

  /* Clipboard API требует https или localhost. На file:// его нет,
     поэтому есть запасной путь через execCommand — он работает везде. */
  function copyText(text, onDone, onFail) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
      document.body.appendChild(ta);

      ta.select();
      ta.setSelectionRange(0, ta.value.length);

      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }

      document.body.removeChild(ta);
      ok ? onDone() : onFail();
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(onDone, fallback);
    } else {
      fallback();
    }
  }

  link.addEventListener('click', (e) => {
    // Cmd/Ctrl/Shift + клик — не перехватываем, отдаём браузеру обычный mailto
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;

    e.preventDefault();

    copyText(
      EMAIL,
      () => showToast('Email copied'),
      () => { window.location.href = 'mailto:' + EMAIL; }  // не скопировалось — открываем клиент
    );
  });
}());

/* ─── 6. PHOTO GRID LIGHTBOX ────────────────────────────────────────────────── */
/* Работает со всеми .photo-grid__item на странице.
   src берётся из <img> внутри кнопки; если нужен отдельный файл в большем
   разрешении — добавь кнопке data-full="images/photo-1-full.jpg".
   Навигация: клик по стрелкам, ← →, Esc, свайп на телефоне. */
(function initPhotoLightbox() {
  const box = document.getElementById('lightbox');
  const items = Array.from(document.querySelectorAll('.photo-grid__item'));
  if (!box || !items.length) return;

  const imgEl    = box.querySelector('.lightbox__img');
  const counter  = box.querySelector('.lightbox__counter');
  const closeBtn = box.querySelector('.lightbox__close');
  const prevBtn  = box.querySelector('.lightbox__nav--prev');
  const nextBtn  = box.querySelector('.lightbox__nav--next');
  const stage    = box.querySelector('.lightbox__stage');

  let index = 0;
  let isOpen = false;
  let lastFocused = null;

  const pad    = (n) => String(n).padStart(2, '0');
  const source = (i) => {
    const item = items[i];
    const img  = item.querySelector('img');
    return item.dataset.full || (img ? img.currentSrc || img.src : '');
  };

  function preload(i) {
    if (i < 0 || i >= items.length) return;
    const src = source(i);
    if (!src) return;
    const probe = new Image();
    probe.src = src;
  }

  function render() {
    const src = source(index);
    if (src) {
      imgEl.src = src;
      imgEl.alt = items[index].querySelector('img')?.alt || '';
    }

    if (counter) counter.textContent = `${pad(index + 1)} / ${pad(items.length)}`;

    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === items.length - 1;

    preload(index + 1);
    preload(index - 1);
  }

  function open(i) {
    index = Math.max(0, Math.min(i, items.length - 1));
    lastFocused = document.activeElement;

    render();

    box.hidden = false;
    void box.offsetWidth;              // реflow, чтобы сработал transition
    box.classList.add('is-open');
    document.body.classList.add('lightbox-open');

    if (lenis) lenis.stop();
    isOpen = true;

    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;

    box.classList.remove('is-open');
    window.setTimeout(() => {
      box.hidden = true;
      imgEl.removeAttribute('src');    // не держим картинку в памяти
    }, 300);

    document.body.classList.remove('lightbox-open');
    if (lenis) lenis.start();

    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function step(dir) {
    const next = index + dir;
    if (next < 0 || next >= items.length) return;
    index = next;
    render();
  }

  /* клик по миниатюре */
  items.forEach((item, i) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      open(i);
    });
  });

  /* управление */
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (prevBtn)  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
  if (nextBtn)  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); step(1); });

  /* клик по фону закрывает */
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target === stage) close();
  });

  /* клавиатура */
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape')     { e.preventDefault(); close(); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  /* свайп на телефоне */
  let touchX = 0, touchY = 0;
  box.addEventListener('touchstart', (e) => {
    touchX = e.changedTouches[0].clientX;
    touchY = e.changedTouches[0].clientY;
  }, { passive: true });

  box.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}());

/* ─── 7. PHOTO SOURCES: любые расширения ───────────────────────────────────── */
/* Файлы в images/ могут быть jpg, jpeg, png, webp или avif — вперемешку.
   Достаточно назвать их photo-1.*, photo-2.* и т.д.
   Берётся первый существующий вариант из списка data-exts; если ничего не
   нашлось — миниатюра просто останется тёмным плейсхолдером, без «битой» иконки. */
(function initPhotoSources() {
  const imgs = document.querySelectorAll('.photo-grid img');
  if (!imgs.length) return;

  imgs.forEach((img) => {
    const src  = img.getAttribute('src') || '';
    const base = src.replace(/\.[^.]+$/, '');
    if (!base) return;

    const queue = (img.dataset.exts || 'jpg,jpeg,png,webp,avif')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .filter((ext, i, arr) => arr.indexOf(ext) === i);

    // уже указанное в src расширение не проверяем повторно
    const current = (src.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    let next = Math.max(queue.indexOf(current) + 1, 0);

    img.addEventListener('error', () => {
      if (next >= queue.length) {
        img.style.visibility = 'hidden';
        return;
      }
      img.src = `${base}.${queue[next++]}`;
    });
  });
}());

/* ─── 5b. MP4 FALLBACK ──────────────────────────────────────────────────────
   GitHub отдаёт файлы релиза с типом application/octet-stream — часть браузеров
   (особенно Safari) отказывается играть такое прямо в <video>. Если ролик
   не загрузился, показываем кнопку со ссылкой на файл. */
(function mp4Fallback() {
  document.addEventListener('error', (e) => {
    const v = e.target;
    if (!v || v.tagName !== 'VIDEO' || !v.src) return;
    v.controls = false;
    if (v.parentElement && v.parentElement.querySelector('.mp4-fallback')) return;

    const a = document.createElement('a');
    a.className = 'mp4-fallback';
    a.href = v.src;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Открыть видео';
    a.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;' +
      'justify-content:center;color:#fff;background:rgba(0,0,0,.72);' +
      'font-size:13px;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;';
    v.parentElement.style.position = 'relative';
    v.parentElement.appendChild(a);
  }, true);
}());

/* ─── 8. ДОПОЛНИТЕЛЬНЫЕ ВИДЕО ИЗ videos.json ─────────────────────────────────
   Чтобы добавить ролик в проект — достаточно дописать строчку в videos.json:
     "project-neydo.html": [
       { "src": ".../neydo-2.mp4", "poster": "images/poster.jpg", "portrait": true }
     ]
   HTML трогать не нужно. Ключ — имя файла страницы.                               */
(async function extraVideos() {
  const page = (location.pathname.split('/').pop() || 'index.html');
  let map;
  try {
    const res = await fetch('videos.json', { cache: 'no-store' });
    if (!res.ok) return;
    map = await res.json();
  } catch (_) { return; }

  const list = map && map[page];
  if (!Array.isArray(list) || !list.length) return;

  const anchor =
    document.querySelector('.project-video') ||
    document.querySelector('.project-text');

  list.forEach((v) => {
    const sec = document.createElement('section');
    sec.className = 'project-video';
    sec.innerHTML =
      '<div class="container">' +
        '<div class="video-facade' + (v.portrait ? ' video-facade--portrait' : '') + '"' +
             ' data-mp4="' + v.src + '">' +
          '<img class="video-facade__poster" src="' + (v.poster || '') + '" alt="Видео" />' +
          '<button class="play-btn" type="button" aria-label="Смотреть видео">' +
            '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>' +
          '</button>' +
        '</div>' +
      '</div>';

    (anchor ? anchor.parentNode : document.body).insertBefore(sec, anchor ? anchor.nextSibling : null);
    sec.querySelectorAll('.video-facade, .video-frame').forEach((f) =>
      document.dispatchEvent(new CustomEvent('facade:add', { detail: f })));
  });
}());
