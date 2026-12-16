(() => {
  'use strict';

  const CMS_STORAGE_KEY = 'kompendium_cms_v1';

  const H5P_CATALOG = [
    { id: 'H5P.SingleChoice', name: 'Single Choice', category: 'Quiz', desc: 'Einzelauswahl (genau eine richtige Antwort per Radio-Button).' },
    { id: 'H5P.MultiChoice', name: 'Multiple Choice', category: 'Quiz', desc: 'Mehrfachauswahl mit direktem Feedback.' },
    { id: 'H5P.Blanks', name: 'Fill in the Blanks', category: 'Text', desc: 'Lückentext-Aufgaben zum Eintippen fehlender Begriffe.' },
    { id: 'H5P.DragText', name: 'Drag the Words', category: 'Text', desc: 'Wörter per Klick/Drag in den richtigen Satz einsetzen.' },
    { id: 'H5P.MarkTheWords', name: 'Mark the Words', category: 'Text', desc: 'Bestimmte Wörter oder Begriffe direkt im Text markieren.' },
    { id: 'H5P.TrueFalse', name: 'True / False', category: 'Quiz', desc: 'Schnelle Wahr-oder-Falsch-Aussagen prüfen.' },
    { id: 'H5P.SortParagraphs', name: 'Sort the Paragraphs', category: 'Logik', desc: 'Schritte, Beweise oder Abläufe in die richtige Reihenfolge bringen.' },
    { id: 'H5P.Flashcards', name: 'Flashcards', category: 'Lernen', desc: 'Digitale Karteikarten mit Frage- und Antwortseite.' },
    { id: 'H5P.MemoryGame', name: 'Memory Game', category: 'Lernen', desc: 'Begriffe und passende Definitionen als Paare finden.' },
    { id: 'H5P.Summary', name: 'Summary', category: 'Lernen', desc: 'Die richtige Kernaussage aus mehreren Sätzen auswählen.' },
    { id: 'H5P.Accordion', name: 'Accordion', category: 'Struktur', desc: 'Aufklappbare Abschnitte für Zusatzinfos oder Glossare.' },
    { id: 'H5P.Timeline', name: 'Timeline', category: 'Struktur', desc: 'Vertikaler Zeitstrahl für historische oder fachliche Abläufe.' },
    { id: 'H5P.DragQuestion', name: 'Drag & Drop (Zuordnung)', category: 'Interaktiv', desc: 'Elemente per Drag & Drop den passenden Zielzonen zuordnen.' },
    { id: 'H5P.InteractiveVideo', name: 'Interactive Video', category: 'Medien', desc: 'Video mit automatischen Haltepunkten und Zwischenfragen.' },
    { id: 'H5P.CoursePresentation', name: 'Course Presentation', category: 'Präsentation', desc: 'Interaktive Lernfolien zum Durchblättern.' }
  ];

  const DEFAULT_ENABLED_H5P = [
    'H5P.SingleChoice',
    'H5P.MultiChoice',
    'H5P.Blanks',
    'H5P.DragText',
    'H5P.MarkTheWords',
    'H5P.TrueFalse',
    'H5P.SortParagraphs',
    'H5P.Flashcards',
    'H5P.MemoryGame',
    'H5P.Timeline'
  ];

  const state = {
    cms: null,
    selectedLessonId: null,
    activeLevel: 'basis'
  };

  const dom = {
    navButtons: document.querySelectorAll('.admin-nav-btn'),
    panels: {
      subjects: document.getElementById('tab-subjects'),
      lessons: document.getElementById('tab-lessons'),
      h5p: document.getElementById('tab-h5p'),
      glossary: document.getElementById('tab-glossary'),
      analytics: document.getElementById('tab-analytics'),
      security: document.getElementById('tab-security')
    },
    saveStatus: document.getElementById('admin-save-status'),
    exportBtn: document.getElementById('export-json-btn'),
    resetBtn: document.getElementById('reset-cms-btn'),
    subjectForm: document.getElementById('subject-form'),
    subjectTitleInput: document.getElementById('subject-title-input'),
    subjectDescInput: document.getElementById('subject-desc-input'),
    subjectList: document.getElementById('admin-subject-list'),
    newLessonBtn: document.getElementById('new-lesson-btn'),
    emptyNewLessonBtn: document.getElementById('empty-new-lesson-btn'),
    lessonCountBadge: document.getElementById('lesson-count-badge'),
    lessonPickerSearch: document.getElementById('lesson-picker-search'),
    lessonList: document.getElementById('admin-lesson-list'),
    editorEmpty: document.getElementById('editor-empty-state'),
    editorActive: document.getElementById('editor-active-state'),
    edSubject: document.getElementById('ed-subject'),
    edSection: document.getElementById('ed-section'),
    edNumber: document.getElementById('ed-number'),
    edPoints: document.getElementById('ed-points'),
    edTitle: document.getElementById('ed-title'),
    edLevelTabs: document.getElementById('ed-level-tabs'),
    edLevelLabel: document.getElementById('ed-level-label'),
    edLevelEnabled: document.getElementById('ed-level-enabled'),
    edSummary: document.getElementById('ed-summary'),
    edDidacticBar: document.getElementById('ed-didactic-bar'),
    edPreviewToggle: document.getElementById('ed-preview-toggle'),
    edPreviewPane: document.getElementById('editor-preview-pane'),
    symbolBarToggle: document.getElementById('symbol-bar-toggle'),
    symbolBar: document.getElementById('symbol-bar'),
    blocksContainer: document.getElementById('blocks-container'),
    inserterToggle: document.getElementById('wp-inserter-toggle'),
    inserterPopover: document.getElementById('wp-inserter-popover'),
    inserterSearch: document.getElementById('wp-inserter-search'),
    autosaveBadge: document.getElementById('wp-autosave-badge'),
    saveLessonBtn: document.getElementById('save-lesson-btn'),
    deleteLessonBtn: document.getElementById('delete-lesson-btn'),
    h5pGrid: document.getElementById('h5p-modules-grid'),
    h5pFilterPills: document.getElementById('h5p-filter-pills'),
    h5pSearchInput: document.getElementById('h5p-search-input'),
    h5pCountBadge: document.getElementById('h5p-count-badge'),
    h5pEnableAllBtn: document.getElementById('h5p-enable-all-btn'),
    modalBackdrop: document.getElementById('admin-modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalMessage: document.getElementById('modal-message'),
    modalInputWrap: document.getElementById('modal-input-wrap'),
    modalInput: document.getElementById('modal-input'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    modalConfirmBtn: document.getElementById('modal-confirm-btn'),
    adminLogoutBtn: document.getElementById('admin-logout-btn'),
    adminHeader: document.getElementById('admin-header'),
    adminShell: document.getElementById('admin-shell'),
    loginGate: document.getElementById('admin-login-gate'),
    loginForm: document.getElementById('admin-login-form'),
    loginPassword: document.getElementById('admin-login-password'),
    loginError: document.getElementById('admin-login-error'),
    loginSubmit: document.getElementById('admin-login-submit'),
    secHero: document.getElementById('sec-hero'),
    secStatusGrid: document.getElementById('sec-status-grid'),
    secAttemptsList: document.getElementById('sec-attempts-list'),
    secBansList: document.getElementById('sec-bans-list'),
    secEventsList: document.getElementById('sec-events-list'),
    secRefreshBtn: document.getElementById('sec-refresh-btn'),
    secFreezeBtn: document.getElementById('sec-freeze-btn'),
    secPanicBtn: document.getElementById('sec-panic-btn'),
    secClearBansBtn: document.getElementById('sec-clear-bans-btn'),
    secClearAttemptsBtn: document.getElementById('sec-clear-attempts-btn'),
    secClearLogsBtn: document.getElementById('sec-clear-logs-btn'),
    anInsights: document.getElementById('an-insights'),
    anKpis: document.getElementById('an-kpis'),
    anDailyChart: document.getElementById('an-daily-chart'),
    anEvalProfile: document.getElementById('an-eval-profile'),
    anFunnelView: document.getElementById('an-funnel-view'),
    anSubjectFilter: document.getElementById('an-subject-filter'),
    anLessonFilter: document.getElementById('an-lesson-filter'),
    anLessonsTable: document.getElementById('an-lessons-table'),
    anBlocksList: document.getElementById('an-blocks-list'),
    anCommentsList: document.getElementById('an-comments-list'),
    anRefreshBtn: document.getElementById('an-refresh-btn'),
    anExportCsvBtn: document.getElementById('an-export-csv-btn'),
    anResetBtn: document.getElementById('an-reset-btn'),
    lessonHistoryBtn: document.getElementById('lesson-history-btn'),
    lessonHistoryPanel: document.getElementById('lesson-history-panel'),
    lessonHistoryClose: document.getElementById('lesson-history-close'),
    lessonHistoryList: document.getElementById('lesson-history-list'),
    glossaryForm: document.getElementById('glossary-form'),
    glossaryTermInput: document.getElementById('glossary-term-input'),
    glossaryCatInput: document.getElementById('glossary-cat-input'),
    glossaryDefInput: document.getElementById('glossary-def-input'),
    glossaryAzPills: document.getElementById('glossary-az-pills'),
    glossarySearchInput: document.getElementById('glossary-search-input'),
    glossaryList: document.getElementById('glossary-list'),
    glossaryCountBadge: document.getElementById('glossary-count-badge'),
    wpInspector: document.getElementById('wp-inspector'),
    wpInspDoc: document.getElementById('wp-insp-doc'),
    wpInspBlock: document.getElementById('wp-insp-block')
  };

  function showModal({ title, message, confirmLabel = 'Bestätigen', showCancel = true, danger = true, withPasswordInput = false }) {
    return new Promise((resolve) => {
      dom.modalTitle.textContent = title;
      dom.modalMessage.textContent = message;
      dom.modalConfirmBtn.textContent = confirmLabel;
      dom.modalConfirmBtn.className = danger ? 'btn-danger' : 'btn-primary';
      dom.modalCancelBtn.hidden = !showCancel;
      dom.modalInputWrap.hidden = !withPasswordInput;
      dom.modalInput.value = '';
      dom.modalBackdrop.hidden = false;

      const close = (result) => {
        dom.modalBackdrop.hidden = true;
        dom.modalConfirmBtn.removeEventListener('click', onConfirm);
        dom.modalCancelBtn.removeEventListener('click', onCancel);
        dom.modalBackdrop.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        resolve(result);
      };

      const onConfirm = () => close(withPasswordInput ? dom.modalInput.value : true);
      const onCancel = () => close(false);
      const onBackdrop = (e) => {
        if (e.target === dom.modalBackdrop) close(false);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') close(false);
      };

      dom.modalConfirmBtn.addEventListener('click', onConfirm);
      dom.modalCancelBtn.addEventListener('click', onCancel);
      dom.modalBackdrop.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
      (withPasswordInput ? dom.modalInput : dom.modalConfirmBtn).focus();
    });
  }

  // --- Persistence ---

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `item-${Date.now()}`;
  }

  function convertSectionsToBlocks(levelData) {
    if (!levelData) return [];
    if (Array.isArray(levelData.blocks)) return levelData.blocks;

    const blocks = [];
    (levelData.sections || []).forEach((sec) => {
      if (sec.heading) {
        blocks.push({ type: 'heading', text: sec.heading });
      }
      (sec.paragraphs || []).forEach((p) => {
        blocks.push({ type: 'paragraph', text: p });
      });
      if (sec.formula) {
        blocks.push({
          type: 'formula',
          latex: sec.formula.latex || '',
          fallback: sec.formula.fallback || '',
          caption: sec.formula.caption || ''
        });
      }
    });
    return blocks;
  }

  async function seedCmsFromFiles() {
    const cms = {
      subjects: [],
      lessons: {},
      enabledH5PModules: [...DEFAULT_ENABLED_H5P]
    };

    try {
      const res = await fetch('content/curriculum.json');
      if (res.ok) {
        const curriculum = await res.json();
        cms.subjects = curriculum.subjects || [];

        for (const subject of cms.subjects) {
          for (const chapter of subject.chapters || []) {
            if (chapter.file) {
              try {
                const lRes = await fetch(chapter.file);
                if (lRes.ok) {
                  const lesson = await lRes.json();
                  ['basis', 'anwendung', 'vertiefung'].forEach((lvl) => {
                    if (lesson.levels && lesson.levels[lvl]) {
                      lesson.levels[lvl].blocks = convertSectionsToBlocks(lesson.levels[lvl]);
                    }
                  });
                  cms.lessons[chapter.id] = lesson;
                }
              } catch {
                // Skip unavailable lesson files
              }
            }
          }
        }
      }
    } catch {
      // Fallback empty CMS
    }

    return cms;
  }

  const blockHistory = { key: '', stack: [], idx: -1, restoring: false };

  function getActiveHistoryKey() {
    return `${state.selectedLessonId || ''}::${state.activeLevel || 'basis'}`;
  }

  function recordBlockHistorySnapshot(blocks) {
    if (blockHistory.restoring || !state.selectedLessonId || !Array.isArray(blocks)) return;
    const key = getActiveHistoryKey();
    const snap = JSON.stringify(blocks);
    if (blockHistory.key !== key) {
      blockHistory.key = key;
      blockHistory.stack = [snap];
      blockHistory.idx = 0;
      return;
    }
    if (blockHistory.stack[blockHistory.idx] === snap) return;
    blockHistory.stack = blockHistory.stack.slice(0, blockHistory.idx + 1);
    blockHistory.stack.push(snap);
    if (blockHistory.stack.length > 35) blockHistory.stack.shift();
    blockHistory.idx = blockHistory.stack.length - 1;
  }

  function applyBlockHistoryStep(dir) {
    const lesson = state.cms && state.cms.lessons[state.selectedLessonId];
    if (!lesson || blockHistory.key !== getActiveHistoryKey()) return;
    const nextIdx = blockHistory.idx + dir;
    if (nextIdx < 0 || nextIdx >= blockHistory.stack.length) return;
    blockHistory.idx = nextIdx;
    blockHistory.restoring = true;
    try {
      const parsed = JSON.parse(blockHistory.stack[nextIdx]);
      lesson.levels[state.activeLevel].blocks = parsed;
      renderBlocks(parsed);
      saveCms(dir < 0 ? 'Rückgängig gemacht (Strg+Z)' : 'Wiederhergestellt (Strg+Y)', { localOnly: true });
    } finally {
      blockHistory.restoring = false;
    }
  }

  let pendingInsertIndex = null;

  function insertOrPushBlock(blocks, newBlock) {
    if (typeof pendingInsertIndex === 'number' && pendingInsertIndex >= 0 && pendingInsertIndex <= blocks.length) {
      blocks.splice(pendingInsertIndex, 0, newBlock);
      pendingInsertIndex = null;
    } else {
      blocks.push(newBlock);
    }
  }

  let autosaveTimer = null;

  function scheduleAutoSave() {
    if (!state.selectedLessonId) return;
    if (dom.autosaveBadge) dom.autosaveBadge.textContent = 'Wird gespeichert …';
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      saveCurrentLesson(true);
    }, 400);
  }

  async function syncCmsToD1() {
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.cms)
      });

      if (res.ok) {
        if (dom.autosaveBadge) dom.autosaveBadge.textContent = 'Gespeichert (D1 + Lokal)';
      } else if (res.status === 423) {
        if (dom.autosaveBadge) dom.autosaveBadge.textContent = 'DB-Tresor aktiv (Read-Only)';
      } else if (res.status === 401) {
        window.location.reload();
      }
    } catch {
      // Offline or local dev without Pages Functions
    }
  }

  function saveCms(message, options) {
    try {
      localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state.cms));
      dom.saveStatus.textContent = message || 'Gespeichert';
      if (options && options.localOnly) {
        if (dom.autosaveBadge) {
          dom.autosaveBadge.textContent = '● Ungespeicherte Änderungen';
          dom.autosaveBadge.style.color = '#B45309';
          dom.autosaveBadge.style.fontWeight = '700';
        }
        return;
      }
      if (dom.autosaveBadge) {
        dom.autosaveBadge.textContent = 'Veröffentlicht (D1)';
        dom.autosaveBadge.style.color = '';
        dom.autosaveBadge.style.fontWeight = '';
      }
      syncCmsToD1();
    } catch {
      dom.saveStatus.textContent = 'Speichern fehlgeschlagen';
    }
  }

  // --- Tabs ---

  function switchTab(tabName) {
    dom.navButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    });
    Object.entries(dom.panels).forEach(([key, panel]) => {
      if (panel) panel.hidden = key !== tabName;
    });

    if (tabName === 'analytics') {
      const sVal = dom.anSubjectFilter ? dom.anSubjectFilter.value : 'all';
      const lVal = dom.anLessonFilter ? dom.anLessonFilter.value : 'all';
      const nextHash = sVal === 'all' && lVal === 'all' ? '#analytics' : `#analytics/${encodeURIComponent(sVal)}/${encodeURIComponent(lVal)}`;
      if (window.location.hash !== nextHash) history.replaceState(null, '', nextHash);
      renderAnalyticsTab();
    } else if (tabName === 'security') {
      if (window.location.hash !== '#sicherheit') history.replaceState(null, '', '#sicherheit');
      renderSecurityTab();
    } else if (tabName === 'h5p') {
      if (window.location.hash !== '#h5p') history.replaceState(null, '', '#h5p');
    } else if (tabName === 'glossary') {
      if (window.location.hash !== '#glossar') history.replaceState(null, '', '#glossar');
      renderGlossaryTab();
    } else if (tabName === 'subjects') {
      if (window.location.hash !== '#faecher') history.replaceState(null, '', '#faecher');
    }

    // Auto-select first lesson when opening the editor tab
    if (tabName === 'lessons' && !state.selectedLessonId) {
      for (const subject of state.cms.subjects) {
        if (subject.chapters.length > 0) {
          openLessonInEditor(subject.chapters[0].id);
          break;
        }
      }
    }
  }

  // --- Subjects CRUD ---

  function renderSubjects() {
    dom.subjectList.innerHTML = '';

    state.cms.subjects.forEach((subject) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const info = document.createElement('div');
      info.className = 'admin-list-info';

      const h3 = document.createElement('h3');
      h3.textContent = `${subject.title} (${subject.chapters.length} Kapitel)`;
      info.appendChild(h3);

      const p = document.createElement('p');
      p.textContent = subject.description || 'Keine Beschreibung';
      info.appendChild(p);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-danger';
      delBtn.textContent = 'Entfernen';
      delBtn.addEventListener('click', async () => {
        const chapterCount = subject.chapters.length;
        const msg =
          chapterCount > 0
            ? `Das Fach "${subject.title}" wird zusammen mit allen ${chapterCount} zugehörigen Kapiteln, Blöcken und gespeicherten Lernfortschritten dauerhaft gelöscht.`
            : `Das Fach "${subject.title}" wird dauerhaft gelöscht.`;
        const confirmed = await showModal({
          title: 'Fach löschen?',
          message: msg,
          confirmLabel: 'Endgültig löschen',
          danger: true
        });
        if (!confirmed) return;

        const deletedIds = subject.chapters.map((c) => c.id);
        deletedIds.forEach((id) => {
          delete state.cms.lessons[id];
        });

        if (deletedIds.includes(state.selectedLessonId)) {
          state.selectedLessonId = null;
          dom.editorActive.hidden = true;
          dom.editorEmpty.hidden = false;
        }

        // Remove orphaned progress entries for deleted chapters
        try {
          const rawProg = localStorage.getItem('kompendium_progress_v1');
          if (rawProg) {
            const prog = JSON.parse(rawProg);
            if (Array.isArray(prog.completedLessons)) {
              let pointsToSubtract = 0;
              subject.chapters.forEach((c) => {
                if (prog.completedLessons.includes(c.id)) {
                  pointsToSubtract += Number(c.points) || 0;
                }
              });
              prog.completedLessons = prog.completedLessons.filter((id) => !deletedIds.includes(id));
              prog.points = Math.max(0, (Number(prog.points) || 0) - pointsToSubtract);
              localStorage.setItem('kompendium_progress_v1', JSON.stringify(prog));
            }
          }
        } catch {
          // Ignore storage errors
        }

        state.cms.subjects = state.cms.subjects.filter((s) => s.id !== subject.id);
        saveCms(`Fach "${subject.title}" vollständig gelöscht`);
        renderSubjects();
        renderLessonPicker();
      });

      row.appendChild(info);
      row.appendChild(delBtn);
      dom.subjectList.appendChild(row);
    });
  }

  // --- Lessons & Block Editor ---

  function findChapterMeta(lessonId) {
    for (const subject of state.cms.subjects) {
      const chapter = subject.chapters.find((c) => c.id === lessonId);
      if (chapter) return { subject, chapter };
    }
    return null;
  }

  const collapsedPickerSubjects = new Set();

  function renderLessonPicker() {
    dom.lessonList.innerHTML = '';
    const subjFilterEl = document.getElementById('lesson-picker-subject');
    let selectedSubjectFilter = 'all';

    if (subjFilterEl) {
      selectedSubjectFilter = subjFilterEl.value || 'all';
      if (!subjFilterEl.dataset.bound) {
        subjFilterEl.dataset.bound = '1';
        subjFilterEl.addEventListener('change', renderLessonPicker);
      }
      subjFilterEl.innerHTML = '<option value="all">Alle Fächer</option>';
      state.cms.subjects.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.title} (${s.chapters.length})`;
        subjFilterEl.appendChild(opt);
      });
      if (selectedSubjectFilter !== 'all' && state.cms.subjects.some((s) => s.id === selectedSubjectFilter)) {
        subjFilterEl.value = selectedSubjectFilter;
      } else {
        selectedSubjectFilter = 'all';
        subjFilterEl.value = 'all';
      }
    }

    const query = dom.lessonPickerSearch ? dom.lessonPickerSearch.value.trim().toLowerCase() : '';
    let totalCount = 0;

    state.cms.subjects.forEach((subject) => {
      totalCount += subject.chapters.length;
      if (selectedSubjectFilter !== 'all' && subject.id !== selectedSubjectFilter) return;

      const chapters = subject.chapters.filter(
        (c) =>
          !query ||
          c.title.toLowerCase().includes(query) ||
          (c.number || '').toLowerCase().includes(query) ||
          subject.title.toLowerCase().includes(query)
      );
      if (chapters.length === 0) return;

      const isCollapsed = !query && selectedSubjectFilter === 'all' && collapsedPickerSubjects.has(subject.id);

      const groupBtn = document.createElement('button');
      groupBtn.type = 'button';
      groupBtn.className = 'picker-group-label';
      groupBtn.style.cssText =
        'width:100%;display:flex;align-items:center;justify-content:space-between;background:transparent;border:none;padding:0.35rem 0.25rem;cursor:pointer;text-align:left;';
      groupBtn.innerHTML =
        `<span>${isCollapsed ? '▸' : '▾'} ${subject.title}</span>` +
        `<span style="font-size:0.7rem;color:#767676;font-weight:600;">${chapters.length}</span>`;
      groupBtn.addEventListener('click', () => {
        if (collapsedPickerSubjects.has(subject.id)) collapsedPickerSubjects.delete(subject.id);
        else collapsedPickerSubjects.add(subject.id);
        renderLessonPicker();
      });
      dom.lessonList.appendChild(groupBtn);

      if (isCollapsed) return;

      chapters.forEach((chapter) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'picker-item';
        if (chapter.id === state.selectedLessonId) {
          btn.classList.add('is-selected');
        }

        const num = document.createElement('span');
        num.className = 'picker-item-num';
        num.textContent = chapter.number;

        if (chapter.status === 'trash') return;
        const title = document.createElement('span');
        title.textContent = chapter.title;
        title.style.flex = '1';

        btn.append(num, title);
        const isScheduled = chapter.publishAt && chapter.publishAt > new Date().toISOString().slice(0, 16);
        if (chapter.status === 'draft') {
          const dBadge = document.createElement('span');
          dBadge.className = 'picker-draft-pill';
          dBadge.textContent = 'Entwurf';
          btn.appendChild(dBadge);
        } else if (isScheduled) {
          const sBadge = document.createElement('span');
          sBadge.className = 'picker-draft-pill';
          sBadge.style.cssText = 'background:#EFF6FF;color:#1D4ED8;border-color:#BFDBFE;';
          sBadge.textContent = '🕒 Geplant';
          btn.appendChild(sBadge);
        }
        btn.addEventListener('click', () => openLessonInEditor(chapter.id));
        dom.lessonList.appendChild(btn);
      });
    });

    // Trash (Soft-Deleted lessons)
    const trashed = [];
    state.cms.subjects.forEach((s) => {
      (s.chapters || []).forEach((c) => {
        if (c.status === 'trash') trashed.push({ subject: s, chapter: c });
      });
    });
    if (trashed.length) {
      const trashBox = document.createElement('details');
      trashBox.className = 'picker-trash-box';
      const sum = document.createElement('summary');
      sum.textContent = `🗑 Papierkorb (${trashed.length})`;
      trashBox.appendChild(sum);

      trashed.forEach(({ subject, chapter }) => {
        const row = document.createElement('div');
        row.className = 'picker-trash-item';
        const lbl = document.createElement('span');
        lbl.textContent = chapter.title || chapter.id;
        lbl.title = chapter.title || chapter.id;

        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.textContent = '↺';
        restoreBtn.title = 'Wiederherstellen';
        restoreBtn.addEventListener('click', () => {
          chapter.status = 'draft';
          saveCms(`"${chapter.title}" aus Papierkorb wiederhergestellt`);
          renderLessonPicker();
          renderSubjects();
        });

        const purgeBtn = document.createElement('button');
        purgeBtn.type = 'button';
        purgeBtn.textContent = '×';
        purgeBtn.title = 'Endgültig löschen';
        purgeBtn.style.color = '#B91C1C';
        purgeBtn.addEventListener('click', async () => {
          const ok = await showModal({
            title: 'Endgültig löschen?',
            message: `"${chapter.title}" wird unwiderruflich aus der Datenbank entfernt.`,
            confirmLabel: 'Endgültig löschen',
            danger: true
          });
          if (!ok) return;
          subject.chapters = subject.chapters.filter((c) => c.id !== chapter.id);
          delete state.cms.lessons[chapter.id];
          saveCms(`"${chapter.title}" endgültig gelöscht`);
          renderLessonPicker();
          renderSubjects();
        });

        row.append(lbl, restoreBtn, purgeBtn);
        trashBox.appendChild(row);
      });

      dom.lessonList.appendChild(trashBox);
    }

    if (dom.lessonCountBadge) {
      dom.lessonCountBadge.textContent = String(Math.max(0, totalCount - trashed.length));
    }
  }

  function ensureLessonObject(lessonId) {
    if (state.cms.lessons[lessonId]) return state.cms.lessons[lessonId];

    const meta = findChapterMeta(lessonId);
    const lesson = {
      id: lessonId,
      subject: meta ? meta.subject.title : '',
      chapter: meta ? `Kapitel ${meta.chapter.number}` : 'Kapitel',
      title: meta ? meta.chapter.title : 'Neue Lerneinheit',
      points: meta ? meta.chapter.points : 10,
      levels: {
        basis: { label: 'Basis / Einstieg', summary: '', blocks: [] },
        anwendung: { label: 'Anwendung', summary: '', blocks: [] },
        vertiefung: { label: 'Vertiefung', summary: '', blocks: [] }
      },
      exercise: {
        title: 'Übung',
        description: 'Prüfe dein Verständnis in der interaktiven Aufgabe.',
        h5pJsonPath: null
      }
    };
    state.cms.lessons[lessonId] = lesson;
    return lesson;
  }

  function syncAdminHash(blockIndex) {
    if (!state.selectedLessonId) return;
    const lvl = state.activeLevel || 'basis';
    const nextHash =
      typeof blockIndex === 'number' && !isNaN(blockIndex)
        ? `#lektion/${encodeURIComponent(state.selectedLessonId)}/${encodeURIComponent(lvl)}/${blockIndex}`
        : `#lektion/${encodeURIComponent(state.selectedLessonId)}/${encodeURIComponent(lvl)}`;
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', nextHash);
    }
  }

  function openLessonInEditor(lessonId, keepLevel) {
    state.selectedLessonId = lessonId;
    if (!keepLevel) state.activeLevel = 'basis';

    const meta = findChapterMeta(lessonId);
    const lesson = ensureLessonObject(lessonId);

    dom.editorEmpty.hidden = true;
    dom.editorActive.hidden = false;

    dom.edSubject.innerHTML = '';
    state.cms.subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.title;
      opt.selected = meta && meta.subject.id === s.id;
      dom.edSubject.appendChild(opt);
    });

    if (dom.edSection) dom.edSection.value = (meta && meta.chapter.section) || '';
    const edLocked = document.getElementById('ed-locked');
    if (edLocked) edLocked.checked = Boolean(meta && meta.chapter.locked);
    dom.edNumber.value = meta ? meta.chapter.number : '';
    dom.edPoints.value = lesson.points || 10;
    dom.edTitle.value = lesson.title || '';

    renderLessonPicker();
    updateLessonStatusUI();
    renderEditorLevel();
    syncAdminHash();
  }

  function updateLessonStatusUI() {
    const meta = findChapterMeta(state.selectedLessonId);
    const isDraft = Boolean(meta && meta.chapter.status === 'draft');
    const badge = document.getElementById('lesson-status-badge');
    const toggleDraftBtn = document.getElementById('toggle-draft-btn');
    if (badge) {
      badge.textContent = isDraft ? '● Entwurf' : '● Veröffentlicht';
      badge.className = `status-badge ${isDraft ? 'is-draft' : 'is-published'}`;
    }
    if (dom.saveLessonBtn) {
      dom.saveLessonBtn.textContent = isDraft ? 'Veröffentlichen' : 'Aktualisieren';
    }
    if (toggleDraftBtn) {
      toggleDraftBtn.hidden = isDraft;
    }
  }

  // WordPress-style Block List View (Outline Navigator with Drag & Drop)
  const collapsedBlocksSet = new Set();
  function renderBlockOutline(blocks, typeLabels) {
    const outlineEl = document.getElementById('admin-block-outline');
    const countEl = document.getElementById('outline-count-badge');
    if (countEl) countEl.textContent = String(blocks.length);
    if (!outlineEl) return;

    outlineEl.innerHTML = '';
    if (blocks.length === 0) {
      const empty = document.createElement('p');
      empty.style.cssText = 'font-size:0.8rem;color:#64748B;padding:0.5rem 0.25rem;margin:0;';
      empty.textContent = 'Noch keine Blöcke in dieser Niveaustufe.';
      outlineEl.appendChild(empty);
      return;
    }

    let dragIdx = null;
    blocks.forEach((block, index) => {
      const item = document.createElement('div');
      item.className = 'outline-item';
      item.draggable = true;

      const modDef = window.KompendiumBlocks && window.KompendiumBlocks[block.type];
      const typeName = (modDef && modDef.label) || (typeLabels && typeLabels[block.type]) || block.type;
      const previewRaw = block.title || block.text || block.term || block.station || '';
      const preview = String(previewRaw).replace(/<[^>]+>/g, '').trim().slice(0, 32);

      item.innerHTML =
        `<span class="outline-drag" title="Ziehen zum Umsortieren">⋮⋮</span>` +
        `<span class="outline-info">` +
        `<strong class="outline-type">${index + 1}. ${typeName}${block.gateNext ? ' 🔒' : ''}</strong>` +
        (preview ? `<span class="outline-preview">${preview}</span>` : '') +
        `</span>`;

      item.addEventListener('click', () => {
        syncAdminHash(index);
        const targetCard = dom.blocksContainer.querySelector(`.wp-block[data-block-index="${index}"]`);
        if (targetCard) {
          targetCard.classList.remove('is-collapsed');
          targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetCard.classList.add('is-outline-highlight');
          setTimeout(() => targetCard.classList.remove('is-outline-highlight'), 1100);
        }
      });

      item.addEventListener('dragstart', () => {
        dragIdx = index;
        item.classList.add('is-dragging');
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('is-dragging');
        outlineEl.querySelectorAll('.is-dragover').forEach((el) => el.classList.remove('is-dragover'));
        dragIdx = null;
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (dragIdx !== null && dragIdx !== index) item.classList.add('is-dragover');
      });
      item.addEventListener('dragleave', () => item.classList.remove('is-dragover'));
      item.addEventListener('drop', (e) => {
        e.preventDefault();
        item.classList.remove('is-dragover');
        if (dragIdx === null || dragIdx === index) return;
        const [moved] = blocks.splice(dragIdx, 1);
        blocks.splice(index, 0, moved);
        dragIdx = null;
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      outlineEl.appendChild(item);
    });
  }

  function renderEditorLevel() {
    const lesson = state.cms.lessons[state.selectedLessonId];
    if (!lesson) return;

    const defaultLabels = {
      basis: 'Basis / Einstieg',
      anwendung: 'Anwendung',
      vertiefung: 'Vertiefung'
    };

    dom.edLevelTabs.querySelectorAll('.level-tab').forEach((btn) => {
      const key = btn.dataset.level;
      btn.setAttribute('aria-selected', String(key === state.activeLevel));
      const lvlObj = lesson.levels && lesson.levels[key];
      const isEnabled = !lvlObj || lvlObj.enabled !== false;
      const baseLabel = (lvlObj && lvlObj.label) || defaultLabels[key] || key;
      btn.textContent = isEnabled ? baseLabel : `${baseLabel} (aus)`;
      btn.style.opacity = isEnabled ? '1' : '0.45';
    });

    if (!lesson.levels[state.activeLevel]) {
      lesson.levels[state.activeLevel] = {
        label: defaultLabels[state.activeLevel] || state.activeLevel,
        enabled: true,
        summary: '',
        blocks: []
      };
    }

    // Lesson-wide toggle for showing/hiding level tabs (Basis/Anwendung/Vertiefung)
    const allLevelsOff =
      lesson.levels &&
      ['basis', 'anwendung', 'vertiefung'].every((k) => lesson.levels[k] && lesson.levels[k].enabled === false);
    const useLevels = lesson.useLevels !== undefined ? lesson.useLevels : !allLevelsOff;
    if (!useLevels) {
      state.activeLevel = 'basis';
    }

    if (dom.edLevelTabs) dom.edLevelTabs.hidden = !useLevels;
    const labelWrap = document.getElementById('ed-level-label-wrap');
    if (labelWrap) labelWrap.hidden = !useLevels;

    if (dom.edLevelEnabled) {
      dom.edLevelEnabled.checked = useLevels;
    }

    const levelData = lesson.levels[state.activeLevel];
    if (!Array.isArray(levelData.blocks)) {
      levelData.blocks = convertSectionsToBlocks(levelData);
    }

    if (dom.edLevelLabel) {
      dom.edLevelLabel.value = levelData.label || defaultLabels[state.activeLevel] || '';
    }
    dom.edSummary.value = levelData.summary || '';
    dom.edSummary.hidden = false;
    dom.blocksContainer.hidden = false;
    const inserterWrap = document.querySelector('.wp-inserter-wrap');
    if (inserterWrap) inserterWrap.hidden = false;
    const oldNotice = document.getElementById('level-disabled-notice');
    if (oldNotice) oldNotice.hidden = true;

    renderBlocks(levelData.blocks);
  }

  function renderBlocks(blocks) {
    recordBlockHistorySnapshot(blocks);
    dom.blocksContainer.innerHTML = '';
    updateDidacticBar(blocks);

    if (blocks.length === 0) {
      renderBlockOutline([], {});
      const starter = document.createElement('div');
      starter.className = 'template-starter';

      const title = document.createElement('p');
      title.className = 'template-starter-title';
      title.textContent = 'Starte mit einer didaktischen Vorlage oder einem einzelnen Block';

      const sub = document.createElement('p');
      sub.className = 'template-starter-sub';
      sub.textContent = 'Jede Vorlage lässt sich danach frei anpassen, umsortieren oder erweitern.';

      const grid = document.createElement('div');
      grid.className = 'template-btn-grid';

      const templates = [
        {
          name: 'Konzept-Einstieg',
          desc: 'Lernziele · Erklärung · Definition · Merksatz · Check',
          blocks: () => [
            { type: 'objectives', title: 'Das lernst du in diesem Kapitel', itemsText: 'Grundbegriff verstehen\nAlltagsbeispiel zuordnen\nKernaussage prüfen' },
            { type: 'heading', text: 'Grundidee' },
            { type: 'paragraph', text: '' },
            { type: 'definition', term: 'Schlüsselbegriff', text: '' },
            { type: 'callout', text: '' },
            { type: 'h5p', moduleId: 'H5P.TrueFalse', title: 'Schnellcheck', data: { statement: '', answer: true } }
          ]
        },
        {
          name: 'Rechen- & Praxisbeispiel',
          desc: 'Überschrift · LaTeX-Formel · Beispiel · Lückentext',
          blocks: () => [
            { type: 'heading', text: 'Anwendung Schritt für Schritt' },
            { type: 'formula', latex: 'f(x) = m \\cdot x + b', caption: '' },
            { type: 'example', title: 'Rechenbeispiel', text: '' },
            { type: 'h5p', moduleId: 'H5P.Blanks', title: 'Übung', data: { text: 'Setze die *Lösung* ein.' } }
          ]
        },
        {
          name: 'Vertiefung & Transfer',
          desc: 'Überschrift · 2-Spalten-Vergleich · Multiple Choice',
          blocks: () => [
            { type: 'heading', text: 'Zusammenhänge & Abgrenzung' },
            { type: 'columns', left: 'Konzept A\n...', right: 'Konzept B\n...' },
            { type: 'h5p', moduleId: 'H5P.MultiChoice', title: 'Transfer-Frage', data: { question: '', options: [{ text: '', correct: true }, { text: '', correct: false }] } }
          ]
        }
      ];

      templates.forEach((tpl) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'template-btn';
        const strong = document.createElement('strong');
        strong.textContent = tpl.name;
        const span = document.createElement('span');
        span.textContent = tpl.desc;
        btn.append(strong, span);
        btn.addEventListener('click', () => {
          blocks.push(...tpl.blocks());
          renderBlocks(blocks);
          scheduleAutoSave();
        });
        grid.appendChild(btn);
      });

      starter.append(title, sub, grid);
      dom.blocksContainer.appendChild(starter);
      return;
    }

    const typeLabels = {
      heading: 'Überschrift',
      paragraph: 'Absatz (Inline-LaTeX mit $...$)',
      list: 'Liste',
      callout: 'Merksatz / Hinweis',
      objectives: 'Lernziele (Das lernst du hier)',
      cheatsheet: 'Das Wichtigste auf einen Blick',
      definition: 'Definition',
      example: 'Beispiel',
      quote: 'Zitat',
      code: 'Code-Block',
      columns: '2 Spalten',
      divider: 'Trennlinie',
      image: 'Bild',
      video: 'Video',
      chart: 'Statistik-Diagramm (Chart.js)',
      plotter: 'Funktionsplotter (Interaktiv)',
      graph_quiz: 'Graph-Übung (Interaktiv mit Prüfung)',
      value_table_quiz: 'Mathe: Wertetabelle ausfüllen',
      equation_steps: 'Mathe: Gleichung Schritt für Schritt',
      fraction_quiz: 'Mathe: Brüche kürzen',
      prob_tree_quiz: 'Mathe: Baumdiagramm & Pfadregeln',
      image_labels: 'Bild beschriften / Hotspots',
      chem_balance: 'Chemie: Reaktionsgleichung ausgleichen',
      calc_quiz: 'Rechenaufgabe mit gestuften Tipps',
      text_analysis: 'Deutsch: Text- & Satzanalyse',
      ortho_quiz: 'Deutsch: Rechtschreibung & Kommasetzung',
      wortfeld: 'Deutsch: Wortfeld & Wortfamilie',
      feldermodell: 'Deutsch: Feldermodell (Vorfeld / Satzklammer)',
      sentence_transform: 'Deutsch: Satz schreiben & korrigieren',
      geometry: 'Tangente & Kurve (Interaktiv)',
      mermaid: 'Fluss- / Baumdiagramm (Mermaid)',
      three3d: '3D-Körper (Drehbar)',
      audio: 'Audio-Wellenform (WaveSurfer)',
      table: 'Tabelle',
      formula: 'LaTeX-Formel',
      h5p: 'H5P-Modul'
    };

    let draggedIndex = null;
    renderBlockOutline(blocks, typeLabels);

    const textBlockTypes = new Set(['heading', 'paragraph', 'callout', 'divider']);

    blocks.forEach((block, index) => {
      const card = document.createElement('div');
      card.className = textBlockTypes.has(block.type) ? 'wp-block' : 'wp-block is-widget-block';
      card.dataset.blockIndex = String(index);
      const selectThisBlock = () => {
        syncAdminHash(index);
        state.selectedBlockIndex = index;
        dom.blocksContainer.querySelectorAll('.wp-block.is-selected').forEach((el) => el.classList.remove('is-selected'));
        card.classList.add('is-selected');
        renderBlockInspector(index);
      };
      card.addEventListener('focusin', selectThisBlock);
      card.addEventListener('click', selectThisBlock);
      if (collapsedBlocksSet.has(block)) card.classList.add('is-collapsed');
      card.draggable = false;

      card.addEventListener('dragstart', (e) => {
        if (!card.draggable) {
          e.preventDefault();
          return;
        }
        draggedIndex = index;
        card.style.opacity = '0.5';
      });
      card.addEventListener('dragend', () => {
        card.style.opacity = '1';
        card.draggable = false;
        draggedIndex = null;
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === index) return;
        const [moved] = blocks.splice(draggedIndex, 1);
        blocks.splice(index, 0, moved);
        draggedIndex = null;
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const header = document.createElement('div');
      header.className = 'wp-block-toolbar';

      const handle = document.createElement('span');
      handle.className = 'wp-drag-handle';
      handle.title = 'Block ziehen zum Umsortieren';
      handle.addEventListener('mousedown', (e) => {
        if (e.target.closest('.block-collapse-btn')) return;
        card.draggable = true;
      });
      handle.addEventListener('mouseup', () => {
        card.draggable = false;
      });

      const collapseBtn = document.createElement('button');
      collapseBtn.type = 'button';
      collapseBtn.className = 'block-collapse-btn';
      collapseBtn.title = 'Block ein-/ausklappen';
      collapseBtn.textContent = card.classList.contains('is-collapsed') ? '▸' : '▾';
      collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isNowCollapsed = card.classList.toggle('is-collapsed');
        collapseBtn.textContent = isNowCollapsed ? '▸' : '▾';
        if (isNowCollapsed) collapsedBlocksSet.add(block);
        else collapsedBlocksSet.delete(block);
      });

      const dots = document.createElement('span');
      dots.className = 'wp-drag-dots';
      dots.textContent = '⋮⋮';

      const label = document.createElement('span');
      label.className = 'block-type-label';
      const modDef = window.KompendiumBlocks && window.KompendiumBlocks[block.type];
      label.textContent = (modDef && modDef.label) || typeLabels[block.type] || block.type;
      handle.appendChild(collapseBtn);

      handle.append(dots, label);
      header.appendChild(handle);

      if (block.bgColor) card.classList.add(`block-tint-${block.bgColor}`);

      const controls = document.createElement('div');
      controls.className = 'block-controls';

      // Curated Notion-style subtle background tint dots
      const tintBar = document.createElement('div');
      tintBar.style.cssText = 'display:inline-flex;align-items:center;gap:5px;';
      const tints = [
        { id: '', label: 'Standard', hex: '#FFFFFF', border: '#CBD5E1' },
        { id: 'blue', label: 'Blau', hex: '#DBEAFE', border: '#60A5FA' },
        { id: 'green', label: 'Grün', hex: '#D1FAE5', border: '#34D399' },
        { id: 'amber', label: 'Bernstein', hex: '#FEF3C7', border: '#FBBF24' },
        { id: 'rose', label: 'Rose', hex: '#FFE4E6', border: '#FB7185' },
        { id: 'slate', label: 'Schiefer', hex: '#E2E8F0', border: '#94A3B8' }
      ];
      tints.forEach((t) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.title = `Hintergrund: ${t.label}`;
        const active = (block.bgColor || '') === t.id;
        dot.style.cssText =
          `width:13px;height:13px;padding:0;border-radius:999px;background:${t.hex};border:1.5px solid ${active ? '#1D4ED8' : t.border};cursor:pointer;` +
          (active ? 'box-shadow:0 0 0 2px rgba(29,78,216,0.22);' : '');
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          block.bgColor = t.id;
          renderBlocks(blocks);
          scheduleAutoSave();
        });
        tintBar.appendChild(dot);
      });

      // Universal size & alignment controls for every block (placed inside Gear popover)
      const blkSizeSel = document.createElement('select');
      blkSizeSel.title = 'Textgröße';
      blkSizeSel.style.cssText = 'height:24px;padding:0 4px;font-size:0.72rem;border:1px solid #DCE3EC;border-radius:5px;background:#FFFFFF;color:#334155;';
      blkSizeSel.innerHTML = '<option value="">Größe: Normal</option><option value="sm">Klein</option><option value="lg">Groß</option>';
      blkSizeSel.value = block.size || '';
      blkSizeSel.addEventListener('change', (e) => { block.size = e.target.value; scheduleAutoSave(); });

      const blkAlignSel = document.createElement('select');
      blkAlignSel.title = 'Ausrichtung';
      blkAlignSel.style.cssText = 'height:24px;padding:0 4px;font-size:0.72rem;border:1px solid #DCE3EC;border-radius:5px;background:#FFFFFF;color:#334155;';
      blkAlignSel.innerHTML = '<option value="left">Links</option><option value="center">Zentriert</option>';
      blkAlignSel.value = block.align || 'left';
      blkAlignSel.addEventListener('change', (e) => { block.align = e.target.value; scheduleAutoSave(); });

      const gateBtn = document.createElement('button');
      gateBtn.type = 'button';
      gateBtn.className = 'block-ctrl-btn';
      gateBtn.title = 'Nachfolgende Blöcke erst freischalten, wenn dieser Block gelöst/bestätigt wurde';
      gateBtn.textContent = block.gateNext ? '🔒 Sperrt' : '🔓';
      if (block.gateNext) {
        gateBtn.style.cssText = 'background:#FFFBEB;border-color:#FCD34D;color:#B45309;font-weight:700;padding:0 6px;width:auto;';
      }
      gateBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        block.gateNext = !block.gateNext;
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'block-ctrl-btn';
      upBtn.textContent = '↑';
      upBtn.disabled = index === 0;
      upBtn.addEventListener('click', () => {
        [blocks[index - 1], blocks[index]] = [blocks[index], blocks[index - 1]];
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'block-ctrl-btn';
      downBtn.textContent = '↓';
      downBtn.disabled = index === blocks.length - 1;
      downBtn.addEventListener('click', () => {
        [blocks[index + 1], blocks[index]] = [blocks[index], blocks[index + 1]];
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'block-ctrl-btn';
      dupBtn.textContent = 'Duplizieren';
      dupBtn.addEventListener('click', () => {
        const clone = JSON.parse(JSON.stringify(block));
        blocks.splice(index + 1, 0, clone);
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'block-ctrl-btn';
      delBtn.textContent = 'Entfernen';
      delBtn.addEventListener('click', () => {
        blocks.splice(index, 1);
        renderBlocks(blocks);
        scheduleAutoSave();
      });

      const symBtn = document.createElement('button');
      symBtn.type = 'button';
      symBtn.className = 'block-ctrl-btn';
      symBtn.textContent = 'Ω';
      symBtn.title = 'Zeichentabelle öffnen';
      symBtn.addEventListener('mousedown', (e) => e.preventDefault());
      symBtn.addEventListener('click', () => {
        if (dom.symbolBar) {
          dom.symbolBar.hidden = !dom.symbolBar.hidden;
        }
      });

      // Compact Gear Settings Popover (keeps block toolbar ultra-clean like WordPress Gutenberg)
      const gearWrap = document.createElement('div');
      gearWrap.className = 'wp-gear-wrap';

      const gearBtn = document.createElement('button');
      gearBtn.type = 'button';
      gearBtn.className = 'block-ctrl-btn';
      gearBtn.textContent = '⚙';
      gearBtn.title = 'Block-Einstellungen (Farbe, Größe, Sperren, Duplizieren)';

      const gearPop = document.createElement('div');
      gearPop.className = 'wp-gear-popover';
      gearPop.hidden = true;

      const rowBg = document.createElement('div');
      rowBg.className = 'wp-gear-row';
      rowBg.append(document.createTextNode('Hintergrund'), tintBar);

      const rowSize = document.createElement('div');
      rowSize.className = 'wp-gear-row';
      rowSize.append(document.createTextNode('Textgröße'), blkSizeSel);

      const rowAlign = document.createElement('div');
      rowAlign.className = 'wp-gear-row';
      rowAlign.append(document.createTextNode('Ausrichtung'), blkAlignSel);

      const rowGate = document.createElement('div');
      rowGate.className = 'wp-gear-row';
      rowGate.append(document.createTextNode('Nächsten Block sperren'), gateBtn);

      const rowActs = document.createElement('div');
      rowActs.className = 'wp-gear-actions';
      rowActs.append(symBtn, dupBtn);

      gearPop.append(rowBg, rowSize, rowAlign, rowGate, rowActs);
      gearWrap.append(gearBtn, gearPop);

      gearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = gearPop.hidden;
        dom.blocksContainer.querySelectorAll('.wp-gear-popover').forEach((p) => (p.hidden = true));
        gearPop.hidden = !willOpen;
      });
      gearPop.addEventListener('click', (e) => e.stopPropagation());

      delBtn.textContent = '×';
      delBtn.title = 'Block entfernen';

      if (block.gateNext) {
        const lockPill = document.createElement('span');
        lockPill.className = 'sec-pill is-warn';
        lockPill.style.fontSize = '0.68rem';
        lockPill.textContent = '🔒 Sperrt';
        controls.appendChild(lockPill);
      }

      controls.append(upBtn, downBtn, gearWrap, delBtn);
      header.appendChild(controls);
      card.appendChild(header);

      // Block-specific fields (WordPress seamless style + typography controls)
      if (block.type === 'heading') {
        const styleRow = document.createElement('div');
        styleRow.className = 'wp-doc-meta';
        styleRow.style.marginBottom = '0.5rem';

        const lvlSel = document.createElement('select');
        lvlSel.innerHTML =
          '<option value="h1">H1 (Titel)</option><option value="h2">H2 (Groß)</option><option value="h3">H3 (Mittel)</option><option value="h4">H4 (Klein)</option><option value="h5">H5 (Abschnitt)</option><option value="h6">H6 (Mini)</option>';
        lvlSel.value = block.level || 'h2';
        lvlSel.addEventListener('change', (e) => { block.level = e.target.value; scheduleAutoSave(); });

        const fontSel = document.createElement('select');
        fontSel.innerHTML = '<option value="">Schrift: Standard</option><option value="sans">Sans-Serif</option><option value="serif">Serif (Lehrbuch)</option><option value="mono">Monospace</option>';
        fontSel.value = block.font || '';
        fontSel.addEventListener('change', (e) => { block.font = e.target.value; scheduleAutoSave(); });

        const alignSel = document.createElement('select');
        alignSel.innerHTML = '<option value="left">Links</option><option value="center">Zentriert</option>';
        alignSel.value = block.align || 'left';
        alignSel.addEventListener('change', (e) => { block.align = e.target.value; scheduleAutoSave(); });

        styleRow.append(lvlSel, fontSel, alignSel);
        card.appendChild(styleRow);

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'wp-inline-heading';
        inp.value = block.text || '';
        inp.placeholder = 'Überschrift schreiben …';
        inp.addEventListener('input', (e) => {
          block.text = e.target.value;
          scheduleAutoSave();
        });
        card.appendChild(inp);
      } else if (block.type === 'paragraph') {
        const styleRow = document.createElement('div');
        styleRow.className = 'wp-doc-meta';
        styleRow.style.marginBottom = '0.45rem';
        styleRow.style.flexWrap = 'wrap';

        const richEl = document.createElement('div');
        richEl.className = 'wp-inline-paragraph wp-richtext';
        richEl.contentEditable = 'true';
        richEl.style.minHeight = '64px';
        richEl.style.outline = 'none';
        if (block.html) {
          richEl.innerHTML = block.html;
        } else {
          richEl.innerHTML = markdownLightToHtml(block.text || '');
        }

        const makeFmtBtn = (label, cmd, title, styleCss) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'block-ctrl-btn';
          b.textContent = label;
          b.title = title;
          if (styleCss) b.style.cssText = styleCss;
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', () => {
            richEl.focus();
            document.execCommand(cmd, false, null);
            block.html = richEl.innerHTML;
            block.text = richEl.textContent || '';
            scheduleAutoSave();
          });
          return b;
        };

        const fontSel = document.createElement('select');
        const fontChoices = [
          { label: 'Schrift (Auswahl)', val: '' },
          { label: 'Georgia (Lehrbuch)', val: 'Georgia' },
          { label: 'Sans-Serif', val: 'Segoe UI' },
          { label: 'Palatino (Buch)', val: 'Palatino Linotype' },
          { label: 'Trebuchet', val: 'Trebuchet MS' },
          { label: 'Monospace', val: 'Consolas' }
        ];
        fontChoices.forEach((fc) => {
          const opt = document.createElement('option');
          opt.value = fc.val;
          opt.textContent = fc.label;
          if (fc.val) opt.style.fontFamily = fc.val;
          fontSel.appendChild(opt);
        });
        fontSel.addEventListener('change', (e) => {
          if (!e.target.value) return;
          richEl.focus();
          document.execCommand('fontName', false, e.target.value);
          block.html = richEl.innerHTML;
          block.text = richEl.textContent || '';
          e.target.value = '';
          scheduleAutoSave();
        });

        const sizeSel = document.createElement('select');
        sizeSel.innerHTML = '<option value="">Größe: Normal</option><option value="sm">Klein</option><option value="lg">Groß</option>';
        sizeSel.value = block.size || '';
        sizeSel.addEventListener('change', (e) => { block.size = e.target.value; scheduleAutoSave(); });

        const alignSel = document.createElement('select');
        alignSel.innerHTML = '<option value="left">Links</option><option value="center">Zentriert</option>';
        alignSel.value = block.align || 'left';
        alignSel.addEventListener('change', (e) => { block.align = e.target.value; scheduleAutoSave(); });

        styleRow.append(
          makeFmtBtn('B', 'bold', 'Fett', 'font-weight:700;'),
          makeFmtBtn('I', 'italic', 'Kursiv', 'font-style:italic;'),
          makeFmtBtn('U', 'underline', 'Unterstrichen', 'text-decoration:underline;'),
          makeFmtBtn('S', 'strikeThrough', 'Durchgestrichen', 'text-decoration:line-through;'),
          fontSel,
          sizeSel,
          alignSel
        );
        card.appendChild(styleRow);

        richEl.addEventListener('input', () => {
          block.html = richEl.innerHTML;
          block.text = richEl.textContent || '';
          scheduleAutoSave();
        });
        card.appendChild(richEl);
      } else if (block.type === 'callout') {
        card.appendChild(createRichTextField('Merksatz / Hinweis', block, 'html', 'text'));
      } else if (block.type === 'objectives') {
        card.appendChild(
          createInputField(
            'Überschrift',
            block.title || 'Das lernst du in diesem Kapitel',
            (v) => (block.title = v)
          )
        );
        card.appendChild(
          createTextareaField(
            'Lernziele (eine Zeile pro Ziel)',
            block.itemsText || '',
            (v) => (block.itemsText = v)
          )
        );
      } else if (block.type === 'cheatsheet') {
        card.appendChild(createInputField('Überschrift', block.title || 'Das Wichtigste auf einen Blick', (v) => (block.title = v)));
        const cols = document.createElement('div');
        cols.className = 'pair-editor-row';
        cols.style.gridTemplateColumns = '1fr 1fr';
        cols.append(
          createTextareaField('Kernaussagen (eine Zeile pro Punkt)', block.points || '', (v) => (block.points = v)),
          createTextareaField('Wichtigste Formeln / Begriffe (unterstützt $...$ LaTeX)', block.formulas || '', (v) => (block.formulas = v))
        );
        card.appendChild(cols);
      } else if (block.type === 'calc_quiz') {
        card.appendChild(createInputField('Titel der Aufgabe', block.title || '', (v) => (block.title = v), 'z. B. Geschwindigkeit berechnen'));
        card.appendChild(createTextareaField('Aufgabenstellung (unterstützt $...$ LaTeX)', block.question || '', (v) => (block.question = v)));
        const ansRow = document.createElement('div');
        ansRow.className = 'pair-editor-row';
        ansRow.style.gridTemplateColumns = '1fr 1fr';
        ansRow.append(
          createInputField('Erwartetes Zahlen-Ergebnis (z. B. 12,5)', String(block.answer ?? ''), (v) => (block.answer = v)),
          createInputField('Einheit (optional, z. B. m/s)', block.unit || '', (v) => (block.unit = v))
        );
        card.appendChild(ansRow);
        card.appendChild(createInputField('Tipp 1 (optional)', block.tip1 || '', (v) => (block.tip1 = v), 'z. B. Nutze die Formel v = s / t'));
        card.appendChild(createInputField('Tipp 2 (optional)', block.tip2 || '', (v) => (block.tip2 = v), 'z. B. Achte auf Meter und Sekunden'));
        card.appendChild(createTextareaField('Muster-Rechenweg (optional)', block.solution || '', (v) => (block.solution = v)));
      } else if (block.type === 'text_analysis') {
        card.appendChild(createInputField('Titel der Aufgabe', block.title || '', (v) => (block.title = v), 'z. B. Wortarten bestimmen'));

        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.65rem';
        [
          {
            label: 'Wortarten (6)',
            cats: 'Nomen, Verb, Adjektiv, Artikel, Präposition, Pronomen',
            text: '[Der](Artikel) [alte](Adjektiv) [Hund](Nomen) [bellt](Verb) [im](Präposition) [großen](Adjektiv) [Garten](Nomen).'
          },
          {
            label: 'Satzglieder',
            cats: 'Subjekt, Prädikat, Objekt',
            text: '[Die Schülerin](Subjekt) [liest](Prädikat) [ein spannendes Buch](Objekt).'
          },
          {
            label: 'Stilmittel',
            cats: 'Metapher, Vergleich, Personifikation',
            text: '[Die Sonne lacht](Personifikation) über dem [Meer aus Gold](Metapher), hell [wie ein Diamant](Vergleich).'
          }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = `Vorlage: ${p.label}`;
          btn.addEventListener('click', () => {
            block.categories = p.cats;
            block.text = p.text;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        card.appendChild(createInputField('Kategorien (mit Komma trennen, bis zu 8)', block.categories || 'Nomen, Verb, Adjektiv', (v) => (block.categories = v)));
        card.appendChild(
          createTextareaField(
            'Text mit Markierungen im Format [Wort oder Wortgruppe](Kategorie)',
            block.text || '',
            (v) => (block.text = v)
          )
        );

        const lnLabel = document.createElement('label');
        lnLabel.className = 'h5p-toggle-label';
        const lnChk = document.createElement('input');
        lnChk.type = 'checkbox';
        lnChk.checked = Boolean(block.lineNumbers);
        lnChk.addEventListener('change', (e) => {
          block.lineNumbers = e.target.checked;
          scheduleAutoSave();
        });
        lnLabel.append(lnChk, document.createTextNode('Zeilennummern anzeigen (z. B. für Gedichte)'));
        card.appendChild(lnLabel);
      } else if (block.type === 'ortho_quiz') {
        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Kommasetzung üben'));

        const modeWrap = document.createElement('div');
        modeWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Übungs-Modus';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="casing">Groß- & Kleinschreibung (Wörter anklicken zum Großschreiben)</option>' +
          '<option value="punctuation">Komma- & Punktsetzung (Satzzeichen zwischen Wörtern setzen)</option>';
        sel.value = block.orthoMode || 'casing';
        sel.addEventListener('change', (e) => {
          block.orthoMode = e.target.value;
          scheduleAutoSave();
        });
        modeWrap.append(lbl, sel);
        card.appendChild(modeWrap);

        card.appendChild(
          createTextareaField(
            'Korrekter Lösungssatz (einfach ganz normal richtig schreiben)',
            block.sentence || 'Ich weiß, dass der alte Hund schnell durch den großen Garten läuft.',
            (v) => (block.sentence = v)
          )
        );
      } else if (block.type === 'wortfeld') {
        card.appendChild(createInputField('Titel / Aufgabe', block.title || '', (v) => (block.title = v), 'z. B. Wortfeld „gehen“ erkennen'));

        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.65rem';
        [
          {
            label: 'gehen',
            base: 'gehen',
            good: 'schleichen, schlendern, rennen, marschieren, stolpern, hüpfen',
            bad: 'flüstern, sitzen, schlafen'
          },
          {
            label: 'sagen',
            base: 'sagen',
            good: 'flüstern, brüllen, murmeln, erklären, behaupten, rufen',
            bad: 'rennen, blicken, schreiben'
          },
          {
            label: 'sehen',
            base: 'sehen',
            good: 'blicken, starren, beobachten, spähen, entdecken, mustern',
            bad: 'hören, laufen, fragen'
          }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = `Vorlage: ${p.label}`;
          btn.addEventListener('click', () => {
            block.baseWord = p.base;
            block.goodWords = p.good;
            block.badWords = p.bad;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        card.appendChild(createInputField('Basiswort / Wortfeld', block.baseWord || 'gehen', (v) => (block.baseWord = v)));
        card.appendChild(
          createTextareaField(
            'Passende Wörter (mit Komma trennen)',
            block.goodWords || 'schleichen, schlendern, rennen, marschieren, stolpern',
            (v) => (block.goodWords = v)
          )
        );
        card.appendChild(
          createTextareaField(
            'Störwörter / Ausreißer, die NICHT dazugehören (mit Komma trennen)',
            block.badWords || 'flüstern, sitzen, schlafen',
            (v) => (block.badWords = v)
          )
        );
      } else if (block.type === 'feldermodell') {
        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Satz im Feldermodell einordnen'));

        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.65rem';
        [
          {
            label: 'Hauptsatz',
            vf: 'Heute',
            lsk: 'hat',
            mf: 'der alte Hund den ganzen Tag',
            rsk: 'geschlafen',
            nf: 'wie ein Stein'
          },
          {
            label: 'Nebensatz',
            vf: '',
            lsk: 'weil',
            mf: 'wir fleißig für die Arbeit',
            rsk: 'gelernt haben',
            nf: ''
          }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = `Vorlage: ${p.label}`;
          btn.addEventListener('click', () => {
            block.vf = p.vf;
            block.lsk = p.lsk;
            block.mf = p.mf;
            block.rsk = p.rsk;
            block.nf = p.nf;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        card.appendChild(createInputField('1. Vorfeld (VF) — optional leer lassen', block.vf || '', (v) => (block.vf = v)));
        card.appendChild(createInputField('2. Linke Satzklammer (LSK)', block.lsk || '', (v) => (block.lsk = v)));
        card.appendChild(createInputField('3. Mittelfeld (MF)', block.mf || '', (v) => (block.mf = v)));
        card.appendChild(createInputField('4. Rechte Satzklammer (RSK)', block.rsk || '', (v) => (block.rsk = v)));
        card.appendChild(createInputField('5. Nachfeld (NF) — optional leer lassen', block.nf || '', (v) => (block.nf = v)));
      } else if (block.type === 'sentence_transform') {
        card.appendChild(createInputField('Titel der Aufgabe', block.title || '', (v) => (block.title = v), 'z. B. Aktiv in Passiv umformen'));

        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.65rem';
        [
          {
            label: 'Aktiv → Passiv',
            prompt: 'Forme den Satz ins Passiv (Präsens) um: „Der Hund jagt die Katze.“',
            solutions: 'Die Katze wird vom Hund gejagt. / Die Katze wird von dem Hund gejagt.',
            tip: 'Das Akkusativobjekt („die Katze“) wird zum neuen Subjekt. Nutze „werden“ + Partizip II.'
          },
          {
            label: 'Indirekte Rede',
            prompt: 'Setze in die indirekte Rede (Konjunktiv I): Er sagt: „Ich habe heute keine Zeit.“',
            solutions: 'Er sagt, er habe heute keine Zeit. / Er sagt, dass er heute keine Zeit habe.',
            tip: 'Aus „ich“ wird „er“, aus „habe“ bleibt im Konjunktiv I „habe“.'
          },
          {
            label: 'Präteritum',
            prompt: 'Setze den Satz ins Präteritum: „Sie schreibt einen langen Brief.“',
            solutions: 'Sie schrieb einen langen Brief.',
            tip: '„schreiben“ ist ein starkes Verb (schreiben – schrieb – geschrieben).'
          }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = `Vorlage: ${p.label}`;
          btn.addEventListener('click', () => {
            block.prompt = p.prompt;
            block.solutions = p.solutions;
            block.tip = p.tip;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        card.appendChild(createTextareaField('Aufgabenstellung / Ausgangssatz', block.prompt || '', (v) => (block.prompt = v)));
        card.appendChild(
          createTextareaField(
            'Korrekte Lösungssätze (mehrere gültige Varianten mit / trennen — Groß-/Kleinschreibung & Satzzeichen werden streng geprüft)',
            block.solutions || '',
            (v) => (block.solutions = v)
          )
        );
        card.appendChild(createInputField('Optionaler Tipp', block.tip || '', (v) => (block.tip = v)));
      } else if (block.type === 'definition') {
        card.appendChild(createInputField('Begriff', block.term || '', (v) => (block.term = v), 'z. B. Steigung'));
        card.appendChild(createRichTextField('Definition', block, 'html', 'text'));
      } else if (block.type === 'example') {
        card.appendChild(createInputField('Beispiel-Titel', block.title || '', (v) => (block.title = v), 'z. B. Rechenbeispiel'));
        card.appendChild(createRichTextField('Beispiel-Inhalt (unterstützt $...$ LaTeX)', block, 'html', 'text'));
      } else if (block.type === 'quote') {
        card.appendChild(createRichTextField('Zitat', block, 'html', 'text'));
        card.appendChild(createInputField('Quelle / Autor', block.author || '', (v) => (block.author = v)));
      } else if (block.type === 'code') {
        card.appendChild(createInputField('Sprache', block.lang || '', (v) => (block.lang = v), 'z. B. Python, JavaScript, SQL'));
        card.appendChild(createTextareaField('Code', block.code || '', (v) => (block.code = v)));
      } else if (block.type === 'columns') {
        card.appendChild(createRichTextField('Linke Spalte', block, 'leftHtml', 'left'));
        card.appendChild(createRichTextField('Rechte Spalte', block, 'rightHtml', 'right'));
      } else if (block.type === 'video') {
        card.appendChild(createInputField('Video-URL (MP4/WebM)', block.src || '', (v) => (block.src = v), 'assets/video.mp4'));
        card.appendChild(createInputField('Bildunterschrift', block.caption || '', (v) => (block.caption = v)));
      } else if (block.type === 'divider') {
        const note = document.createElement('p');
        note.className = 'admin-storage-note';
        note.textContent = 'Fügt eine feine horizontale Trennlinie ein.';
        card.appendChild(note);
      } else if (block.type === 'list') {
        const styleWrap = document.createElement('div');
        styleWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Listentyp';
        const sel = document.createElement('select');
        sel.innerHTML = '<option value="ul">Aufzählung (Punkte)</option><option value="ol">Nummeriert (1, 2, 3)</option>';
        sel.value = block.style || 'ul';
        sel.addEventListener('change', (e) => (block.style = e.target.value));
        styleWrap.append(lbl, sel);
        card.appendChild(styleWrap);

        card.appendChild(
          createTextareaField('Einträge (eine Zeile pro Listenpunkt)', block.itemsText || '', (v) => (block.itemsText = v))
        );
      } else if (block.type === 'image') {
        const uploadWrap = document.createElement('div');
        uploadWrap.className = 'form-field';
        const uploadLbl = document.createElement('label');
        uploadLbl.textContent = 'Bild vom PC hochladen (oder unten URL einfügen)';
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = 'image/*';
        fileInp.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            block.src = String(reader.result || '');
            renderBlocks(blocks);
          };
          reader.readAsDataURL(file);
        });
        uploadWrap.append(uploadLbl, fileInp);
        card.appendChild(uploadWrap);

        card.appendChild(createInputField('Bild-URL', block.src || '', (v) => (block.src = v), 'https://… oder assets/…'));
        card.appendChild(createInputField('Bildunterschrift', block.caption || '', (v) => (block.caption = v)));

        if (block.src) {
          const img = document.createElement('img');
          img.src = block.src;
          img.alt = block.caption || 'Vorschau';
          img.className = 'editor-image-preview';
          card.appendChild(img);
        }
      } else if (block.type === 'chart') {
        const typeWrap = document.createElement('div');
        typeWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Diagrammtyp';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="bar">Balkendiagramm</option><option value="line">Liniendiagramm</option><option value="doughnut">Ringdiagramm</option><option value="pie">Kreisdiagramm</option>';
        sel.value = block.chartType || 'bar';
        sel.addEventListener('change', (e) => (block.chartType = e.target.value));
        typeWrap.append(lbl, sel);
        card.appendChild(typeWrap);

        card.appendChild(createInputField('Diagramm-Titel', block.title || '', (v) => (block.title = v), 'z. B. Temperaturverlauf'));
        card.appendChild(
          createTextareaField(
            'Datenwerte (Format pro Zeile: Bezeichnung: Zahl)',
            block.dataText || 'x = 0: 2\nx = 1: 5\nx = 2: 8\nx = 3: 11',
            (v) => (block.dataText = v)
          )
        );
      } else if (block.type === 'plotter') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Lineare Funktion erkunden'));
        const modeWrap = document.createElement('div');
        modeWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Funktionstyp (mit Live-Schiebereglern)';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="linear">Linear: f(x) = m · x + b</option><option value="quadratic">Quadratisch: f(x) = a · x² + c</option>';
        sel.value = block.mode || 'linear';
        sel.addEventListener('change', (e) => {
          block.mode = e.target.value;
          scheduleAutoSave();
        });
        modeWrap.append(lbl, sel);
        card.appendChild(modeWrap);
      } else if (block.type === 'graph_quiz') {
        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Gerade einstellen'));

        const modeWrap = document.createElement('div');
        modeWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Aufgaben-Modus';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="match_graph">Modus 1: Graph passend zur Formel einstellen</option><option value="read_formula">Modus 2: Formel aus dem Graphen ablesen</option>';
        sel.value = block.quizMode || 'match_graph';
        sel.addEventListener('change', (e) => {
          block.quizMode = e.target.value;
          scheduleAutoSave();
        });
        modeWrap.append(lbl, sel);
        card.appendChild(modeWrap);

        const fnLabels = {
          linear: ['Steigung m', 'y-Achsenabschnitt b'],
          quadratic: ['Streckung a', 'Scheitel-Verschiebung b'],
          cubic: ['Streckung a', 'Sattelpunkt-Verschiebung b'],
          sine: ['Amplitude a', 'Mittellinie b'],
          exp: ['Startfaktor a', 'Asymptote b']
        };
        const curFn = block.fnType || 'linear';
        const [p1Lbl, p2Lbl] = fnLabels[curFn] || fnLabels.linear;

        const fnWrap = document.createElement('div');
        fnWrap.className = 'form-field';
        const fnLbl = document.createElement('label');
        fnLbl.textContent = 'Funktionstyp';
        const fnSel = document.createElement('select');
        fnSel.innerHTML =
          '<option value="linear">Linear: f(x) = m · x + b</option>' +
          '<option value="quadratic">Quadratisch (Parabel): f(x) = a · x² + b</option>' +
          '<option value="cubic">Kubisch: f(x) = a · x³ + b</option>' +
          '<option value="sine">Sinus: f(x) = a · sin(x) + b</option>' +
          '<option value="exp">Exponential: f(x) = a · 2ˣ + b</option>';
        fnSel.value = curFn;
        fnSel.addEventListener('change', (e) => {
          block.fnType = e.target.value;
          renderBlocks(blocks);
          scheduleAutoSave();
        });
        fnWrap.append(fnLbl, fnSel);
        card.appendChild(fnWrap);

        const paramRow = document.createElement('div');
        paramRow.className = 'pair-editor-row';
        paramRow.style.gridTemplateColumns = '1fr 1fr';
        paramRow.append(
          createInputField(p1Lbl, String(block.targetM ?? 2), (v) => (block.targetM = Number(v.replace(',', '.')) || 0)),
          createInputField(p2Lbl, String(block.targetB ?? -1), (v) => (block.targetB = Number(v.replace(',', '.')) || 0))
        );
        card.appendChild(paramRow);
      } else if (block.type === 'image_labels') {
        if (!Array.isArray(block.pins)) block.pins = [];
        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Aufbau der Zelle beschriften'));

        const modeWrap = document.createElement('div');
        modeWrap.className = 'form-field';
        const mLbl = document.createElement('label');
        mLbl.textContent = 'Modus';
        const mSel = document.createElement('select');
        mSel.innerHTML =
          '<option value="quiz">Quiz: Lernende müssen die Punkte beschriften (mit Prüfung & Punkten)</option><option value="info">Info: Interaktive Hotspots zum Anklicken</option>';
        mSel.value = block.labelMode || 'quiz';
        mSel.addEventListener('change', (e) => {
          block.labelMode = e.target.value;
          scheduleAutoSave();
        });
        modeWrap.append(mLbl, mSel);
        card.appendChild(modeWrap);

        const uploadWrap = document.createElement('div');
        uploadWrap.className = 'form-field';
        const uLbl = document.createElement('label');
        uLbl.textContent = 'Bild vom PC hochladen (danach direkt ins Bild klicken, um Punkte zu setzen)';
        const fInp = document.createElement('input');
        fInp.type = 'file';
        fInp.accept = 'image/*';
        fInp.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            block.src = String(reader.result || '');
            renderBlocks(blocks);
            scheduleAutoSave();
          };
          reader.readAsDataURL(file);
        });
        uploadWrap.append(uLbl, fInp);
        card.appendChild(uploadWrap);

        if (block.src) {
          const stage = document.createElement('div');
          stage.className = 'img-label-stage';
          stage.style.cursor = 'crosshair';

          const img = document.createElement('img');
          img.src = block.src;
          img.alt = 'Klicken zum Punkt setzen';
          img.draggable = false;
          stage.appendChild(img);

          const pinEls = [];

          block.pins.forEach((pin, idx) => {
            const dot = document.createElement('span');
            dot.className = 'img-pin';
            dot.style.left = `${pin.x}%`;
            dot.style.top = `${pin.y}%`;
            dot.style.cursor = 'grab';
            dot.style.touchAction = 'none';
            dot.draggable = false;
            dot.title = 'Ziehen zum genauen Verschieben';
            dot.textContent = String(idx + 1);

            dot.addEventListener('pointerdown', (e) => {
              e.preventDefault();
              e.stopPropagation();
              card.draggable = false;
              dot.style.cursor = 'grabbing';
              pinEls.forEach((p) => p.classList.remove('is-active'));
              dot.classList.add('is-active');

              const onMove = (ev) => {
                const rect = img.getBoundingClientRect();
                const nx = Math.max(0, Math.min(100, Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10));
                const ny = Math.max(0, Math.min(100, Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10));
                pin.x = nx;
                pin.y = ny;
                dot.style.left = `${nx}%`;
                dot.style.top = `${ny}%`;
              };

              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                dot.style.cursor = 'grab';
                scheduleAutoSave();
              };

              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
              window.addEventListener('pointercancel', onUp);
            });

            dot.addEventListener('click', (e) => e.stopPropagation());
            pinEls.push(dot);
            stage.appendChild(dot);
          });

          stage.addEventListener('click', (e) => {
            if (e.target.classList.contains('img-pin')) return;
            const rect = img.getBoundingClientRect();
            const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
            const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
            if (x < 0 || x > 100 || y < 0 || y > 100) return;
            block.pins.push({ x, y, label: '', info: '' });
            renderBlocks(blocks);
            scheduleAutoSave();
          });

          card.appendChild(stage);

          block.pins.forEach((pin, idx) => {
            const row = document.createElement('div');
            row.className = 'pair-editor-row';

            const highlightPin = () => {
              pinEls.forEach((p, i) => p.classList.toggle('is-active', i === idx));
            };

            const lblInp = document.createElement('input');
            lblInp.type = 'text';
            lblInp.value = pin.label || '';
            lblInp.placeholder = `Punkt ${idx + 1}: Begriff (Synonyme mit / trennen)`;
            lblInp.addEventListener('focus', highlightPin);
            lblInp.addEventListener('input', (e) => {
              pin.label = e.target.value;
              scheduleAutoSave();
            });

            const infoInp = document.createElement('input');
            infoInp.type = 'text';
            infoInp.value = pin.info || '';
            infoInp.placeholder = 'Optionale Erklärung (für Info-Modus)';
            infoInp.addEventListener('focus', highlightPin);
            infoInp.addEventListener('input', (e) => {
              pin.info = e.target.value;
              scheduleAutoSave();
            });

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'block-ctrl-btn';
            del.textContent = '×';
            del.addEventListener('click', () => {
              block.pins.splice(idx, 1);
              renderBlocks(blocks);
              scheduleAutoSave();
            });

            row.append(lblInp, infoInp, del);
            card.appendChild(row);
          });
        }
      } else if (block.type === 'chem_balance') {
        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Knallgasreaktion ausgleichen'));

        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.65rem';
        [
          { label: 'Knallgas', left: '2 H2 + 1 O2', right: '2 H2O' },
          { label: 'Fotosynthese', left: '6 CO2 + 6 H2O', right: '1 C6H12O6 + 6 O2' },
          { label: 'Eisenoxid', left: '4 Fe + 3 O2', right: '2 Fe2O3' }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = `Vorlage: ${p.label}`;
          btn.addEventListener('click', () => {
            block.left = p.left;
            block.right = p.right;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        const eqRow = document.createElement('div');
        eqRow.className = 'pair-editor-row';
        eqRow.style.gridTemplateColumns = '1fr 1fr';
        eqRow.append(
          createInputField('Edukte (links, inkl. Lösung z. B. 2 H2 + 1 O2)', block.left || '', (v) => (block.left = v)),
          createInputField('Produkte (rechts, inkl. Lösung z. B. 2 H2O)', block.right || '', (v) => (block.right = v))
        );
        card.appendChild(eqRow);
      } else if (block.type === 'value_table_quiz') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Wertetabelle ausfüllen'));
        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.append(
          createInputField('Funktion (z. B. 2*x + 1 oder x^2 - 2)', block.expr || '2*x + 1', (v) => (block.expr = v)),
          createInputField('x-Werte (mit Komma trennen)', block.xValues || '-2, -1, 0, 1, 2', (v) => (block.xValues = v))
        );
        card.appendChild(row);
      } else if (block.type === 'equation_steps') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Lineare Gleichung lösen'));
        card.appendChild(createInputField('Ausgangsgleichung', block.startEq || '3x + 5 = 20', (v) => (block.startEq = v)));
        card.appendChild(
          createTextareaField(
            'Erwartete Umformungsschritte (eine Zeile pro Schritt, z. B. 3x = 15)',
            block.steps || '3x = 15\nx = 5',
            (v) => (block.steps = v)
          )
        );
      } else if (block.type === 'fraction_quiz') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Bruchrechnen üben'));

        const opWrap = document.createElement('div');
        opWrap.className = 'form-field';
        const opLbl = document.createElement('label');
        opLbl.textContent = 'Bruch-Aufgabentyp';
        const opSel = document.createElement('select');
        opSel.innerHTML =
          '<option value="reduce">Vollständig kürzen</option>' +
          '<option value="expand">Erweitern (mit Faktor k)</option>' +
          '<option value="add">Brüche addieren (+)</option>' +
          '<option value="sub">Brüche subtrahieren (−)</option>' +
          '<option value="mul">Brüche multiplizieren (·)</option>' +
          '<option value="div">Brüche dividieren (:)</option>' +
          '<option value="double">Doppelbruch auflösen</option>' +
          '<option value="mixed">Gemischte Zahl → Unechter Bruch</option>' +
          '<option value="decimal">Bruch → Dezimalzahl</option>';
        opSel.value = block.fracMode || 'reduce';
        opSel.addEventListener('change', (e) => {
          block.fracMode = e.target.value;
          renderBlocks(blocks);
          scheduleAutoSave();
        });
        opWrap.append(opLbl, opSel);
        card.appendChild(opWrap);

        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.append(
          createInputField('1. Bruch: Zähler (oben)', String(block.num ?? 12), (v) => (block.num = Number(v) || 1)),
          createInputField('1. Bruch: Nenner (unten)', String(block.den ?? 18), (v) => (block.den = Number(v) || 2))
        );
        card.appendChild(row);

        if (opSel.value === 'expand') {
          card.appendChild(createInputField('Erweiterungsfaktor k', String(block.factor ?? 3), (v) => (block.factor = Number(v) || 2)));
        } else if (opSel.value === 'mixed') {
          card.appendChild(createInputField('Ganze Zahl (vor dem Bruch)', String(block.whole ?? 2), (v) => (block.whole = Number(v) || 1)));
        } else if (['add', 'sub', 'mul', 'div', 'double'].includes(opSel.value)) {
          const row2 = document.createElement('div');
          row2.className = 'pair-editor-row';
          row2.style.gridTemplateColumns = '1fr 1fr';
          row2.append(
            createInputField(
              opSel.value === 'double' ? 'Unterer Bruch: Zähler' : '2. Bruch: Zähler (oben)',
              String(block.num2 ?? 1),
              (v) => (block.num2 = Number(v) || 1)
            ),
            createInputField(
              opSel.value === 'double' ? 'Unterer Bruch: Nenner' : '2. Bruch: Nenner (unten)',
              String(block.den2 ?? 4),
              (v) => (block.den2 = Number(v) || 2)
            )
          );
          card.appendChild(row2);
        }
      } else if (block.type === 'prob_tree_quiz') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Pfadregeln am Baumdiagramm'));
        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.append(
          createInputField('Ereignis A (Name)', block.labelA || 'Rot', (v) => (block.labelA = v)),
          createInputField('Gegenereignis B (Name)', block.labelB || 'Blau', (v) => (block.labelB = v))
        );
        const row2 = document.createElement('div');
        row2.className = 'pair-editor-row';
        row2.style.gridTemplateColumns = '1fr 1fr';
        row2.append(
          createInputField('Wahrscheinlichkeit P(A) (z. B. 0.4)', String(block.p1 ?? 0.4), (v) => (block.p1 = Number(v.replace(',', '.')) || 0.5)),
          createInputField('2. Stufe P(A | A) (z. B. 0.4)', String(block.p2 ?? 0.4), (v) => (block.p2 = Number(v.replace(',', '.')) || 0.5))
        );
        card.append(row, row2);
      } else if (block.type === 'geometry') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Tangente & Steigung erkunden'));
        const fnWrap = document.createElement('div');
        fnWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = 'Kurve (Punkt ist live verschiebbar)';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="parabola">Parabel: f(x) = 0.5 · x²</option><option value="cubic">Kubisch: f(x) = 0.15 · x³ − x</option><option value="sine">Sinus: f(x) = 2 · sin(x)</option>';
        sel.value = block.fn || 'parabola';
        sel.addEventListener('change', (e) => { block.fn = e.target.value; scheduleAutoSave(); });
        fnWrap.append(lbl, sel);
        card.appendChild(fnWrap);
      } else if (block.type === 'mermaid') {
        card.appendChild(createInputField('Diagramm-Titel', block.title || '', (v) => (block.title = v), 'z. B. Entscheidungsbaum'));
        const presetRow = document.createElement('div');
        presetRow.className = 'wp-doc-meta';
        presetRow.style.marginBottom = '0.55rem';
        [
          {
            label: 'Vorlage: Prozess mit Farben',
            code: 'flowchart TD\n  A("1. Ausgangslage<br/>Situation erfassen"):::step\n  B{"Klärung nötig?"}:::decision\n  C("Maßnahme abstimmen"):::action\n  D(["✓ Ziel erreicht"]):::goal\n  A --> B\n  B -- "Ja" --> C --> D\n  B -- "Nein" --> D\n  classDef step fill:#EFF6FF,stroke:#1D4ED8,stroke-width:1.5px,color:#0F172A\n  classDef decision fill:#FFFBEB,stroke:#D97706,stroke-width:1.8px,color:#92400E\n  classDef action fill:#F0FDFA,stroke:#0D9488,stroke-width:1.5px,color:#0F766E\n  classDef goal fill:#ECFDF5,stroke:#16A34A,stroke-width:2px,color:#15803D'
          },
          { label: 'Vorlage: Links → Rechts', code: 'flowchart LR\n  A("Start") --> B{"Bedingung?"}\n  B -- "Ja" --> C("Ergebnis 1")\n  B -- "Nein" --> D("Ergebnis 2")' },
          { label: 'Vorlage: Baumdiagramm', code: 'flowchart TD\n  Start(("Urne")) -->|0.5| R("Rot")\n  Start -->|0.5| B("Blau")\n  R -->|0.5| RR("Rot-Rot")\n  R -->|0.5| RB("Rot-Blau")' }
        ].forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inserter-btn';
          btn.textContent = p.label;
          btn.addEventListener('click', () => {
            block.code = p.code;
            renderBlocks(blocks);
            scheduleAutoSave();
          });
          presetRow.appendChild(btn);
        });
        card.appendChild(presetRow);

        const codeWrap = createTextareaField('Mermaid-Code', block.code || '', (v) => (block.code = v));
        const taEl = codeWrap.querySelector('textarea');
        if (taEl) {
          taEl.style.cssText = 'min-height:175px;font-family:var(--font-mono);font-size:0.84rem;line-height:1.5;background:#F8FAFC;';
        }
        card.appendChild(codeWrap);

        // Direct inline live preview button & canvas
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'btn-secondary';
        prevBtn.style.cssText = 'margin-top:0.35rem;font-size:0.8rem;padding:0.35rem 0.75rem;';
        prevBtn.textContent = '👁 Live-Vorschau anzeigen';

        const prevBox = document.createElement('div');
        prevBox.hidden = true;
        prevBox.style.cssText = 'margin-top:0.65rem;padding:1rem;background:#FFFFFF;border:1px solid #DCE3EC;border-radius:10px;overflow-x:auto;';

        prevBtn.addEventListener('click', async () => {
          prevBox.hidden = false;
          prevBox.textContent = 'Diagramm wird gerendert …';
          try {
            if (!window.mermaid) {
              await new Promise((resolve, reject) => {
                const sc = document.createElement('script');
                sc.src = 'assets/libs/mermaid.min.js';
                sc.onload = resolve;
                sc.onerror = reject;
                document.head.appendChild(sc);
              });
            }
            window.mermaid.initialize({
              startOnLoad: false,
              theme: 'base',
              flowchart: { htmlLabels: false, padding: 16, nodeSpacing: 36, rankSpacing: 44, curve: 'basis', useMaxWidth: true },
              themeVariables: {
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                fontSize: '14px',
                primaryColor: '#EFF6FF',
                primaryTextColor: '#0F172A',
                primaryBorderColor: '#1D4ED8',
                lineColor: '#1D4ED8'
              }
            });
            const safeCode = String(block.code || '')
              .replace(/(\d+)\.\s+/g, '$1.\u00A0')
              .replace(/([\[({"`]|<br\s*\/?>|\n)\s*[-*]\s+/gi, '$1•\u00A0');
            const mId = `mmd-ed-${Math.random().toString(36).slice(2, 8)}`;
            const { svg } = await window.mermaid.render(mId, safeCode);
            prevBox.innerHTML = svg;
            const sEl = prevBox.querySelector('svg');
            if (sEl) {
              sEl.style.cssText = 'display:block;margin:0 auto;width:auto;max-width:100%;max-height:460px;height:auto;';
            }
            prevBtn.textContent = '↻ Vorschau aktualisieren';
          } catch (err) {
            prevBox.innerHTML = `<span style="color:#B91C1C;font-size:0.84rem;">Syntaxfehler im Mermaid-Code: ${err.message || err}</span>`;
          }
        });

        card.append(prevBtn, prevBox);
      } else if (block.type === 'three3d') {
        card.appendChild(createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. 3D-Körper drehen'));
        const shWrap = document.createElement('div');
        shWrap.className = 'form-field';
        const lbl = document.createElement('label');
        lbl.textContent = '3D-Körper auswählen';
        const sel = document.createElement('select');
        sel.innerHTML =
          '<option value="cube">Würfel (Hexaeder)</option><option value="cuboid">Quader</option><option value="pyramid">Pyramide (quadratisch)</option><option value="tetrahedron">Tetraeder</option><option value="octahedron">Oktaeder</option><option value="prism">Dreiecksprisma</option><option value="cylinder">Zylinder</option><option value="cone">Kegel</option><option value="sphere">Kugel</option>';
        sel.value = block.shape || 'cube';
        sel.addEventListener('change', (e) => { block.shape = e.target.value; scheduleAutoSave(); });
        shWrap.append(lbl, sel);
        card.appendChild(shWrap);
      } else if (block.type === 'audio') {
        card.appendChild(createInputField('Titel der Hörübungs-Datei', block.title || '', (v) => (block.title = v), 'z. B. Hörverstehen Dialog 1'));
        card.appendChild(createInputField('Audio-URL (MP3 / WAV / OGG)', block.src || '', (v) => (block.src = v), 'assets/audio/beispiel.mp3'));
        card.appendChild(createTextareaField('Optionales Transkript / Aufgabe', block.transcript || '', (v) => (block.transcript = v)));
      } else if (block.type === 'table') {
        const parseRows = (txt) => {
          const r = (txt || 'x | f(x)\n0 | 2\n1 | 5')
            .split('\n')
            .map((line) => line.split('|').map((c) => c.trim()))
            .filter((cells) => cells.length > 0);
          return r.length > 0 ? r : [['Spalte 1', 'Spalte 2'], ['', '']];
        };

        let gridRows = parseRows(block.tableText);
        const syncTableText = () => {
          block.tableText = gridRows.map((r) => r.join(' | ')).join('\n');
          scheduleAutoSave();
        };

        const tableEditorWrap = document.createElement('div');

        const renderTableGrid = () => {
          tableEditorWrap.innerHTML = '';

          const ctrlBar = document.createElement('div');
          ctrlBar.className = 'wp-doc-meta';
          ctrlBar.style.marginBottom = '0.6rem';

          const addRowBtn = document.createElement('button');
          addRowBtn.type = 'button';
          addRowBtn.className = 'inserter-btn';
          addRowBtn.textContent = '+ Zeile';
          addRowBtn.addEventListener('click', () => {
            const cols = gridRows[0] ? gridRows[0].length : 2;
            gridRows.push(Array(cols).fill(''));
            syncTableText();
            renderTableGrid();
          });

          const addColBtn = document.createElement('button');
          addColBtn.type = 'button';
          addColBtn.className = 'inserter-btn';
          addColBtn.textContent = '+ Spalte';
          addColBtn.addEventListener('click', () => {
            gridRows.forEach((r, idx) => r.push(idx === 0 ? `Spalte ${r.length + 1}` : ''));
            syncTableText();
            renderTableGrid();
          });

          const rmColBtn = document.createElement('button');
          rmColBtn.type = 'button';
          rmColBtn.className = 'block-ctrl-btn';
          rmColBtn.textContent = '− Spalte';
          rmColBtn.disabled = !gridRows[0] || gridRows[0].length <= 1;
          rmColBtn.addEventListener('click', () => {
            gridRows.forEach((r) => {
              if (r.length > 1) r.pop();
            });
            syncTableText();
            renderTableGrid();
          });

          ctrlBar.append(addRowBtn, addColBtn, rmColBtn);
          tableEditorWrap.appendChild(ctrlBar);

          const tbl = document.createElement('table');
          tbl.className = 'lesson-table';
          tbl.style.margin = '0';

          gridRows.forEach((row, rIdx) => {
            const tr = document.createElement('tr');
            row.forEach((val, cIdx) => {
              const cell = document.createElement(rIdx === 0 ? 'th' : 'td');
              cell.style.padding = '0.25rem';
              const inp = document.createElement('input');
              inp.type = 'text';
              inp.value = val;
              inp.placeholder = rIdx === 0 ? `Kopf ${cIdx + 1}` : 'Wert';
              inp.style.width = '100%';
              inp.style.padding = '0.35rem 0.5rem';
              inp.style.fontWeight = rIdx === 0 ? '600' : '400';
              inp.style.border = '1px solid var(--border-color)';
              inp.style.borderRadius = '4px';
              inp.addEventListener('input', (e) => {
                gridRows[rIdx][cIdx] = e.target.value;
                syncTableText();
              });
              cell.appendChild(inp);
              tr.appendChild(cell);
            });

            const actCell = document.createElement(rIdx === 0 ? 'th' : 'td');
            actCell.style.width = '36px';
            actCell.style.padding = '0.25rem';
            if (gridRows.length > 1) {
              const rmRow = document.createElement('button');
              rmRow.type = 'button';
              rmRow.className = 'block-ctrl-btn';
              rmRow.textContent = '×';
              rmRow.title = 'Zeile entfernen';
              rmRow.addEventListener('click', () => {
                gridRows.splice(rIdx, 1);
                syncTableText();
                renderTableGrid();
              });
              actCell.appendChild(rmRow);
            }
            tr.appendChild(actCell);
            tbl.appendChild(tr);
          });

          tableEditorWrap.appendChild(tbl);
        };

        renderTableGrid();
        card.appendChild(tableEditorWrap);
      } else if (block.type === 'formula') {
        const preview = document.createElement('div');
        preview.className = 'editor-live-preview';

        const updatePreview = (latexStr) => {
          if (window.katex && latexStr) {
            try {
              window.katex.render(latexStr, preview, { displayMode: true, throwOnError: false });
              return;
            } catch {
              // Fallback text
            }
          }
          preview.textContent = latexStr || 'LaTeX-Vorschau erscheint hier …';
        };

        card.appendChild(
          createInputField(
            'LaTeX-Ausdruck',
            block.latex || '',
            (v) => {
              block.latex = v;
              updatePreview(v);
            },
            'f(x) = m \\cdot x + b'
          )
        );
        card.appendChild(createInputField('Bildunterschrift', block.caption || '', (v) => (block.caption = v)));
        card.appendChild(preview);
        updatePreview(block.latex || '');
      } else if (window.KompendiumBlocks && window.KompendiumBlocks[block.type]) {
        window.KompendiumBlocks[block.type].renderEditor(card, block, {
          createInputField,
          createTextareaField,
          scheduleAutoSave,
          renderBlocks: () => renderBlocks(blocks)
        });
      } else if (block.type === 'h5p') {
        const modField = document.createElement('div');
        modField.className = 'form-field';
        const modLabel = document.createElement('label');
        modLabel.textContent = 'Aktiviertes H5P-Modul';
        modField.appendChild(modLabel);

        const enabledModules = H5P_CATALOG.filter((m) => state.cms.enabledH5PModules.includes(m.id));
        const H5P_ICONS = {
          'multiple-choice': '☑',
          'fill-in-the-blanks': '✎',
          'drag-the-words': '⇄',
          'true-false': '✓✗',
          flashcards: '❏',
          summary: '≡',
          accordion: '▾',
          timeline: '―○―',
          'drag-and-drop': '⊞',
          'interactive-video': '▶',
          'course-presentation': '▣',
          'mark-the-words': '🖍',
          'image-hotspots': '◎',
          'memory-game': '❖'
        };

        if (enabledModules.length === 0) {
          const emptyNote = document.createElement('div');
          emptyNote.style.cssText = 'padding:0.65rem 0.85rem;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;font-size:0.84rem;color:#666666;';
          emptyNote.textContent = 'Keine H5P-Module aktiviert (siehe Tab „H5P-Module“).';
          modField.appendChild(emptyNote);
        } else {
          if (!block.moduleId) block.moduleId = enabledModules[0].id;
          const activeMod = enabledModules.find((m) => m.id === block.moduleId) || enabledModules[0];

          const pickerBar = document.createElement('button');
          pickerBar.type = 'button';
          pickerBar.style.cssText =
            'width:100%;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding:0.6rem 0.85rem;background:#FAFAFA;border:1px solid #DCDCDC;border-radius:8px;cursor:pointer;text-align:left;transition:border-color 0.15s;';
          pickerBar.innerHTML =
            `<span style="display:inline-flex;align-items:center;gap:0.6rem;">` +
            `<span style="width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;background:#2D4A3E;color:#FFFFFF;border-radius:6px;font-size:0.85rem;font-weight:700;">${H5P_ICONS[activeMod.id] || 'H5P'}</span>` +
            `<span style="display:flex;flex-direction:column;line-height:1.25;">` +
            `<strong style="font-size:0.9rem;color:#1E1E1E;">${activeMod.name}</strong>` +
            `<span style="font-size:0.74rem;color:#666666;">${activeMod.category}</span>` +
            `</span></span>` +
            `<span style="font-size:0.78rem;font-weight:600;color:#2D4A3E;">Modul wechseln ▾</span>`;

          const gridWrap = document.createElement('div');
          gridWrap.hidden = true;
          gridWrap.style.cssText =
            'margin-top:0.55rem;padding:0.65rem;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:0.45rem;';

          enabledModules.forEach((m) => {
            const isSel = m.id === activeMod.id;
            const tile = document.createElement('button');
            tile.type = 'button';
            tile.style.cssText =
              `display:flex;align-items:center;gap:0.55rem;padding:0.5rem 0.65rem;border-radius:6px;cursor:pointer;text-align:left;transition:all 0.12s;` +
              (isSel
                ? 'background:#EFF5F2;border:1.5px solid #2D4A3E;color:#1E1E1E;'
                : 'background:#FAFAFA;border:1px solid #E5E5E5;color:#1E1E1E;');
            tile.innerHTML =
              `<span style="width:24px;height:24px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;font-size:0.78rem;font-weight:700;${isSel ? 'background:#2D4A3E;color:#FFFFFF;' : 'background:#FFFFFF;border:1px solid #E0E0E0;color:#2D4A3E;'}">${H5P_ICONS[m.id] || '•'}</span>` +
              `<span style="display:flex;flex-direction:column;min-width:0;line-height:1.2;">` +
              `<span style="font-size:0.8rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.name}</span>` +
              `<span style="font-size:0.7rem;color:#666666;">${m.category}</span>` +
              `</span>`;
            tile.addEventListener('click', () => {
              block.moduleId = m.id;
              block.data = getDefaultModuleData(block.moduleId);
              renderBlocks(blocks);
              scheduleAutoSave();
            });
            gridWrap.appendChild(tile);
          });

          pickerBar.addEventListener('click', () => {
            gridWrap.hidden = !gridWrap.hidden;
            pickerBar.style.borderColor = gridWrap.hidden ? '#DCDCDC' : '#2D4A3E';
          });

          modField.append(pickerBar, gridWrap);
        }

        card.appendChild(modField);

        card.appendChild(createInputField('Titel der Übung', block.title || '', (v) => (block.title = v), 'z. B. Schnelltest'));

        if (!block.data) {
          block.data = getDefaultModuleData(block.moduleId);
        }

        renderH5PModuleEditor(card, block, blocks);
      }

      dom.blocksContainer.appendChild(card);

      // Inline '+' inserter line between blocks (WordPress Gutenberg style)
      const inlineLine = document.createElement('div');
      inlineLine.className = 'wp-inline-inserter';
      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'wp-inline-plus-btn';
      plusBtn.textContent = '+';
      plusBtn.title = 'Block genau hier einfügen';
      plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pendingInsertIndex = index + 1;
        dom.inserterPopover.hidden = false;
        dom.inserterToggle.setAttribute('aria-expanded', 'true');
        dom.inserterSearch.value = '';
        dom.inserterSearch.dispatchEvent(new Event('input'));
        dom.inserterPopover.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        dom.inserterSearch.focus();
      });
      inlineLine.appendChild(plusBtn);
      dom.blocksContainer.appendChild(inlineLine);
    });
  }

  function getDefaultModuleData(moduleId) {
    if (moduleId === 'H5P.MultiChoice' || moduleId === 'H5P.SingleChoice') {
      return {
        question: '',
        options: [
          { text: '', correct: true },
          { text: '', correct: false }
        ]
      };
    }
    if (moduleId === 'H5P.Blanks' || moduleId === 'H5P.DragText' || moduleId === 'H5P.MarkTheWords') {
      return {
        text: 'Bei einer linearen Funktion f(x) = m·x + b ist m die *Steigung* und b der *y-Achsenabschnitt*.'
      };
    }
    if (moduleId === 'H5P.TrueFalse') {
      return { statement: '', answer: true };
    }
    if (moduleId === 'H5P.SortParagraphs') {
      return {
        stepsText: 'Zwei Punkte ablesen\nSteigung m berechnen\ny-Achsenabschnitt b bestimmen'
      };
    }
    if (moduleId === 'H5P.MemoryGame') {
      return {
        pairs: [
          { a: 'm', b: 'Steigung' },
          { a: 'b', b: 'y-Achsenabschnitt' }
        ]
      };
    }
    if (moduleId === 'H5P.DragQuestion') {
      return {
        items: [
          { label: 'm > 0', zone: 'Steigend' },
          { label: 'm < 0', zone: 'Fallend' },
          { label: 'm = 0', zone: 'Konstant' }
        ]
      };
    }
    if (moduleId === 'H5P.InteractiveVideo') {
      return {
        src: '',
        checkpoints: [
          { time: 5, question: 'Was wurde gerade erklärt?', correct: 'Die Steigung m' }
        ]
      };
    }
    if (moduleId === 'H5P.CoursePresentation') {
      return {
        slides: [
          {
            layout: 'title',
            theme: 'dark',
            title: 'Lineare Funktionen',
            content: 'Ein kompakter Überblick über Steigung, Achsenabschnitt und Graphen.',
            image: ''
          },
          {
            layout: 'standard',
            theme: 'light',
            title: 'Die Funktionsgleichung',
            content: 'Jede lineare Funktion hat die Form $f(x) = m \\cdot x + b$.\n- m bestimmt die Steigung\n- b ist der y-Achsenabschnitt',
            image: ''
          }
        ]
      };
    }
    if (moduleId === 'H5P.Summary') {
      return {
        prompt: 'Wähle die korrekte Kernaussage:',
        statements: [
          { text: 'Bei m = 0 verläuft der Graph parallel zur x-Achse.', correct: true },
          { text: 'Bei m = 0 steigt der Graph unendlich steil an.', correct: false }
        ]
      };
    }
    if (moduleId === 'H5P.Timeline') {
      return {
        events: [
          { date: 'Schritt 1', title: 'Ausgangsgleichung', desc: 'f(x) = m · x + b aufstellen.' }
        ]
      };
    }
    if (moduleId === 'H5P.Flashcards') {
      return { cards: [{ front: '', back: '' }] };
    }
    if (moduleId === 'H5P.Accordion') {
      return { items: [{ title: '', content: '' }] };
    }
    return {};
  }

  function renderH5PModuleEditor(card, block, allBlocks) {
    const id = block.moduleId;
    const data = block.data;

    if (id === 'H5P.MultiChoice' || id === 'H5P.SingleChoice') {
      card.appendChild(createInputField('Frage', data.question || '', (v) => (data.question = v), 'Welche Aussage ist richtig?'));

      const optWrap = document.createElement('div');
      optWrap.className = 'form-field';
      const optLabel = document.createElement('label');
      optLabel.textContent = 'Antwortoptionen (Häkchen = richtige Antwort)';
      optWrap.appendChild(optLabel);

      (data.options || []).forEach((opt, i) => {
        const itemWrap = document.createElement('div');
        itemWrap.style.marginBottom = '0.45rem';

        const row = document.createElement('div');
        row.className = 'mc-editor-row';
        row.style.marginBottom = '0';

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = Boolean(opt.correct);
        chk.title = 'Richtige Antwort';
        chk.addEventListener('change', (e) => {
          if (id === 'H5P.SingleChoice' && e.target.checked) {
            data.options.forEach((o, idx) => { o.correct = idx === i; });
            renderBlocks(allBlocks);
          } else {
            opt.correct = e.target.checked;
          }
          scheduleAutoSave();
        });

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = opt.text || '';
        inp.placeholder = `Antwort ${i + 1}`;
        inp.addEventListener('input', (e) => { opt.text = e.target.value; scheduleAutoSave(); });

        const hasFb = Boolean(opt.feedback && opt.feedback.trim());
        const fbToggle = document.createElement('button');
        fbToggle.type = 'button';
        fbToggle.className = 'block-ctrl-btn';
        fbToggle.title = 'Rückmeldung / Erklärung für diese Antwort bearbeiten';
        fbToggle.textContent = 'i';
        fbToggle.style.cssText = hasFb
          ? 'width:26px;height:26px;border-radius:999px;background:#1D4ED8;color:#FFFFFF;border-color:#1D4ED8;font-weight:700;font-style:italic;'
          : 'width:26px;height:26px;border-radius:999px;background:#EFF6FF;color:#1D4ED8;border-color:#BFDBFE;font-weight:700;font-style:italic;';

        const fbInput = document.createElement('input');
        fbInput.type = 'text';
        fbInput.value = opt.feedback || '';
        fbInput.placeholder = 'Rückmeldung / Tipp anzeigen, wenn diese Antwort gewählt wird …';
        fbInput.hidden = !hasFb;
        fbInput.style.cssText = 'width:calc(100% - 28px);margin:0.3rem 0 0 28px;padding:0.4rem 0.65rem;font-size:0.82rem;background:#F8FAFF;border:1px solid #BFDBFE;border-radius:7px;color:#1E3A8A;';
        fbInput.addEventListener('input', (e) => {
          opt.feedback = e.target.value;
          const active = Boolean(opt.feedback.trim());
          fbToggle.style.background = active ? '#1D4ED8' : '#EFF6FF';
          fbToggle.style.color = active ? '#FFFFFF' : '#1D4ED8';
          scheduleAutoSave();
        });

        fbToggle.addEventListener('click', () => {
          fbInput.hidden = !fbInput.hidden;
          if (!fbInput.hidden) fbInput.focus();
        });

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.options.splice(i, 1);
          renderBlocks(allBlocks);
          scheduleAutoSave();
        });

        row.append(chk, inp, fbToggle, del);
        itemWrap.append(row, fbInput);
        optWrap.appendChild(itemWrap);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Antwort hinzufügen';
      addBtn.addEventListener('click', () => {
        data.options.push({ text: '', correct: false });
        renderBlocks(allBlocks);
      });
      optWrap.appendChild(addBtn);
      card.appendChild(optWrap);
      return;
    }

    if (id === 'H5P.Blanks' || id === 'H5P.DragText' || id === 'H5P.MarkTheWords') {
      const labels = {
        'H5P.Blanks': 'Lückentext (Lösungen in *Sternchen* setzen, z. B. *Steigung*)',
        'H5P.DragText': 'Text (Ziehwörter in *Sternchen* setzen, z. B. *Steigung*)',
        'H5P.MarkTheWords': 'Text (zu markierende Wörter in *Sternchen* setzen, z. B. *Steigung*)'
      };
      card.appendChild(createTextareaField(labels[id], data.text || '', (v) => (data.text = v)));
      return;
    }

    if (id === 'H5P.SortParagraphs') {
      card.appendChild(
        createTextareaField(
          'Schritte in der RICHTIGEN Reihenfolge (eine Zeile pro Schritt — wird automatisch gemischt)',
          data.stepsText || '',
          (v) => (data.stepsText = v)
        )
      );
      return;
    }

    if (id === 'H5P.MemoryGame') {
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Memory-Paare (Begriff / Passendes Gegenstück)';
      wrap.appendChild(lbl);

      (data.pairs || []).forEach((pair, i) => {
        const row = document.createElement('div');
        row.className = 'pair-editor-row';

        const a = document.createElement('input');
        a.type = 'text';
        a.value = pair.a || '';
        a.placeholder = 'Begriff';
        a.addEventListener('input', (e) => (pair.a = e.target.value));

        const b = document.createElement('input');
        b.type = 'text';
        b.value = pair.b || '';
        b.placeholder = 'Definition / Gegenstück';
        b.addEventListener('input', (e) => (pair.b = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.pairs.splice(i, 1);
          renderBlocks(allBlocks);
        });

        row.append(a, b, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Paar hinzufügen';
      addBtn.addEventListener('click', () => {
        data.pairs.push({ a: '', b: '' });
        renderBlocks(allBlocks);
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.Summary') {
      card.appendChild(createInputField('Aufgabenstellung', data.prompt || '', (v) => (data.prompt = v)));
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Aussagen (Häkchen = korrekte Kernaussage)';
      wrap.appendChild(lbl);

      (data.statements || []).forEach((st, i) => {
        const row = document.createElement('div');
        row.className = 'mc-editor-row';

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = Boolean(st.correct);
        chk.addEventListener('change', (e) => (st.correct = e.target.checked));

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = st.text || '';
        inp.placeholder = `Aussage ${i + 1}`;
        inp.addEventListener('input', (e) => (st.text = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.statements.splice(i, 1);
          renderBlocks(allBlocks);
        });

        row.append(chk, inp, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Aussage hinzufügen';
      addBtn.addEventListener('click', () => {
        data.statements.push({ text: '', correct: false });
        renderBlocks(allBlocks);
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.Timeline') {
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Zeitstrahl-Einträge (Datum/Schritt · Titel · Beschreibung)';
      wrap.appendChild(lbl);

      (data.events || []).forEach((ev, i) => {
        const row = document.createElement('div');
        row.className = 'timeline-editor-row';

        const date = document.createElement('input');
        date.type = 'text';
        date.value = ev.date || '';
        date.placeholder = 'Datum / Jahr';
        date.addEventListener('input', (e) => (ev.date = e.target.value));

        const title = document.createElement('input');
        title.type = 'text';
        title.value = ev.title || '';
        title.placeholder = 'Titel';
        title.addEventListener('input', (e) => (ev.title = e.target.value));

        const desc = document.createElement('input');
        desc.type = 'text';
        desc.value = ev.desc || '';
        desc.placeholder = 'Kurzbeschreibung';
        desc.addEventListener('input', (e) => (ev.desc = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.events.splice(i, 1);
          renderBlocks(allBlocks);
        });

        row.append(date, title, desc, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Ereignis hinzufügen';
      addBtn.addEventListener('click', () => {
        data.events.push({ date: '', title: '', desc: '' });
        renderBlocks(allBlocks);
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.TrueFalse') {
      card.appendChild(createInputField('Aussage', data.statement || '', (v) => (data.statement = v), 'Eine Gerade mit m = 0 verläuft parallel zur x-Achse.'));
      const selWrap = document.createElement('div');
      selWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Korrekte Antwort';
      const sel = document.createElement('select');
      sel.innerHTML = '<option value="true">Wahr</option><option value="false">Falsch</option>';
      sel.value = String(data.answer !== false);
      sel.addEventListener('change', (e) => (data.answer = e.target.value === 'true'));
      selWrap.append(lbl, sel);
      card.appendChild(selWrap);
      return;
    }

    if (id === 'H5P.Flashcards') {
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Lernkarten (Vorderseite / Rückseite)';
      wrap.appendChild(lbl);

      (data.cards || []).forEach((c, i) => {
        const row = document.createElement('div');
        row.className = 'pair-editor-row';

        const front = document.createElement('input');
        front.type = 'text';
        front.value = c.front || '';
        front.placeholder = 'Vorderseite / Begriff';
        front.addEventListener('input', (e) => (c.front = e.target.value));

        const back = document.createElement('input');
        back.type = 'text';
        back.value = c.back || '';
        back.placeholder = 'Rückseite / Erklärung';
        back.addEventListener('input', (e) => (c.back = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.cards.splice(i, 1);
          renderBlocks(allBlocks);
        });

        row.append(front, back, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Karte hinzufügen';
      addBtn.addEventListener('click', () => {
        data.cards.push({ front: '', back: '' });
        renderBlocks(allBlocks);
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.Accordion') {
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Accordion-Einträge';
      wrap.appendChild(lbl);

      (data.items || []).forEach((item, i) => {
        const row = document.createElement('div');
        row.className = 'pair-editor-row';

        const title = document.createElement('input');
        title.type = 'text';
        title.value = item.title || '';
        title.placeholder = 'Überschrift';
        title.addEventListener('input', (e) => (item.title = e.target.value));

        const content = document.createElement('input');
        content.type = 'text';
        content.value = item.content || '';
        content.placeholder = 'Aufklappbarer Text';
        content.addEventListener('input', (e) => (item.content = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.items.splice(i, 1);
          renderBlocks(allBlocks);
        });

        row.append(title, content, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Eintrag hinzufügen';
      addBtn.addEventListener('click', () => {
        data.items.push({ title: '', content: '' });
        renderBlocks(allBlocks);
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.DragQuestion') {
      card.appendChild(
        createInputField(
          'Aufgabenstellung (optional)',
          data.prompt || '',
          (v) => (data.prompt = v),
          'z. B. Ordne jedes Praxisbeispiel der passenden Etappe zu.'
        )
      );

      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Zuordnungen (Zieh-Karte → Zielzone)';
      wrap.appendChild(lbl);

      // Datalist with existing zone names for typo-free reuse
      const listId = `dq-zones-${Math.random().toString(36).slice(2, 8)}`;
      const datalist = document.createElement('datalist');
      datalist.id = listId;
      const refreshZoneList = () => {
        const zones = [...new Set((data.items || []).map((it) => (it.zone || '').trim()).filter(Boolean))];
        datalist.innerHTML = zones.map((z) => `<option value="${escapeHtml(z)}"></option>`).join('');
      };
      refreshZoneList();
      wrap.appendChild(datalist);

      const colHead = document.createElement('div');
      colHead.style.cssText = 'display:grid;grid-template-columns:1.4fr 1fr 32px;gap:0.5rem;margin-bottom:0.35rem;font-size:0.74rem;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:0.04em;';
      colHead.innerHTML = '<span>Zieh-Karte (Text)</span><span>Zielzone</span><span></span>';
      wrap.appendChild(colHead);

      (data.items || []).forEach((item, i) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:1.4fr 1fr 32px;gap:0.5rem;align-items:start;margin-bottom:0.5rem;';

        const elInp = document.createElement('textarea');
        elInp.rows = 2;
        elInp.value = item.label || '';
        elInp.placeholder = 'Text der Zieh-Karte …';
        elInp.style.cssText = 'width:100%;box-sizing:border-box;padding:0.45rem 0.65rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.86rem;line-height:1.4;resize:vertical;';
        elInp.addEventListener('input', (e) => {
          item.label = e.target.value;
          scheduleAutoSave();
        });

        const zoneInp = document.createElement('input');
        zoneInp.type = 'text';
        zoneInp.setAttribute('list', listId);
        zoneInp.value = item.zone || '';
        zoneInp.placeholder = 'Zielzone (z. B. Etappe 1)';
        zoneInp.style.cssText = 'width:100%;box-sizing:border-box;padding:0.48rem 0.65rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.86rem;font-weight:600;';
        zoneInp.addEventListener('input', (e) => {
          item.zone = e.target.value;
          refreshZoneList();
          scheduleAutoSave();
        });

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.title = 'Zuordnung entfernen';
        del.addEventListener('click', () => {
          data.items.splice(i, 1);
          renderBlocks(allBlocks);
          scheduleAutoSave();
        });

        row.append(elInp, zoneInp, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Zuordnung hinzufügen';
      addBtn.addEventListener('click', () => {
        data.items.push({ label: '', zone: '' });
        renderBlocks(allBlocks);
        scheduleAutoSave();
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.InteractiveVideo') {
      card.appendChild(createInputField('Video-URL (MP4/WebM)', data.src || '', (v) => (data.src = v), 'assets/video.mp4'));
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Haltepunkte (Sekunde · Frage · Richtige Antwort · Falsche Antwort)';
      wrap.appendChild(lbl);

      (data.checkpoints || []).forEach((cp, i) => {
        const row = document.createElement('div');
        row.className = 'timeline-editor-row';

        const sec = document.createElement('input');
        sec.type = 'number';
        sec.min = '1';
        sec.value = cp.time || 5;
        sec.placeholder = 'Sek.';
        sec.addEventListener('input', (e) => (cp.time = Number(e.target.value) || 1));

        const q = document.createElement('input');
        q.type = 'text';
        q.value = cp.question || '';
        q.placeholder = 'Frage am Haltepunkt';
        q.addEventListener('input', (e) => (cp.question = e.target.value));

        const ans = document.createElement('input');
        ans.type = 'text';
        ans.value = cp.correct || '';
        ans.placeholder = 'Richtige Antwort';
        ans.addEventListener('input', (e) => (cp.correct = e.target.value));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'block-ctrl-btn';
        del.textContent = '×';
        del.addEventListener('click', () => {
          data.checkpoints.splice(i, 1);
          renderBlocks(allBlocks);
          scheduleAutoSave();
        });

        row.append(sec, q, ans, del);
        wrap.appendChild(row);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'inserter-btn';
      addBtn.textContent = '+ Haltepunkt hinzufügen';
      addBtn.addEventListener('click', () => {
        data.checkpoints.push({ time: 10, question: '', correct: '', wrong: 'Andere Antwort' });
        renderBlocks(allBlocks);
        scheduleAutoSave();
      });
      wrap.appendChild(addBtn);
      card.appendChild(wrap);
      return;
    }

    if (id === 'H5P.CoursePresentation') {
      if (!Array.isArray(data.slides) || data.slides.length === 0) {
        data.slides = [{ layout: 'title', theme: 'dark', title: 'Neue Präsentation', subtitle: '', content: '', image: '' }];
      }
      if (typeof block._activeSlide !== 'number' || block._activeSlide >= data.slides.length) {
        block._activeSlide = 0;
      }

      const ppt = document.createElement('div');
      ppt.className = 'ppt-editor';

      const renderPpt = () => {
        ppt.innerHTML = '';
        const sl = data.slides[block._activeSlide];

        // Top PowerPoint toolbar
        const toolbar = document.createElement('div');
        toolbar.className = 'ppt-toolbar';

        const leftGrp = document.createElement('div');
        leftGrp.className = 'ppt-toolbar-group';

        const layoutSel = document.createElement('select');
        layoutSel.innerHTML =
          '<option value="standard">Standard</option><option value="title">Titelfolie</option><option value="split">Text + Bild</option><option value="columns">2 Spalten</option><option value="quote">Zitat / Fokus</option>';
        layoutSel.value = sl.layout || 'standard';
        layoutSel.addEventListener('change', (e) => {
          sl.layout = e.target.value;
          renderPpt();
          scheduleAutoSave();
        });

        const fontOptions = [
          { val: 'sans', label: 'Sans-Serif', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
          { val: 'serif', label: 'Georgia (Lehrbuch)', family: 'Georgia, serif' },
          { val: 'book', label: 'Palatino (Buch)', family: '"Palatino Linotype", Palatino, serif' },
          { val: 'humanist', label: 'Trebuchet (Modern)', family: '"Trebuchet MS", sans-serif' },
          { val: 'mono', label: 'Monospace (Code)', family: 'ui-monospace, Consolas, monospace' },
          { val: 'italic', label: 'Kursiv (Editorial)', family: 'Georgia, serif' }
        ];
        const fontSel = document.createElement('select');
        fontOptions.forEach((fo) => {
          const opt = document.createElement('option');
          opt.value = fo.val;
          opt.textContent = fo.label;
          opt.style.fontFamily = fo.family;
          if (fo.val === 'italic') opt.style.fontStyle = 'italic';
          fontSel.appendChild(opt);
        });
        fontSel.value = sl.font || 'sans';
        const activeFontObj = fontOptions.find((f) => f.val === fontSel.value);
        if (activeFontObj) fontSel.style.fontFamily = activeFontObj.family;
        fontSel.addEventListener('change', (e) => {
          sl.font = e.target.value;
          renderPpt();
          scheduleAutoSave();
        });

        const alignSel = document.createElement('select');
        alignSel.innerHTML = '<option value="left">Links</option><option value="center">Zentriert</option><option value="right">Rechts</option>';
        alignSel.value = sl.align || (sl.layout === 'title' ? 'center' : 'left');
        alignSel.addEventListener('change', (e) => {
          sl.align = e.target.value;
          renderPpt();
          scheduleAutoSave();
        });

        const makePptFmtBtn = (label, cmd, title, css) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'block-ctrl-btn';
          b.textContent = label;
          b.title = title;
          if (css) b.style.cssText = css;
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', () => {
            document.execCommand(cmd, false, null);
            const activeBody = ppt.querySelector('.ppt-stage-body[contenteditable="true"]');
            if (activeBody) {
              sl.contentHtml = activeBody.innerHTML;
              sl.content = activeBody.innerText || '';
              scheduleAutoSave();
            }
          });
          return b;
        };

        const inlineFontSel = document.createElement('select');
        [
          { label: 'Auswahl-Schrift', val: '' },
          { label: 'Georgia', val: 'Georgia' },
          { label: 'Sans-Serif', val: 'Segoe UI' },
          { label: 'Palatino', val: 'Palatino Linotype' },
          { label: 'Trebuchet', val: 'Trebuchet MS' },
          { label: 'Monospace', val: 'Consolas' }
        ].forEach((fc) => {
          const opt = document.createElement('option');
          opt.value = fc.val;
          opt.textContent = fc.label;
          if (fc.val) opt.style.fontFamily = fc.val;
          inlineFontSel.appendChild(opt);
        });
        inlineFontSel.addEventListener('change', (e) => {
          if (!e.target.value) return;
          document.execCommand('fontName', false, e.target.value);
          const activeBody = ppt.querySelector('.ppt-stage-body[contenteditable="true"]');
          if (activeBody) {
            sl.contentHtml = activeBody.innerHTML;
            sl.content = activeBody.innerText || '';
            scheduleAutoSave();
          }
          e.target.value = '';
        });

        const valignSel = document.createElement('select');
        valignSel.title = 'Vertikale Position';
        valignSel.innerHTML =
          '<option value="top">Oben</option><option value="center">Mitte</option><option value="bottom">Unten</option>';
        valignSel.value = sl.valign || (sl.layout === 'title' ? 'center' : 'top');
        valignSel.addEventListener('change', (e) => {
          sl.valign = e.target.value;
          renderPpt();
          scheduleAutoSave();
        });

        const imgBtn = document.createElement('label');
        imgBtn.className = 'block-ctrl-btn';
        imgBtn.style.cursor = 'pointer';
        imgBtn.textContent = sl.image ? 'Bild ändern' : '+ Bild';
        const imgFileInp = document.createElement('input');
        imgFileInp.type = 'file';
        imgFileInp.accept = 'image/*';
        imgFileInp.hidden = true;
        imgFileInp.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            sl.image = String(reader.result || '');
            if (!sl.imgPos) sl.imgPos = 'right';
            renderPpt();
            scheduleAutoSave();
          };
          reader.readAsDataURL(file);
        });
        imgBtn.appendChild(imgFileInp);

        leftGrp.append(
          layoutSel,
          fontSel,
          alignSel,
          valignSel,
          makePptFmtBtn('B', 'bold', 'Fett', 'font-weight:700;'),
          makePptFmtBtn('I', 'italic', 'Kursiv', 'font-style:italic;'),
          makePptFmtBtn('U', 'underline', 'Unterstrichen', 'text-decoration:underline;'),
          makePptFmtBtn('S', 'strikeThrough', 'Durchgestrichen', 'text-decoration:line-through;'),
          inlineFontSel,
          imgBtn
        );

        if (sl.image) {
          const posSel = document.createElement('select');
          posSel.title = 'Bildposition';
          posSel.innerHTML = '<option value="right">Bild: Rechts</option><option value="left">Bild: Links</option><option value="bottom">Bild: Unten</option>';
          posSel.value = sl.imgPos || 'right';
          posSel.addEventListener('change', (e) => {
            sl.imgPos = e.target.value;
            renderPpt();
            scheduleAutoSave();
          });
          const rmImg = document.createElement('button');
          rmImg.type = 'button';
          rmImg.className = 'block-ctrl-btn';
          rmImg.textContent = 'Bild ×';
          rmImg.addEventListener('click', () => {
            sl.image = '';
            renderPpt();
            scheduleAutoSave();
          });
          leftGrp.append(posSel, rmImg);
        }

        // 5 Theme color swatches
        ['light', 'cream', 'tinted', 'slate', 'dark'].forEach((t) => {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = `ppt-swatch ppt-swatch-${t}${(sl.theme || 'light') === t ? ' is-active' : ''}`;
          const names = { light: 'Papierweiß', cream: 'Warmes Creme', tinted: 'Sanftes Grün', slate: 'Schiefergrau', dark: 'Waldgrün' };
          sw.title = names[t];
          sw.addEventListener('click', () => {
            sl.theme = t;
            renderPpt();
            scheduleAutoSave();
          });
          leftGrp.appendChild(sw);
        });

        const rightGrp = document.createElement('div');
        rightGrp.className = 'ppt-toolbar-group';

        const upSlBtn = document.createElement('button');
        upSlBtn.type = 'button';
        upSlBtn.className = 'block-ctrl-btn';
        upSlBtn.textContent = '↑';
        upSlBtn.disabled = block._activeSlide === 0;
        upSlBtn.addEventListener('click', () => {
          const i = block._activeSlide;
          [data.slides[i - 1], data.slides[i]] = [data.slides[i], data.slides[i - 1]];
          block._activeSlide = i - 1;
          renderPpt();
          scheduleAutoSave();
        });

        const downSlBtn = document.createElement('button');
        downSlBtn.type = 'button';
        downSlBtn.className = 'block-ctrl-btn';
        downSlBtn.textContent = '↓';
        downSlBtn.disabled = block._activeSlide === data.slides.length - 1;
        downSlBtn.addEventListener('click', () => {
          const i = block._activeSlide;
          [data.slides[i + 1], data.slides[i]] = [data.slides[i], data.slides[i + 1]];
          block._activeSlide = i + 1;
          renderPpt();
          scheduleAutoSave();
        });

        const dupSlBtn = document.createElement('button');
        dupSlBtn.type = 'button';
        dupSlBtn.className = 'block-ctrl-btn';
        dupSlBtn.textContent = 'Duplizieren';
        dupSlBtn.addEventListener('click', () => {
          const clone = JSON.parse(JSON.stringify(sl));
          data.slides.splice(block._activeSlide + 1, 0, clone);
          block._activeSlide += 1;
          renderPpt();
          scheduleAutoSave();
        });

        const delSlideBtn = document.createElement('button');
        delSlideBtn.type = 'button';
        delSlideBtn.className = 'block-ctrl-btn';
        delSlideBtn.textContent = 'Löschen';
        delSlideBtn.disabled = data.slides.length <= 1;
        delSlideBtn.addEventListener('click', () => {
          data.slides.splice(block._activeSlide, 1);
          block._activeSlide = Math.max(0, block._activeSlide - 1);
          renderPpt();
          scheduleAutoSave();
        });

        rightGrp.append(upSlBtn, downSlBtn, dupSlBtn, delSlideBtn);
        toolbar.append(leftGrp, rightGrp);
        ppt.appendChild(toolbar);

        // Workspace: Thumbs left + WYSIWYG 16:9 Stage right
        const ws = document.createElement('div');
        ws.className = 'ppt-workspace';

        const thumbs = document.createElement('div');
        thumbs.className = 'ppt-thumbs';

        data.slides.forEach((s, i) => {
          const th = document.createElement('button');
          th.type = 'button';
          th.className = `ppt-thumb theme-${s.theme || 'light'}${i === block._activeSlide ? ' is-active' : ''}`;
          const num = document.createElement('span');
          num.className = 'ppt-thumb-num';
          num.textContent = String(i + 1);
          const tit = document.createElement('span');
          tit.textContent = s.title || 'Ohne Titel';
          th.append(num, tit);
          th.addEventListener('click', () => {
            block._activeSlide = i;
            renderPpt();
          });
          thumbs.appendChild(th);
        });

        const addSlideBtn = document.createElement('button');
        addSlideBtn.type = 'button';
        addSlideBtn.className = 'inserter-btn';
        addSlideBtn.textContent = '+ Folie';
        addSlideBtn.addEventListener('click', () => {
          data.slides.push({
            layout: 'standard',
            theme: 'light',
            font: 'sans',
            title: `Folie ${data.slides.length + 1}`,
            subtitle: '',
            content: '- Erster Punkt',
            image: ''
          });
          block._activeSlide = data.slides.length - 1;
          renderPpt();
          scheduleAutoSave();
        });
        thumbs.appendChild(addSlideBtn);

        const stageWrap = document.createElement('div');
        stageWrap.className = 'ppt-stage-wrap';

        const stage = document.createElement('div');
        const vAlign = sl.valign || (sl.layout === 'title' ? 'center' : 'top');
        stage.className = `ppt-stage layout-${sl.layout || 'standard'} theme-${sl.theme || 'light'} font-${sl.font || 'sans'} align-${sl.align || 'left'} valign-${vAlign}`;

        const titleInp = document.createElement('input');
        titleInp.type = 'text';
        titleInp.className = 'ppt-stage-title';
        titleInp.value = sl.title || '';
        titleInp.placeholder = 'Folientitel eingeben …';
        titleInp.addEventListener('input', (e) => {
          sl.title = e.target.value;
          scheduleAutoSave();
        });

        const subInp = document.createElement('input');
        subInp.type = 'text';
        subInp.className = 'ppt-stage-sub';
        subInp.value = sl.subtitle || '';
        subInp.placeholder = 'Untertitel (optional) …';
        subInp.addEventListener('input', (e) => {
          sl.subtitle = e.target.value;
          scheduleAutoSave();
        });

        const bodyTa = document.createElement('div');
        bodyTa.className = 'ppt-stage-body wp-richtext';
        bodyTa.contentEditable = 'true';
        if (sl.contentHtml) {
          bodyTa.innerHTML = sl.contentHtml;
        } else {
          bodyTa.textContent = sl.content || '';
        }
        bodyTa.addEventListener('input', () => {
          sl.contentHtml = bodyTa.innerHTML;
          sl.content = bodyTa.innerText || '';
          scheduleAutoSave();
        });

        if (sl.layout === 'split') {
          const splitGrid = document.createElement('div');
          splitGrid.className = 'ppt-split-grid';
          const textSide = document.createElement('div');
          textSide.append(titleInp, subInp, bodyTa);

          const imgDrop = document.createElement('label');
          imgDrop.className = 'ppt-img-drop';
          const fileInp = document.createElement('input');
          fileInp.type = 'file';
          fileInp.accept = 'image/*';
          fileInp.hidden = true;
          fileInp.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              sl.image = String(reader.result || '');
              renderPpt();
              scheduleAutoSave();
            };
            reader.readAsDataURL(file);
          });
          if (sl.image) {
            const previewImg = document.createElement('img');
            previewImg.src = sl.image;
            imgDrop.append(previewImg, fileInp);
          } else {
            imgDrop.append(document.createTextNode('Klicken zum Bild-Upload'), fileInp);
          }
          splitGrid.append(textSide, imgDrop);
          stage.appendChild(splitGrid);
        } else if (sl.layout === 'columns') {
          stage.append(titleInp, subInp);
          const colsGrid = document.createElement('div');
          colsGrid.className = 'ppt-split-grid';
          bodyTa.placeholder = 'Linke Spalte …';
          const rightTa = document.createElement('textarea');
          rightTa.className = 'ppt-stage-body';
          rightTa.value = sl.contentRight || '';
          rightTa.placeholder = 'Rechte Spalte …';
          rightTa.addEventListener('input', (e) => {
            sl.contentRight = e.target.value;
            scheduleAutoSave();
          });
          colsGrid.append(bodyTa, rightTa);
          stage.appendChild(colsGrid);
        } else {
          if (sl.image && (sl.imgPos || 'right') !== 'bottom') {
            const splitGrid = document.createElement('div');
            splitGrid.className = 'ppt-split-grid';
            const textSide = document.createElement('div');
            textSide.append(titleInp, subInp, bodyTa);
            const imgEl = document.createElement('img');
            imgEl.src = sl.image;
            imgEl.className = 'ix-slide-img';
            if (sl.imgPos === 'left') {
              splitGrid.append(imgEl, textSide);
            } else {
              splitGrid.append(textSide, imgEl);
            }
            stage.appendChild(splitGrid);
          } else {
            stage.append(titleInp, subInp, bodyTa);
            if (sl.image) {
              const imgEl = document.createElement('img');
              imgEl.src = sl.image;
              imgEl.className = 'ix-slide-img-bottom';
              stage.appendChild(imgEl);
            }
          }
        }

        stageWrap.appendChild(stage);

        ws.append(thumbs, stageWrap);
        ppt.appendChild(ws);

        // Speaker notes bar at bottom
        const notesBar = document.createElement('div');
        notesBar.className = 'ppt-notes-bar';
        const notesInp = document.createElement('input');
        notesInp.type = 'text';
        notesInp.className = 'ppt-notes-input';
        notesInp.value = sl.notes || '';
        notesInp.placeholder = 'Sprecher- oder Lernnotiz zu dieser Folie (optional) …';
        notesInp.addEventListener('input', (e) => {
          sl.notes = e.target.value;
          scheduleAutoSave();
        });
        notesBar.appendChild(notesInp);
        ppt.appendChild(notesBar);
      };

      renderPpt();
      card.appendChild(ppt);
      return;
    }

    card.appendChild(
      createInputField(
        'Pfad zum entpackten .h5p-Ordner (optional)',
        block.h5pJsonPath || '',
        (v) => (block.h5pJsonPath = v),
        'assets/h5p/workspace/meine-uebung'
      )
    );
  }

  function updateDidacticBar(blocks) {
    if (!dom.edDidacticBar) return;
    const count = blocks.length;
    const isInteractiveBlock = (b) =>
      b.type === 'h5p' ||
      b.type === 'graph_quiz' ||
      b.type === 'image_labels' ||
      b.type === 'chem_balance' ||
      b.type === 'calc_quiz' ||
      b.type === 'text_analysis' ||
      b.type === 'ortho_quiz' ||
      b.type === 'wortfeld' ||
      b.type === 'feldermodell' ||
      b.type === 'sentence_transform' ||
      b.type === 'value_table_quiz' ||
      b.type === 'equation_steps' ||
      b.type === 'fraction_quiz' ||
      b.type === 'prob_tree_quiz' ||
      b.type === 'plotter' ||
      (window.KompendiumBlocks && window.KompendiumBlocks[b.type] && window.KompendiumBlocks[b.type].isExercise);

    const mediaTypes = new Set(['image', 'video', 'chart', 'mermaid', 'three3d', 'audio', 'table', 'formula', 'geometry']);
    const hasExercise = blocks.some(isInteractiveBlock);
    const textAll = blocks
      .map((b) =>
        [b.text, b.html ? String(b.html).replace(/<[^>]+>/g, ' ') : '', b.itemsText, b.points, b.formulas, b.tableText, b.left, b.right, b.code, b.prompt, b.question, b.title]
          .filter(Boolean)
          .join(' ')
      )
      .join(' ');
    const words = textAll.trim().split(/\s+/).filter(Boolean).length;
    const interactiveMins = blocks.filter(isInteractiveBlock).length * 1.5;
    const mediaMins = blocks.filter((b) => mediaTypes.has(b.type)).length * 0.5;
    const mins = Math.max(1, Math.round(words / 180 + interactiveMins + mediaMins));

    dom.edDidacticBar.innerHTML = '';
    const left = document.createElement('span');
    left.textContent = `${count} ${count === 1 ? 'Block' : 'Blöcke'} · ca. ${mins} Min. Lesezeit`;

    const rightWrap = document.createElement('div');
    rightWrap.style.cssText = 'display:inline-flex;align-items:center;gap:0.65rem;flex-wrap:wrap;';

    const right = document.createElement('span');
    right.className = hasExercise ? 'didactic-badge-ok' : 'didactic-badge-warn';
    right.textContent = hasExercise ? '✓ Aktive Übung enthalten' : 'Tipp: Noch keine aktive Übung in dieser Stufe';

    if (count > 1) {
      const allCollapsed = blocks.every((b) => collapsedBlocksSet.has(b));
      const collapseAllBtn = document.createElement('button');
      collapseAllBtn.type = 'button';
      collapseAllBtn.className = 'sidebar-toggle';
      collapseAllBtn.style.cssText = 'padding:0.2rem 0.6rem;font-size:0.75rem;';
      collapseAllBtn.textContent = allCollapsed ? '▾ Alle aufklappen' : '▸ Alle einklappen';
      collapseAllBtn.addEventListener('click', () => {
        if (allCollapsed) {
          blocks.forEach((b) => collapsedBlocksSet.delete(b));
        } else {
          blocks.forEach((b) => collapsedBlocksSet.add(b));
        }
        renderBlocks(blocks);
      });
      rightWrap.appendChild(collapseAllBtn);
    }

    rightWrap.appendChild(right);
    dom.edDidacticBar.append(left, rightWrap);
    renderDocInspector();
  }

  // --- Right WordPress Gutenberg Inspector ---

  function switchInspectorTab(tab) {
    if (!dom.wpInspector) return;
    dom.wpInspector.querySelectorAll('[data-insp-tab]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.inspTab === tab);
    });
    if (dom.wpInspDoc) dom.wpInspDoc.hidden = tab !== 'doc';
    if (dom.wpInspBlock) dom.wpInspBlock.hidden = tab !== 'block';
  }

  function renderDocInspector() {
    if (!dom.wpInspector || !dom.wpInspDoc) return;
    const lessonId = state.selectedLessonId;
    if (!lessonId) {
      dom.wpInspector.hidden = true;
      return;
    }
    dom.wpInspector.hidden = false;
    const meta = findChapterMeta(lessonId);
    const lesson = state.cms.lessons[lessonId];
    if (!meta || !lesson) return;

    const isDraft = meta.chapter.status === 'draft';
    const blocks = (lesson.levels && lesson.levels[state.activeLevel] && lesson.levels[state.activeLevel].blocks) || [];
    const wordCount = blocks.reduce((sum, b) => {
      const txt = `${b.text || ''} ${b.title || ''} ${b.itemsText || ''} ${b.question || ''}`.replace(/<[^>]+>/g, ' ').trim();
      return sum + (txt ? txt.split(/\s+/).length : 0);
    }, 0);
    const readMins = Math.max(1, Math.round(wordCount / 180 + blocks.length * 0.25));
    const liveUrl = `index.html#lektion/${encodeURIComponent(lessonId)}/${encodeURIComponent(state.activeLevel || 'basis')}`;
    const fullLiveUrl = `${window.location.origin}/${liveUrl}`;

    dom.wpInspDoc.innerHTML = `
      <details class="wp-insp-panel" open>
        <summary>Status &amp; Sichtbarkeit</summary>
        <div class="wp-insp-panel-body">
          <div class="wp-insp-kv">
            <span>Status</span>
            <button type="button" id="insp-toggle-status" class="status-badge ${isDraft ? 'is-draft' : 'is-published'}" style="cursor:pointer;">
              ${isDraft ? '● Entwurf' : '● Veröffentlicht'}
            </button>
          </div>
          <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.81rem;font-weight:600;color:#334155;cursor:pointer;">
            <input type="checkbox" id="insp-locked-chk" ${meta.chapter.locked ? 'checked' : ''}>
            <span>🔒 Kapitel gesperrt</span>
          </label>
          <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.81rem;font-weight:600;color:#334155;cursor:pointer;">
            <input type="checkbox" id="insp-levels-chk" ${lesson.useLevels !== false ? 'checked' : ''}>
            <span>Niveaustufen nutzen (3)</span>
          </label>
          <div class="wp-insp-field" style="margin-top:0.2rem;">
            <label>🕒 Veröffentlichen ab (optional)</label>
            <input type="datetime-local" id="insp-publish-at" value="${escapeHtml(meta.chapter.publishAt || '')}" style="width:100%;box-sizing:border-box;padding:0.36rem 0.5rem;border:1px solid #CBD5E1;border-radius:7px;font-size:0.78rem;">
          </div>
          <div style="display:flex;gap:0.35rem;margin-top:0.15rem;">
            <a href="${liveUrl}" target="_blank" rel="noopener" class="sidebar-toggle" style="flex:1;text-align:center;text-decoration:none;font-size:0.78rem;">Öffnen ↗</a>
            <button type="button" id="insp-copy-link" class="sidebar-toggle" style="flex:1;font-size:0.78rem;">Link kopieren</button>
          </div>
        </div>
      </details>

      <details class="wp-insp-panel" open>
        <summary>Struktur &amp; Einordnung</summary>
        <div class="wp-insp-panel-body">
          <div class="wp-insp-field">
            <label>Bereich / Abschnitt</label>
            <input type="text" id="insp-section" value="${escapeHtml(meta.chapter.section || '')}" placeholder="z. B. Grundlagen">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
            <div class="wp-insp-field">
              <label>Kapitel-Nr.</label>
              <input type="text" id="insp-number" value="${escapeHtml(meta.chapter.number || '')}" placeholder="1.1">
            </div>
            <div class="wp-insp-field">
              <label>Punkte</label>
              <input type="number" id="insp-points" min="0" max="500" value="${Number(lesson.points ?? meta.chapter.points ?? 10)}">
            </div>
          </div>
        </div>
      </details>

      <details class="wp-insp-panel" open>
        <summary>Statistik</summary>
        <div class="wp-insp-panel-body">
          <div class="wp-insp-kv"><span>Blöcke</span><strong>${blocks.length}</strong></div>
          <div class="wp-insp-kv"><span>Wörter (ca.)</span><strong>${wordCount}</strong></div>
          <div class="wp-insp-kv"><span>Lesezeit</span><strong>ca. ${readMins} Min.</strong></div>
        </div>
      </details>

      <details class="wp-insp-panel" open>
        <summary>Versionen &amp; Aktionen</summary>
        <div class="wp-insp-panel-body">
          <button type="button" id="insp-open-history" class="sidebar-toggle">🕒 Versions-Historie</button>
          <button type="button" id="insp-preview-btn" class="sidebar-toggle">Vorschau (neuer Tab)</button>
          <button type="button" id="insp-publish-now" class="btn-primary" style="justify-content:center;">Veröffentlichen (Strg+S)</button>
        </div>
      </details>
    `;

    dom.wpInspDoc.querySelector('#insp-toggle-status')?.addEventListener('click', () => {
      document.getElementById('toggle-draft-btn')?.click();
    });
    dom.wpInspDoc.querySelector('#insp-locked-chk')?.addEventListener('change', (e) => {
      meta.chapter.locked = e.target.checked;
      const topChk = document.getElementById('ed-locked');
      if (topChk) topChk.checked = e.target.checked;
      scheduleAutoSave();
    });
    dom.wpInspDoc.querySelector('#insp-levels-chk')?.addEventListener('change', (e) => {
      if (dom.edLevelEnabled) {
        dom.edLevelEnabled.checked = e.target.checked;
        dom.edLevelEnabled.dispatchEvent(new Event('change'));
      }
    });
    dom.wpInspDoc.querySelector('#insp-publish-at')?.addEventListener('change', (e) => {
      meta.chapter.publishAt = e.target.value || '';
      renderLessonPicker();
      scheduleAutoSave();
    });
    dom.wpInspDoc.querySelector('#insp-copy-link')?.addEventListener('click', (e) => {
      navigator.clipboard?.writeText(fullLiveUrl).catch(() => {});
      e.target.textContent = 'Kopiert ✓';
      setTimeout(() => (e.target.textContent = 'Link kopieren'), 1500);
    });
    dom.wpInspDoc.querySelector('#insp-section')?.addEventListener('input', (e) => {
      meta.chapter.section = e.target.value;
      if (dom.edSection) dom.edSection.value = e.target.value;
      scheduleAutoSave();
    });
    dom.wpInspDoc.querySelector('#insp-number')?.addEventListener('input', (e) => {
      meta.chapter.number = e.target.value;
      if (dom.edNumber) dom.edNumber.value = e.target.value;
      scheduleAutoSave();
    });
    dom.wpInspDoc.querySelector('#insp-points')?.addEventListener('input', (e) => {
      const val = Number(e.target.value) || 0;
      lesson.points = val;
      meta.chapter.points = val;
      if (dom.edPoints) dom.edPoints.value = String(val);
      scheduleAutoSave();
    });
    dom.wpInspDoc.querySelector('#insp-open-history')?.addEventListener('click', () => dom.lessonHistoryBtn?.click());
    dom.wpInspDoc.querySelector('#insp-preview-btn')?.addEventListener('click', () => dom.edPreviewToggle?.click());
    dom.wpInspDoc.querySelector('#insp-publish-now')?.addEventListener('click', () => saveCurrentLesson(false));
  }

  function renderBlockInspector(blockIndex) {
    if (!dom.wpInspBlock || !state.selectedLessonId) return;
    const lesson = state.cms.lessons[state.selectedLessonId];
    const blocks = (lesson && lesson.levels && lesson.levels[state.activeLevel] && lesson.levels[state.activeLevel].blocks) || [];
    const block = blocks[blockIndex];

    if (!block) {
      dom.wpInspBlock.innerHTML = '<p class="sec-empty" style="font-size:0.82rem;">Klicke auf einen Block im Editor, um alle Block-Einstellungen hier zu bearbeiten.</p>';
      return;
    }

    const modDef = window.KompendiumBlocks && window.KompendiumBlocks[block.type];
    const blockName = (modDef && modDef.label) || block.type;

    dom.wpInspBlock.innerHTML = '';

    // 1. Block Info & Order
    const pInfo = document.createElement('details');
    pInfo.className = 'wp-insp-panel';
    pInfo.open = true;
    pInfo.innerHTML = `<summary>Block-Info</summary>`;
    const infoBody = document.createElement('div');
    infoBody.className = 'wp-insp-panel-body';
    infoBody.innerHTML = `
      <div class="wp-insp-kv"><span>Typ</span><strong>${escapeHtml(blockName)}</strong></div>
      <div class="wp-insp-kv"><span>Position</span><strong>${blockIndex + 1} / ${blocks.length}</strong></div>
    `;
    const moveRow = document.createElement('div');
    moveRow.style.cssText = 'display:flex;gap:0.4rem;';
    const moveUp = document.createElement('button');
    moveUp.type = 'button';
    moveUp.className = 'sidebar-toggle';
    moveUp.style.flex = '1';
    moveUp.textContent = '↑ Hoch';
    moveUp.disabled = blockIndex === 0;
    moveUp.addEventListener('click', () => {
      [blocks[blockIndex - 1], blocks[blockIndex]] = [blocks[blockIndex], blocks[blockIndex - 1]];
      state.selectedBlockIndex = blockIndex - 1;
      renderBlocks(blocks);
      renderBlockInspector(blockIndex - 1);
      scheduleAutoSave();
    });
    const moveDown = document.createElement('button');
    moveDown.type = 'button';
    moveDown.className = 'sidebar-toggle';
    moveDown.style.flex = '1';
    moveDown.textContent = '↓ Runter';
    moveDown.disabled = blockIndex === blocks.length - 1;
    moveDown.addEventListener('click', () => {
      [blocks[blockIndex + 1], blocks[blockIndex]] = [blocks[blockIndex], blocks[blockIndex + 1]];
      state.selectedBlockIndex = blockIndex + 1;
      renderBlocks(blocks);
      renderBlockInspector(blockIndex + 1);
      scheduleAutoSave();
    });
    moveRow.append(moveUp, moveDown);
    infoBody.appendChild(moveRow);
    pInfo.appendChild(infoBody);

    // 2. Color & Background
    const pBg = document.createElement('details');
    pBg.className = 'wp-insp-panel';
    pBg.open = true;
    pBg.innerHTML = `<summary>Farbe &amp; Hintergrund</summary>`;
    const bgBody = document.createElement('div');
    bgBody.className = 'wp-insp-panel-body';
    const swGrid = document.createElement('div');
    swGrid.className = 'wp-insp-swatch-grid';
    [
      { id: '', label: 'Weiß', hex: '#FFFFFF' },
      { id: 'blue', label: 'Blau', hex: '#EFF6FF' },
      { id: 'green', label: 'Grün', hex: '#ECFDF5' },
      { id: 'amber', label: 'Gelb', hex: '#FFFBEB' },
      { id: 'rose', label: 'Rosa', hex: '#FFF1F2' },
      { id: 'slate', label: 'Grau', hex: '#F1F5F9' }
    ].forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wp-insp-swatch${(block.bgColor || '') === t.id ? ' is-active' : ''}`;
      btn.innerHTML = `<span class="wp-insp-swatch-dot" style="background:${t.hex};"></span><span>${t.label}</span>`;
      btn.addEventListener('click', () => {
        block.bgColor = t.id;
        renderBlocks(blocks);
        renderBlockInspector(blockIndex);
        scheduleAutoSave();
      });
      swGrid.appendChild(btn);
    });
    bgBody.appendChild(swGrid);
    pBg.appendChild(bgBody);

    // 3. Typography
    const pTypo = document.createElement('details');
    pTypo.className = 'wp-insp-panel';
    pTypo.open = true;
    pTypo.innerHTML = `<summary>Typografie</summary>`;
    const typoBody = document.createElement('div');
    typoBody.className = 'wp-insp-panel-body';

    const fSize = document.createElement('div');
    fSize.className = 'wp-insp-field';
    fSize.innerHTML = '<label>Textgröße</label>';
    const sizeSel = document.createElement('select');
    sizeSel.innerHTML = '<option value="">Normal</option><option value="sm">Klein</option><option value="lg">Groß</option>';
    sizeSel.value = block.size || '';
    sizeSel.addEventListener('change', () => { block.size = sizeSel.value; scheduleAutoSave(); });
    fSize.appendChild(sizeSel);

    const fAlign = document.createElement('div');
    fAlign.className = 'wp-insp-field';
    fAlign.innerHTML = '<label>Ausrichtung</label>';
    const alignSel = document.createElement('select');
    alignSel.innerHTML = '<option value="left">Linksbündig</option><option value="center">Zentriert</option>';
    alignSel.value = block.align || 'left';
    alignSel.addEventListener('change', () => { block.align = alignSel.value; scheduleAutoSave(); });
    fAlign.appendChild(alignSel);

    const fFont = document.createElement('div');
    fFont.className = 'wp-insp-field';
    fFont.innerHTML = '<label>Schriftart</label>';
    const fontSel = document.createElement('select');
    fontSel.innerHTML = '<option value="">Standard (Inter)</option><option value="serif">Serif (Buch)</option><option value="mono">Monospace (Code)</option>';
    fontSel.value = block.font || '';
    fontSel.addEventListener('change', () => { block.font = fontSel.value; scheduleAutoSave(); });
    fFont.appendChild(fontSel);

    typoBody.append(fSize, fAlign, fFont);
    pTypo.appendChild(typoBody);

    // 4. Learning Path & Gating
    const pGate = document.createElement('details');
    pGate.className = 'wp-insp-panel';
    pGate.open = true;
    pGate.innerHTML = `<summary>Lernpfad &amp; Sperre</summary>`;
    const gateBody = document.createElement('div');
    gateBody.className = 'wp-insp-panel-body';
    const gateLbl = document.createElement('label');
    gateLbl.style.cssText = 'display:flex;align-items:center;gap:0.45rem;font-size:0.81rem;font-weight:600;color:#334155;cursor:pointer;';
    const gateChk = document.createElement('input');
    gateChk.type = 'checkbox';
    gateChk.checked = Boolean(block.gateNext);
    gateChk.addEventListener('change', () => {
      block.gateNext = gateChk.checked;
      renderBlocks(blocks);
      renderBlockInspector(blockIndex);
      scheduleAutoSave();
    });
    gateLbl.append(gateChk, document.createTextNode('🔒 Nächsten Block sperren'));
    const gateHint = document.createElement('p');
    gateHint.style.cssText = 'margin:0;font-size:0.74rem;color:#64748B;line-height:1.4;';
    gateHint.textContent = 'Nachfolgende Blöcke erscheinen erst, wenn dieser Block gelöst oder bestätigt wurde.';
    gateBody.append(gateLbl, gateHint);
    pGate.appendChild(gateBody);

    // 4B. Textbook Caption / Example Frame (works on ANY block)
    const pBook = document.createElement('details');
    pBook.className = 'wp-insp-panel';
    pBook.open = Boolean(block.bookKind || block.bookTitle);
    pBook.innerHTML = `<summary>Lehrbuch-Beschriftung</summary>`;
    const bookBody = document.createElement('div');
    bookBody.className = 'wp-insp-panel-body';

    const fBKind = document.createElement('div');
    fBKind.className = 'wp-insp-field';
    fBKind.innerHTML = '<label>Rahmen-Typ</label>';
    const bKindSel = document.createElement('select');
    bKindSel.innerHTML = `
      <option value="">Kein Buch-Rahmen</option>
      <option value="Beispiel">Beispiel</option>
      <option value="Abbildung">Abbildung</option>
      <option value="Praxisfall">Praxisfall</option>
      <option value="Exkurs">Exkurs</option>
      <option value="Übung">Übung</option>
      <option value="Hinweis">Rechtlicher Hinweis</option>
    `;
    bKindSel.value = block.bookKind || '';
    bKindSel.addEventListener('change', () => { block.bookKind = bKindSel.value; scheduleAutoSave(); });
    fBKind.appendChild(bKindSel);

    const fBNum = document.createElement('div');
    fBNum.className = 'wp-insp-field';
    fBNum.innerHTML = '<label>Nummer (z. B. 1.2)</label>';
    const bNumInp = document.createElement('input');
    bNumInp.type = 'text';
    bNumInp.value = block.bookNum || '';
    bNumInp.placeholder = 'z. B. 1.2';
    bNumInp.addEventListener('input', () => { block.bookNum = bNumInp.value; scheduleAutoSave(); });
    fBNum.appendChild(bNumInp);

    const fBTitle = document.createElement('div');
    fBTitle.className = 'wp-insp-field';
    fBTitle.innerHTML = '<label>Beschriftung / Titel</label>';
    const bTitleInp = document.createElement('input');
    bTitleInp.type = 'text';
    bTitleInp.value = block.bookTitle || '';
    bTitleInp.placeholder = 'z. B. Ablauf in der Praxis';
    bTitleInp.addEventListener('input', () => { block.bookTitle = bTitleInp.value; scheduleAutoSave(); });
    fBTitle.appendChild(bTitleInp);

    const fBSource = document.createElement('div');
    fBSource.className = 'wp-insp-field';
    fBSource.innerHTML = '<label>Quelle / Fußnote (optional)</label>';
    const bSrcInp = document.createElement('input');
    bSrcInp.type = 'text';
    bSrcInp.value = block.bookSource || '';
    bSrcInp.placeholder = 'z. B. Quelle: § 42 SchulG NRW';
    bSrcInp.addEventListener('input', () => { block.bookSource = bSrcInp.value; scheduleAutoSave(); });
    fBSource.appendChild(bSrcInp);

    bookBody.append(fBKind, fBNum, fBTitle, fBSource);
    pBook.appendChild(bookBody);

    // 5. Advanced Actions
    const pAdv = document.createElement('details');
    pAdv.className = 'wp-insp-panel';
    pAdv.open = true;
    pAdv.innerHTML = `<summary>Erweitert</summary>`;
    const advBody = document.createElement('div');
    advBody.className = 'wp-insp-panel-body';

    const insBefore = document.createElement('button');
    insBefore.type = 'button';
    insBefore.className = 'sidebar-toggle';
    insBefore.textContent = '+ Block darüber einfügen';
    insBefore.addEventListener('click', () => {
      pendingInsertIndex = blockIndex;
      dom.inserterPopover.hidden = false;
      dom.inserterSearch.focus();
    });

    const insAfter = document.createElement('button');
    insAfter.type = 'button';
    insAfter.className = 'sidebar-toggle';
    insAfter.textContent = '+ Block darunter einfügen';
    insAfter.addEventListener('click', () => {
      pendingInsertIndex = blockIndex + 1;
      dom.inserterPopover.hidden = false;
      dom.inserterSearch.focus();
    });

    const actRow = document.createElement('div');
    actRow.style.cssText = 'display:flex;gap:0.4rem;';
    const dupB = document.createElement('button');
    dupB.type = 'button';
    dupB.className = 'sidebar-toggle';
    dupB.style.flex = '1';
    dupB.textContent = 'Duplizieren';
    dupB.addEventListener('click', () => {
      blocks.splice(blockIndex + 1, 0, JSON.parse(JSON.stringify(block)));
      renderBlocks(blocks);
      scheduleAutoSave();
    });
    const delB = document.createElement('button');
    delB.type = 'button';
    delB.className = 'sidebar-toggle';
    delB.style.cssText = 'flex:1;color:#B91C1C;';
    delB.textContent = 'Entfernen';
    delB.addEventListener('click', () => {
      blocks.splice(blockIndex, 1);
      renderBlocks(blocks);
      renderBlockInspector(-1);
      scheduleAutoSave();
    });
    actRow.append(dupB, delB);

    advBody.append(insBefore, insAfter, actRow);
    pAdv.appendChild(advBody);

    dom.wpInspBlock.append(pInfo, pBg, pTypo, pGate, pBook, pAdv);
  }

  function renderInlinePreview() {
    const lesson = state.cms.lessons[state.selectedLessonId];
    if (!lesson || !dom.edPreviewPane) return;

    const level = lesson.levels[state.activeLevel];
    const blocks = (level && level.blocks) || [];
    dom.edPreviewPane.innerHTML = '';

    if (blocks.length === 0) {
      dom.edPreviewPane.textContent = 'Keine Blöcke in dieser Niveaustufe vorhanden.';
      return;
    }

    blocks.forEach((b) => {
      if (b.type === 'heading' && b.text) {
        const h2 = document.createElement('h2');
        h2.textContent = b.text;
        dom.edPreviewPane.appendChild(h2);
      } else if (b.type === 'paragraph' && b.text) {
        const p = document.createElement('p');
        p.style.fontFamily = 'var(--font-reading)';
        p.textContent = b.text;
        dom.edPreviewPane.appendChild(p);
      } else if (b.type === 'callout' && b.text) {
        const d = document.createElement('div');
        d.className = 'callout-block';
        d.textContent = b.text;
        dom.edPreviewPane.appendChild(d);
      } else if (b.type === 'objectives' && b.itemsText) {
        const box = document.createElement('div');
        box.className = 'objectives-block';
        const t = document.createElement('p');
        t.className = 'objectives-title';
        t.textContent = b.title || 'Das lernst du in diesem Kapitel';
        const ul = document.createElement('ul');
        ul.className = 'objectives-list';
        b.itemsText.split('\n').map((s) => s.trim()).filter(Boolean).forEach((s) => {
          const li = document.createElement('li');
          li.textContent = s;
          ul.appendChild(li);
        });
        box.append(t, ul);
        dom.edPreviewPane.appendChild(box);
      } else if (b.type === 'definition') {
        const d = document.createElement('div');
        d.className = 'definition-block';
        d.innerHTML = '';
        const t = document.createElement('p');
        t.className = 'definition-term';
        t.textContent = `Definition · ${b.term || ''}`;
        const p = document.createElement('p');
        p.className = 'definition-text';
        p.textContent = b.text || '';
        d.append(t, p);
        dom.edPreviewPane.appendChild(d);
      } else if (b.type === 'example') {
        const d = document.createElement('div');
        d.className = 'example-block';
        const t = document.createElement('p');
        t.className = 'example-label';
        t.textContent = b.title || 'Beispiel';
        const p = document.createElement('p');
        p.className = 'example-text';
        p.textContent = b.text || '';
        d.append(t, p);
        dom.edPreviewPane.appendChild(d);
      } else if (b.type === 'formula' && b.latex) {
        const fig = document.createElement('figure');
        fig.className = 'formula-block';
        const expr = document.createElement('p');
        expr.className = 'formula-expression';
        if (window.katex) {
          window.katex.render(b.latex, expr, { displayMode: true, throwOnError: false });
        } else {
          expr.textContent = b.latex;
        }
        fig.appendChild(expr);
        dom.edPreviewPane.appendChild(fig);
      } else if (b.type === 'h5p') {
        const box = document.createElement('div');
        box.className = 'inline-h5p-block';
        const head = document.createElement('div');
        head.className = 'inline-h5p-header';
        const h3 = document.createElement('h3');
        h3.className = 'inline-h5p-title';
        h3.textContent = b.title || 'Interaktive Übung';
        const badge = document.createElement('span');
        badge.className = 'inline-h5p-badge';
        badge.textContent = b.moduleId || 'H5P';
        head.append(h3, badge);
        box.appendChild(head);
        dom.edPreviewPane.appendChild(box);
      }
    });

    if (window.renderMathInElement) {
      window.renderMathInElement(dom.edPreviewPane, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  function createInputField(labelText, value, onChange, placeholder) {
    const wrap = document.createElement('div');
    wrap.className = 'form-field';
    const label = document.createElement('label');
    label.textContent = labelText;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    if (placeholder) input.placeholder = placeholder;
    input.addEventListener('input', (e) => {
      onChange(e.target.value);
      scheduleAutoSave();
    });
    wrap.append(label, input);
    return wrap;
  }

  function markdownLightToHtml(raw) {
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

  function createRichTextField(labelText, block, htmlKey, textKey) {
    const wrap = document.createElement('div');
    wrap.className = 'form-field';
    if (labelText) {
      const lbl = document.createElement('label');
      lbl.textContent = labelText;
      wrap.appendChild(lbl);
    }

    const bar = document.createElement('div');
    bar.className = 'wp-doc-meta';
    bar.style.cssText = 'margin-bottom:0.45rem;flex-wrap:wrap;';

    const editor = document.createElement('div');
    editor.className = 'wp-inline-paragraph wp-richtext';
    editor.contentEditable = 'true';
    editor.style.cssText = 'min-height:68px;padding:0.55rem 0.75rem;border:1px solid #DCE3EC;border-radius:8px;background:#FFFFFF;outline:none;';
    if (block[htmlKey]) editor.innerHTML = block[htmlKey];
    else editor.innerHTML = markdownLightToHtml(block[textKey] || '');

    const sync = () => {
      block[htmlKey] = editor.innerHTML;
      block[textKey] = editor.textContent || '';
      scheduleAutoSave();
    };

    const makeFmt = (label, cmd, title, css) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'block-ctrl-btn';
      b.textContent = label;
      b.title = title;
      if (css) b.style.cssText = css;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => {
        editor.focus();
        document.execCommand(cmd, false, null);
        sync();
      });
      return b;
    };

    const fontSel = document.createElement('select');
    [
      { label: 'Schrift (Auswahl)', val: '' },
      { label: 'Georgia (Lehrbuch)', val: 'Georgia' },
      { label: 'Sans-Serif', val: 'Segoe UI' },
      { label: 'Palatino (Buch)', val: 'Palatino Linotype' },
      { label: 'Trebuchet', val: 'Trebuchet MS' },
      { label: 'Monospace', val: 'Consolas' }
    ].forEach((fc) => {
      const opt = document.createElement('option');
      opt.value = fc.val;
      opt.textContent = fc.label;
      if (fc.val) opt.style.fontFamily = fc.val;
      fontSel.appendChild(opt);
    });
    fontSel.addEventListener('change', (e) => {
      if (!e.target.value) return;
      editor.focus();
      document.execCommand('fontName', false, e.target.value);
      e.target.value = '';
      sync();
    });

    const sizeSel = document.createElement('select');
    sizeSel.innerHTML = '<option value="">Größe: Normal</option><option value="sm">Klein</option><option value="lg">Groß</option>';
    sizeSel.value = block.size || '';
    sizeSel.addEventListener('change', (e) => { block.size = e.target.value; scheduleAutoSave(); });

    const alignSel = document.createElement('select');
    alignSel.innerHTML = '<option value="left">Links</option><option value="center">Zentriert</option>';
    alignSel.value = block.align || 'left';
    alignSel.addEventListener('change', (e) => { block.align = e.target.value; scheduleAutoSave(); });

    bar.append(
      makeFmt('B', 'bold', 'Fett', 'font-weight:700;'),
      makeFmt('I', 'italic', 'Kursiv', 'font-style:italic;'),
      makeFmt('U', 'underline', 'Unterstrichen', 'text-decoration:underline;'),
      makeFmt('S', 'strikeThrough', 'Durchgestrichen', 'text-decoration:line-through;'),
      fontSel,
      sizeSel,
      alignSel
    );

    editor.addEventListener('input', sync);
    wrap.append(bar, editor);
    return wrap;
  }

  function createTextareaField(labelText, value, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'form-field';
    const label = document.createElement('label');
    label.textContent = labelText;

    const ta = document.createElement('textarea');
    ta.value = value;
    ta.addEventListener('input', (e) => {
      onChange(e.target.value);
      scheduleAutoSave();
    });

    const isRawCode = /code|mermaid|csv|daten|json|latex/i.test(labelText || '');
    if (!isRawCode) {
      const bar = document.createElement('div');
      bar.className = 'wp-doc-meta';
      bar.style.cssText = 'margin-bottom:0.4rem;flex-wrap:wrap;';

      const wrapSelection = (before, after) => {
        const s = ta.selectionStart;
        const e = ta.selectionEnd;
        const sel = ta.value.slice(s, e) || 'Text';
        ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
        ta.focus();
        ta.setSelectionRange(s + before.length, s + before.length + sel.length);
        onChange(ta.value);
        scheduleAutoSave();
      };

      const makeBtn = (txt, before, after, title, css) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'block-ctrl-btn';
        b.textContent = txt;
        b.title = title;
        if (css) b.style.cssText = css;
        b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => wrapSelection(before, after));
        return b;
      };

      const fontSel = document.createElement('select');
      [
        { label: 'Schrift (Auswahl)', val: '' },
        { label: 'Georgia (Lehrbuch)', val: 'Georgia' },
        { label: 'Sans-Serif', val: 'Segoe UI' },
        { label: 'Palatino (Buch)', val: 'Palatino Linotype' },
        { label: 'Trebuchet', val: 'Trebuchet MS' },
        { label: 'Monospace', val: 'Consolas' }
      ].forEach((fc) => {
        const opt = document.createElement('option');
        opt.value = fc.val;
        opt.textContent = fc.label;
        if (fc.val) opt.style.fontFamily = fc.val;
        fontSel.appendChild(opt);
      });
      fontSel.addEventListener('change', (ev) => {
        if (!ev.target.value) return;
        wrapSelection(`<span style="font-family:${ev.target.value}">`, '</span>');
        ev.target.value = '';
      });

      bar.append(
        makeBtn('B', '**', '**', 'Fett (**Text**)', 'font-weight:700;'),
        makeBtn('I', '*', '*', 'Kursiv (*Text*)', 'font-style:italic;'),
        makeBtn('U', '__', '__', 'Unterstrichen (__Text__)', 'text-decoration:underline;'),
        makeBtn('S', '~~', '~~', 'Durchgestrichen (~~Text~~)', 'text-decoration:line-through;')
      );
      wrap.append(label, bar, ta);
    } else {
      wrap.append(label, ta);
    }
    return wrap;
  }

  function saveCurrentLesson(silent) {
    const lessonId = state.selectedLessonId;
    if (!lessonId) return;

    const lesson = state.cms.lessons[lessonId];
    const targetSubjectId = dom.edSubject.value;
    const newNumber = dom.edNumber.value.trim() || '1.0';
    const newPoints = Number(dom.edPoints.value) || 0;
    const newTitle = dom.edTitle.value.trim() || 'Unbenannte Lerneinheit';

    lesson.title = newTitle;
    lesson.points = newPoints;
    lesson.chapter = `Kapitel ${newNumber}`;
    lesson.levels[state.activeLevel].summary = dom.edSummary.value.trim();

    // Update or move chapter in subjects
    const currentMeta = findChapterMeta(lessonId);
    const targetSubject = state.cms.subjects.find((s) => s.id === targetSubjectId);

    if (currentMeta && targetSubject) {
      lesson.subject = targetSubject.title;
      if (currentMeta.subject.id !== targetSubject.id) {
        currentMeta.subject.chapters = currentMeta.subject.chapters.filter((c) => c.id !== lessonId);
        targetSubject.chapters.push(currentMeta.chapter);
      }
      currentMeta.chapter.section = dom.edSection ? dom.edSection.value.trim() : '';
      const edLocked = document.getElementById('ed-locked');
      currentMeta.chapter.locked = Boolean(edLocked && edLocked.checked);
      currentMeta.chapter.number = newNumber;
      currentMeta.chapter.title = newTitle;
      currentMeta.chapter.points = newPoints;
      currentMeta.chapter.file = `cms://${lessonId}`;
    }

    const wasDraft = Boolean(currentMeta && currentMeta.chapter.status === 'draft');
    if (currentMeta) currentMeta.chapter.status = 'published';

    if (silent) {
      saveCms('Lokal zwischengespeichert', { localOnly: true });
      return;
    }

    // Save snapshot in D1 before publishing live
    try {
      fetch('/api/snapshots', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, lesson })
      }).catch(() => {});
    } catch { /* ignore */ }

    saveCms(`"${newTitle}" veröffentlicht`);
    updateLessonStatusUI();
    renderLessonPicker();
    renderSubjects();

    // Direct visual button confirmation + WordPress-style publish toast with live link
    if (dom.saveLessonBtn) {
      dom.saveLessonBtn.textContent = wasDraft ? '✓ Veröffentlicht!' : '✓ Aktualisiert!';
      dom.saveLessonBtn.style.background = '#16A34A';
      dom.saveLessonBtn.style.borderColor = '#16A34A';
      setTimeout(() => {
        dom.saveLessonBtn.style.background = '';
        dom.saveLessonBtn.style.borderColor = '';
        updateLessonStatusUI();
      }, 2200);
    }

    let toast = document.getElementById('admin-publish-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'admin-publish-toast';
      toast.style.cssText =
        'position:fixed;right:20px;bottom:20px;z-index:999;display:flex;align-items:center;gap:0.85rem;padding:0.75rem 1.05rem;background:#0F172A;color:#FFFFFF;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,0.28);font-size:0.86rem;transition:opacity 0.2s ease;';
      document.body.appendChild(toast);
    }
    toast.innerHTML =
      `<span><strong style="color:#4ADE80;">✓</strong> „${newTitle}“ ${wasDraft ? 'veröffentlicht' : 'aktualisiert'}.</span>` +
      `<a href="index.html#lektion/${encodeURIComponent(lessonId)}/${encodeURIComponent(state.activeLevel || 'basis')}" target="_blank" rel="noopener" style="color:#93C5FD;font-weight:600;text-decoration:none;white-space:nowrap;">Live ansehen →</a>`;
    toast.style.opacity = '1';
    toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => { toast.hidden = true; }, 220);
    }, 4500);
  }

  // --- H5P Modules Manager ---

  let activeH5PCategory = 'Alle';

  const H5P_ICONS = {
    'H5P.SingleChoice': '◉',
    'H5P.MultiChoice': '☑',
    'H5P.Blanks': '✎',
    'H5P.DragText': '⇄',
    'H5P.MarkTheWords': '🖍',
    'H5P.TrueFalse': '✓✗',
    'H5P.SortParagraphs': '⇅',
    'H5P.Flashcards': '🗂',
    'H5P.MemoryGame': '🧩',
    'H5P.Summary': '★',
    'H5P.Accordion': '▾',
    'H5P.Timeline': '◷',
    'H5P.DragQuestion': '◎',
    'H5P.InteractiveVideo': '▶',
    'H5P.CoursePresentation': '▣'
  };

  function renderH5PModules() {
    if (!dom.h5pGrid) return;

    const enabledCount = state.cms.enabledH5PModules.length;
    if (dom.h5pCountBadge) {
      dom.h5pCountBadge.textContent = `${enabledCount} / ${H5P_CATALOG.length} aktiv`;
    }

    if (dom.h5pFilterPills) {
      const categories = ['Alle', ...new Set(H5P_CATALOG.map((m) => m.category))];
      dom.h5pFilterPills.innerHTML = '';
      categories.forEach((cat) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `h5p-filter-pill${activeH5PCategory === cat ? ' is-active' : ''}`;
        pill.textContent = cat;
        pill.addEventListener('click', () => {
          activeH5PCategory = cat;
          renderH5PModules();
        });
        dom.h5pFilterPills.appendChild(pill);
      });
    }

    const q = (dom.h5pSearchInput ? dom.h5pSearchInput.value : '').trim().toLowerCase();
    const filtered = H5P_CATALOG.filter((mod) => {
      if (activeH5PCategory !== 'Alle' && mod.category !== activeH5PCategory) return false;
      if (!q) return true;
      return `${mod.name} ${mod.desc} ${mod.category} ${mod.id}`.toLowerCase().includes(q);
    });

    dom.h5pGrid.innerHTML = '';
    if (!filtered.length) {
      dom.h5pGrid.innerHTML = '<p class="sec-empty">Keine passenden H5P-Module gefunden.</p>';
      return;
    }

    filtered.forEach((mod) => {
      const isEnabled = state.cms.enabledH5PModules.includes(mod.id);

      const card = document.createElement('div');
      card.className = `h5p-module-card${isEnabled ? ' is-enabled' : ''}`;

      const topWrap = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'h5p-card-head';

      const icon = document.createElement('div');
      icon.className = 'h5p-icon-badge';
      icon.textContent = H5P_ICONS[mod.id] || 'H5P';

      const titleWrap = document.createElement('div');
      const name = document.createElement('h3');
      name.className = 'h5p-module-name';
      name.textContent = mod.name;

      const cat = document.createElement('span');
      cat.className = 'h5p-module-cat';
      cat.textContent = mod.category;

      titleWrap.append(name, cat);
      head.append(icon, titleWrap);

      const desc = document.createElement('p');
      desc.className = 'h5p-module-desc';
      desc.textContent = mod.desc;

      topWrap.append(head, desc);

      const footer = document.createElement('div');
      footer.className = 'h5p-card-footer';

      const statusText = document.createElement('span');
      statusText.className = 'h5p-status-text';
      statusText.textContent = isEnabled ? 'Aktiv im Editor' : 'Deaktiviert';

      const switchLabel = document.createElement('label');
      switchLabel.className = 'h5p-switch';
      switchLabel.title = isEnabled ? 'Deaktivieren' : 'Aktivieren';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isEnabled;
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          if (!state.cms.enabledH5PModules.includes(mod.id)) {
            state.cms.enabledH5PModules.push(mod.id);
          }
        } else {
          state.cms.enabledH5PModules = state.cms.enabledH5PModules.filter((id) => id !== mod.id);
        }
        saveCms(`H5P-Modul "${mod.name}" ${checkbox.checked ? 'aktiviert' : 'deaktiviert'}`);
        renderH5PModules();
        if (state.selectedLessonId) renderEditorLevel();
      });

      const slider = document.createElement('span');
      slider.className = 'h5p-switch-slider';
      switchLabel.append(checkbox, slider);

      footer.append(statusText, switchLabel);
      card.append(topWrap, footer);
      dom.h5pGrid.appendChild(card);
    });
  }

  // --- Glossary Tab ---

  let activeGlossaryLetter = 'Alle';

  function renderGlossaryTab() {
    if (!dom.glossaryList) return;
    if (!Array.isArray(state.cms.glossary)) state.cms.glossary = [];

    const all = [...state.cms.glossary].sort((a, b) =>
      String(a.term || '').localeCompare(String(b.term || ''), 'de', { sensitivity: 'base' })
    );

    if (dom.glossaryCountBadge) {
      dom.glossaryCountBadge.textContent = `${all.length} ${all.length === 1 ? 'Begriff' : 'Begriffe'}`;
    }

    if (dom.glossaryAzPills) {
      const letters = ['Alle', ...new Set(all.map((g) => (g.term || '#').trim().charAt(0).toUpperCase()))];
      if (!letters.includes(activeGlossaryLetter)) activeGlossaryLetter = 'Alle';
      dom.glossaryAzPills.innerHTML = '';
      letters.forEach((ltr) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `h5p-filter-pill${activeGlossaryLetter === ltr ? ' is-active' : ''}`;
        b.textContent = ltr;
        b.addEventListener('click', () => {
          activeGlossaryLetter = ltr;
          renderGlossaryTab();
        });
        dom.glossaryAzPills.appendChild(b);
      });
    }

    const q = (dom.glossarySearchInput ? dom.glossarySearchInput.value : '').trim().toLowerCase();
    const filtered = all.filter((g) => {
      if (activeGlossaryLetter !== 'Alle' && (g.term || '#').trim().charAt(0).toUpperCase() !== activeGlossaryLetter) {
        return false;
      }
      if (!q) return true;
      return `${g.term || ''} ${g.definition || ''} ${g.category || ''}`.toLowerCase().includes(q);
    });

    dom.glossaryList.innerHTML = '';
    if (!filtered.length) {
      dom.glossaryList.innerHTML = '<p class="sec-empty">Noch keine passenden Glossar-Einträge vorhanden.</p>';
      return;
    }

    filtered.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'sec-card';
      card.style.padding = '1rem 1.1rem';

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:0.5rem;margin-bottom:0.45rem;';

      const titleWrap = document.createElement('div');
      titleWrap.innerHTML = `
        <strong style="font-size:0.95rem;color:#0F172A;display:block;">${escapeHtml(entry.term)}</strong>
        ${entry.category ? `<span class="sec-pill is-info" style="margin-top:0.2rem;">${escapeHtml(entry.category)}</span>` : ''}
      `;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'sidebar-toggle';
      delBtn.textContent = '×';
      delBtn.title = 'Begriff entfernen';
      delBtn.addEventListener('click', () => {
        const idx = state.cms.glossary.indexOf(entry);
        if (idx !== -1) state.cms.glossary.splice(idx, 1);
        saveCms(`Glossar-Begriff "${entry.term}" entfernt`);
        renderGlossaryTab();
      });

      head.append(titleWrap, delBtn);

      const def = document.createElement('p');
      def.style.cssText = 'margin:0;font-size:0.84rem;color:#475569;line-height:1.5;';
      def.textContent = entry.definition || '';

      card.append(head, def);
      dom.glossaryList.appendChild(card);
    });
  }

  // --- Lesson Snapshots (Version History) ---

  async function loadLessonSnapshots() {
    if (!dom.lessonHistoryList || !state.selectedLessonId) return;
    dom.lessonHistoryList.innerHTML = '<p class="sec-empty">Lade Versions-Historie …</p>';
    try {
      const res = await fetch(`/api/snapshots?lessonId=${encodeURIComponent(state.selectedLessonId)}`, {
        credentials: 'same-origin'
      });
      if (!res.ok) {
        dom.lessonHistoryList.innerHTML = '<p class="sec-empty">Versions-Historie nur mit aktiver Cloudflare-D1-API verfügbar.</p>';
        return;
      }
      const data = await res.json();
      const snaps = data.snapshots || [];
      if (!snaps.length) {
        dom.lessonHistoryList.innerHTML = '<p class="sec-empty">Noch keine gespeicherten Snapshots für diese Lerneinheit. Beim nächsten Klick auf „Veröffentlichen“ wird automatisch ein Snapshot angelegt.</p>';
        return;
      }
      dom.lessonHistoryList.innerHTML = '';
      snaps.forEach((s) => {
        const row = document.createElement('div');
        row.className = 'sec-list-row';
        const dt = s.created_at ? new Date(s.created_at).toLocaleString('de-DE') : '';
        row.innerHTML = `
          <div>
            <strong style="color:#0F172A;">${escapeHtml(s.title || 'Ohne Titel')}</strong>
            <div style="font-size:0.78rem;color:#64748B;">${escapeHtml(dt)} · ${s.block_count} Blöcke</div>
          </div>
        `;
        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'sidebar-toggle';
        restoreBtn.textContent = 'Wiederherstellen';
        restoreBtn.addEventListener('click', async () => {
          const ok = await showModal({
            title: 'Version wiederherstellen?',
            message: `Möchtest du den Stand vom ${dt} (${s.block_count} Blöcke) in den Editor laden?`,
            confirmLabel: 'Wiederherstellen',
            danger: false
          });
          if (!ok) return;
          const sRes = await fetch(`/api/snapshots?id=${s.id}`, { credentials: 'same-origin' });
          if (sRes.ok) {
            const sJson = await sRes.json();
            if (sJson && sJson.snapshot) {
              state.cms.lessons[state.selectedLessonId] = sJson.snapshot;
              openLessonInEditor(state.selectedLessonId, true);
              saveCms('Frühere Version wiederhergestellt (noch nicht veröffentlicht)', { localOnly: true });
              dom.lessonHistoryPanel.hidden = true;
            }
          }
        });
        row.appendChild(restoreBtn);
        dom.lessonHistoryList.appendChild(row);
      });
    } catch {
      dom.lessonHistoryList.innerHTML = '<p class="sec-empty">Versions-Historie lokal nicht erreichbar.</p>';
    }
  }

  // --- Learning Analytics Tab ---

  let lastAnalyticsData = null;

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return `${s} Sek.`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m} Min.${rem ? ` ${rem} Sek.` : ''}`;
  }

  function getLessonTitleById(id) {
    const l = state.cms && state.cms.lessons && state.cms.lessons[id];
    return (l && l.title) || id;
  }

  function buildDailySvgChart(daily) {
    if (!daily || !daily.length) {
      return '<p class="sec-empty">Noch keine täglichen Aktivitäten erfasst.</p>';
    }
    const w = 480;
    const h = 155;
    const padX = 24;
    const padY = 18;
    const maxVal = Math.max(1, ...daily.map((d) => Math.max(d.views || 0, d.completions || 0)));
    const stepX = daily.length > 1 ? (w - padX * 2) / (daily.length - 1) : 0;

    const pts = (key) =>
      daily.map((d, i) => {
        const x = padX + i * stepX;
        const y = h - padY - ((Number(d[key]) || 0) / maxVal) * (h - padY * 2);
        return [x, y];
      });

    const vPts = pts('views');
    const cPts = pts('completions');
    const toPath = (p) => p.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
    const areaPath = `${toPath(vPts)} L${vPts[vPts.length - 1][0].toFixed(1)},${h - padY} L${vPts[0][0].toFixed(1)},${h - padY} Z`;

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
        <defs>
          <linearGradient id="anGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1D4ED8" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#1D4ED8" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#anGrad)"/>
        <path d="${toPath(vPts)}" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/>
        <path d="${toPath(cPts)}" fill="none" stroke="#16A34A" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round"/>
        ${vPts.map((pt, i) => `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="3" fill="#1D4ED8"><title>${daily[i].day}: ${daily[i].views} Aufrufe, ${daily[i].completions} Abschlüsse</title></circle>`).join('')}
      </svg>
      <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:#64748B;margin-top:0.35rem;">
        <span>${escapeHtml(daily[0].day)}</span>
        <span><span style="color:#1D4ED8;font-weight:700;">● Aufrufe</span> · <span style="color:#16A34A;font-weight:700;">● Abschlüsse</span></span>
        <span>${escapeHtml(daily[daily.length - 1].day)}</span>
      </div>
    `;
  }

  function buildEvalRadarSvg(c, r, p, g) {
    const cx = 110;
    const cy = 95;
    const maxR = 66;
    const norm = (v) => Math.max(0.08, Math.min(1, Number(v || 0) / 5)) * maxR;
    const pts = [
      [cx, cy - norm(c)], // top: Verständlichkeit
      [cx + norm(r), cy], // right: Praxisrelevanz
      [cx, cy + norm(p)], // bottom: Anspruch
      [cx - norm(g), cy]  // left: Lernzuwachs
    ];
    const poly = pts.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
    const rings = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const rr = maxR * f;
        return `<polygon points="${cx},${cy - rr} ${cx + rr},${cy} ${cx},${cy + rr} ${cx - rr},${cy}" fill="none" stroke="#E2E8F0" stroke-width="1"/>`;
      })
      .join('');
    return `
      <svg viewBox="0 0 220 190" style="width:200px;max-width:100%;height:auto;display:block;margin:0 auto;">
        ${rings}
        <line x1="${cx}" y1="${cy - maxR}" x2="${cx}" y2="${cy + maxR}" stroke="#CBD5E1" stroke-width="1"/>
        <line x1="${cx - maxR}" y1="${cy}" x2="${cx + maxR}" y2="${cy}" stroke="#CBD5E1" stroke-width="1"/>
        <polygon points="${poly}" fill="rgba(29,78,216,0.18)" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/>
        ${pts.map((pt) => `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="3.5" fill="#1D4ED8"/>`).join('')}
        <text x="${cx}" y="16" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">Verständlichkeit</text>
        <text x="214" y="${cy + 3}" text-anchor="end" font-size="10" font-weight="700" fill="#475569">Praxis</text>
        <text x="${cx}" y="182" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">Anspruch</text>
        <text x="6" y="${cy + 3}" text-anchor="start" font-size="10" font-weight="700" fill="#475569">Lernzuwachs</text>
      </svg>
    `;
  }

  async function renderAnalyticsTab() {
    if (!dom.anKpis) return;
    dom.anKpis.innerHTML = '<p class="sec-empty">Lade Learning Analytics …</p>';

    try {
      const res = await fetch('/api/analytics', { credentials: 'same-origin' });
      if (!res.ok) {
        dom.anKpis.innerHTML = '<p class="sec-empty">Analytics-API nur mit aktiver Cloudflare-Pages-API verfügbar.</p>';
        return;
      }
      const data = await res.json();
      lastAnalyticsData = data;

      // Populate subject filter dropdown once / keep selection
      if (dom.anSubjectFilter && state.cms && Array.isArray(state.cms.subjects)) {
        const curSel = dom.anSubjectFilter.value || 'all';
        dom.anSubjectFilter.innerHTML = '<option value="all">Alle Fächer</option>';
        state.cms.subjects.forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = s.title;
          dom.anSubjectFilter.appendChild(opt);
        });
        dom.anSubjectFilter.value = state.cms.subjects.some((s) => s.id === curSel) ? curSel : 'all';
      }

      const selectedSubjId = dom.anSubjectFilter ? dom.anSubjectFilter.value : 'all';
      const subjectChapters =
        !state.cms || !Array.isArray(state.cms.subjects)
          ? []
          : selectedSubjId === 'all'
          ? state.cms.subjects.flatMap((s) => s.chapters || [])
          : ((state.cms.subjects.find((s) => s.id === selectedSubjId) || {}).chapters || []);

      if (dom.anLessonFilter) {
        const curLess = dom.anLessonFilter.value || 'all';
        dom.anLessonFilter.innerHTML = '<option value="all">Alle Lerneinheiten</option>';
        subjectChapters.forEach((c) => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = `${c.number ? c.number + ' ' : ''}${c.title}`;
          dom.anLessonFilter.appendChild(opt);
        });
        dom.anLessonFilter.value = subjectChapters.some((c) => c.id === curLess) ? curLess : 'all';
      }

      const selectedLessonId = dom.anLessonFilter ? dom.anLessonFilter.value : 'all';
      const allowedLessonIds =
        selectedLessonId !== 'all'
          ? new Set([selectedLessonId])
          : selectedSubjId === 'all'
          ? null
          : new Set(subjectChapters.map((c) => c.id));

      const lessons = (data.lessons || []).filter((l) => !allowedLessonIds || allowedLessonIds.has(l.lesson_id));
      const blocks = (data.blocks || []).filter((b) => !allowedLessonIds || allowedLessonIds.has(b.lesson_id));
      const daily = data.daily || [];
      const evals = (data.evaluations || []).filter((e) => !allowedLessonIds || allowedLessonIds.has(e.lesson_id));

      const totalViews = lessons.reduce((s, l) => s + Number(l.views || 0), 0);
      const totalCompletions = lessons.reduce((s, l) => s + Number(l.completions || 0), 0);
      const avgCompletionPct = totalViews > 0 ? Math.round((totalCompletions / totalViews) * 100) : 0;
      const totalTime = lessons.reduce((s, l) => s + Number(l.total_time_sec || 0), 0);
      const totalTimeSamples = lessons.reduce((s, l) => s + Number(l.time_samples || 0), 0);
      const avgSec = totalTimeSamples > 0 ? Math.round(totalTime / totalTimeSamples) : 0;

      const avgDim = (key) =>
        evals.length ? evals.reduce((s, e) => s + Number(e[key] || 0), 0) / evals.length : 0;
      const dClarity = avgDim('clarity');
      const dRelevance = avgDim('relevance');
      const dPacing = avgDim('pacing');
      const dGain = avgDim('gain');
      const qualityIdx = evals.length ? (dClarity + dRelevance + dPacing + dGain) / 4 : 0;

      // Smart Didactic Insights
      const insights = [];
      if (evals.length > 0 && qualityIdx < 3.5) {
        insights.push({ level: 'warn', text: `Der Gesamt-Qualitätsindex liegt bei ${qualityIdx.toFixed(1)} / 5,0 — prüfe die niedrigste Dimension im Qualitätsprofil.` });
      }
      if (evals.length > 0 && dClarity > 0 && dClarity < 3.5) {
        insights.push({ level: 'warn', text: `Verständlichkeit liegt bei Ø ${dClarity.toFixed(1)} / 5,0 — kürzere Absätze oder Beispiele könnten helfen.` });
      }
      const hardBlocks = blocks.filter((b) => Number(b.attempts) >= 3 && Number(b.solves) / Number(b.attempts) < 0.55);
      if (hardBlocks.length) {
        insights.push({ level: 'warn', text: `${hardBlocks.length} Stolperstein-Übung(en) mit unter 55 % Erfolgsquote erkannt — Tipps oder Hilfestellungen prüfen.` });
      }
      if (!insights.length) {
        insights.push({
          level: 'ok',
          text: totalViews > 0
            ? 'Alle Kennzahlen im grünen Bereich — keine akuten Stolpersteine oder Qualitäts-Warnungen erkannt.'
            : 'Noch keine Nutzungsdaten vorhanden — sobald Lernende Kapitel öffnen oder evaluieren, erscheinen hier automatische Didaktik-Hinweise.'
        });
      }

      dom.anInsights.innerHTML = insights
        .map(
          (ins) => `
          <div style="padding:0.7rem 1rem;border-radius:11px;font-size:0.86rem;font-weight:500;background:${ins.level === 'warn' ? '#FFFBEB' : '#F0FDF4'};border:1px solid ${ins.level === 'warn' ? '#FDE68A' : '#BBF7D0'};color:${ins.level === 'warn' ? '#92400E' : '#166534'};">
            <strong>Didaktik-Berater:</strong> ${escapeHtml(ins.text)}
          </div>`
        )
        .join('');

      // 4 KPI Cards
      dom.anKpis.innerHTML = [
        { icon: '👁', label: 'Lektions-Aufrufe', val: String(totalViews), sub: `${totalCompletions} Abschlüsse` },
        { icon: '✓', label: 'Abschlussquote', val: `${avgCompletionPct} %`, sub: 'über alle Kapitel' },
        { icon: '★', label: 'Qualitäts-Index', val: evals.length ? `${qualityIdx.toFixed(1)} / 5` : '—', sub: `${evals.length} Evaluation(en)` },
        { icon: '⏱', label: 'Ø Verweildauer', val: avgSec ? formatDuration(avgSec) : '—', sub: 'aktive Lesezeit' }
      ]
        .map(
          (k) => `
          <div class="sec-stat-card">
            <div class="sec-stat-icon">${k.icon}</div>
            <div class="sec-stat-body">
              <div class="sec-stat-label" style="font-size:0.78rem;color:#64748B;">${escapeHtml(k.label)}</div>
              <div style="font-size:1.3rem;font-weight:800;color:#0F172A;line-height:1.25;">${escapeHtml(k.val)}</div>
              <div class="sec-stat-detail">${escapeHtml(k.sub)}</div>
            </div>
          </div>`
        )
        .join('');

      // Daily Chart
      dom.anDailyChart.innerHTML = buildDailySvgChart(daily);

      // 4-Dimension Kirkpatrick Profile + Radar SVG
      if (!evals.length) {
        dom.anEvalProfile.innerHTML = '<p class="sec-empty">Noch keine Evaluationen abgegeben.</p>';
      } else {
        const dims = [
          { label: 'Verständlichkeit & Struktur', val: dClarity },
          { label: 'Praxisrelevanz (Transfer)', val: dRelevance },
          { label: 'Anspruch & Tempo', val: dPacing },
          { label: 'Lernzuwachs', val: dGain }
        ];
        const barsHtml = dims
          .map((d) => {
            const pct = Math.round((d.val / 5) * 100);
            const color = d.val >= 4 ? '#16A34A' : d.val >= 3.2 ? '#1D4ED8' : '#D97706';
            return `
              <div style="margin-bottom:0.65rem;">
                <div style="display:flex;justify-content:space-between;font-size:0.81rem;margin-bottom:0.2rem;">
                  <strong style="color:#0F172A;">${escapeHtml(d.label)}</strong>
                  <span style="font-weight:700;color:${color};">${d.val.toFixed(1)} / 5</span>
                </div>
                <div style="height:7px;background:#F1F5F9;border-radius:999px;overflow:hidden;">
                  <div style="width:${pct}%;height:100%;background:${color};border-radius:999px;"></div>
                </div>
              </div>`;
          })
          .join('');
        dom.anEvalProfile.innerHTML = `
          <div style="display:grid;grid-template-columns:190px 1fr;gap:1rem;align-items:center;">
            ${buildEvalRadarSvg(dClarity, dRelevance, dPacing, dGain)}
            <div>${barsHtml}</div>
          </div>`;
      }

      // Course Drop-off Funnel
      if (dom.anFunnelView && state.cms && Array.isArray(state.cms.subjects)) {
        const viewsMap = {};
        lessons.forEach((l) => (viewsMap[l.lesson_id] = Number(l.views || 0)));
        const funnelSubjects =
          selectedSubjId === 'all'
            ? state.cms.subjects
            : state.cms.subjects.filter((s) => s.id === selectedSubjId);
        const funnelChapters = funnelSubjects.flatMap((s) => s.chapters || []);
        const maxViews = Math.max(1, ...funnelChapters.map((c) => viewsMap[c.id] || 0));

        if (!funnelChapters.length || totalViews === 0) {
          dom.anFunnelView.innerHTML = '<p class="sec-empty">Sobald Lernende Kapitel öffnen, erscheint hier der Abbruch-Trichter.</p>';
        } else {
          let prevViews = null;
          dom.anFunnelView.innerHTML = funnelChapters
            .map((ch) => {
              const v = viewsMap[ch.id] || 0;
              const pct = Math.round((v / maxViews) * 100);
              let dropHtml = '';
              if (prevViews !== null && prevViews > 0 && v < prevViews) {
                const drop = Math.round(((prevViews - v) / prevViews) * 100);
                if (drop >= 10) {
                  dropHtml = `<span class="sec-pill ${drop >= 35 ? 'is-danger' : 'is-warn'}" style="margin-left:0.45rem;">-${drop} % Drop-off</span>`;
                }
              }
              prevViews = v;
              return `
                <div style="margin-bottom:0.65rem;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.83rem;margin-bottom:0.25rem;">
                    <span><strong style="color:#0F172A;">${escapeHtml(ch.number ? ch.number + ' ' : '')}${escapeHtml(ch.title)}</strong>${dropHtml}</span>
                    <span style="font-weight:700;color:#1D4ED8;">${v} Aufrufe</span>
                  </div>
                  <div style="height:10px;background:#F1F5F9;border-radius:999px;overflow:hidden;">
                    <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#1D4ED8 0%,#3B82F6 100%);border-radius:999px;transition:width 0.4s ease;"></div>
                  </div>
                </div>`;
            })
            .join('');
        }
      }

      // Lesson Performance & Funnel Table
      if (!lessons.length) {
        dom.anLessonsTable.innerHTML = '<p class="sec-empty">Noch keine Lektions-Daten erfasst.</p>';
      } else {
        const evalByLesson = {};
        evals.forEach((e) => {
          if (!evalByLesson[e.lesson_id]) evalByLesson[e.lesson_id] = [];
          evalByLesson[e.lesson_id].push((e.clarity + e.relevance + e.pacing + e.gain) / 4);
        });
        dom.anLessonsTable.innerHTML = `
          <table class="sec-table">
            <thead>
              <tr>
                <th>Lerneinheit</th>
                <th>Aufrufe</th>
                <th>Abschlüsse</th>
                <th>Quote</th>
                <th>Ø Lesezeit</th>
                <th>Ø Scroll</th>
                <th>Qualität</th>
              </tr>
            </thead>
            <tbody>
              ${lessons
                .map((l) => {
                  const pct = l.views > 0 ? Math.min(100, Math.round((l.completions / l.views) * 100)) : 0;
                  const lSec = l.time_samples > 0 ? Math.round(l.total_time_sec / l.time_samples) : 0;
                  const lScroll = l.scroll_samples > 0 ? Math.round(l.total_scroll_pct / l.scroll_samples) : 0;
                  const evList = evalByLesson[l.lesson_id] || [];
                  const qAvg = evList.length ? (evList.reduce((a, b) => a + b, 0) / evList.length).toFixed(1) : '—';
                  return `
                    <tr data-an-lesson="${escapeHtml(l.lesson_id)}" style="cursor:pointer;" title="Klicken für Detail-Ansicht dieser Lerneinheit">
                      <td><strong>${escapeHtml(getLessonTitleById(l.lesson_id))}</strong></td>
                      <td>${l.views}</td>
                      <td>${l.completions}</td>
                      <td><span class="sec-pill ${pct >= 70 ? 'is-ok' : pct >= 40 ? 'is-info' : 'is-warn'}">${pct} %</span></td>
                      <td>${lSec ? formatDuration(lSec) : '—'}</td>
                      <td>${lScroll ? `${lScroll} %` : '—'}</td>
                      <td><strong>${qAvg}</strong></td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>`;
        dom.anLessonsTable.querySelectorAll('tr[data-an-lesson]').forEach((tr) => {
          tr.addEventListener('click', () => {
            if (dom.anLessonFilter) {
              dom.anLessonFilter.value = tr.dataset.anLesson;
              renderAnalyticsTab();
            }
          });
        });
      }

      // Stumbling Blocks
      if (!blocks.length) {
        dom.anBlocksList.innerHTML = '<p class="sec-empty">Noch keine Übungs-Versuche protokolliert.</p>';
      } else {
        dom.anBlocksList.innerHTML = blocks
          .slice(0, 10)
          .map((b) => {
            const rate = b.attempts > 0 ? Math.round((b.solves / b.attempts) * 100) : 0;
            return `
              <div class="sec-list-row">
                <div>
                  <strong style="font-size:0.86rem;color:#0F172A;">${escapeHtml(getLessonTitleById(b.lesson_id))}</strong>
                  <div style="font-size:0.76rem;color:#64748B;">${escapeHtml(b.block_key)} · ${b.attempts} Versuche</div>
                </div>
                <span class="sec-pill ${rate >= 70 ? 'is-ok' : rate >= 45 ? 'is-warn' : 'is-danger'}">${rate} % gelöst</span>
              </div>`;
          })
          .join('');
      }

      // Anonymous Comments
      const withComments = evals.filter((e) => e.comment && e.comment.trim());
      if (!withComments.length) {
        dom.anCommentsList.innerHTML = '<p class="sec-empty">Noch keine Freitext-Rückmeldungen vorhanden.</p>';
      } else {
        dom.anCommentsList.innerHTML = '';
        withComments.slice(0, 15).forEach((ev) => {
          const row = document.createElement('div');
          row.className = 'sec-list-row';
          const avg = ((ev.clarity + ev.relevance + ev.pacing + ev.gain) / 4).toFixed(1);
          row.innerHTML = `
            <div style="flex:1;min-width:0;">
              <div style="font-size:0.78rem;color:#64748B;margin-bottom:0.2rem;">
                <strong style="color:#0F172A;">${escapeHtml(getLessonTitleById(ev.lesson_id))}</strong> · Ø ${avg}/5
              </div>
              <div style="font-size:0.85rem;color:#1E293B;line-height:1.45;">„${escapeHtml(ev.comment)}“</div>
            </div>
          `;
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'sidebar-toggle';
          del.textContent = '×';
          del.title = 'Kommentar löschen';
          del.addEventListener('click', async () => {
            await fetch(`/api/analytics?evalId=${ev.id}`, { method: 'DELETE', credentials: 'same-origin' });
            renderAnalyticsTab();
          });
          row.appendChild(del);
          dom.anCommentsList.appendChild(row);
        });
      }
    } catch {
      dom.anKpis.innerHTML = '<p class="sec-empty">Analytics-API lokal nicht erreichbar.</p>';
    }
  }

  // --- Security Tab ---

  async function renderSecurityTab() {
    if (!dom.secStatusGrid) return;
    dom.secStatusGrid.innerHTML = '<p style="color:#64748B;font-size:0.9rem;">Lade Sicherheitsstatus …</p>';

    try {
      const res = await fetch('/api/security', { credentials: 'same-origin' });
      if (!res.ok) {
        dom.secStatusGrid.innerHTML = '<p style="color:#B91C1C;font-size:0.9rem;">Sicherheitsstatus nur mit aktiver Cloudflare-Pages-API verfügbar.</p>';
        return;
      }
      const data = await res.json();
      const s = data.status || {};

      const cards = [
        { icon: '🔑', label: 'Admin-Passwort', ok: s.adminPasswordSet, detail: s.adminPasswordSet ? 'In Cloudflare aktiv' : 'Nicht gesetzt!' },
        { icon: '🛡️', label: 'Zero-Trust Session', ok: s.zeroTrustFingerprint, detail: `HttpOnly · Device/Geo · v${data.config?.sessionVersion || 1}` },
        { icon: '🕸️', label: 'Smart Shield', ok: s.smartShieldHoneypot, detail: 'Honeypot + 24h Auto-Ban' },
        { icon: '🔒', label: 'DB-Tresor', ok: !s.dbFrozen, detail: s.dbFrozen ? 'Eingefroren (Read-Only)' : 'Normalbetrieb (Schreibbar)' },
        { icon: '🧹', label: 'XSS & Injection-Filter', ok: s.deepInjectionFilter, detail: 'Deep-Sanitizer + CSP aktiv' },
        { icon: '⚡', label: 'Brute-Force & CSRF', ok: s.rateLimiting && s.csrfOriginCheck, detail: '5 Versuche/15 Min. · Same-Origin' }
      ];

      const bans = data.bans || [];
      const attempts = data.attempts || [];
      const events = data.events || [];
      const activeBans = bans.filter((b) => Number(b.banned_until_ms || 0) > Date.now()).length;

      if (dom.secHero) {
        const hasWarn = !s.adminPasswordSet || s.dbFrozen;
        dom.secHero.className = `sec-hero${hasWarn ? ' is-warn' : ''}`;
        dom.secHero.innerHTML = `
          <div class="sec-hero-left">
            <div class="sec-shield-badge">${hasWarn ? '⚠' : '✓'}</div>
            <div>
              <h2 class="sec-hero-title">${s.dbFrozen ? 'DB-Tresor aktiv — Schreibzugriffe eingefroren' : hasWarn ? 'Sicherheits-Hinweis prüfen' : 'System geschützt — Alle Schutzmodule aktiv'}</h2>
              <p class="sec-hero-sub">Zero-Trust-Session v${data.config?.sessionVersion || 1} · Cloudflare D1 &amp; Edge-Schutz online</p>
            </div>
          </div>
          <div class="sec-hero-kpis">
            <div class="sec-kpi"><strong>${activeBans}</strong><span>Gebannte IPs</span></div>
            <div class="sec-kpi"><strong>${attempts.length}</strong><span>Fehlversuche</span></div>
            <div class="sec-kpi"><strong>${events.length}</strong><span>Log-Einträge</span></div>
          </div>
        `;
      }

      if (dom.secFreezeBtn) {
        dom.secFreezeBtn.textContent = s.dbFrozen ? 'Entsperren (Aktiv)' : 'Einfrieren';
      }

      dom.secStatusGrid.innerHTML = cards
        .map(
          (c) => `
          <div class="sec-stat-card${c.ok ? '' : ' is-warn'}">
            <div class="sec-stat-icon">${c.icon}</div>
            <div class="sec-stat-body">
              <div class="sec-stat-top">
                <span class="sec-stat-label">${escapeHtml(c.label)}</span>
                <span class="sec-dot${c.ok ? '' : ' is-warn'}" title="${c.ok ? 'Aktiv' : 'Warnung'}"></span>
              </div>
              <div class="sec-stat-detail">${escapeHtml(c.detail)}</div>
            </div>
          </div>`
        )
        .join('');

      if (dom.secBansList) {
        if (!bans.length) {
          dom.secBansList.innerHTML = '<p class="sec-empty">Keine verdächtigen IPs oder Honeypot-Treffer erkannt.</p>';
        } else {
          dom.secBansList.innerHTML = '';
          bans.forEach((b) => {
            const row = document.createElement('div');
            row.className = 'sec-list-row';
            const isBanned = Number(b.banned_until_ms || 0) > Date.now();
            row.innerHTML = `
              <div>
                <span class="sec-ip-chip">${escapeHtml(b.ip)}</span>
                <span class="sec-pill ${isBanned ? 'is-danger' : 'is-warn'}" style="margin-left:0.4rem;">
                  Score ${b.score}${isBanned ? ' · Gebannt' : ''}
                </span>
                <div style="font-size:0.78rem;color:#64748B;margin-top:0.2rem;">${escapeHtml(b.reason || '')}</div>
              </div>
            `;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sidebar-toggle';
            btn.textContent = 'Entbannen';
            btn.addEventListener('click', async () => {
              await fetch('/api/security', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'unban_ip', ip: b.ip })
              });
              renderSecurityTab();
            });
            row.appendChild(btn);
            dom.secBansList.appendChild(row);
          });
        }
      }

      if (!attempts.length) {
        dom.secAttemptsList.innerHTML = '';
      } else {
        dom.secAttemptsList.innerHTML = '';
        attempts.forEach((a) => {
          const row = document.createElement('div');
          row.className = 'sec-list-row';
          const blocked = Number(a.attempts) >= 5;
          row.innerHTML = `
            <div>
              <span class="sec-ip-chip">${escapeHtml(a.ip)}</span>
              <span class="sec-pill ${blocked ? 'is-danger' : 'is-warn'}" style="margin-left:0.4rem;">
                ${a.attempts} Fehlversuch(e)${blocked ? ' · Gesperrt' : ''}
              </span>
            </div>
          `;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sidebar-toggle';
          btn.textContent = 'Entsperren';
          btn.addEventListener('click', async () => {
            await fetch('/api/security', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'unblock_ip', ip: a.ip })
            });
            renderSecurityTab();
          });
          row.appendChild(btn);
          dom.secAttemptsList.appendChild(row);
        });
      }

      if (!events.length) {
        dom.secEventsList.innerHTML = '<p class="sec-empty">Noch keine Sicherheits-Ereignisse protokolliert.</p>';
      } else {
        const eventLabels = {
          login_success: ['Login erfolgreich', 'is-ok'],
          login_failed: ['Login fehlgeschlagen', 'is-danger'],
          rate_limited: ['Brute-Force gesperrt', 'is-danger'],
          origin_blocked: ['CSRF blockiert', 'is-danger'],
          payload_blocked: ['Payload zu groß', 'is-warn'],
          smart_shield_ban: ['Smart-Shield Ban', 'is-danger'],
          threat_detected: ['Verdacht erkannt', 'is-warn'],
          panic_logout: ['Panic-Logout', 'is-warn'],
          db_frozen: ['DB-Tresor aktiv', 'is-warn'],
          db_unfrozen: ['DB-Tresor gelöst', 'is-ok'],
          logout: ['Abgemeldet', 'is-info'],
          ip_unblocked: ['IP entsperrt', 'is-ok'],
          ip_unbanned: ['IP entbannt', 'is-ok']
        };
        dom.secEventsList.innerHTML = `
          <table class="sec-table">
            <thead>
              <tr>
                <th>Zeit</th>
                <th>Ereignis</th>
                <th>IP-Adresse</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${events
                .map((ev) => {
                  const dt = ev.created_at ? new Date(ev.created_at).toLocaleString('de-DE') : '';
                  const [label, cls] = eventLabels[ev.event_type] || [ev.event_type, 'is-info'];
                  return `
                    <tr>
                      <td style="white-space:nowrap;color:#64748B;">${escapeHtml(dt)}</td>
                      <td style="white-space:nowrap;"><span class="sec-pill ${cls}">${escapeHtml(label)}</span></td>
                      <td><span class="sec-ip-chip">${escapeHtml(ev.ip)}</span></td>
                      <td>${escapeHtml(ev.detail)}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>`;
        dom.anLessonsTable.querySelectorAll('tr[data-an-lesson]').forEach((tr) => {
          tr.addEventListener('click', () => {
            if (dom.anLessonFilter) {
              dom.anLessonFilter.value = tr.dataset.anLesson;
              renderAnalyticsTab();
            }
          });
        });
      }
    } catch {
      dom.secStatusGrid.innerHTML = '<p style="color:#64748B;font-size:0.9rem;">Sicherheits-API lokal nicht erreichbar.</p>';
    }
  }

  // --- Auth Gate ---

  function showAdminApp() {
    if (dom.loginGate) dom.loginGate.hidden = true;
    if (dom.adminHeader) dom.adminHeader.hidden = false;
    if (dom.adminShell) dom.adminShell.hidden = false;
  }

  async function ensureAdminAuth() {
    // Clean up any legacy plaintext tokens from browser storage
    try {
      sessionStorage.removeItem('kompendium_admin_token');
      localStorage.removeItem('kompendium_admin_token');
    } catch { /* ignore */ }

    try {
      const res = await fetch('/api/auth', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.authenticated) {
          showAdminApp();
          return;
        }
      } else {
        // Local dev without Pages Functions
        showAdminApp();
        return;
      }
    } catch {
      // Offline / local dev without API
      showAdminApp();
      return;
    }

    if (dom.loginGate) dom.loginGate.hidden = false;
    if (dom.loginPassword) dom.loginPassword.focus();

    return new Promise((resolve) => {
      dom.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwd = (dom.loginPassword.value || '').trim();
        if (!pwd) return;

        dom.loginSubmit.disabled = true;
        dom.loginError.hidden = true;
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pwd })
          });
          if (res.ok) {
            dom.loginPassword.value = '';
            showAdminApp();
            resolve();
            return;
          }
          let msg = 'Falsches Passwort. Bitte versuche es erneut.';
          try {
            const errJson = await res.json();
            if (errJson && errJson.error) msg = errJson.error;
          } catch { /* ignore */ }
          dom.loginError.textContent = msg;
          dom.loginError.hidden = false;
          dom.loginPassword.value = '';
          dom.loginPassword.focus();
        } catch {
          dom.loginError.textContent = 'Verbindung zum Server fehlgeschlagen.';
          dom.loginError.hidden = false;
        } finally {
          dom.loginSubmit.disabled = false;
        }
      });
    });
  }

  // --- Init ---

  async function init() {
    await ensureAdminAuth();

    try {
      let remoteCms = null;
      try {
        const apiRes = await fetch('/api/cms', { credentials: 'same-origin' });
        if (apiRes.ok) {
          const json = await apiRes.json();
          if (json && json.ok && json.data && Array.isArray(json.data.subjects)) {
            remoteCms = json.data;
          }
        }
      } catch {
        // Fallback to localStorage
      }

      if (remoteCms) {
        state.cms = remoteCms;
        localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state.cms));
        dom.saveStatus.textContent = 'Aus Cloudflare D1 geladen';
      } else {
        const stored = localStorage.getItem(CMS_STORAGE_KEY);
        state.cms = stored ? JSON.parse(stored) : await seedCmsFromFiles();
        if (!stored) saveCms('Standardinhalte geladen');
      }
    } catch {
      state.cms = await seedCmsFromFiles();
    }

    if (dom.adminLogoutBtn) {
      dom.adminLogoutBtn.addEventListener('click', async () => {
        try {
          await fetch('/api/auth', { method: 'DELETE', credentials: 'same-origin' });
        } catch { /* ignore */ }
        window.location.reload();
      });
    }

    if (dom.h5pSearchInput) {
      dom.h5pSearchInput.addEventListener('input', () => renderH5PModules());
    }
    if (dom.h5pEnableAllBtn) {
      dom.h5pEnableAllBtn.addEventListener('click', () => {
        state.cms.enabledH5PModules = H5P_CATALOG.map((m) => m.id);
        saveCms('Alle H5P-Module aktiviert');
        renderH5PModules();
        if (state.selectedLessonId) renderEditorLevel();
      });
    }

    if (dom.wpInspector) {
      dom.wpInspector.querySelectorAll('[data-insp-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          switchInspectorTab(btn.dataset.inspTab);
          if (btn.dataset.inspTab === 'block') {
            renderBlockInspector(typeof state.selectedBlockIndex === 'number' ? state.selectedBlockIndex : -1);
          } else {
            renderDocInspector();
          }
        });
      });
    }

    if (dom.glossaryForm) {
      dom.glossaryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const term = (dom.glossaryTermInput.value || '').trim();
        const definition = (dom.glossaryDefInput.value || '').trim();
        const category = (dom.glossaryCatInput.value || '').trim();
        if (!term || !definition) return;
        if (!Array.isArray(state.cms.glossary)) state.cms.glossary = [];
        state.cms.glossary.push({ term, definition, category });
        dom.glossaryTermInput.value = '';
        dom.glossaryDefInput.value = '';
        dom.glossaryCatInput.value = '';
        saveCms(`Glossar-Begriff "${term}" gespeichert`);
        renderGlossaryTab();
      });
    }
    if (dom.glossarySearchInput) {
      dom.glossarySearchInput.addEventListener('input', () => renderGlossaryTab());
    }
    if (dom.lessonHistoryBtn && dom.lessonHistoryPanel) {
      dom.lessonHistoryBtn.addEventListener('click', () => {
        const open = dom.lessonHistoryPanel.hidden;
        dom.lessonHistoryPanel.hidden = !open;
        if (open) loadLessonSnapshots();
      });
    }
    if (dom.lessonHistoryClose && dom.lessonHistoryPanel) {
      dom.lessonHistoryClose.addEventListener('click', () => {
        dom.lessonHistoryPanel.hidden = true;
      });
    }

    if (dom.anSubjectFilter) {
      dom.anSubjectFilter.addEventListener('change', () => {
        if (dom.anLessonFilter) dom.anLessonFilter.value = 'all';
        const sVal = dom.anSubjectFilter.value || 'all';
        const nextHash = sVal === 'all' ? '#analytics' : `#analytics/${encodeURIComponent(sVal)}/all`;
        history.replaceState(null, '', nextHash);
        renderAnalyticsTab();
      });
    }
    if (dom.anLessonFilter) {
      dom.anLessonFilter.addEventListener('change', () => {
        const sVal = dom.anSubjectFilter ? dom.anSubjectFilter.value : 'all';
        const lVal = dom.anLessonFilter.value || 'all';
        const nextHash = sVal === 'all' && lVal === 'all' ? '#analytics' : `#analytics/${encodeURIComponent(sVal)}/${encodeURIComponent(lVal)}`;
        history.replaceState(null, '', nextHash);
        renderAnalyticsTab();
      });
    }
    if (dom.anRefreshBtn) {
      dom.anRefreshBtn.addEventListener('click', () => renderAnalyticsTab());
    }
    if (dom.anExportCsvBtn) {
      dom.anExportCsvBtn.addEventListener('click', () => {
        if (!lastAnalyticsData || !Array.isArray(lastAnalyticsData.lessons)) return;
        const rows = [['Lektion', 'Aufrufe', 'Abschluesse', 'Avg_Lesezeit_Sek', 'Avg_Scroll_Pct']];
        lastAnalyticsData.lessons.forEach((l) => {
          const lSec = l.time_samples > 0 ? Math.round(l.total_time_sec / l.time_samples) : 0;
          const lScroll = l.scroll_samples > 0 ? Math.round(l.total_scroll_pct / l.scroll_samples) : 0;
          rows.push([`"${getLessonTitleById(l.lesson_id).replace(/"/g, '""')}"`, l.views, l.completions, lSec, lScroll]);
        });
        const csv = rows.map((r) => r.join(';')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `campus-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
      });
    }
    if (dom.anResetBtn) {
      dom.anResetBtn.addEventListener('click', async () => {
        const ok = await showModal({
          title: 'Alle Analytics-Daten löschen?',
          message: 'Alle gesammelten Aufrufe, Abschlüsse, Verweildauern und Evaluationen werden unwiderruflich zurückgesetzt.',
          confirmLabel: 'Zurücksetzen',
          danger: true
        });
        if (!ok) return;
        await fetch('/api/analytics', { method: 'DELETE', credentials: 'same-origin' });
        renderAnalyticsTab();
      });
    }

    if (dom.secRefreshBtn) {
      dom.secRefreshBtn.addEventListener('click', () => renderSecurityTab());
    }
    if (dom.secFreezeBtn) {
      dom.secFreezeBtn.addEventListener('click', async () => {
        await fetch('/api/security', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'toggle_freeze' })
        });
        renderSecurityTab();
      });
    }
    if (dom.secPanicBtn) {
      dom.secPanicBtn.addEventListener('click', async () => {
        const ok = await showModal({
          title: 'Alle Sitzungen sofort beenden?',
          message: 'Alle offenen Admin-Logins weltweit (inkl. deiner aktuellen Sitzung) werden sofort ungültig.',
          confirmLabel: 'Jetzt beenden',
          danger: true
        });
        if (!ok) return;
        await fetch('/api/security', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'panic_logout' })
        });
        window.location.reload();
      });
    }
    if (dom.secClearBansBtn) {
      dom.secClearBansBtn.addEventListener('click', async () => {
        await fetch('/api/security', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'clear_bans' })
        });
        renderSecurityTab();
      });
    }
    if (dom.secClearAttemptsBtn) {
      dom.secClearAttemptsBtn.addEventListener('click', async () => {
        await fetch('/api/security', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'clear_attempts' })
        });
        renderSecurityTab();
      });
    }
    if (dom.secClearLogsBtn) {
      dom.secClearLogsBtn.addEventListener('click', async () => {
        await fetch('/api/security', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'clear_logs' })
        });
        renderSecurityTab();
      });
    }

    dom.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    dom.subjectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = dom.subjectTitleInput.value.trim();
      const description = dom.subjectDescInput.value.trim();
      if (!title) return;

      const id = slugify(title);
      state.cms.subjects.push({ id, title, description, chapters: [] });
      dom.subjectTitleInput.value = '';
      dom.subjectDescInput.value = '';

      saveCms(`Fach "${title}" erstellt`);
      renderSubjects();
      renderLessonPicker();
    });

    if (dom.lessonPickerSearch) {
      dom.lessonPickerSearch.addEventListener('input', renderLessonPicker);
    }

    if (dom.emptyNewLessonBtn) {
      dom.emptyNewLessonBtn.addEventListener('click', () => dom.newLessonBtn.click());
    }

    dom.newLessonBtn.addEventListener('click', async () => {
      const firstSubject = state.cms.subjects[0];
      if (!firstSubject) {
        await showModal({
          title: 'Kein Fach vorhanden',
          message: 'Bitte lege zuerst unter "Fächer" mindestens ein Fach an.',
          confirmLabel: 'Verstanden',
          showCancel: false,
          danger: false
        });
        return;
      }

      const id = `lektion-${Date.now()}`;
      const num = `${state.cms.subjects.indexOf(firstSubject) + 1}.${firstSubject.chapters.length + 1}`;
      firstSubject.chapters.push({
        id,
        number: num,
        title: 'Neue Lerneinheit',
        status: 'draft',
        file: `cms://${id}`,
        points: 10
      });

      ensureLessonObject(id);
      saveCms('Neue Lerneinheit erstellt');
      openLessonInEditor(id);
    });

    dom.edLevelTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.level-tab');
      if (!tab || !tab.dataset.level) return;

      const lesson = state.cms.lessons[state.selectedLessonId];
      if (lesson && lesson.levels[state.activeLevel]) {
        lesson.levels[state.activeLevel].summary = dom.edSummary.value.trim();
      }

      state.activeLevel = tab.dataset.level;
      renderEditorLevel();
    });

    const filterInserterBlocks = (rawQuery) => {
      const q = String(rawQuery || '').trim().toLowerCase();
      const sections = dom.inserterPopover.querySelector('.wp-inserter-sections');
      if (!sections) return;

      let staticVisible = 0;
      sections.querySelectorAll(':scope > .wp-inserter-cat:not([data-dynamic])').forEach((cat) => {
        const grid = cat.nextElementSibling;
        if (!grid || !grid.classList.contains('wp-inserter-grid')) return;
        let catVisible = 0;
        grid.querySelectorAll('.wp-inserter-tile').forEach((tile) => {
          const hay = `${tile.dataset.label || ''} ${tile.textContent || ''}`.toLowerCase();
          const match = !q || hay.includes(q);
          tile.hidden = !match;
          if (match) catVisible += 1;
        });
        cat.hidden = catVisible === 0;
        grid.hidden = catVisible === 0;
        staticVisible += catVisible;
      });

      let h5pWrap = sections.querySelector('#wp-inserter-h5p-results');
      if (!h5pWrap) {
        h5pWrap = document.createElement('div');
        h5pWrap.id = 'wp-inserter-h5p-results';
        sections.appendChild(h5pWrap);
      }
      h5pWrap.innerHTML = '';

      let h5pVisible = 0;
      if (q) {
        const enabledIds = (state.cms && state.cms.enabledH5PModules) || [];
        const h5pMatches = H5P_CATALOG.filter((m) => {
          if (!enabledIds.includes(m.id)) return false;
          const hay = `${m.name} ${m.desc} ${m.category} ${m.id}`.toLowerCase();
          return hay.includes(q);
        });
        if (h5pMatches.length) {
          h5pVisible = h5pMatches.length;
          const catEl = document.createElement('p');
          catEl.className = 'wp-inserter-cat';
          catEl.dataset.dynamic = '1';
          catEl.textContent = 'H5P-Module';

          const gridEl = document.createElement('div');
          gridEl.className = 'wp-inserter-grid';

          h5pMatches.forEach((mod) => {
            const tile = document.createElement('button');
            tile.type = 'button';
            tile.className = 'wp-inserter-tile is-accent';
            tile.title = mod.desc;
            tile.innerHTML = `<strong>H5P</strong><span>${escapeHtml(mod.name)}</span>`;
            tile.addEventListener('click', () => {
              const lesson = state.cms.lessons[state.selectedLessonId];
              if (!lesson) return;
              const blocks = lesson.levels[state.activeLevel].blocks;
              insertOrPushBlock(blocks, {
                type: 'h5p',
                moduleId: mod.id,
                title: mod.name,
                data: getDefaultModuleData(mod.id)
              });
              dom.inserterPopover.hidden = true;
              dom.inserterToggle.setAttribute('aria-expanded', 'false');
              renderBlocks(blocks);
              scheduleAutoSave();
            });
            gridEl.appendChild(tile);
          });

          h5pWrap.append(catEl, gridEl);
        }
      }

      let emptyEl = sections.querySelector('#wp-inserter-empty');
      if (!emptyEl) {
        emptyEl = document.createElement('p');
        emptyEl.id = 'wp-inserter-empty';
        emptyEl.style.cssText = 'margin:12px 4px;font-size:13px;color:var(--text-muted);text-align:center;';
        emptyEl.textContent = 'Keine passenden Blöcke gefunden.';
        sections.appendChild(emptyEl);
      }
      emptyEl.hidden = !q || (staticVisible + h5pVisible > 0);
    };

    dom.inserterToggle.addEventListener('click', () => {
      pendingInsertIndex = null;
      const open = dom.inserterPopover.hidden;
      dom.inserterPopover.hidden = !open;
      dom.inserterToggle.setAttribute('aria-expanded', String(open));
      if (open) {
        dom.inserterSearch.value = '';
        filterInserterBlocks('');
        dom.inserterSearch.focus();
      }
    });

    dom.inserterSearch.addEventListener('input', (e) => {
      filterInserterBlocks(e.target.value);
    });

    document.querySelectorAll('[data-add-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = state.cms.lessons[state.selectedLessonId];
        if (!lesson) return;
        const blocks = lesson.levels[state.activeLevel].blocks;
        const type = btn.dataset.addBlock;

        if (type === 'heading') blocks.push({ type: 'heading', text: '' });
        if (type === 'paragraph') blocks.push({ type: 'paragraph', text: '' });
        if (type === 'list') blocks.push({ type: 'list', style: 'ul', itemsText: '' });
        if (type === 'callout') blocks.push({ type: 'callout', text: '' });
        if (type === 'objectives') blocks.push({ type: 'objectives', title: 'Das lernst du in diesem Kapitel', itemsText: '' });
        if (type === 'cheatsheet') blocks.push({ type: 'cheatsheet', title: 'Das Wichtigste auf einen Blick', points: '', formulas: '' });
        if (type === 'calc_quiz') blocks.push({ type: 'calc_quiz', title: 'Rechenaufgabe', question: '', answer: '', unit: '', tip1: '', tip2: '', solution: '' });
        if (type === 'text_analysis') {
          blocks.push({
            type: 'text_analysis',
            title: 'Wortarten bestimmen',
            categories: 'Nomen, Verb, Adjektiv',
            text: 'Der [alte](Adjektiv) [Hund](Nomen) [bellt](Verb) im [großen](Adjektiv) [Garten](Nomen).',
            lineNumbers: false
          });
        }
        if (type === 'ortho_quiz') {
          blocks.push({
            type: 'ortho_quiz',
            title: 'Groß- & Kleinschreibung',
            orthoMode: 'casing',
            sentence: 'Der alte Hund läuft schnell durch den großen Garten.'
          });
        }
        if (type === 'wortfeld') {
          blocks.push({
            type: 'wortfeld',
            title: 'Wortfeld „gehen“',
            baseWord: 'gehen',
            goodWords: 'schleichen, schlendern, rennen, marschieren, stolpern, hüpfen',
            badWords: 'flüstern, sitzen, schlafen'
          });
        }
        if (type === 'feldermodell') {
          blocks.push({
            type: 'feldermodell',
            title: 'Feldermodell bestimmen',
            vf: 'Heute',
            lsk: 'hat',
            mf: 'der alte Hund den ganzen Tag',
            rsk: 'geschlafen',
            nf: 'wie ein Stein'
          });
        }
        if (type === 'sentence_transform') {
          blocks.push({
            type: 'sentence_transform',
            title: 'Aktiv in Passiv umformen',
            prompt: 'Forme den Satz ins Passiv (Präsens) um: „Der Hund jagt die Katze.“',
            solutions: 'Die Katze wird vom Hund gejagt. / Die Katze wird von dem Hund gejagt.',
            tip: 'Das Akkusativobjekt („die Katze“) wird zum neuen Subjekt. Nutze „werden“ + Partizip II.'
          });
        }
        if (type === 'definition') blocks.push({ type: 'definition', term: '', text: '' });
        if (type === 'example') blocks.push({ type: 'example', title: '', text: '' });
        if (type === 'quote') blocks.push({ type: 'quote', text: '', author: '' });
        if (type === 'code') blocks.push({ type: 'code', lang: '', code: '' });
        if (type === 'columns') blocks.push({ type: 'columns', left: '', right: '' });
        if (type === 'divider') blocks.push({ type: 'divider' });
        if (type === 'image') blocks.push({ type: 'image', src: '', caption: '' });
        if (type === 'video') blocks.push({ type: 'video', src: '', caption: '' });
        if (type === 'chart') blocks.push({ type: 'chart', chartType: 'bar', title: '', dataText: 'x = 0: 2\nx = 1: 5\nx = 2: 8\nx = 3: 11' });
        if (type === 'plotter') blocks.push({ type: 'plotter', title: 'Funktionsgraph erkunden', mode: 'linear' });
        if (type === 'graph_quiz') blocks.push({ type: 'graph_quiz', title: 'Gerade einstellen', quizMode: 'match_graph', fnType: 'linear', targetM: 2, targetB: -1 });
        if (type === 'value_table_quiz') blocks.push({ type: 'value_table_quiz', title: 'Wertetabelle ausfüllen', expr: '2*x + 1', xValues: '-2, -1, 0, 1, 2' });
        if (type === 'equation_steps') blocks.push({ type: 'equation_steps', title: 'Gleichung lösen', startEq: '3x + 5 = 20', steps: '3x = 15\nx = 5' });
        if (type === 'fraction_quiz') blocks.push({ type: 'fraction_quiz', title: 'Bruch vollständig kürzen', num: 12, den: 18 });
        if (type === 'prob_tree_quiz') blocks.push({ type: 'prob_tree_quiz', title: 'Pfadregeln am Baumdiagramm', labelA: 'Rot', labelB: 'Blau', p1: 0.4, p2: 0.4 });
        if (type === 'image_labels') blocks.push({ type: 'image_labels', title: 'Bild beschriften', labelMode: 'quiz', src: '', pins: [] });
        if (type === 'chem_balance') blocks.push({ type: 'chem_balance', title: 'Reaktionsgleichung ausgleichen', left: '2 H2 + 1 O2', right: '2 H2O' });
        if (type === 'geometry') blocks.push({ type: 'geometry', title: 'Tangente & Ableitung erkunden', fn: 'parabola' });
        if (type === 'mermaid') {
          blocks.push({
            type: 'mermaid',
            title: 'Ablaufdiagramm',
            code: 'flowchart LR\n  A[Eingabe] --> B[Verarbeitung]\n  B --> C[Ergebnis]'
          });
        }
        if (type === 'three3d') blocks.push({ type: 'three3d', title: '3D-Körper erkunden', shape: 'cube' });
        if (type === 'audio') blocks.push({ type: 'audio', title: 'Hörbeispiel', src: '', transcript: '' });
        if (type === 'table') blocks.push({ type: 'table', tableText: 'x | f(x)\n0 | 2\n1 | 5\n2 | 8' });
        if (type === 'formula') blocks.push({ type: 'formula', latex: '', caption: '' });
        if (window.KompendiumBlocks && window.KompendiumBlocks[type]) {
          blocks.push(window.KompendiumBlocks[type].defaultBlock());
        }
        if (type === 'h5p') {
          const modId = state.cms.enabledH5PModules[0] || '';
          blocks.push({
            type: 'h5p',
            moduleId: modId,
            title: '',
            data: getDefaultModuleData(modId)
          });
        }

        // If triggered from inline '+' between blocks, move the newly pushed block to pendingInsertIndex
        if (typeof pendingInsertIndex === 'number' && blocks.length > 1) {
          const created = blocks.pop();
          const targetIdx = Math.max(0, Math.min(blocks.length, pendingInsertIndex));
          blocks.splice(targetIdx, 0, created);
          pendingInsertIndex = null;
        }

        dom.inserterPopover.hidden = true;
        dom.inserterToggle.setAttribute('aria-expanded', 'false');
        renderBlocks(blocks);
        scheduleAutoSave();
      });
    });

    if (dom.edLevelLabel) {
      dom.edLevelLabel.addEventListener('input', (e) => {
        const lesson = state.cms.lessons[state.selectedLessonId];
        if (!lesson || !lesson.levels[state.activeLevel]) return;
        const val = e.target.value;
        lesson.levels[state.activeLevel].label = val;
        const activeTab = dom.edLevelTabs.querySelector(`.level-tab[data-level="${state.activeLevel}"]`);
        if (activeTab) activeTab.textContent = val || state.activeLevel;
        scheduleAutoSave();
      });
    }

    if (dom.edLevelEnabled) {
      dom.edLevelEnabled.addEventListener('change', (e) => {
        const lesson = state.cms.lessons[state.selectedLessonId];
        if (!lesson) return;
        lesson.useLevels = e.target.checked;
        if (lesson.useLevels) {
          ['basis', 'anwendung', 'vertiefung'].forEach((k) => {
            if (lesson.levels[k]) lesson.levels[k].enabled = true;
          });
        } else {
          state.activeLevel = 'basis';
        }
        renderEditorLevel();
        scheduleAutoSave();
      });
    }

    [dom.edTitle, dom.edSummary, dom.edNumber, dom.edPoints, dom.edSection].filter(Boolean).forEach((el) => {
      el.addEventListener('input', scheduleAutoSave);
    });
    dom.edSubject.addEventListener('change', scheduleAutoSave);
    dom.blocksContainer.addEventListener('input', scheduleAutoSave);
    dom.blocksContainer.addEventListener('change', scheduleAutoSave);

    // Comprehensive categorized character map (Windows Character Map style)
    if (dom.symbolBar && dom.symbolBarToggle) {
      const symbolCategories = [
        {
          name: 'Mathe & Operatoren',
          chars: '+ − ± ∓ × · ÷ ⁄ √ ∛ ∜ ∞ ∝ ∂ ∇ ∑ ∏ ∫ ∬ ∭ ∮ = ≠ ≈ ≡ ≢ ≤ ≥ ≪ ≫ ≅ ≃ ∼ ⊥ ∥ ∠ ∡ ∢ ∟ ∴ ∵ ∶ ∷ % ‰ ′ ″ °'.split(' ')
        },
        {
          name: 'Mengen & Logik',
          chars: '∈ ∉ ∋ ∌ ∅ ⊂ ⊃ ⊄ ⊅ ⊆ ⊇ ⊈ ⊉ ∪ ∩ ∖ ∆ ℕ ℤ ℚ ℝ ℂ ℙ ∀ ∃ ∄ ¬ ∧ ∨ ⊕ ⊻ ⇒ ⇐ ⇔ ⊤ ⊥ ⊢ ⊨'.split(' ')
        },
        {
          name: 'Griechisch',
          chars: 'α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ ς τ υ φ χ ψ ω Α Β Γ Δ Ε Ζ Η Θ Ι Κ Λ Μ Ν Ξ Ο Π Ρ Σ Τ Υ Φ Χ Ψ Ω'.split(' ')
        },
        {
          name: 'Hoch / Tief',
          chars: '⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ ⁺ ⁻ ⁼ ⁽ ⁾ ⁿ ⁱ ₀ ₁ ₂ ₃ ₄ ₅ ₆ ₇ ₈ ₉ ₊ ₋ ₌ ₍ ₎ ₐ ₑ ₒ ₓ'.split(' ')
        },
        {
          name: 'Brüche & Pfeile',
          chars: '½ ⅓ ⅔ ¼ ¾ ⅕ ⅖ ⅗ ⅘ ⅙ ⅚ ⅛ ⅜ ⅝ ⅞ ← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇐ ⇑ ⇒ ⇓ ⇔ ↦ ↪ ↺ ↻'.split(' ')
        },
        {
          name: 'Physik & Zeichen',
          chars: '℃ ℉ Å Ω µ ℏ ℓ ℮ № § † ‡ • ◦ ▪ ◆ ◇ ★ ☆ ✓ ✗ ⚠ ⇌ ⇋ „ “ ‚ ‘ — – … € £ ¥ © ® ™'.split(' ')
        },
        {
          name: 'Geometrie & Formen',
          chars: '△ ▲ ▽ ▼ ◁ ▷ □ ■ ▢ ○ ● ◎ ◌ ◯ ⬡ ⬢ ⬟ ⟁ ⟂ ∥ ∦ ∠ ∡ ∢ ∟ ⌀ ⌖ ⌘'.split(' ')
        }
      ];

      let activeCatIdx = 0;
      let lastFocused = null;
      document.addEventListener('focusin', (e) => {
        if (
          e.target &&
          (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)
        ) {
          lastFocused = e.target;
        }
      });

      const renderSymbolBar = () => {
        dom.symbolBar.innerHTML = '';
        const tabs = document.createElement('div');
        tabs.className = 'symbol-tabs';

        symbolCategories.forEach((cat, i) => {
          const tb = document.createElement('button');
          tb.type = 'button';
          tb.className = `symbol-tab-btn${i === activeCatIdx ? ' is-active' : ''}`;
          tb.textContent = cat.name;
          tb.addEventListener('mousedown', (e) => e.preventDefault());
          tb.addEventListener('click', () => {
            activeCatIdx = i;
            renderSymbolBar();
          });
          tabs.appendChild(tb);
        });

        const grid = document.createElement('div');
        grid.className = 'symbol-grid';
        symbolCategories[activeCatIdx].chars.forEach((sym) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'symbol-btn';
          b.textContent = sym;
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', () => {
            if (!lastFocused) return;
            if (lastFocused.isContentEditable) {
              lastFocused.focus();
              document.execCommand('insertText', false, sym);
              lastFocused.dispatchEvent(new Event('input', { bubbles: true }));
              return;
            }
            const start = lastFocused.selectionStart ?? lastFocused.value.length;
            const end = lastFocused.selectionEnd ?? lastFocused.value.length;
            lastFocused.value = lastFocused.value.slice(0, start) + sym + lastFocused.value.slice(end);
            lastFocused.selectionStart = lastFocused.selectionEnd = start + sym.length;
            lastFocused.dispatchEvent(new Event('input', { bubbles: true }));
            lastFocused.focus();
          });
          grid.appendChild(b);
        });

        dom.symbolBar.append(tabs, grid);
      };

      renderSymbolBar();

      dom.symbolBarToggle.addEventListener('click', () => {
        dom.symbolBar.hidden = !dom.symbolBar.hidden;
      });
    }

    if (dom.edPreviewToggle) {
      dom.edPreviewToggle.addEventListener('click', () => {
        const lessonId = state.selectedLessonId;
        if (!lessonId) return;
        const lesson = state.cms.lessons[lessonId];
        if (!lesson) return;
        // Sync current live inputs into preview snapshot without forcing publish
        const previewLesson = JSON.parse(JSON.stringify(lesson));
        previewLesson.title = dom.edTitle.value.trim() || previewLesson.title || 'Vorschau';
        previewLesson.points = Number(dom.edPoints.value) || previewLesson.points || 10;
        if (previewLesson.levels && previewLesson.levels[state.activeLevel]) {
          previewLesson.levels[state.activeLevel].summary = dom.edSummary.value.trim();
        }
        try {
          localStorage.setItem('kompendium_preview_lesson', JSON.stringify(previewLesson));
        } catch (_) { /* ignore */ }
        const lvl = state.activeLevel || 'basis';
        window.open(
          `index.html?preview=1#lektion/${encodeURIComponent(lessonId)}/${encodeURIComponent(lvl)}`,
          '_blank',
          'noopener'
        );
      });
    }

    dom.saveLessonBtn.addEventListener('click', () => saveCurrentLesson(false));

    // Distraction-Free Focus Mode toggle
    const focusBtn = document.getElementById('editor-focus-btn');
    if (focusBtn && dom.adminShell) {
      focusBtn.addEventListener('click', () => {
        const active = dom.adminShell.classList.toggle('is-editor-focus');
        focusBtn.textContent = active ? '✕ Fokus beenden' : '⛶ Fokus';
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && dom.adminShell.classList.contains('is-editor-focus')) {
          dom.adminShell.classList.remove('is-editor-focus');
          focusBtn.textContent = '⛶ Fokus';
        }
      });
    }

    dom.deleteLessonBtn.addEventListener('click', async () => {
      const id = state.selectedLessonId;
      if (!id) return;
      const meta = findChapterMeta(id);
      if (!meta) return;
      const confirmed = await showModal({
        title: 'In den Papierkorb verschieben?',
        message: 'Die Lerneinheit wird für Lernende ausgeblendet und landet im Papierkorb. Du kannst sie dort jederzeit wiederherstellen.',
        confirmLabel: 'In Papierkorb',
        danger: true
      });
      if (!confirmed) return;

      meta.chapter.status = 'trash';
      state.selectedLessonId = null;

      dom.editorActive.hidden = true;
      dom.editorEmpty.hidden = false;
      if (dom.wpInspector) dom.wpInspector.hidden = true;

      saveCms('Lerneinheit gelöscht');
      renderLessonPicker();
      renderSubjects();
    });

    dom.exportBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.cms, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kompendium-export.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    if (dom.resetBtn) dom.resetBtn.addEventListener('click', async () => {
      const confirmed = await showModal({
        title: 'Auf Standard zurücksetzen?',
        message: 'Alle lokalen Admin-Änderungen werden verworfen und die Standardinhalte neu geladen.',
        confirmLabel: 'Zurücksetzen',
        danger: true
      });
      if (!confirmed) return;
      localStorage.removeItem(CMS_STORAGE_KEY);
      state.cms = await seedCmsFromFiles();
      state.selectedLessonId = null;
      dom.editorActive.hidden = true;
      dom.editorEmpty.hidden = false;
      renderSubjects();
      renderLessonPicker();
      renderH5PModules();
      dom.saveStatus.textContent = 'Auf Standard zurückgesetzt';
    });

    // WordPress picker mode tabs (Lerneinheiten vs. Block Outline)
    const tabLessons = document.getElementById('picker-tab-lessons');
    const tabOutline = document.getElementById('picker-tab-outline');
    const paneLessons = document.getElementById('picker-pane-lessons');
    const paneOutline = document.getElementById('picker-pane-outline');
    if (tabLessons && tabOutline && paneLessons && paneOutline) {
      tabLessons.addEventListener('click', () => {
        tabLessons.classList.add('is-active');
        tabOutline.classList.remove('is-active');
        paneLessons.hidden = false;
        paneOutline.hidden = true;
      });
      tabOutline.addEventListener('click', () => {
        tabOutline.classList.add('is-active');
        tabLessons.classList.remove('is-active');
        paneOutline.hidden = false;
        paneLessons.hidden = true;
      });
    }

    // Revert lesson to draft
    const toggleDraftBtn = document.getElementById('toggle-draft-btn');
    if (toggleDraftBtn) {
      toggleDraftBtn.addEventListener('click', () => {
        const meta = findChapterMeta(state.selectedLessonId);
        if (!meta) return;
        meta.chapter.status = 'draft';
        saveCms(`"${meta.chapter.title}" als Entwurf gespeichert`);
        updateLessonStatusUI();
        renderLessonPicker();
      });
    }

    // Collapse / expand all blocks in current level
    const collapseAllBtn = document.getElementById('collapse-all-blocks-btn');
    if (collapseAllBtn) {
      let allCollapsed = false;
      collapseAllBtn.addEventListener('click', () => {
        const lesson = state.cms.lessons[state.selectedLessonId];
        const blocks = lesson && lesson.levels && lesson.levels[state.activeLevel] && lesson.levels[state.activeLevel].blocks;
        if (!Array.isArray(blocks)) return;
        allCollapsed = !allCollapsed;
        blocks.forEach((b) => {
          if (allCollapsed) collapsedBlocksSet.add(b);
          else collapsedBlocksSet.delete(b);
        });
        collapseAllBtn.textContent = allCollapsed ? '⊞ Alle aufklappen' : '⊟ Alle einklappen';
        renderBlocks(blocks);
      });
    }

    renderSubjects();
    renderLessonPicker();
    renderH5PModules();

    // Close gear popovers on outside click
    document.addEventListener('click', () => {
      if (dom.blocksContainer) {
        dom.blocksContainer.querySelectorAll('.wp-gear-popover').forEach((p) => (p.hidden = true));
      }
    });

    // Ctrl+S to publish, Ctrl+Z / Ctrl+Y for block Undo/Redo
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 's') {
        if (state.selectedLessonId && dom.panels.lessons && !dom.panels.lessons.hidden) {
          e.preventDefault();
          saveCurrentLesson(false);
        }
        return;
      }
      const tag = document.activeElement?.tagName;
      const inText = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
      if (!inText && state.selectedLessonId && dom.panels.lessons && !dom.panels.lessons.hidden) {
        if (k === 'z' && !e.shiftKey) {
          e.preventDefault();
          applyBlockHistoryStep(-1);
        } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
          e.preventDefault();
          applyBlockHistoryStep(1);
        }
      }
    });

    // Admin Command Palette (Ctrl+K / Cmd+K)
    (() => {
      const backdrop = document.createElement('div');
      backdrop.className = 'wp-cmd-backdrop';
      backdrop.hidden = true;
      backdrop.innerHTML = `
        <div class="wp-cmd-dialog" role="dialog" aria-modal="true" aria-label="Befehlspalette">
          <input type="search" class="wp-cmd-input" placeholder="Lektion, Tab oder Aktion suchen … (↑↓ Enter)">
          <div class="wp-cmd-list"></div>
          <div class="wp-cmd-foot">
            <span>Strg+K · Schnellzugriff</span>
            <span>ESC zum Schließen</span>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const input = backdrop.querySelector('.wp-cmd-input');
      const listEl = backdrop.querySelector('.wp-cmd-list');
      let items = [];
      let activeIdx = 0;

      const buildCommands = (q) => {
        const all = [
          { label: 'Tab: Fächer', group: 'Navigation', run: () => switchTab('subjects') },
          { label: 'Tab: Lerneinheiten & Blöcke', group: 'Navigation', run: () => switchTab('lessons') },
          { label: 'Tab: H5P-Module', group: 'Navigation', run: () => switchTab('h5p') },
          { label: 'Tab: Glossar', group: 'Navigation', run: () => switchTab('glossary') },
          { label: 'Tab: Analytics', group: 'Navigation', run: () => switchTab('analytics') },
          { label: 'Tab: Sicherheit', group: 'Navigation', run: () => switchTab('security') },
          { label: '+ Neue Lerneinheit erstellen', group: 'Aktion', run: () => dom.newLessonBtn?.click() },
          { label: 'Fokus-Modus umschalten', group: 'Editor', run: () => document.getElementById('editor-focus-btn')?.click() },
          { label: 'Aktuelle Lektion veröffentlichen', group: 'Editor', run: () => saveCurrentLesson(false) },
          { label: 'Vorschau in neuem Tab öffnen', group: 'Editor', run: () => dom.edPreviewToggle?.click() },
          { label: 'Rückgängig (Block-Undo)', group: 'Editor', run: () => applyBlockHistoryStep(-1) },
          { label: 'JSON exportieren', group: 'Aktion', run: () => dom.exportBtn?.click() }
        ];
        if (state.cms && Array.isArray(state.cms.subjects)) {
          state.cms.subjects.forEach((s) => {
            (s.chapters || []).forEach((c) => {
              if (c.status === 'trash') return;
              all.push({
                label: `${c.number ? c.number + ' ' : ''}${c.title}`,
                group: s.title,
                run: () => {
                  switchTab('lessons');
                  openLessonInEditor(c.id);
                }
              });
            });
          });
        }
        if (!q) return all.slice(0, 14);
        return all.filter((it) => `${it.label} ${it.group}`.toLowerCase().includes(q)).slice(0, 14);
      };

      const close = () => {
        backdrop.hidden = true;
      };

      const renderList = () => {
        listEl.innerHTML = '';
        if (!items.length) {
          listEl.innerHTML = '<p class="sec-empty" style="padding:0.85rem;text-align:center;">Keine Treffer.</p>';
          return;
        }
        items.forEach((it, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `wp-cmd-item${idx === activeIdx ? ' is-active' : ''}`;
          b.innerHTML = `<span>${escapeHtml(it.label)}</span><span class="wp-cmd-group">${escapeHtml(it.group)}</span>`;
          b.addEventListener('click', () => {
            close();
            it.run();
          });
          listEl.appendChild(b);
        });
      };

      const openPalette = () => {
        backdrop.hidden = false;
        input.value = '';
        items = buildCommands('');
        activeIdx = 0;
        renderList();
        input.focus();
      };

      input.addEventListener('input', () => {
        items = buildCommands(input.value.trim().toLowerCase());
        activeIdx = 0;
        renderList();
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (items.length) activeIdx = (activeIdx + 1) % items.length;
          renderList();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (items.length) activeIdx = (activeIdx - 1 + items.length) % items.length;
          renderList();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (items[activeIdx]) {
            close();
            items[activeIdx].run();
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      });

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) close();
      });

      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          if (backdrop.hidden) openPalette();
          else close();
        }
      });
    })();

    // Slash commands ('/') inside blocks for ALL standard blocks & enabled H5P modules
    (() => {
      const menu = document.createElement('div');
      menu.className = 'wp-slash-menu';
      menu.hidden = true;
      document.body.appendChild(menu);

      let slashItems = [];
      let activeIdx = 0;
      let targetBlockIndex = null;

      const closeSlash = () => {
        menu.hidden = true;
        slashItems = [];
        targetBlockIndex = null;
      };

      const collectCommands = (q) => {
        const out = [];
        document.querySelectorAll('#wp-inserter-grid [data-add-block]').forEach((btn) => {
          const type = btn.dataset.addBlock;
          const label = (btn.querySelector('span')?.textContent || type).trim();
          const hay = `${label} ${btn.dataset.label || ''} ${type}`.toLowerCase();
          if (!q || hay.includes(q)) {
            out.push({ kind: 'block', type, label, tag: 'Block', triggerBtn: btn });
          }
        });
        const enabledIds = (state.cms && state.cms.enabledH5PModules) || [];
        H5P_CATALOG.forEach((mod) => {
          if (!enabledIds.includes(mod.id)) return;
          const hay = `${mod.name} ${mod.desc} ${mod.category} ${mod.id}`.toLowerCase();
          if (!q || hay.includes(q)) {
            out.push({ kind: 'h5p', mod, label: mod.name, tag: 'H5P' });
          }
        });
        return out.slice(0, 12);
      };

      const applySlashItem = (item) => {
        const lesson = state.cms && state.cms.lessons[state.selectedLessonId];
        if (!lesson || targetBlockIndex === null) return;
        const blocks = lesson.levels[state.activeLevel].blocks;
        const replaceIdx = targetBlockIndex;
        closeSlash();

        if (item.kind === 'h5p') {
          blocks.splice(replaceIdx, 1, {
            type: 'h5p',
            moduleId: item.mod.id,
            title: item.mod.name,
            data: getDefaultModuleData(item.mod.id)
          });
          renderBlocks(blocks);
          scheduleAutoSave();
          return;
        }

        // Reuse existing [data-add-block] button to create exact default block, then replace slash paragraph
        pendingInsertIndex = replaceIdx;
        item.triggerBtn.click();
        // Remove the empty slash paragraph right after the inserted block
        if (blocks[replaceIdx + 1] && blocks[replaceIdx + 1].type === 'paragraph') {
          blocks.splice(replaceIdx + 1, 1);
          renderBlocks(blocks);
          scheduleAutoSave();
        }
      };

      const renderSlashMenu = (anchorEl) => {
        if (!slashItems.length) {
          closeSlash();
          return;
        }
        menu.innerHTML = '';
        slashItems.forEach((it, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `wp-slash-item${idx === activeIdx ? ' is-active' : ''}`;
          btn.innerHTML = `<span>${escapeHtml(it.label)}</span><span class="wp-slash-tag">${escapeHtml(it.tag)}</span>`;
          btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            applySlashItem(it);
          });
          menu.appendChild(btn);
        });
        const r = anchorEl.getBoundingClientRect();
        menu.style.left = `${Math.min(window.innerWidth - 316, Math.max(12, r.left))}px`;
        menu.style.top = `${Math.min(window.innerHeight - 300, r.bottom + 6)}px`;
        menu.hidden = false;
      };

      dom.blocksContainer.addEventListener('input', (e) => {
        const el = e.target;
        const card = el && el.closest ? el.closest('.wp-block') : null;
        if (!card) return;
        const rawText = (el.isContentEditable ? el.textContent : el.value) || '';
        const trimmed = rawText.trim();
        if (trimmed.startsWith('/') && trimmed.length <= 32 && !trimmed.includes('\n')) {
          const q = trimmed.slice(1).toLowerCase();
          targetBlockIndex = Number(card.dataset.blockIndex);
          slashItems = collectCommands(q);
          activeIdx = 0;
          renderSlashMenu(el);
        } else if (!menu.hidden) {
          closeSlash();
        }
      });

      dom.blocksContainer.addEventListener('keydown', (e) => {
        if (menu.hidden) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % slashItems.length;
          renderSlashMenu(e.target);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIdx = (activeIdx - 1 + slashItems.length) % slashItems.length;
          renderSlashMenu(e.target);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (slashItems[activeIdx]) applySlashItem(slashItems[activeIdx]);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeSlash();
        }
      });

      document.addEventListener('click', (e) => {
        if (!menu.hidden && !menu.contains(e.target)) closeSlash();
      });
    })();

    // Restore active admin tab, lesson, level, block or analytics filter from URL hash on reload
    const hash = window.location.hash || '';
    const m = hash.match(/^#lektion\/([^/]+)(?:\/([^/]+))?(?:\/(\d+))?/);
    const mAn = hash.match(/^#analytics(?:\/([^/]+))?(?:\/([^/]+))?/);
    if (m) {
      const lessonId = decodeURIComponent(m[1]);
      const lvl = m[2] ? decodeURIComponent(m[2]) : 'basis';
      const blkIdx = m[3] !== undefined ? parseInt(m[3], 10) : null;
      if (findChapterMeta(lessonId)) {
        switchTab('lessons');
        state.activeLevel = ['basis', 'anwendung', 'vertiefung'].includes(lvl) ? lvl : 'basis';
        openLessonInEditor(lessonId, true);
        if (blkIdx !== null && !isNaN(blkIdx)) {
          setTimeout(() => {
            const targetCard = dom.blocksContainer.querySelector(`.wp-block[data-block-index="${blkIdx}"]`);
            if (targetCard) {
              targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
              targetCard.classList.add('is-outline-highlight');
              setTimeout(() => targetCard.classList.remove('is-outline-highlight'), 1100);
            }
          }, 80);
        }
      }
    } else if (mAn) {
      if (mAn[1] && dom.anSubjectFilter) {
        const opt = document.createElement('option');
        opt.value = decodeURIComponent(mAn[1]);
        dom.anSubjectFilter.appendChild(opt);
        dom.anSubjectFilter.value = opt.value;
      }
      if (mAn[2] && dom.anLessonFilter) {
        const opt = document.createElement('option');
        opt.value = decodeURIComponent(mAn[2]);
        dom.anLessonFilter.appendChild(opt);
        dom.anLessonFilter.value = opt.value;
      }
      switchTab('analytics');
    } else if (hash === '#sicherheit') {
      switchTab('security');
    } else if (hash === '#glossar') {
      switchTab('glossary');
    } else if (hash === '#h5p') {
      switchTab('h5p');
    } else if (hash === '#faecher') {
      switchTab('subjects');
    }
  }

  init();
})();
