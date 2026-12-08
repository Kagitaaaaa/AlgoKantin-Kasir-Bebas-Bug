(function initStorage(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  const SAVE_VERSION = 3;
  const PRIMARY_KEY = 'algokantin_save_v3';
  const BACKUP_KEY = 'algokantin_save_v3_bak';
  const VALID_TABS = ['tab-blocks', 'tab-flowchart', 'tab-pseudocode', 'tab-help'];

  function defaultProfile() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      groupNumber: '',
      className: 'X PPLG',
      date: today,
      members: '',
      debugNotes: {
        failedData: '',
        bugCause: '',
        fixSteps: '',
      },
    };
  }

  function isValidLogic(logic) {
    return (
      logic &&
      typeof logic === 'object' &&
      Array.isArray(logic.branches) &&
      logic.branches.length === 2 &&
      typeof logic.branches[0].threshold === 'number' &&
      typeof logic.branches[1].threshold === 'number'
    );
  }

  function sanitizeResultsById(rawMap) {
    const clean = {};
    if (!rawMap || typeof rawMap !== 'object') return clean;
    Object.keys(rawMap).forEach((key) => {
      const id = Number(key);
      const item = rawMap[key];
      if (!Number.isInteger(id) || id < 1 || id > 12 || !item || typeof item !== 'object') return;
      clean[id] = {
        isOk: Boolean(item.isOk),
        diskon: Number(item.diskon) || 0,
        totalBayar: Number(item.totalBayar) || 0,
        paymentEval: item.paymentEval === null || item.paymentEval === undefined ? null : Boolean(item.paymentEval),
        paymentText: typeof item.paymentText === 'string' ? item.paymentText : null,
      };
    });
    return clean;
  }

  function sanitizeLoaded(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const v = Number(raw.version || 0);
    if (v !== SAVE_VERSION) return null;

    let track = ['A', 'B', 'C'].includes(raw.track) ? raw.track : 'B';
    const allowedMissions =
      typeof AK.getMissionsForTrack === 'function'
        ? AK.getMissionsForTrack(track)
        : Array.isArray(AK.MISSION_CASES)
          ? AK.MISSION_CASES
          : [];
    const validMissionIds = allowedMissions.map((m) => m.id);
    const fallbackMissionId = validMissionIds[0] || 'misi_1_operator';
    const rawMissionId = typeof raw.activeMissionId === 'string' ? raw.activeMissionId : '';
    const hasValidMission =
      Boolean(rawMissionId) &&
      rawMissionId !== 'free' &&
      (validMissionIds.length === 0 || validMissionIds.includes(rawMissionId));
    const activeMissionId = hasValidMission ? rawMissionId : fallbackMissionId;

    let logic = isValidLogic(raw.logic) ? raw.logic : AK.createCanonicalLogic();
    if (!hasValidMission && allowedMissions[0]) {
      logic = allowedMissions[0].buildLogic();
    }

    const profile = Object.assign(defaultProfile(), raw.profile || {});
    if (typeof profile.members !== 'string' || !profile.members.trim()) {
      const oldRoles = raw.profile && raw.profile.roles;
      if (oldRoles && typeof oldRoles === 'object') {
        profile.members = Object.values(oldRoles)
          .map((v) => String(v || '').trim())
          .filter(Boolean)
          .join(', ');
      } else {
        profile.members = '';
      }
    }
    delete profile.roles;
    profile.debugNotes = Object.assign(
      defaultProfile().debugNotes,
      (raw.profile && raw.profile.debugNotes) || {}
    );

    const hasIdentity = Boolean(
      String(profile.groupNumber || '').trim() && String(profile.members || '').trim()
    );
    const setupLocked = Boolean(raw.setupLocked) && hasIdentity;

    const selectedCaseId = Number(raw.selectedCaseId);
    const maxCaseId = track === 'C' ? 9 : 6;
    const activeTab = VALID_TABS.includes(raw.activeTab) ? raw.activeTab : 'tab-blocks';

    return {
      version: SAVE_VERSION,
      setupLocked,
      track,
      logic,
      activeMissionId,
      completedMissions: Array.isArray(raw.completedMissions)
        ? Array.from(
            new Set(
              raw.completedMissions.filter(
                (id) => typeof id === 'string' && (validMissionIds.length === 0 || validMissionIds.includes(id))
              )
            )
          ).slice(0, 12)
        : [],
      resultsById: sanitizeResultsById(raw.resultsById),
      isStale: Boolean(raw.isStale),
      selectedCaseId:
        Number.isInteger(selectedCaseId) && selectedCaseId >= 1 && selectedCaseId <= maxCaseId
          ? selectedCaseId
          : 5,
      missionJustWon: Boolean(raw.missionJustWon),
      activeTab,
      muted: Boolean(raw.muted),
      bgmEnabled: raw.bgmEnabled !== undefined ? Boolean(raw.bgmEnabled) : true,
      speed: [0.5, 1, 2].includes(Number(raw.speed)) ? Number(raw.speed) : 1,
      sheetsWebhookUrl: typeof raw.sheetsWebhookUrl === 'string' ? raw.sheetsWebhookUrl : '',
      profile,
      debugHistory: Array.isArray(raw.debugHistory) ? raw.debugHistory.slice(0, 25) : [],
    };
  }

  // Atomic-like write keeping the previous valid payload in BACKUP_KEY before updating PRIMARY_KEY.
  function saveState(payload) {
    try {
      const serialized = JSON.stringify(Object.assign({ version: SAVE_VERSION }, payload));
      const existing = global.localStorage.getItem(PRIMARY_KEY);
      if (existing) {
        global.localStorage.setItem(BACKUP_KEY, existing);
      }
      global.localStorage.setItem(PRIMARY_KEY, serialized);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function loadState() {
    const keys = [PRIMARY_KEY, BACKUP_KEY];
    for (let i = 0; i < keys.length; i += 1) {
      try {
        const rawText = global.localStorage.getItem(keys[i]);
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);
        const clean = sanitizeLoaded(parsed);
        if (clean) return clean;
      } catch (_err) {
        // Fall through to backup slot if primary data is truncated or malformed.
      }
    }
    return null;
  }

  function clearState() {
    try {
      global.localStorage.removeItem(PRIMARY_KEY);
      global.localStorage.removeItem(BACKUP_KEY);
      return true;
    } catch (_err) {
      return false;
    }
  }

  AK.Storage = {
    SAVE_VERSION,
    defaultProfile,
    saveState,
    loadState,
    clearState,
  };
})(window);
