'use strict';

document.addEventListener('DOMContentLoaded', () => {
    initNav();
    initCarousel(document.querySelector('.carousel'));
    initContactForm(document.getElementById('contact-form'));

    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
});

/* ---------- Mobile navigation ---------- */
function initNav() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    const setOpen = (open) => {
        toggle.setAttribute('aria-expanded', String(open));
        nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) {
            setOpen(false);
            toggle.focus();
        }
    });
}

/* ---------- Carousel ---------- */
function initCarousel(root) {
    if (!root) return;

    const slides = Array.from(root.querySelectorAll('.slide'));
    const dots = Array.from(root.querySelectorAll('.dot'));
    const track = root.querySelector('.carousel-track');
    const toggleBtn = root.querySelector('[data-action="toggle"]');
    const toggleIcon = toggleBtn.querySelector('span');
    const INTERVAL = 6000;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let current = 0;
    let timer = null;
    // Respect reduced-motion users: don't auto-rotate unless they press play.
    let userPaused = reducedMotion;
    let hoverOrFocus = false;

    function show(index) {
        current = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => {
            const active = i === current;
            slide.hidden = !active;
            slide.classList.toggle('is-active', active);
        });
        dots.forEach((dot, i) => {
            if (i === current) dot.setAttribute('aria-current', 'true');
            else dot.removeAttribute('aria-current');
        });
    }

    function isPlaying() { return timer !== null; }

    function start() {
        if (timer || userPaused || hoverOrFocus) return;
        timer = window.setInterval(() => show(current + 1), INTERVAL);
        // While rotating automatically, don't announce every slide change.
        track.setAttribute('aria-live', 'off');
    }

    function stop() {
        window.clearInterval(timer);
        timer = null;
        track.setAttribute('aria-live', 'polite');
    }

    function updateToggle() {
        const paused = userPaused;
        toggleBtn.setAttribute('aria-label', paused ? 'Play slide show' : 'Pause slide show');
        toggleIcon.className = paused ? 'icon-play' : 'icon-pause';
    }

    root.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;

        const action = btn.dataset.action;
        if (action === 'toggle') {
            userPaused = !userPaused;
            updateToggle();
            if (userPaused) stop();
            else { hoverOrFocus = false; start(); }
            return;
        }
        if (action === 'prev') show(current - 1);
        else if (action === 'next') show(current + 1);
        else if (btn.classList.contains('dot')) show(dots.indexOf(btn));
        else return;

        // Manual navigation pauses auto-rotation (WCAG 2.2.2).
        userPaused = true;
        updateToggle();
        stop();
    });

    // Arrow keys when focus is within the carousel.
    root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            show(current + (e.key === 'ArrowRight' ? 1 : -1));
            userPaused = true;
            updateToggle();
            stop();
        }
    });

    // Pause while the user is reading or interacting.
    const pauseTemp = () => { hoverOrFocus = true; if (isPlaying()) stop(); };
    const resume = () => { hoverOrFocus = false; start(); };
    root.addEventListener('mouseenter', pauseTemp);
    root.addEventListener('mouseleave', resume);
    root.addEventListener('focusin', pauseTemp);
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) resume(); });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop(); else start();
    });

    show(0);
    updateToggle();
    start();
}

/* ---------- Contact form ---------- */
function initContactForm(form) {
    if (!form) return;

    const status = document.getElementById('form-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const PHONE_RE = /^[+()\d\s-]{7,20}$/;

    const rules = {
        name: (v) => (v.trim().length < 2 ? 'Please enter your full name.' : ''),
        email: (v) => {
            if (!v.trim()) return 'Please enter your email address.';
            return EMAIL_RE.test(v.trim()) ? '' : 'Please enter a valid email address, like name@example.com.';
        },
        phone: (v) => (v.trim() && !PHONE_RE.test(v.trim()) ? 'Please enter a valid phone number, or leave it blank.' : ''),
        moveDate: (v) => {
            if (!v) return '';
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return new Date(v + 'T00:00:00') < today ? 'Please choose a date in the future.' : '';
        },
        message: (v) => (v.trim().length < 10 ? 'Please tell us a little about your move (at least 10 characters).' : ''),
        consent: (_v, el) => (el.checked ? '' : 'Please tick the box so we can reply to you.'),
    };

    const errorIds = { name: 'name-error', email: 'email-error', phone: 'phone-error', moveDate: 'date-error', message: 'message-error', consent: 'consent-error' };

    function validateField(el) {
        const rule = rules[el.name];
        if (!rule) return true;
        const msg = rule(el.value, el);
        const errEl = document.getElementById(errorIds[el.name]);
        errEl.textContent = msg;
        errEl.hidden = !msg;
        if (msg) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
        return !msg;
    }

    // Validate on blur, and re-validate as the user fixes an invalid field.
    form.addEventListener('focusout', (e) => { if (e.target.name in rules && e.target.value) validateField(e.target); });
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') validateField(e.target); });
    form.addEventListener('change', (e) => { if (e.target.type === 'checkbox') validateField(e.target); });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        setStatus('', '');

        const fields = Object.keys(rules).map((n) => form.elements[n]);
        const invalid = fields.filter((el) => !validateField(el));
        if (invalid.length) {
            setStatus(`Please correct ${invalid.length === 1 ? 'the highlighted field' : `the ${invalid.length} highlighted fields`}.`, 'is-error');
            invalid[0].focus();
            return;
        }

        // Honeypot filled in: quietly pretend success for bots.
        if (form.elements.website.value) {
            form.reset();
            setStatus('Thank you – your enquiry has been sent.', 'is-success');
            return;
        }

        const data = Object.fromEntries(new FormData(form));
        delete data.website;
        data.consent = true;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
        try {
            const res = await fetch(form.action, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(data),
                credentials: 'same-origin',
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            form.reset();
            setStatus("Thank you – your enquiry has been sent. We'll be in touch within one working day.", 'is-success');
        } catch (err) {
            setStatus('Sorry, we couldn’t send your message just now. Please try again or call us on 0151 496 0123.', 'is-error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send enquiry';
        }
    });

    function setStatus(text, cls) {
        status.textContent = text;
        status.className = 'form-status' + (cls ? ' ' + cls : '');
    }
}
