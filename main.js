/* Fizio Perform: interactions (no dependencies) */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header shadow on scroll ---------- */
  const header = $('.site-header');
  /* ---------- Scroll spine: 7 cervical, 12 thoracic, 5 lumbar vertebrae ---------- */
  const spine = $('.spine');
  const verts = [];
  if (spine) {
    const N = 24;
    for (let i = 0; i < N; i++) {
      const v = document.createElement('span');
      v.className = 'vert';
      const t = i / (N - 1);
      // width grows and segments get taller from neck to lower back
      const s = i < 7 ? 0.58 + i * 0.02 : i < 19 ? 0.72 + (i - 7) * 0.012 : 0.88 + (i - 19) * 0.03;
      const h = i < 7 ? 0.82 : i < 19 ? 1 : 1.18;
      v.style.setProperty('--s', s.toFixed(3));
      v.style.setProperty('--h', h);
      // gentle S-curve: neck and lower back one way, mid-back the other
      v.style.setProperty('--c', Math.sin(t * Math.PI * 2).toFixed(3));
      spine.appendChild(v);
      verts.push(v);
    }
  }
  const lightSpine = (p) => {
    const lit = Math.round(p * verts.length);
    verts.forEach((v, i) => v.classList.toggle('is-lit', i < Math.max(1, lit)));
  };

  const progressEls = $$('[data-progress]');
  const steps = $$('.steps__list li');
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      header.classList.toggle('is-scrolled', scrollY > 8);
      const max = doc.scrollHeight - innerHeight;
      const prog = max > 0 ? scrollY / max : 0;
      doc.style.setProperty('--progress', prog.toFixed(4));
      lightSpine(prog);
      // Each [data-progress] element fills from 0 (its top at 85% of the viewport) to 1 (its bottom at 60%).
      progressEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        const start = innerHeight * 0.85;
        const end = innerHeight * 0.6;
        const p = reduceMotion ? 1 : clamp01((start - r.top) / (r.height + start - end));
        el.style.setProperty('--p', p.toFixed(4));
        if (el.classList.contains('steps__list')) {
          const lineEnd = r.top + 22 + p * (r.height - 44);
          steps.forEach((li) => {
            li.classList.toggle('is-reached', li.getBoundingClientRect().top + 18 <= lineEnd + 1);
          });
        }
      });
    });
  };
  addEventListener('resize', onScroll, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = $('.main-nav__toggle');
  const menu = $('#meniu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('is-open') && !e.target.closest('.main-nav')) setMenu(false);
  });

  /* ---------- Spine section links: labels + current section ---------- */
  const axisLinks = $$('[data-axis]');
  axisLinks.forEach((a) => a.setAttribute('data-label', a.textContent.trim()));
  const axisTargets = axisLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && axisTargets.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        axisLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
        axisLinks.forEach((a) => { if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    axisTargets.forEach((t) => io.observe(t));
  }

  /* ---------- Tabs (WAI-ARIA pattern) ---------- */
  $$('[data-tabs]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const select = (tab, focus = true) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        select(tabs[(map[e.key] + tabs.length) % tabs.length]);
      });
    });
  });

  /* ---------- Service card → open matching therapy group ---------- */
  $$('[data-open-group]').forEach((link) => {
    link.addEventListener('click', () => {
      const group = $(link.getAttribute('href'));
      if (!group) return;
      group.open = true;
      group.classList.remove('flash');
      void group.offsetWidth;
      group.classList.add('flash');
    });
  });

  /* ---------- YouTube facades (load only on click) ---------- */
  // Only one player exists at a time: starting a video turns any other back into its thumbnail
  // (which also stops it). On phones the playing card grows to full width above the others.
  const videoList = $('.videos');
  const facades = new WeakMap();
  const stopVideo = (li) => {
    const btn = facades.get(li);
    const player = $('.video__player', li);
    if (btn && player) player.replaceWith(btn);
    li.classList.remove('is-playing');
  };
  videoList?.addEventListener('click', (e) => {
    const btn = e.target.closest('.video__facade');
    if (!btn) return;
    const li = btn.closest('.video');
    $$('.video.is-playing', videoList).forEach((other) => { if (other !== li) stopVideo(other); });
    const id = btn.dataset.yt;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
    iframe.title = btn.getAttribute('aria-label').replace('Redă video: ', '');
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    const box = document.createElement('div');
    box.className = 'video__player';
    box.appendChild(iframe);
    facades.set(li, btn);
    btn.replaceWith(box);
    li.classList.add('is-playing');
    if (matchMedia('(max-width: 859px)').matches) {
      li.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    }
    iframe.focus({ preventScroll: true });
  });

  /* ---------- Blog reader dialogs ---------- */
  let lastOpener = null;
  $$('[data-article]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $('#' + btn.dataset.article);
      if (!dlg) return;
      lastOpener = btn;
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      dlg.scrollTop = 0;
      doc.style.overflow = 'hidden';
    });
  });
  $$('dialog.reader').forEach((dlg) => {
    dlg.addEventListener('close', () => {
      doc.style.overflow = '';
      if (lastOpener) lastOpener.focus({ preventScroll: true });
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();               // backdrop click
      const closer = e.target.closest('[data-close]');
      if (!closer) return;
      const href = closer.getAttribute('href');
      dlg.close();
      if (href && href.startsWith('#')) {
        e.preventDefault();
        lastOpener = null;
        $(href).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        setTimeout(() => $('#f-nume')?.focus({ preventScroll: true }), reduceMotion ? 0 : 600);
      }
    });
  });

  /* ---------- Original review screenshots: open in-page instead of a new tab ---------- */
  const viewer = $('#review-viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const vImg = $('.viewer__body img', viewer);
    const vTitle = $('.viewer__title', viewer);
    let vOpener = null;
    $$('[data-viewer]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        vOpener = link;
        const caseName = link.closest('.review')?.querySelector('.review__case')?.textContent.trim() || '';
        vImg.src = link.getAttribute('href');
        vImg.alt = `Recenzia originală: ${caseName}`;
        vTitle.textContent = caseName;
        viewer.showModal();
        doc.style.overflow = 'hidden';
      });
    });
    viewer.addEventListener('click', (e) => {
      if (e.target === viewer || e.target.closest('[data-close]')) viewer.close();
    });
    viewer.addEventListener('close', () => {
      doc.style.overflow = '';
      vOpener?.focus({ preventScroll: true });
    });
  }

  /* ---------- Contact form → pre-filled email ---------- */
  const form = $('#contact-form');
  if (form) {
    const status = $('.form__status', form);
    const show = (input, msgEl, bad) => {
      input.setAttribute('aria-invalid', String(bad));
      msgEl.hidden = !bad;
    };
    const validate = () => {
      const nume = $('#f-nume'), tel = $('#f-tel'), email = $('#f-email');
      const badNume = !nume.value.trim();
      const badTel = tel.value.replace(/[^\d+]/g, '').length < 6;
      const badEmail = email.value.trim() !== '' && !email.checkValidity();
      show(nume, $('#e-nume'), badNume);
      show(tel, $('#e-tel'), badTel);
      show(email, $('#e-email'), badEmail);
      return [badNume && nume, badTel && tel, badEmail && email].find(Boolean);
    };
    $$('input', form).forEach((inp) => inp.addEventListener('blur', () => {
      if (inp.getAttribute('aria-invalid') === 'true') validate();
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const firstBad = validate();
      if (firstBad) { firstBad.focus(); status.textContent = ''; return; }
      const d = Object.fromEntries(new FormData(form));
      const subject = `Programare - ${d.nume.trim()}`;
      const body = [
        `Nume: ${d.nume.trim()}`,
        `Număr de telefon: ${d.telefon.trim()}`,
        `E-mail: ${d.email.trim()}`,
        '',
        'Cu ce te pot ajuta:',
        d.mesaj.trim(),
      ].join('\n');
      location.href = `mailto:vladfizio@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = 'Se deschide aplicația de e-mail cu mesajul completat. Dacă nu se deschide, scrie-ne la vladfizio@gmail.com sau sună la 0733958592.';
    });
  }

  /* ---------- Mobile booking bar ---------- */
  const bookBar = $('.mobile-book');
  const hero = $('.hero');
  const contact = $('#contact');
  if (bookBar && 'IntersectionObserver' in window) {
    const state = { hero: true, contact: false };
    const update = () => bookBar.classList.toggle('is-visible', !state.hero && !state.contact);
    new IntersectionObserver(([en]) => { state.hero = en.isIntersecting; update(); }).observe(hero);
    new IntersectionObserver(([en]) => { state.contact = en.isIntersecting; update(); }, { rootMargin: '0px 0px -20% 0px' }).observe(contact);
  }

  /* ---------- Gentle reveals (content visible without JS) ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const els = $$([
      '.problem__question', '.problem__body', '.method__head', '.steps', '.benefits', '.method__close',
      '.service', '.therapies__figure', '.therapies__copy', '.assess__figure', '.assess__copy',
      '.about__title', '.about__figure', '.about__copy', '.values', '.member', '.video', '.review',
      '.post', '.closer h2', '.contact__form-col', '.contact__info',
    ].join(','));
    els.forEach((el) => el.classList.add('reveal'));
    $$('.therapies__figure, .assess__figure, .about__figure, .member').forEach((el) => el.classList.add('reveal--wipe'));
    const rio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const siblings = [...en.target.parentElement.children].filter((c) => c.classList.contains('reveal'));
        en.target.style.transitionDelay = `${Math.min(siblings.indexOf(en.target), 4) * 70}ms`;
        en.target.classList.add('is-in');
        rio.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => rio.observe(el));

    // Safety net: anything already scrolled into or past view is shown, even if a very fast
    // scroll (or a throttled background tab) made the observer miss it.
    let pending = els.slice();
    let queued = false;
    const sweep = () => {
      queued = false;
      pending = pending.filter((el) => {
        if (el.classList.contains('is-in')) return false;
        if (el.getBoundingClientRect().top < innerHeight * 0.95) {
          el.classList.add('is-in');
          rio.unobserve(el);
          return false;
        }
        return true;
      });
      if (!pending.length) removeEventListener('scroll', onSweep);
    };
    const onSweep = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
    addEventListener('scroll', onSweep, { passive: true });
    setTimeout(sweep, 400);
  }
})();
