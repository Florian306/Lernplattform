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
    homeStatusText: document.getElementById('home-status-text'),
    homeContinueBtn: document.getElementById('home-continue-btn'),
    subjectGrid: document.getElementById('subject-grid'),
    homeTocList: document.getElementById('home-toc-list'),
    lessonView: document.getElementById('lesson-view'),
    backToHomeBtn: document.getElementById('back-to-home-btn'),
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
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : []
      };
    } catch {
      return { points: 0, completedLessons: [] };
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

  function completeLesson(lessonId, points) {
    if (!lessonId || isLessonCompleted(lessonId)) return;

    state.progress.completedLessons.push(lessonId);
    state.progress.points += Number(points) || 0;
    saveProgress();

    renderProgress();
    renderSidebar();
    renderHome();
    renderExerciseState();
  }

  // --- View switching ---

  function showHome() {
    state.activeLesson = null;
    dom.homeView.hidden = false;
    dom.lessonView.hidden = true;
    renderSidebar();
    renderHome();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function showLessonView() {
    dom.homeView.hidden = true;
    dom.lessonView.hidden = false;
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
    const completedCount = available.filter((c) => isLessonCompleted(c.id)).length;
    const nextChapter = available.find((c) => !isLessonCompleted(c.id)) || available[0];

    dom.homeStatusText.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = `${completedCount} von ${available.length} verfügbaren Lektionen abgeschlossen`;
    dom.homeStatusText.appendChild(strong);
    dom.homeStatusText.appendChild(
      document.createTextNode(` · ${state.progress.points} ${state.progress.points === 1 ? 'Punkt' : 'Punkte'}`)
    );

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

    dom.subjectGrid.innerHTML = '';

    state.curriculum.subjects.forEach((subject) => {
      const availableInSubject = subject.chapters.filter((c) => Boolean(c.file));
      const doneInSubject = availableInSubject.filter((c) => isLessonCompleted(c.id)).length;
      const firstOpen = availableInSubject.find((c) => !isLessonCompleted(c.id)) || availableInSubject[0];

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'subject-tile';
      tile.disabled = availableInSubject.length === 0;

      const body = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'subject-tile-title';
      title.textContent = subject.title;
      body.appendChild(title);

      if (subject.description) {
        const desc = document.createElement('p');
        desc.className = 'subject-tile-desc';
        desc.textContent = subject.description;
        body.appendChild(desc);
      }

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

      tile.appendChild(body);
      tile.appendChild(footer);

      if (firstOpen) {
        tile.addEventListener('click', () => {
          state.activeSubjectId = subject.id;
          renderSubjectSelect();
          loadLesson(firstOpen.file);
        });
      }

      dom.subjectGrid.appendChild(tile);
    });

    dom.homeTocList.innerHTML = '';

    state.curriculum.subjects.forEach((subject) => {
      const section = document.createElement('div');
      section.className = 'toc-subject';

      const heading = document.createElement('h3');
      heading.className = 'toc-subject-title';
      heading.textContent = subject.title;
      section.appendChild(heading);

      const list = document.createElement('ul');
      list.className = 'toc-chapter-list';

      subject.chapters.forEach((chapter) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toc-chapter-row';

        const left = document.createElement('span');
        const num = document.createElement('span');
        num.className = 'toc-chapter-num';
        num.textContent = chapter.number;
        left.appendChild(num);
        left.appendChild(document.createTextNode(chapter.title));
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
        titleSpan.textContent = `${chapter.number} ${chapter.title}`;
        btn.appendChild(titleSpan);

        if (isLessonCompleted(chapter.id)) {
          const doneSpan = document.createElement('span');
          doneSpan.className = 'nav-chapter-meta';
          doneSpan.textContent = 'Erledigt';
          btn.appendChild(doneSpan);
        }

        if (!chapter.file) {
          btn.disabled = true;
          btn.title = 'Inhalt folgt';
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

  function renderLevelTabs() {
    const buttons = dom.levelTabs.querySelectorAll('.level-tab');
    buttons.forEach((btn) => {
      const isSelected = btn.dataset.level === state.activeLevel;
      btn.setAttribute('aria-selected', String(isSelected));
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

  function renderLessonBlocks(blocks) {
    const wrapper = document.createElement('div');
    wrapper.className = 'lesson-section';

    blocks.forEach((block) => {
      if (block.type === 'heading' && block.text) {
        const h2 = document.createElement('h2');
        h2.textContent = block.text;
        wrapper.appendChild(h2);
      } else if (block.type === 'paragraph' && block.text) {
        const p = document.createElement('p');
        p.textContent = block.text;
        wrapper.appendChild(p);
      } else if (block.type === 'callout' && block.text) {
        const div = document.createElement('div');
        div.className = 'callout-block';
        div.textContent = block.text;
        wrapper.appendChild(div);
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
        badge.textContent = block.moduleId || 'H5P';

        header.append(title, badge);
        box.appendChild(header);

        const mount = document.createElement('div');
        box.appendChild(mount);

        if (block.h5pJsonPath && window.H5PStandalone && window.H5PStandalone.H5P) {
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
          hint.textContent = block.h5pJsonPath
            ? `H5P-Pfad konfiguriert: ${block.h5pJsonPath}`
            : `H5P-Block (${block.moduleId || 'Modul'}) bereit — Pfad zum entpackten .h5p-Ordner im Admin-Bereich eintragen.`;
          mount.appendChild(hint);
        }

        wrapper.appendChild(box);
      }
    });

    dom.lessonBody.appendChild(wrapper);
  }

  function renderExerciseState() {
    const lesson = state.activeLesson;
    if (!lesson || !lesson.exercise) return;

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

  function renderMathHook(container) {
    // Hook for local KaTeX or MathJax when added later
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
    } else if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      window.MathJax.typesetPromise([container]);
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

  async function loadLesson(filePath) {
    try {
      if (filePath.startsWith('cms://') && state.cms && state.cms.lessons) {
        const id = filePath.replace('cms://', '');
        const cmsLesson = state.cms.lessons[id];
        if (!cmsLesson) throw new Error('Lektion nicht im lokalen Speicher gefunden');
        state.activeLesson = cmsLesson;
      } else {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        state.activeLesson = await response.json();
      }

      state.activeLevel = 'basis';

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

    dom.backToHomeBtn.addEventListener('click', () => {
      showHome();
    });

    dom.sidebarToggle.addEventListener('click', () => {
      const collapsed = dom.layoutShell.classList.toggle('sidebar-collapsed');
      dom.sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    });

    dom.subjectSelect.addEventListener('change', (event) => {
      state.activeSubjectId = event.target.value;
      renderSidebar();

      const subject = state.curriculum.subjects.find((s) => s.id === state.activeSubjectId);
      const firstAvailable = subject && subject.chapters.find((c) => Boolean(c.file));
      if (firstAvailable) {
        loadLesson(firstAvailable.file);
      }
    });

    dom.levelTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.level-tab');
      if (!tab || !tab.dataset.level) return;

      state.activeLevel = tab.dataset.level;
      renderLessonContent();
    });

    dom.simulateSolveBtn.addEventListener('click', () => {
      if (state.activeLesson) {
        completeLesson(state.activeLesson.id, state.activeLesson.points);
      }
    });

    registerH5PxAPIHook();

    try {
      if (state.cms && Array.isArray(state.cms.subjects) && state.cms.subjects.length > 0) {
        state.curriculum = { subjects: state.cms.subjects };
      } else {
        const response = await fetch('content/curriculum.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        state.curriculum = await response.json();
      }

      const firstSubject = state.curriculum.subjects[0];
      if (!firstSubject) return;

      state.activeSubjectId = firstSubject.id;
      renderSubjectSelect();
      showHome();
    } catch (err) {
      dom.lessonTitle.textContent = 'Inhaltsverzeichnis konnte nicht geladen werden';
      dom.lessonBody.textContent =
        'Bitte starte die Seite über einen lokalen Webserver (z. B. Cloudflare Pages / Live Server), damit JSON-Dateien per fetch() geladen werden können.';
    }
  }

  init();
})();
