/* ==========================================================================
   Dang Danh Gia Bao (@vDgb123) - Portfolio Interactions
   Theme toggle, scroll chapter sync, reveal choreography, capability tabs,
   and 1-click Copy Phone button.
   ========================================================================== */
(function () {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const railFill = document.getElementById('rail-fill');
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const chapters = Array.from(document.querySelectorAll('.chapter'));
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const capCards = Array.from(document.querySelectorAll('.cap-card'));
  const copyBtn = document.getElementById('copy-phone');
  const copyLabel = document.getElementById('copy-phone-label');

  // 1. Persisted Light / Dark theme toggle
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#080E17' : '#ECF4FB');
  }

  try {
    const saved = localStorage.getItem('vdgb-theme');
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    }
  } catch (_) {
    // ignore storage errors in strict sandboxes
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('vdgb-theme', next);
      } catch (_) {
        // ignore
      }
    });
  }

  // 2. Smooth click-to-scroll on right chapter rail
  railDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetId = dot.getAttribute('data-target');
      const el = targetId ? document.getElementById(targetId) : null;
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 3. IntersectionObserver for active chapter rail & nav highlighting
  const chapterToNav = {
    origin: 'origin',
    web: 'web',
    engines: 'engines',
    'ai-assets': 'engines',
    connect: 'connect'
  };

  function setActiveChapter(id) {
    railDots.forEach((dot) => {
      dot.classList.toggle('is-active', dot.getAttribute('data-target') === id);
    });
    const navKey = chapterToNav[id] || 'origin';
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-nav') === navKey);
    });
  }

  if ('IntersectionObserver' in window) {
    const chapterObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible && visible.target.id) {
          setActiveChapter(visible.target.id);
        }
      },
      { threshold: [0.25, 0.5, 0.75] }
    );
    chapters.forEach((ch) => chapterObserver.observe(ch));

    // Staggered reveal on scroll
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -28px 0px' }
    );
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Sync rail fill height smoothly via rAF (no heavy scroll layout churn)
  let progressTicking = false;
  function updateRailFill() {
    if (railFill) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / max) * 100));
      railFill.style.height = pct.toFixed(2) + '%';
    }
    progressTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!progressTicking) {
      progressTicking = true;
      requestAnimationFrame(updateRailFill);
    }
  }, { passive: true });
  updateRailFill();

  // 4. Interactive discipline filter tabs in Chapter 04
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter') || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      capCards.forEach((card) => {
        const cat = card.getAttribute('data-cat');
        const dimmed = filter !== 'all' && cat !== filter;
        card.classList.toggle('is-dimmed', dimmed);
      });
    });
  });

  // 5. One-click Copy Phone button with accessible feedback
  if (copyBtn && copyLabel) {
    let timer = null;
    copyBtn.addEventListener('click', async () => {
      const phone = copyBtn.getAttribute('data-phone') || '0362927723';
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(phone);
          copied = true;
        }
      } catch (_) {
        copied = false;
      }
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = phone;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          copied = document.execCommand('copy');
        } catch (_) {
          copied = false;
        }
        document.body.removeChild(ta);
      }

      copyBtn.classList.add('is-copied');
      copyLabel.textContent = copied ? 'Copied!' : '0362927723';
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        copyLabel.textContent = 'Copy';
      }, 2200);
    });
  }
})();
