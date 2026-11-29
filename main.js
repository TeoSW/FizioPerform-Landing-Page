/* Fizio Perform: interactions (no dependencies) */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header shadow on scroll ---------- */
  const header = $('.site-header');
  /* ---------- Scroll spine: side view (sagittal) drawn as SVG ----------
     7 cervical, 12 thoracic, 5 lumbar vertebrae, then sacrum and coccyx, following the
     natural S-curve (cervical lordosis, thoracic kyphosis, lumbar lordosis). Each vertebra
     has a body on the front side and a spinous process on the back. They turn red as the
     page scrolls. Redrawn at the container's real pixel size so shapes never distort. */
  const spine = $('.spine');
  const axisEl = $('.axis');
  let verts = [];
  let lastProg = 0;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs) => {
    const n = document.createElementNS(SVGNS, name);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  // Catmull-Rom through control points of the S-curve: [t along the spine, front(+)/back(-) offset]
  const CURVE = [[0, -0.2], [0.09, 0.3], [0.19, 0.08], [0.42, -0.5], [0.62, -0.06], [0.8, 0.42], [0.9, 0.18], [1, -0.4]];
  const curveAt = (t) => {
    let i = 0;
    while (i < CURVE.length - 2 && t > CURVE[i + 1][0]) i++;
    const p0 = CURVE[Math.max(0, i - 1)], p1 = CURVE[i], p2 = CURVE[i + 1], p3 = CURVE[Math.min(CURVE.length - 1, i + 2)];
    const u = (t - p1[0]) / (p2[0] - p1[0] || 1);
    const u2 = u * u, u3 = u2 * u;
    return 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
  };
  const f2 = (n) => n.toFixed(2);

  const drawSpine = () => {
    if (!spine) return;
    const W = spine.clientWidth, H = spine.clientHeight;
    if (!W || !H) return;
    const dir = parseFloat(getComputedStyle(axisEl).getPropertyValue('--dir')) || 1; // +1: front faces right
    const A = 0.25 * W;           // S-curve depth
    const gap = 0.025 * W;        // spinal canal between body and arch
    const canalX = (t) => W * 0.5 + dir * (A * curveAt(t) - 0.04 * W);
    // segment weights: cervical small, lumbar large, then sacrum and coccyx
    const segs = [];
    for (let i = 0; i < 24; i++) segs.push({ type: i < 7 ? 'C' : i < 19 ? 'T' : 'L', i, w: i < 7 ? 0.74 : i < 19 ? 1 : 1.3 });
    segs.push({ type: 'S', w: 4.4 }, { type: 'X', w: 1.4 });
    const total = segs.reduce((s, x) => s + x.w, 0);
    const k = (H * 0.985) / total;

    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
    const groups = [];
    let y = 0;
    let sacrumTip = null;
    segs.forEach((seg) => {
      const slot = seg.w * k;
      const cy = y + slot / 2;
      y += slot;
      const t = cy / H;
      const cx = canalX(t);
      const dxdy = (canalX(Math.min(1, t + 0.01)) - canalX(Math.max(0, t - 0.01))) / (0.02 * H);
      let ang = -Math.atan(dxdy) * 180 / Math.PI;

      if (seg.type === 'X') {
        // coccyx: four small segments trailing from the sacrum tip
        if (!sacrumTip) return;
        const g = el('g', { class: 'v' });
        const step = slot / 4.2;
        let [px, py] = sacrumTip;
        for (let n = 0; n < 4; n++) {
          const r = Math.max(1.2, (0.07 - n * 0.013) * W);
          py += step; px += dir * step * (0.1 + n * 0.12); // curls slightly forward, as in the anatomy
          g.appendChild(el('ellipse', { cx: f2(px), cy: f2(py), rx: f2(r), ry: f2(r * 0.8) }));
        }
        svg.appendChild(g);
        groups[groups.length - 1].push(g); // lights together with the sacrum
        return;
      }

      const g = el('g', { class: 'v' });
      if (seg.type === 'S') {
        // sacrum: a curved wedge tilting backwards, with foramina
        ang += dir * 16;
        const h2 = slot * 0.5, bw = 0.34 * W, pl = 0.22 * W;
        // wide base under L5, concave front, tapering to a tip near the canal line
        const d = `M${f2(gap)},${f2(-h2)} L${f2(gap + bw)},${f2(-h2)} Q${f2(gap + bw * 0.62)},${f2(h2 * 0.2)} ${f2(gap + bw * 0.16)},${f2(h2)} `
          + `L${f2(gap * 0.2)},${f2(h2)} Q${f2(-pl * 0.55)},${f2(h2 * 0.05)} ${f2(-pl * 0.5)},${f2(-h2 * 0.9)} Z`;
        g.setAttribute('transform', `translate(${f2(cx)},${f2(cy)}) rotate(${f2(ang)}) scale(${dir},1)`);
        g.appendChild(el('path', { d }));
        for (let n = 0; n < 3; n++) {
          g.appendChild(el('circle', { class: 'hole', cx: f2(gap + bw * (0.38 - n * 0.07)), cy: f2(-h2 * 0.55 + n * h2 * 0.5), r: f2(Math.max(0.8, slot * 0.035)) }));
        }
        // sacrum tip in screen space, for the coccyx
        const lx = (gap + bw * 0.06) * dir, ly = h2;
        const rad = ang * Math.PI / 180;
        sacrumTip = [cx + lx * Math.cos(rad) - ly * Math.sin(rad), cy + lx * Math.sin(rad) + ly * Math.cos(rad)];
      } else {
        const bh = slot * 0.74, h2 = bh / 2;
        const prog = seg.type === 'C' ? seg.i / 6 : seg.type === 'T' ? (seg.i - 7) / 11 : (seg.i - 19) / 4;
        const bw = seg.type === 'C' ? (0.19 + prog * 0.03) * W : seg.type === 'T' ? (0.24 + prog * 0.05) * W : (0.31 + prog * 0.05) * W;
        const pl = seg.type === 'C' ? 0.21 * W : seg.type === 'T' ? 0.3 * W : 0.27 * W;
        // spinous processes: level in the neck, steeply downward mid-back, broad and level in the lumbar
        const slope = seg.type === 'C' ? 0.2 * bh : seg.type === 'T' ? (0.55 + Math.sin(prog * Math.PI) * 0.6) * bh : 0.15 * bh;
        const rx = Math.min(3, bh * 0.22);
        g.setAttribute('transform', `translate(${f2(cx)},${f2(cy)}) rotate(${f2(ang)}) scale(${dir},1)`);
        // vertebral body (front)
        g.appendChild(el('rect', { x: f2(gap), y: f2(-h2), width: f2(bw), height: f2(bh), rx: f2(rx) }));
        // arch + spinous process (back)
        const d = `M${f2(gap * 0.4)},${f2(-h2 * 0.78)} L${f2(-pl * 0.36)},${f2(-h2 * 0.86)} `
          + `L${f2(-pl)},${f2(-h2 * 0.2 + slope)} L${f2(-pl * 0.9)},${f2(h2 * 0.42 + slope)} `
          + `L${f2(-pl * 0.36)},${f2(h2 * 0.46)} L${f2(gap * 0.4)},${f2(h2 * 0.4)} Z`;
        g.appendChild(el('path', { d }));
        // intervertebral foramen / facet hint, like the dots in an anatomical drawing
        if (bh > 7) g.appendChild(el('circle', { class: 'hole', cx: f2(-pl * 0.2), cy: f2(-h2 * 0.05), r: f2(Math.max(0.8, bh * 0.11)) }));
      }
      svg.appendChild(g);
      groups.push([g]);
    });
    spine.replaceChildren(svg);
    verts = groups;
    lightSpine(lastProg);
  };
  const lightSpine = (p) => {
    lastProg = p;
    if (!verts.length) return;
    const lit = Math.max(1, Math.round(p * verts.length));
    verts.forEach((gs, i) => gs.forEach((g) => g.classList.toggle('is-lit', i < lit)));
  };
  drawSpine();
  let spineTimer;
  addEventListener('resize', () => { clearTimeout(spineTimer); spineTimer = setTimeout(drawSpine, 120); });
  document.fonts?.ready.then(drawSpine);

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
