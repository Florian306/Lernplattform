(() => {
  'use strict';

  const STORAGE_KEY = 'kompendium_progress_v1';
  const CMS_STORAGE_KEY = 'kompendium_cms_v1';

  const state = {
    cms: loadCms(),
    curriculum: null,
    activeSubjectId: null,
    activeLesson: null,
    activeLevel: 'basis',
    h5pListenerRegistered: false,
    progress: loadProgress()
  };

  const dom = {
    layoutShell: document.getElementById('layout-shell'),
    homeLink: document.getElementById('home-link'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    subjectSelect: document.getElementById('subject-select'),
    chapterNav: document.getElementById('chapter-nav'),
    progressDisplay: document.getElementById('progress-display'),
    homeView: document.getElementById('home-view'),
    homeFacts: document.getElementById('home-facts'),
    homeLastRead: document.getElementById('home-last-read'),
    homeStatusText: document.getElementById('home-status-text'),
    homeContinueBtn: document.getElementById('home-continue-btn'),
    homeSearch: document.getElementById('home-search'),
    subjectGrid: document.getElementById('subject-grid'),
    homeTocList: document.getElementById('home-toc-list'),
    subjectView: document.getElementById('subject-view'),
    subjectBackBtn: document.getElementById('subject-back-btn'),
    subjectViewTitle: document.getElementById('subject-view-title'),
    subjectViewDesc: document.getElementById('subject-view-desc'),
    subjectViewProgress: document.getElementById('subject-view-progress'),
    subjectModulesGrid: document.getElementById('subject-modules-grid'),
    lessonView: document.getElementById('lesson-view'),
    backToHomeBtn: document.getElementById('back-to-home-btn'),
    bookmarkLessonBtn: document.getElementById('bookmark-lesson-btn'),
    notesToggleBtn: document.getElementById('notes-toggle-btn'),
    lessonNotesBox: document.getElementById('lesson-notes-box'),
    lessonNotesInput: document.getElementById('lesson-notes-input'),
    fontDecBtn: document.getElementById('font-dec-btn'),
    fontIncBtn: document.getElementById('font-inc-btn'),
    focusModeBtn: document.getElementById('focus-mode-btn'),
    printLessonBtn: document.getElementById('print-lesson-btn'),
    progressTrack: document.getElementById('reading-progress-track'),
    progressBar: document.getElementById('reading-progress-bar'),
    prevChapterBtn: document.getElementById('prev-chapter-btn'),
    nextChapterBtn: document.getElementById('next-chapter-btn'),
    lessonMeta: document.getElementById('lesson-meta'),
    lessonTitle: document.getElementById('lesson-title'),
    levelTabs: document.getElementById('level-tabs'),
    lessonBody: document.getElementById('lesson-body'),
    exerciseHeading: document.getElementById('exercise-heading'),
    exerciseStatus: document.getElementById('exercise-status'),
    exerciseDescription: document.getElementById('exercise-description'),
    h5pContainer: document.getElementById('h5p-container'),
    simulateSolveBtn: document.getElementById('simulate-solve-btn')
  };

  // --- Progress & CMS persistence ---

  function loadCms() {
    try {
      const raw = localStorage.getItem(CMS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { points: 0, completedLessons: [] };
      const parsed = JSON.parse(raw);
      return {
        points: Number(parsed.points) || 0,
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        blockScores: parsed.blockScores && typeof parsed.blockScores === 'object' ? parsed.blockScores : {}
      };
    } catch {
      return { points: 0, completedLessons: [], blockScores: {} };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function isLessonCompleted(lessonId) {
    return state.progress.completedLessons.includes(lessonId);
  }

  // --- Anonymous Learning Analytics ---
  const analyticsSession = { lessonId: null, startedAt: 0, maxScroll: 0 };

  function trackAnalytics(payload) {
    if (window.location.search.includes('preview=1')) return;
    try {
      fetch('/api/analytics', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch { /* ignore */ }
  }

  function flushLessonEngagement() {
    if (!analyticsSession.lessonId || !analyticsSession.startedAt) return;
    const sec = Math.round((Date.now() - analyticsSession.startedAt) / 1000);
    if (sec >= 3) {
      trackAnalytics({
        type: 'engage',
        lessonId: analyticsSession.lessonId,
        seconds: Math.min(3600, sec),
        scrollPct: analyticsSession.maxScroll
      });
    }
    analyticsSession.lessonId = null;
    analyticsSession.startedAt = 0;
    analyticsSession.maxScroll = 0;
  }

  window.addEventListener('scroll', () => {
    if (!analyticsSession.lessonId) return;
    const doc = document.documentElement;
    const maxScrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.round((window.scrollY / maxScrollable) * 100));
    if (pct > analyticsSession.maxScroll) analyticsSession.maxScroll = pct;
  }, { passive: true });

  window.addEventListener('pagehide', flushLessonEngagement);

  function recordBlockScore(blockKey, earned, max) {
    if (!blockKey || max <= 0) return { delta: 0, best: 0, max: 0 };
    if (state.activeLesson) {
      trackAnalytics({
        type: earned >= max ? 'block_solve' : 'block_attempt',
        blockKey,
        lessonId: state.activeLesson.id,
        blockType: 'interactive'
      });
    }
    if (!state.progress.blockScores) state.progress.blockScores = {};

    const cleanEarned = Math.max(0, Math.min(max, Math.round(earned)));
    const prevBest = Number(state.progress.blockScores[blockKey]) || 0;
    let delta = 0;

    if (cleanEarned > prevBest) {
      delta = cleanEarned - prevBest;
      state.progress.blockScores[blockKey] = cleanEarned;
      state.progress.points += delta;
    }

    if (cleanEarned === max && state.activeLesson && !isLessonCompleted(state.activeLesson.id)) {
      state.progress.completedLessons.push(state.activeLesson.id);
    }

    if (delta > 0 || (cleanEarned === max && state.activeLesson)) {
      saveProgress();
      renderProgress();
      renderSidebar();
      renderHome();
    }

    if (cleanEarned > 0) {
      updateBlockGates();
    }

    return { delta, best: Math.max(prevBest, cleanEarned), max };
  }

  function isGateUnlocked(blockKey) {
    if (!blockKey) return true;
    const score = Number(state.progress.blockScores && state.progress.blockScores[blockKey]) || 0;
    const manual = Boolean(state.progress.unlockedGates && state.progress.unlockedGates[blockKey]);
    return score > 0 || manual;
  }

  function updateBlockGates() {
    const wrapper = dom.lessonBody && dom.lessonBody.querySelector('.lesson-blocks-wrapper');
    if (!wrapper) return;
    wrapper.querySelectorAll('.block-gate-banner').forEach((el) => el.remove());

    const children = Array.from(wrapper.children);
    let locked = false;

    children.forEach((el) => {
      if (locked) {
        el.hidden = true;
        return;
      }
      el.hidden = false;

      if (el.dataset.gateNext === '1') {
        const key = el.dataset.blockKey;
        if (!isGateUnlocked(key)) {
          locked = true;
          const isEx = el.dataset.isExercise === '1';
          const banner = document.createElement('div');
          banner.className = 'block-gate-banner';
          if (isEx) {
            banner.innerHTML =
              '<span class="block-gate-icon">🔒</span>' +
              '<span><strong>Nächster Abschnitt gesperrt:</strong> Löse zuerst diese Aufgabe, um weiterzumachen.</span>';
          } else {
            banner.classList.add('is-read-step');
            const msg = document.createElement('span');
            msg.style.color = '#475569';
            msg.textContent = 'Abschnitt gelesen?';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-primary';
            btn.style.cssText = 'padding:0.46rem 1.05rem;font-size:0.85rem;';
            btn.textContent = 'Weiter zum nächsten Abschnitt →';
            btn.addEventListener('click', () => {
              if (!state.progress.unlockedGates) state.progress.unlockedGates = {};
              state.progress.unlockedGates[key] = true;
              saveProgress();
              updateBlockGates();
            });
            banner.append(msg, btn);
          }
          el.insertAdjacentElement('afterend', banner);
        }
      }
    });
  }

  function completeLesson(lessonId, points) {
    if (!lessonId || isLessonCompleted(lessonId)) return;
    trackAnalytics({ type: 'complete', lessonId });

    state.progress.completedLessons.push(lessonId);
    state.progress.points += Number(points) || 0;
    saveProgress();

    renderProgress();
    renderSidebar();
    renderHome();
    renderExerciseState();
  }

  // --- View switching ---

  function updateUrlHash(lessonId, level) {
    const nextHash = lessonId ? `#lektion/${encodeURIComponent(lessonId)}/${encodeURIComponent(level || 'basis')}` : '#start';
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', nextHash);
    }
  }

  function showHome(skipHash) {
    state.activeLesson = null;
    document.body.classList.remove('focus-mode');
    if (dom.focusModeBtn) dom.focusModeBtn.classList.remove('is-active');
    if (dom.progressTrack) dom.progressTrack.hidden = true;
    dom.homeView.hidden = false;
    if (dom.subjectView) dom.subjectView.hidden = true;
    dom.lessonView.hidden = true;
    if (!skipHash) updateUrlHash(null);
    renderSidebar();
    renderHome();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function showSubjectOverview(subjectId, skipHash) {
    const subject = state.curriculum && state.curriculum.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      showHome(skipHash);
      return;
    }

    state.activeSubjectId = subject.id;
    state.activeLesson = null;
    document.body.classList.remove('focus-mode');
    if (dom.progressTrack) dom.progressTrack.hidden = true;

    dom.homeView.hidden = true;
    dom.lessonView.hidden = true;
    dom.subjectView.hidden = false;

    if (!skipHash) {
      history.replaceState(null, '', `#fach/${encodeURIComponent(subject.id)}`);
    }

    renderSubjectSelect();
    renderSidebar();

    dom.subjectViewTitle.textContent = subject.title;
    dom.subjectViewDesc.textContent = subject.description || '';

    const available = subject.chapters.filter((c) => Boolean(c.file));
    const done = available.filter((c) => isLessonCompleted(c.id)).length;
    dom.subjectViewProgress.innerHTML = '';
    const statText = document.createElement('div');
    statText.className = 'home-status-text';
    statText.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = `${done} von ${available.length} Modulen abgeschlossen`;
    statText.appendChild(strong);
    dom.subjectViewProgress.appendChild(statText);

    const nextOpen = available.find((c) => !isLessonCompleted(c.id)) || available[0];
    if (nextOpen) {
      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'btn-primary';
      startBtn.textContent = done > 0 && done < available.length ? `Weiter mit ${nextOpen.number}` : `Mit ${nextOpen.number} starten`;
      startBtn.addEventListener('click', () => loadLesson(nextOpen.file));
      dom.subjectViewProgress.appendChild(startBtn);
    }

    dom.subjectModulesGrid.innerHTML = '';
    dom.subjectModulesGrid.className = '';

    // Group chapters by optional section heading
    const groups = new Map();
    subject.chapters.forEach((chapter) => {
      const secName = (chapter.section || '').trim() || 'Module';
      if (!groups.has(secName)) groups.set(secName, []);
      groups.get(secName).push(chapter);
    });

    groups.forEach((chaptersInGroup, secName) => {
      if (groups.size > 1 || secName !== 'Module') {
        const heading = document.createElement('h2');
        heading.className = 'home-section-heading';
        heading.style.marginTop = '1.75rem';
        heading.textContent = secName;
        dom.subjectModulesGrid.appendChild(heading);
      }

      const grid = document.createElement('div');
      grid.className = 'subject-grid';

      chaptersInGroup.forEach((chapter) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'subject-tile';
        card.disabled = !chapter.file;

        const body = document.createElement('div');
        const head = document.createElement('div');
        head.className = 'subject-tile-head';

        const badge = document.createElement('span');
        badge.className = 'subject-tile-symbol';
        badge.textContent = chapter.number;

        const title = document.createElement('h3');
        title.className = 'subject-tile-title';
        title.textContent = stripLeadingNumber(chapter.title, chapter.number);

        head.append(badge, title);
        body.appendChild(head);

        const footer = document.createElement('div');
        footer.className = 'subject-tile-footer';

        const pts = document.createElement('span');
        pts.textContent = `${chapter.points || 10} Punkte`;

        const status = document.createElement('span');
        status.className = 'subject-tile-action';
        status.textContent = !chapter.file
          ? 'In Vorbereitung'
          : isLessonCompleted(chapter.id)
            ? '✓ Erledigt'
            : 'Modul öffnen →';

        footer.append(pts, status);
        card.append(body, footer);

        if (chapter.file) {
          card.addEventListener('click', () => loadLesson(chapter.file));
        }

        grid.appendChild(card);
      });

      dom.subjectModulesGrid.appendChild(grid);
    });

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function showLessonView() {
    dom.homeView.hidden = true;
    if (dom.subjectView) dom.subjectView.hidden = true;
    dom.lessonView.hidden = false;
    if (dom.progressTrack) {
      dom.progressTrack.hidden = false;
      dom.progressBar.style.width = '0%';
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function getAllAvailableChapters() {
    if (!state.curriculum) return [];
    const result = [];
    state.curriculum.subjects.forEach((subject) => {
      subject.chapters.forEach((chapter) => {
        if (chapter.file) {
          result.push({ subjectId: subject.id, ...chapter });
        }
      });
    });
    return result;
  }

  // --- Rendering ---

  function renderHome() {
    if (!state.curriculum) return;

    const available = getAllAvailableChapters();
    const totalChapters = state.curriculum.subjects.reduce((sum, s) => sum + (s.chapters || []).length, 0);
    const completedCount = available.filter((c) => isLessonCompleted(c.id)).length;
    const nextChapter = available.find((c) => !isLessonCompleted(c.id)) || available[0];

    // Facts bar
    if (dom.homeFacts) {
      dom.homeFacts.innerHTML = '';
      const facts = [
        { value: String(state.curriculum.subjects.length), label: 'Fächer' },
        { value: String(totalChapters), label: 'Kapitel' },
        { value: '3', label: 'Niveaustufen' },
        { value: `${state.progress.points}`, label: state.progress.points === 1 ? 'Punkt' : 'Punkte' }
      ];
      facts.forEach((f) => {
        const item = document.createElement('div');
        item.className = 'home-fact-item';
        const val = document.createElement('span');
        val.className = 'home-fact-value';
        val.textContent = f.value;
        const lbl = document.createElement('span');
        lbl.className = 'home-fact-label';
        lbl.textContent = f.label;
        item.append(val, lbl);
        dom.homeFacts.appendChild(item);
      });
    }

    // Last read inline chip inside Hero actions
    if (dom.homeLastRead) {
      let last = null;
      try {
        const raw = localStorage.getItem('kompendium_last_lesson');
        if (raw) last = JSON.parse(raw);
      } catch {
        // Ignore
      }
      const match = last && available.find((c) => c.id === last.id);
      if (match) {
        dom.homeLastRead.hidden = false;
        dom.homeLastRead.innerHTML = '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-secondary home-last-read-chip';
        btn.textContent = `↺ Zuletzt: ${formatChapterLabel(match)}`;
        btn.addEventListener('click', () => {
          state.activeSubjectId = match.subjectId;
          renderSubjectSelect();
          loadLesson(match.file);
        });
        dom.homeLastRead.appendChild(btn);
      } else {
        dom.homeLastRead.hidden = true;
      }
    }

    dom.homeStatusText.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = `${completedCount} von ${available.length} Lektionen erledigt`;
    dom.homeStatusText.appendChild(strong);
    const pctAll = available.length > 0 ? Math.round((completedCount / available.length) * 100) : 0;
    const meterFill = document.getElementById('home-progress-meter-fill');
    if (meterFill) {
      meterFill.style.width = `${pctAll}%`;
    }
    const ringCircle = document.getElementById('home-progress-ring-circle');
    const ringPct = document.getElementById('home-progress-ring-pct');
    if (ringCircle) {
      const circ = 2 * Math.PI * 26;
      ringCircle.style.strokeDasharray = `${circ}`;
      ringCircle.style.strokeDashoffset = `${circ * (1 - pctAll / 100)}`;
      ringCircle.classList.toggle('is-complete', pctAll === 100 && available.length > 0);
    }
    if (ringPct) {
      ringPct.textContent = `${pctAll}%`;
    }

    // Daily learning streak
    const streakPill = document.getElementById('home-streak-pill');
    if (streakPill) {
      let streak = 1;
      try {
        const today = new Date().toISOString().slice(0, 10);
        const raw = localStorage.getItem('kompendium_streak_v1');
        const st = raw ? JSON.parse(raw) : null;
        if (st && st.lastDate === today) {
          streak = Math.max(1, Number(st.count || 1));
        } else if (st && st.lastDate) {
          const prev = new Date(st.lastDate);
          const now = new Date(today);
          const diffDays = Math.round((now - prev) / 86400000);
          streak = diffDays === 1 ? Number(st.count || 1) + 1 : 1;
          localStorage.setItem('kompendium_streak_v1', JSON.stringify({ lastDate: today, count: streak }));
        } else {
          localStorage.setItem('kompendium_streak_v1', JSON.stringify({ lastDate: today, count: 1 }));
        }
      } catch { /* ignore */ }
      streakPill.textContent = streak === 1 ? '1 Tag aktiv' : `${streak} Tage in Folge`;
    }

    if (nextChapter) {
      dom.homeContinueBtn.hidden = false;
      dom.homeContinueBtn.textContent =
        completedCount > 0 && completedCount < available.length
          ? `Weiter mit ${nextChapter.number}`
          : `Mit ${nextChapter.number} starten`;
      dom.homeContinueBtn.onclick = () => {
        state.activeSubjectId = nextChapter.subjectId;
        renderSubjectSelect();
        loadLesson(nextChapter.file);
      };
    } else {
      dom.homeContinueBtn.hidden = true;
    }

    const query = dom.homeSearch ? dom.homeSearch.value.trim().toLowerCase() : '';

    dom.subjectGrid.innerHTML = '';

    state.curriculum.subjects.forEach((subject) => {
      const subjectMatches =
        !query ||
        subject.title.toLowerCase().includes(query) ||
        (subject.description || '').toLowerCase().includes(query) ||
        subject.chapters.some((c) => c.title.toLowerCase().includes(query));
      if (!subjectMatches) return;

      const availableInSubject = subject.chapters.filter((c) => Boolean(c.file));
      const doneInSubject = availableInSubject.filter((c) => isLessonCompleted(c.id)).length;
      const pct = availableInSubject.length > 0 ? Math.round((doneInSubject / availableInSubject.length) * 100) : 0;
      const firstOpen = availableInSubject.find((c) => !isLessonCompleted(c.id)) || availableInSubject[0];

      const tile = document.createElement('button');
      tile.type = 'button';
      const accentThemes = ['cobalt', 'teal', 'indigo', 'amber'];
      const themeName = accentThemes[state.curriculum.subjects.indexOf(subject) % accentThemes.length];
      tile.className = `subject-tile subject-accent-${themeName}`;
      tile.disabled = availableInSubject.length === 0;
      tile.addEventListener('mousemove', (e) => {
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
        tile.style.setProperty('--my', `${e.clientY - r.top}px`);
      });

      const subjectSymbols = {
        mathematik: '∑',
        physik: 'Φ',
        informatik: '{}',
        biologie: '✦',
        geschichte: '§',
        chemie: '⌬'
      };

      const banner = document.createElement('div');
      banner.className = `subject-banner is-${themeName}`;
      banner.setAttribute('aria-hidden', 'true');
      banner.innerHTML = `
        <svg viewBox="0 0 400 84" preserveAspectRatio="none" class="subject-banner-svg">
          <circle cx="345" cy="18" r="54" fill="currentColor" opacity="0.14"/>
          <circle cx="385" cy="68" r="36" fill="currentColor" opacity="0.1"/>
          <path d="M0 72 Q 110 38, 220 62 T 400 44 L 400 84 L 0 84 Z" fill="currentColor" opacity="0.09"/>
        </svg>
      `;

      const body = document.createElement('div');
      body.className = 'subject-tile-body';
      const head = document.createElement('div');
      head.className = 'subject-tile-head';

      const symbol = document.createElement('span');
      symbol.className = 'subject-tile-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = subjectSymbols[subject.id] || subject.title.slice(0, 2).toUpperCase();

      const title = document.createElement('h3');
      title.className = 'subject-tile-title';
      title.textContent = subject.title;

      const statusPill = document.createElement('span');
      statusPill.className = `subject-status-pill${pct === 100 && availableInSubject.length > 0 ? ' is-done' : ''}`;
      statusPill.textContent =
        availableInSubject.length === 0
          ? 'Bald verfügbar'
          : pct === 100
          ? 'Abgeschlossen ✓'
          : `${pct} % fertig`;

      head.append(symbol, title, statusPill);
      body.appendChild(head);

      if (subject.description) {
        const desc = document.createElement('p');
        desc.className = 'subject-tile-desc';
        desc.textContent = subject.description;
        body.appendChild(desc);
      }

      // Mini chapter roadmap directly inside the course card
      if (availableInSubject.length > 0) {
        const roadmap = document.createElement('div');
        roadmap.className = 'subject-roadmap';
        availableInSubject.slice(0, 3).forEach((ch) => {
          const doneCh = isLessonCompleted(ch.id);
          const chip = document.createElement('span');
          chip.className = `subject-roadmap-chip${doneCh ? ' is-done' : ''}`;
          chip.setAttribute('role', 'link');
          chip.tabIndex = 0;
          chip.textContent = `${doneCh ? '✓ ' : ''}${formatChapterLabel(ch)}`;
          chip.addEventListener('click', (e) => {
            e.stopPropagation();
            state.activeSubjectId = subject.id;
            renderSubjectSelect();
            loadLesson(ch.file);
          });
          roadmap.appendChild(chip);
        });
        if (availableInSubject.length > 3) {
          const more = document.createElement('span');
          more.className = 'subject-roadmap-more';
          more.textContent = `+${availableInSubject.length - 3} weitere`;
          roadmap.appendChild(more);
        }
        body.appendChild(roadmap);
      }

      const footerWrap = document.createElement('div');
      const footer = document.createElement('div');
      footer.className = 'subject-tile-footer';

      const countSpan = document.createElement('span');
      const chapterCount = subject.chapters.length;
      countSpan.textContent =
        availableInSubject.length > 0
          ? `${doneInSubject} / ${availableInSubject.length} erledigt`
          : `${chapterCount} ${chapterCount === 1 ? 'Kapitel' : 'Kapitel'} geplant`;
      footer.appendChild(countSpan);

      const actionSpan = document.createElement('span');
      actionSpan.className = 'subject-tile-action';
      actionSpan.textContent = availableInSubject.length > 0 ? 'Öffnen →' : 'In Vorbereitung';
      footer.appendChild(actionSpan);
      footerWrap.appendChild(footer);

      if (availableInSubject.length > 0) {
        const progTrack = document.createElement('div');
        progTrack.className = 'subject-tile-progress';
        const progFill = document.createElement('div');
        progFill.className = 'subject-tile-progress-fill';
        progFill.style.width = `${pct}%`;
        progTrack.appendChild(progFill);
        footerWrap.appendChild(progTrack);
      }

      tile.appendChild(banner);
      tile.appendChild(body);
      tile.appendChild(footerWrap);

      if (subject.chapters.length > 0) {
        tile.disabled = false;
        tile.addEventListener('click', () => {
          showSubjectOverview(subject.id);
        });
      }

      dom.subjectGrid.appendChild(tile);
    });

    dom.homeTocList.innerHTML = '';

    state.curriculum.subjects.forEach((subject) => {
      const matchingChapters = subject.chapters.filter(
        (c) =>
          !query ||
          subject.title.toLowerCase().includes(query) ||
          c.title.toLowerCase().includes(query) ||
          (c.number || '').toLowerCase().includes(query)
      );
      if (matchingChapters.length === 0) return;

      const section = document.createElement('div');
      section.className = 'toc-subject';

      const heading = document.createElement('h3');
      heading.className = 'toc-subject-title';
      heading.textContent = subject.title;
      section.appendChild(heading);

      const list = document.createElement('ul');
      list.className = 'toc-chapter-list';

      matchingChapters.forEach((chapter) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toc-chapter-row';

        const left = document.createElement('span');
        const num = document.createElement('span');
        num.className = 'toc-chapter-num';
        num.textContent = chapter.number;
        left.appendChild(num);
        left.appendChild(document.createTextNode(stripLeadingNumber(chapter.title, chapter.number)));
        btn.appendChild(left);

        const meta = document.createElement('span');
        meta.className = 'toc-chapter-meta';

        if (!chapter.file) {
          btn.disabled = true;
          meta.textContent = 'In Vorbereitung';
        } else if (isLessonCompleted(chapter.id)) {
          meta.classList.add('is-done');
          meta.textContent = `Erledigt (+${chapter.points})`;
        } else {
          meta.textContent = `${chapter.points} Punkte`;
        }

        btn.appendChild(meta);

        if (chapter.file) {
          btn.addEventListener('click', () => {
            state.activeSubjectId = subject.id;
            renderSubjectSelect();
            loadLesson(chapter.file);
          });
        }

        li.appendChild(btn);
        list.appendChild(li);
      });

      section.appendChild(list);
      dom.homeTocList.appendChild(section);
    });
  }

  function renderProgress() {
    const label = state.progress.points === 1 ? 'Punkt' : 'Punkte';
    dom.progressDisplay.textContent = `Fortschritt: ${state.progress.points} ${label}`;
  }

  function renderSubjectSelect() {
    dom.subjectSelect.innerHTML = '';

    state.curriculum.subjects.forEach((subject) => {
      const option = document.createElement('option');
      option.value = subject.id;
      option.textContent = subject.title;
      option.selected = subject.id === state.activeSubjectId;
      dom.subjectSelect.appendChild(option);
    });
  }

  function stripLeadingNumber(title, num) {
    const t = String(title || '').trim();
    const n = String(num || '').trim();
    if (!n) return t;
    const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t.replace(new RegExp(`^${escaped}(?:[.:\\-–—]?\\s+)`, 'i'), '').trim() || t;
  }

  function formatChapterLabel(ch) {
    const num = (ch && ch.number ? String(ch.number).trim() : '');
    const title = stripLeadingNumber(ch && ch.title, num);
    return num ? `${num} ${title}` : title;
  }

  function isChapterLocked(ch) {
    return (
      Boolean(ch && ch.locked) &&
      !isLessonCompleted(ch.id) &&
      !(state.progress.unlockedLessons && state.progress.unlockedLessons[ch.id])
    );
  }

  function showLockToast(msg) {
    let toast = document.getElementById('app-lock-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'app-lock-toast';
      toast.style.cssText =
        'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:999;padding:0.7rem 1.15rem;background:#0F172A;color:#F8FAFC;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,0.28);font-size:0.86rem;font-weight:500;transition:opacity 0.2s ease;';
      document.body.appendChild(toast);
    }
    toast.textContent = msg || '🔒 Schließe zuerst das aktuelle Modul ab, um dieses Kapitel freizuschalten.';
    toast.style.opacity = '1';
    toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => { toast.hidden = true; }, 220);
    }, 3200);
  }

  function renderSidebar() {
    dom.chapterNav.innerHTML = '';

    const subjectsToRender = state.curriculum.subjects.filter(
      (subject) => !state.activeSubjectId || subject.id === state.activeSubjectId
    );

    subjectsToRender.forEach((subject) => {
      const group = document.createElement('div');
      group.className = 'nav-subject-group';

      const heading = document.createElement('h2');
      heading.className = 'nav-subject-heading';
      heading.textContent = subject.title;
      group.appendChild(heading);

      const list = document.createElement('ul');
      list.className = 'nav-chapter-list';

      subject.chapters.forEach((chapter) => {
        const item = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nav-chapter-btn';

        if (state.activeLesson && state.activeLesson.id === chapter.id) {
          btn.classList.add('is-active');
          btn.setAttribute('aria-current', 'page');
        }

        const titleSpan = document.createElement('span');
        titleSpan.textContent = formatChapterLabel(chapter);
        btn.appendChild(titleSpan);

        const isLocked = isChapterLocked(chapter);

        if (isLessonCompleted(chapter.id)) {
          const doneSpan = document.createElement('span');
          doneSpan.className = 'nav-chapter-meta nav-chapter-done';
          doneSpan.title = 'Abgeschlossen';
          doneSpan.textContent = '✓';
          btn.appendChild(doneSpan);
        } else if (isLocked) {
          const lockSpan = document.createElement('span');
          lockSpan.className = 'nav-chapter-meta';
          lockSpan.textContent = '🔒';
          btn.appendChild(lockSpan);
        }

        if (!chapter.file) {
          btn.disabled = true;
          btn.title = 'Inhalt folgt';
        } else if (isLocked) {
          btn.style.opacity = '0.58';
          btn.title = 'Schließe zuerst das aktuelle Modul ab';
          btn.addEventListener('click', () => showLockToast());
        } else {
          btn.addEventListener('click', () => loadLesson(chapter.file));
        }

        item.appendChild(btn);
        list.appendChild(item);
      });

      group.appendChild(list);
      dom.chapterNav.appendChild(group);
    });
  }

  function getEnabledLevels(lesson) {
    const keys = ['basis', 'anwendung', 'vertiefung'];
    if (!lesson || !lesson.levels) return ['basis'];
    const enabled = keys.filter((k) => !lesson.levels[k] || lesson.levels[k].enabled !== false);
    return enabled.length > 0 ? enabled : ['basis'];
  }

  function renderLevelTabs() {
    if (state.activeLesson && state.activeLesson.useLevels === false) {
      state.activeLevel = 'basis';
      dom.levelTabs.hidden = true;
      return;
    }
    const defaultLabels = {
      basis: 'Basis / Einstieg',
      anwendung: 'Anwendung',
      vertiefung: 'Vertiefung'
    };
    const enabledKeys = getEnabledLevels(state.activeLesson);
    if (!enabledKeys.includes(state.activeLevel)) {
      state.activeLevel = enabledKeys[0];
    }

    // Hide the tab bar completely if only 1 level is enabled
    dom.levelTabs.hidden = enabledKeys.length <= 1;

    const buttons = dom.levelTabs.querySelectorAll('.level-tab');
    buttons.forEach((btn) => {
      const key = btn.dataset.level;
      const isEnabled = enabledKeys.includes(key);
      btn.hidden = !isEnabled;
      btn.setAttribute('aria-selected', String(key === state.activeLevel));
      const lvl = state.activeLesson && state.activeLesson.levels && state.activeLesson.levels[key];
      btn.textContent = (lvl && lvl.label) || defaultLabels[key] || key;
    });
  }

  function renderLessonContent() {
    const lesson = state.activeLesson;
    if (!lesson) return;

    dom.lessonMeta.textContent = `${lesson.subject} · ${lesson.chapter}`;
    dom.lessonTitle.textContent = lesson.title;
    renderLevelTabs();

    const levelData = lesson.levels[state.activeLevel];
    dom.lessonBody.innerHTML = '';

    if (!levelData) {
      const empty = document.createElement('p');
      empty.textContent = 'Für diese Niveaustufe liegt noch kein Inhalt vor.';
      dom.lessonBody.appendChild(empty);
      return;
    }

    if (levelData.summary) {
      const summary = document.createElement('p');
      summary.className = 'lesson-summary';
      summary.textContent = levelData.summary;
      dom.lessonBody.appendChild(summary);
    }

    if (Array.isArray(levelData.blocks)) {
      renderLessonBlocks(levelData.blocks);
    } else {
      (levelData.sections || []).forEach((section) => {
        const sectionEl = document.createElement('section');
        sectionEl.className = 'lesson-section';

        if (section.heading) {
          const h2 = document.createElement('h2');
          h2.textContent = section.heading;
          sectionEl.appendChild(h2);
        }

        (section.paragraphs || []).forEach((text) => {
          const p = document.createElement('p');
          p.textContent = text;
          sectionEl.appendChild(p);
        });

        if (section.formula) {
          sectionEl.appendChild(createFormulaElement(section.formula));
        }

        dom.lessonBody.appendChild(sectionEl);
      });
    }

    renderMathHook(dom.lessonBody);

    // Estimate realistic reading & working time (words + interactive blocks + media)
    const words = (dom.lessonBody.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    const interactiveCount = dom.lessonBody.querySelectorAll('.interactive-box, .inline-h5p-block, .interactive-card, .plotter-block').length;
    const mediaCount = dom.lessonBody.querySelectorAll('figure, .lesson-table-wrap, .formula-block, .code-block').length;
    const mins = Math.max(1, Math.round(words / 180 + interactiveCount * 1.5 + mediaCount * 0.5));
    dom.lessonMeta.textContent = `${lesson.subject} · ${lesson.chapter} · ca. ${mins} Min. Lesezeit`;

    renderChapterPager();
  }

  function renderChapterPager() {
    if (!state.activeLesson || !dom.prevChapterBtn || !dom.nextChapterBtn) return;
    const all = getAllAvailableChapters();
    const idx = all.findIndex((c) => c.id === state.activeLesson.id);
    const prev = idx > 0 ? all[idx - 1] : null;
    const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;

    if (prev) {
      dom.prevChapterBtn.hidden = false;
      dom.prevChapterBtn.textContent = `← ${formatChapterLabel(prev)}`;
      dom.prevChapterBtn.onclick = () => {
        state.activeSubjectId = prev.subjectId;
        renderSubjectSelect();
        loadLesson(prev.file);
      };
    } else {
      dom.prevChapterBtn.hidden = true;
    }

    if (next) {
      const nextLocked = isChapterLocked(next);
      dom.nextChapterBtn.hidden = false;
      dom.nextChapterBtn.textContent = nextLocked ? `🔒 ${formatChapterLabel(next)}` : `${formatChapterLabel(next)} →`;
      dom.nextChapterBtn.style.opacity = nextLocked ? '0.65' : '';
      dom.nextChapterBtn.onclick = () => {
        if (isChapterLocked(next)) {
          showLockToast('🔒 Schließe zuerst das aktuelle Modul ab, um das nächste Kapitel freizuschalten.');
          return;
        }
        state.activeSubjectId = next.subjectId;
        renderSubjectSelect();
        loadLesson(next.file);
      };
    } else {
      dom.nextChapterBtn.hidden = true;
    }
  }

  function createFormulaElement(formula) {
    const figure = document.createElement('figure');
    figure.className = 'formula-block';
    figure.dataset.latex = formula.latex || '';

    const expr = document.createElement('p');
    expr.className = 'formula-expression';
    expr.textContent = formula.fallback || formula.latex;
    figure.appendChild(expr);

    if (formula.caption) {
      const caption = document.createElement('figcaption');
      caption.className = 'formula-caption';
      caption.textContent = formula.caption;
      figure.appendChild(caption);
    }

    return figure;
  }

  const H5P_LABELS_DE = {
    'H5P.SingleChoice': 'Single Choice',
    'H5P.MultiChoice': 'Multiple Choice',
    'H5P.Blanks': 'Lückentext',
    'H5P.DragText': 'Wörter zuordnen',
    'H5P.MarkTheWords': 'Wörter markieren',
    'H5P.TrueFalse': 'Wahr / Falsch',
    'H5P.SortParagraphs': 'Reihenfolge sortieren',
    'H5P.Flashcards': 'Lernkarten',
    'H5P.MemoryGame': 'Memory',
    'H5P.Summary': 'Zusammenfassung',
    'H5P.Accordion': 'Aufklappbox',
    'H5P.Timeline': 'Zeitstrahl',
    'H5P.DragQuestion': 'Drag & Drop',
    'H5P.InteractiveVideo': 'Interaktives Video',
    'H5P.CoursePresentation': 'Präsentation'
  };

  function getH5PLabel(moduleId) {
    return H5P_LABELS_DE[moduleId] || 'Interaktive Übung';
  }

  function sanitizeMediaUrl(raw) {
    const url = String(raw || '').trim();
    if (!url) return '';
    if (/^(?:javascript|vbscript|file):/i.test(url)) return '';
    if (/^data:/i.test(url)) {
      return /^data:(?:image\/(?:png|jpe?g|gif|webp|avif)|audio\/|video\/)/i.test(url) ? url : '';
    }
    if (/^https?:\/\//i.test(url) || url.startsWith('/') || !/^[a-z0-9+.-]+:/i.test(url)) {
      return url;
    }
    return '';
  }

  function sanitizeBlockValue(val, depth = 0) {
    if (depth > 20) return '';
    if (typeof val === 'string') {
      return val
        .replace(/<\s*(script|iframe|object|embed|applet|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<\s*(script|iframe|object|embed|applet|meta|link|base)\b[^>]*\/?>/gi, '')
        .replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(?:javascript|vbscript)\s*:/gi, 'blocked:')
        .replace(/data\s*:\s*text\/html/gi, 'blocked:text/html');
    }
    if (Array.isArray(val)) return val.map((item) => sanitizeBlockValue(item, depth + 1));
    if (val && typeof val === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(val)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        out[k] = sanitizeBlockValue(v, depth + 1);
      }
      return out;
    }
    return val;
  }

  function renderRichMarkdown(raw) {
    if (!raw) return '';
    let s = String(raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__(.+?)__/g, '<u>$1</u>');
    s = s.replace(/~~(.+?)~~/g, '<s>$1</s>');
    s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
    s = s.replace(/\n/g, '<br>');
    return s;
  }

  function sanitizeInlineHtml(html) {
    const allowed = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'FONT', 'SPAN', 'MARK', 'BR', 'SUB', 'SUP', 'DIV', 'P']);
    const tpl = document.createElement('template');
    tpl.innerHTML = html;

    const cleanNode = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!allowed.has(child.tagName)) {
            child.replaceWith(document.createTextNode(child.textContent || ''));
            return;
          }
          [...child.attributes].forEach((attr) => {
            const name = attr.name.toLowerCase();
            if (child.tagName === 'FONT' && name === 'face') return;
            if (name === 'style' && /^font-family\s*:/i.test(attr.value.trim())) return;
            child.removeAttribute(attr.name);
          });
          cleanNode(child);
        }
      });
    };

    cleanNode(tpl.content);
    return tpl.innerHTML;
  }

  function renderLessonBlocks(blocks) {
    const wrapper = document.createElement('div');
    wrapper.className = 'lesson-section';

    blocks.forEach((rawBlock, blockIdx) => {
      const block = sanitizeBlockValue(rawBlock);
      const blockKey = `${state.activeLesson ? state.activeLesson.id : 'l'}::${state.activeLevel}::${blockIdx}`;
      if (block.type === 'heading' && block.text) {
        const tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(block.level) ? block.level : 'h2';
        const h = document.createElement(tag);
        h.className = `lesson-${tag}`;
        if (block.font) h.classList.add(`font-${block.font}`);
        if (block.align) h.classList.add(`align-${block.align}`);
        h.textContent = block.text;
        wrapper.appendChild(h);
      } else if (block.type === 'paragraph' && (block.html || block.text)) {
        const p = document.createElement('p');
        if (block.font) p.classList.add(`font-${block.font}`);
        if (block.size) p.classList.add(`size-${block.size}`);
        if (block.align) p.classList.add(`align-${block.align}`);
        if (block.html) {
          p.innerHTML = sanitizeInlineHtml(block.html);
        } else {
          p.innerHTML = renderRichMarkdown(block.text);
        }
        wrapper.appendChild(p);
      } else if (block.type === 'callout' && (block.html || block.text)) {
        const div = document.createElement('div');
        div.className = 'callout-block';
        if (block.html) div.innerHTML = sanitizeInlineHtml(block.html);
        else div.innerHTML = renderRichMarkdown(block.text);
        wrapper.appendChild(div);
      } else if (block.type === 'objectives' && block.itemsText) {
        const box = document.createElement('div');
        box.className = 'objectives-block';
        const title = document.createElement('p');
        title.className = 'objectives-title';
        title.textContent = block.title || 'Das lernst du in diesem Kapitel';
        const ul = document.createElement('ul');
        ul.className = 'objectives-list';
        block.itemsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((l) => {
            const li = document.createElement('li');
            li.innerHTML = renderRichMarkdown(l);
            ul.appendChild(li);
          });
        box.append(title, ul);
        wrapper.appendChild(box);
      } else if (block.type === 'definition') {
        const div = document.createElement('div');
        div.className = 'definition-block';
        const term = document.createElement('p');
        term.className = 'definition-term';
        term.textContent = `Definition · ${block.term || ''}`;
        const text = document.createElement('p');
        text.className = 'definition-text';
        if (block.html) text.innerHTML = block.html;
        else text.innerHTML = renderRichMarkdown(block.text || '');
        div.append(term, text);
        wrapper.appendChild(div);
      } else if (block.type === 'example') {
        const div = document.createElement('div');
        div.className = 'example-block';
        const lbl = document.createElement('p');
        lbl.className = 'example-label';
        lbl.textContent = block.title || 'Beispiel';
        const text = document.createElement('p');
        text.className = 'example-text';
        if (block.html) text.innerHTML = block.html;
        else text.innerHTML = renderRichMarkdown(block.text || '');
        div.append(lbl, text);
        wrapper.appendChild(div);
      } else if (block.type === 'quote' && (block.html || block.text)) {
        const bq = document.createElement('blockquote');
        bq.className = 'quote-block';
        if (block.html) bq.innerHTML = block.html;
        else bq.innerHTML = renderRichMarkdown(block.text);
        if (block.author) {
          const cite = document.createElement('cite');
          cite.className = 'quote-author';
          cite.textContent = `— ${block.author}`;
          bq.appendChild(cite);
        }
        wrapper.appendChild(bq);
      } else if (block.type === 'code' && block.code) {
        const box = document.createElement('div');
        box.className = 'code-block';
        const headBar = document.createElement('div');
        headBar.className = 'code-block-header';
        const lang = document.createElement('span');
        lang.className = 'code-block-lang';
        lang.textContent = block.lang || 'Code';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'code-copy-btn';
        copyBtn.textContent = 'Kopieren';
        copyBtn.addEventListener('click', () => {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(block.code).then(() => {
              copyBtn.textContent = '✓ Kopiert';
              setTimeout(() => { copyBtn.textContent = 'Kopieren'; }, 1600);
            });
          }
        });
        headBar.append(lang, copyBtn);
        box.appendChild(headBar);
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = block.code;
        pre.appendChild(code);
        box.appendChild(pre);
        wrapper.appendChild(box);
      } else if (block.type === 'columns') {
        const grid = document.createElement('div');
        grid.className = 'columns-block';
        const colL = document.createElement('div');
        colL.className = 'columns-col';
        if (block.leftHtml) colL.innerHTML = block.leftHtml;
        else colL.innerHTML = renderRichMarkdown(block.left || '');
        const colR = document.createElement('div');
        colR.className = 'columns-col';
        if (block.rightHtml) colR.innerHTML = block.rightHtml;
        else colR.innerHTML = renderRichMarkdown(block.right || '');
        grid.append(colL, colR);
        wrapper.appendChild(grid);
      } else if (block.type === 'video' && sanitizeMediaUrl(block.src)) {
        const fig = document.createElement('figure');
        fig.className = 'lesson-figure';
        const video = document.createElement('video');
        video.className = 'lesson-video';
        video.controls = true;
        video.src = sanitizeMediaUrl(block.src);
        fig.appendChild(video);
        if (block.caption) {
          const cap = document.createElement('figcaption');
          cap.textContent = block.caption;
          fig.appendChild(cap);
        }
        wrapper.appendChild(fig);
      } else if (block.type === 'divider') {
        const hr = document.createElement('hr');
        hr.className = 'lesson-divider';
        wrapper.appendChild(hr);
      } else if (block.type === 'list' && block.itemsText) {
        const listEl = document.createElement(block.style === 'ol' ? 'ol' : 'ul');
        listEl.className = 'lesson-list';
        block.itemsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .forEach((line) => {
            const li = document.createElement('li');
            li.innerHTML = renderRichMarkdown(line);
            listEl.appendChild(li);
          });
        wrapper.appendChild(listEl);
      } else if (block.type === 'image' && sanitizeMediaUrl(block.src)) {
        const fig = document.createElement('figure');
        fig.className = 'lesson-figure';
        const img = document.createElement('img');
        img.src = sanitizeMediaUrl(block.src);
        img.alt = block.caption || 'Abbildung';
        img.loading = 'lazy';
        fig.appendChild(img);
        if (block.caption) {
          const cap = document.createElement('figcaption');
          cap.textContent = block.caption;
          fig.appendChild(cap);
        }
        wrapper.appendChild(fig);
      } else if (block.type === 'table' && block.tableText) {
        const rows = block.tableText
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean)
          .map((r) => r.split('|').map((c) => c.trim()));
        if (rows.length > 0) {
          const wrap = document.createElement('div');
          wrap.className = 'lesson-table-wrap';
          const table = document.createElement('table');
          table.className = 'lesson-table';

          const thead = document.createElement('thead');
          const headTr = document.createElement('tr');
          rows[0].forEach((cell) => {
            const th = document.createElement('th');
            th.textContent = cell;
            headTr.appendChild(th);
          });
          thead.appendChild(headTr);
          table.appendChild(thead);

          if (rows.length > 1) {
            const tbody = document.createElement('tbody');
            rows.slice(1).forEach((row) => {
              const tr = document.createElement('tr');
              row.forEach((cell) => {
                const td = document.createElement('td');
                td.textContent = cell;
                tr.appendChild(td);
              });
              tbody.appendChild(tr);
            });
            table.appendChild(tbody);
          }

          wrap.appendChild(table);
          wrapper.appendChild(wrap);
        }
      } else if (block.type === 'chart' && block.dataText) {
        wrapper.appendChild(createSvgChartElement(block));
      } else if (block.type === 'plotter') {
        wrapper.appendChild(createInteractivePlotterElement(block));
      } else if (block.type === 'graph_quiz') {
        wrapper.appendChild(createGraphQuizElement(block));
      } else if (block.type === 'image_labels') {
        wrapper.appendChild(createImageLabelsElement(block));
      } else if (block.type === 'chem_balance') {
        wrapper.appendChild(createChemBalanceElement(block));
      } else if (block.type === 'cheatsheet') {
        wrapper.appendChild(createCheatsheetElement(block));
      } else if (block.type === 'calc_quiz') {
        wrapper.appendChild(createCalcQuizElement(block));
      } else if (block.type === 'text_analysis') {
        wrapper.appendChild(createTextAnalysisElement(block));
      } else if (block.type === 'ortho_quiz') {
        wrapper.appendChild(createOrthoQuizElement(block));
      } else if (block.type === 'wortfeld') {
        wrapper.appendChild(createWortfeldElement(block));
      } else if (block.type === 'feldermodell') {
        wrapper.appendChild(createFeldermodellElement(block));
      } else if (block.type === 'sentence_transform') {
        wrapper.appendChild(createSentenceTransformElement(block, blockKey));
      } else if (block.type === 'value_table_quiz') {
        wrapper.appendChild(createValueTableQuizElement(block, blockKey));
      } else if (block.type === 'equation_steps') {
        wrapper.appendChild(createEquationStepsElement(block, blockKey));
      } else if (block.type === 'fraction_quiz') {
        wrapper.appendChild(createFractionQuizElement(block, blockKey));
      } else if (block.type === 'prob_tree_quiz') {
        wrapper.appendChild(createProbTreeQuizElement(block, blockKey));
      } else if (window.KompendiumBlocks && window.KompendiumBlocks[block.type]) {
        wrapper.appendChild(
          window.KompendiumBlocks[block.type].renderPlayer(block, blockKey, {
            recordBlockScore,
            awardActiveLesson,
            openTargetLesson: (targetId) => {
              const all = getAllAvailableChapters();
              let target = targetId ? all.find((c) => c.id === targetId) : null;
              if (!target && state.activeLesson) {
                const idx = all.findIndex((c) => c.id === state.activeLesson.id);
                if (idx >= 0 && idx + 1 < all.length) target = all[idx + 1];
              }
              if (!target) return;
              if (!state.progress.unlockedLessons) state.progress.unlockedLessons = {};
              state.progress.unlockedLessons[target.id] = true;
              saveProgress();
              state.activeSubjectId = target.subjectId;
              renderSubjectSelect();
              loadLesson(target.file);
            }
          })
        );
      } else if (block.type === 'geometry') {
        wrapper.appendChild(createTangentGeometryElement(block));
      } else if (block.type === 'mermaid' && block.code) {
        wrapper.appendChild(createMermaidElement(block));
      } else if (block.type === 'three3d') {
        wrapper.appendChild(create3DSolidElement(block));
      } else if (block.type === 'audio') {
        wrapper.appendChild(createWaveSurferElement(block));
      } else if (block.type === 'formula') {
        wrapper.appendChild(createFormulaElement(block));
      } else if (block.type === 'h5p') {
        const box = document.createElement('div');
        box.className = 'inline-h5p-block';

        const header = document.createElement('div');
        header.className = 'inline-h5p-header';

        const title = document.createElement('h3');
        title.className = 'inline-h5p-title';
        title.textContent = block.title || 'Interaktive H5P-Übung';

        const badge = document.createElement('span');
        badge.className = 'inline-h5p-badge';
        badge.textContent = getH5PLabel(block.moduleId);

        header.append(title, badge);
        box.appendChild(header);

        const mount = document.createElement('div');
        mount.className = 'inline-h5p-body';
        box.appendChild(mount);

        if (block.data && renderNativeH5PWidget(mount, block, blockKey)) {
          // Rendered natively from Admin Block Editor
        } else if (block.h5pJsonPath && window.H5PStandalone && window.H5PStandalone.H5P) {
          new window.H5PStandalone.H5P(mount, {
            h5pJsonPath: block.h5pJsonPath,
            frameJs: 'assets/h5p/dist/frame.bundle.js',
            frameCss: 'assets/h5p/dist/styles/h5p.css',
            frame: true,
            copyright: false,
            export: false,
            icon: false,
            embed: false
          }).then(() => registerH5PxAPIHook());
        } else {
          const hint = document.createElement('p');
          hint.className = 'h5p-placeholder-text';
          hint.textContent = `H5P-Block (${block.moduleId || 'Modul'}) noch ohne Inhalt.`;
          mount.appendChild(hint);
        }

        wrapper.appendChild(box);
      }

      const lastEl = wrapper.lastElementChild;
      if (lastEl) {
        lastEl.dataset.blockKey = blockKey;
        if (block.gateNext) {
          lastEl.dataset.gateNext = '1';
          const isEx =
            block.type === 'h5p' ||
            block.type === 'graph_quiz' ||
            block.type === 'image_labels' ||
            block.type === 'chem_balance' ||
            block.type === 'calc_quiz' ||
            block.type === 'text_analysis' ||
            block.type === 'ortho_quiz' ||
            block.type === 'wortfeld' ||
            block.type === 'feldermodell' ||
            block.type === 'sentence_transform' ||
            block.type === 'value_table_quiz' ||
            block.type === 'equation_steps' ||
            block.type === 'fraction_quiz' ||
            block.type === 'prob_tree_quiz' ||
            (window.KompendiumBlocks && window.KompendiumBlocks[block.type] && window.KompendiumBlocks[block.type].isExercise);
          if (isEx) lastEl.dataset.isExercise = '1';
        }
        if (block.bgColor) lastEl.classList.add(`block-tint-${block.bgColor}`);
        if (block.size === 'sm') lastEl.style.fontSize = '0.9rem';
        else if (block.size === 'lg') lastEl.style.fontSize = '1.12rem';
        if (block.align === 'center') lastEl.style.textAlign = 'center';

        // Textbook frame (Example / Figure / Case / Exkurs with number, title & source)
        if (block.bookKind || block.bookTitle) {
          const frame = document.createElement('figure');
          frame.className = 'book-frame';
          if (lastEl.dataset.gateNext) {
            frame.dataset.gateNext = lastEl.dataset.gateNext;
            delete lastEl.dataset.gateNext;
          }
          if (lastEl.dataset.blockKey) {
            frame.dataset.blockKey = lastEl.dataset.blockKey;
          }
          if (lastEl.dataset.isExercise) {
            frame.dataset.isExercise = lastEl.dataset.isExercise;
          }

          const head = document.createElement('figcaption');
          head.className = 'book-frame-head';
          if (block.bookKind || block.bookNum) {
            const badge = document.createElement('span');
            badge.className = 'book-frame-badge';
            badge.textContent = `${block.bookKind || 'Beispiel'}${block.bookNum ? ' ' + block.bookNum : ''}`;
            head.appendChild(badge);
          }
          if (block.bookTitle) {
            const t = document.createElement('span');
            t.className = 'book-frame-title';
            t.textContent = block.bookTitle;
            head.appendChild(t);
          }

          const bodyWrap = document.createElement('div');
          bodyWrap.className = 'book-frame-body';
          lastEl.replaceWith(frame);
          bodyWrap.appendChild(lastEl);
          frame.append(head, bodyWrap);

          if (block.bookSource) {
            const srcEl = document.createElement('div');
            srcEl.className = 'book-frame-source';
            srcEl.textContent = block.bookSource;
            frame.appendChild(srcEl);
          }
        }
      }
    });

    wrapper.classList.add('lesson-blocks-wrapper');
    dom.lessonBody.appendChild(wrapper);
    applyGlossaryTooltips(wrapper);
    updateBlockGates();
    if (state.activeLesson && !window.location.search.includes('preview=1')) {
      if (analyticsSession.lessonId !== state.activeLesson.id) {
        flushLessonEngagement();
        analyticsSession.lessonId = state.activeLesson.id;
        analyticsSession.startedAt = Date.now();
        analyticsSession.maxScroll = 0;
        trackAnalytics({ type: 'view', lessonId: state.activeLesson.id });
      }
    }
  }

  function applyGlossaryTooltips(root) {
    const list = (state.curriculum && Array.isArray(state.curriculum.glossary)) ? state.curriculum.glossary : [];
    const valid = list
      .filter((g) => g && g.term && g.term.trim().length >= 2 && g.definition)
      .sort((a, b) => b.term.length - a.term.length);
    if (!valid.length) return;

    const escapedTerms = valid.map((g) => g.term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])(${escapedTerms.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    const lookup = new Map();
    valid.forEach((g) => lookup.set(g.term.trim().toLowerCase(), g));

    const skipTags = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'INPUT', 'TEXTAREA', 'BUTTON', 'A', 'SVG', 'SELECT']);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        let p = node.parentElement;
        while (p && p !== root) {
          if (skipTags.has(p.tagName) || p.classList.contains('glossary-term') || p.classList.contains('katex')) {
            return NodeFilter.FILTER_REJECT;
          }
          p = p.parentElement;
        }
        return regex.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });

    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);

    nodes.forEach((textNode) => {
      const text = textNode.nodeValue;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let m;
      while ((m = regex.exec(text)) !== null) {
        if (m.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
        }
        const matched = m[0];
        const entry = lookup.get(matched.toLowerCase());
        if (entry) {
          const span = document.createElement('span');
          span.className = 'glossary-term';
          span.tabIndex = 0;
          span.textContent = matched;
          const tip = document.createElement('span');
          tip.className = 'glossary-tooltip';
          tip.setAttribute('role', 'tooltip');
          const strong = document.createElement('strong');
          strong.textContent = entry.term;
          const body = document.createElement('span');
          body.textContent = entry.definition;
          tip.append(strong, body);
          span.appendChild(tip);
          frag.appendChild(span);
        } else {
          frag.appendChild(document.createTextNode(matched));
        }
        lastIdx = m.index + matched.length;
      }
      if (lastIdx < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
      textNode.replaceWith(frag);
    });
  }

  function renderEvaluationCard(lesson) {
    const storageKey = 'kompendium_eval_done_v1';
    let doneMap = {};
    try { doneMap = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { doneMap = {}; }

    const card = document.createElement('section');
    card.className = 'eval-card';

    if (doneMap[lesson.id]) {
      card.innerHTML = `
        <div class="eval-done">
          <span class="eval-done-icon">✓</span>
          <div>
            <strong>Vielen Dank für deine Evaluation!</strong>
            <p>Dein anonymes Feedback hilft dabei, diese Lerneinheit weiter zu verbessern.</p>
          </div>
        </div>
      `;
      return card;
    }

    const dims = [
      { key: 'clarity', label: 'Verständlichkeit & Struktur', desc: 'Die Inhalte waren klar strukturiert und gut verständlich.' },
      { key: 'relevance', label: 'Praxisrelevanz (Transfer)', desc: 'Das Gelernte lässt sich gut in meinen Alltag übertragen.' },
      { key: 'pacing', label: 'Anspruch & Tempo', desc: 'Das Tempo und der Schwierigkeitsgrad waren für mich genau richtig.' },
      { key: 'gain', label: 'Lernzuwachs', desc: 'Ich fühle mich nach dieser Einheit sicherer im Thema.' }
    ];
    const scores = { clarity: 0, relevance: 0, pacing: 0, gain: 0 };

    card.innerHTML = `
      <div class="eval-head">
        <div>
          <span class="eval-kicker">Anonyme Evaluation</span>
          <h3 class="eval-title">Wie hilfreich war diese Lerneinheit?</h3>
        </div>
        <span class="eval-scale-hint">1 = stimme gar nicht zu · 5 = stimme voll zu</span>
      </div>
    `;

    const dimsWrap = document.createElement('div');
    dimsWrap.className = 'eval-dims';

    dims.forEach((d) => {
      const row = document.createElement('div');
      row.className = 'eval-dim-row';

      const info = document.createElement('div');
      info.className = 'eval-dim-info';
      info.innerHTML = `<strong>${d.label}</strong><span>${d.desc}</span>`;

      const scale = document.createElement('div');
      scale.className = 'eval-likert';
      const btns = [];
      for (let v = 1; v <= 5; v += 1) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'eval-likert-btn';
        b.textContent = String(v);
        b.addEventListener('click', () => {
          scores[d.key] = v;
          btns.forEach((btnEl, idx) => btnEl.classList.toggle('is-selected', idx + 1 === v));
          updateSubmitState();
        });
        btns.push(b);
        scale.appendChild(b);
      }

      row.append(info, scale);
      dimsWrap.appendChild(row);
    });

    const commentInput = document.createElement('textarea');
    commentInput.className = 'eval-comment';
    commentInput.rows = 2;
    commentInput.maxLength = 400;
    commentInput.placeholder = 'Optional: Was war besonders hilfreich – oder was sollte noch verbessert werden?';

    const footer = document.createElement('div');
    footer.className = 'eval-footer';

    const note = document.createElement('span');
    note.className = 'eval-privacy-note';
    note.textContent = '100 % anonym · keine Speicherung persönlicher Daten';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'btn-primary';
    submitBtn.textContent = 'Feedback absenden';
    submitBtn.disabled = true;

    const updateSubmitState = () => {
      submitBtn.disabled = !(scores.clarity && scores.relevance && scores.pacing && scores.gain);
    };

    submitBtn.addEventListener('click', () => {
      trackAnalytics({
        type: 'eval',
        lessonId: lesson.id,
        ...scores,
        comment: commentInput.value.trim()
      });
      doneMap[lesson.id] = true;
      try { localStorage.setItem(storageKey, JSON.stringify(doneMap)); } catch { /* ignore */ }
      card.innerHTML = `
        <div class="eval-done">
          <span class="eval-done-icon">✓</span>
          <div>
            <strong>Vielen Dank für deine Evaluation!</strong>
            <p>Dein anonymes Feedback wurde gespeichert und hilft bei der Weiterentwicklung.</p>
          </div>
        </div>
      `;
    });

    footer.append(note, submitBtn);
    card.append(dimsWrap, commentInput, footer);
    return card;
  }

  function awardActiveLesson() {
    if (state.lastInteractedBlockKey) {
      recordBlockScore(state.lastInteractedBlockKey, 1, 1);
    }
    if (state.activeLesson) {
      completeLesson(state.activeLesson.id, state.activeLesson.points);
    }
  }

  function renderNativeH5PWidget(mount, block, blockKey) {
    const id = block.moduleId;
    const data = block.data;
    if (blockKey) {
      mount.addEventListener('click', () => {
        state.lastInteractedBlockKey = blockKey;
      }, true);
    }

    if ((id === 'H5P.MultiChoice' || id === 'H5P.SingleChoice') && Array.isArray(data.options)) {
      const isSingle = id === 'H5P.SingleChoice';
      const radioName = `sc-${Math.random().toString(36).slice(2, 8)}`;
      const q = document.createElement('p');
      q.className = 'ix-question';
      q.textContent = data.question || '';
      mount.appendChild(q);

      const list = document.createElement('div');
      list.className = 'ix-options';
      const inputs = [];

      // Fisher-Yates shuffle copy so answer order varies on every render
      const shuffledOptions = [...data.options];
      for (let i = shuffledOptions.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
      }

      shuffledOptions.forEach((opt) => {
        const optWrap = document.createElement('div');
        const label = document.createElement('label');
        label.className = 'ix-option';
        const chk = document.createElement('input');
        chk.type = isSingle ? 'radio' : 'checkbox';
        if (isSingle) chk.name = radioName;

        const fbNote = document.createElement('div');
        fbNote.className = 'ix-option-feedback';
        fbNote.hidden = true;

        inputs.push({ optWrap, chk, label, fbNote, feedback: (opt.feedback || '').trim(), correct: Boolean(opt.correct) });
        label.append(chk, document.createTextNode(opt.text || ''));
        optWrap.append(label, fbNote);
        list.appendChild(optWrap);
      });
      mount.appendChild(list);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary';
      btn.textContent = 'Überprüfen';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-secondary';
      resetBtn.textContent = 'Zurücksetzen';
      resetBtn.hidden = true;
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      btn.addEventListener('click', () => {
        const allRight = inputs.every((item) => item.chk.checked === item.correct);
        inputs.forEach((item) => {
          item.label.classList.remove('is-correct', 'is-wrong');
          item.fbNote.hidden = true;
          item.fbNote.className = 'ix-option-feedback';
          if (item.chk.checked) {
            item.label.classList.add(item.correct ? 'is-correct' : 'is-wrong');
            if (item.feedback) {
              item.fbNote.hidden = false;
              item.fbNote.classList.add(item.correct ? 'is-correct' : 'is-tip');
              item.fbNote.innerHTML = `<span class="ix-fb-icon">${item.correct ? '✓' : 'i'}</span><span>${renderRichMarkdown(item.feedback)}</span>`;
            }
          }
        });
        fb.className = `ix-feedback ${allRight ? 'is-ok' : 'is-err'}`;
        fb.textContent = allRight ? 'Richtig gelöst!' : 'Noch nicht ganz — prüfe deine Auswahl.';
        resetBtn.hidden = false;
        if (allRight) {
          if (blockKey) recordBlockScore(blockKey, 1, 1);
          awardActiveLesson();
        }
      });

      resetBtn.addEventListener('click', () => {
        for (let i = inputs.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [inputs[i], inputs[j]] = [inputs[j], inputs[i]];
        }
        inputs.forEach((item) => {
          item.chk.checked = false;
          item.label.classList.remove('is-correct', 'is-wrong');
          item.fbNote.hidden = true;
          list.appendChild(item.optWrap);
        });
        fb.textContent = '';
        resetBtn.hidden = true;
      });

      actions.append(btn, resetBtn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.DragText' && typeof data.text === 'string') {
      const parts = data.text.split(/(\*[^*]+\*)/g);
      const zones = [];
      const solutions = [];

      const p = document.createElement('p');
      p.className = 'ix-blanks-text';

      parts.forEach((part) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          const answer = part.slice(1, -1).trim();
          solutions.push(answer);

          const zone = document.createElement('span');
          zone.className = 'ix-dropzone';
          zone.dataset.answer = answer;
          zone.dataset.chipId = '';
          zone.textContent = '…';
          zone.title = 'Wort hierher ziehen (oder klicken zum Entfernen)';

          zones.push(zone);
          p.appendChild(zone);
        } else {
          p.appendChild(document.createTextNode(part));
        }
      });

      const bank = document.createElement('div');
      bank.className = 'ix-word-bank';
      const chipMap = new Map();

      const placeChipInZone = (chipId, zone) => {
        const chip = chipMap.get(chipId);
        if (!chip) return;

        // Release previous chip in this zone if any
        if (zone.dataset.chipId) {
          const prev = chipMap.get(zone.dataset.chipId);
          if (prev) prev.classList.remove('is-used');
        }

        zone.dataset.chipId = chipId;
        zone.textContent = chip.textContent;
        zone.classList.add('is-filled');
        zone.classList.remove('is-correct', 'is-wrong');
        chip.classList.add('is-used');
      };

      const clearZone = (zone) => {
        if (zone.dataset.chipId) {
          const prev = chipMap.get(zone.dataset.chipId);
          if (prev) prev.classList.remove('is-used');
        }
        zone.dataset.chipId = '';
        zone.textContent = '…';
        zone.classList.remove('is-filled', 'is-correct', 'is-wrong');
      };

      zones.forEach((zone) => {
        zone.addEventListener('dragover', (e) => {
          e.preventDefault();
          zone.classList.add('is-dragover');
        });
        zone.addEventListener('dragleave', () => {
          zone.classList.remove('is-dragover');
        });
        zone.addEventListener('drop', (e) => {
          e.preventDefault();
          zone.classList.remove('is-dragover');
          const chipId = e.dataTransfer.getData('text/plain');
          if (chipId) placeChipInZone(chipId, zone);
        });
        zone.addEventListener('click', () => {
          if (zone.dataset.chipId) clearZone(zone);
        });
      });

      const shuffled = solutions
        .map((word, idx) => ({ word, chipId: `chip-${idx}-${Math.random().toString(36).slice(2, 6)}` }))
        .sort(() => Math.random() - 0.5);

      shuffled.forEach(({ word, chipId }) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ix-word-chip';
        chip.draggable = true;
        chip.textContent = word;
        chipMap.set(chipId, chip);

        chip.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', chipId);
          e.dataTransfer.effectAllowed = 'move';
        });

        // Also support click-to-place for touch/mobile users
        chip.addEventListener('click', () => {
          const emptyZone = zones.find((z) => !z.dataset.chipId);
          if (emptyZone) placeChipInZone(chipId, emptyZone);
        });

        bank.appendChild(chip);
      });

      mount.append(bank, p);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary';
      btn.textContent = 'Überprüfen';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'sidebar-toggle';
      resetBtn.textContent = 'Zurücksetzen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      btn.addEventListener('click', () => {
        let correctCount = 0;
        zones.forEach((zone) => {
          const placed = zone.dataset.chipId ? zone.textContent.trim() : '';
          const ok = placed.toLowerCase() === zone.dataset.answer.toLowerCase();
          zone.classList.toggle('is-correct', ok);
          zone.classList.toggle('is-wrong', !ok);
          if (ok) correctCount++;
        });
        const allRight = zones.length > 0 && correctCount === zones.length;
        fb.className = `ix-feedback ${allRight ? 'is-ok' : 'is-err'}`;
        fb.textContent = allRight
          ? 'Alles richtig zugeordnet!'
          : `${correctCount} von ${zones.length} richtig.`;
        if (allRight) {
          if (blockKey) recordBlockScore(blockKey, 1, 1);
          awardActiveLesson();
        }
      });

      resetBtn.addEventListener('click', () => {
        zones.forEach(clearZone);
        fb.textContent = '';
      });

      actions.append(btn, resetBtn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.Blanks' && typeof data.text === 'string') {
      const parts = data.text.split(/(\*[^*]+\*)/g);
      const inputs = [];
      const solutions = [];

      const p = document.createElement('p');
      p.className = 'ix-blanks-text';

      parts.forEach((part) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          const answer = part.slice(1, -1).trim();
          solutions.push(answer);
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'ix-blank-input';
          inp.setAttribute('aria-label', 'Lücke ausfüllen');
          inputs.push({ inp, answer });
          p.appendChild(inp);
        } else {
          p.appendChild(document.createTextNode(part));
        }
      });

      if (id === 'H5P.DragText' && solutions.length > 0) {
        const bank = document.createElement('div');
        bank.className = 'ix-word-bank';
        const shuffled = [...solutions].sort(() => Math.random() - 0.5);
        shuffled.forEach((word) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'ix-word-chip';
          chip.textContent = word;
          chip.addEventListener('click', () => {
            const empty = inputs.find((item) => !item.inp.value.trim());
            if (empty) empty.inp.value = word;
          });
          bank.appendChild(chip);
        });
        mount.appendChild(bank);
      }

      mount.appendChild(p);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary';
      btn.textContent = 'Überprüfen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      btn.addEventListener('click', () => {
        let correctCount = 0;
        inputs.forEach(({ inp, answer }) => {
          const ok = inp.value.trim().toLowerCase() === answer.toLowerCase();
          inp.classList.toggle('is-correct', ok);
          inp.classList.toggle('is-wrong', !ok);
          if (ok) correctCount++;
        });
        const allRight = inputs.length > 0 && correctCount === inputs.length;
        fb.className = `ix-feedback ${allRight ? 'is-ok' : 'is-err'}`;
        fb.textContent = allRight
          ? 'Alle Lücken richtig!'
          : `${correctCount} von ${inputs.length} richtig.`;
        if (allRight) {
          if (blockKey) recordBlockScore(blockKey, 1, 1);
          awardActiveLesson();
        }
      });

      actions.append(btn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.TrueFalse') {
      const q = document.createElement('p');
      q.className = 'ix-question';
      q.textContent = data.statement || '';
      mount.appendChild(q);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      [
        { label: 'Wahr', val: true },
        { label: 'Falsch', val: false }
      ].forEach(({ label, val }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-secondary';
        btn.textContent = label;
        btn.addEventListener('click', () => {
          const ok = val === Boolean(data.answer);
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
          fb.textContent = ok ? 'Richtig!' : 'Leider falsch.';
          if (ok) awardActiveLesson();
        });
        actions.appendChild(btn);
      });

      actions.appendChild(fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.Flashcards' && Array.isArray(data.cards) && data.cards.length > 0) {
      let mode = 'browse'; // 'browse' | 'learn'
      let idx = 0;
      let flipped = false;
      const seen = new Set();

      // Spaced-repetition queue for learn mode
      let queue = [];
      let mastered = new Set();
      let learnDone = false;

      const shuffle = (arr) => {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };

      const unlockIfComplete = () => {
        if (blockKey) recordBlockScore(blockKey, 1, 1);
        awardActiveLesson();
      };

      const topBar = document.createElement('div');
      topBar.className = 'fc-topbar';

      const statusPill = document.createElement('span');
      statusPill.className = 'fc-status-pill';

      const modeBtn = document.createElement('button');
      modeBtn.type = 'button';
      modeBtn.className = 'fc-mode-btn';

      topBar.append(statusPill, modeBtn);

      const deck = document.createElement('div');
      deck.className = 'fc-deck';

      const scene = document.createElement('div');
      scene.className = 'fc-scene';
      scene.tabIndex = 0;
      scene.setAttribute('role', 'button');
      scene.setAttribute('aria-label', 'Karteikarte umdrehen');

      const inner = document.createElement('div');
      inner.className = 'fc-card-inner';

      const frontFace = document.createElement('div');
      frontFace.className = 'fc-face fc-face-front';
      frontFace.innerHTML = `
        <div class="fc-face-top">
          <span class="fc-face-badge">Frage</span>
          <span class="fc-face-num"></span>
        </div>
        <div class="fc-face-body"></div>
        <div class="fc-face-hint">↻ Klicken zum Umdrehen</div>
      `;

      const backFace = document.createElement('div');
      backFace.className = 'fc-face fc-face-back';
      backFace.innerHTML = `
        <div class="fc-face-top">
          <span class="fc-face-badge is-answer">Antwort</span>
          <span class="fc-face-num"></span>
        </div>
        <div class="fc-face-body"></div>
        <div class="fc-face-hint">↻ Zurück zur Frage</div>
      `;

      inner.append(frontFace, backFace);
      scene.appendChild(inner);
      deck.appendChild(scene);

      const doneBox = document.createElement('div');
      doneBox.className = 'fc-done-box';
      doneBox.hidden = true;
      doneBox.innerHTML = `
        <div class="fc-done-icon">✓</div>
        <h4 class="fc-done-title">Alle ${data.cards.length} Karten gemeistert!</h4>
        <p class="fc-done-sub">Super gemacht — du hast alle Karten im Lernmodus sicher beantwortet.</p>
      `;
      const restartLearnBtn = document.createElement('button');
      restartLearnBtn.type = 'button';
      restartLearnBtn.className = 'btn-primary';
      restartLearnBtn.textContent = 'Neue Runde starten';
      doneBox.appendChild(restartLearnBtn);

      const frontBody = frontFace.querySelector('.fc-face-body');
      const backBody = backFace.querySelector('.fc-face-body');
      const frontNum = frontFace.querySelector('.fc-face-num');
      const backNum = backFace.querySelector('.fc-face-num');

      const srBar = document.createElement('div');
      srBar.className = 'fc-sr-bar';
      srBar.hidden = true;

      const srAgain = document.createElement('button');
      srAgain.type = 'button';
      srAgain.className = 'fc-sr-btn is-again';
      srAgain.innerHTML = '<strong>Nochmal</strong><span>kommt bald wieder</span>';

      const srUnsure = document.createElement('button');
      srUnsure.type = 'button';
      srUnsure.className = 'fc-sr-btn is-unsure';
      srUnsure.innerHTML = '<strong>Unsicher</strong><span>später erneut</span>';

      const srKnown = document.createElement('button');
      srKnown.type = 'button';
      srKnown.className = 'fc-sr-btn is-known';
      srKnown.innerHTML = '<strong>Gewusst ✓</strong><span>gemeistert</span>';

      srBar.append(srAgain, srUnsure, srKnown);

      const nav = document.createElement('div');
      nav.className = 'fc-nav';

      const prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'btn-secondary fc-nav-btn';
      prev.textContent = '← Zurück';

      const dotsWrap = document.createElement('div');
      dotsWrap.className = 'fc-dots';

      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn-secondary fc-nav-btn';
      next.textContent = 'Weiter →';

      const startLearnMode = () => {
        mode = 'learn';
        queue = shuffle(data.cards.map((_, i) => i));
        mastered = new Set();
        learnDone = false;
        flipped = false;
        renderCard();
      };

      const renderCard = () => {
        modeBtn.classList.toggle('is-active', mode === 'learn');
        modeBtn.textContent = mode === 'learn' ? 'Lernmodus beenden' : '🧠 Lernmodus starten';

        if (mode === 'learn') {
          nav.hidden = true;
          statusPill.textContent = `Lernmodus · Gemeistert: ${mastered.size} / ${data.cards.length}`;
          statusPill.classList.toggle('is-done', learnDone);

          if (learnDone || queue.length === 0) {
            deck.hidden = true;
            srBar.hidden = true;
            doneBox.hidden = false;
            return;
          }

          doneBox.hidden = true;
          deck.hidden = false;
          const cardIdx = queue[0];
          const c = data.cards[cardIdx];
          const numLabel = `Noch ${queue.length} im Stapel`;
          frontNum.textContent = numLabel;
          backNum.textContent = numLabel;
          frontBody.innerHTML = renderRichMarkdown(c.front || '—');
          backBody.innerHTML = renderRichMarkdown(c.back || '—');
          inner.classList.toggle('is-flipped', flipped);
          deck.classList.toggle('has-stack', queue.length > 1);
          srBar.hidden = !flipped;
          return;
        }

        // Browse mode
        doneBox.hidden = true;
        deck.hidden = false;
        srBar.hidden = true;
        nav.hidden = false;

        const allSeen = seen.size >= data.cards.length;
        statusPill.textContent = allSeen
          ? `Alle ${data.cards.length} Karten angesehen ✓`
          : `Angesehen: ${seen.size} / ${data.cards.length}`;
        statusPill.classList.toggle('is-done', allSeen);

        const c = data.cards[idx];
        const numLabel = `${idx + 1} / ${data.cards.length}`;
        frontNum.textContent = numLabel;
        backNum.textContent = numLabel;
        frontBody.innerHTML = renderRichMarkdown(c.front || '—');
        backBody.innerHTML = renderRichMarkdown(c.back || '—');
        inner.classList.toggle('is-flipped', flipped);
        deck.classList.toggle('has-stack', data.cards.length > 1);

        dotsWrap.innerHTML = '';
        data.cards.forEach((_, i) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = `fc-dot${i === idx ? ' is-active' : ''}${seen.has(i) ? ' is-seen' : ''}`;
          dot.title = `Karte ${i + 1}`;
          dot.addEventListener('click', () => {
            idx = i;
            flipped = false;
            renderCard();
          });
          dotsWrap.appendChild(dot);
        });
      };

      const rateLearnCard = (rating) => {
        if (mode !== 'learn' || queue.length === 0) return;
        const current = queue.shift();
        if (rating === 'again') {
          // Re-insert near front (1-2 cards later)
          const insertAt = Math.min(2, queue.length);
          queue.splice(insertAt, 0, current);
        } else if (rating === 'unsure') {
          // Re-insert at end of deck
          queue.push(current);
        } else {
          mastered.add(current);
        }
        flipped = false;
        if (queue.length === 0) {
          learnDone = true;
          unlockIfComplete();
        }
        renderCard();
      };

      srAgain.addEventListener('click', () => rateLearnCard('again'));
      srUnsure.addEventListener('click', () => rateLearnCard('unsure'));
      srKnown.addEventListener('click', () => rateLearnCard('known'));
      restartLearnBtn.addEventListener('click', startLearnMode);

      modeBtn.addEventListener('click', () => {
        if (mode === 'learn') {
          mode = 'browse';
          flipped = false;
          renderCard();
        } else {
          startLearnMode();
        }
      });

      const toggleFlip = () => {
        flipped = !flipped;
        if (mode === 'browse' && flipped) {
          seen.add(idx);
          if (seen.size >= data.cards.length) {
            unlockIfComplete();
          }
        }
        renderCard();
      };

      scene.addEventListener('click', toggleFlip);
      scene.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          toggleFlip();
        }
      });

      prev.addEventListener('click', () => {
        idx = (idx - 1 + data.cards.length) % data.cards.length;
        flipped = false;
        renderCard();
      });

      next.addEventListener('click', () => {
        idx = (idx + 1) % data.cards.length;
        flipped = false;
        renderCard();
      });

      nav.append(prev, dotsWrap, next);
      mount.append(topBar, deck, doneBox, srBar, nav);
      renderCard();
      return true;
    }

    if (id === 'H5P.Accordion' && Array.isArray(data.items)) {
      data.items.forEach((item) => {
        const det = document.createElement('details');
        det.className = 'ix-accordion-item';
        const sum = document.createElement('summary');
        sum.textContent = item.title || 'Eintrag';
        const p = document.createElement('p');
        p.textContent = item.content || '';
        det.append(sum, p);
        mount.appendChild(det);
      });
      return true;
    }

    if (id === 'H5P.MarkTheWords' && typeof data.text === 'string') {
      const p = document.createElement('p');
      p.className = 'ix-blanks-text';
      const tokens = data.text.split(/(\s+)/);
      const wordBtns = [];

      tokens.forEach((tok) => {
        if (/^\s+$/.test(tok)) {
          p.appendChild(document.createTextNode(tok));
          return;
        }
        const isTarget = tok.startsWith('*') && tok.endsWith('*') && tok.length > 2;
        const clean = isTarget ? tok.slice(1, -1) : tok;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ix-mark-word';
        btn.textContent = clean;
        btn.addEventListener('click', () => btn.classList.toggle('is-selected'));
        wordBtns.push({ btn, isTarget });
        p.appendChild(btn);
      });
      mount.appendChild(p);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Überprüfen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      checkBtn.addEventListener('click', () => {
        let ok = true;
        wordBtns.forEach(({ btn, isTarget }) => {
          const sel = btn.classList.contains('is-selected');
          btn.classList.remove('is-correct', 'is-wrong');
          if (sel && isTarget) btn.classList.add('is-correct');
          else if (sel && !isTarget) {
            btn.classList.add('is-wrong');
            ok = false;
          } else if (!sel && isTarget) {
            ok = false;
          }
        });
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        fb.textContent = ok ? 'Alle Begriffe korrekt markiert!' : 'Noch nicht ganz — prüfe deine Markierungen.';
        if (ok) awardActiveLesson();
      });

      actions.append(checkBtn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.SortParagraphs' && typeof data.stepsText === 'string') {
      const correctOrder = data.stepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const current = [...correctOrder].sort(() => Math.random() - 0.5);

      const list = document.createElement('div');
      list.className = 'ix-sort-list';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      const renderSort = (checked) => {
        list.innerHTML = '';
        let dragIdx = null;
        current.forEach((text, i) => {
          const row = document.createElement('div');
          row.className = 'ix-sort-row';
          row.draggable = true;
          row.style.cursor = 'grab';
          if (checked) {
            row.classList.add(text === correctOrder[i] ? 'is-correct' : 'is-wrong');
          }

          row.addEventListener('dragstart', () => {
            dragIdx = i;
            row.style.opacity = '0.5';
          });
          row.addEventListener('dragend', () => {
            row.style.opacity = '1';
          });
          row.addEventListener('dragover', (e) => e.preventDefault());
          row.addEventListener('drop', (e) => {
            e.preventDefault();
            if (dragIdx === null || dragIdx === i) return;
            const [moved] = current.splice(dragIdx, 1);
            current.splice(i, 0, moved);
            dragIdx = null;
            renderSort(false);
          });
          const span = document.createElement('span');
          span.textContent = `${i + 1}. ${text}`;

          const btns = document.createElement('div');
          btns.className = 'ix-sort-btns';
          const up = document.createElement('button');
          up.type = 'button';
          up.className = 'sidebar-toggle';
          up.textContent = '↑';
          up.disabled = i === 0;
          up.addEventListener('click', () => {
            [current[i - 1], current[i]] = [current[i], current[i - 1]];
            renderSort(false);
          });

          const down = document.createElement('button');
          down.type = 'button';
          down.className = 'sidebar-toggle';
          down.textContent = '↓';
          down.disabled = i === current.length - 1;
          down.addEventListener('click', () => {
            [current[i + 1], current[i]] = [current[i], current[i + 1]];
            renderSort(false);
          });

          btns.append(up, down);
          row.append(span, btns);
          list.appendChild(row);
        });
      };

      renderSort(false);
      mount.appendChild(list);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary';
      btn.textContent = 'Reihenfolge prüfen';
      btn.addEventListener('click', () => {
        const ok = current.every((t, i) => t === correctOrder[i]);
        renderSort(true);
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        fb.textContent = ok ? 'Perfekte Reihenfolge!' : 'Noch nicht ganz in der richtigen Reihenfolge.';
        if (ok) awardActiveLesson();
      });

      actions.append(btn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.MemoryGame' && Array.isArray(data.pairs) && data.pairs.length > 0) {
      const cards = [];
      data.pairs.forEach((pair, pairId) => {
        cards.push({ pairId, text: pair.a || '?', matched: false, flipped: false });
        cards.push({ pairId, text: pair.b || '?', matched: false, flipped: false });
      });
      cards.sort(() => Math.random() - 0.5);

      const grid = document.createElement('div');
      grid.className = 'ix-memory-grid';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';
      let open = [];
      let lock = false;

      const renderMemory = () => {
        grid.innerHTML = '';
        cards.forEach((card) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ix-memory-card';
          if (card.matched) btn.classList.add('is-matched');
          else if (card.flipped) btn.classList.add('is-flipped');
          btn.textContent = card.flipped || card.matched ? card.text : '?';

          btn.addEventListener('click', () => {
            if (lock || card.flipped || card.matched) return;
            card.flipped = true;
            open.push(card);
            renderMemory();

            if (open.length === 2) {
              lock = true;
              const [c1, c2] = open;
              if (c1.pairId === c2.pairId) {
                c1.matched = true;
                c2.matched = true;
                open = [];
                lock = false;
                renderMemory();
                if (cards.every((c) => c.matched)) {
                  fb.className = 'ix-feedback is-ok';
                  fb.textContent = 'Alle Paare gefunden!';
                  awardActiveLesson();
                }
              } else {
                setTimeout(() => {
                  c1.flipped = false;
                  c2.flipped = false;
                  open = [];
                  lock = false;
                  renderMemory();
                }, 750);
              }
            }
          });
          grid.appendChild(btn);
        });
      };

      renderMemory();
      mount.append(grid, fb);
      return true;
    }

    if (id === 'H5P.Summary' && Array.isArray(data.statements)) {
      const q = document.createElement('p');
      q.className = 'ix-question';
      q.textContent = data.prompt || 'Wähle die korrekte Kernaussage:';
      mount.appendChild(q);

      const list = document.createElement('div');
      list.className = 'ix-options';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      data.statements.forEach((st) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ix-option';
        btn.textContent = st.text || '';
        btn.addEventListener('click', () => {
          list.querySelectorAll('.ix-option').forEach((el) => el.classList.remove('is-correct', 'is-wrong'));
          btn.classList.add(st.correct ? 'is-correct' : 'is-wrong');
          fb.className = `ix-feedback ${st.correct ? 'is-ok' : 'is-err'}`;
          fb.textContent = st.correct ? 'Genau richtig zusammengefasst!' : 'Diese Aussage trifft nicht zu.';
          if (st.correct) awardActiveLesson();
        });
        list.appendChild(btn);
      });

      mount.append(list, fb);
      return true;
    }

    if (id === 'H5P.Timeline' && Array.isArray(data.events)) {
      const tl = document.createElement('div');
      tl.className = 'ix-timeline';
      data.events.forEach((ev) => {
        const item = document.createElement('div');
        item.className = 'ix-timeline-item';

        const date = document.createElement('span');
        date.className = 'ix-timeline-date';
        date.textContent = ev.date || '';

        const title = document.createElement('h4');
        title.className = 'ix-timeline-title';
        title.textContent = ev.title || '';

        const desc = document.createElement('p');
        desc.className = 'ix-timeline-desc';
        desc.textContent = ev.desc || '';

        item.append(date, title, desc);
        tl.appendChild(item);
      });
      mount.appendChild(tl);
      return true;
    }

    if (id === 'H5P.DragQuestion' && Array.isArray(data.items) && data.items.length > 0) {
      const uniqueZones = [...new Set(data.items.map((it) => (it.zone || '').trim()).filter(Boolean))];
      if (data.prompt && data.prompt.trim()) {
        const promptEl = document.createElement('p');
        promptEl.className = 'ix-question';
        promptEl.textContent = data.prompt.trim();
        mount.appendChild(promptEl);
      }

      const bankStatus = document.createElement('div');
      bankStatus.style.cssText = 'font-size:0.8rem;font-weight:600;color:#64748B;margin-bottom:0.45rem;';

      const bank = document.createElement('div');
      bank.className = 'ix-word-bank';

      const placedMap = new Map();
      const shuffled = data.items
        .map((it, idx) => ({ ...it, cid: `dq-${idx}` }))
        .sort(() => Math.random() - 0.5);

      const grid = document.createElement('div');
      grid.className = 'ix-zones-grid';

      let isCheckedState = false;

      const attachPointerDrag = (chip, it, isPlaced, isLocked) => {
        if (isLocked) {
          chip.style.cursor = 'default';
          return;
        }
        chip.style.touchAction = 'none';
        chip.style.cursor = 'grab';

        chip.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          const rect = chip.getBoundingClientRect();
          const offsetX = e.clientX - rect.left;
          const offsetY = e.clientY - rect.top;
          const startX = e.clientX;
          const startY = e.clientY;
          let dragging = false;
          let ghost = null;
          let activeBox = null;

          const clearHighlights = () => {
            grid.querySelectorAll('.ix-zone-box.is-dragover').forEach((b) => b.classList.remove('is-dragover'));
          };

          const onMove = (ev) => {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            if (!dragging && Math.hypot(dx, dy) > 4) {
              dragging = true;
              ghost = chip.cloneNode(true);
              ghost.style.cssText = `
                position:fixed;
                left:${ev.clientX - offsetX}px;
                top:${ev.clientY - offsetY}px;
                width:${rect.width}px;
                margin:0;
                z-index:9999;
                pointer-events:none;
                cursor:grabbing;
                transform:rotate(-1.2deg) scale(1.02);
                box-shadow:0 14px 32px rgba(29,78,216,0.22);
                opacity:0.97;
              `;
              document.body.appendChild(ghost);
              chip.style.opacity = '0.28';
            }
            if (!dragging || !ghost) return;
            ghost.style.left = `${ev.clientX - offsetX}px`;
            ghost.style.top = `${ev.clientY - offsetY}px`;

            clearHighlights();
            const under = document.elementsFromPoint(ev.clientX, ev.clientY);
            activeBox = under.find((el) => el.classList && el.classList.contains('ix-zone-box')) || null;
            if (activeBox) activeBox.classList.add('is-dragover');
          };

          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            clearHighlights();
            if (ghost) ghost.remove();
            chip.style.opacity = '';

            if (dragging) {
              if (activeBox && activeBox.dataset.zoneName) {
                placedMap.set(it.cid, activeBox.dataset.zoneName);
              } else if (isPlaced) {
                placedMap.delete(it.cid);
              }
              renderDragQ(isCheckedState);
            } else {
              // Quick click fallback
              if (isPlaced) {
                placedMap.delete(it.cid);
              } else if (uniqueZones[0]) {
                placedMap.set(it.cid, uniqueZones[0]);
              }
              renderDragQ(isCheckedState);
            }
          };

          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });
      };

      const renderDragQ = (checked) => {
        isCheckedState = Boolean(checked);
        bank.innerHTML = '';
        let unplacedCount = 0;
        shuffled.forEach((it) => {
          if (placedMap.has(it.cid)) return;
          unplacedCount += 1;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'ix-word-chip';
          chip.textContent = it.label;
          attachPointerDrag(chip, it, false, false);
          bank.appendChild(chip);
        });
        bank.hidden = unplacedCount === 0;
        bankStatus.textContent =
          unplacedCount > 0
            ? `Noch ${unplacedCount} ${unplacedCount === 1 ? 'Karte' : 'Karten'} zuzuordnen — ziehe sie in die passende Zielzone:`
            : 'Alle Karten platziert — klicke jetzt auf „Überprüfen“.';

        grid.innerHTML = '';
        uniqueZones.forEach((zName) => {
          const box = document.createElement('div');
          box.className = 'ix-zone-box';
          box.dataset.zoneName = zName;
          const title = document.createElement('p');
          title.className = 'ix-zone-title';
          title.textContent = zName;
          const itemsWrap = document.createElement('div');
          itemsWrap.className = 'ix-zone-items';

          shuffled
            .filter((it) => placedMap.get(it.cid) === zName)
            .forEach((it) => {
              const chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'ix-word-chip';
              chip.textContent = it.label;
              let isLocked = false;
              if (checked) {
                const ok = it.zone.trim() === zName;
                chip.classList.add(ok ? 'is-correct' : 'is-wrong');
                isLocked = ok;
              }
              attachPointerDrag(chip, it, true, isLocked);
              itemsWrap.appendChild(chip);
            });

          box.append(title, itemsWrap);
          grid.appendChild(box);
        });
      };

      renderDragQ(false);
      mount.append(bankStatus, bank, grid);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-primary';
      checkBtn.textContent = 'Überprüfen';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-secondary';
      resetBtn.textContent = 'Zurücksetzen';
      const solveBtn = document.createElement('button');
      solveBtn.type = 'button';
      solveBtn.className = 'btn-secondary';
      solveBtn.textContent = 'Lösung anzeigen';
      solveBtn.hidden = true;
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      checkBtn.addEventListener('click', () => {
        renderDragQ(true);
        const right = shuffled.filter((it) => placedMap.get(it.cid) === it.zone.trim()).length;
        const ok = right === shuffled.length;
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        fb.textContent = ok ? 'Alle Elemente richtig zugeordnet!' : `${right} von ${shuffled.length} richtig.`;
        solveBtn.hidden = ok;
        if (ok) {
          if (blockKey) recordBlockScore(blockKey, 1, 1);
          awardActiveLesson();
        }
      });

      solveBtn.addEventListener('click', () => {
        shuffled.forEach((it) => placedMap.set(it.cid, it.zone.trim()));
        renderDragQ(true);
        solveBtn.hidden = true;
        fb.className = 'ix-feedback is-ok';
        fb.textContent = 'Lösung eingeblendet.';
      });

      resetBtn.addEventListener('click', () => {
        placedMap.clear();
        for (let i = shuffled.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        solveBtn.hidden = true;
        fb.textContent = '';
        fb.className = 'ix-feedback';
        renderDragQ(false);
      });

      actions.append(checkBtn, resetBtn, solveBtn, fb);
      mount.appendChild(actions);
      return true;
    }

    if (id === 'H5P.CoursePresentation' && Array.isArray(data.slides) && data.slides.length > 0) {
      let idx = 0;
      const stage = document.createElement('div');
      stage.className = 'ix-slide-stage';

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'btn-secondary';
      prev.textContent = '← Zurück';
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn-secondary';
      next.textContent = 'Weiter →';
      const fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.className = 'sidebar-toggle';
      fsBtn.textContent = '⛶ Vollbild';
      fsBtn.addEventListener('click', () => {
        if (stage.requestFullscreen) stage.requestFullscreen();
      });

      const dotsWrap = document.createElement('div');
      dotsWrap.className = 'ix-slide-dots';

      const renderSlide = () => {
        const s = data.slides[idx];
        const layout = s.layout || 'standard';
        const theme = s.theme || 'light';

        const vAlign = s.valign || (layout === 'title' ? 'center' : 'top');
        stage.className = `ix-slide-stage layout-${layout} theme-${theme}${s.font ? ` font-${s.font}` : ''}${s.align ? ` align-${s.align}` : ''} valign-${vAlign}`;
        stage.innerHTML = '';

        const textCol = document.createElement('div');
        const titleEl = document.createElement('h4');
        titleEl.className = 'ix-slide-title';
        titleEl.textContent = s.title || `Folie ${idx + 1}`;
        textCol.appendChild(titleEl);

        if (s.subtitle) {
          const subEl = document.createElement('p');
          subEl.className = 'ix-slide-subtitle';
          subEl.textContent = s.subtitle;
          textCol.appendChild(subEl);
        }

        if (s.contentHtml) {
          const richDiv = document.createElement('div');
          richDiv.className = 'ix-slide-content';
          richDiv.innerHTML = sanitizeInlineHtml(s.contentHtml);
          textCol.appendChild(richDiv);
        } else {
          const lines = (s.content || '').split('\n').map((l) => l.trim()).filter(Boolean);
          const bullets = lines.filter((l) => l.startsWith('- '));
          const paras = lines.filter((l) => !l.startsWith('- '));

          paras.forEach((line) => {
            const p = document.createElement('p');
            p.className = 'ix-slide-content';
            p.textContent = line;
            textCol.appendChild(p);
          });

          if (bullets.length > 0) {
            const ul = document.createElement('ul');
            ul.className = 'ix-slide-list';
            bullets.forEach((b) => {
              const li = document.createElement('li');
              li.textContent = b.slice(2).trim();
              ul.appendChild(li);
            });
            textCol.appendChild(ul);
          }
        }

        if (s.image && (layout === 'split' || (s.imgPos || 'right') !== 'bottom')) {
          const split = document.createElement('div');
          split.className = `ix-slide-split${s.imgPos === 'left' ? ' img-left' : ''}`;
          const img = document.createElement('img');
          img.className = 'ix-slide-img';
          img.src = s.image;
          img.alt = s.title || 'Folienbild';
          split.append(textCol, img);
          stage.appendChild(split);
        } else if (layout === 'columns') {
          const cols = document.createElement('div');
          cols.className = 'ix-slide-columns';
          const rightCol = document.createElement('div');
          const rP = document.createElement('p');
          rP.className = 'ix-slide-content';
          rP.style.whiteSpace = 'pre-line';
          rP.textContent = s.contentRight || '';
          rightCol.appendChild(rP);
          cols.append(textCol, rightCol);
          stage.appendChild(cols);
        } else {
          stage.appendChild(textCol);
          if (s.image) {
            const img = document.createElement('img');
            img.className = 'ix-slide-img-bottom';
            img.src = s.image;
            img.alt = s.title || 'Folienbild';
            stage.appendChild(img);
          }
        }

        const num = document.createElement('span');
        num.className = 'ix-slide-num';
        num.textContent = `${idx + 1} / ${data.slides.length}`;
        stage.appendChild(num);

        const prog = document.createElement('div');
        prog.className = 'ix-slide-progress';
        const fill = document.createElement('div');
        fill.className = 'ix-slide-progress-fill';
        fill.style.width = `${Math.round(((idx + 1) / data.slides.length) * 100)}%`;
        prog.appendChild(fill);
        stage.appendChild(prog);

        dotsWrap.innerHTML = '';
        data.slides.forEach((_, i) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = `ix-slide-dot${i === idx ? ' is-active' : ''}`;
          dot.setAttribute('aria-label', `Folie ${i + 1}`);
          dot.addEventListener('click', () => {
            idx = i;
            renderSlide();
          });
          dotsWrap.appendChild(dot);
        });

        prev.disabled = idx === 0;
        next.disabled = idx === data.slides.length - 1;
        renderMathHook(stage);
      };

      const goPrev = () => {
        if (idx > 0) {
          idx--;
          renderSlide();
        }
      };
      const goNext = () => {
        if (idx < data.slides.length - 1) {
          idx++;
          renderSlide();
        }
      };

      prev.addEventListener('click', goPrev);
      next.addEventListener('click', goNext);

      // Keyboard navigation (ArrowRight / Space / ArrowLeft) in fullscreen or when focused
      stage.tabIndex = 0;
      const onSlideKey = (e) => {
        const isFs = document.fullscreenElement === stage;
        if (!isFs && document.activeElement !== stage) return;
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          goNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        }
      };
      document.addEventListener('keydown', onSlideKey);

      actions.append(prev, next, fsBtn, dotsWrap);
      mount.append(stage, actions);
      renderSlide();
      return true;
    }

    if (id === 'H5P.InteractiveVideo') {
      if (!data.src) {
        const hint = document.createElement('p');
        hint.className = 'h5p-placeholder-text';
        hint.textContent = 'Trage im Admin-Editor eine Video-URL (MP4/WebM) ein.';
        mount.appendChild(hint);
        return true;
      }

      const video = document.createElement('video');
      video.className = 'lesson-video';
      video.controls = true;
      video.src = data.src;
      mount.appendChild(video);

      const cpBox = document.createElement('div');
      cpBox.className = 'ix-video-checkpoint';
      cpBox.hidden = true;
      mount.appendChild(cpBox);

      const triggered = new Set();
      const cps = Array.isArray(data.checkpoints) ? data.checkpoints : [];

      video.addEventListener('timeupdate', () => {
        const t = Math.floor(video.currentTime);
        const hit = cps.find((c, i) => !triggered.has(i) && Number(c.time) === t);
        if (!hit) return;

        const hitIdx = cps.indexOf(hit);
        triggered.add(hitIdx);
        video.pause();

        cpBox.hidden = false;
        cpBox.innerHTML = '';
        const q = document.createElement('p');
        q.className = 'ix-question';
        q.textContent = hit.question || 'Zwischenfrage';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-primary';
        btn.textContent = `Antwort: ${hit.correct || 'Weiter'}`;
        btn.addEventListener('click', () => {
          cpBox.hidden = true;
          video.play();
          if (triggered.size >= cps.length) awardActiveLesson();
        });
        cpBox.append(q, btn);
      });
      return true;
    }

    return false;
  }

  function renderExerciseState() {
    const lesson = state.activeLesson;
    const section = document.getElementById('exercise-section');
    if (!section) return;

    const hasExternalH5P = Boolean(lesson && lesson.exercise && lesson.exercise.h5pJsonPath);
    section.hidden = !hasExternalH5P;
    if (!hasExternalH5P) return;

    const completed = isLessonCompleted(lesson.id);

    dom.exerciseHeading.textContent = lesson.exercise.title || 'Übung';
    dom.exerciseDescription.textContent = lesson.exercise.description || '';
    dom.exerciseStatus.textContent = completed
      ? `Abgeschlossen (+${lesson.points} Punkte)`
      : `Offen (${lesson.points} Punkte)`;

    dom.simulateSolveBtn.disabled = completed;
    dom.simulateSolveBtn.textContent = completed
      ? 'Übung bereits abgeschlossen'
      : 'Übung als gelöst simulieren';
  }

  // --- Math & H5P integration hooks ---

  const loadedScripts = new Map();

  function loadScriptOnce(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const promise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
    loadedScripts.set(src, promise);
    return promise;
  }

  function createMermaidElement(block) {
    const wrap = document.createElement('figure');
    wrap.className = 'chart-block';

    if (block.title) {
      const cap = document.createElement('figcaption');
      cap.className = 'chart-title';
      cap.textContent = block.title;
      wrap.appendChild(cap);
    }

    const target = document.createElement('div');
    target.className = 'mermaid-target';
    target.style.textAlign = 'center';
    target.textContent = 'Diagramm wird gerendert …';
    wrap.appendChild(target);

    loadScriptOnce('assets/libs/mermaid.min.js')
      .then(async () => {
        if (!window.mermaid) return;
        window.mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          flowchart: {
            htmlLabels: true,
            padding: 24,
            nodeSpacing: 46,
            rankSpacing: 52,
            curve: 'basis',
            useMaxWidth: false
          },
          themeVariables: {
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSize: '14px',
            primaryColor: '#EFF6FF',
            primaryTextColor: '#0F172A',
            primaryBorderColor: '#1D4ED8',
            lineColor: '#1D4ED8',
            secondaryColor: '#F8FAFC',
            tertiaryColor: '#FFFFFF'
          }
        });
        const id = `mmd-${Math.random().toString(36).slice(2, 9)}`;
        // Prevent Mermaid v11 "Unsupported markdown: list" using non-breaking space after number/dot
        const safeCode = String(block.code || '')
          .replace(/(\d+)\.\s+/g, '$1.\u00A0')
          .replace(/([\[({"`]|<br\s*\/?>|\n)\s*[-*]\s+/gi, '$1•\u00A0');
        const { svg } = await window.mermaid.render(id, safeCode);
        target.innerHTML = svg;
        const svgEl = target.querySelector('svg');
        if (svgEl) {
          svgEl.style.display = 'block';
          svgEl.style.margin = '0 auto';
          svgEl.style.maxWidth = '100%';
          svgEl.style.height = 'auto';
          svgEl.style.cursor = 'zoom-in';
          svgEl.title = 'Klicken zum Vergrößern';

          const openZoom = () => {
            const overlay = document.createElement('div');
            overlay.style.cssText =
              'position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:1.5rem;cursor:zoom-out;';
            const modal = document.createElement('div');
            modal.style.cssText =
              'position:relative;max-width:94vw;max-height:90vh;overflow:auto;background:#FFFFFF;border-radius:16px;padding:1.75rem 2rem;box-shadow:0 24px 60px rgba(0,0,0,0.35);cursor:default;';
            modal.innerHTML = svg;
            const bigSvg = modal.querySelector('svg');
            if (bigSvg) {
              bigSvg.style.display = 'block';
              bigSvg.style.margin = '0 auto';
              bigSvg.style.width = 'auto';
              bigSvg.style.maxWidth = '88vw';
              bigSvg.style.maxHeight = '80vh';
              bigSvg.style.height = 'auto';
            }
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.textContent = '× Schließen';
            closeBtn.style.cssText =
              'position:sticky;top:0;float:right;padding:0.35rem 0.75rem;background:#F1F5F9;border:1px solid #CBD5E1;border-radius:8px;font-size:0.82rem;font-weight:600;color:#0F172A;cursor:pointer;';
            const close = () => {
              overlay.remove();
              document.removeEventListener('keydown', onEsc);
            };
            const onEsc = (e) => { if (e.key === 'Escape') close(); };
            closeBtn.addEventListener('click', close);
            overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
            document.addEventListener('keydown', onEsc);
            modal.prepend(closeBtn);
            overlay.appendChild(modal);
            document.body.appendChild(overlay);
          };

          svgEl.addEventListener('click', openZoom);
          const zoomHint = document.createElement('div');
          zoomHint.style.cssText = 'text-align:center;margin-top:0.5rem;';
          const zBtn = document.createElement('button');
          zBtn.type = 'button';
          zBtn.className = 'btn-secondary';
          zBtn.style.cssText = 'font-size:0.78rem;padding:0.32rem 0.75rem;';
          zBtn.textContent = '⤢ Diagramm vergrößern';
          zBtn.addEventListener('click', openZoom);
          zoomHint.appendChild(zBtn);
          target.appendChild(zoomHint);
        }
      })
      .catch(() => {
        target.textContent = 'Mermaid-Diagramm konnte nicht geladen werden.';
      });

    return wrap;
  }

  function createWaveSurferElement(block) {
    const wrap = document.createElement('div');
    wrap.className = 'plotter-block';

    const header = document.createElement('div');
    header.className = 'plotter-header';
    const title = document.createElement('strong');
    title.textContent = block.title || 'Hörbeispiel';
    header.appendChild(title);
    wrap.appendChild(header);

    if (!block.src) {
      const hint = document.createElement('p');
      hint.className = 'h5p-placeholder-text';
      hint.textContent = 'Trage im Admin-Editor eine Audio-URL (MP3/WAV) ein.';
      wrap.appendChild(hint);
      return wrap;
    }

    const waveEl = document.createElement('div');
    waveEl.style.marginBottom = '0.85rem';
    wrap.appendChild(waveEl);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'btn-secondary';
    playBtn.textContent = '▶ Abspielen';
    actions.appendChild(playBtn);
    wrap.appendChild(actions);

    if (block.transcript) {
      const det = document.createElement('details');
      det.className = 'ix-accordion-item';
      det.style.marginTop = '1rem';
      const sum = document.createElement('summary');
      sum.textContent = 'Transkript / Aufgabe anzeigen';
      const p = document.createElement('p');
      p.textContent = block.transcript;
      det.append(sum, p);
      wrap.appendChild(det);
    }

    loadScriptOnce('assets/libs/wavesurfer.min.js').then(() => {
      if (!window.WaveSurfer) return;
      const ws = window.WaveSurfer.create({
        container: waveEl,
        waveColor: '#C5D1CA',
        progressColor: '#1D4ED8',
        cursorColor: '#1E1E1E',
        height: 64,
        barWidth: 2,
        barGap: 2,
        url: block.src
      });
      playBtn.addEventListener('click', () => ws.playPause());
      ws.on('play', () => (playBtn.textContent = '❚❚ Pause'));
      ws.on('pause', () => (playBtn.textContent = '▶ Abspielen'));
      ws.on('finish', () => (playBtn.textContent = '▶ Abspielen'));
    });

    return wrap;
  }

  function createTangentGeometryElement(block) {
    const fnType = block.fn || 'parabola';
    const evalFn = (x) =>
      fnType === 'cubic' ? 0.15 * x * x * x - x : fnType === 'sine' ? 2 * Math.sin(x) : 0.5 * x * x;
    const evalDeriv = (x) =>
      fnType === 'cubic' ? 0.45 * x * x - 1 : fnType === 'sine' ? 2 * Math.cos(x) : x;

    let x0 = 1;
    const wrap = document.createElement('div');
    wrap.className = 'plotter-block';

    const header = document.createElement('div');
    header.className = 'plotter-header';
    const title = document.createElement('strong');
    title.textContent = block.title || 'Tangente & Steigung';
    const readout = document.createElement('span');
    readout.className = 'plotter-formula';
    header.append(title, readout);
    wrap.appendChild(header);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 240');
    svg.setAttribute('class', 'plotter-svg');
    wrap.appendChild(svg);

    const sliderLabel = document.createElement('label');
    sliderLabel.className = 'plotter-slider-field';
    const lblText = document.createElement('span');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '-4';
    slider.max = '4';
    slider.step = '0.2';
    slider.value = String(x0);
    sliderLabel.append(lblText, slider);
    wrap.appendChild(sliderLabel);

    const draw = () => {
      svg.innerHTML = '';
      const cx = 200;
      const cy = 120;
      const scale = 30;

      for (let x = -6; x <= 6; x++) {
        const l = document.createElementNS(svgNS, 'line');
        l.setAttribute('x1', cx + x * scale);
        l.setAttribute('y1', 0);
        l.setAttribute('x2', cx + x * scale);
        l.setAttribute('y2', 240);
        l.setAttribute('stroke', x === 0 ? '#777' : '#ECECEC');
        svg.appendChild(l);
        if (x !== 0 && x % 2 === 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx + x * scale);
          t.setAttribute('y', cy + 13);
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666');
          t.textContent = String(x);
          svg.appendChild(t);
        }
      }
      for (let y = -3; y <= 3; y++) {
        const l = document.createElementNS(svgNS, 'line');
        l.setAttribute('x1', 0);
        l.setAttribute('y1', cy - y * scale);
        l.setAttribute('x2', 400);
        l.setAttribute('y2', cy - y * scale);
        l.setAttribute('stroke', y === 0 ? '#777' : '#ECECEC');
        svg.appendChild(l);
        if (y !== 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx - 6);
          t.setAttribute('y', cy - y * scale + 3);
          t.setAttribute('text-anchor', 'end');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666');
          t.textContent = String(y);
          svg.appendChild(t);
        }
      }

      const xLbl = document.createElementNS(svgNS, 'text');
      xLbl.setAttribute('x', '392');
      xLbl.setAttribute('y', cy - 6);
      xLbl.setAttribute('text-anchor', 'end');
      xLbl.setAttribute('font-size', '11');
      xLbl.setAttribute('font-weight', '600');
      xLbl.setAttribute('fill', '#1E1E1E');
      xLbl.textContent = 'x';
      svg.appendChild(xLbl);

      const yLbl = document.createElementNS(svgNS, 'text');
      yLbl.setAttribute('x', cx + 8);
      yLbl.setAttribute('y', '13');
      yLbl.setAttribute('font-size', '11');
      yLbl.setAttribute('font-weight', '600');
      yLbl.setAttribute('fill', '#1E1E1E');
      yLbl.textContent = 'y';
      svg.appendChild(yLbl);

      const pts = [];
      for (let x = -6.5; x <= 6.5; x += 0.15) {
        pts.push(`${(cx + x * scale).toFixed(1)},${(cy - evalFn(x) * scale).toFixed(1)}`);
      }
      const curve = document.createElementNS(svgNS, 'polyline');
      curve.setAttribute('fill', 'none');
      curve.setAttribute('stroke', '#1D4ED8');
      curve.setAttribute('stroke-width', '2.5');
      curve.setAttribute('points', pts.join(' '));
      svg.appendChild(curve);

      const y0 = evalFn(x0);
      const m = evalDeriv(x0);
      const tLine = document.createElementNS(svgNS, 'line');
      tLine.setAttribute('x1', cx + (x0 - 2.5) * scale);
      tLine.setAttribute('y1', cy - (y0 - 2.5 * m) * scale);
      tLine.setAttribute('x2', cx + (x0 + 2.5) * scale);
      tLine.setAttribute('y2', cy - (y0 + 2.5 * m) * scale);
      tLine.setAttribute('stroke', '#8C2D2D');
      tLine.setAttribute('stroke-width', '2');
      tLine.setAttribute('stroke-dasharray', '5,4');
      svg.appendChild(tLine);

      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', cx + x0 * scale);
      dot.setAttribute('cy', cy - y0 * scale);
      dot.setAttribute('r', '5');
      dot.setAttribute('fill', '#8C2D2D');
      svg.appendChild(dot);

      lblText.textContent = `Berührpunkt verschieben: x₀ = ${x0.toFixed(1)}`;
      readout.textContent = `f(${x0.toFixed(1)}) = ${y0.toFixed(2)} · Steigung f'(${x0.toFixed(1)}) = ${m.toFixed(2)}`;
    };

    slider.addEventListener('input', () => {
      x0 = Number(slider.value);
      draw();
    });

    draw();
    return wrap;
  }

  function buildCircularSolid(type) {
    const v = [];
    const e = [];
    const segs = 16;
    if (type === 'cylinder') {
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        v.push([Math.cos(a), -1, Math.sin(a)]);
        v.push([Math.cos(a), 1, Math.sin(a)]);
      }
      for (let i = 0; i < segs; i++) {
        const next = (i + 1) % segs;
        e.push([i * 2, next * 2]);
        e.push([i * 2 + 1, next * 2 + 1]);
        if (i % 4 === 0) e.push([i * 2, i * 2 + 1]);
      }
    } else if (type === 'cone') {
      v.push([0, -1.25, 0]);
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        v.push([Math.cos(a), 1, Math.sin(a)]);
      }
      for (let i = 0; i < segs; i++) {
        const next = (i + 1) % segs;
        e.push([1 + i, 1 + next]);
        if (i % 4 === 0) e.push([0, 1 + i]);
      }
    } else if (type === 'sphere') {
      const rings = 5;
      for (let r = 1; r < rings; r++) {
        const phi = (r / rings) * Math.PI;
        for (let i = 0; i < segs; i++) {
          const th = (i / segs) * Math.PI * 2;
          v.push([1.2 * Math.sin(phi) * Math.cos(th), 1.2 * Math.cos(phi), 1.2 * Math.sin(phi) * Math.sin(th)]);
        }
      }
      for (let r = 0; r < rings - 1; r++) {
        for (let i = 0; i < segs; i++) {
          const cur = r * segs + i;
          const next = r * segs + ((i + 1) % segs);
          e.push([cur, next]);
          if (r < rings - 2 && i % 2 === 0) e.push([cur, cur + segs]);
        }
      }
    }
    return { v, e };
  }

  function create3DSolidElement(block) {
    const shapes = {
      cube: {
        v: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
        e: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
      },
      cuboid: {
        v: [[-1.5,-0.7,-0.9],[1.5,-0.7,-0.9],[1.5,0.7,-0.9],[-1.5,0.7,-0.9],[-1.5,-0.7,0.9],[1.5,-0.7,0.9],[1.5,0.7,0.9],[-1.5,0.7,0.9]],
        e: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
      },
      pyramid: {
        v: [[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1],[0,-1.2,0]],
        e: [[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4]]
      },
      tetrahedron: {
        v: [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],
        e: [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]
      },
      octahedron: {
        v: [[1.3,0,0],[-1.3,0,0],[0,1.3,0],[0,-1.3,0],[0,0,1.3],[0,0,-1.3]],
        e: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]]
      },
      prism: {
        v: [[-1,1,-1],[1,1,-1],[0,-0.8,-1],[-1,1,1],[1,1,1],[0,-0.8,1]],
        e: [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]]
      },
      cylinder: buildCircularSolid('cylinder'),
      cone: buildCircularSolid('cone'),
      sphere: buildCircularSolid('sphere')
    };

    const geom = shapes[block.shape] || shapes.cube;
    const wrap = document.createElement('div');
    wrap.className = 'plotter-block';

    const header = document.createElement('div');
    header.className = 'plotter-header';
    const title = document.createElement('strong');
    title.textContent = block.title || '3D-Körper';
    const hint = document.createElement('span');
    hint.className = 'wp-meta-unit';
    hint.textContent = 'Mit der Maus ziehen zum Drehen';
    header.append(title, hint);
    wrap.appendChild(header);

    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 240;
    canvas.className = 'plotter-svg';
    canvas.style.cursor = 'grab';
    wrap.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let rx = 0.45;
    let ry = 0.65;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const render3D = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const projected = geom.v.map(([x, y, z]) => {
        const cy = Math.cos(ry), sy = Math.sin(ry);
        const cx = Math.cos(rx), sx = Math.sin(rx);
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        const scale = 240 / (4.2 + z2);
        return [canvas.width / 2 + x1 * scale, canvas.height / 2 + y2 * scale];
      });

      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2;
      geom.e.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
        ctx.stroke();
      });

      ctx.fillStyle = '#1D4ED8';
      projected.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      ry += (e.clientX - lastX) * 0.012;
      rx += (e.clientY - lastY) * 0.012;
      lastX = e.clientX;
      lastY = e.clientY;
      render3D();
    });
    canvas.addEventListener('pointerup', () => (dragging = false));

    render3D();
    return wrap;
  }

  function safeEvalMath(expr, xVal) {
    // Pure recursive-descent math parser (no eval / new Function)
    const src = String(expr || 'x')
      .replace(/,/g, '.')
      .replace(/\s+/g, '')
      .replace(/X/g, 'x');
    if (!src || /[^0-9x+\-*/^().]/.test(src)) return NaN;

    let pos = 0;
    const peek = () => src[pos];
    const parseExpr = () => {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = src[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };
    const parseTerm = () => {
      let left = parsePower();
      while (peek() === '*' || peek() === '/') {
        const op = src[pos++];
        const right = parsePower();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };
    const parsePower = () => {
      let base = parseUnary();
      if (peek() === '^') {
        pos += 1;
        base = Math.pow(base, parsePower());
      }
      return base;
    };
    const parseUnary = () => {
      if (peek() === '+') { pos += 1; return parseUnary(); }
      if (peek() === '-') { pos += 1; return -parseUnary(); }
      return parsePrimary();
    };
    const parsePrimary = () => {
      if (peek() === '(') {
        pos += 1;
        const val = parseExpr();
        if (peek() !== ')') return NaN;
        pos += 1;
        return val;
      }
      if (peek() === 'x') {
        pos += 1;
        return Number(xVal);
      }
      const start = pos;
      while (pos < src.length && /[0-9.]/.test(src[pos])) pos += 1;
      if (start === pos) return NaN;
      return Number(src.slice(start, pos));
    };

    try {
      const res = parseExpr();
      return pos === src.length && Number.isFinite(res) ? res : NaN;
    } catch {
      return NaN;
    }
  }

  function createValueTableQuizElement(block, blockKey) {
    const xs = String(block.xValues || '-2, -1, 0, 1, 2')
      .split(',')
      .map((s) => Number(s.replace(',', '.').trim()))
      .filter((n) => !Number.isNaN(n));

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';
    box.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Wertetabelle ausfüllen';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Wertetabelle';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = `Berechne die Funktionswerte für f(x) = ${block.expr || '2*x + 1'}:`;
    body.appendChild(prompt);

    const wrap = document.createElement('div');
    wrap.className = 'lesson-table-wrap';
    const tbl = document.createElement('table');
    tbl.className = 'lesson-table';

    const trX = document.createElement('tr');
    const thX = document.createElement('th');
    thX.textContent = 'x';
    trX.appendChild(thX);
    xs.forEach((x) => {
      const th = document.createElement('th');
      th.textContent = String(x);
      trX.appendChild(th);
    });

    const trY = document.createElement('tr');
    const tdY = document.createElement('th');
    tdY.textContent = 'f(x)';
    trY.appendChild(tdY);

    const inputs = [];
    xs.forEach((x) => {
      const td = document.createElement('td');
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ix-blank-input';
      inp.style.width = '7ch';
      inp.style.minWidth = '56px';
      inp.placeholder = '?';
      inputs.push({ inp, target: safeEvalMath(block.expr, x) });
      td.appendChild(inp);
      trY.appendChild(td);
    });

    tbl.append(trX, trY);
    wrap.appendChild(tbl);
    body.appendChild(wrap);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      let right = 0;
      inputs.forEach(({ inp, target }) => {
        const val = Number(inp.value.replace(',', '.').trim());
        const ok = inp.value.trim() !== '' && !Number.isNaN(val) && Math.abs(val - target) <= 0.02;
        inp.classList.toggle('is-correct', ok);
        inp.classList.toggle('is-wrong', !ok);
        if (ok) right++;
      });
      const res = recordBlockScore(blockKey, right, inputs.length);
      const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
      const allOk = right === inputs.length;
      fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
      fb.textContent = allOk ? `Alle ${inputs.length} Werte richtig!${note}` : `${right} von ${inputs.length} richtig.${note}`;
    });

    actions.append(checkBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createEquationStepsElement(block, blockKey) {
    const steps = String(block.steps || '3x = 15\nx = 5')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const normEq = (s) => String(s || '').replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Gleichung lösen';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Gleichung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const startP = document.createElement('p');
    startP.className = 'formula-expression';
    startP.style.marginBottom = '1rem';
    startP.textContent = block.startEq || '3x + 5 = 20';
    body.appendChild(startP);

    const inputs = [];
    steps.forEach((st, idx) => {
      const row = document.createElement('div');
      row.className = 'img-label-row';
      row.style.marginBottom = '0.55rem';
      const num = document.createElement('span');
      num.className = 'img-label-num';
      num.textContent = String(idx + 1);
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ix-blank-input';
      inp.style.width = '100%';
      inp.placeholder = `Schritt ${idx + 1} (z. B. ${idx === steps.length - 1 ? 'x = …' : 'umgeformte Gleichung'})`;
      inputs.push({ inp, target: st });
      row.append(num, inp);
      body.appendChild(row);
    });

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    actions.style.marginTop = '1rem';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Schritte prüfen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      let right = 0;
      inputs.forEach(({ inp, target }) => {
        const ok = normEq(inp.value) === normEq(target);
        inp.classList.toggle('is-correct', ok);
        inp.classList.toggle('is-wrong', !ok);
        if (ok) right++;
      });
      const res = recordBlockScore(blockKey, right, inputs.length);
      const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
      const allOk = right === inputs.length;
      fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
      fb.textContent = allOk ? `Gleichung sauber gelöst!${note}` : `${right} von ${inputs.length} Schritten richtig.${note}`;
    });

    actions.append(checkBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createFractionQuizElement(block, blockKey) {
    const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
    const fMode = block.fracMode || 'reduce';
    const n1 = Number(block.num ?? 12);
    const d1 = Number(block.den ?? 18) || 1;
    const n2 = Number(block.num2 ?? 1);
    const d2 = Number(block.den2 ?? 4) || 1;
    const factor = Number(block.factor ?? 3);

    let rawN = n1;
    let rawD = d1;
    let opSymbol = '';
    let promptText = 'Kürze den Bruch vollständig:';

    if (fMode === 'expand') {
      rawN = n1 * factor;
      rawD = d1 * factor;
      promptText = `Erweitere den Bruch mit dem Faktor ${factor}:`;
    } else if (fMode === 'add') {
      rawN = n1 * d2 + n2 * d1;
      rawD = d1 * d2;
      opSymbol = '+';
      promptText = 'Addiere die Brüche und kürze das Ergebnis vollständig:';
    } else if (fMode === 'sub') {
      rawN = n1 * d2 - n2 * d1;
      rawD = d1 * d2;
      opSymbol = '−';
      promptText = 'Subtrahiere die Brüche und kürze das Ergebnis vollständig:';
    } else if (fMode === 'mul') {
      rawN = n1 * n2;
      rawD = d1 * d2;
      opSymbol = '·';
      promptText = 'Multipliziere die Brüche und kürze das Ergebnis vollständig:';
    } else if (fMode === 'div') {
      rawN = n1 * d2;
      rawD = d1 * n2;
      opSymbol = ':';
      promptText = 'Dividiere die Brüche (Kehrwert!) und kürze das Ergebnis vollständig:';
    } else if (fMode === 'double') {
      rawN = n1 * d2;
      rawD = d1 * n2;
      promptText = 'Löse den Doppelbruch auf und kürze das Ergebnis vollständig:';
    } else if (fMode === 'mixed') {
      const whole = Number(block.whole ?? 2);
      rawN = whole * d1 + n1;
      rawD = d1;
      promptText = 'Wandle die gemischte Zahl in einen unechten Bruch um:';
    } else if (fMode === 'decimal') {
      promptText = 'Wandle den Bruch in eine Dezimalzahl um (auf 2 Nachkommastellen gerundet):';
    }

    let targetNum = rawN;
    let targetDen = rawD;
    if (fMode !== 'expand') {
      const g = gcd(rawN, rawD) || 1;
      targetNum = rawN / g;
      targetDen = rawD / g;
      if (targetDen < 0) {
        targetNum = -targetNum;
        targetDen = -targetDen;
      }
    }

    const makeStack = (top, bottom) => {
      const st = document.createElement('span');
      st.className = 'frac-stack';
      const numEl = document.createElement('span');
      numEl.className = 'frac-num';
      numEl.textContent = String(top);
      const bar = document.createElement('span');
      bar.className = 'frac-bar';
      const denEl = document.createElement('span');
      denEl.className = 'frac-den';
      denEl.textContent = String(bottom);
      st.append(numEl, bar, denEl);
      return st;
    };

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Bruchrechnung';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Bruchrechnung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = promptText;
    body.appendChild(prompt);

    const eqRow = document.createElement('div');
    eqRow.className = 'frac-eq-row';

    if (fMode === 'double') {
      const dbl = document.createElement('span');
      dbl.className = 'frac-double';
      const mainBar = document.createElement('span');
      mainBar.className = 'frac-double-bar';
      dbl.append(makeStack(n1, d1), mainBar, makeStack(n2, d2));
      eqRow.appendChild(dbl);
    } else if (fMode === 'mixed') {
      const wSpan = document.createElement('span');
      wSpan.className = 'frac-whole';
      wSpan.textContent = String(Number(block.whole ?? 2));
      eqRow.append(wSpan, makeStack(n1, d1));
    } else {
      eqRow.appendChild(makeStack(n1, d1));
      if (opSymbol) {
        const op = document.createElement('span');
        op.className = 'frac-op';
        op.textContent = opSymbol;
        eqRow.append(op, makeStack(n2, d2));
      }
    }

    const eqSign = document.createElement('span');
    eqSign.className = 'frac-op';
    eqSign.textContent = '=';
    eqRow.appendChild(eqSign);

    let decInp = null;
    let nInp = null;
    let dInp = null;

    if (fMode === 'decimal') {
      decInp = document.createElement('input');
      decInp.type = 'text';
      decInp.className = 'frac-input';
      decInp.style.width = '90px';
      decInp.placeholder = '0,75';
      eqRow.appendChild(decInp);
    } else {
      const ansStack = document.createElement('span');
      ansStack.className = 'frac-stack';
      nInp = document.createElement('input');
      nInp.type = 'number';
      nInp.className = 'frac-input';
      nInp.placeholder = '?';
      const ansBar = document.createElement('span');
      ansBar.className = 'frac-bar';
      dInp = document.createElement('input');
      dInp.type = 'number';
      dInp.className = 'frac-input';
      dInp.placeholder = '?';
      ansStack.append(nInp, ansBar, dInp);
      eqRow.appendChild(ansStack);
    }

    body.appendChild(eqRow);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      if (fMode === 'decimal') {
        const expected = n1 / d1;
        const userVal = Number((decInp.value || '').replace(',', '.').trim());
        const ok = decInp.value.trim() !== '' && !Number.isNaN(userVal) && Math.abs(userVal - expected) <= 0.015;
        decInp.classList.toggle('is-correct', ok);
        decInp.classList.toggle('is-wrong', !ok);
        const res = ok ? recordBlockScore(blockKey, 2, 2) : { delta: 0 };
        const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        fb.textContent = ok ? `Richtig umgewandelt!${note}` : 'Noch nicht richtig — teile Zähler durch Nenner.';
        return;
      }

      const uN = Number(nInp.value);
      const uD = Number(dInp.value);
      const exact = nInp.value.trim() !== '' && dInp.value.trim() !== '' && uN === targetNum && uD === targetDen;
      const equiv = !exact && uD !== 0 && Math.abs(uN / uD - targetNum / targetDen) < 1e-6;

      nInp.classList.toggle('is-correct', exact);
      nInp.classList.toggle('is-wrong', !exact);
      dInp.classList.toggle('is-correct', exact);
      dInp.classList.toggle('is-wrong', !exact);

      if (exact) {
        const res = recordBlockScore(blockKey, 2, 2);
        const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
        fb.className = 'ix-feedback is-ok';
        fb.textContent = `Richtig gerechnet!${note}`;
      } else if (equiv && fMode !== 'expand') {
        fb.className = 'ix-feedback is-err';
        fb.textContent = 'Wert stimmt, aber du kannst den Bruch noch weiter kürzen!';
      } else {
        fb.className = 'ix-feedback is-err';
        fb.textContent = 'Noch nicht richtig — prüfe Zähler und Nenner.';
      }
    });

    actions.append(checkBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createProbTreeQuizElement(block, blockKey) {
    const lA = block.labelA || 'Rot';
    const lB = block.labelB || 'Blau';
    const p1 = Number(block.p1 ?? 0.4);
    const p2 = Number(block.p2 ?? 0.4);
    const targetComp = Math.round((1 - p1) * 1000) / 1000;
    const targetPath = Math.round(p1 * p2 * 1000) / 1000;

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Pfadregeln am Baumdiagramm';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Stochastik';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const desc = document.createElement('p');
    desc.className = 'ix-question';
    desc.textContent = `Gegeben: P(${lA}) = ${p1} in der 1. Stufe und P(${lA} | ${lA}) = ${p2} in der 2. Stufe.`;
    body.appendChild(desc);

    const row1 = document.createElement('p');
    row1.className = 'ix-blanks-text';
    row1.appendChild(document.createTextNode(`1. Gegenwahrscheinlichkeit P(${lB}) = `));
    const inp1 = document.createElement('input');
    inp1.type = 'text';
    inp1.className = 'ix-blank-input';
    inp1.placeholder = 'z. B. 0,6';
    row1.appendChild(inp1);

    const row2 = document.createElement('p');
    row2.className = 'ix-blanks-text';
    row2.appendChild(document.createTextNode(`2. Pfadwahrscheinlichkeit P(${lA}, ${lA}) = `));
    const inp2 = document.createElement('input');
    inp2.type = 'text';
    inp2.className = 'ix-blank-input';
    inp2.placeholder = 'z. B. 0,16';
    row2.appendChild(inp2);

    body.append(row1, row2);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      const v1 = Number(inp1.value.replace(',', '.').trim());
      const v2 = Number(inp2.value.replace(',', '.').trim());
      const ok1 = inp1.value.trim() !== '' && Math.abs(v1 - targetComp) <= 0.005;
      const ok2 = inp2.value.trim() !== '' && Math.abs(v2 - targetPath) <= 0.005;

      inp1.classList.toggle('is-correct', ok1);
      inp1.classList.toggle('is-wrong', !ok1);
      inp2.classList.toggle('is-correct', ok2);
      inp2.classList.toggle('is-wrong', !ok2);

      const right = (ok1 ? 1 : 0) + (ok2 ? 1 : 0);
      const res = recordBlockScore(blockKey, right, 2);
      const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
      fb.className = `ix-feedback ${right === 2 ? 'is-ok' : 'is-err'}`;
      fb.textContent = right === 2 ? `Beide Pfadregeln richtig angewendet!${note}` : `${right} von 2 richtig.${note}`;
    });

    actions.append(checkBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createSentenceTransformElement(block, blockKey) {
    const solutions = String(block.solutions || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Satz umformen';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Satz schreiben';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = block.prompt || '';
    body.appendChild(prompt);

    const ta = document.createElement('textarea');
    ta.className = 'lesson-notes-input';
    ta.style.minHeight = '70px';
    ta.style.marginBottom = '0.9rem';
    ta.placeholder = 'Schreibe hier deinen vollständigen Satz (auf Groß-/Kleinschreibung und Satzzeichen achten) …';
    body.appendChild(ta);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen & bewerten';

    const tipBtn = block.tip ? document.createElement('button') : null;
    const tipBox = document.createElement('div');
    tipBox.className = 'callout-block';
    tipBox.style.marginTop = '0.85rem';
    tipBox.style.marginBottom = '0';
    tipBox.hidden = true;
    if (tipBtn) {
      tipBtn.type = 'button';
      tipBtn.className = 'sidebar-toggle';
      tipBtn.textContent = '? Tipp';
      tipBox.textContent = block.tip;
      tipBtn.addEventListener('click', () => (tipBox.hidden = !tipBox.hidden));
    }

    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    const diffBox = document.createElement('div');
    diffBox.className = 'st-diff-box';
    diffBox.hidden = true;

    checkBtn.addEventListener('click', () => {
      const userText = ta.value.trim().replace(/\s+/g, ' ');
      if (!userText || solutions.length === 0) return;

      const userWords = userText.split(' ');
      let bestScore = -1;
      let bestTarget = solutions[0].split(/\s+/);

      // Pick the solution variant with the highest exact word match
      solutions.forEach((sol) => {
        const tWords = sol.split(/\s+/);
        let score = 0;
        tWords.forEach((w, i) => {
          if (userWords[i] === w) score++;
        });
        if (score > bestScore) {
          bestScore = score;
          bestTarget = tWords;
        }
      });

      const maxPts = bestTarget.length;
      const earnedPts = Math.max(0, bestScore - Math.max(0, userWords.length - bestTarget.length));
      const allExact = userText === bestTarget.join(' ');

      diffBox.hidden = false;
      diffBox.innerHTML = '';

      const maxLen = Math.max(bestTarget.length, userWords.length);
      for (let i = 0; i < maxLen; i++) {
        if (i > 0) diffBox.appendChild(document.createTextNode(' '));
        const u = userWords[i];
        const t = bestTarget[i];

        if (u === t) {
          const sp = document.createElement('span');
          sp.className = 'st-word-ok';
          sp.textContent = u;
          diffBox.appendChild(sp);
        } else if (u && t) {
          const sp = document.createElement('span');
          sp.className = 'st-word-err';
          const del = document.createElement('del');
          del.textContent = u;
          sp.append(del, document.createTextNode(`→ ${t}`));
          diffBox.appendChild(sp);
        } else if (!u && t) {
          const sp = document.createElement('span');
          sp.className = 'st-word-miss';
          sp.textContent = `+ ${t}`;
          diffBox.appendChild(sp);
        } else if (u && !t) {
          const sp = document.createElement('span');
          sp.className = 'st-word-err';
          const del = document.createElement('del');
          del.textContent = u;
          sp.appendChild(del);
          diffBox.appendChild(sp);
        }
      }

      const scoreRes = recordBlockScore(blockKey, earnedPts, maxPts);
      const deltaNote = scoreRes.delta > 0 ? ` (+${scoreRes.delta} neue Punkte)` : ` (Bestwert: ${scoreRes.best}/${maxPts})`;

      fb.className = `ix-feedback ${allExact ? 'is-ok' : 'is-err'}`;
      fb.textContent = allExact
        ? `Fehlerfrei! ${maxPts} / ${maxPts} Punkten${deltaNote}`
        : `${earnedPts} / ${maxPts} Punkten${deltaNote} — Fehler sind unten markiert.`;
    });

    actions.append(checkBtn);
    if (tipBtn) actions.append(tipBtn);
    actions.append(fb);
    body.append(actions, diffBox);
    if (tipBtn) body.appendChild(tipBox);
    box.appendChild(body);
    return box;
  }

  function createFeldermodellElement(block) {
    const fieldDefs = [
      { key: 'vf', label: 'Vorfeld', bracket: false },
      { key: 'lsk', label: 'Linke Satzklammer', bracket: true },
      { key: 'mf', label: 'Mittelfeld', bracket: false },
      { key: 'rsk', label: 'Rechte Satzklammer', bracket: true },
      { key: 'nf', label: 'Nachfeld', bracket: false }
    ];

    const parts = fieldDefs
      .filter((f) => String(block[f.key] || '').trim().length > 0)
      .map((f, idx) => ({ cid: `fm-${idx}`, text: String(block[f.key]).trim(), targetKey: f.key }));

    const shuffled = [...parts].sort(() => Math.random() - 0.5);
    const placed = new Map();

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Feldermodell bestimmen';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Feldermodell';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = 'Ziehe die Satzbausteine in die richtigen Felder des topologischen Satzmodells:';
    body.appendChild(prompt);

    const bank = document.createElement('div');
    bank.className = 'ix-word-bank';
    const grid = document.createElement('div');
    grid.className = 'fm-grid';

    const renderFm = (checked) => {
      bank.innerHTML = '';
      shuffled.forEach((p) => {
        if (placed.has(p.cid)) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ix-word-chip';
        chip.draggable = true;
        chip.textContent = p.text;
        chip.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', p.cid));
        chip.addEventListener('click', () => {
          const emptyCol = fieldDefs.find((f) => ![...placed.values()].includes(f.key));
          if (emptyCol) {
            placed.set(p.cid, emptyCol.key);
            renderFm(false);
          }
        });
        bank.appendChild(chip);
      });

      grid.innerHTML = '';
      fieldDefs.forEach((f) => {
        const col = document.createElement('div');
        col.className = `fm-col${f.bracket ? ' is-bracket' : ''}`;
        const colTitle = document.createElement('p');
        colTitle.className = 'fm-col-title';
        colTitle.textContent = f.label;
        col.appendChild(colTitle);

        col.addEventListener('dragover', (e) => {
          e.preventDefault();
          col.classList.add('is-dragover');
        });
        col.addEventListener('dragleave', () => col.classList.remove('is-dragover'));
        col.addEventListener('drop', (e) => {
          e.preventDefault();
          col.classList.remove('is-dragover');
          const cid = e.dataTransfer.getData('text/plain');
          if (cid) {
            placed.set(cid, f.key);
            renderFm(false);
          }
        });

        shuffled
          .filter((p) => placed.get(p.cid) === f.key)
          .forEach((p) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'ix-word-chip';
            chip.style.width = '100%';
            chip.textContent = p.text;
            if (checked) {
              const ok = p.targetKey === f.key;
              chip.style.borderColor = ok ? 'var(--accent)' : '#8C2D2D';
              chip.style.backgroundColor = ok ? 'var(--accent-subtle)' : '#FAF0F0';
            }
            chip.addEventListener('click', () => {
              placed.delete(p.cid);
              renderFm(false);
            });
            col.appendChild(chip);
          });

        grid.appendChild(col);
      });
    };

    renderFm(false);
    body.append(bank, grid);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sidebar-toggle';
    resetBtn.textContent = 'Zurücksetzen';
    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'sidebar-toggle';
    helpBtn.textContent = '? Hilfe';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    const helpBox = document.createElement('div');
    helpBox.className = 'callout-block';
    helpBox.style.marginTop = '1rem';
    helpBox.style.marginBottom = '0';
    helpBox.hidden = true;
    helpBox.innerHTML =
      '<strong>Tipp zum Feldermodell:</strong><br>' +
      '• <strong>Linke &amp; Rechte Satzklammer:</strong> Zuerst das gebeugte Verb (oder die Konjunktion im Nebensatz) in die LSK und die restlichen Verbteile in die RSK setzen.<br>' +
      '• <strong>Vorfeld:</strong> Genau ein Satzglied vor der LSK (im Nebensatz leer).<br>' +
      '• <strong>Mittelfeld:</strong> Alles zwischen den beiden Satzklammern.<br>' +
      '• <strong>Nachfeld:</strong> Ausgeklammerte Zusätze oder Vergleiche hinter der RSK.';
    helpBtn.addEventListener('click', () => (helpBox.hidden = !helpBox.hidden));

    checkBtn.addEventListener('click', () => {
      renderFm(true);
      const right = parts.filter((p) => placed.get(p.cid) === p.targetKey).length;
      const ok = parts.length > 0 && right === parts.length;
      fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      fb.textContent = ok ? 'Perfekt ins Feldermodell eingeordnet!' : `${right} von ${parts.length} Bausteinen im richtigen Feld.`;
      if (ok) awardActiveLesson();
    });

    resetBtn.addEventListener('click', () => {
      placed.clear();
      fb.textContent = '';
      renderFm(false);
    });

    actions.append(checkBtn, resetBtn, helpBtn, fb);
    body.append(actions, helpBox);
    box.appendChild(body);
    return box;
  }

  function createWortfeldElement(block) {
    const baseWord = block.baseWord || 'gehen';
    const good = String(block.goodWords || '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    const bad = String(block.badWords || '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);

    const all = [
      ...good.map((w) => ({ word: w, isGood: true })),
      ...bad.map((w) => ({ word: w, isGood: false }))
    ].sort(() => Math.random() - 0.5);

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || `Wortfeld „${baseWord}“`;
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Wortfeld';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = `Wähle alle Wörter aus, die zum Wortfeld „${baseWord}“ gehören:`;
    body.appendChild(prompt);

    const bank = document.createElement('div');
    bank.className = 'ix-word-bank';
    const items = [];

    all.forEach((entry) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ta-pen-btn';
      btn.textContent = entry.word;
      const obj = { btn, isGood: entry.isGood, selected: false };
      btn.addEventListener('click', () => {
        obj.selected = !obj.selected;
        btn.classList.toggle('ta-cat-1', obj.selected);
        btn.classList.remove('is-wrong');
      });
      items.push(obj);
      bank.appendChild(btn);
    });
    body.appendChild(bank);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sidebar-toggle';
    resetBtn.textContent = 'Zurücksetzen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      let rightGood = 0;
      let wrongPicked = 0;
      items.forEach((obj) => {
        obj.btn.classList.remove('is-wrong');
        if (obj.isGood && obj.selected) rightGood++;
        else if (!obj.isGood && obj.selected) {
          wrongPicked++;
          obj.btn.classList.add('is-wrong');
        }
      });
      const allOk = rightGood === good.length && wrongPicked === 0;
      fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
      fb.textContent = allOk
        ? `Perfekt! Alle ${good.length} Wörter aus dem Wortfeld „${baseWord}“ gefunden.`
        : `${rightGood} von ${good.length} gefunden${wrongPicked > 0 ? ` (${wrongPicked} Ausreißer erwischt)` : ''}.`;
      if (allOk) awardActiveLesson();
    });

    resetBtn.addEventListener('click', () => {
      items.forEach((obj) => {
        obj.selected = false;
        obj.btn.classList.remove('ta-cat-1', 'is-wrong');
      });
      fb.textContent = '';
    });

    actions.append(checkBtn, resetBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createOrthoQuizElement(block) {
    const mode = block.orthoMode || 'casing';
    const sentence = String(block.sentence || '').trim();

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || (mode === 'casing' ? 'Groß- & Kleinschreibung' : 'Komma- & Punktsetzung');
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = mode === 'casing' ? 'Groß / Klein' : 'Zeichensetzung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent =
      mode === 'casing'
        ? 'Klicke alle Wörter an, die großgeschrieben werden müssen:'
        : 'Klicke zwischen die Wörter, um Komma (,) oder Punkt (.) zu setzen (mehrfach klicken zum Wechseln):';
    body.appendChild(prompt);

    const textBox = document.createElement('div');
    textBox.className = 'ta-text-box';

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sidebar-toggle';
    resetBtn.textContent = 'Zurücksetzen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    if (mode === 'casing') {
      const tokens = sentence.split(/(\s+)/);
      const wordItems = [];

      tokens.forEach((tok) => {
        if (/^\s+$/.test(tok)) {
          textBox.appendChild(document.createTextNode(tok));
          return;
        }
        const m = tok.match(/^([A-Za-zÄÖÜäöüß]+)([^A-Za-zÄÖÜäöüß]*)$/);
        if (!m) {
          textBox.appendChild(document.createTextNode(tok));
          return;
        }
        const word = m[1];
        const punct = m[2] || '';
        const shouldBeUpper = word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase();
        const lowerWord = word[0].toLowerCase() + word.slice(1);
        const upperWord = word[0].toUpperCase() + word.slice(1);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ta-token';
        btn.textContent = lowerWord;

        const item = { btn, shouldBeUpper, isUpper: false, lowerWord, upperWord };
        btn.addEventListener('click', () => {
          item.isUpper = !item.isUpper;
          btn.textContent = item.isUpper ? item.upperWord : item.lowerWord;
          btn.classList.toggle('ta-cat-1', item.isUpper);
          btn.classList.remove('is-wrong');
        });
        wordItems.push(item);
        textBox.appendChild(btn);
        if (punct) textBox.appendChild(document.createTextNode(punct));
      });

      checkBtn.addEventListener('click', () => {
        let right = 0;
        wordItems.forEach((item) => {
          const ok = item.isUpper === item.shouldBeUpper;
          item.btn.classList.toggle('is-wrong', !ok);
          if (ok) right++;
        });
        const allOk = right === wordItems.length;
        fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
        fb.textContent = allOk ? 'Alles richtig groß- und kleingeschrieben!' : `${right} von ${wordItems.length} Wörtern richtig.`;
        if (allOk) awardActiveLesson();
      });

      resetBtn.addEventListener('click', () => {
        wordItems.forEach((item) => {
          item.isUpper = false;
          item.btn.textContent = item.lowerWord;
          item.btn.classList.remove('ta-cat-1', 'is-wrong');
        });
        fb.textContent = '';
      });
    } else {
      const rawWords = sentence.split(/\s+/).filter(Boolean);
      const slots = [];
      const cycle = ['', ',', '.'];

      rawWords.forEach((raw, idx) => {
        const m = raw.match(/^(.+?)([,\.]?)$/);
        const cleanWord = m ? m[1] : raw;
        const targetPunct = m ? m[2] : '';

        textBox.appendChild(document.createTextNode(cleanWord));

        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = 'ortho-punct-slot';
        slotBtn.textContent = '·';
        slotBtn.title = 'Klicken für Komma (,) oder Punkt (.)';

        const slotObj = { btn: slotBtn, target: targetPunct, val: '' };
        slotBtn.addEventListener('click', () => {
          const nextIdx = (cycle.indexOf(slotObj.val) + 1) % cycle.length;
          slotObj.val = cycle[nextIdx];
          slotBtn.textContent = slotObj.val || '·';
          slotBtn.classList.toggle('has-mark', Boolean(slotObj.val));
          slotBtn.classList.remove('is-wrong');
        });
        slots.push(slotObj);
        textBox.appendChild(slotBtn);
        if (idx < rawWords.length - 1) textBox.appendChild(document.createTextNode(' '));
      });

      checkBtn.addEventListener('click', () => {
        let wrong = 0;
        slots.forEach((s) => {
          const ok = s.val === s.target;
          s.btn.classList.toggle('is-wrong', !ok);
          if (!ok) wrong++;
        });
        const allOk = wrong === 0;
        fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
        fb.textContent = allOk ? 'Alle Satzzeichen sitzen perfekt!' : `${wrong} Stelle(n) stimmen noch nicht.`;
        if (allOk) awardActiveLesson();
      });

      resetBtn.addEventListener('click', () => {
        slots.forEach((s) => {
          s.val = '';
          s.btn.textContent = '·';
          s.btn.classList.remove('has-mark', 'is-wrong');
        });
        fb.textContent = '';
      });
    }

    body.appendChild(textBox);
    actions.append(checkBtn, resetBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createTextAnalysisElement(block) {
    const categories = String(block.categories || 'Nomen, Verb, Adjektiv')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 8);

    const dotColors = ['#2A5C82', '#1D4ED8', '#9C6914', '#8C2D2D', '#5B4394', '#246B6B', '#7A5B34', '#555555'];
    let activeCatIdx = 0;

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Text- & Satzanalyse';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Textanalyse';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = 'Wähle eine Kategorie aus und markiere die passenden Wörter oder Wortgruppen im Text:';
    body.appendChild(prompt);

    const pensBar = document.createElement('div');
    pensBar.className = 'ta-pens';
    const penBtns = [];

    const setActivePen = (idx) => {
      activeCatIdx = idx;
      penBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    };

    categories.forEach((cat, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ta-pen-btn${i === 0 ? ' is-active' : ''}`;
      const dot = document.createElement('span');
      dot.className = 'ta-pen-dot';
      dot.style.backgroundColor = dotColors[i % dotColors.length];
      btn.append(dot, document.createTextNode(cat));
      btn.addEventListener('click', () => setActivePen(i));
      penBtns.push(btn);
      pensBar.appendChild(btn);
    });

    const eraserBtn = document.createElement('button');
    eraserBtn.type = 'button';
    eraserBtn.className = 'ta-pen-btn';
    eraserBtn.textContent = 'Radierer';
    eraserBtn.addEventListener('click', () => setActivePen(-1));
    penBtns.push(eraserBtn);
    pensBar.appendChild(eraserBtn);
    body.appendChild(pensBar);

    const textBox = document.createElement('div');
    textBox.className = 'ta-text-box';
    const tokenObjs = [];

    const lines = String(block.text || '').split('\n');
    lines.forEach((lineText, lineIdx) => {
      const lineEl = document.createElement('div');
      lineEl.className = 'ta-line';

      if (block.lineNumbers) {
        const ln = document.createElement('span');
        ln.className = 'ta-line-num';
        ln.textContent = `${lineIdx + 1}`;
        lineEl.appendChild(ln);
      }

      const contentSpan = document.createElement('span');
      // Parse [phrase](Category), plain words, standalone punctuation, and spaces
      const regex = /\[([^\]]+)\]\(([^)]+)\)|([.,!?;:]+)|([^\s\[\].,!?;:]+)|(\s+)/g;
      let match;
      while ((match = regex.exec(lineText)) !== null) {
        if (match[5]) {
          contentSpan.appendChild(document.createTextNode(match[5]));
        } else if (match[3]) {
          contentSpan.appendChild(document.createTextNode(match[3]));
        } else {
          const phrase = match[1] || match[4];
          const targetCat = match[2] ? match[2].trim() : null;
          const targetIdx = targetCat ? categories.findIndex((c) => c.toLowerCase() === targetCat.toLowerCase()) : -1;

          const tokBtn = document.createElement('button');
          tokBtn.type = 'button';
          tokBtn.className = 'ta-token';
          tokBtn.textContent = phrase;

          const obj = { btn: tokBtn, targetIdx, selectedIdx: -1 };
          tokBtn.addEventListener('click', () => {
            tokBtn.classList.remove(
              'ta-cat-0', 'ta-cat-1', 'ta-cat-2', 'ta-cat-3',
              'ta-cat-4', 'ta-cat-5', 'ta-cat-6', 'ta-cat-7', 'is-wrong'
            );
            if (activeCatIdx === -1 || obj.selectedIdx === activeCatIdx) {
              obj.selectedIdx = -1;
            } else {
              obj.selectedIdx = activeCatIdx;
              tokBtn.classList.add(`ta-cat-${activeCatIdx}`);
            }
          });
          tokenObjs.push(obj);
          contentSpan.appendChild(tokBtn);
        }
      }

      lineEl.appendChild(contentSpan);
      textBox.appendChild(lineEl);
    });

    body.appendChild(textBox);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sidebar-toggle';
    resetBtn.textContent = 'Zurücksetzen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      let totalTargets = 0;
      let rightTargets = 0;
      let falsePositives = 0;

      tokenObjs.forEach((obj) => {
        obj.btn.classList.remove('is-wrong');
        if (obj.targetIdx >= 0) {
          totalTargets++;
          if (obj.selectedIdx === obj.targetIdx) {
            rightTargets++;
          } else if (obj.selectedIdx >= 0) {
            obj.btn.classList.add('is-wrong');
          }
        } else if (obj.selectedIdx >= 0) {
          falsePositives++;
          obj.btn.classList.add('is-wrong');
        }
      });

      const ok = totalTargets > 0 && rightTargets === totalTargets && falsePositives === 0;
      fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      fb.textContent = ok
        ? 'Alles richtig bestimmt!'
        : `${rightTargets} von ${totalTargets} richtig markiert${falsePositives > 0 ? ` (${falsePositives} falsch markiert)` : ''}.`;
      if (ok) awardActiveLesson();
    });

    resetBtn.addEventListener('click', () => {
      tokenObjs.forEach((obj) => {
        obj.selectedIdx = -1;
        obj.btn.classList.remove('ta-cat-0', 'ta-cat-1', 'ta-cat-2', 'ta-cat-3', 'is-wrong');
      });
      fb.textContent = '';
    });

    actions.append(checkBtn, resetBtn, fb);
    body.appendChild(actions);
    box.appendChild(body);
    return box;
  }

  function createCheatsheetElement(block) {
    const box = document.createElement('section');
    box.className = 'cheatsheet-block';

    const head = document.createElement('div');
    head.className = 'cheatsheet-head';
    const titleWrap = document.createElement('span');
    titleWrap.style.cssText = 'display:inline-flex;align-items:center;gap:0.5rem;';
    const icon = document.createElement('span');
    icon.textContent = '✦';
    icon.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:var(--accent);color:#FFFFFF;font-size:0.75rem;';
    const titleTxt = document.createElement('span');
    titleTxt.textContent = block.title || 'Das Wichtigste auf einen Blick';
    titleWrap.append(icon, titleTxt);

    const badge = document.createElement('span');
    badge.className = 'interactive-tag';
    badge.textContent = 'Merke';
    head.append(titleWrap, badge);
    box.appendChild(head);

    const points = String(block.points || '').split('\n').map((l) => l.trim()).filter(Boolean);
    const formulas = String(block.formulas || '').split('\n').map((l) => l.trim()).filter(Boolean);

    const body = document.createElement('div');
    body.className = 'cheatsheet-body';

    if (points.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'cheatsheet-list';
      points.forEach((p) => {
        const li = document.createElement('li');
        li.innerHTML = renderRichMarkdown(p);
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }

    if (formulas.length > 0) {
      const fWrap = document.createElement('div');
      fWrap.className = 'cheatsheet-footer';
      const fTitle = document.createElement('span');
      fTitle.className = 'cheatsheet-col-title';
      fTitle.textContent = 'Formeln & Begriffe';
      const ul = document.createElement('ul');
      ul.className = 'cheatsheet-formulas';
      formulas.forEach((f) => {
        const li = document.createElement('li');
        li.textContent = f;
        ul.appendChild(li);
      });
      fWrap.append(fTitle, ul);
      body.appendChild(fWrap);
    }

    box.appendChild(body);
    return box;
  }

  function createCalcQuizElement(block) {
    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Rechenaufgabe';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Rechenübung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const q = document.createElement('p');
    q.className = 'ix-question';
    q.textContent = block.question || '';
    body.appendChild(q);

    const inputRow = document.createElement('p');
    inputRow.className = 'ix-blanks-text';
    inputRow.appendChild(document.createTextNode('Ergebnis: '));
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'ix-blank-input';
    inp.style.width = '14ch';
    inp.placeholder = 'Zahl';
    inputRow.appendChild(inp);
    if (block.unit) {
      inputRow.appendChild(document.createTextNode(` ${block.unit}`));
    }
    body.appendChild(inputRow);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';

    const hints = [
      block.tip1 ? `Tipp 1: ${block.tip1}` : null,
      block.tip2 ? `Tipp 2: ${block.tip2}` : null,
      block.solution ? `Rechenweg: ${block.solution}` : null
    ].filter(Boolean);

    let revealed = 0;
    const hintBox = document.createElement('div');
    hintBox.className = 'callout-block';
    hintBox.style.marginTop = '1rem';
    hintBox.style.marginBottom = '0';
    hintBox.hidden = true;

    let hintBtn = null;
    if (hints.length > 0) {
      hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'sidebar-toggle';
      hintBtn.textContent = 'Tipp 1 anzeigen';
      hintBtn.addEventListener('click', () => {
        revealed = Math.min(hints.length, revealed + 1);
        hintBox.hidden = false;
        hintBox.innerHTML = '';
        hints.slice(0, revealed).forEach((h, i) => {
          if (i > 0) hintBox.appendChild(document.createElement('br'));
          hintBox.appendChild(document.createTextNode(h));
        });
        renderMathHook(hintBox);
        if (revealed >= hints.length) {
          hintBtn.disabled = true;
          hintBtn.textContent = 'Alle Tipps angezeigt';
        } else {
          hintBtn.textContent = revealed === hints.length - 1 && block.solution ? 'Rechenweg zeigen' : `Tipp ${revealed + 1} anzeigen`;
        }
      });
    }

    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      const target = Number(String(block.answer || '').replace(',', '.').trim());
      const user = Number(inp.value.replace(',', '.').trim());
      const ok = !Number.isNaN(target) && !Number.isNaN(user) && Math.abs(user - target) <= 0.02;
      inp.classList.toggle('is-correct', ok);
      inp.classList.toggle('is-wrong', !ok);
      fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      fb.textContent = ok ? 'Richtig gerechnet!' : 'Noch nicht ganz — prüfe deinen Rechenweg oder nutze einen Tipp.';
      if (ok) awardActiveLesson();
    });

    actions.append(checkBtn);
    if (hintBtn) actions.append(hintBtn);
    actions.append(fb);
    body.append(actions, hintBox);
    box.appendChild(body);
    return box;
  }

  function createChemBalanceElement(block) {
    const parseSide = (str) =>
      String(str || '')
        .split('+')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const m = part.match(/^(\d+)\s+(.+)$/);
          return m ? { coeff: Number(m[1]), formula: m[2].trim() } : { coeff: 1, formula: part };
        });

    const formatFormulaHtml = (formula) =>
      formula
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>');

    const leftTerms = parseSide(block.left || '2 H2 + 1 O2');
    const rightTerms = parseSide(block.right || '2 H2O');
    const allTerms = [...leftTerms, ...rightTerms];

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Reaktionsgleichung ausgleichen';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Chemie-Übung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent = 'Trage die passenden Koeffizienten ein (ein leeres Feld steht für 1):';
    body.appendChild(prompt);

    const eqRow = document.createElement('div');
    eqRow.className = 'chem-eq-row';
    const inputs = [];

    const appendSide = (terms) => {
      terms.forEach((term, i) => {
        if (i > 0) {
          const plus = document.createElement('span');
          plus.textContent = '+';
          eqRow.appendChild(plus);
        }
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '1';
        inp.className = 'chem-coeff-input';
        inp.placeholder = '1';
        inp.setAttribute('aria-label', `Koeffizient für ${term.formula}`);
        inputs.push({ inp, target: term.coeff });

        const fSpan = document.createElement('span');
        fSpan.innerHTML = formatFormulaHtml(term.formula);

        eqRow.append(inp, fSpan);
      });
    };

    appendSide(leftTerms);
    const arrow = document.createElement('span');
    arrow.className = 'chem-arrow';
    arrow.textContent = '⟶';
    eqRow.appendChild(arrow);
    appendSide(rightTerms);
    body.appendChild(eqRow);

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const tipBtn = document.createElement('button');
    tipBtn.type = 'button';
    tipBtn.className = 'sidebar-toggle';
    tipBtn.textContent = '? Tipp';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    const tipBox = document.createElement('div');
    tipBox.className = 'callout-block';
    tipBox.style.marginTop = '1rem';
    tipBox.style.marginBottom = '0';
    tipBox.hidden = true;
    tipBox.textContent =
      'Tipp: Auf beiden Seiten des Pfeils muss von jedem Element exakt dieselbe Anzahl an Atomen stehen. Beginne mit dem komplexesten Molekül und gleiche einfache Elemente (wie O₂ oder H₂) zuletzt aus.';
    tipBtn.addEventListener('click', () => (tipBox.hidden = !tipBox.hidden));

    checkBtn.addEventListener('click', () => {
      const vals = inputs.map(({ inp }) => (inp.value.trim() === '' ? 1 : Number(inp.value.trim())));
      const exact = inputs.every(({ target }, i) => vals[i] === target);

      // Check if proportional multiple (e.g. 4, 2, 4 instead of 2, 1, 2)
      const ratio = vals[0] / allTerms[0].coeff;
      const isMultiple = !exact && ratio > 1 && Number.isInteger(ratio) && inputs.every(({ target }, i) => vals[i] === target * ratio);

      inputs.forEach(({ inp, target }, i) => {
        const ok = vals[i] === target;
        inp.classList.toggle('is-correct', ok);
        inp.classList.toggle('is-wrong', !ok);
      });

      fb.className = `ix-feedback ${exact ? 'is-ok' : 'is-err'}`;
      fb.textContent = exact
        ? 'Perfekt ausgeglichen!'
        : isMultiple
          ? 'Reaktion ist ausgeglichen — du kannst alle Zahlen aber noch durch ' + ratio + ' kürzen!'
          : 'Noch nicht ausgeglichen — zähle die Atome links und rechts nach.';

      if (exact) awardActiveLesson();
    });

    actions.append(checkBtn, tipBtn, fb);
    body.append(actions, tipBox);
    box.appendChild(body);
    return box;
  }

  function normalizeAnswer(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .replace(/[-_\s]+/g, '')
      .trim();
  }

  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] =
          a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[a.length][b.length];
  }

  function isSmartMatch(userRaw, targetRaw) {
    const user = normalizeAnswer(userRaw);
    if (!user) return { ok: false, typo: false };
    const variants = String(targetRaw || '')
      .split('/')
      .map((v) => normalizeAnswer(v))
      .filter(Boolean);

    for (const target of variants) {
      if (user === target) return { ok: true, typo: false };
      const maxDist = target.length >= 9 ? 2 : target.length >= 5 ? 1 : 0;
      if (maxDist > 0 && levenshtein(user, target) <= maxDist) {
        return { ok: true, typo: true };
      }
    }
    return { ok: false, typo: false };
  }

  function createImageLabelsElement(block) {
    const mode = block.labelMode || 'quiz';
    const pins = Array.isArray(block.pins) ? block.pins : [];

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || 'Bild beschriften';
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = mode === 'quiz' ? 'Bild-Quiz' : 'Bild-Hotspots';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    if (!block.src) {
      const hint = document.createElement('p');
      hint.className = 'h5p-placeholder-text';
      hint.textContent = 'Lade im Admin-Editor ein Bild hoch und setze Punkte darauf.';
      body.appendChild(hint);
      box.appendChild(body);
      return box;
    }

    const stage = document.createElement('div');
    stage.className = 'img-label-stage';
    const img = document.createElement('img');
    img.src = block.src;
    img.alt = block.title || 'Interaktives Bild';
    stage.appendChild(img);

    const pinBtns = [];
    const inputs = [];
    const infoBox = document.createElement('div');
    infoBox.className = 'callout-block';
    infoBox.style.marginTop = '0.75rem';
    infoBox.style.marginBottom = '0';
    infoBox.hidden = true;

    pins.forEach((pin, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'img-pin';
      btn.style.left = `${pin.x}%`;
      btn.style.top = `${pin.y}%`;
      btn.textContent = String(idx + 1);
      btn.addEventListener('click', () => {
        pinBtns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (mode === 'quiz' && inputs[idx]) {
          inputs[idx].focus();
        } else if (mode === 'info') {
          infoBox.hidden = false;
          infoBox.innerHTML = '';
          const st = document.createElement('strong');
          st.textContent = `${idx + 1}. ${pin.label || 'Punkt'}`;
          infoBox.appendChild(st);
          if (pin.info) {
            infoBox.appendChild(document.createElement('br'));
            infoBox.appendChild(document.createTextNode(pin.info));
          }
        }
      });
      pinBtns.push(btn);
      stage.appendChild(btn);
    });

    body.appendChild(stage);

    if (mode === 'quiz' && pins.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'img-label-inputs';

      pins.forEach((pin, idx) => {
        const row = document.createElement('div');
        row.className = 'img-label-row';
        const num = document.createElement('span');
        num.className = 'img-label-num';
        num.textContent = String(idx + 1);
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ix-blank-input';
        inp.style.width = '100%';
        inp.placeholder = `Begriff für Punkt ${idx + 1}`;
        inp.addEventListener('focus', () => {
          pinBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
        });
        inp.addEventListener('blur', () => {
          pinBtns[idx].classList.remove('is-active');
        });
        inputs.push(inp);
        row.append(num, inp);
        grid.appendChild(row);
      });
      body.appendChild(grid);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Überprüfen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      checkBtn.addEventListener('click', () => {
        let right = 0;
        let typoCount = 0;
        pins.forEach((pin, idx) => {
          const res = isSmartMatch(inputs[idx].value, pin.label);
          inputs[idx].classList.toggle('is-correct', res.ok);
          inputs[idx].classList.toggle('is-wrong', !res.ok);
          pinBtns[idx].classList.toggle('is-wrong', !res.ok);
          if (res.ok) right++;
          if (res.typo) typoCount++;
        });
        const allRight = right === pins.length;
        fb.className = `ix-feedback ${allRight ? 'is-ok' : 'is-err'}`;
        fb.textContent = allRight
          ? typoCount > 0
            ? 'Alle Punkte richtig! (Kleine Tippfehler wurden toleriert)'
            : 'Alle Punkte richtig beschriftet!'
          : `${right} von ${pins.length} richtig.`;
        if (allRight) {
          if (blockKey) recordBlockScore(blockKey, 1, 1);
          awardActiveLesson();
        }
      });

      actions.append(checkBtn, fb);
      body.appendChild(actions);
    } else if (mode === 'info') {
      const hint = document.createElement('p');
      hint.className = 'h5p-placeholder-text';
      hint.textContent = 'Klicke auf einen nummerierten Punkt im Bild, um die Erklärung anzuzeigen.';
      body.append(hint, infoBox);
    }

    box.appendChild(body);
    return box;
  }

  function createGraphQuizElement(block) {
    const mode = block.quizMode || 'match_graph';
    const fnType = block.fnType || 'linear';
    const targetM = Number(block.targetM ?? 2);
    const targetB = Number(block.targetB ?? -1);

    const fnMeta = {
      linear: {
        eval: (x, a, b) => a * x + b,
        term: 'x',
        p1Name: 'Steigung m',
        p1Short: 'm',
        p2Name: 'y-Achsenabschnitt b',
        help: '<strong>Linear f(x) = m · x + b:</strong><br>• <strong>b</strong> ist der Schnittpunkt mit der y-Achse (0 | b).<br>• <strong>m</strong> ist die Steigung (1 Schritt nach rechts → m Schritte hoch/runter).'
      },
      quadratic: {
        eval: (x, a, b) => a * x * x + b,
        term: 'x²',
        p1Name: 'Streckung a',
        p1Short: 'a',
        p2Name: 'y-Verschiebung b',
        help: '<strong>Parabel f(x) = a · x² + b:</strong><br>• <strong>b</strong> verschiebt den Scheitelpunkt (0 | b) auf der y-Achse.<br>• <strong>a</strong> bestimmt Öffnung & Streckung (a &gt; 0 nach oben, a &lt; 0 nach unten).'
      },
      cubic: {
        eval: (x, a, b) => a * x * x * x + b,
        term: 'x³',
        p1Name: 'Streckung a',
        p1Short: 'a',
        p2Name: 'y-Verschiebung b',
        help: '<strong>Kubisch f(x) = a · x³ + b:</strong><br>• <strong>b</strong> ist der Sattelpunkt auf der y-Achse (0 | b).<br>• <strong>a</strong> bestimmt Verlauf und Steilheit der S-Kurve.'
      },
      sine: {
        eval: (x, a, b) => a * Math.sin(x) + b,
        term: 'sin(x)',
        p1Name: 'Amplitude a',
        p1Short: 'a',
        p2Name: 'Mittellinie b',
        help: '<strong>Sinus f(x) = a · sin(x) + b:</strong><br>• <strong>b</strong> ist die Mittellinie, um die die Welle schwingt (bei x = 0 ist y = b).<br>• <strong>a</strong> ist die Amplitude (maximaler Ausschlag nach oben/unten).'
      },
      exp: {
        eval: (x, a, b) => a * Math.pow(2, x) + b,
        term: '2ˣ',
        p1Name: 'Faktor a',
        p1Short: 'a',
        p2Name: 'Asymptote b',
        help: '<strong>Exponential f(x) = a · 2ˣ + b:</strong><br>• <strong>b</strong> ist die waagerechte Asymptote (Grenze nach links).<br>• Bei x = 0 gilt f(0) = a + b.'
      }
    }[fnType] || {
      eval: (x, a, b) => a * x + b,
      term: 'x',
      p1Name: 'Parameter a',
      p1Short: 'a',
      p2Name: 'Verschiebung b',
      help: 'Stelle zuerst die vertikale Verschiebung b und danach die Streckung/Steigung a ein.'
    };

    const fmtFormula = (a, b) => {
      const sign = b >= 0 ? '+' : '−';
      return `f(x) = ${a}·${fnMeta.term} ${sign} ${Math.abs(b)}`;
    };

    const box = document.createElement('div');
    box.className = 'inline-h5p-block';

    const header = document.createElement('div');
    header.className = 'inline-h5p-header';
    const title = document.createElement('h3');
    title.className = 'inline-h5p-title';
    title.textContent = block.title || (mode === 'match_graph' ? 'Gerade einstellen' : 'Formel ablesen');
    const badge = document.createElement('span');
    badge.className = 'inline-h5p-badge';
    badge.textContent = 'Graph-Übung';
    header.append(title, badge);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'inline-h5p-body';

    const prompt = document.createElement('p');
    prompt.className = 'ix-question';
    prompt.textContent =
      mode === 'match_graph'
        ? `Stelle den Graphen so ein, dass er zu ${fmtFormula(targetM, targetB)} passt:`
        : `Lies ${fnMeta.p1Name} und ${fnMeta.p2Name} aus dem Graphen ab:`;
    body.appendChild(prompt);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 240');
    svg.setAttribute('class', 'plotter-svg');
    body.appendChild(svg);

    let curM = mode === 'match_graph' ? 0 : targetM;
    let curB = mode === 'match_graph' ? 0 : targetB;

    const drawGridAndLine = (m, b) => {
      svg.innerHTML = '';
      const cx = 200;
      const cy = 120;
      const maxExtentY = Math.max(4, Math.ceil(Math.abs(targetB) + 2));
      const scale = Math.min(25, Math.floor(105 / maxExtentY));
      const maxGridX = Math.floor(190 / scale);
      const maxGridY = Math.floor(110 / scale);
      const stepLabel = maxExtentY > 7 ? 3 : 2;

      for (let x = -maxGridX; x <= maxGridX; x++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', cx + x * scale);
        line.setAttribute('y1', 0);
        line.setAttribute('x2', cx + x * scale);
        line.setAttribute('y2', 240);
        line.setAttribute('stroke', x === 0 ? '#777' : '#ECECEC');
        line.setAttribute('stroke-width', x === 0 ? '1.5' : '1');
        svg.appendChild(line);
        if (x !== 0 && x % stepLabel === 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx + x * scale);
          t.setAttribute('y', cy + 13);
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666');
          t.textContent = String(x);
          svg.appendChild(t);
        }
      }
      for (let y = -maxGridY; y <= maxGridY; y++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 0);
        line.setAttribute('y1', cy - y * scale);
        line.setAttribute('x2', 400);
        line.setAttribute('y2', cy - y * scale);
        line.setAttribute('stroke', y === 0 ? '#777' : '#ECECEC');
        line.setAttribute('stroke-width', y === 0 ? '1.5' : '1');
        svg.appendChild(line);
        if (y !== 0 && y % stepLabel === 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx - 6);
          t.setAttribute('y', cy - y * scale + 3);
          t.setAttribute('text-anchor', 'end');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666');
          t.textContent = String(y);
          svg.appendChild(t);
        }
      }

      const xLbl = document.createElementNS(svgNS, 'text');
      xLbl.setAttribute('x', '392');
      xLbl.setAttribute('y', cy - 6);
      xLbl.setAttribute('text-anchor', 'end');
      xLbl.setAttribute('font-size', '11');
      xLbl.setAttribute('font-weight', '600');
      xLbl.setAttribute('fill', '#1E1E1E');
      xLbl.textContent = 'x';
      svg.appendChild(xLbl);

      const yLbl = document.createElementNS(svgNS, 'text');
      yLbl.setAttribute('x', cx + 8);
      yLbl.setAttribute('y', '13');
      yLbl.setAttribute('font-size', '11');
      yLbl.setAttribute('font-weight', '600');
      yLbl.setAttribute('fill', '#1E1E1E');
      yLbl.textContent = 'y';
      svg.appendChild(yLbl);

      const pts = [];
      for (let x = -maxGridX - 2; x <= maxGridX + 2; x += 0.15) {
        const yVal = fnMeta.eval(x, m, b);
        if (Math.abs(yVal) <= maxGridY + 8) {
          pts.push(`${(cx + x * scale).toFixed(1)},${(cy - yVal * scale).toFixed(1)}`);
        }
      }
      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', '#1D4ED8');
      poly.setAttribute('stroke-width', '2.5');
      poly.setAttribute('points', pts.join(' '));
      svg.appendChild(poly);
    };

    let mInp = null;
    let bInp = null;

    if (mode === 'match_graph') {
      const sliders = document.createElement('div');
      sliders.className = 'plotter-sliders';
      sliders.style.marginBottom = '1rem';

      const makeSl = (lblText, min, max, step, initVal, onCh) => {
        const f = document.createElement('label');
        f.className = 'plotter-slider-field';
        const sp = document.createElement('span');
        sp.textContent = `${lblText} = ${initVal}`;
        const inp = document.createElement('input');
        inp.type = 'range';
        inp.min = String(min);
        inp.max = String(max);
        inp.step = String(step);
        inp.value = String(initVal);
        inp.addEventListener('input', () => {
          const val = Number(inp.value);
          sp.textContent = `${lblText} = ${val}`;
          onCh(val);
          drawGridAndLine(curM, curB);
        });
        f.append(sp, inp);
        return f;
      };

      const minM = Math.min(-6, Math.floor(targetM - 3));
      const maxM = Math.max(6, Math.ceil(targetM + 3));
      const minB = Math.min(-6, Math.floor(targetB - 3));
      const maxB = Math.max(6, Math.ceil(targetB + 3));

      sliders.append(
        makeSl(fnMeta.p1Name, minM, maxM, 0.5, curM, (v) => (curM = v)),
        makeSl(fnMeta.p2Name, minB, maxB, 0.5, curB, (v) => (curB = v))
      );
      body.appendChild(sliders);
    } else {
      const eqRow = document.createElement('p');
      eqRow.className = 'ix-blanks-text';
      eqRow.appendChild(document.createTextNode('f(x) = '));
      mInp = document.createElement('input');
      mInp.type = 'text';
      mInp.className = 'ix-blank-input';
      mInp.placeholder = fnMeta.p1Short;
      eqRow.appendChild(mInp);
      eqRow.appendChild(document.createTextNode(` · ${fnMeta.term} + `));
      bInp = document.createElement('input');
      bInp.type = 'text';
      bInp.className = 'ix-blank-input';
      bInp.placeholder = 'b';
      eqRow.appendChild(bInp);
      body.appendChild(eqRow);
    }

    const actions = document.createElement('div');
    actions.className = 'ix-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-secondary';
    checkBtn.textContent = 'Überprüfen';
    const fb = document.createElement('span');
    fb.className = 'ix-feedback';

    checkBtn.addEventListener('click', () => {
      let ok = false;
      if (mode === 'match_graph') {
        ok = Math.abs(curM - targetM) < 0.01 && Math.abs(curB - targetB) < 0.01;
      } else {
        const userM = Number((mInp.value || '').replace(',', '.').trim());
        const userB = Number((bInp.value || '').replace(',', '.').trim());
        ok = !Number.isNaN(userM) && !Number.isNaN(userB) && Math.abs(userM - targetM) < 0.01 && Math.abs(userB - targetB) < 0.01;
        mInp.classList.toggle('is-correct', Math.abs(userM - targetM) < 0.01);
        mInp.classList.toggle('is-wrong', !(Math.abs(userM - targetM) < 0.01));
        bInp.classList.toggle('is-correct', Math.abs(userB - targetB) < 0.01);
        bInp.classList.toggle('is-wrong', !(Math.abs(userB - targetB) < 0.01));
      }

      fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      fb.textContent = ok
        ? `Richtig! ${fmtFormula(targetM, targetB)} stimmt exakt.`
        : `Noch nicht ganz — prüfe ${fnMeta.p1Name} und ${fnMeta.p2Name}.`;
      if (ok) awardActiveLesson();
    });

    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'sidebar-toggle';
    helpBtn.textContent = '? Hilfe & Tipps';

    const helpBox = document.createElement('div');
    helpBox.className = 'callout-block';
    helpBox.style.marginTop = '1rem';
    helpBox.style.marginBottom = '0';
    helpBox.hidden = true;
    helpBox.innerHTML =
      `${fnMeta.help}<br><br>` +
      '<strong>Universelle 2-Schritte-Strategie:</strong><br>' +
      `1. <strong>Zuerst b (${fnMeta.p2Name})</strong> an der y-Achse einstellen bzw. ablesen.<br>` +
      `2. <strong>Danach ${fnMeta.p1Short} (${fnMeta.p1Name})</strong> anpassen, bis Form und Verlauf exakt passen.`;

    helpBtn.addEventListener('click', () => {
      helpBox.hidden = !helpBox.hidden;
    });

    actions.append(checkBtn, helpBtn, fb);
    body.append(actions, helpBox);
    box.appendChild(body);

    drawGridAndLine(curM, curB);
    return box;
  }

  function createInteractivePlotterElement(block) {
    const isQuad = block.mode === 'quadratic';
    let p1 = isQuad ? 0.5 : 1;
    let p2 = isQuad ? -1 : 1;

    const wrap = document.createElement('div');
    wrap.className = 'plotter-block';

    const header = document.createElement('div');
    header.className = 'plotter-header';
    const title = document.createElement('strong');
    title.textContent = block.title || 'Interaktiver Funktionsplotter';
    const formulaOut = document.createElement('span');
    formulaOut.className = 'plotter-formula';
    header.append(title, formulaOut);
    wrap.appendChild(header);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 240');
    svg.setAttribute('class', 'plotter-svg');
    wrap.appendChild(svg);

    const sliders = document.createElement('div');
    sliders.className = 'plotter-sliders';

    const makeSlider = (labelPrefix, min, max, step, val, onChange) => {
      const f = document.createElement('label');
      f.className = 'plotter-slider-field';
      const txt = document.createElement('span');
      txt.textContent = `${labelPrefix} = ${val}`;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(val);
      inp.addEventListener('input', () => {
        const n = Number(inp.value);
        txt.textContent = `${labelPrefix} = ${n}`;
        onChange(n);
        draw();
      });
      f.append(txt, inp);
      return f;
    };

    sliders.append(
      makeSlider(isQuad ? 'Streckung a' : 'Steigung m', -3, 3, 0.5, p1, (v) => (p1 = v)),
      makeSlider(isQuad ? 'Verschiebung c' : 'y-Achsenabschnitt b', -4, 4, 0.5, p2, (v) => (p2 = v))
    );
    wrap.appendChild(sliders);

    const draw = () => {
      svg.innerHTML = '';
      const cx = 200;
      const cy = 120;
      const scale = 25;

      // Grid lines & axis labels
      for (let x = -7; x <= 7; x++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', cx + x * scale);
        line.setAttribute('y1', 0);
        line.setAttribute('x2', cx + x * scale);
        line.setAttribute('y2', 240);
        line.setAttribute('stroke', x === 0 ? '#777777' : '#ECECEC');
        line.setAttribute('stroke-width', x === 0 ? '1.5' : '1');
        svg.appendChild(line);

        if (x !== 0 && x % 2 === 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx + x * scale);
          t.setAttribute('y', cy + 13);
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666666');
          t.textContent = String(x);
          svg.appendChild(t);
        }
      }
      for (let y = -4; y <= 4; y++) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 0);
        line.setAttribute('y1', cy - y * scale);
        line.setAttribute('x2', 400);
        line.setAttribute('y2', cy - y * scale);
        line.setAttribute('stroke', y === 0 ? '#777777' : '#ECECEC');
        line.setAttribute('stroke-width', y === 0 ? '1.5' : '1');
        svg.appendChild(line);

        if (y !== 0 && y % 2 === 0) {
          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', cx - 6);
          t.setAttribute('y', cy - y * scale + 3);
          t.setAttribute('text-anchor', 'end');
          t.setAttribute('font-size', '9');
          t.setAttribute('fill', '#666666');
          t.textContent = String(y);
          svg.appendChild(t);
        }
      }

      const xLbl = document.createElementNS(svgNS, 'text');
      xLbl.setAttribute('x', '392');
      xLbl.setAttribute('y', cy - 6);
      xLbl.setAttribute('text-anchor', 'end');
      xLbl.setAttribute('font-size', '11');
      xLbl.setAttribute('font-weight', '600');
      xLbl.setAttribute('fill', '#1E1E1E');
      xLbl.textContent = 'x';
      svg.appendChild(xLbl);

      const yLbl = document.createElementNS(svgNS, 'text');
      yLbl.setAttribute('x', cx + 8);
      yLbl.setAttribute('y', '13');
      yLbl.setAttribute('font-size', '11');
      yLbl.setAttribute('font-weight', '600');
      yLbl.setAttribute('fill', '#1E1E1E');
      yLbl.textContent = 'y';
      svg.appendChild(yLbl);

      // Curve
      const pts = [];
      for (let x = -8; x <= 8; x += 0.2) {
        const y = isQuad ? p1 * x * x + p2 : p1 * x + p2;
        pts.push(`${(cx + x * scale).toFixed(1)},${(cy - y * scale).toFixed(1)}`);
      }
      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', '#1D4ED8');
      poly.setAttribute('stroke-width', '2.5');
      poly.setAttribute('points', pts.join(' '));
      svg.appendChild(poly);

      const sign = p2 >= 0 ? '+' : '−';
      const absP2 = Math.abs(p2);
      formulaOut.textContent = isQuad
        ? `f(x) = ${p1}·x² ${sign} ${absP2}`
        : `f(x) = ${p1}·x ${sign} ${absP2}`;
    };

    draw();
    return wrap;
  }

  function createSvgChartElement(block) {
    const container = document.createElement('figure');
    container.className = 'chart-block';

    if (block.title) {
      const title = document.createElement('figcaption');
      title.className = 'chart-title';
      title.textContent = block.title;
      container.appendChild(title);
    }

    const points = (block.dataText || '')
      .split('\n')
      .map((line) => line.split(':'))
      .filter((parts) => parts.length >= 2 && !Number.isNaN(Number(parts[1].trim())))
      .map((parts) => ({ label: parts[0].trim(), value: Number(parts[1].trim()) }));

    if (points.length === 0) return container;

    // Render with Chart.js (hover tooltips, bar/line/pie/doughnut)
    const canvas = document.createElement('canvas');
    canvas.style.maxHeight = '280px';
    container.appendChild(canvas);

    loadScriptOnce('assets/libs/chart.umd.min.js').then(() => {
      if (!window.Chart) return;
      const palette = ['#1D4ED8', '#0284C7', '#0D9488', '#6366F1', '#38BDF8', '#64748B'];
      new window.Chart(canvas, {
        type: block.chartType || 'bar',
        data: {
          labels: points.map((p) => p.label),
          datasets: [
            {
              label: block.title || 'Werte',
              data: points.map((p) => p.value),
              backgroundColor:
                block.chartType === 'pie' || block.chartType === 'doughnut' ? palette : '#1D4ED8',
              borderColor: '#1D4ED8',
              borderWidth: 2,
              tension: 0.25
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: block.chartType === 'pie' || block.chartType === 'doughnut' }
          }
        }
      });
    });

    return container;
  }

  function _unusedSvgChartFallback() {

    const width = 560;
    const height = 220;
    const padL = 42;
    const padR = 20;
    const padT = 20;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxVal = Math.max(...points.map((p) => p.value), 1);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('class', 'chart-svg');

    // Baseline axis
    const axis = document.createElementNS(svgNS, 'line');
    axis.setAttribute('x1', padL);
    axis.setAttribute('y1', padT + plotH);
    axis.setAttribute('x2', width - padR);
    axis.setAttribute('y2', padT + plotH);
    axis.setAttribute('stroke', '#CCCCCC');
    svg.appendChild(axis);

    const step = plotW / points.length;

    if (block.chartType === 'line') {
      const coords = points.map((p, i) => {
        const x = padL + step * i + step / 2;
        const y = padT + plotH - (p.value / maxVal) * plotH;
        return { x, y, ...p };
      });

      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', '#1D4ED8');
      poly.setAttribute('stroke-width', '2.5');
      poly.setAttribute('points', coords.map((c) => `${c.x},${c.y}`).join(' '));
      svg.appendChild(poly);

      coords.forEach((c) => {
        const dot = document.createElementNS(svgNS, 'circle');
        dot.setAttribute('cx', c.x);
        dot.setAttribute('cy', c.y);
        dot.setAttribute('r', '4');
        dot.setAttribute('fill', '#1D4ED8');
        svg.appendChild(dot);

        const lbl = document.createElementNS(svgNS, 'text');
        lbl.setAttribute('x', c.x);
        lbl.setAttribute('y', height - 10);
        lbl.setAttribute('text-anchor', 'middle');
        lbl.setAttribute('font-size', '12');
        lbl.setAttribute('fill', '#595959');
        lbl.textContent = c.label;
        svg.appendChild(lbl);
      });
    } else {
      const barW = Math.min(48, step * 0.55);
      points.forEach((p, i) => {
        const barH = (p.value / maxVal) * plotH;
        const x = padL + step * i + (step - barW) / 2;
        const y = padT + plotH - barH;

        const rect = document.createElementNS(svgNS, 'rect');
        rect.setAttribute('x', x);
        rect.setAttribute('y', y);
        rect.setAttribute('width', barW);
        rect.setAttribute('height', barH);
        rect.setAttribute('fill', '#1D4ED8');
        svg.appendChild(rect);

        const valTxt = document.createElementNS(svgNS, 'text');
        valTxt.setAttribute('x', x + barW / 2);
        valTxt.setAttribute('y', y - 6);
        valTxt.setAttribute('text-anchor', 'middle');
        valTxt.setAttribute('font-size', '11');
        valTxt.setAttribute('fill', '#1E1E1E');
        valTxt.textContent = String(p.value);
        svg.appendChild(valTxt);

        const lbl = document.createElementNS(svgNS, 'text');
        lbl.setAttribute('x', x + barW / 2);
        lbl.setAttribute('y', height - 10);
        lbl.setAttribute('text-anchor', 'middle');
        lbl.setAttribute('font-size', '12');
        lbl.setAttribute('fill', '#595959');
        lbl.textContent = p.label;
        svg.appendChild(lbl);
      });
    }

    container.appendChild(svg);
    return container;
  }

  function renderMathHook(container) {
    if (window.katex) {
      container.querySelectorAll('.formula-block[data-latex]').forEach((block) => {
        const target = block.querySelector('.formula-expression');
        if (target && block.dataset.latex) {
          window.katex.render(block.dataset.latex, target, {
            displayMode: true,
            throwOnError: false
          });
        }
      });
    }
    if (window.renderMathInElement) {
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  async function mountH5P(lesson) {
    dom.h5pContainer.innerHTML = '';

    const h5pPath = lesson.exercise && lesson.exercise.h5pJsonPath;

    if (h5pPath && window.H5PStandalone && window.H5PStandalone.H5P) {
      const options = {
        h5pJsonPath: h5pPath,
        frameJs: 'assets/h5p/dist/frame.bundle.js',
        frameCss: 'assets/h5p/dist/styles/h5p.css',
        frame: true,
        copyright: false,
        export: false,
        icon: false,
        embed: false
      };

      if (lesson.exercise.librariesPath) {
        options.librariesPath = lesson.exercise.librariesPath;
      }

      try {
        await new window.H5PStandalone.H5P(dom.h5pContainer, options);
        registerH5PxAPIHook();
      } catch (err) {
        const errorEl = document.createElement('p');
        errorEl.className = 'h5p-placeholder-text';
        errorEl.textContent = `H5P-Übung konnte nicht geladen werden (${err.message}).`;
        dom.h5pContainer.appendChild(errorEl);
      }
      return;
    }

    const placeholder = document.createElement('p');
    placeholder.className = 'h5p-placeholder-text';
    placeholder.textContent =
      'H5P-Player (v3.8.2) ist aktiv. Entpacke eine .h5p-Datei nach assets/h5p/workspace/<name>/ und trage den Pfad unter "h5pJsonPath" in der Lektions-JSON ein.';
    dom.h5pContainer.appendChild(placeholder);
  }

  function registerH5PxAPIHook() {
    if (state.h5pListenerRegistered) return;
    if (!window.H5P || !window.H5P.externalDispatcher) return;

    state.h5pListenerRegistered = true;

    window.H5P.externalDispatcher.on('xAPI', (event) => {
      const verb = event.getVerb();
      const score = event.getScore();
      const maxScore = event.getMaxScore();

      if ((verb === 'completed' || verb === 'answered') && maxScore > 0 && score >= maxScore) {
        if (state.activeLesson) {
          completeLesson(state.activeLesson.id, state.activeLesson.points);
        }
      }
    });
  }

  // --- Data loading ---

  async function loadLesson(filePath, initialLevel) {
    try {
      if (filePath.startsWith('cms://')) {
        const id = filePath.replace('cms://', '');
        if (!state.cms) state.cms = { subjects: [], lessons: {} };
        if (!state.cms.lessons) state.cms.lessons = {};
        let cmsLesson = state.cms.lessons[id];
        if (!cmsLesson) {
          const res = await fetch(`/api/lesson?id=${encodeURIComponent(id)}`);
          if (res.ok) {
            const json = await res.json();
            if (json && json.ok && json.data) {
              cmsLesson = json.data;
              state.cms.lessons[id] = cmsLesson;
            }
          }
        }
        if (!cmsLesson) throw new Error('Lektion nicht gefunden');
        state.activeLesson = cmsLesson;
      } else {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        state.activeLesson = await response.json();
      }

      state.activeLevel = initialLevel || 'basis';
      updateUrlHash(state.activeLesson.id, state.activeLevel);

      try {
        localStorage.setItem('kompendium_last_lesson', JSON.stringify({ id: state.activeLesson.id }));
      } catch {
        // Ignore
      }

      syncNotesAndBookmarkUI();
      showLessonView();
      renderSidebar();
      renderLessonContent();
      renderExerciseState();
      mountH5P(state.activeLesson);
    } catch (err) {
      dom.lessonTitle.textContent = 'Lerneinheit konnte nicht geladen werden';
      dom.lessonBody.textContent = `Fehler beim Laden von ${filePath} (${err.message}).`;
    }
  }

  function getBookmarks() {
    try {
      const raw = localStorage.getItem('kompendium_bookmarks_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function syncNotesAndBookmarkUI() {
    if (!state.activeLesson) return;
    const id = state.activeLesson.id;

    if (dom.bookmarkLessonBtn) {
      const saved = getBookmarks().includes(id);
      dom.bookmarkLessonBtn.classList.toggle('is-active', saved);
      dom.bookmarkLessonBtn.textContent = saved ? '★ Gemerkt' : '☆ Merken';
    }

    if (dom.lessonNotesInput) {
      dom.lessonNotesInput.value = localStorage.getItem(`kompendium_note_${id}`) || '';
    }
    if (dom.lessonNotesBox) {
      dom.lessonNotesBox.hidden = true;
      if (dom.notesToggleBtn) dom.notesToggleBtn.classList.remove('is-active');
    }
  }

  async function init() {
    renderProgress();

    // Collapse sidebar by default on narrow viewports
    if (window.innerWidth <= 860) {
      dom.layoutShell.classList.add('sidebar-collapsed');
      dom.sidebarToggle.setAttribute('aria-expanded', 'false');
    }

    dom.homeLink.addEventListener('click', (event) => {
      event.preventDefault();
      showHome();
    });

    if (dom.subjectBackBtn) {
      dom.subjectBackBtn.addEventListener('click', () => showHome());
    }

    dom.backToHomeBtn.addEventListener('click', () => {
      if (state.activeSubjectId) {
        showSubjectOverview(state.activeSubjectId);
      } else {
        showHome();
      }
    });

    dom.sidebarToggle.addEventListener('click', () => {
      const collapsed = dom.layoutShell.classList.toggle('sidebar-collapsed');
      dom.sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    });

    dom.subjectSelect.addEventListener('change', (event) => {
      showSubjectOverview(event.target.value);
    });

    dom.levelTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.level-tab');
      if (!tab || !tab.dataset.level) return;

      state.activeLevel = tab.dataset.level;
      if (state.activeLesson) updateUrlHash(state.activeLesson.id, state.activeLevel);
      renderLessonContent();
    });

    dom.simulateSolveBtn.addEventListener('click', () => {
      if (state.activeLesson) {
        completeLesson(state.activeLesson.id, state.activeLesson.points);
      }
    });

    if (dom.homeSearch) {
      dom.homeSearch.addEventListener('input', renderHome);
    }

    let fontSizePx = Number(localStorage.getItem('kompendium_font_px')) || 16;
    document.documentElement.style.fontSize = `${fontSizePx}px`;

    if (dom.fontDecBtn) {
      dom.fontDecBtn.addEventListener('click', () => {
        fontSizePx = Math.max(14, fontSizePx - 1);
        document.documentElement.style.fontSize = `${fontSizePx}px`;
        localStorage.setItem('kompendium_font_px', String(fontSizePx));
      });
    }

    if (dom.fontIncBtn) {
      dom.fontIncBtn.addEventListener('click', () => {
        fontSizePx = Math.min(20, fontSizePx + 1);
        document.documentElement.style.fontSize = `${fontSizePx}px`;
        localStorage.setItem('kompendium_font_px', String(fontSizePx));
      });
    }

    if (dom.focusModeBtn) {
      dom.focusModeBtn.addEventListener('click', () => {
        const active = document.body.classList.toggle('focus-mode');
        dom.focusModeBtn.classList.toggle('is-active', active);
      });
    }

    if (dom.printLessonBtn) {
      dom.printLessonBtn.addEventListener('click', () => window.print());
    }

    if (dom.bookmarkLessonBtn) {
      dom.bookmarkLessonBtn.addEventListener('click', () => {
        if (!state.activeLesson) return;
        const id = state.activeLesson.id;
        let list = getBookmarks();
        list = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
        localStorage.setItem('kompendium_bookmarks_v1', JSON.stringify(list));
        syncNotesAndBookmarkUI();
      });
    }

    if (dom.notesToggleBtn && dom.lessonNotesBox) {
      dom.notesToggleBtn.addEventListener('click', () => {
        const opening = dom.lessonNotesBox.hidden;
        dom.lessonNotesBox.hidden = !opening;
        dom.notesToggleBtn.classList.toggle('is-active', opening);
        if (opening && dom.lessonNotesInput) dom.lessonNotesInput.focus();
      });
    }

    if (dom.lessonNotesInput) {
      dom.lessonNotesInput.addEventListener('input', () => {
        if (!state.activeLesson) return;
        localStorage.setItem(`kompendium_note_${state.activeLesson.id}`, dom.lessonNotesInput.value);
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!state.activeLesson || !dom.progressBar) return;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? Math.min(100, Math.round((window.scrollY / maxScroll) * 100)) : 0;
        dom.progressBar.style.width = `${pct}%`;
      },
      { passive: true }
    );

    registerH5PxAPIHook();

    try {
      // Fast path: load lightweight curriculum first (blocks are lazy-loaded per lesson via /api/lesson)
      try {
        const curRes = await fetch('/api/curriculum');
        if (curRes.ok) {
          const curJson = await curRes.json();
          if (curJson && curJson.ok && curJson.data && Array.isArray(curJson.data.subjects)) {
            state.cms = { subjects: curJson.data.subjects, lessons: (state.cms && state.cms.lessons) || {} };
          }
        }
        // Fallback to /api/cms (triggers one-time auto-migration if legacy cms_state exists)
        if (!state.cms || !Array.isArray(state.cms.subjects) || state.cms.subjects.length === 0) {
          const apiRes = await fetch('/api/cms');
          if (apiRes.ok) {
            const json = await apiRes.json();
            if (json && json.ok && json.data && Array.isArray(json.data.subjects)) {
              state.cms = json.data;
            }
          }
        }
      } catch {
        // Fallback to localStorage / static JSON
      }

      const isPreviewMode = new URLSearchParams(window.location.search).get('preview') === '1';
      if (isPreviewMode) {
        const bar = document.createElement('div');
        bar.style.cssText =
          'position:sticky;top:0;z-index:100;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;padding:0.5rem 1.25rem;background:#1E293B;color:#F8FAFC;font-size:0.84rem;border-bottom:2px solid #3B82F6;';
        bar.innerHTML =
          '<span><strong style="color:#93C5FD;">👁 Vorschau-Modus</strong> — Dies ist eine Vorschau aus dem Admin-Editor (inkl. ungespeicherter Änderungen &amp; Entwürfe).</span>' +
          '<button type="button" onclick="window.close()" style="padding:0.22rem 0.65rem;background:rgba(255,255,255,0.12);color:#FFFFFF;border:1px solid rgba(255,255,255,0.25);border-radius:6px;font-size:0.78rem;cursor:pointer;">Vorschau schließen</button>';
        document.body.prepend(bar);
      }

      if (state.cms && Array.isArray(state.cms.subjects) && state.cms.subjects.length > 0) {
        // Inject live preview lesson snapshot when opened via ?preview=1
        if (isPreviewMode) {
          try {
            const rawPrev = localStorage.getItem('kompendium_preview_lesson');
            if (rawPrev) {
              const prevObj = JSON.parse(rawPrev);
              if (prevObj && prevObj.id) {
                if (!state.cms.lessons) state.cms.lessons = {};
                state.cms.lessons[prevObj.id] = prevObj;
              }
            }
          } catch (_) { /* ignore */ }
        }

        // Hide draft chapters on public student view (keep visible in ?preview=1)
        state.curriculum = {
          subjects: state.cms.subjects.map((s) => ({
            ...s,
            chapters: isPreviewMode ? (s.chapters || []) : (s.chapters || []).filter((c) => c.status !== 'draft')
          }))
        };
      } else {
        const response = await fetch('content/curriculum.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        state.curriculum = await response.json();
      }

      const firstSubject = state.curriculum.subjects[0];
      if (!firstSubject) return;

      state.activeSubjectId = firstSubject.id;
      renderSubjectSelect();

      const openFromHash = async () => {
        const hash = window.location.hash || '';
        const fachMatch = hash.match(/^#fach\/([^/]+)$/);
        if (fachMatch) {
          showSubjectOverview(decodeURIComponent(fachMatch[1]), true);
          return;
        }
        const match = hash.match(/^#lektion\/([^/]+)(?:\/([^/]+))?$/);
        if (match) {
          const targetId = decodeURIComponent(match[1]);
          const targetLevel = match[2] ? decodeURIComponent(match[2]) : 'basis';
          const chapter = getAllAvailableChapters().find((c) => c.id === targetId);
          if (chapter) {
            state.activeSubjectId = chapter.subjectId;
            renderSubjectSelect();
            await loadLesson(chapter.file, targetLevel);
            return;
          }
        }
        showHome(true);
      };

      window.addEventListener('hashchange', openFromHash);
      await openFromHash();
    } catch (err) {
      dom.lessonTitle.textContent = 'Inhaltsverzeichnis konnte nicht geladen werden';
      dom.lessonBody.textContent =
        'Bitte starte die Seite über einen lokalen Webserver (z. B. Cloudflare Pages / Live Server), damit JSON-Dateien per fetch() geladen werden können.';
    }
  }

  // '/' search shortcut & clean up legacy theme preference
  (() => {
    document.documentElement.removeAttribute('data-theme');
    try { localStorage.removeItem('kompendium_theme'); } catch { /* ignore */ }
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      const searchEl = document.getElementById('home-search');
      if (searchEl && !document.getElementById('home-view')?.hidden) {
        e.preventDefault();
        searchEl.focus();
      }
    });
  })();

  // Image Lightbox (click-to-zoom for all lesson images)
  (() => {
    const lb = document.createElement('div');
    lb.className = 'img-lightbox';
    lb.hidden = true;
    lb.innerHTML = `
      <button type="button" class="img-lightbox-close" aria-label="Schließen">×</button>
      <figure class="img-lightbox-figure">
        <img src="" alt="">
        <figcaption></figcaption>
      </figure>
    `;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector('img');
    const lbCap = lb.querySelector('figcaption');
    const closeLb = () => { lb.hidden = true; };

    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('img-lightbox-close')) closeLb();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lb.hidden) closeLb();
    });
    document.addEventListener('click', (e) => {
      const img = e.target && e.target.closest ? e.target.closest('.lesson-figure img') : null;
      if (!img || !img.src) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt || '';
      const fig = img.closest('.lesson-figure');
      const capText = fig?.querySelector('figcaption')?.textContent || img.alt || '';
      lbCap.textContent = capText;
      lbCap.hidden = !capText;
      lb.hidden = false;
    });
  })();

  init();
})();
