/* ==========================================================================
   Dang Danh Gia Bao (@vDgb123) - Portfolio Interactive Controller (v3)
   Strict Monochrome Liquid Glass + Fixed 240px Left Sidebar
   Zero dependencies, zero em-dashes, zero personal email.
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : { matches: false };

  // Core DOM hooks
  const themeBtn = document.getElementById('theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  // Sidebar & Mobile Drawer
  const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
  const drawerToggleBtn = document.getElementById('nav-drawer-toggle');
  const sidebarBackdrop = document.querySelector('.sidebar-backdrop');
  const sidebarLinks = Array.from(document.querySelectorAll('.sidebar-nav a'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const railFill = document.getElementById('rail-fill');
  const chapterHudLabel = document.getElementById('chapter-hud-label');
  const chapters = Array.from(document.querySelectorAll('section.chapter[id], .chapter[id]'));
  const reveals = Array.from(document.querySelectorAll('.reveal'));

  // WebGL Utility Controls (sidebar bottom)
  const webglFpsEl = document.getElementById('webgl-fps');
  const orbitToggleBtn = document.getElementById('webgl-orbit-toggle');
  const resetCameraBtn = document.getElementById('webgl-reset');

  // Chapter 02: AI API Index
  const apiGrid = document.getElementById('api-grid');
  const apiSearch = document.getElementById('api-search');
  const apiFilters = Array.from(document.querySelectorAll('.api-filter'));
  const apiCountEl = document.getElementById('api-count');
  const inquirySummary = document.getElementById('inquiry-summary');

  // Chapter 05: Piano Ambient Synthesizer
  const pianoToggleBtn = document.getElementById('piano-toggle');
  const pianoStatusEl = document.getElementById('piano-status');
  const pianoBarsWrap = document.getElementById('piano-bars');
  const pianoBars = pianoBarsWrap
    ? Array.from(pianoBarsWrap.querySelectorAll('.eq-bar'))
    : [];

  // Chapter 06: Direct Contact Copy Buttons
  const copyPhoneBtn = document.getElementById('copy-phone');
  const copyPhoneLabel = document.getElementById('copy-phone-label');
  const copyDiscordBtn = document.getElementById('copy-discord');
  const copyDiscordLabel = document.getElementById('copy-discord-label');
  const copyInquiryBtn = document.getElementById('copy-inquiry');
  const copyInquiryLabel = document.getElementById('copy-inquiry-label');

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------
  function pulseScene(amount) {
    try {
      if (window.VDGBScene && typeof window.VDGBScene.pulseBoost === 'function') {
        window.VDGBScene.pulseBoost(amount);
      }
    } catch (_) {
      // Ignore scene hook failures
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setButtonLabel(btn, explicitLabelEl, text) {
    if (explicitLabelEl) {
      explicitLabelEl.textContent = text;
      return;
    }
    if (!btn) return;
    const named = btn.querySelector('.hud-label, .btn-label, [data-label]');
    if (named) {
      named.textContent = text;
      return;
    }
    const spans = Array.from(btn.querySelectorAll('span')).filter(
      (el) =>
        !el.classList.contains('eq-bar') &&
        el.getAttribute('aria-hidden') !== 'true' &&
        el.textContent.trim().length > 0
    );
    if (spans.length > 0) {
      spans[spans.length - 1].textContent = text;
    } else {
      btn.textContent = text;
    }
  }

  // --------------------------------------------------------------------------
  // 1. Monochrome Theme Toggle (Dark #050506 / Light #F7F7F8)
  // --------------------------------------------------------------------------
  function getInitialTheme() {
    try {
      const saved = localStorage.getItem('vdgb-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (_) {
      // Ignore storage access errors
    }
    const attr = root.dataset.theme || root.getAttribute('data-theme');
    return attr === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme, notifyBurst) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    const isDark = normalized === 'dark';
    root.dataset.theme = normalized;
    root.setAttribute('data-theme', normalized);

    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#050506' : '#F7F7F8');
    }
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.setAttribute(
        'aria-label',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
      const labelTarget = themeBtn.querySelector('.theme-label, [data-label]');
      if (labelTarget) {
        labelTarget.textContent = isDark ? 'Dark' : 'Light';
      }
    }

    try {
      if (window.VDGBScene && typeof window.VDGBScene.setTheme === 'function') {
        window.VDGBScene.setTheme(normalized);
      }
    } catch (_) {
      // Ignore scene hook failures
    }
    if (notifyBurst) {
      pulseScene(0.7);
    }
  }

  applyTheme(getInitialTheme(), false);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next, true);
      try {
        localStorage.setItem('vdgb-theme', next);
      } catch (_) {
        // Ignore storage errors
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. Mobile Left Sidebar Drawer
  // --------------------------------------------------------------------------
  function setDrawerOpen(isOpen) {
    const open = Boolean(isOpen);
    if (sidebar) sidebar.classList.toggle('is-open', open);
    if (sidebarBackdrop) sidebarBackdrop.classList.toggle('is-open', open);
    if (body) body.classList.toggle('nav-open', open);
    if (drawerToggleBtn) {
      drawerToggleBtn.setAttribute('aria-expanded', String(open));
      drawerToggleBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }
  }

  if (drawerToggleBtn) {
    setDrawerOpen(false);
    drawerToggleBtn.addEventListener('click', () => {
      const currentlyOpen = sidebar
        ? sidebar.classList.contains('is-open')
        : body.classList.contains('nav-open');
      setDrawerOpen(!currentlyOpen);
    });
  }

  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener('click', () => setDrawerOpen(false));
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setDrawerOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 960 && body.classList.contains('nav-open')) {
      setDrawerOpen(false);
    }
  });

  // --------------------------------------------------------------------------
  // 3. WebGL Utility HUD (Live FPS, Orbit Toggle, Reset Camera)
  // --------------------------------------------------------------------------
  function updateWebglHud() {
    if (!webglFpsEl) return;
    let stats = null;
    try {
      if (window.VDGBScene && typeof window.VDGBScene.getStats === 'function') {
        stats = window.VDGBScene.getStats();
      }
    } catch (_) {
      stats = null;
    }

    if (stats && typeof stats === 'object') {
      const modeRaw = stats.mode
        ? String(stats.mode).toUpperCase()
        : (stats.webgl ? 'WEBGL' : 'CANVAS2D');
      const fps = Number.isFinite(stats.fps) ? Math.max(0, Math.round(stats.fps)) : 0;
      webglFpsEl.textContent = fps > 0 ? modeRaw + ' \u00b7 ' + fps + ' FPS' : modeRaw + ' \u00b7 READY';
    } else {
      webglFpsEl.textContent = 'WEBGL \u00b7 READY';
    }
  }

  updateWebglHud();
  window.setInterval(updateWebglHud, 500);

  let autoOrbitOn = true;
  function syncOrbitButton(isOn) {
    autoOrbitOn = Boolean(isOn);
    if (!orbitToggleBtn) return;
    orbitToggleBtn.classList.toggle('is-active', autoOrbitOn);
    orbitToggleBtn.setAttribute('aria-pressed', String(autoOrbitOn));
    setButtonLabel(orbitToggleBtn, null, autoOrbitOn ? 'Orbit: On' : 'Orbit: Off');
  }

  syncOrbitButton(true);

  if (orbitToggleBtn) {
    orbitToggleBtn.addEventListener('click', () => {
      let nextState = !autoOrbitOn;
      try {
        if (window.VDGBScene && typeof window.VDGBScene.toggleAutoOrbit === 'function') {
          const result = window.VDGBScene.toggleAutoOrbit();
          if (typeof result === 'boolean') nextState = result;
        }
      } catch (_) {
        // Fallback to local state
      }
      syncOrbitButton(nextState);
      pulseScene(0.3);
    });
  }

  if (resetCameraBtn) {
    let resetTimer = null;
    resetCameraBtn.addEventListener('click', () => {
      try {
        if (window.VDGBScene && typeof window.VDGBScene.resetCamera === 'function') {
          window.VDGBScene.resetCamera();
        }
      } catch (_) {
        // Ignore scene errors
      }
      pulseScene(0.5);
      resetCameraBtn.classList.add('is-active');
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        resetCameraBtn.classList.remove('is-active');
      }, 280);
    });
  }

  // --------------------------------------------------------------------------
  // 4. Chapter Active State Syncing & Smooth Scroll Progress Hairline
  // --------------------------------------------------------------------------
  const CHAPTER_LABELS = {
    hero: '01 \u00b7 OVERVIEW',
    'ai-apis': '02 \u00b7 AI APIS',
    stack: '03 \u00b7 LANGUAGES',
    work: '04 \u00b7 WORK',
    vibe: '05 \u00b7 CULTURE',
    connect: '06 \u00b7 CONTACT'
  };

  let activeChapterId = chapters[0] ? chapters[0].id : 'hero';

  function matchesTarget(el, id) {
    const target = el.getAttribute('data-target') || '';
    const dataNav = el.getAttribute('data-nav') || '';
    const href = el.getAttribute('href') || '';
    return target === id || dataNav === id || href === '#' + id;
  }

  function setActiveChapter(id) {
    if (!id) return;
    activeChapterId = id;

    const allNavItems = [...sidebarLinks, ...railDots, ...navLinks];
    const seen = new Set();
    allNavItems.forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      const active = matchesTarget(el, id);
      el.classList.toggle('is-active', active);
      if (active) {
        el.setAttribute('aria-current', 'true');
      } else {
        el.removeAttribute('aria-current');
      }
    });

    if (chapterHudLabel) {
      chapterHudLabel.textContent = CHAPTER_LABELS[id] || id.toUpperCase();
    }
  }

  // Close drawer on sidebar link click + smooth scroll for buttons with data-target
  sidebarLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetId =
        link.getAttribute('data-target') ||
        (link.getAttribute('href') || '').replace(/^#/, '');
      if (targetId) {
        setActiveChapter(targetId);
      }
      setDrawerOpen(false);
    });
  });

  railDots.forEach((dot) => {
    if (dot.tagName && dot.tagName.toLowerCase() === 'a') return;
    dot.addEventListener('click', () => {
      const targetId = dot.getAttribute('data-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveChapter(targetId);
      }
      setDrawerOpen(false);
    });
  });

  if ('IntersectionObserver' in window && chapters.length > 0) {
    const visibleHeights = new Map();
    const chapterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id;
          if (!id) return;
          if (entry.isIntersecting) {
            visibleHeights.set(id, Math.max(0, entry.intersectionRect.height));
          } else {
            visibleHeights.delete(id);
          }
        });

        let bestId = '';
        let bestHeight = -1;
        visibleHeights.forEach((height, id) => {
          if (height > bestHeight) {
            bestHeight = height;
            bestId = id;
          }
        });
        if (bestId && bestId !== activeChapterId) {
          setActiveChapter(bestId);
        }
      },
      {
        threshold: [0, 0.1, 0.25, 0.4, 0.6, 0.85],
        rootMargin: '-12% 0px -18% 0px'
      }
    );
    chapters.forEach((ch) => chapterObserver.observe(ch));
  }

  setActiveChapter(activeChapterId);

  let railTicking = false;
  function updateRailProgress() {
    if (railFill) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / maxScroll) * 100));
      railFill.style.height = pct.toFixed(2) + '%';
    }
    railTicking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!railTicking) {
        railTicking = true;
        window.requestAnimationFrame(updateRailProgress);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    if (!railTicking) {
      railTicking = true;
      window.requestAnimationFrame(updateRailProgress);
    }
  });
  updateRailProgress();

  // --------------------------------------------------------------------------
  // 5. Chapter 02: Minimal Monochrome AI API Index (26 Models)
  // --------------------------------------------------------------------------
  const CATEGORY_LABELS = {
    frontier: 'Frontier',
    coding: 'Coding',
    vietnam: 'Vietnam',
    multimodal: 'Multimodal'
  };

  const API_CATALOG = [
    // Featured 6 pinned first with quiet "Core" tier label
    {
      id: 'openai-codex',
      name: 'OpenAI Codex',
      slug: 'openai/codex-agent',
      category: 'coding',
      tier: 'Core',
      desc: 'Autonomous software engineering model tuned for multi-file patches, test generation, and terminal workflows.',
      tags: ['openai', 'codex', 'agent', 'coding', 'core']
    },
    {
      id: 'antigravity-agy',
      name: 'Antigravity (AGY)',
      slug: 'google/antigravity-agy',
      category: 'coding',
      tier: 'Core',
      desc: 'Agentic IDE and orchestration runtime for parallel coding tasks, verification pipelines, and full-stack builds.',
      tags: ['agy', 'antigravity', 'google', 'agent', 'ide', 'coding', 'core']
    },
    {
      id: 'deepseek-v3-r1',
      name: 'DeepSeek V3 & R1',
      slug: 'deepseek/v3-r1',
      category: 'frontier',
      tier: 'Core',
      desc: 'High-efficiency general chat and chain-of-thought reasoning endpoints delivering strong math, logic, and code quality.',
      tags: ['deepseek', 'v3', 'r1', 'reasoning', 'llm', 'core']
    },
    {
      id: 'viettel-ai',
      name: 'Viettel AI',
      slug: 'viettel/ai-platform',
      category: 'vietnam',
      tier: 'Core',
      desc: 'Vietnamese-first NLP, speech-to-text, text-to-speech, OCR, and enterprise assistant APIs hosted with low local latency.',
      tags: ['viettel', 'vietnam', 'vn', 'ocr', 'speech', 'nlp', 'core']
    },
    {
      id: 'muse',
      name: 'Muse',
      slug: 'muse/creative-engine',
      category: 'multimodal',
      tier: 'Core',
      desc: 'Expressive multimodal generation engine built for creative media workflows, ideation, and interactive asset pipelines.',
      tags: ['muse', 'creative', 'multimodal', 'media', 'core']
    },
    {
      id: 'xai-grok-3-4',
      name: 'xAI Grok 3 / 4',
      slug: 'xai/grok-3-4',
      category: 'frontier',
      tier: 'Core',
      desc: 'Fast reasoning and real-time knowledge APIs engineered for deep research, technical analysis, and responsive chat.',
      tags: ['xai', 'grok', 'grok3', 'grok4', 'reasoning', 'realtime', 'core']
    },
    // Frontier LLMs
    {
      id: 'openai-gpt-o3',
      name: 'OpenAI GPT-4o / GPT-5 / o3',
      slug: 'openai/gpt-5-o3',
      category: 'frontier',
      tier: 'Frontier',
      desc: 'Omni-modal flagship chat, vision, and o3 reasoning family for production assistants and complex automation.',
      tags: ['openai', 'gpt', 'gpt-4o', 'gpt-5', 'o3', 'reasoning', 'vision']
    },
    {
      id: 'google-gemini-25',
      name: 'Google Gemini 2.5 Pro & Flash',
      slug: 'google/gemini-2.5',
      category: 'frontier',
      tier: 'Frontier',
      desc: 'Long-context reasoning and ultra-fast multimodal Flash endpoints suited for large repositories and real-time UX.',
      tags: ['google', 'gemini', 'pro', 'flash', 'long-context', 'multimodal']
    },
    {
      id: 'anthropic-claude-4',
      name: 'Anthropic Claude 3.7 / 4 & Claude Code',
      slug: 'anthropic/claude-4',
      category: 'frontier',
      tier: 'Frontier',
      desc: 'Deep architectural reasoning, nuanced writing, and agentic codebase editing via Claude API and Claude Code.',
      tags: ['anthropic', 'claude', 'claude-code', 'sonnet', 'opus', 'coding']
    },
    {
      id: 'meta-llama-4',
      name: 'Meta Llama 4',
      slug: 'meta/llama-4',
      category: 'frontier',
      tier: 'Open',
      desc: 'Scalable mixture-of-experts open-weight models routed at high throughput for cost-effective production apps.',
      tags: ['meta', 'llama', 'open-weights', 'moe']
    },
    {
      id: 'perplexity-sonar-pro',
      name: 'Perplexity Sonar Pro',
      slug: 'perplexity/sonar-pro',
      category: 'frontier',
      tier: 'Search',
      desc: 'Live web-grounded answer API with inline citations for research copilots, monitoring, and fact checking.',
      tags: ['perplexity', 'sonar', 'search', 'rag', 'citations']
    },
    {
      id: 'cohere-command-a',
      name: 'Cohere Command A',
      slug: 'cohere/command-a',
      category: 'frontier',
      tier: 'Enterprise',
      desc: 'Enterprise-grade retrieval, reranking, and tool-use model optimized for grounded RAG pipelines.',
      tags: ['cohere', 'command', 'rag', 'enterprise', 'rerank']
    },
    {
      id: 'kimi-moonshot',
      name: 'Kimi / Moonshot',
      slug: 'moonshot/kimi',
      category: 'frontier',
      tier: 'Context',
      desc: 'Strong bilingual reasoning and ultra-long document comprehension for dense research and code reviews.',
      tags: ['kimi', 'moonshot', 'long-context', 'reasoning']
    },
    {
      id: 'glm-4',
      name: 'GLM-4',
      slug: 'zhipu/glm-4',
      category: 'frontier',
      tier: 'API',
      desc: 'Fast multilingual chat, tool calling, and structured JSON output endpoints with reliable instruction following.',
      tags: ['glm', 'glm-4', 'zhipu', 'multilingual', 'tools']
    },
    {
      id: 'minimax',
      name: 'MiniMax',
      slug: 'minimax/abab-suite',
      category: 'frontier',
      tier: 'Speed',
      desc: 'Low-latency conversational, roleplay, and long-horizon planning APIs with smooth streaming throughput.',
      tags: ['minimax', 'abab', 'streaming', 'chat']
    },
    {
      id: 'mistral-large',
      name: 'Mistral Large',
      slug: 'mistral/large',
      category: 'frontier',
      tier: 'Frontier',
      desc: 'Multilingual flagship model with strong function calling, JSON schemas, and structured generation.',
      tags: ['mistral', 'large', 'function-calling', 'europe']
    },
    // Coding & Agent APIs
    {
      id: 'deepseek-coder',
      name: 'DeepSeek Coder',
      slug: 'deepseek/coder',
      category: 'coding',
      tier: 'Coding',
      desc: 'Repository-level completion, refactoring, and algorithm synthesis tuned for low cost per million tokens.',
      tags: ['deepseek', 'coder', 'code', 'fim', 'refactor']
    },
    {
      id: 'qwen3-coder',
      name: 'Qwen3-Coder',
      slug: 'alibaba/qwen3-coder',
      category: 'coding',
      tier: 'Coding',
      desc: 'Agent-ready coding model with strong polyglot coverage across C++, Rust, C#, Java, TypeScript, and Python.',
      tags: ['qwen', 'qwen3', 'coder', 'alibaba', 'coding']
    },
    {
      id: 'mistral-codestral',
      name: 'Mistral Codestral',
      slug: 'mistral/codestral',
      category: 'coding',
      tier: 'IDE',
      desc: 'Ultra-low-latency fill-in-the-middle autocomplete model built for instant editor suggestions and unit tests.',
      tags: ['mistral', 'codestral', 'fim', 'autocomplete', 'ide']
    },
    {
      id: 'cursor-windsurf-api',
      name: 'Cursor / Windsurf API',
      slug: 'ide/cursor-windsurf',
      category: 'coding',
      tier: 'IDE',
      desc: 'Integrated routing endpoints tailored for AI-native editors, fast diff previews, and multi-agent refactors.',
      tags: ['cursor', 'windsurf', 'ide', 'coding', 'agent']
    },
    // Vietnam AI Ecosystem
    {
      id: 'fpt-ai',
      name: 'FPT.AI',
      slug: 'fpt/ai-suite',
      category: 'vietnam',
      tier: 'VN Cloud',
      desc: 'Vietnamese eKYC, document OCR, natural voice synthesis, and conversational bot APIs for regional products.',
      tags: ['fpt', 'fpt.ai', 'vietnam', 'vn', 'ocr', 'tts']
    },
    {
      id: 'vnpt-ai',
      name: 'VNPT AI',
      slug: 'vnpt/ai-cloud',
      category: 'vietnam',
      tier: 'VN Cloud',
      desc: 'Scalable Vietnamese speech recognition, smart vision, and enterprise automation services with regional routing.',
      tags: ['vnpt', 'vietnam', 'vn', 'asr', 'vision', 'cloud']
    },
    {
      id: 'vinbigdata-vigpt',
      name: 'VinBigData / ViGPT',
      slug: 'vinbigdata/vigpt',
      category: 'vietnam',
      tier: 'VN LLM',
      desc: 'Domain-adapted Vietnamese language models grounded in local culture, law, knowledge, and natural phrasing.',
      tags: ['vinbigdata', 'vigpt', 'vietnam', 'vn', 'llm', 'vietnamese']
    },
    // Multimodal: Image, Video, Audio
    {
      id: 'image-flux-mj-ideogram',
      name: 'Flux Pro / Midjourney / Ideogram',
      slug: 'vision/flux-mj-ideogram',
      category: 'multimodal',
      tier: 'Vision',
      desc: 'Photoreal visuals, stylized art direction, and crisp rendered typography for product mockups and creative assets.',
      tags: ['flux', 'midjourney', 'ideogram', 'image', 'vision', 'design']
    },
    {
      id: 'video-sora-veo-kling',
      name: 'Sora / Veo / Kling / Runway',
      slug: 'video/sora-veo-kling',
      category: 'multimodal',
      tier: 'Video',
      desc: 'Text-to-video and image-to-video motion pipelines for cinematic previews, reels, and storyboard prototyping.',
      tags: ['sora', 'veo', 'kling', 'runway', 'video', 'motion']
    },
    {
      id: 'audio-elevenlabs-suno-whisper',
      name: 'ElevenLabs / Suno / Whisper',
      slug: 'audio/elevenlabs-suno-whisper',
      category: 'multimodal',
      tier: 'Audio',
      desc: 'Studio-grade voice synthesis, AI music composition, and fast multilingual speech transcription APIs.',
      tags: ['elevenlabs', 'suno', 'whisper', 'audio', 'voice', 'music', 'stt']
    }
  ];

  const selectedApiIds = new Set();
  let activeCategory = 'all';
  let searchQuery = '';

  function updateInquirySummary() {
    if (!inquirySummary) return;
    const selectedModels = API_CATALOG.filter((item) => selectedApiIds.has(item.id));
    let message = '';

    if (selectedModels.length === 0) {
      message = [
        'Hi Dang Danh Gia Bao (@vDgb123),',
        '',
        'I would like to inquire about AI API pricing, available plans, and key setup.',
        'Please share details for the models you offer (e.g. OpenAI Codex, Antigravity (AGY), DeepSeek V3 & R1, Viettel AI, Muse, Grok).',
        '',
        'Contact: Phone +84 362 927 723 / Discord vDgb_'
      ].join('\n');
    } else {
      const lines = selectedModels.map(
        (m, idx) => (idx + 1) + '. ' + m.name + ' (' + m.slug + ')'
      );
      message = [
        'Hi Dang Danh Gia Bao (@vDgb123),',
        '',
        'I would like pricing, rate limits, and API key details for these ' +
          selectedModels.length +
          ' selected model' +
          (selectedModels.length === 1 ? '' : 's') +
          ':',
        ...lines,
        '',
        'Usage / volume notes: [describe expected monthly requests or use case]',
        'Contact: Phone +84 362 927 723 / Discord vDgb_'
      ].join('\n');
    }

    const tag = inquirySummary.tagName ? inquirySummary.tagName.toLowerCase() : '';
    if (tag === 'textarea' || tag === 'input') {
      inquirySummary.value = message;
    } else {
      inquirySummary.textContent = message;
    }
  }

  function getFilteredApis() {
    const q = searchQuery.trim().toLowerCase();
    return API_CATALOG.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.name,
        item.slug,
        item.desc,
        item.tier,
        item.category,
        CATEGORY_LABELS[item.category] || '',
        item.tags.join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function updateApiCount(filteredLength) {
    if (!apiCountEl) return;
    const selectedSuffix =
      selectedApiIds.size > 0
        ? ' \u00b7 ' + selectedApiIds.size + ' selected'
        : '';
    apiCountEl.textContent =
      'Showing ' + filteredLength + ' / ' + API_CATALOG.length + ' APIs' + selectedSuffix;
  }

  function renderApiGrid() {
    if (!apiGrid) return;
    const filtered = getFilteredApis();
    updateApiCount(filtered.length);

    if (filtered.length === 0) {
      apiGrid.innerHTML =
        '<div class="api-empty glass-card reveal is-visible">' +
        '<p class="api-desc">No APIs match your current search. Clear the filter to view all 26 models.</p>' +
        '<button class="api-select-btn" type="button" data-reset-filters="true">Reset Filters</button>' +
        '</div>';
      return;
    }

    apiGrid.innerHTML = filtered
      .map((item) => {
        const isSelected = selectedApiIds.has(item.id);
        const catLabel = CATEGORY_LABELS[item.category] || item.category;
        const selectedClass = isSelected ? ' is-selected' : '';
        const btnLabel = isSelected ? '\u2713 Selected' : '+ Select';

        return (
          '<article class="api-card glass-card reveal is-visible' +
          selectedClass +
          '" data-id="' +
          escapeHtml(item.id) +
          '" data-cat="' +
          escapeHtml(item.category) +
          '">' +
          '<div class="api-card-top">' +
          '<h3 class="api-name">' +
          escapeHtml(item.name) +
          '</h3>' +
          '<span class="api-tier">' +
          escapeHtml(item.tier) +
          '</span>' +
          '</div>' +
          '<p class="api-slug">' +
          escapeHtml(item.slug) +
          '</p>' +
          '<p class="api-desc">' +
          escapeHtml(item.desc) +
          '</p>' +
          '<div class="api-card-foot">' +
          '<span class="api-cat-tag">' +
          escapeHtml(catLabel) +
          '</span>' +
          '<button class="api-select-btn' +
          selectedClass +
          '" type="button" aria-pressed="' +
          String(isSelected) +
          '" data-select-id="' +
          escapeHtml(item.id) +
          '">' +
          btnLabel +
          '</button>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function toggleApiSelection(id) {
    if (!id) return;
    const isNowSelected = !selectedApiIds.has(id);
    if (isNowSelected) {
      selectedApiIds.add(id);
    } else {
      selectedApiIds.delete(id);
    }

    if (apiGrid) {
      const card = apiGrid.querySelector('.api-card[data-id="' + id + '"]');
      if (card) {
        card.classList.toggle('is-selected', isNowSelected);
        const btn = card.querySelector('.api-select-btn');
        if (btn) {
          btn.classList.toggle('is-selected', isNowSelected);
          btn.setAttribute('aria-pressed', String(isNowSelected));
          btn.textContent = isNowSelected ? '\u2713 Selected' : '+ Select';
        }
      }
    }

    updateApiCount(getFilteredApis().length);
    updateInquirySummary();
    pulseScene(0.4);
  }

  if (apiGrid) {
    apiGrid.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (target.closest('[data-reset-filters]')) {
        searchQuery = '';
        activeCategory = 'all';
        if (apiSearch) apiSearch.value = '';
        apiFilters.forEach((btn) => {
          const isAll = (btn.getAttribute('data-cat') || '') === 'all';
          btn.classList.toggle('is-active', isAll);
          btn.setAttribute('aria-selected', String(isAll));
        });
        renderApiGrid();
        pulseScene(0.25);
        return;
      }

      const selectBtn = target.closest('.api-select-btn');
      if (selectBtn) {
        const card = selectBtn.closest('.api-card');
        const id =
          selectBtn.getAttribute('data-select-id') ||
          (card ? card.getAttribute('data-id') : '');
        toggleApiSelection(id);
        return;
      }

      if (!target.closest('a, button, input, textarea')) {
        const card = target.closest('.api-card');
        if (card) toggleApiSelection(card.getAttribute('data-id'));
      }
    });
  }

  if (apiSearch) {
    apiSearch.addEventListener('input', () => {
      searchQuery = apiSearch.value || '';
      renderApiGrid();
    });
  }

  apiFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-cat') || 'all';
      apiFilters.forEach((other) => {
        const active = other === btn;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', String(active));
      });
      renderApiGrid();
      pulseScene(0.25);
    });
  });

  renderApiGrid();
  updateInquirySummary();

  // --------------------------------------------------------------------------
  // 6. Chapter 05: Gentle Web Audio Piano Waltz Synthesizer + 12-Bar EQ
  // --------------------------------------------------------------------------
  const PIANO_PROGRESSION = [
    [52, 59, 64, 67, 71, 67],
    [48, 55, 60, 64, 67, 71],
    [43, 50, 55, 59, 62, 67],
    [47, 54, 59, 63, 66, 63],
    [45, 52, 57, 60, 64, 71],
    [48, 55, 60, 64, 67, 72],
    [52, 59, 64, 67, 76, 71],
    [50, 57, 62, 66, 69, 66]
  ];

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  let pianoPlaying = false;
  let audioCtx = null;
  let masterGain = null;
  let analyserNode = null;
  let analyserData = null;
  let noteTimer = null;
  let eqRafId = null;
  let barIndex = 0;
  let stepIndex = 0;
  const barEnergies = new Float32Array(12);
  const currentBarHeights = new Float32Array(12);

  function setPianoUi(isPlaying, statusText) {
    if (pianoToggleBtn) {
      pianoToggleBtn.classList.toggle('is-active', isPlaying);
      pianoToggleBtn.classList.toggle('is-playing', isPlaying);
      pianoToggleBtn.setAttribute('aria-pressed', String(isPlaying));
      pianoToggleBtn.setAttribute(
        'aria-label',
        isPlaying ? 'Pause ambient piano visualizer' : 'Play ambient piano visualizer'
      );
      setButtonLabel(pianoToggleBtn, null, isPlaying ? 'Pause Piano' : 'Play Piano');
      const iconPath = pianoToggleBtn.querySelector('svg path');
      if (iconPath) {
        iconPath.setAttribute(
          'd',
          isPlaying
            ? 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z'
            : 'M8 5.5v13l11-6.5-11-6.5Z'
        );
      }
    }
    if (pianoBarsWrap) {
      pianoBarsWrap.classList.toggle('is-playing', isPlaying);
    }
    if (pianoStatusEl && statusText) {
      pianoStatusEl.textContent = statusText;
    }
  }

  function resetPianoBars() {
    for (let i = 0; i < 12; i += 1) {
      barEnergies[i] = 0;
      currentBarHeights[i] = 0;
    }
    pianoBars.forEach((bar) => {
      bar.style.height = '';
      bar.style.opacity = '';
    });
  }

  function triggerPianoNote(midi, isBass) {
    const mappedBar = Math.max(0, Math.min(11, Math.floor(((midi - 43) / 34) * 11)));
    const boost = isBass ? 0.92 : 0.72 + Math.random() * 0.22;
    barEnergies[mappedBar] = Math.min(1, barEnergies[mappedBar] + boost);
    if (mappedBar > 0) barEnergies[mappedBar - 1] = Math.min(1, barEnergies[mappedBar - 1] + boost * 0.48);
    if (mappedBar < 11) barEnergies[mappedBar + 1] = Math.min(1, barEnergies[mappedBar + 1] + boost * 0.48);

    if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;

    try {
      const now = audioCtx.currentTime;
      const freq = midiToFreq(midi);
      const decay = isBass ? 2.4 : 1.55;
      const peak = isBass ? 0.26 : 0.16;

      const oscMain = audioCtx.createOscillator();
      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, now);

      const oscHarm = audioCtx.createOscillator();
      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(freq * 2, now);

      const harmGain = audioCtx.createGain();
      harmGain.gain.setValueAtTime(isBass ? 0.16 : 0.12, now);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isBass ? 920 : 1650, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + decay);

      const env = audioCtx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.022);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      oscMain.connect(filter);
      oscHarm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(env);
      env.connect(masterGain);

      oscMain.start(now);
      oscHarm.start(now);
      oscMain.stop(now + decay + 0.05);
      oscHarm.stop(now + decay + 0.05);
    } catch (_) {
      // Ignore Web Audio synthesis errors
    }
  }

  function stepPianoSequencer() {
    if (!pianoPlaying) return;
    const chord = PIANO_PROGRESSION[barIndex];
    triggerPianoNote(chord[stepIndex], stepIndex === 0);
    stepIndex += 1;
    if (stepIndex >= chord.length) {
      stepIndex = 0;
      barIndex = (barIndex + 1) % PIANO_PROGRESSION.length;
    }
  }

  function animatePianoBars(timestamp) {
    if (!pianoPlaying) {
      eqRafId = null;
      return;
    }

    let freqAvailable = false;
    if (analyserNode && analyserData && audioCtx && audioCtx.state === 'running') {
      try {
        analyserNode.getByteFrequencyData(analyserData);
        let sum = 0;
        for (let i = 0; i < 16; i += 1) sum += analyserData[i];
        freqAvailable = sum > 20;
      } catch (_) {
        freqAvailable = false;
      }
    }

    const t = timestamp * 0.0028;
    const count = Math.min(12, pianoBars.length);
    for (let i = 0; i < count; i += 1) {
      barEnergies[i] *= 0.94;
      const ambientWave =
        0.34 + 0.2 * Math.sin(t * 1.25 + i * 0.58) + 0.12 * Math.cos(t * 1.9 - i * 0.36);
      let target = Math.max(barEnergies[i], ambientWave);

      if (freqAvailable) {
        const bin = Math.min(analyserData.length - 1, i * 2 + 1);
        const audioLevel = analyserData[bin] / 255;
        target = Math.max(target, audioLevel * 1.15 + 0.16);
      }

      target = Math.max(0.25, Math.min(0.95, target));
      currentBarHeights[i] += (target - currentBarHeights[i]) * 0.26;

      pianoBars[i].style.height = Math.round(currentBarHeights[i] * 100) + '%';
      pianoBars[i].style.opacity = (0.58 + currentBarHeights[i] * 0.42).toFixed(2);
    }

    eqRafId = window.requestAnimationFrame(animatePianoBars);
  }

  function startPiano() {
    if (pianoPlaying) return;
    pianoPlaying = true;
    barIndex = 0;
    stepIndex = 0;
    let audioReady = false;

    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        if (!audioCtx || audioCtx.state === 'closed') {
          audioCtx = new AudioCtor();
          masterGain = audioCtx.createGain();
          masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);

          const delay = audioCtx.createDelay(0.6);
          delay.delayTime.setValueAtTime(0.28, audioCtx.currentTime);
          const feedback = audioCtx.createGain();
          feedback.gain.setValueAtTime(0.24, audioCtx.currentTime);
          const wetGain = audioCtx.createGain();
          wetGain.gain.setValueAtTime(0.22, audioCtx.currentTime);

          analyserNode = audioCtx.createAnalyser();
          analyserNode.fftSize = 64;
          analyserData = new Uint8Array(analyserNode.frequencyBinCount);

          masterGain.connect(analyserNode);
          masterGain.connect(delay);
          delay.connect(feedback);
          feedback.connect(delay);
          delay.connect(wetGain);
          wetGain.connect(analyserNode);
          analyserNode.connect(audioCtx.destination);
        }

        if (audioCtx.state === 'suspended') {
          const resumePromise = audioCtx.resume();
          if (resumePromise && typeof resumePromise.catch === 'function') {
            resumePromise.catch(() => {
              if (pianoPlaying) {
                setPianoUi(true, 'Visual Only \u00b7 Audio blocked by browser');
              }
            });
          }
        }

        if (masterGain && audioCtx) {
          const now = audioCtx.currentTime;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
          masterGain.gain.linearRampToValueAtTime(0.14, now + 0.25);
        }
        audioReady = true;
      }
    } catch (_) {
      audioReady = false;
    }

    setPianoUi(
      true,
      audioReady
        ? 'Playing \u00b7 Ambient Piano Waltz'
        : 'Visual Only \u00b7 Web Audio unavailable'
    );

    stepPianoSequencer();
    noteTimer = window.setInterval(stepPianoSequencer, 340);
    if (!eqRafId) {
      eqRafId = window.requestAnimationFrame(animatePianoBars);
    }
    pulseScene(0.5);
  }

  function stopPiano() {
    pianoPlaying = false;
    if (noteTimer) {
      window.clearInterval(noteTimer);
      noteTimer = null;
    }
    if (eqRafId) {
      window.cancelAnimationFrame(eqRafId);
      eqRafId = null;
    }

    try {
      if (audioCtx && masterGain && audioCtx.state === 'running') {
        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
        const ctxRef = audioCtx;
        window.setTimeout(() => {
          if (!pianoPlaying && ctxRef && ctxRef.state === 'running') {
            ctxRef.suspend().catch(() => {});
          }
        }, 220);
      }
    } catch (_) {
      // Ignore teardown errors
    }

    resetPianoBars();
    setPianoUi(false, 'Muted \u00b7 Tap Play for ambient piano');
  }

  if (pianoToggleBtn) {
    setPianoUi(
      false,
      pianoStatusEl ? pianoStatusEl.textContent : 'Muted \u00b7 Tap Play for ambient piano'
    );
    pianoToggleBtn.addEventListener('click', () => {
      if (pianoPlaying) {
        stopPiano();
      } else {
        startPiano();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 7. Chapter 06: Direct Connect Copy Buttons (Clipboard + Fallback)
  // --------------------------------------------------------------------------
  async function copyText(text) {
    const value = String(text || '');
    if (!value) return false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_) {
      // Fallback below
    }

    let ok = false;
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, value.length);
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {
      ok = false;
    }
    return ok;
  }

  function bindCopyButton(btn, labelEl, getText) {
    if (!btn) return;
    const defaultLabel = labelEl ? labelEl.textContent : btn.textContent;
    let resetTimer = null;

    btn.addEventListener('click', async () => {
      const copied = await copyText(getText());
      btn.classList.add('is-copied');
      setButtonLabel(btn, labelEl, copied ? 'Copied!' : 'Copy failed');
      pulseScene(0.5);

      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        setButtonLabel(btn, labelEl, defaultLabel);
      }, 2000);
    });
  }

  bindCopyButton(copyPhoneBtn, copyPhoneLabel, () => {
    if (!copyPhoneBtn) return '+84362927723';
    return (
      copyPhoneBtn.getAttribute('data-copy') ||
      copyPhoneBtn.getAttribute('data-phone') ||
      '+84362927723'
    );
  });

  bindCopyButton(copyDiscordBtn, copyDiscordLabel, () => {
    if (!copyDiscordBtn) return 'vDgb_';
    return copyDiscordBtn.getAttribute('data-copy') || 'vDgb_';
  });

  bindCopyButton(copyInquiryBtn, copyInquiryLabel, () => {
    if (!inquirySummary) return '';
    const tag = inquirySummary.tagName ? inquirySummary.tagName.toLowerCase() : '';
    return tag === 'textarea' || tag === 'input'
      ? inquirySummary.value
      : inquirySummary.textContent;
  });

  // --------------------------------------------------------------------------
  // 8. Calm Liquid Glass Specular Sheen (--mx / --my only; zero tilt/jitter)
  // --------------------------------------------------------------------------
  if (finePointerQuery.matches && !reducedMotionQuery.matches) {
    let activeSpotEl = null;
    let latestX = 0;
    let latestY = 0;
    let pointerRaf = false;

    function flushSheen() {
      pointerRaf = false;
      if (!activeSpotEl || !activeSpotEl.isConnected) return;
      const rect = activeSpotEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      activeSpotEl.style.setProperty('--mx', (latestX - rect.left).toFixed(1) + 'px');
      activeSpotEl.style.setProperty('--my', (latestY - rect.top).toFixed(1) + 'px');
    }

    document.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        const target = event.target instanceof Element ? event.target : null;
        activeSpotEl = target ? target.closest('.glass-card, .api-card') : null;
        if (!activeSpotEl) return;
        latestX = event.clientX;
        latestY = event.clientY;
        if (!pointerRaf) {
          pointerRaf = true;
          window.requestAnimationFrame(flushSheen);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      activeSpotEl = null;
    });
  }

  // --------------------------------------------------------------------------
  // 9. Scroll Reveal Choreography
  // --------------------------------------------------------------------------
  if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => revealObserver.observe(el));
  }
})();
