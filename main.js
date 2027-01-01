/* ==========================================================================
   vDgb123 Portfolio v4 — Controller
   Scroll-scrubbed WebGL telemetry, 26 AI APIs ledger, 3D language spotlight,
   audio-reactive ambient piano synth, theme toggle, drawer, and copy buttons.
   ========================================================================== */
(function () {
  'use strict';

  const APIS = [
    // 6 Core user-requested models pinned first
    { id: 'openai-codex', name: 'OpenAI Codex', slug: 'openai/codex-agent', cat: 'coding', core: true, desc: 'Autonomous coding engine for patches, tests, and terminal workflows.' },
    { id: 'antigravity-agy', name: 'Antigravity (AGY)', slug: 'google/antigravity-agy', cat: 'coding', core: true, desc: 'Agentic IDE runtime for parallel coding, verification, and builds.' },
    { id: 'deepseek-v3-r1', name: 'DeepSeek V3 & R1', slug: 'deepseek/v3-r1', cat: 'frontier', core: true, desc: 'High-efficiency general chat and chain-of-thought reasoning endpoints.' },
    { id: 'viettel-ai', name: 'Viettel AI', slug: 'viettel/ai-platform', cat: 'vietnam', core: true, desc: 'Vietnamese-first NLP, speech-to-text, TTS, and OCR with local latency.' },
    { id: 'muse', name: 'Muse', slug: 'muse/creative-engine', cat: 'multimodal', core: true, desc: 'Multimodal creative and world-generation engine for visual workflows.' },
    { id: 'xai-grok', name: 'xAI Grok 3 / 4', slug: 'xai/grok-3-4', cat: 'frontier', core: true, desc: 'Real-time knowledge and fast reasoning APIs for deep research.' },

    // Frontier & Reasoning
    { id: 'openai-gpt', name: 'OpenAI GPT-4o / GPT-5 / o3', slug: 'openai/gpt-5-o3', cat: 'frontier', desc: 'Omni-modal flagship chat, vision, and o3 reasoning family.' },
    { id: 'google-gemini', name: 'Google Gemini 2.5 Pro & Flash', slug: 'google/gemini-2.5', cat: 'frontier', desc: 'Long-context reasoning and ultra-fast multimodal Flash endpoints.' },
    { id: 'anthropic-claude', name: 'Anthropic Claude 3.7 / 4', slug: 'anthropic/claude-4', cat: 'frontier', desc: 'Architectural reasoning, nuanced writing, and Claude Code agent API.' },
    { id: 'meta-llama', name: 'Meta Llama 4', slug: 'meta/llama-4-maverick', cat: 'frontier', desc: 'Open-weights frontier family tuned for high-throughput hosting.' },
    { id: 'perplexity-sonar', name: 'Perplexity Sonar Pro', slug: 'perplexity/sonar-pro', cat: 'frontier', desc: 'Citation-grounded live web search and synthesis endpoint.' },
    { id: 'cohere-command', name: 'Cohere Command A', slug: 'cohere/command-a', cat: 'frontier', desc: 'Enterprise RAG, structured tool use, and multilingual retrieval.' },
    { id: 'kimi-moonshot', name: 'Kimi / Moonshot', slug: 'moonshot/kimi-k2', cat: 'frontier', desc: 'Extended context reasoning for large documents and research.' },
    { id: 'glm-4', name: 'GLM-4 / Zhipu', slug: 'zhipu/glm-4.5', cat: 'frontier', desc: 'Bilingual general intelligence with strong tool-calling speed.' },
    { id: 'minimax', name: 'MiniMax', slug: 'minimax/m1', cat: 'frontier', desc: 'Hybrid attention reasoning and long-sequence dialogue APIs.' },
    { id: 'mistral-large', name: 'Mistral Large', slug: 'mistral/large-latest', cat: 'frontier', desc: 'European flagship model for multilingual reasoning and JSON.' },

    // Coding & Agents
    { id: 'deepseek-coder', name: 'DeepSeek Coder', slug: 'deepseek/coder-v3', cat: 'coding', desc: 'Repository-scale completion, refactoring, and code synthesis.' },
    { id: 'qwen-coder', name: 'Qwen3-Coder', slug: 'qwen/qwen3-coder', cat: 'coding', desc: 'Open coding powerhouse covering C++, Rust, C#, Java, and Web.' },
    { id: 'mistral-codestral', name: 'Mistral Codestral', slug: 'mistral/codestral', cat: 'coding', desc: 'Low-latency fill-in-the-middle code completion endpoint.' },
    { id: 'cursor-windsurf', name: 'Cursor / Windsurf API', slug: 'ide/agent-bridge', cat: 'coding', desc: 'IDE-compatible agent routing keys for fast editor workflows.' },

    // Vietnam & Regional
    { id: 'fpt-ai', name: 'FPT.AI', slug: 'fpt/ai-suite', cat: 'vietnam', desc: 'Vietnamese voice synthesis, ASR, document OCR, and chat APIs.' },
    { id: 'vnpt-ai', name: 'VNPT AI', slug: 'vnpt/smartbot-ocr', cat: 'vietnam', desc: 'Local enterprise chatbot, identity OCR, and language endpoints.' },
    { id: 'vinbigdata-vigpt', name: 'VinBigData / ViGPT', slug: 'vinbigdata/vigpt', cat: 'vietnam', desc: 'Vietnamese domain LLM optimized for legal and local context.' },

    // Creative & Multimodal
    { id: 'flux-midjourney', name: 'Flux Pro / Midjourney / Ideogram', slug: 'image/studio-pack', cat: 'multimodal', desc: 'High-resolution image synthesis, typography, and concept art.' },
    { id: 'sora-veo-kling', name: 'Sora / Veo / Kling / Runway', slug: 'video/gen-suite', cat: 'multimodal', desc: 'Cinematic text-to-video and image-to-video generation endpoints.' },
    { id: 'elevenlabs-suno', name: 'ElevenLabs / Suno / Whisper', slug: 'audio/voice-music', cat: 'multimodal', desc: 'Natural voice cloning, music synthesis, and fast transcription.' }
  ];

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const themeKey = 'vdgb-theme-v4';

  const themeBtn = document.getElementById('theme-toggle');
  const mobileThemeBtn = document.getElementById('mobile-theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const drawerBtn = document.getElementById('nav-drawer-toggle');
  const railFill = document.getElementById('rail-fill');
  const chapterHud = document.getElementById('chapter-hud-label');
  const navItems = Array.from(document.querySelectorAll('.sidebar-nav a'));
  const chapters = Array.from(document.querySelectorAll('.chapter'));
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  const depthEl = document.getElementById('webgl-depth');
  const fpsEl = document.getElementById('webgl-fps');
  const orbitBtn = document.getElementById('webgl-orbit-toggle');
  const resetBtn = document.getElementById('webgl-reset');

  const apiGrid = document.getElementById('api-grid');
  const apiSearch = document.getElementById('api-search');
  const apiFilters = Array.from(document.querySelectorAll('.api-filter'));
  const apiCount = document.getElementById('api-count');
  const selectedStatus = document.getElementById('selected-inline-status');
  const inquirySummary = document.getElementById('inquiry-summary');

  const langRows = Array.from(document.querySelectorAll('.lang-row'));

  // ------------------------------------------------------------------------
  // 1. Theme Toggle (Default Dark #050506)
  // ------------------------------------------------------------------------
  function applyTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    const isDark = next === 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    if (themeLabel) themeLabel.textContent = isDark ? 'Dark' : 'Light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#050506' : '#F5F5F7');
    if (window.VDGBScene) {
      window.VDGBScene.setTheme(next);
      window.VDGBScene.pulseBoost(0.45);
    }
  }

  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
    else applyTheme('dark');
  } catch (_) {
    applyTheme('dark');
  }

  function handleThemeToggle() {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem(themeKey, next); } catch (_) {}
  }

  if (themeBtn) themeBtn.addEventListener('click', handleThemeToggle);
  if (mobileThemeBtn) mobileThemeBtn.addEventListener('click', handleThemeToggle);

  // ------------------------------------------------------------------------
  // 2. Mobile Drawer
  // ------------------------------------------------------------------------
  function setDrawer(open) {
    if (!sidebar || !backdrop || !drawerBtn) return;
    sidebar.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    drawerBtn.setAttribute('aria-expanded', String(open));
  }

  if (drawerBtn) {
    drawerBtn.addEventListener('click', () => {
      setDrawer(!sidebar.classList.contains('is-open'));
    });
  }
  if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawer(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) setDrawer(false); }, { passive: true });
  navItems.forEach((a) => a.addEventListener('click', () => setDrawer(false)));

  // ------------------------------------------------------------------------
  // 3. Scroll-Scrubbed Progress, Chapter Sync & Live Depth Telemetry
  // ------------------------------------------------------------------------
  let activeCat = 'all';
  let searchQuery = '';
  const selectedIds = new Set();

  let scrollTicking = false;
  function updateScrollState() {
    const scrollY = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, scrollY / max));
    if (railFill) railFill.style.height = (pct * 100).toFixed(2) + '%';

    chapters.forEach((ch) => {
      const r = ch.getBoundingClientRect();
      const cp = Math.max(-1, Math.min(1, -r.top / Math.max(1, r.height)));
      ch.style.setProperty('--ch-p', cp.toFixed(3));
    });
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollState);
    }
  }, { passive: true });
  updateScrollState();

  function setActiveNav(id) {
    navItems.forEach((a) => {
      const active = a.getAttribute('data-target') === id;
      a.classList.toggle('is-active', active);
      if (active && chapterHud) {
        const idx = navItems.indexOf(a) + 1;
        chapterHud.textContent = String(idx).padStart(2, '0') + ' / 06';
      }
    });
  }

  if ('IntersectionObserver' in window) {
    const chObs = new IntersectionObserver((entries) => {
      const top = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (top && top.target.id) setActiveNav(top.target.id);
    }, { threshold: [0.2, 0.45, 0.7] });
    chapters.forEach((c) => chObs.observe(c));

    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          revObs.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
    reveals.forEach((el) => revObs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // WebGL HUD Controls & Telemetry
  setInterval(() => {
    if (!window.VDGBScene) return;
    const st = window.VDGBScene.getStats();
    if (fpsEl) fpsEl.textContent = st.mode.toUpperCase() + ' · ' + st.fps + ' FPS';
    if (depthEl) depthEl.textContent = 'Z -' + st.depthZ.toFixed(1).padStart(4, '0') + 'm';
  }, 450);

  if (orbitBtn) {
    orbitBtn.addEventListener('click', () => {
      if (!window.VDGBScene) return;
      const on = window.VDGBScene.toggleAutoOrbit();
      orbitBtn.classList.toggle('is-active', on);
      orbitBtn.setAttribute('aria-pressed', String(on));
      orbitBtn.textContent = on ? 'Orbit' : 'Paused';
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (window.VDGBScene) window.VDGBScene.resetCamera();
    });
  }

  // ------------------------------------------------------------------------
  // 4. Calm Monochrome Liquid Glass Pointer Sheen
  // ------------------------------------------------------------------------
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => {
      const panel = e.target && e.target.closest ? e.target.closest('.glass-panel') : null;
      if (!panel) return;
      const r = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      panel.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    }, { passive: true });
  }

  // ------------------------------------------------------------------------
  // 5. Interactive Language Rows -> 3D CAD Solid Spotlight
  // ------------------------------------------------------------------------
  langRows.forEach((row) => {
    const idx = Number(row.getAttribute('data-lang-idx'));
    row.addEventListener('pointerenter', () => {
      if (window.VDGBScene && !Number.isNaN(idx)) window.VDGBScene.focusLanguage(idx);
    });
    row.addEventListener('focus', () => {
      if (window.VDGBScene && !Number.isNaN(idx)) window.VDGBScene.focusLanguage(idx);
    });
    row.addEventListener('pointerleave', () => {
      if (window.VDGBScene) window.VDGBScene.focusLanguage(null);
    });
    row.addEventListener('blur', () => {
      if (window.VDGBScene) window.VDGBScene.focusLanguage(null);
    });
  });

  // ------------------------------------------------------------------------
  // 6. AI API Ledger + Live Inquiry Builder
  // ------------------------------------------------------------------------
  function updateInquiry() {
    if (!inquirySummary) return;
    const picked = APIS.filter((a) => selectedIds.has(a.id));
    if (selectedStatus) {
      selectedStatus.textContent = picked.length > 0
        ? picked.length + ' model' + (picked.length > 1 ? 's' : '') + ' selected for your inquiry.'
        : 'Click + next to any model to include it in your inquiry.';
    }
    if (picked.length === 0) {
      inquirySummary.value = [
        'Hi Dang Danh Gia Bao (@vDgb123),',
        '',
        'I would like pricing and API key details for your AI API service.',
        'Models of interest: [select models above or type here]',
        'Expected usage: [requests / budget per month]',
        '',
        'Contact: Phone +84 362 927 723 / Discord vDgb_'
      ].join('\n');
    } else {
      const lines = picked.map((a, i) => (i + 1) + '. ' + a.name + ' (' + a.slug + ')');
      inquirySummary.value = [
        'Hi Dang Danh Gia Bao (@vDgb123),',
        '',
        'I would like pricing, rate limits, and API keys for these ' + picked.length + ' model(s):',
        ...lines,
        '',
        'Expected usage: [describe volume or use case]',
        'Contact: Phone +84 362 927 723 / Discord vDgb_'
      ].join('\n');
    }
  }

  function renderApis() {
    if (!apiGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const list = APIS.filter((a) => {
      const catOk = activeCat === 'all' || a.cat === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      return (a.name + ' ' + a.slug + ' ' + a.desc + ' ' + a.cat).toLowerCase().includes(q);
    });

    if (apiCount) apiCount.textContent = list.length + ' / ' + APIS.length;
    apiGrid.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'api-empty';
      empty.textContent = 'No matching AI APIs found.';
      apiGrid.appendChild(empty);
      return;
    }

    list.forEach((a, idx) => {
      const globalIdx = APIS.findIndex((item) => item.id === a.id);
      const isSel = selectedIds.has(a.id);
      const row = document.createElement('div');
      row.className = 'api-row' + (isSel ? ' is-selected' : '');
      row.setAttribute('data-id', a.id);

      const info = document.createElement('div');
      info.className = 'api-row-info';

      const head = document.createElement('div');
      head.className = 'api-row-head';
      const name = document.createElement('span');
      name.className = 'api-name';
      name.textContent = a.name;
      head.appendChild(name);
      if (a.core) {
        const core = document.createElement('span');
        core.className = 'api-core';
        core.textContent = 'Core';
        head.appendChild(core);
      }

      const slug = document.createElement('span');
      slug.className = 'api-slug';
      slug.textContent = a.slug;

      const desc = document.createElement('p');
      desc.className = 'api-desc';
      desc.textContent = a.desc;

      info.appendChild(head);
      info.appendChild(slug);
      info.appendChild(desc);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'api-select-btn';
      btn.setAttribute('aria-pressed', String(isSel));
      btn.setAttribute('aria-label', (isSel ? 'Remove ' : 'Select ') + a.name);
      btn.textContent = isSel ? 'Selected' : '+';
      btn.addEventListener('click', () => {
        if (selectedIds.has(a.id)) selectedIds.delete(a.id);
        else selectedIds.add(a.id);
        const nowSel = selectedIds.has(a.id);
        row.classList.toggle('is-selected', nowSel);
        btn.setAttribute('aria-pressed', String(nowSel));
        btn.textContent = nowSel ? 'Selected' : '+';
        updateInquiry();
        if (window.VDGBScene) {
          window.VDGBScene.focusNode(globalIdx >= 0 ? globalIdx : idx);
          window.VDGBScene.pulseBoost(0.35);
        }
      });

      row.addEventListener('pointerenter', () => {
        if (window.VDGBScene) window.VDGBScene.focusNode(globalIdx >= 0 ? globalIdx : idx);
      });

      row.appendChild(info);
      row.appendChild(btn);
      apiGrid.appendChild(row);
    });
  }

  if (apiSearch) {
    apiSearch.addEventListener('input', () => {
      searchQuery = apiSearch.value;
      renderApis();
    });
  }
  apiFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-cat') || 'all';
      apiFilters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      renderApis();
      if (window.VDGBScene) window.VDGBScene.pulseBoost(0.3);
    });
  });

  renderApis();
  updateInquiry();

  // ------------------------------------------------------------------------
  // 7. Ambient Piano Synth (syncs 12 2D bars + 32 3D WebGL piano bars!)
  // ------------------------------------------------------------------------
  const pianoBtn = document.getElementById('piano-toggle');
  const pianoBtnText = document.getElementById('piano-btn-text');
  const pianoStatus = document.getElementById('piano-status');
  const eqBars = Array.from(document.querySelectorAll('#piano-bars .eq-bar'));
  let pianoPlaying = false;
  let audioCtx = null;
  let noteTimer = null;
  let eqRaf = 0;
  let chordStep = 0;
  let eqLevel = 0;

  const chords = [
    [220.00, 261.63, 329.63, 392.00], // Am7
    [174.61, 220.00, 261.63, 329.63], // Fmaj7
    [196.00, 246.94, 293.66, 392.00], // G
    [164.81, 196.00, 246.94, 329.63]  // Em7
  ];

  function playPianoNote(freq, delaySec) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime + delaySec;
    const osc = audioCtx.createOscillator();
    const harm = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    osc.connect(filter);
    harm.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    harm.start(now);
    osc.stop(now + 1.6);
    harm.stop(now + 1.6);
  }

  function animateEq() {
    if (!pianoPlaying) {
      eqBars.forEach((b) => { b.style.height = '18%'; });
      if (window.VDGBScene) window.VDGBScene.setPianoEnergy(0);
      return;
    }
    const t = performance.now() * 0.004;
    eqLevel = Math.max(0.28, eqLevel * 0.94);
    eqBars.forEach((b, i) => {
      const wave = 0.25 + 0.70 * Math.abs(Math.sin(t + i * 0.45)) * eqLevel;
      b.style.height = Math.round(wave * 100) + '%';
    });
    if (window.VDGBScene) window.VDGBScene.setPianoEnergy(eqLevel);
    eqRaf = requestAnimationFrame(animateEq);
  }

  function setPianoUi(playing) {
    if (!pianoBtn) return;
    pianoBtn.setAttribute('aria-pressed', String(playing));
    const pathEl = pianoBtn.querySelector('svg path');
    if (pathEl) {
      pathEl.setAttribute('d', playing ? 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z' : 'M8 5.5v13l11-6.5-11-6.5Z');
    }
    if (pianoBtnText) pianoBtnText.textContent = playing ? 'Pause Piano' : 'Play Ambient Piano';
    if (pianoStatus) pianoStatus.textContent = playing ? 'Playing' : 'Muted';
  }

  if (pianoBtn) {
    pianoBtn.addEventListener('click', () => {
      pianoPlaying = !pianoPlaying;
      setPianoUi(pianoPlaying);
      if (pianoPlaying) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC && !audioCtx) audioCtx = new AC();
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        } catch (_) {}
        const triggerChord = () => {
          const notes = chords[chordStep % chords.length];
          chordStep++;
          eqLevel = 1.0;
          notes.forEach((f, idx) => playPianoNote(f, idx * 0.22));
        };
        triggerChord();
        noteTimer = setInterval(triggerChord, 2200);
        eqRaf = requestAnimationFrame(animateEq);
      } else {
        if (noteTimer) { clearInterval(noteTimer); noteTimer = null; }
        cancelAnimationFrame(eqRaf);
        eqLevel = 0;
        animateEq();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 8. Copy Helpers (Phone, Discord, Inquiry)
  // ------------------------------------------------------------------------
  async function copyText(str) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  function wireCopy(btnId, labelId, getter) {
    const btn = document.getElementById(btnId);
    const lbl = document.getElementById(labelId);
    if (!btn || !lbl) return;
    const orig = lbl.textContent;
    let timer = null;
    btn.addEventListener('click', async () => {
      await copyText(getter(btn));
      btn.classList.add('is-copied');
      lbl.textContent = 'Copied!';
      if (window.VDGBScene) window.VDGBScene.pulseBoost(0.45);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('is-copied');
        lbl.textContent = orig;
      }, 2000);
    });
  }

  wireCopy('copy-phone', 'copy-phone-label', (b) => b.getAttribute('data-copy') || '+84362927723');
  wireCopy('copy-discord', 'copy-discord-label', (b) => b.getAttribute('data-copy') || 'vDgb_');
  wireCopy('copy-inquiry', 'copy-inquiry-label', () => (inquirySummary ? inquirySummary.value : ''));
})();
