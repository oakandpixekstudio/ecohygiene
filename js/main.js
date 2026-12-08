/* =============================================================
   EcoBin Hygiene — Main JavaScript
   Interactive animations, scroll reveal, 3D truck, forms
   ============================================================= */

(function () {
  'use strict';

  const qs  = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, min, max) { return Math.min(Math.max(v, min), max); }
  function map(v, in0, in1, out0, out1) {
    return out0 + ((v - in0) / (in1 - in0)) * (out1 - out0);
  }

  // ── 1. Navigation ──────────────────────────────────────────
  const nav       = qs('#mainNav');
  const hamburger = qs('#hamburger');
  const mobileNav = qs('#mobileNav');
  const hasDarkHero = qs('#heroPhoto') !== null;

  function updateNav() {
    if (!nav) return;
    if (hasDarkHero) {
      const scrolled = window.scrollY > 60;
      nav.classList.toggle('scrolled', scrolled);
      nav.classList.toggle('transparent', !scrolled);
    } else {
      // Subpages without a dark hero get the solid bright nav instantly
      nav.classList.add('scrolled');
      nav.classList.remove('transparent');
    }
  }
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const open = hamburger.classList.toggle('open');
      mobileNav.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', open);
    });
    qsa('.nav-link', mobileNav).forEach(link =>
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', false);
      })
    );
  }

  // ── 2. Parallax on hero photo ──────────────────────────────
  const heroPhoto = qs('#heroPhoto');

  if (heroPhoto) {
    let currentY  = 0;
    let targetY   = 0;
    let rafId     = null;

    function updatePhotoTarget() {
      const scrolled   = window.scrollY;
      const heroEl     = qs('#hero');
      const heroH      = heroEl ? heroEl.offsetHeight : window.innerHeight;
      if (scrolled < heroH) {
        targetY = scrolled * 0.22;
      }
    }

    function animatePhoto() {
      currentY = lerp(currentY, targetY, 0.08);
      heroPhoto.style.transform = `translateY(${currentY.toFixed(2)}px) scale(1.12)`;
      rafId = requestAnimationFrame(animatePhoto);
    }

    window.addEventListener('scroll', updatePhotoTarget, { passive: true });
    animatePhoto();
  }

  // ── 2b. Hero text reveal — staggered clip/slide animation ──
  (function heroReveal() {
    const lines = qsa('[data-hero-reveal]');
    if (!lines.length) return;

    // Stagger each element
    lines.forEach((el, i) => {
      const isHeadline = el.classList.contains('hero-line-inner');
      const delay = isHeadline ? 0.5 + i * 0.12 : 0.9 + i * 0.1;
      const duration = isHeadline ? 1.2 : 0.8;
      const easing = 'cubic-bezier(0.19, 1, 0.22, 1)';

      if (isHeadline) {
        // Slide up from 110%
        el.style.transition = `transform ${duration}s ${easing} ${delay}s`;
        // Trigger on next frame
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            el.style.transform = 'translateY(0)';
          });
        });
      } else {
        // Fade-up for sub-elements
        el.style.transition = `opacity ${duration}s ${easing} ${delay}s, transform ${duration}s ${easing} ${delay}s`;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          });
        });
      }
    });
  })();

  // ── 2c. Magnetic button effect ─────────────────────────────
  qsa('.btn-magnetic').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.25}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transition = 'transform 0.45s cubic-bezier(0.19, 1, 0.22, 1)';
      btn.style.transform = 'translate(0, 0)';
    });
    btn.addEventListener('mouseenter', () => {
      btn.style.transition = 'none';
    });
  });

  // ── 4. Scroll-reveal with IntersectionObserver ─────────────
  const revealEls = qsa('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      }),
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach(el => observer.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // ── 5. Animated stat counters ──────────────────────────────
  const statEls = qsa('.stat-number[data-count]');
  function animateCount(el) {
    const target   = parseInt(el.dataset.count, 10);
    const suffix   = el.dataset.suffix || '';
    const duration = 1800;
    const start    = performance.now();
    function step(now) {
      const progress = clamp((now - start) / duration, 0, 1);
      const eased    = 1 - Math.pow(1 - progress, 3);
      const value    = Math.round(eased * target);
      el.textContent = value >= 1000 ? value.toLocaleString('en-ZA') + suffix : value + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (statEls.length && 'IntersectionObserver' in window) {
    const statObs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) { animateCount(e.target); statObs.unobserve(e.target); } }),
      { threshold: 0.5 }
    );
    statEls.forEach(el => statObs.observe(el));
  }

  // ── 6. Services scroll-spy ─────────────────────────────────
  const serviceNavLinks = qsa('.service-nav-link');
  if (serviceNavLinks.length && 'IntersectionObserver' in window) {
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
    const spyObs = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = '#' + entry.target.id;
          serviceNavLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id));
        }
      }),
      { threshold: 0.3, rootMargin: `-${navH + 60}px 0px -30% 0px` }
    );
    serviceNavLinks.forEach(l => {
      const sec = qs(l.getAttribute('href'));
      if (sec) spyObs.observe(sec);
    });
  }

  // ── 7. Smooth anchor scroll ────────────────────────────────
  qsa('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const target = qs(anchor.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - navH - 16, behavior: 'smooth' });
    });
  });

  // ── 8. Contact form ────────────────────────────────────────
  const contactForm = qs('#contactForm');
  if (contactForm) {
    function validateField(field) {
      const err = field.closest('.form-group')?.querySelector('.form-error');
      const ok  = field.value.trim() !== '';
      field.classList.toggle('error', !ok);
      if (err) err.classList.toggle('visible', !ok);
      return ok;
    }

    qsa('input, textarea, select', contactForm).forEach(f =>
      f.addEventListener('input', () => validateField(f))
    );

    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      let valid = true;
      qsa('[required]', contactForm).forEach(f => { if (!validateField(f)) valid = false; });
      if (!valid) return;

      const btn    = qs('[type="submit"]', contactForm);
      const loader = qs('.btn-loader', contactForm);
      if (btn) btn.disabled = true;
      if (loader) loader.style.display = 'flex';

      await new Promise(r => setTimeout(r, 1200));

      const success = contactForm.parentElement?.querySelector('.form-success');
      if (success) {
        contactForm.style.display = 'none';
        success.style.display = 'block';
      } else {
        alert('Thank you! We\'ll be in touch shortly.');
        contactForm.reset();
        if (btn) btn.disabled = false;
        if (loader) loader.style.display = 'none';
      }
    });
  }

  // ── 9. Multi-step register form ────────────────────────────
  const registerForm = qs('#registerForm');
  if (registerForm) {
    const steps     = qsa('.form-step', registerForm);
    const progSteps = qsa('.prog-step');
    let current     = 0;

    function showStep(n) {
      current = clamp(n, 0, steps.length - 1);
      steps.forEach((s, i) => s.classList.toggle('active', i === current));
      progSteps.forEach((p, i) => {
        p.classList.toggle('active', i === current);
        p.classList.toggle('done',   i < current);
      });
      const wrapper = qs('.register-form-wrapper');
      if (wrapper) {
        const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
        window.scrollTo({ top: wrapper.getBoundingClientRect().top + window.scrollY - navH - 20, behavior: 'smooth' });
      }
    }

    function validateStep(idx) {
      const step = steps[idx];
      if (!step) return true;
      let valid = true;
      qsa('[required]', step).forEach(field => {
        const err = field.closest('.form-group')?.querySelector('.form-error');
        const ok  = field.value.trim() !== '';
        field.classList.toggle('error', !ok);
        if (err) err.classList.toggle('visible', !ok);
        if (!ok) valid = false;
      });
      return valid;
    }

    qsa('[data-next]', registerForm).forEach(btn =>
      btn.addEventListener('click', () => { if (validateStep(current)) showStep(current + 1); })
    );
    qsa('[data-prev]', registerForm).forEach(btn =>
      btn.addEventListener('click', () => showStep(current - 1))
    );

    qsa('input, select, textarea', registerForm).forEach(f =>
      f.addEventListener('input', () => {
        f.classList.remove('error');
        f.closest('.form-group')?.querySelector('.form-error')?.classList.remove('visible');
      })
    );

    // Day selector
    qsa('.day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('.day-btn', btn.closest('.day-selector')).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const inp = qs('input[name="preferred_day"]', registerForm);
        if (inp) inp.value = btn.dataset.day;
      });
    });

    // Radio cards
    qsa('.radio-card').forEach(card => {
      card.addEventListener('click', () => {
        qsa('.radio-card', card.closest('.radio-card-group')).forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      });
    });

    // Signature pad
    const canvas = qs('#signaturePad');
    if (canvas) {
      const ctx  = canvas.getContext('2d');
      const hint = qs('.sig-pad-hint');
      let drawing = false, lastX = 0, lastY = 0;

      function getPos(e) {
        const rect  = canvas.getBoundingClientRect();
        const touch = e.touches ? e.touches[0] : e;
        return {
          x: (touch.clientX - rect.left) * (canvas.width  / rect.width),
          y: (touch.clientY - rect.top)  * (canvas.height / rect.height)
        };
      }
      const startDraw = e => {
        drawing = true;
        const p = getPos(e); lastX = p.x; lastY = p.y;
        if (hint) hint.style.opacity = '0';
      };
      const drawLine = e => {
        if (!drawing) return;
        const p = getPos(e);
        ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = '#0d1a12'; ctx.lineWidth = 2; ctx.lineCap = ctx.lineJoin = 'round';
        ctx.stroke(); lastX = p.x; lastY = p.y;
      };
      const stopDraw = () => { drawing = false; };

      canvas.addEventListener('mousedown',  startDraw);
      canvas.addEventListener('mousemove',  drawLine);
      canvas.addEventListener('mouseup',    stopDraw);
      canvas.addEventListener('mouseleave', stopDraw);
      canvas.addEventListener('touchstart', e => { e.preventDefault(); startDraw(e); }, { passive: false });
      canvas.addEventListener('touchmove',  e => { e.preventDefault(); drawLine(e);  }, { passive: false });
      canvas.addEventListener('touchend',   stopDraw);

      qs('#clearSig')?.addEventListener('click', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (hint) hint.style.opacity = '1';
      });
    }

    // Submission
    registerForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validateStep(current)) return;
      const btn    = qs('#submitBtn');
      const loader = qs('.btn-loader', registerForm);
      if (btn) btn.disabled = true;
      if (loader) loader.style.display = 'flex';
      await new Promise(r => setTimeout(r, 1400));
      const success = qs('#registerSuccess');
      const wrapper = qs('.register-form-wrapper');
      if (wrapper) wrapper.style.display = 'none';
      if (success) { success.classList.add('visible'); success.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
  }

  // ── 10. TC scroll enables checkbox ─────────────────────────
  const tcBox = qs('.tc-scroll-box');
  const tcChk = qs('#agreeTerms');
  if (tcBox && tcChk) {
    tcBox.addEventListener('scroll', () => {
      if (tcBox.scrollHeight - tcBox.scrollTop - tcBox.clientHeight < 24) tcChk.disabled = false;
    });
  }

})();
