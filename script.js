/**
 * Зелёный круг — interactivity
 * - Mobile nav
 * - Sound toggle (Web Audio API, 3+ sounds)
 * - Modal open/close + focus handling
 * - Form validation + submit feedback
 */
(() => {
  'use strict';

  // ---------------------------
  // Helpers
  // ---------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // ---------------------------
  // Header scroll
  // ---------------------------
  const header = $('#site-header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------------------------
  // Mobile nav
  // ---------------------------
  const navToggle = $('#nav-toggle');
  const mainNav = $('#main-nav');

  function openNav() {
    if (!navToggle || !mainNav) return;
    mainNav.classList.add('open');
    navToggle.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Закрыть меню');
  }

  function closeNav() {
    if (!navToggle || !mainNav) return;
    mainNav.classList.remove('open');
    navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Открыть меню');
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.contains('open');
      if (isOpen) {
        closeNav();
      } else {
        openNav();
        playSound('click');
      }
    });

    // Close menu when clicking a nav link
    $$('.nav-link', mainNav).forEach((link) => {
      link.addEventListener('click', () => {
        closeNav();
      });
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!mainNav.classList.contains('open')) return;
      const within = mainNav.contains(e.target) || navToggle.contains(e.target);
      if (!within) closeNav();
    });

    // Reset on resize to desktop
    let resizeTimer;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth > 980) {
          closeNav();
        }
      }, 100);
    });
  }

  // ---------------------------
  // Sound system (Web Audio API)
  // ---------------------------
  const soundToggle = $('#sound-toggle');
  const soundLabel = $('#sound-label');
  let soundEnabled = false;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function setSoundUI(enabled) {
    if (!soundToggle) return;
    soundToggle.setAttribute('aria-pressed', String(enabled));
    soundToggle.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
    soundToggle.setAttribute('title', enabled ? 'Выключить звук' : 'Включить звук');
    if (soundLabel) soundLabel.textContent = enabled ? 'Звук вкл.' : 'Звук выкл.';
  }

  function playTone({ freq = 440, duration = 0.12, type = 'sine', volume = 0.12, attack = 0.01, release = 0.06, slideTo = null, delay = 0 }) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise({ duration = 0.12, volume = 0.05, delay = 0, highpass = 900 }) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  /**
   * Sound names:
   * - click: soft UI pop
   * - open: gentle rising chime (modal open)
   * - close: soft downward tone (modal close)
   * - success: pleasant two-note confirmation
   */
  function playSound(name) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    try {
      switch (name) {
        case 'click':
          // Soft pop: short noise + low sine
          playNoise({ duration: 0.05, volume: 0.035, highpass: 1200 });
          playTone({ freq: 520, slideTo: 260, duration: 0.08, type: 'sine', volume: 0.08, attack: 0.005, release: 0.05 });
          break;
        case 'open':
          // Gentle rising chime
          playTone({ freq: 392, duration: 0.16, type: 'sine', volume: 0.07, attack: 0.01 });
          playTone({ freq: 587.33, duration: 0.22, type: 'sine', volume: 0.075, attack: 0.01, delay: 0.07 });
          playTone({ freq: 784, duration: 0.26, type: 'sine', volume: 0.045, attack: 0.01, delay: 0.14 });
          break;
        case 'close':
          // Soft downward tone
          playTone({ freq: 520, slideTo: 280, duration: 0.14, type: 'sine', volume: 0.06, attack: 0.008 });
          break;
        case 'success':
          // Pleasant confirmation: two-note chordy chime
          playTone({ freq: 523.25, duration: 0.2, type: 'sine', volume: 0.08, attack: 0.01, delay: 0 });
          playTone({ freq: 659.25, duration: 0.22, type: 'sine', volume: 0.075, attack: 0.01, delay: 0.08 });
          playTone({ freq: 783.99, duration: 0.34, type: 'sine', volume: 0.085, attack: 0.01, delay: 0.16 });
          playTone({ freq: 1046.5, duration: 0.28, type: 'sine', volume: 0.03, attack: 0.01, delay: 0.22 });
          break;
        default:
          playTone({ freq: 440, duration: 0.1, type: 'sine', volume: 0.06 });
      }
    } catch (_) {
      // Audio failures should never break the page
    }
  }

  function updateSoundUI() {
    setSoundUI(soundEnabled);
  }

  if (soundToggle) {
    updateSoundUI();
    soundToggle.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      updateSoundUI();
      if (soundEnabled) {
        ensureAudio();
        playSound('click');
      }
    });
  }

  // ---------------------------
  // Modal
  // ---------------------------
  const modal = $('#join-modal');
  const modalOverlay = $('#modal-overlay');
  const modalClose = $('#modal-close');
  const successClose = $('#success-close');
  const modalFormWrap = $('#modal-form-wrap');
  const modalSuccess = $('#modal-success');
  const openButtons = $$('[data-open-modal]');
  const form = $('#join-form');
  const activitySelect = $('#activity');
  const successSummary = $('#success-summary');

  let lastFocusedEl = null;

  function getFocusable(container) {
    return $$(
      'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      container
    ).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
  }

  function resetFormState() {
    if (!form) return;
    form.reset();
    $$('.field-error', form).forEach((el) => { el.textContent = ''; });
    $$('.form-input', form).forEach((el) => el.classList.remove('has-error'));
  }

  function showForm() {
    if (modalFormWrap) modalFormWrap.classList.remove('hidden');
    if (modalSuccess) modalSuccess.classList.remove('show');
  }

  function showSuccess(data) {
    if (modalFormWrap) modalFormWrap.classList.add('hidden');
    if (modalSuccess) modalSuccess.classList.add('show');
    if (successSummary) {
      const safe = (v) => String(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
      const name = safe(data.name || '');
      const activity = safe(data.activity || 'Любая акция');
      successSummary.innerHTML =
        '<p><strong>Имя:</strong> ' + name + '</p>' +
        '<p><strong>Активность:</strong> ' + activity + '</p>' +
        '<p><strong>Статус:</strong> заявка передана куратору</p>';
    }
  }

  function openModal(preselectedActivity) {
    if (!modal) return;
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    showForm();
    resetFormState();

    if (preselectedActivity && activitySelect) {
      const match = Array.from(activitySelect.options).find((o) => o.value === preselectedActivity);
      if (match) activitySelect.value = preselectedActivity;
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    playSound('open');

    // Focus first field
    window.setTimeout(() => {
      const nameInput = $('#name', modal);
      if (nameInput) nameInput.focus({ preventScroll: true });
    }, 60);
  }

  function closeModal(playCloseSound) {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');

    if (playCloseSound) playSound('close');

    // Restore focus
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus({ preventScroll: true });
    }
  }

  openButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const activity = btn.getAttribute('data-activity') || '';
      // If it's a nav link inside mobile menu, close menu is handled separately
      closeNav();
      openModal(activity);
    });
  });

  if (modalOverlay) {
    modalOverlay.addEventListener('click', () => closeModal(true));
  }
  if (modalClose) {
    modalClose.addEventListener('click', () => closeModal(true));
  }
  if (successClose) {
    successClose.addEventListener('click', () => closeModal(true));
  }

  // Escape and focus trap
  document.addEventListener('keydown', (e) => {
    if (!modal || !modal.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal(true);
      return;
    }

    if (e.key === 'Tab') {
      const focusable = getFocusable(modal);
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !modal.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });

  // ---------------------------
  // Form validation & submit
  // ---------------------------
  function setError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message || '';
  }

  function markError(input, hasError) {
    if (!input) return;
    input.classList.toggle('has-error', !!hasError);
  }

  function clearFieldError(input, errorId) {
    if (input) markError(input, false);
    setError(errorId, '');
  }

  if (form) {
    const nameInput = $('#name');
    const contactInput = $('#contact');
    const consentInput = $('#consent');

    // Clear errors on input
    if (nameInput) nameInput.addEventListener('input', () => clearFieldError(nameInput, 'err-name'));
    if (contactInput) contactInput.addEventListener('input', () => clearFieldError(contactInput, 'err-contact'));
    if (consentInput) consentInput.addEventListener('change', () => setError('err-consent', ''));

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      let ok = true;
      const nameVal = nameInput ? nameInput.value.trim() : '';
      const contactVal = contactInput ? contactInput.value.trim() : '';
      const consentVal = consentInput ? consentInput.checked : false;
      const activityVal = activitySelect ? activitySelect.value : 'Любая акция';

      // Name
      if (!nameVal) {
        setError('err-name', 'Пожалуйста, напишите ваше имя.');
        markError(nameInput, true);
        ok = false;
      } else if (nameVal.length < 2) {
        setError('err-name', 'Имя слишком короткое.');
        markError(nameInput, true);
        ok = false;
      } else {
        clearFieldError(nameInput, 'err-name');
      }

      // Contact
      if (!contactVal) {
        setError('err-contact', 'Укажите телефон или ник в мессенджере, чтобы куратор мог ответить.');
        markError(contactInput, true);
        ok = false;
      } else if (contactVal.length < 5) {
        setError('err-contact', 'Похоже, контакт слишком короткий. Проверьте, пожалуйста.');
        markError(contactInput, true);
        ok = false;
      } else {
        clearFieldError(contactInput, 'err-contact');
      }

      // Consent
      if (!consentVal) {
        setError('err-consent', 'Нужно согласие на передачу заявки куратору.');
        ok = false;
      } else {
        setError('err-consent', '');
      }

      if (!ok) {
        playSound('click');
        // Focus first invalid field
        const firstInvalid = $('.form-input.has-error', form) || (!consentVal ? consentInput : null);
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus({ preventScroll: false });
        }
        return;
      }

      // "Send" - no real backend. Show success and note that it goes to curator.
      const payload = {
        name: nameVal,
        contact: contactVal,
        activity: activityVal,
        message: ($('#message') ? $('#message').value.trim() : ''),
        submittedAt: new Date().toISOString()
      };

      // Store locally as a harmless demo record (no external transmission)
      try {
        const key = 'green-circle-requests';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.push(payload);
        localStorage.setItem(key, JSON.stringify(existing.slice(-20)));
      } catch (_) {
        // ignore storage errors
      }

      showSuccess(payload);
      playSound('success');

      // Move focus to success close button
      window.setTimeout(() => {
        if (successClose) successClose.focus({ preventScroll: true });
      }, 60);
    });
  }

  // ---------------------------
  // Click sounds for buttons/links
  // ---------------------------
  // Add a gentle click sound to primary interactive elements (when sound is on)
  const clickTargets = $$('button:not([data-open-modal]):not(#sound-toggle):not(#modal-close):not(#success-close):not(#nav-toggle), .nav-link:not([data-open-modal]), .card-link:not([data-open-modal]), .btn-outline:not([data-open-modal])');
  clickTargets.forEach((el) => {
    el.addEventListener('click', () => {
      // avoid double-playing on form submit button (handled there)
      if (el.id === 'submit-btn') return;
      playSound('click');
    });
  });

  // Also play click for open-modal buttons on pointerdown? No - we play open. 
  // But nav toggle/open already handled.

  // ---------------------------
  // Small enhancement: reveal on scroll (gentle)
  // ---------------------------
  const revealItems = $$('.activity-card, .story-card, .about-point, .stat');
  revealItems.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(14px)';
    el.style.transition = 'opacity 500ms ease, transform 500ms ease, box-shadow 220ms cubic-bezier(0.2, 0.8, 0.2, 1)';
  });

  function revealEl(el) {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    // Clear inline transform/opacity after transition so CSS hover effects work
    const cleanup = () => {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.transition = '';
      el.removeEventListener('transitionend', cleanup);
    };
    el.addEventListener('transitionend', cleanup);
    // Fallback cleanup
    window.setTimeout(cleanup, 700);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          revealEl(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealItems.forEach((el) => io.observe(el));
  } else {
    // Fallback: show everything
    revealItems.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.transition = '';
    });
  }
})();

