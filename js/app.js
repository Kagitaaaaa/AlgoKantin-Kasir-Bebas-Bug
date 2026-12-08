(function initApp(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function byId(id) {
    return document.getElementById(id);
  }

  function createFocusTrap(modalEl, onClose, allowEscape = true) {
    const prevFocus = document.activeElement;
    function getFocusables() {
      return modalEl.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      );
    }
    const initialFocusables = getFocusables();
    const initialFirst = initialFocusables[0];

    function onKeydown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (allowEscape) {
          onClose();
        } else if (typeof onClose === 'function') {
          onClose();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = getFocusables();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    modalEl.addEventListener('keydown', onKeydown);
    if (initialFirst) initialFirst.focus();

    return function release() {
      modalEl.removeEventListener('keydown', onKeydown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }

  function boot() {
    const saved = AK.Storage.loadState();
    const initialMission = AK.MISSION_CASES[0];
    const setupLocked = saved ? Boolean(saved.setupLocked) : false;
    const resolvedTrack = saved ? saved.track : initialMission.track;
    const trackMissions = AK.getMissionsForTrack(resolvedTrack);
    const resolvedMission =
      (saved && trackMissions.find((m) => m.id === saved.activeMissionId)) || trackMissions[0] || initialMission;

    const state = {
      setupLocked,
      activeMissionId: resolvedMission.id,
      completedMissions: saved ? saved.completedMissions : [],
      track: resolvedTrack,
      logic: saved ? saved.logic : resolvedMission.buildLogic(),
      undoStack: [],
      resultsById: saved ? saved.resultsById : {},
      isStale: saved ? saved.isStale : false,
      selectedCaseId: saved ? saved.selectedCaseId : resolvedMission.demoCaseId,
      missionJustWon: saved ? saved.missionJustWon : false,
      activeTab: saved ? saved.activeTab : 'tab-blocks',
      speed: saved ? saved.speed : 1,
      muted: saved ? saved.muted : false,
      bgmEnabled: saved && saved.bgmEnabled !== undefined ? saved.bgmEnabled : true,
      profile: saved ? saved.profile : AK.Storage.defaultProfile(),
      debugHistory: saved ? saved.debugHistory : [],

      runningMode: 'idle',
      currentTrace: null,
      currentStepIdx: -1,
      currentBuyer: null,
      batchQueue: [],
      timerId: null,
      autoAdvanceTimerId: null,
      autoAdvanceIntervalId: null,
      autoAdvanceTargetId: null,
      autoAdvanceRemainingSec: 0,
      autoAdvanceCancelled: false,
      isTransitioning: false,
      transitionToken: 0,
      justEnteredMissionId: null,
      panelEnterTimerId: null,
      releaseModalTrap: null,
      resetConfirmArmed: false,
      resetConfirmTimer: null,
    };

    const sfx = new AK.Sfx8Bit();
    sfx.setMuted(state.muted);
    sfx.setBgmEnabled(state.bgmEnabled);

    const els = {
      appContainer: document.querySelector('.app-container'),
      hudMenuToggle: byId('btn-mobile-menu'),
      hudControls: byId('hud-controls'),
      hudSessionBadge: byId('hud-session-badge'),
      btnSfx: byId('btn-toggle-sfx'),
      btnBgm: byId('btn-toggle-bgm'),
      btnOpenGuide: byId('btn-open-guide'),
      guideBackdrop: byId('guide-modal-backdrop'),
      guideModal: byId('guide-modal'),
      btnCloseGuide: byId('btn-close-guide'),
      btnGuideStart: byId('btn-guide-start'),
      btnPauseStage: byId('btn-pause-stage'),
      btnOpenExport: byId('btn-open-export'),
      btnExitSession: byId('btn-exit-session'),
      btnFooterExport: byId('btn-footer-export'),
      traceUnlockTip: byId('trace-unlock-tip'),

      exitBackdrop: byId('exit-modal-backdrop'),
      exitModal: byId('exit-modal'),
      exitSessionSummary: byId('exit-session-summary'),
      btnCloseExit: byId('btn-close-exit'),
      btnCancelExit: byId('btn-cancel-exit'),
      btnConfirmExit: byId('btn-confirm-exit'),

      setupBackdrop: byId('setup-modal-backdrop'),
      setupModal: byId('setup-modal'),
      setupForm: byId('setup-form'),
      setupGroupNo: byId('setup-group-no'),
      setupClass: byId('setup-class'),
      setupDate: byId('setup-date'),
      setupMembers: byId('setup-members'),
      setupTrackFieldset: byId('setup-track-fieldset'),
      setupTrackRadios: document.querySelectorAll('input[name="setup-track"]'),
      setupStatus: byId('setup-modal-status'),
      btnSetupStart: byId('btn-setup-start'),

      missionPills: byId('mission-pills'),
      autosaveBadge: byId('autosave-badge'),
      missionProgressBadge: byId('mission-progress-badge'),
      btnResetAllProgress: byId('btn-reset-all-progress'),
      missionCard: byId('mission-card'),
      missionBadge: byId('mission-badge'),
      missionTitle: byId('mission-title'),
      missionStory: byId('mission-story'),
      missionObjective: byId('mission-objective'),
      btnMissionDemo: byId('btn-mission-demo'),
      missionWinBar: byId('mission-win-bar'),
      missionWinMsg: byId('mission-win-msg'),
      missionCountdownTrack: byId('mission-countdown-track'),
      missionCountdownFill: byId('mission-countdown-fill'),
      btnCancelAutoNext: byId('btn-cancel-auto-next'),
      btnNextMission: byId('btn-next-mission'),
      btnWinExport: byId('btn-win-export'),

      tabs: document.querySelectorAll('[role="tab"]'),
      tabPanels: document.querySelectorAll('[role="tabpanel"]'),

      canvas: byId('canteen-canvas'),
      canvasOverlay: byId('canvas-status-overlay'),
      canvasOverlayText: byId('canvas-overlay-text'),

      varStrip: byId('var-strip'),
      varSubtotal: byId('var-subtotal'),
      varDiskon: byId('var-diskon'),
      varDiskonBox: byId('var-diskon-box'),
      varDiskonOverwrite: byId('var-diskon-overwrite'),
      varTotal: byId('var-total'),
      varPayBox: byId('var-pay-box'),
      varPay: byId('var-pay'),

      btnRunOne: byId('btn-run-one'),
      btnStep: byId('btn-step-trace'),
      btnRunAll: byId('btn-run-all'),
      btnStop: byId('btn-stop-sim'),
      speedSelect: byId('sim-speed-select'),

      freeForm: byId('free-input-form'),
      freeSubInput: byId('free-subtotal'),
      freePayWrap: byId('free-pay-wrap'),
      freePayInput: byId('free-pay'),
      freeError: byId('free-input-error'),

      blamelessBox: byId('blameless-box'),
      blamelessStatus: byId('blameless-status'),
      blamelessTitle: byId('blameless-title'),
      debugDetail: byId('debug-detail'),
      impactCard: byId('impact-card'),

      traceList: byId('trace-list'),
      mobileTracePill: byId('mobile-trace-pill'),
      mobileZoneLinks: document.querySelectorAll('[data-zone-link]'),
      staleNotice: byId('trace-stale-notice'),
      btnRetestAll: byId('btn-retest-all'),
      scoreEl: byId('trace-score'),
      cleanStampEl: byId('trace-clean-stamp'),
      countLabelEl: byId('trace-title'),

      exportBackdrop: byId('export-modal-backdrop'),
      exportModal: byId('export-modal'),
      exportMissionSummary: byId('export-mission-summary'),
      btnCloseExport: byId('btn-close-export'),
      expGroupNo: byId('exp-group-no'),
      expClass: byId('exp-class'),
      expDate: byId('exp-date'),
      expMembers: byId('exp-members'),
      expNoteFailed: byId('exp-note-failed'),
      expNoteCause: byId('exp-note-cause'),
      expNoteFix: byId('exp-note-fix'),
      btnAutofillNotes: byId('btn-autofill-notes'),
      btnExportPdf: byId('btn-export-pdf'),
      exportStatus: byId('export-modal-status'),

      toast: byId('toast-banner'),
    };

    const stage = new AK.CanteenStage(
      els.canvas,
      (status, loaded, total) => {
        if (status === 'loading') {
          els.canvasOverlay.hidden = false;
          els.canvasOverlayText.textContent = `Memuat panggung kantin (${loaded}/${total})...`;
        } else {
          els.canvasOverlay.hidden = true;
        }
      },
      {
        onFootstep: () => sfx.playFootstep(),
      }
    );
    stage.setSpeed(state.speed);
    stage.start();
    AK.stage = stage;

    let toastTimer = null;
    function showToast(msg) {
      els.toast.textContent = '';
      global.requestAnimationFrame(() => {
        els.toast.textContent = msg;
        els.toast.hidden = false;
      });
      if (toastTimer) global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(() => {
        els.toast.hidden = true;
      }, 3600);
    }

    function persist() {
      const ok = AK.Storage.saveState({
        setupLocked: state.setupLocked,
        activeMissionId: state.activeMissionId,
        completedMissions: state.completedMissions,
        track: state.track,
        logic: state.logic,
        resultsById: state.resultsById,
        isStale: state.isStale,
        selectedCaseId: state.selectedCaseId,
        missionJustWon: state.missionJustWon,
        activeTab: state.activeTab,
        muted: state.muted,
        bgmEnabled: state.bgmEnabled,
        speed: state.speed,
        profile: state.profile,
        debugHistory: state.debugHistory,
      });
      if (els.autosaveBadge) {
        els.autosaveBadge.textContent = ok ? 'Tersimpan Otomatis' : 'Penyimpanan Lokal Penuh';
      }
    }

    function getActiveMissions() {
      return AK.getMissionsForTrack(state.track);
    }

    function getActiveMission() {
      const missions = getActiveMissions();
      return missions.find((m) => m.id === state.activeMissionId) || missions[0];
    }

    function stopPlayback(resetVisual, preserveBatchQueue = false) {
      if (state.timerId) {
        global.clearTimeout(state.timerId);
        state.timerId = null;
      }
      state.runningMode = 'idle';
      if (!preserveBatchQueue) {
        state.batchQueue = [];
      }
      if (resetVisual) {
        state.currentTrace = null;
        state.currentStepIdx = -1;
        stage.resetIdle();
        updateVariableMonitor(null, null);
        renderIdleFeedback();
        renderAll();
      }
      updateControlButtons();
    }

    function pushUndoSnapshot() {
      state.undoStack.push(AK.cloneLogic(state.logic));
      if (state.undoStack.length > 40) state.undoStack.shift();
    }

    function clearAutoAdvanceTimers() {
      if (state.autoAdvanceTimerId) {
        global.clearTimeout(state.autoAdvanceTimerId);
        state.autoAdvanceTimerId = null;
      }
      if (state.autoAdvanceIntervalId) {
        global.clearInterval(state.autoAdvanceIntervalId);
        state.autoAdvanceIntervalId = null;
      }
      state.autoAdvanceTargetId = null;
      state.autoAdvanceRemainingSec = 0;
      if (els.missionCountdownFill) {
        els.missionCountdownFill.classList.remove('is-running');
      }
    }

    function cancelAutoAdvance(markCancelled = true, shouldRender = true) {
      const hadPending = Boolean(state.autoAdvanceTargetId);
      clearAutoAdvanceTimers();
      if (markCancelled && hadPending) {
        state.autoAdvanceCancelled = true;
      }
      if (shouldRender && hadPending) {
        renderMissionUI();
      }
    }

    function cancelActiveTransition() {
      state.transitionToken += 1;
      if (state.isTransitioning) {
        state.isTransitioning = false;
        stage.cancelMissionTransition();
      }
      state.justEnteredMissionId = null;
    }

    function restartElementAnimation(el, className) {
      if (!el) return;
      el.classList.remove(className);
      void el.offsetWidth;
      el.classList.add(className);
    }

    function triggerPanelEntranceAnimations() {
      const activePanel = Array.from(els.tabPanels || []).find((p) => !p.hidden);
      const targets = [els.missionCard, activePanel, els.traceList].filter(Boolean);
      targets.forEach((el) => restartElementAnimation(el, 'is-case-entering'));
      if (state.panelEnterTimerId) {
        global.clearTimeout(state.panelEnterTimerId);
      }
      state.panelEnterTimerId = global.setTimeout(() => {
        targets.forEach((el) => el.classList.remove('is-case-entering'));
        state.justEnteredMissionId = null;
      }, 360);
    }

    function startCountdownBar(durationMs) {
      if (!els.missionCountdownTrack || !els.missionCountdownFill) return;
      els.missionCountdownTrack.hidden = false;
      els.missionCountdownFill.style.setProperty('--countdown-ms', `${durationMs}ms`);
      restartElementAnimation(els.missionCountdownFill, 'is-running');
    }

    function markLogicChanged() {
      cancelAutoAdvance(false, false);
      cancelActiveTransition();
      stopPlayback(false);
      state.currentTrace = null;
      state.currentStepIdx = -1;
      state.missionJustWon = false;
      state.autoAdvanceCancelled = false;
      if (Object.keys(state.resultsById).length > 0) {
        state.isStale = true;
      }
      persist();
      renderAll();
    }

    function applyMissionState(missionId) {
      stopPlayback(false);
      state.undoStack = [];
      state.resultsById = {};
      state.isStale = false;
      state.missionJustWon = false;
      state.autoAdvanceCancelled = false;
      state.currentTrace = null;
      state.currentStepIdx = -1;

      const missions = getActiveMissions();
      const mission = missions.find((m) => m.id === missionId) || missions[0];
      state.activeMissionId = mission.id;
      // Track stays locked to the choice selected at startup.
      state.logic = mission.buildLogic();
      state.selectedCaseId =
        state.track !== 'C' && mission.demoCaseId > 6 ? 5 : mission.demoCaseId;
      stage.resetIdle();
      updateVariableMonitor(null, null);
      renderIdleFeedback();
      return { mission, missions };
    }

    function selectMission(missionId, autoDemo) {
      cancelAutoAdvance(false, false);
      cancelActiveTransition();
      const { mission, missions } = applyMissionState(missionId);
      state.justEnteredMissionId = mission.id;
      persist();
      renderAll();
      triggerPanelEntranceAnimations();

      if (autoDemo) {
        runBuyerAuto(getBuyerSpecByCaseId(state.selectedCaseId), 'single');
      } else {
        showToast(`Kasus ${mission.number}/${missions.length} dimuat. Klik Lihat Bug Kasus Ini atau Uji Nilai Batas!`);
      }
    }

    function transitionToMission(missionId, autoDemo = true) {
      if (!missionId || state.isTransitioning) return;
      cancelAutoAdvance(false, false);

      const missions = getActiveMissions();
      const fromMission = getActiveMission();
      const toMission = missions.find((m) => m.id === missionId);
      if (!toMission || !fromMission || fromMission.id === toMission.id) {
        selectMission(missionId, autoDemo);
        return;
      }

      stopPlayback(false);
      state.isTransitioning = true;
      const token = (state.transitionToken += 1);
      updateControlButtons();
      sfx.playMissionTransition();

      stage.playMissionTransition({
        fromNumber: fromMission.number,
        toNumber: toMission.number,
        toTitle: toMission.shortTitle || toMission.title,
        onMidpoint() {
          if (token !== state.transitionToken) return;
          applyMissionState(toMission.id);
          state.justEnteredMissionId = toMission.id;
          persist();
          renderAll();
          triggerPanelEntranceAnimations();
        },
        onComplete() {
          if (token !== state.transitionToken) return;
          state.isTransitioning = false;
          state.justEnteredMissionId = null;
          updateControlButtons();
          if (autoDemo) {
            runBuyerAuto(getBuyerSpecByCaseId(state.selectedCaseId), 'single');
          }
          showToast(`Pindah ke Kasus ${toMission.number}/${missions.length}: ${toMission.shortTitle}`);
        },
      });
    }

    function renderMissionUI() {
      const missions = getActiveMissions();
      const doneSet = new Set(state.completedMissions);
      const doneCount = missions.filter((m) => doneSet.has(m.id)).length;
      const activeMission = getActiveMission();

      els.missionProgressBadge.textContent = `Selesai: ${doneCount}/${missions.length} Kasus`;

      const pillsHtml = missions
        .map((m) => {
          const isActive = state.activeMissionId === m.id;
          const isSolved = doneSet.has(m.id);
          const classes = ['mission-pill'];
          if (isActive) classes.push('is-active');
          if (isActive && state.justEnteredMissionId === m.id) {
            classes.push('is-newly-active');
          }
          if (isSolved) classes.push('is-solved');
          const prefix = isSolved ? '[OK] ' : '';
          return `<button type="button" class="${classes.join(' ')}" data-mission-id="${m.id}" aria-pressed="${isActive}">${prefix}Kasus ${m.number}</button>`;
        })
        .join('');

      els.missionPills.innerHTML = pillsHtml;
      els.missionPills.querySelectorAll('[data-mission-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.playChime();
          selectMission(btn.dataset.missionId, false);
        });
      });

      const solved = doneSet.has(activeMission.id);
      const baseBadge =
        `KASUS ${activeMission.number} / ${missions.length}` +
        (activeMission.track === 'C' ? ' (JALUR C)' : '');
      els.missionBadge.textContent = solved ? `${baseBadge} (LULUS)` : baseBadge;
      els.missionBadge.className = solved ? 'mission-badge is-solved' : 'mission-badge';
      els.missionTitle.textContent = activeMission.title;
      els.missionStory.textContent = activeMission.story;

      const objectiveText = AK.formatMissionObjective(activeMission, state.track);
      els.missionObjective.innerHTML = '';
      const taskLabel = document.createElement('strong');
      taskLabel.textContent = 'Tugas: ';
      els.missionObjective.appendChild(taskLabel);
      els.missionObjective.appendChild(document.createTextNode(objectiveText));

      els.btnMissionDemo.hidden = false;

      if (state.missionJustWon) {
        const idx = missions.findIndex((m) => m.id === activeMission.id);
        const nextMission = missions[idx + 1] || missions.find((m) => !doneSet.has(m.id));
        const allDone = doneCount >= missions.length;
        const autoTarget = state.autoAdvanceTargetId
          ? missions.find((m) => m.id === state.autoAdvanceTargetId) || nextMission
          : null;
        const wasHidden = els.missionWinBar.hidden;

        if (autoTarget) {
          const secLeft = Math.max(1, state.autoAdvanceRemainingSec || 1);
          els.missionWinMsg.textContent =
            `Kasus ${activeMission.number} berhasil diperbaiki! Pindah otomatis ke Kasus ${autoTarget.number} dalam ${secLeft} detik...`;
          els.btnCancelAutoNext.hidden = false;
          els.btnNextMission.hidden = false;
          els.btnNextMission.textContent = `Lanjut ke Kasus ${autoTarget.number}`;
          els.btnNextMission.dataset.nextId = autoTarget.id;
          if (els.missionCountdownTrack) els.missionCountdownTrack.hidden = false;
        } else {
          if (allDone) {
            els.missionWinMsg.textContent =
              `Luar biasa! Seluruh ${missions.length}/${missions.length} kasus di Jalur ${state.track} sudah LULUS! Unduh laporan PDF sekarang.`;
          } else if (state.autoAdvanceCancelled) {
            els.missionWinMsg.textContent =
              `Kasus ${activeMission.number} berhasil diperbaiki! Auto-lanjut ditahan (${doneCount}/${missions.length} kasus lulus).`;
          } else {
            els.missionWinMsg.textContent =
              `Kasus ${activeMission.number} berhasil diperbaiki! (${doneCount}/${missions.length} kasus lulus, selesaikan semua untuk buka kirim hasil)`;
          }
          els.btnCancelAutoNext.hidden = true;
          els.btnNextMission.hidden = !nextMission;
          els.btnNextMission.textContent = nextMission
            ? `Lanjut ke Kasus ${nextMission.number}`
            : 'Lanjut Kasus Berikutnya';
          els.btnNextMission.dataset.nextId = nextMission ? nextMission.id : '';
          if (els.missionCountdownTrack) els.missionCountdownTrack.hidden = true;
        }
        els.btnWinExport.hidden = !allDone;
        els.missionWinBar.hidden = false;
        if (wasHidden) {
          restartElementAnimation(els.missionWinBar, 'is-entering');
        }
      } else {
        els.missionWinBar.hidden = true;
        els.missionWinBar.classList.remove('is-entering');
        els.btnCancelAutoNext.hidden = true;
        if (els.missionCountdownTrack) els.missionCountdownTrack.hidden = true;
      }

      updateExportLockUI();
    }

    function isAllMissionsComplete() {
      const missions = getActiveMissions();
      const doneSet = new Set(state.completedMissions);
      return missions.length > 0 && missions.every((m) => doneSet.has(m.id));
    }

    function updateExportLockUI() {
      const missions = getActiveMissions();
      const totalM = missions.length;
      const doneM = missions.filter((m) => state.completedMissions.includes(m.id)).length;
      const unlocked = doneM >= totalM;
      const lockHint = unlocked
        ? `Semua ${totalM}/${totalM} Kasus lulus! Siap mengunduh laporan PDF.`
        : `Selesaikan seluruh ${totalM}/${totalM} Kasus terlebih dahulu (${doneM}/${totalM} selesai).`;

      if (els.btnOpenExport) {
        els.btnOpenExport.classList.toggle('is-locked', !unlocked);
        els.btnOpenExport.setAttribute('aria-disabled', String(!unlocked));
        els.btnOpenExport.title = lockHint;
        els.btnOpenExport.textContent = unlocked ? 'Unduh PDF' : `Unduh PDF (${doneM}/${totalM})`;
      }
      if (els.btnFooterExport) {
        els.btnFooterExport.classList.toggle('is-locked', !unlocked);
        els.btnFooterExport.setAttribute('aria-disabled', String(!unlocked));
        els.btnFooterExport.title = lockHint;
        els.btnFooterExport.textContent = unlocked
          ? 'Unduh Laporan PDF'
          : `Terkunci (${doneM}/${totalM} Kasus)`;
      }
      if (els.traceUnlockTip) {
        els.traceUnlockTip.textContent = `Selesaikan ${totalM}/${totalM} Kasus untuk membuka Unduh Laporan PDF.`;
      }
      if (els.btnExportPdf) els.btnExportPdf.disabled = !unlocked;
    }

    function updateControlButtons() {
      const busyAuto =
        state.runningMode === 'single' || state.runningMode === 'batch' || state.isTransitioning;
      els.btnRunOne.disabled = busyAuto;
      els.btnRunAll.disabled = busyAuto;
      els.btnStop.disabled =
        (state.runningMode === 'idle' && state.currentTrace === null) || state.isTransitioning;
      els.btnRunAll.textContent =
        state.track === 'C' ? 'Uji 9 Nilai Batas' : 'Uji 6 Nilai Batas';
    }

    function updateVariableMonitor(vars, overwriteInfo) {
      const fmt = AK.formatRp;
      els.varSubtotal.textContent = vars && vars.subtotal !== null ? fmt(vars.subtotal) : '-';
      els.varDiskon.textContent = vars && vars.diskon !== null ? fmt(vars.diskon) : '-';
      els.varTotal.textContent = vars && vars.totalBayar !== null ? fmt(vars.totalBayar) : '-';
      els.varPayBox.hidden = state.track !== 'C';
      els.varPay.textContent = vars && vars.uangBayar !== null ? fmt(vars.uangBayar) : '-';

      els.varDiskonBox.classList.remove('is-overwrite');
      els.varDiskonOverwrite.hidden = true;
      if (overwriteInfo) {
        void els.varDiskonBox.offsetWidth;
        els.varDiskonBox.classList.add('is-overwrite');
        els.varDiskonOverwrite.textContent = `TIMPA! ${fmt(overwriteInfo.prevDiskon)} -> ${fmt(overwriteInfo.nextDiskon)}`;
        els.varDiskonOverwrite.hidden = false;
      }
    }

    function renderIdleFeedback() {
      const activeMission = getActiveMission();
      els.blamelessBox.className = 'blameless-box';
      els.blamelessStatus.className = 'status-badge status-idle';
      els.blamelessStatus.textContent = 'SIAP';
      els.blamelessTitle.textContent = `Siap Menyelidiki Kasus ${activeMission.number}`;
      els.debugDetail.textContent =
        'Klik Lihat Bug Kasus Ini untuk melihat galatnya, perbaiki blok di Meja Rakit Logika, lalu klik Uji Nilai Batas.';
      els.impactCard.hidden = true;
    }

    function renderTracingFeedback(step, totalSteps) {
      els.blamelessBox.className = 'blameless-box';
      els.blamelessStatus.className = 'status-badge status-idle';
      els.blamelessStatus.textContent = `LANGKAH ${step.index + 1}/${totalSteps}`;
      els.blamelessTitle.textContent = step.title;
      els.debugDetail.textContent = step.detail;
      els.impactCard.hidden = true;
    }

    function renderOutcomeFeedback(evalResult, analysis) {
      const fmt = AK.formatRp;
      els.blamelessBox.className = analysis.isOk
        ? 'blameless-box state-ok'
        : 'blameless-box state-bug';
      els.blamelessStatus.className = analysis.isOk
        ? 'status-badge status-ok'
        : 'status-badge status-bug';
      els.blamelessStatus.textContent = analysis.isOk ? 'OK' : 'BUG';

      if (analysis.isOk) {
        els.blamelessTitle.textContent = 'Perhitungan Kasir Cocok dengan Aturan Kantin';
        els.debugDetail.textContent = evalResult.isJalurC
          ? `Resmi: Diskon ${fmt(analysis.official.diskon)}, Total ${fmt(analysis.official.totalBayar)}, ${analysis.official.paymentText}.`
          : `Resmi: Diskon ${fmt(analysis.official.diskon)}, Total Bayar ${fmt(analysis.official.totalBayar)}.`;
        els.impactCard.hidden = true;
      } else {
        const primary = analysis.bugs[0];
        els.blamelessTitle.textContent = primary ? primary.label : 'Galat Logika Ditemukan';
        const hintList = analysis.bugs.map((b) => b.hint).join(' ');
        els.debugDetail.textContent = `${analysis.lossLabel} ${hintList}`;

        if (analysis.absDiff > 0) {
          const who = analysis.lossSide === 'kantin' ? 'kerugian kantin' : 'kelebihan bayar pembeli';
          els.impactCard.innerHTML =
            `<strong>Dampak 15 Pembeli:</strong> Selisih ${fmt(analysis.absDiff)} x ${analysis.impactBuyers} = ` +
            `<strong>${fmt(analysis.projectedLoss)}</strong> (${who}).`;
          els.impactCard.hidden = false;
        } else {
          els.impactCard.hidden = true;
        }

        const entry = {
          input: evalResult.isJalurC
            ? `Subtotal ${fmt(evalResult.subtotal)}, Bayar ${fmt(evalResult.uangBayar)}`
            : `Subtotal ${fmt(evalResult.subtotal)}`,
          cause: primary ? primary.label : 'Ketidaksesuaian logika',
        };
        if (!state.debugHistory.some((h) => h.input === entry.input && h.cause === entry.cause)) {
          state.debugHistory.push(entry);
          if (state.debugHistory.length > 20) state.debugHistory.shift();
          persist();
        }
      }
    }

    function getBuyerSpecByCaseId(caseId) {
      const cases = AK.getCasesForTrack(state.track);
      return cases.find((c) => c.id === caseId) || cases[0];
    }

    function getNextAutoMission(activeMission, missions, doneSet, wasAllDoneBefore) {
      if (!activeMission || missions.length === 0) return null;
      const allDoneNow = missions.every((m) => doneSet.has(m.id));
      if (!wasAllDoneBefore && allDoneNow) return null;

      const idx = missions.findIndex((m) => m.id === activeMission.id);
      if (idx >= 0 && idx + 1 < missions.length) {
        return missions[idx + 1];
      }
      if (!allDoneNow) {
        return missions.find((m) => !doneSet.has(m.id)) || null;
      }
      return null;
    }

    function scheduleAutoAdvance(nextMission) {
      if (!nextMission) return;
      clearAutoAdvanceTimers();
      const delayMs = stage.reducedMotion ? 1600 : 2000;
      state.autoAdvanceTargetId = nextMission.id;
      state.autoAdvanceCancelled = false;
      state.autoAdvanceRemainingSec = Math.max(1, Math.ceil(delayMs / 1000));
      startCountdownBar(delayMs);

      state.autoAdvanceIntervalId = global.setInterval(() => {
        if (!state.autoAdvanceTargetId) {
          clearAutoAdvanceTimers();
          return;
        }
        if (state.autoAdvanceRemainingSec > 1) {
          state.autoAdvanceRemainingSec -= 1;
          renderMissionUI();
        }
      }, 1000);

      state.autoAdvanceTimerId = global.setTimeout(() => {
        const targetId = state.autoAdvanceTargetId;
        clearAutoAdvanceTimers();
        if (targetId) {
          transitionToMission(targetId, true);
        }
      }, delayMs);
    }

    function checkMissionVictory() {
      const cases = AK.getCasesForTrack(state.track);
      let okCount = 0;
      let testedCount = 0;
      cases.forEach((tc) => {
        const rec = state.resultsById[tc.id];
        if (rec) {
          testedCount += 1;
          if (rec.isOk) okCount += 1;
        }
      });

      const activeMission = getActiveMission();
      const missions = getActiveMissions();
      if (!state.isStale && testedCount === cases.length && okCount === cases.length) {
        if (activeMission) {
          const wasAllDoneBefore = isAllMissionsComplete();
          if (!state.completedMissions.includes(activeMission.id)) {
            state.completedMissions.push(activeMission.id);
          }
          const doneSet = new Set(state.completedMissions);
          const doneCount = missions.filter((m) => doneSet.has(m.id)).length;
          state.missionJustWon = true;
          persist();
          sfx.playMissionWin();

          const nextAuto = getNextAutoMission(activeMission, missions, doneSet, wasAllDoneBefore);
          if (nextAuto) {
            scheduleAutoAdvance(nextAuto);
            showToast(
              `Selamat! Kasus ${activeMission.number} LULUS. Pindah otomatis ke Kasus ${nextAuto.number}...`
            );
          } else {
            clearAutoAdvanceTimers();
            showToast(`Selamat! Kasus ${activeMission.number} LULUS (${doneCount}/${missions.length}).`);
          }
        }
      }
    }

    function prepareSimulation(buyerSpec, mode) {
      cancelAutoAdvance(false, true);
      stopPlayback(false, mode === 'batch');
      state.runningMode = mode;
      state.currentBuyer = buyerSpec;
      if (buyerSpec.id) state.selectedCaseId = buyerSpec.id;

      const isJalurC =
        state.track === 'C' && buyerSpec.uangBayar !== null && buyerSpec.uangBayar !== undefined;
      const evalResult = AK.evaluateLogic(state.logic, {
        subtotal: buyerSpec.subtotal,
        uangBayar: buyerSpec.uangBayar,
        isJalurC,
      });
      const activeMission = getActiveMission();
      const analysis = AK.analyzeExecution(state.logic, evalResult, {
        impactCount: activeMission ? activeMission.impactCount : 15,
      });

      state.currentTrace = { evalResult, analysis };
      state.currentStepIdx = -1;
      stage.callBuyer(buyerSpec);
      updateVariableMonitor(null, null);
      sfx.playScan();
      updateControlButtons();
      renderAll();
    }

    function applyCurrentStep() {
      if (!state.currentTrace) return false;
      const { evalResult, analysis } = state.currentTrace;
      state.currentStepIdx += 1;

      if (state.currentStepIdx < evalResult.steps.length) {
        const step = evalResult.steps[state.currentStepIdx];
        stage.setTracingStep(step);
        updateVariableMonitor(step.vars, step.overwriteInfo);
        renderTracingFeedback(step, evalResult.steps.length);

        if (step.overwriteInfo) sfx.playOverwrite();
        else sfx.playStep(step.index);

        renderAll();
        return true;
      }

      finalizeSimulation(evalResult, analysis);
      return false;
    }

    function finalizeSimulation(evalResult, analysis) {
      const dlg = AK.resolveBuyerDialogue(evalResult, analysis);
      stage.showOutcome(evalResult, analysis, dlg.text);
      updateVariableMonitor(
        {
          subtotal: evalResult.subtotal,
          diskon: evalResult.diskon,
          totalBayar: evalResult.totalBayar,
          uangBayar: evalResult.uangBayar,
        },
        evalResult.overwriteEvent
      );
      renderOutcomeFeedback(evalResult, analysis);
      sfx.playReceipt();
      if (analysis.isOk) sfx.playOk();
      else sfx.playBug();

      if (state.currentBuyer && state.currentBuyer.id) {
        state.resultsById[state.currentBuyer.id] = {
          isOk: analysis.isOk,
          diskon: evalResult.diskon,
          totalBayar: evalResult.totalBayar,
          paymentEval: evalResult.paymentEval,
          paymentText: evalResult.paymentText,
        };
      }
      persist();

      if (state.runningMode === 'batch' && state.batchQueue.length > 0) {
        renderAll();
        const pauseMs = Math.max(540, Math.round(1080 / state.speed));
        state.timerId = global.setTimeout(() => {
          const nextCase = state.batchQueue.shift();
          if (nextCase) {
            runBuyerAuto(nextCase, 'batch');
          } else {
            state.runningMode = 'idle';
            state.isStale = false;
            checkMissionVictory();
            persist();
            updateControlButtons();
            renderAll();
          }
        }, pauseMs);
      } else {
        if (state.runningMode === 'batch') {
          state.isStale = false;
        }
        state.runningMode = 'idle';
        checkMissionVictory();
        persist();
        updateControlButtons();
        renderAll();
      }
    }

    function runBuyerAuto(buyerSpec, mode) {
      prepareSimulation(buyerSpec, mode);
      const stepDelay = Math.max(130, Math.round(400 / state.speed));

      function tick() {
        const hasMore = applyCurrentStep();
        if (hasMore && (state.runningMode === 'single' || state.runningMode === 'batch')) {
          state.timerId = global.setTimeout(tick, stepDelay);
        }
      }

      const introDelay = stage.reducedMotion ? 80 : Math.max(420, Math.round(820 / state.speed));
      state.timerId = global.setTimeout(tick, introDelay);
    }

    function runAllBoundaryTests() {
      stopPlayback(false);
      state.resultsById = {};
      state.isStale = false;
      state.missionJustWon = false;
      persist();
      const cases = AK.getCasesForTrack(state.track);
      state.batchQueue = cases.slice(1);
      runBuyerAuto(cases[0], 'batch');
    }

    function stepSelectedBuyer(buyerSpec) {
      if (
        state.runningMode === 'step' &&
        state.currentTrace &&
        (!buyerSpec || (state.currentBuyer && state.currentBuyer.id === buyerSpec.id))
      ) {
        applyCurrentStep();
        return;
      }
      const target = buyerSpec || getBuyerSpecByCaseId(state.selectedCaseId);
      prepareSimulation(target, 'step');
      applyCurrentStep();
    }

    const workbench = new AK.WorkbenchUI(
      {
        blocksEl: byId('panel-blocks'),
        pseudoEl: byId('panel-pseudocode'),
        flowEl: byId('panel-flowchart'),
        helpEl: byId('panel-help'),
        undoBtn: byId('btn-wb-undo'),
        resetBtn: byId('btn-wb-reset'),
      },
      {
        onWorkbenchAction(action, payload) {
          if (payload && payload.viaDnd) sfx.playDrop();
          else sfx.playClick();

          if (action === 'undo') {
            if (state.undoStack.length === 0) return;
            state.logic = state.undoStack.pop();
            markLogicChanged();
            return;
          }
          if (action === 'reset-mission') {
            pushUndoSnapshot();
            const activeMission = getActiveMission();
            state.logic = activeMission.buildLogic();
            markLogicChanged();
            showToast(`Blok dikembalikan ke kondisi awal Kasus ${activeMission.number}.`);
            return;
          }
          if (action === 'load-jalur-a-drill') {
            pushUndoSnapshot();
            state.logic = AK.createJalurARumpangLogic();
            markLogicChanged();
            showToast('Soal rumpang Jalur A dimuat. Periksa operator > pada batas 50000.');
            return;
          }

          pushUndoSnapshot();
          if (action === 'toggle-total-pos') {
            state.logic.totalBeforeDiscount = !state.logic.totalBeforeDiscount;
          } else if (action === 'set-total-pos') {
            state.logic.totalBeforeDiscount = Boolean(payload.value);
            showToast(
              state.logic.totalBeforeDiscount
                ? 'Blok totalBayar dipindah ke atas percabangan (sinkron ke Flowchart & Pseudocode).'
                : 'Blok totalBayar dipindah ke bawah percabangan (sinkron ke Flowchart & Pseudocode).'
            );
          } else if (action === 'swap-branches') {
            const tmp = state.logic.branches[0];
            state.logic.branches[0] = state.logic.branches[1];
            state.logic.branches[1] = tmp;
            if (payload && payload.viaDnd) {
              showToast('Urutan Syarat 1 & Syarat 2 ditukar (sinkron ke Flowchart & Pseudocode).');
            }
          } else if (action === 'branch-op') {
            state.logic.branches[payload.index].operator = payload.value;
          } else if (action === 'branch-threshold') {
            state.logic.branches[payload.index].threshold = Number(payload.value);
          } else if (action === 'branch-rate') {
            state.logic.branches[payload.index].rate = Number(payload.value);
          } else if (action === 'swap-tf') {
            const b = state.logic.branches[payload.index];
            b.swapTrueFalse = !b.swapTrueFalse;
            if (payload && payload.viaDnd) {
              showToast('Jalur Ya/Tidak ditukar (sinkron ke Flowchart & Pseudocode).');
            }
          } else if (action === 'toggle-connector') {
            state.logic.connectorMode =
              state.logic.connectorMode === 'separate_if' ? 'else_if' : 'separate_if';
          } else if (action === 'set-connector') {
            state.logic.connectorMode = payload.value === 'separate_if' ? 'separate_if' : 'else_if';
          } else if (action === 'else-rate') {
            state.logic.elseRate = Number(payload.value);
          } else if (action === 'total-formula') {
            state.logic.totalFormula = payload.value;
          } else if (action === 'pay-op') {
            state.logic.payment.operator = payload.value;
          } else if (action === 'swap-pay-tf') {
            state.logic.payment.swapTrueFalse = !state.logic.payment.swapTrueFalse;
            if (payload && payload.viaDnd) {
              showToast('Jalur Ya/Tidak cek bayar ditukar (sinkron ke Flowchart & Pseudocode).');
            }
          }
          markLogicChanged();
        },
        async onCopyPseudocode() {
          const text = AK.generatePseudocodePlainText(state.logic, state.track);
          try {
            await AK.ExportReport.copyTextSafe(text);
            sfx.playClick();
            showToast('Pseudocode berhasil disalin.');
          } catch (_e) {
            showToast('Salin manual dengan Ctrl+C pada teks pseudocode.');
          }
        },
      }
    );

    const traceTable = new AK.TraceTableUI(
      {
        listEl: els.traceList,
        mobilePillEl: els.mobileTracePill,
        staleNotice: els.staleNotice,
        scoreEl: els.scoreEl,
        cleanStampEl: els.cleanStampEl,
        countLabelEl: els.countLabelEl,
      },
      {
        onRunCase(caseId) {
          sfx.playClick();
          runBuyerAuto(getBuyerSpecByCaseId(caseId), 'single');
        },
        onStepCase(caseId) {
          sfx.playClick();
          stepSelectedBuyer(getBuyerSpecByCaseId(caseId));
        },
      }
    );

    function syncDesktopColumnHeights() {
      const grid = byId('workspace-grid');
      const stageEl = byId('zone-stage');
      if (!grid || !stageEl) return;
      if (global.innerWidth >= 1220) {
        const stageRect = stageEl.getBoundingClientRect();
        const h = Math.ceil(stageRect.height);
        if (h > 320) {
          grid.style.setProperty('--stage-panel-h', `${h}px`);
        }
      } else {
        grid.style.removeProperty('--stage-panel-h');
      }
    }

    function renderSessionBadge() {
      if (!els.hudSessionBadge) return;
      const p = state.profile || {};
      const groupLabel =
        state.setupLocked && p.groupNumber ? `Kelompok ${p.groupNumber}` : 'Kelompok -';
      const trackLabel = state.setupLocked ? `Jalur ${state.track}` : 'Jalur -';
      const classLabel = state.setupLocked && p.className ? p.className : '';

      els.hudSessionBadge.textContent = '';
      const groupEl = document.createElement('strong');
      groupEl.textContent = groupLabel;
      const sepEl = document.createTextNode(' | ');
      const trackEl = document.createElement('strong');
      trackEl.textContent = trackLabel;
      els.hudSessionBadge.appendChild(groupEl);
      els.hudSessionBadge.appendChild(sepEl);
      els.hudSessionBadge.appendChild(trackEl);

      els.hudSessionBadge.title = classLabel
        ? `${groupLabel} (${classLabel}) - ${trackLabel} [Terkunci, klik Keluar Sesi untuk isi ulang]`
        : 'Identitas kelompok dan jalur belajar aktif selama sesi ini. Klik Keluar Sesi untuk mengisi ulang.';
    }

    function renderAll() {
      const activeStep =
        state.currentTrace &&
        state.currentStepIdx >= 0 &&
        state.currentStepIdx < state.currentTrace.evalResult.steps.length
          ? state.currentTrace.evalResult.steps[state.currentStepIdx]
          : null;

      renderSessionBadge();
      renderMissionUI();
      workbench.render(state.logic, state.track, activeStep, state.undoStack.length > 0);
      traceTable.render(state.track, state.resultsById, state.selectedCaseId, state.isStale);

      els.freePayWrap.hidden = state.track !== 'C';
      els.varPayBox.hidden = state.track !== 'C';
      if (els.varStrip) {
        els.varStrip.classList.toggle('is-jalur-c', state.track === 'C');
      }
      updateControlButtons();
      syncDesktopColumnHeights();
    }

    els.btnMissionDemo.addEventListener('click', () => {
      const m = getActiveMission();
      if (!m) return;
      sfx.playClick();
      runBuyerAuto(getBuyerSpecByCaseId(m.demoCaseId), 'single');
    });

    els.btnNextMission.addEventListener('click', () => {
      const nextId = els.btnNextMission.dataset.nextId;
      if (!nextId) return;
      sfx.playChime();
      transitionToMission(nextId, true);
    });

    if (els.btnCancelAutoNext) {
      els.btnCancelAutoNext.addEventListener('click', () => {
        cancelAutoAdvance(true, true);
        sfx.playClick();
        showToast('Auto-lanjut ditahan. Klik Lanjut saat siap berpindah kasus.');
      });
    }

    function closeMobileHudMenu() {
      if (!els.hudControls.classList.contains('is-open')) return;
      els.hudControls.classList.remove('is-open');
      els.hudMenuToggle.setAttribute('aria-expanded', 'false');
    }

    els.hudMenuToggle.addEventListener('click', () => {
      const open = !els.hudControls.classList.contains('is-open');
      els.hudControls.classList.toggle('is-open', open);
      els.hudMenuToggle.setAttribute('aria-expanded', String(open));
      sfx.playClick();
    });

    els.hudControls.addEventListener('click', (e) => {
      if (e.target.closest('button')) {
        closeMobileHudMenu();
      }
    });

    document.addEventListener('click', (e) => {
      if (els.hudControls.classList.contains('is-open') && !e.target.closest('.hud-header')) {
        closeMobileHudMenu();
      }
    });

    function setActiveZoneLink(zoneId) {
      if (!els.mobileZoneLinks || els.mobileZoneLinks.length === 0) return;
      els.mobileZoneLinks.forEach((link) => {
        const isCurrent = link.dataset.zoneLink === zoneId;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    if (els.mobileZoneLinks && els.mobileZoneLinks.length > 0) {
      els.mobileZoneLinks.forEach((link) => {
        link.addEventListener('click', () => {
          setActiveZoneLink(link.dataset.zoneLink);
        });
      });

      if ('IntersectionObserver' in global) {
        const observedZones = ['zone-stage', 'zone-workbench', 'zone-trace']
          .map((id) => byId(id))
          .filter(Boolean);
        const zoneObserver = new global.IntersectionObserver(
          (entries) => {
            const visible = entries
              .filter((entry) => entry.isIntersecting)
              .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
            if (visible && visible.target && visible.target.id) {
              setActiveZoneLink(visible.target.id);
            }
          },
          { rootMargin: '-28% 0px -52% 0px', threshold: [0.01, 0.25] }
        );
        observedZones.forEach((zone) => zoneObserver.observe(zone));
      }
    }

    function syncBgmButton() {
      if (!els.btnBgm) return;
      els.btnBgm.setAttribute('aria-pressed', String(state.bgmEnabled));
      els.btnBgm.querySelector('.bgm-label').textContent = state.bgmEnabled ? 'BGM: ON' : 'BGM: OFF';
    }
    syncBgmButton();

    els.btnBgm.addEventListener('click', () => {
      state.bgmEnabled = !state.bgmEnabled;
      sfx.ensureContext();
      sfx.setBgmEnabled(state.bgmEnabled);
      syncBgmButton();
      persist();
      sfx.playChime();
    });

    function syncSfxButton() {
      els.btnSfx.setAttribute('aria-pressed', String(!state.muted));
      els.btnSfx.querySelector('.sfx-label').textContent = state.muted ? 'SFX: OFF' : 'SFX: ON';
    }
    syncSfxButton();

    els.btnSfx.addEventListener('click', () => {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      syncSfxButton();
      persist();
      if (!state.muted) sfx.playClick();
    });

    function openGuideModal() {
      els.guideBackdrop.hidden = false;
      if (state.releaseModalTrap) state.releaseModalTrap();
      state.releaseModalTrap = createFocusTrap(els.guideModal, closeGuideModal);
      sfx.playChime();
    }

    function closeGuideModal() {
      els.guideBackdrop.hidden = true;
      if (state.releaseModalTrap) {
        state.releaseModalTrap();
        state.releaseModalTrap = null;
      }
    }

    els.btnOpenGuide.addEventListener('click', openGuideModal);
    els.btnCloseGuide.addEventListener('click', closeGuideModal);
    els.btnGuideStart.addEventListener('click', () => {
      closeGuideModal();
      sfx.playChime();
    });
    els.guideBackdrop.addEventListener('click', (e) => {
      if (e.target === els.guideBackdrop) closeGuideModal();
    });

    els.btnPauseStage.addEventListener('click', () => {
      const nextPaused = !stage.paused;
      stage.setPaused(nextPaused);
      els.btnPauseStage.setAttribute('aria-pressed', String(nextPaused));
      els.btnPauseStage.textContent = nextPaused ? 'Lanjut Animasi' : 'Jeda Animasi';
    });

    function activateTab(tabBtn, shouldPersist = true) {
      els.tabs.forEach((t) => {
        const selected = t === tabBtn;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
      });
      els.tabPanels.forEach((p) => {
        p.hidden = p.id !== tabBtn.getAttribute('aria-controls');
      });
      state.activeTab = tabBtn.id;
      if (shouldPersist) persist();
    }

    if (els.btnResetAllProgress) {
      els.btnResetAllProgress.addEventListener('click', () => {
        if (!state.resetConfirmArmed) {
          state.resetConfirmArmed = true;
          els.btnResetAllProgress.textContent = 'Klik Lagi utk Reset';
          els.btnResetAllProgress.classList.remove('btn-secondary');
          els.btnResetAllProgress.classList.add('btn-amber');
          sfx.playClick();
          if (state.resetConfirmTimer) global.clearTimeout(state.resetConfirmTimer);
          state.resetConfirmTimer = global.setTimeout(() => {
            state.resetConfirmArmed = false;
            els.btnResetAllProgress.textContent = 'Reset Progres';
            els.btnResetAllProgress.classList.remove('btn-amber');
            els.btnResetAllProgress.classList.add('btn-secondary');
          }, 4200);
          return;
        }

        if (state.resetConfirmTimer) global.clearTimeout(state.resetConfirmTimer);
        state.resetConfirmArmed = false;
        els.btnResetAllProgress.textContent = 'Reset Progres';
        els.btnResetAllProgress.classList.remove('btn-amber');
        els.btnResetAllProgress.classList.add('btn-secondary');

        stopPlayback(false);
        cancelAutoAdvance(false, false);
        cancelActiveTransition();
        const firstMission = getActiveMissions()[0];
        state.completedMissions = [];
        state.debugHistory = [];
        state.undoStack = [];
        state.resultsById = {};
        state.isStale = false;
        state.missionJustWon = false;
        state.activeMissionId = firstMission.id;
        state.logic = firstMission.buildLogic();
        state.selectedCaseId =
          state.track !== 'C' && firstMission.demoCaseId > 6 ? 5 : firstMission.demoCaseId;
        state.activeTab = 'tab-blocks';
        if (state.profile && state.profile.debugNotes) {
          state.profile.debugNotes = AK.Storage.defaultProfile().debugNotes;
        }
        const firstTab = byId('tab-blocks');
        if (firstTab) activateTab(firstTab, false);
        stage.resetIdle();
        updateVariableMonitor(null, null);
        renderIdleFeedback();
        persist();
        renderAll();
        sfx.playChime();
        showToast('Progres kasus direset. Identitas kelompok & jalur tetap terkunci.');
      });
    }

    els.tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        sfx.playChime();
        activateTab(tab);
      });
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const next = els.tabs[(idx + dir + els.tabs.length) % els.tabs.length];
          activateTab(next);
          next.focus();
        }
      });
    });

    els.btnRunOne.addEventListener('click', () => {
      sfx.playClick();
      runBuyerAuto(getBuyerSpecByCaseId(state.selectedCaseId), 'single');
    });

    els.btnStep.addEventListener('click', () => {
      sfx.playClick();
      stepSelectedBuyer(null);
    });

    els.btnRunAll.addEventListener('click', () => {
      sfx.playClick();
      runAllBoundaryTests();
    });

    els.btnRetestAll.addEventListener('click', () => {
      sfx.playClick();
      runAllBoundaryTests();
    });

    els.btnStop.addEventListener('click', () => {
      sfx.playClick();
      stopPlayback(true);
    });

    els.speedSelect.value = String(state.speed);
    els.speedSelect.addEventListener('change', () => {
      state.speed = Number(els.speedSelect.value) || 1;
      stage.setSpeed(state.speed);
      persist();
    });

    els.freeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      els.freeError.hidden = true;
      els.freeSubInput.removeAttribute('aria-invalid');
      els.freePayInput.removeAttribute('aria-invalid');

      const rawSub = els.freeSubInput.value.trim();
      const subVal = Number(rawSub);
      if (rawSub === '' || Number.isNaN(subVal) || subVal <= 0 || subVal > 10000000) {
        els.freeSubInput.setAttribute('aria-invalid', 'true');
        els.freeError.textContent = 'Masukkan nominal antara Rp1 sampai Rp10.000.000 (misal 80000).';
        els.freeError.hidden = false;
        els.freeSubInput.focus();
        return;
      }

      let payVal = null;
      if (state.track === 'C') {
        const rawPay = els.freePayInput.value.trim();
        if (rawPay !== '') {
          const parsedPay = Number(rawPay);
          if (Number.isNaN(parsedPay) || parsedPay < 0 || parsedPay > 10000000) {
            els.freePayInput.setAttribute('aria-invalid', 'true');
            els.freeError.textContent = 'Nominal uangBayar harus angka 0 atau lebih.';
            els.freeError.hidden = false;
            els.freePayInput.focus();
            return;
          }
          payVal = parsedPay;
        }
      }

      sfx.playClick();
      runBuyerAuto(
        {
          id: null,
          subtotal: Math.round(subVal),
          uangBayar: payVal !== null ? Math.round(payVal) : null,
          foodIndex: AK.pickFoodIndexForSubtotal(subVal),
          spriteId: 'student_04',
          buyerName: 'Uji Nominal',
        },
        'single'
      );
    });

    function showSetupStatus(kind, text) {
      if (!els.setupStatus) return;
      els.setupStatus.className = `modal-status status-${kind}`;
      els.setupStatus.textContent = text;
      els.setupStatus.hidden = false;
    }

    function openSetupModal() {
      if (!els.setupBackdrop || !els.setupModal) return;
      const p = state.profile || AK.Storage.defaultProfile();
      els.setupGroupNo.value = p.groupNumber || '';
      els.setupClass.value = p.className && p.className !== 'X PPLG' ? p.className : '';
      els.setupDate.value = p.date || new Date().toISOString().slice(0, 10);
      els.setupMembers.value = p.members || '';
      els.setupTrackRadios.forEach((radio) => {
        radio.checked = false;
      });
      els.setupGroupNo.removeAttribute('aria-invalid');
      els.setupMembers.removeAttribute('aria-invalid');
      els.setupTrackFieldset.removeAttribute('aria-invalid');
      els.setupStatus.hidden = true;

      if (els.appContainer) {
        if ('inert' in els.appContainer) els.appContainer.inert = true;
        els.appContainer.setAttribute('aria-hidden', 'true');
      }
      els.setupBackdrop.hidden = false;
      if (state.releaseModalTrap) state.releaseModalTrap();
      state.releaseModalTrap = createFocusTrap(
        els.setupModal,
        () => {
          showSetupStatus('error', 'Lengkapi identitas kelompok, anggota, dan pilih jalur terlebih dahulu.');
        },
        false
      );
    }

    function closeSetupModal() {
      if (!els.setupBackdrop) return;
      els.setupBackdrop.hidden = true;
      if (els.appContainer) {
        if ('inert' in els.appContainer) els.appContainer.inert = false;
        els.appContainer.removeAttribute('aria-hidden');
      }
      if (state.releaseModalTrap) {
        state.releaseModalTrap();
        state.releaseModalTrap = null;
      }
    }

    if (els.setupBackdrop) {
      els.setupBackdrop.addEventListener('click', (e) => {
        if (e.target === els.setupBackdrop) {
          showSetupStatus('error', 'Lengkapi identitas kelompok, anggota, dan pilih jalur terlebih dahulu.');
        }
      });
    }

    function renderExitSummary() {
      if (!els.exitSessionSummary) return;
      const p = state.profile || AK.Storage.defaultProfile();
      const missions = getActiveMissions();
      const doneM = missions.filter((m) => state.completedMissions.includes(m.id)).length;
      const groupText = p.groupNumber ? `Kelompok ${p.groupNumber}` : 'Kelompok -';
      const classText = p.className || 'X PPLG';

      els.exitSessionSummary.textContent = '';
      const appendItem = (label, value, suffix = '') => {
        const lbl = document.createElement('strong');
        lbl.textContent = label;
        els.exitSessionSummary.appendChild(lbl);
        els.exitSessionSummary.appendChild(document.createTextNode(` ${value}${suffix}`));
      };
      appendItem('Sesi Aktif:', `${groupText} (${classText})`, ' | ');
      appendItem('Jalur:', `Jalur ${state.track}`, ' | ');
      appendItem('Progres:', `${doneM}/${missions.length} Kasus selesai`);
    }

    function openExitModal() {
      if (!state.setupLocked) {
        openSetupModal();
        return;
      }
      if (!els.exitBackdrop || !els.exitModal) return;
      renderExitSummary();
      els.exitBackdrop.hidden = false;
      if (state.releaseModalTrap) state.releaseModalTrap();
      state.releaseModalTrap = createFocusTrap(els.exitModal, closeExitModal, true);
      sfx.playChime();
    }

    function closeExitModal() {
      if (!els.exitBackdrop) return;
      els.exitBackdrop.hidden = true;
      if (state.releaseModalTrap) {
        state.releaseModalTrap();
        state.releaseModalTrap = null;
      }
    }

    function exitSessionAndReset() {
      closeExitModal();

      if (state.resetConfirmTimer) {
        global.clearTimeout(state.resetConfirmTimer);
        state.resetConfirmTimer = null;
      }
      state.resetConfirmArmed = false;
      if (els.btnResetAllProgress) {
        els.btnResetAllProgress.textContent = 'Reset Progres';
        els.btnResetAllProgress.classList.remove('btn-amber');
        els.btnResetAllProgress.classList.add('btn-secondary');
      }

      stopPlayback(false);
      cancelAutoAdvance(false, false);
      cancelActiveTransition();
      AK.Storage.clearState();

      const defaultMission = AK.MISSION_CASES[0];
      state.setupLocked = false;
      state.profile = AK.Storage.defaultProfile();
      state.track = defaultMission.track;
      state.activeMissionId = defaultMission.id;
      state.logic = defaultMission.buildLogic();
      state.selectedCaseId = defaultMission.demoCaseId;
      state.completedMissions = [];
      state.resultsById = {};
      state.isStale = false;
      state.missionJustWon = false;
      state.autoAdvanceCancelled = false;
      state.undoStack = [];
      state.debugHistory = [];
      state.activeTab = 'tab-blocks';

      const firstTab = byId('tab-blocks');
      if (firstTab) activateTab(firstTab, false);
      stage.resetIdle();
      updateVariableMonitor(null, null);
      renderIdleFeedback();
      renderAll();

      openSetupModal();
      showSetupStatus(
        'info',
        'Sesi sebelumnya telah keluar. Silakan isi identitas kelompok dan pilih jalur belajar baru.'
      );
      sfx.playClick();
    }

    if (els.btnExitSession) {
      els.btnExitSession.addEventListener('click', openExitModal);
    }
    if (els.btnCloseExit) {
      els.btnCloseExit.addEventListener('click', closeExitModal);
    }
    if (els.btnCancelExit) {
      els.btnCancelExit.addEventListener('click', closeExitModal);
    }
    if (els.exitBackdrop) {
      els.exitBackdrop.addEventListener('click', (e) => {
        if (e.target === els.exitBackdrop) closeExitModal();
      });
    }
    if (els.btnConfirmExit) {
      els.btnConfirmExit.addEventListener('click', exitSessionAndReset);
    }

    if (els.setupForm) {
      els.setupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        els.setupStatus.hidden = true;
        els.setupGroupNo.removeAttribute('aria-invalid');
        els.setupMembers.removeAttribute('aria-invalid');
        els.setupTrackFieldset.removeAttribute('aria-invalid');

        const groupVal = els.setupGroupNo.value.trim();
        if (!groupVal) {
          els.setupGroupNo.setAttribute('aria-invalid', 'true');
          showSetupStatus('error', 'Isi Nomor Kelompok terlebih dahulu (misal 3).');
          els.setupGroupNo.focus();
          return;
        }

        const membersClean = els.setupMembers.value
          .split(/[\r\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .join(', ');
        if (!membersClean) {
          els.setupMembers.setAttribute('aria-invalid', 'true');
          showSetupStatus('error', 'Isi minimal satu Nama Anggota Kelompok.');
          els.setupMembers.focus();
          return;
        }

        const selectedRadio = Array.from(els.setupTrackRadios).find((r) => r.checked);
        if (!selectedRadio || !['A', 'B', 'C'].includes(selectedRadio.value)) {
          els.setupTrackFieldset.setAttribute('aria-invalid', 'true');
          showSetupStatus('error', 'Pilih salah satu Jalur Belajar (Jalur A, B, atau C) sebelum mulai.');
          if (els.setupTrackRadios[0]) els.setupTrackRadios[0].focus();
          return;
        }

        const chosenTrack = selectedRadio.value;
        state.profile = {
          groupNumber: groupVal,
          className: els.setupClass.value.trim() || 'X PPLG',
          date: els.setupDate.value || new Date().toISOString().slice(0, 10),
          members: membersClean,
          debugNotes: (state.profile && state.profile.debugNotes) || AK.Storage.defaultProfile().debugNotes,
        };
        state.track = chosenTrack;
        state.setupLocked = true;

        const missions = getActiveMissions();
        const firstMission = missions[0];
        state.activeMissionId = firstMission.id;
        state.logic = firstMission.buildLogic();
        state.selectedCaseId =
          state.track !== 'C' && firstMission.demoCaseId > 6 ? 5 : firstMission.demoCaseId;
        state.completedMissions = [];
        state.resultsById = {};
        state.isStale = false;
        state.missionJustWon = false;
        state.undoStack = [];
        state.debugHistory = [];

        closeSetupModal();
        clearAutoAdvanceTimers();
        cancelActiveTransition();
        stage.resetIdle();
        updateVariableMonitor(null, null);
        renderIdleFeedback();
        persist();
        renderAll();
        sfx.playChime();
        showToast(`Kelompok ${groupVal} (Jalur ${chosenTrack}) dikunci dan siap bermain!`);
        if (els.btnMissionDemo) els.btnMissionDemo.focus();
      });
    }

    function showExportStatus(kind, text) {
      els.exportStatus.className = `modal-status status-${kind}`;
      els.exportStatus.textContent = text;
      els.exportStatus.hidden = false;
    }

    function syncProfileToForm() {
      const p = state.profile;
      els.expGroupNo.value = p.groupNumber || '';
      els.expClass.value = p.className || 'X PPLG';
      els.expDate.value = p.date || new Date().toISOString().slice(0, 10);
      els.expMembers.value = p.members || '';

      els.expGroupNo.disabled = true;
      els.expClass.disabled = true;
      els.expDate.disabled = true;
      els.expMembers.disabled = true;

      els.expNoteFailed.value = p.debugNotes.failedData || '';
      els.expNoteCause.value = p.debugNotes.bugCause || '';
      els.expNoteFix.value = p.debugNotes.fixSteps || '';

      const missions = getActiveMissions();
      const totalM = missions.length;
      const doneM = missions.filter((m) => state.completedMissions.includes(m.id)).length;
      els.exportMissionSummary.innerHTML =
        `<strong>Jalur:</strong> Jalur ${state.track} | ` +
        `<strong>Progres Kasus:</strong> ${doneM}/${totalM} Kasus Selesai | ` +
        `<strong>Format Laporan:</strong> PDF A4 Siap Cetak`;
    }

    function readFormIntoProfile() {
      // Identity fields stay locked from startup; only debugging notes are editable at export time.
      const prev = state.profile || AK.Storage.defaultProfile();
      state.profile = {
        groupNumber: prev.groupNumber || '',
        className: prev.className || 'X PPLG',
        date: prev.date || new Date().toISOString().slice(0, 10),
        members: prev.members || '',
        debugNotes: {
          failedData: els.expNoteFailed.value.trim(),
          bugCause: els.expNoteCause.value.trim(),
          fixSteps: els.expNoteFix.value.trim(),
        },
      };
      persist();
    }

    function validateExportForm() {
      readFormIntoProfile();
      if (!state.profile.groupNumber || !state.profile.members) {
        showExportStatus(
          'error',
          'Identitas kelompok belum lengkap. Muat ulang halaman jika belum mengisi identitas awal.'
        );
        return false;
      }
      return true;
    }

    function openExportModal() {
      if (!isAllMissionsComplete()) {
        const missions = getActiveMissions();
        const totalM = missions.length;
        const doneM = missions.filter((m) => state.completedMissions.includes(m.id)).length;
        sfx.playBug();
        showToast(
          `Selesaikan dulu seluruh ${totalM}/${totalM} Kasus (saat ini ${doneM}/${totalM}) untuk membuka Unduh Laporan PDF.`
        );
        return;
      }
      syncProfileToForm();
      updateExportLockUI();
      els.exportStatus.hidden = true;
      els.exportBackdrop.hidden = false;
      if (state.releaseModalTrap) state.releaseModalTrap();
      state.releaseModalTrap = createFocusTrap(els.exportModal, closeExportModal);
      sfx.playChime();
    }

    function closeExportModal() {
      readFormIntoProfile();
      els.exportBackdrop.hidden = true;
      if (state.releaseModalTrap) {
        state.releaseModalTrap();
        state.releaseModalTrap = null;
      }
    }

    els.btnOpenExport.addEventListener('click', openExportModal);
    els.btnFooterExport.addEventListener('click', openExportModal);
    els.btnWinExport.addEventListener('click', openExportModal);
    els.btnCloseExport.addEventListener('click', closeExportModal);
    els.exportBackdrop.addEventListener('click', (e) => {
      if (e.target === els.exportBackdrop) closeExportModal();
    });

    els.btnAutofillNotes.addEventListener('click', () => {
      if (state.debugHistory.length === 0) {
        showExportStatus('info', 'Belum ada galat tercatat di sesi ini.');
        return;
      }
      els.expNoteFailed.value = Array.from(new Set(state.debugHistory.map((h) => h.input))).join(', ');
      els.expNoteCause.value = Array.from(new Set(state.debugHistory.map((h) => h.cause))).join('; ');
      els.expNoteFix.value = 'Menyesuaikan urutan blok, operator >=, SELAIN ITU JIKA, dan arah panah True/False lalu menguji ulang nilai batas.';
      readFormIntoProfile();
      showExportStatus('success', 'Catatan debugging diisi otomatis dari riwayat uji sesi ini.');
    });

    function buildCurrentDataset() {
      return AK.ExportReport.buildReportDataset({
        track: state.track,
        logic: state.logic,
        resultsById: state.resultsById,
        isStale: state.isStale,
        profile: state.profile,
        completedMissions: state.completedMissions,
      });
    }

    els.btnExportPdf.addEventListener('click', () => {
      if (!isAllMissionsComplete()) {
        const totalM = getActiveMissions().length;
        showExportStatus('error', `Selesaikan seluruh ${totalM}/${totalM} Kasus terlebih dahulu sebelum mengunduh PDF.`);
        return;
      }
      if (!validateExportForm()) return;
      els.btnExportPdf.disabled = true;
      try {
        const file = AK.ExportReport.exportPdf(buildCurrentDataset());
        sfx.playOk();
        showExportStatus('success', `Berhasil mengunduh laporan PDF: ${file}`);
      } catch (err) {
        sfx.playBug();
        showExportStatus('error', `Gagal membuat file PDF: ${(err && err.message) || 'kesalahan peramban'}.`);
      } finally {
        els.btnExportPdf.disabled = !isAllMissionsComplete();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.autoAdvanceTargetId) {
          cancelAutoAdvance(true, true);
          sfx.playClick();
          showToast('Auto-lanjut ditahan.');
        }
        if (els.hudControls.classList.contains('is-open')) {
          els.hudControls.classList.remove('is-open');
          els.hudMenuToggle.setAttribute('aria-expanded', 'false');
          els.hudMenuToggle.focus();
        }
      }
    });

    const restoredTab = byId(state.activeTab);
    if (restoredTab) activateTab(restoredTab, false);

    const stagePanelEl = byId('zone-stage');
    if (stagePanelEl && 'ResizeObserver' in global) {
      const stageResizeObserver = new global.ResizeObserver(() => {
        syncDesktopColumnHeights();
      });
      stageResizeObserver.observe(stagePanelEl);
    }
    global.addEventListener('resize', syncDesktopColumnHeights);

    updateVariableMonitor(null, null);
    renderIdleFeedback();
    renderAll();
    global.requestAnimationFrame(syncDesktopColumnHeights);
    if (!state.setupLocked) {
      openSetupModal();
    } else if (saved) {
      showToast('Pekerjaan terakhirmu dipulihkan otomatis dari penyimpanan lokal.');
    } else {
      persist();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window);
