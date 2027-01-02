'use strict';
/* 吞食戰國：飛信傳 — 狀態存檔、章節推進、戰鬥引擎、QTE、羈絆與一騎討 (v31) */
/* =======================================================================
   三、單一共享狀態（直式／橫式轉向絕不重置）
   ======================================================================= */
const META_KEY = `${GAME_CONFIG.savePrefix}_meta`;

const v2Prefs = {
  difficulty: 'normal', // 'kid' | 'normal' | 'hard'
  crtMode: 'classic',   // 'classic' | 'arcade' | 'off'
  lang: 'zh',           // 'zh' | 'ja' | 'en' | 'ko'
  shareVariant: 'main', // 'main' | 'alt'
  kidHelper: false,
  bigButtons: false,
  haptics: true,
  battleSpeed: 1,       // 1 | 2
  autoBattle: false,
  battleTutorialDone: false,
  mapTutorialDone: false,
  oukiEnabled: true,
  encounterMode: 'normal', // 'normal' | 'lure' | 'avoid'
  voiceAnnounce: false,    // 提案 H：親子語音播報（Web Speech API，靜音與背景零觸發）
  voiceName: '',           // v57：使用者指定語音聲線名稱（空字串＝自動，桌機 Chrome 優先雲端同音軌）
  activeTiming: true,      // v26：回合「一閃連斬／見切格擋」即時判定（AUTO 自動略過）
  skipPrologue: false,     // v50：老手可一鍵略過獨立新手村（Ch.0），直接滿編 5 人進 Ch.1
  persistWildAuto: false,  // v53 路線 C：野戰自動續開 AUTO（遇 Boss／章節戰自動暫停防翻車）
  qteTipSeen: false,       // v53 路線 C：首次觸發 QTE 一閃時顯示 1 句視覺引導提示
  showFps: /[?&]debug=1\b/.test(window.location.search)
};

try {
  const rawPrefs = localStorage.getItem(PREFS_KEY);
  if (rawPrefs) {
    const p = JSON.parse(rawPrefs);
    if (p && typeof p === 'object') {
      if (V2_CONFIG.difficulties[p.difficulty]) v2Prefs.difficulty = p.difficulty;
      if (['classic', 'arcade', 'off'].includes(p.crtMode)) v2Prefs.crtMode = p.crtMode;
      if (MUSE2_LANGS.includes(p.lang)) v2Prefs.lang = p.lang;
      if (p.shareVariant === 'alt' || p.shareVariant === 'main') v2Prefs.shareVariant = p.shareVariant;
      if (typeof p.kidHelper === 'boolean') v2Prefs.kidHelper = p.kidHelper;
      if (typeof p.bigButtons === 'boolean') v2Prefs.bigButtons = p.bigButtons;
      if (typeof p.haptics === 'boolean') v2Prefs.haptics = p.haptics;
      if (p.battleSpeed === 2) v2Prefs.battleSpeed = 2;
      if (typeof p.autoBattle === 'boolean') v2Prefs.autoBattle = p.autoBattle;
      if (typeof p.battleTutorialDone === 'boolean') v2Prefs.battleTutorialDone = p.battleTutorialDone;
      if (typeof p.mapTutorialDone === 'boolean') v2Prefs.mapTutorialDone = p.mapTutorialDone;
      if (typeof p.oukiEnabled === 'boolean') v2Prefs.oukiEnabled = p.oukiEnabled;
      if (typeof p.voiceAnnounce === 'boolean') v2Prefs.voiceAnnounce = p.voiceAnnounce;
      if (typeof p.voiceName === 'string') v2Prefs.voiceName = p.voiceName.slice(0, 120);
      if (typeof p.activeTiming === 'boolean') v2Prefs.activeTiming = p.activeTiming;
      if (typeof p.skipPrologue === 'boolean') v2Prefs.skipPrologue = p.skipPrologue;
      if (typeof p.persistWildAuto === 'boolean') v2Prefs.persistWildAuto = p.persistWildAuto;
      if (typeof p.qteTipSeen === 'boolean') v2Prefs.qteTipSeen = p.qteTipSeen;
      if (MAP_CONFIG.encounterModes && MAP_CONFIG.encounterModes[p.encounterMode]) {
        v2Prefs.encounterMode = p.encounterMode;
      }
      if (typeof p.showFps === 'boolean' && !/[?&]debug=1\b/.test(window.location.search)) {
        v2Prefs.showFps = p.showFps;
      }
    }
  }
} catch (_) {}

function saveV2Prefs() {
  if (typeof isHardResetting !== 'undefined' && isHardResetting) return;
  try {
    let existing = {};
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') existing = parsed;
    }
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      ...existing,
      ...v2Prefs
    }));
  } catch (_) {}
}

const DEFAULT_ACTIVE_SQUAD_IDS = ['shin', 'kyokai', 'en', 'bihei', 'suugen'];

function getAllStandardAllyDefs() {
  return [...GAME_CONFIG.allies, ...(V2_CONFIG.chapterRecruits || [])];
}

function createDefaultProgression() {
  return {
    xp: 0,
    level: 1,
    duelWinsTotal: 0,
    totalWins: 0,
    winStreak: 0,
    lastBattleOutcome: '',
    stickers: [],
    oukiUnlocked: false,
    speedBoots: false,
    strBonusChest: 0,
    pvpPlayed: false,
    eliteCleared: false,
    usedEasterEgg: false,
    standardStats: { wins: 0, duelWins: 0, chaptersCleared: [] },
    bonusStats: { wins: 0, duelWins: 0, chaptersCleared: [] },
    recruitedAllies: [],
    activeSquadIds: DEFAULT_ACTIVE_SQUAD_IDS.slice(),
    promotionBranch: null,
    dailyChallenge: { bestByDate: {}, streak: 0, totalClears: 0, lastDate: '' },
    bossRush: { bestStreak: 0, totalRuns: 0, bestWaveBoss: '', bestBlessings: [], weeklyKey: '', weeklyBest: 0, unlockedSynergies: [] },
    titles: { unlocked: [], equipped: '' },
    drill: { bestArchery: 0, bestDrum: 0, totalClears: 0, travelersMet: [], travelersStudied: [] },
    mvpCount: 0,
    flawlessWins: 0,
    bondComboUses: 0,
    interruptCount: 0,
    hardSeals: { manual: [], flawless: [] },
    strategistId: 'karyoten',
    warSealId: 'breaker',
    preferredFormationId: GAME_CONFIG.stage.defaultFormationId,
    masterRelicIds: [],
    sixGeneralsCleared: [],
    prologue: normalizePrologueState(null, Boolean(typeof v2Prefs !== 'undefined' && v2Prefs.skipPrologue))
  };
}

const PROLOGUE_START_SQUAD_IDS = ['shin', 'bihei'];
const PROLOGUE_NODE_IDS = ['ch0_en', 'ch0_suugen', 'ch0_kyokai', 'ch0_depart'];

function normalizePrologueState(raw, autoCompleted = false) {
  const skipPref = Boolean(typeof v2Prefs !== 'undefined' && v2Prefs.skipPrologue);
  const src = (raw && typeof raw === 'object') ? raw : null;
  const doneByFlag = Boolean(
    autoCompleted ||
    skipPref ||
    (src && (src.completed || src.skipped || (Array.isArray(src.clearedNodes) && src.clearedNodes.includes('ch0_depart'))))
  );
  if (doneByFlag) {
    return {
      completed: true,
      skipped: Boolean((src && src.skipped) || (skipPref && (!src || !src.completed))),
      unlockedIds: DEFAULT_ACTIVE_SQUAD_IDS.slice(),
      clearedNodes: PROLOGUE_NODE_IDS.slice()
    };
  }
  const coreSet = new Set(DEFAULT_ACTIVE_SQUAD_IDS);
  const nodeSet = new Set(PROLOGUE_NODE_IDS);
  const rawUnlocked = (src && Array.isArray(src.unlockedIds)) ? src.unlockedIds.filter((id) => coreSet.has(id)) : [];
  const rawCleared = (src && Array.isArray(src.clearedNodes)) ? src.clearedNodes.filter((id) => nodeSet.has(id)) : [];
  const unlockedSet = new Set([...PROLOGUE_START_SQUAD_IDS, ...rawUnlocked]);
  if (rawCleared.includes('ch0_en')) unlockedSet.add('en');
  if (rawCleared.includes('ch0_suugen')) unlockedSet.add('suugen');
  if (rawCleared.includes('ch0_kyokai')) unlockedSet.add('kyokai');
  return {
    completed: false,
    skipped: false,
    unlockedIds: DEFAULT_ACTIVE_SQUAD_IDS.filter((id) => unlockedSet.has(id)),
    clearedNodes: PROLOGUE_NODE_IDS.filter((id) => rawCleared.includes(id))
  };
}

function isPrologueIncomplete(prog = v2Progress) {
  if (typeof v2Prefs !== 'undefined' && v2Prefs.skipPrologue) return false;
  const pr = prog && prog.prologue ? prog.prologue : null;
  return Boolean(pr && !pr.completed && !pr.skipped);
}

function normalizeHardSeals(raw) {
  const def = { manual: [], flawless: [] };
  if (!raw || typeof raw !== 'object') return def;
  const validCh = new Set((typeof CAMPAIGN_CHAPTERS !== 'undefined' ? CAMPAIGN_CHAPTERS : []).map((c) => c.id));
  const cleanList = (arr) => (Array.isArray(arr) ? [...new Set(arr.filter((id) => validCh.size === 0 || validCh.has(id)))] : []);
  return {
    manual: cleanList(raw.manual),
    flawless: cleanList(raw.flawless)
  };
}

function getEndgameHiShinAura(lvInput = null) {
  const lv = (lvInput !== null && lvInput !== undefined && Number.isFinite(Number(lvInput)))
    ? Number(lvInput)
    : (typeof getCurrentRank === 'function' ? getCurrentRank().lv : 1);
  if (lv >= 20) {
    return {
      tier: 2,
      lvReq: 20,
      icon: '👑',
      name: '天下無雙大將軍光環',
      locNames: {
        zh: '天下無雙大將軍光環',
        ja: '天下無双の大将軍オーラ',
        en: 'Peerless Great General Aura',
        ko: '천하무쌍 대장군 오라'
      },
      startBond: 45,
      spRegen: 6,
      startMorale: 12,
      chargeMultBonus: 0.18,
      extraShieldBreak: 1
    };
  }
  if (lv >= 15) {
    return {
      tier: 1,
      lvReq: 15,
      icon: '⚡',
      name: '飛信軍神光環',
      locNames: {
        zh: '飛信軍神光環',
        ja: '飛信軍神オーラ',
        en: 'Hi Shin War God Aura',
        ko: '비신 군신 오라'
      },
      startBond: 25,
      spRegen: 3,
      startMorale: 6,
      chargeMultBonus: 0.10,
      extraShieldBreak: 0
    };
  }
  return null;
}

function normalizeDrill(raw) {
  const def = { bestArchery: 0, bestDrum: 0, totalClears: 0, travelersMet: [], travelersStudied: [] };
  if (!raw || typeof raw !== 'object') return def;
  const validTrav = new Set(Object.keys(V2_CONFIG.chapterTravelers || {}));
  return {
    bestArchery: Number.isFinite(Number(raw.bestArchery)) ? Math.max(0, Math.floor(Number(raw.bestArchery))) : 0,
    bestDrum: Number.isFinite(Number(raw.bestDrum)) ? Math.max(0, Math.floor(Number(raw.bestDrum))) : 0,
    totalClears: Number.isFinite(Number(raw.totalClears)) ? Math.max(0, Math.floor(Number(raw.totalClears))) : 0,
    travelersMet: Array.isArray(raw.travelersMet) ? [...new Set(raw.travelersMet.filter((id) => validTrav.has(id)))] : [],
    travelersStudied: Array.isArray(raw.travelersStudied) ? [...new Set(raw.travelersStudied.filter((id) => validTrav.has(id)))] : []
  };
}

function normalizeTitles(raw) {
  const def = { unlocked: [], equipped: '' };
  if (!raw || typeof raw !== 'object') return def;
  const validIds = new Set((V2_CONFIG.titles || []).map((t) => t.id));
  const unlocked = Array.isArray(raw.unlocked)
    ? [...new Set(raw.unlocked.filter((id) => validIds.has(id)))]
    : [];
  const equipped = (typeof raw.equipped === 'string' && unlocked.includes(raw.equipped))
    ? raw.equipped
    : (unlocked[0] || '');
  return { unlocked, equipped };
}

function normalizeBossRush(raw) {
  const def = { bestStreak: 0, totalRuns: 0, bestWaveBoss: '', bestBlessings: [], weeklyKey: '', weeklyBest: 0, unlockedSynergies: [] };
  if (!raw || typeof raw !== 'object') return def;
  const validBlessings = new Set((V2_CONFIG.rushBlessings || []).map((b) => b.id));
  const validSynergies = new Set((V2_CONFIG.rushSynergies || []).map((s) => s.id));
  const bestStreak = Number.isFinite(Number(raw.bestStreak)) ? Math.max(0, Math.floor(Number(raw.bestStreak))) : 0;
  const totalRuns = Number.isFinite(Number(raw.totalRuns))
    ? Math.max(bestStreak > 0 ? 1 : 0, Math.floor(Number(raw.totalRuns)))
    : (bestStreak > 0 ? 1 : 0);
  const bestWaveBoss = typeof raw.bestWaveBoss === 'string' ? raw.bestWaveBoss.slice(0, 24) : '';
  const bestBlessings = Array.isArray(raw.bestBlessings)
    ? raw.bestBlessings.filter((id) => validBlessings.has(id)).slice(0, 16)
    : [];
  const weeklyKey = typeof raw.weeklyKey === 'string' && /^\d{4}W\d{2}$/.test(raw.weeklyKey) ? raw.weeklyKey : '';
  const weeklyBest = Number.isFinite(Number(raw.weeklyBest)) ? Math.max(0, Math.floor(Number(raw.weeklyBest))) : 0;
  const unlockedSynergies = Array.isArray(raw.unlockedSynergies)
    ? [...new Set(raw.unlockedSynergies.filter((id) => validSynergies.has(id)))]
    : [];
  return { bestStreak, totalRuns, bestWaveBoss, bestBlessings, weeklyKey, weeklyBest, unlockedSynergies };
}

function normalizeDailyChallenge(raw) {
  const def = { bestByDate: {}, streak: 0, totalClears: 0, lastDate: '' };
  if (!raw || typeof raw !== 'object') return def;
  const bestByDate = {};
  if (raw.bestByDate && typeof raw.bestByDate === 'object') {
    const keys = Object.keys(raw.bestByDate).filter((k) => /^\d{8}$/.test(k)).sort().slice(-30);
    keys.forEach((k) => {
      const r = raw.bestByDate[k];
      if (r && typeof r === 'object' && ['S', 'A', 'B'].includes(r.grade)) {
        const legacyXp = r.grade === 'S' ? 80 : r.grade === 'A' ? 80 : 60;
        bestByDate[k] = {
          grade: r.grade,
          rounds: Math.max(1, Math.floor(Number(r.rounds) || 1)),
          survivors: Math.max(1, Math.floor(Number(r.survivors) || 1)),
          totalAllies: Math.max(1, Math.floor(Number(r.totalAllies) || 5)),
          title: typeof r.title === 'string' ? r.title.slice(0, 40) : '',
          modId: typeof r.modId === 'string' ? r.modId : '',
          gridEmoji: typeof r.gridEmoji === 'string' ? r.gridEmoji.slice(0, 60) : '',
          shuraCleared: Boolean(r.shuraCleared),
          claimedXp: Number.isFinite(Number(r.claimedXp)) ? Math.max(0, Math.floor(Number(r.claimedXp))) : legacyXp,
          claimedSupply: Boolean(r.claimedSupply)
        };
      }
    });
  }
  return {
    bestByDate,
    streak: Number.isFinite(Number(raw.streak)) ? Math.max(0, Math.floor(Number(raw.streak))) : 0,
    totalClears: Number.isFinite(Number(raw.totalClears)) ? Math.max(Object.keys(bestByDate).length, Math.floor(Number(raw.totalClears))) : Object.keys(bestByDate).length,
    lastDate: typeof raw.lastDate === 'string' && /^\d{8}$/.test(raw.lastDate) ? raw.lastDate : ''
  };
}

function normalizeStatBucket(rawBucket, validChSet, fallbackWins = 0, fallbackDuels = 0) {
  const b = rawBucket && typeof rawBucket === 'object' ? rawBucket : null;
  const wins = b && Number.isFinite(Number(b.wins)) ? Math.max(0, Math.floor(Number(b.wins))) : fallbackWins;
  const duelWins = b && Number.isFinite(Number(b.duelWins)) ? Math.max(0, Math.floor(Number(b.duelWins))) : fallbackDuels;
  const chaptersCleared = b && Array.isArray(b.chaptersCleared)
    ? [...new Set(b.chaptersCleared.filter((id) => validChSet.has(id)))]
    : [];
  return { wins, duelWins, chaptersCleared };
}

function normalizeProgression(raw) {
  const def = createDefaultProgression();
  if (!raw || typeof raw !== 'object') return def;
  const validStickers = new Set(V2_CONFIG.stickers.map((s) => s.id));
  const validChSet = new Set(CAMPAIGN_CHAPTERS.map((c) => c.id));
  const validRecruits = new Set((V2_CONFIG.chapterRecruits || []).map((a) => a.id));
  const baseIds = new Set(GAME_CONFIG.allies.map((a) => a.id));
  const stickers = Array.isArray(raw.stickers)
    ? [...new Set(raw.stickers.filter((id) => validStickers.has(id)))]
    : [];
  const xp = Number.isFinite(Number(raw.xp)) ? Math.max(0, Math.floor(Number(raw.xp))) : 0;
  let level = 1;
  V2_CONFIG.ranks.forEach((r) => { if (xp >= r.xp) level = r.lv; });
  const validOutcomes = new Set(['', 'first_win', 'win_streak', 'comeback_win', 'defeat_retry', 'unify_realm']);
  const rawTotalWins = Number.isFinite(Number(raw.totalWins)) ? Math.max(0, Math.floor(Number(raw.totalWins))) : 0;
  const rawDuelWins = Number.isFinite(Number(raw.duelWinsTotal)) ? Math.max(0, Math.floor(Number(raw.duelWinsTotal))) : 0;
  const hasSplit = Boolean((raw.standardStats && typeof raw.standardStats === 'object') || (raw.bonusStats && typeof raw.bonusStats === 'object'));
  const standardStats = normalizeStatBucket(
    raw.standardStats,
    validChSet,
    hasSplit ? 0 : rawTotalWins,
    hasSplit ? 0 : rawDuelWins
  );
  const bonusStats = normalizeStatBucket(raw.bonusStats, validChSet, 0, 0);
  const totalWins = Math.max(rawTotalWins, standardStats.wins + bonusStats.wins);
  const duelWinsTotal = Math.max(rawDuelWins, standardStats.duelWins + bonusStats.duelWins);
  const recruitedAllies = Array.isArray(raw.recruitedAllies)
    ? [...new Set(raw.recruitedAllies.filter((id) => validRecruits.has(id)))]
    : [];
  const allowedSquad = new Set([...baseIds, ...recruitedAllies]);
  const rawSquad = Array.isArray(raw.activeSquadIds)
    ? raw.activeSquadIds.filter((id) => allowedSquad.has(id))
    : DEFAULT_ACTIVE_SQUAD_IDS.slice();
  const dedupSquad = [...new Set(['shin', ...rawSquad])].slice(0, 5);
  DEFAULT_ACTIVE_SQUAD_IDS.forEach((id) => {
    if (dedupSquad.length < 5 && !dedupSquad.includes(id)) dedupSquad.push(id);
  });
  const promoBranch = (raw.promotionBranch && V2_CONFIG.promotionBranches && V2_CONFIG.promotionBranches[raw.promotionBranch])
    ? raw.promotionBranch
    : null;
  const validStrats = new Set((GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist]).map((s) => s.id));
  const stratId = (typeof raw.strategistId === 'string' && validStrats.has(raw.strategistId))
    ? raw.strategistId
    : 'karyoten';
  const validSeals = new Set((GAME_CONFIG.warSeals || []).map((s) => s.id));
  const warSealId = (typeof raw.warSealId === 'string' && validSeals.has(raw.warSealId))
    ? raw.warSealId
    : 'breaker';
  const validForms = new Set((GAME_CONFIG.formations || []).map((f) => f.id));
  const preferredFormationId = (typeof raw.preferredFormationId === 'string' && validForms.has(raw.preferredFormationId))
    ? raw.preferredFormationId
    : GAME_CONFIG.stage.defaultFormationId;
  const validRelicKeys = new Set(Object.keys(GAME_CONFIG.relicMasterMap || {}));
  const maxMasterSlots = GAME_CONFIG.relicMasterMaxSlots || 2;
  const masterRelicIds = Array.isArray(raw.masterRelicIds)
    ? [...new Set(raw.masterRelicIds.filter((id) => typeof id === 'string' && validRelicKeys.has(id)))].slice(0, maxMasterSlots)
    : [];
  return {
    xp,
    level,
    duelWinsTotal,
    totalWins,
    winStreak: Number.isFinite(Number(raw.winStreak)) ? Math.max(0, Math.floor(Number(raw.winStreak))) : 0,
    lastBattleOutcome: validOutcomes.has(raw.lastBattleOutcome) ? raw.lastBattleOutcome : '',
    stickers,
    oukiUnlocked: Boolean(raw.oukiUnlocked),
    speedBoots: Boolean(raw.speedBoots),
    strBonusChest: Number.isFinite(Number(raw.strBonusChest)) ? clamp(Math.floor(Number(raw.strBonusChest)), 0, 50) : 0,
    pvpPlayed: Boolean(raw.pvpPlayed),
    eliteCleared: Boolean(raw.eliteCleared),
    usedEasterEgg: Boolean(raw.usedEasterEgg || bonusStats.wins > 0 || bonusStats.duelWins > 0 || bonusStats.chaptersCleared.length > 0),
    standardStats,
    bonusStats,
    recruitedAllies,
    activeSquadIds: dedupSquad,
    promotionBranch: promoBranch,
    dailyChallenge: normalizeDailyChallenge(raw.dailyChallenge),
    bossRush: normalizeBossRush(raw.bossRush),
    titles: normalizeTitles(raw.titles),
    drill: normalizeDrill(raw.drill),
    bondRelations: normalizeBondRelations(raw.bondRelations),
    mvpCount: Number.isFinite(Number(raw.mvpCount)) ? Math.max(0, Math.floor(Number(raw.mvpCount))) : 0,
    flawlessWins: Number.isFinite(Number(raw.flawlessWins)) ? Math.max(0, Math.floor(Number(raw.flawlessWins))) : 0,
    bondComboUses: Number.isFinite(Number(raw.bondComboUses)) ? Math.max(0, Math.floor(Number(raw.bondComboUses))) : 0,
    interruptCount: Number.isFinite(Number(raw.interruptCount)) ? Math.max(0, Math.floor(Number(raw.interruptCount))) : 0,
    hardSeals: normalizeHardSeals(raw.hardSeals),
    strategistId: stratId,
    warSealId,
    preferredFormationId,
    masterRelicIds,
    sixGeneralsCleared: (() => {
      const validTrials = new Set((GAME_CONFIG.sixGeneralsTrials || []).map((t) => t.id));
      const rawSg = Array.isArray(raw.sixGeneralsCleared) ? raw.sixGeneralsCleared : [];
      return [...new Set(rawSg.filter((id) => typeof id === 'string' && validTrials.has(id)))];
    })(),
    prologue: (() => {
      const hasLegacyProgress = Boolean(
        xp > 0 ||
        totalWins > 0 ||
        duelWinsTotal > 0 ||
        stickers.length > 0 ||
        recruitedAllies.length > 0 ||
        raw.oukiUnlocked ||
        raw.speedBoots ||
        (Number(raw.strBonusChest) || 0) > 0 ||
        raw.eliteCleared ||
        standardStats.wins > 0 ||
        standardStats.chaptersCleared.length > 0 ||
        bonusStats.wins > 0 ||
        bonusStats.chaptersCleared.length > 0
      );
      const rawPro = (raw.prologue && typeof raw.prologue === 'object') ? raw.prologue : null;
      return normalizePrologueState(rawPro, !rawPro && hasLegacyProgress);
    })()
  };
}

function normalizeBondRelations(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  return {
    shin_kyokai: clamp(Math.floor(Number(src.shin_kyokai) || 0), 0, 99),
    shin_ten: clamp(Math.floor(Number(src.shin_ten) || 0), 0, 99),
    en_suugen: clamp(Math.floor(Number(src.en_suugen) || 0), 0, 99)
  };
}

function mergeProgressionFromRaw(target, raw, adoptSquad = false) {
  if (!raw || typeof raw !== 'object') return;
  const norm = normalizeProgression(raw);
  target.xp = Math.max(target.xp || 0, norm.xp);
  target.duelWinsTotal = Math.max(target.duelWinsTotal || 0, norm.duelWinsTotal);
  target.totalWins = Math.max(target.totalWins || 0, norm.totalWins);
  target.winStreak = Math.max(target.winStreak || 0, norm.winStreak || 0);
  if (!target.lastBattleOutcome && norm.lastBattleOutcome) {
    target.lastBattleOutcome = norm.lastBattleOutcome;
  }
  target.oukiUnlocked = Boolean(target.oukiUnlocked || norm.oukiUnlocked);
  target.speedBoots = Boolean(target.speedBoots || norm.speedBoots);
  target.strBonusChest = Math.max(target.strBonusChest || 0, norm.strBonusChest || 0);
  target.pvpPlayed = Boolean(target.pvpPlayed || norm.pvpPlayed);
  target.eliteCleared = Boolean(target.eliteCleared || norm.eliteCleared);
  target.stickers = [...new Set([...(target.stickers || []), ...norm.stickers])];
  target.usedEasterEgg = Boolean(target.usedEasterEgg || norm.usedEasterEgg);
  target.standardStats = {
    wins: Math.max(target.standardStats?.wins || 0, norm.standardStats.wins),
    duelWins: Math.max(target.standardStats?.duelWins || 0, norm.standardStats.duelWins),
    chaptersCleared: [...new Set([...(target.standardStats?.chaptersCleared || []), ...norm.standardStats.chaptersCleared])]
  };
  target.bonusStats = {
    wins: Math.max(target.bonusStats?.wins || 0, norm.bonusStats.wins),
    duelWins: Math.max(target.bonusStats?.duelWins || 0, norm.bonusStats.duelWins),
    chaptersCleared: [...new Set([...(target.bonusStats?.chaptersCleared || []), ...norm.bonusStats.chaptersCleared])]
  };
  target.totalWins = Math.max(target.totalWins, target.standardStats.wins + target.bonusStats.wins);
  target.duelWinsTotal = Math.max(target.duelWinsTotal, target.standardStats.duelWins + target.bonusStats.duelWins);
  target.recruitedAllies = [...new Set([...(target.recruitedAllies || []), ...norm.recruitedAllies])];
  if (adoptSquad && Array.isArray(raw.activeSquadIds) && raw.activeSquadIds.length > 0) {
    target.activeSquadIds = norm.activeSquadIds.slice();
  }
  if (!target.promotionBranch && norm.promotionBranch) {
    target.promotionBranch = norm.promotionBranch;
  }
  if (adoptSquad && raw.strategistId) {
    target.strategistId = norm.strategistId;
  } else if ((!target.strategistId || target.strategistId === 'karyoten') && norm.strategistId && norm.strategistId !== 'karyoten') {
    target.strategistId = norm.strategistId;
  }
  if (adoptSquad && raw.warSealId) {
    target.warSealId = norm.warSealId;
  } else if ((!target.warSealId || target.warSealId === 'breaker') && norm.warSealId && norm.warSealId !== 'breaker') {
    target.warSealId = norm.warSealId;
  }
  if (adoptSquad && raw.preferredFormationId) {
    target.preferredFormationId = norm.preferredFormationId;
  } else if ((!target.preferredFormationId || target.preferredFormationId === GAME_CONFIG.stage.defaultFormationId) && norm.preferredFormationId && norm.preferredFormationId !== GAME_CONFIG.stage.defaultFormationId) {
    target.preferredFormationId = norm.preferredFormationId;
  }
  if (adoptSquad && Array.isArray(raw.masterRelicIds)) {
    target.masterRelicIds = norm.masterRelicIds.slice();
  } else if ((!Array.isArray(target.masterRelicIds) || target.masterRelicIds.length === 0) && norm.masterRelicIds.length > 0) {
    target.masterRelicIds = norm.masterRelicIds.slice();
  }
  target.sixGeneralsCleared = [...new Set([...(target.sixGeneralsCleared || []), ...(norm.sixGeneralsCleared || [])])];
  if (!target.dailyChallenge) {
    target.dailyChallenge = norm.dailyChallenge;
  } else if (norm.dailyChallenge) {
    const gOrd = { S: 3, A: 2, B: 1 };
    const mergedDates = { ...(target.dailyChallenge.bestByDate || {}) };
    Object.entries(norm.dailyChallenge.bestByDate || {}).forEach(([k, nRec]) => {
      if (!nRec) return;
      const tRec = mergedDates[k];
      if (!tRec) {
        mergedDates[k] = { ...nRec };
      } else {
        const nBetter = (gOrd[nRec.grade] || 0) > (gOrd[tRec.grade] || 0)
          || (nRec.grade === tRec.grade && (nRec.rounds || 99) < (tRec.rounds || 99));
        mergedDates[k] = {
          ...(nBetter ? nRec : tRec),
          shuraCleared: Boolean(tRec.shuraCleared || nRec.shuraCleared),
          claimedXp: Math.max(tRec.claimedXp || 0, nRec.claimedXp || 0),
          claimedSupply: Boolean(tRec.claimedSupply || nRec.claimedSupply)
        };
      }
    });
    target.dailyChallenge.bestByDate = mergedDates;
    target.dailyChallenge.streak = Math.max(target.dailyChallenge.streak || 0, norm.dailyChallenge.streak || 0);
    target.dailyChallenge.totalClears = Math.max(target.dailyChallenge.totalClears || 0, norm.dailyChallenge.totalClears || 0, Object.keys(mergedDates).length);
    if ((norm.dailyChallenge.lastDate || '') > (target.dailyChallenge.lastDate || '')) {
      target.dailyChallenge.lastDate = norm.dailyChallenge.lastDate;
    }
  }
  if (!target.bossRush) {
    target.bossRush = norm.bossRush;
  } else if (norm.bossRush) {
    if (norm.bossRush.bestStreak > (target.bossRush.bestStreak || 0)) {
      target.bossRush.bestStreak = norm.bossRush.bestStreak;
      target.bossRush.bestWaveBoss = norm.bossRush.bestWaveBoss || target.bossRush.bestWaveBoss || '';
      target.bossRush.bestBlessings = (norm.bossRush.bestBlessings || []).slice();
    }
    target.bossRush.totalRuns = Math.max(target.bossRush.totalRuns || 0, norm.bossRush.totalRuns || 0);
    target.bossRush.unlockedSynergies = [...new Set([...(target.bossRush.unlockedSynergies || []), ...(norm.bossRush.unlockedSynergies || [])])];
    if ((norm.bossRush.weeklyKey || '') > (target.bossRush.weeklyKey || '')) {
      target.bossRush.weeklyKey = norm.bossRush.weeklyKey;
      target.bossRush.weeklyBest = norm.bossRush.weeklyBest || 0;
    } else if (norm.bossRush.weeklyKey && norm.bossRush.weeklyKey === target.bossRush.weeklyKey) {
      target.bossRush.weeklyBest = Math.max(target.bossRush.weeklyBest || 0, norm.bossRush.weeklyBest || 0);
    }
  }
  if (!target.titles) {
    target.titles = norm.titles;
  } else if (norm.titles) {
    target.titles.unlocked = [...new Set([...(target.titles.unlocked || []), ...(norm.titles.unlocked || [])])];
    if (!target.titles.equipped && norm.titles.equipped) target.titles.equipped = norm.titles.equipped;
    if (!target.titles.equipped && target.titles.unlocked.length > 0) target.titles.equipped = target.titles.unlocked[0];
  }
  if (!target.drill) {
    target.drill = norm.drill;
  } else if (norm.drill) {
    target.drill.bestArchery = Math.max(target.drill.bestArchery || 0, norm.drill.bestArchery || 0);
    target.drill.bestDrum = Math.max(target.drill.bestDrum || 0, norm.drill.bestDrum || 0);
    target.drill.totalClears = Math.max(target.drill.totalClears || 0, norm.drill.totalClears || 0);
    target.drill.travelersMet = [...new Set([...(target.drill.travelersMet || []), ...(norm.drill.travelersMet || [])])];
    target.drill.travelersStudied = [...new Set([...(target.drill.travelersStudied || []), ...(norm.drill.travelersStudied || [])])];
  }
  target.bondRelations = normalizeBondRelations(target.bondRelations);
  if (norm.bondRelations) {
    target.bondRelations.shin_kyokai = Math.max(target.bondRelations.shin_kyokai || 0, norm.bondRelations.shin_kyokai || 0);
    target.bondRelations.shin_ten = Math.max(target.bondRelations.shin_ten || 0, norm.bondRelations.shin_ten || 0);
    target.bondRelations.en_suugen = Math.max(target.bondRelations.en_suugen || 0, norm.bondRelations.en_suugen || 0);
  }
  target.mvpCount = Math.max(target.mvpCount || 0, norm.mvpCount || 0);
  target.flawlessWins = Math.max(target.flawlessWins || 0, norm.flawlessWins || 0);
  target.bondComboUses = Math.max(target.bondComboUses || 0, norm.bondComboUses || 0);
  target.interruptCount = Math.max(target.interruptCount || 0, norm.interruptCount || 0);
  target.hardSeals = normalizeHardSeals(target.hardSeals);
  if (norm.hardSeals) {
    target.hardSeals.manual = [...new Set([...(target.hardSeals.manual || []), ...(norm.hardSeals.manual || [])])];
    target.hardSeals.flawless = [...new Set([...(target.hardSeals.flawless || []), ...(norm.hardSeals.flawless || [])])];
  }
  const tPro = normalizePrologueState(target.prologue, false);
  const nPro = normalizePrologueState(norm.prologue, false);
  if (tPro.completed || nPro.completed) {
    target.prologue = normalizePrologueState({ completed: true, skipped: Boolean(tPro.skipped && nPro.skipped) }, true);
  } else {
    target.prologue = normalizePrologueState({
      completed: false,
      skipped: false,
      unlockedIds: [...new Set([...tPro.unlockedIds, ...nPro.unlockedIds])],
      clearedNodes: [...new Set([...tPro.clearedNodes, ...nPro.clearedNodes])]
    }, false);
  }
}

const v2Progress = (() => {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) return normalizeProgression(JSON.parse(raw));
  } catch (_) {}
  return createDefaultProgression();
})();

const CAMPAIGN_CHAPTER_MAP = Object.fromEntries(CAMPAIGN_CHAPTERS.map((ch) => [ch.id, ch]));
const DEFAULT_PLAYABLE_CHAPTER_IDS = CAMPAIGN_CHAPTERS.filter((ch) => ch.status === 'playable').map((ch) => ch.id);

function normalizeClearsByDiff(rawDiff, fallbackCleared = false) {
  const src = rawDiff && typeof rawDiff === 'object' ? rawDiff : {};
  const kid = Boolean(src.kid);
  let normal = Boolean(src.normal);
  const hard = Boolean(src.hard);
  // 舊檔無縫遷移：已有 cleared=true 但尚無 clearsByDiff 紀錄者，視為標準難度通關（不剝奪舊紀錄）
  if (fallbackCleared && !kid && !normal && !hard) {
    normal = true;
  }
  return { kid, normal, hard };
}

function computeSequentialUnlockedChapters(chaptersMap) {
  const chMap = chaptersMap && typeof chaptersMap === 'object' ? chaptersMap : {};
  const ordered = [...CAMPAIGN_CHAPTERS].sort((a, b) => (a.order || 0) - (b.order || 0));
  const unlocked = [];
  for (let i = 0; i < ordered.length; i += 1) {
    const ch = ordered[i];
    if (ch.status !== 'playable') continue;
    if (i === 0 || ch.id === 'ch1') {
      unlocked.push(ch.id);
      continue;
    }
    const prev = ordered[i - 1];
    const prevProg = prev ? chMap[prev.id] : null;
    const selfProg = chMap[ch.id];
    const prevCleared = Boolean(prevProg && prevProg.cleared);
    const selfHasLegacyProgress = Boolean(
      selfProg && (
        selfProg.cleared ||
        (Array.isArray(selfProg.clearedNodes) && selfProg.clearedNodes.length > 0) ||
        (Array.isArray(selfProg.foundItems) && selfProg.foundItems.length > 0)
      )
    );
    if (prevCleared || selfHasLegacyProgress) {
      unlocked.push(ch.id);
    }
  }
  return unlocked.length > 0 ? unlocked : ['ch1'];
}

function createDefaultCampaignState() {
  const chapters = {};
  CAMPAIGN_CHAPTERS.forEach((ch) => {
    chapters[ch.id] = {
      cleared: false,
      clearsByDiff: { kid: false, normal: false, hard: false },
      clearedNodes: [],
      solvedPuzzles: [],
      foundItems: []
    };
  });
  return {
    schemaVersion: 1,
    activeChapterId: 'ch1',
    unlockedChapters: ['ch1'],
    chapters
  };
}

const LEGACY_RELIC_ID_MAP = {
  chest_blade: 'chest_bronze_blade',
  chest_sword: 'chest_bronze_blade',
  chest_bronze_sword: 'chest_bronze_blade',
  chest_ouki_gold: 'chest_ouki_scroll',
  chest_ouki: 'chest_ouki_scroll',
  chest_flag: 'chest_ouki_scroll',
  chest_ouki_flag: 'chest_ouki_scroll',
  chest_horse: 'chest_steed',
  chest_saddle: 'chest_steed',
  chest_food: 'chest_rations',
  chest_grain: 'chest_rations'
};

function mapRelicId(id) {
  return LEGACY_RELIC_ID_MAP[id] || id;
}

function normalizeCampaignState(raw, savedMapState = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const chapters = {};
  CAMPAIGN_CHAPTERS.forEach((ch) => {
    const cRaw = src.chapters && src.chapters[ch.id] && typeof src.chapters[ch.id] === 'object'
      ? src.chapters[ch.id]
      : {};
    const nodes = Array.isArray(ch.nodes) ? ch.nodes : [];
    const validNodes = new Set(nodes.map((n) => n.id));
    const validPuzzles = new Set(nodes.filter((n) => n.type === 'puzzle').map((n) => n.id));
    const validItems = new Set((ch.hiddenItems || []).map((it) => it.id));
    const clearedNodes = Array.isArray(cRaw.clearedNodes)
      ? [...new Set(cRaw.clearedNodes.filter((id) => validNodes.has(id)))]
      : [];
    const solvedPuzzles = Array.isArray(cRaw.solvedPuzzles)
      ? [...new Set(cRaw.solvedPuzzles.filter((id) => validPuzzles.has(id)))]
      : [];
    const foundItems = Array.isArray(cRaw.foundItems)
      ? [...new Set(cRaw.foundItems.map(mapRelicId).filter((id) => validItems.has(id)))]
      : [];
    const finalNode = nodes.length > 0 ? nodes[nodes.length - 1] : null;
    let cleared = Boolean(cRaw.cleared);
    if (finalNode && clearedNodes.includes(finalNode.id)) cleared = true;
    const clearsByDiff = normalizeClearsByDiff(cRaw.clearsByDiff, cleared);
    if (clearsByDiff.kid || clearsByDiff.normal || clearsByDiff.hard) cleared = true;
    chapters[ch.id] = { cleared, clearsByDiff, clearedNodes, solvedPuzzles, foundItems };
  });

  // 舊檔無縫遷移：若舊存檔 mapState.bossCleared === true 或已開寶箱，自動同步回 Ch.1 戰役進度
  if (savedMapState && typeof savedMapState === 'object') {
    if (savedMapState.bossCleared) {
      chapters.ch1.cleared = true;
      chapters.ch1.clearsByDiff = normalizeClearsByDiff(chapters.ch1.clearsByDiff, true);
      if (!chapters.ch1.clearedNodes.includes('shakan_boss')) {
        chapters.ch1.clearedNodes.push('shakan_boss');
      }
    }
    if (Array.isArray(savedMapState.openedChests)) {
      const validCh1Items = new Set((CAMPAIGN_CHAPTER_MAP.ch1.hiddenItems || []).map((it) => it.id));
      savedMapState.openedChests.map(mapRelicId).forEach((cid) => {
        if (validCh1Items.has(cid) && !chapters.ch1.foundItems.includes(cid)) {
          chapters.ch1.foundItems.push(cid);
        }
      });
    }
  }

  const unlockedChapters = computeSequentialUnlockedChapters(chapters);
  const keepPrologueActive = src.activeChapterId === 'ch0'
    && typeof PROLOGUE_CHAPTER !== 'undefined'
    && (typeof v2Progress === 'undefined' || isPrologueIncomplete(v2Progress));
  const activeCand = keepPrologueActive
    ? 'ch0'
    : (typeof src.activeChapterId === 'string'
        && CAMPAIGN_CHAPTER_MAP[src.activeChapterId]
        && CAMPAIGN_CHAPTER_MAP[src.activeChapterId].status === 'playable'
        && unlockedChapters.includes(src.activeChapterId)
        ? src.activeChapterId
        : 'ch1');

  return {
    schemaVersion: 1,
    activeChapterId: activeCand,
    unlockedChapters,
    chapters
  };
}

function serializeCampaignState() {
  return normalizeCampaignState(campaignState);
}

function mergeCampaignState(target, incoming, adoptActive = false) {
  if (!incoming || typeof incoming !== 'object') return;
  const norm = normalizeCampaignState(incoming);
  CAMPAIGN_CHAPTERS.forEach((ch) => {
    const t = target.chapters[ch.id] || {
      cleared: false,
      clearsByDiff: { kid: false, normal: false, hard: false },
      clearedNodes: [],
      solvedPuzzles: [],
      foundItems: []
    };
    const s = norm.chapters[ch.id];
    const tDiff = normalizeClearsByDiff(t.clearsByDiff, t.cleared);
    const sDiff = normalizeClearsByDiff(s.clearsByDiff, s.cleared);
    t.clearsByDiff = {
      kid: Boolean(tDiff.kid || sDiff.kid),
      normal: Boolean(tDiff.normal || sDiff.normal),
      hard: Boolean(tDiff.hard || sDiff.hard)
    };
    t.cleared = Boolean(t.cleared || s.cleared || t.clearsByDiff.kid || t.clearsByDiff.normal || t.clearsByDiff.hard);
    const validItems = new Set((ch.hiddenItems || []).map((it) => it.id));
    t.clearedNodes = [...new Set([...t.clearedNodes, ...s.clearedNodes])];
    t.solvedPuzzles = [...new Set([...t.solvedPuzzles, ...s.solvedPuzzles])];
    t.foundItems = [...new Set([...t.foundItems, ...s.foundItems].map(mapRelicId).filter((id) => validItems.has(id)))];
    target.chapters[ch.id] = t;
  });
  target.unlockedChapters = computeSequentialUnlockedChapters(target.chapters);
  const prologueAllowed = typeof PROLOGUE_CHAPTER !== 'undefined'
    && (typeof v2Progress === 'undefined' || isPrologueIncomplete(v2Progress));
  if (adoptActive && (target.unlockedChapters.includes(norm.activeChapterId) || (prologueAllowed && norm.activeChapterId === 'ch0'))) {
    target.activeChapterId = norm.activeChapterId;
  } else if (target.activeChapterId === 'ch0' && prologueAllowed) {
    target.activeChapterId = 'ch0';
  } else if (!target.unlockedChapters.includes(target.activeChapterId)) {
    target.activeChapterId = 'ch1';
  }
}

// 單一通關章節真相來源（與章節選單／存檔完全同源，並同步至編隊破章進度）
function getClearedChapterIds(campTarget = campaignState) {
  const chMap = campTarget && campTarget.chapters ? campTarget.chapters : {};
  return CAMPAIGN_CHAPTERS
    .filter((ch) => Boolean(chMap[ch.id] && chMap[ch.id].cleared))
    .map((ch) => ch.id);
}

function syncClearedChaptersToStats(campTarget = campaignState, progTarget = v2Progress) {
  if (!progTarget) return [];
  const clearedIds = getClearedChapterIds(campTarget);
  if (!progTarget.standardStats) progTarget.standardStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
  if (!progTarget.bonusStats) progTarget.bonusStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
  const bonusSet = new Set(progTarget.bonusStats.chaptersCleared || []);
  const stdSet = new Set(progTarget.standardStats.chaptersCleared || []);
  clearedIds.forEach((chId) => {
    if (!bonusSet.has(chId)) stdSet.add(chId);
  });
  progTarget.standardStats.chaptersCleared = [...stdSet];
  return clearedIds;
}

// 單一暗寶登錄與王騎解鎖條件同步（補登舊檔遺漏的鞍具／劍匣／王騎令旗，防重複疊加屬性）
function getOukiUnlockStatus(campTarget = campaignState, progTarget = v2Progress) {
  const ch1Items = (campTarget && campTarget.chapters && campTarget.chapters.ch1 && campTarget.chapters.ch1.foundItems) || [];
  const stickers = (progTarget && Array.isArray(progTarget.stickers)) ? progTarget.stickers : [];
  const hasFlagRelic = ch1Items.includes('chest_ouki_scroll');
  const hasSecretCode = stickers.includes('secret_code');
  const unlocked = Boolean(hasFlagRelic || hasSecretCode);
  const source = hasFlagRelic ? 'relic' : (hasSecretCode ? 'secret_code' : 'locked');
  const reason = hasFlagRelic
    ? '已由 Ch.1【王騎令旗金箱】解鎖'
    : hasSecretCode
      ? '已由懷舊秘技（OUKI／Konami）解鎖'
      : '須先開啟 Ch.1【王騎令旗金箱】或輸入秘技 OUKI 才可開啟';
  return { unlocked, hasFlagRelic, hasSecretCode, source, reason };
}

function reconcileLegacyRelicsAndUnlocks(campTarget = campaignState, progTarget = v2Progress) {
  if (!campTarget || !campTarget.chapters || !campTarget.chapters.ch1 || !progTarget) return;
  const ch1 = campTarget.chapters.ch1;
  const validCh1Items = new Set((CAMPAIGN_CHAPTER_MAP.ch1.hiddenItems || []).map((it) => it.id));
  const addCh1Relic = (id) => {
    const canon = mapRelicId(id);
    if (validCh1Items.has(canon) && !ch1.foundItems.includes(canon)) {
      ch1.foundItems.push(canon);
    }
  };

  // 1. 補齊舊版遺漏的 Ch.1 暗寶紀錄（僅在全戰役完全無現代武力暗寶的 v1 古老存檔時遷移青銅戰刃，杜絕跨章幻影 +1）
  const hasAnyFoundStrRelic = CAMPAIGN_CHAPTERS.some((ch) => {
    const found = (campTarget.chapters[ch.id] && campTarget.chapters[ch.id].foundItems) || [];
    return (ch.hiddenItems || []).some((it) => found.includes(it.id) && Number(it.bonuses && it.bonuses.str) > 0);
  });
  if (progTarget.speedBoots) addCh1Relic('chest_steed');
  if ((progTarget.strBonusChest || 0) >= 6 && !hasAnyFoundStrRelic) addCh1Relic('chest_bronze_blade');
  if (progTarget.oukiUnlocked && ch1.cleared) addCh1Relic('chest_ouki_scroll');

  // 2. 反向同步解鎖旗標與開關合法性（僅 Ch.1 青銅戰刃寫入 strBonusChest，未滿足條件不可強制啟用王騎）
  if (ch1.foundItems.includes('chest_steed')) progTarget.speedBoots = true;
  if (ch1.foundItems.includes('chest_bronze_blade')) {
    progTarget.strBonusChest = Math.max(progTarget.strBonusChest || 0, 6);
  } else if (hasAnyFoundStrRelic && (progTarget.strBonusChest || 0) > 0) {
    progTarget.strBonusChest = 0;
  }
  const oukiStatus = getOukiUnlockStatus(campTarget, progTarget);
  progTarget.oukiUnlocked = oukiStatus.unlocked;
  if (!oukiStatus.unlocked && typeof v2Prefs !== 'undefined') {
    v2Prefs.oukiEnabled = false;
  }

  // 3. 同步通關章節紀錄至標準／彩蛋戰績
  syncClearedChaptersToStats(campTarget, progTarget);
}

const campaignState = (() => {
  let metaCampaign = null;
  let saveCampaign = null;
  let saveMap = null;
  try {
    const rawMeta = localStorage.getItem(META_KEY);
    if (rawMeta) {
      const parsedMeta = JSON.parse(rawMeta);
      if (parsedMeta && parsedMeta.campaign) metaCampaign = parsedMeta.campaign;
    }
  } catch (_) {}
  try {
    const rawSave = localStorage.getItem(SAVE_KEY);
    if (rawSave) {
      const parsedSave = JSON.parse(rawSave);
      if (parsedSave && parsedSave.namespace === GAME_CONFIG.namespace) {
        if (parsedSave.campaign) saveCampaign = parsedSave.campaign;
        if (parsedSave.mapState) saveMap = parsedSave.mapState;
      }
    }
  } catch (_) {}
  const base = normalizeCampaignState(metaCampaign || saveCampaign, saveMap);
  if (metaCampaign && saveCampaign) {
    mergeCampaignState(base, normalizeCampaignState(saveCampaign, saveMap), false);
  }
  reconcileLegacyRelicsAndUnlocks(base, v2Progress);
  const hasAnyMainChapterProgress = CAMPAIGN_CHAPTERS.some((ch) => {
    const p = base.chapters[ch.id];
    return Boolean(p && (p.cleared || (p.clearedNodes && p.clearedNodes.length > 0) || (p.foundItems && p.foundItems.length > 0)));
  });
  if (hasAnyMainChapterProgress && isPrologueIncomplete(v2Progress)) {
    v2Progress.prologue = normalizePrologueState(v2Progress.prologue, true);
  }
  if (!metaCampaign && !saveCampaign && isPrologueIncomplete(v2Progress) && !hasAnyMainChapterProgress && typeof PROLOGUE_CHAPTER !== 'undefined') {
    base.activeChapterId = 'ch0';
  } else if (base.activeChapterId === 'ch0' && !isPrologueIncomplete(v2Progress)) {
    base.activeChapterId = 'ch1';
  }
  return base;
})();

function completePrologue(skipped = false, options = {}) {
  const { enterCh1Map = false, grantRallyXp = 0, persistPref = false, silent = false } = options;
  if (persistPref && skipped) {
    v2Prefs.skipPrologue = true;
    saveV2Prefs();
  }
  v2Progress.prologue = {
    completed: true,
    skipped: Boolean(skipped),
    unlockedIds: DEFAULT_ACTIVE_SQUAD_IDS.slice(),
    clearedNodes: PROLOGUE_NODE_IDS.slice()
  };
  v2Progress.activeSquadIds = DEFAULT_ACTIVE_SQUAD_IDS.slice();
  if (grantRallyXp > 0) {
    grantPartyXp(grantRallyXp);
  }
  if (!enterCh1Map && campaignState.activeChapterId === 'ch0') {
    campaignState.activeChapterId = 'ch1';
  }
  saveV2Meta();
  if (typeof applyActiveSquadToParty === 'function') {
    applyActiveSquadToParty(true);
    state.allies.forEach((u) => {
      if (u) {
        u.hp = u.maxHp;
        u.morale = Math.max(u.morale || 75, 78);
      }
    });
  }
  if (enterCh1Map && typeof CampaignEngine !== 'undefined' && typeof CampaignEngine.switchChapter === 'function') {
    CampaignEngine.switchChapter('ch1', { enterMap: true, silent });
  } else if (typeof refreshTitleSaveState === 'function') {
    refreshTitleSaveState();
  }
  return true;
}

function getItemWildDropCap(itemId) {
  const it = (GAME_CONFIG.items || []).find((x) => x.id === itemId);
  if (!it) return 0;
  if (itemId === 'rations') return getBaseRationsLimit();
  const extra = (typeof WILD_CONSUMABLE_DROPS !== 'undefined' && Number.isFinite(WILD_CONSUMABLE_DROPS.extraCapOverInit))
    ? WILD_CONSUMABLE_DROPS.extraCapOverInit
    : 3;
  return getItemInitCount(it) + extra;
}

function rollWildConsumableDrop(rollOverride = null, pickOverride = null) {
  if (typeof WILD_CONSUMABLE_DROPS === 'undefined' || !Array.isArray(WILD_CONSUMABLE_DROPS.pool)) return null;
  const roll = (typeof rollOverride === 'number' && Number.isFinite(rollOverride)) ? rollOverride : Math.random();
  if (roll >= WILD_CONSUMABLE_DROPS.chance) return null;
  const pool = WILD_CONSUMABLE_DROPS.pool;
  const totalWeight = pool.reduce((s, e) => s + (e.weight || 1), 0) || 1;
  let pick = ((typeof pickOverride === 'number' && Number.isFinite(pickOverride)) ? pickOverride : Math.random()) * totalWeight;
  let chosenId = pool[0].itemId;
  for (let i = 0; i < pool.length; i += 1) {
    pick -= (pool[i].weight || 1);
    if (pick <= 0) {
      chosenId = pool[i].itemId;
      break;
    }
  }
  const tryOrder = [chosenId, ...pool.map((p) => p.itemId).filter((id) => id !== chosenId), 'rations'];
  for (let i = 0; i < tryOrder.length; i += 1) {
    const id = tryOrder[i];
    const cap = getItemWildDropCap(id);
    const cur = Math.max(0, Math.floor(Number(state.items && state.items[id]) || 0));
    if (cur < cap) {
      state.items[id] = cur + 1;
      const def = (GAME_CONFIG.items || []).find((x) => x.id === id);
      return {
        itemId: id,
        icon: def ? def.icon : '🎒',
        name: def ? def.name : id,
        newCount: state.items[id],
        cap,
        capped: false
      };
    }
  }
  const chosenCap = getItemWildDropCap(chosenId);
  const chosenDef = (GAME_CONFIG.items || []).find((x) => x.id === chosenId);
  const chosenCur = Math.max(0, Math.floor(Number(state.items && state.items[chosenId]) || 0));
  return { itemId: chosenId, icon: chosenDef ? chosenDef.icon : '🎒', name: chosenDef ? chosenDef.name : chosenId, newCount: chosenCur, cap: chosenCap, capped: true };
}

// 若舊存檔已有勝場或通關紀錄且未設定 mapTutorialDone，避免對老玩家強跳初次地圖教學
if ((v2Progress.totalWins > 0 || getClearedChapterIds(campaignState).length > 0) && !v2Prefs.mapTutorialDone) {
  try {
    const rawP = localStorage.getItem(PREFS_KEY);
    const parsedP = rawP ? JSON.parse(rawP) : null;
    if (!parsedP || typeof parsedP.mapTutorialDone !== 'boolean') {
      v2Prefs.mapTutorialDone = true;
    }
  } catch (_) {}
}

// 章節通關自動招募飛信隊新戰友（含舊檔無縫回填）
function syncRecruitedAlliesFromCampaign() {
  reconcileLegacyRelicsAndUnlocks(campaignState, v2Progress);
  const newlyRecruited = [];
  (V2_CONFIG.chapterRecruits || []).forEach((ally) => {
    const chProg = campaignState.chapters[ally.recruitChapter];
    if (chProg && chProg.cleared && !v2Progress.recruitedAllies.includes(ally.id)) {
      v2Progress.recruitedAllies.push(ally.id);
      newlyRecruited.push(ally);
    }
  });
  return newlyRecruited;
}
syncRecruitedAlliesFromCampaign();

// 全 25 件寶箱／暗寶單一真相來源：統一地圖、軍營、裝備欄與屬性加成
function getRelicCatalog() {
  const list = [];
  CAMPAIGN_CHAPTERS.forEach((ch) => {
    const prog = campaignState.chapters[ch.id] || { foundItems: [] };
    const foundSet = new Set(prog.foundItems || []);
    (ch.hiddenItems || []).forEach((it) => {
      const stype = it.sourceType || (ch.id === 'ch1' ? 'chest' : 'token');
      list.push({
        id: it.id,
        chapterId: ch.id,
        chapterOrder: ch.order,
        chapterShort: ch.shortTitle,
        name: it.name,
        effect: it.effect,
        hint: it.hint,
        sourceType: stype,
        sourceLabel: stype === 'chest' ? '實地金箱' : '破關信物點',
        bonuses: it.bonuses || {},
        found: foundSet.has(it.id)
      });
    });
  });
  return list;
}

function getChapterSetBonuses() {
  const sets = (V2_CONFIG.chapterSetBonuses || []).map((cfg) => {
    const ch = CAMPAIGN_CHAPTER_MAP[cfg.chapterId];
    const total = ch ? (ch.hiddenItems || []).length : 0;
    const prog = campaignState.chapters[cfg.chapterId] || { foundItems: [] };
    const found = (prog.foundItems || []).length;
    const active = total > 0 && found >= total;
    return { ...cfg, found, total, active };
  });
  const totals = { activeCount: 0, totalCount: sets.length, str: 0, hp: 0, sp: 0, fire: 0, rations: 0, sets };
  sets.forEach((s) => {
    if (!s.active) return;
    totals.activeCount += 1;
    const b = s.bonuses || {};
    totals.str += Number(b.str || 0);
    totals.hp += Number(b.hp || 0);
    totals.sp += Number(b.sp || 0);
    totals.fire += Number(b.fire || 0);
    totals.rations += Number(b.rations || 0);
  });
  return totals;
}

function getPromotionBonus() {
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : { lv: v2Progress.level || 1 };
  const lv = rank.lv || 1;
  const tier = lv >= 10 ? 2 : lv >= 5 ? 1 : 0;
  const branchId = tier > 0 && v2Progress.promotionBranch && V2_CONFIG.promotionBranches[v2Progress.promotionBranch]
    ? v2Progress.promotionBranch
    : null;
  if (!branchId) {
    return {
      tier,
      unlocked: tier > 0,
      branchId: null,
      title: tier > 0 ? '待選轉職分岐' : 'Lv.5 解鎖轉職',
      str: 0, hp: 0, sp: 0, spDiscount: 0, spRegen: 0,
      chargeThreshold: GAME_CONFIG.combat.chargeMoraleThreshold,
      critBonus: 0, extraBreak: 0
    };
  }
  const cfg = V2_CONFIG.promotionBranches[branchId];
  const stats = tier >= 2 ? cfg.t2 : cfg.t1;
  return {
    tier,
    unlocked: true,
    branchId,
    icon: cfg.icon,
    name: cfg.name,
    title: tier >= 2 ? cfg.t2Title : cfg.t1Title,
    desc: tier >= 2 ? cfg.t2Desc : cfg.t1Desc,
    ...stats
  };
}

function setPromotionBranch(branchId) {
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : { lv: v2Progress.level || 1 };
  if ((rank.lv || 1) < 5) {
    return { ok: false, msg: '須達 Lv.5（千人將）才可進行轉職分岐！' };
  }
  const cfg = V2_CONFIG.promotionBranches && V2_CONFIG.promotionBranches[branchId];
  if (!cfg) return { ok: false, msg: '無效的轉職路線。' };
  v2Progress.promotionBranch = branchId;
  saveV2Meta();
  if (state.allies && state.allies.length > 0 && !['daily', 'boss_rush', 'squad_vs'].includes(state.battleContext)) {
    applyProgressionBonusesToRoster(state.allies);
  }
  const p = getPromotionBonus();
  if (state.gamePhase === 'battle' && typeof renderAll === 'function') renderAll();
  if (state.gamePhase === 'map' && typeof MapExplorer !== 'undefined' && typeof MapExplorer.syncMapUi === 'function') {
    MapExplorer.syncMapUi(true);
    saveProgress(false, 'map');
  }
  if (state.gamePhase === 'title' && typeof refreshTitleSaveState === 'function') refreshTitleSaveState();
  return { ok: true, msg: `🎖 轉職完成！【${p.title}】已生效（${p.desc}）！`, promotion: p };
}

function getActiveDailyModifier() {
  if (state.battleContext !== 'daily' || !state.dailyTrialModId) return null;
  return (V2_CONFIG.dailyModifiers || []).find((m) => m.id === state.dailyTrialModId) || null;
}

function getActiveRushModifiers() {
  const zero = {
    atkMultBonus: 0,
    frontAtkBonus: 0,
    flankBonus: 0,
    flankBreak: 0,
    fireMultBonus: 0,
    extraFireBreak: 0,
    spDiscount: 0,
    critBonus: 0,
    spRegen: 0,
    extraBreak: 0,
    freeFormSwitch: false,
    defReduction: 0,
    waveMorale: 0,
    roundHealPct: 0,
    roundMorale: 0,
    activeSynergies: []
  };
  if (state.battleContext !== 'boss_rush' || typeof BossRushEngine === 'undefined') return zero;
  const applyObj = (b) => {
    if (!b) return;
    if (b.atkMultBonus) zero.atkMultBonus += b.atkMultBonus;
    if (b.frontAtkBonus) zero.frontAtkBonus += b.frontAtkBonus;
    if (b.flankBonus) zero.flankBonus += b.flankBonus;
    if (b.flankBreak) zero.flankBreak += b.flankBreak;
    if (b.fireMultBonus) zero.fireMultBonus += b.fireMultBonus;
    if (b.extraFireBreak) zero.extraFireBreak += b.extraFireBreak;
    if (b.spDiscount) zero.spDiscount += b.spDiscount;
    if (b.critBonus) zero.critBonus += b.critBonus;
    if (b.spRegen) zero.spRegen += b.spRegen;
    if (b.extraBreak) zero.extraBreak += b.extraBreak;
    if (b.freeFormSwitch) zero.freeFormSwitch = true;
    if (b.defReduction) zero.defReduction += b.defReduction;
    if (b.waveMorale) zero.waveMorale += b.waveMorale;
    if (b.roundHealPct) zero.roundHealPct += b.roundHealPct;
    if (b.roundMorale) zero.roundMorale += b.roundMorale;
  };
  BossRushEngine.getActiveBlessingDefs().forEach(applyObj);
  const synergies = BossRushEngine.getActiveSynergies ? BossRushEngine.getActiveSynergies() : [];
  zero.activeSynergies = synergies;
  synergies.forEach(applyObj);
  const weekly = BossRushEngine.getWeeklyModifier ? BossRushEngine.getWeeklyModifier() : null;
  if (weekly) applyObj(weekly);
  const dilemmaMods = BossRushEngine.getDilemmaModifiers ? BossRushEngine.getDilemmaModifiers() : [];
  if (Array.isArray(dilemmaMods)) dilemmaMods.forEach(applyObj);
  zero.defReduction = Math.min(0.45, zero.defReduction);
  zero.spDiscount = Math.min(0.45, zero.spDiscount);
  return zero;
}

function getRushUiText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const map = (V2_CONFIG.rushI18n && V2_CONFIG.rushI18n.ui) || {};
  return map[l] || map.zh || {};
}

function locRushBlessing(b, lang) {
  if (!b) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const ov = V2_CONFIG.rushI18n && V2_CONFIG.rushI18n.blessings && V2_CONFIG.rushI18n.blessings[l] && V2_CONFIG.rushI18n.blessings[l][b.id];
  return ov ? { ...b, name: ov.name || b.name, desc: ov.desc || b.desc } : b;
}

function locRushSynergy(s, lang) {
  if (!s) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const ov = V2_CONFIG.rushI18n && V2_CONFIG.rushI18n.synergies && V2_CONFIG.rushI18n.synergies[l] && V2_CONFIG.rushI18n.synergies[l][s.id];
  return ov ? { ...s, name: ov.name || s.name, reqLabel: ov.reqLabel || s.reqLabel, desc: ov.desc || s.desc } : s;
}

function locRushWeekly(w, lang) {
  if (!w) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const ov = V2_CONFIG.rushI18n && V2_CONFIG.rushI18n.weekly && V2_CONFIG.rushI18n.weekly[l] && V2_CONFIG.rushI18n.weekly[l][w.id];
  return ov ? { ...w, name: ov.name || w.name, desc: ov.desc || w.desc } : w;
}

function locRushDilemma(d, lang) {
  if (!d) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const ov = V2_CONFIG.rushI18n && V2_CONFIG.rushI18n.dilemmas && V2_CONFIG.rushI18n.dilemmas[l] && V2_CONFIG.rushI18n.dilemmas[l][d.id];
  if (!ov) return d;
  return {
    ...d,
    title: ov.title || d.title,
    desc: ov.desc || d.desc,
    optionA: { ...d.optionA, tag: ov.aTag || d.optionA.tag, label: ov.aLabel || d.optionA.label, desc: ov.aDesc || d.optionA.desc },
    optionB: { ...d.optionB, tag: ov.bTag || d.optionB.tag, label: ov.bLabel || d.optionB.label, desc: ov.bDesc || d.optionB.desc }
  };
}

function isStrategistUnlocked(stratDef) {
  if (!stratDef) return false;
  if (typeof stratDef === 'string') {
    const roster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
    stratDef = roster.find((s) => s.id === stratDef);
    if (!stratDef) return false;
  }
  if (stratDef.requiresOukiUnlock) {
    return (typeof getOukiUnlockStatus === 'function')
      ? getOukiUnlockStatus().unlocked
      : Boolean(v2Progress && v2Progress.oukiUnlocked);
  }
  if (stratDef.requiresRecruitId) {
    const recruited = Array.isArray(v2Progress && v2Progress.recruitedAllies) && v2Progress.recruitedAllies.includes(stratDef.requiresRecruitId);
    const chCleared = Boolean(
      stratDef.requiresChapterId &&
      typeof campaignState !== 'undefined' &&
      campaignState && campaignState.chapters &&
      campaignState.chapters[stratDef.requiresChapterId] &&
      campaignState.chapters[stratDef.requiresChapterId].cleared
    );
    return Boolean(recruited || chCleared);
  }
  return true;
}

function getActiveStrategist() {
  const roster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
  const wantId = (typeof v2Progress !== 'undefined' && v2Progress.strategistId) ? v2Progress.strategistId : 'karyoten';
  const found = roster.find((s) => s.id === wantId) || roster[0] || GAME_CONFIG.strategist;
  if (found && !isStrategistUnlocked(found)) {
    return roster[0] || GAME_CONFIG.strategist;
  }
  return found;
}

function getLocStrategist(stratOrId, lang) {
  const roster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
  const base = typeof stratOrId === 'string'
    ? (roster.find((s) => s.id === stratOrId) || getActiveStrategist())
    : (stratOrId || getActiveStrategist());
  const deepT = getDeepText(lang);
  const ov = (deepT && deepT.strategists && deepT.strategists[base.id]) || null;
  return {
    ...base,
    name: (ov && ov.name) || base.name,
    shortName: (ov && ov.short) || base.shortName,
    role: (ov && ov.role) || base.role || '',
    passive: (ov && ov.passive) || base.passiveDesc || '',
    quote: (ov && ov.quote) || base.quote || ''
  };
}

function getLocItem(itemOrId, lang) {
  const base = typeof itemOrId === 'string'
    ? (GAME_CONFIG.items.find((it) => it.id === itemOrId) || GAME_CONFIG.items[0])
    : (itemOrId || GAME_CONFIG.items[0]);
  const deepT = getDeepText(lang);
  const ov = (deepT && deepT.itemsCatalog && deepT.itemsCatalog[base.id]) || null;
  return {
    ...base,
    name: (ov && ov.name) || base.name,
    desc: (ov && ov.desc) || base.desc
  };
}

function setActiveStrategist(stratId) {
  const roster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
  const found = roster.find((s) => s.id === stratId);
  if (!found) return { ok: false, msg: '無效的軍師編號' };
  if (!isStrategistUnlocked(found)) {
    if (found.requiresOukiUnlock) return { ok: false, msg: '需先取得王騎令旗解鎖大將軍王騎！' };
    return { ok: false, msg: `需先${found.unlockHint || '推章入隊'}才可任命此軍師！` };
  }
  v2Progress.strategistId = found.id;
  const prevMaxSp = Math.max(1, Number(state.maxSp) || GAME_CONFIG.strategist.maxSp);
  const prevSp = clamp(Number(state.sp) || 0, 0, prevMaxSp);
  const newMaxSp = getMaxSpLimit();
  state.maxSp = newMaxSp;
  state.sp = prevSp >= prevMaxSp
    ? newMaxSp
    : clamp(Math.floor((prevSp / prevMaxSp) * newMaxSp), 0, newMaxSp);
  if (state.gamePhase !== 'battle') {
    if (typeof ensurePartyInitialized === 'function') ensurePartyInitialized();
    const tonicDef = GAME_CONFIG.items.find((it) => it.id === 'sp_tonic');
    const baseTonic = tonicDef ? tonicDef.initialCount : 2;
    const targetTonic = baseTonic + (found.extraTonic || 0);
    if (found.extraTonic > 0 && (state.items.sp_tonic || 0) < targetTonic) {
      state.items.sp_tonic = targetTonic;
    } else if (!found.extraTonic && (state.items.sp_tonic || 0) > baseTonic) {
      state.items.sp_tonic = baseTonic;
    }
  }
  if (typeof ensureHudStrategistSprite === 'function') ensureHudStrategistSprite(true);
  if (typeof updateHeaderAndHints === 'function') updateHeaderAndHints();
  saveV2Meta();
  saveProgress(false);
  const locS = getLocStrategist(found);
  const langNow = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
  const msg = langNow === 'en'
    ? `🪶 Strategist appointed: ${locS.name} (${locS.role})`
    : langNow === 'ja'
      ? `🪶 軍師任命：【${locS.name}】（${locS.role}）`
      : langNow === 'ko'
        ? `🪶 군사 임명: 【${locS.name}】 (${locS.role})`
        : `🪶 已任命本陣軍師：【${locS.name}】（${locS.role}）！`;
  return { ok: true, strategist: found, msg };
}

// v59：📜 軍師錦囊（4 語本地化查詢）與 ⚡ 一鍵 3 套流派快換（猛攻／奇策／鐵壁）
const STRATAGEM_I18N = {
  zh: {
    spark_order: { name: '戰機點火令', shortDesc: '免費召喚本能火種（已有則全軍回血+14%）＋全軍士氣+10・SP+10' },
    dance_focus: { name: '巫舞凝神訣', shortDesc: '本回合無視八卦偏斜、QTE 一閃+260ms、普攻+18%＆突擊+30%' },
    swift_logistics: { name: '連環變陣策', shortDesc: '本回合無限免費變陣＋軍氣+25%＋前排回血+15%＋士氣補至85' },
    great_roar: { name: '怪鳥大軍令', shortDesc: '即破敵軍陣型＋全敵護盾-2＆士氣-18＋本回合武力攻擊+20%' }
  },
  ja: {
    spark_order: { name: '戦機点火令', shortDesc: '本能火種を強制出現（既存なら全体回復+14%）＋士気+10・SP+10' },
    dance_focus: { name: '巫舞凝神訣', shortDesc: '本ターン八卦偏向無効・一閃+260ms・単攻+18%＆突撃+30%' },
    swift_logistics: { name: '連環変陣策', shortDesc: '本ターン陣形切替無制限＋軍気+25%＋前衛回復+15%＋士気85保証' },
    great_roar: { name: '怪鳥大軍令', shortDesc: '敵陣即破＋敵全体盾-2＆士気-18＋本ターン物理攻撃+20%' }
  },
  en: {
    spark_order: { name: 'Spark Signal', shortDesc: 'Force-spawn Instinct Spark (or +14% team heal if active) + Morale +10 & +10 SP' },
    dance_focus: { name: 'Shiyuu Focus', shortDesc: 'This turn: bypass Bagua deflect, +260ms QTE window, +18% ATK & +30% Charge' },
    swift_logistics: { name: 'Fluid Logistics', shortDesc: 'This turn: unlimited free Formation shifts, +25% Gauge, +15% front heal & Morale ≥85' },
    great_roar: { name: 'Great General Roar', shortDesc: 'Shatter enemy formation, all foe Shields -2 & Morale -18, +20% team ATK this turn' }
  },
  ko: {
    spark_order: { name: '전기 점화령', shortDesc: '본능 불씨 즉시 소환(활성 시 전원 회복+14%) + 사기+10 · SP+10' },
    dance_focus: { name: '무무 응신결', shortDesc: '이번 턴 팔괘 편향 무시 · 일섬+260ms · 공격+18% & 돌격+30%' },
    swift_logistics: { name: '연환 변진책', shortDesc: '이번 턴 진형 전환 무제한 + 군기+25% + 전열 회복+15% + 사기 85 보장' },
    great_roar: { name: '괴조 대군령', shortDesc: '적 진형 즉시 파괴 + 적 전체 방패-2 & 사기-18 + 이번 턴 공격+20%' }
  }
};

const BUILD_PRESET_I18N = {
  zh: {
    vanguard: { name: '破陣猛攻', shortLabel: '⚔ 猛攻', desc: '鶴翼陣＋破陣戰印＋猛攻／破盾主槽' },
    tactician: { name: '烈火奇策', shortLabel: '🔥 奇策', desc: '白馬陣＋奇策戰印＋奇策／疾風主槽' },
    ironwall: { name: '鐵壁續航', shortLabel: '🛡 鐵壁', desc: '魚鱗陣＋鐵壁戰印＋續航／破盾主槽' }
  },
  ja: {
    vanguard: { name: '破陣猛攻', shortLabel: '⚔ 猛攻', desc: '鶴翼陣＋破陣戦印＋猛攻／破盾主枠' },
    tactician: { name: '烈火奇策', shortLabel: '🔥 奇策', desc: '白馬陣＋奇策戦印＋奇策／疾風主枠' },
    ironwall: { name: '鉄壁継戦', shortLabel: '🛡 鉄壁', desc: '魚鱗陣＋鉄壁戦印＋継戦／破盾主枠' }
  },
  en: {
    vanguard: { name: 'Vanguard Breaker', shortLabel: '⚔ Assault', desc: 'Crane Wing · Breaker Seal · Assault/Break Slots' },
    tactician: { name: 'Inferno Tactics', shortLabel: '🔥 Tactics', desc: 'White Horse · Tactician Seal · Tactic/Swift Slots' },
    ironwall: { name: 'Ironwall Bastion', shortLabel: '🛡 Bastion', desc: 'Fish Scale · Ironwall Seal · Sustain/Break Slots' }
  },
  ko: {
    vanguard: { name: '파진 맹공', shortLabel: '⚔ 맹공', desc: '학익진 · 파진 전인 · 맹공/파방 주슬롯' },
    tactician: { name: '열화 기책', shortLabel: '🔥 기책', desc: '백마진 · 기책 전인 · 기책/질풍 주슬롯' },
    ironwall: { name: '철벽 지속', shortLabel: '🛡 철벽', desc: '어린진 · 철벽 전인 · 지속/파방 주슬롯' }
  }
};

function getLocStratagem(stratOrId, lang) {
  const roster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
  const base = typeof stratOrId === 'string'
    ? (roster.find((s) => s.id === stratOrId) || getActiveStrategist())
    : (stratOrId || getActiveStrategist());
  const sg = (base && base.stratagem) || (roster[0] && roster[0].stratagem) || null;
  if (!sg) return null;
  const l = lang || (typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh');
  const pack = STRATAGEM_I18N[l] || STRATAGEM_I18N.zh;
  const loc = (pack && pack[sg.id]) || null;
  return {
    ...sg,
    stratId: base.id,
    name: (loc && loc.name) || sg.name,
    shortDesc: (loc && loc.shortDesc) || sg.shortDesc
  };
}

function getLocBuildPreset(presetOrId, lang) {
  const list = GAME_CONFIG.buildPresets || [];
  const base = typeof presetOrId === 'string'
    ? (list.find((p) => p.id === presetOrId) || list[0])
    : (presetOrId || list[0]);
  if (!base) return null;
  const l = lang || (typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh');
  const pack = BUILD_PRESET_I18N[l] || BUILD_PRESET_I18N.zh;
  const loc = (pack && pack[base.id]) || null;
  return {
    ...base,
    name: (loc && loc.name) || base.name,
    shortLabel: (loc && loc.shortLabel) || base.shortLabel,
    desc: (loc && loc.desc) || base.desc
  };
}

function getActiveBuildPresetId() {
  const list = GAME_CONFIG.buildPresets || [];
  const curForm = state.formationId || GAME_CONFIG.stage.defaultFormationId;
  const curSeal = (typeof getActiveWarSeal === 'function' ? getActiveWarSeal().id : v2Progress.warSealId) || 'breaker';
  const hit = list.find((p) => p.formationId === curForm && p.warSealId === curSeal);
  return hit ? hit.id : '';
}

function applyQuickBuildPreset(presetId) {
  const list = GAME_CONFIG.buildPresets || [];
  const preset = list.find((p) => p.id === presetId);
  if (!preset) return { ok: false, msg: 'Invalid build preset' };
  const langNow = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
  const locP = getLocBuildPreset(preset, langNow);

  // 1. 陣型
  if (GAME_CONFIG.formations.some((f) => f.id === preset.formationId)) {
    state.formationId = preset.formationId;
    v2Progress.preferredFormationId = preset.formationId;
  }
  // 2. 名器戰印
  if (typeof setActiveWarSeal === 'function') {
    setActiveWarSeal(preset.warSealId);
  } else {
    v2Progress.warSealId = preset.warSealId;
  }
  // 3. 優先挑選「已解鎖」軍師（嚴格遵守解鎖條件）
  const roster = GAME_CONFIG.strategistRoster || [];
  const pickStrat = (preset.stratPriority || []).find((sid) => {
    const def = roster.find((s) => s.id === sid);
    return def && (typeof isStrategistUnlocked !== 'function' || isStrategistUnlocked(def));
  }) || 'karyoten';
  if (typeof setActiveStrategist === 'function') {
    setActiveStrategist(pickStrat);
  } else {
    v2Progress.strategistId = pickStrat;
  }
  // 4. 依優先詞條自動配入最多 2 件「已尋獲」暗寶至戰術主槽（絕不憑空發寶）
  const catalog = (typeof getRelicCatalog === 'function') ? getRelicCatalog() : [];
  const owned = catalog.filter((r) => r && r.found);
  const pickedRelics = [];
  const archMap = GAME_CONFIG.relicMasterMap || {};
  const maxSlots = GAME_CONFIG.relicMasterMaxSlots || 2;
  (preset.relicArchPriority || []).forEach((archId) => {
    if (pickedRelics.length >= maxSlots) return;
    const match = owned.find((r) => archMap[r.id] === archId && !pickedRelics.includes(r.id));
    if (match) pickedRelics.push(match.id);
  });
  // 若還有空槽且玩家有已尋獲同類第二件或其他暗寶，補滿 2 槽
  if (pickedRelics.length < maxSlots) {
    (preset.relicArchPriority || []).forEach((archId) => {
      owned.forEach((r) => {
        if (pickedRelics.length < maxSlots && archMap[r.id] === archId && !pickedRelics.includes(r.id)) {
          pickedRelics.push(r.id);
        }
      });
    });
  }
  if (pickedRelics.length < maxSlots) {
    owned.forEach((r) => {
      if (pickedRelics.length < maxSlots && !pickedRelics.includes(r.id)) {
        pickedRelics.push(r.id);
      }
    });
  }
  v2Progress.masterRelicIds = pickedRelics.slice(0, maxSlots);
  saveV2Meta();
  saveProgress(false);

  const deepT = getDeepText(langNow);
  const locF = (deepT && deepT.formations && deepT.formations[state.formationId]) || null;
  const fDef = getFormation(state.formationId);
  const formName = (locF && locF.name) || (fDef ? fDef.name : state.formationId);
  const locS = getLocStrategist(pickStrat, langNow);
  const msg = langNow === 'en'
    ? `⚡ Preset [${locP.name}] applied: ${formName} · ${locS.name} · ${pickedRelics.length}/${maxSlots} Master Slots`
    : langNow === 'ja'
      ? `⚡ 流派切替【${locP.name}】：${formName}・軍師 ${locS.name}・主枠 ${pickedRelics.length}/${maxSlots}`
      : langNow === 'ko'
        ? `⚡ 유파 프리셋 [${locP.name}] 적용: ${formName} · 군사 ${locS.name} · 주슬롯 ${pickedRelics.length}/${maxSlots}`
        : `⚡ 已套用流派【${locP.name}】：${formName}・軍師 ${locS.name}・暗寶主槽 ${pickedRelics.length}/${maxSlots}`;
  return { ok: true, presetId: preset.id, preset: locP, formationId: state.formationId, strategistId: pickStrat, masterRelicIds: pickedRelics, msg };
}

function getActiveWarSeal() {
  const list = GAME_CONFIG.warSeals || [];
  const wantId = (typeof v2Progress !== 'undefined' && v2Progress.warSealId) ? v2Progress.warSealId : 'breaker';
  const def = list.find((s) => s.id === wantId) || list[0] || {
    id: 'breaker', icon: '⚔', name: '破陣猛攻印', archetype: '突擊破盾流',
    tiers: [{ singleAtkBonus: 0.08, brokenAtkBonus: 0.15, chargeBreakBonus: 1, hitBondBonus: 0 }]
  };
  const foundRelics = (typeof getRelicBonuses === 'function') ? (getRelicBonuses().foundCount || 0) : 0;
  const tierIdx = foundRelics >= 13 ? 2 : (foundRelics >= 5 ? 1 : 0);
  const tierRoman = tierIdx === 2 ? 'III' : (tierIdx === 1 ? 'II' : 'I');
  const stats = (def.tiers && def.tiers[tierIdx]) || (def.tiers && def.tiers[0]) || {};
  return {
    id: def.id,
    icon: def.icon,
    name: def.name,
    archetype: def.archetype,
    tierIdx,
    tierRoman,
    foundRelics,
    stats
  };
}

function setActiveWarSeal(sealId) {
  const list = GAME_CONFIG.warSeals || [];
  const found = list.find((s) => s.id === sealId);
  if (!found) return { ok: false, msg: '無效的戰印編號' };
  v2Progress.warSealId = found.id;
  saveV2Meta();
  saveProgress(false);
  const cur = getActiveWarSeal();
  const langNow = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
  const deepT = getDeepText(langNow);
  const locSeal = (deepT && deepT.warSealUi && deepT.warSealUi.seals && deepT.warSealUi.seals[found.id]) || null;
  const sName = (locSeal && locSeal.name) || found.name;
  const msg = langNow === 'en'
    ? `🔱 War Seal equipped: ${sName} (Tier ${cur.tierRoman})`
    : langNow === 'ja'
      ? `🔱 戦印装備：【${sName}】（共鳴 ${cur.tierRoman} 階）`
      : langNow === 'ko'
        ? `🔱 전인 장착: 【${sName}】 (공명 ${cur.tierRoman}단계)`
        : `🔱 已配裝名器戰印：【${sName}】（暗寶共鳴 ${cur.tierRoman} 階）！`;
  return { ok: true, seal: cur, msg };
}

// v53 路線 A：飛信隊角色專屬戰場絕活讀取與多語化
function getHeroTraitDef(unitOrId) {
  const id = typeof unitOrId === 'string' ? unitOrId : (unitOrId && unitOrId.id);
  if (!id || !GAME_CONFIG.heroTraits) return null;
  return GAME_CONFIG.heroTraits[id] || null;
}

function getLocHeroTrait(unitOrId, lang) {
  const base = getHeroTraitDef(unitOrId);
  if (!base) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const deepT = (typeof getDeepText === 'function') ? getDeepText(l) : null;
  const ov = (deepT && deepT.heroTraitsUi && deepT.heroTraitsUi.traits && deepT.heroTraitsUi.traits[base.id]) || null;
  return {
    ...base,
    name: (ov && ov.name) || base.name,
    shortDesc: (ov && ov.shortDesc) || base.shortDesc
  };
}

// v53 路線 C：25 暗寶 2 格「戰術主槽」流派詞條與雙槽構築計算
function getRelicMasterArchetype(relicId) {
  const map = GAME_CONFIG.relicMasterMap || {};
  const archId = map[relicId] || null;
  if (!archId || !GAME_CONFIG.relicMasterArchetypes) return null;
  return GAME_CONFIG.relicMasterArchetypes[archId] || null;
}

function getLocMasterArchetype(archOrId, lang) {
  const arch = typeof archOrId === 'string'
    ? (GAME_CONFIG.relicMasterArchetypes && GAME_CONFIG.relicMasterArchetypes[archOrId])
    : archOrId;
  if (!arch) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const deepT = (typeof getDeepText === 'function') ? getDeepText(l) : null;
  const ov = (deepT && deepT.masterRelicUi && deepT.masterRelicUi.archetypes && deepT.masterRelicUi.archetypes[arch.id]) || null;
  return {
    ...arch,
    name: (ov && ov.name) || arch.name,
    shortEffect: (ov && ov.shortEffect) || arch.shortEffect
  };
}

function getMasterRelicBuild(ignoreBattleLock = false) {
  const maxSlots = GAME_CONFIG.relicMasterMaxSlots || 2;
  const empty = {
    maxSlots,
    slotIds: [],
    slots: [],
    singleAtkBonus: 0,
    chargeChanceBonus: 0,
    tacticDmgBonus: 0,
    spCostFlat: 0,
    defCut: 0,
    roundHealPct: 0,
    bondGainMult: 0,
    startMoraleBonus: 0,
    extraBreak: 0,
    brokenAtkBonus: 0
  };
  if (!ignoreBattleLock && typeof state !== 'undefined' && (state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs')) {
    return empty;
  }
  const rawIds = (typeof v2Progress !== 'undefined' && Array.isArray(v2Progress.masterRelicIds))
    ? v2Progress.masterRelicIds
    : [];
  if (rawIds.length === 0) return empty;
  const catalog = (typeof getRelicCatalog === 'function') ? getRelicCatalog() : [];
  const ownedMap = new Map();
  catalog.forEach((it) => { if (it && it.found) ownedMap.set(it.id, it); });
  const seenArch = new Set();
  rawIds.slice(0, maxSlots).forEach((rid) => {
    const relic = ownedMap.get(rid);
    if (!relic) return;
    const arch = getRelicMasterArchetype(rid);
    if (!arch) return;
    // 同流派疊雙槽採 100% + 70% 邊際遞減，鼓勵混搭與雙修而不致數值失衡
    const weight = seenArch.has(arch.id) ? 0.7 : 1;
    seenArch.add(arch.id);
    empty.slotIds.push(rid);
    empty.slots.push({ relic, archetype: arch, weight });
    if (arch.singleAtkBonus) empty.singleAtkBonus += arch.singleAtkBonus * weight;
    if (arch.chargeChanceBonus) empty.chargeChanceBonus += arch.chargeChanceBonus * weight;
    if (arch.tacticDmgBonus) empty.tacticDmgBonus += arch.tacticDmgBonus * weight;
    if (arch.spCostFlat) empty.spCostFlat += Math.round(arch.spCostFlat * weight);
    if (arch.defCut) empty.defCut += arch.defCut * weight;
    if (arch.roundHealPct) empty.roundHealPct += arch.roundHealPct * weight;
    if (arch.bondGainMult) empty.bondGainMult += arch.bondGainMult * weight;
    if (arch.startMoraleBonus) empty.startMoraleBonus += Math.round(arch.startMoraleBonus * weight);
    if (arch.extraBreak) empty.extraBreak += (weight >= 1 ? arch.extraBreak : 0);
    if (arch.brokenAtkBonus) empty.brokenAtkBonus += arch.brokenAtkBonus * weight;
  });
  return empty;
}

function toggleMasterRelicSlot(relicId) {
  const maxSlots = GAME_CONFIG.relicMasterMaxSlots || 2;
  const catalog = (typeof getRelicCatalog === 'function') ? getRelicCatalog() : [];
  const relic = catalog.find((it) => it.id === relicId);
  const langNow = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
  if (!relic || !relic.found) {
    return {
      ok: false,
      msg: langNow === 'en' ? 'Find this relic first to socket it into a Master Slot.'
        : langNow === 'ja' ? '先にこの暗宝を獲得すると主槽に装着できます。'
        : langNow === 'ko' ? '먼저 이 암보를 획득해야 전술 주슬롯에 장착할 수 있습니다.'
        : '需先尋獲此暗寶，才可裝入戰術主槽！'
    };
  }
  const arch = getRelicMasterArchetype(relicId);
  if (!arch) return { ok: false, msg: '無效的暗寶主槽配置' };
  const cur = Array.isArray(v2Progress.masterRelicIds) ? v2Progress.masterRelicIds.slice() : [];
  const locR = (typeof getLocRelic === 'function') ? getLocRelic(relic, langNow) : { name: relic.name };
  const locA = getLocMasterArchetype(arch, langNow);
  const existIdx = cur.indexOf(relicId);
  if (existIdx !== -1) {
    cur.splice(existIdx, 1);
    v2Progress.masterRelicIds = cur;
    saveV2Meta();
    saveProgress(false);
    return {
      ok: true,
      equipped: false,
      msg: langNow === 'en' ? `💠 Unsocketed [${locR.name}] from Master Slot (${cur.length}/${maxSlots})`
        : langNow === 'ja' ? `💠 主槽から【${locR.name}】を解除しました（${cur.length}/${maxSlots}）`
        : langNow === 'ko' ? `💠 전술 주슬롯에서 【${locR.name}】 해제 (${cur.length}/${maxSlots})`
        : `💠 已從戰術主槽卸下【${locR.name}】（目前 ${cur.length}/${maxSlots} 槽）`
    };
  }
  let replacedName = '';
  if (cur.length >= maxSlots) {
    const oldId = cur.shift();
    const oldRel = catalog.find((it) => it.id === oldId);
    replacedName = oldRel ? ((typeof getLocRelic === 'function' ? getLocRelic(oldRel, langNow).name : oldRel.name)) : '';
  }
  cur.push(relicId);
  v2Progress.masterRelicIds = cur;
  saveV2Meta();
  saveProgress(false);
  const msg = langNow === 'en'
    ? `💠 Socketed [${locR.name}] (${arch.icon} ${locA.name}: ${locA.shortEffect})${replacedName ? ` · Replaced ${replacedName}` : ''}`
    : langNow === 'ja'
      ? `💠 主槽装着：【${locR.name}】（${arch.icon}${locA.name}：${locA.shortEffect}）${replacedName ? `・${replacedName}と入替` : ''}`
      : langNow === 'ko'
        ? `💠 주슬롯 장착: 【${locR.name}】 (${arch.icon} ${locA.name}: ${locA.shortEffect})${replacedName ? ` · ${replacedName} 교체` : ''}`
        : `💠 已裝入戰術主槽：【${locR.name}】（${arch.icon}${locA.name}：${locA.shortEffect}）${replacedName ? `・已替換 ${replacedName}` : ''}！`;
  return { ok: true, equipped: true, msg };
}

function getEffectiveTacticSpCost(tactic) {
  if (!tactic) return 0;
  const base = Number(tactic.spCost || 0);
  const strat = getActiveStrategist();
  const stratFlat = (state.battleContext === 'daily') ? 0 : (strat.spCostFlat || 0);
  const seal = (state.battleContext === 'daily') ? null : getActiveWarSeal();
  const sealDisc = (seal && seal.id === 'tactician' && seal.stats.spDiscount) ? seal.stats.spDiscount : 0;
  const masterBuild = getMasterRelicBuild();
  const masterFlat = masterBuild.spCostFlat || 0;
  const promoDisc = (state.battleContext === 'daily' || state.battleContext === 'boss_rush')
    ? 0
    : (getPromotionBonus().spDiscount || 0);
  const bondDisc = (typeof AllyBondRelations !== 'undefined') ? (AllyBondRelations.getCombatBonuses().spDiscount || 0) : 0;
  const dailyMod = getActiveDailyModifier();
  const dailyDisc = dailyMod && dailyMod.spDiscount ? dailyMod.spDiscount : 0;
  const rushDisc = getActiveRushModifiers().spDiscount || 0;
  const mult = Math.max(0.45, 1 - promoDisc - bondDisc - dailyDisc - rushDisc - sealDisc);
  return Math.max(4, Math.round(base * mult) + stratFlat + masterFlat);
}

function getUiText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  return (V2_CONFIG.uiI18n && (V2_CONFIG.uiI18n[l] || V2_CONFIG.uiI18n.zh)) || V2_CONFIG.uiI18n.zh;
}

function getDeepText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  return (V2_CONFIG.deepI18n && (V2_CONFIG.deepI18n[l] || V2_CONFIG.deepI18n.zh)) || V2_CONFIG.deepI18n.zh;
}

function getV23Text(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  return (V2_CONFIG.v23I18n && (V2_CONFIG.v23I18n[l] || V2_CONFIG.v23I18n.zh)) || V2_CONFIG.v23I18n.zh;
}

function getPText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const uiMap = V2_CONFIG.pI18n && V2_CONFIG.pI18n.ui;
  return (uiMap && (uiMap[l] || uiMap.zh)) || {};
}

function getLocRankTitle(lv, fallbackTitle = '', lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  if (l === 'zh') return fallbackTitle;
  const pT = getPText(l);
  const idx = clamp((Number(lv) || 1) - 1, 0, 9);
  return (pT.rankTitles && pT.rankTitles[idx]) || fallbackTitle;
}

function getLocChapter(chId = (typeof campaignState !== 'undefined' ? campaignState.activeChapterId : 'ch1'), lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const base = (chId === 'ch0' && typeof PROLOGUE_CHAPTER !== 'undefined')
    ? PROLOGUE_CHAPTER
    : ((typeof CAMPAIGN_CHAPTER_MAP !== 'undefined' && CAMPAIGN_CHAPTER_MAP[chId])
      || (typeof CAMPAIGN_CHAPTERS !== 'undefined' && CAMPAIGN_CHAPTERS[0])
      || { id: chId || 'ch1', order: 1, title: '', shortTitle: '', mapTitle: '', bossSummary: '', puzzleHint: {} });
  const chMap = V2_CONFIG.pI18n && V2_CONFIG.pI18n.chapters && V2_CONFIG.pI18n.chapters[l];
  const ov = l !== 'zh' && chMap ? chMap[base.id] : null;
  const theme = (typeof CampaignEngine !== 'undefined' && CampaignEngine.getMapTheme) ? CampaignEngine.getMapTheme(base.id) : null;
  const defaultCh1Opening = [
    { speaker: 'shin', text: '這裡就是蛇甘平原！大夥兒跟緊我，我們要一路殺穿東北隘口，成為天下大將軍！' },
    { speaker: 'karyoten', text: '信，別衝太快啦！草叢裡藏著魏軍伏兵，但也藏有補血軍糧與神兵金寶箱，小心搜索再迎戰縛虎申！' }
  ];
  const nativeOpening = (Array.isArray(base.introDialogue) && base.introDialogue.length > 0) ? base.introDialogue : defaultCh1Opening;
  const nodeLabels = (ov && ov.nodeLabels) || {};
  return {
    id: base.id,
    title: (ov && ov.title) || base.title,
    shortTitle: (ov && ov.shortTitle) || base.shortTitle,
    mapTitle: (ov && ov.mapTitle) || base.mapTitle,
    hudShort: (ov && ov.hudShort) || (theme && theme.hudShort) || base.mapTitle,
    bossSummary: (ov && ov.bossSummary) || base.bossSummary,
    faction: (ov && ov.faction) || null,
    region: (ov && ov.region) || (base.atlasPos && base.atlasPos.region) || base.terrain || '',
    clearTag: (ov && ov.clearTag) || (theme && theme.clearTag) || '',
    puzzleTitle: (ov && ov.puzzleTitle) || (base.puzzleHint && base.puzzleHint.title) || '',
    shortHint: (ov && ov.shortHint) || (base.puzzleHint && base.puzzleHint.shortHint) || '',
    clueHint: (ov && ov.clueHint !== undefined) ? ov.clueHint : ((base.puzzleHint && base.puzzleHint.clueHint) || ''),
    opening: (ov && Array.isArray(ov.opening) && ov.opening.length > 0) ? ov.opening : nativeOpening,
    nodeLabel: (nodeId, fallback = '') => (nodeLabels[nodeId] || fallback)
  };
}

function getLocCodex(charId, lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  const aliasMap = { rinko_dual: 'ch3_rinko', kanmei_mace: 'ch4_kanmei', riboku_strat: 'ch8_riboku' };
  const key = aliasMap[charId] || charId;
  const baseBio = (V2_CONFIG.codexBios && V2_CONFIG.codexBios[key]) || {};
  const preset = (typeof allyRosterPresets !== 'undefined' && allyRosterPresets[key])
    || (typeof enemyRosterPresets !== 'undefined' && enemyRosterPresets[key])
    || null;
  const baseName = (preset && preset.name)
    || (key === 'ch2_zhaozhuang' ? '趙莊' : key === 'ch3_rinko' ? '猛將輪虎' : key === 'ch4_kanmei' ? '大將汗明' : key === 'ch7_houken' ? '武神龐煖' : key === 'ch8_riboku' ? '大將軍李牧' : charId);
  if (l === 'zh') {
    return {
      name: baseName,
      role: baseBio.role || (preset && preset.title) || '',
      quote: baseBio.quote || '',
      bio: baseBio.bio || ''
    };
  }
  const cMap = V2_CONFIG.pI18n && V2_CONFIG.pI18n.codex && V2_CONFIG.pI18n.codex[l];
  const ov = cMap && cMap[key];
  return {
    name: (ov && ov.name) || baseName,
    role: (ov && ov.role) || baseBio.role || (preset && preset.title) || '',
    quote: (ov && ov.quote) || baseBio.quote || '',
    bio: (ov && ov.bio) || baseBio.bio || ''
  };
}

function getLocRelic(relic, lang) {
  if (!relic) return { name: '', effect: '' };
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  if (l === 'zh') return { name: relic.name, effect: relic.effect || '' };
  const rMap = V2_CONFIG.pI18n && V2_CONFIG.pI18n.relics && V2_CONFIG.pI18n.relics[l];
  const ov = rMap && rMap[relic.id];
  return {
    name: (ov && ov.n) || relic.name,
    effect: (ov && ov.e) || relic.effect || ''
  };
}

function getLocSet(setObj, lang) {
  if (!setObj) return { name: '', effect: '' };
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
  if (l === 'zh') return { name: setObj.name, effect: setObj.effect || '' };
  const sMap = V2_CONFIG.pI18n && V2_CONFIG.pI18n.sets && V2_CONFIG.pI18n.sets[l];
  const ov = sMap && sMap[setObj.chapterId];
  return {
    name: (ov && ov.name) || setObj.name,
    effect: (ov && ov.effect) || setObj.effect || ''
  };
}

function getActiveTerrainAura(terrainStr = state.currentBattleTerrain) {
  const auras = V2_CONFIG.terrainAuras || [];
  const txt = String(terrainStr || GAME_CONFIG.stage.terrain || '丘陵');
  for (let i = 0; i < auras.length; i += 1) {
    const a = auras[i];
    if (Array.isArray(a.keywords) && a.keywords.some((kw) => txt.includes(kw))) {
      return a;
    }
  }
  return auras[auras.length - 1] || { id: 'hills', icon: '🏔', name: '高地優勢', shortTag: '高地・攻+10%', desc: '我軍普攻 +10%', allyAtkMult: 1.10, chargeChanceBonus: 0.08 };
}

function ensureUnitLinePositions(roster) {
  if (!Array.isArray(roster)) return;
  roster.forEach((u, idx) => {
    if (!u) return;
    if (u.linePos !== 'front' && u.linePos !== 'back') {
      u.linePos = idx < 2 ? 'front' : 'back';
    }
  });
}

function getUnitLinePos(unit, rosterList = null) {
  if (!unit) return 'front';
  if (unit.linePos === 'front' || unit.linePos === 'back') return unit.linePos;
  const list = rosterList || (unit.side === 'enemy' ? state.enemies : state.allies) || [];
  const idx = list.findIndex((u) => u && u.id === unit.id);
  return idx >= 0 && idx < 2 ? 'front' : 'back';
}

function toggleAllyLinePos(unitId) {
  if (state.gamePhase !== 'battle' || state.phase !== 'player' || state.isResolving || duelState.active) {
    return { ok: false, msg: '僅可於我方行動階段調整前／後排陣位！' };
  }
  ensureUnitLinePositions(state.allies);
  const unit = state.allies.find((u) => u && u.id === unitId && u.hp > 0);
  if (!unit) return { ok: false, msg: '找不到可調整的存活我方武將。' };
  const livingFront = state.allies.filter((u) => u && u.hp > 0 && getUnitLinePos(u, state.allies) === 'front');
  const nextPos = getUnitLinePos(unit, state.allies) === 'front' ? 'back' : 'front';
  if (nextPos === 'back' && livingFront.length <= 1) {
    RetroSFX.debuff();
    addLog(`🛡 至少須留 1 名將領鎮守【前排】掩護全軍，${unit.name} 不可退至後排！`, 'sys');
    return { ok: false, msg: '至少須留 1 名將領鎮守前排！' };
  }
  if (nextPos === 'front' && livingFront.length >= 3) {
    RetroSFX.debuff();
    addLog(`🛡 前排陣位已滿（最多 3 名），請先將其他將領調至【後排】！`, 'sys');
    return { ok: false, msg: '前排最多 3 名將領！' };
  }
  unit.linePos = nextPos;
  RetroSFX.target();
  spawnFloatingText(unit.id, nextPos === 'front' ? '⚔前排' : '🛡後排', nextPos === 'front' ? 'morale-up' : 'heal');
  addLog(
    nextPos === 'front'
      ? `⚔ ${unit.name} 前壓至【前排】（近戰 +10%，並挺身掩護後排友軍）！`
      : `🛡 ${unit.name} 退守【後排】（受前排掩護 -18% 近戰傷，可與前排發動側翼夾擊）！`,
    'sys'
  );
  updateUnitRowDom(unit);
  renderUnitsStateOnly();
  return { ok: true, linePos: nextPos };
}

function getFlankStatusForEnemy(enemyId, attackerLinePos, isAllOut = false) {
  if (!enemyId || isAllOut) {
    return { isPincer: false, isChain: false, mult: 1, extraBreak: 0, moraleGain: 0, label: '' };
  }
  const rec = state.roundHitsByEnemy && state.roundHitsByEnemy[enemyId];
  if (!rec || !rec.count) {
    return { isPincer: false, isChain: false, mult: 1, extraBreak: 0, moraleGain: 0, label: '' };
  }
  const aura = getActiveTerrainAura();
  const rushMod = getActiveRushModifiers();
  const opposite = attackerLinePos === 'front' ? 'back' : 'front';
  if (rec.lines && rec.lines[opposite]) {
    const mult = Number((1.22 + (aura.flankBonus || 0) + (rushMod.flankBonus || 0)).toFixed(2));
    return {
      isPincer: true,
      isChain: false,
      mult,
      extraBreak: 1 + (rushMod.flankBreak || 0),
      moraleGain: 4,
      label: `前+後夾擊×${mult}`
    };
  }
  return {
    isPincer: false,
    isChain: true,
    mult: 1.10,
    extraBreak: 0,
    moraleGain: 2,
    label: '連攜集火×1.10'
  };
}

function recordEnemyRoundHit(enemyId, attackerLinePos, attackerId) {
  if (!enemyId) return;
  if (!state.roundHitsByEnemy || typeof state.roundHitsByEnemy !== 'object') {
    state.roundHitsByEnemy = {};
  }
  if (!state.roundHitsByEnemy[enemyId]) {
    state.roundHitsByEnemy[enemyId] = { count: 0, lines: { front: false, back: false }, attackers: [] };
  }
  const rec = state.roundHitsByEnemy[enemyId];
  rec.count += 1;
  if (attackerLinePos === 'front' || attackerLinePos === 'back') {
    rec.lines[attackerLinePos] = true;
  }
  if (attackerId && !rec.attackers.includes(attackerId)) {
    rec.attackers.push(attackerId);
  }
}

function getRelicBonuses() {
  const catalog = getRelicCatalog();
  const setB = getChapterSetBonuses();
  const totals = {
    foundCount: 0,
    totalCount: catalog.length,
    ch1Found: 0,
    ch1Total: (CAMPAIGN_CHAPTER_MAP.ch1.hiddenItems || []).length,
    str: 0,
    hp: 0,
    sp: 0,
    fire: 0,
    rations: 0,
    speedPct: 0,
    setActiveCount: setB.activeCount,
    setTotalCount: setB.totalCount,
    unlocksOuki: false
  };
  catalog.forEach((item) => {
    if (!item.found) return;
    totals.foundCount += 1;
    if (item.chapterId === 'ch1') totals.ch1Found += 1;
    const b = item.bonuses || {};
    totals.str += Number(b.str || 0);
    totals.hp += Number(b.hp || 0);
    totals.sp += Number(b.sp || 0);
    totals.fire += Number(b.fire || 0);
    totals.rations += Number(b.rations || 0);
    totals.speedPct += Number(b.speedPct || 0);
    if (b.unlocksOuki) totals.unlocksOuki = true;
  });
  // 疊加同章暗寶集滿之「章節套裝共鳴」
  totals.str += setB.str;
  totals.hp += setB.hp;
  totals.sp += setB.sp;
  totals.fire += setB.fire;
  totals.rations += setB.rations;
  // 向後相容舊密碼／舊檔之額外武力與鞍具（現代暗寶清單已涵蓋武力時不再以舊欄位覆寫）
  if (totals.str === 0 && (v2Progress.strBonusChest || 0) > 0) {
    totals.str = v2Progress.strBonusChest;
  }
  if (v2Progress.speedBoots && totals.speedPct < 18) totals.speedPct = 18;
  return totals;
}

function getMaxSpLimit() {
  const strat = getActiveStrategist();
  const stratBonusSp = state.battleContext === 'daily' ? 0 : (strat.maxSpBonus || 0);
  const promoSp = state.battleContext === 'daily' ? 0 : (getPromotionBonus().sp || 0);
  const bondSp = (typeof AllyBondRelations !== 'undefined' && state.battleContext !== 'daily')
    ? (AllyBondRelations.getCombatBonuses().maxSpBonus || 0)
    : 0;
  return GAME_CONFIG.strategist.maxSp + stratBonusSp + getRelicBonuses().sp + promoSp + bondSp;
}

function getBaseRationsLimit() {
  const base = GAME_CONFIG.items[0] ? GAME_CONFIG.items[0].initialCount : 5;
  return base + getRelicBonuses().rations;
}

function getItemInitCount(it) {
  if (!it) return 0;
  if (it.id === 'rations') return getBaseRationsLimit();
  if (it.id === 'sp_tonic') {
    const strat = getActiveStrategist();
    const extra = state.battleContext === 'daily' ? 0 : (strat.extraTonic || 0);
    return (it.initialCount || 2) + extra;
  }
  return it.initialCount || 0;
}

function syncCh1ChestsToMapState() {
  const ch1Prog = campaignState.chapters.ch1 || { cleared: false, foundItems: [] };
  const validIds = new Set((MAP_CONFIG.chests || []).map((c) => c.id));
  const merged = new Set();
  (ch1Prog.foundItems || []).map(mapRelicId).forEach((id) => {
    if (validIds.has(id)) merged.add(id);
  });
  if (typeof mapState !== 'undefined' && Array.isArray(mapState.openedChests)) {
    mapState.openedChests.map(mapRelicId).forEach((id) => {
      if (validIds.has(id)) {
        merged.add(id);
        if (!ch1Prog.foundItems.includes(id)) ch1Prog.foundItems.push(id);
      }
    });
    mapState.openedChests = [...merged];
    if (ch1Prog.cleared) mapState.bossCleared = true;
  }
  return [...merged];
}

let isHardResetting = false;

function hardResetAllSaves() {
  isHardResetting = true;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(META_KEY);
    // v39：清除存檔僅刪除戰役進度與暗寶，保留玩家語言／靜音／音量／音源世代偏好，同時重置教學旗標讓新局仍可觸發導引
    const rawPrefs = localStorage.getItem(PREFS_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs);
      if (parsed && typeof parsed === 'object') {
        parsed.battleTutorialDone = false;
        parsed.mapTutorialDone = false;
        parsed.qteTipSeen = false;
        localStorage.setItem(PREFS_KEY, JSON.stringify(parsed));
      }
    }
  } catch (_) {}
  window.location.reload();
}

function saveV2Meta() {
  if (isHardResetting) return;
  try {
    localStorage.setItem(META_KEY, JSON.stringify({
      ...v2Progress,
      campaign: serializeCampaignState()
    }));
  } catch (_) {}
}

const state = {
  sessionId: 0,
  gamePhase: 'title', // 'title' | 'map' | 'battle'
  screen: 'title',
  battleContext: 'direct', // 'direct' | 'random' | 'boss' | 'elite' | 'chapter_node' | 'daily' | 'boss_rush' | 'squad_vs'
  battleUsedEasterEgg: false,
  dailyTrialDateKey: null,
  dailyTrialModId: null,
  dailyTrialTier: 'standard',
  squadChallengeCode: null,
  weatherId: 'clear',           // 僅存於戰鬥記憶體（不寫入永久存檔）
  battleEventTriggered: false,  // 單場突發軍情只觸發一次（僅記憶體）
  rationsBlockedRound: 0,       // 「糧道受阻」僅鎖定該回合軍糧（僅記憶體）
  bondGauge: 25,                // 提案 I：單場羈絆軍氣值 0..100（僅記憶體）
  bondUsedCount: 0,             // 提案 I：本場連攜施放次數（僅記憶體）
  enemyIntents: {},             // 提案 J：本回合敵將預告意圖對照表（僅記憶體）
  battleStats: null,            // 提案 K：本戰 MVP 傷害／破盾／斷招統計（僅記憶體）
  lastBattleMvp: null,          // 提案 K：最近一戰結算 MVP 摘要（僅記憶體）
  lastUnlockedTitles: [],       // 提案 K：本戰新解鎖稱號（僅記憶體）
  battleHighlights: [],         // 提案 M：單場高光戰術時刻紀錄（僅記憶體）
  lastBattleSummary: null,      // 提案 M：最近一戰高光戰報快照（僅記憶體）
  drillWarmupBuff: null,        // 提案 N：軍營演武／旅將請益之「下戰一次性熱身加成」（僅記憶體，防 F5 刷屬性）
  isTravelerSpar: false,        // 提案 N：是否為地圖旅將友誼切磋戰（不耗主線兵力）
  instinctSpark: null,          // v54：本能火種（戰機點火）當回合活躍狀態（僅記憶體）
  battleSparkIgnites: 0,        // v54：本場成功點火次數（僅記憶體）
  sparkFortifyRound: 0,         // v54：鐵壁逆撲點火減傷生效回合（僅記憶體）
  tacticalEvent: null,          // v54：Ch.4–Ch.8 五大戰役事件關狀態（僅記憶體）
  stratagemUsed: false,         // v59：軍師錦囊本戰是否已施展（每戰 1 次、0 SP、不耗回合）
  stratagemBuff: null,          // v59：當回合軍師錦囊增益（dance_focus / swift_logistics / great_roar）
  battleStratagemUsedCount: 0,  // v59：本戰施展軍師錦囊次數
  activeSixGeneralsId: null,    // v59：六將終局討伐進行中試煉 ID（僅記憶體）
  lastSixGeneralsResult: null,  // v59：最近一場六將終局討伐結算摘要
  activeNodeId: null,
  dualWaveIndex: 0,
  hasActiveBattle: false,
  currentBattleTitle: GAME_CONFIG.stage.stageName,
  currentBattleTerrain: GAME_CONFIG.stage.terrain,
  round: 1,
  sp: GAME_CONFIG.strategist.initialSp,
  maxSp: GAME_CONFIG.strategist.maxSp,
  formationId: (typeof v2Progress !== 'undefined' && v2Progress.preferredFormationId && (GAME_CONFIG.formations || []).some((f) => f.id === v2Progress.preferredFormationId))
    ? v2Progress.preferredFormationId
    : GAME_CONFIG.stage.defaultFormationId,
  formationChangedThisRound: false,
  enemyFormationId: null,
  enemyFormationHitsOnCounter: 0,
  enemyFormationRedeployed: false,
  allOutCooldown: 0,
  awakenCooldown: 0,
  roundHitsByEnemy: {},
  lockedTargetId: GAME_CONFIG.enemies[0].id,
  activeAllyIndex: 0,
  actedAllyIds: [],
  allies: [],
  enemies: [],
  items: {},
  logs: [],
  phase: 'player',
  isResolving: false,
  openDrawer: null
};

function createDefaultTrail(x, y, facing = 1) {
  const pts = [];
  const dir = facing === -1 ? 1 : -1;
  for (let i = 0; i < 16; i += 1) {
    const arcX = clamp(x + dir * Math.min(i * 7.5, 58) + ((i % 3) - 1) * 4, 46, MAP_CONFIG.width - 46);
    const arcY = clamp(y + (i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * Math.min(26, 6 + i * 2.2)), 42, MAP_CONFIG.height - 42);
    pts.push({
      x: Math.round(arcX * 10) / 10,
      y: Math.round(arcY * 10) / 10,
      facing
    });
  }
  return pts;
}

function createDefaultMapState() {
  const ch1Prog = (typeof campaignState !== 'undefined' && campaignState.chapters && campaignState.chapters.ch1)
    ? campaignState.chapters.ch1
    : { cleared: false, foundItems: [] };
  const validIds = new Set((MAP_CONFIG.chests || []).map((c) => c.id));
  const ch1Opened = (ch1Prog.foundItems || []).map(mapRelicId).filter((id) => validIds.has(id));
  return {
    x: MAP_CONFIG.spawn.x,
    y: MAP_CONFIG.spawn.y,
    facing: MAP_CONFIG.spawn.facing,
    zone: 'camp',
    trail: createDefaultTrail(MAP_CONFIG.spawn.x, MAP_CONFIG.spawn.y, MAP_CONFIG.spawn.facing),
    stepsInDanger: 0,
    safeSteps: 0,
    safeUntilMs: 0,
    bossCleared: Boolean(ch1Prog.cleared),
    randomWins: 0,
    encounterCount: 0,
    openedChests: [...new Set(ch1Opened)]
  };
}

const mapState = createDefaultMapState();

const mapRuntime = {
  rafId: null,
  lastFrameMs: 0,
  keysDown: new Set(),
  dpadDirs: new Set(),
  moveTarget: null,
  navQueue: [],
  autoNavLabel: '',
  pointerDown: false,
  isMoving: false,
  stepAccumPx: 0,
  trailAccumPx: 0,
  fieldEventSteps: 0,
  lastFieldEventMs: 0,
  walkPhase: 0,
  idleBlend: 1,
  followerPos: new Map(),
  camX: 0,
  camY: 0,
  viewW: 360,
  viewH: 420,
  dpr: 1,
  encounterLocked: false,
  bossDialogSprite: null,
  spritePool: new Map(),
  staticLayerCanvas: null,
  staticLayerDirty: true,
  ambientMotes: [],
  dust: [],
  lastAutoSaveMs: 0,
  bannerTimer: null,
  lastUiSyncMs: 0
};

const duelState = {
  active: false,
  mode: 'battle', // 'battle' | 'pvp'
  pvpFormat: '1v1', // '1v1' | '3v3'
  pvpP1Queue: [],
  pvpP2Queue: [],
  pvpP1Idx: 0,
  pvpP2Idx: 0,
  pvpTeam1Wins: 0,
  pvpTeam2Wins: 0,
  pvpStage: 'p1', // 'p1' | 'pass' | 'p2'
  pvpP1Move: null,
  pvpP1Unit: null,
  pvpP2Unit: null,
  telegraphMove: null,
  challengerId: null,
  targetId: null,
  round: 1,
  maxRounds: DUEL_CONFIG.maxRounds,
  playerWins: 0,
  enemyWins: 0,
  log: [],
  locked: false,
  usedCount: 0,
  playerHp: 0,
  playerMaxHp: 0,
  enemyHp: 0,
  enemyMaxHp: 0,
  lastPlayerMove: null,
  lastEnemyMove: null,
  lastResult: null,
  finished: false,
  winner: null,
  allyQuote: '',
  enemyQuote: ''
};

// 提案 S6：16-bit 內嵌向量雙劍圖示（取代各瀏覽器易渲染成細 × 的 Unicode ⚔）
const PX_SWORD_SVG = '<svg class="px-sword-ico" viewBox="0 0 16 16" aria-hidden="true">' +
  '<path fill="#f5fbff" d="M2 2h3l5 5-2 2-5-5V2zm12 0h-3L6 7l2 2 5-5V2z"/>' +
  '<path fill="#ffd84d" d="M4.5 9.5l2 2-1.5 1.5-2-2 1.5-1.5zm7 0l-2 2 1.5 1.5 2-2-1.5-1.5z"/>' +
  '<path fill="#b86b2b" d="M2 12l2-2 2 2-2 2H2v-2zm12 0l-2-2-2 2 2 2h2v-2z"/>' +
  '</svg>';

function setTextWithSword(el, rawText) {
  if (!el) return;
  const str = String(rawText == null ? '' : rawText);
  if (!str.includes('⚔')) {
    el.textContent = str;
    return;
  }
  const esc = str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  el.innerHTML = esc.replace(/⚔/g, PX_SWORD_SVG);
}

const allyRowSprites = new Map();
const enemyRowSprites = new Map();
const duelSprites = {
  ally: null,
  enemy: null
};
const strategistSprites = {
  hud: null,
  drawer: null
};
const titleSprites = {
  ally: null,
  enemy: null
};
const shinSprites = {
  row: null,
  duel: null
};

window.allyRosterPresets = allyRosterPresets;
window.enemyRosterPresets = enemyRosterPresets;
window.enemyDuelPresets = enemyDuelPresets;
window.ShinVoxelSprite = ShinVoxelSprite;
window[GAME_CONFIG.namespace] = {
  config: GAME_CONFIG,
  enemyFormations: ENEMY_FORMATIONS,
  v2Config: V2_CONFIG,
  duelConfig: DUEL_CONFIG,
  mapConfig: MAP_CONFIG,
  campaignChapters: CAMPAIGN_CHAPTERS,
  bossVisualSignatures: BOSS_VISUAL_SIGNATURES,
  resolveBossVisual,
  getBossVoxelPreset,
  getHeroTraitDef,
  getLocHeroTrait,
  getRelicMasterArchetype,
  getLocMasterArchetype,
  getMasterRelicBuild,
  toggleMasterRelicSlot,
  allyRosterPresets,
  enemyRosterPresets,
  enemyDuelPresets,
  state,
  v2Prefs,
  v2Progress,
  campaignState,
  normalizeCampaignState,
  mapState,
  mapRuntime,
  duelState,
  audio: RetroSFX,
  ShinVoxelSprite,
  shinSprites,
  allyRowSprites,
  enemyRowSprites,
  duelSprites,
  strategistSprites,
  titleSprites
};

/* =======================================================================
   四、DOM 快取參考
   ======================================================================= */
const DOM = {
  app: document.getElementById('app'),
  titleScreen: document.getElementById('title-screen'),
  mapScreen: document.getElementById('map-screen'),
  battleScreen: document.getElementById('battle-screen'),
  titleCrest: document.getElementById('title-crest'),
  titleStageName: document.getElementById('title-stage-name'),
  titleHeroAlly: document.getElementById('title-hero-ally'),
  titleHeroEnemy: document.getElementById('title-hero-enemy'),
  titleHeroCaption: document.getElementById('title-hero-caption'),
  titleHeroProgress: document.getElementById('title-hero-progress'),
  titleEggPill: document.getElementById('title-egg-pill'),
  titleMarchStrip: document.getElementById('title-march-strip'),
  titleMarchCanvas: document.getElementById('title-march-canvas'),
  titleMarchTag: document.getElementById('title-march-tag'),
  titleDiffRow: document.getElementById('title-diff-row'),
  btnStartMap: document.getElementById('btn-start-map'),
  btnStartNew: document.getElementById('btn-start-new'),
  btnContinue: document.getElementById('btn-continue'),
  btnContinueLabel: document.getElementById('btn-continue-label'),
  continueMeta: document.getElementById('continue-meta'),
  titleLangBar: document.getElementById('title-lang-bar'),
  titleFoot: document.getElementById('title-foot'),
  btnTitleDaily: document.getElementById('btn-title-daily'),
  btnTitleDailyLabel: document.getElementById('btn-title-daily-label'),
  titleDailyBadge: document.getElementById('title-daily-badge'),
  btnTitleRush: document.getElementById('btn-title-rush'),
  btnTitleCodex: document.getElementById('btn-title-codex'),
  btnTitlePvp: document.getElementById('btn-title-pvp'),
  btnTitleGuide: document.getElementById('btn-title-guide'),
  btnTitleSettings: document.getElementById('btn-title-settings'),

  battleCutinBanner: document.getElementById('battle-cutin-banner'),
  battleCutinPortrait: document.getElementById('battle-cutin-portrait'),
  battleCutinName: document.getElementById('battle-cutin-name'),
  battleCutinShout: document.getElementById('battle-cutin-shout'),
  battleCutinSub: document.getElementById('battle-cutin-sub'),
  btnResultDailyCopy: document.getElementById('btn-result-daily-copy'),
  dailyDialog: document.getElementById('daily-dialog'),
  dailyDialogTitle: document.getElementById('daily-dialog-title'),
  dailyDialogBody: document.getElementById('daily-dialog-body'),
  btnDailyClose: document.getElementById('btn-daily-close'),
  rushDialog: document.getElementById('rush-dialog'),
  rushDialogTitle: document.getElementById('rush-dialog-title'),
  rushDialogBody: document.getElementById('rush-dialog-body'),
  btnRushClose: document.getElementById('btn-rush-close'),

  mapCanvas: document.getElementById('map-canvas'),
  mapStage: document.getElementById('map-stage'),
  mapHudTitle: document.getElementById('map-hud-title'),
  mapZoneTag: document.getElementById('map-zone-tag'),
  mapStatusTag: document.getElementById('map-status-tag'),
  btnMapToBattle: document.getElementById('btn-map-to-battle'),
  btnMapHub: document.getElementById('btn-map-hub'),
  btnMapSfx: document.getElementById('btn-map-sfx'),
  btnMapTitle: document.getElementById('btn-map-title'),
  mapObjectiveChip: document.getElementById('map-objective-chip'),
  mapWarmupChip: document.getElementById('map-warmup-chip'),
  mapEncounterChip: document.getElementById('map-encounter-chip'),
  btnMapEncMode: document.getElementById('btn-map-enc-mode'),
  mapEncounterFlash: document.getElementById('map-encounter-flash'),
  mapBannerToast: document.getElementById('map-banner-toast'),
  mapLeaderLabel: document.getElementById('map-leader-label'),
  mapPartyCount: document.getElementById('map-party-count'),
  mapPartyPips: document.getElementById('map-party-pips'),
  mapHintText: document.getElementById('map-hint-text'),
  mapIntelCard: document.getElementById('map-intel-card'),
  btnMapAutoNav: document.getElementById('btn-map-autonav'),
  btnMapNextCh: document.getElementById('btn-map-next-ch'),
  btnMapCampHeal: document.getElementById('btn-map-camp-heal'),
  mapDpad: document.getElementById('map-dpad'),

  mapPortalDialog: document.getElementById('map-portal-dialog'),
  mapPortalBadges: document.getElementById('map-portal-badges'),
  mapPortalTitle: document.getElementById('map-portal-title'),
  mapPortalDesc: document.getElementById('map-portal-desc'),
  mapPortalWarn: document.getElementById('map-portal-warn'),
  btnPortalPrimary: document.getElementById('btn-portal-primary'),
  newCampaignDialog: document.getElementById('new-campaign-dialog'),
  newCampaignBadges: document.getElementById('new-campaign-badges'),
  newCampaignTitle: document.getElementById('new-campaign-title'),
  newCampaignDesc: document.getElementById('new-campaign-desc'),
  btnNewCampaignCancel: document.getElementById('btn-new-campaign-cancel'),
  btnNewCampaignConfirm: document.getElementById('btn-new-campaign-confirm'),
  btnPortalSecondary: document.getElementById('btn-portal-secondary'),
  btnPortalTertiary: document.getElementById('btn-portal-tertiary'),
  btnPortalCancel: document.getElementById('btn-portal-cancel'),

  bossConfirmDialog: document.getElementById('boss-confirm-dialog'),
  bossConfirmPortrait: document.getElementById('boss-confirm-portrait'),
  bossConfirmCorner: document.getElementById('boss-confirm-corner'),
  bossConfirmBadges: document.getElementById('boss-confirm-badges'),
  bossConfirmTitle: document.getElementById('boss-confirm-title'),
  bossConfirmQuote: document.getElementById('boss-confirm-quote'),
  bossConfirmDesc: document.getElementById('boss-confirm-desc'),
  btnBossFight: document.getElementById('btn-boss-fight'),

  hudGameTitle: document.getElementById('hud-game-title'),
  hudStage: document.getElementById('hud-stage'),
  hudRound: document.getElementById('hud-round'),
  hudTerrain: document.getElementById('hud-terrain'),
  hudStrategistAvatar: document.getElementById('hud-strategist-avatar'),
  hudStrategist: document.getElementById('hud-strategist'),
  hudSpVal: document.getElementById('hud-sp-val'),
  btnTitleSwUpdate: document.getElementById('btn-title-sw-update'),
  btnMapSwUpdate: document.getElementById('btn-map-sw-update'),
  btnBattleSwUpdate: document.getElementById('btn-battle-sw-update'),
  btnToMap: document.getElementById('btn-to-map'),
  btnBattleHub: document.getElementById('btn-battle-hub'),
  btnTitleSfx: document.getElementById('btn-title-sfx'),
  btnTitleMixer: document.getElementById('btn-title-mixer'),
  btnMapMixer: document.getElementById('btn-map-mixer'),
  btnSfxToggle: document.getElementById('btn-sfx-toggle'),
  btnAudioMixer: document.getElementById('btn-audio-mixer'),
  audioMixerPopover: document.getElementById('audio-mixer-popover'),
  audioMixerState: document.getElementById('audio-mixer-state'),
  sliderBgmVol: document.getElementById('slider-bgm-vol'),
  sliderSfxVol: document.getElementById('slider-sfx-vol'),
  valBgmVol: document.getElementById('val-bgm-vol'),
  valSfxVol: document.getElementById('val-sfx-vol'),
  btnAudioProfileStd: document.getElementById('btn-audio-profile-std'),
  btnAudioProfileNight: document.getElementById('btn-audio-profile-night'),
  popoverAudioEra: document.getElementById('popover-audio-era'),
  btnAudioVoice: document.getElementById('btn-audio-voice'),
  battleWeatherFx: document.getElementById('battle-weather-fx'),
  audioMixerFoot: document.getElementById('audio-mixer-foot'),
  btnQuickRestart: document.getElementById('btn-quick-restart'),
  saveToast: document.getElementById('save-toast'),

  enemyPanel: document.getElementById('enemy-panel'),
  enemyPanelTitle: document.getElementById('enemy-panel-title'),
  allyPanelTitle: document.getElementById('ally-panel-title'),
  enemyFormPill: document.getElementById('enemy-form-pill'),
  enemyList: document.getElementById('enemy-list'),
  allyList: document.getElementById('ally-list'),
  enemyCountTag: document.getElementById('enemy-count-tag'),
  allyCountTag: document.getElementById('ally-count-tag'),

  formationMiniGrid: document.getElementById('formation-mini-grid'),
  centerFormationName: document.getElementById('center-formation-name'),
  centerFormationEffect: document.getElementById('center-formation-effect'),
  centerTerrainAura: document.getElementById('center-terrain-aura'),
  centerFxBadge: document.getElementById('center-fx-badge'),
  centerTurnPill: document.getElementById('center-turn-pill'),

  logPanel: document.getElementById('log-panel'),
  battleTutBar: document.getElementById('battle-tut-bar'),
  battleTutSteps: document.getElementById('battle-tut-steps'),
  battleTutPrompt: document.getElementById('battle-tut-prompt'),
  btnTutSkip: document.getElementById('btn-tut-skip'),
  logList: document.getElementById('log-list'),
  logTargetHint: document.getElementById('log-target-hint'),

  btnDuelEntry: document.getElementById('btn-duel-entry'),
  duelEntrySub: document.getElementById('duel-entry-sub'),
  btnBondCombo: document.getElementById('btn-bond-combo'),
  btnBondLabel: document.getElementById('btn-bond-label'),
  bondGaugeText: document.getElementById('bond-gauge-text'),
  bondFillBar: document.getElementById('bond-fill-bar'),
  battleCutinPortrait2: document.getElementById('battle-cutin-portrait-2'),
  battleVfxCanvas: document.getElementById('battle-vfx-canvas'),
  rushHudStrip: document.getElementById('rush-hud-strip'),
  tacticalEventPill: document.getElementById('tactical-event-pill'),
  instinctSparkPill: document.getElementById('instinct-spark-pill'),
  battleClashWrap: document.getElementById('battle-clash-wrap'),
  battleClashCanvas: document.getElementById('battle-clash-canvas'),
  qteTimingOverlay: document.getElementById('qte-timing-overlay'),
  qteCard: document.getElementById('qte-card'),
  qteTitle: document.getElementById('qte-title'),
  qteKeyHint: document.getElementById('qte-key-hint'),
  qteFirstTip: document.getElementById('qte-first-tip'),
  qteSub: document.getElementById('qte-sub'),
  qteZoneGood: document.getElementById('qte-zone-good'),
  qteZonePerfect: document.getElementById('qte-zone-perfect'),
  qteCursor: document.getElementById('qte-cursor'),
  qteResultPop: document.getElementById('qte-result-pop'),
  btnQteTap: document.getElementById('btn-qte-tap'),
  bossKoOverlay: document.getElementById('boss-ko-overlay'),
  bossKoStamp: document.getElementById('boss-ko-stamp'),
  bossKoSub: document.getElementById('boss-ko-sub'),
  shieldBreakFlash: document.getElementById('shield-break-flash'),
  shieldBreakFlashLabel: document.getElementById('shield-break-flash-label'),
  btnAllyGuard: document.getElementById('btn-ally-guard'),
  btnAllyGuardLabel: document.getElementById('btn-ally-guard-label'),
  btnAutoToggle: document.getElementById('btn-auto-toggle'),
  btnSpeedToggle: document.getElementById('btn-speed-toggle'),
  cmdGrid: document.getElementById('cmd-grid'),
  cmdAttackTarget: document.getElementById('cmd-attack-target'),
  cmdAlloutSub: document.getElementById('cmd-allout-sub'),
  cmdSpHint: document.getElementById('cmd-sp-hint'),
  cmdFormHint: document.getElementById('cmd-form-hint'),
  cmdItemHint: document.getElementById('cmd-item-hint'),
  cmdRetreatSub: document.getElementById('cmd-retreat-sub'),

  drawerBackdrop: document.getElementById('drawer-backdrop'),
  drawerTitle: document.getElementById('drawer-title'),
  drawerSub: document.getElementById('drawer-sub'),
  drawerBody: document.getElementById('drawer-body'),
  btnDrawerClose: document.getElementById('btn-drawer-close'),

  duelDialog: document.getElementById('duel-dialog'),
  duelTitle: document.getElementById('duel-title'),
  duelRoundTag: document.getElementById('duel-round-tag'),
  duelScorePill: document.getElementById('duel-score-pill'),
  btnDuelCancel: document.getElementById('btn-duel-cancel'),
  duelGauntletBar: document.getElementById('duel-gauntlet-bar'),
  duelArena: document.getElementById('duel-arena'),
  duelVfxCanvas: document.getElementById('duel-vfx-canvas'),
  duelClashFx: document.getElementById('duel-clash-fx'),
  duelClashCallout: document.getElementById('duel-clash-callout'),
  duelRulesHint: document.getElementById('duel-rules-hint'),
  duelEnemyCard: document.getElementById('duel-enemy-card'),
  duelEnemyIcon: document.getElementById('duel-enemy-icon'),
  duelEnemyRoleTag: document.getElementById('duel-enemy-role-tag'),
  duelEnemyName: document.getElementById('duel-enemy-name'),
  duelEnemyStr: document.getElementById('duel-enemy-str'),
  duelEnemyDots: document.getElementById('duel-enemy-dots'),
  duelEnemyHpFill: document.getElementById('duel-enemy-hp-fill'),
  duelEnemyHpText: document.getElementById('duel-enemy-hp-text'),
  duelEnemyMove: document.getElementById('duel-enemy-move'),
  duelEnemyQuote: document.getElementById('duel-enemy-quote'),
  duelClashBadge: document.getElementById('duel-clash-badge'),
  duelAllyCard: document.getElementById('duel-ally-card'),
  duelAllyIcon: document.getElementById('duel-ally-icon'),
  duelAllyRoleTag: document.getElementById('duel-ally-role-tag'),
  duelAllyName: document.getElementById('duel-ally-name'),
  duelAllyStr: document.getElementById('duel-ally-str'),
  duelAllyDots: document.getElementById('duel-ally-dots'),
  duelAllyHpFill: document.getElementById('duel-ally-hp-fill'),
  duelAllyHpText: document.getElementById('duel-ally-hp-text'),
  duelAllyMove: document.getElementById('duel-ally-move'),
  duelAllyQuote: document.getElementById('duel-ally-quote'),
  duelKidHint: document.getElementById('duel-kid-hint'),
  duelLogBox: document.getElementById('duel-log-box'),
  duelActions: document.getElementById('duel-actions'),
  duelFinishBar: document.getElementById('duel-finish-bar'),
  btnDuelRematch: document.getElementById('btn-duel-rematch'),
  btnDuelFinish: document.getElementById('btn-duel-finish'),
  duelPassVeil: document.getElementById('duel-pass-veil'),
  duelPassBadge: document.getElementById('duel-pass-badge'),
  duelPassTitle: document.getElementById('duel-pass-title'),
  duelPassDesc: document.getElementById('duel-pass-desc'),
  btnDuelPassReady: document.getElementById('btn-duel-pass-ready'),

  museHeaderBadge: document.getElementById('muse-header-badge'),
  resultOverlay: document.getElementById('result-overlay'),
  resultConfetti: document.getElementById('result-confetti'),
  resultTitle: document.getElementById('result-title'),
  resultRankBadge: document.getElementById('result-rank-badge'),
  resultMuseTagline: document.getElementById('result-muse-tagline'),
  resultDesc: document.getElementById('result-desc'),
  resultStats: document.getElementById('result-stats'),
  btnResultNextCh: document.getElementById('btn-result-next-ch'),
  btnResultMap: document.getElementById('btn-result-map'),
  btnResultShare: document.getElementById('btn-result-share'),
  btnResultRestart: document.getElementById('btn-result-restart'),
  btnResultTitle: document.getElementById('btn-result-title'),

  fcDialogueBar: document.getElementById('fc-dialogue-bar'),
  fcDlgPortrait: document.getElementById('fc-dlg-portrait'),
  fcDlgSpeaker: document.getElementById('fc-dlg-speaker'),
  fcDlgFurigana: document.getElementById('fc-dlg-furigana'),
  fcDlgText: document.getElementById('fc-dlg-text'),
  fcDlgNext: document.getElementById('fc-dlg-next'),
  btnFcDlgSkip: document.getElementById('btn-fc-dlg-skip'),

  hubDialog: document.getElementById('hub-dialog'),
  hubDialogTitle: document.getElementById('hub-dialog-title'),
  btnHubClose: document.getElementById('btn-hub-close'),
  hubTabs: document.getElementById('hub-tabs'),
  hubBody: document.getElementById('hub-body'),

  pvpSetupDialog: document.getElementById('pvp-setup-dialog'),
  pvpSetupTitle: document.getElementById('pvp-setup-title'),
  btnPvpClose: document.getElementById('btn-pvp-close'),
  pvpModeTabs: document.getElementById('pvp-mode-tabs'),
  pvpFormatPills: document.getElementById('pvp-format-pills'),
  pvpHotseatDesc: document.getElementById('pvp-hotseat-desc'),
  pvpP1Title: document.getElementById('pvp-p1-title'),
  pvpP1Count: document.getElementById('pvp-p1-count'),
  pvpP2Title: document.getElementById('pvp-p2-title'),
  pvpP2Count: document.getElementById('pvp-p2-count'),
  pvpPaneHotseat: document.getElementById('pvp-pane-hotseat'),
  pvpPaneSquadCode: document.getElementById('pvp-pane-squad-code'),
  pvpP1List: document.getElementById('pvp-p1-list'),
  pvpP2List: document.getElementById('pvp-p2-list'),
  btnPvpLaunch: document.getElementById('btn-pvp-launch'),
  squadInviteBanner: document.getElementById('squad-invite-banner'),
  squadMyCode: document.getElementById('squad-my-code'),
  squadMySummary: document.getElementById('squad-my-summary'),
  btnSquadCopyCode: document.getElementById('btn-squad-copy-code'),
  btnSquadCopyLink: document.getElementById('btn-squad-copy-link'),
  btnSquadShareInvite: document.getElementById('btn-squad-share-invite'),
  inputSquadCode: document.getElementById('input-squad-code'),
  btnSquadChallenge: document.getElementById('btn-squad-challenge'),
  squadCodeStatus: document.getElementById('squad-code-status'),

  shareCardDialog: document.getElementById('share-card-dialog'),
  shareCardTitle: document.getElementById('share-card-title'),
  btnShareClose: document.getElementById('btn-share-close'),
  shareModePills: document.getElementById('share-mode-pills'),
  shareLangPills: document.getElementById('share-lang-pills'),
  btnShareVariant: document.getElementById('btn-share-variant'),
  shareCardCanvas: document.getElementById('share-card-canvas'),
  shareCardTagline: document.getElementById('share-card-tagline'),
  btnShareDownload: document.getElementById('btn-share-download'),
  btnShareCopy: document.getElementById('btn-share-copy'),
  btnShareNative: document.getElementById('btn-share-native'),
  shareCardStatus: document.getElementById('share-card-status'),

  travelerDialog: document.getElementById('traveler-dialog'),
  travelerPortrait: document.getElementById('traveler-portrait'),
  travelerBadges: document.getElementById('traveler-badges'),
  travelerTitle: document.getElementById('traveler-title'),
  travelerQuote: document.getElementById('traveler-quote'),
  travelerDesc: document.getElementById('traveler-desc'),
  btnTravelerSpar: document.getElementById('btn-traveler-spar'),
  btnTravelerStudy: document.getElementById('btn-traveler-study'),
  btnTravelerLeave: document.getElementById('btn-traveler-leave'),

  mapTutOverlay: document.getElementById('map-tutorial-overlay'),
  btnMapTutClose: document.getElementById('btn-map-tut-close'),
  btnMapTutManual: document.getElementById('btn-map-tut-manual'),

  puzzleDialog: document.getElementById('puzzle-dialog'),
  puzzleDialogTitle: document.getElementById('puzzle-dialog-title'),
  puzzleStepTag: document.getElementById('puzzle-step-tag'),
  btnPuzzleReveal: document.getElementById('btn-puzzle-reveal'),
  puzzleHintText: document.getElementById('puzzle-hint-text'),
  puzzleSlots: document.getElementById('puzzle-slots'),
  puzzlePad: document.getElementById('puzzle-pad'),
  puzzleStatus: document.getElementById('puzzle-status'),

  perfHud: document.getElementById('perf-hud')
};

/* =======================================================================
   五、工具函式與 localStorage 存檔管理 (tstd_feixin_v1_save)
   ======================================================================= */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
const randRange = (min, max) => min + Math.random() * (max - min);
const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const MuseCopy = (() => {
  const getLang = (lang) => (MUSE2_LANGS.includes(lang) ? lang : (MUSE2_LANGS.includes(v2Prefs.lang) ? v2Prefs.lang : 'zh'));
  const pick = (entry) => entry ? truncateMuseText(entry.text, entry.maxChars, entry.overflowPolicy) : '';
  const getHeaderBadge = (lang) => pick(MUSE2_COPY.header_badge[getLang(lang)] || MUSE2_COPY.header_badge.zh);
  const getShareCopy = (variant, lang) => {
    const l = getLang(lang);
    const v = variant === 'alt' ? 'alt' : (variant === 'main' ? 'main' : (v2Prefs.shareVariant === 'alt' ? 'alt' : 'main'));
    const bucket = MUSE2_COPY.share_card[l] || MUSE2_COPY.share_card.zh;
    return pick(bucket[v] || bucket.main);
  };
  const getBattleResult = (scenario, lang) => {
    const l = getLang(lang);
    const bucket = MUSE2_COPY.battle_result[scenario] || MUSE2_COPY.battle_result.first_win;
    return pick(bucket[l] || bucket.zh);
  };
  const setLang = (lang) => {
    if (!MUSE2_LANGS.includes(lang)) return v2Prefs.lang;
    v2Prefs.lang = lang;
    saveV2Prefs();
    applyV2VisualPrefs();
    return v2Prefs.lang;
  };
  return {
    raw: MUSE2_COPY,
    langs: MUSE2_LANGS,
    truncate: truncateMuseText,
    getLang,
    setLang,
    getHeaderBadge,
    getShareCopy,
    getBattleResult
  };
})();

const CampaignEngine = (() => {
  function getPrologueChapter() {
    return (typeof PROLOGUE_CHAPTER !== 'undefined') ? PROLOGUE_CHAPTER : null;
  }

  function isPrologueChapter(chId = campaignState.activeChapterId) {
    return chId === 'ch0' && Boolean(getPrologueChapter());
  }

  function getChapter(chId = campaignState.activeChapterId) {
    if (chId === 'ch0' && typeof PROLOGUE_CHAPTER !== 'undefined') return PROLOGUE_CHAPTER;
    return CAMPAIGN_CHAPTER_MAP[chId] || CAMPAIGN_CHAPTERS[0];
  }

  function getActiveChapter() {
    return getChapter(campaignState.activeChapterId);
  }

  function isNodeChapter(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    return Boolean(ch && ch.id !== 'ch1' && ch.status === 'playable' && Array.isArray(ch.nodes) && ch.nodes.length > 0);
  }

  function isCh8() {
    return campaignState.activeChapterId === 'ch8';
  }

  function getMapTheme(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    return (ch && ch.mapTheme) || {
      hudShort: ch ? ch.shortTitle : '戰役地圖',
      campLabel: '前進營地・安全區',
      zoneCamp: '前進營地',
      zoneRoad: '行軍官道',
      bgStops: ['#1d1c2e', '#2a2234', '#3b2128'],
      roadOuter: 'rgba(66, 46, 52, 0.85)',
      roadInner: '#6c5648',
      dustColor: '#ffcf8f',
      clearTag: '章節全破'
    };
  }

  function getMapLayout(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    return (ch && ch.mapLayout) || null;
  }

  function getMapSpawn(chId = campaignState.activeChapterId) {
    const layout = getMapLayout(chId);
    return (layout && layout.spawn) || MAP_CONFIG.spawn;
  }

  function getMapCampZone(chId = campaignState.activeChapterId) {
    const layout = getMapLayout(chId);
    return (layout && layout.campZone) || MAP_CONFIG.campZone;
  }

  function getMapAmbushZones(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    if (!ch || ch.id === 'ch1') return MAP_CONFIG.grassZones || [];
    const layout = ch.mapLayout || null;
    return (layout && Array.isArray(layout.ambushZones)) ? layout.ambushZones : [];
  }

  function getChapterFlagshipVisual(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    const key = (ch && ch.atlasPos && ch.atlasPos.flagshipBossKey) || 'bakukoshin';
    return BOSS_VISUAL_SIGNATURES[key] || BOSS_VISUAL_SIGNATURES.bakukoshin;
  }

  function getProgress(chId = campaignState.activeChapterId) {
    if (chId === 'ch0') {
      if (!v2Progress.prologue || typeof v2Progress.prologue !== 'object') {
        v2Progress.prologue = normalizePrologueState(null, false);
      }
      const pr = v2Progress.prologue;
      const done = Boolean(pr.completed || pr.skipped);
      return {
        cleared: done,
        clearsByDiff: { kid: false, normal: done, hard: false },
        clearedNodes: pr.clearedNodes || [],
        solvedPuzzles: [],
        foundItems: []
      };
    }
    if (!campaignState.chapters[chId]) {
      campaignState.chapters[chId] = {
        cleared: false,
        clearsByDiff: { kid: false, normal: false, hard: false },
        clearedNodes: [],
        solvedPuzzles: [],
        foundItems: []
      };
    }
    const p = campaignState.chapters[chId];
    if (!p.clearsByDiff || typeof p.clearsByDiff !== 'object') {
      p.clearsByDiff = normalizeClearsByDiff(null, p.cleared);
    }
    return p;
  }

  function getPrevChapter(chId) {
    if (chId === 'ch0') return null;
    const ch = CAMPAIGN_CHAPTER_MAP[chId];
    if (!ch || (ch.order || 1) <= 1) return null;
    return CAMPAIGN_CHAPTERS.find((c) => c.order === ch.order - 1) || null;
  }

  function getNextChapter(chId = campaignState.activeChapterId) {
    if (chId === 'ch0') return CAMPAIGN_CHAPTER_MAP.ch1 || CAMPAIGN_CHAPTERS[0] || null;
    const ch = CAMPAIGN_CHAPTER_MAP[chId];
    if (!ch) return null;
    return CAMPAIGN_CHAPTERS.find((c) => c.order === (ch.order || 1) + 1 && c.status === 'playable') || null;
  }

  function getUnopenedChapterChestCount(chId = campaignState.activeChapterId) {
    if (chId === 'ch0') return 0;
    const ch = getChapter(chId);
    if (!ch) return 0;
    if (!isNodeChapter(ch.id)) {
      const opened = new Set(typeof syncCh1ChestsToMapState === 'function' ? syncCh1ChestsToMapState() : (mapState.openedChests || []));
      return (MAP_CONFIG.chests || []).filter((c) => !opened.has(c.id) && (!c.requireBossClear || mapState.bossCleared)).length;
    }
    const found = new Set(getProgress(ch.id).foundItems || []);
    return (ch.mapChests || []).filter((c) => !found.has(c.id) && (!c.requiresNode || isNodeCleared(ch.id, c.requiresNode))).length;
  }

  function isChapterUnlocked(chId) {
    if (chId === 'ch0') return Boolean(getPrologueChapter());
    const ch = CAMPAIGN_CHAPTER_MAP[chId];
    if (!ch || ch.status !== 'playable') return false;
    if (ch.id === 'ch1' || (ch.order || 1) <= 1) return true;
    const prev = getPrevChapter(ch.id);
    if (!prev) return true;
    const prevProg = getProgress(prev.id);
    if (prevProg && prevProg.cleared) return true;
    // 舊存檔向後相容：若該章本身已有實際進度（已通關／已破節點／已得暗寶），保持解鎖不反鎖老玩家
    const selfProg = getProgress(ch.id);
    if (selfProg && (selfProg.cleared || selfProg.clearedNodes.length > 0 || selfProg.foundItems.length > 0)) {
      return true;
    }
    return false;
  }

  function markChapterDiffCleared(chId, diffKey = (v2Prefs.difficulty || 'normal')) {
    if (chId === 'ch0') {
      completePrologue(false, { enterCh1Map: false });
      return { kid: false, normal: true, hard: false };
    }
    const prog = getProgress(chId);
    const dk = (diffKey === 'kid' || diffKey === 'hard') ? diffKey : 'normal';
    prog.clearsByDiff = normalizeClearsByDiff(prog.clearsByDiff, prog.cleared);
    // 只置亮當前難度旗標，絕不覆蓋或清除更高難度／其他難度既有紀錄
    prog.clearsByDiff[dk] = true;
    prog.cleared = true;
    campaignState.unlockedChapters = computeSequentialUnlockedChapters(campaignState.chapters);
    saveV2Meta();
    return prog.clearsByDiff;
  }

  function getChapterBossChallengeState(chId = campaignState.activeChapterId, diffKey = (v2Prefs.difficulty || 'normal')) {
    const ch = getChapter(chId);
    const prog = getProgress(ch.id);
    const clears = normalizeClearsByDiff(prog.clearsByDiff, prog.cleared);
    const dk = (diffKey === 'kid' || diffKey === 'hard') ? diffKey : 'normal';
    const isNode = isNodeChapter(ch.id);
    const clearedOnCurDiff = Boolean(clears[dk]);
    const anyCleared = Boolean(prog.cleared || clears.kid || clears.normal || clears.hard || (!isNode && mapState.bossCleared));

    if (!isNode) {
      if (!anyCleared) {
        return { mode: 'boss', allowFight: true, isDiffRematch: false, isElite: false, clearedOnCurDiff, clears };
      }
      if (dk === 'kid') {
        return { mode: 'done_story', allowFight: false, isDiffRematch: false, isElite: false, clearedOnCurDiff: true, clears };
      }
      if (!clearedOnCurDiff) {
        return { mode: 'boss_diff_challenge', allowFight: true, isDiffRematch: true, isElite: false, clearedOnCurDiff: false, clears };
      }
      return { mode: 'elite', allowFight: true, isDiffRematch: false, isElite: true, clearedOnCurDiff: true, clears };
    }

    const nextNode = getNextNode(ch.id);
    if (nextNode) {
      return { mode: 'next_node', node: nextNode, allowFight: true, isDiffRematch: false, isElite: false, clearedOnCurDiff, clears };
    }
    if (dk === 'kid') {
      return { mode: 'done_story', node: null, allowFight: false, isDiffRematch: false, isElite: false, clearedOnCurDiff: true, clears };
    }
    if (!clearedOnCurDiff) {
      return { mode: 'final_diff_challenge', node: getFinalNode(ch.id), allowFight: true, isDiffRematch: true, isElite: false, clearedOnCurDiff: false, clears };
    }
    return { mode: 'done_current_diff', node: null, allowFight: false, isDiffRematch: false, isElite: false, clearedOnCurDiff: true, clears };
  }

  function getNode(chId, nodeId) {
    const ch = getChapter(chId);
    return (ch.nodes || []).find((n) => n.id === nodeId) || null;
  }

  function getFinalNode(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    const nodes = [...(ch.nodes || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    return nodes.length > 0 ? nodes[nodes.length - 1] : null;
  }

  function isNodeCleared(chId, nodeId) {
    return getProgress(chId).clearedNodes.includes(nodeId);
  }

  function isNodeUnlocked(chId, nodeId) {
    const node = getNode(chId, nodeId);
    if (!node) return false;
    const cleared = getProgress(chId).clearedNodes;
    return (node.requires || []).every((reqId) => cleared.includes(reqId));
  }

  function getNextNode(chId = campaignState.activeChapterId) {
    const ch = getChapter(chId);
    const nodes = [...(ch.nodes || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    return nodes.find((n) => !isNodeCleared(ch.id, n.id)) || null;
  }

  function markNodeCleared(chId, nodeId, options = {}) {
    if (chId === 'ch0') {
      if (!v2Progress.prologue || typeof v2Progress.prologue !== 'object') {
        v2Progress.prologue = normalizePrologueState(null, false);
      }
      if (nodeId && !v2Progress.prologue.clearedNodes.includes(nodeId)) {
        v2Progress.prologue.clearedNodes.push(nodeId);
      }
      const node = getNode('ch0', nodeId);
      if (node && node.recruitCoreId && !v2Progress.prologue.unlockedIds.includes(node.recruitCoreId)) {
        v2Progress.prologue.unlockedIds.push(node.recruitCoreId);
      }
      if (nodeId === 'ch0_depart') {
        v2Progress.prologue.completed = true;
        v2Progress.prologue.unlockedIds = DEFAULT_ACTIVE_SQUAD_IDS.slice();
      }
      v2Progress.prologue = normalizePrologueState(v2Progress.prologue, v2Progress.prologue.completed);
      mapRuntime.staticLayerDirty = true;
      saveV2Meta();
      return;
    }
    const prog = getProgress(chId);
    if (nodeId && !prog.clearedNodes.includes(nodeId)) {
      prog.clearedNodes.push(nodeId);
    }
    if (options.solvedPuzzle && nodeId && !prog.solvedPuzzles.includes(nodeId)) {
      prog.solvedPuzzles.push(nodeId);
    }
    if (options.rewardItemId && !prog.foundItems.includes(options.rewardItemId)) {
      prog.foundItems.push(options.rewardItemId);
    }
    const finalNode = getFinalNode(chId);
    if ((finalNode && nodeId === finalNode.id) || (chId === 'ch1' && nodeId === 'shakan_boss')) {
      const dk = options.diffKey || v2Prefs.difficulty || 'normal';
      prog.clearsByDiff = normalizeClearsByDiff(prog.clearsByDiff, prog.cleared);
      prog.clearsByDiff[(dk === 'kid' || dk === 'hard') ? dk : 'normal'] = true;
      prog.cleared = true;
      campaignState.unlockedChapters = computeSequentialUnlockedChapters(campaignState.chapters);
    }
    mapRuntime.staticLayerDirty = true;
    saveV2Meta();
  }

  function applyNodeReward(node) {
    if (!node || !node.rewardItemId) return '';
    const type = node.rewardType || '';
    const amt = Number(node.rewardAmount || 0);
    const relics = getRelicBonuses();
    state.maxSp = getMaxSpLimit();
    applyProgressionBonusesToRoster(state.allies);
    const partialHeal = (pct = 0.5) => {
      state.allies.forEach((u) => {
        if (u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * pct));
      });
    };
    if (type === 'heal_sp' || node.rewardItemId === 'ch8_jinxian') {
      partialHeal(0.5);
      state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 10); });
      state.sp = state.maxSp;
      state.items.rations = Math.min(getBaseRationsLimit(), Math.max(state.items.rations || 0, getBaseRationsLimit()));
    } else if (type === 'str_boost' || node.rewardItemId === 'ch8_fulong') {
      applyProgressionBonusesToRoster(state.allies);
    } else if (type === 'heal_str') {
      applyProgressionBonusesToRoster(state.allies);
      partialHeal(0.45);
      state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 8); });
    } else if (type === 'morale_rations') {
      state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 15); });
      state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (amt || 2));
    } else if (type === 'heal_rations') {
      partialHeal(0.45);
      state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (amt || 3));
    } else if (type === 'sp_rations') {
      state.sp = state.maxSp;
      state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (amt || 2));
    } else if (type === 'sp_xp') {
      state.sp = state.maxSp;
      state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 12); });
    }
    RetroSFX.letter();
    return node.rewardDesc ? `獲得暗寶【${node.rewardDesc}】` : '';
  }

  const CHAPTER_NODE_LIEUTENANTS = {
    // Ch.4 函谷關守衛戰（合縱聯軍名將副陣）
    hangu_vanguard: {
      wei_inf_a: { name: '魏凱孟', tag: '副將', title: '魏火龍猛將・凱孟', preset: 'kanmei_mace' },
      wei_inf_b: { name: '亂美迫', tag: '副將', title: '魏軍重裝副將・亂美迫', preset: 'wei_inf_b' },
      wei_arc_a: { name: '魏連弩營', tag: '精銳', title: '合縱連弩精銳隊' },
      wei_arc_b: { name: '攻城弩手', tag: '精銳', title: '井闌攻城箭隊' }
    },
    hangu_rampart: {
      wei_inf_a: { name: '項翼', tag: '雙刀', title: '楚軍百煉名刀・項翼', preset: 'rinko_dual' },
      wei_inf_b: { name: '楚重盾衛', tag: '精銳', title: '楚軍火攻護衛隊' },
      wei_arc_a: { name: '白麗', tag: '十弓', title: '楚軍神弓・白麗', preset: 'wei_arc_a' },
      wei_arc_b: { name: '楚火弓營', tag: '精銳', title: '楚軍火箭營' }
    },
    hangu_boss_w0: {
      wei_inf_a: { name: '項翼', tag: '雙刀', title: '楚軍新銳雙刀將・項翼', preset: 'rinko_dual' },
      wei_inf_b: { name: '楚親衛重步', tag: '親衛', title: '臨武君重裝親衛' },
      wei_arc_a: { name: '白麗', tag: '十弓', title: '中華十弓新星・白麗', preset: 'wei_arc_a' },
      wei_arc_b: { name: '白麗箭隊', tag: '精銳', title: '楚軍狙擊長弓隊' }
    },
    hangu_boss_w1: {
      wei_inf_a: { name: '項翼', tag: '副將', title: '楚軍翼將・項翼', preset: 'rinko_dual' },
      wei_inf_b: { name: '楚霸王重衛', tag: '親衛', title: '汗明本陣巨盾親衛' },
      wei_arc_a: { name: '白麗', tag: '十弓', title: '中華十弓・白麗', preset: 'wei_arc_a' },
      wei_arc_b: { name: '汗明弓衛', tag: '親衛', title: '楚國本陣神弓營' }
    },
    // Ch.5 鄴城糧道戰（趙軍護糧與離眼援軍）
    ye_liewei: {
      wei_inf_a: { name: '公孫龍', tag: '副將', title: '趙軍守城老將・公孫龍', preset: 'wei_inf_a' },
      wei_inf_b: { name: '趙鐵壁步衛', tag: '精銳', title: '列尾重裝步隊' },
      wei_arc_a: { name: '瞬水樹', tag: '軍師', title: '李牧門下智將・瞬水樹', preset: 'riboku_strat' },
      wei_arc_b: { name: '列尾伏弓', tag: '精銳', title: '列尾城樓弓隊' }
    },
    ye_supply: {
      wei_inf_a: { name: '紀慧', tag: '盟將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_inf_b: { name: '劉冬', tag: '副將', title: '離眼勇將・劉冬', preset: 'wei_inf_b' },
      wei_arc_a: { name: '護糧連弩甲', tag: '精銳', title: '閼與護糧箭隊' },
      wei_arc_b: { name: '護糧連弩乙', tag: '精銳', title: '密林伏擊弓隊' }
    },
    ye_boss: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼猛將・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '雷雲親衛', tag: '親衛', title: '堯雲本陣雷雲十槍' },
      wei_arc_a: { name: '紀慧', tag: '援將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_arc_b: { name: '瞬水樹', tag: '軍師', title: '趙軍參謀・瞬水樹', preset: 'riboku_strat' }
    },
    // Ch.6 朱海平原決戰（趙軍左右翼精銳名將）
    shukai_wings: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼重斧將・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '金毛', tag: '副將', title: '慶舍舊部・金毛', preset: 'wei_inf_b' },
      wei_arc_a: { name: '趙右翼弓騎', tag: '精銳', title: '朱海右翼輕弓騎' },
      wei_arc_b: { name: '朱海傳令弓', tag: '精銳', title: '兩翼聯絡弓騎' }
    },
    shukai_flank: {
      wei_inf_a: { name: '紀慧', tag: '副將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_inf_b: { name: '峩龍精銳衛', tag: '親衛', title: '趙峩龍本陣親衛' },
      wei_arc_a: { name: '海音', tag: '親衛', title: '李牧近衛・海音', preset: 'wei_arc_a' },
      wei_arc_b: { name: '高坡連弩營', tag: '精銳', title: '朱海高地弓營' }
    },
    shukai_boss: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼猛將・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '紀慧', tag: '援將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_arc_a: { name: '瞬水樹', tag: '軍師', title: '北境智將・瞬水樹', preset: 'riboku_strat' },
      wei_arc_b: { name: '傅抵', tag: '快騎', title: '疾風劍將・傅抵', preset: 'rinko_dual' }
    },
    // Ch.7 咸陽東進戰（離眼軍＋青歌先遣）
    east_pass: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼重斧將・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '海音', tag: '副將', title: '李牧近衛女將・海音', preset: 'rinko_dual' },
      wei_arc_a: { name: '棧道伏弓甲', tag: '精銳', title: '斜谷高壁狙弓' },
      wei_arc_b: { name: '棧道伏弓乙', tag: '精銳', title: '斜谷伏兵長弓' }
    },
    east_gorge: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼副帥・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '劉冬', tag: '副將', title: '離眼勇將・劉冬', preset: 'wei_inf_b' },
      wei_arc_a: { name: '離眼長弓甲', tag: '精銳', title: '葫蘆峽伏弓營' },
      wei_arc_b: { name: '離眼長弓乙', tag: '精銳', title: '離眼精銳狙弓' }
    },
    east_duel_w0: {
      wei_inf_a: { name: '紀慧', tag: '副將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_inf_b: { name: '馬呈', tag: '副將', title: '離眼猛將・馬呈', preset: 'kanmei_mace' },
      wei_arc_a: { name: '海音', tag: '親衛', title: '李牧親衛・海音', preset: 'wei_arc_a' },
      wei_arc_b: { name: '本陣狙弓', tag: '精銳', title: '金毛本陣精銳弓' }
    },
    east_duel_w1: {
      wei_inf_a: { name: '司馬尚', tag: '青歌', title: '青歌城主・司馬尚', preset: 'kanmei_mace' },
      wei_inf_b: { name: '紀慧', tag: '副將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_arc_a: { name: '瞬水樹', tag: '軍師', title: '趙軍智將・瞬水樹', preset: 'riboku_strat' },
      wei_arc_b: { name: '傅抵', tag: '快騎', title: '疾風劍騎・傅抵', preset: 'rinko_dual' }
    },
    // Ch.8 決戰洛陽（青歌王牌司馬尚＋李牧全明星本陣）
    weishui_pass: {
      wei_inf_a: { name: '魏凱孟', tag: '副將', title: '魏軍猛將・凱孟', preset: 'kanmei_mace' },
      wei_inf_b: { name: '魏武重盾長', tag: '親衛', title: '渭水關鐵壁盾長' },
      wei_arc_a: { name: '吳鳳明幕僚', tag: '軍師', title: '關中攻防參謀', preset: 'riboku_strat' },
      wei_arc_b: { name: '渭水連弩', tag: '精銳', title: '渭水關樓神弩' }
    },
    changan_gate: {
      wei_inf_a: { name: '馬呈', tag: '副將', title: '離眼猛將・馬呈', preset: 'kanmei_mace' },
      wei_inf_b: { name: '紀慧', tag: '副將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_arc_a: { name: '長安神弩甲', tag: '精銳', title: '長安城垛連弩隊' },
      wei_arc_b: { name: '長安神弩乙', tag: '精銳', title: '關中精銳伏弓' }
    },
    luoyang_dual_w0: {
      wei_inf_a: { name: '司馬尚', tag: '青歌', title: '青歌大將・司馬尚', preset: 'kanmei_mace' },
      wei_inf_b: { name: '馬呈', tag: '副將', title: '離眼猛將・馬呈', preset: 'kanmei_mace' },
      wei_arc_a: { name: '紀慧', tag: '副將', title: '離眼城主・紀慧', preset: 'rinko_dual' },
      wei_arc_b: { name: '瞬水樹', tag: '軍師', title: '洛陽參謀・瞬水樹', preset: 'riboku_strat' }
    },
    luoyang_dual_w1: {
      wei_inf_a: { name: '司馬尚', tag: '青歌', title: '青歌絕世猛將・司馬尚', preset: 'kanmei_mace' },
      wei_inf_b: { name: '馬呈', tag: '副將', title: '離眼重將・馬呈', preset: 'kanmei_mace' },
      wei_arc_a: { name: '瞬水樹', tag: '軍師', title: '李牧心腹智將・瞬水樹', preset: 'riboku_strat' },
      wei_arc_b: { name: '海音', tag: '親衛', title: '李牧護衛長・海音', preset: 'rinko_dual' }
    }
  };

  function getNodeEnemyFormation(chId = campaignState.activeChapterId, nodeId = null, waveIdx = 0) {
    if (chId === 'ch4') return 'chongfang';
    if (chId === 'ch5') return 'yulin_e';
    if (chId === 'ch6') return 'chongfang';
    if (chId === 'ch7') return 'yulin_e';
    if (chId === 'ch8') {
      if (nodeId === 'luoyang_dual') return waveIdx >= 1 ? 'bagua' : 'chongfang';
      if (nodeId === 'changan_gate') return 'yulin_e';
      return 'chongfang';
    }
    return null;
  }

  function buildChapterEnemies(node, waveIdx = 0) {
    if (node && Array.isArray(node.enemies) && node.enemies.length > 0) {
      return cloneRoster(node.enemies, 'enemy');
    }
    const wave = node && Array.isArray(node.waves) ? (node.waves[waveIdx] || node.waves[0]) : null;
    const hpScale = wave ? wave.hpScale : (node?.hpScale || 1.04);
    const strBonus = wave ? wave.strBonus : (node?.strBonus || 2);
    const bossName = wave ? wave.bossName : (node?.bossName || node?.label || '關卡守將');
    const bossTitle = wave ? wave.title : (node?.bossTitle || '戰役守將');
    const bossKey = (wave && wave.bossKey) || node?.bossKey || 'bakukoshin';
    const chId = campaignState.activeChapterId;
    const isCh0 = chId === 'ch0';
    const escortPrefix = ({
      ch0: '魏偵察',
      ch1: '魏',
      ch2: '趙',
      ch3: '魏',
      ch4: '聯軍',
      ch5: '趙',
      ch6: '趙',
      ch7: '趙',
      ch8: '洛陽'
    })[chId] || '敵';
    const escortNameMap = {
      wei_inf_a: `${escortPrefix}步兵甲`,
      wei_inf_b: `${escortPrefix}步兵乙`,
      wei_arc_a: `${escortPrefix}弓手甲`,
      wei_arc_b: `${escortPrefix}弓手乙`
    };
    const ltKey = node && Array.isArray(node.waves)
      ? `${node.id}_w${waveIdx}`
      : (node ? node.id : '');
    const ltMap = CHAPTER_NODE_LIEUTENANTS[ltKey] || null;
    const sourceDefs = (node && Array.isArray(node.unitIds) && node.unitIds.length > 0)
      ? node.unitIds.map((uid) => GAME_CONFIG.enemies.find((e) => e.id === uid)).filter(Boolean)
      : GAME_CONFIG.enemies;
    const enemies = cloneRoster(sourceDefs.length > 0 ? sourceDefs : GAME_CONFIG.enemies, 'enemy');
    const minHpFloor = isCh0 ? 150 : 240;
    enemies.forEach((e, idx) => {
      e.maxHp = Math.max(minHpFloor, Math.round((e.maxHp * hpScale) / 10) * 10);
      e.hp = e.maxHp;
      e.str = Math.max(36, e.str + strBonus);
      e.morale = clamp(e.morale + (isCh0 ? 0 : 5 + waveIdx * 6), GAME_CONFIG.combat.moraleMin, GAME_CONFIG.combat.moraleMax);
      if (idx === 0) {
        e.name = bossName;
        e.title = bossTitle;
        e.bossKey = bossKey;
      } else if (ltMap && ltMap[e.id]) {
        const lt = ltMap[e.id];
        e.name = lt.name;
        e.title = lt.title || `${escortPrefix}有名副將`;
        e.isLieutenant = true;
        e.lieutenantTag = lt.tag || '副將';
        if (lt.preset) e.lieutenantPreset = lt.preset;
        if (lt.tag !== '精銳') {
          e.str += 2;
          e.maxHp += 30;
          e.hp = e.maxHp;
        }
      } else if (escortNameMap[e.id]) {
        e.name = escortNameMap[e.id];
      }
    });
    return enemies;
  }

  function formatDiffBadgesHtml(clearsByDiff, lang) {
    const c = normalizeClearsByDiff(clearsByDiff, false);
    if (!c.kid && !c.normal && !c.hard) return '';
    const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
    const labels = ({
      zh: { kid: '🌱 體驗完成', normal: '★ 標準制霸', hard: '👑 千人將制霸' },
      ja: { kid: '🌱 体験完了', normal: '★ 標準制覇', hard: '👑 千人将制覇' },
      en: { kid: '🌱 Story', normal: '★ Std', hard: '👑 Grand' },
      ko: { kid: '🌱 체험완료', normal: '★ 표준제패', hard: '👑 천인장제패' }
    })[l] || { kid: '🌱 體驗完成', normal: '★ 標準制霸', hard: '👑 千人將制霸' };
    const pills = [];
    if (c.kid) pills.push(`<span class="diff-track-pill is-kid">${labels.kid}</span>`);
    if (c.normal) pills.push(`<span class="diff-track-pill is-normal">${labels.normal}</span>`);
    if (c.hard) pills.push(`<span class="diff-track-pill is-hard">${labels.hard}</span>`);
    return `<div class="diff-track-strip">${pills.join('')}</div>`;
  }

  function getChapterMetaBadge(chId = campaignState.activeChapterId, summary = null) {
    const ch = getChapter(chId);
    const prog = getProgress(ch.id);
    const pT = getPText();
    const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    if (ch.id === 'ch0') {
      const unlockedCnt = (v2Progress.prologue && Array.isArray(v2Progress.prologue.unlockedIds))
        ? v2Progress.prologue.unlockedIds.length
        : 2;
      const done = !isPrologueIncomplete(v2Progress);
      const levelTag = curLang === 'en' ? 'Prologue' : curLang === 'ja' ? '序章' : curLang === 'ko' ? '서장' : '序章';
      const shortStatus = done
        ? (curLang === 'en' ? '5/5 Ready' : curLang === 'ja' ? '集結済' : curLang === 'ko' ? '5인 완료' : '集結完成')
        : (curLang === 'en' ? `${unlockedCnt}/5 Muster` : curLang === 'ja' ? `${unlockedCnt}/5 集結中` : curLang === 'ko' ? `${unlockedCnt}/5 집결` : `${unlockedCnt}/5 集結中`);
      return {
        recLevel: 1,
        levelTag,
        statusTag: done ? `✓ ${shortStatus}` : `🌱 ${shortStatus}`,
        shortStatus,
        statusCls: '',
        clearTier: done ? 'normal' : 'none',
        clearsByDiff: { kid: false, normal: done, hard: false },
        unlocked: true,
        lockReason: ''
      };
    }
    const recLevel = Math.max(1, Number(ch.order) || 1);
    const unlocked = isChapterUnlocked(ch.id);
    const prevCh = getPrevChapter(ch.id);
    const prevLoc = prevCh ? getLocChapter(prevCh.id) : null;
    const clears = normalizeClearsByDiff(prog.clearsByDiff, prog.cleared);
    const clearTier = clears.hard ? 'hard' : (clears.normal ? 'normal' : (clears.kid || prog.cleared ? 'kid' : 'none'));
    const isActive = ch.id === campaignState.activeChapterId;
    const isSavedActive = Boolean(summary && summary.canContinue && summary.savedChapterId === ch.id);

    let statusTag = pT.statusLocked || '🔒 未解鎖';
    let shortStatus = pT.shortLocked || '未解鎖';
    let statusCls = '';
    if (clearTier === 'hard') {
      statusTag = pT.statusHardCleared || '👑 千人將制霸';
      shortStatus = pT.shortHardCleared || '千人將制霸';
      statusCls = 'is-hard-clear';
    } else if (clearTier === 'normal') {
      statusTag = pT.statusCleared || '★ 標準制霸';
      shortStatus = pT.shortCleared || '標準制霸';
    } else if (clearTier === 'kid') {
      statusTag = pT.statusStoryCleared || '🌱 體驗完成';
      shortStatus = pT.shortStoryCleared || '體驗完成';
      statusCls = 'is-story-clear';
    } else if (!unlocked) {
      statusTag = pT.statusLocked || '🔒 未解鎖';
      shortStatus = pT.shortLocked || '未解鎖';
    } else if (isSavedActive || (isActive && summary && summary.canContinue)) {
      statusTag = pT.statusActive || '● 進行中';
      shortStatus = pT.shortActive || '進行中';
    } else {
      statusTag = pT.statusUnlocked || '✓ 已解鎖';
      shortStatus = pT.shortUnlocked || '已解鎖';
    }

    const levelTag = (pT.recLvFmt || '建議 Lv.{lv}').replace('{lv}', String(recLevel));
    const lockReason = !unlocked && prevLoc
      ? (pT.lockedNeedPrevFmt || '須先通關【{prev}】').replace('{prev}', prevLoc.shortTitle || prevLoc.title)
      : '';
    return {
      recLevel,
      levelTag,
      statusTag,
      shortStatus,
      statusCls,
      clearTier,
      clearsByDiff: clears,
      unlocked,
      lockReason
    };
  }

  function syncTitleUi(summary = null) {
    const ch = getActiveChapter();
    const locCh = getLocChapter(ch.id);
    const meta = getChapterMetaBadge(ch.id, summary);
    const uiT = getUiText();
    const curLang = MuseCopy.getLang();
    if (DOM.titleStageName) {
      const shortLabel = MuseCopy.truncate(locCh.shortTitle || locCh.title, curLang === 'en' ? 18 : 12, 'truncate_ellipsis');
      DOM.titleStageName.textContent = `${shortLabel}｜${meta.levelTag}・${meta.shortStatus} ▼`;
    }
    if (DOM.btnStartMap) {
      const hasSaveNow = Boolean(summary && summary.canContinue);
      const pfx = hasSaveNow ? (uiT.newCampaignPrefix || uiT.startPrefix) : uiT.startPrefix;
      DOM.btnStartMap.textContent = isNodeChapter(ch.id)
        ? (curLang === 'en'
            ? `${pfx}${locCh.mapTitle} (${meta.levelTag})`
            : `${pfx}${locCh.mapTitle}（${meta.levelTag}）`)
        : `${pfx}${locCh.mapTitle}`;
    }
  }

  function switchChapter(chId, options = {}) {
    const { enterMap = true, silent = false } = options;
    const ch = getChapter(chId);
    if (!ch || ch.id !== chId || ch.status !== 'playable') return false;
    if (!isChapterUnlocked(ch.id)) {
      const meta = getChapterMetaBadge(ch.id);
      if (!silent) RetroSFX.debuff();
      if (typeof MapExplorer !== 'undefined' && state.gamePhase === 'map') {
        MapExplorer.showBanner(`🔒 ${meta.lockReason || '請先通關前一章解鎖！'}`, 2400);
      }
      return false;
    }
    // 鐵律保護：只要離開 Ch.0 進入主線 Ch.1–Ch.8，自動補齊 5 名核心戰友並標記序章完成，絕不帶 2 人誤入主線！
    if (ch.id !== 'ch0' && isPrologueIncomplete(v2Progress)) {
      v2Progress.prologue = normalizePrologueState({ completed: true, skipped: true }, true);
      v2Progress.activeSquadIds = DEFAULT_ACTIVE_SQUAD_IDS.slice();
      if (typeof applyActiveSquadToParty === 'function') applyActiveSquadToParty(true);
    }
    const changed = campaignState.activeChapterId !== chId;
    campaignState.activeChapterId = chId;
    syncCh1ChestsToMapState();
    if (!silent) RetroSFX.hooves();
    if (changed) {
      const sp = getMapSpawn(ch.id);
      state.activeNodeId = null;
      state.dualWaveIndex = 0;
      state.hasActiveBattle = false;
      mapState.x = sp.x;
      mapState.y = sp.y;
      mapState.facing = sp.facing;
      mapState.zone = 'camp';
      mapState.trail = createDefaultTrail(mapState.x, mapState.y, mapState.facing);
      mapRuntime.followerPos.clear();
    }
    mapRuntime.staticLayerDirty = true;
    saveV2Meta();
    if (enterMap) {
      ensurePartyInitialized();
      const nextNode = getNextNode(ch.id);
      const locCh = getLocChapter(ch.id);
      const curLang = MuseCopy.getLang();
      const nextLbl = nextNode ? locCh.nodeLabel(nextNode.id, nextNode.label) : locCh.clearTag;
      const announce = curLang === 'en'
        ? (isNodeChapter(ch.id)
            ? `Entered [${locCh.title}]! Next: ${nextLbl}`
            : `Entered [${locCh.title}]! Find golden chests & storm the NE Pass!`)
        : curLang === 'ja'
          ? (isNodeChapter(ch.id)
              ? `【${locCh.title}】へ出陣！次の目標：${nextLbl}`
              : `【${locCh.title}】へ出陣！宝箱を探し東北関所を突破せよ！`)
          : curLang === 'ko'
            ? (isNodeChapter(ch.id)
                ? `[${locCh.title}] 출진! 다음 목표: ${nextLbl}`
                : `[${locCh.title}] 출진! 금상자를 찾고 동북 관문을 돌파하라!`)
            : (isNodeChapter(ch.id)
                ? `切入【${ch.title}】！下一目標：${nextNode ? nextNode.label : locCh.clearTag}`
                : `切入【${ch.title}】！搜尋金寶箱並突破東北隘口！`);
      enterMapPhase({ grantSafe: true, saveNow: true, announce });
    } else {
      if (state.gamePhase === 'map' && typeof MapExplorer !== 'undefined') {
        MapExplorer.syncMapUi(true);
      } else if (typeof refreshTitleSaveState === 'function') {
        refreshTitleSaveState();
      } else {
        syncTitleUi();
      }
    }
    return true;
  }

  function getEnemyFactionLabel(chId = campaignState.activeChapterId, lang = null) {
    const targetLang = lang || MuseCopy.getLang();
    if (targetLang !== 'zh') {
      const locCh = getLocChapter(chId, targetLang);
      if (locCh && locCh.faction) return locCh.faction;
    }
    const map = {
      ch0: '魏偵察隊',
      ch1: '魏軍',
      ch2: '趙軍・馬陽',
      ch3: '魏軍・山陽',
      ch4: '合縱聯軍',
      ch5: '趙軍・鄴城',
      ch6: '趙軍・朱海',
      ch7: '趙軍・東進',
      ch8: '天下聯軍'
    };
    return map[chId] || (targetLang === 'en' ? 'Enemy Army' : targetLang === 'ja' ? '敵軍' : targetLang === 'ko' ? '적군' : '敵軍');
  }

  return {
    chapters: CAMPAIGN_CHAPTERS,
    getPrologueChapter,
    isPrologueChapter,
    getChapter,
    getActiveChapter,
    getPrevChapter,
    getNextChapter,
    getUnopenedChapterChestCount,
    isChapterUnlocked,
    markChapterDiffCleared,
    getChapterBossChallengeState,
    formatDiffBadgesHtml,
    isNodeChapter,
    isCh8,
    getMapTheme,
    getMapLayout,
    getMapSpawn,
    getMapCampZone,
    getMapAmbushZones,
    getChapterFlagshipVisual,
    getChapterMetaBadge,
    getEnemyFactionLabel,
    getProgress,
    getNode,
    getFinalNode,
    isNodeCleared,
    isNodeUnlocked,
    getNextNode,
    markNodeCleared,
    applyNodeReward,
    getNodeEnemyFormation,
    buildChapterEnemies,
    buildCh8Enemies: buildChapterEnemies,
    syncTitleUi,
    switchChapter
  };
})();
window[GAME_CONFIG.namespace].CampaignEngine = CampaignEngine;
window[GAME_CONFIG.namespace].completePrologue = completePrologue;
window[GAME_CONFIG.namespace].rollWildConsumableDrop = rollWildConsumableDrop;
window[GAME_CONFIG.namespace].getItemWildDropCap = getItemWildDropCap;
window[GAME_CONFIG.namespace].getRelicCatalog = getRelicCatalog;
window[GAME_CONFIG.namespace].getRelicBonuses = getRelicBonuses;
window[GAME_CONFIG.namespace].hardResetAllSaves = hardResetAllSaves;

function getEncounterModeCfg(mode = v2Prefs.encounterMode) {
  const modes = MAP_CONFIG.encounterModes || {};
  return modes[mode] || modes.normal || {
    id: 'normal', label: '一般', icon: '⚔',
    rateMul: 1, pityMul: 1, minMul: 1, hillsZero: false, xpMul: 1, rationBonus: 0, desc: ''
  };
}

function getEffectiveEncounterParams(zone, mode = v2Prefs.encounterMode) {
  const activeCh = (typeof CampaignEngine !== 'undefined' && CampaignEngine.getActiveChapter) ? CampaignEngine.getActiveChapter() : null;
  if (activeCh && activeCh.noRandomEncounters) {
    return { enabled: false, minSteps: 999, chancePerStep: 0, pitySteps: 999, modeCfg: getEncounterModeCfg(mode) };
  }
  const base = MAP_CONFIG.encounter[zone];
  if (!base) return { enabled: false, minSteps: 999, chancePerStep: 0, pitySteps: 999, modeCfg: getEncounterModeCfg(mode) };
  const mCfg = getEncounterModeCfg(mode);
  if (zone === 'hills' && mCfg.hillsZero) {
    return { enabled: false, minSteps: 999, chancePerStep: 0, pitySteps: 999, modeCfg: mCfg };
  }
  const minSteps = Math.max(2, Math.round(base.minSteps * mCfg.minMul));
  const pitySteps = Math.max(minSteps + 2, Math.round(base.pitySteps * mCfg.pityMul));
  const chancePerStep = Math.min(0.42, Number((base.chancePerStep * mCfg.rateMul).toFixed(4)));
  return { enabled: true, minSteps, chancePerStep, pitySteps, modeCfg: mCfg };
}

function syncEncounterModeUi() {
  const mCfg = getEncounterModeCfg();
  const deepT = getDeepText();
  if (DOM.btnMapEncMode) {
    setTextWithSword(DOM.btnMapEncMode, (deepT.encModes && deepT.encModes[mCfg.id]) || `${mCfg.icon} ${mCfg.label}`);
    DOM.btnMapEncMode.classList.toggle('is-lure', mCfg.id === 'lure');
    DOM.btnMapEncMode.classList.toggle('is-avoid', mCfg.id === 'avoid');
    DOM.btnMapEncMode.title = `野地遇敵策略：${mCfg.label}（${mCfg.desc}）｜點擊切換`;
    DOM.btnMapEncMode.setAttribute('aria-label', `野地遇敵策略：${mCfg.label}，點擊切換`);
  }
  if (typeof MapExplorer !== 'undefined' && state.gamePhase === 'map') {
    MapExplorer.syncMapUi(false);
  }
}

function setEncounterMode(nextMode, announce = true) {
  const modes = MAP_CONFIG.encounterModes || {};
  const resolved = modes[nextMode] ? nextMode : 'normal';
  v2Prefs.encounterMode = resolved;
  saveV2Prefs();
  syncEncounterModeUi();
  const mCfg = getEncounterModeCfg(resolved);
  if (announce && typeof MapExplorer !== 'undefined' && state.gamePhase === 'map') {
    MapExplorer.showBanner(`${mCfg.icon} 遇敵策略【${mCfg.label}】：${mCfg.desc}`, 2000);
  }
  return mCfg;
}

window[GAME_CONFIG.namespace].getEncounterModeCfg = getEncounterModeCfg;
window[GAME_CONFIG.namespace].getEffectiveEncounterParams = getEffectiveEncounterParams;
window[GAME_CONFIG.namespace].setEncounterMode = setEncounterMode;
window[GAME_CONFIG.namespace].getV23Text = getV23Text;

function getDifficultyCfg() {
  return V2_CONFIG.difficulties[v2Prefs.difficulty] || V2_CONFIG.difficulties.normal;
}

function getMaxLevel() {
  return Number(V2_CONFIG.maxLevel) || V2_CONFIG.ranks[V2_CONFIG.ranks.length - 1].lv;
}

function calcOverlevelXpFactor(curLv, recLv) {
  const diffLv = (Number(curLv) || 1) - (Number(recLv) || 1);
  if (diffLv <= -2) return 1.15;
  if (diffLv <= 0) return 1.0;
  if (diffLv === 1) return 0.70;
  if (diffLv === 2) return 0.45;
  return 0.25;
}

function getCurrentRank() {
  let current = V2_CONFIG.ranks[0];
  for (let i = 0; i < V2_CONFIG.ranks.length; i += 1) {
    if (v2Progress.xp >= V2_CONFIG.ranks[i].xp) current = V2_CONFIG.ranks[i];
  }
  v2Progress.level = current.lv;
  return current;
}

function getRankXpProgress() {
  const cur = getCurrentRank();
  const xp = Math.max(0, Math.floor(Number(v2Progress.xp) || 0));
  const next = V2_CONFIG.ranks.find((r) => r.lv === cur.lv + 1) || null;
  const curFloor = Math.max(0, Number(cur.xp) || 0);
  const nextFloor = next ? Math.max(curFloor + 1, Number(next.xp) || 0) : curFloor;
  const span = next ? Math.max(1, nextFloor - curFloor) : 1;
  const intoLevel = next ? clamp(xp - curFloor, 0, span) : span;
  const remaining = next ? Math.max(0, nextFloor - xp) : 0;
  const pct = next ? clamp(Math.round((intoLevel / span) * 100), 0, 100) : 100;
  return {
    xp,
    lv: cur.lv,
    maxLv: getMaxLevel(),
    title: cur.title,
    nextLv: next ? next.lv : cur.lv,
    curFloor,
    nextFloor,
    intoLevel,
    span,
    remaining,
    pct,
    isMax: !next
  };
}

function formatXpProgressInline(lang = null, info = null) {
  const l = lang || (typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh'));
  const p = info || getRankXpProgress();
  if (p.isMax) {
    return l === 'en' ? `EXP ${p.xp} · MAX` : l === 'ja' ? `EXP ${p.xp}・MAX` : l === 'ko' ? `EXP ${p.xp} · MAX` : `EXP ${p.xp}・MAX`;
  }
  return `EXP ${p.xp}/${p.nextFloor}`;
}

function renderXpProgressBarHtml(info = null, lang = null, idAttr = '') {
  const l = lang || (typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh'));
  const p = info || getRankXpProgress();
  const idPart = idAttr ? ` id="${idAttr}"` : '';
  const leftText = p.isMax
    ? (l === 'en' ? `Lv.${p.lv}/${p.maxLv} MAX` : l === 'ja' ? `Lv.${p.lv}/${p.maxLv} MAX` : l === 'ko' ? `Lv.${p.lv}/${p.maxLv} MAX` : `Lv.${p.lv}/${p.maxLv} 滿級`)
    : (l === 'en'
        ? `EXP ${p.xp}/${p.nextFloor} (${p.pct}%)`
        : l === 'ja'
          ? `EXP ${p.xp}/${p.nextFloor}（本級 ${p.pct}%）`
          : l === 'ko'
            ? `EXP ${p.xp}/${p.nextFloor} (${p.pct}%)`
            : `EXP ${p.xp}/${p.nextFloor}（本級 ${p.pct}%）`);
  const rightText = p.isMax
    ? (l === 'en' ? `Total ${p.xp} EXP` : l === 'ja' ? `累計 ${p.xp} EXP` : l === 'ko' ? `누적 ${p.xp} EXP` : `累計 ${p.xp} EXP`)
    : (l === 'en'
        ? `${p.remaining} to Lv.${p.nextLv}`
        : l === 'ja'
          ? `Lv.${p.nextLv}まであと ${p.remaining}`
          : l === 'ko'
            ? `Lv.${p.nextLv}까지 ${p.remaining}`
            : `距 Lv.${p.nextLv} 還差 ${p.remaining}`);
  const ariaLabel = p.isMax
    ? `${leftText} (${rightText})`
    : `${leftText} · ${rightText}`;
  return `<div class="xp-progress-wrap"${idPart}><div class="xp-progress-meta"><span>${leftText}</span><span>${rightText}</span></div><progress class="xp-progress-bar ${p.isMax ? 'is-max' : ''}" max="100" value="${p.isMax ? 100 : p.pct}" aria-label="${ariaLabel}"></progress></div>`;
}
function getHardAdaptiveScale(chOrderInput = null, lvInput = null) {
  const recLv = Math.max(1, Number(chOrderInput) || (CampaignEngine.getActiveChapter()?.order) || 1);
  const playerLv = (lvInput !== null && lvInput !== undefined && Number.isFinite(Number(lvInput)))
    ? Number(lvInput)
    : getCurrentRank().lv;
  const isHard = v2Prefs.difficulty === 'hard';
  if (!isHard || playerLv <= recLv) {
    return { active: false, recLv, playerLv, lvGap: 0, hpMult: 1, strBonus: 0, bossExtraShield: 0 };
  }
  const lvGap = Math.min(12, playerLv - recLv);
  const hpMult = Number((1 + lvGap * 0.085).toFixed(2));
  const strBonus = Math.round(lvGap * 2.2);
  const bossExtraShield = lvGap >= 6 ? 1 : 0;
  return { active: true, recLv, playerLv, lvGap, hpMult, strBonus, bossExtraShield };
}

function isHardCampaignBossContext(ctxInput = null) {
  const ctx = ctxInput || state.battleContext;
  return v2Prefs.difficulty === 'hard' && (
    ctx === 'boss' || ctx === 'direct' || ctx === 'elite' || ctx === 'chapter_node' || ctx === 'ch8_node'
  );
}

function applyCampaignDiffScaleToEnemies(enemies, opts = {}) {
  if (!Array.isArray(enemies) || opts.isIsolated) return { active: false };
  const diff = getDifficultyCfg();
  const baseHpMult = Number(diff.enemyHpMult) || 1;
  const bossHpMult = Number(diff.bossHpMult) || baseHpMult;
  const strBonus = Number(diff.enemyStrBonus) || 0;
  if (baseHpMult === 1 && bossHpMult === 1 && strBonus === 0) {
    return { active: false, diffId: diff.id };
  }
  enemies.forEach((e) => {
    if (!e) return;
    const isBoss = Boolean(e.isBossUnit || e.isGeneral || resolveBossVisual(e));
    const mult = isBoss ? bossHpMult : baseHpMult;
    if (mult !== 1) {
      e.maxHp = Math.max(100, Math.round((e.maxHp * mult) / 10) * 10);
      e.hp = e.maxHp;
    }
    if (strBonus !== 0) {
      const addStr = isBoss ? strBonus : Math.round(strBonus * 0.75);
      e.str = Math.round((e.str || 60) + addStr);
    }
  });
  return { active: true, diffId: diff.id, baseHpMult, bossHpMult, strBonus };
}

function applyHardAdaptiveScaleToEnemies(enemies, chOrderInput = null) {
  const scale = getHardAdaptiveScale(chOrderInput);
  if (!scale.active || !Array.isArray(enemies)) return scale;
  enemies.forEach((e) => {
    if (!e) return;
    e.maxHp = Math.max(e.maxHp, Math.round((e.maxHp * scale.hpMult) / 10) * 10);
    e.hp = e.maxHp;
    e.str = Math.round((e.str || 60) + scale.strBonus);
  });
  return scale;
}

window[GAME_CONFIG.namespace].getMaxLevel = getMaxLevel;
window[GAME_CONFIG.namespace].calcOverlevelXpFactor = calcOverlevelXpFactor;
window[GAME_CONFIG.namespace].getCurrentRank = getCurrentRank;
window[GAME_CONFIG.namespace].getRankXpProgress = getRankXpProgress;
window[GAME_CONFIG.namespace].getEndgameHiShinAura = getEndgameHiShinAura;
window[GAME_CONFIG.namespace].getHardAdaptiveScale = getHardAdaptiveScale;
window[GAME_CONFIG.namespace].applyCampaignDiffScaleToEnemies = applyCampaignDiffScaleToEnemies;
window[GAME_CONFIG.namespace].isHardCampaignBossContext = isHardCampaignBossContext;
let lastBattleHardSeals = null;

function getBattleDelay(ms) {
  return v2Prefs.battleSpeed === 2 ? Math.max(70, Math.round(ms * 0.48)) : ms;
}

function triggerHaptic(pattern = 18) {
  if (!v2Prefs.haptics || prefersReducedMotion()) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
  if (typeof GamepadHub !== 'undefined' && GamepadHub.triggerRumble) {
    const heavy = Array.isArray(pattern) && pattern.length > 1;
    GamepadHub.triggerRumble(heavy ? 110 : 55, heavy ? 0.55 : 0.28, heavy ? 0.35 : 0.18);
  }
}

let screenShakeTimer = null;
function triggerScreenShake() {
  if (!DOM.app || prefersReducedMotion()) return;
  DOM.app.classList.remove('is-screen-shake');
  void DOM.app.offsetWidth;
  DOM.app.classList.add('is-screen-shake');
  clearTimeout(screenShakeTimer);
  screenShakeTimer = setTimeout(() => DOM.app.classList.remove('is-screen-shake'), 260);
}

function applyV2VisualPrefs(summary = null) {
  document.body.dataset.crt = v2Prefs.crtMode || 'classic';
  document.body.dataset.bigButtons = v2Prefs.bigButtons ? '1' : '0';
  const curLang = MuseCopy.getLang();
  document.body.dataset.lang = curLang;
  const uiT = getUiText(curLang);
  const deepT = getDeepText(curLang);
  const v23T = getV23Text(curLang);
  if (DOM.titleCrest && DOM.museHeaderBadge) {
    if (!DOM.titleCrest.dataset.svgSwordBound) {
      DOM.titleCrest.dataset.svgSwordBound = '1';
      DOM.titleCrest.innerHTML = `${PX_SWORD_SVG} <span class="muse-header-badge" id="muse-header-badge"></span> ${PX_SWORD_SVG}`;
      DOM.museHeaderBadge = document.getElementById('muse-header-badge');
    }
    if (DOM.museHeaderBadge) {
      DOM.museHeaderBadge.textContent = MuseCopy.getHeaderBadge();
    }
  } else if (DOM.museHeaderBadge) {
    DOM.museHeaderBadge.textContent = MuseCopy.getHeaderBadge();
  }
  if (DOM.titleLangBar) {
    DOM.titleLangBar.querySelectorAll('.title-lang-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.lang === curLang);
    });
  }
  const resolvedSummary = summary || (typeof getTitleSaveSummary === 'function' ? getTitleSaveSummary() : null);
  CampaignEngine.syncTitleUi(resolvedSummary);
  if (resolvedSummary) {
    if (DOM.continueMeta) DOM.continueMeta.textContent = resolvedSummary.continueMetaText;
    if (DOM.titleHeroCaption) DOM.titleHeroCaption.textContent = resolvedSummary.heroCaption;
    if (DOM.titleHeroProgress) DOM.titleHeroProgress.textContent = resolvedSummary.heroProgressText;
    if (DOM.titleEggPill) {
      const hasEgg = Boolean(resolvedSummary.eggSplitText);
      DOM.titleEggPill.classList.toggle('hidden', !hasEgg);
      if (hasEgg) DOM.titleEggPill.textContent = resolvedSummary.eggSplitText;
    }
  }
  if (typeof MapExplorer !== 'undefined' && state.gamePhase === 'map') {
    MapExplorer.syncMapUi(true);
  }

  // 提案 D＋F＋M＋S5＋S6：四語全介面同步（含軍營 7 分頁／分享卡外殼／PvP／演武／內嵌 SVG 雙劍）
  if (DOM.btnContinueLabel) DOM.btnContinueLabel.textContent = uiT.continueBtn;
  if (DOM.btnTitlePvp) setTextWithSword(DOM.btnTitlePvp, uiT.pvpBtn);
  if (DOM.btnTitleRush) DOM.btnTitleRush.textContent = deepT.rushBtn;
  if (DOM.btnStartNew) DOM.btnStartNew.textContent = uiT.quickBtn;
  if (DOM.btnTitleDailyLabel) DOM.btnTitleDailyLabel.textContent = uiT.dailyBtn;
  if (DOM.btnTitleGuide && uiT.guideBtn) DOM.btnTitleGuide.textContent = uiT.guideBtn;
  if (DOM.btnTitleCodex) DOM.btnTitleCodex.textContent = uiT.codexBtn;
  if (DOM.btnTitleSettings) DOM.btnTitleSettings.textContent = uiT.settingsBtn;
  if (DOM.titleFoot) DOM.titleFoot.innerHTML = `<span>${uiT.footHint}</span><span class="title-ver-badge" id="title-ver-badge">v62</span>`;
  if (DOM.titleDiffRow) {
    DOM.titleDiffRow.querySelectorAll('.diff-pill').forEach((btn) => {
      const dk = btn.dataset.diff;
      btn.classList.toggle('is-active', dk === v2Prefs.difficulty);
      const nameEl = btn.querySelector('.diff-pill-name');
      const subEl = btn.querySelector('.diff-pill-sub');
      if (nameEl && uiT.diffNames[dk]) nameEl.textContent = uiT.diffNames[dk];
      if (subEl && uiT.diffSubs[dk]) subEl.textContent = uiT.diffSubs[dk];
    });
  }
  if (DOM.cmdGrid) {
    const cmdMap = {
      attack: uiT.cmdAttack, allout: uiT.cmdAllOut, tactics: uiT.cmdTactics,
      formation: uiT.cmdForm, items: uiT.cmdItems, retreat: uiT.cmdRetreat
    };
    DOM.cmdGrid.querySelectorAll('.cmd-btn').forEach((btn) => {
      const lbl = btn.querySelector('.cmd-btn-label');
      if (lbl && cmdMap[btn.dataset.cmd]) lbl.textContent = cmdMap[btn.dataset.cmd];
    });
  }
  const duelLbl = DOM.btnDuelEntry && DOM.btnDuelEntry.querySelector('.duel-entry-label');
  if (duelLbl) setTextWithSword(duelLbl, uiT.cmdDuel);
  if (DOM.btnAllyGuardLabel) DOM.btnAllyGuardLabel.textContent = uiT.cmdGuard;
  else if (DOM.btnAllyGuard) DOM.btnAllyGuard.textContent = uiT.cmdGuard;
  if (DOM.btnBattleHub) DOM.btnBattleHub.textContent = uiT.hudHub;
  if (DOM.btnQuickRestart) DOM.btnQuickRestart.textContent = uiT.hudRestart;
  if (DOM.btnMapHub) DOM.btnMapHub.textContent = deepT.mapHub;
  if (DOM.btnMapTitle) DOM.btnMapTitle.textContent = deepT.mapTitle;
  if (DOM.btnMapCampHeal) DOM.btnMapCampHeal.textContent = deepT.mapHeal;
  if (DOM.btnMapToBattle && curLang !== 'zh') DOM.btnMapToBattle.textContent = deepT.mapBattle;
  if (DOM.btnResultShare && v23T.resultShareBtn) DOM.btnResultShare.textContent = v23T.resultShareBtn;

  // S5：軍營外殼＋全 7 分頁、分享卡外殼與按鈕、PvP 標題、通用關閉鍵全四語同步
  const closeTxt = v23T.btnClose || '✕ 關閉';
  if (DOM.hubDialogTitle && v23T.hubTitle) DOM.hubDialogTitle.textContent = v23T.hubTitle;
  if (DOM.btnHubClose) DOM.btnHubClose.textContent = closeTxt;
  if (DOM.btnDailyClose) DOM.btnDailyClose.textContent = closeTxt;
  if (DOM.btnRushClose) DOM.btnRushClose.textContent = closeTxt;
  if (DOM.btnPvpClose) DOM.btnPvpClose.textContent = closeTxt;
  if (DOM.btnShareClose) DOM.btnShareClose.textContent = closeTxt;
  if (DOM.shareCardTitle && v23T.shareTitle) DOM.shareCardTitle.textContent = v23T.shareTitle;
  if (DOM.btnShareDownload && v23T.shareDownload) DOM.btnShareDownload.textContent = v23T.shareDownload;
  if (DOM.btnShareCopy && v23T.shareCopy) DOM.btnShareCopy.textContent = v23T.shareCopy;
  if (DOM.btnShareNative && v23T.shareNative) DOM.btnShareNative.textContent = v23T.shareNative;
  if (DOM.pvpSetupTitle && v23T.pvpSetupTitle) DOM.pvpSetupTitle.textContent = v23T.pvpSetupTitle;

  if (DOM.hubTabs && v23T.hubTabs) {
    DOM.hubTabs.querySelectorAll('.v2-tab-btn').forEach((btn) => {
      const k = btn.dataset.tab;
      if (k && v23T.hubTabs[k]) setTextWithSword(btn, v23T.hubTabs[k]);
    });
  }
  if (DOM.shareModePills) {
    const certBtn = DOM.shareModePills.querySelector('[data-share-mode="cert"]');
    const hlBtn = DOM.shareModePills.querySelector('[data-share-mode="highlight"]');
    if (certBtn && v23T.shareModeCert) certBtn.textContent = v23T.shareModeCert;
    if (hlBtn && v23T.shareModeHighlight) hlBtn.textContent = v23T.shareModeHighlight;
  }
  if (DOM.battleTutSteps && Array.isArray(deepT.tutSteps)) {
    DOM.battleTutSteps.querySelectorAll('.tut-pill').forEach((pill, i) => {
      if (deepT.tutSteps[i]) pill.textContent = deepT.tutSteps[i];
    });
  }
  if (DOM.btnSfxToggle && typeof RetroSFX !== 'undefined') {
    DOM.btnSfxToggle.textContent = RetroSFX.isEnabled() ? uiT.hudSfx : `${uiT.hudSfx}✕`;
  }
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.syncTitleBadge();
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.syncUi();
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.refreshLocale();
  if (typeof PvpSetup !== 'undefined' && typeof PvpSetup.syncLocale === 'function') PvpSetup.syncLocale();
  if (DOM.hubDialog && DOM.hubDialog.open && typeof CampHub !== 'undefined' && typeof CampHub.refresh === 'function') {
    CampHub.refresh();
  }
  if (DOM.shareCardDialog && DOM.shareCardDialog.open && typeof ShareCard !== 'undefined') {
    ShareCard.syncCopyUi();
    ShareCard.drawCard();
  }
  if (duelState.active && typeof renderDuelModal === 'function') {
    renderDuelModal();
  }
  if (state.gamePhase === 'battle' && typeof updateHeaderAndHints === 'function') {
    updateHeaderAndHints();
    updateCommandButtons();
    renderUnitsStateOnly();
    renderLogs();
    if (typeof BattleTutorial !== 'undefined') BattleTutorial.sync();
  }

  // v34：地圖教學覆蓋層、FC 對話框、Boss 確認取消鍵、旅將按鈕與混音器四語同步
  const v34T = typeof getV34Text === 'function' ? getV34Text(curLang) : null;
  if (v34T) {
    const tutHead = document.querySelector('#map-tutorial-overlay .map-tut-head');
    if (tutHead) {
      const spans = tutHead.querySelectorAll('span');
      if (spans[0]) spans[0].textContent = v34T.tutHead;
      if (spans[1]) spans[1].textContent = v34T.tutTag;
    }
    const tutSteps = document.querySelectorAll('#map-tutorial-overlay .map-tut-steps li');
    if (tutSteps[0]) tutSteps[0].innerHTML = v34T.tutS1;
    if (tutSteps[1]) tutSteps[1].innerHTML = v34T.tutS2;
    if (tutSteps[2]) tutSteps[2].innerHTML = v34T.tutS3;
    const btnTutMan = document.getElementById('btn-map-tut-manual');
    const btnTutCls = document.getElementById('btn-map-tut-close');
    if (btnTutMan) btnTutMan.textContent = v34T.tutManualBtn;
    if (btnTutCls) btnTutCls.textContent = v34T.tutCloseBtn;
    const btnDlgSkip = document.getElementById('btn-fc-dlg-skip');
    const elDlgNext = document.getElementById('fc-dlg-next');
    if (btnDlgSkip) btnDlgSkip.textContent = v34T.dlgSkip;
    if (elDlgNext) elDlgNext.textContent = v34T.dlgNext;
    const bossCancelBtn = document.querySelector('#boss-confirm-dialog button[value="cancel"]');
    if (bossCancelBtn) bossCancelBtn.textContent = v34T.bossCancel;
    const btnTSpar = document.getElementById('btn-traveler-spar');
    const btnTStudy = document.getElementById('btn-traveler-study');
    const btnTLeave = document.getElementById('btn-traveler-leave');
    if (btnTSpar) btnTSpar.textContent = v34T.travSpar;
    if (btnTStudy) btnTStudy.textContent = v34T.travStudy;
    if (btnTLeave) btnTLeave.textContent = v34T.travLeave;
    if (DOM.saveToast) {
      DOM.saveToast.textContent = curLang === 'en' ? 'Autosaved' : curLang === 'ja' ? '自動セーブ済' : curLang === 'ko' ? '자동 저장됨' : '已自動存檔';
    }
    // v39：補齊標題主標、SW 更新膠囊、地圖十字鍵「行」、置中特效字與行軍橫幅四語同步
    const titleLogoEl = document.getElementById('title-game-name');
    if (titleLogoEl) {
      titleLogoEl.textContent = curLang === 'en' ? 'Feixin Tactics' : curLang === 'ja' ? '呑食戦国：飛信伝' : curLang === 'ko' ? '천지전국: 비신전' : '吞食戰國：飛信傳';
    }
    const swPillTxt = curLang === 'en' ? '↻ Update' : curLang === 'ja' ? '↻ 更新' : curLang === 'ko' ? '↻ 업데이트' : '↻ 新版';
    const swPillTitle = curLang === 'en' ? 'New version ready — tap to autosave & reload' : curLang === 'ja' ? '新バージョン検出：自動保存して更新' : curLang === 'ko' ? '새 버전 감지 — 자동 저장 후 업데이트' : '偵測到新版，點擊自動存檔並更新';
    [DOM.btnTitleSwUpdate, DOM.btnMapSwUpdate, DOM.btnBattleSwUpdate].forEach((b) => {
      if (!b) return;
      b.textContent = swPillTxt;
      b.title = swPillTitle;
    });
    const dpadMidEl = document.querySelector('#map-dpad .dpad-mid');
    if (dpadMidEl) {
      dpadMidEl.textContent = curLang === 'en' ? 'GO' : curLang === 'ko' ? '행' : '行';
    }
    const drawerCloseBtn = document.getElementById('btn-drawer-close');
    if (drawerCloseBtn) {
      drawerCloseBtn.textContent = curLang === 'en' ? '✕ Close' : curLang === 'ja' ? '✕ 閉じる' : curLang === 'ko' ? '✕ 닫기' : '✕ 關閉';
    }
    if (DOM.centerFxBadge && !DOM.centerFxBadge.classList.contains('burst')) {
      DOM.centerFxBadge.textContent = curLang === 'en' ? 'SLASH!' : curLang === 'ko' ? '참!' : '斬！';
    }
    if (typeof TitleMarchParade !== 'undefined' && typeof TitleMarchParade.syncLocale === 'function') {
      TitleMarchParade.syncLocale();
    }
    if (typeof syncSfxButtonUi === 'function' && typeof RetroSFX !== 'undefined') {
      syncSfxButtonUi();
    }
  }

  if (DOM.resultMuseTagline && v2Progress.lastBattleOutcome) {
    DOM.resultMuseTagline.textContent = MuseCopy.getBattleResult(v2Progress.lastBattleOutcome);
  }
  if (DOM.perfHud) {
    DOM.perfHud.classList.toggle('hidden', !v2Prefs.showFps);
  }
  if (DOM.btnAutoToggle) {
    const shuraNoAuto = state.gamePhase === 'battle' && state.battleContext === 'daily' && state.dailyTrialTier === 'shura';
    if (shuraNoAuto && v2Prefs.autoBattle) v2Prefs.autoBattle = false;
    DOM.btnAutoToggle.disabled = shuraNoAuto;
    DOM.btnAutoToggle.classList.toggle('is-active', !shuraNoAuto && Boolean(v2Prefs.autoBattle));
    DOM.btnAutoToggle.setAttribute('aria-pressed', String(!shuraNoAuto && Boolean(v2Prefs.autoBattle)));
    const lAuto = MuseCopy.getLang();
    DOM.btnAutoToggle.textContent = shuraNoAuto
      ? (lAuto === 'en' ? 'MANUAL' : lAuto === 'ja' ? '手動' : lAuto === 'ko' ? '수동' : '禁AUTO')
      : 'AUTO';
    DOM.btnAutoToggle.title = shuraNoAuto
      ? (lAuto === 'en' ? 'Shura Daily Trial: Manual Command Only' : lAuto === 'ja' ? '修羅試練：完全手動指揮限定' : lAuto === 'ko' ? '수라 시련: 수동 지휘 전용' : '🔥 修羅試煉：限純手動指揮（禁用 AUTO）')
      : 'AUTO (V)';
  }
  if (DOM.btnSpeedToggle) {
    const isFast = v2Prefs.battleSpeed === 2;
    const lSpd = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    DOM.btnSpeedToggle.textContent = isFast ? '⚡2×' : '1×';
    DOM.btnSpeedToggle.title = isFast
      ? (lSpd === 'en' ? 'Current: 2x Speed (click for 1x)' : lSpd === 'ja' ? '現在 2倍速（クリックで 1倍へ）' : lSpd === 'ko' ? '현재 2배속 (클릭 시 1배속)' : '目前 2× 加速中（點擊切回 1×・自動記憶）')
      : (lSpd === 'en' ? 'Current: 1x Speed (click for 2x)' : lSpd === 'ja' ? '現在 1倍速（クリックで 2倍へ）' : lSpd === 'ko' ? '현재 1배속 (클릭 시 2배속)' : '目前 1× 正常速（點擊切換 2×・自動記憶）');
    DOM.btnSpeedToggle.classList.toggle('is-fast', isFast);
  }
  syncEncounterModeUi();
}

function unlockSticker(stickerId, announce = true) {
  if (!stickerId || v2Progress.stickers.includes(stickerId)) return false;
  const meta = V2_CONFIG.stickers.find((s) => s.id === stickerId);
  if (!meta) return false;
  v2Progress.stickers.push(stickerId);
  saveV2Meta();
  if (announce) {
    if (state.gamePhase === 'battle') {
      addLog(`🏅 解鎖戰功貼紙【${meta.icon} ${meta.name}】！`, 'crit');
    } else if (state.gamePhase === 'map' && typeof MapExplorer !== 'undefined') {
      MapExplorer.showBanner(`🏅 解鎖貼紙【${meta.icon} ${meta.name}】！`, 2400);
    }
  }
  return true;
}

function applyProgressionBonusesToRoster(alliesList, options = {}) {
  if (state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs') return;
  const grantDeltaHeal = Boolean(options && options.grantDeltaHeal);
  const rank = getCurrentRank();
  const relics = getRelicBonuses();
  const promo = getPromotionBonus();
  const extraStr = rank.strBonus + relics.str + (promo.str || 0);
  const extraHp = rank.hpBonus + relics.hp + (promo.hp || 0);
  const prevMaxSp = Math.max(1, Number(state.maxSp) || GAME_CONFIG.strategist.maxSp);
  const prevSp = clamp(Number(state.sp) || 0, 0, prevMaxSp);
  const targetMaxSp = getMaxSpLimit();
  state.maxSp = targetMaxSp;
  if (grantDeltaHeal && targetMaxSp > prevMaxSp) {
    state.sp = Math.min(targetMaxSp, prevSp + (targetMaxSp - prevMaxSp));
  } else {
    state.sp = prevSp >= prevMaxSp
      ? targetMaxSp
      : clamp(Math.floor((prevSp / prevMaxSp) * targetMaxSp), 0, targetMaxSp);
  }
  alliesList.forEach((u) => {
    const base = getAllStandardAllyDefs().find((a) => a.id === u.id) || (u.id === 'ouki' ? V2_CONFIG.oukiUnit : null);
    if (!base) return;
    const prevMaxHp = Math.max(1, Number(u.maxHp) || base.maxHp);
    const prevHp = clamp(Number(u.hp) || 0, 0, prevMaxHp);
    const targetMaxHp = base.maxHp + extraHp;
    const hpGain = Math.max(0, targetMaxHp - prevMaxHp);
    u.maxHp = targetMaxHp;
    if (prevHp <= 0) {
      u.hp = 0;
    } else if (grantDeltaHeal) {
      if (hpGain > 0) u.hp = Math.min(targetMaxHp, prevHp + hpGain);
      else u.hp = Math.min(targetMaxHp, prevHp);
    } else {
      // v62 P1-2：轉職／切換配裝／重載重算絕不靠往返切上限刷免費回血（滿血維持滿血、受傷嚴格按比例向下取整）
      u.hp = prevHp >= prevMaxHp
        ? targetMaxHp
        : clamp(Math.floor((prevHp / prevMaxHp) * targetMaxHp), 1, targetMaxHp);
    }
    u.str = base.str + extraStr;
  });
}

function getActiveSquadDefs() {
  syncRecruitedAlliesFromCampaign();
  const allDefs = getAllStandardAllyDefs();
  if (isPrologueIncomplete(v2Progress) && typeof campaignState !== 'undefined' && campaignState.activeChapterId === 'ch0') {
    const unlockedIds = (v2Progress.prologue && Array.isArray(v2Progress.prologue.unlockedIds))
      ? v2Progress.prologue.unlockedIds
      : PROLOGUE_START_SQUAD_IDS;
    const proIds = [...new Set(['shin', ...unlockedIds])].slice(0, 5);
    v2Progress.activeSquadIds = proIds;
    return proIds.map((id) => allDefs.find((a) => a.id === id)).filter(Boolean);
  }
  const allowed = new Set([...GAME_CONFIG.allies.map((a) => a.id), ...(v2Progress.recruitedAllies || [])]);
  const chosenIds = [...new Set(['shin', ...(v2Progress.activeSquadIds || DEFAULT_ACTIVE_SQUAD_IDS).filter((id) => allowed.has(id))])].slice(0, 5);
  DEFAULT_ACTIVE_SQUAD_IDS.forEach((id) => {
    if (chosenIds.length < 5 && !chosenIds.includes(id)) chosenIds.push(id);
  });
  v2Progress.activeSquadIds = chosenIds;
  return chosenIds.map((id) => allDefs.find((a) => a.id === id)).filter(Boolean);
}

function applyActiveSquadToParty(preserveCurrent = true) {
  const prevMap = new Map((state.allies || []).map((u) => [u.id, u]));
  const defs = getActiveSquadDefs();
  const nextAllies = cloneRoster(defs, 'ally');
  if (preserveCurrent && prevMap.size > 0) {
    nextAllies.forEach((u) => {
      const prev = prevMap.get(u.id);
      if (prev) {
        u.hp = clamp(prev.hp, 0, u.maxHp);
        u.morale = clamp(prev.morale, GAME_CONFIG.combat.moraleMin, GAME_CONFIG.combat.moraleMax);
        u.isGuarding = Boolean(prev.isGuarding);
      }
    });
  }
  state.allies = nextAllies;
  ensureOukiInParty(false);
  state.actedAllyIds = (state.actedAllyIds || []).filter((id) => state.allies.some((a) => a.id === id));
  if (state.activeAllyIndex >= state.allies.length) state.activeAllyIndex = 0;
  if (state.gamePhase === 'battle') {
    buildUnitRowsOnce();
    renderAll();
    saveProgress(false, state.phase === 'victory' ? 'map' : 'battle');
  } else if (state.gamePhase === 'map') {
    if (typeof MapExplorer !== 'undefined') MapExplorer.syncMapUi(true);
    saveProgress(false, 'map');
  } else {
    saveV2Meta();
    refreshTitleSaveState();
  }
}

function toggleSquadMember(allyId) {
  syncRecruitedAlliesFromCampaign();
  if (allyId === 'shin') return { ok: false, msg: '隊長「信」為固定領軍核心，不可移出先發！' };
  const allDefs = getAllStandardAllyDefs();
  const targetDef = allDefs.find((a) => a.id === allyId);
  if (!targetDef) return { ok: false, msg: '找不到該武將資料。' };
  const isBase = GAME_CONFIG.allies.some((a) => a.id === allyId);
  const isUnlocked = isBase || (v2Progress.recruitedAllies || []).includes(allyId);
  if (!isUnlocked) return { ok: false, msg: `尚待入隊：${targetDef.unlockHint || '推進戰役即可入隊'}` };

  const cur = getActiveSquadDefs().map((a) => a.id);
  const idx = cur.indexOf(allyId);
  let msg = '';
  if (idx !== -1) {
    // 下陣：找一名已解鎖但未上陣的戰友補位，維持 5 人滿編
    const benchCand = allDefs.find((a) => !cur.includes(a.id) && (GAME_CONFIG.allies.some((b) => b.id === a.id) || v2Progress.recruitedAllies.includes(a.id)));
    if (!benchCand) return { ok: false, msg: '目前尚無後備戰友可替換，通關 Ch.2／Ch.4／Ch.6 即可招募新戰友！' };
    cur[idx] = benchCand.id;
    msg = `已將【${targetDef.name}】調為後備，由【${benchCand.name}】補上先發！`;
  } else {
    // 上陣：若已滿 5 人則將第 5 位非信隊員調入後備
    const swappedOutId = cur.length >= 5 ? cur[cur.length - 1] : null;
    if (swappedOutId) {
      cur[cur.length - 1] = allyId;
      const outDef = allDefs.find((a) => a.id === swappedOutId);
      msg = `已指派【${targetDef.name}】出陣先發（【${outDef ? outDef.name : swappedOutId}】轉為後備）！`;
    } else {
      cur.push(allyId);
      msg = `已指派【${targetDef.name}】加入先發編隊！`;
    }
  }
  v2Progress.activeSquadIds = cur;
  saveV2Meta();
  applyActiveSquadToParty(true);
  if (state.gamePhase === 'title' && typeof refreshTitleSaveState === 'function') {
    refreshTitleSaveState();
  }
  return { ok: true, msg };
}

function grantPartyXp(amount, opts = {}) {
  if (!amount || amount <= 0) return { leveledUp: false, rank: getCurrentRank(), gained: 0 };
  const diff = getDifficultyCfg();
  const gained = (opts && opts.flat) ? Math.round(amount) : Math.round(amount * (diff.xpMult || 1));
  const beforeRank = getCurrentRank();
  v2Progress.xp += gained;
  const afterRank = getCurrentRank();
  saveV2Meta();
  const leveledUp = afterRank.lv > beforeRank.lv;
  if (leveledUp) {
    applyProgressionBonusesToRoster(state.allies, { grantDeltaHeal: true });
    unlockSticker('rank_up', true);
    RetroSFX.levelUp();
    triggerHaptic([35, 45, 55]);
  }
  return { leveledUp, rank: afterRank, gained };
}

function isOukiActiveInParty() {
  const status = getOukiUnlockStatus();
  v2Progress.oukiUnlocked = status.unlocked;
  return Boolean(status.unlocked && v2Prefs.oukiEnabled !== false);
}

function ensureOukiInParty(healFull = true) {
  if (!isOukiActiveInParty()) {
    if (Array.isArray(state.allies) && state.allies.some((a) => a.id === 'ouki')) {
      state.allies = state.allies.filter((a) => a.id !== 'ouki');
      state.actedAllyIds = state.actedAllyIds.filter((id) => id !== 'ouki');
      if (state.activeAllyIndex >= state.allies.length) state.activeAllyIndex = 0;
    }
    return false;
  }
  const hasOuki = state.allies.some((a) => a.id === 'ouki');
  if (!hasOuki) {
    const rank = getCurrentRank();
    const relics = getRelicBonuses();
    const promo = getPromotionBonus();
    const ouki = {
      ...V2_CONFIG.oukiUnit,
      side: 'ally',
      maxHp: V2_CONFIG.oukiUnit.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0),
      hp: V2_CONFIG.oukiUnit.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0),
      str: V2_CONFIG.oukiUnit.str + rank.strBonus + relics.str + (promo.str || 0)
    };
    if (state.allies.length >= 6) {
      state.allies[5] = ouki;
    } else {
      state.allies.push(ouki);
    }
    return true;
  } else if (healFull) {
    const ouki = state.allies.find((a) => a.id === 'ouki');
    if (ouki) ouki.hp = ouki.maxHp;
  }
  return false;
}

function syncOukiPartyToggle(enabled) {
  const status = getOukiUnlockStatus();
  v2Progress.oukiUnlocked = status.unlocked;
  if (enabled && !status.unlocked) {
    v2Prefs.oukiEnabled = false;
    saveV2Prefs();
    return { ok: false, msg: status.reason };
  }
  v2Prefs.oukiEnabled = Boolean(enabled);
  saveV2Prefs();
  if (state.allies.length > 0) {
    ensureOukiInParty(false);
  }
  if (state.gamePhase === 'battle') {
    if (isOukiActiveInParty()) state.battleUsedEasterEgg = true;
    buildUnitRowsOnce();
    renderAll();
    saveProgress(false, state.phase === 'victory' ? 'map' : 'battle');
  } else if (state.gamePhase === 'map') {
    MapExplorer.syncMapUi(true);
    saveProgress(false, 'map');
  } else {
    refreshTitleSaveState();
  }
  return { ok: true, msg: v2Prefs.oukiEnabled ? '已開啟王騎彩蛋助陣（6人編制）' : '已關閉王騎，恢復標準 5 人平衡編制' };
}

function cloneRoster(roster, side) {
  const list = roster.map((u) => ({
    ...u,
    side,
    hp: u.hp ?? u.maxHp,
    morale: clamp(u.morale, GAME_CONFIG.combat.moraleMin, GAME_CONFIG.combat.moraleMax)
  }));
  if (side === 'ally') {
    applyProgressionBonusesToRoster(list, { grantDeltaHeal: true });
  }
  return list;
}

function getFormation(id = state.formationId) {
  return GAME_CONFIG.formations.find((f) => f.id === id) || GAME_CONFIG.formations[0];
}

function getEnemyFormation(id = state.enemyFormationId) {
  return id && ENEMY_FORMATIONS[id] ? ENEMY_FORMATIONS[id] : null;
}

function getLiving(units) { return units.filter((u) => u.hp > 0); }

function getUnitById(id) {
  return state.allies.find((u) => u.id === id) || state.enemies.find((u) => u.id === id) || null;
}

function getActiveAlly() {
  const cand = state.allies[state.activeAllyIndex];
  if (cand && cand.hp > 0 && !state.actedAllyIds.includes(cand.id)) return cand;
  return state.allies.find((u) => u.hp > 0 && !state.actedAllyIds.includes(u.id)) || null;
}

function ensureValidLockedTarget() {
  const current = state.enemies.find((e) => e.id === state.lockedTargetId && e.hp > 0);
  if (current) return current;
  const fallback = state.enemies.find((e) => e.hp > 0) || state.enemies[0];
  state.lockedTargetId = fallback ? fallback.id : null;
  return fallback && fallback.hp > 0 ? fallback : null;
}

function readSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.namespace !== GAME_CONFIG.namespace) return null;
    if (!Array.isArray(parsed.allies) || !Array.isArray(parsed.enemies)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function destroyShinDuelSprite() {
  if (duelSprites.ally) {
    duelSprites.ally.destroy();
    duelSprites.ally = null;
  }
  if (duelSprites.enemy) {
    duelSprites.enemy.destroy();
    duelSprites.enemy = null;
  }
  shinSprites.duel = null;
  if (DOM.duelAllyIcon) DOM.duelAllyIcon.classList.remove('is-voxel');
  if (DOM.duelEnemyIcon) DOM.duelEnemyIcon.classList.remove('is-voxel');
}

function destroyStrategistDrawerSprite() {
  if (strategistSprites.drawer) {
    strategistSprites.drawer.destroy();
    strategistSprites.drawer = null;
  }
}

function ensureHudStrategistSprite(forceRebuild = false) {
  if (!DOM.hudStrategistAvatar) return;
  const activeStratId = (typeof getActiveStrategist === 'function' ? getActiveStrategist().id : GAME_CONFIG.strategist.id) || 'karyoten';
  if (
    !forceRebuild &&
    strategistSprites.hud &&
    !strategistSprites.hud.destroyed &&
    strategistSprites.hudCharId === activeStratId &&
    DOM.hudStrategistAvatar.contains(strategistSprites.hud.canvas)
  ) {
    return;
  }
  if (strategistSprites.hud) {
    strategistSprites.hud.destroy();
    strategistSprites.hud = null;
  }
  strategistSprites.hudCharId = activeStratId;
  strategistSprites.hud = new ShinVoxelSprite(DOM.hudStrategistAvatar, {
    characterId: activeStratId,
    size: 36,
    autoSize: false,
    variant: 'row',
    supersample: 1.25,
    maxScale: 1.6,
    maxBackingPx: 56,
    fpsLimit: 10
  });
}

function destroyShinRowSprite() {
  allyRowSprites.forEach((sprite) => sprite.destroy());
  allyRowSprites.clear();
  enemyRowSprites.forEach((sprite) => sprite.destroy());
  enemyRowSprites.clear();
  shinSprites.row = null;
  if (strategistSprites.hud) {
    strategistSprites.hud.destroy();
    strategistSprites.hud = null;
  }
  destroyStrategistDrawerSprite();
}

function resetDuelState(resetUsedCount = true) {
  if (duelState._passArmTimer) {
    clearTimeout(duelState._passArmTimer);
    duelState._passArmTimer = null;
  }
  if (DOM.btnDuelPassReady) DOM.btnDuelPassReady.disabled = false;
  duelState.active = false;
  duelState.mode = 'battle';
  duelState.pvpFormat = '1v1';
  duelState.pvpP1Queue = [];
  duelState.pvpP2Queue = [];
  duelState.pvpP1Idx = 0;
  duelState.pvpP2Idx = 0;
  duelState.pvpTeam1Wins = 0;
  duelState.pvpTeam2Wins = 0;
  duelState.pvpStage = 'p1';
  duelState.pvpP1Move = null;
  duelState.pvpP1Unit = null;
  duelState.pvpP2Unit = null;
  duelState.telegraphMove = null;
  duelState.challengerId = null;
  duelState.targetId = null;
  duelState.round = 1;
  duelState.maxRounds = DUEL_CONFIG.maxRounds;
  duelState.playerWins = 0;
  duelState.enemyWins = 0;
  duelState.log = [];
  duelState.locked = false;
  if (resetUsedCount) duelState.usedCount = 0;
  duelState.playerHp = 0;
  duelState.playerMaxHp = 0;
  duelState.enemyHp = 0;
  duelState.enemyMaxHp = 0;
  duelState.lastPlayerMove = null;
  duelState.lastEnemyMove = null;
  duelState.lastResult = null;
  duelState.finished = false;
  duelState.winner = null;
  duelState.allyQuote = '';
  duelState.enemyQuote = '';
  if (DOM.duelGauntletBar) DOM.duelGauntletBar.classList.add('hidden');
  if (DOM.duelPassVeil) DOM.duelPassVeil.classList.add('hidden');
  if (DOM.duelKidHint) DOM.duelKidHint.classList.add('hidden');
  if (typeof DuelVfxEngine !== 'undefined') DuelVfxEngine.clear();
  destroyShinDuelSprite();
  if (DOM.duelDialog && DOM.duelDialog.open) DOM.duelDialog.close();
}

// 封面 5 人橫向行軍動畫條：沿用既有 allyRosterPresets + ShinVoxelSprite，單一 rAF，遵守 reduced-motion 與隱藏分頁暫停
const TitleMarchParade = (() => {
  let rafId = null;
  let active = false;
  let lastTs = 0;
  let scrollX = 0;
  let walkPhase = 0;
  let viewW = 420;
  let viewH = 48;
  let dpr = 1;
  let squadIds = ['shin', 'kyokai', 'en', 'bihei', 'suugen'];
  const sprites = new Map();
  let roBound = false;

  function resolveFiveSquadIds(summary = null) {
    const defaults = ['shin', 'kyokai', 'en', 'bihei', 'suugen'];
    const raw = (summary && Array.isArray(summary.activeSquadIds) && summary.activeSquadIds.length)
      ? summary.activeSquadIds
      : (typeof getActiveSquadDefs === 'function' ? getActiveSquadDefs().map((a) => a.id) : defaults);
    const oukiOn = Boolean(summary ? summary.oukiActive : (typeof isOukiActiveInParty === 'function' && isOukiActiveInParty()));
    const clean = [];
    const pushUnique = (id) => {
      if (id && allyRosterPresets[id] && !clean.includes(id)) clean.push(id);
    };
    if (oukiOn) {
      pushUnique('shin');
      pushUnique('ouki');
      raw.forEach((id) => { if (clean.length < 5) pushUnique(id); });
    } else {
      raw.forEach((id) => { if (id !== 'ouki' && clean.length < 5) pushUnique(id); });
    }
    defaults.forEach((id) => { if (clean.length < 5) pushUnique(id); });
    return clean.slice(0, 5);
  }

  function syncSprites(ids) {
    const keep = new Set(ids);
    sprites.forEach((sp, id) => {
      if (!keep.has(id)) {
        sp.destroy();
        sprites.delete(id);
      }
    });
    ids.forEach((id, idx) => {
      const existing = sprites.get(id);
      if (existing && !existing.destroyed) return;
      const preset = allyRosterPresets[id];
      if (!preset) return;
      sprites.set(id, new ShinVoxelSprite(null, {
        characterId: preset.id,
        preset,
        size: 44,
        autoSize: false,
        variant: 'row',
        supersample: 1.2,
        maxScale: 1.6,
        maxBackingPx: 56,
        fpsLimit: 10,
        phaseOffsetMs: idx * 23
      }));
    });
  }

  function resizeCanvas() {
    const cvs = DOM.titleMarchCanvas;
    const wrap = DOM.titleMarchStrip;
    if (!cvs || !wrap) return false;
    const rect = wrap.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.round(rect.width);
    viewH = Math.round(rect.height);
    const bw = Math.max(1, Math.round(viewW * dpr));
    const bh = Math.max(1, Math.round(viewH * dpr));
    if (cvs.width !== bw || cvs.height !== bh) {
      cvs.width = bw;
      cvs.height = bh;
    }
    return true;
  }

  function drawFrame(isReduced) {
    const cvs = DOM.titleMarchCanvas;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    const w = viewW;
    const h = viewH;
    const horizonY = Math.round(h * 0.60);
    const roadY = Math.round(h * 0.72);

    // 1. 戰國暮色天際線
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0c152b');
    skyGrad.addColorStop(0.65, '#192944');
    skyGrad.addColorStop(1, '#3b2e33');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // 2. 遠景山陵（緩慢視差）
    const hillShift = isReduced ? 0 : ((scrollX * 0.22) % 96);
    ctx.fillStyle = '#142034';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let hx = -96; hx <= w + 96; hx += 48) {
      const px = hx - hillShift;
      const peakH = ((Math.abs(Math.round(hx / 48)) % 2) === 0) ? h * 0.24 : h * 0.16;
      ctx.lineTo(px + 24, horizonY - peakH);
      ctx.lineTo(px + 48, horizonY);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    // 3. 黃土行軍官道與虛線路紋
    ctx.fillStyle = '#242b1f';
    ctx.fillRect(0, horizonY, w, h - horizonY);
    ctx.fillStyle = '#473928';
    ctx.fillRect(0, roadY - 4, w, Math.max(8, h - roadY + 4));
    ctx.strokeStyle = 'rgba(255, 216, 128, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 10]);
    ctx.lineDashOffset = isReduced ? 0 : (scrollX * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, roadY + 2);
    ctx.lineTo(w, roadY + 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. 計算 5 人橫向隊列位置（reduced-motion 靜態置中展示，動態則由左向右無縫循環行軍）
    const spriteSize = clamp(Math.round(h * 0.72), 26, 44);
    const spacing = clamp(Math.round(spriteSize * 1.18), 32, 54);
    const count = squadIds.length;
    const formSpan = (count - 1) * spacing;
    const loopSpan = w + formSpan + spriteSize * 2.4;
    // 領隊在最右（隊頭），其餘 4 將緊隨其後朝右行軍
    const leadX = isReduced
      ? (w * 0.5 + formSpan * 0.5)
      : ((scrollX % loopSpan) - spriteSize * 0.8);
    const baseY = Math.min(h - 6, roadY + 4);

    // 領隊前方飄揚「信」字軍旗
    const flagX = leadX + spriteSize * 0.44;
    const flagTop = baseY - spriteSize * 0.84;
    if (flagX > -24 && flagX < w + 24) {
      const wave = isReduced ? 0 : Math.sin(walkPhase * 1.4) * 1.8;
      ctx.fillStyle = '#d4c3a3';
      ctx.fillRect(flagX, flagTop, 2, spriteSize * 0.78);
      ctx.fillStyle = '#b92634';
      ctx.fillRect(flagX + 2, flagTop + 1 + wave * 0.25, 13, 11);
      ctx.fillStyle = '#ffd84d';
      ctx.font = 'bold 8px "Noto Sans TC", monospace';
      ctx.fillText('信', flagX + 4.5, flagTop + 9.5 + wave * 0.25);
    }

    // 依後衛→領隊順序繪製 5 位飛信武將（直接複用 ShinVoxelSprite）
    for (let i = count - 1; i >= 0; i -= 1) {
      const id = squadIds[i];
      const hx = leadX - i * spacing;
      if (hx < -spriteSize || hx > w + spriteSize) continue;
      const sp = sprites.get(id);
      const phase = walkPhase + i * 0.85;
      const bob = isReduced ? 0 : Math.abs(Math.sin(phase)) * 2.8;
      const tilt = isReduced ? 0 : Math.sin(phase) * 0.05;

      // 腳下塵煙與地影
      if (!isReduced) {
        const dustAlpha = 0.16 + (Math.sin(phase * 1.6) * 0.5 + 0.5) * 0.22;
        ctx.fillStyle = `rgba(222, 198, 150, ${dustAlpha.toFixed(2)})`;
        ctx.fillRect(hx - spriteSize * 0.34, baseY - 2, 3, 2);
        ctx.fillRect(hx - spriteSize * 0.48, baseY - 4, 2, 2);
      }
      ctx.fillStyle = 'rgba(4, 8, 12, 0.45)';
      ctx.beginPath();
      ctx.ellipse(hx, baseY, spriteSize * 0.28, spriteSize * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (sp && sp.canvas) {
        ctx.save();
        ctx.translate(hx, baseY - bob);
        ctx.rotate(tilt);
        ctx.drawImage(sp.canvas, -spriteSize * 0.5, -spriteSize * 0.86, spriteSize, spriteSize);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function tick(ts) {
    if (!active || state.gamePhase !== 'title' || document.hidden || prefersReducedMotion()) {
      rafId = null;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const speedPx = clamp(viewW * 0.095, 34, 62);
    scrollX += speedPx * dt;
    walkPhase += dt * 7.8;
    drawFrame(false);
    rafId = requestAnimationFrame(tick);
  }

  function bindObserversOnce() {
    if (roBound) return;
    roBound = true;
    if (DOM.titleMarchStrip && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (!active || state.gamePhase !== 'title') return;
        if (resizeCanvas()) drawFrame(prefersReducedMotion());
      });
      ro.observe(DOM.titleMarchStrip);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        lastTs = 0;
      } else if (active && state.gamePhase === 'title' && !prefersReducedMotion() && rafId === null) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    });
  }

  function syncLocale() {
    if (!DOM.titleMarchTag) return;
    const ids = (squadIds && squadIds.length > 0) ? squadIds : resolveFiveSquadIds();
    const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
    const sep = curLang === 'en' ? ' · ' : '・';
    const names = ids.map((id) => {
      const raw = (allyRosterPresets[id] && allyRosterPresets[id].name) || id;
      if (curLang === 'zh') return raw;
      const loc = typeof getLocCodex === 'function' ? getLocCodex(id) : null;
      if (loc && loc.name && (curLang !== 'en' || !/[\u4e00-\u9fff]/.test(loc.name))) return loc.name;
      return typeof replaceV34Entities === 'function' ? replaceV34Entities(raw, curLang) : raw;
    }).join(sep);
    setTextWithSword(DOM.titleMarchTag, `⚔ ${names}`);
  }

  function start(summary = null) {
    if (!DOM.titleMarchCanvas || state.gamePhase !== 'title') return;
    bindObserversOnce();
    squadIds = resolveFiveSquadIds(summary);
    syncSprites(squadIds);
    syncLocale();
    active = true;
    if (resizeCanvas()) {
      if (scrollX <= 0) scrollX = Math.round(viewW * 0.52);
      const isReduced = prefersReducedMotion();
      drawFrame(isReduced);
      if (isReduced) {
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      } else if (rafId === null && !document.hidden) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  function stop() {
    active = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
    sprites.forEach((sp) => sp.destroy());
    sprites.clear();
  }

  return {
    start,
    stop,
    syncLocale,
    getState: () => ({
      active,
      runningRaf: rafId !== null,
      reducedMotion: prefersReducedMotion(),
      squadIds: [...squadIds],
      spriteCount: sprites.size,
      viewW,
      viewH
    })
  };
})();
window[GAME_CONFIG.namespace].TitleMarchParade = TitleMarchParade;

function destroyTitleHeroSprites() {
  TitleMarchParade.stop();
  if (titleSprites.ally) { titleSprites.ally.destroy(); titleSprites.ally = null; }
  if (titleSprites.enemy) { titleSprites.enemy.destroy(); titleSprites.enemy = null; }
}

function ensureTitleHeroSprites(summary = null) {
  if (!DOM.titleHeroAlly || !DOM.titleHeroEnemy) return;
  const s = summary || (typeof getTitleSaveSummary === 'function' ? getTitleSaveSummary() : null);
  const oukiOn = s ? s.oukiActive : isOukiActiveInParty();
  const allyPreset = oukiOn ? allyRosterPresets.ouki : allyRosterPresets.shin;
  if (!titleSprites.ally || titleSprites.ally.destroyed || titleSprites.ally.characterId !== allyPreset.id) {
    if (titleSprites.ally) titleSprites.ally.destroy();
    titleSprites.ally = new ShinVoxelSprite(DOM.titleHeroAlly, {
      characterId: allyPreset.id,
      preset: allyPreset,
      size: 74,
      autoSize: true,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.4,
      maxBackingPx: 180,
      fpsLimit: 24
    });
  }
  const activeChId = s && s.activeChapterId ? s.activeChapterId : campaignState.activeChapterId;
  const flagshipVis = CampaignEngine.getChapterFlagshipVisual(activeChId);
  const enemyPreset = (typeof getBossVoxelPreset === 'function' && flagshipVis)
    ? getBossVoxelPreset(flagshipVis)
    : enemyRosterPresets.bakukoshin;
  const enemyId = enemyPreset ? enemyPreset.id : 'bakukoshin';
  if (!titleSprites.enemy || titleSprites.enemy.destroyed || titleSprites.enemy.characterId !== enemyId) {
    if (titleSprites.enemy) titleSprites.enemy.destroy();
    titleSprites.enemy = new ShinVoxelSprite(DOM.titleHeroEnemy, {
      characterId: enemyId,
      preset: enemyPreset || enemyRosterPresets.bakukoshin,
      size: 74,
      autoSize: true,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.4,
      maxBackingPx: 180,
      fpsLimit: 24
    });
  }
  if (DOM.titleHeroCaption && s) {
    DOM.titleHeroCaption.textContent = s.heroCaption;
  }
  if (DOM.titleHeroProgress && s) {
    DOM.titleHeroProgress.textContent = s.heroProgressText;
  }
  if (DOM.titleEggPill && s) {
    const hasEgg = Boolean(s.eggSplitText);
    DOM.titleEggPill.classList.toggle('hidden', !hasEgg);
    if (hasEgg) DOM.titleEggPill.textContent = s.eggSplitText;
  }
  TitleMarchParade.start(s);
}

function normalizeMapState(raw) {
  const def = createDefaultMapState();
  if (!raw || typeof raw !== 'object') return def;
  const x = Number.isFinite(Number(raw.x)) ? clamp(Number(raw.x), 24, MAP_CONFIG.width - 24) : def.x;
  const y = Number.isFinite(Number(raw.y)) ? clamp(Number(raw.y), 24, MAP_CONFIG.height - 24) : def.y;
  const facing = raw.facing === -1 ? -1 : 1;
  const validZones = ['camp', 'hills', 'tallgrass', 'boss_gate'];
  const zone = validZones.includes(raw.zone) ? raw.zone : def.zone;
  let trail = [];
  if (Array.isArray(raw.trail)) {
    for (let i = 0; i < raw.trail.length && trail.length < MAP_CONFIG.maxTrailPoints; i += 1) {
      const pt = raw.trail[i];
      if (pt && Number.isFinite(Number(pt.x)) && Number.isFinite(Number(pt.y))) {
        trail.push({
          x: clamp(Number(pt.x), 12, MAP_CONFIG.width - 12),
          y: clamp(Number(pt.y), 12, MAP_CONFIG.height - 12),
          facing: pt.facing === -1 ? -1 : 1
        });
      }
    }
  }
  if (trail.length === 0) {
    trail = createDefaultTrail(x, y, facing);
  } else if (Math.hypot(trail[0].x - x, trail[0].y - y) > MAP_CONFIG.trailSpacingPx * 2) {
    trail.unshift({ x, y, facing });
    if (trail.length > MAP_CONFIG.maxTrailPoints) trail.length = MAP_CONFIG.maxTrailPoints;
  }
  const safeRem = Number.isFinite(Number(raw.safeRemainingMs))
    ? clamp(Number(raw.safeRemainingMs), 0, MAP_CONFIG.safeBufferMs)
    : 0;
  const validChestIds = new Set((MAP_CONFIG.chests || []).map((c) => c.id));
  const ch1Prog = campaignState.chapters.ch1 || { cleared: false, foundItems: [] };
  const ch1Opened = (ch1Prog.foundItems || []).map(mapRelicId).filter((id) => validChestIds.has(id));
  const rawOpened = Array.isArray(raw.openedChests)
    ? raw.openedChests.map(mapRelicId).filter((id) => validChestIds.has(id))
    : [];
  const openedChests = [...new Set([...ch1Opened, ...rawOpened])];
  return {
    x,
    y,
    facing,
    zone,
    trail,
    stepsInDanger: Number.isFinite(Number(raw.stepsInDanger)) ? Math.max(0, Math.floor(Number(raw.stepsInDanger))) : 0,
    safeSteps: Number.isFinite(Number(raw.safeSteps)) ? clamp(Math.floor(Number(raw.safeSteps)), 0, MAP_CONFIG.safeBufferSteps) : 0,
    safeUntilMs: safeRem > 0 ? Date.now() + safeRem : 0,
    bossCleared: Boolean(raw.bossCleared || ch1Prog.cleared),
    randomWins: Number.isFinite(Number(raw.randomWins)) ? Math.max(0, Math.floor(Number(raw.randomWins))) : 0,
    encounterCount: Number.isFinite(Number(raw.encounterCount)) ? Math.max(0, Math.floor(Number(raw.encounterCount))) : 0,
    openedChests
  };
}

function applyMapState(next) {
  Object.assign(mapState, next);
  if (!Array.isArray(mapState.openedChests)) mapState.openedChests = [];
  syncCh1ChestsToMapState();
  mapRuntime.followerPos.clear();
  mapRuntime.moveTarget = null;
  mapRuntime.isMoving = false;
  mapRuntime.idleBlend = 1;
  mapRuntime.stepAccumPx = 0;
  mapRuntime.trailAccumPx = 0;
  mapRuntime.staticLayerDirty = true;
}

function serializeMapState() {
  syncCh1ChestsToMapState();
  const safeRemainingMs = clamp(Math.round(mapState.safeUntilMs - Date.now()), 0, MAP_CONFIG.safeBufferMs);
  return {
    x: Math.round(mapState.x * 10) / 10,
    y: Math.round(mapState.y * 10) / 10,
    facing: mapState.facing === -1 ? -1 : 1,
    zone: mapState.zone,
    trail: mapState.trail.slice(0, MAP_CONFIG.maxTrailPoints).map((pt) => ({
      x: Math.round(pt.x * 10) / 10,
      y: Math.round(pt.y * 10) / 10,
      facing: pt.facing === -1 ? -1 : 1
    })),
    stepsInDanger: mapState.stepsInDanger,
    safeSteps: mapState.safeSteps,
    safeRemainingMs,
    bossCleared: Boolean(mapState.bossCleared),
    randomWins: mapState.randomWins,
    encounterCount: mapState.encounterCount,
    openedChests: Array.isArray(mapState.openedChests) ? mapState.openedChests.slice() : []
  };
}

function grantMapSafeBuffer() {
  mapState.safeUntilMs = Date.now() + MAP_CONFIG.safeBufferMs;
  mapState.safeSteps = MAP_CONFIG.safeBufferSteps;
  mapState.stepsInDanger = 0;
}

let pendingSaveTimer = null;
let pendingSaveArgs = null;

function saveProgress(showToast = true, phaseOverride = null) {
  if (isHardResetting) return;
  if ((state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs' || state.battleContext === 'traveler_spar' || state.battleContext === 'quick_skirmish' || state.battleContext === 'event_replay' || state.battleContext === 'six_generals') && !phaseOverride) return;
  if (pendingSaveTimer !== null) {
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
    pendingSaveArgs = null;
  }
  if (!phaseOverride && state.phase === 'defeat') {
    saveV2Meta();
    return;
  }
  try {
    const savedPhase = phaseOverride || (state.gamePhase === 'map' || state.phase === 'victory' ? 'map' : 'battle');
    const isDefeatCampCleanup = Boolean(savedPhase === 'map' && state.phase === 'defeat');
    const savedAllies = isDefeatCampCleanup
      ? (state.allies || []).map((a) => ({ ...a, hp: a.maxHp, morale: Math.max(a.morale || 76, 80), isGuarding: false }))
      : state.allies;
    const payload = {
      namespace: GAME_CONFIG.namespace,
      savedAt: Date.now(),
      round: isDefeatCampCleanup ? 1 : state.round,
      sp: isDefeatCampCleanup ? state.maxSp : state.sp,
      maxSp: state.maxSp,
      formationId: state.formationId,
      formationChangedThisRound: isDefeatCampCleanup ? false : state.formationChangedThisRound,
      enemyFormationId: isDefeatCampCleanup ? null : (state.enemyFormationId || null),
      enemyFormationHitsOnCounter: isDefeatCampCleanup ? 0 : (state.enemyFormationHitsOnCounter || 0),
      enemyFormationRedeployed: isDefeatCampCleanup ? false : Boolean(state.enemyFormationRedeployed),
      allOutCooldown: isDefeatCampCleanup ? 0 : (state.allOutCooldown || 0),
      lockedTargetId: state.lockedTargetId,
      activeAllyIndex: isDefeatCampCleanup ? 0 : state.activeAllyIndex,
      actedAllyIds: isDefeatCampCleanup ? [] : state.actedAllyIds,
      allies: savedAllies,
      enemies: state.enemies,
      items: state.items,
      logs: state.logs.slice(-GAME_CONFIG.stage.maxLogEntries),
      duelUsedCount: duelState.usedCount,
      // 向後相容之可選地圖探索與 V2/八章延伸欄位（不動既有鍵名）
      gamePhase: savedPhase,
      battleContext: isDefeatCampCleanup ? 'random' : state.battleContext,
      battleUsedEasterEgg: Boolean(state.battleUsedEasterEgg),
      activeNodeId: isDefeatCampCleanup ? null : (state.activeNodeId || null),
      dualWaveIndex: isDefeatCampCleanup ? 0 : (state.dualWaveIndex || 0),
      hasActiveBattle: savedPhase === 'battle' ? state.hasActiveBattle : false,
      currentBattleTitle: state.currentBattleTitle,
      currentBattleTerrain: state.currentBattleTerrain,
      drillWarmupBuff: (state.drillWarmupBuff && state.drillWarmupBuff.active) ? { ...state.drillWarmupBuff } : null,
      mapState: serializeMapState(),
      difficulty: v2Prefs.difficulty,
      progression: v2Progress,
      campaign: serializeCampaignState()
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    saveV2Meta();
    if (showToast && state.gamePhase === 'battle') flashSaveToast();
  } catch (_) {}
}

// 存檔節流（地圖連續移動合併寫入，切背景／離開時立即落盤）
function scheduleSaveProgress(showToast = false, phaseOverride = null, delayMs = 320) {
  if (isHardResetting) return;
  pendingSaveArgs = { showToast, phaseOverride };
  if (pendingSaveTimer !== null) clearTimeout(pendingSaveTimer);
  pendingSaveTimer = setTimeout(() => {
    const args = pendingSaveArgs;
    pendingSaveTimer = null;
    pendingSaveArgs = null;
    if (args) saveProgress(args.showToast, args.phaseOverride);
  }, delayMs);
}

function flushPendingSave() {
  if (isHardResetting) return;
  const isIsolatedFlush = state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs' || state.battleContext === 'traveler_spar' || state.battleContext === 'quick_skirmish' || state.battleContext === 'event_replay' || state.battleContext === 'six_generals';
  if (isIsolatedFlush) {
    if (pendingSaveTimer !== null) {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
      pendingSaveArgs = null;
    }
    saveV2Meta();
    return;
  }
  if (pendingSaveTimer !== null && pendingSaveArgs) {
    const args = pendingSaveArgs;
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
    pendingSaveArgs = null;
    if (state.phase === 'defeat' && !args.phaseOverride) {
      saveV2Meta();
    } else {
      saveProgress(args.showToast, args.phaseOverride || (state.phase === 'victory' ? 'map' : null));
    }
  } else if (state.gamePhase === 'map' || (state.gamePhase === 'battle' && state.phase !== 'defeat')) {
    saveProgress(false, state.phase === 'victory' ? 'map' : null);
  }
}

function clearSaveData() {
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
}

let saveToastTimer = null;
function flashSaveToast() {
  DOM.saveToast.classList.add('show');
  clearTimeout(saveToastTimer);
  saveToastTimer = setTimeout(() => DOM.saveToast.classList.remove('show'), 1500);
}

// 單一標題存檔摘要同源函式：等級、貼紙、標準/彩蛋分標勝場、暗寶總數、Konami 狀態與「繼續進度」完全一致
function getTitleSaveSummary() {
  const saved = readSaveData();
  if (saved && saved.progression && typeof saved.progression === 'object') {
    mergeProgressionFromRaw(v2Progress, saved.progression, true);
  }
  if (saved && (saved.campaign || saved.mapState)) {
    const savedCampSync = normalizeCampaignState(saved.campaign, saved.mapState);
    mergeCampaignState(campaignState, savedCampSync, false);
  }
  syncRecruitedAlliesFromCampaign();

  const rank = getCurrentRank();
  const hasSave = Boolean(saved);
  const hasAliveAllies = Boolean(saved && Array.isArray(saved.allies) && saved.allies.some((a) => a.hp > 0));
  const hasAliveEnemies = Boolean(saved && Array.isArray(saved.enemies) && saved.enemies.some((e) => e.hp > 0));
  const isMapSave = Boolean(saved && saved.gamePhase === 'map');
  const canContinue = Boolean(hasAliveAllies && (isMapSave || hasAliveEnemies));

  const savedCamp = saved ? normalizeCampaignState(saved.campaign, saved.mapState) : serializeCampaignState();
  const savedChapterId = savedCamp.activeChapterId || campaignState.activeChapterId;
  const savedCh = CampaignEngine.getChapter(savedChapterId);
  const activeCh = CampaignEngine.getActiveChapter();
  const konamiActive = Boolean(v2Progress.oukiUnlocked || v2Progress.stickers.includes('secret_code'));
  const oukiActive = isOukiActiveInParty();
  const stickersCount = v2Progress.stickers.length;
  const stickersTotal = V2_CONFIG.stickers.length;
  const clearedChaptersCount = CAMPAIGN_CHAPTERS.filter((c) => CampaignEngine.getProgress(c.id).cleared).length;
  const relics = getRelicBonuses();
  const validChSet = new Set(CAMPAIGN_CHAPTERS.map((c) => c.id));
  const stdStats = normalizeStatBucket(v2Progress.standardStats, validChSet, v2Progress.totalWins, v2Progress.duelWinsTotal);
  const bonusStats = normalizeStatBucket(v2Progress.bonusStats, validChSet, 0, 0);
  const usedEasterEgg = Boolean(v2Progress.usedEasterEgg || bonusStats.wins > 0 || bonusStats.duelWins > 0);

  const pT = getPText();
  const v23T = getV23Text();
  const curLang = MuseCopy.getLang();
  const locRankTitle = getLocRankTitle(rank.lv, rank.title);
  let continueMetaText = pT.noSave || '（尚無存檔）';
  if (canContinue) {
    const aliveAllies = saved.allies.filter((a) => a.hp > 0).length;
    const isNodeCh = CampaignEngine.isNodeChapter(savedCh.id);
    const locSavedCh = getLocChapter(savedCh.id);
    const chTag = `Ch.${savedCh.order}・`;
    const konamiTag = oukiActive ? `・${pT.oukiSquad || '彩蛋王騎'}` : '';
    const sepL = curLang === 'en' ? '(' : '（';
    const sepR = curLang === 'en' ? ')' : '）';
    if (isMapSave) {
      const chProg = savedCh.id === 'ch0'
        ? CampaignEngine.getProgress('ch0')
        : (savedCamp.chapters[savedCh.id] || { cleared: false, clearedNodes: [] });
      const totalNodes = (savedCh.nodes || []).length;
      const bossNote = isNodeCh
        ? (chProg.cleared ? `・${locSavedCh.clearTag}` : `・${chProg.clearedNodes.length}/${totalNodes} ${pT.nodesTag || '節點'}`)
        : (saved.mapState && saved.mapState.bossCleared ? `・${pT.gateCleared || '已克隘口'}` : '');
      continueMetaText = `${sepL}${chTag}${pT.mapTag || '地圖'}・Lv.${rank.lv}・${pT.allyShort || '我'} ${aliveAllies}/${saved.allies.length}${bossNote}${konamiTag}${sepR}`;
    } else {
      const aliveEnemies = saved.enemies.filter((e) => e.hp > 0).length;
      continueMetaText = `${sepL}${chTag}R.${saved.round}・Lv.${rank.lv}・${pT.allyShort || '我'} ${aliveAllies} vs ${pT.enemyShort || '敵'} ${aliveEnemies}${konamiTag}${sepR}`;
    }
  }

  const eqTitle = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
  const eqLocName = eqTitle
    ? ((v23T.titles && v23T.titles[eqTitle.id] && v23T.titles[eqTitle.id].name) || eqTitle.name)
    : '';
  const titlePrefix = eqTitle ? (curLang === 'en' ? `[${eqLocName}] ` : `【${eqLocName}】`) : '';
  const xpTitleInline = (v2Progress.xp > 0 && typeof formatXpProgressInline === 'function')
    ? `・${formatXpProgressInline(curLang)}`
    : '';
  const heroCaption = oukiActive
    ? `${titlePrefix}${pT.oukiSquad || '彩蛋王騎'}・Lv.${rank.lv} ${locRankTitle}${xpTitleInline}`
    : `${titlePrefix}${pT.squadName || '飛信隊'}・Lv.${rank.lv} ${locRankTitle}${xpTitleInline}`;
  const heroProgressText = `${pT.stdWins || '標準勝'} ${stdStats.wins}・${pT.relics || '暗寶'} ${relics.foundCount}/${relics.totalCount}・${pT.stickers || '貼紙'} ${stickersCount}/${stickersTotal}`;
  const eggSplitText = oukiActive
    ? (pT.eggOnFmt || '👑 彩蛋王騎開啟・彩蛋勝 {w}').replace('{w}', String(bonusStats.wins))
    : (bonusStats.wins > 0 || usedEasterEgg)
      ? (pT.eggSplitFmt || '👑 彩蛋分標：彩蛋勝 {w}').replace('{w}', String(bonusStats.wins))
      : '';

  return {
    hasSave,
    canContinue,
    isMapSave,
    savedPhase: canContinue ? (isMapSave ? 'map' : 'battle') : null,
    activeChapterId: activeCh.id,
    savedChapterId: canContinue ? savedCh.id : null,
    recLevel: Math.max(1, Number(activeCh.order) || 1),
    level: rank.lv,
    rankTitle: rank.title,
    xp: v2Progress.xp,
    totalWins: v2Progress.totalWins,
    standardStats: { ...stdStats, chaptersCleared: [...stdStats.chaptersCleared] },
    bonusStats: { ...bonusStats, chaptersCleared: [...bonusStats.chaptersCleared] },
    usedEasterEgg,
    relicFoundCount: relics.foundCount,
    relicTotalCount: relics.totalCount,
    recruitedAllies: [...(v2Progress.recruitedAllies || [])],
    activeSquadIds: getActiveSquadDefs().map((a) => a.id),
    stickersCount,
    stickersTotal,
    konamiActive,
    oukiUnlocked: Boolean(v2Progress.oukiUnlocked),
    oukiActive,
    speedBoots: Boolean(v2Progress.speedBoots),
    clearedChaptersCount,
    totalChapters: CAMPAIGN_CHAPTERS.length,
    equippedTitleId: eqTitle ? eqTitle.id : '',
    equippedTitleName: eqTitle ? eqTitle.name : '',
    unlockedTitlesCount: (v2Progress.titles && Array.isArray(v2Progress.titles.unlocked)) ? v2Progress.titles.unlocked.length : 0,
    continueMetaText,
    heroCaption,
    heroProgressText,
    eggSplitText
  };
}
window[GAME_CONFIG.namespace].getTitleSaveSummary = getTitleSaveSummary;

function refreshTitleSaveState() {
  const summary = getTitleSaveSummary();
  DOM.btnContinue.disabled = !summary.canContinue;
  DOM.btnContinue.classList.toggle('hidden', !summary.canContinue);
  DOM.btnContinue.classList.toggle('is-continue-ready', summary.canContinue);
  DOM.btnContinue.classList.toggle('is-continue-primary', summary.canContinue);
  DOM.btnContinue.classList.toggle('is-primary', summary.canContinue);
  if (DOM.btnStartMap) {
    DOM.btnStartMap.classList.toggle('is-primary', !summary.canContinue);
  }
  DOM.continueMeta.textContent = summary.continueMetaText;
  if (DOM.titleHeroCaption) DOM.titleHeroCaption.textContent = summary.heroCaption;
  if (DOM.titleHeroProgress) DOM.titleHeroProgress.textContent = summary.heroProgressText;
  if (DOM.titleEggPill) {
    const hasEgg = Boolean(summary.eggSplitText);
    DOM.titleEggPill.classList.toggle('hidden', !hasEgg);
    if (hasEgg) DOM.titleEggPill.textContent = summary.eggSplitText;
  }
  applyV2VisualPrefs(summary);
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.syncTitleBadge();
  if (state.gamePhase === 'title') {
    ensureTitleHeroSprites(summary);
  }
}

/* =======================================================================
   六、開局、階段切頁（title / map / battle）、讀取存檔與返回標題
   ======================================================================= */
function ensurePartyInitialized() {
  state.maxSp = getMaxSpLimit();
  state.sp = clamp(state.sp, 0, state.maxSp);
  if (!Array.isArray(state.allies) || state.allies.length === 0) {
    state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
  } else {
    applyProgressionBonusesToRoster(state.allies);
  }
  if (v2Progress.oukiUnlocked) {
    ensureOukiInParty(false);
  }
  if (!state.items || typeof state.items !== 'object') state.items = {};
  GAME_CONFIG.items.forEach((it) => {
    if (typeof state.items[it.id] !== 'number') {
      state.items[it.id] = getItemInitCount(it);
    }
  });
}

function getMapLeaderUnit() {
  ensurePartyInitialized();
  const shin = state.allies.find((a) => a.id === 'shin' && a.hp > 0);
  if (shin) return shin;
  const living = getLiving(state.allies);
  if (living.length === 0) return state.allies[0];
  return [...living].sort((a, b) => b.str - a.str)[0];
}

function getMapPartyOrder() {
  ensurePartyInitialized();
  const leader = getMapLeaderUnit();
  const living = getLiving(state.allies);
  if (!leader) return [];
  return [leader, ...living.filter((u) => u.id !== leader.id)];
}

function initNewMapAdventure(clearOldSave = true) {
  if (clearOldSave) clearSaveData();

  state.sessionId += 1;
  state.round = 1;
  state.maxSp = getMaxSpLimit();
  state.sp = state.maxSp;
  state.formationId = GAME_CONFIG.stage.defaultFormationId;
  state.formationChangedThisRound = false;
  state.allOutCooldown = 0;
  state.awakenCooldown = 0;
  state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
  if (v2Progress.oukiUnlocked) ensureOukiInParty(true);
  state.enemies = cloneRoster(GAME_CONFIG.enemies, 'enemy');
  state.lockedTargetId = state.enemies[0].id;
  state.actedAllyIds = [];
  state.activeAllyIndex = 0;
  state.items = {};
  GAME_CONFIG.items.forEach((it) => {
    state.items[it.id] = getItemInitCount(it);
  });
  state.logs = [];
  state.phase = 'player';
  state.isResolving = false;
  state.openDrawer = null;
  state.battleContext = 'random';
  state.activeNodeId = null;
  state.dualWaveIndex = 0;
  state.hasActiveBattle = false;
  state.currentBattleTitle = GAME_CONFIG.stage.stageName;
  state.currentBattleTerrain = GAME_CONFIG.stage.terrain;
  resetDuelState(true);
  applyMapState(createDefaultMapState());

  const activeCh = CampaignEngine.getActiveChapter();
  const locCh = getLocChapter(activeCh.id);
  const isNodeCh = CampaignEngine.isNodeChapter(activeCh.id);
  if (isNodeCh) {
    const sp = CampaignEngine.getMapSpawn(activeCh.id);
    mapState.x = sp.x;
    mapState.y = sp.y;
    mapState.facing = sp.facing;
    mapState.zone = 'camp';
    mapState.trail = createDefaultTrail(sp.x, sp.y, sp.facing);
  }
  const curLang = MuseCopy.getLang();
  const hintStr = locCh.clueHint || locCh.shortHint || '';
  const mapAnnounce = curLang === 'en'
    ? (isNodeCh
        ? `Marching into [${locCh.title}]! ${hintStr || 'Clear key nodes and search for golden chests!'}`
        : `Arrived at ${locCh.mapTitle} Camp! Find golden chests & storm the NE Pass!`)
    : curLang === 'ja'
      ? (isNodeCh
          ? `【${locCh.title}】へ進軍！${hintStr || '重要拠点を突破し宝箱を探せ！'}`
          : `${locCh.mapTitle}の本営に到着！宝箱を探し東北関所を突破せよ！`)
      : curLang === 'ko'
        ? (isNodeCh
            ? `[${locCh.title}] 진군! ${hintStr || '주요 거점을 돌파하고 금상자를 찾아라!'}`
            : `${locCh.mapTitle} 출발 본영 도착! 금상자를 찾고 동북 관문을 돌파하라!`)
        : (isNodeCh
            ? `進軍【${activeCh.title}】！${(activeCh.puzzleHint && activeCh.puzzleHint.clueHint) || '推進關鍵節點並搜尋實地金箱！'}`
            : '抵達蛇甘平原起點營地！搜尋金寶箱並突破東北隘口！');
  enterMapPhase({
    grantSafe: false,
    saveNow: true,
    announce: mapAnnounce
  });

  if (typeof FCDialogue !== 'undefined') {
    FCDialogue.enqueue(
      locCh.opening,
      { onFinish: () => { if (typeof MapTutorial !== 'undefined') MapTutorial.openIfNeeded(); } }
    );
  } else if (typeof MapTutorial !== 'undefined') {
    MapTutorial.openIfNeeded();
  }
}

/* =======================================================================
   六之二、3 步互動戰鬥教學（選敵 → 攻擊 → 戰報/結束回合，持久化於 tstd_feixin_v1_prefs）
   ======================================================================= */
const BattleTutorial = (() => {
  let step = 0; // 0 = inactive/done, 1 = select enemy, 2 = attack, 3 = check log & finish round
  const PROMPTS_BY_LANG = {
    zh: {
      1: '① 點敵軍列切換鎖定目標',
      2: '② 點「攻擊」或「總攻擊」下令進攻',
      3: '③ 派完剩餘將領或點「總攻擊」結束回合，看戰報結算',
      done: '完成', skip: '跳過'
    },
    ja: {
      1: '① 敵列をタップして攻撃目標をロック',
      2: '② 「攻撃」または「総攻撃」で進撃開始',
      3: '③ 残り武将を動かすか「総攻撃」でターン終了',
      done: '完了', skip: 'スキップ'
    },
    en: {
      1: '① Tap an enemy row to lock target',
      2: '② Tap "Attack" or "All-Out" to strike',
      3: '③ Act with remaining allies or tap "All-Out" to end turn',
      done: 'Done', skip: 'Skip'
    },
    ko: {
      1: '① 적 열을 탭해 공격 대상을 조준하세요',
      2: '② 「공격」 또는 「총공격」으로 진격!',
      3: '③ 남은 장수를 행동하거나 「총공격」으로 턴 종료',
      done: '완료', skip: '건너뛰기'
    }
  };

  function clearFocus() {
    if (DOM.enemyPanel) DOM.enemyPanel.classList.remove('is-tut-focus');
    if (DOM.logPanel) DOM.logPanel.classList.remove('is-tut-focus');
    if (DOM.cmdGrid) {
      DOM.cmdGrid.querySelectorAll('.cmd-btn.is-tut-focus').forEach((el) => el.classList.remove('is-tut-focus'));
    }
  }

  function sync() {
    clearFocus();
    const active = state.gamePhase === 'battle'
      && !v2Prefs.battleTutorialDone
      && step >= 1
      && step <= 3
      && state.phase !== 'victory'
      && state.phase !== 'defeat';
    if (!DOM.battleTutBar) return;
    DOM.battleTutBar.classList.toggle('hidden', !active);
    if (!active) return;

    const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const pack = PROMPTS_BY_LANG[curLang] || PROMPTS_BY_LANG.zh;

    if (DOM.battleTutSteps) {
      DOM.battleTutSteps.querySelectorAll('.tut-pill').forEach((pill) => {
        const n = Number(pill.dataset.tutStep || 0);
        pill.classList.toggle('is-done', n < step);
        pill.classList.toggle('is-now', n === step);
      });
    }
    if (DOM.battleTutPrompt) {
      DOM.battleTutPrompt.textContent = pack[step] || '';
    }
    if (DOM.btnTutSkip) {
      DOM.btnTutSkip.textContent = step === 3 ? pack.done : pack.skip;
    }
    if (step === 1 && DOM.enemyPanel) {
      DOM.enemyPanel.classList.add('is-tut-focus');
    } else if (step === 2 && DOM.cmdGrid) {
      const atkBtn = DOM.cmdGrid.querySelector('.cmd-btn[data-cmd="attack"]');
      const allBtn = DOM.cmdGrid.querySelector('.cmd-btn[data-cmd="allout"]');
      if (atkBtn) atkBtn.classList.add('is-tut-focus');
      if (allBtn) allBtn.classList.add('is-tut-focus');
    } else if (step === 3) {
      if (DOM.logPanel) DOM.logPanel.classList.add('is-tut-focus');
      if (DOM.cmdGrid) {
        const allBtn = DOM.cmdGrid.querySelector('.cmd-btn[data-cmd="allout"]');
        if (allBtn) allBtn.classList.add('is-tut-focus');
      }
    }
  }

  function startIfNeeded() {
    if (v2Prefs.battleTutorialDone) {
      step = 0;
      sync();
      return;
    }
    if (step === 0) step = 1;
    sync();
  }

  function complete(announce = true) {
    if (v2Prefs.battleTutorialDone && step === 0) return;
    step = 0;
    v2Prefs.battleTutorialDone = true;
    saveV2Prefs();
    sync();
    if (announce && state.gamePhase === 'battle') {
      addLog('✅ 新手三步操演完成！善用「一騎討」「戰術」與「AUTO/2×」克敵制勝！', 'sys');
    }
  }

  function onTargetSelected() {
    if (v2Prefs.battleTutorialDone || state.gamePhase !== 'battle') return;
    if (step <= 1) {
      step = 2;
      sync();
    }
  }

  function onAttackExecuted() {
    if (v2Prefs.battleTutorialDone || state.gamePhase !== 'battle') return;
    if (step <= 2) {
      step = 3;
      sync();
    }
  }

  function onRoundCompleted() {
    if (v2Prefs.battleTutorialDone || state.gamePhase !== 'battle') return;
    if (step >= 1) {
      complete(true);
    }
  }

  function onBattleEnded() {
    if (v2Prefs.battleTutorialDone) {
      step = 0;
      sync();
      return;
    }
    if (step >= 2) {
      complete(false);
    } else {
      clearFocus();
      if (DOM.battleTutBar) DOM.battleTutBar.classList.add('hidden');
    }
  }

  function skip() {
    RetroSFX.click();
    complete(false);
  }

  function reset() {
    v2Prefs.battleTutorialDone = false;
    v2Prefs.mapTutorialDone = false;
    v2Prefs.qteTipSeen = false;
    saveV2Prefs();
    step = state.gamePhase === 'battle' ? 1 : 0;
    sync();
    if (state.gamePhase === 'map' && typeof MapTutorial !== 'undefined') {
      MapTutorial.open(true);
    }
  }

  function hide() {
    clearFocus();
    if (DOM.battleTutBar) DOM.battleTutBar.classList.add('hidden');
  }

  if (DOM.btnTutSkip) {
    DOM.btnTutSkip.addEventListener('click', skip);
  }

  return {
    startIfNeeded,
    onTargetSelected,
    onAttackExecuted,
    onRoundCompleted,
    onBattleEnded,
    skip,
    reset,
    hide,
    sync,
    getState: () => ({ step, done: Boolean(v2Prefs.battleTutorialDone) })
  };
})();
window[GAME_CONFIG.namespace].BattleTutorial = BattleTutorial;

// 首次地圖操作導引覆蓋層（清檔後「跳過開場對話」或看完對話即自動顯示，不讓新手裸進戰場）
const MapTutorial = (() => {
  function isOpen() {
    return Boolean(DOM.mapTutOverlay && !DOM.mapTutOverlay.classList.contains('hidden'));
  }

  function open(force = false) {
    if (!DOM.mapTutOverlay) return false;
    if (!force && (v2Prefs.mapTutorialDone || state.gamePhase !== 'map')) return false;
    DOM.mapTutOverlay.classList.remove('hidden');
    return true;
  }

  function openIfNeeded() {
    return open(false);
  }

  function dismiss(markDone = true) {
    if (DOM.mapTutOverlay) DOM.mapTutOverlay.classList.add('hidden');
    if (markDone && !v2Prefs.mapTutorialDone) {
      v2Prefs.mapTutorialDone = true;
      saveV2Prefs();
    }
  }

  function hide() {
    if (DOM.mapTutOverlay) DOM.mapTutOverlay.classList.add('hidden');
  }

  if (DOM.btnMapTutClose) {
    DOM.btnMapTutClose.addEventListener('click', () => {
      RetroSFX.click();
      dismiss(true);
    });
  }
  if (DOM.btnMapTutManual) {
    DOM.btnMapTutManual.addEventListener('click', () => {
      RetroSFX.click();
      dismiss(true);
      if (typeof CampHub !== 'undefined') CampHub.open('manual');
    });
  }

  return {
    open,
    openIfNeeded,
    dismiss,
    hide,
    isOpen,
    getState: () => ({ open: isOpen(), done: Boolean(v2Prefs.mapTutorialDone) })
  };
})();
window[GAME_CONFIG.namespace].MapTutorial = MapTutorial;

const TravelerSparBackup = (() => {
  let backup = null;
  let activeTraveler = null;
  let activeEventReplay = null;

  function snapshot(travRef = null, eventReplayRef = null) {
    if (travRef) activeTraveler = travRef;
    if (eventReplayRef) activeEventReplay = eventReplayRef;
    if (backup) return;
    if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
    if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
    if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
    backup = {
      allies: state.allies.map((u) => ({ ...u })),
      enemies: state.enemies.map((u) => ({ ...u })),
      items: { ...(state.items || {}) },
      sp: state.sp,
      maxSp: state.maxSp,
      formationId: state.formationId,
      battleContext: state.battleContext,
      hasActiveBattle: state.hasActiveBattle,
      round: state.round,
      activeNodeId: state.activeNodeId,
      dualWaveIndex: state.dualWaveIndex,
      currentBattleTitle: state.currentBattleTitle,
      currentBattleTerrain: state.currentBattleTerrain,
      enemyFormationId: state.enemyFormationId,
      drillWarmupBuff: state.drillWarmupBuff ? { ...state.drillWarmupBuff } : null
    };
  }

  function restoreIfNeeded() {
    if (!backup) {
      state.isTravelerSpar = false;
      activeEventReplay = null;
      return;
    }
    const b = backup;
    backup = null;
    activeEventReplay = null;
    state.allies = b.allies;
    state.enemies = b.enemies;
    state.items = b.items;
    state.sp = b.sp;
    state.maxSp = b.maxSp;
    state.formationId = b.formationId;
    state.battleContext = (b.battleContext === 'traveler_spar' || b.battleContext === 'quick_skirmish' || b.battleContext === 'event_replay' || b.battleContext === 'six_generals' || b.battleContext === 'daily' || b.battleContext === 'boss_rush' || b.battleContext === 'squad_vs') ? 'direct' : b.battleContext;
    state.hasActiveBattle = b.hasActiveBattle;
    state.round = b.round;
    state.activeNodeId = b.activeNodeId;
    state.dualWaveIndex = b.dualWaveIndex;
    state.currentBattleTitle = b.currentBattleTitle;
    state.currentBattleTerrain = b.currentBattleTerrain;
    state.enemyFormationId = b.enemyFormationId;
    state.drillWarmupBuff = b.drillWarmupBuff ? { ...b.drillWarmupBuff } : null;
    state.tacticalEvent = null;
    state.isTravelerSpar = false;
  }

  function discard() {
    backup = null;
    activeTraveler = null;
    activeEventReplay = null;
    state.isTravelerSpar = false;
  }

  return {
    snapshot,
    restoreIfNeeded,
    discard,
    getActiveTraveler: () => activeTraveler,
    getActiveEventReplay: () => activeEventReplay
  };
})();
window[GAME_CONFIG.namespace].TravelerSparBackup = TravelerSparBackup;

function consumeDrillWarmupBuffIfActive() {
  const buff = state.drillWarmupBuff;
  if (!buff || !buff.active) return null;
  state.drillWarmupBuff = null;
  const moraleBonus = Number(buff.moraleBonus) || 0;
  const bondBonus = Number(buff.bondBonus) || 0;
  if (moraleBonus > 0) {
    getLiving(state.allies).forEach((u) => adjustMorale(u, moraleBonus));
  }
  if (buff.spFull) {
    state.sp = state.maxSp;
  }
  return {
    label: buff.label || '演武熱身',
    moraleBonus,
    bondBonus,
    spFull: Boolean(buff.spFull)
  };
}

function enterMapPhase(options = {}) {
  const { grantSafe = false, saveNow = true, announce = '' } = options;
  state.sessionId += 1;
  state.gamePhase = 'map';
  state.screen = 'map';
  state.isResolving = false;
  resetDuelState(false);
  closeDrawer(false);
  BattleTutorial.hide();
  if (typeof BattleCutin !== 'undefined') BattleCutin.hide();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.clear();
  if (typeof ActiveTimingQTE !== 'undefined') ActiveTimingQTE.cancel();
  if (typeof BattleClashStage !== 'undefined') BattleClashStage.stop();
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
  if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
  if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
  TravelerSparBackup.restoreIfNeeded();
  if (typeof WeatherAndEvents !== 'undefined') WeatherAndEvents.setWeather('clear', false);
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.reset();
  state.dailyTrialDateKey = null;
  state.dailyTrialModId = null;
  state.dailyTrialTier = 'standard';
  state.squadChallengeCode = null;
  state.rationsBlockedRound = 0;
  state.autoRationUsedRound = 0;
  state.battleEventTriggered = false;
  destroyShinRowSprite();
  destroyTitleHeroSprites();
  RetroSFX.setBgmMode(resolveMapBgmMode());

  if (grantSafe) grantMapSafeBuffer();
  ensurePartyInitialized();

  DOM.resultOverlay.classList.add('hidden');
  DOM.titleScreen.classList.add('hidden');
  DOM.battleScreen.classList.add('hidden');
  DOM.mapScreen.classList.remove('hidden');

  if (typeof MapExplorer !== 'undefined') {
    MapExplorer.activate(announce);
  }
  syncSfxButtonUi();
  if (saveNow) saveProgress(false);
}

function resolveMapBgmMode() {
  const ch = (typeof CampaignEngine !== 'undefined' && CampaignEngine.getActiveChapter) ? CampaignEngine.getActiveChapter() : null;
  const order = ch ? (Number(ch.order) || 1) : 1;
  return order >= 4 ? 'map_march' : 'map';
}

function resolveBattleBgmMode() {
  const enemies = Array.isArray(state.enemies) ? state.enemies : [];
  const hasRiboku = enemies.some((e) => e && e.hp > 0 && (
    e.bossKey === 'ch8_riboku' ||
    /riboku|李牧/i.test(`${e.id || ''} ${e.bossKey || ''} ${e.name || ''}`)
  ));
  if (hasRiboku) return 'boss_riboku';
  const hasHouken = enemies.some((e) => e && e.hp > 0 && (
    e.bossKey === 'ch7_houken' ||
    /houken|龐煖/i.test(`${e.id || ''} ${e.bossKey || ''} ${e.name || ''}`)
  ));
  if (hasHouken) return 'boss_houken';

  if (state.battleContext === 'daily' || state.battleContext === 'elite' || state.battleContext === 'ch8_node') {
    return 'boss_epic';
  }
  if (state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
    const rs = BossRushEngine.getRunState();
    if (rs && rs.wave >= 4) return 'boss_epic';
  }
  if (state.battleContext === 'chapter_node' && typeof campaignState !== 'undefined') {
    const chId = campaignState.activeChapterId || 'ch1';
    const isLateCh = ['ch4', 'ch5', 'ch6', 'ch7', 'ch8'].includes(chId);
    const hasBoss = enemies.some((e) => e && (e.isBossUnit || e.isGeneral));
    if (isLateCh && hasBoss) return 'boss_epic';
  }
  return 'battle';
}

function syncBattleBgmWithRage() {
  const mode = resolveBattleBgmMode();
  const hasRageBoss = Array.isArray(state.enemies) && state.enemies.some((e) => e && e.hp > 0 && e.bossPhase2Triggered);
  RetroSFX.setBgmMode(mode);
  RetroSFX.setRageIntensity(hasRageBoss);
}

// v54：🔥「本能火種（戰機點火）」系統 — 第 2 回合起每 2 回合或 BOSS 50% 二階狂怒出現 1 回合戰場火種，手操點火觸發大回報
const InstinctSparkSystem = (() => {
  const ORDER = ['strike', 'tactic', 'fortify'];
  let lastSparkType = '';

  const FALLBACK_COPY = {
    zh: {
      badgePrefix: '本能火種',
      ignitedLabel: '🔥 本能點火已燃！',
      types: {
        strike: { title: '斬將破綻', hint: '前排單攻／鶴翼・白馬陣點火', shout: '本能點火・斬將破陣！', fx: '🔥 本能點火！' },
        tactic: { title: '奇策焚陣', hint: '火攻／水計／解策計點火', shout: '知略點火・焚陣破敵！', fx: '🌪 知略點火！' },
        fortify: { title: '鐵壁逆撲', hint: '🛡固守／魚鱗陣接招點火', shout: '鐵壁逆撲・反震破盾！', fx: '🛡 逆勢點火！' }
      }
    },
    ja: {
      badgePrefix: '本能の火種',
      ignitedLabel: '🔥 火種点火完了！',
      types: {
        strike: { title: '斬将の隙', hint: '前衛単攻・鶴翼/白馬陣で点火', shout: '本能点火・一閃破陣！', fx: '🔥 本能点火！' },
        tactic: { title: '奇策焚陣', hint: '火攻・水計・解策計で点火', shout: '知略点火・連環焚陣！', fx: '🌪 知略点火！' },
        fortify: { title: '鉄壁逆襲', hint: '🛡固守・魚鱗陣被弾で点火', shout: '鉄壁逆襲・反震破盾！', fx: '🛡 逆勢点火！' }
      }
    },
    en: {
      badgePrefix: 'Instinct Spark',
      ignitedLabel: '🔥 Spark Ignited!',
      types: {
        strike: { title: 'Strike Opening', hint: 'Front Attack / Crane or Horse', shout: 'Instinct Ignited! Charge!', fx: '🔥 SPARK STRIKE!' },
        tactic: { title: 'Tactic Surge', hint: 'Cast Fire / Water / Dispel', shout: 'Tactic Spark! Scorch All!', fx: '🌪 TACTIC SPARK!' },
        fortify: { title: 'Iron Counter', hint: 'Guard or Fish Scale Defense', shout: 'Iron Counter! Break Shield!', fx: '🛡 IRON COUNTER!' }
      }
    },
    ko: {
      badgePrefix: '본능의 불씨',
      ignitedLabel: '🔥 불씨 점화 완료!',
      types: {
        strike: { title: '참장 빈틈', hint: '전열 단공 / 학익·백마진 점화', shout: '본능 점화・파진 일섬!', fx: '🔥 본능 점화!' },
        tactic: { title: '기책 분진', hint: '화공 / 수계 / 해책계 점화', shout: '지략 점화・전열 분쇄!', fx: '🌪 지략 점화!' },
        fortify: { title: '철벽 역습', hint: '🛡고수 / 어린진 방어로 점화', shout: '철벽 역습・반진 파방!', fx: '🛡 역세 점화!' }
      }
    }
  };

  function getCopy(langOverride) {
    const lang = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(langOverride) : (v2Prefs.lang || 'zh');
    const loc = (typeof MuseCopy !== 'undefined' && MuseCopy.get && MuseCopy.get('instinctSparkUi', lang)) || null;
    const base = FALLBACK_COPY[lang] || FALLBACK_COPY.zh;
    return loc ? { ...base, ...loc, types: { ...base.types, ...(loc.types || {}) } } : base;
  }

  function getConfig() {
    return (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.instinctSparks) || {
      startRound: 2,
      intervalRounds: 2,
      types: {
        strike: { id: 'strike', icon: '🔥', dmgMult: 1.35, extraBreak: 1, followUpMult: 0.55, teamMoraleBonus: 6, formations: ['crane_wing', 'white_horse'] },
        tactic: { id: 'tactic', icon: '🌪', tacticDmgMult: 1.30, spRefundRatio: 0.40, splashRatio: 0.35, enemyMoraleDrop: 10, tacticIds: ['fire_attack', 'water_flood', 'dispel'] },
        fortify: { id: 'fortify', icon: '🛡', dmgCutRatio: 0.25, bondGain: 28, counterBreak: 1, formations: ['fish_scale'] }
      }
    };
  }

  function reset() {
    state.instinctSpark = null;
    state.battleSparkIgnites = 0;
    state.sparkFortifyRound = 0;
    lastSparkType = '';
    syncUi();
  }

  function getActive() {
    const sp = state.instinctSpark;
    if (!sp || sp.ignited) return null;
    const expRound = Number(sp.expiresRound || sp.spawnedRound || 0);
    if (state.round > expRound) return null;
    return sp;
  }

  function pickTypeForBattle(round, preferType = null) {
    const cfg = getConfig();
    if (preferType && cfg.types[preferType]) return preferType;
    if (state.tacticalEvent && state.tacticalEvent.id === 'hangu_siege_tower') {
      return round % 4 === 2 ? 'tactic' : 'strike';
    }
    if (state.tacticalEvent && state.tacticalEvent.id === 'houken_night_raid') {
      return round % 4 === 3 ? 'fortify' : 'strike';
    }
    if (state.tacticalEvent && state.tacticalEvent.id === 'riboku_bagua_array') {
      return round % 4 === 3 ? 'strike' : 'tactic';
    }
    if (state.tacticalEvent && state.tacticalEvent.id === 'shukai_awakening') {
      return ORDER[(Math.floor(round / 2) + 2) % ORDER.length];
    }
    const candidates = ORDER.filter((k) => k !== lastSparkType);
    const idx = Math.max(0, (Math.floor(round / 2) + (state.sessionId || 0)) % candidates.length);
    return candidates[idx] || 'strike';
  }

  function spawn(type, reason = 'round', opts = {}) {
    const cfg = getConfig();
    const resolved = cfg.types[type] ? type : 'strike';
    const expiresRound = Number.isFinite(opts.expiresRound) ? opts.expiresRound : state.round;
    lastSparkType = resolved;
    state.instinctSpark = {
      type: resolved,
      spawnedRound: state.round,
      expiresRound,
      ignited: false,
      reason
    };
    const tCfg = cfg.types[resolved];
    const cp = getCopy('zh');
    const tCopy = (cp.types && cp.types[resolved]) || { title: resolved, hint: '' };
    const reasonTag = reason === 'boss_p2' ? '（敵將二階狂怒露破綻！）' : '';
    addLog(`${tCfg.icon}【本能火種・${tCopy.title}】戰機浮現${reasonTag}！手操【${tCopy.hint}】即可點火破局（本回合有效）！`, 'crit');
    syncUi();
    return state.instinctSpark;
  }

  function onRoundStart(round) {
    const cfg = getConfig();
    const cur = state.instinctSpark;
    if (cur && (cur.ignited || round > Number(cur.expiresRound || cur.spawnedRound || 0))) {
      state.instinctSpark = null;
    }
    if (!state.instinctSpark && round >= cfg.startRound && (round - cfg.startRound) % cfg.intervalRounds === 0) {
      spawn(pickTypeForBattle(round), 'round', { expiresRound: round });
      return;
    }
    syncUi();
  }

  function spawnOnBossPhase2(bossUnit) {
    const remainingAllies = state.allies.filter((u) => u && u.hp > 0 && !state.actedAllyIds.includes(u.id));
    const hasActableAllyLeft = state.phase === 'player' && remainingAllies.length > 1;
    const expiresRound = hasActableAllyLeft ? state.round : state.round + 1;
    const nextType = hasActableAllyLeft ? 'strike' : 'fortify';
    return spawn(nextType, 'boss_p2', { expiresRound, bossName: bossUnit ? bossUnit.name : '' });
  }

  function tryIgnite(expectedType, ctx = {}) {
    if (v2Prefs.autoBattle && !ctx.allowAuto) return { ignited: false };
    const active = getActive();
    if (!active || active.type !== expectedType) return { ignited: false };
    const cfg = getConfig().types[expectedType];
    if (!cfg) return { ignited: false };

    active.ignited = true;
    active.ignitedRound = state.round;
    state.battleSparkIgnites = (state.battleSparkIgnites || 0) + 1;

    const lang = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const cp = getCopy(lang);
    const tCopy = (cp.types && cp.types[expectedType]) || { title: expectedType, shout: '本能點火！', fx: '🔥 本能點火！' };
    const actor = ctx.actor || getActiveAlly() || state.allies[0];

    if (typeof RetroSFX !== 'undefined') {
      if (typeof RetroSFX.shieldBreakHorn === 'function') RetroSFX.shieldBreakHorn();
      else RetroSFX.crit();
    }
    triggerScreenShake();
    triggerHaptic([24, 18, 36]);
    triggerCenterFx(tCopy.fx, expectedType === 'fortify' ? 'form' : (expectedType === 'tactic' ? 'tactic' : 'fire'));
    if (typeof BattleCutin !== 'undefined') {
      const locActorCut = actor
        ? (lang === 'zh' ? actor.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(actor.name, lang) : actor.name))
        : (lang === 'en' ? 'Hi Shin Unit' : lang === 'ko' ? '비신대' : '飛信隊');
      BattleCutin.show({
        charId: (ctx.strat && ctx.strat.id) || (actor && actor.id) || 'shin',
        shout: tCopy.shout,
        sub: `${cfg.icon} ${cp.badgePrefix} · ${tCopy.title} (${locActorCut})`,
        theme: expectedType === 'tactic' ? 'tactic' : 'fire',
        force: true
      });
    }
    if (typeof BattleMvpAndTitles !== 'undefined') {
      const locActorHl = actor
        ? (lang === 'zh' ? actor.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(actor.name, lang) : actor.name))
        : (lang === 'en' ? 'Hi Shin Unit' : lang === 'ko' ? '비신대' : '飛信隊');
      const hlTxt = lang === 'en'
        ? `${locActorHl} ignited [${tCopy.title}]`
        : lang === 'ja'
          ? `${locActorHl}が【${tCopy.title}】を点火`
          : lang === 'ko'
            ? `${locActorHl} 【${tCopy.title}】 점화`
            : `${actor ? actor.name : '飛信隊'} 點燃【${tCopy.title}】`;
      BattleMvpAndTitles.recordHighlight(cfg.icon, hlTxt);
    }
    syncUi();
    return { ignited: true, cfg, copy: tCopy };
  }

  function applyFortifyEffect(actor, shockTarget, cfg) {
    const fCfg = cfg || getConfig().types.fortify;
    state.sparkFortifyRound = state.round;
    if (typeof BondComboSystem !== 'undefined') {
      BondComboSystem.addGauge(fCfg.bondGain || 28);
    }
    let shockNote = '';
    const target = (shockTarget && shockTarget.hp > 0) ? shockTarget : (ensureValidLockedTarget() || getLiving(state.enemies)[0]);
    if (target && target.hp > 0) {
      const shockRaw = Math.max(24, Math.round(((actor && actor.str) || 75) * 0.45));
      const shockRes = applyDamageToEnemy(target, shockRaw, { breakTicks: fCfg.counterBreak || 1, isCrit: true });
      if (typeof BattleMvpAndTitles !== 'undefined' && actor) {
        BattleMvpAndTitles.recordDamage(actor, shockRes.damage, { shieldBroken: shockRes.shieldBrokenNow, killed: target.hp === 0 });
      }
      const cLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
      const cTag = cLang === 'en' ? '🛡Counter' : cLang === 'ko' ? '🛡반격' : '🛡逆撲';
      spawnFloatingText(target.id, `${cTag} -${shockRes.damage}`, 'crit');
      updateUnitRowDom(target);
      shockNote = `，反震 ${target.name} -${shockRes.damage}（破盾+${fCfg.counterBreak || 1}）`;
    }
    addLog(
      `🛡【本能點火・鐵壁逆撲】${actor ? actor.name : '我軍'} 抓準戰機！本回合全軍受擊 -${Math.round((fCfg.dmgCutRatio || 0.25) * 100)}%、軍氣 +${fCfg.bondGain || 28}%${shockNote}！`,
      'crit'
    );
    if (target && target.hp === 0) {
      handleBossFallCollapse(target);
      ensureValidLockedTarget();
    }
    updateHeaderAndHints();
  }

  function syncUi() {
    if (!DOM.instinctSparkPill) return;
    const sp = state.instinctSpark;
    const expRound = sp ? Number(sp.expiresRound || sp.spawnedRound || 0) : 0;
    const showIgnited = Boolean(sp && sp.ignited && sp.ignitedRound === state.round);
    const showActive = Boolean(sp && !sp.ignited && state.round <= expRound);
    if (!showActive && !showIgnited) {
      DOM.instinctSparkPill.className = 'instinct-spark-pill hidden';
      DOM.instinctSparkPill.textContent = '';
      DOM.instinctSparkPill.title = '';
      return;
    }
    const lang = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const cp = getCopy(lang);
    const tCfg = getConfig().types[sp.type] || getConfig().types.strike;
    const tCopy = (cp.types && cp.types[sp.type]) || { title: sp.type, hint: '' };
    if (showIgnited) {
      DOM.instinctSparkPill.className = 'instinct-spark-pill is-ignited';
      DOM.instinctSparkPill.textContent = cp.ignitedLabel;
      DOM.instinctSparkPill.title = `${tCfg.icon} ${tCopy.title}`;
      return;
    }
    DOM.instinctSparkPill.className = `instinct-spark-pill is-${sp.type}`;
    DOM.instinctSparkPill.textContent = `${tCfg.icon} ${tCopy.title}｜${tCopy.hint}`;
    DOM.instinctSparkPill.title = `${cp.badgePrefix}: ${tCopy.title} — ${tCopy.hint}`;
  }

  function getTriggerCount() {
    return Math.max(0, Math.floor(Number(state.battleSparkIgnites) || 0));
  }

  return {
    reset,
    getActive,
    pickTypeForBattle,
    spawn,
    onRoundStart,
    spawnOnBossPhase2,
    tryIgnite,
    applyFortifyEffect,
    syncUi,
    getTriggerCount,
    getCopy
  };
})();
window[GAME_CONFIG.namespace].InstinctSparkSystem = InstinctSparkSystem;

// v54→v58：🏰 Ch.4 / Ch.5 / Ch.6 / Ch.7 / Ch.8 五大名戰役事件關系統
const TacticalEventSystem = (() => {
  const FALLBACK_EVENT_UI = {
    zh: {
      badge: '戰役事件關',
      turnsLeftFmt: '剩 {n} 回合',
      banRationsTag: '禁軍糧',
      awkTagFmt: '覺醒 +{pct}%',
      events: {
        hangu_siege_tower: {
          pill: '🔥 焚毀井闌（火×1.8）',
          ruleLog: '🔥【函谷事件關】限 5 回合焚毀【魏攻城井闌】即勝！火攻、破城火油與本能點火造成 1.8× 焚燒傷！',
          timeoutTitle: '🔥 焚塔超時・暫退重整',
          timeoutDesc: '未能在 5 回合內焚毀魏軍攻城井闌，飛信隊先撤回城牆重整（可多備破城火油或善用火攻＋本能點火再戰）！'
        },
        ye_supply_raid: {
          pill: '🥷 斬殺後排輜重隊長',
          ruleLog: '🥷【鄴城事件關】限 4 回合內斬殺後排【趙輜重隊長】即刻奪糧獲勝（開場已自動瞄準，可隨時點敵切換）！善用楚水穿後、火計與本能點火！',
          timeoutTitle: '🥷 輜重逃脫・夜襲未成',
          timeoutDesc: '超過 4 回合，趙軍輜重隊長已率糧車脫逃！返回密林重整陣勢後隨時可再度夜襲！'
        },
        shukai_awakening: {
          pill: '🩸 朱海全殲',
          ruleLog: '🩸【朱海事件關】全場禁用【軍糧】、限 6 回合全殲敵軍！背水覺醒每回合普攻累積 +8% 且士氣不低於 75！',
          timeoutTitle: '🩸 背水超時・暫退重整',
          timeoutDesc: '超過 6 回合仍未全殲趙右翼精銳，飛信隊暫退休整（善用固守／激勵與本能點火配合覺醒增傷破局）！'
        },
        houken_night_raid: {
          pill: '⚡ 擊退龐煖夜襲（點火破霸×1.5）',
          ruleLog: '⚡【武神夜襲事件關】限 5 回合擊退【龐煖夜襲分身】（3 層霸體護盾）即勝！開場自帶【斬將破綻】火種，手操點火享 1.5× 破霸傷＋額外破盾 +2！',
          timeoutTitle: '⚡ 夜襲超時・撤出峽營',
          timeoutDesc: '超過 5 回合仍未逼退龐煖夜襲分身，飛信隊先撤回東進營地重整（善用開場本能點火與前排連攜破盾再戰）！'
        },
        riboku_bagua_array: {
          pill: '🌀 破八卦陣眼（策計×1.65）',
          ruleLog: '🌀【李牧八卦陣事件關】限 5 回合斬破後排【八卦陣眼策師】即勝（開場贈 SP+20 與奇策火種）！以火攻／水計／策計點火轟擊陣眼享 1.65× 破陣傷！',
          timeoutTitle: '🌀 八卦合圍・撤出雷原',
          timeoutDesc: '超過 5 回合仍未擊破後排八卦陣眼，飛信隊暫退五丈原外圍重整（善用開場奇策火種與火攻／水計集火陣眼破陣）！'
        }
      }
    },
    ja: {
      badge: '戦役イベント戦',
      turnsLeftFmt: '残 {n}T',
      banRationsTag: '兵糧禁止',
      awkTagFmt: '覚醒 +{pct}%',
      events: {
        hangu_siege_tower: {
          pill: '🔥 井闌を焼却（火×1.8）',
          ruleLog: '🔥【函谷イベント戦】5ターン以内に【魏攻城井闌】を焼却せよ！火攻・火油・本能点火は 1.8× 炎上ダメージ！',
          timeoutTitle: '🔥 焼却失敗・一時撤退',
          timeoutDesc: '5ターン以内に攻城井闌を破壊できず撤退しました。火攻・破城火油と本能点火を合わせて再挑戦しよう！'
        },
        ye_supply_raid: {
          pill: '🥷 後衛輜重隊長を討て',
          ruleLog: '🥷【鄴城イベント戦】4ターン以内に後衛の【趙輜重隊長】を斬首すれば即時勝利（開戦時自動照準・自由に切替可）！楚水や火計・本能点火を活用せよ！',
          timeoutTitle: '🥷 輜重逃亡・夜襲失敗',
          timeoutDesc: '4ターンを超過し輜重隊長が逃亡しました。陣容を整えて再度夜襲を仕掛けよう！'
        },
        shukai_awakening: {
          pill: '🩸 朱海全滅',
          ruleLog: '🩸【朱海イベント戦】兵糧禁止・6ターン以内に全滅せよ！背水覚醒で毎ターン攻撃 +8%・士気下限 75！',
          timeoutTitle: '🩸 背水制限超過・撤退',
          timeoutDesc: '6ターン以内に趙右翼を殲滅できず撤退しました。激励・固守と覚醒火力を合わせて再挑戦しよう！'
        },
        houken_night_raid: {
          pill: '⚡ 龐煖夜襲を撃退（点火×1.5）',
          ruleLog: '⚡【武神夜襲イベント戦】5ターン以内に【龐煖夜襲分身】（3層覇体盾）を撃退せよ！開戦即「斬将破綻」火種発生、点火で 1.5×＆追加破盾 +2！',
          timeoutTitle: '⚡ 夜襲超過・一時撤退',
          timeoutDesc: '5ターン以内に龐煖夜襲分身を撃退できず撤退しました。開戦時の本能点火で3層盾を一気に砕こう！'
        },
        riboku_bagua_array: {
          pill: '🌀 八卦陣眼を砕け（計略×1.65）',
          ruleLog: '🌀【李牧八卦陣イベント戦】5ターン以内に後衛の【八卦陣眼軍師】を討て（開戦SP+20＆奇策火種）！火攻・水計で陣眼へ 1.65× 破陣ダメージ！',
          timeoutTitle: '🌀 八卦包囲・一時撤退',
          timeoutDesc: '5ターン以内に後衛の八卦陣眼を撃破できず撤退しました。開戦の奇策点火と火攻・水計で陣眼を貫こう！'
        }
      }
    },
    en: {
      badge: 'Campaign Event',
      turnsLeftFmt: '{n}T Left',
      banRationsTag: 'No Rations',
      awkTagFmt: 'Awaken +{pct}%',
      events: {
        hangu_siege_tower: {
          pill: '🔥 Burn Siege Tower (Fire ×1.8)',
          ruleLog: '🔥 [Hangu Event] Destroy the Siege Tower within 5 rounds! Fire Attack, Siege Oil & Instinct Sparks deal 1.8× burn DMG!',
          timeoutTitle: '🔥 Siege Tower Held — Retreat',
          timeoutDesc: 'The Siege Tower survived 5 rounds. Regroup at camp and combine Fire Attack, Siege Oil, and Instinct Sparks!'
        },
        ye_supply_raid: {
          pill: '🥷 Slay Backline Supply Capt.',
          ruleLog: '🥷 [Ye Night Raid] Slay the backline Supply Captain within 4 rounds for instant victory (auto-aimed; click any foe to switch)! Use Sosui pierce, Fire & Sparks!',
          timeoutTitle: '🥷 Convoy Escaped — Retreat',
          timeoutDesc: 'After 4 rounds the Supply Captain escaped with the convoy. Regroup and strike the backline faster!'
        },
        shukai_awakening: {
          pill: '🩸 Wipe All Foes',
          ruleLog: '🩸 [Shukai Awakening] Rations banned! Wipe all foes in 6 rounds. Awakening stacks +8% ATK/round & morale floor 75!',
          timeoutTitle: '🩸 Starvation Limit — Retreat',
          timeoutDesc: 'Unable to wipe the Zhao flank within 6 rounds. Combine Guard, Rally, and Awakening stacks to break through!'
        },
        houken_night_raid: {
          pill: '⚡ Repel Houken Raid (Spark ×1.5)',
          ruleLog: '⚡ [Bushin Night Raid] Repel Houken Raider (3-layer Bushin Shield) in 5 rounds! Starts with Strike Spark: igniting deals 1.5× DMG & +2 extra Shield Break!',
          timeoutTitle: '⚡ Night Raid Overrun — Retreat',
          timeoutDesc: 'Failed to repel Houken Raider within 5 rounds. Regroup and ignite the opening Strike Spark to shatter his 3-layer shield!'
        },
        riboku_bagua_array: {
          pill: '🌀 Break Bagua Core (Tactic ×1.65)',
          ruleLog: '🌀 [Riboku Bagua Array] Defeat the backline Bagua Core Tactician in 5 rounds (+20 SP & Tactic Spark on R1)! Tactics deal 1.65× DMG to the Core!',
          timeoutTitle: '🌀 Bagua Encirclement — Retreat',
          timeoutDesc: 'Failed to shatter the Bagua Core within 5 rounds. Regroup and blast the backline Core with Tactics and the opening Tactic Spark!'
        }
      }
    },
    ko: {
      badge: '전역 이벤트전',
      turnsLeftFmt: '{n}턴 남음',
      banRationsTag: '군량 금지',
      awkTagFmt: '각성 +{pct}%',
      events: {
        hangu_siege_tower: {
          pill: '🔥 정란 소각 (화×1.8)',
          ruleLog: '🔥 [함곡 이벤트전] 5턴 내 위 공성 정란을 불태우면 즉시 승리! 화공·화유·본능 점화는 1.8× 화염 피해!',
          timeoutTitle: '🔥 소각 시간 초과・철수',
          timeoutDesc: '5턴 내 공성 정란을 파괴하지 못해 철수했습니다. 화공·파성 화유와 본능 점화를 조합해 재도전하세요!'
        },
        ye_supply_raid: {
          pill: '🥷 후열 치중대장 참수',
          ruleLog: '🥷 [업성 이벤트전] 4턴 내 후열 치중대장을 처치하면 즉시 승리(개전 자동 조준 · 다른 적 클릭으로 전환 가능)! 초수 후열 관통·화계·본능 점화를 활용하세요!',
          timeoutTitle: '🥷 보급대 도주・야습 실패',
          timeoutDesc: '4턴이 지나 치중대장이 도주했습니다. 진형을 정비하고 후열을 집중 타격해 재도전하세요!'
        },
        shukai_awakening: {
          pill: '🩸 주해 전원 섬멸',
          ruleLog: '🩸 [주해 이벤트전] 군량 사용 금지! 6턴 내 적 전멸 시 승리. 매 턴 각성 공격 +8% 및 사기 하한 75 유지!',
          timeoutTitle: '🩸 배수 제한 초과・철수',
          timeoutDesc: '6턴 내 조 우익을 전멸시키지 못해 철수했습니다. 고수·격려와 각성 화력을 조합해 재도전하세요!'
        },
        houken_night_raid: {
          pill: '⚡ 방난 야습 격퇴 (점화×1.5)',
          ruleLog: '⚡ [무신 야습 이벤트전] 5턴 내 전열 방난 야습 분신(3층 패체 방패)을 격퇴하면 승리! 개전 시 참장 파탄 화종 발동, 점화 시 1.5× 피해 및 추가 파방 +2!',
          timeoutTitle: '⚡ 야습 시간 초과・철수',
          timeoutDesc: '5턴 내 방난 야습 분신을 격퇴하지 못해 철수했습니다. 개전 본능 점화로 3층 방패를 빠르게 깨뜨려 보세요!'
        },
        riboku_bagua_array: {
          pill: '🌀 팔괘 진안 격파 (책략×1.65)',
          ruleLog: '🌀 [이목 팔괘진 이벤트전] 5턴 내 후열 팔괘 진안 책사를 격파하면 승리(개전 SP+20 & 기책 화종)! 화공·수계 책략이 진안에 1.65× 피해!',
          timeoutTitle: '🌀 팔괘 포위・철수',
          timeoutDesc: '5턴 내 팔괘 진안을 깨뜨리지 못해 철수했습니다. 개전 기책 점화와 화공·수계로 후열 진안을 집중 타격하세요!'
        }
      }
    }
  };

  function getEvent() {
    return state.tacticalEvent || null;
  }

  function getUi(langOverride) {
    const lang = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(langOverride) : (v2Prefs.lang || 'zh');
    const loc = (typeof MuseCopy !== 'undefined' && MuseCopy.get && MuseCopy.get('tacticalEventUi', lang)) || null;
    const base = FALLBACK_EVENT_UI[lang] || FALLBACK_EVENT_UI.zh;
    return loc ? { ...base, ...loc, events: { ...base.events, ...(loc.events || {}) } } : base;
  }

  function getLocEvent(eventId, langOverride) {
    const ui = getUi(langOverride);
    return (ui.events && ui.events[eventId]) || null;
  }

  function getRemainingRounds() {
    const ev = getEvent();
    if (!ev || !ev.turnLimit) return 0;
    return Math.max(0, ev.turnLimit - state.round + 1);
  }

  function isRationsBanned() {
    return Boolean(state.tacticalEvent && state.tacticalEvent.banRations);
  }

  function getAwakeningBonus() {
    const ev = getEvent();
    if (!ev || !ev.awakeningPerRound || state.round <= 1) return 0;
    return Math.min(6, state.round - 1) * ev.awakeningPerRound;
  }

  function syncUi() {
    if (!DOM.tacticalEventPill) return;
    const ev = getEvent();
    if (!ev) {
      DOM.tacticalEventPill.className = 'tactical-event-pill hidden';
      DOM.tacticalEventPill.textContent = '';
      DOM.tacticalEventPill.title = '';
      return;
    }
    const lang = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const ui = getUi(lang);
    const evCopy = getLocEvent(ev.id, lang);
    const left = getRemainingRounds();
    const parts = [evCopy ? evCopy.pill : ui.badge];
    if (ev.turnLimit > 0) parts.push((ui.turnsLeftFmt || '{n}T').replace('{n}', String(left)));
    if (ev.banRations) parts.push(ui.banRationsTag || 'No Rations');
    const awk = getAwakeningBonus();
    if (awk > 0) parts.push((ui.awkTagFmt || '+{pct}%').replace('{pct}', String(Math.round(awk * 100))));
    DOM.tacticalEventPill.className = `tactical-event-pill${left <= 1 ? ' is-urgent' : ''}`;
    DOM.tacticalEventPill.textContent = parts.join(' ｜ ');
    DOM.tacticalEventPill.title = evCopy ? evCopy.ruleLog : parts.join(' | ');
  }

  function triggerTimeoutDefeat() {
    const ev = getEvent();
    if (!ev) return;
    const isReplay = state.battleContext === 'event_replay';
    ev.timedOut = true;
    state.phase = 'defeat';
    state.isResolving = false;
    state.hasActiveBattle = false;
    state.activeNodeId = null;
    state.dualWaveIndex = 0;
    state.allOutCooldown = 0;
    state.awakenCooldown = 0;
    lastClearedChapterNode = null;
    lastNewlyRecruitedAllies = [];
    lastBattleHardSeals = null;
    if (!isReplay) {
      // 限回合事件關撤退保留半血底線，返回地圖即可重整再戰
      state.allies.forEach((u) => {
        if (u) {
          u.isGuarding = false;
          u.hp = Math.max(u.hp, Math.round(u.maxHp * 0.5));
        }
      });
      BattleTutorial.onBattleEnded();
      v2Progress.winStreak = 0;
      v2Progress.lastBattleOutcome = 'defeat_retry';
      saveV2Meta();
      grantMapSafeBuffer();
      saveProgress(false, 'map');
      refreshTitleSaveState();
    } else {
      BattleTutorial.onBattleEnded();
    }
    RetroSFX.setBgmMode('none');
    RetroSFX.defeat();
    const evCopyZh = getLocEvent(ev.id, 'zh');
    addLog(evCopyZh ? `⏳ ${evCopyZh.timeoutDesc}` : '⏳ 超過事件關回合限制，飛信隊暫退重整…', 'enemy');
    showResultOverlay(false);
  }

  function launchEventReplay(chId, nodeId, source = 'camp', returnScreenOverride = null) {
    if (typeof CampaignEngine === 'undefined') return false;
    const ch = CampaignEngine.getChapter(chId);
    const nd = ch ? CampaignEngine.getNode(ch.id, nodeId) : null;
    if (!ch || !nd || nd.puzzleMode !== 'tactical_event' || !nd.eventConfig) return false;
    if (!CampaignEngine.isChapterUnlocked(ch.id)) return false;
    const existingRep = (typeof TravelerSparBackup !== 'undefined' && TravelerSparBackup.getActiveEventReplay)
      ? TravelerSparBackup.getActiveEventReplay()
      : null;
    const resolvedReturnScreen = returnScreenOverride
      || (existingRep && existingRep.returnScreen)
      || (state.screen === 'title' ? 'title' : 'map');
    const enemies = CampaignEngine.buildChapterEnemies(nd, 0);
    startEncounterBattle({
      context: 'event_replay',
      activeNodeId: nd.id,
      title: `${ch.shortTitle}・${nd.label}`,
      terrain: nd.terrain || ch.terrain || '城關',
      enemies,
      tacticalEvent: nd.eventConfig,
      eventReplayRef: {
        chId: ch.id,
        nodeId: nd.id,
        source: source || (existingRep && existingRep.source) || 'camp',
        returnScreen: resolvedReturnScreen
      },
      introLog: `🔁 戰役事件重演【${ch.shortTitle}・${nd.label}】開打！演武模擬不影響主線兵力、行囊與存檔進度！`
    });
    return true;
  }

  function exitEventReplay() {
    const repRef = (typeof TravelerSparBackup !== 'undefined' && TravelerSparBackup.getActiveEventReplay)
      ? TravelerSparBackup.getActiveEventReplay()
      : null;
    const src = (repRef && repRef.source) || 'map';
    const retScreen = (repRef && repRef.returnScreen) || 'map';
    const repNode = (repRef && typeof CampaignEngine !== 'undefined')
      ? CampaignEngine.getNode(repRef.chId, repRef.nodeId)
      : null;
    const curL = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const doneBanner = curL === 'en'
      ? '🔁 Event Replay ended — main party HP, items & save fully restored!'
      : curL === 'ja'
        ? '🔁 戦役イベント再演を終了！本編の兵力・携行品・セーブは完全無傷です。'
        : curL === 'ko'
          ? '🔁 전역 이벤트 재연 종료 — 메인 부대 병력·배낭·세이브 완전 복원!'
          : '🔁 已結束戰役事件重演！主線兵力、行囊與餘威加持已完整還原。';
    if (DOM.resultOverlay) DOM.resultOverlay.classList.add('hidden');
    if (retScreen === 'title') {
      if (typeof returnToTitle === 'function') returnToTitle();
      if (src === 'camp' && typeof CampHub !== 'undefined' && typeof CampHub.open === 'function') {
        CampHub.open('campaign');
      }
      return;
    }
    if (src === 'map' && repNode && typeof MapExplorer !== 'undefined' && typeof MapExplorer.stepBackFromNode === 'function') {
      if (Math.hypot(mapState.x - repNode.x, mapState.y - repNode.y) <= 44) {
        MapExplorer.stepBackFromNode(repNode);
      }
      if (typeof MapExplorer.setEventReplayCooldown === 'function') {
        MapExplorer.setEventReplayCooldown(3500);
      }
    }
    enterMapPhase({
      grantSafe: true,
      saveNow: false,
      announce: doneBanner
    });
    if (src === 'camp' && typeof CampHub !== 'undefined' && typeof CampHub.open === 'function') {
      CampHub.open('campaign');
    }
  }

  return {
    getEvent,
    getUi,
    getLocEvent,
    getRemainingRounds,
    isRationsBanned,
    getAwakeningBonus,
    syncUi,
    triggerTimeoutDefeat,
    launchEventReplay,
    exitEventReplay
  };
})();
window[GAME_CONFIG.namespace].TacticalEventSystem = TacticalEventSystem;

function startEncounterBattle(options = {}) {
  const {
    context = 'random',
    title = GAME_CONFIG.stage.stageName,
    terrain = GAME_CONFIG.stage.terrain,
    enemies = cloneRoster(GAME_CONFIG.enemies, 'enemy'),
    introLog = '',
    activeNodeId = null,
    dualWaveIndex = 0,
    enemyFormationId = undefined,
    lureBonus = false,
    customAllies = null,
    customSp = null,
    customMaxSp = null,
    customItems = null,
    dailyDateKey = null,
    dailyModId = null,
    dailyTier = 'standard',
    squadChallengeCode = null,
    weatherId = null,
    travelerRef = null,
    tacticalEvent = null,
    eventReplayRef = null,
    sixGeneralsTrialId = null
  } = options;

  if (typeof MapExplorer !== 'undefined') MapExplorer.deactivate();
  if (typeof FCDialogue !== 'undefined') FCDialogue.close();
  if (typeof BattleCutin !== 'undefined') BattleCutin.hide();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.clear();
  destroyTitleHeroSprites();

  const isDaily = context === 'daily';
  const isBossRush = context === 'boss_rush';
  const isSquadVs = context === 'squad_vs';
  const isTravelerSpar = context === 'traveler_spar';
  const isQuickSkirmish = context === 'quick_skirmish';
  const isEventReplay = context === 'event_replay';
  const isSixGenerals = context === 'six_generals';
  const isIsolated = isDaily || isBossRush || isSquadVs || isTravelerSpar || isQuickSkirmish || isEventReplay || isSixGenerals;
  if (isTravelerSpar || isQuickSkirmish || isEventReplay || isSixGenerals) {
    TravelerSparBackup.snapshot(isTravelerSpar ? travelerRef : null, isEventReplay ? eventReplayRef : null);
    state.allies = Array.isArray(customAllies) && customAllies.length > 0
      ? customAllies
      : cloneRoster(getActiveSquadDefs(), 'ally');
    if (isTravelerSpar || isEventReplay || isSixGenerals) {
      if (v2Progress.oukiUnlocked && v2Prefs.oukiEnabled) ensureOukiInParty(true);
      applyProgressionBonusesToRoster(state.allies);
      state.allies.forEach((u) => { if (u) u.hp = u.maxHp; });
    }
    state.items = {};
    GAME_CONFIG.items.forEach((it) => { state.items[it.id] = getItemInitCount(it); });
  } else if (isIsolated && Array.isArray(customAllies) && customAllies.length > 0) {
    TravelerSparBackup.restoreIfNeeded();
    state.allies = customAllies;
    if (customItems && typeof customItems === 'object') {
      state.items = { ...customItems };
    }
    if (!state.items || typeof state.items !== 'object') state.items = {};
    GAME_CONFIG.items.forEach((it) => {
      if (typeof state.items[it.id] !== 'number') state.items[it.id] = getItemInitCount(it);
    });
  } else {
    if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
    if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
    if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
    TravelerSparBackup.restoreIfNeeded();
    ensurePartyInitialized();
    if (getLiving(state.allies).length === 0) {
      state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
    }
  }

  state.sessionId += 1;
  state.gamePhase = 'battle';
  state.screen = 'battle';
  state.battleContext = context;
  state.isTravelerSpar = isTravelerSpar;
  state.dailyTrialDateKey = isDaily ? dailyDateKey : null;
  state.dailyTrialModId = isDaily ? dailyModId : null;
  state.dailyTrialTier = isDaily && dailyTier === 'shura' ? 'shura' : 'standard';
  state.squadChallengeCode = isSquadVs ? squadChallengeCode : null;
  state.activeSixGeneralsId = isSixGenerals ? sixGeneralsTrialId : null;
  state.stratagemUsed = false;
  state.stratagemBuff = null;
  state.battleStratagemUsedCount = 0;
  state.battleEventTriggered = false;
  state.rationsBlockedRound = 0;
  state.autoRationUsedRound = 0;
  state.battleLureBonus = Boolean(context === 'random' && lureBonus);
  state.battleUsedEasterEgg = isIsolated ? false : Boolean(isOukiActiveInParty() || state.allies.some((a) => a.id === 'ouki'));
  state.activeNodeId = activeNodeId;
  state.dualWaveIndex = dualWaveIndex;
  state.hasActiveBattle = true;
  state.currentBattleTitle = title;
  state.currentBattleTerrain = terrain;
  state.round = 1;
  state.formationChangedThisRound = false;
  state.tacticalEvent = (tacticalEvent && typeof tacticalEvent === 'object')
    ? { ...tacticalEvent, activeNodeId, timedOut: false, isReplay: isEventReplay }
    : null;
  const activeChForForm = CampaignEngine.getActiveChapter();
  const resolvedEnemyForm = state.tacticalEvent
    ? (state.tacticalEvent.enemyFormationId || null)
    : (typeof enemyFormationId !== 'undefined'
        ? enemyFormationId
        : ((context === 'chapter_node' || context === 'ch8_node') && activeChForForm
            ? CampaignEngine.getNodeEnemyFormation(activeChForForm.id, activeNodeId, dualWaveIndex)
            : null));
  state.enemyFormationId = resolvedEnemyForm && ENEMY_FORMATIONS[resolvedEnemyForm] ? resolvedEnemyForm : null;
  state.enemyFormationHitsOnCounter = 0;
  state.enemyFormationRedeployed = false;
  state.allOutCooldown = 0;
  state.awakenCooldown = 0;
  state.roundHitsByEnemy = {};
  state.maxSp = isIsolated && !isSixGenerals && Number.isFinite(customMaxSp) ? customMaxSp : getMaxSpLimit();
  state.sp = (isTravelerSpar || isQuickSkirmish || isEventReplay || isSixGenerals)
    ? state.maxSp
    : (isIsolated && Number.isFinite(customSp) ? clamp(customSp, 0, state.maxSp) : clamp(state.sp, 0, state.maxSp));
  if (state.tacticalEvent && Number(state.tacticalEvent.startSpBonus) > 0) {
    state.sp = clamp(state.sp + Number(state.tacticalEvent.startSpBonus), 0, state.maxSp);
  }
  state.allies.forEach((u) => { if (u) u.isGuarding = false; });
  ensureUnitLinePositions(state.allies);
  state.enemies = enemies;
  const isPrologueCh0 = Boolean(
    context === 'chapter_node' &&
    ((activeChForForm && activeChForForm.id === 'ch0') || Boolean(activeNodeId && CampaignEngine.getNode('ch0', activeNodeId)))
  );
  if ((!isIsolated || isQuickSkirmish || isEventReplay) && !isPrologueCh0) applyCampaignDiffScaleToEnemies(state.enemies, { isIsolated: false });
  const hardAdaptive = (!isIsolated && !isPrologueCh0 && !state.tacticalEvent)
    ? applyHardAdaptiveScaleToEnemies(state.enemies, activeChForForm ? activeChForForm.order : 1)
    : { active: false };
  ensureUnitLinePositions(state.enemies);
  initBossShieldOnEnemies(state.enemies);
  if (state.tacticalEvent && Number(state.tacticalEvent.bossShieldLayers) > 0) {
    const evKey = state.enemies.find((e) => e && (e.id === state.tacticalEvent.keyTargetId || e.isKeyTarget));
    if (evKey) {
      const sh = Math.max(1, Math.floor(Number(state.tacticalEvent.bossShieldLayers)));
      evKey.isBossUnit = true;
      evKey.bossShieldActive = true;
      evKey.bossShieldHitsLeft = sh;
      evKey.bossShieldMaxHits = sh;
      evKey.bossShieldMitigation = 0.55;
      evKey.bossPhase2Triggered = true; // 事件關 3 層霸體護盾不額外開二階重生
    }
  }
  if (isPrologueCh0) {
    const ch0Node = CampaignEngine.getNode('ch0', activeNodeId);
    if (ch0Node && ch0Node.noShield) {
      state.enemies.forEach((e) => {
        if (!e) return;
        e.bossShieldActive = false;
        e.bossShieldHitsLeft = 0;
        e.bossShieldMaxHits = 0;
      });
    } else if (ch0Node && Number.isFinite(ch0Node.shieldHits) && state.enemies[0]) {
      const sh = Math.max(1, Math.floor(ch0Node.shieldHits));
      state.enemies[0].bossShieldActive = true;
      state.enemies[0].bossShieldHitsLeft = sh;
      state.enemies[0].bossShieldMaxHits = sh;
      state.enemies[0].bossShieldMitigation = 0.45;
      state.enemies[0].bossPhase2Triggered = true; // 教學輕盾不開二階狂怒
    }
  }
  if (isBossRush && typeof BossRushEngine !== 'undefined') {
    const weekly = BossRushEngine.getWeeklyModifier();
    if (weekly && weekly.bonusBossShield > 0) {
      state.enemies.forEach((e) => {
        if (e && e.bossShieldActive) e.bossShieldHitsLeft += weekly.bonusBossShield;
      });
    }
  }
  const keyEventTarget = (state.tacticalEvent && state.tacticalEvent.keyTargetId)
    ? state.enemies.find((e) => e && e.id === state.tacticalEvent.keyTargetId && e.hp > 0)
    : null;
  state.lockedTargetId = (keyEventTarget && keyEventTarget.id) || state.enemies[0]?.id || null;
  state.actedAllyIds = [];
  state.activeAllyIndex = Math.max(0, state.allies.findIndex((u) => u.hp > 0));
  state.logs = [];
  state.phase = 'player';
  state.isResolving = false;
  state.openDrawer = null;
  resetDuelState(isIsolated); // 每日試煉／名將連戰／軍團約戰／旅將切磋／首戰試玩／事件重演／六將討伐重置單挑次數
  InstinctSparkSystem.reset();

  const appliedWarmup = (!isTravelerSpar && !isQuickSkirmish && !isEventReplay && !isSixGenerals) ? consumeDrillWarmupBuffIfActive() : null;
  const endgameAura = (!isIsolated || isSixGenerals) ? getEndgameHiShinAura() : null;
  const activeStratStart = (!isDaily && !isQuickSkirmish) ? getActiveStrategist() : GAME_CONFIG.strategist;
  const masterBuildStart = getMasterRelicBuild();
  state.battleUsedAuto = false;
  state.battleTraitTriggers = 0;
  lastBattleHardSeals = null;
  state.allies.forEach((u) => {
    if (!u) return;
    u.breathRest = false;
    u.biheiFeignUsed = false;
    u.shinPursuitUsedRound = 0;
    u.enInterceptUsedRound = 0;
    if (state.tacticalEvent && state.tacticalEvent.moraleFloor > 0 && u.hp > 0) {
      u.morale = Math.max(u.morale || 0, state.tacticalEvent.moraleFloor);
    }
  });
  if (endgameAura && endgameAura.startMorale > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, endgameAura.startMorale); });
  }
  if (activeStratStart && activeStratStart.startMoraleBonus > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, activeStratStart.startMoraleBonus); });
  }
  if (masterBuildStart && masterBuildStart.startMoraleBonus > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, masterBuildStart.startMoraleBonus); });
  }
  const rushWavePerks = (isBossRush && typeof BossRushEngine !== 'undefined' && typeof BossRushEngine.consumeWaveStartPerks === 'function')
    ? BossRushEngine.consumeWaveStartPerks()
    : { bondBonus: 0, shieldBreak: 0 };
  if (rushWavePerks.shieldBreak > 0) {
    const bossTarget = state.enemies.find((e) => e.bossShieldActive && e.bossShieldHitsLeft > 0);
    if (bossTarget) {
      bossTarget.bossShieldHitsLeft = Math.max(0, bossTarget.bossShieldHitsLeft - rushWavePerks.shieldBreak);
      if (bossTarget.bossShieldHitsLeft <= 0) {
        bossTarget.bossShieldActive = false;
        bossTarget.bossShieldBrokenRound = 1;
      }
    }
  }
  if (typeof WeatherAndEvents !== 'undefined') {
    const initWeather = weatherId || WeatherAndEvents.getDefaultWeatherForBattle(context);
    WeatherAndEvents.setWeather(initWeather, false);
  }
  if (typeof BondComboSystem !== 'undefined') {
    const baseBond = isHardCampaignBossContext(context) ? 10 : 25;
    const startBondPct = isDaily
      ? (dailyTier === 'shura' ? 0 : 20)
      : (baseBond + (appliedWarmup ? appliedWarmup.bondBonus : 0) + (rushWavePerks.bondBonus || 0) + (endgameAura ? endgameAura.startBond : 0));
    BondComboSystem.reset(startBondPct);
  }
  if (typeof BattleMvpAndTitles !== 'undefined') BattleMvpAndTitles.resetBattleStats();
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.planForRound();

  const wasAutoOn = Boolean(v2Prefs.autoBattle);
  const keepWildAuto = Boolean(wasAutoOn && v2Prefs.persistWildAuto && context === 'random');
  if (wasAutoOn && !keepWildAuto) {
    v2Prefs.autoBattle = false;
    saveV2Prefs();
    applyV2VisualPrefs();
  } else if (keepWildAuto) {
    state.battleUsedAuto = true;
  }
  const diff = getDifficultyCfg();
  const faction = isTravelerSpar
    ? '神祕旅將'
    : (isQuickSkirmish ? '魏軍' : (isSquadVs ? '好友軍團' : (isBossRush ? '連戰名將軍' : (isDaily ? '試煉敵軍' : CampaignEngine.getEnemyFactionLabel(undefined, 'zh')))));
  const isCritIntro = isIsolated || context === 'boss' || context === 'elite' || context === 'chapter_node' || context === 'ch8_node';
  const leadBoss = state.enemies.find((e) => e.bossShieldActive);
  const startEnemyForm = getEnemyFormation();
  const dailyMod = getActiveDailyModifier();
  const startAura = getActiveTerrainAura();
  const startWeather = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : null;
  addLog(introLog || `遭遇【${title}】（${isQuickSkirmish ? '首戰試玩・不影響主線存檔' : isTravelerSpar ? '友軍切磋・主線兵力無損' : isSquadVs ? `好友切磋碼 ${squadChallengeCode || ''}` : isBossRush ? '無盡名將車輪戰' : (isDaily ? '公平標準賽 Lv.5' : `${diff.label}難度`)}）！點敵軍列鎖定目標，點我方列可調前／後排。`, isCritIntro ? 'crit' : 'sys');
  if (state.tacticalEvent) {
    const evStartCopy = TacticalEventSystem.getLocEvent(state.tacticalEvent.id, 'zh');
    if (evStartCopy && evStartCopy.ruleLog) addLog(evStartCopy.ruleLog, 'crit');
    if (state.tacticalEvent.startWithSpark) {
      InstinctSparkSystem.spawn(state.tacticalEvent.startWithSpark, 'event_start', { expiresRound: 1 });
    }
  }
  if (activeStratStart && activeStratStart.startMoraleBonus > 0) {
    addLog(`🪶 軍師【${activeStratStart.name}】坐鎮威懾：開戰全軍士氣 +${activeStratStart.startMoraleBonus}！`, 'crit');
  }
  if (masterBuildStart && masterBuildStart.slots.length > 0) {
    const mLabels = masterBuildStart.slots.map((s) => `${s.archetype.icon}${s.relic.name}（${s.archetype.name}）`).join('・');
    addLog(`💠 暗寶戰術主槽啟動：${mLabels}！`, 'crit');
  }
  if (hardAdaptive && hardAdaptive.active) {
    addLog(`⚔【千人將精銳補齊】敵軍感應飛信隊 Lv.${hardAdaptive.playerLv} 威壓，精銳集結（兵力 ×${hardAdaptive.hpMult.toFixed(2)}・武力 +${hardAdaptive.strBonus}${hardAdaptive.bossExtraShield ? '・守將護盾 +1' : ''}）！`, 'enemy');
  }
  if (endgameAura) {
    addLog(
      endgameAura.tier >= 2
        ? '👑【天下無雙大將軍光環】（Lv.20）：開局軍氣+45%・全軍士氣+12・每回合SP+6・突擊+18%＆破盾+1！'
        : '⚡【飛信軍神光環】（Lv.15）：開局軍氣+25%・全軍士氣+6・每回合SP+3・突擊+10%！',
      'crit'
    );
  }
  if (appliedWarmup) {
    const bonusParts = [];
    if (appliedWarmup.moraleBonus > 0) bonusParts.push(`全軍士氣+${appliedWarmup.moraleBonus}`);
    if (appliedWarmup.bondBonus > 0) bonusParts.push(`開局軍氣+${appliedWarmup.bondBonus}%`);
    if (appliedWarmup.spFull) bonusParts.push('SP 全滿');
    addLog(`🎯【${appliedWarmup.label}生效】${bonusParts.join('・')}！`, 'crit');
  }
  if (startAura) {
    addLog(`${startAura.icon} 地形光環【${startAura.name}】：${startAura.desc}！`, 'sys');
  }
  if (startWeather && startWeather.id !== 'clear') {
    const wLbl = (startWeather.labels && startWeather.labels.zh) || startWeather.id;
    addLog(`${startWeather.icon} 戰場天候【${wLbl}】：${startWeather.desc}！`, 'sys');
  }
  if (dailyMod) {
    const dUiStart = (typeof getDailyUiText === 'function') ? getDailyUiText() : null;
    const locModStart = (typeof getLocDailyModifier === 'function') ? getLocDailyModifier(dailyMod) : dailyMod;
    if (dUiStart && dUiStart.modHeaderFmt) {
      addLog(`${dUiStart.modHeaderFmt.replace('{icon}', locModStart.icon).replace('{name}', locModStart.name)} — ${locModStart.desc}`, 'crit');
    } else {
      addLog(`📅 今日詞條【${dailyMod.icon} ${dailyMod.name}】：${dailyMod.desc}`, 'crit');
    }
  }
  if (isBossRush && typeof BossRushEngine !== 'undefined') {
    const activeB = BossRushEngine.getActiveBlessingDefs();
    const activeSyn = BossRushEngine.getActiveSynergies();
    const weekly = BossRushEngine.getWeeklyModifier();
    if (weekly) addLog(`🗓 本週詞條【${weekly.icon} ${weekly.name}】：${weekly.desc}`, 'sys');
    if (activeB.length > 0) {
      addLog(`🔥 生效祝福（${activeB.length}）：${activeB.map((b) => `${b.icon}${b.name}`).join('・')}`, 'crit');
    }
    if (activeSyn.length > 0) {
      addLog(`✨ 神裝共鳴啟動：${activeSyn.map((s) => `${s.icon}【${s.name}】(${s.desc})`).join('・')}`, 'crit');
    }
    const dilemmaTags = BossRushEngine.getResolvedDilemmaTags ? BossRushEngine.getResolvedDilemmaTags() : [];
    if (dilemmaTags.length > 0 || rushWavePerks.bondBonus > 0 || rushWavePerks.shieldBreak > 0) {
      const perkParts = [];
      if (dilemmaTags.length > 0) perkParts.push(`戰間決斷：${dilemmaTags.slice(-3).join('・')}`);
      if (rushWavePerks.bondBonus > 0) perkParts.push(`開局軍氣+${rushWavePerks.bondBonus}%`);
      if (rushWavePerks.shieldBreak > 0) perkParts.push(`奇襲削盾-${rushWavePerks.shieldBreak}層`);
      addLog(`🃏 ${perkParts.join('｜')}`, 'crit');
    }
  }
  if (leadBoss) {
    const shieldPct = Math.round((leadBoss.bossShieldMitigation || 0.6) * 100);
    addLog(`🛡 守將【${leadBoss.name}】開啟「鐵壁護盾」（減傷 ${shieldPct}%，火計／突擊／一騎討可速破盾）！`, 'sys');
  }
  if (startEnemyForm) {
    addLog(`🚩 敵軍擺出【${startEnemyForm.name}】！${startEnemyForm.counterHint}`, 'crit');
  }
  if (keepWildAuto) {
    addLog('🤖【野戰續開 AUTO】已延續上戰 AUTO 托管（遇 Boss／章節戰將自動暫停防翻車）。', 'sys');
  } else if (wasAutoOn && v2Prefs.persistWildAuto) {
    addLog('⏸ 進入主將／關卡戰，已依安全設定自動暫停 AUTO 防翻車（可隨時點右上續開）。', 'sys');
  } else if (wasAutoOn) {
    addLog('⏸ 新戰開打已暫停 AUTO 供手動指揮（可隨時點右上「AUTO」續開）。', 'sys');
  }
  addLog(`第 1 回合開始，請指揮飛信隊迎戰${faction}！`, 'sys');

  DOM.titleScreen.classList.add('hidden');
  DOM.mapScreen.classList.add('hidden');
  DOM.battleScreen.classList.remove('hidden');
  DOM.resultOverlay.classList.add('hidden');
  closeDrawer(false);
  buildUnitRowsOnce();
  TacticalEventSystem.syncUi();
  InstinctSparkSystem.syncUi();
  renderAll();
  applyV2VisualPrefs();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.resize();
  if (!isIsolated) BattleTutorial.startIfNeeded();
  saveProgress(false);
  syncBattleBgmWithRage();
  if (keepWildAuto && v2Prefs.autoBattle) {
    scheduleAutoTurn();
  }
  if (typeof VoiceAnnouncer !== 'undefined') {
    VoiceAnnouncer.speakBattleStart(title, leadBoss ? leadBoss.name : '');
  }
}

function resumeActiveBattleFromMap() {
  if (!state.hasActiveBattle || getLiving(state.enemies).length === 0 || getLiving(state.allies).length === 0) {
    const activeCh = CampaignEngine.getActiveChapter();
    const challenge = CampaignEngine.getChapterBossChallengeState(activeCh.id, v2Prefs.difficulty);
    if (!challenge.allowFight) {
      RetroSFX.click();
      const curLang = MuseCopy.getLang();
      const nextCh = CAMPAIGN_CHAPTERS.find((c) => c.order === (activeCh.order || 1) + 1);
      const nextLoc = nextCh ? getLocChapter(nextCh.id, curLang) : null;
      const msg = challenge.mode === 'done_story'
        ? (curLang === 'en'
            ? `🌱 Story Clear! Boss already defeated (no repeat farming). ${nextLoc ? `Advance to ${nextLoc.shortTitle}` : 'All chapters done'} or switch to Normal/Hard!`
            : curLang === 'ja'
              ? `🌱 体験完了！本章ボス討伐済（重複周回不可）。${nextLoc ? `【${nextLoc.shortTitle}】へ進む` : '全章クリア'}か伍長／千人将で制覇挑戦！`
              : curLang === 'ko'
                ? `🌱 체험 완료! 보스 토벌 완료(반복 불가). ${nextLoc ? `[${nextLoc.shortTitle}]` : '전장 완료'} 또는 표준/천인장 난이도 도전!`
                : `🌱 體驗完成！本章首領已討伐（不再重複刷王）。${nextLoc ? `請進【${nextLoc.shortTitle}】` : '全章已解鎖'}或切「伍長／千人將」挑戰高難度制霸！`)
        : (curLang === 'en'
            ? `👑 Boss defeated on current difficulty! ${nextLoc ? `Open Atlas → ${nextLoc.shortTitle}` : 'Try Hard / Boss Rush!'}`
            : curLang === 'ja'
              ? `👑 現在難度で討伐済！${nextLoc ? `天下輿図から【${nextLoc.shortTitle}】へ` : '千人将や名将連戦へ挑戦！'}`
              : curLang === 'ko'
                ? `👑 현재 난이도 토벌 완료! ${nextLoc ? `천하 여도에서 [${nextLoc.shortTitle}] 이동` : '천인장/명장 연전에 도전!'}`
                : `👑 本章【${getDifficultyCfg().label}】已討伐制霸！${nextLoc ? `點左上標題開輿圖前進【${nextLoc.shortTitle}】` : '可切更高難度或挑戰名將連戰'}！`);
      if (typeof MapExplorer !== 'undefined') MapExplorer.showBanner(msg, 3000);
      return;
    }

    if (CampaignEngine.isNodeChapter(activeCh.id)) {
      const targetNode = challenge.node;
      if (targetNode && targetNode.type === 'puzzle' && targetNode.puzzleMode !== 'tactical_event') {
        if (typeof WuzhangPuzzle !== 'undefined') WuzhangPuzzle.open(targetNode);
      } else if (targetNode && typeof MapExplorer !== 'undefined') {
        MapExplorer.openChapterNodeConfirm(targetNode, { isDiffRematch: challenge.isDiffRematch });
      }
      return;
    }
    if (challenge.mode === 'boss' || challenge.mode === 'boss_diff_challenge') {
      if (typeof MapExplorer !== 'undefined') MapExplorer.openBossConfirm({ isDiffRematch: challenge.isDiffRematch });
    } else if (challenge.mode === 'elite' && typeof MapExplorer !== 'undefined') {
      MapExplorer.openEliteConfirm();
    }
    return;
  }

  if (typeof MapExplorer !== 'undefined') MapExplorer.deactivate();
  if (typeof FCDialogue !== 'undefined') FCDialogue.close();
  destroyTitleHeroSprites();
  state.sessionId += 1;
  state.gamePhase = 'battle';
  state.screen = 'battle';
  state.phase = 'player';
  state.isResolving = false;
  state.openDrawer = null;
  ensureValidLockedTarget();
  advanceActiveAllyCursor();
  if (typeof EnemyIntentSystem !== 'undefined' && Object.keys(state.enemyIntents || {}).length === 0) {
    EnemyIntentSystem.planForRound();
  }
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.syncUi();
  TacticalEventSystem.syncUi();
  InstinctSparkSystem.syncUi();

  DOM.titleScreen.classList.add('hidden');
  DOM.mapScreen.classList.add('hidden');
  DOM.battleScreen.classList.remove('hidden');
  DOM.resultOverlay.classList.add('hidden');
  closeDrawer(false);
  buildUnitRowsOnce();
  renderAll();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.resize();
  BattleTutorial.startIfNeeded();
  saveProgress(false);
  syncBattleBgmWithRage();
  if (v2Prefs.autoBattle) scheduleAutoTurn();
}

function initQuickSkirmish() {
  const demoAllies = GAME_CONFIG.allies.map((u) => ({
    ...u,
    side: 'ally',
    hp: u.maxHp,
    morale: clamp(u.morale, GAME_CONFIG.combat.moraleMin, GAME_CONFIG.combat.moraleMax),
    isGuarding: false
  }));
  const demoEnemies = cloneRoster(GAME_CONFIG.enemies, 'enemy');
  startEncounterBattle({
    context: 'quick_skirmish',
    title: GAME_CONFIG.stage.stageName,
    terrain: GAME_CONFIG.stage.terrain,
    enemies: demoEnemies,
    customAllies: demoAllies,
    customSp: GAME_CONFIG.strategist.maxSp,
    customMaxSp: GAME_CONFIG.strategist.maxSp,
    weatherId: 'clear',
    introLog: `⚡【首戰試玩】立即體驗${GAME_CONFIG.stage.stageFullTitle}（獨立試玩，不影響主線存檔）！`
  });
}
window[GAME_CONFIG.namespace].initQuickSkirmish = initQuickSkirmish;

function initNewBattle(clearOldSave = true) {
  campaignState.activeChapterId = 'ch1';
  saveV2Meta();
  if (clearOldSave) {
    clearSaveData();
    applyMapState(createDefaultMapState());
  }
  if (typeof MapExplorer !== 'undefined') MapExplorer.deactivate();
  if (typeof FCDialogue !== 'undefined') FCDialogue.close();
  if (typeof BattleCutin !== 'undefined') BattleCutin.hide();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.clear();
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.discardCampaignBackup();
  if (typeof BossRushEngine !== 'undefined') BossRushEngine.discardCampaignBackup();
  if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.discardCampaignBackup();
  TravelerSparBackup.discard();
  destroyTitleHeroSprites();

  state.sessionId += 1;
  state.gamePhase = 'battle';
  state.screen = 'battle';
  state.battleContext = 'direct';
  state.isTravelerSpar = false;
  state.dailyTrialDateKey = null;
  state.dailyTrialModId = null;
  state.squadChallengeCode = null;
  state.battleEventTriggered = false;
  state.rationsBlockedRound = 0;
  state.autoRationUsedRound = 0;
  state.activeNodeId = null;
  state.dualWaveIndex = 0;
  state.tacticalEvent = null;
  state.hasActiveBattle = true;
  state.currentBattleTitle = GAME_CONFIG.stage.stageName;
  state.currentBattleTerrain = GAME_CONFIG.stage.terrain;
  state.round = 1;
  state.maxSp = getMaxSpLimit();
  state.sp = state.maxSp;
  state.formationId = (typeof v2Progress !== 'undefined' && v2Progress.preferredFormationId && (GAME_CONFIG.formations || []).some((f) => f.id === v2Progress.preferredFormationId))
    ? v2Progress.preferredFormationId
    : GAME_CONFIG.stage.defaultFormationId;
  state.formationChangedThisRound = false;
  state.enemyFormationId = null;
  state.enemyFormationHitsOnCounter = 0;
  state.enemyFormationRedeployed = false;
  state.allOutCooldown = 0;
  state.awakenCooldown = 0;
  state.roundHitsByEnemy = {};
  state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
  ensureOukiInParty(true);
  state.battleUsedEasterEgg = Boolean(isOukiActiveInParty() || state.allies.some((a) => a.id === 'ouki'));
  state.allies.forEach((u) => { if (u) u.isGuarding = false; });
  ensureUnitLinePositions(state.allies);
  state.enemies = cloneRoster(GAME_CONFIG.enemies, 'enemy');
  applyCampaignDiffScaleToEnemies(state.enemies);
  const hardAdaptive = applyHardAdaptiveScaleToEnemies(state.enemies, 1);
  ensureUnitLinePositions(state.enemies);
  initBossShieldOnEnemies(state.enemies);
  state.lockedTargetId = state.enemies[0].id;
  state.actedAllyIds = [];
  state.activeAllyIndex = 0;
  state.items = {};
  GAME_CONFIG.items.forEach((it) => {
    state.items[it.id] = getItemInitCount(it);
  });
  state.logs = [];
  state.phase = 'player';
  state.isResolving = false;
  state.openDrawer = null;
  resetDuelState(true);
  InstinctSparkSystem.reset();
  TacticalEventSystem.syncUi();
  const appliedWarmup = consumeDrillWarmupBuffIfActive();
  const endgameAura = getEndgameHiShinAura();
  const activeStratStart = getActiveStrategist();
  state.battleUsedAuto = false;
  lastBattleHardSeals = null;
  if (endgameAura && endgameAura.startMorale > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, endgameAura.startMorale); });
  }
  if (activeStratStart && activeStratStart.startMoraleBonus > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, activeStratStart.startMoraleBonus); });
  }
  const masterBuildDirect = getMasterRelicBuild();
  state.battleTraitTriggers = 0;
  state.allies.forEach((u) => {
    if (!u) return;
    u.breathRest = false;
    u.biheiFeignUsed = false;
    u.shinPursuitUsedRound = 0;
    u.enInterceptUsedRound = 0;
  });
  if (masterBuildDirect && masterBuildDirect.startMoraleBonus > 0) {
    state.allies.forEach((u) => { if (u && u.hp > 0) adjustMorale(u, masterBuildDirect.startMoraleBonus); });
  }
  if (typeof WeatherAndEvents !== 'undefined') {
    WeatherAndEvents.setWeather(WeatherAndEvents.getDefaultWeatherForBattle('direct'), false);
  }
  if (typeof BondComboSystem !== 'undefined') {
    const baseBondDirect = isHardCampaignBossContext('direct') ? 10 : 25;
    BondComboSystem.reset(baseBondDirect + (appliedWarmup ? appliedWarmup.bondBonus : 0) + (endgameAura ? endgameAura.startBond : 0));
  }
  if (typeof BattleMvpAndTitles !== 'undefined') BattleMvpAndTitles.resetBattleStats();
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.planForRound();

  const wasAutoOn = Boolean(v2Prefs.autoBattle);
  if (wasAutoOn) {
    v2Prefs.autoBattle = false;
    saveV2Prefs();
    applyV2VisualPrefs();
  }
  const diff = getDifficultyCfg();
  const leadBoss = state.enemies.find((e) => e.bossShieldActive);
  const startAura = getActiveTerrainAura();
  addLog(`${GAME_CONFIG.stage.stageFullTitle}開戰（${diff.label}難度）！點敵軍列鎖定目標，點我方列可調前／後排。`, 'sys');
  if (activeStratStart && activeStratStart.startMoraleBonus > 0) {
    addLog(`🪶 軍師【${activeStratStart.name}】坐鎮威懾：開戰全軍士氣 +${activeStratStart.startMoraleBonus}！`, 'crit');
  }
  if (masterBuildDirect && masterBuildDirect.slots.length > 0) {
    const mLabels = masterBuildDirect.slots.map((s) => `${s.archetype.icon}${s.relic.name}（${s.archetype.name}）`).join('・');
    addLog(`💠 暗寶戰術主槽啟動：${mLabels}！`, 'crit');
  }
  if (hardAdaptive && hardAdaptive.active) {
    addLog(`⚔【千人將精銳補齊】敵軍感應飛信隊 Lv.${hardAdaptive.playerLv} 威壓，精銳集結（兵力 ×${hardAdaptive.hpMult.toFixed(2)}・武力 +${hardAdaptive.strBonus}${hardAdaptive.bossExtraShield ? '・守將護盾 +1' : ''}）！`, 'enemy');
  }
  if (endgameAura) {
    addLog(
      endgameAura.tier >= 2
        ? '👑【天下無雙大將軍光環】（Lv.20）：開局軍氣+45%・全軍士氣+12・每回合SP+6・突擊+18%＆破盾+1！'
        : '⚡【飛信軍神光環】（Lv.15）：開局軍氣+25%・全軍士氣+6・每回合SP+3・突擊+10%！',
      'crit'
    );
  }
  if (appliedWarmup) {
    const bonusParts = [];
    if (appliedWarmup.moraleBonus > 0) bonusParts.push(`全軍士氣+${appliedWarmup.moraleBonus}`);
    if (appliedWarmup.bondBonus > 0) bonusParts.push(`開局軍氣+${appliedWarmup.bondBonus}%`);
    if (appliedWarmup.spFull) bonusParts.push('SP 全滿');
    addLog(`🎯【${appliedWarmup.label}生效】${bonusParts.join('・')}！`, 'crit');
  }
  if (startAura) {
    addLog(`${startAura.icon} 地形光環【${startAura.name}】：${startAura.desc}！`, 'sys');
  }
  if (leadBoss) {
    addLog(`🛡 守將【${leadBoss.name}】開啟「鐵壁護盾」（減傷 60%，火計／突擊／一騎討可速破盾）！`, 'sys');
  }
  if (wasAutoOn && v2Prefs.persistWildAuto) {
    addLog('⏸ 進入主將戰，已依安全設定自動暫停 AUTO 防翻車（可隨時點右上續開）。', 'sys');
  } else if (wasAutoOn) {
    addLog('⏸ 新戰開打已暫停 AUTO 供手動指揮（可隨時點右上「AUTO」續開）。', 'sys');
  }
  addLog(`第 1 回合開始，請指揮飛信隊迎戰魏軍！`, 'sys');

  DOM.titleScreen.classList.add('hidden');
  DOM.mapScreen.classList.add('hidden');
  DOM.battleScreen.classList.remove('hidden');
  DOM.resultOverlay.classList.add('hidden');
  closeDrawer(false);
  buildUnitRowsOnce();
  renderAll();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.resize();
  BattleTutorial.startIfNeeded();
  syncBattleBgmWithRage();
}

function loadSavedBattle() {
  const saved = readSaveData();
  if (!saved) { initNewBattle(false); return; }

  // v30：保留玩家剛於標題頁／設定頁選好的難度，僅當 prefs 無效時才回退讀檔難度
  if (!V2_CONFIG.difficulties[v2Prefs.difficulty] && saved.difficulty && V2_CONFIG.difficulties[saved.difficulty]) {
    v2Prefs.difficulty = saved.difficulty;
  }
  if (saved.progression && typeof saved.progression === 'object') {
    mergeProgressionFromRaw(v2Progress, saved.progression, true);
    getCurrentRank();
  }

  // 舊存檔無縫遷移：自動補齊 campaign 並同步 Ch.1 bossCleared / 寶箱 / 章節戰友
  const migratedCamp = normalizeCampaignState(saved.campaign, saved.mapState);
  mergeCampaignState(campaignState, migratedCamp, true);
  syncRecruitedAlliesFromCampaign();
  saveV2Meta();
  applyV2VisualPrefs();

  state.sessionId += 1;
  state.round = saved.round || 1;
  state.maxSp = Math.max(saved.maxSp || GAME_CONFIG.strategist.maxSp, getMaxSpLimit());
  state.sp = clamp(saved.sp ?? state.maxSp, 0, state.maxSp);
  state.formationId = saved.formationId || GAME_CONFIG.stage.defaultFormationId;
  state.formationChangedThisRound = Boolean(saved.formationChangedThisRound);
  state.enemyFormationId = (typeof saved.enemyFormationId === 'string' && ENEMY_FORMATIONS[saved.enemyFormationId])
    ? saved.enemyFormationId
    : null;
  state.enemyFormationHitsOnCounter = Number.isFinite(Number(saved.enemyFormationHitsOnCounter))
    ? Math.max(0, Math.floor(Number(saved.enemyFormationHitsOnCounter)))
    : 0;
  state.enemyFormationRedeployed = Boolean(saved.enemyFormationRedeployed);
  state.allOutCooldown = Number.isFinite(Number(saved.allOutCooldown)) ? Math.max(0, Math.floor(Number(saved.allOutCooldown))) : 0;
  state.roundHitsByEnemy = {};
  state.allies = saved.allies;
  if (typeof isPrologueIncomplete === 'function' && !isPrologueIncomplete(v2Progress)) {
    const desiredDefs = getActiveSquadDefs();
    if (Array.isArray(state.allies) && state.allies.length < desiredDefs.length) {
      const existingIds = new Set(state.allies.map((a) => a.id));
      const fullClone = cloneRoster(desiredDefs, 'ally');
      fullClone.forEach((u) => {
        if (!existingIds.has(u.id)) state.allies.push(u);
      });
    }
  }
  if (v2Progress.oukiUnlocked) ensureOukiInParty(false);
  applyProgressionBonusesToRoster(state.allies);
  ensureUnitLinePositions(state.allies);
  state.battleUsedEasterEgg = Boolean(saved.battleUsedEasterEgg || (Array.isArray(state.allies) && state.allies.some((a) => a.id === 'ouki')));
  state.enemies = saved.enemies;
  ensureUnitLinePositions(state.enemies);
  state.lockedTargetId = saved.lockedTargetId || state.enemies[0]?.id;
  state.actedAllyIds = Array.isArray(saved.actedAllyIds) ? saved.actedAllyIds : [];
  state.activeAllyIndex = saved.activeAllyIndex || 0;
  state.items = saved.items || {};
  GAME_CONFIG.items.forEach((it) => {
    if (typeof state.items[it.id] !== 'number') {
      state.items[it.id] = getItemInitCount(it);
    }
  });
  state.logs = Array.isArray(saved.logs) ? saved.logs : [];
  state.phase = 'player';
  state.isResolving = false;
  state.openDrawer = null;
  state.battleContext = saved.battleContext || 'direct';
  state.isTravelerSpar = false;
  state.dailyTrialDateKey = null;
  state.dailyTrialModId = null;
  state.squadChallengeCode = null;
  state.battleEventTriggered = false;
  state.rationsBlockedRound = 0;
  state.autoRationUsedRound = 0;
  state.drillWarmupBuff = (saved.drillWarmupBuff && saved.drillWarmupBuff.active)
    ? {
        active: true,
        source: typeof saved.drillWarmupBuff.source === 'string' ? saved.drillWarmupBuff.source : '',
        moraleBonus: Number(saved.drillWarmupBuff.moraleBonus) || 0,
        bondBonus: Number(saved.drillWarmupBuff.bondBonus) || 0,
        spFull: Boolean(saved.drillWarmupBuff.spFull),
        label: typeof saved.drillWarmupBuff.label === 'string' ? saved.drillWarmupBuff.label : '演武熱身'
      }
    : null;
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.discardCampaignBackup();
  if (typeof BossRushEngine !== 'undefined') BossRushEngine.discardCampaignBackup();
  if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.discardCampaignBackup();
  TravelerSparBackup.discard();
  state.activeNodeId = typeof saved.activeNodeId === 'string' ? saved.activeNodeId : null;
  state.dualWaveIndex = Number.isFinite(Number(saved.dualWaveIndex)) ? Math.max(0, Math.floor(Number(saved.dualWaveIndex))) : 0;
  state.currentBattleTitle = saved.currentBattleTitle || GAME_CONFIG.stage.stageName;
  state.currentBattleTerrain = saved.currentBattleTerrain || GAME_CONFIG.stage.terrain;
  state.hasActiveBattle = typeof saved.hasActiveBattle === 'boolean'
    ? saved.hasActiveBattle
    : state.enemies.some((e) => e.hp > 0);
  resetDuelState(true);
  duelState.usedCount = typeof saved.duelUsedCount === 'number'
    ? clamp(saved.duelUsedCount, 0, DUEL_CONFIG.maxUsesPerBattle)
    : 0;

  // 舊存檔若缺省 mapState，自動補預設值不報錯；若已由序章 Ch.0 略過切換至 Ch.1，重置至 Ch.1 起點
  const transitionedFromCh0 = Boolean(saved.campaign && saved.campaign.activeChapterId === 'ch0' && campaignState.activeChapterId !== 'ch0');
  applyMapState(transitionedFromCh0 ? createDefaultMapState() : normalizeMapState(saved.mapState));

  const savedPhase = (transitionedFromCh0 || saved.gamePhase === 'map') ? 'map' : 'battle';
  const activeCh = CampaignEngine.getActiveChapter();
  if (savedPhase === 'map' || !state.enemies.some((e) => e.hp > 0)) {
    enterMapPhase({
      grantSafe: false,
      saveNow: false,
      announce: `已讀取存檔，重返【${activeCh.mapTitle}】！`
    });
    return;
  }

  if (typeof MapExplorer !== 'undefined') MapExplorer.deactivate();
  if (typeof FCDialogue !== 'undefined') FCDialogue.close();
  destroyTitleHeroSprites();
  state.gamePhase = 'battle';
  state.screen = 'battle';
  state.hasActiveBattle = true;
  if (typeof WeatherAndEvents !== 'undefined') {
    WeatherAndEvents.setWeather(WeatherAndEvents.getDefaultWeatherForBattle(state.battleContext), false);
  }
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.reset(25);
  if (typeof BattleMvpAndTitles !== 'undefined') BattleMvpAndTitles.resetBattleStats();
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.planForRound();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.clear();
  ensureValidLockedTarget();
  advanceActiveAllyCursor();
  addLog(`已讀取 R.${state.round} 存檔，戰役繼續！`, 'sys');

  DOM.titleScreen.classList.add('hidden');
  DOM.mapScreen.classList.add('hidden');
  DOM.battleScreen.classList.remove('hidden');
  DOM.resultOverlay.classList.add('hidden');
  closeDrawer(false);
  buildUnitRowsOnce();
  renderAll();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.resize();
  BattleTutorial.startIfNeeded();
  syncBattleBgmWithRage();
}

function returnToTitle() {
  if (typeof MapExplorer !== 'undefined') MapExplorer.deactivate();
  if (typeof FCDialogue !== 'undefined') FCDialogue.close();
  if (typeof BattleCutin !== 'undefined') BattleCutin.hide();
  if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.clear();
  if (typeof ActiveTimingQTE !== 'undefined') ActiveTimingQTE.cancel();
  if (typeof BattleClashStage !== 'undefined') BattleClashStage.stop();
  if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
  if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
  if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
  TravelerSparBackup.restoreIfNeeded();
  if (typeof WeatherAndEvents !== 'undefined') WeatherAndEvents.setWeather('clear', false);
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.reset();
  if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.cancel();
  state.dailyTrialDateKey = null;
  state.dailyTrialModId = null;
  state.squadChallengeCode = null;
  state.battleEventTriggered = false;
  state.rationsBlockedRound = 0;
  state.autoRationUsedRound = 0;
  state.sessionId += 1;
  state.gamePhase = 'title';
  state.screen = 'title';
  state.isResolving = false;
  resetDuelState(false);
  BattleTutorial.hide();
  destroyShinRowSprite();
  closeDrawer(false);
  RetroSFX.setBgmMode('title');
  DOM.resultOverlay.classList.add('hidden');
  DOM.mapScreen.classList.add('hidden');
  DOM.battleScreen.classList.add('hidden');
  DOM.titleScreen.classList.remove('hidden');
  refreshTitleSaveState();
}

/* =======================================================================
   七、核心戰鬥公式與動畫演出
   ======================================================================= */
function addLog(text, type = '') {
  const raw = String(text || '');
  const loc = typeof localizeGameLine === 'function' ? localizeGameLine(raw) : raw;
  state.logs.push({ raw, text: loc, type });
  if (state.logs.length > GAME_CONFIG.stage.maxLogEntries) state.logs.shift();
  renderLogs();
}

function adjustMorale(unit, delta) {
  const before = unit.morale;
  const minMorale = (unit && unit.side === 'ally' && state.tacticalEvent && state.tacticalEvent.moraleFloor > 0)
    ? Math.max(GAME_CONFIG.combat.moraleMin, state.tacticalEvent.moraleFloor)
    : GAME_CONFIG.combat.moraleMin;
  unit.morale = clamp(Math.round(unit.morale + delta), minMorale, GAME_CONFIG.combat.moraleMax);
  return unit.morale - before;
}

const BOSS_PHASE2_HP_RATIO = 0.50;

function initBossShieldOnEnemies(enemies) {
  if (!Array.isArray(enemies)) return;
  const activeCh = CampaignEngine.getActiveChapter();
  const finalNode = activeCh ? CampaignEngine.getFinalNode(activeCh.id) : null;
  const isLateFinale = Boolean(
    activeCh && activeCh.order >= 4 && state.activeNodeId && finalNode && state.activeNodeId === finalNode.id
  );
  const isFixedRuleBattle = state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs' || state.battleContext === 'traveler_spar' || state.battleContext === 'six_generals';
  const hardAdaptiveShield = !isFixedRuleBattle
    ? (getHardAdaptiveScale(activeCh ? activeCh.order : 1).bossExtraShield || 0)
    : 0;
  enemies.forEach((e) => {
    if (!e) return;
    e.isRouting = false;
    e.isGuarding = false;
    const isSixGenCtx = state.battleContext === 'six_generals';
    const isBoss = isSixGenCtx
      ? Boolean(e.isBossUnit && Number(e.bossShieldLayers) > 0)
      : (Boolean(resolveBossVisual(e)) && !e.noBossShield && !(state.tacticalEvent && state.tacticalEvent.noBossShield));
    e.isBossUnit = isBoss;
    if (isBoss) {
      const dailyMod = getActiveDailyModifier();
      const isDailyCtx = state.battleContext === 'daily';
      const isShuraDaily = isDailyCtx && state.dailyTrialTier === 'shura';
      const extraShield = (dailyMod && dailyMod.extraBossShield) ? dailyMod.extraBossShield : 0;
      const hardBonusShield = (!isDailyCtx && !isSixGenCtx && v2Prefs.difficulty === 'hard') ? 1 : 0;
      const isCh1BossNonKid = Boolean(
        e.id === 'bakukoshin' &&
        v2Prefs.difficulty !== 'kid' &&
        (state.battleContext === 'direct' || state.battleContext === 'boss' || state.battleContext === 'chapter_node')
      );
      const activeChOrder = (typeof CampaignEngine !== 'undefined' && CampaignEngine.getActiveChapter)
        ? (Number(CampaignEngine.getActiveChapter().order) || 1)
        : 1;
      const isKidLateCh = Boolean(!isDailyCtx && !isSixGenCtx && v2Prefs.difficulty === 'kid' && activeChOrder >= 4);
      if (isKidLateCh && e.hp === e.maxHp && !e._kidLateScaled) {
        const kidLateHpMult = activeChOrder >= 6 ? 1.20 : 1.12;
        e.maxHp = Math.round(e.maxHp * kidLateHpMult);
        e.hp = e.maxHp;
        e._kidLateScaled = true;
      }
      e.bossShieldActive = true;
      e.bossShieldMitigation = isShuraDaily ? 0.64 : (isSixGenCtx ? 0.62 : 0.60);
      const baseShieldHits = (isSixGenCtx && Number(e.bossShieldLayers) > 0)
        ? Math.max(1, Math.floor(Number(e.bossShieldLayers)))
        : (isDailyCtx ? (isShuraDaily ? 6 : 5) : (v2Prefs.difficulty === 'kid' ? (isKidLateCh ? 4 : 3) : 5));
      e.bossShieldHitsLeft = isSixGenCtx ? baseShieldHits : (baseShieldHits + extraShield + hardBonusShield + hardAdaptiveShield);
      e.bossShieldMaxHits = e.bossShieldHitsLeft;
      e.bossShieldHpFloor = Math.ceil(e.maxHp * (isShuraDaily ? 0.68 : 0.66));
      e.bossShieldBrokenRound = 0;
      const isRushBossRage = Boolean(
        state.battleContext === 'boss_rush' &&
        typeof BossRushEngine !== 'undefined' &&
        BossRushEngine.getRunState().wave >= 2
      );
      e.bossPhase2Ready = Boolean(isLateFinale || isCh1BossNonKid || state.battleContext === 'elite' || isDailyCtx || isRushBossRage || (isSixGenCtx && e.isGeneral) || (!isSixGenCtx && v2Prefs.difficulty === 'hard'));
      e.bossPhase2Triggered = false;
      e.bossPhase2ThresholdRatio = BOSS_PHASE2_HP_RATIO;
      e.bossPhase2Reason = '';
    } else {
      e.bossShieldActive = false;
      e.bossShieldHitsLeft = 0;
      e.bossPhase2Ready = false;
      e.bossPhase2Triggered = false;
      e.bossPhase2Reason = '';
    }
  });
}

function flushEnemyDamagePostLogs(applied) {
  if (!applied || !Array.isArray(applied.postLogs) || applied.postLogs.length === 0) return;
  applied.postLogs.forEach((entry) => {
    if (entry && entry.text) addLog(entry.text, entry.type || 'crit');
  });
}

function applyDamageToEnemy(target, rawDmg, opts = {}) {
  const minDmg = GAME_CONFIG.combat.minDamage;
  const breakTicks = Math.max(1, Number(opts.breakTicks) || 1);
  let dmg = Math.max(minDmg, Math.round(rawDmg));
  let shielded = false;
  let shieldBrokenNow = false;
  let enemyGuarded = false;
  let routingBonus = false;
  let phase2Triggered = false;
  let mitigation = 0;
  const postLogs = [];

  if (target.isGuarding) {
    dmg = Math.max(minDmg, Math.round(dmg * 0.8));
    target.isGuarding = false;
    enemyGuarded = true;
  }
  if (target.isRouting) {
    dmg = Math.round(dmg * 1.75);
    routingBonus = true;
  }

  const hpBefore = target.hp;
  const phase2Ratio = typeof target.bossPhase2ThresholdRatio === 'number' ? target.bossPhase2ThresholdRatio : BOSS_PHASE2_HP_RATIO;
  const phase2Threshold = Math.floor(target.maxHp * phase2Ratio); // 嚴格 <= 50% HP 才觸發二階
  const phase2Floor = Math.floor(target.maxHp * (state.battleContext !== 'daily' && v2Prefs.difficulty === 'kid' ? 0.40 : 0.45));

  let breakTicksApplied = 0;
  let cappedByFloor = false;

  if (target.bossShieldActive) {
    shielded = true;
    breakTicksApplied = Math.min(Math.max(1, target.bossShieldHitsLeft || 1), Math.max(1, breakTicks));
    mitigation = typeof target.bossShieldMitigation === 'number' ? target.bossShieldMitigation : 0.60;
    dmg = Math.max(minDmg, Math.round(dmg * (1 - mitigation)));
    const floor = target.bossShieldHpFloor || Math.ceil(target.maxHp * 0.66);
    const hitsAfter = Math.max(0, (target.bossShieldHitsLeft || 1) - breakTicks);
    target.bossShieldHitsLeft = hitsAfter;

    if (target.hp > floor) {
      const willBreak = hitsAfter <= 0 || (target.hp - dmg) <= floor;
      if (willBreak) {
        // v47：破盾當擊允許穿透 66% 護盾線（僅保護二階閾值不被跳過），避免卡在鎖血線+1 時只打 1 傷
        const safeBreakFloor = (!target.bossPhase2Triggered && target.bossPhase2Ready)
          ? Math.min(floor, phase2Threshold + 1)
          : (target.bossPhase2Triggered ? Math.min(floor, Math.max(1, Math.floor(target.maxHp * 0.15))) : 0);
        const rawNext = target.hp - dmg;
        const nextHp = Math.max(safeBreakFloor, rawNext);
        cappedByFloor = rawNext < safeBreakFloor;
        dmg = Math.max(minDmg, target.hp - nextHp);
        target.hp = nextHp;
        shieldBrokenNow = true;
      } else {
        target.hp = Math.max(floor, target.hp - dmg);
      }
    } else {
      target.hp = Math.max(0, target.hp - dmg);
      if (hitsAfter <= 0) {
        shieldBrokenNow = true;
      }
    }

    if (shieldBrokenNow) {
      const brokenShieldName = target.bossPhase2Triggered ? '激昂護盾' : '鐵壁護盾';
      target.bossShieldActive = false;
      target.bossShieldMitigation = 0;
      target.bossShieldHitsLeft = 0;
      target.bossShieldBrokenRound = state.round;
      if (typeof RetroSFX !== 'undefined' && typeof RetroSFX.shieldBreakHorn === 'function') {
        RetroSFX.shieldBreakHorn();
      } else {
        RetroSFX.debuff();
      }
      if (typeof triggerShieldBreakFlash === 'function') triggerShieldBreakFlash(target.name);
      triggerScreenShake();
      spawnFloatingText(target.id, '🛡 破防!', 'crit');
      triggerCenterFx('破盾！', 'crit');
      postLogs.push({
        text: `💥 【${target.name}】${brokenShieldName}碎裂（破防生效）！接續攻擊全額命中、不再套用護盾減傷！`,
        type: 'crit'
      });
    }
  } else if (
    target.bossPhase2Ready &&
    !target.bossPhase2Triggered &&
    hpBefore > phase2Threshold &&
    (hpBefore - dmg) <= phase2Threshold
  ) {
    // 嚴格依宣告閾值（<= 50% HP）觸發二階血戰狂怒，絕不於 >50%（如 56.6%）提前觸發
    const nextHp = Math.max(phase2Floor, hpBefore - dmg);
    dmg = Math.max(minDmg, hpBefore - nextHp);
    target.hp = nextHp;
    const hpPctNow = Math.round((target.hp / Math.max(1, target.maxHp)) * 100);
    const isDailyCtxP2 = state.battleContext === 'daily';
    const isShuraDailyP2 = isDailyCtxP2 && state.dailyTrialTier === 'shura';
    const dailyModP2 = getActiveDailyModifier();
    const extraP2 = (dailyModP2 && dailyModP2.extraP2Shield) ? dailyModP2.extraP2Shield : 0;
    const isCh1Light = Boolean(target.id === 'bakukoshin' && state.battleContext !== 'elite' && !isDailyCtxP2 && v2Prefs.difficulty !== 'hard');
    const p2Hits = isDailyCtxP2
      ? (isShuraDailyP2 ? 5 : 4) + extraP2
      : ((v2Prefs.difficulty === 'kid' ? 2 : 4) + (v2Prefs.difficulty === 'hard' ? 1 : 0));
    const p2Mit = isShuraDailyP2 ? 0.56 : (isCh1Light ? 0.48 : 0.52);
    target.bossPhase2Ready = false;
    target.bossPhase2Triggered = true;
    target.bossPhase2Reason = `HP≤50%（${target.hp}/${target.maxHp}・${hpPctNow}%）`;
    target.bossShieldActive = true;
    target.bossShieldMitigation = p2Mit;
    target.bossShieldHitsLeft = p2Hits;
    target.bossShieldHpFloor = Math.ceil(target.maxHp * (isShuraDailyP2 ? 0.28 : (isDailyCtxP2 ? 0.25 : (v2Prefs.difficulty === 'kid' ? 0.14 : 0.25))));
    phase2Triggered = true;
    adjustMorale(target, isShuraDailyP2 ? 20 : 15);
    RetroSFX.alarm();
    RetroSFX.setRageIntensity(true);
    triggerScreenShake();
    spawnFloatingText(target.id, '🔥 二階狂怒!', 'crit');
    triggerCenterFx('二階狂怒！', 'fire');
    postLogs.push({
      text: `🔥 【${target.name}】HP 跌破 50%（${target.hp}/${target.maxHp}・${hpPctNow}%），觸發二階「血戰狂怒」（激昂護盾 ${p2Hits} 擊減傷 ${Math.round(p2Mit * 100)}%・士氣 +${isShuraDailyP2 ? 20 : 15}）！`,
      type: 'crit'
    });
    if (typeof InstinctSparkSystem !== 'undefined') {
      InstinctSparkSystem.spawnOnBossPhase2(target);
    }
    const isHardCampaignBossP2 = !isDailyCtxP2 && isHardCampaignBossContext();
    if (isShuraDailyP2 || isHardCampaignBossP2) {
      const waveRatio = isShuraDailyP2 ? 0.20 : 0.14;
      const wavePct = Math.round(waveRatio * 100);
      getLiving(state.allies).forEach((al) => {
        const rawWave = Math.round(al.maxHp * waveRatio * (al.isGuarding ? 0.5 : 1));
        const dealt = Math.max(1, Math.min(al.hp - 1, rawWave));
        if (dealt > 0) {
          al.hp = Math.max(1, al.hp - dealt);
          triggerUnitAnimation(al.id, 'is-hit', 360);
          spawnFloatingText(al.id, `🌊 -${dealt}`, 'damage');
          updateUnitRowDom(al);
        }
      });
      postLogs.push({
        text: `🌊 【${target.name}】震盪波橫掃全軍（全體損兵 ${wavePct}%，固守減半）！`,
        type: 'enemy'
      });
    }
    if (isShuraDailyP2 && !state.enemyFormationId && !state.enemyFormationRedeployed && typeof DailyTrialEngine !== 'undefined') {
      const tRef = DailyTrialEngine.buildTrial(state.dailyTrialDateKey, state.dailyTrialTier || 'standard');
      if (tRef && tRef.enemyFormationId && ENEMY_FORMATIONS[tRef.enemyFormationId]) {
        state.enemyFormationId = tRef.enemyFormationId;
        state.enemyFormationHitsOnCounter = 0;
        state.enemyFormationRedeployed = true;
        postLogs.push({
          text: `🚩 【${target.name}】重整陣勢，再次展開【${ENEMY_FORMATIONS[tRef.enemyFormationId].name}】！`,
          type: 'enemy'
        });
      }
    }
  } else {
    // 破防狀態（無護盾）：100% 全額受擊，無任何殘留護盾減傷
    target.hp = Math.max(0, target.hp - dmg);
  }

  return {
    damage: dmg,
    shielded,
    shieldBrokenNow,
    breakTicksApplied,
    shieldHitsLeft: target.bossShieldHitsLeft || 0,
    cappedByFloor,
    r1Guard: false,
    enemyGuarded,
    routingBonus,
    phase2Triggered,
    mitigation,
    postLogs
  };
}

function checkRoutingMinionsAutoSurrender() {
  // v62 P1-1：全殲型戰役事件關（如 Ch.6 斷糧覺醒）嚴禁以斬將潰逃繞過全殲勝利條件
  if (state.tacticalEvent && state.tacticalEvent.winCondition === 'eliminate_all') return false;
  const hasLivingBoss = state.enemies.some((e) => e.hp > 0 && (e.isBossUnit || resolveBossVisual(e)));
  if (hasLivingBoss) return false;
  const livingMinions = state.enemies.filter((e) => e.hp > 0 && e.isRouting);
  if (livingMinions.length === 0) return false;

  const totalHp = livingMinions.reduce((sum, m) => sum + m.hp, 0);
  const totalMax = Math.max(1, livingMinions.reduce((sum, m) => sum + m.maxHp, 0));
  const hpRatio = totalHp / totalMax;
  if (state.battleContext === 'daily') {
    if (state.dailyTrialTier === 'shura') return false;
    if (!(livingMinions.length === 1 && hpRatio <= 0.38)) return false;
  } else if (v2Prefs.difficulty === 'hard') {
    // v62 P2-2：千人將斬將後加速清場（1 殘兵 <= 50% 或 <= 2 殘兵 <= 38% 即潰逃收尾）
    if (!((livingMinions.length === 1 && hpRatio <= 0.50) || (livingMinions.length <= 2 && hpRatio <= 0.38))) return false;
  } else if (v2Prefs.difficulty === 'normal') {
    if (!(livingMinions.length <= 2 && hpRatio <= 0.52)) return false;
  } else {
    const shouldRout = livingMinions.length <= 2
      || hpRatio <= 0.48
      || livingMinions.every((m) => m.morale <= 45);
    if (!shouldRout) return false;
  }

  livingMinions.forEach((m) => {
    m.hp = 0;
    spawnFloatingText(m.id, '望風潰逃!', 'morale-down');
    updateUnitRowDom(m);
  });
  triggerCenterFx('全線潰逃！', 'crit');
  addLog('🏳 敵軍群龍無首、殘兵望風潰逃！加速收尾大勝！', 'crit');
  ensureValidLockedTarget();
  return true;
}

function handleBossFallCollapse(fallenUnit) {
  if (!fallenUnit || fallenUnit.side !== 'enemy') return false;
  const wasBoss = Boolean(fallenUnit.isBossUnit || resolveBossVisual(fallenUnit));
  if (!wasBoss) {
    return checkRoutingMinionsAutoSurrender();
  }
  if (typeof BattleVfxEngine !== 'undefined') {
    BattleVfxEngine.triggerBossSlayFreeze(fallenUnit);
  }
  if (state.enemyFormationId) {
    const brokenForm = getEnemyFormation();
    state.enemyFormationId = null;
    state.enemyFormationHitsOnCounter = 0;
    if (brokenForm) {
      addLog(`🚩 主將陣亡，敵軍【${brokenForm.name}】隨即瓦解！`, 'crit');
    }
  }
  const livingMinions = state.enemies.filter((e) => e.hp > 0 && e.id !== fallenUnit.id && !(e.isBossUnit || resolveBossVisual(e)));
  if (livingMinions.length === 0) return false;

  const isEliminateAllEvent = Boolean(state.tacticalEvent && state.tacticalEvent.winCondition === 'eliminate_all');
  // v62 P2-2：非全殲事件關斬將後，殘兵士氣崩盤（-40）且立即潰逃折損 22% 現有兵力（保底 1 HP），大幅縮短清場拖沓
  livingMinions.forEach((m) => {
    adjustMorale(m, isEliminateAllEvent ? -25 : -40);
    m.isRouting = true;
    if (!isEliminateAllEvent && m.hp > 1) {
      const shockLoss = Math.max(1, Math.round(m.hp * 0.22));
      m.hp = Math.max(1, m.hp - shockLoss);
      spawnFloatingText(m.id, `潰逃 -${shockLoss}`, 'morale-down');
    } else {
      spawnFloatingText(m.id, '士氣潰散!', 'morale-down');
    }
    triggerUnitAnimation(m.id, 'is-debuffed', 400);
    updateUnitRowDom(m);
  });
  RetroSFX.debuff();
  if (isEliminateAllEvent) {
    addLog(`⚡ 主將【${fallenUnit.name}】陣亡！敵軍士氣動搖（-25・受擊 +75%），須依全殲條件徹底清光殘敵！`, 'crit');
    return false;
  }
  addLog(`⚡ 主將【${fallenUnit.name}】陣亡！敵軍軍心崩盤（士氣 -40・殘兵潰逃折損 22%・受擊 +75%）！`, 'crit');
  return checkRoutingMinionsAutoSurrender();
}

function calcNormalAttack(attacker, defender = null) {
  const rules = GAME_CONFIG.combat;
  const diff = getDifficultyCfg();
  const effectiveStr = attacker.str * (attacker.hp / attacker.maxHp);
  let dmg = effectiveStr * rules.attackScale;

  const allyFormation = getFormation();
  const enemyForm = getEnemyFormation();
  const terrainAura = getActiveTerrainAura();
  const atkLine = getUnitLinePos(attacker);
  const defLine = defender ? getUnitLinePos(defender) : 'front';
  let isCounterFormation = false;
  let isBaguaDeflect = false;
  let enemyFormMitigated = '';
  const tacticNotes = [];

  const activeStratBuff = (state.stratagemBuff && state.stratagemBuff.expiresRound === state.round) ? state.stratagemBuff : null;
  const hasDanceFocus = Boolean(attacker.side === 'ally' && activeStratBuff && activeStratBuff.id === 'dance_focus');
  const hasGreatRoar = Boolean(attacker.side === 'ally' && activeStratBuff && activeStratBuff.id === 'great_roar');

  dmg *= attacker.side === 'ally' ? allyFormation.atkMult : allyFormation.defMult;
  if (attacker.side === 'enemy') {
    if (enemyForm) dmg *= enemyForm.atkMult;
    if (state.battleContext === 'daily') {
      const dMod = getActiveDailyModifier();
      const baseDailyMult = state.dailyTrialTier === 'shura' ? 1.62 : 1.12;
      dmg *= (baseDailyMult + ((dMod && dMod.enemyDmgBonus) ? dMod.enemyDmgBonus : 0));
    } else if (state.battleContext === 'six_generals') {
      // 六將終局討伐維持專屬終局難度曲線（不受童子兵／千人將主線倍率稀釋或雙重加乘）
      dmg *= 1.0;
    } else {
      dmg *= diff.enemyDmgMult;
    }
    if (attacker.isRouting) dmg *= 0.7;
  } else if (enemyForm) {
    if (allyFormation.id === 'white_horse' && enemyForm.id === 'chongfang') {
      dmg *= 1.10;
      isCounterFormation = true;
    } else {
      dmg *= enemyForm.defMult;
      enemyFormMitigated = enemyForm.name;
      if (enemyForm.defMult < 1) {
        tacticNotes.push(`🚩${enemyForm.name}-${Math.round((1 - enemyForm.defMult) * 100)}%`);
      }
      if (enemyForm.id === 'bagua' && enemyForm.deflectChance > 0 && !hasDanceFocus && Math.random() < enemyForm.deflectChance) {
        dmg *= 0.45;
        isBaguaDeflect = true;
        tacticNotes.push('🌀八卦偏斜-55%');
      }
    }
  }

  // 提案 C：前排突進 (+10%) / 後排受前排掩護 (-18% 近戰傷) / 地形光環
  if (atkLine === 'front') {
    dmg *= 1.10;
    tacticNotes.push('前排+10%');
  }
  if (attacker.side === 'ally' && terrainAura) {
    if (terrainAura.allyAtkMult && terrainAura.allyAtkMult > 1) {
      dmg *= terrainAura.allyAtkMult;
      tacticNotes.push(`${terrainAura.icon}高地+${Math.round((terrainAura.allyAtkMult - 1) * 100)}%`);
    }
    if (terrainAura.cavFormMult && terrainAura.cavFormMult > 1 && (allyFormation.id === 'white_horse' || allyFormation.id === 'spearhead')) {
      dmg *= terrainAura.cavFormMult;
      tacticNotes.push(`${terrainAura.icon}原野騎陣+${Math.round((terrainAura.cavFormMult - 1) * 100)}%`);
    }
  }
  if (terrainAura && terrainAura.backAtkMult && terrainAura.backAtkMult > 1 && (atkLine === 'back' || attacker.icon === 'bow' || attacker.icon === 'archer')) {
    dmg *= terrainAura.backAtkMult;
    tacticNotes.push(`${terrainAura.icon}峽谷後排+${Math.round((terrainAura.backAtkMult - 1) * 100)}%`);
  }
  let sosuiPierceTriggered = false;
  let nakiExecTriggered = false;
  const attackerTrait = (attacker.side === 'ally') ? getHeroTraitDef(attacker.id) : null;
  if (defender) {
    const isSosuiBackPierce = Boolean(
      attackerTrait && attackerTrait.id === 'sosui' &&
      (defLine === 'back' || defender.icon === 'archer' || defender.icon === 'bow' || defender.icon === 'strategist')
    );
    if (isSosuiBackPierce) {
      sosuiPierceTriggered = true;
      dmg *= (1 + (attackerTrait.backlineDmgBonus || 0.22));
      tacticNotes.push('🐎騎兵切後排+22%');
    } else if (defLine === 'front' && terrainAura && terrainAura.frontDefMult && terrainAura.frontDefMult < 1) {
      dmg *= terrainAura.frontDefMult;
      tacticNotes.push(`${terrainAura.icon}城關前排-${Math.round((1 - terrainAura.frontDefMult) * 100)}%`);
    } else if (defLine === 'back' && attacker.icon !== 'bow' && attacker.icon !== 'archer') {
      const defTeam = defender.side === 'ally' ? state.allies : state.enemies;
      const hasLivingFront = Array.isArray(defTeam) && defTeam.some((u) => u && u.hp > 0 && u.id !== defender.id && getUnitLinePos(u, defTeam) === 'front');
      if (hasLivingFront) {
        dmg *= 0.82;
        tacticNotes.push('前排掩護-18%');
      }
    }
    if (attackerTrait && attackerTrait.id === 'shin' && (defender.isBossUnit || defender.isGeneral)) {
      dmg *= (1 + (attackerTrait.bossDmgBonus || 0.08));
      tacticNotes.push('🔥隊長直取主將+8%');
    }
    if (attackerTrait && attackerTrait.id === 'gakurai' && atkLine === 'front' && (defender.bossShieldActive || defender.isGuarding)) {
      dmg *= (1 + (attackerTrait.frontShieldDmgBonus || 0.18));
      tacticNotes.push('🦬飛麃重騎輾壓+18%');
    }
    if (attackerTrait && attackerTrait.id === 'naki') {
      const defIntent = (typeof EnemyIntentSystem !== 'undefined') ? EnemyIntentSystem.getIntent(defender.id) : null;
      const isVulnerable = (defender.hp / Math.max(1, defender.maxHp) <= (attackerTrait.execHpRatio || 0.55))
        || Boolean(defender.isBossUnit && !defender.bossShieldActive && defender.bossShieldBrokenRound > 0)
        || Boolean(defIntent && defIntent.type === 'stunned');
      if (isVulnerable) {
        nakiExecTriggered = true;
        dmg *= (1 + (attackerTrait.execDmgBonus || 0.30));
        tacticNotes.push('🗡游擊背刺斬+30%');
      }
    }
  }

  let isCharge = false;
  let isLowMorale = false;
  const isAllyAtk = attacker.side === 'ally';
  const promo = (isAllyAtk && state.battleContext !== 'daily' && state.battleContext !== 'boss_rush') ? getPromotionBonus() : null;
  const dailyMod = getActiveDailyModifier();
  const rushMod = getActiveRushModifiers();
  const masterBuildAtk = isAllyAtk ? getMasterRelicBuild() : null;
  const chargeThreshold = (promo && promo.chargeThreshold) ? promo.chargeThreshold : rules.chargeMoraleThreshold;

  if (isAllyAtk && dailyMod && dailyMod.allyStrMult) {
    dmg *= dailyMod.allyStrMult;
  }
  if (isAllyAtk && typeof TacticalEventSystem !== 'undefined') {
    const awkBonus = TacticalEventSystem.getAwakeningBonus();
    if (awkBonus > 0) {
      dmg *= (1 + awkBonus);
      tacticNotes.push(`🩸背水覺醒+${Math.round(awkBonus * 100)}%`);
    }
  }
  if (isAllyAtk && hasDanceFocus) {
    dmg *= (1 + (activeStratBuff.atkBonus || 0.18));
    tacticNotes.push('🌬巫舞凝神+18%');
  }
  if (isAllyAtk && hasGreatRoar) {
    dmg *= (1 + (activeStratBuff.atkBonus || 0.20));
    tacticNotes.push('👑怪鳥大軍令+20%');
  }
  if (isAllyAtk && rushMod.atkMultBonus > 0) {
    dmg *= (1 + rushMod.atkMultBonus);
    tacticNotes.push(`祝福+${Math.round(rushMod.atkMultBonus * 100)}%`);
  }
  if (isAllyAtk && atkLine === 'front' && rushMod.frontAtkBonus > 0) {
    dmg *= (1 + rushMod.frontAtkBonus);
    tacticNotes.push(`先鋒+${Math.round(rushMod.frontAtkBonus * 100)}%`);
  }
  if (!isAllyAtk && rushMod.defReduction > 0) {
    dmg *= Math.max(0.55, 1 - rushMod.defReduction);
    tacticNotes.push(`祝福減傷-${Math.round(rushMod.defReduction * 100)}%`);
  }

  if (attacker.morale >= chargeThreshold) {
    const terrainChargeChance = (isAllyAtk && terrainAura && terrainAura.chargeChanceBonus) ? terrainAura.chargeChanceBonus : 0;
    const activeWeather = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : null;
    const weatherChargeChance = (activeWeather && activeWeather.chargeChanceBonus) ? activeWeather.chargeChanceBonus : 0;
    const masterChargeChance = (masterBuildAtk && masterBuildAtk.chargeChanceBonus) ? masterBuildAtk.chargeChanceBonus : 0;
    const stratChargeChance = hasDanceFocus ? (activeStratBuff.chargeBonus || 0.30) : 0;
    const chance = Math.min(
      0.95,
      rules.chargeBaseChance + terrainChargeChance + weatherChargeChance + masterChargeChance + stratChargeChance + (attacker.morale - chargeThreshold) * rules.chargeBonusPerPoint
    );
    if (Math.random() < chance) {
      isCharge = true;
      const terrainChargeMult = (terrainAura && terrainAura.chargeDmgBonus) ? terrainAura.chargeDmgBonus : 0;
      const weatherCritMult = (activeWeather && activeWeather.critDmgBonus) ? activeWeather.critDmgBonus : 0;
      if (weatherCritMult > 0) tacticNotes.push(`${activeWeather.icon}濃霧暴傷+${Math.round(weatherCritMult * 100)}%`);
      const rushCritBonus = isAllyAtk ? (rushMod.critBonus || 0) : 0;
      dmg *= (rules.chargeMultiplier + (promo && promo.critBonus ? promo.critBonus : 0) + terrainChargeMult + weatherCritMult + rushCritBonus);
    }
  } else if (attacker.morale < rules.lowMoraleThreshold) {
    isLowMorale = true;
    dmg *= rules.lowMoraleMultiplier;
  }

  dmg *= randRange(rules.varianceMin, rules.varianceMax);
  return {
    damage: Math.max(rules.minDamage, Math.round(dmg)),
    isCharge,
    isLowMorale,
    isCounterFormation,
    isBaguaDeflect,
    enemyFormMitigated,
    tacticNotes,
    atkLine,
    sosuiPierceTriggered,
    nakiExecTriggered
  };
}

function triggerUnitAnimation(unitId, className, duration = 420) {
  const el = document.querySelector(`.unit-row[data-unit-id="${unitId}"]`);
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), duration);
}

// 16-bit 武將胸像 Cut-in 橫幅演出（支援單人奧義與提案 I 雙人連攜必殺特寫，遵守 reduced-motion）
const BattleCutin = (() => {
  let timer = null;
  let portraitSprite = null;
  let portraitSprite2 = null;
  let lastShownMs = 0;

  function hide() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
    if (portraitSprite) { portraitSprite.destroy(); portraitSprite = null; }
    if (portraitSprite2) { portraitSprite2.destroy(); portraitSprite2 = null; }
    if (DOM.battleCutinPortrait2) DOM.battleCutinPortrait2.classList.add('hidden');
    if (DOM.battleCutinBanner) {
      DOM.battleCutinBanner.classList.add('hidden');
      DOM.battleCutinBanner.classList.remove('is-fire', 'is-tactic', 'is-dual');
    }
  }

  function show({ charId = 'shin', title = '', shout = '', sub = '', theme = 'gold', force = false, durationMs = null } = {}) {
    if (!DOM.battleCutinBanner || !DOM.battleCutinPortrait) return false;
    const now = performance.now();
    if (!force && now - lastShownMs < 620) return false;
    lastShownMs = now;

    const lineCfg = (V2_CONFIG.cutinLines && (V2_CONFIG.cutinLines[charId] || V2_CONFIG.cutinLines.shin)) || { title: '飛信隊', shout: '必殺突擊！' };
    const presetKey = charId === 'allout' ? (isOukiActiveInParty() ? 'ouki' : 'shin') : charId;
    const preset = allyRosterPresets[presetKey] || allyRosterPresets.shin;

    if (timer !== null) { clearTimeout(timer); timer = null; }
    if (portraitSprite) { portraitSprite.destroy(); portraitSprite = null; }
    if (portraitSprite2) { portraitSprite2.destroy(); portraitSprite2 = null; }
    if (DOM.battleCutinPortrait2) DOM.battleCutinPortrait2.classList.add('hidden');

    DOM.battleCutinBanner.classList.remove('hidden', 'is-fire', 'is-tactic', 'is-dual');
    if (theme === 'fire') DOM.battleCutinBanner.classList.add('is-fire');
    else if (theme === 'tactic') DOM.battleCutinBanner.classList.add('is-tactic');

    if (DOM.battleCutinName) DOM.battleCutinName.textContent = title || lineCfg.title;
    if (DOM.battleCutinShout) DOM.battleCutinShout.textContent = shout || lineCfg.shout;
    if (DOM.battleCutinSub) DOM.battleCutinSub.textContent = sub || '奧義發動！';

    portraitSprite = new ShinVoxelSprite(DOM.battleCutinPortrait, {
      characterId: preset.id,
      preset,
      size: 64,
      autoSize: true,
      variant: 'bust',
      supersample: 1.4,
      maxScale: 2.2,
      maxBackingPx: 140,
      fpsLimit: 20
    });
    portraitSprite.setAnimState('attack');

    const defaultDur = prefersReducedMotion() ? 420 : (v2Prefs.battleSpeed === 2 ? 560 : 780);
    const dur = Number.isFinite(Number(durationMs)) && Number(durationMs) > 0 ? Number(durationMs) : defaultDur;
    DOM.battleCutinBanner.style.setProperty('--cutin-dur', `${dur}ms`);

    const band = DOM.battleCutinBanner.querySelector('.battle-cutin-band');
    if (band && !prefersReducedMotion()) {
      band.style.animation = 'none';
      void band.offsetWidth;
      band.style.animation = '';
    }

    timer = setTimeout(() => hide(), dur);
    return true;
  }

  function showDual({ charId1 = 'shin', charId2 = 'kyokai', title = '', shout = '', sub = '', theme = 'dual', durationMs = null } = {}) {
    if (!DOM.battleCutinBanner || !DOM.battleCutinPortrait || !DOM.battleCutinPortrait2) {
      return show({ charId: charId1, title, shout, sub, theme: theme === 'fire' ? 'fire' : 'gold', force: true, durationMs });
    }
    lastShownMs = performance.now();
    const preset1 = allyRosterPresets[charId1] || allyRosterPresets.shin;
    const preset2 = allyRosterPresets[charId2] || allyRosterPresets.kyokai;

    if (timer !== null) { clearTimeout(timer); timer = null; }
    if (portraitSprite) { portraitSprite.destroy(); portraitSprite = null; }
    if (portraitSprite2) { portraitSprite2.destroy(); portraitSprite2 = null; }

    DOM.battleCutinBanner.classList.remove('hidden', 'is-fire', 'is-tactic', 'is-dual');
    DOM.battleCutinBanner.classList.add('is-dual');
    if (theme === 'fire') DOM.battleCutinBanner.classList.add('is-fire');
    DOM.battleCutinPortrait2.classList.remove('hidden');

    if (DOM.battleCutinName) DOM.battleCutinName.textContent = title || `${preset1.name} × ${preset2.name}｜羈絆連攜必殺`;
    if (DOM.battleCutinShout) DOM.battleCutinShout.textContent = shout || '飛信連攜・破軍！';
    if (DOM.battleCutinSub) DOM.battleCutinSub.textContent = sub || '必破 2 層護盾・斷招反制！';

    portraitSprite = new ShinVoxelSprite(DOM.battleCutinPortrait, {
      characterId: preset1.id,
      preset: preset1,
      size: 64,
      autoSize: true,
      variant: 'bust',
      supersample: 1.4,
      maxScale: 2.2,
      maxBackingPx: 140,
      fpsLimit: 20
    });
    portraitSprite2 = new ShinVoxelSprite(DOM.battleCutinPortrait2, {
      characterId: preset2.id,
      preset: preset2,
      size: 64,
      autoSize: true,
      variant: 'bust',
      supersample: 1.4,
      maxScale: 2.2,
      maxBackingPx: 140,
      fpsLimit: 20
    });
    portraitSprite.setAnimState('attack');
    portraitSprite2.setAnimState('attack');

    const defaultDur = prefersReducedMotion() ? 520 : (v2Prefs.battleSpeed === 2 ? 780 : 1120);
    const dur = Number.isFinite(Number(durationMs)) && Number(durationMs) > 0 ? Number(durationMs) : defaultDur;
    DOM.battleCutinBanner.style.setProperty('--cutin-dur', `${dur}ms`);

    const band = DOM.battleCutinBanner.querySelector('.battle-cutin-band');
    if (band && !prefersReducedMotion()) {
      band.style.animation = 'none';
      void band.offsetWidth;
      band.style.animation = '';
    }

    timer = setTimeout(() => hide(), dur);
    return true;
  }

  return { show, showDual, hide, isVisible: () => Boolean(DOM.battleCutinBanner && !DOM.battleCutinBanner.classList.contains('hidden')) };
})();
window[GAME_CONFIG.namespace].BattleCutin = BattleCutin;

// 提案 L：戰場像素粒子特效層＋Boss 討取慢動作閃切定格（純記憶體、閒置自動停 rAF、背景零排程、遵守 reduced-motion）
const BattleVfxEngine = (() => {
  const MAX_PARTICLES = 90;
  const particles = [];
  const rings = [];
  let rafId = null;
  let lastTs = 0;
  let koTimer = null;
  let burstsTotal = 0;
  let bossSlaysTotal = 0;
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;

  function syncCanvasSize() {
    const cvs = DOM.battleVfxCanvas;
    const host = DOM.battleScreen;
    if (!cvs || !host) return false;
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    const nextDpr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    if (viewW !== w || viewH !== h || dpr !== nextDpr) {
      viewW = w;
      viewH = h;
      dpr = nextDpr;
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    return true;
  }

  function getUnitCenter(unitId) {
    const host = DOM.battleScreen;
    if (!host) return { x: 180, y: 120 };
    const hr = host.getBoundingClientRect();
    const el = unitId ? document.querySelector(`.unit-row[data-unit-id="${unitId}"]`) : null;
    if (el) {
      const er = el.getBoundingClientRect();
      return {
        x: er.left - hr.left + er.width * 0.42,
        y: er.top - hr.top + er.height * 0.5
      };
    }
    return { x: hr.width * 0.5, y: hr.height * 0.42 };
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function clear() {
    stopLoop();
    particles.length = 0;
    rings.length = 0;
    if (koTimer !== null) { clearTimeout(koTimer); koTimer = null; }
    if (DOM.bossKoOverlay) DOM.bossKoOverlay.classList.add('hidden');
    const cvs = DOM.battleVfxCanvas;
    if (cvs) {
      const c = cvs.getContext('2d');
      if (c) c.clearRect(0, 0, cvs.width, cvs.height);
    }
  }

  function renderFrame(dt) {
    const cvs = DOM.battleVfxCanvas;
    if (!cvs) return;
    const c = cvs.getContext('2d');
    if (!c) return;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, viewW, viewH);

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const rg = rings[i];
      rg.age += dt;
      if (rg.age >= rg.life) { rings.splice(i, 1); continue; }
      const p = rg.age / rg.life;
      const rad = rg.r0 + (rg.r1 - rg.r0) * (1 - (1 - p) * (1 - p));
      c.globalAlpha = Math.max(0, 1 - p);
      c.strokeStyle = rg.color;
      c.lineWidth = Math.max(1, 3 * (1 - p));
      c.beginPath();
      c.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      c.stroke();
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) { particles.splice(i, 1); continue; }
      pt.vx *= pt.drag;
      pt.vy = pt.vy * pt.drag + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const alpha = Math.max(0, 1 - pt.age / pt.life);
      c.globalAlpha = alpha;
      c.fillStyle = pt.color;
      const sz = Math.max(2, Math.round(pt.size * (0.55 + 0.45 * alpha)));
      c.fillRect(Math.round(pt.x - sz * 0.5), Math.round(pt.y - sz * 0.5), sz, sz);
    }
    c.restore();
  }

  function tick(ts) {
    if (document.hidden || state.gamePhase !== 'battle' || (particles.length === 0 && rings.length === 0)) {
      stopLoop();
      if (particles.length === 0 && rings.length === 0 && DOM.battleVfxCanvas) {
        const c = DOM.battleVfxCanvas.getContext('2d');
        if (c) c.clearRect(0, 0, DOM.battleVfxCanvas.width, DOM.battleVfxCanvas.height);
      }
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    renderFrame(dt);
    rafId = requestAnimationFrame(tick);
  }

  function burst(unitId, kind = 'slash') {
    if (state.gamePhase !== 'battle' || document.hidden) return false;
    burstsTotal += 1;
    if (prefersReducedMotion()) return false;
    if (!syncCanvasSize()) return false;

    const { x, y } = getUnitCenter(unitId);
    const presets = {
      slash:        { count: 10, colors: ['#ffe885', '#ffffff', '#4de3ff'], speed: [70, 180], gravity: 180, size: [3, 5], life: [0.24, 0.38] },
      crit:         { count: 22, colors: ['#ffd84d', '#ff6b4a', '#ffffff'], speed: [110, 260], gravity: 210, size: [4, 7], life: [0.32, 0.52], ring: '#ffd84d' },
      fire:         { count: 24, colors: ['#ff4500', '#ff9922', '#ffe066'], speed: [55, 175], gravity: -220, size: [4, 7], life: [0.35, 0.62], ring: '#ff6b35' },
      shield_break: { count: 26, colors: ['#4de3ff', '#b8f4ff', '#ffd84d'], speed: [120, 290], gravity: 320, size: [4, 7], life: [0.38, 0.64], ring: '#4de3ff' },
      interrupt:    { count: 26, colors: ['#54f078', '#ffd84d', '#ffffff'], speed: [115, 270], gravity: 140, size: [4, 6], life: [0.34, 0.56], ring: '#54f078' },
      bond:         { count: 38, colors: ['#ffd84d', '#ff5440', '#4de3ff', '#ffffff'], speed: [130, 320], gravity: 170, size: [4, 8], life: [0.42, 0.72], ring: '#ffd84d' },
      heal:         { count: 14, colors: ['#54f078', '#a6ffbe', '#ffffff'], speed: [30, 95], gravity: -160, size: [3, 5], life: [0.36, 0.60] }
    };
    const cfg = presets[kind] || presets.slash;
    if (cfg.ring) {
      rings.push({ x, y, r0: 8, r1: kind === 'bond' ? 88 : 56, life: kind === 'bond' ? 0.42 : 0.32, age: 0, color: cfg.ring });
    }
    for (let i = 0; i < cfg.count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(cfg.speed[0], cfg.speed[1]);
      particles.push({
        x: x + randRange(-14, 14),
        y: y + randRange(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'fire' || kind === 'heal' ? 35 : 20),
        gravity: cfg.gravity,
        drag: 0.94,
        size: randRange(cfg.size[0], cfg.size[1]),
        life: randRange(cfg.life[0], cfg.life[1]),
        age: 0,
        color: cfg.colors[i % cfg.colors.length]
      });
    }
    while (particles.length > MAX_PARTICLES) particles.shift();
    if (rafId === null) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
    return true;
  }

  function triggerBossSlayFreeze(bossUnit) {
    if (!bossUnit || state.gamePhase !== 'battle') return false;
    bossSlaysTotal += 1;
    const v23T = getV23Text();
    const curLangKo = MuseCopy.getLang();
    const locBossNameKo = curLangKo === 'zh' ? bossUnit.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(bossUnit.name, curLangKo) : bossUnit.name);
    if (DOM.bossKoStamp) DOM.bossKoStamp.textContent = v23T.bossSlainStamp || '討取！';
    if (DOM.bossKoSub) DOM.bossKoSub.textContent = `${locBossNameKo} ${v23T.bossSlainSub || '討伐成功！'}`;
    if (DOM.bossKoOverlay) {
      DOM.bossKoOverlay.classList.remove('hidden');
      if (!prefersReducedMotion()) {
        DOM.bossKoOverlay.style.animation = 'none';
        void DOM.bossKoOverlay.offsetWidth;
        DOM.bossKoOverlay.style.animation = '';
      }
    }
    burst(bossUnit.id, 'bond');
    RetroSFX.playDuelHit(true);
    triggerScreenShake();
    triggerHaptic([35, 30, 55]);
    if (typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHighlight('🔥', `${v23T.bossSlainStamp} ${bossUnit.name}`);
    }
    if (koTimer !== null) clearTimeout(koTimer);
    const dur = prefersReducedMotion() ? 260 : (v2Prefs.battleSpeed === 2 ? 400 : 580);
    koTimer = setTimeout(() => {
      koTimer = null;
      if (DOM.bossKoOverlay) DOM.bossKoOverlay.classList.add('hidden');
    }, dur);
    return true;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
  });

  return {
    burst,
    triggerBossSlayFreeze,
    clear,
    resize: syncCanvasSize,
    getStatus: () => ({
      running: rafId !== null,
      particleCount: particles.length,
      koVisible: Boolean(DOM.bossKoOverlay && !DOM.bossKoOverlay.classList.contains('hidden')),
      burstsTotal,
      bossSlaysTotal
    })
  };
})();
window[GAME_CONFIG.namespace].BattleVfxEngine = BattleVfxEngine;

let _shieldBreakFlashTimer = null;
let _duelClashFxTimer = null;

function triggerShieldBreakFlash(targetName = '') {
  if (!DOM.shieldBreakFlash) return false;
  const l = MuseCopy.getLang();
  const locTarget = targetName
    ? (l === 'zh' ? targetName : (typeof replaceV34Entities === 'function' ? replaceV34Entities(targetName, l) : targetName))
    : '';
  const baseTag = l === 'en' ? '⚡ SHIELD BREAK!' : l === 'ja' ? '⚡ 破防一閃！' : l === 'ko' ? '⚡ 파방 일섬!' : '⚡ 破防一閃！';
  if (DOM.shieldBreakFlashLabel) {
    DOM.shieldBreakFlashLabel.textContent = locTarget ? `${baseTag} ${locTarget}` : baseTag;
  }
  DOM.shieldBreakFlash.classList.remove('hidden');
  if (!prefersReducedMotion()) {
    DOM.shieldBreakFlash.style.animation = 'none';
    void DOM.shieldBreakFlash.offsetWidth;
    DOM.shieldBreakFlash.style.animation = '';
  }
  if (_shieldBreakFlashTimer !== null) clearTimeout(_shieldBreakFlashTimer);
  const dur = prefersReducedMotion() ? 240 : (v2Prefs.battleSpeed === 2 ? 380 : 560);
  _shieldBreakFlashTimer = setTimeout(() => {
    _shieldBreakFlashTimer = null;
    if (DOM.shieldBreakFlash) DOM.shieldBreakFlash.classList.add('hidden');
  }, dur);
  return true;
}

function triggerDuelClashFx(outcome = 'draw', moveLabel = '') {
  if (!DOM.duelClashFx) return false;
  const l = MuseCopy.getLang();
  const safeOut = outcome === 'player' || outcome === 'enemy' ? outcome : 'draw';
  const calloutMap = {
    player: l === 'en' ? '⚡ DOMINANT STRIKE!' : l === 'ja' ? '⚡ 一閃圧倒！' : l === 'ko' ? '⚡ 일섬 압도!' : '⚡ 一閃壓制！',
    enemy: l === 'en' ? '🔥 COUNTERED!' : l === 'ja' ? '🔥 敵将猛反撃！' : l === 'ko' ? '🔥 적장 맹반격!' : '🔥 敵將壓制！',
    draw: l === 'en' ? '⚔ STEEL CLASH!' : l === 'ja' ? '⚔ 兵刃激突！' : l === 'ko' ? '⚔ 칼날 격돌!' : '⚔ 兵刃激撞！'
  };
  DOM.duelClashFx.dataset.outcome = safeOut;
  if (DOM.duelClashCallout) {
    DOM.duelClashCallout.textContent = moveLabel ? `${calloutMap[safeOut]} ${moveLabel}` : calloutMap[safeOut];
  }
  DOM.duelClashFx.classList.remove('hidden');
  if (!prefersReducedMotion()) {
    DOM.duelClashFx.style.animation = 'none';
    void DOM.duelClashFx.offsetWidth;
    DOM.duelClashFx.style.animation = '';
  }
  if (_duelClashFxTimer !== null) clearTimeout(_duelClashFxTimer);
  const dur = prefersReducedMotion() ? 220 : 480;
  _duelClashFxTimer = setTimeout(() => {
    _duelClashFxTimer = null;
    if (DOM.duelClashFx) DOM.duelClashFx.classList.add('hidden');
  }, dur);
  return true;
}

/* =======================================================================
   v26（v3.0 第一彈）：即時體素交鋒舞台 BattleClashStage（閒置自動停 rAF、背景零排程）
   ======================================================================= */
const BattleClashStage = (() => {
  let rafId = null;
  let viewW = 160;
  let viewH = 128;
  let dpr = 1;
  let roBound = false;
  const spriteCache = new Map();
  let standbyAllyId = 'shin';
  let standbyEnemyKey = 'bakukoshin';
  let activeAnim = null;
  let playedCount = 0;

  function resolveUnitSpriteKey(unit, side) {
    if (!unit) return side === 'enemy' ? 'bakukoshin' : 'shin';
    if (side === 'ally') {
      return allyRosterPresets[unit.id] ? unit.id : 'shin';
    }
    const bossSig = resolveBossVisual(unit);
    if (bossSig) return `boss:${bossSig.key || unit.bossKey || unit.id}`;
    if (unit.lieutenantPreset && (enemyRosterPresets[unit.lieutenantPreset] || allyRosterPresets[unit.lieutenantPreset])) {
      return `lt:${unit.lieutenantPreset}`;
    }
    if (enemyRosterPresets[unit.id]) return `en:${unit.id}`;
    if (allyRosterPresets[unit.id]) return `al:${unit.id}`;
    return 'en:bakukoshin';
  }

  function getOrCreateSprite(key, side) {
    const cacheKey = `${side}:${key}`;
    const existing = spriteCache.get(cacheKey);
    if (existing && !existing.destroyed) return existing;

    let basePreset = null;
    if (side === 'ally') {
      basePreset = allyRosterPresets[key] || allyRosterPresets.shin;
    } else if (key.startsWith('boss:')) {
      const bKey = key.slice(5);
      basePreset = getBossVoxelPreset(BOSS_VISUAL_SIGNATURES[bKey] || bKey);
    } else if (key.startsWith('lt:')) {
      const ltId = key.slice(3);
      basePreset = enemyRosterPresets[ltId] || allyRosterPresets[ltId];
    } else if (key.startsWith('en:')) {
      basePreset = enemyRosterPresets[key.slice(3)];
    } else if (key.startsWith('al:')) {
      basePreset = allyRosterPresets[key.slice(3)];
    } else {
      basePreset = enemyRosterPresets[key] || allyRosterPresets[key] || enemyRosterPresets.bakukoshin;
    }
    if (!basePreset) basePreset = side === 'ally' ? allyRosterPresets.shin : enemyRosterPresets.bakukoshin;
    // 戰場左敵右我：左方敵軍需朝右 (-1)、右方我軍需朝左 (+1)，面對面交鋒
    const preset = { ...basePreset, facing: side === 'ally' ? 1 : -1 };
    const sp = new ShinVoxelSprite(null, {
      characterId: preset.id,
      preset,
      size: 64,
      autoSize: false,
      variant: 'row',
      supersample: 1.35,
      maxScale: 2.0,
      maxBackingPx: 96,
      fpsLimit: 12
    });
    if (spriteCache.size > 24) {
      const firstKey = spriteCache.keys().next().value;
      const old = spriteCache.get(firstKey);
      if (old && !old.destroyed) old.destroy();
      spriteCache.delete(firstKey);
    }
    spriteCache.set(cacheKey, sp);
    return sp;
  }

  function resizeCanvas() {
    const cvs = DOM.battleClashCanvas;
    const wrap = DOM.battleClashWrap;
    if (!cvs || !wrap) return false;
    const r = wrap.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.round(r.width);
    viewH = Math.round(r.height);
    const bw = Math.max(1, Math.round(viewW * dpr));
    const bh = Math.max(1, Math.round(viewH * dpr));
    if (cvs.width !== bw || cvs.height !== bh) {
      cvs.width = bw;
      cvs.height = bh;
    }
    return true;
  }

  function getBackdropPalette() {
    const terr = String(state.currentBattleTerrain || '');
    if (/洛陽|城|關|壁|垛/.test(terr)) {
      return { skyTop: '#0d0c1f', skyBot: '#38202c', hill: '#1c1728', ground: '#2d2522', road: '#463932', kind: 'wall' };
    }
    if (/峽|谷|山/.test(terr)) {
      return { skyTop: '#0b1826', skyBot: '#2d323e', hill: '#172330', ground: '#2a261f', road: '#443a2c', kind: 'canyon' };
    }
    if (/林|森/.test(terr)) {
      return { skyTop: '#0a1c1c', skyBot: '#1d362d', hill: '#122820', ground: '#1c2b1c', road: '#393224', kind: 'forest' };
    }
    return { skyTop: '#0d152b', skyBot: '#462b2b', hill: '#192338', ground: '#262e1e', road: '#4a3a26', kind: 'hills' };
  }

  function drawBackdrop(ctx, w, h, progress) {
    const pal = getBackdropPalette();
    const horiz = Math.round(h * 0.62);
    const sg = ctx.createLinearGradient(0, 0, 0, horiz);
    sg.addColorStop(0, pal.skyTop);
    sg.addColorStop(1, pal.skyBot);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, horiz);

    ctx.fillStyle = pal.hill;
    if (pal.kind === 'wall') {
      const wallTop = Math.max(4, horiz - Math.round(h * 0.22));
      ctx.fillRect(0, wallTop + 5, w, horiz - wallTop - 5);
      for (let cx = 2; cx < w; cx += 14) {
        ctx.fillRect(cx, wallTop, 8, 6);
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0, horiz);
      ctx.lineTo(w * 0.22, horiz - h * 0.22);
      ctx.lineTo(w * 0.45, horiz - h * 0.08);
      ctx.lineTo(w * 0.72, horiz - h * 0.26);
      ctx.lineTo(w, horiz - h * 0.06);
      ctx.lineTo(w, horiz);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, horiz, w, h - horiz);
    ctx.fillStyle = pal.road;
    ctx.fillRect(0, horiz + Math.round((h - horiz) * 0.25), w, Math.max(6, Math.round((h - horiz) * 0.52)));

    const wId = (typeof WeatherAndEvents !== 'undefined' && WeatherAndEvents.getWeather)
      ? WeatherAndEvents.getWeather().id
      : 'clear';
    if (wId === 'rain') {
      ctx.strokeStyle = 'rgba(130, 200, 255, 0.34)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 10; i += 1) {
        const rx = ((i * 23 + progress * 90) % (w + 16)) - 8;
        const ry = ((i * 17 + progress * 120) % h);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 10);
        ctx.stroke();
      }
    } else if (wId === 'fog') {
      ctx.fillStyle = 'rgba(205, 222, 240, 0.14)';
      ctx.fillRect(0, horiz - 8, w, 14);
    } else if (wId === 'wind') {
      ctx.fillStyle = 'rgba(255, 196, 98, 0.42)';
      for (let i = 0; i < 6; i += 1) {
        const ex = (w - ((i * 31 + progress * 130) % (w + 20)));
        const ey = 8 + ((i * 19) % Math.max(12, h - 14));
        ctx.fillRect(ex, ey, 3, 2);
      }
    }
  }

  function drawFrame(nowMs) {
    if (!DOM.battleClashCanvas || state.gamePhase !== 'battle') return;
    if (!resizeCanvas()) return;
    const ctx = DOM.battleClashCanvas.getContext('2d');
    if (!ctx) return;

    const w = viewW;
    const h = viewH;
    const compact = h < 42;
    const reduced = prefersReducedMotion();
    const anim = activeAnim;
    let p = 0;
    if (anim) {
      p = clamp((nowMs - anim.startMs) / Math.max(120, anim.durMs), 0, 1);
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    drawBackdrop(ctx, w, h, p);

    const allyId = (anim && anim.allyId) || standbyAllyId;
    const enemyKey = (anim && anim.enemyKey) || standbyEnemyKey;
    const allySp = getOrCreateSprite(allyId, 'ally');
    const enemySp = getOrCreateSprite(enemyKey, 'enemy');

    const spriteSize = compact
      ? clamp(Math.round(h * 0.92), 20, 28)
      : clamp(Math.round(Math.min(w * 0.44, h * 0.56)), 32, 70);
    const baseY = compact ? Math.round(h * 0.92) : Math.round(h * 0.84);
    let ex = Math.round(w * 0.25);
    let ey = baseY;
    let ax = Math.round(w * 0.75);
    let ay = baseY;
    let enemyFlash = false;
    let allyFlash = false;

    if (anim && !reduced) {
      if (anim.type === 'ally_attack') {
        if (p < 0.35) {
          const k = p / 0.35;
          ax = Math.round(w * (0.75 - 0.36 * k));
          ay = baseY - Math.round(Math.sin(k * Math.PI) * (compact ? 4 : 12));
        } else if (p < 0.62) {
          ax = Math.round(w * 0.39);
          const recoil = Math.sin(((p - 0.35) / 0.27) * Math.PI);
          ex = Math.round(w * 0.25 - recoil * (compact ? 6 : 14));
          enemyFlash = (p < 0.52);
        } else {
          const k = (p - 0.62) / 0.38;
          ax = Math.round(w * (0.39 + 0.36 * k));
        }
      } else if (anim.type === 'enemy_attack') {
        if (p < 0.36) {
          const k = p / 0.36;
          ex = Math.round(w * (0.25 + 0.36 * k));
          ey = baseY - Math.round(Math.sin(k * Math.PI) * (compact ? 3 : 10));
        } else if (p < 0.68) {
          const sub = (p - 0.36) / 0.32;
          if (anim.parryResult === 'perfect') {
            ex = Math.round(w * (0.61 - 0.44 * sub));
            ax = Math.round(w * 0.72);
            enemyFlash = sub < 0.55;
          } else {
            ex = Math.round(w * 0.61);
            const recoil = Math.sin(sub * Math.PI);
            ax = Math.round(w * 0.75 + recoil * (compact ? 5 : 12));
            allyFlash = sub < 0.55;
          }
        } else {
          const k = (p - 0.68) / 0.32;
          ex = Math.round(w * (anim.parryResult === 'perfect' ? (0.17 + 0.08 * k) : (0.61 - 0.36 * k)));
        }
      } else if (anim.type === 'fire') {
        if (p > 0.25 && p < 0.82) {
          ex = Math.round(w * 0.25 + Math.sin(p * 42) * 3);
          enemyFlash = Math.floor(p * 16) % 2 === 0;
        }
      } else if (anim.type === 'awaken' || anim.type === 'dual_bond') {
        if (p < 0.45) {
          const k = p / 0.45;
          ax = Math.round(w * (0.75 - 0.38 * k));
          ay = baseY - Math.round(Math.sin(k * Math.PI) * (compact ? 4 : 14));
        } else if (p < 0.78) {
          ax = Math.round(w * 0.37);
          ex = Math.round(w * 0.25 - Math.sin(((p - 0.45) / 0.33) * Math.PI) * (compact ? 7 : 16));
          enemyFlash = p < 0.68;
        } else {
          const k = (p - 0.78) / 0.22;
          ax = Math.round(w * (0.37 + 0.38 * k));
        }
      }
    }

    if (anim && (anim.type === 'dual_bond' || anim.type === 'awaken') && p > 0.12 && p < 0.85) {
      ctx.fillStyle = anim.type === 'dual_bond' ? 'rgba(255, 216, 77, 0.20)' : 'rgba(77, 227, 255, 0.18)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = anim.type === 'dual_bond' ? 'rgba(255, 232, 128, 0.65)' : 'rgba(130, 240, 255, 0.6)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i += 1) {
        const sy = 6 + ((i * 21) % Math.max(14, h - 10));
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy - 4);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(ex, baseY, spriteSize * 0.34, Math.max(2, spriteSize * 0.1), 0, 0, Math.PI * 2);
    ctx.ellipse(ax, baseY, spriteSize * 0.34, Math.max(2, spriteSize * 0.1), 0, 0, Math.PI * 2);
    ctx.fill();

    if (enemySp && enemySp.canvas) {
      ctx.save();
      if (enemyFlash) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(enemySp.canvas, Math.round(ex - spriteSize * 0.5), Math.round(ey - spriteSize * 0.94), spriteSize, spriteSize);
      ctx.restore();
    }
    if (anim && anim.type === 'dual_bond' && anim.ally2Id) {
      const ally2Sp = getOrCreateSprite(anim.ally2Id, 'ally');
      if (ally2Sp && ally2Sp.canvas) {
        const a2x = Math.min(w - spriteSize * 0.35, ax + Math.round(spriteSize * 0.46));
        ctx.drawImage(ally2Sp.canvas, Math.round(a2x - spriteSize * 0.5), Math.round(ay - spriteSize * 0.92), Math.round(spriteSize * 0.92), Math.round(spriteSize * 0.92));
      }
    }
    if (allySp && allySp.canvas) {
      ctx.save();
      if (allyFlash) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(allySp.canvas, Math.round(ax - spriteSize * 0.5), Math.round(ay - spriteSize * 0.94), spriteSize, spriteSize);
      ctx.restore();
    }

    if (anim && p >= 0.30 && p <= 0.85) {
      const ep = (p - 0.30) / 0.55;
      if (anim.type === 'ally_attack' || anim.type === 'dual_bond') {
        ctx.save();
        ctx.strokeStyle = anim.isPerfect ? '#7ef6ff' : (anim.isCrit || anim.type === 'dual_bond' ? '#ffe066' : '#ffffff');
        ctx.lineWidth = anim.isPerfect ? 4 : (anim.isCrit ? 3.2 : 2.2);
        ctx.beginPath();
        ctx.arc(ex + spriteSize * 0.15, ey - spriteSize * 0.48, spriteSize * (0.35 + ep * 0.25), -1.1, 1.3);
        ctx.stroke();
        if (anim.isPerfect || anim.type === 'dual_bond') {
          ctx.strokeStyle = '#ffd84d';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(ex - spriteSize * 0.35, ey - spriteSize * 0.8);
          ctx.lineTo(ex + spriteSize * 0.42, ey - spriteSize * 0.15);
          ctx.stroke();
        }
        ctx.restore();
      } else if (anim.type === 'enemy_attack') {
        if (anim.parryResult === 'perfect' || anim.parryResult === 'good') {
          ctx.save();
          ctx.strokeStyle = anim.parryResult === 'perfect' ? '#68f2ff' : '#8ff5a5';
          ctx.lineWidth = anim.parryResult === 'perfect' ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.arc(ax - spriteSize * 0.26, ay - spriteSize * 0.45, spriteSize * (0.28 + ep * 0.42), Math.PI * 0.65, Math.PI * 1.35);
          ctx.stroke();
          if (anim.parryResult === 'perfect') {
            ctx.fillStyle = '#ffe875';
            for (let s = 0; s < 6; s += 1) {
              const ang = (s / 6) * Math.PI * 2 + ep * 2;
              const dist = 8 + ep * 24;
              ctx.fillRect(ax - spriteSize * 0.28 + Math.cos(ang) * dist, ay - spriteSize * 0.45 + Math.sin(ang) * dist, 3, 3);
            }
          }
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = anim.isHeavy ? '#ff4757' : '#ff9f43';
          ctx.lineWidth = anim.isHeavy ? 3.8 : 2.2;
          ctx.beginPath();
          ctx.arc(ax - spriteSize * 0.1, ay - spriteSize * 0.48, spriteSize * 0.38, Math.PI * 0.75, Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
        }
      } else if (anim.type === 'fire') {
        for (let i = 0; i < 5; i += 1) {
          const fx = ex - spriteSize * 0.45 + i * (spriteSize * 0.22);
          const fh = (spriteSize * 0.55 + Math.sin(ep * 12 + i) * 8) * (1 - ep * 0.35);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 108, 36, 0.85)' : 'rgba(255, 214, 72, 0.9)';
          ctx.fillRect(fx, baseY - fh, Math.max(4, spriteSize * 0.16), fh);
        }
      } else if (anim.type === 'awaken') {
        ctx.save();
        if (anim.branchId === 'tactician') {
          ctx.strokeStyle = '#54f078';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.52, spriteSize * (0.3 + ep * 0.7), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 232, 112, 0.88)';
          ctx.fillRect(ex - 5, 0, 10, baseY);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - 2, 0, 4, baseY);
        }
        ctx.restore();
      }
    } else if (anim && anim.type === 'guard') {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 227, 255, 0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ax, ay - spriteSize * 0.46, spriteSize * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (!compact) {
      ctx.fillStyle = 'rgba(255, 216, 77, 0.78)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VS', w * 0.5, Math.max(12, Math.round(h * 0.22)));
    }

    ctx.restore();
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(nowMs) {
    rafId = null;
    if (document.hidden || state.gamePhase !== 'battle') {
      activeAnim = null;
      return;
    }
    drawFrame(nowMs);
    if (activeAnim && (nowMs - activeAnim.startMs) < activeAnim.durMs) {
      rafId = requestAnimationFrame(tick);
    } else {
      activeAnim = null;
      drawFrame(nowMs);
    }
  }

  function startAnim(payload) {
    if (state.gamePhase !== 'battle' || document.hidden) return;
    playedCount += 1;
    activeAnim = {
      startMs: performance.now(),
      durMs: prefersReducedMotion() ? 220 : (v2Prefs.battleSpeed === 2 ? 400 : 580),
      ...payload
    };
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function syncStandby() {
    if (state.gamePhase !== 'battle') {
      stopLoop();
      activeAnim = null;
      return;
    }
    const activeAlly = (typeof getActiveAlly === 'function' ? getActiveAlly() : null) || getLiving(state.allies)[0] || state.allies[0];
    const lockedEnemy = (typeof getLockedEnemy === 'function' ? getLockedEnemy() : null) || getLiving(state.enemies)[0] || state.enemies[0];
    standbyAllyId = resolveUnitSpriteKey(activeAlly, 'ally');
    standbyEnemyKey = resolveUnitSpriteKey(lockedEnemy, 'enemy');
    if (!roBound && typeof ResizeObserver !== 'undefined' && DOM.battleClashWrap) {
      roBound = true;
      const ro = new ResizeObserver(() => {
        if (state.gamePhase === 'battle' && !activeAnim) drawFrame(performance.now());
      });
      ro.observe(DOM.battleClashWrap);
    }
    if (!activeAnim && !document.hidden) {
      drawFrame(performance.now());
    }
  }

  function playAllyAttack(ally, enemy, opts = {}) {
    startAnim({
      type: 'ally_attack',
      allyId: resolveUnitSpriteKey(ally, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy'),
      isCrit: Boolean(opts.isCrit),
      isPerfect: Boolean(opts.isPerfect)
    });
  }

  function playEnemyAttack(enemy, ally, opts = {}) {
    startAnim({
      type: 'enemy_attack',
      allyId: resolveUnitSpriteKey(ally, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy'),
      isHeavy: Boolean(opts.isHeavy),
      parryResult: opts.parryResult || 'miss'
    });
  }

  function playFire(enemy) {
    const ally = (typeof getActiveAlly === 'function' ? getActiveAlly() : null) || getLiving(state.allies)[0];
    startAnim({
      type: 'fire',
      allyId: resolveUnitSpriteKey(ally, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy')
    });
  }

  function playAwaken(branchId, ally, enemy) {
    startAnim({
      type: 'awaken',
      branchId: branchId || 'vanguard',
      allyId: resolveUnitSpriteKey(ally, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy'),
      durMs: prefersReducedMotion() ? 240 : (v2Prefs.battleSpeed === 2 ? 480 : 680)
    });
  }

  function playDualBond(ally1, ally2, enemy) {
    startAnim({
      type: 'dual_bond',
      allyId: resolveUnitSpriteKey(ally1, 'ally'),
      ally2Id: resolveUnitSpriteKey(ally2, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy'),
      durMs: prefersReducedMotion() ? 260 : (v2Prefs.battleSpeed === 2 ? 520 : 720)
    });
  }

  function playGuard(ally) {
    const enemy = (typeof getLockedEnemy === 'function' ? getLockedEnemy() : null) || getLiving(state.enemies)[0];
    startAnim({
      type: 'guard',
      allyId: resolveUnitSpriteKey(ally, 'ally'),
      enemyKey: resolveUnitSpriteKey(enemy, 'enemy'),
      durMs: 420
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
      activeAnim = null;
    } else if (state.gamePhase === 'battle') {
      syncStandby();
    }
  });

  return {
    syncStandby,
    playAllyAttack,
    playEnemyAttack,
    playFire,
    playAwaken,
    playDualBond,
    playGuard,
    stop: () => { stopLoop(); activeAnim = null; },
    getState: () => ({
      standbyAllyId,
      standbyEnemyKey,
      animating: Boolean(activeAnim),
      playedCount,
      viewW,
      viewH
    })
  };
})();
window[GAME_CONFIG.namespace].BattleClashStage = BattleClashStage;

/* =======================================================================
   v26（v3.0 第一彈）：回合「一閃連斬／見切格擋」即時判定 ActiveTimingQTE
   ======================================================================= */
const ActiveTimingQTE = (() => {
  const SWEET_SPOT = 0.72;
  let activeRun = null;
  let rafId = null;
  let closeTimer = null;
  let perfectCount = 0;
  let parryPerfectCount = 0;

  const COPY = {
    zh: {
      strikeTitle: '⚡ 一閃連斬判定',
      strikeSub: '光標進入黃金區時立刻出刀（+25% 傷・破盾+1）！',
      strikeBtn: '⚡ 抓準時機點擊 / 空白鍵！',
      parryTitle: '🛡 見切格擋判定',
      parrySub: '敵將襲來！光標進入青金區立刻見切（-45% 傷＋反震）！',
      parryBtn: '🛡 立刻見切格擋 / 空白鍵！',
      keyHint: 'SPACE / 點擊',
      strikePerfect: '⚡ 完美一閃！+25% 傷・破盾+1・軍氣+10%',
      strikeGood: '✓ 連斬命中！+10% 傷害',
      strikeMiss: '普通出刀',
      parryPerfect: '🛡 見切格擋！-45% 傷・反震敵將・軍氣+12%',
      parryGood: '✓ 順利格擋！-20% 傷害',
      parryMiss: '直接承受'
    },
    ja: {
      strikeTitle: '⚡ 一閃連斬タイミング',
      strikeSub: '黄金ゾーンでタップ／Space（威力+25%・破盾+1）！',
      strikeBtn: '⚡ 狙ってタップ / SPACE！',
      parryTitle: '🛡 見切りガード判定',
      parrySub: '敵の攻撃！青金ゾーンで弾き返せ（被弾-45%＋反撃）！',
      parryBtn: '🛡 今だ！見切り / SPACE！',
      keyHint: 'SPACE / タップ',
      strikePerfect: '⚡ 完璧な一閃！+25%・破盾+1・軍気+10%',
      strikeGood: '✓ 連斬ヒット！+10% 威力',
      strikeMiss: '通常攻撃',
      parryPerfect: '🛡 見切り成功！-45% 軽減・反撃・軍気+12%',
      parryGood: '✓ ガード成功！-20% 軽減',
      parryMiss: '直撃'
    },
    en: {
      strikeTitle: '⚡ Instant Flash Timing',
      strikeSub: 'Tap / Space in the gold zone (+25% DMG · +1 Break)!',
      strikeBtn: '⚡ STRIKE NOW (Tap / SPACE)!',
      parryTitle: '🛡 Perfect Parry Timing',
      parrySub: 'Incoming strike! Hit the cyan zone (-45% DMG + Counter)!',
      parryBtn: '🛡 PARRY NOW (Tap / SPACE)!',
      keyHint: 'SPACE / TAP',
      strikePerfect: '⚡ PERFECT FLASH! +25% DMG · +1 Break · +10% Bond',
      strikeGood: '✓ GOOD STRIKE! +10% DMG',
      strikeMiss: 'Normal Strike',
      parryPerfect: '🛡 PERFECT PARRY! -45% DMG · Counter · +12% Bond',
      parryGood: '✓ GUARDED! -20% DMG',
      parryMiss: 'Direct Hit'
    },
    ko: {
      strikeTitle: '⚡ 일섬 연참 타이밍',
      strikeSub: '황금 구간에서 탭 / Space (피해 +25% · 방패파괴 +1)!',
      strikeBtn: '⚡ 지금 일섬! (탭 / SPACE)',
      parryTitle: '🛡 간파 패링 타이밍',
      parrySub: '적장 공격! 청금 구간에서 간파하라 (피해 -45% + 반격)!',
      parryBtn: '🛡 지금 간파! (탭 / SPACE)',
      keyHint: 'SPACE / 탭',
      strikePerfect: '⚡ 완벽한 일섬! +25% 피해 · 파방+1 · 군기+10%',
      strikeGood: '✓ 연참 성공! +10% 피해',
      strikeMiss: '일반 공격',
      parryPerfect: '🛡 완벽 간파! -45% 피해 · 반격 · 군기+12%',
      parryGood: '✓ 가드 성공! -20% 피해',
      parryMiss: '직격'
    }
  };

  function getCopy() {
    const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    return COPY[l] || COPY.zh;
  }

  function cleanupListeners() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (closeTimer !== null) { clearTimeout(closeTimer); closeTimer = null; }
    window.removeEventListener('keydown', onKeyDown, true);
  }

  function hideOverlay() {
    if (DOM.qteTimingOverlay) DOM.qteTimingOverlay.classList.add('hidden');
  }

  function finishRun(grade, silent = false) {
    if (!activeRun || activeRun.settled) return;
    const run = activeRun;
    run.settled = true;
    cleanupListeners();

    const c = getCopy();
    const isParry = run.kind === 'parry';
    if (grade === 'perfect') {
      if (isParry) parryPerfectCount += 1;
      else perfectCount += 1;
    }

    if (!silent && DOM.qteResultPop && DOM.qteTimingOverlay && !DOM.qteTimingOverlay.classList.contains('hidden')) {
      if (isParry) {
        DOM.qteResultPop.textContent = grade === 'perfect' ? c.parryPerfect : grade === 'good' ? c.parryGood : c.parryMiss;
        DOM.qteResultPop.className = `qte-result-pop ${grade === 'perfect' ? 'is-parry-perfect' : grade === 'good' ? 'is-good' : 'is-miss'}`;
      } else {
        DOM.qteResultPop.textContent = grade === 'perfect' ? c.strikePerfect : grade === 'good' ? c.strikeGood : c.strikeMiss;
        DOM.qteResultPop.className = `qte-result-pop ${grade === 'perfect' ? 'is-perfect' : grade === 'good' ? 'is-good' : 'is-miss'}`;
      }
      if (grade === 'perfect') {
        RetroSFX.playDuelStrike(isParry ? 'guard' : 'heavy', 'player');
        RetroSFX.playTimingCombo(isParry ? 'parry' : 'strike', isParry ? parryPerfectCount : perfectCount);
        triggerHaptic([18, 16, 26]);
      } else if (grade === 'good') {
        RetroSFX.target();
        triggerHaptic(10);
      }
      closeTimer = setTimeout(() => {
        closeTimer = null;
        hideOverlay();
        if (activeRun === run) activeRun = null;
        run.resolve({ grade, progress: run.progress });
      }, grade === 'miss' ? 90 : 210);
    } else {
      hideOverlay();
      if (activeRun === run) activeRun = null;
      run.resolve({ grade, progress: run.progress });
    }
  }

  function evaluateCurrentTap() {
    if (!activeRun || activeRun.settled) return;
    const delta = Math.abs(activeRun.progress - SWEET_SPOT);
    const grade = delta <= activeRun.perfectHalf
      ? 'perfect'
      : delta <= activeRun.goodHalf
        ? 'good'
        : 'miss';
    finishRun(grade, false);
  }

  function onKeyDown(e) {
    if (!activeRun || activeRun.settled) return;
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      evaluateCurrentTap();
    }
  }

  function cancel() {
    if (activeRun && !activeRun.settled) {
      finishRun('skip', true);
    } else {
      cleanupListeners();
      hideOverlay();
      activeRun = null;
    }
  }

  function prompt({ kind = 'strike', actorName = '', targetName = '' } = {}) {
    if (
      !v2Prefs.activeTiming ||
      v2Prefs.autoBattle ||
      document.hidden ||
      duelState.active ||
      state.gamePhase !== 'battle' ||
      !DOM.qteTimingOverlay
    ) {
      return Promise.resolve({ grade: 'skip', progress: 0 });
    }

    cancel();
    const isParry = kind === 'parry';
    const isFirstTip = !v2Prefs.qteTipSeen;
    const isKid = v2Prefs.difficulty === 'kid' || v2Prefs.kidHelper;
    const hasDanceFocusQte = Boolean(
      !isParry &&
      state.stratagemBuff &&
      state.stratagemBuff.id === 'dance_focus' &&
      state.stratagemBuff.expiresRound === state.round
    );
    const perfectHalf = (isKid ? 0.16 : 0.105) + (hasDanceFocusQte ? (state.stratagemBuff.qtePerfectBonus || 0.045) : 0);
    const goodHalf = (isKid ? 0.28 : 0.20) + (hasDanceFocusQte ? (state.stratagemBuff.qteGoodBonus || 0.05) : 0);
    const baseDur = (isKid ? 880 : 740) + (isFirstTip ? 220 : 0) + (hasDanceFocusQte ? (state.stratagemBuff.qteDurBonusMs || 260) : 0);
    const durMs = v2Prefs.battleSpeed === 2 ? Math.round(baseDur * 0.82) : baseDur;
    const c = getCopy();

    if (DOM.qteCard) {
      DOM.qteCard.classList.toggle('is-parry', isParry);
      DOM.qteCard.classList.toggle('is-first-tip', isFirstTip);
    }
    if (DOM.qteFirstTip) {
      if (isFirstTip) {
        const curQLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
        DOM.qteFirstTip.textContent = curQLang === 'en'
          ? '💡 First Tip: Tap or press Space in the GOLD zone for +25% DMG & +1 Shield Break! (Toggleable in Settings)'
          : curQLang === 'ja'
            ? '💡 初回ガイド：白線が【中央ゴールド枠】に入ったらクリック／Spaceで+25%＆破盾+1！（設定でOFF可）'
            : curQLang === 'ko'
              ? '💡 첫 안내: 흰 선이 [중앙 골드 존]에 들 때 탭/Space 시 +25% 피해·파방+1! (설정에서 끄기 가능)'
              : '💡 首次提示：白線滑進【中央黃金區】時點按／空白鍵＝+25% 傷＆破盾+1！（可在設定關閉）';
        DOM.qteFirstTip.classList.remove('hidden');
        v2Prefs.qteTipSeen = true;
        saveV2Prefs();
      } else {
        DOM.qteFirstTip.textContent = '';
        DOM.qteFirstTip.classList.add('hidden');
      }
    }
    if (DOM.qteTitle) DOM.qteTitle.textContent = isParry ? c.parryTitle : c.strikeTitle;
    if (DOM.qteKeyHint) DOM.qteKeyHint.textContent = c.keyHint;
    if (DOM.qteSub) {
      const vsTag = actorName && targetName ? `${actorName} → ${targetName}｜` : '';
      DOM.qteSub.textContent = `${vsTag}${isParry ? c.parrySub : c.strikeSub}`;
    }
    if (DOM.btnQteTap) DOM.btnQteTap.textContent = isParry ? c.parryBtn : c.strikeBtn;
    if (DOM.qteResultPop) {
      DOM.qteResultPop.textContent = '';
      DOM.qteResultPop.className = 'qte-result-pop';
    }
    if (DOM.qteZoneGood) {
      DOM.qteZoneGood.style.left = `${Math.max(0, (SWEET_SPOT - goodHalf) * 100)}%`;
      DOM.qteZoneGood.style.width = `${Math.min(100, goodHalf * 200)}%`;
    }
    if (DOM.qteZonePerfect) {
      DOM.qteZonePerfect.style.left = `${Math.max(0, (SWEET_SPOT - perfectHalf) * 100)}%`;
      DOM.qteZonePerfect.style.width = `${Math.min(100, perfectHalf * 200)}%`;
    }
    if (DOM.qteCursor) DOM.qteCursor.style.left = '0%';
    DOM.qteTimingOverlay.classList.remove('hidden');

    return new Promise((resolve) => {
      const sessionId = state.sessionId;
      const run = {
        kind,
        sessionId,
        startMs: performance.now(),
        durMs,
        perfectHalf,
        goodHalf,
        progress: 0,
        settled: false,
        resolve
      };
      activeRun = run;
      window.addEventListener('keydown', onKeyDown, true);

      const step = (nowMs) => {
        rafId = null;
        if (!activeRun || activeRun !== run || run.settled) return;
        if (document.hidden || state.sessionId !== sessionId || state.gamePhase !== 'battle' || duelState.active) {
          finishRun('skip', true);
          return;
        }
        const p = clamp((nowMs - run.startMs) / run.durMs, 0, 1);
        run.progress = p;
        if (DOM.qteCursor) DOM.qteCursor.style.left = `${(p * 100).toFixed(1)}%`;
        if (p >= 1) {
          finishRun('miss', false);
        } else {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    });
  }

  if (DOM.qteTimingOverlay) {
    DOM.qteTimingOverlay.addEventListener('pointerdown', (e) => {
      if (!activeRun || activeRun.settled) return;
      e.preventDefault();
      e.stopPropagation();
      evaluateCurrentTap();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });

  return {
    prompt,
    cancel,
    triggerNow: (forceGrade = null) => {
      if (!activeRun || activeRun.settled) return false;
      if (forceGrade && ['perfect', 'good', 'miss'].includes(forceGrade)) {
        finishRun(forceGrade, false);
      } else {
        evaluateCurrentTap();
      }
      return true;
    },
    isActive: () => Boolean(activeRun && !activeRun.settled),
    getStats: () => ({ enabled: Boolean(v2Prefs.activeTiming), perfectCount, parryPerfectCount })
  };
})();
window[GAME_CONFIG.namespace].ActiveTimingQTE = ActiveTimingQTE;

/* =======================================================================
   v29（單 2）：武將羈絆等級系統（信×羌瘣／信×貂／淵×崇，4語台詞＋被動＋小劇場）
   ======================================================================= */
const AllyBondRelations = (() => {
  const TIERS = [0, 3, 8, 15]; // Lv.0 -> Lv.1(3) -> Lv.2(8) -> Lv.3 MAX(15)
  const PAIRS = [
    {
      id: 'shin_kyokai',
      icon: '⚔',
      members: ['shin', 'kyokai'],
      names: { zh: '飛信雙璧（信 × 羌瘣）', ja: '飛信双璧（信 × 羌瘣）', en: 'Dual Blades (Shin × Kyoukai)', ko: '비신 쌍벽 (신 × 강외)' },
      passiveDesc: {
        zh: 'Lv.2 兩人同場存活：信／羌瘣普攻 +6%',
        ja: 'Lv.2 共闘生存時：信・羌瘣の通常攻撃 +6%',
        en: 'Lv.2 Both Alive: Shin & Kyoukai Normal ATK +6%',
        ko: 'Lv.2 동반 생존 시: 신·강외 일반 공격 +6%'
      },
      banter: {
        zh: '「羌瘣，左翼就交給你了！」「別拖我後腿，笨蛋信！」',
        ja: '「羌瘣、左翼は任せたぞ！」「足を引っ張るなよ、バカ信。」',
        en: '"Kyoukai, take the left flank!" "Don\'t slow me down, idiot Shin."',
        ko: '"강외, 좌익을 맡긴다!" "발목 잡지 마, 바보 신."'
      },
      skit: {
        zh: '營火旁，信把破了口的劍鞘往地上一插：「喂羌瘣，等我們成了天下大將軍，這份約定可不許忘！」羌瘣望著星空輕笑：「嗯。到時候，我會站在離你最近的地方。」',
        ja: '焚き火のそば、信は鞘を地に突き立てた。「なあ羌瘣、天下の大将軍になる約束、絶対忘れるなよ！」羌瘣は星空を見上げて小さく笑う。「うん。一番近くで見ていてやる。」',
        en: 'By the campfire, Shin plants his scabbard: "Hey Kyoukai—don\'t forget our vow to become Great Generals!" Kyoukai smiles under the stars: "Never. I\'ll be right beside your banner."',
        ko: '모닥불 옆, 신이 검집을 꽂으며 외쳤다. "강외, 천하대장군이 되기로 한 약속 잊지 마!" 강외가 별빛 아래 미소 지었다. "응. 가장 가까운 자리에서 지켜볼게."'
      }
    },
    {
      id: 'shin_ten',
      icon: '📜',
      members: ['shin'], // 河了貂全程隨軍軍師
      names: { zh: '將星軍師（信 × 河了貂）', ja: '将星と軍師（信 × 河了貂）', en: 'Blade & Strategist (Shin × Ten)', ko: '장성과 군사 (신 × 하료초)' },
      passiveDesc: {
        zh: 'Lv.2 信存活時：SP 上限 +8・計策耗 SP -5%',
        ja: 'Lv.2 信生存時：最大SP +8・計略消費SP -5%',
        en: 'Lv.2 Shin Alive: Max SP +8 & Tactic SP Cost -5%',
        ko: 'Lv.2 신 생존 시: 최대 SP +8 · 계략 SP 소모 -5%'
      },
      banter: {
        zh: '「貂，看準敵陣破綻放火！」「早就算好了，信，準備突進！」',
        ja: '「貂、敵の隙を狙って火を放て！」「計算済みだよ、信！突撃準備！」',
        en: '"Ten, light up their weak spot!" "Already calculated, Shin—charge!"',
        ko: '"초, 적의 빈틈에 화계를!" "이미 계산 끝났어, 신! 돌격 준비!"'
      },
      skit: {
        zh: '河了貂收起竹簡笑著遞過熱飯糰：「從黑卑村的小破屋一路走到今天，你這個笨蛋真的帶我們看到了天下啊。」信一口咬下：「才剛開始呢，軍師！」',
        ja: '河了貂は竹簡を畳み、温かい握り飯を差し出した。「黒卑村のボロ小屋からここまで、本当に天下が見えてきたね。」信は頬張りながら笑う。「まだこれからだ、軍師！」',
        en: 'Karyo Ten folds her bamboo scrolls and hands Shin a warm rice ball: "From that tiny hut to the realm itself..." Shin grins mid-bite: "We\'re only getting started, Strategist!"',
        ko: '하료초가 죽간을 접으며 주먹밥을 건넸다. "흑비촌 오두막에서 여기까지 정말 천하가 보여." 신이 한입 베어 물며 웃었다. "이제 시작이야, 군사!"'
      }
    },
    {
      id: 'en_suugen',
      icon: '🛡',
      members: ['en', 'suugen'],
      names: { zh: '鐵血老兵（淵 × 崇）', ja: '鉄血の古参（渕 × 崇原）', en: 'Iron Veterans (En × Suugen)', ko: '철혈 노병 (연 × 숭원)' },
      passiveDesc: {
        zh: 'Lv.2 兩人同場存活：全軍受擊減傷 +4%',
        ja: 'Lv.2 共闘生存時：全軍の被ダメ軽減 +4%',
        en: 'Lv.2 Both Alive: Whole Squad DMG Taken -4%',
        ko: 'Lv.2 동반 생존 시: 아군 전체 받는 피해 -4%'
      },
      banter: {
        zh: '「崇，幫我撐住中軍！」「放心吧淵副長，老兵絕不退後半步！」',
        ja: '「崇原、中軍を支えてくれ！」「任せろ渕副長、一歩も引かねえ！」',
        en: '"Suugen, hold the center!" "Count on it, Lt. En—not one step back!"',
        ko: '"숭원, 중군을 버텨줘!" "맡겨둬 연 부장, 반 발짝도 안 물러나!"'
      },
      skit: {
        zh: '淵替崇包紮好肩傷，兩人相視而笑：「當年蛇甘平原連五人伍都差點打散，如今我們可是飛信隊最穩的定海神針！」崇舉起鐵劍：「有我們墊背，信就能放心往前衝！」',
        ja: '渕が崇原の肩に包帯を巻き、二人は笑い合った。「蛇甘平原じゃ五人伍も危うかったのに、今じゃ飛信隊の屋台骨だな！」「俺らが支えるからこそ、信は前へ突き進めるんだ！」',
        en: 'En wraps Suugen\'s shoulder as both veterans laugh: "Back at Dakan Plains we barely held a 5-man squad—now we\'re the backbone of Hi Shin!" "So Shin can charge without looking back!"',
        ko: '연이 숭원의 어깨를 감싸며 웃었다. "사감평원 땐 오인조도 아슬했는데, 이젠 비신대의 버팀목이네!" "우리가 뒤를 받쳐야 신이 거침없이 돌격하지!"'
      }
    }
  ];

  let lastSparkSession = -1;

  function getLang() {
    return (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
  }

  function ensureStore() {
    if (!v2Progress.bondRelations || typeof v2Progress.bondRelations !== 'object') {
      v2Progress.bondRelations = normalizeBondRelations(null);
    }
    return v2Progress.bondRelations;
  }

  function calcLevel(pts) {
    if (pts >= TIERS[3]) return 3;
    if (pts >= TIERS[2]) return 2;
    if (pts >= TIERS[1]) return 1;
    return 0;
  }

  function getPairStatus(pairId) {
    const def = PAIRS.find((p) => p.id === pairId);
    if (!def) return null;
    const store = ensureStore();
    const pts = clamp(Math.floor(Number(store[pairId]) || 0), 0, 99);
    const lv = calcLevel(pts);
    const nextReq = lv >= 3 ? TIERS[3] : TIERS[lv + 1];
    const prevReq = TIERS[lv];
    const pct = lv >= 3 ? 100 : Math.round(((pts - prevReq) / Math.max(1, nextReq - prevReq)) * 100);
    const l = getLang();
    return {
      id: def.id,
      icon: def.icon,
      members: def.members.slice(),
      pts,
      lv,
      nextReq,
      pct: clamp(pct, 0, 100),
      isMax: lv >= 3,
      name: def.names[l] || def.names.zh,
      passiveDesc: def.passiveDesc[l] || def.passiveDesc.zh,
      banter: def.banter[l] || def.banter.zh,
      skit: def.skit[l] || def.skit.zh
    };
  }

  function getAllPairs() {
    return PAIRS.map((p) => getPairStatus(p.id));
  }

  function addPoints(pairId, delta = 1) {
    const store = ensureStore();
    if (!(pairId in store)) return null;
    const beforePts = store[pairId] || 0;
    const beforeLv = calcLevel(beforePts);
    store[pairId] = clamp(beforePts + Math.max(1, Math.floor(delta)), 0, 99);
    const afterLv = calcLevel(store[pairId]);
    return {
      pairId,
      beforeLv,
      afterLv,
      leveledUp: afterLv > beforeLv,
      status: getPairStatus(pairId)
    };
  }

  function isPairPresent(pairDef, allies) {
    if (!Array.isArray(allies)) return false;
    return pairDef.members.every((id) => allies.some((u) => u && u.id === id));
  }

  function isPairAlive(pairDef, allies) {
    if (!Array.isArray(allies)) return false;
    return pairDef.members.every((id) => allies.some((u) => u && u.id === id && u.hp > 0));
  }

  function recordBattleVictory(allies = state.allies) {
    const changes = [];
    PAIRS.forEach((def) => {
      if (isPairPresent(def, allies)) {
        const res = addPoints(def.id, 1);
        if (res) changes.push(res);
      }
    });
    if (changes.length > 0) saveV2Meta();
    return {
      changes,
      leveledUp: changes.filter((c) => c.leveledUp)
    };
  }

  function recordBondCombo(allies = state.allies) {
    const changes = [];
    PAIRS.forEach((def) => {
      if (isPairAlive(def, allies)) {
        const res = addPoints(def.id, 2);
        if (res) changes.push(res);
      }
    });
    if (changes.length > 0) saveV2Meta();
    const activeBanter = changes.map((c) => c.status).find((st) => st && st.lv >= 1) || null;
    return {
      changes,
      leveledUp: changes.filter((c) => c.leveledUp),
      banterPair: activeBanter
    };
  }

  function recordTimingSpark(ally) {
    if (!ally || lastSparkSession === state.sessionId) return null;
    const match = PAIRS.find((def) => def.members.includes(ally.id) && isPairAlive(def, state.allies));
    if (!match) return null;
    lastSparkSession = state.sessionId;
    const res = addPoints(match.id, 1);
    if (res) saveV2Meta();
    return res;
  }

  function getCombatBonuses(allies = state.allies) {
    const list = Array.isArray(allies) ? allies : [];
    const sk = getPairStatus('shin_kyokai');
    const st = getPairStatus('shin_ten');
    const es = getPairStatus('en_suugen');
    const skActive = Boolean(sk && sk.lv >= 2 && isPairAlive(PAIRS[0], list));
    const stActive = Boolean(st && st.lv >= 2 && (list.length === 0 || isPairAlive(PAIRS[1], list)));
    const esActive = Boolean(es && es.lv >= 2 && isPairAlive(PAIRS[2], list));
    return {
      duoAtkBonus: skActive ? 0.06 : 0,
      maxSpBonus: stActive ? 8 : 0,
      spDiscount: stActive ? 0.05 : 0,
      squadDefReduction: esActive ? 0.04 : 0,
      activePairs: [skActive ? sk : null, stActive ? st : null, esActive ? es : null].filter(Boolean)
    };
  }

  function formatResultStripHtml(outcome) {
    if (!outcome || (!outcome.changes.length && !outcome.leveledUp.length)) return '';
    const l = getLang();
    if (outcome.leveledUp.length > 0) {
      const names = outcome.leveledUp.map((c) => `${c.status.icon}${c.status.name} Lv.${c.afterLv}`).join('・');
      const prefix = l === 'en' ? '💞 BOND LEVEL UP! ' : l === 'ja' ? '💞 絆レベル上昇！' : l === 'ko' ? '💞 유대 레벨 업! ' : '💞 羈絆升級！';
      return `<div class="result-bond-strip" id="result-bond-strip">${prefix}${names}</div>`;
    }
    const summary = outcome.changes.slice(0, 3).map((c) => (
      c.status.isMax
        ? `${c.status.icon}Lv.${c.status.lv} MAX`
        : `${c.status.icon}Lv.${c.status.lv}(${c.status.pts}/${c.status.nextReq})`
    )).join(' · ');
    const prefix = l === 'en' ? '💞 Hero Bonds +1: ' : l === 'ja' ? '💞 武将の絆 +1：' : l === 'ko' ? '💞 무장 유대 +1: ' : '💞 武將羈絆 +1：';
    return `<div class="result-bond-strip" id="result-bond-strip">${prefix}${summary}</div>`;
  }

  return {
    getAllPairs,
    getPairStatus,
    addPoints,
    recordBattleVictory,
    recordBondCombo,
    recordTimingSpark,
    getCombatBonuses,
    formatResultStripHtml
  };
})();
window[GAME_CONFIG.namespace].AllyBondRelations = AllyBondRelations;

// 提案 K＋M：本戰 MVP 戰績統計、高光時刻快照＋四語 8 枚可配戴大將軍稱號印章（單場統計僅記憶體，稱號寫入 tstd_feixin_v1_meta）
const BattleMvpAndTitles = (() => {
  function resetBattleStats() {
    state.battleStats = {
      byUnit: {},
      totalDamageDealt: 0,
      totalShieldBreaks: 0,
      totalDamageTaken: 0,
      alliesKoCount: 0,
      interruptsTotal: 0,
      combosTotal: 0
    };
    state.battleHighlights = [];
    state.lastBattleMvp = null;
    state.lastUnlockedTitles = [];
  }

  function recordHighlight(icon, text) {
    if (!Array.isArray(state.battleHighlights)) state.battleHighlights = [];
    const clean = String(text || '').trim();
    if (!clean) return;
    const entry = `${icon || '★'} ${clean}`;
    if (state.battleHighlights.includes(entry)) return;
    state.battleHighlights.push(entry);
    if (state.battleHighlights.length > 6) state.battleHighlights.shift();
  }

  function ensureEntry(unitOrId, fallbackName = '') {
    if (!state.battleStats) resetBattleStats();
    const id = typeof unitOrId === 'string' ? unitOrId : (unitOrId && unitOrId.id) || 'shin';
    const name = (typeof unitOrId === 'object' && unitOrId && unitOrId.name)
      || fallbackName
      || (allyRosterPresets[id] && allyRosterPresets[id].name)
      || (id === 'karyoten' ? GAME_CONFIG.strategist.name : id);
    if (!state.battleStats.byUnit[id]) {
      state.battleStats.byUnit[id] = { id, name, dmgDealt: 0, shieldBreaks: 0, healsDone: 0, interrupts: 0, combosCast: 0, kills: 0 };
    }
    return state.battleStats.byUnit[id];
  }

  function recordDamage(actor, dmg, opts = {}) {
    if (!actor || (actor.side && actor.side !== 'ally' && actor.id !== 'karyoten')) return;
    const e = ensureEntry(actor);
    const val = Math.max(0, Math.round(Number(dmg) || 0));
    e.dmgDealt += val;
    state.battleStats.totalDamageDealt = (state.battleStats.totalDamageDealt || 0) + val;
    if (opts.shieldBroken) {
      e.shieldBreaks += 1;
      state.battleStats.totalShieldBreaks = (state.battleStats.totalShieldBreaks || 0) + 1;
      recordHighlight('🛡', `${e.name} 擊碎鐵壁護盾`);
    }
    if (opts.killed) e.kills += 1;
  }

  function recordHeal(actor, amount) {
    if (!actor || amount <= 0) return;
    const e = ensureEntry(actor);
    e.healsDone += Math.max(0, Math.round(Number(amount) || 0));
  }

  function recordInterrupt(actor) {
    if (!state.battleStats) resetBattleStats();
    state.battleStats.interruptsTotal += 1;
    if (actor) {
      const e = ensureEntry(actor);
      e.interrupts += 1;
    }
  }

  function recordCombo(actor) {
    if (!state.battleStats) resetBattleStats();
    state.battleStats.combosTotal += 1;
    if (actor) {
      const e = ensureEntry(actor);
      e.combosCast += 1;
    }
  }

  function recordAllyTaken(dmg, ko = false) {
    if (!state.battleStats) resetBattleStats();
    state.battleStats.totalDamageTaken += Math.max(0, Math.round(Number(dmg) || 0));
    if (ko) state.battleStats.alliesKoCount += 1;
  }

  function computeMvp(lang) {
    const list = state.battleStats ? Object.values(state.battleStats.byUnit) : [];
    let best = null;
    let bestScore = -1;
    list.forEach((u) => {
      const score = u.dmgDealt + u.shieldBreaks * 130 + Math.round(u.healsDone * 0.7) + u.interrupts * 180 + u.combosCast * 110 + u.kills * 140;
      if (score > bestScore) {
        bestScore = score;
        best = { ...u, score };
      }
    });
    if (!best) {
      const lead = (state.allies && state.allies[0]) || { id: 'shin', name: '信' };
      best = { id: lead.id, name: lead.name, dmgDealt: 0, shieldBreaks: 0, healsDone: 0, interrupts: 0, combosCast: 0, kills: 0, score: 0 };
    }
    const ms = (getV23Text(lang).mvpStats) || { dmg: '輸出', brk: '破盾', itr: '斷招', heal: '救援', kill: '擊破', fallback: '全軍協同作戰' };
    const parts = [];
    if (best.dmgDealt > 0) parts.push(`${ms.dmg} ${best.dmgDealt}`);
    if (best.shieldBreaks > 0) parts.push(`${ms.brk} ${best.shieldBreaks}`);
    if (best.interrupts > 0) parts.push(`${ms.itr} ${best.interrupts}`);
    if (best.healsDone > 0) parts.push(`${ms.heal} ${best.healsDone}`);
    if (best.kills > 0) parts.push(`${ms.kill} ${best.kills}`);
    best.summaryLine = parts.length > 0 ? parts.join('・') : ms.fallback;
    return best;
  }

  function getLocalizedTitle(defOrId, lang) {
    const def = typeof defOrId === 'string'
      ? (V2_CONFIG.titles || []).find((t) => t.id === defOrId)
      : defOrId;
    if (!def) return null;
    const loc = getV23Text(lang).titles && getV23Text(lang).titles[def.id];
    return loc ? { ...def, name: loc.name || def.name, desc: loc.desc || def.desc } : { ...def };
  }

  function getTitleDef(id, lang) {
    return getLocalizedTitle(id, lang);
  }

  function getEquippedTitle(lang) {
    if (!v2Progress.titles) v2Progress.titles = normalizeTitles(null);
    const eq = v2Progress.titles.equipped;
    return eq && v2Progress.titles.unlocked.includes(eq) ? getLocalizedTitle(eq, lang) : null;
  }

  function getAllTitlesWithState(lang) {
    if (!v2Progress.titles) v2Progress.titles = normalizeTitles(null);
    const unlockedSet = new Set(v2Progress.titles.unlocked || []);
    return (V2_CONFIG.titles || []).map((t) => {
      const lt = getLocalizedTitle(t, lang);
      return {
        ...lt,
        unlocked: unlockedSet.has(t.id),
        equipped: v2Progress.titles.equipped === t.id
      };
    });
  }

  function equipTitle(id) {
    if (!v2Progress.titles) v2Progress.titles = normalizeTitles(null);
    if (!v2Progress.titles.unlocked.includes(id)) return false;
    v2Progress.titles.equipped = id;
    saveV2Meta();
    if (typeof refreshTitleSaveState === 'function') refreshTitleSaveState();
    return true;
  }

  function unlockTitle(id, newlyList) {
    const def = getLocalizedTitle(id);
    if (!def) return false;
    if (!v2Progress.titles) v2Progress.titles = normalizeTitles(null);
    if (v2Progress.titles.unlocked.includes(id)) return false;
    v2Progress.titles.unlocked.push(id);
    if (!v2Progress.titles.equipped) v2Progress.titles.equipped = id;
    if (Array.isArray(newlyList)) newlyList.push(def);
    return true;
  }

  function evaluateAndUnlockTitles(opts = {}) {
    const newly = [];
    const ch1Cleared = Boolean(mapState.bossCleared || (campaignState.chapters.ch1 && campaignState.chapters.ch1.cleared));
    const ch8Cleared = Boolean(campaignState.chapters.ch8 && campaignState.chapters.ch8.cleared);
    const relicsFound = getRelicBonuses().foundCount || 0;
    const rushBest = (v2Progress.bossRush && v2Progress.bossRush.bestStreak) || 0;
    const dc = v2Progress.dailyChallenge || {};
    const dailyStreak = Math.max(dc.streak || 0, opts.dailyStreak || 0);
    const hasShuraClear = Boolean(
      opts.dailyShuraCleared ||
      (dc.bestByDate && Object.values(dc.bestByDate).some((r) => r && r.shuraCleared))
    );

    if (ch1Cleared) unlockTitle('shakan_breaker', newly);
    if (ch8Cleared) unlockTitle('wuzhang_sage', newly);
    if ((v2Progress.flawlessWins || 0) >= 1 || opts.flawlessNow) unlockTitle('flawless_god', newly);
    if ((v2Progress.bondComboUses || 0) >= 1 || opts.bondUsedNow) unlockTitle('bond_general', newly);
    if ((v2Progress.interruptCount || 0) >= 1 || opts.interruptedNow) unlockTitle('tactic_breaker', newly);
    if (rushBest >= 3 || (opts.rushWaveCleared && opts.rushWaveCleared >= 3)) unlockTitle('rush_veteran', newly);
    if (relicsFound >= 10) unlockTitle('relic_collector', newly);
    if ((v2Progress.mvpCount || 0) >= 3) unlockTitle('mvp_commander', newly);
    if (dailyStreak >= 3) unlockTitle('daily_streak_3', newly);
    if (dailyStreak >= 7) unlockTitle('daily_streak_7', newly);
    if (hasShuraClear) unlockTitle('daily_shura_master', newly);
    if (Array.isArray(v2Progress.sixGeneralsCleared) && v2Progress.sixGeneralsCleared.length >= 3) {
      unlockTitle('six_generals_lord', newly);
    }

    if (newly.length > 0) saveV2Meta();
    return newly;
  }

  function finalizeBattleOutcome(isWin) {
    const mvp = computeMvp();
    state.lastBattleMvp = mvp;
    const koCount = state.allies.filter((a) => a.hp <= 0).length;
    const survivors = getLiving(state.allies).length;
    const isIsolated = state.battleContext === 'squad_vs' || state.isTravelerSpar || state.battleContext === 'quick_skirmish' || state.battleContext === 'event_replay';
    const zeroKoWin = Boolean(isWin && koCount === 0);
    const flawlessNow = Boolean(zeroKoWin && !isIsolated);
    const totalTaken = state.battleStats ? (state.battleStats.totalDamageTaken || 0) : 0;
    const fullHpWin = Boolean(zeroKoWin && totalTaken === 0 && state.allies.every((a) => a.hp >= a.maxHp));
    if (isWin && !isIsolated) {
      v2Progress.mvpCount = (v2Progress.mvpCount || 0) + 1;
      if (flawlessNow) v2Progress.flawlessWins = (v2Progress.flawlessWins || 0) + 1;
      saveV2Meta();
    }
    const newly = isIsolated ? [] : evaluateAndUnlockTitles({
      flawlessNow,
      bondUsedNow: state.bondUsedCount > 0,
      interruptedNow: Boolean(state.battleStats && state.battleStats.interruptsTotal > 0),
      rushWaveCleared: state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined'
        ? BossRushEngine.getRunState().clearedWaves
        : 0
    });
    state.lastUnlockedTitles = newly;
    const st = state.battleStats || {};
    const bTitle = state.currentBattleTitle || GAME_CONFIG.stage.stageName;
    const bRound = state.round || 1;
    const bBreaks = st.totalShieldBreaks || 0;
    const scoreHighlightDrama = (h) => {
      const icon = typeof h === 'string' ? h : String(h?.icon || '');
      const text = typeof h === 'string' ? h : String(h?.text || '');
      const full = `${icon}${text}`;
      if (full.includes('🔥') || full.includes('討取') || full.includes('討ち取') || full.includes('SLAIN') || full.includes('토벌')) return 100;
      if (full.includes('💥')) return 85;
      if (full.includes('📜')) return 80;
      if (full.includes('💫') || full.includes('斷招') || full.includes('中断') || full.includes('STUN')) return 75;
      if (full.includes('🛡') || full.includes('破盾')) return 60;
      if (full.includes('⚡') || full.includes('夾擊')) return 45;
      return 10;
    };
    const sortedHighlights = [...(state.battleHighlights || [])]
      .map((item, idx) => ({ item, idx, w: scoreHighlightDrama(item) }))
      .sort((a, b) => (b.w - a.w) || (a.idx - b.idx))
      .map((x) => x.item);
    state.lastBattleSummary = {
      isWin: Boolean(isWin),
      title: bTitle,
      battleTitle: bTitle,
      terrain: state.currentBattleTerrain || GAME_CONFIG.stage.terrain,
      weatherId: state.weatherId || 'clear',
      round: bRound,
      rounds: bRound,
      survivors,
      totalAllies: state.allies.length || 5,
      totalDmgDealt: st.totalDamageDealt || mvp.dmgDealt || 0,
      interruptsTotal: st.interruptsTotal || 0,
      combosTotal: st.combosTotal || 0,
      shieldBreaksTotal: bBreaks,
      breaksTotal: bBreaks,
      flawless: zeroKoWin,
      fullHpWin,
      sparkIgnitedCount: (typeof InstinctSparkSystem !== 'undefined' && InstinctSparkSystem.getTriggerCount) ? InstinctSparkSystem.getTriggerCount() : (state.battleSparkIgnites || 0),
      traitTriggersCount: state.battleTraitTriggers || 0,
      stratagemUsedCount: state.battleStratagemUsedCount || 0,
      tacticalEventId: (state.tacticalEvent && state.tacticalEvent.id) || null,
      mvp: { ...mvp },
      highlights: sortedHighlights
    };
    return { mvp, newlyUnlocked: newly, flawless: zeroKoWin, fullHpWin };
  }

  return {
    resetBattleStats,
    recordHighlight,
    recordDamage,
    recordHeal,
    recordInterrupt,
    recordCombo,
    recordAllyTaken,
    computeMvp,
    getLocalizedTitle,
    getTitleDef,
    getEquippedTitle,
    getAllTitlesWithState,
    equipTitle,
    evaluateAndUnlockTitles,
    finalizeBattleOutcome
  };
})();
window[GAME_CONFIG.namespace].BattleMvpAndTitles = BattleMvpAndTitles;

// 提案 J＋M＋v47：四語敵將下回合意圖預告＋斷招反制系統（含回合序標記與解策重排）
const EnemyIntentSystem = (() => {
  function reset() {
    state.enemyIntents = {};
  }

  function shortName(name) {
    const clean = String(name || '').replace(/（.*?）/g, '');
    return clean.length > 2 ? clean.slice(0, 2) : clean;
  }

  function formatBadge(type, targetName = '', lang) {
    const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (v2Prefs.lang || 'zh');
    const map = getV23Text(l).intents || { charge: '💢蓄力斬!', fortify: '🛡結陣', focus: '🎯瞄', strike: '⚔襲', stunned: '💫斷招!' };
    if (type === 'heavy_charge') return map.charge;
    if (type === 'fortify') return map.fortify;
    if (type === 'stunned') return map.stunned;
    const suffix = (l === 'en' || l === 'ko') ? '' : shortName(targetName);
    if (type === 'focus_low') return `${map.focus}${suffix}`;
    return `${map.strike}${suffix}`;
  }

  function refreshLocale() {
    if (!state.enemyIntents) return;
    Object.keys(state.enemyIntents).forEach((eid) => {
      const it = state.enemyIntents[eid];
      if (!it) return;
      const tgt = it.targetId ? getUnitById(it.targetId) : null;
      it.badge = formatBadge(it.type, tgt ? tgt.name : (it.targetName || ''));
    });
    if (state.gamePhase === 'battle') {
      state.enemies.forEach((e) => updateUnitRowDom(e));
    }
  }

  function planForRound() {
    state.enemyIntents = {};
    if (state.gamePhase !== 'battle') return state.enemyIntents;
    const livingEnemies = getLiving(state.enemies);
    const livingAllies = getLiving(state.allies);
    if (livingEnemies.length === 0 || livingAllies.length === 0) return state.enemyIntents;

    const curRound = state.round || 1;
    const isDailyCtx = state.battleContext === 'daily';
    const isHard = isDailyCtx ? (state.dailyTrialTier === 'shura') : (v2Prefs.difficulty === 'hard');
    const maxFocus = isDailyCtx ? (isHard ? 3 : 2) : (v2Prefs.difficulty === 'kid' ? 1 : 2);
    const maxCharges = (isHard && curRound >= 2) ? 2 : 1;
    const chargeMultLabel = isDailyCtx ? (isHard ? '2.15×' : '1.95×') : (isHard ? '1.80×' : '1.65×');
    const plannedFocus = new Map();
    let chargeCount = 0;

    livingEnemies.forEach((e) => {
      const isBoss = Boolean(e.isBossUnit || e.isGeneral || resolveBossVisual(e));
      const isLt = Boolean(e.isLieutenant);
      const isRanged = e.icon === 'archer' || e.icon === 'bow';
      const canCharge = (
        chargeCount < maxCharges &&
        (isHard ? (isBoss ? curRound >= 1 : curRound >= 2) : curRound >= 2) &&
        (isBoss || isLt) &&
        e.lastChargedRound !== curRound - 1 &&
        ((isBoss && (isHard || curRound % 2 === 0 || e.bossPhase2Triggered)) || (isLt && Math.random() < (isHard ? 0.45 : 0.28)))
      );

      const eligible = livingAllies.filter((a) => (plannedFocus.get(a.id) || 0) < maxFocus);
      if (canCharge && eligible.length > 0) {
        chargeCount += 1;
        e.lastChargedRound = curRound;
        const frontPool = eligible.filter((a) => getUnitLinePos(a, state.allies) === 'front');
        const tgt = (frontPool.length > 0 ? frontPool : eligible)[0];
        plannedFocus.set(tgt.id, (plannedFocus.get(tgt.id) || 0) + 1);
        state.enemyIntents[e.id] = {
          round: curRound,
          type: 'heavy_charge',
          targetId: tgt.id,
          targetName: tgt.name,
          badge: formatBadge('heavy_charge', tgt.name),
          cls: 'is-charge',
          desc: `第 ${curRound} 回合預告蓄力重擊（${chargeMultLabel} → ${tgt.name}）！以【火攻／一騎討／夾擊／連攜技】命中即可斷招昏迷並＋22%軍氣！`
        };
        return;
      }

      if (eligible.length === 0 || (!isBoss && e.hp / e.maxHp < 0.44 && Math.random() < 0.24)) {
        state.enemyIntents[e.id] = {
          round: curRound,
          type: 'fortify',
          targetId: null,
          targetName: '',
          badge: formatBadge('fortify'),
          cls: 'is-fortify',
          desc: `第 ${curRound} 回合守備整陣（減傷 20%・士氣 +8）！可用【解策】或【火攻】破防！`
        };
        return;
      }

      if (isRanged) {
        const wounded = [...eligible].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (wounded && wounded.hp / wounded.maxHp < 0.72) {
          plannedFocus.set(wounded.id, (plannedFocus.get(wounded.id) || 0) + 1);
          state.enemyIntents[e.id] = {
            round: curRound,
            type: 'focus_low',
            targetId: wounded.id,
            targetName: wounded.name,
            badge: formatBadge('focus_low', wounded.name),
            cls: 'is-focus',
            desc: `第 ${curRound} 回合鎖定低血我軍【${wounded.name}】！可切換後排、補血或讓主力【固守】吸引火力！`
          };
          return;
        }
      }

      const frontEligible = eligible.filter((a) => getUnitLinePos(a, state.allies) === 'front');
      const pool = (!isRanged && frontEligible.length > 0) ? frontEligible : eligible;
      const minHits = Math.min(...pool.map((a) => plannedFocus.get(a.id) || 0));
      const leastFocused = pool.filter((a) => (plannedFocus.get(a.id) || 0) === minHits);
      const picked = leastFocused[Math.floor(Math.random() * leastFocused.length)] || pool[0];
      plannedFocus.set(picked.id, (plannedFocus.get(picked.id) || 0) + 1);
      state.enemyIntents[e.id] = {
        round: curRound,
        type: 'strike',
        targetId: picked.id,
        targetName: picked.name,
        badge: formatBadge('strike', picked.name),
        cls: 'is-strike',
        desc: `第 ${curRound} 回合預告攻擊【${picked.name}】！可點該角切後排減傷或啟用【固守】反制！`
      };
    });
    return state.enemyIntents;
  }

  function replanSingle(enemy) {
    if (!enemy || enemy.hp <= 0 || state.gamePhase !== 'battle') return null;
    const livingAllies = getLiving(state.allies);
    if (livingAllies.length === 0) return null;
    const curRound = state.round || 1;
    const isDailyCtx = state.battleContext === 'daily';
    const isHard = isDailyCtx ? (state.dailyTrialTier === 'shura') : (v2Prefs.difficulty === 'hard');
    const maxFocus = isDailyCtx ? (isHard ? 3 : 2) : (v2Prefs.difficulty === 'kid' ? 1 : 2);
    const counts = new Map();
    Object.entries(state.enemyIntents || {}).forEach(([eid, it]) => {
      if (eid !== enemy.id && it && it.targetId) {
        counts.set(it.targetId, (counts.get(it.targetId) || 0) + 1);
      }
    });
    const eligible = livingAllies.filter((a) => (counts.get(a.id) || 0) < maxFocus);
    const basePool = eligible.length > 0 ? eligible : livingAllies;
    const isRanged = enemy.icon === 'archer' || enemy.icon === 'bow';
    const frontPool = basePool.filter((a) => getUnitLinePos(a, state.allies) === 'front');
    const pool = (!isRanged && frontPool.length > 0) ? frontPool : basePool;
    const minHits = Math.min(...pool.map((a) => counts.get(a.id) || 0));
    const leastFocused = pool.filter((a) => (counts.get(a.id) || 0) === minHits);
    const picked = leastFocused[Math.floor(Math.random() * leastFocused.length)] || pool[0];
    state.enemyIntents[enemy.id] = {
      round: curRound,
      type: 'strike',
      targetId: picked.id,
      targetName: picked.name,
      badge: formatBadge('strike', picked.name),
      cls: 'is-strike',
      desc: `第 ${curRound} 回合破陣後改襲【${picked.name}】！可點該角切後排或啟用【固守】反制！`
    };
    updateUnitRowDom(enemy);
    return state.enemyIntents[enemy.id];
  }

  function getIntent(enemyId) {
    return (state.enemyIntents && state.enemyIntents[enemyId]) || null;
  }

  function setChargeIntent(enemyId) {
    const e = getUnitById(enemyId);
    const livingAllies = getLiving(state.allies);
    if (!e || e.hp <= 0 || livingAllies.length === 0) return null;
    const curRound = state.round || 1;
    const tgt = livingAllies[0];
    state.enemyIntents[e.id] = {
      round: curRound,
      type: 'heavy_charge',
      targetId: tgt.id,
      targetName: tgt.name,
      badge: formatBadge('heavy_charge', tgt.name),
      cls: 'is-charge',
      desc: `第 ${curRound} 回合預告蓄力重擊（1.65× → ${tgt.name}）！以【火攻／一騎討／夾擊／連攜技】命中即可斷招昏迷並＋22%軍氣！`
    };
    updateUnitRowDom(e);
    return state.enemyIntents[e.id];
  }

  function tryInterrupt(enemy, sourceLabel = '破勢反擊', actorUnit = null) {
    if (!enemy || enemy.hp <= 0) return false;
    const intent = getIntent(enemy.id);
    if (!intent || intent.type !== 'heavy_charge') return false;

    const curRound = state.round || 1;
    state.enemyIntents[enemy.id] = {
      round: curRound,
      type: 'stunned',
      targetId: null,
      targetName: '',
      badge: formatBadge('stunned'),
      cls: 'is-stunned',
      desc: `第 ${curRound} 回合蓄力大招已遭【${sourceLabel}】打斷，本回合無法行動！`,
      interruptedBy: sourceLabel
    };
    adjustMorale(enemy, -12);
    BondComboSystem.addGauge(22);
    // v62 P2-6：精準斷招回饋戰術回氣 SP（標準 +6／千人將・修羅 +8），讓高壓雙蓄力回合有公平的戰術反制循環
    const isHardSpRefund = Boolean(
      (state.battleContext === 'daily' && state.dailyTrialTier === 'shura')
      || (state.battleContext !== 'daily' && v2Prefs.difficulty === 'hard')
    );
    const spRecover = isHardSpRefund ? 8 : 6;
    const prevSpInt = state.sp || 0;
    state.sp = Math.min(state.maxSp || prevSpInt, prevSpInt + spRecover);
    const actualSpGain = Math.max(0, state.sp - prevSpInt);
    if (actualSpGain > 0 && typeof updateHeaderAndHints === 'function') updateHeaderAndHints();
    BattleMvpAndTitles.recordInterrupt(actorUnit);
    BattleMvpAndTitles.recordHighlight('⚡', `${sourceLabel} 斷招 ${enemy.name}`);
    v2Progress.interruptCount = (v2Progress.interruptCount || 0) + 1;
    BattleMvpAndTitles.evaluateAndUnlockTitles({ interruptedNow: true });
    RetroSFX.crit();
    if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(enemy.id, 'interrupt');
    triggerUnitAnimation(enemy.id, 'is-crit-hit', 460);
    spawnFloatingText(enemy.id, '💥 斷招!', 'crit');
    triggerCenterFx('斷招成功！', 'crit');
    const spNote = actualSpGain > 0 ? `・回氣 +${actualSpGain} SP` : '';
    addLog(`⚡【斷招反制】${sourceLabel} 精準擊潰 ${enemy.name} 的蓄力架勢！敵方本回合昏迷並喪失行動（軍氣 +22%${spNote}）！`, 'crit');
    updateUnitRowDom(enemy);
    return true;
  }

  return {
    reset,
    planForRound,
    replanSingle,
    refreshLocale,
    getIntent,
    setChargeIntent,
    tryInterrupt
  };
})();
window[GAME_CONFIG.namespace].EnemyIntentSystem = EnemyIntentSystem;

// 提案 I＋M：四語羈絆連攜必殺技系統（軍氣 0..100%，4 組雙人合體技＋雙人切入特寫＋粒子爆發）
const BondComboSystem = (() => {
  function getLocalizedCombo(combo, lang) {
    if (!combo) return null;
    const loc = getV23Text(lang).bondCombos && getV23Text(lang).bondCombos[combo.id];
    return loc ? { ...combo, name: loc.name || combo.name, shout: loc.shout || combo.shout, desc: loc.desc || combo.desc } : { ...combo };
  }

  function reset(initial = 25) {
    state.bondGauge = clamp(Math.round(Number(initial) || 0), 0, 100);
    state.bondUsedCount = 0;
    syncUi();
  }

  function addGauge(delta) {
    if (state.gamePhase !== 'battle') return state.bondGauge;
    const prev = state.bondGauge || 0;
    let raw = Math.round(Number(delta) || 0);
    if (raw > 0) {
      const mBuild = (typeof getMasterRelicBuild === 'function') ? getMasterRelicBuild() : null;
      if (mBuild && mBuild.bondGainMult > 0) {
        raw = Math.max(1, Math.round(raw * (1 + mBuild.bondGainMult)));
      }
    }
    if (raw > 0 && state.battleContext === 'daily') {
      raw = Math.max(1, Math.round(raw * 0.42));
    } else if (raw > 0 && isHardCampaignBossContext()) {
      raw = Math.max(1, Math.round(raw * 0.62));
    }
    state.bondGauge = clamp(prev + raw, 0, 100);
    if (prev < 100 && state.bondGauge >= 100) {
      addLog('💥 飛信軍氣已滿（100%）！可隨時發動【羈絆連攜必殺技】（快捷鍵 B）！', 'crit');
      RetroSFX.formation();
    }
    syncUi();
    return state.bondGauge;
  }

  function getAvailableCombos() {
    const living = getLiving(state.allies);
    const livingIds = new Set(living.map((a) => a.id));
    return (V2_CONFIG.bondCombos || []).filter((c) => {
      if (c.minLiving && living.length < c.minLiving) return false;
      if (Array.isArray(c.requireIds) && c.requireIds.length > 0) {
        return c.requireIds.every((id) => livingIds.has(id));
      }
      return true;
    }).map((c) => getLocalizedCombo(c));
  }

  function canCast() {
    return Boolean(
      state.gamePhase === 'battle' &&
      state.phase === 'player' &&
      !state.isResolving &&
      !duelState.active &&
      (state.bondGauge || 0) >= 100 &&
      getActiveAlly() &&
      getAvailableCombos().length > 0
    );
  }

  function syncUi() {
    const pct = clamp(Math.round(state.bondGauge || 0), 0, 100);
    const ready = canCast();
    const v23T = getV23Text();
    if (DOM.btnBondLabel) {
      DOM.btnBondLabel.innerHTML = `${v23T.bondBtn || '💥連攜'}<span class="kbd-hint">B</span>`;
    }
    if (DOM.btnBondCombo) {
      DOM.btnBondCombo.disabled = !ready;
      DOM.btnBondCombo.classList.toggle('is-ready', pct >= 100);
    }
    if (DOM.bondGaugeText) {
      DOM.bondGaugeText.textContent = pct >= 100 ? (v23T.bondReady || 'MAX!') : `${pct}%`;
    }
    if (DOM.bondFillBar) {
      DOM.bondFillBar.style.width = `${pct}%`;
    }
  }

  function resolvePartnerPair(combo, activeAlly) {
    const living = getLiving(state.allies);
    if (combo.id === 'feixin_vanguard') {
      const p1 = living.find((a) => a.id === 'shin') || activeAlly || living[0];
      const p2 = living.find((a) => a.id !== (p1 && p1.id)) || p1;
      return [p1 ? p1.id : 'shin', p2 ? p2.id : 'en'];
    }
    return [combo.partners[0] || 'shin', combo.partners[1] || 'kyokai'];
  }

  async function execute(comboId) {
    if (!canCast()) return false;
    const available = getAvailableCombos();
    const combo = available.find((c) => c.id === comboId) || available[0];
    if (!combo) return false;

    const sessionId = state.sessionId;
    const activeAlly = getActiveAlly();
    const locked = ensureValidLockedTarget();
    if (!activeAlly || !locked) return false;

    closeDrawer(false);
    state.isResolving = true;
    state.bondGauge = 0;
    state.bondUsedCount += 1;
    v2Progress.bondComboUses = (v2Progress.bondComboUses || 0) + 1;
    BattleMvpAndTitles.recordCombo(activeAlly);
    BattleMvpAndTitles.evaluateAndUnlockTitles({ bondUsedNow: true });
    syncUi();
    updateCommandButtons();

    const [p1Id, p2Id] = resolvePartnerPair(combo, activeAlly);
    const p1Preset = allyRosterPresets[p1Id] || allyRosterPresets.shin;
    const p2Preset = allyRosterPresets[p2Id] || allyRosterPresets.kyokai;
    const p1Unit = state.allies.find((a) => a.id === p1Id && a.hp > 0) || activeAlly;
    const p2Unit = state.allies.find((a) => a.id === p2Id && a.hp > 0) || p1Unit;

    BattleCutin.showDual({
      charId1: p1Id,
      charId2: p2Id,
      title: `${combo.icon} ${p1Preset.name} × ${p2Preset.name}｜${combo.name}`,
      shout: combo.shout,
      sub: combo.desc,
      theme: combo.theme === 'fire' ? 'fire' : 'dual'
    });
    if (typeof BattleClashStage !== 'undefined') {
      BattleClashStage.playDualBond(p1Unit, p2Unit, locked);
    }
    if (typeof AllyBondRelations !== 'undefined') {
      const bondRes = AllyBondRelations.recordBondCombo(state.allies);
      if (bondRes && bondRes.banterPair) {
        addLog(`💞【${bondRes.banterPair.name}】${bondRes.banterPair.banter}`, 'crit');
      }
    }
    RetroSFX.playDuelHit(true);
    triggerScreenShake();
    triggerHaptic([32, 26, 48]);
    if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('bond', combo.name);

    // 頓幀特寫緩衝
    await sleep(getBattleDelay(160));
    if (sessionId !== state.sessionId) return false;
    const liveLocked = (locked && locked.hp > 0) ? locked : ensureValidLockedTarget();
    if (!liveLocked || liveLocked.hp <= 0) {
      state.isResolving = false;
      updateCommandButtons();
      return false;
    }

    const avgStr = Math.round(((p1Unit.str || 85) + (p2Unit.str || 85)) * 0.5);
    const basePow = avgStr * 1.95;
    const hitTargets = [];

    if (combo.mode === 'splash_all') {
      const others = getLiving(state.enemies).filter((e) => e.id !== liveLocked.id);
      hitTargets.push({ enemy: liveLocked, mult: combo.mainMult, ticks: combo.breakTicks });
      others.forEach((o) => hitTargets.push({ enemy: o, mult: combo.splashMult || 0.9, ticks: 1 }));
      activeAlly.isGuarding = true;
    } else if (combo.mode === 'fire_aoe3') {
      const activeWeather = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : { fireMult: 1, extraFireBreak: 0 };
      const fireBonus = (state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs') ? 0 : getRelicBonuses().fire;
      const fireMult = (activeWeather.fireMult || 1) * (1 + (getActiveRushModifiers().fireMultBonus || 0));
      const pool = [liveLocked, ...getLiving(state.enemies).filter((e) => e.id !== liveLocked.id)].slice(0, 3);
      pool.forEach((e, idx) => {
        hitTargets.push({
          enemy: e,
          mult: (idx === 0 ? combo.mainMult : combo.mainMult * 0.78) * fireMult,
          flatBonus: fireBonus,
          ticks: (idx === 0 ? combo.breakTicks : 1) + (activeWeather.extraFireBreak || 0),
          isFire: true
        });
      });
      if (combo.clearFormation && state.enemyFormationId) {
        state.enemyFormationId = null;
        state.enemyFormationHitsOnCounter = 0;
        addLog(`🔥 連攜必殺【${combo.name}】一舉焚破敵軍陣勢！`, 'fire');
      }
      if (combo.spGain) {
        state.sp = Math.min(state.maxSp, state.sp + combo.spGain);
      }
    } else {
      hitTargets.push({ enemy: liveLocked, mult: combo.mainMult, ticks: combo.breakTicks });
    }

    const dmgSummary = [];
    const deferredPostLogs = [];
    const fallenTargets = [];
    for (const item of hitTargets) {
      const target = item.enemy;
      if (!target || target.hp <= 0) continue;
      const rawDmg = Math.max(40, Math.round((basePow + (item.flatBonus || 0)) * item.mult * randRange(0.95, 1.07)));
      const applied = applyDamageToEnemy(target, rawDmg, { breakTicks: item.ticks || 2, isCrit: true, isFire: Boolean(item.isFire) });
      BattleMvpAndTitles.recordDamage(activeAlly, applied.damage, { shieldBroken: applied.shieldBrokenNow, killed: target.hp === 0 });
      if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(target.id, item.isFire ? 'fire' : 'bond');
      triggerUnitAnimation(target.id, 'is-crit-hit', 460);
      const eSprite = enemyRowSprites.get(target.id);
      if (eSprite && !eSprite.destroyed) eSprite.setAnimState('hit');
      spawnFloatingText(target.id, `${combo.icon} -${applied.damage}`, item.isFire ? 'fire' : 'crit');
      const bondBreakNote = applied.shieldBrokenNow
        ? `（${applied.cappedByFloor ? '鎖血破盾・' : ''}${applied.breakTicksApplied > 1 ? `削盾-${applied.breakTicksApplied}・` : ''}破盾）`
        : (applied.shielded ? `（${applied.breakTicksApplied > 1 ? `削盾-${applied.breakTicksApplied}・` : ''}剩${applied.shieldHitsLeft}擊）` : '');
      dmgSummary.push(`${target.name} -${applied.damage}${bondBreakNote}`);
      if (target.hp > 0) {
        EnemyIntentSystem.tryInterrupt(target, combo.name, activeAlly);
        deferredPostLogs.push(applied);
      } else {
        fallenTargets.push(target);
      }
      updateUnitRowDom(target);
    }

    let totalBondHeal = 0;
    let bondHealedCount = 0;
    if (combo.healPct > 0) {
      getLiving(state.allies).forEach((u) => {
        const before = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * combo.healPct));
        const healed = Math.max(0, u.hp - before);
        if (healed > 0) {
          totalBondHeal += healed;
          bondHealedCount += 1;
        }
        BattleMvpAndTitles.recordHeal(activeAlly, healed);
        if (typeof BattleVfxEngine !== 'undefined' && healed > 0) BattleVfxEngine.burst(u.id, 'heal');
        triggerUnitAnimation(u.id, 'is-healed', 420);
        if (healed > 0) spawnFloatingText(u.id, `+${healed}`, 'heal');
        updateUnitRowDom(u);
      });
    }
    if (combo.teamMorale > 0) {
      getLiving(state.allies).forEach((u) => {
        adjustMorale(u, combo.teamMorale);
        updateUnitRowDom(u);
      });
    }

    const healLogSuffix = totalBondHeal > 0
      ? `（全軍回復 +${totalBondHeal} 兵力／${bondHealedCount}人）`
      : (combo.healPct > 0 ? '（全員兵力已滿）' : '');
    BattleMvpAndTitles.recordHighlight(combo.icon, `${combo.name}（${dmgSummary[0] || ''}）`);
    triggerCenterFx(combo.name, combo.theme === 'fire' ? 'fire' : 'crit');
    // v62 P3：先印連攜致死傷害與回血總量，再印主將陣亡潰散與二階日誌，確保戰報時序正確
    addLog(`💥【羈絆連攜・${combo.name}】${p1Preset.name}×${p2Preset.name} 聯手爆發：${dmgSummary.join('、')}${healLogSuffix}！`, 'crit');
    deferredPostLogs.forEach((ap) => flushEnemyDamagePostLogs(ap));
    fallenTargets.forEach((ft) => {
      state.enemies.forEach((e) => { if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
      handleBossFallCollapse(ft);
    });
    if (fallenTargets.length > 0) ensureValidLockedTarget();

    if (!state.actedAllyIds.includes(activeAlly.id)) {
      state.actedAllyIds.push(activeAlly.id);
    }
    if (checkBattleOutcome()) return true;

    const hasMoreAllies = advanceActiveAllyCursor();
    saveProgress(true);
    if (hasMoreAllies) {
      state.isResolving = false;
      renderAll();
      if (v2Prefs.autoBattle) scheduleAutoTurn();
    } else {
      renderAll();
      await sleep(getBattleDelay(380));
      if (sessionId !== state.sessionId) return true;
      await runEnemyPhase(sessionId);
    }
    return true;
  }

  return {
    reset,
    addGauge,
    getAvailableCombos,
    getLocalizedCombo,
    canCast,
    syncUi,
    execute
  };
})();
window[GAME_CONFIG.namespace].BondComboSystem = BondComboSystem;

const floatingTextTracker = new Map();
const FLOAT_TEXT_SLOTS = [
  { left: '20%', top: '62%' },
  { left: '78%', top: '58%' },
  { left: '50%', top: '34%' },
  { left: '26%', top: '20%' },
  { left: '74%', top: '20%' },
  { left: '50%', top: '78%' },
  { left: '16%', top: '40%' },
  { left: '84%', top: '40%' }
];

function spawnFloatingText(unitId, text, variant = 'dmg') {
  const el = document.querySelector(`.unit-row[data-unit-id="${unitId}"] .unit-fx-overlay`);
  if (!el) return;
  const now = performance.now();
  const prev = floatingTextTracker.get(unitId);
  const activeNodes = Array.from(el.querySelectorAll('.float-num'));
  // 若連段密集超過 4 筆，先清掉最舊浮字防止文字疊成一團
  while (activeNodes.length >= 4) {
    const oldest = activeNodes.shift();
    if (oldest) oldest.remove();
  }
  const usedSlots = new Set(activeNodes.map((n) => Number(n.dataset.slot)));
  let slotIdx = (prev && now - prev.lastMs < 950)
    ? (prev.idx + 1) % FLOAT_TEXT_SLOTS.length
    : 0;
  for (let i = 0; i < FLOAT_TEXT_SLOTS.length; i += 1) {
    const cand = (slotIdx + i) % FLOAT_TEXT_SLOTS.length;
    if (!usedSlots.has(cand)) {
      slotIdx = cand;
      break;
    }
  }
  floatingTextTracker.set(unitId, { idx: slotIdx, lastMs: now });
  const slot = FLOAT_TEXT_SLOTS[slotIdx];

  const badge = document.createElement('span');
  badge.className = `float-num ${variant}`;
  badge.dataset.slot = String(slotIdx);
  badge.textContent = text;
  badge.style.left = slot.left;
  badge.style.top = slot.top;
  el.appendChild(badge);
  setTimeout(() => badge.remove(), 920);
}

function triggerCenterFx(label, styleClass = 'slash') {
  const badge = DOM.centerFxBadge;
  const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : 'zh';
  let displayLabel = label;
  if (curLang !== 'zh' && label) {
    const fxMap = {
      '斬！': { ja: '斬！', en: 'SLASH!', ko: '참!' },
      '破盾！': { ja: '破盾！', en: 'SHIELD BREAK!', ko: '파방!' },
      '二階狂怒！': { ja: '二階狂怒！', en: 'BLOOD FURY!', ko: '광노!' },
      '突擊！': { ja: '突撃！', en: 'CHARGE!', ko: '돌격!' },
      '白馬突擊！': { ja: '白馬突撃！', en: 'CAVALRY CHARGE!', ko: '백마 돌격!' },
      '白馬連擊！': { ja: '白馬連撃！', en: 'TWIN CHARGE!', ko: '백마 연격!' },
      '側翼夾擊！': { ja: '挟撃！', en: 'FLANK!', ko: '협공!' },
      '⚡ 完美一閃！': { ja: '⚡ 完璧一閃！', en: '⚡ GOLDEN FLASH!', ko: '⚡ 완벽 일섬!' },
      '🛡 見切反震！': { ja: '🛡 見切り反撃！', en: '🛡 DEFLECT!', ko: '🛡 간파 반격!' },
      '💢 蓄力重斬！': { ja: '💢 強撃！', en: '💢 HEAVY BLOW!', ko: '💢 차지 강격!' },
      '固守擋下！': { ja: '固守防御！', en: 'GUARDED!', ko: '고수 방어!' },
      '敵襲！': { ja: '敵襲！', en: 'ENEMY HIT!', ko: '적습!' },
      '🔥 斬首追擊！': { ja: '🔥 斬首追撃！', en: '🔥 PURSUIT CLEAVE!', ko: '🔥 참수 추격!' },
      '🌬 巫舞連斬！': { ja: '🌬 巫舞連斬！', en: '🌬 SHIYUU TWIN!', ko: '🌬 무무 연참!' },
      '🛡 副長死守！': { ja: '🛡 副長死守！', en: '🛡 LT. SHIELD!', ko: '🛡 부장 사수!' },
      '🎭 戰場裝死！': { ja: '🎭 死んだフリ！', en: '🎭 FEIGN DEATH!', ko: '🎭 죽은 척 회피!' },
      '⚔ 劍陣反擊！': { ja: '⚔ 剣陣反撃！', en: '⚔ BLADE COUNTER!', ko: '⚔ 검진 반격!' },
      '🔥 本能點火！': { ja: '🔥 本能点火！', en: '🔥 SPARK STRIKE!', ko: '🔥 본능 점화!' },
      '🌪 知略點火！': { ja: '🌪 知略点火！', en: '🌪 TACTIC SPARK!', ko: '🌪 지략 점화!' },
      '🛡 逆勢點火！': { ja: '🛡 逆勢点火！', en: '🛡 IRON COUNTER!', ko: '🛡 역세 점화!' },
      '🔥 井闌焚毀！': { ja: '🔥 井闌炎上！', en: '🔥 TOWER BURNED!', ko: '🔥 정란 소각!' },
      '🥷 輜重斬首！': { ja: '🥷 輜重斬首！', en: '🥷 CONVOY SLAIN!', ko: '🥷 치중 참수!' }
    };
    const hit = fxMap[label];
    if (hit && hit[curLang]) displayLabel = hit[curLang];
    else if (typeof localizeGameLine === 'function') displayLabel = localizeGameLine(label, curLang);
  }
  badge.textContent = displayLabel;
  badge.className = `center-fx-badge ${styleClass}`;
  void badge.offsetWidth;
  badge.classList.add('burst');
}

function spawnVictoryConfetti() {
  if (!DOM.resultConfetti || prefersReducedMotion()) return;
  DOM.resultConfetti.innerHTML = '';
  const colors = ['#ffd84d', '#4de3ff', '#54f078', '#ff9436', '#ff6470', '#ffffff'];
  for (let i = 0; i < 24; i += 1) {
    const bit = document.createElement('span');
    bit.className = 'confetti-bit';
    bit.style.left = `${Math.round(Math.random() * 96)}%`;
    bit.style.background = colors[i % colors.length];
    bit.style.animationDelay = `${(Math.random() * 0.65).toFixed(2)}s`;
    DOM.resultConfetti.appendChild(bit);
  }
}

async function executeNormalAttack(attacker, defender, options = {}) {
  if (!attacker || attacker.hp <= 0 || !defender || defender.hp <= 0) return;

  const rules = GAME_CONFIG.combat;
  const {
    damageMult = 1,
    isAllOut = false,
    isFollowUp = false,
    followUpTag = '',
    isHeavyCharge = false,
    qteGrade = 'skip',
    parryGrade = 'skip',
    guardIntercepted = false,
    retargetReason = '',
    traitExtraBreak = 0,
    enTraitIntercept = false,
    enRescuedName = ''
  } = options;
  const {
    damage: baseDamage,
    isCharge,
    isLowMorale,
    isCounterFormation,
    isBaguaDeflect,
    enemyFormMitigated,
    tacticNotes,
    atkLine,
    sosuiPierceTriggered,
    nakiExecTriggered
  } = calcNormalAttack(attacker, defender);
  const flank = (attacker.side === 'ally' && defender.side === 'enemy' && !isFollowUp)
    ? getFlankStatusForEnemy(defender.id, atkLine, isAllOut)
    : { isPincer: false, isChain: false, mult: 1, extraBreak: 0, moraleGain: 0, label: '' };
  const qteStrikeMult = (attacker.side === 'ally' && defender.side === 'enemy')
    ? (qteGrade === 'perfect' ? 1.25 : qteGrade === 'good' ? 1.10 : 1)
    : 1;
  const isMainCombat = !(state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs');
  const endgameAura = (attacker.side === 'ally' && defender.side === 'enemy' && isMainCombat) ? getEndgameHiShinAura() : null;
  const auraChargeMult = (endgameAura && isCharge) ? (1 + (endgameAura.chargeMultBonus || 0)) : 1;
  // v54：本能火種【斬將破綻】點火（前排單攻或鶴翼／白馬陣攻擊）
  let sparkStrikeRes = { ignited: false };
  if (
    attacker.side === 'ally' &&
    defender.side === 'enemy' &&
    !isAllOut &&
    !isFollowUp &&
    typeof InstinctSparkSystem !== 'undefined' &&
    (atkLine === 'front' || state.formationId === 'crane_wing' || state.formationId === 'white_horse')
  ) {
    sparkStrikeRes = InstinctSparkSystem.tryIgnite('strike', { actor: attacker, target: defender });
  }
  const sparkStrikeMult = sparkStrikeRes.ignited ? ((sparkStrikeRes.cfg && sparkStrikeRes.cfg.dmgMult) || 1.35) : 1;
  const sparkFlammableMult = (
    (sparkStrikeRes.ignited || followUpTag === '🔥本能點火') &&
    defender.isFlammableTarget &&
    state.tacticalEvent &&
    state.tacticalEvent.flammableMult > 1
  ) ? state.tacticalEvent.flammableMult : 1;
  const eventSparkDmgMult = (
    (sparkStrikeRes.ignited || followUpTag === '🔥本能點火') &&
    defender.isKeyTarget &&
    state.tacticalEvent &&
    state.tacticalEvent.sparkDmgMult > 1
  ) ? state.tacticalEvent.sparkDmgMult : 1;
  const rawDamage = Math.max(rules.minDamage, Math.round(baseDamage * damageMult * (flank.mult || 1) * qteStrikeMult * auraChargeMult * sparkStrikeMult * sparkFlammableMult * eventSparkDmgMult));
  let damage = rawDamage;
  let shielded = false;
  let allyGuarded = false;
  let parryCounterDmg = 0;
  let appliedEnemy = null;
  let biheiFeignedNow = false;
  const modNotes = [];
  if (retargetReason) modNotes.push(retargetReason);
  if (isHeavyCharge) modNotes.push(damageMult >= 1.75 ? '💢蓄力斬×1.8' : '💢蓄力斬×1.65');
  if (sparkStrikeRes.ignited) modNotes.push(`🔥本能點火×${sparkStrikeMult}`);
  if (sparkFlammableMult > 1) modNotes.push(`🔥易燃井闌×${sparkFlammableMult}`);
  if (eventSparkDmgMult > 1) modNotes.push(`⚡破武霸體×${eventSparkDmgMult}`);
  if (qteGrade === 'perfect' && attacker.side === 'ally') modNotes.push('⚡完美一閃×1.25');
  else if (qteGrade === 'good' && attacker.side === 'ally') modNotes.push('連斬×1.1');
  if (endgameAura && isCharge) {
    modNotes.push(endgameAura.tier >= 2 ? '👑無雙突擊+18%' : '⚡軍神突擊+10%');
  }
  if (followUpTag) modNotes.push(followUpTag);
  if (isAllOut) modNotes.push('總攻×0.8');
  if (flank.label) modNotes.push(flank.label);
  if (Array.isArray(tacticNotes) && tacticNotes.length > 0) modNotes.push(...tacticNotes);
  if (isCounterFormation) modNotes.push('白馬破沖方');
  else if (enemyFormMitigated) modNotes.push(`敵${enemyFormMitigated}`);
  if (isBaguaDeflect) modNotes.push('八卦偏斜×0.45');
  if (isCharge) modNotes.push('突擊×1.4');
  if (isLowMorale) modNotes.push('低士氣×0.75');

  if (defender.side === 'enemy') {
    const promo = (state.battleContext === 'daily' || state.battleContext === 'boss_rush') ? null : getPromotionBonus();
    const dailyMod = getActiveDailyModifier();
    const rushMod = getActiveRushModifiers();
    const activeSeal = (state.battleContext === 'daily') ? null : getActiveWarSeal();
    const masterBuild = getMasterRelicBuild();
    const isBreaker = Boolean(activeSeal && activeSeal.id === 'breaker' && attacker.side === 'ally' && !isAllOut);
    const isBrokenBossNow = Boolean(!defender.bossShieldActive && defender.isBossUnit && defender.bossShieldBrokenRound > 0);
    const breakerAtkBonus = isBreaker
      ? (isBrokenBossNow ? (activeSeal.stats.brokenAtkBonus || 0) : (activeSeal.stats.singleAtkBonus || 0))
      : 0;
    const masterAtkBonus = (attacker.side === 'ally')
      ? ((!isAllOut ? (masterBuild.singleAtkBonus || 0) : 0) + (isBrokenBossNow ? (masterBuild.brokenAtkBonus || 0) : 0))
      : 0;
    const masterChargeBreak = (attacker.side === 'ally' && isCharge && masterBuild.extraBreak) ? masterBuild.extraBreak : 0;
    const breakerChargeBreak = (isBreaker && isCharge && activeSeal.stats.chargeBreakBonus) ? activeSeal.stats.chargeBreakBonus : 0;
    const auraExtraBreak = (endgameAura && endgameAura.extraShieldBreak > 0 && (isCharge || qteGrade === 'perfect'))
      ? endgameAura.extraShieldBreak
      : 0;
    const gakuraiFrontBreak = (attacker.side === 'ally' && attacker.id === 'gakurai' && atkLine === 'front' && !isAllOut) ? 1 : 0;
    const oukiTraitBreak = (attacker.side === 'ally' && attacker.id === 'ouki') ? 1 : 0;
    const sparkStrikeBreak = sparkStrikeRes.ignited ? ((sparkStrikeRes.cfg && sparkStrikeRes.cfg.extraBreak) || 1) : 0;
    const eventSparkBreak = (
      sparkStrikeRes.ignited &&
      defender.isKeyTarget &&
      state.tacticalEvent &&
      Number(state.tacticalEvent.sparkBreakBonus) > 0
    ) ? Number(state.tacticalEvent.sparkBreakBonus) : 0;
    const extraBreak = (promo && promo.extraBreak ? promo.extraBreak : 0)
      + (isCharge && dailyMod && dailyMod.extraBreak ? dailyMod.extraBreak : 0)
      + (rushMod.extraBreak || 0)
      + (flank.extraBreak || 0)
      + (qteGrade === 'perfect' ? 1 : 0)
      + auraExtraBreak
      + breakerChargeBreak
      + masterChargeBreak
      + gakuraiFrontBreak
      + oukiTraitBreak
      + sparkStrikeBreak
      + eventSparkBreak
      + (Number(traitExtraBreak) || 0);
    const postBreakMult = (isBrokenBossNow && dailyMod && dailyMod.postBreakMult)
      ? dailyMod.postBreakMult
      : 1;
    const bondBonuses = (typeof AllyBondRelations !== 'undefined') ? AllyBondRelations.getCombatBonuses(state.allies) : null;
    const bondDuoMult = (bondBonuses && bondBonuses.duoAtkBonus > 0 && attacker.side === 'ally' && (attacker.id === 'shin' || attacker.id === 'kyokai'))
      ? (1 + bondBonuses.duoAtkBonus)
      : 1;
    const dmgInput = Math.round(rawDamage * postBreakMult * bondDuoMult * (1 + breakerAtkBonus + masterAtkBonus));
    if (postBreakMult > 1) modNotes.push(`鐵壁破防×${postBreakMult}`);
    if (breakerAtkBonus > 0) modNotes.push(`🔱破陣戰印+${Math.round(breakerAtkBonus * 100)}%`);
    if (masterAtkBonus > 0) modNotes.push(`💠主槽增傷+${Math.round(masterAtkBonus * 100)}%`);
    if (bondDuoMult > 1) modNotes.push('💞飛信雙璧+6%');
    const baseBreakTicks = isAllOut ? 1 : (isCharge ? 2 : 1);
    const effectiveExtraBreak = isAllOut ? 0 : extraBreak;
    appliedEnemy = applyDamageToEnemy(defender, dmgInput, { breakTicks: baseBreakTicks + effectiveExtraBreak, isCrit: isCharge || flank.isPincer || qteGrade === 'perfect' || sparkStrikeRes.ignited });
    if (sparkStrikeRes.ignited) {
      const mBonus = (sparkStrikeRes.cfg && sparkStrikeRes.cfg.teamMoraleBonus) || 6;
      getLiving(state.allies).forEach((m) => {
        adjustMorale(m, mBonus);
        updateUnitRowDom(m);
      });
    }
    damage = appliedEnemy.damage;
    shielded = appliedEnemy.shielded;
    if (attacker.side === 'ally') {
      BattleMvpAndTitles.recordDamage(attacker, damage, { shieldBroken: appliedEnemy.shieldBrokenNow, killed: defender.hp === 0 });
      const sealBondGain = (isBreaker && activeSeal.stats.hitBondBonus) ? activeSeal.stats.hitBondBonus : 0;
      BondComboSystem.addGauge(((isCharge || flank.isPincer) ? 18 : (isAllOut ? 7 : 12)) + (qteGrade === 'perfect' ? 10 : 0) + sealBondGain);
      if (qteGrade === 'perfect') {
        if (typeof BattleMvpAndTitles !== 'undefined') {
          BattleMvpAndTitles.recordHighlight('⚡', `${attacker.name} 完美一閃 ${defender.name} (-${damage})`);
        }
        if (typeof AllyBondRelations !== 'undefined') {
          AllyBondRelations.recordTimingSpark(attacker);
        }
      }
      // v53 路線 A：楚水／那貴／王騎命中後專屬特技結算
      if (sosuiPierceTriggered && defender.hp > 0) {
        const sTrait = getHeroTraitDef('sosui');
        adjustMorale(defender, -((sTrait && sTrait.backlineMoraleCut) || 8));
        state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      }
      if (nakiExecTriggered && attacker.hp > 0) {
        const nTrait = getHeroTraitDef('naki');
        const leech = Math.max(10, Math.round(damage * ((nTrait && nTrait.execLeechPct) || 0.08)));
        const prevHp = attacker.hp;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + leech);
        state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
        if (attacker.hp > prevHp) {
          spawnFloatingText(attacker.id, `🗡吸魂 +${attacker.hp - prevHp}`, 'heal');
        }
      }
      if (attacker.id === 'ouki' && !isFollowUp) {
        const oTrait = getHeroTraitDef('ouki');
        const cut = (oTrait && oTrait.aoeMoraleCut) || 6;
        state.enemies.forEach((e) => {
          if (e && e.hp > 0 && e.id !== defender.id) {
            adjustMorale(e, -cut);
            updateUnitRowDom(e);
          }
        });
        state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      }
    }
    if (attacker.side === 'ally' && !isAllOut && !isFollowUp) {
      recordEnemyRoundHit(defender.id, atkLine, attacker.id);
      if (flank.moraleGain > 0) adjustMorale(attacker, flank.moraleGain);
    }
    if (attacker.side === 'ally' && (isCharge || flank.isPincer) && !isAllOut && !isFollowUp) {
      BattleCutin.show({
        charId: attacker.id,
        sub: flank.isPincer
          ? `前後排側翼夾擊 → ${defender.name}（-${damage}・破盾+1）`
          : `高士氣突擊 → ${defender.name}（-${damage}）`,
        theme: 'gold'
      });
      if (typeof VoiceAnnouncer !== 'undefined') {
        VoiceAnnouncer.speakAction(flank.isPincer ? 'pincer' : 'charge', attacker.name);
      }
    }
    if (appliedEnemy.enemyGuarded) modNotes.push('敵守備-20%');
    if (appliedEnemy.routingBonus) modNotes.push('潰散×1.75');
    if (appliedEnemy.shieldBrokenNow) {
      modNotes.push(`${appliedEnemy.cappedByFloor ? '鎖血破盾・' : ''}${appliedEnemy.breakTicksApplied > 1 ? `削盾-${appliedEnemy.breakTicksApplied}・` : ''}破盾一擊・護盾-${Math.round((appliedEnemy.mitigation || 0.6) * 100)}%→碎裂`);
    } else if (appliedEnemy.shielded) {
      modNotes.push(`${appliedEnemy.breakTicksApplied > 1 ? `削盾-${appliedEnemy.breakTicksApplied}・` : ''}護盾-${Math.round((appliedEnemy.mitigation || 0.6) * 100)}%・剩${appliedEnemy.shieldHitsLeft}擊`);
    } else if (defender.isBossUnit && defender.bossShieldBrokenRound > 0 && !appliedEnemy.phase2Triggered) {
      modNotes.push('破防全額');
    }
  } else {
    if (attacker.side === 'enemy' && state.formationId === 'fish_scale' && typeof InstinctSparkSystem !== 'undefined') {
      const sparkFortifyHit = InstinctSparkSystem.tryIgnite('fortify', { actor: defender, attacker, source: 'fish_scale' });
      if (sparkFortifyHit.ignited) {
        InstinctSparkSystem.applyFortifyEffect(defender, attacker, sparkFortifyHit.cfg);
      }
    }
    const activeSeal = (state.battleContext === 'daily') ? null : getActiveWarSeal();
    const masterBuildDef = getMasterRelicBuild();
    const isIronwall = Boolean(activeSeal && activeSeal.id === 'ironwall');
    const bondDef = (typeof AllyBondRelations !== 'undefined') ? (AllyBondRelations.getCombatBonuses(state.allies).squadDefReduction || 0) : 0;
    if (bondDef > 0) {
      damage = Math.max(rules.minDamage, Math.round(damage * (1 - bondDef)));
      modNotes.push('💞鐵血老兵-4%');
    }
    if (isIronwall && activeSeal.stats.defCut > 0) {
      damage = Math.max(rules.minDamage, Math.round(damage * (1 - activeSeal.stats.defCut)));
      modNotes.push(`🔱鐵壁戰印-${Math.round(activeSeal.stats.defCut * 100)}%`);
    }
    if (masterBuildDef && masterBuildDef.defCut > 0) {
      damage = Math.max(rules.minDamage, Math.round(damage * (1 - masterBuildDef.defCut)));
      modNotes.push(`💠主槽鐵壁-${Math.round(masterBuildDef.defCut * 100)}%`);
    }
    if (state.sparkFortifyRound === state.round) {
      const fCut = (GAME_CONFIG.instinctSparks && GAME_CONFIG.instinctSparks.types && GAME_CONFIG.instinctSparks.types.fortify && GAME_CONFIG.instinctSparks.types.fortify.dmgCutRatio) || 0.25;
      damage = Math.max(rules.minDamage, Math.round(damage * (1 - fCut)));
      allyGuarded = true;
      modNotes.push(`🛡本能鐵壁-${Math.round(fCut * 100)}%`);
    }
    if (enTraitIntercept) {
      const enTrait = getHeroTraitDef('en');
      const cut = (enTrait && enTrait.interceptDefCut) || 0.30;
      damage = Math.max(rules.minDamage, Math.round(damage * (1 - cut)));
      allyGuarded = true;
      state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      modNotes.push(`🛡副長死守替${enRescuedName || '友軍'}擋刀-${Math.round(cut * 100)}%`);
      spawnFloatingText(defender.id, '🛡副長死守!', 'morale-up');
      triggerCenterFx('🛡 副長死守！', 'form');
    }
    if (guardIntercepted) {
      modNotes.push('🛡固守掩護');
    }
    if (defender.isGuarding) {
      damage = Math.max(rules.minDamage, Math.round(damage * 0.45));
      allyGuarded = true;
      modNotes.push('固守-55%');
    }
    if (parryGrade === 'perfect') {
      damage = Math.max(rules.minDamage, Math.round(damage * 0.55));
      allyGuarded = true;
      modNotes.push('🛡見切格擋-45%');
      BondComboSystem.addGauge(12);
      if (typeof AllyBondRelations !== 'undefined') {
        AllyBondRelations.recordTimingSpark(defender);
      }
      if (attacker.side === 'enemy' && attacker.hp > 0) {
        const counterRaw = Math.max(24, Math.round((defender.str || 80) * 0.65));
        const counterRes = applyDamageToEnemy(attacker, counterRaw, { breakTicks: 1, isCrit: true });
        parryCounterDmg = counterRes.damage;
        if (typeof BattleMvpAndTitles !== 'undefined') {
          BattleMvpAndTitles.recordDamage(defender, parryCounterDmg, { shieldBroken: counterRes.shieldBrokenNow, killed: attacker.hp === 0 });
          BattleMvpAndTitles.recordHighlight('🛡', `${defender.name} 見切反震 ${attacker.name} (-${parryCounterDmg})`);
        }
        spawnFloatingText(attacker.id, `🛡反震 -${parryCounterDmg}`, 'crit');
        updateUnitRowDom(attacker);
        if (attacker.hp === 0) {
          handleBossFallCollapse(attacker);
          ensureValidLockedTarget();
        }
      }
    } else if (parryGrade === 'good') {
      damage = Math.max(rules.minDamage, Math.round(damage * 0.80));
      allyGuarded = true;
      modNotes.push('格擋-20%');
    }
    // v53 路線 A：尾平【戰場裝死】（每場 1 次受致命傷保留 8% 兵力存活＋全軍士氣+10＋偷襲反刺）
    if (defender.id === 'bihei' && !defender.biheiFeignUsed && (defender.hp - damage) <= 0) {
      const bTrait = getHeroTraitDef('bihei');
      const keepHp = Math.max(1, Math.round(defender.maxHp * ((bTrait && bTrait.surviveHpPct) || 0.08)));
      defender.hp = keepHp;
      defender.biheiFeignUsed = true;
      biheiFeignedNow = true;
      state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      modNotes.push('🎭戰場裝死免死');
      getLiving(state.allies).forEach((m) => {
        adjustMorale(m, (bTrait && bTrait.rallyMorale) || 10);
        updateUnitRowDom(m);
      });
      BondComboSystem.addGauge((bTrait && bTrait.rallyBond) || 15);
      RetroSFX.formation();
      spawnFloatingText(defender.id, '🎭裝死存活!', 'morale-up');
      triggerCenterFx('🎭 戰場裝死！', 'crit');
      let sneakNote = '';
      if (attacker.side === 'enemy' && attacker.hp > 0) {
        const sneakRaw = Math.max(18, Math.round((defender.str || 58) * ((bTrait && bTrait.sneakCounterMult) || 0.45)));
        const sneakRes = applyDamageToEnemy(attacker, sneakRaw, { breakTicks: 1, isCrit: true });
        sneakNote = `並冷不防反刺 ${attacker.name} ${sneakRes.damage} 傷`;
        spawnFloatingText(attacker.id, `🎭偷襲 -${sneakRes.damage}`, 'crit');
        if (typeof BattleMvpAndTitles !== 'undefined') {
          BattleMvpAndTitles.recordDamage(defender, sneakRes.damage, { shieldBroken: sneakRes.shieldBrokenNow, killed: attacker.hp === 0 });
          BattleMvpAndTitles.recordHighlight('🎭', `${defender.name} 戰場裝死反刺 ${attacker.name} (-${sneakRes.damage})`);
        }
        updateUnitRowDom(attacker);
        if (attacker.hp === 0) {
          handleBossFallCollapse(attacker);
          ensureValidLockedTarget();
        }
      }
      addLog(`🎭【戰場裝死】${defender.name} 險遭致命重擊，連忙倒地裝死保住 ${keepHp} 兵力！全軍士氣 +10、軍氣 +15%${sneakNote ? `，${sneakNote}` : ''}！`, 'crit');
    } else {
      defender.hp = Math.max(0, defender.hp - damage);
    }
    // v53 路線 A：崇【步兵劍陣反擊】（受近戰攻擊存活時反斬 42% 武力傷＋振奮前排士氣 +4）
    if (defender.id === 'suugen' && defender.hp > 0 && attacker.side === 'enemy' && attacker.hp > 0 && attacker.icon !== 'archer' && attacker.icon !== 'bow') {
      const sgTrait = getHeroTraitDef('suugen');
      const sgRaw = Math.max(18, Math.round((defender.str || 66) * ((sgTrait && sgTrait.counterStrRatio) || 0.42)));
      const sgRes = applyDamageToEnemy(attacker, sgRaw, { breakTicks: 1, isCrit: false });
      state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      getLiving(state.allies).forEach((m) => {
        if (getUnitLinePos(m, state.allies) === 'front') {
          adjustMorale(m, (sgTrait && sgTrait.frontMoraleGain) || 4);
          updateUnitRowDom(m);
        }
      });
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(defender, sgRes.damage, { shieldBroken: sgRes.shieldBrokenNow, killed: attacker.hp === 0 });
      }
      spawnFloatingText(attacker.id, `⚔劍陣 -${sgRes.damage}`, 'crit');
      triggerCenterFx('⚔ 劍陣反擊！', 'crit');
      addLog(`⚔【步兵劍陣反擊】${defender.name} 格開來襲反斬 ${attacker.name} ${sgRes.damage} 傷害（破盾+1・前排士氣 +4）！`, 'crit');
      updateUnitRowDom(attacker);
      if (attacker.hp === 0) {
        handleBossFallCollapse(attacker);
        ensureValidLockedTarget();
      }
    }
    // v41 鐵壁反擊印：前排或固守受擊時觸發荊棘反震（二階起附帶微幅回血，三階附破盾 +1）
    if (isIronwall && defender.hp > 0 && attacker.side === 'enemy' && attacker.hp > 0) {
      const defLineNow = getUnitLinePos(defender, state.allies);
      if (defender.isGuarding || defLineNow === 'front') {
        const thornRaw = Math.max(16, Math.round((defender.str || 75) * (activeSeal.stats.thornPct || 0.22)));
        const thornRes = applyDamageToEnemy(attacker, thornRaw, { breakTicks: activeSeal.stats.counterBreak || 0, isCrit: false });
        let healNote = '';
        if (activeSeal.stats.hitHeal > 0 && defender.hp < defender.maxHp) {
          const prevHp = defender.hp;
          defender.hp = Math.min(defender.maxHp, defender.hp + activeSeal.stats.hitHeal);
          if (defender.hp > prevHp) healNote = `・回血+${defender.hp - prevHp}`;
        }
        if (typeof BattleMvpAndTitles !== 'undefined') {
          BattleMvpAndTitles.recordDamage(defender, thornRes.damage, { shieldBroken: thornRes.shieldBrokenNow, killed: attacker.hp === 0 });
        }
        spawnFloatingText(attacker.id, `🔱反震 -${thornRes.damage}`, 'morale-down');
        addLog(`🔱 鐵壁戰印反震！${defender.name} 反傷 ${attacker.name} ${thornRes.damage} 傷害${healNote}！`, 'sys');
        updateUnitRowDom(attacker);
        if (attacker.hp === 0) {
          handleBossFallCollapse(attacker);
          ensureValidLockedTarget();
        }
      }
    }
    BattleMvpAndTitles.recordAllyTaken(damage, defender.hp === 0);
    BondComboSystem.addGauge(isHeavyCharge ? 14 : 8);
  }

  if (typeof BattleClashStage !== 'undefined') {
    if (attacker.side === 'ally' && defender.side === 'enemy') {
      BattleClashStage.playAllyAttack(attacker, defender, {
        isCrit: isCharge || flank.isPincer || qteGrade === 'perfect',
        isPerfect: qteGrade === 'perfect'
      });
    } else if (attacker.side === 'enemy' && defender.side === 'ally') {
      BattleClashStage.playEnemyAttack(attacker, defender, {
        isHeavy: isHeavyCharge,
        parryResult: parryGrade === 'perfect' ? 'perfect' : parryGrade === 'good' ? 'good' : 'miss'
      });
    }
  }

  triggerUnitAnimation(attacker.id, attacker.side === 'ally' ? 'is-attacking-ally' : 'is-attacking-enemy', 260);
  triggerUnitAnimation(defender.id, (isCharge || flank.isPincer || isHeavyCharge || qteGrade === 'perfect') ? 'is-crit-hit' : 'is-hit', (isCharge || flank.isPincer || isHeavyCharge || qteGrade === 'perfect') ? 440 : 360);
  if (typeof BattleVfxEngine !== 'undefined') {
    const vfxKind = (appliedEnemy && appliedEnemy.shieldBrokenNow)
      ? 'shield_break'
      : ((isCharge || flank.isPincer || isHeavyCharge || qteGrade === 'perfect') ? 'crit' : 'slash');
    BattleVfxEngine.burst(defender.id, vfxKind);
  }
  if (attacker.side === 'ally' && defender.side === 'enemy' && flank.isPincer && typeof BattleMvpAndTitles !== 'undefined') {
    BattleMvpAndTitles.recordHighlight('⚡', `${attacker.name} 側翼夾擊 ${defender.name} (-${damage})`);
  }
  const atkRowSprite = allyRowSprites.get(attacker.id) || enemyRowSprites.get(attacker.id);
  const defRowSprite = allyRowSprites.get(defender.id) || enemyRowSprites.get(defender.id);
  if (atkRowSprite && !atkRowSprite.destroyed) atkRowSprite.setAnimState('attack');
  if (defRowSprite && !defRowSprite.destroyed) defRowSprite.setAnimState('hit');

  const noteSuffix = modNotes.length > 0 ? `（${modNotes.join('・')}）` : '';
  const floatPrefix = parryGrade === 'perfect'
    ? '🛡見切! '
    : qteGrade === 'perfect'
      ? '⚡一閃! '
      : isHeavyCharge
        ? '💢蓄力! '
        : isBaguaDeflect ? '☯偏斜 ' : (flank.isPincer ? '⚡夾擊! ' : ((shielded || allyGuarded) ? '🛡' : (followUpTag ? `${followUpTag.slice(0, 2)} ` : '')));
  if (parryGrade === 'perfect' && attacker.side === 'enemy') {
    RetroSFX.formation();
    triggerScreenShake();
    triggerHaptic([20, 18, 28]);
    spawnFloatingText(defender.id, `${floatPrefix}-${damage}`, 'morale-up');
    triggerCenterFx('🛡 見切反震！', 'crit');
    addLog(`🛡【見切格擋】${defender.name} 精準看破 ${attacker.name} 攻勢！受擊減至 ${damage}${parryCounterDmg ? ` 並反震 ${parryCounterDmg} 傷` : ''}${noteSuffix}！`, 'crit');
  } else if (isHeavyCharge) {
    RetroSFX.playDuelHit(true);
    triggerScreenShake();
    triggerHaptic([28, 22, 36]);
    spawnFloatingText(defender.id, `${floatPrefix}-${damage}`, 'crit');
    if (!biheiFeignedNow) triggerCenterFx('💢 蓄力重斬！', 'crit');
    addLog(`💢【蓄力大招】${attacker.name} 釋放蓄力重斬擊中 ${defender.name}，造成 ${damage} 傷害${noteSuffix}！`, 'enemy');
  } else if (isCharge || flank.isPincer || qteGrade === 'perfect') {
    RetroSFX.crit();
    triggerScreenShake();
    triggerHaptic([24, 24, 34]);
    spawnFloatingText(defender.id, isCharge ? `${floatPrefix}突擊! -${damage}` : `${floatPrefix}-${damage}`, 'crit');
    triggerCenterFx(qteGrade === 'perfect' ? '⚡ 完美一閃！' : (flank.isPincer ? '側翼夾擊！' : (followUpTag === '🔥斬首追擊' ? '🔥 斬首追擊！' : followUpTag === '🌬巫舞連斬' ? '🌬 巫舞連斬！' : (followUpTag ? '白馬突擊！' : '突擊！'))), 'crit');
    if (isCharge) adjustMorale(attacker, rules.moraleGainOnCharge);
    addLog(
      qteGrade === 'perfect'
        ? `⚡【完美一閃】${attacker.name} 抓準黃金瞬機劈向 ${defender.name}，造成 ${damage} 傷害${noteSuffix}！`
        : flank.isPincer
          ? `⚡【側翼夾擊】${attacker.name} 配合陣位前後合擊 ${defender.name}，造成 ${damage} 傷害${noteSuffix}！`
          : `【突擊】${attacker.name} 士氣高昂猛衝 ${defender.name}，造成 ${damage} 傷害${noteSuffix}！`,
      'crit'
    );
  } else {
    RetroSFX.hit();
    triggerHaptic(12);
    spawnFloatingText(defender.id, `${floatPrefix}-${damage}`, isBaguaDeflect ? 'morale-down' : 'dmg');
    if (!biheiFeignedNow && !enTraitIntercept) {
      triggerCenterFx(
        followUpTag === '🔥斬首追擊' ? '🔥 斬首追擊！'
          : followUpTag === '🌬巫舞連斬' ? '🌬 巫舞連斬！'
            : followUpTag ? '白馬連擊！' : attacker.side === 'ally' ? '斬！' : allyGuarded ? '固守擋下！' : '敵襲！',
        followUpTag ? 'crit' : (allyGuarded ? 'form' : 'slash')
      );
    }
    if (isLowMorale) {
      addLog(`${attacker.name} 士氣低落，攻擊 ${defender.name} 造成 ${damage} 傷害${noteSuffix}。`, attacker.side === 'enemy' ? 'enemy' : '');
    } else {
      addLog(`${attacker.name} 攻擊 ${defender.name}，造成 ${damage} 傷害${noteSuffix}！`, attacker.side === 'enemy' ? 'enemy' : '');
    }
  }

  if (defender.hp === 0) {
    adjustMorale(attacker, rules.moraleGainOnKill);
    const teammates = defender.side === 'ally' ? state.allies : state.enemies;
    teammates.forEach((m) => { if (m.hp > 0) adjustMorale(m, -rules.moraleLossOnAllyFall); });
    addLog(`${defender.name} 兵力潰散，退出戰線！`, defender.side === 'enemy' ? 'crit' : 'enemy');
    if (defender.side === 'enemy') {
      handleBossFallCollapse(defender);
    }
    ensureValidLockedTarget();
  } else if (damage / defender.maxHp >= rules.moraleLossOnHitRatio) {
    adjustMorale(defender, -rules.moraleLossOnHeavyHit);
  }

  if (attacker.side === 'ally' && defender.side === 'enemy' && defender.hp > 0 && flank.isPincer) {
    EnemyIntentSystem.tryInterrupt(defender, `${attacker.name}・側翼夾擊`, attacker);
  }

  updateUnitRowDom(attacker);
  updateUnitRowDom(defender);
  if (appliedEnemy && defender.hp > 0) flushEnemyDamagePostLogs(appliedEnemy);
  updateHeaderAndHints();

  const hitSession = state.sessionId;
  // v54：本能火種【斬將破綻】點火追加友軍免費 0.55× 追擊斬
  if (sparkStrikeRes.ignited && attacker.side === 'ally' && !isFollowUp) {
    const sparkPartner = getLiving(state.allies)
      .filter((a) => a.id !== attacker.id)
      .sort((a, b) => (b.str || 0) - (a.str || 0))[0] || null;
    const sparkFollowTarget = (defender && defender.hp > 0)
      ? defender
      : (getLiving(state.enemies).sort((a, b) => a.hp - b.hp)[0] || null);
    if (sparkPartner && sparkFollowTarget) {
      addLog(`🔥【本能點火・全軍追擊】${attacker.name} 點燃戰機（全軍士氣 +${(sparkStrikeRes.cfg && sparkStrikeRes.cfg.teamMoraleBonus) || 6}），${sparkPartner.name} 順勢衝鋒追斬 ${sparkFollowTarget.name}！`, 'crit');
      await sleep(getBattleDelay(140));
      if (hitSession !== state.sessionId) return;
      if (sparkPartner.hp > 0 && sparkFollowTarget.hp > 0) {
        await executeNormalAttack(sparkPartner, sparkFollowTarget, {
          damageMult: (sparkStrikeRes.cfg && sparkStrikeRes.cfg.followUpMult) || 0.55,
          isFollowUp: true,
          followUpTag: '🔥本能點火'
        });
      }
    } else {
      addLog(`🔥【本能點火・斬將破綻】${attacker.name} 點燃戰機破敵，全軍士氣 +${(sparkStrikeRes.cfg && sparkStrikeRes.cfg.teamMoraleBonus) || 6}！`, 'crit');
    }
  }
  // v53 路線 A：信【斬首突進】擊殺敵軍時士氣+10、軍氣+12%，並免費對殘敵發動追擊斬（每回合 1 次）
  if (attacker.side === 'ally' && attacker.id === 'shin' && !isFollowUp && defender.hp === 0 && attacker.hp > 0 && attacker.shinPursuitUsedRound !== state.round) {
    const shTrait = getHeroTraitDef('shin');
    attacker.shinPursuitUsedRound = state.round;
    state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
    adjustMorale(attacker, (shTrait && shTrait.killMoraleGain) || 10);
    BondComboSystem.addGauge((shTrait && shTrait.killBondGain) || 12);
    updateUnitRowDom(attacker);
    const nextTargets = getLiving(state.enemies).sort((a, b) => a.hp - b.hp);
    const pursuitTarget = nextTargets[0] || null;
    if (pursuitTarget) {
      addLog(`🔥【斬首突進】${attacker.name} 斬將士氣大振（+10・軍氣+12%），乘勝追擊 ${pursuitTarget.name}！`, 'crit');
      await sleep(getBattleDelay(140));
      if (hitSession !== state.sessionId) return;
      if (attacker.hp > 0 && pursuitTarget.hp > 0) {
        await executeNormalAttack(attacker, pursuitTarget, {
          damageMult: (shTrait && shTrait.killPursuitMult) || 0.60,
          isAllOut,
          isFollowUp: true,
          followUpTag: '🔥斬首追擊'
        });
      }
    }
  }

  // v53 路線 A：羌瘣【巫舞深呼吸】單點普攻發動「巫舞連斬」（追加 0.58×＋破盾+1），次輪調息回血 10% 後再啟
  if (attacker.side === 'ally' && attacker.id === 'kyokai' && !isFollowUp && !isAllOut && attacker.hp > 0) {
    const kyTrait = getHeroTraitDef('kyokai');
    if (attacker.breathRest) {
      const healAmt = Math.max(20, Math.round(attacker.maxHp * ((kyTrait && kyTrait.restHealPct) || 0.10)));
      const prevHp = attacker.hp;
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      attacker.breathRest = false;
      const gainedHp = attacker.hp - prevHp;
      spawnFloatingText(attacker.id, gainedHp > 0 ? `🌬調息 +${gainedHp}` : '🌬巫舞就緒', 'heal');
      addLog(`🌬【巫舞調息】${attacker.name} 穩住深呼吸${gainedHp > 0 ? `回復 ${gainedHp} 兵力` : ''}，下回合再啟「巫舞連斬」！`, 'heal');
      updateUnitRowDom(attacker);
    } else if (defender.hp > 0) {
      attacker.breathRest = true;
      state.battleTraitTriggers = (state.battleTraitTriggers || 0) + 1;
      updateUnitRowDom(attacker);
      await sleep(getBattleDelay(140));
      if (hitSession !== state.sessionId) return;
      if (attacker.hp > 0 && defender.hp > 0) {
        await executeNormalAttack(attacker, defender, {
          damageMult: (kyTrait && kyTrait.twinSlashMult) || 0.58,
          isFollowUp: true,
          followUpTag: '🌬巫舞連斬',
          traitExtraBreak: (kyTrait && kyTrait.twinBreakBonus) || 1
        });
      }
    }
  }

  // 白馬陣特技：剋【沖方陣】必發疾騎二連擊，累積 2 次強破敵方沖方陣；平時 22% 機率追擊
  if (attacker.side === 'ally' && !isFollowUp && attacker.hp > 0 && state.formationId === 'white_horse') {
    if (state.enemyFormationId === 'chongfang') {
      state.enemyFormationHitsOnCounter = (state.enemyFormationHitsOnCounter || 0) + 1;
      if (defender.hp > 0) {
        await sleep(getBattleDelay(150));
        if (hitSession !== state.sessionId) return;
        if (attacker.hp > 0 && defender.hp > 0) {
          await executeNormalAttack(attacker, defender, {
            damageMult: isAllOut ? 0.52 : 0.65,
            isAllOut,
            isFollowUp: true,
            followUpTag: '白馬二連'
          });
        }
      }
      if (state.enemyFormationId === 'chongfang' && state.enemyFormationHitsOnCounter >= 2) {
        state.enemyFormationId = null;
        state.enemyFormationHitsOnCounter = 0;
        RetroSFX.debuff();
        triggerScreenShake();
        triggerCenterFx('白馬破陣！', 'crit');
        addLog('🐎 【白馬陣】疾騎二連穿陣，一舉衝潰敵軍【沖方陣】！', 'crit');
        updateHeaderAndHints();
      }
    } else if (!isAllOut && defender.hp > 0 && Math.random() < 0.22) {
      await sleep(getBattleDelay(140));
      if (hitSession !== state.sessionId) return;
      if (attacker.hp > 0 && defender.hp > 0) {
        await executeNormalAttack(attacker, defender, {
          damageMult: 0.55,
          isFollowUp: true,
          followUpTag: '白馬追擊'
        });
      }
    }
  }
}

let lastBattleXpResult = { leveledUp: false, rank: null, gained: 0 };
let lastClearedChapterNode = null; // { chapter, node, isFinal, rewardNote }
let lastBattleWildDrop = null; // { itemId, icon, name, newCount, cap, capped }
let lastNewlyRecruitedAllies = [];
let lastBattleWasEasterEgg = false;

function checkBattleOutcome() {
  if (state.tacticalEvent && state.tacticalEvent.winCondition === 'kill_key_target' && state.tacticalEvent.keyTargetId) {
    const keyTarget = state.enemies.find((e) => e && e.id === state.tacticalEvent.keyTargetId);
    if (keyTarget && keyTarget.hp <= 0 && getLiving(state.enemies).length > 0) {
      state.enemies.forEach((e) => {
        if (e && e.hp > 0) {
          e.hp = 0;
          e.isRouting = true;
          updateUnitRowDom(e);
        }
      });
      const evIdWin = state.tacticalEvent.id;
      const fxKey = evIdWin === 'hangu_siege_tower'
        ? '🔥 井闌焚毀！'
        : evIdWin === 'houken_night_raid'
          ? '⚡ 武神退散！'
          : evIdWin === 'riboku_bagua_array'
            ? '🌀 陣眼破滅！'
            : '🥷 輜重斬首！';
      const winLog = evIdWin === 'hangu_siege_tower'
        ? '🔥【攻城井闌焚毀】巨塔轟然倒塌，護塔聯軍驚恐潰散，飛信隊速戰破局！'
        : evIdWin === 'houken_night_raid'
          ? '⚡【武神夜襲擊退】龐煖夜襲分身霸體崩碎、驚退撤出峽谷，護營大捷！'
          : evIdWin === 'riboku_bagua_array'
            ? '🌀【八卦陣眼破滅】後排陣眼策師伏誅，李牧奇陣隨即瓦解，護陣趙軍潰散！'
            : '🥷【輜重隊長伏誅】趙軍糧隊群龍無首、棄糧逃竄，夜襲斷糧大功告成！';
      triggerCenterFx(fxKey, 'crit');
      addLog(winLog, 'crit');
    }
  }
  if (getLiving(state.enemies).length === 0) {
    const isNodeBattle = (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node') && Boolean(state.activeNodeId);
    const activeCh = isNodeBattle ? CampaignEngine.getActiveChapter() : null;
    const fallbackOwnerCh = isNodeBattle
      ? (CAMPAIGN_CHAPTERS.find((c) => CampaignEngine.getNode(c.id, state.activeNodeId)) || null)
      : null;
    const chapterNode = isNodeBattle
      ? (CampaignEngine.getNode(activeCh.id, state.activeNodeId)
        || CampaignEngine.getNode('ch0', state.activeNodeId)
        || (fallbackOwnerCh ? CampaignEngine.getNode(fallbackOwnerCh.id, state.activeNodeId) : null)
        || CampaignEngine.getNode('ch8', state.activeNodeId))
      : null;
    const ownerChapter = chapterNode
      ? (CampaignEngine.getNode(activeCh.id, chapterNode.id)
        ? activeCh
        : (CampaignEngine.getNode('ch0', chapterNode.id)
            ? CampaignEngine.getChapter('ch0')
            : (fallbackOwnerCh || CampaignEngine.getChapter('ch8'))))
      : null;

    // 雙連戰第一戰突破（如 Ch.4 合縱總攻、Ch.8 洛陽雙戰）→ 無縫銜接第二戰，不退出戰場
    if (chapterNode && chapterNode.type === 'dual_battle' && state.dualWaveIndex === 0 && Array.isArray(chapterNode.waves) && chapterNode.waves.length > 1) {
      state.dualWaveIndex = 1;
      const wave2 = chapterNode.waves[1];
      state.sp = Math.min(state.maxSp, state.sp + 15);
      state.allOutCooldown = 0;
  state.awakenCooldown = 0;
      state.roundHitsByEnemy = {};
      state.allies.forEach((u) => {
        if (u) u.isGuarding = false;
        if (u && u.hp > 0) adjustMorale(u, 8);
      });
      state.enemies = CampaignEngine.buildChapterEnemies(chapterNode, 1);
      applyCampaignDiffScaleToEnemies(state.enemies);
      applyHardAdaptiveScaleToEnemies(state.enemies, ownerChapter ? ownerChapter.order : 1);
      ensureUnitLinePositions(state.enemies);
      initBossShieldOnEnemies(state.enemies);
      const wave2Form = ownerChapter ? CampaignEngine.getNodeEnemyFormation(ownerChapter.id, chapterNode.id, 1) : null;
      state.enemyFormationId = wave2Form && ENEMY_FORMATIONS[wave2Form] ? wave2Form : null;
      state.enemyFormationHitsOnCounter = 0;
      state.enemyFormationRedeployed = false;
      state.currentBattleTitle = wave2.title;
      state.lockedTargetId = state.enemies[0]?.id || null;
      state.actedAllyIds = [];
      state.activeAllyIndex = Math.max(0, state.allies.findIndex((u) => u.hp > 0));
      state.formationChangedThisRound = false;
      state.phase = 'player';
      state.isResolving = false;
      state.hasActiveBattle = true;
      RetroSFX.alarm();
      RetroSFX.siege();
      triggerScreenShake();
      if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.planForRound();
      buildUnitRowsOnce();
      addLog(`🔥 ${chapterNode.label} 1/2 突破！強敵【${wave2.bossName}】開啟鐵壁護盾（減傷 60%）親率本陣壓境（2/2 終戰開打・全軍 SP +15、士氣 +8）！`, 'crit');
      const ef2 = getEnemyFormation();
      if (ef2) {
        addLog(`🚩 終戰布陣：敵軍擺出【${ef2.name}】！${ef2.counterHint}`, 'crit');
      }
      renderAll();
      saveProgress(false, 'battle');
      if (v2Prefs.autoBattle) scheduleAutoTurn();
      return true;
    }

    state.phase = 'victory';
    state.isResolving = false;
    state.hasActiveBattle = false;
    state.allOutCooldown = 0;
  state.awakenCooldown = 0;
    state.allies.forEach((u) => { if (u) u.isGuarding = false; });
    BattleTutorial.onBattleEnded();

    if (state.battleContext === 'daily' && typeof DailyTrialEngine !== 'undefined') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1100);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      const dailyRes = DailyTrialEngine.recordVictory({
        dateKey: state.dailyTrialDateKey,
        rounds: state.round,
        survivors: getLiving(state.allies).length,
        totalAllies: state.allies.length,
        tier: state.dailyTrialTier || 'standard',
        usedAuto: Boolean(state.battleUsedAuto),
        skipTitleEval: true
      });
      lastBattleXpResult = dailyRes.xpResult || { leveledUp: false, rank: getCurrentRank(), gained: 0 };
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      const tierPrefix = dailyRes.tier === 'shura' ? '🔥 修羅' : '';
      const xpSuffix = dailyRes.xpGained > 0 ? `・+${dailyRes.xpGained} EXP` : '';
      addLog(`🏆 ${tierPrefix}每日戰國試煉 #${dailyRes.dateKey} 通關！評級【${dailyRes.grade}】（R.${dailyRes.rounds}・存活 ${dailyRes.survivors}/${dailyRes.totalAllies}${xpSuffix}）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 900);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      const rushRes = BossRushEngine.onWaveCleared();
      lastBattleXpResult = rushRes.xpResult || { leveledUp: false, rank: getCurrentRank(), gained: 0 };
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`🔥 名將連戰第 ${rushRes.clearedWave} 波【${rushRes.bossName}】擊破！（軍功 +${rushRes.xpGained}・請從 3 項祝福擇 1 迎戰第 ${rushRes.nextWave} 波！）`, 'crit');
      renderAll();
      BossRushEngine.openBlessingDraft();
      return true;
    }

    if (state.battleContext === 'squad_vs' && typeof SquadChallengeArena !== 'undefined') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1000);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`🤝 軍團切磋勝利！以 ${state.round} 回合擊敗好友約戰碼【${state.squadChallengeCode || ''}】軍團（主線存檔零影響）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (state.battleContext === 'traveler_spar') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1000);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      const trav = TravelerSparBackup.getActiveTraveler();
      const chId = (trav && trav.chId) || campaignState.activeChapterId;
      if (!v2Progress.drill) v2Progress.drill = normalizeDrill(null);
      if (chId && !v2Progress.drill.travelersMet.includes(chId)) {
        v2Progress.drill.travelersMet.push(chId);
      }
      lastBattleXpResult = grantPartyXp(55);
      state.drillWarmupBuff = {
        active: true,
        moraleBonus: 12,
        bondBonus: 25,
        spFull: true,
        label: `${trav ? trav.name : '名將'}切磋指點`
      };
      saveV2Meta();
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`⚔ 與神祕旅將【${trav ? trav.name : '名將'}】切磋大勝！軍功 +${lastBattleXpResult.gained}，下戰享「士氣+12・開局軍氣+25%・SP全滿」（主線兵力無損）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (state.battleContext === 'quick_skirmish') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1000);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      lastBattleWildDrop = null;
      lastBattleXpResult = { leveledUp: false, rank: getCurrentRank(), gained: 0 };
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`⚡ 首戰試玩大勝！以 ${state.round} 回合突破蛇甘先鋒陣線（試玩模式・不影響主線存檔）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (state.battleContext === 'event_replay') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1000);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      lastBattleWildDrop = null;
      lastBattleXpResult = { leveledUp: false, rank: getCurrentRank(), gained: 0 };
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`🔁 事件重演大勝！以 ${state.round} 回合重破【${state.currentBattleTitle || '戰役事件關'}】（演武模擬・不影響主線存檔）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (state.battleContext === 'six_generals') {
      getLiving(state.allies).forEach((u) => {
        triggerUnitAnimation(u.id, 'is-celebrating', 1000);
        const sp = allyRowSprites.get(u.id);
        if (sp && !sp.destroyed) sp.setAnimState('attack');
      });
      const trialDef = (GAME_CONFIG.sixGeneralsTrials || []).find((t) => t.id === state.activeSixGeneralsId) || (GAME_CONFIG.sixGeneralsTrials || [])[0];
      if (!Array.isArray(v2Progress.sixGeneralsCleared)) v2Progress.sixGeneralsCleared = [];
      const isFirstClear = Boolean(trialDef && !v2Progress.sixGeneralsCleared.includes(trialDef.id));
      if (isFirstClear && trialDef) {
        v2Progress.sixGeneralsCleared.push(trialDef.id);
      }
      const xpAward = trialDef ? (isFirstClear ? trialDef.firstXp : trialDef.repeatXp) : 800;
      const prevLv = getCurrentRank().lv;
      lastBattleWildDrop = null;
      lastBattleXpResult = grantPartyXp(xpAward);
      const newLv = getCurrentRank().lv;
      state.lastSixGeneralsResult = {
        trialId: trialDef ? trialDef.id : '',
        trialName: trialDef ? trialDef.name : (state.currentBattleTitle || '六將終局討伐'),
        isFirstClear,
        xpGained: lastBattleXpResult.gained,
        prevLv,
        newLv,
        clearedCount: v2Progress.sixGeneralsCleared.length,
        totalCount: (GAME_CONFIG.sixGeneralsTrials || []).length
      };
      saveV2Meta();
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`👑 六將終局討伐大勝！【${state.lastSixGeneralsResult.trialName}】${isFirstClear ? '首通制霸' : '再戰凱旋'}（軍功 +${lastBattleXpResult.gained}・目前 Lv.${newLv}・進度 ${state.lastSixGeneralsResult.clearedCount}/${state.lastSixGeneralsResult.totalCount}）！`, 'crit');
      showResultOverlay(true);
      return true;
    }

    if (chapterNode && ownerChapter && ownerChapter.id === 'ch0') {
      lastBattleWildDrop = null;
      const alreadyCleared = CampaignEngine.isNodeCleared('ch0', chapterNode.id);
      CampaignEngine.markNodeCleared('ch0', chapterNode.id);
      const recruitId = chapterNode.recruitCoreId || null;
      const recruitDef = recruitId ? GAME_CONFIG.allies.find((a) => a.id === recruitId) : null;
      applyActiveSquadToParty(true);
      state.allies.forEach((u) => {
        if (!u) return;
        if (recruitId && u.id === recruitId) {
          u.hp = u.maxHp;
          u.morale = Math.max(u.morale || 78, 82);
        } else if (u.hp > 0) {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.5));
        }
      });
      state.sp = Math.min(state.maxSp, state.sp + 15);
      const proXp = alreadyCleared ? 0 : Math.max(0, Number(chapterNode.prologueXp) || 10);
      lastBattleXpResult = proXp > 0
        ? grantPartyXp(proXp)
        : { leveledUp: false, rank: getCurrentRank(), gained: 0 };
      const unlockedCnt = state.allies.length;
      const rel = chapterNode.recruitRelation || '';
      const relTagZh = rel === 'vanguard'
        ? '秦軍先遣'
        : rel === 'volunteer'
          ? '秦國義勇'
          : rel === 'temporary'
            ? '循戰火暫列同伍'
            : '同伴';
      const relActionZh = rel === 'temporary'
        ? '暫列同行（非同村起點，後段正式入隊）'
        : '結伴同行';
      const recruitSummary = recruitDef
        ? `🎖 ${relTagZh}【${recruitDef.name}】${relActionZh}！目前五人伍已集結 ${unlockedCnt}/5 人！${chapterNode.recruitQuote ? ` ${chapterNode.recruitQuote}` : ''}`
        : `🌱 突破【${chapterNode.label}】！`;
      lastClearedChapterNode = {
        chapter: ownerChapter,
        node: chapterNode,
        isFinal: false,
        isPrologue: true,
        recruitAlly: recruitDef || null,
        recruitRelation: rel,
        unlockedCount: unlockedCnt,
        rewardNote: recruitSummary
      };
      state.activeNodeId = null;
      state.dualWaveIndex = 0;
      grantMapSafeBuffer();
      saveV2Meta();
      saveProgress(false, 'map');
      RetroSFX.setBgmMode('none');
      RetroSFX.victory();
      if (recruitDef) RetroSFX.recruit(1.25);
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
      addLog(`🌱 【城戶官道集結】突破【${chapterNode.label}】（起步軍功 +${lastBattleXpResult.gained}，不計入主線 8/8 勝場）！${recruitSummary}`, 'crit');
      showResultOverlay(true);
      return true;
    }

    const finalNode = ownerChapter ? CampaignEngine.getFinalNode(ownerChapter.id) : null;
    const isFinalChapterNode = Boolean(chapterNode && finalNode && chapterNode.id === finalNode.id);
    const isDualFinale = Boolean(chapterNode && chapterNode.type === 'dual_battle' && isFinalChapterNode);

    const beatElite = !isNodeBattle && state.battleContext === 'elite';
    const beatBoss = !isNodeBattle && (state.battleContext === 'boss' || (!beatElite && state.enemies.some((e) => e.id === 'bakukoshin')));
    const curDiffKey = (v2Prefs.difficulty === 'kid' || v2Prefs.difficulty === 'hard') ? v2Prefs.difficulty : 'normal';
    const targetChId = (ownerChapter && ownerChapter.id) || 'ch1';
    const chProgBefore = CampaignEngine.getProgress(targetChId);
    const nodeWasClearedBefore = Boolean(chapterNode && chProgBefore.clearedNodes.includes(chapterNode.id));
    const bossWasClearedBefore = Boolean(beatBoss && (mapState.bossCleared || chProgBefore.cleared));
    const eliteWasClearedBefore = Boolean(beatElite && v2Progress.eliteCleared);
    const diffWasClearedBefore = Boolean(chProgBefore.clearsByDiff && chProgBefore.clearsByDiff[curDiffKey]);
    const chWasClearedBefore = Boolean(chProgBefore.cleared);
    let nodeRewardNote = '';

    if (chapterNode && ownerChapter) {
      const chProg = CampaignEngine.getProgress(ownerChapter.id);
      const alreadyGotItem = Boolean(chapterNode.rewardItemId && chProg.foundItems.includes(chapterNode.rewardItemId));
      const linkedChest = chapterNode.rewardItemId
        ? (ownerChapter.mapChests || []).find((mc) => mc.id === chapterNode.rewardItemId)
        : null;
      CampaignEngine.markNodeCleared(ownerChapter.id, chapterNode.id, {
        solvedPuzzle: Boolean(chapterNode.type === 'puzzle'),
        rewardItemId: linkedChest ? null : (chapterNode.rewardItemId || null),
        diffKey: curDiffKey
      });
      if (linkedChest && !alreadyGotItem) {
        state.allies.forEach((a) => {
          if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.35));
        });
        state.sp = Math.min(state.maxSp, state.sp + 20);
        nodeRewardNote = linkedChest.kind === 'token'
          ? `✨ 破關信物點【${linkedChest.name}】已在【${ownerChapter.mapTitle}】發光顯現，返回地圖踩點領取！`
          : `🎁 本章實地金箱【${linkedChest.name}】藏於側道，返回【${ownerChapter.mapTitle}】探索即可開啟！`;
      } else if (chapterNode.rewardItemId && !alreadyGotItem) {
        nodeRewardNote = CampaignEngine.applyNodeReward(chapterNode);
      }
      if (state.tacticalEvent) {
        if (state.tacticalEvent.bonusRewardType === 'scorch_warmup') {
          state.drillWarmupBuff = {
            active: true,
            source: 'hangu_scorch',
            moraleBonus: state.tacticalEvent.moraleBonus || 10,
            bondBonus: state.tacticalEvent.bondBonus || 15,
            spFull: false,
            label: '函谷焚塔餘威'
          };
          nodeRewardNote = `${nodeRewardNote ? `${nodeRewardNote} ` : ''}🔥 下戰享「函谷焚塔餘威」（開戰士氣 +${state.drillWarmupBuff.moraleBonus}・軍氣 +${state.drillWarmupBuff.bondBonus}%）！`;
        } else if (state.tacticalEvent.bonusRewardType === 'houken_ward') {
          state.drillWarmupBuff = {
            active: true,
            source: 'houken_ward',
            moraleBonus: state.tacticalEvent.moraleBonus || 12,
            bondBonus: state.tacticalEvent.bondBonus || 20,
            spFull: Boolean(state.tacticalEvent.spFull !== false),
            label: '破武餘威'
          };
          nodeRewardNote = `${nodeRewardNote ? `${nodeRewardNote} ` : ''}⚡ 下戰享「破武餘威」（開戰士氣 +${state.drillWarmupBuff.moraleBonus}・軍氣 +${state.drillWarmupBuff.bondBonus}%・SP 全滿）！`;
        } else if (state.tacticalEvent.bonusRewardType === 'bagua_break') {
          state.drillWarmupBuff = {
            active: true,
            source: 'bagua_break',
            moraleBonus: state.tacticalEvent.moraleBonus || 15,
            bondBonus: state.tacticalEvent.bondBonus || 25,
            spFull: Boolean(state.tacticalEvent.spFull !== false),
            label: '破陣先機'
          };
          nodeRewardNote = `${nodeRewardNote ? `${nodeRewardNote} ` : ''}🌀 下戰享「破陣先機」（開戰士氣 +${state.drillWarmupBuff.moraleBonus}・軍氣 +${state.drillWarmupBuff.bondBonus}%・SP 全滿）！`;
        } else if (state.tacticalEvent.bonusRewardType === 'bonus_rations') {
          const maxRat = getBaseRationsLimit();
          const prevRat = state.items.rations || 0;
          const addRat = state.tacticalEvent.bonusRations || 2;
          state.items.rations = Math.min(maxRat, prevRat + addRat);
          const gainedRat = state.items.rations - prevRat;
          nodeRewardNote = `${nodeRewardNote ? `${nodeRewardNote} ` : ''}${gainedRat > 0 ? `🥷 截獲趙軍軍糧 +${gainedRat}（持有 ${state.items.rations}/${maxRat}）！` : `🥷 截獲趙軍糧車（軍糧已滿 ${state.items.rations}/${maxRat}）！`}`;
        }
      }
      mapState.randomWins += 1;
    } else if (beatBoss) {
      mapState.bossCleared = true;
      mapRuntime.staticLayerDirty = true;
      CampaignEngine.markNodeCleared('ch1', 'shakan_boss', { diffKey: curDiffKey });
    } else if (beatElite) {
      v2Progress.eliteCleared = true;
      mapState.randomWins += 1;
    } else {
      mapState.randomWins += 1;
    }

    lastClearedChapterNode = chapterNode && ownerChapter
      ? { chapter: ownerChapter, node: chapterNode, isFinal: isFinalChapterNode, rewardNote: nodeRewardNote }
      : null;

    const preHealHp = state.allies.reduce((sum, a) => sum + a.hp, 0);
    const preHealMaxHp = Math.max(1, state.allies.reduce((sum, a) => sum + a.maxHp, 0));
    const preHealSurvivors = getLiving(state.allies).length;

    // 王騎彩蛋戰績與標準進度分標統計（維持既有存檔結構向後相容）
    const isEggWin = Boolean(state.battleUsedEasterEgg || state.allies.some((a) => a.id === 'ouki'));
    lastBattleWasEasterEgg = isEggWin;
    if (!v2Progress.standardStats) v2Progress.standardStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
    if (!v2Progress.bonusStats) v2Progress.bonusStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
    if (isEggWin) {
      v2Progress.bonusStats.wins += 1;
      v2Progress.usedEasterEgg = true;
      if (isFinalChapterNode && ownerChapter && !v2Progress.bonusStats.chaptersCleared.includes(ownerChapter.id)) {
        v2Progress.bonusStats.chaptersCleared.push(ownerChapter.id);
      } else if (beatBoss && !v2Progress.bonusStats.chaptersCleared.includes('ch1')) {
        v2Progress.bonusStats.chaptersCleared.push('ch1');
      }
    } else {
      v2Progress.standardStats.wins += 1;
      if (isFinalChapterNode && ownerChapter && !v2Progress.standardStats.chaptersCleared.includes(ownerChapter.id)) {
        v2Progress.standardStats.chaptersCleared.push(ownerChapter.id);
      } else if (beatBoss && !v2Progress.standardStats.chaptersCleared.includes('ch1')) {
        v2Progress.standardStats.chaptersCleared.push('ch1');
      }
    }
    v2Progress.totalWins = Math.max(v2Progress.totalWins + 1, v2Progress.standardStats.wins + v2Progress.bonusStats.wins);
    v2Progress.winStreak = (v2Progress.winStreak || 0) + 1;
    lastNewlyRecruitedAllies = syncRecruitedAlliesFromCampaign();
    const allChaptersCleared = CAMPAIGN_CHAPTERS.every((c) => CampaignEngine.getProgress(c.id).cleared);
    if ((chapterNode && chapterNode.id === 'luoyang_dual') || allChaptersCleared) {
      v2Progress.lastBattleOutcome = 'unify_realm';
    } else if (preHealSurvivors <= 2 || preHealHp / preHealMaxHp <= 0.35) {
      v2Progress.lastBattleOutcome = 'comeback_win';
    } else if (v2Progress.totalWins === 1) {
      v2Progress.lastBattleOutcome = 'first_win';
    } else {
      v2Progress.lastBattleOutcome = 'win_streak';
    }

    // 童子兵難度戰後自動休整回復 30% 兵力，讓孩子打起來更有成就感
    const diff = getDifficultyCfg();
    if (diff.postBattleHealPct > 0) {
      state.allies.forEach((u) => {
        if (u.hp > 0) {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * diff.postBattleHealPct));
        }
      });
    }

    // 勝利慶祝 Q 版跳躍＋v30 軍功曲線（Lv.1–Lv.20＋高等野怪衰減＋已討伐防重刷）＋貼紙成就檢定
    getLiving(state.allies).forEach((u) => {
      triggerUnitAnimation(u.id, 'is-celebrating', 1100);
      const sp = allyRowSprites.get(u.id);
      if (sp && !sp.destroyed) sp.setAnimState('attack');
    });
    const activeChForXp = ownerChapter || CampaignEngine.getActiveChapter();
    const chOrder = activeChForXp ? activeChForXp.order : 1;
    const curLvForXp = getCurrentRank().lv;
    const overlevelMul = calcOverlevelXpFactor(curLvForXp, chOrder);
    const lureModeCfg = state.battleLureBonus ? getEncounterModeCfg('lure') : null;
    const baseRandomXp = 26 + Math.max(0, chOrder - 1) * 8;
    const rawXpGain = (chapterNode && chapterNode.puzzleMode === 'tactical_event' && Number(chapterNode.rewardAmount) > 0)
      ? Number(chapterNode.rewardAmount)
      : isDualFinale
        ? 115 + chOrder * 15
        : isFinalChapterNode
          ? 80 + chOrder * 14
          : chapterNode
            ? 50 + chOrder * 10
            : beatElite
              ? 135
              : beatBoss
                ? 80
                : Math.round(baseRandomXp * (lureModeCfg ? lureModeCfg.xpMul : 1));
    let xpGain = rawXpGain;
    let xpTagNote = '';
    if (state.battleContext === 'random') {
      xpGain = Math.max(8, Math.round(rawXpGain * overlevelMul));
      if (overlevelMul < 1) xpTagNote = '（等級領先衰減）';
      else if (overlevelMul > 1) xpTagNote = '（越級鍛鍊加成）';
    } else if (nodeWasClearedBefore || bossWasClearedBefore || eliteWasClearedBefore) {
      if (curDiffKey === 'kid') {
        xpGain = 0;
        xpTagNote = '（體驗模式首領已討伐・不重領首通軍功）';
      } else if ((isFinalChapterNode || beatBoss) && !diffWasClearedBefore) {
        xpGain = Math.max(20, Math.round(rawXpGain * 0.70));
        xpTagNote = curDiffKey === 'hard' ? '（👑 千人將首次制霸獎勵）' : '（★ 標準難度首次制霸獎勵）';
      } else {
        xpGain = Math.max(10, Math.round(rawXpGain * 0.25));
        xpTagNote = '（已討伐演練）';
      }
    }
    let lureLootNote = '';
    if (state.battleContext === 'random' && lureModeCfg && lureModeCfg.rationBonus > 0) {
      const maxRations = getBaseRationsLimit();
      const prevRations = state.items.rations || 0;
      if (prevRations < maxRations) {
        state.items.rations = Math.min(maxRations, prevRations + lureModeCfg.rationBonus);
        lureLootNote = ` 🥁 引敵加成：軍功 +30%・繳獲軍糧 +${state.items.rations - prevRations}！`;
      } else {
        lureLootNote = ` 🥁 引敵加成：軍功 +30%（軍糧已滿）！`;
      }
    }
    lastBattleWildDrop = state.battleContext === 'random' ? rollWildConsumableDrop() : null;
    const wildDropNote = lastBattleWildDrop
      ? (lastBattleWildDrop.capped
          ? ' 🎁 繳獲補給（行囊已達上限）！'
          : ` 🎁 繳獲消耗品：【${lastBattleWildDrop.icon} ${lastBattleWildDrop.name} +1】（${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}）！`)
      : '';
    state.battleLureBonus = false;
    // v35：千人將金印（手操制霸／無傷制霸）—— 僅在千人將難度擊敗守將／終戰時登錄，不新增 localStorage 鍵
    lastBattleHardSeals = null;
    if (curDiffKey === 'hard' && (beatBoss || isFinalChapterNode)) {
      if (!v2Progress.hardSeals) v2Progress.hardSeals = normalizeHardSeals(null);
      const earnedManual = !state.battleUsedAuto;
      const earnedFlawless = preHealSurvivors === state.allies.length;
      const newManual = earnedManual && !v2Progress.hardSeals.manual.includes(targetChId);
      const newFlawless = earnedFlawless && !v2Progress.hardSeals.flawless.includes(targetChId);
      if (newManual) v2Progress.hardSeals.manual.push(targetChId);
      if (newFlawless) v2Progress.hardSeals.flawless.push(targetChId);
      let prestigeXpBonus = 0;
      if (earnedManual && earnedFlawless && xpGain > 0) {
        prestigeXpBonus = Math.max(12, Math.round(xpGain * 0.20));
        xpGain += prestigeXpBonus;
      }
      if (earnedManual || earnedFlawless) {
        lastBattleHardSeals = {
          chapterId: targetChId,
          manual: earnedManual,
          flawless: earnedFlawless,
          newManual,
          newFlawless,
          prestigeXpBonus,
          manualCount: v2Progress.hardSeals.manual.length,
          flawlessCount: v2Progress.hardSeals.flawless.length
        };
      }
    }
    lastBattleXpResult = grantPartyXp(xpGain);
    unlockSticker('first_win', true);
    if (getLiving(state.allies).length === state.allies.length) {
      unlockSticker('flawless', true);
    }
    if (beatBoss || isFinalChapterNode) unlockSticker('boss_slayer', true);
    if (beatElite || isDualFinale) unlockSticker('great_general', true);

    state.activeNodeId = null;
    state.dualWaveIndex = 0;
    grantMapSafeBuffer();
    // 戰後回寫存活／兵力／士氣／duelUsedCount 與戰役進度並自動存檔
    saveProgress(false, 'map');
    RetroSFX.setBgmMode('none');
    RetroSFX.victory();
    if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakVictory();
    const clearTierBadge = (isFinalChapterNode || beatBoss)
      ? (curDiffKey === 'hard' ? '【👑 千人將制霸】' : curDiffKey === 'kid' ? '【🌱 體驗完成】' : '【★ 標準制霸】')
      : '';
    const unlockedNextCh = (!chWasClearedBefore && (isFinalChapterNode || beatBoss))
      ? CAMPAIGN_CHAPTERS.find((c) => c.order === chOrder + 1)
      : null;
    addLog(
      isFinalChapterNode && ownerChapter
        ? `🏆 ${ownerChapter.title}${clearTierBadge}！擊潰【${chapterNode.label}】（軍功 +${lastBattleXpResult.gained}${xpTagNote}）！${nodeRewardNote ? ` ${nodeRewardNote}` : ''}`
        : chapterNode && ownerChapter
          ? `攻克 ${ownerChapter.shortTitle}【${chapterNode.label}】（軍功 +${lastBattleXpResult.gained}${xpTagNote}）！${nodeRewardNote}`
          : beatElite
            ? `魏軍增援精銳崩潰！飛信隊威震中原（軍功 +${lastBattleXpResult.gained}${xpTagNote}）！`
            : beatBoss
              ? `縛虎申主力崩潰！蛇甘平原隘口${clearTierBadge}（軍功 +${lastBattleXpResult.gained}${xpTagNote}）！`
              : `成功擊退【${state.currentBattleTitle}】（軍功 +${lastBattleXpResult.gained}${xpTagNote}）！${lureLootNote}${wildDropNote}返回地圖享安全緩衝。`,
      'crit'
    );
    if (lastBattleHardSeals) {
      if (lastBattleHardSeals.manual && lastBattleHardSeals.flawless) {
        addLog(`🏅【千人將雙金印】手操（無AUTO）＋無傷制霸達成！榮耀軍功 +${lastBattleHardSeals.prestigeXpBonus}（+20%），已刻印於戰功證書！`, 'crit');
      } else if (lastBattleHardSeals.manual) {
        addLog('🎖【千人將金印：手操制霸】全程未啟用 AUTO 制霸千人將！已刻印於榮耀證書！', 'crit');
      } else if (lastBattleHardSeals.flawless) {
        addLog('👑【千人將金印：無傷制霸】全員存活零陣亡制霸千人將！已刻印於榮耀證書！', 'crit');
      }
    }
    if (unlockedNextCh) {
      addLog(`🗺 已解鎖下一章【${unlockedNextCh.title}】！可於地圖左上「天下輿圖」切章前進！`, 'crit');
    }
    if (lastNewlyRecruitedAllies.length > 0) {
      RetroSFX.recruit(lastBattleXpResult.leveledUp ? 2.35 : 1.75);
      addLog(`🎖 新戰友【${lastNewlyRecruitedAllies.map((a) => a.name).join('、')}】正式加入飛信隊！可至軍營「⚔ 編隊」切換上陣！`, 'crit');
    }
    if (lastBattleXpResult.leveledUp) {
      RetroSFX.levelUp(1.65);
      addLog(`⭐ 飛信隊晉升【Lv.${lastBattleXpResult.rank.lv}/${getMaxLevel()} ${lastBattleXpResult.rank.title}】！全軍武力與兵力上限提升！`, 'crit');
    }
    showResultOverlay(true);
    return true;
  }

  if (getLiving(state.allies).length === 0) {
    state.phase = 'defeat';
    state.isResolving = false;
    state.hasActiveBattle = false;
    state.activeNodeId = null;
    state.dualWaveIndex = 0;
    state.allOutCooldown = 0;
    state.awakenCooldown = 0;
    lastClearedChapterNode = null;
    lastNewlyRecruitedAllies = [];
    lastBattleHardSeals = null;
    lastBattleWasEasterEgg = Boolean(state.battleUsedEasterEgg || state.allies.some((a) => a.id === 'ouki'));
    BattleTutorial.onBattleEnded();
    if (state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
      BossRushEngine.onRunEnded('defeat');
    } else if (state.battleContext !== 'daily' && state.battleContext !== 'squad_vs' && state.battleContext !== 'traveler_spar' && state.battleContext !== 'quick_skirmish' && state.battleContext !== 'event_replay' && state.battleContext !== 'six_generals') {
      v2Progress.winStreak = 0;
      v2Progress.lastBattleOutcome = 'defeat_retry';
      saveV2Meta();
      grantMapSafeBuffer();
      saveProgress(false, 'map');
      refreshTitleSaveState();
    }
    RetroSFX.setBgmMode('none');
    RetroSFX.defeat();
    addLog(
      state.battleContext === 'quick_skirmish'
        ? '⚡ 首戰試玩結束！主線存檔完整保留，隨時可再玩一次或返回標題！'
        : state.battleContext === 'event_replay'
          ? '🔁 事件重演結束！主線存檔與兵力完整還原，隨時可再演武挑戰！'
          : state.battleContext === 'six_generals'
            ? '👑 六將終局討伐暫挫！主線兵力與存檔毫髮無傷，調整流派主槽與軍師錦囊後隨時再戰！'
            : state.battleContext === 'traveler_spar'
            ? '⚔ 旅將切磋點到為止！返回地圖主線兵力毫髮無傷，調整陣型後可隨時再切磋！'
            : state.battleContext === 'squad_vs'
              ? '🤝 好友軍團切磋惜敗！主線存檔零影響，調整陣型後再戰一回合！'
              : state.battleContext === 'boss_rush'
                ? '🔥 名將連戰落敗！本輪連破紀錄已結算，主線存檔完全不受影響。'
                : state.battleContext === 'daily'
                  ? '每日試煉落敗！不影響主線存檔，可立即重挑戰今日題目！'
                  : '飛信隊力戰不敵，暫時撤回起點營地重整…',
      'enemy'
    );
    showResultOverlay(false);
    return true;
  }

  return false;
}

function showResultOverlay(isWin) {
  const v23T = getV23Text();
  const curLangTop = MuseCopy.getLang();
  const isQuickSkirmish = state.battleContext === 'quick_skirmish';
  const isEventReplay = state.battleContext === 'event_replay';
  const isSixGenerals = state.battleContext === 'six_generals';
  const mvpOutcome = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.finalizeBattleOutcome(isWin) : null;
  const bondOutcome = (isWin && !isQuickSkirmish && !isEventReplay && typeof AllyBondRelations !== 'undefined')
    ? AllyBondRelations.recordBattleVictory(state.allies)
    : null;
  const bondStripHtml = (bondOutcome && typeof AllyBondRelations !== 'undefined')
    ? AllyBondRelations.formatResultStripHtml(bondOutcome)
    : '';
  const mvpStripHtml = (() => {
    if (!mvpOutcome || !mvpOutcome.mvp) return bondStripHtml;
    const mvp = mvpOutcome.mvp;
    const locMvpName = curLangTop === 'zh'
      ? mvp.name
      : (typeof replaceV34Entities === 'function' ? replaceV34Entities(mvp.name, curLangTop) : mvp.name);
    const newly = Array.isArray(mvpOutcome.newlyUnlocked) ? mvpOutcome.newlyUnlocked : [];
    const unlockBadge = newly.length > 0
      ? `<span class="mvp-sub">${v23T.mvpUnlockedPrefix}${newly.map((t) => `${t.icon}${t.name}`).join('・')}${v23T.mvpUnlockedSuffix}</span>`
      : (mvpOutcome.fullHpWin
          ? `<span class="mvp-sub">${v23T.mvpFlawless}</span>`
          : (mvpOutcome.flawless ? `<span class="mvp-sub">${v23T.mvpZeroKo || v23T.mvpFlawless}</span>` : ''));
    const parenSummary = (curLangTop === 'en' || curLangTop === 'ko')
      ? ` (${mvp.summaryLine})`
      : `（${mvp.summaryLine}）`;
    return `<div class="result-mvp-strip" id="result-mvp-strip" style="grid-column:1 / -1;">
      <span>🏆 <strong>${v23T.mvpLabel}${locMvpName}</strong>${parenSummary}</span>
      ${unlockBadge}
    </div>${bondStripHtml}`;
  })();

  if (DOM.btnResultShare && v23T.resultShareBtn) {
    DOM.btnResultShare.textContent = v23T.resultShareBtn;
  }

  const remainingHp = state.allies.reduce((sum, a) => sum + a.hp, 0);
  const totalMaxHp = state.allies.reduce((sum, a) => sum + a.maxHp, 0);
  const survivors = getLiving(state.allies).length;
  const isDaily = state.battleContext === 'daily';
  const isBossRush = state.battleContext === 'boss_rush';
  const isSquadVs = state.battleContext === 'squad_vs';
  const isTravelerSpar = state.battleContext === 'traveler_spar';
  const isRandom = state.battleContext === 'random';
  const isElite = state.battleContext === 'elite';
  const clearedInfo = (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node') ? lastClearedChapterNode : null;
  const rank = getCurrentRank();
  const diff = getDifficultyCfg();
  const outcomeKey = isWin ? (v2Progress.lastBattleOutcome || 'first_win') : 'defeat_retry';
  const stdWins = v2Progress.standardStats ? v2Progress.standardStats.wins : v2Progress.totalWins;
  const eggWins = v2Progress.bonusStats ? v2Progress.bonusStats.wins : 0;
  const recruitNote = isWin && !isDaily && !isBossRush && !isSquadVs && !isTravelerSpar && !isQuickSkirmish && !isEventReplay && !isSixGenerals && lastNewlyRecruitedAllies.length > 0
    ? (() => {
        const names = lastNewlyRecruitedAllies.map((a) => (curLangTop === 'zh' ? a.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(a.name, curLangTop) : a.name))).join(curLangTop === 'en' ? ', ' : '、');
        return curLangTop === 'en'
          ? ` 🎖 New ally [${names}] recruited! Assign in Camp -> Squad.`
          : curLangTop === 'ja'
            ? ` 🎖 新仲間【${names}】が加入！陣営「⚔ 編成」で配置可能！`
            : curLangTop === 'ko'
              ? ` 🎖 새 동료 【${names}】 합류! 진영「⚔ 편성」에서 배치하세요!`
              : ` 🎖 新戰友【${names}】入隊，可至軍營「⚔ 編隊」調度！`;
      })()
    : '';

  const dUi = (typeof getDailyUiText === 'function') ? getDailyUiText() : null;
  if (DOM.btnResultNextCh) {
    DOM.btnResultNextCh.classList.add('hidden');
    delete DOM.btnResultNextCh.dataset.nextChId;
    DOM.btnResultNextCh.textContent = curLangTop === 'en'
      ? '🚀 Next Chapter'
      : curLangTop === 'ja'
        ? '🚀 次の章へ'
        : curLangTop === 'ko'
          ? '🚀 다음 장으로'
          : '🚀 前進下一章';
  }
  if (DOM.btnResultTitle && dUi && dUi.resBtnTitle) {
    DOM.btnResultTitle.textContent = dUi.resBtnTitle;
  }
  if (DOM.btnResultDailyCopy) {
    DOM.btnResultDailyCopy.classList.toggle('hidden', !((isDaily && isWin) || isBossRush || isSquadVs));
    DOM.btnResultDailyCopy.textContent = isSquadVs
      ? (curLangTop === 'en' ? '📤 Share My Squad Link' : curLangTop === 'ja' ? '📤 対戦リンク複製' : curLangTop === 'ko' ? '📤 내 대전 링크 복사' : '📤 複製我的約戰連結')
      : (isBossRush
          ? (curLangTop === 'en' ? '📋 Copy Rush Report' : curLangTop === 'ja' ? '📋 連戦戦報をコピー' : curLangTop === 'ko' ? '📋 연전 전보 복사' : '📋 複製連戰戰報')
          : ((dUi && dUi.resBtnCopy) || '📋 複製試煉戰報'));
  }
  if (DOM.btnResultRestart) {
    const isChapterNodeCtx = state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node';
    const hideRestartBtn = Boolean(isRandom || (clearedInfo && clearedInfo.isPrologue) || (isWin && isChapterNodeCtx));
    DOM.btnResultRestart.classList.toggle('hidden', hideRestartBtn);
    const curLangR = curLangTop;
    DOM.btnResultRestart.textContent = isQuickSkirmish
      ? (curLangR === 'en' ? '⚡ Play Again' : curLangR === 'ja' ? '⚡ もう一度' : curLangR === 'ko' ? '⚡ 다시 체험' : '⚡ 再玩一次')
      : isEventReplay
        ? (curLangR === 'en' ? '🔁 Replay Event' : curLangR === 'ja' ? '🔁 もう一度再演' : curLangR === 'ko' ? '🔁 다시 재연' : '🔁 再演一次')
        : isSixGenerals
          ? (curLangR === 'en' ? '👑 Retry Trial' : curLangR === 'ja' ? '👑 同試練を再戦' : curLangR === 'ko' ? '👑 시련 재도전' : '👑 再戰本試煉')
          : isTravelerSpar
            ? (curLangR === 'en' ? '⚔ Spar Again' : curLangR === 'ja' ? '⚔ もう一度手合わせ' : curLangR === 'ko' ? '⚔ 다시 대련' : '⚔ 再次切磋')
            : (isSquadVs
                ? (curLangR === 'en' ? '⚔ Rematch Squad' : curLangR === 'ja' ? '⚔ 再戦' : curLangR === 'ko' ? '⚔ 재대결' : '⚔ 再戰好友軍團')
                : (isBossRush
                    ? (curLangR === 'en' ? '🔥 New Run (W.1)' : curLangR === 'ja' ? '🔥 新規挑戦 (W.1)' : curLangR === 'ko' ? '🔥 새 도전 (W.1)' : '🔥 再開新輪 (W.1)')
                    : (isDaily
                        ? ((dUi && dUi.resBtnRetry) || '↻ 再戰今日試煉')
                        : (curLangR === 'en' ? '⚔ Retry Ch.1 Boss (Full HP)' : curLangR === 'ja' ? '⚔ Ch.1 BOSS再戦（全回復）' : curLangR === 'ko' ? '⚔ Ch.1 BOSS 재전 (완전회복)' : '⚔ 重戰 Ch.1 BOSS（滿狀態）'))));
  }

  if (isSixGenerals) {
    const sgLang = curLangTop;
    const sgRes = state.lastSixGeneralsResult || {};
    const trialDef = (GAME_CONFIG.sixGeneralsTrials || []).find((t) => t.id === state.activeSixGeneralsId) || (GAME_CONFIG.sixGeneralsTrials || [])[0];
    const locTrialName = sgLang === 'zh'
      ? (trialDef ? trialDef.name : (state.currentBattleTitle || '六將終局討伐'))
      : (typeof localizeGameLine === 'function' ? localizeGameLine(trialDef ? trialDef.name : (state.currentBattleTitle || '六將終局討伐'), sgLang) : (trialDef ? trialDef.name : 'Six Generals Trial'));
    const clearedCnt = Array.isArray(v2Progress.sixGeneralsCleared) ? v2Progress.sixGeneralsCleared.length : 0;
    const totalTrials = (GAME_CONFIG.sixGeneralsTrials || []).length || 3;
    const xpGained = isWin ? (sgRes.xpGained || (lastBattleXpResult ? lastBattleXpResult.gained : 0)) : 0;
    const auraNote = isWin && rank.lv >= 20
      ? (sgLang === 'en' ? ' 👑 Lv.20 Unmatched Great General Aura MAXED!' : sgLang === 'ja' ? ' 👑 Lv.20 天下無双大将軍オーラ解放！' : sgLang === 'ko' ? ' 👑 Lv.20 천하무쌍 대장군 오라 각성!' : ' 👑 已覺醒 Lv.20「天下無雙大將軍光環」！')
      : isWin && rank.lv >= 15
        ? (sgLang === 'en' ? ' ⚡ Lv.15 War God Aura Active!' : sgLang === 'ja' ? ' ⚡ Lv.15 飛信軍神オーラ発動中！' : sgLang === 'ko' ? ' ⚡ Lv.15 비신 군신 오라 발동 중!' : ' ⚡ 已啟動 Lv.15「飛信軍神光環」！')
        : '';
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = isWin
        ? (sgLang === 'en'
            ? `👑 Six Generals Trial Cleared (${clearedCnt}/${totalTrials}) · Lv.${rank.lv}/${getMaxLevel()} · +${xpGained} EXP`
            : sgLang === 'ja'
              ? `👑 六将終局討伐・制覇（${clearedCnt}/${totalTrials}）｜Lv.${rank.lv}/${getMaxLevel()}｜+${xpGained} EXP`
              : sgLang === 'ko'
                ? `👑 육장 종국 토벌 승리 (${clearedCnt}/${totalTrials}) · Lv.${rank.lv}/${getMaxLevel()} · +${xpGained} EXP`
                : `👑 六將終局討伐制霸（${clearedCnt}/${totalTrials}）｜Lv.${rank.lv}/${getMaxLevel()}｜軍功 +${xpGained}`)
        : (sgLang === 'en'
            ? `👑 Six Generals Trial Ended · Lv.${rank.lv}/${getMaxLevel()} (Main Save Intact)`
            : sgLang === 'ja'
              ? `👑 六将終局討伐・一時撤退｜Lv.${rank.lv}/${getMaxLevel()}（本編無傷）`
              : sgLang === 'ko'
                ? `👑 육장 종국 토벌 종료 · Lv.${rank.lv}/${getMaxLevel()} (메인 세이브 안전)`
                : `👑 六將終局討伐暫挫｜Lv.${rank.lv}/${getMaxLevel()}（主線兵力與存檔無損）`);
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin
        ? (sgLang === 'en'
            ? `True-roster Lv.${rank.lv} victory!${auraNote} Progress & EXP saved; main campaign map remains untouched.`
            : sgLang === 'ja'
              ? `真・本隊 Lv.${rank.lv} で強敵撃破！${auraNote} 軍功と制覇記録は永久保存されます。`
              : sgLang === 'ko'
                ? `진 본대 Lv.${rank.lv} 실전 승리!${auraNote} 경험치와 제패 기록이 영구 저장됩니다.`
                : `真・本隊 Lv.${rank.lv} 破局凱旋！${auraNote} 軍功與討伐進度已永久入帳，主線兵力毫髮無傷！`)
        : (sgLang === 'en'
            ? 'Zero campaign penalty! Swap Presets, Master Relics, or Strategist Stratagem and challenge again.'
            : sgLang === 'ja'
              ? '本編ペナルティなし！流派プリセット・主枠暗宝・軍師錦嚢を見直して再挑戦しよう！'
              : sgLang === 'ko'
                ? '본편 페널티 없음! 유파 프리셋·비보 주슬롯·군사 금낭을 조합해 다시 도전하세요!'
                : '本試煉不影響主線連勝與兵力！不妨一鍵切換流派、配好暗寶主槽與軍師錦囊再戰！');
    }
    if (isWin) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = isWin
      ? (sgLang === 'en' ? `👑 ${locTrialName} · Cleared!` : sgLang === 'ja' ? `👑 ${locTrialName}・制覇！` : sgLang === 'ko' ? `👑 ${locTrialName} · 제패!` : `👑 ${locTrialName}・大勝！`)
      : (sgLang === 'en' ? `👑 ${locTrialName} · Regroup` : sgLang === 'ja' ? `👑 ${locTrialName}・態勢立直し` : sgLang === 'ko' ? `👑 ${locTrialName} · 재정비` : `👑 ${locTrialName}・重整旗鼓`);
    DOM.resultTitle.className = isWin ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = isWin
      ? (sgLang === 'en'
          ? `Conquered [${locTrialName}] in R.${state.round} (${survivors}/${state.allies.length} alive) and earned +${xpGained} EXP toward Lv.20!`
          : sgLang === 'ja'
            ? `R.${state.round}（生存 ${survivors}/${state.allies.length}）で【${locTrialName}】を撃破し +${xpGained} EXP を獲得！`
            : sgLang === 'ko'
              ? `R.${state.round} (생존 ${survivors}/${state.allies.length}) 만에 【${locTrialName}】 격파! +${xpGained} EXP 획득!`
              : `以 R.${state.round}（存活 ${survivors}/${state.allies.length}）擊破【${locTrialName}】，豪取 +${xpGained} 軍功衝刺 Lv.20！`)
      : (sgLang === 'en'
          ? 'Your main campaign party & supplies are completely intact. Adjust your preset or stratagem and retry!'
          : sgLang === 'ja'
            ? '本編の兵力と携行品は完全無傷です。流派や軍師錦嚢を調整して再挑戦しよう！'
            : sgLang === 'ko'
              ? '메인 전역의 병력과 보급은 완전 안전합니다. 유파와 군사 금낭을 조정해 재도전하세요!'
              : '主線隊伍兵力與存檔完全無損！點下方按鈕即可再戰，或回六將討伐大廳切換流派！');
    if (DOM.btnResultMap) {
      DOM.btnResultMap.textContent = sgLang === 'en' ? '👑 Six Generals Lobby' : sgLang === 'ja' ? '👑 六将討伐ロビーへ' : sgLang === 'ko' ? '👑 육장 토벌 로비로' : '👑 返回六將討伐大廳';
    }
    const sgXpBarHtml = (typeof buildExpProgressHtml === 'function')
      ? `<div class="result-xp-wrap" style="grid-column:1 / -1;">${buildExpProgressHtml(sgLang, xpGained)}</div>`
      : '';
    const sgSparkCnt = (typeof InstinctSparkSystem !== 'undefined') ? InstinctSparkSystem.getTriggerCount() : 0;
    const sgStratCnt = state.battleStratagemUsedCount || 0;
    const sgExtraPill = (sgSparkCnt > 0 || sgStratCnt > 0)
      ? `<div class="result-build-strip" style="grid-column:1 / -1;"><span>🔥 ${sgLang === 'en' ? `Sparks ${sgSparkCnt}` : sgLang === 'ja' ? `点火 ${sgSparkCnt}` : sgLang === 'ko' ? `점화 ${sgSparkCnt}` : `點火 ${sgSparkCnt}`} · 📜 ${sgLang === 'en' ? `Stratagem ${sgStratCnt}` : sgLang === 'ja' ? `錦嚢 ${sgStratCnt}` : sgLang === 'ko' ? `금낭 ${sgStratCnt}` : `軍師錦囊 ${sgStratCnt}`}</span></div>`
      : '';
    const sgLblRound = sgLang === 'en' ? 'Rounds' : sgLang === 'ja' ? '総ターン' : sgLang === 'ko' ? '총 턴' : '總回合';
    const sgLblSurv = sgLang === 'en' ? 'Survivors' : sgLang === 'ja' ? '生存将士' : sgLang === 'ko' ? '생존 장수' : '存活將士';
    const sgLblHp = sgLang === 'en' ? 'Remaining HP' : sgLang === 'ja' ? '残存兵力' : sgLang === 'ko' ? '잔여 병력' : '殘餘兵力';
    DOM.resultStats.innerHTML = `
      <div class="result-mode-pill" id="result-six-generals-pill" style="grid-column:1 / -1;">👑 ${sgLang === 'en' ? `Six Generals Endgame (${clearedCnt}/${totalTrials}) · True Lv.${rank.lv} Roster` : sgLang === 'ja' ? `六将終局討伐（${clearedCnt}/${totalTrials}）｜真本隊 Lv.${rank.lv}` : sgLang === 'ko' ? `육장 종국 토벌 (${clearedCnt}/${totalTrials}) · 진 본대 Lv.${rank.lv}` : `六將終局討伐（${clearedCnt}/${totalTrials}）｜真・本隊 Lv.${rank.lv} 實戰`}</div>
      ${mvpStripHtml}
      ${sgXpBarHtml}
      ${sgExtraPill}
      <div><span class="result-stat-label">${sgLblRound}</span>R.${state.round}</div>
      <div><span class="result-stat-label">${sgLblSurv}</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">${sgLblHp}</span>${remainingHp}/${totalMaxHp}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isEventReplay) {
    const repLang = curLangTop;
    const repRef = (typeof TravelerSparBackup !== 'undefined' && TravelerSparBackup.getActiveEventReplay)
      ? TravelerSparBackup.getActiveEventReplay()
      : null;
    const repCh = repRef ? CampaignEngine.getChapter(repRef.chId) : null;
    const repNode = (repCh && repRef) ? CampaignEngine.getNode(repCh.id, repRef.nodeId) : null;
    const locRepCh = repCh ? getLocChapter(repCh.id, repLang) : null;
    const locRepNode = (locRepCh && repNode) ? locRepCh.nodeLabel(repNode.id, repNode.label) : (state.currentBattleTitle || '');
    const evTimedOut = Boolean(!isWin && state.tacticalEvent && state.tacticalEvent.timedOut);
    const evLoc = (state.tacticalEvent && typeof TacticalEventSystem !== 'undefined')
      ? TacticalEventSystem.getLocEvent(state.tacticalEvent.id, repLang)
      : null;
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = isWin
        ? (repLang === 'en'
            ? `🔁 Event Replay Victory · ${locRepCh ? locRepCh.shortTitle : ''} ${locRepNode} (0 Farm · Main Save Safe)`
            : repLang === 'ja'
              ? `🔁 戦役イベント再演・制覇｜${locRepCh ? locRepCh.shortTitle : ''}・${locRepNode}（本編無影響）`
              : repLang === 'ko'
                ? `🔁 전역 이벤트 재연 승리 · ${locRepCh ? locRepCh.shortTitle : ''} ${locRepNode} (본편 무영향)`
                : `🔁 戰役事件重演・破關！｜${repCh ? repCh.shortTitle : ''}・${locRepNode}（0刷等・主線無損）`)
        : evTimedOut
          ? (repLang === 'en'
              ? `⏳ Event Replay Timeout · ${locRepNode} (Main Save Safe)`
              : repLang === 'ja'
                ? `⏳ 戦役イベント再演・制限超過｜${locRepNode}（本編無影響）`
                : repLang === 'ko'
                  ? `⏳ 전역 이벤트 재연 시간 초과 · ${locRepNode} (본편 무영향)`
                  : `⏳ 戰役事件重演・回合超時｜${locRepNode}（主線無損）`)
          : (repLang === 'en'
              ? `🔁 Event Replay Ended · ${locRepNode} (Main Save Safe)`
              : repLang === 'ja'
                ? `🔁 戦役イベント再演・終了｜${locRepNode}（本編無影響）`
                : repLang === 'ko'
                  ? `🔁 전역 이벤트 재연 종료 · ${locRepNode} (본편 무영향)`
                  : `🔁 戰役事件重演結束｜${locRepNode}（主線無損）`);
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin
        ? (repLang === 'en'
            ? 'Simulated drill complete! Main party HP, items, warmup buff, EXP, and wins remain 100% intact.'
            : repLang === 'ja'
              ? '演武再演完了！本編の兵力・携行品・余威バフ・経験値・勝数は一切変動しません。'
              : repLang === 'ko'
                ? '연무 재연 완료! 본편 부대 병력·배낭·여위 버프·경험치·승수는 100% 보존됩니다.'
                : '名戰役演武重演完成！主線兵力、行囊、餘威加持、軍功與勝場帳目完整無變動！')
        : (repLang === 'en'
            ? 'Zero penalty on main campaign! Adjust formation or tactics and replay anytime.'
            : repLang === 'ja'
              ? '本編へのペナルティは一切なし！陣形や計策を変えて何度でも再演できます。'
              : repLang === 'ko'
                ? '본편 페널티가 전혀 없습니다! 진형과 계책을 바꿔 언제든 다시 재연하세요.'
                : '演武重演不影響主線連勝與兵力，隨時可調整陣型或戰術再演一次！');
    }
    if (isWin) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = isWin
      ? (repLang === 'en' ? `🔁 ${locRepNode} · Cleared!` : repLang === 'ja' ? `🔁 ${locRepNode}・再演制覇！` : repLang === 'ko' ? `🔁 ${locRepNode} · 재연 제패!` : `🔁 ${locRepNode}・重演大勝！`)
      : (evTimedOut && evLoc
          ? evLoc.timeoutTitle
          : (repLang === 'en' ? `🔁 ${locRepNode} · Ended` : repLang === 'ja' ? `🔁 ${locRepNode}・再演終了` : repLang === 'ko' ? `🔁 ${locRepNode} · 재연 종료` : `🔁 ${locRepNode}・暫退重整`));
    DOM.resultTitle.className = isWin ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = isWin
      ? (repLang === 'en'
          ? `Cleared [${locRepNode}] in R.${state.round} (${survivors}/${state.allies.length} alive)! Your main campaign save and warmup buffs are fully preserved.`
          : repLang === 'ja'
            ? `R.${state.round}（生存 ${survivors}/${state.allies.length}）で【${locRepNode}】を再演突破！本編セーブと兵力は完全無傷です。`
            : repLang === 'ko'
              ? `R.${state.round} (생존 ${survivors}/${state.allies.length}) 만에 【${locRepNode}】 재연 성공! 메인 세이브와 병력은 완전 보존됩니다.`
              : `你以 R.${state.round}（存活 ${survivors}/${state.allies.length}）重破【${locRepNode}】！主線兵力、行囊、餘威與存檔進度完全無損。`)
      : (evTimedOut && evLoc
          ? evLoc.timeoutDesc
          : (repLang === 'en'
              ? 'Simulated replay ended with zero impact on your main save. Tap Replay Event to try another strategy!'
              : repLang === 'ja'
                ? '演武再演は本編セーブ無影響で終了しました。作戦を変えて再演できます！'
                : repLang === 'ko'
                  ? '연무 재연이 메인 세이브 무영향으로 종료되었습니다. 전략을 바꿔 다시 도전하세요!'
                  : '演武重演不影響主線存檔與兵力，隨時可再演一次或返回原畫面！'));
    if (DOM.btnResultMap) {
      const fromCamp = Boolean(repRef && repRef.source === 'camp');
      DOM.btnResultMap.textContent = fromCamp
        ? (repLang === 'en' ? '⛺ Return to Camp (Safe)' : repLang === 'ja' ? '⛺ 陣営戦役へ戻る（無傷）' : repLang === 'ko' ? '⛺ 진영 전역으로 복귀 (무손실)' : '⛺ 返回軍營戰役（主線無損）')
        : (repLang === 'en' ? '🗺 Return to Map (Safe)' : repLang === 'ja' ? '🗺 マップへ戻る（無傷）' : repLang === 'ko' ? '🗺 맵으로 복귀 (무손실)' : '🗺 返回地圖（主線無損）');
    }
    const rSparkCnt = (typeof InstinctSparkSystem !== 'undefined') ? InstinctSparkSystem.getTriggerCount() : 0;
    const rSparkPill = rSparkCnt > 0
      ? `<div class="result-build-strip" style="grid-column:1 / -1;"><span>🔥 ${repLang === 'en' ? `Instinct Sparks Ignited: ${rSparkCnt}` : repLang === 'ja' ? `本能点火：${rSparkCnt}回` : repLang === 'ko' ? `본능 점화: ${rSparkCnt}회` : `本能點火：${rSparkCnt} 次`}</span></div>`
      : '';
    const repModePillTxt = repLang === 'en'
      ? `🔁 Campaign Event Replay · ${evLoc ? evLoc.pill : locRepNode} · 0 EXP / 0 Farm / Main Save Intact`
      : repLang === 'ja'
        ? `🔁 戦役イベント再演｜${evLoc ? evLoc.pill : locRepNode}｜0稼ぎ・本編セーブ完全保護`
        : repLang === 'ko'
          ? `🔁 전역 이벤트 재연 · ${evLoc ? evLoc.pill : locRepNode} · 경험치/보상 미지급 · 메인 무영향`
          : `🔁 戰役事件重演模式｜${evLoc ? evLoc.pill : locRepNode}｜0刷等・0溢位・主線完整保留`;
    const rLblRound = repLang === 'en' ? 'Rounds' : repLang === 'ja' ? '総ターン' : repLang === 'ko' ? '총 턴' : '總回合';
    const rLblSurv = repLang === 'en' ? 'Survivors' : repLang === 'ja' ? '生存将士' : repLang === 'ko' ? '생존 장수' : '存活將士';
    const rLblHp = repLang === 'en' ? 'Remaining HP' : repLang === 'ja' ? '残存兵力' : repLang === 'ko' ? '잔여 병력' : '殘餘兵力';
    DOM.resultStats.innerHTML = `
      <div class="result-mode-pill" id="result-event-replay-pill" style="grid-column:1 / -1;">${repModePillTxt}</div>
      ${mvpStripHtml}
      ${rSparkPill}
      <div><span class="result-stat-label">${rLblRound}</span>R.${state.round}</div>
      <div><span class="result-stat-label">${rLblSurv}</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">${rLblHp}</span>${remainingHp}/${totalMaxHp}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isQuickSkirmish) {
    const qLang = curLangTop;
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = isWin
        ? (qLang === 'en' ? '⚡ First Clash Trial Clear · Standalone (Main Save Untouched)' : qLang === 'ja' ? '⚡ 初戦試遊クリア｜独立演練（本編セーブ無影響）' : qLang === 'ko' ? '⚡ 첫전투 체험 승리 · 독립 연습 (메인 세이브 무영향)' : '⚡ 首戰試玩通關｜獨立演練（不影響主線存檔）')
        : (qLang === 'en' ? '⚡ First Clash Trial Ended · Standalone (Main Save Untouched)' : qLang === 'ja' ? '⚡ 初戦試遊終了｜独立演練（本編セーブ無影響）' : qLang === 'ko' ? '⚡ 첫전투 체험 종료 · 독립 연습 (메인 세이브 무영향)' : '⚡ 首戰試玩結束｜獨立演練（不影響主線存檔）');
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin
        ? (qLang === 'en' ? 'Warmup complete! Return to Title and tap Start or Continue Campaign to launch the 8-chapter saga!' : qLang === 'ja' ? 'ウォーミングアップ完了！タイトルから戦役を開始しよう！' : qLang === 'ko' ? '워밍업 완료! 타이틀에서 전역 시작 또는 이어하기로 8장 대장정에 나서세요!' : '熱身完畢！回標題點「開始戰役」或「繼續進度」就能正式踏上八章征途！')
        : (qLang === 'en' ? 'Trial mode never affects your main save! Combine Front/Back flanks & tactics and try again!' : qLang === 'ja' ? '試遊は本編に影響しません！前後挟撃や計策で再挑戦しよう！' : qLang === 'ko' ? '체험 모드는 메인 세이브에 영향이 없습니다! 전후 협공과 계책으로 다시 도전하세요!' : '試玩不扣主線進度！可善用前／後排夾擊與軍師策略再玩一場！');
    }
    if (isWin) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = isWin
      ? (qLang === 'en' ? 'First Clash · Victory!' : qLang === 'ja' ? '初戦試遊・破陣大勝！' : qLang === 'ko' ? '첫전투 체험 · 대승!' : '首戰試玩・破陣大勝！')
      : (qLang === 'en' ? 'First Clash · Regroup…' : qLang === 'ja' ? '初戦試遊・一時収兵…' : qLang === 'ko' ? '첫전투 체험 · 철수…' : '首戰試玩・暫且收兵…');
    DOM.resultTitle.className = isWin ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = isWin
      ? (qLang === 'en' ? `Cleared the Dakan Vanguard trial in R.${state.round} (${survivors}/${state.allies.length} alive)! Your main save is untouched.` : qLang === 'ja' ? `R.${state.round}（生存 ${survivors}/${state.allies.length}）で蛇甘先鋒試遊を突破！既存セーブは完全無傷です。` : qLang === 'ko' ? `R.${state.round} (생존 ${survivors}/${state.allies.length}) 만에 사감 선봉 체험을 돌파! 기존 세이브는 안전합니다.` : `你以 R.${state.round}（存活 ${survivors}/${state.allies.length}）拿下蛇甘先鋒首戰演練！既有主線存檔完整無損。`)
      : (qLang === 'en' ? 'Trial mode leaves your main save and party intact. Play again or return to Title anytime!' : qLang === 'ja' ? '試遊演練は本編セーブと兵力に無影響です。再挑戦またはタイトルへ戻れます！' : qLang === 'ko' ? '체험 연습은 메인 세이브와 병력에 영향이 없습니다. 언제든 다시 플레이하세요!' : '試玩演練不影響主線存檔與兵力，隨時可再練手感或返回標題！');
    if (DOM.btnResultMap) DOM.btnResultMap.textContent = qLang === 'en' ? 'Back to Title' : qLang === 'ja' ? 'タイトルへ戻る' : qLang === 'ko' ? '타이틀로 복귀' : '返回標題畫面';
    const qSparkCnt = (typeof InstinctSparkSystem !== 'undefined') ? InstinctSparkSystem.getTriggerCount() : 0;
    const qSparkPill = qSparkCnt > 0
      ? `<div class="result-build-strip" style="grid-column:1 / -1;"><span>🔥 ${qLang === 'en' ? `Instinct Sparks Ignited: ${qSparkCnt}` : qLang === 'ja' ? `本能点火：${qSparkCnt}回` : qLang === 'ko' ? `본능 점화: ${qSparkCnt}회` : `本能點火：${qSparkCnt} 次`}</span></div>`
      : '';
    const qModePill = qLang === 'en' ? '⚡ First Clash Trial · Main save untouched · Instant battle demo' : qLang === 'ja' ? '⚡ 初戦試遊モード｜本編セーブ無上書き・即時戦闘体験' : qLang === 'ko' ? '⚡ 첫전투 체험 모드 · 메인 세이브 무영향 · 핵심 전투 즉시 체험' : '⚡ 首戰試玩模式｜主線存檔零覆寫・隨時體驗核心戰鬥';
    const qLblRound = qLang === 'en' ? 'Rounds' : qLang === 'ja' ? '総ターン' : qLang === 'ko' ? '총 턴' : '總回合';
    const qLblSurv = qLang === 'en' ? 'Survivors' : qLang === 'ja' ? '生存将士' : qLang === 'ko' ? '생존 장수' : '存活將士';
    const qLblHp = qLang === 'en' ? 'Remaining HP' : qLang === 'ja' ? '残存兵力' : qLang === 'ko' ? '잔여 병력' : '殘餘兵力';
    DOM.resultStats.innerHTML = `
      <div class="result-mode-pill" style="grid-column:1 / -1;">${qModePill}</div>
      ${mvpStripHtml}
      ${qSparkPill}
      <div><span class="result-stat-label">${qLblRound}</span>R.${state.round}</div>
      <div><span class="result-stat-label">${qLblSurv}</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">${qLblHp}</span>${remainingHp}/${totalMaxHp}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isTravelerSpar) {
    const trav = TravelerSparBackup.getActiveTraveler();
    const travName = trav ? `${trav.name}（${trav.title}）` : '神祕旅將';
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = isWin
        ? `⚔ 奇遇切磋大勝｜${travName}（+${lastBattleXpResult.gained || 55} EXP）`
        : `⚔ 奇遇切磋演練｜${travName}（主線兵力無損）`;
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin
        ? '旅將傾囊相授！下一場主線戰鬥開局享「士氣+12・開局軍氣+25%・SP全滿」！'
        : '切磋演練不損主線兵力與軍糧，返回地圖隨時可再戰或改選請益兵法！';
    }
    if (isWin) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = isWin ? `切磋勝利・${trav ? trav.name : '名將'}佩服！` : '切磋點到為止…';
    DOM.resultTitle.className = isWin ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = isWin
      ? `你以 R.${state.round}（存活 ${survivors}/${state.allies.length}）勝過【${travName}】，主線兵力毫髮無傷，並已獲得下戰熱身加持！`
      : `【${travName}】武藝不凡！返回地圖時你的主線隊伍兵力與進度將完整還原。`;
    if (DOM.btnResultMap) DOM.btnResultMap.textContent = '🗺 返回地圖（兵力無損）';
    DOM.resultStats.innerHTML = `
      <div class="result-mode-pill" style="grid-column:1 / -1;">⚔ 神祕旅將切磋｜已結識 ${(v2Progress.drill && v2Progress.drill.travelersMet ? v2Progress.drill.travelersMet.length : 0)}/7 位旅將</div>
      ${mvpStripHtml}
      <div><span class="result-stat-label">總回合</span>R.${state.round}</div>
      <div><span class="result-stat-label">存活將士</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">下戰熱身</span>${isWin ? '士氣+12/軍氣+25%' : '無損返圖'}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isSquadVs && typeof SquadChallengeArena !== 'undefined') {
    const oppCode = state.squadChallengeCode || '------';
    const myCode = SquadChallengeArena.encodeMySquadCode();
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = `🤝 好友軍團非同步切磋｜對手碼 ${oppCode} vs 我方碼 ${myCode}`;
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin
        ? '把你的 6 字約戰碼回傳給好友，讓他來挑戰你的飛信軍團吧！'
        : '切磋不扣主線進度，微調陣型與前／後排夾擊再挑戰一次！';
    }
    if (isWin) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = isWin ? '好友軍團切磋・勝利！' : '好友軍團切磋・惜敗…';
    DOM.resultTitle.className = isWin ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = isWin
      ? `你成功以 R.${state.round}（存活 ${survivors}/${state.allies.length}）擊敗對手碼【${oppCode}】！快複製你的碼【${myCode}】反邀戰！`
      : `對手碼【${oppCode}】陣容堅實！點「再戰好友軍團」立刻復仇，主線存檔完整保留。`;
    if (DOM.btnResultMap) DOM.btnResultMap.textContent = '🤝 回到約戰大廳';
    DOM.resultStats.innerHTML = `
      <div class="result-mode-pill" style="grid-column:1 / -1;">🤝 我方約戰碼：${myCode} ｜ 對手約戰碼：${oppCode}</div>
      ${mvpStripHtml}
      <div><span class="result-stat-label">總回合</span>R.${state.round}</div>
      <div><span class="result-stat-label">存活將士</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">殘餘兵力</span>${remainingHp}/${totalMaxHp}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isBossRush && typeof BossRushEngine !== 'undefined') {
    const run = BossRushEngine.getRunState();
    const rec = v2Progress.bossRush || normalizeBossRush(null);
    const bDefs = BossRushEngine.getActiveBlessingDefs();
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = `🔥 無盡名將車輪戰｜本輪連破 ${run.clearedWaves} 波（歷史最高 ${rec.bestStreak} 波）`;
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = run.clearedWaves > 0
        ? '一鍵下載無盡連戰證書或複製戰報，看看誰能撐到更高波次！'
        : '名將連戰不影響主線存檔，善用前／後排夾擊與破盾再拚連破！';
    }
    if (run.clearedWaves > 0) spawnVictoryConfetti();
    else if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    DOM.resultTitle.textContent = run.clearedWaves > 0
      ? `名將連戰・突破 ${run.clearedWaves} 波！`
      : '名將連戰・初陣受挫…';
    DOM.resultTitle.className = run.clearedWaves > 0 ? 'result-title win' : 'result-title lose';
    DOM.resultDesc.textContent = run.clearedWaves > 0
      ? `本輪止步第 ${run.wave} 波（最高討伐：${run.peakBossName || '—'}），累計構築 ${bDefs.length} 項祝福！主線存檔完整保留。`
      : `第 1 波【${run.lastBossName || '縛虎申'}】攻勢猛烈！可先點我方切前／後排發動夾擊破盾，隨時再戰！`;
    if (DOM.btnResultMap) DOM.btnResultMap.textContent = '🔥 檢視名將大廳';
    const rUi = getRushUiText();
    const blessingSummary = bDefs.length > 0
      ? bDefs.slice(0, 6).map((b) => `${b.icon}${b.name}`).join('・')
      : (rUi.resPillNone || '尚未構築祝福');
    const rSyns = BossRushEngine.getActiveSynergies ? BossRushEngine.getActiveSynergies() : [];
    const rDilTags = BossRushEngine.getResolvedDilemmaTags ? BossRushEngine.getResolvedDilemmaTags() : [];
    const synSuffix = rSyns.length > 0 ? `｜${rUi.resPillSyn || '✨共鳴'}：${rSyns.map((s) => `${s.icon}${s.name}`).join('・')}` : '';
    const dilSuffix = rDilTags.length > 0 ? `｜${rUi.resPillDil || '🃏決斷'}：${rDilTags.slice(0, 4).join('・')}` : '';
    const rushRivalHtml = (run.rivalVerdict && typeof BossRushEngine.formatRivalVerdictHtml === 'function')
      ? BossRushEngine.formatRivalVerdictHtml(run.rivalVerdict)
      : '';
    DOM.resultStats.innerHTML = `
      ${rushRivalHtml}
      <div class="result-mode-pill" style="grid-column:1 / -1;">${rUi.resPillBuild || '🔥 祝福構築'}（${bDefs.length}）：${blessingSummary}${synSuffix}${dilSuffix}</div>
      ${mvpStripHtml}
      <div><span class="result-stat-label">本輪連破</span>W.${run.clearedWaves}</div>
      <div><span class="result-stat-label">歷史最高</span>W.${rec.bestStreak}</div>
      <div><span class="result-stat-label">最高討伐</span>${run.peakBossName || rec.bestWaveBoss || '—'}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (isDaily && typeof DailyTrialEngine !== 'undefined') {
    const lastRec = DailyTrialEngine.getLastRun();
    const activeTier = (lastRec && lastRec.tier) || state.dailyTrialTier || 'standard';
    const isShura = activeTier === 'shura';
    const trial = DailyTrialEngine.buildTrial(state.dailyTrialDateKey, activeTier);
    const ui = dUi || getDailyUiText();
    const locMod = getLocDailyModifier(trial.modifier);
    const locTitle = getLocDailyBossTitle(trial.bossDef);
    const tierTag = isShura ? ui.shuraTag : ui.stdTag;
    const rewardTxt = (isWin && lastRec && lastRec.xpGained > 0)
      ? ui.resRewardExpFmt.replace('{xp}', String(lastRec.xpGained))
      : ui.resRewardDone;
    const supplyNote = ((isWin && lastRec && lastRec.supplyBonusGranted) ? ui.resSupplyNote : '')
      + ((isWin && lastRec && lastRec.autoCapped && ui.autoCapNote) ? ui.autoCapNote : '');
    const streakVal = (v2Progress.dailyChallenge && v2Progress.dailyChallenge.streak) || 1;
    if (DOM.resultRankBadge) {
      DOM.resultRankBadge.textContent = isWin && lastRec
        ? ui.resBadgeWinFmt
            .replace('{date}', trial.dateKey)
            .replace('{tierTag}', tierTag)
            .replace('{grade}', lastRec.grade)
            .replace('{rewardTxt}', rewardTxt)
        : ui.resBadgeLoseFmt
            .replace('{date}', trial.dateKey)
            .replace('{tierTag}', tierTag)
            .replace('{modIcon}', locMod.icon)
            .replace('{modName}', locMod.name);
    }
    if (DOM.resultMuseTagline) {
      DOM.resultMuseTagline.textContent = isWin ? ui.resTaglineWin : ui.resTaglineLose;
    }
    if (isWin && lastRec) {
      spawnVictoryConfetti();
      const titleFmt = isShura ? ui.resTitleWinShuraFmt : ui.resTitleWinFmt;
      DOM.resultTitle.textContent = titleFmt.replace('{grade}', lastRec.grade);
      DOM.resultTitle.className = 'result-title win';
      DOM.resultDesc.textContent = ui.resDescWinFmt
        .replace('{title}', locTitle)
        .replace('{modIcon}', locMod.icon)
        .replace('{modName}', locMod.name)
        .replace('{streak}', String(streakVal))
        .replace('{supplyNote}', supplyNote);
      if (DOM.btnResultMap) DOM.btnResultMap.textContent = ui.resBtnLobby;
    } else {
      if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
      DOM.resultTitle.textContent = isShura ? ui.resTitleLoseShura : ui.resTitleLose;
      DOM.resultTitle.className = 'result-title lose';
      DOM.resultDesc.textContent = ui.resDescLoseFmt
        .replace('{title}', locTitle)
        .replace('{modIcon}', locMod.icon)
        .replace('{modName}', locMod.name);
      if (DOM.btnResultMap) DOM.btnResultMap.textContent = ui.resBtnLobby;
    }
    const dailyBadgeHtml = isWin && lastRec
      ? `<div class="result-mode-pill" style="grid-column:1 / -1;">${ui.resModeWinFmt.replace('{tierTag}', tierTag).replace('{grade}', lastRec.grade).replace('{grid}', lastRec.gridEmoji.replace(/\n/g, ' '))}</div>`
      : `<div class="result-mode-pill" style="grid-column:1 / -1;">${isShura ? ui.fairRuleShura : ui.resModeLose}</div>`;
    const rivalBannerHtml = (isWin && lastRec && lastRec.rivalVerdict && typeof DailyTrialEngine.formatRivalVerdictHtml === 'function')
      ? DailyTrialEngine.formatRivalVerdictHtml(lastRec.rivalVerdict)
      : '';
    DOM.resultStats.innerHTML = `
      ${rivalBannerHtml}
      ${dailyBadgeHtml}
      ${mvpStripHtml}
      <div><span class="result-stat-label">${ui.resStatRound}</span>R.${state.round}</div>
      <div><span class="result-stat-label">${ui.resStatSurv}</span>${survivors}/${state.allies.length}</div>
      <div><span class="result-stat-label">${ui.resStatHp}</span>${remainingHp}/${totalMaxHp}</div>
    `;
    DOM.resultOverlay.classList.remove('hidden');
    renderAll();
    return;
  }

  if (DOM.resultRankBadge) {
    const curLangXp = MuseCopy.getLang();
    const xpProg = getRankXpProgress();
    const locRankTitleRes = getLocRankTitle(rank.lv, rank.title, curLangXp);
    const uiTXp = getUiText(curLangXp);
    const locDiffLabel = (uiTXp && uiTXp.diffNames && uiTXp.diffNames[v2Prefs.difficulty]) || diff.label;
    const rankHead = lastBattleXpResult.leveledUp && isWin
      ? (curLangXp === 'en'
          ? `⭐ Rank Up! Lv.${rank.lv} ${locRankTitleRes} (+${lastBattleXpResult.gained} EXP)`
          : curLangXp === 'ja'
            ? `⭐ 昇格！Lv.${rank.lv} ${locRankTitleRes}（+${lastBattleXpResult.gained} EXP）`
            : curLangXp === 'ko'
              ? `⭐ 승급! Lv.${rank.lv} ${locRankTitleRes} (+${lastBattleXpResult.gained} EXP)`
              : `⭐ 晉升！Lv.${rank.lv} ${locRankTitleRes}（+${lastBattleXpResult.gained} EXP）`)
      : (curLangXp === 'en'
          ? `Lv.${rank.lv} ${locRankTitleRes} · ${locDiffLabel}${isWin ? ` (+${lastBattleXpResult.gained} EXP)` : ''}`
          : curLangXp === 'ja'
            ? `Lv.${rank.lv} ${locRankTitleRes}・${locDiffLabel}${isWin ? `（+${lastBattleXpResult.gained} EXP）` : ''}`
            : curLangXp === 'ko'
              ? `Lv.${rank.lv} ${locRankTitleRes} · ${locDiffLabel}${isWin ? ` (+${lastBattleXpResult.gained} EXP)` : ''}`
              : `Lv.${rank.lv} ${locRankTitleRes}・${locDiffLabel}難度${isWin ? `（+${lastBattleXpResult.gained} EXP）` : ''}`);
    DOM.resultRankBadge.innerHTML = `<div>${rankHead}</div>${renderXpProgressBarHtml(xpProg, curLangXp, 'result-xp-progress')}`;
  }
  if (DOM.resultMuseTagline) {
    DOM.resultMuseTagline.textContent = MuseCopy.getBattleResult(outcomeKey);
  }

  const curLangMain = MuseCopy.getLang();
  const locLineMain = (txt) => (curLangMain === 'zh' || !txt ? (txt || '') : (typeof localizeGameLine === 'function' ? localizeGameLine(txt, curLangMain) : txt));
  if (isWin) {
    spawnVictoryConfetti();
    if (clearedInfo && clearedInfo.isPrologue) {
      const { chapter: ch, node: nd, recruitAlly, recruitRelation, unlockedCount, rewardNote } = clearedInfo;
      const curL = curLangMain;
      const locChP = getLocChapter(ch.id, curL);
      const locNdP = locChP.nodeLabel(nd.id, nd.label);
      const locRecName = recruitAlly ? ((typeof getLocCodex === 'function' && getLocCodex(recruitAlly.id, curL).name) || recruitAlly.name) : '';
      const isTemp = recruitRelation === 'temporary';
      DOM.resultTitle.textContent = recruitAlly
        ? (curL === 'en'
            ? (isTemp ? `🎖 ${locRecName} Joins Temporarily! (${unlockedCount}/5)` : `🎖 ${locRecName} Joins on the Road! (${unlockedCount}/5)`)
            : curL === 'ja'
              ? (isTemp ? `🎖 ${locRecName} 暫定同行！（${unlockedCount}/5）` : `🎖 ${locRecName} 同行合流！（${unlockedCount}/5）`)
              : curL === 'ko'
                ? (isTemp ? `🎖 ${locRecName} 임시 동행! (${unlockedCount}/5)` : `🎖 ${locRecName} 관도 합류! (${unlockedCount}/5)`)
                : (isTemp ? `🎖 ${recruitAlly.name} 暫列同行！（${unlockedCount}/5）` : `🎖 ${recruitAlly.name} 結伴同行！（${unlockedCount}/5）`))
        : (curL === 'en' ? `${locNdP} · Cleared!` : curL === 'ko' ? `${locNdP} · 돌파!` : `${locNdP}・突破！`);
      DOM.resultTitle.className = 'result-title win';
      DOM.resultDesc.textContent = curL === 'en'
        ? `${locRecName ? `${locRecName} joined the road squad (${unlockedCount}/5)! ` : ''}${unlockedCount >= 5 ? 'Your 5-member squad is assembled — head to the Frontier Oath Monument to depart for Ch.1 Dakan Plains!' : 'Keep marching down the Dakan Road to muster your 5-member squad!'}`
        : curL === 'ja'
          ? `${locRecName ? `${locRecName}が合流（${unlockedCount}/5人）！` : ''}${unlockedCount >= 5 ? '五人伍が集結完了！前線の「出陣誓師碑」から Ch.1 蛇甘平原へ出陣しよう！' : '蛇甘官道を進み、五人伍の仲間を集結させよう！'}`
          : curL === 'ko'
            ? `${locRecName ? `${locRecName} 합류 (${unlockedCount}/5명)! ` : ''}${unlockedCount >= 5 ? '5인 부대 집결 완료! 전선 출진 서사비로 이동해 Ch.1 사감평원으로 출격하세요!' : '사감 관도를 따라 전진해 5인 부대를 모으세요!'}`
            : `${rewardNote || ''}${unlockedCount >= 5 ? ' 五人同伍集結完畢！前往前方「前線誓師碑」即可滿狀態直赴 Ch.1 蛇甘平原！' : ' 繼續沿蛇甘官道前進，會合同行夥伴湊齊 5 人同伍！'}`;
      if (DOM.btnResultMap) {
        DOM.btnResultMap.textContent = curL === 'en'
          ? `Return to ${locChP.mapTitle}`
          : curL === 'ja'
            ? `${locChP.mapTitle}へ戻る`
            : curL === 'ko'
              ? `${locChP.mapTitle}로 복귀`
              : `返回${ch.mapTitle}繼續行軍`;
      }
    } else if (clearedInfo) {
      const { chapter: ch, node: nd, isFinal, rewardNote } = clearedInfo;
      const theme = CampaignEngine.getMapTheme(ch.id);
      const locChC = getLocChapter(ch.id, curLangMain);
      const locNdC = locChC.nodeLabel(nd.id, nd.label);
      const locRewardNote = rewardNote ? locLineMain(rewardNote) : '';
      const locRewardDesc = nd.rewardDesc ? locLineMain(nd.rewardDesc) : '';
      DOM.resultTitle.textContent = isFinal
        ? (nd.id === 'luoyang_dual'
            ? (curLangMain === 'en' ? 'Luoyang Finale · Unification!' : curLangMain === 'ja' ? '洛陽決戦・天下一統！' : curLangMain === 'ko' ? '낙양 결전 · 천하통일!' : '洛陽雙戰・天下一統！')
            : (curLangMain === 'en' ? `${locChC.shortTitle} · Cleared!` : curLangMain === 'ja' ? `${locChC.shortTitle}・制覇！` : curLangMain === 'ko' ? `${locChC.shortTitle} · 제패!` : `${ch.shortTitle}・${theme.clearTag}！`))
        : (curLangMain === 'en' ? `${locNdC} · Cleared!` : curLangMain === 'ja' ? `${locNdC}・突破！` : curLangMain === 'ko' ? `${locNdC} · 돌파!` : `${nd.label}・突破！`);
      DOM.resultTitle.className = 'result-title win';
      const baseDesc = curLangMain === 'en'
        ? (isFinal
            ? (nd.id === 'luoyang_dual'
                ? 'Defeated both the Twin-Halberd Guard and Grand Marshal Riboku! Chapter 8 Luoyang is conquered!'
                : `Conquered [${locNdC}]! ${locChC.title} cleared.${locRewardNote ? ` ${locRewardNote}` : ''} Open Camp -> Campaign to advance!`)
            : `Cleared [${locNdC}]!${locRewardNote ? ` ${locRewardNote}` : (locRewardDesc ? ` ${locRewardDesc}` : '')} Return to ${locChC.mapTitle} to press onward!`)
        : curLangMain === 'ja'
          ? (isFinal
              ? (nd.id === 'luoyang_dual'
                  ? '前衛の双戟副帥と天下総帥・李牧を連続撃破！第八章「決戦洛陽」完全制覇！'
                  : `【${locNdC}】を攻略！${locChC.title}を制覇しました。${locRewardNote ? `${locRewardNote} ` : ''}陣営「🗺 戦役」から次章へ進めます！`)
              : `【${locNdC}】を突破！${locRewardNote ? `${locRewardNote} ` : (locRewardDesc ? `${locRewardDesc} ` : '')}${locChC.mapTitle}へ戻り次の拠点へ進軍しよう！`)
          : curLangMain === 'ko'
            ? (isFinal
                ? (nd.id === 'luoyang_dual'
                    ? '쌍극 부수와 천하 총수 이목을 연파! 제8장 낙양 결전 완전 제패!'
                    : `【${locNdC}】 공략 완료! ${locChC.title} 제패! ${locRewardNote ? `${locRewardNote} ` : ''}진영「🗺 전역」에서 다음 장으로 진군하세요!`)
                : `【${locNdC}】 돌파! ${locRewardNote ? `${locRewardNote} ` : (locRewardDesc ? `${locRewardDesc} ` : '')}${locChC.mapTitle}로 돌아가 다음 거점으로 진군하세요!`)
            : (isFinal
                ? (nd.id === 'luoyang_dual'
                    ? '連續擊潰前陣雙戟副帥與天下總帥李牧！第八章「決戰洛陽」全破，飛信隊名留青史！'
                    : `成功攻克【${nd.label}】！${ch.title}正式制霸，${rewardNote ? `${rewardNote} ` : ''}可至軍營「🗺 戰役」切換下一章！`)
                : `成功突破【${nd.label}】！${rewardNote ? `${rewardNote} ` : (nd.rewardDesc ? `${nd.rewardDesc} ` : '')}返回${ch.mapTitle}繼續推進下一節點！`);
      DOM.resultDesc.textContent = `${baseDesc}${recruitNote}`;
      if (DOM.btnResultMap) {
        DOM.btnResultMap.textContent = curLangMain === 'en'
          ? `Return to ${locChC.mapTitle}`
          : curLangMain === 'ja'
            ? `${locChC.mapTitle}へ戻る`
            : curLangMain === 'ko'
              ? `${locChC.mapTitle}로 복귀`
              : `返回${ch.mapTitle}`;
      }
    } else {
      const locTitleCur = curLangMain === 'zh' ? state.currentBattleTitle : (typeof replaceV34Entities === 'function' ? replaceV34Entities(state.currentBattleTitle, curLangMain) : state.currentBattleTitle);
      DOM.resultTitle.textContent = isElite
        ? (curLangMain === 'en' ? 'Wei Elite HQ · Routed!' : curLangMain === 'ja' ? '魏軍精鋭・大破！' : curLangMain === 'ko' ? '위군 정예 · 대파!' : '魏軍精銳・大破！')
        : isRandom
          ? (curLangMain === 'en' ? 'Ambush Repelled!' : curLangMain === 'ja' ? '伏兵撃退・勝利！' : curLangMain === 'ko' ? '복병 격퇴 · 승리!' : '伏兵擊退・小勝！')
          : (curLangMain === 'en' ? 'Dakan Plains · Victory!' : curLangMain === 'ja' ? '蛇甘平原・大勝！' : curLangMain === 'ko' ? '사감평원 · 대승!' : '蛇甘平原・大勝！');
      DOM.resultTitle.className = 'result-title win';
      const baseDesc = curLangMain === 'en'
        ? (isElite
            ? 'The Hi Shin Unit crushed the Wei Elite HQ! Your legend as a Great General begins!'
            : isRandom
              ? `Repelled [${locTitleCur}]! Progress auto-saved with a 1.8s / 6-step grace buffer on the map.`
              : 'Bakukoshin and the Wei main line are defeated! Claim the Ouki Banner Chest beyond the NE Pass!')
        : curLangMain === 'ja'
          ? (isElite
              ? '飛信隊が魏軍増援精鋭本陣を粉砕！天下の大将軍の伝説が幕を開ける！'
              : isRandom
                ? `【${locTitleCur}】を撃退！兵力・軍功を自動保存済、マップ復帰後 1.8秒／6歩の安全保護付き。`
                : '縛虎申と魏軍主力を撃破！東北関所奥の「王騎令旗宝箱」を開けよう！')
          : curLangMain === 'ko'
            ? (isElite
                ? '비신대가 위군 정예 본진을 격파했습니다! 천하 대장군의 전설이 시작됩니다!'
                : isRandom
                  ? `【${locTitleCur}】 격퇴 완료! 진행이 자동 저장되었으며 맵 복귀 시 1.8초/6보 안전 보호가 적용됩니다.`
                  : '박호신과 위군 주력을 격파했습니다! 동북 관문 너머의 왕기 영기 보물상자를 열어보세요!')
            : (isElite
                ? '飛信隊以雷霆之勢擊潰魏軍增援本陣！天下大將軍的傳說正式揭開序幕！'
                : isRandom
                  ? `擊退【${state.currentBattleTitle}】！已回寫兵力、軍功並自動存檔，返回地圖享 1.8 秒／6 步安全緩衝。`
                  : '縛虎申與魏軍主力已被擊潰！東北隘口已正式打通，快去開啟隘口後方的「王騎令旗金箱」！');
      DOM.resultDesc.textContent = `${baseDesc}${recruitNote}`;
      if (DOM.btnResultMap) {
        DOM.btnResultMap.textContent = curLangMain === 'en'
          ? 'Return to Map'
          : curLangMain === 'ja'
            ? 'マップへ戻る'
            : curLangMain === 'ko'
              ? '맵으로 복귀'
              : (isRandom ? '返回地圖' : '凱旋返回地圖');
      }
    }
    // v46：章節主將擊破後，結算框直接提供一鍵「🚀 前進下一章」直跳（若有漏箱同步提示餘箱數）
    if (DOM.btnResultNextCh) {
      const clearedChapterId = clearedInfo && clearedInfo.isFinal
        ? clearedInfo.chapter.id
        : (!clearedInfo && !isRandom && (state.battleContext === 'boss' || state.battleContext === 'elite') ? 'ch1' : null);
      if (clearedChapterId) {
        const nextCh = CampaignEngine.getNextChapter(clearedChapterId);
        if (nextCh && CampaignEngine.isChapterUnlocked(nextCh.id)) {
          const mpUi = (typeof getMapPortalUiText === 'function') ? getMapPortalUiText() : null;
          const locNext = getLocChapter(nextCh.id);
          const remChests = CampaignEngine.getUnopenedChapterChestCount(clearedChapterId);
          const fmt = remChests > 0
            ? ((mpUi && mpUi.resNextChChestsFmt) || '🚀 前進 {ch}（餘 {n} 箱）')
            : ((mpUi && mpUi.resNextChFmt) || '🚀 前進 {ch}');
          DOM.btnResultNextCh.textContent = fmt
            .replace('{ch}', locNext.shortTitle || nextCh.shortTitle)
            .replace('{n}', String(remChests));
          DOM.btnResultNextCh.dataset.nextChId = nextCh.id;
          DOM.btnResultNextCh.classList.remove('hidden');
        }
      }
    }
  } else {
    if (DOM.resultConfetti) DOM.resultConfetti.innerHTML = '';
    const langLose = curLangMain;
    const timedEv = (state.tacticalEvent && state.tacticalEvent.timedOut && typeof TacticalEventSystem !== 'undefined')
      ? TacticalEventSystem.getLocEvent(state.tacticalEvent.id, langLose)
      : null;
    if (timedEv) {
      DOM.resultTitle.textContent = timedEv.timeoutTitle;
      DOM.resultTitle.className = 'result-title lose';
      DOM.resultDesc.textContent = timedEv.timeoutDesc;
    } else {
      DOM.resultTitle.textContent = langLose === 'en' ? 'Hi Shin Unit · Retreat…' : langLose === 'ja' ? '飛信隊・一時撤退…' : langLose === 'ko' ? '비신대 · 철수…' : '飛信隊・敗走…';
      DOM.resultTitle.className = 'result-title lose';
      DOM.resultDesc.textContent = langLose === 'en'
        ? 'The enemy onslaught forced a tactical retreat. Regroup at Forward Camp to recover full HP (or switch to Story difficulty anytime)!'
        : langLose === 'ja'
          ? '敵の猛攻により一時撤退しました。前進陣営で休養し兵力を全回復して再挑戦しよう（見習い難易度も切替可）！'
          : langLose === 'ko'
            ? '적의 맹공으로 잠시 후퇴했습니다. 전진 진영에서 휴식해 병력을 회복한 뒤 재도전하세요 (견습 난이도 전환 가능)!'
            : '敵軍攻勢猛烈，飛信隊暫時撤退。可返回起點營地休整重振旗鼓（也可切換「童子兵」輕鬆模式）！';
    }
    if (DOM.btnResultMap) {
      DOM.btnResultMap.textContent = langLose === 'en' ? 'Regroup at Camp' : langLose === 'ja' ? '陣営へ撤収' : langLose === 'ko' ? '진영으로 복귀' : '回營地重整';
    }
  }

  const curLangRes = MuseCopy.getLang();
  const modeBadgeHtml = (clearedInfo && clearedInfo.isPrologue)
    ? `<div class="result-mode-pill" style="grid-column:1 / -1;">${curLangRes === 'en'
        ? `🌱 Prologue Village Muster (${clearedInfo.unlockedCount}/5) · Main 8/8 tally untouched`
        : curLangRes === 'ja'
          ? `🌱 序章・初心者村集結（${clearedInfo.unlockedCount}/5人）｜本編 8/8 記録に影響なし`
          : curLangRes === 'ko'
            ? `🌱 서장 초보마을 집결 (${clearedInfo.unlockedCount}/5인) · 본편 8/8 기록 무관`
            : `🌱 序章新手村集結（${clearedInfo.unlockedCount}/5 人）｜不影響主線 8/8 制霸帳目`}</div>`
    : lastBattleWasEasterEgg
      ? `<div class="result-mode-pill is-egg" style="grid-column:1 / -1;">${curLangRes === 'en'
          ? `👑 Bonus Mode (Ouki) · Bonus Wins ${eggWins} (Std ${stdWins})`
          : curLangRes === 'ja'
            ? `👑 王騎彩蛋モード｜彩蛋勝 ${eggWins}（標準勝 ${stdWins}）`
            : curLangRes === 'ko'
              ? `👑 왕기 보너스 모드 · 보너스 승 ${eggWins} (표준 ${stdWins})`
              : `👑 彩蛋模式（王騎助陣）｜彩蛋勝 ${eggWins}（標準勝 ${stdWins}）`}</div>`
      : `<div class="result-mode-pill" style="grid-column:1 / -1;">${curLangRes === 'en'
          ? `🏅 Standard Mode (Hi Shin) · Std Wins ${stdWins}${eggWins > 0 ? ` · Bonus ${eggWins}` : ''}`
          : curLangRes === 'ja'
            ? `🏅 標準進度（純飛信隊）｜標準勝 ${stdWins}${eggWins > 0 ? `・彩蛋勝 ${eggWins}` : ''}`
            : curLangRes === 'ko'
              ? `🏅 표준 진행 (비신대) · 표준 승 ${stdWins}${eggWins > 0 ? ` · 보너스 ${eggWins}` : ''}`
              : `🏅 標準進度（純飛信隊）｜標準勝 ${stdWins}${eggWins > 0 ? `・彩蛋勝 ${eggWins}` : ''}`}</div>`;

  const wildDropStripHtml = (isWin && isRandom && lastBattleWildDrop)
    ? (() => {
        const dropLocName = (typeof getLocItem === 'function' ? getLocItem(lastBattleWildDrop.itemId, curLangRes).name : '') || lastBattleWildDrop.name;
        const dropTxt = lastBattleWildDrop.capped
          ? (curLangRes === 'en'
              ? `🎒 <strong>Supply Loot Capped:</strong> Bag full (${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}) — no overflow.`
              : curLangRes === 'ja'
                ? `🎒 <strong>野戦補給上限：</strong>所持上限に達しました（${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}・溢れなし）`
                : curLangRes === 'ko'
                  ? `🎒 <strong>야전 보급 상한:</strong> 가방이 가득 찼습니다 (${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}, 초과 없음)`
                  : `🎒 <strong>野戰繳獲達上限：</strong>背包補給已滿（${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}，嚴守上限不溢位）`)
          : (curLangRes === 'en'
              ? `🎁 <strong>Wild Supply Loot!</strong> ${lastBattleWildDrop.icon} ${dropLocName} +1 (Held ${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap} · Auto-saved)`
              : curLangRes === 'ja'
                ? `🎁 <strong>野戦補給を獲得！</strong>${lastBattleWildDrop.icon} ${dropLocName} +1（所持 ${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}・自動保存済）`
                : curLangRes === 'ko'
                  ? `🎁 <strong>야전 보급품 획득!</strong> ${lastBattleWildDrop.icon} ${dropLocName} +1 (보유 ${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap} · 자동 저장)`
                  : `🎁 <strong>野戰繳獲消耗品！</strong>${lastBattleWildDrop.icon} ${dropLocName} +1（目前持有 ${lastBattleWildDrop.newCount}/${lastBattleWildDrop.cap}，已自動入庫存檔）`);
        return `<div class="result-mvp-strip" id="result-wild-drop-strip" style="grid-column:1 / -1;border-color:rgba(94,242,138,0.75);background:linear-gradient(90deg,rgba(14,52,32,0.72),rgba(20,76,48,0.52));color:#b8ffcf;"><span>${dropTxt}</span></div>`;
      })()
    : '';
  const hardSealStripHtml = (() => {
    if (!isWin || !lastBattleHardSeals) return '';
    const hs = lastBattleHardSeals;
    const totalCh = CAMPAIGN_CHAPTERS.length;
    const label = hs.manual && hs.flawless
      ? (curLangRes === 'en'
          ? `🏅 Grand General Twin Gold Seals! No-AUTO + Flawless (+${hs.prestigeXpBonus} EXP · Manual ${hs.manualCount}/${totalCh} · Flawless ${hs.flawlessCount}/${totalCh})`
          : curLangRes === 'ja'
            ? `🏅 千人将・双金印達成！手動＆無傷（+${hs.prestigeXpBonus} EXP・手動 ${hs.manualCount}/${totalCh}・無傷 ${hs.flawlessCount}/${totalCh}）`
            : curLangRes === 'ko'
              ? `🏅 천인장 쌍금인 달성! 수동+무손실 (+${hs.prestigeXpBonus} EXP · 수동 ${hs.manualCount}/${totalCh} · 무손실 ${hs.flawlessCount}/${totalCh})`
              : `🏅 千人將雙金印達成！手操＋無傷（+${hs.prestigeXpBonus} EXP・手操 ${hs.manualCount}/${totalCh}・無傷 ${hs.flawlessCount}/${totalCh}）`)
      : hs.manual
        ? (curLangRes === 'en'
            ? `🎖 Grand General Gold Seal: Manual (No-AUTO) · ${hs.manualCount}/${totalCh}`
            : curLangRes === 'ja'
              ? `🎖 千人将金印：手動制覇（AUTO不使用）· ${hs.manualCount}/${totalCh}`
              : curLangRes === 'ko'
                ? `🎖 천인장 금인: 수동 제패 (No-AUTO) · ${hs.manualCount}/${totalCh}`
                : `🎖 千人將金印：手操制霸（無AUTO）・${hs.manualCount}/${totalCh}`)
        : (curLangRes === 'en'
            ? `👑 Grand General Gold Seal: Flawless (0 Casualties) · ${hs.flawlessCount}/${totalCh}`
            : curLangRes === 'ja'
              ? `👑 千人将金印：無傷制覇（全員生存）· ${hs.flawlessCount}/${totalCh}`
              : curLangRes === 'ko'
                ? `👑 천인장 금인: 무손실 제패 (전원 생존) · ${hs.flawlessCount}/${totalCh}`
                : `👑 千人將金印：無傷制霸（零陣亡）・${hs.flawlessCount}/${totalCh}`);
    return `<div class="result-mvp-strip" id="result-hard-seal-strip" style="grid-column:1 / -1;border-color:rgba(255,216,77,0.85);background:linear-gradient(90deg,rgba(128,28,16,0.55),rgba(160,112,18,0.42));color:#ffe98a;"><span>${label}</span></div>`;
  })();

  const mBuildRes = getMasterRelicBuild();
  const buildParts = [];
  const activeSealRes = (state.battleContext === 'daily') ? null : getActiveWarSeal();
  if (activeSealRes) {
    const deepTRes = getDeepText(curLangRes);
    const locSealRes = (deepTRes && deepTRes.warSealUi && deepTRes.warSealUi.seals && deepTRes.warSealUi.seals[activeSealRes.id]) || null;
    const sealNameLoc = (locSealRes && locSealRes.name)
      || (curLangRes === 'zh' ? activeSealRes.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(activeSealRes.name, curLangRes) : activeSealRes.name));
    buildParts.push(`${activeSealRes.icon} ${sealNameLoc} T.${activeSealRes.tierRoman}`);
  }
  if (mBuildRes && mBuildRes.slots.length > 0) {
    buildParts.push(mBuildRes.slots.map((s) => `${s.archetype.icon}${getLocRelic(s.relic, curLangRes).name}`).join('＋'));
  }
  const traitTrigCnt = Math.max(0, Math.floor(Number(state.battleTraitTriggers) || 0));
  const traitSummaryTxt = curLangRes === 'en'
    ? `Hero Traits Triggered: ${traitTrigCnt}`
    : curLangRes === 'ja'
      ? `固有特技発動：${traitTrigCnt}回`
      : curLangRes === 'ko'
        ? `고유 특기 발동: ${traitTrigCnt}회`
        : `飛信絕活發動：${traitTrigCnt} 次`;
  const sparkIgniteCnt = (typeof InstinctSparkSystem !== 'undefined') ? InstinctSparkSystem.getTriggerCount() : 0;
  const sparkSummaryTxt = curLangRes === 'en'
    ? `Instinct Sparks Ignited: ${sparkIgniteCnt}`
    : curLangRes === 'ja'
      ? `本能点火：${sparkIgniteCnt}回`
      : curLangRes === 'ko'
        ? `본능 점화: ${sparkIgniteCnt}회`
        : `本能點火：${sparkIgniteCnt} 次`;
  const buildStripHtml = (buildParts.length > 0 || traitTrigCnt > 0 || sparkIgniteCnt > 0)
    ? `<div class="result-build-strip" style="grid-column:1 / -1;">${buildParts.length > 0 ? `<span>💠 ${buildParts.join(' ｜ ')}</span>` : ''}<span>⚡ ${traitSummaryTxt}</span><span>🔥 ${sparkSummaryTxt}</span></div>`
    : '';
  const hasNewUnlockInDetails = Boolean(
    (mvpOutcome && Array.isArray(mvpOutcome.newlyUnlocked) && mvpOutcome.newlyUnlocked.length > 0) ||
    (bondOutcome && Array.isArray(bondOutcome.leveledUp) && bondOutcome.leveledUp.length > 0)
  );
  const detailsSummaryLabel = curLangRes === 'en'
    ? `📊 Battle Breakdown (MVP · Bonds · Build)${hasNewUnlockInDetails ? ' ✦ NEW' : ''}`
    : curLangRes === 'ja'
      ? `📊 戦報明細を展開（MVP・絆・構築）${hasNewUnlockInDetails ? ' ✦ NEW' : ''}`
      : curLangRes === 'ko'
        ? `📊 전보 상세 펼치기 (MVP · 유대 · 빌드)${hasNewUnlockInDetails ? ' ✦ NEW' : ''}`
        : `📊 展開戰報明細（MVP・羈絆・構築）${hasNewUnlockInDetails ? ' ✦ NEW' : ''}`;
  const statLblRound = curLangRes === 'en' ? 'Rounds' : curLangRes === 'ja' ? '総ターン' : curLangRes === 'ko' ? '총 턴' : '總回合';
  const statLblSurv = curLangRes === 'en' ? 'Survivors' : curLangRes === 'ja' ? '生存将士' : curLangRes === 'ko' ? '생존 장수' : '存活將士';
  const statLblHp = curLangRes === 'en' ? 'Remaining HP' : curLangRes === 'ja' ? '残存兵力' : curLangRes === 'ko' ? '잔여 병력' : '殘餘兵力';

  DOM.resultStats.innerHTML = `
    ${wildDropStripHtml}
    ${hardSealStripHtml}
    <div><span class="result-stat-label">${statLblRound}</span>R.${state.round}</div>
    <div><span class="result-stat-label">${statLblSurv}</span>${survivors}/${state.allies.length}</div>
    <div><span class="result-stat-label">${statLblHp}</span>${remainingHp}/${totalMaxHp}</div>
    <details class="result-details-disclosure" id="result-details-disclosure" style="grid-column:1 / -1;">
      <summary class="result-details-summary">${detailsSummaryLabel}</summary>
      <div class="result-details-body">
        ${modeBadgeHtml}
        ${mvpStripHtml}
        ${buildStripHtml}
      </div>
    </details>
  `;
  DOM.resultOverlay.classList.remove('hidden');
  renderAll();
}

/* =======================================================================
   八、回合推進、玩家指令、AUTO 智慧托管與敵軍 AI
   ======================================================================= */
let autoTurnTimer = null;

function scheduleAutoTurn() {
  if (autoTurnTimer !== null) clearTimeout(autoTurnTimer);
  if (state.battleContext === 'daily' && state.dailyTrialTier === 'shura') return;
  if (!v2Prefs.autoBattle || state.gamePhase !== 'battle' || state.phase !== 'player' || state.isResolving || duelState.active) {
    return;
  }
  const sessionId = state.sessionId;
  autoTurnTimer = setTimeout(() => {
    autoTurnTimer = null;
    if (sessionId !== state.sessionId) return;
    if (state.battleContext === 'daily' && state.dailyTrialTier === 'shura') return;
    if (!v2Prefs.autoBattle || state.gamePhase !== 'battle' || state.phase !== 'player' || state.isResolving || duelState.active) return;
    state.battleUsedAuto = true;

    // v44/v45：每日試煉與千人將 BOSS 戰內 AUTO 僅為基礎普攻托管（不代施解策／激勵／招魂／連攜），真戰術須親手指揮！
    if (state.battleContext === 'daily' || isHardCampaignBossContext()) {
      handleSingleAttack();
      return;
    }

    // 提案 I：軍氣 100% 時優先發動羈絆連攜必殺技！
    if (typeof BondComboSystem !== 'undefined' && BondComboSystem.canCast()) {
      BondComboSystem.execute();
      return;
    }

    // 智慧 AUTO：優先招魂復活陣亡隊友／瀕危激勵或補軍糧／雨天優先水計／滿編總攻擊／破陣解策
    const livingAllies = getLiving(state.allies);
    const fallenAllies = state.allies.filter((u) => u && u.hp <= 0);
    if (fallenAllies.length >= 1 && (state.items.revive_pill || 0) > 0) {
      useItem('revive_pill', fallenAllies[0].id);
      return;
    }
    const isWildCtx = state.battleContext === 'random';
    const wounded = livingAllies
      .filter((u) => u.hp / u.maxHp <= 0.48)
      .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    const teamHpNow = livingAllies.reduce((s, u) => s + u.hp, 0);
    const teamHpMax = livingAllies.reduce((s, u) => s + u.maxHp, 0) || 1;
    const teamHpRatio = teamHpNow / teamHpMax;
    const enemyLiving = getLiving(state.enemies);
    const enemyHpNow = enemyLiving.reduce((s, e) => s + e.hp, 0);
    const enemyHpMax = state.enemies.reduce((s, e) => s + (e.maxHp || 1), 0) || 1;
    const enemyHpRatio = enemyHpNow / enemyHpMax;
    const rally = GAME_CONFIG.tactics.find((t) => t.id === 'rally');
    const fire = GAME_CONFIG.tactics.find((t) => t.id === 'fire_attack');
    const water = GAME_CONFIG.tactics.find((t) => t.id === 'water_flood');
    const dispel = GAME_CONFIG.tactics.find((t) => t.id === 'dispel');
    const activeW = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : { id: 'clear' };
    if (wounded.length >= 2 && rally && state.sp >= getEffectiveTacticSpCost(rally)) {
      executeTactic('rally');
      return;
    }
    // v51：AUTO 軍糧節流（每回合至多 1 顆；野戰僅於單人危急 <=25% 且敵軍尚餘戰力、或全隊總血 <=55% 才補糧）
    const lowestAlly = wounded[0] || null;
    const lowestRatio = lowestAlly ? (lowestAlly.hp / lowestAlly.maxHp) : 1;
    const dailyModAuto = (typeof getActiveDailyModifier === 'function') ? getActiveDailyModifier() : null;
    const canUseAutoRation = Boolean(
      lowestAlly &&
      (state.items.rations || 0) > 0 &&
      state.rationsBlockedRound !== state.round &&
      !(dailyModAuto && dailyModAuto.banRations) &&
      !(typeof TacticalEventSystem !== 'undefined' && TacticalEventSystem.isRationsBanned()) &&
      state.autoRationUsedRound !== state.round &&
      (isWildCtx
        ? ((lowestRatio <= 0.25 && enemyHpRatio > 0.25) || (lowestRatio <= 0.32 && teamHpRatio <= 0.55))
        : (lowestRatio <= 0.32))
    );
    if (canUseAutoRation) {
      state.autoRationUsedRound = state.round;
      useItem('rations', lowestAlly.id);
      return;
    }
    if (
      dispel &&
      (state.enemyFormationId === 'bagua' || state.enemyFormationId === 'chongfang') &&
      state.sp >= getEffectiveTacticSpCost(dispel) &&
      state.actedAllyIds.length === 0
    ) {
      executeTactic('dispel');
      return;
    }
    if (state.allOutCooldown === 0 && state.actedAllyIds.length === 0) {
      handleAllOutAttack();
      return;
    }
    const target = ensureValidLockedTarget();
    const atkTactic = (activeW.id === 'rain' && water) ? water : fire;
    if (atkTactic && target && target.hp >= 260 && state.sp >= getEffectiveTacticSpCost(atkTactic) + 14 && state.actedAllyIds.length === 0) {
      executeTactic(atkTactic.id);
      return;
    }
    const curAlly = getActiveAlly();
    if (curAlly && curAlly.hp / curAlly.maxHp <= 0.45) {
      handleAllyGuard();
    } else {
      handleSingleAttack();
    }
  }, getBattleDelay(260));
}

function advanceActiveAllyCursor() {
  const nextIdx = state.allies.findIndex((u) => u.hp > 0 && !state.actedAllyIds.includes(u.id));
  if (nextIdx !== -1) {
    state.activeAllyIndex = nextIdx;
    return true;
  }
  return false;
}

async function completeAllyAction(ally, sessionId) {
  if (sessionId !== state.sessionId) return;
  if (ally && !state.actedAllyIds.includes(ally.id)) state.actedAllyIds.push(ally.id);
  renderUnitsStateOnly();
  if (checkBattleOutcome()) return;

  if (advanceActiveAllyCursor()) {
    state.isResolving = false;
    renderAll();
    if (v2Prefs.autoBattle) scheduleAutoTurn();
  } else {
    await runEnemyPhase(sessionId);
  }
}

async function handleSingleAttack() {
  if (state.isResolving || state.phase !== 'player') return;
  const ally = getActiveAlly();
  const target = ensureValidLockedTarget();
  if (!ally || !target) return;

  BattleTutorial.onAttackExecuted();
  const sessionId = state.sessionId;
  state.isResolving = true;
  closeDrawer(false);
  updateCommandButtons();

  let qteGrade = 'skip';
  if (typeof ActiveTimingQTE !== 'undefined' && v2Prefs.activeTiming && !v2Prefs.autoBattle) {
    const qteRes = await ActiveTimingQTE.prompt({ kind: 'strike', actorName: ally.name, targetName: target.name });
    if (sessionId !== state.sessionId) return;
    qteGrade = (qteRes && qteRes.grade) || 'skip';
  }

  await executeNormalAttack(ally, target, { qteGrade });
  await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
  await completeAllyAction(ally, sessionId);
}

async function handleAllyGuard() {
  if (state.isResolving || state.phase !== 'player' || duelState.active) return;
  const ally = getActiveAlly();
  if (!ally) return;

  BattleTutorial.onAttackExecuted();
  const sessionId = state.sessionId;
  state.isResolving = true;
  closeDrawer(false);
  updateCommandButtons();

  ally.isGuarding = true;
  const mGain = adjustMorale(ally, 10);
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.addGauge(14);
  if (typeof BattleClashStage !== 'undefined') BattleClashStage.playGuard(ally);
  RetroSFX.formation();
  triggerUnitAnimation(ally.id, 'is-healed', 360);
  const gLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
  spawnFloatingText(ally.id, gLang === 'en' ? '🛡 Guard' : gLang === 'ko' ? '🛡 고수' : '🛡 固守', 'morale-up');
  triggerCenterFx(gLang === 'en' ? 'GUARD!' : gLang === 'ko' ? '고수!' : '固守！', 'form');
  addLog(`🛡 ${ally.name} 展開【固守】姿態（本回合受擊減傷 55%、士氣 +${mGain}、軍氣 +14%，並挺身掩護友軍）！`, 'heal');
  if (typeof InstinctSparkSystem !== 'undefined') {
    const sparkFortify = InstinctSparkSystem.tryIgnite('fortify', { actor: ally, source: 'guard' });
    if (sparkFortify.ignited) {
      InstinctSparkSystem.applyFortifyEffect(ally, ensureValidLockedTarget() || getLiving(state.enemies)[0], sparkFortify.cfg);
    }
  }
  updateUnitRowDom(ally);
  updateHeaderAndHints();

  await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
  await completeAllyAction(ally, sessionId);
}

async function handleAllOutAttack() {
  if (state.isResolving || state.phase !== 'player') return;
  if (state.allOutCooldown > 0) {
    RetroSFX.debuff();
    addLog('⏳ 「總攻擊」整軍冷卻中（下回合解鎖），請先採單點攻擊、戰術或【🛡 固守】！', 'sys');
    return;
  }
  const remaining = state.allies.filter((u) => u.hp > 0 && !state.actedAllyIds.includes(u.id));
  if (remaining.length === 0) return;

  BattleTutorial.onAttackExecuted();
  const sessionId = state.sessionId;
  state.isResolving = true;
  state.allOutCooldown = 2; // 本回合結算後減 1，下回合冷卻中，隔回合重新就緒
  closeDrawer(false);
  updateCommandButtons();
  const alreadyActed = state.allies.filter((u) => u.hp > 0 && state.actedAllyIds.includes(u.id));
  const rosterTag = remaining.map((u) => u.name).join('・');
  const actedNote = alreadyActed.length > 0 ? `；${alreadyActed.map((u) => u.name).join('、')} 本回合已先行出招` : '';
  BattleCutin.show({
    charId: 'allout',
    sub: `全員出陣：${rosterTag}（80% 威・士氣 -5）`,
    theme: 'gold',
    force: true
  });
  addLog(`⚔ 飛信隊發動「總攻擊」（出陣：${rosterTag}｜80% 威力・士氣 -5・下回合整軍冷卻${actedNote}）！`, 'sys');

  for (const ally of remaining) {
    if (sessionId !== state.sessionId) return;
    if (ally.hp <= 0) continue;
    const target = ensureValidLockedTarget();
    if (!target) break;

    state.activeAllyIndex = state.allies.findIndex((u) => u.id === ally.id);
    renderUnitsStateOnly();
    await executeNormalAttack(ally, target, { damageMult: 0.80, isAllOut: true });
    if (ally.hp > 0) {
      adjustMorale(ally, -5);
      updateUnitRowDom(ally);
    }
    state.actedAllyIds.push(ally.id);
    renderUnitsStateOnly();

    if (checkBattleOutcome()) return;
    await sleep(getBattleDelay(GAME_CONFIG.stage.allOutDelayMs));
  }

  if (sessionId !== state.sessionId) return;
  await runEnemyPhase(sessionId);
}

async function executeTactic(tacticId) {
  if (state.isResolving || state.phase !== 'player') return;
  const tactic = GAME_CONFIG.tactics.find((t) => t.id === tacticId);
  const ally = getActiveAlly();
  const strat = state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist();
  const diff = getDifficultyCfg();
  const spCost = getEffectiveTacticSpCost(tactic);
  if (!tactic || !ally || state.sp < spCost) return;

  BattleTutorial.onAttackExecuted();
  const sessionId = state.sessionId;
  state.isResolving = true;
  closeDrawer(false);
  state.sp = Math.max(0, state.sp - spCost);
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.addGauge(16);
  if (strategistSprites.hud && !strategistSprites.hud.destroyed) {
    strategistSprites.hud.setAnimState('attack');
  }
  updateHeaderAndHints();
  updateCommandButtons();

  const activeWeather = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : { id: 'clear', icon: '☀', fireMult: 1, waterMult: 1, healMult: 1, tacticMult: 1, extraFireBreak: 0, extraWaterBreak: 0, extraDispelBreak: 0 };
  const activeSealTac = state.battleContext === 'daily' ? null : getActiveWarSeal();
  const sealTacBonus = (activeSealTac && activeSealTac.id === 'tactician' && activeSealTac.stats.tacticDmgBonus) ? activeSealTac.stats.tacticDmgBonus : 0;
  const masterBuildTac = getMasterRelicBuild();
  const masterTacBonus = masterBuildTac.tacticDmgBonus || 0;
  const masterTacBreak = masterBuildTac.extraBreak || 0;

  // v54：本能火種【奇策焚陣】點火（火攻／水計／解策計：威力+30%、返還 40% SP、濺射 35% 傷＋敵士氣 -10）
  let sparkTacticRes = { ignited: false };
  let sparkSpRefund = 0;
  if (
    ['fire_attack', 'water_flood', 'dispel'].includes(tactic.id) &&
    typeof InstinctSparkSystem !== 'undefined'
  ) {
    sparkTacticRes = InstinctSparkSystem.tryIgnite('tactic', { actor: ally, strat, tactic });
    if (sparkTacticRes.ignited) {
      const refundRatio = (sparkTacticRes.cfg && sparkTacticRes.cfg.spRefundRatio) || 0.40;
      sparkSpRefund = Math.max(1, Math.round(spCost * refundRatio));
      state.sp = Math.min(state.maxSp, state.sp + sparkSpRefund);
      updateHeaderAndHints();
    }
  }
  const sparkTacticMult = sparkTacticRes.ignited ? ((sparkTacticRes.cfg && sparkTacticRes.cfg.tacticDmgMult) || 1.30) : 1;
  const applySparkTacticSplash = (primaryTarget, primaryDmg) => {
    if (!sparkTacticRes.ignited) return;
    const splashRatio = (sparkTacticRes.cfg && sparkTacticRes.cfg.splashRatio) || 0.35;
    const moraleDrop = (sparkTacticRes.cfg && sparkTacticRes.cfg.enemyMoraleDrop) || 10;
    const baseSplash = primaryDmg > 0
      ? Math.max(18, Math.round(primaryDmg * splashRatio))
      : Math.max(30, Math.round((strat.int || 88) * 1.45 * splashRatio));
    let splashedCnt = 0;
    getLiving(state.enemies).forEach((e) => {
      adjustMorale(e, -moraleDrop);
      if (!primaryTarget || e.id !== primaryTarget.id) {
        const spFlammable = (e.isFlammableTarget && state.tacticalEvent && state.tacticalEvent.flammableMult > 1) ? state.tacticalEvent.flammableMult : 1;
        const spBaguaCore = (e.isBaguaCoreTarget && state.tacticalEvent && state.tacticalEvent.tacticMult > 1) ? state.tacticalEvent.tacticMult : 1;
        const sRes = applyDamageToEnemy(e, Math.round(baseSplash * spFlammable * spBaguaCore), { breakTicks: 1, isFire: tactic.id === 'fire_attack' });
        splashedCnt += 1;
        if (typeof BattleMvpAndTitles !== 'undefined') {
          BattleMvpAndTitles.recordDamage(strat, sRes.damage, { shieldBroken: sRes.shieldBrokenNow, killed: e.hp === 0 });
        }
        const spFloatLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
        const spFloatTag = spFloatLang === 'en' ? '🌪Splash' : spFloatLang === 'ko' ? '🌪여파' : '🌪波及';
        spawnFloatingText(e.id, `${spFloatTag} -${sRes.damage}`, 'fire');
        if (e.hp === 0) {
          handleBossFallCollapse(e);
          ensureValidLockedTarget();
        }
      }
      updateUnitRowDom(e);
    });
    addLog(
      `🌪【本能點火・奇策焚陣】返還 ${sparkSpRefund} SP（目前 ${state.sp}/${state.maxSp}）！餘波濺射 ${splashedCnt} 隊敵軍（約 -${baseSplash} 傷・敵全體士氣 -${moraleDrop}）！`,
      'crit'
    );
  };

  if (tactic.type === 'damage_single') {
    const target = ensureValidLockedTarget();
    if (target) {
      const intDiff = Math.max(0, strat.int - target.int);
      const fireBonus = (state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs') ? 0 : getRelicBonuses().fire;
      const dailyMod = getActiveDailyModifier();
      const dailyFireMult = (dailyMod && dailyMod.fireMult) ? dailyMod.fireMult : 1;
      const rushMod = getActiveRushModifiers();
      const rushFireMult = 1 + (rushMod.fireMultBonus || 0);
      const terrainAura = getActiveTerrainAura();
      const terrainFireMult = (terrainAura && terrainAura.fireMult) ? terrainAura.fireMult : 1;
      const terrainExtraBreak = (terrainAura && terrainAura.extraFireBreak) ? terrainAura.extraFireBreak : 0;
      const weatherFireMult = (activeWeather.fireMult || 1) * (activeWeather.tacticMult || 1);
      const weatherFireBreak = activeWeather.extraFireBreak || 0;
      const rushFireBreak = rushMod.extraFireBreak || 0;
      const stratDmgMult = strat.tacticDmgMult || 1;
      const stratExtraBreak = strat.extraShieldBreak || 0;
      const eventSparkBreak = (sparkTacticRes.ignited && target.isKeyTarget && state.tacticalEvent && Number(state.tacticalEvent.sparkBreakBonus) > 0)
        ? Number(state.tacticalEvent.sparkBreakBonus)
        : 0;
      const totalBreak = 2 + terrainExtraBreak + weatherFireBreak + rushFireBreak + stratExtraBreak + masterTacBreak + eventSparkBreak;
      const countersYulin = state.enemyFormationId === 'yulin_e';
      const flammableFireMult = (target.isFlammableTarget && state.tacticalEvent && state.tacticalEvent.flammableMult > 1)
        ? state.tacticalEvent.flammableMult
        : 1;
      const eventTacticMult = (target.isBaguaCoreTarget && state.tacticalEvent && state.tacticalEvent.tacticMult > 1)
        ? state.tacticalEvent.tacticMult
        : 1;
      const eventSparkMult = (sparkTacticRes.ignited && target.isKeyTarget && state.tacticalEvent && state.tacticalEvent.sparkDmgMult > 1)
        ? state.tacticalEvent.sparkDmgMult
        : 1;
      const raw = (strat.int * tactic.basePower + intDiff * tactic.intDiffWeight + fireBonus)
        * (countersYulin ? 1.15 : 1)
        * stratDmgMult
        * (1 + sealTacBonus + masterTacBonus)
        * dailyFireMult
        * rushFireMult
        * terrainFireMult
        * weatherFireMult
        * sparkTacticMult
        * flammableFireMult
        * eventTacticMult
        * eventSparkMult
        * randRange(0.94, 1.08);
      const applied = applyDamageToEnemy(target, raw, { breakTicks: totalBreak, isFire: true });
      const dmg = applied.damage;
      const mDiff = adjustMorale(target, tactic.moraleDelta || 0);
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(strat, dmg, { shieldBroken: applied.shieldBrokenNow, killed: target.hp === 0 });
      }

      RetroSFX.fire();
      triggerScreenShake();
      triggerHaptic([28, 30, 42]);
      triggerUnitAnimation(target.id, 'is-crit-hit', 440);
      if (typeof BattleVfxEngine !== 'undefined') {
        BattleVfxEngine.burst(target.id, applied.shieldBrokenNow ? 'shield_break' : 'fire');
      }
      if (typeof BattleClashStage !== 'undefined') {
        BattleClashStage.playFire(target);
      }
      const fireRowSprite = enemyRowSprites.get(target.id);
      if (fireRowSprite && !fireRowSprite.destroyed) fireRowSprite.setAnimState('hit');
      spawnFloatingText(target.id, applied.shielded ? `🛡火計 -${dmg}` : `火計 -${dmg}`, 'fire');
      if (!sparkTacticRes.ignited) {
        triggerCenterFx(tactic.fxLabel, 'fire');
        BattleCutin.show({
          charId: strat.id || 'karyoten',
          shout: '奇策・火燒連營！',
          sub: `${ally.name} 策應焚燒 ${target.name}（-${dmg}・SP-${spCost}）`,
          theme: 'fire'
        });
      }
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('fire', strat.name);
      const fireNotes = [];
      if (sparkTacticRes.ignited) fireNotes.push(`🌪奇策點火+${Math.round((sparkTacticMult - 1) * 100)}%`);
      if (flammableFireMult > 1) fireNotes.push(`🔥易燃井闌×${flammableFireMult}`);
      if (eventTacticMult > 1) fireNotes.push(`🌀破陣奇策×${eventTacticMult}`);
      if (eventSparkMult > 1) fireNotes.push(`⚡破武霸體×${eventSparkMult}`);
      if (countersYulin) fireNotes.push('焚穿魚鱗陣+15%');
      if (stratDmgMult > 1) fireNotes.push(strat.id === 'ouki' ? '軍師威懾+8%' : '軍師奇謀+12%');
      if (sealTacBonus > 0) fireNotes.push(`🔱智謀戰印+${Math.round(sealTacBonus * 100)}%`);
      if (masterTacBonus > 0) fireNotes.push(`💠主槽奇策+${Math.round(masterTacBonus * 100)}%`);
      if (terrainFireMult > 1) fireNotes.push(`${terrainAura.icon}密林火勢+${Math.round((terrainFireMult - 1) * 100)}%`);
      if (terrainExtraBreak > 0) fireNotes.push(`${terrainAura.icon}城關破盾+${terrainExtraBreak}`);
      if (activeWeather.id === 'gale') fireNotes.push(`🌪強風火+25%・破盾+1`);
      else if (activeWeather.id === 'rain') fireNotes.push(`🌧暴雨火-22%`);
      else if (activeWeather.id === 'fog') fireNotes.push(`🌫濃霧計-12%`);
      if (dailyFireMult > 1) fireNotes.push(`烈火詞條×${dailyFireMult}`);
      if (rushFireMult > 1) fireNotes.push(`火神祝福+${Math.round((rushFireMult - 1) * 100)}%`);
      if (rushFireBreak > 0) fireNotes.push(`爆炎共鳴破盾+${rushFireBreak}`);
      if (fireBonus > 0) fireNotes.push(`暗寶火威+${fireBonus}`);
      if (applied.shieldBrokenNow) {
        fireNotes.push(`破盾一擊・護盾-${Math.round((applied.mitigation || 0.6) * 100)}%→碎裂`);
      } else if (applied.shielded) {
        fireNotes.push(`護盾-${Math.round((applied.mitigation || 0.6) * 100)}%・破盾+${totalBreak}`);
      } else if (target.isBossUnit && target.bossShieldBrokenRound > 0 && !applied.phase2Triggered) {
        fireNotes.push('破防全額');
      }
      if (mDiff < 0) fireNotes.push(`士氣${mDiff}`);
      addLog(
        `${ally.name} 策應軍師 ${strat.name} 施放【${tactic.name}】焚燒 ${target.name}，造成 ${dmg} 傷害${fireNotes.length ? `（${fireNotes.join('・')}）` : ''}！`,
        'fire'
      );

      if (target.hp === 0) {
        state.enemies.forEach((e) => { if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
        addLog(`${target.name} 在火勢中全滅！`, 'crit');
        handleBossFallCollapse(target);
        ensureValidLockedTarget();
      } else if (typeof EnemyIntentSystem !== 'undefined') {
        EnemyIntentSystem.tryInterrupt(target, `${strat.name}・火攻`, strat);
      }
      updateUnitRowDom(target);
      if (target.hp > 0) flushEnemyDamagePostLogs(applied);
      applySparkTacticSplash(target, dmg);
    }
  } else if (tactic.type === 'water_single') {
    const target = ensureValidLockedTarget();
    if (target) {
      const intDiff = Math.max(0, strat.int - target.int);
      const terrainAura = getActiveTerrainAura();
      const terrainExtraBreak = (terrainAura && terrainAura.extraFireBreak) ? terrainAura.extraFireBreak : 0;
      const weatherWaterMult = (activeWeather.waterMult || 1) * (activeWeather.tacticMult || 1);
      const weatherWaterBreak = activeWeather.extraWaterBreak || 0;
      const stratDmgMult = strat.tacticDmgMult || 1;
      const stratExtraBreak = strat.extraShieldBreak || 0;
      const dailyModWater = getActiveDailyModifier();
      const dailyWaterMult = (dailyModWater && dailyModWater.fireMult) ? dailyModWater.fireMult : 1;
      const eventSparkBreakW = (sparkTacticRes.ignited && target.isKeyTarget && state.tacticalEvent && Number(state.tacticalEvent.sparkBreakBonus) > 0)
        ? Number(state.tacticalEvent.sparkBreakBonus)
        : 0;
      const totalBreak = 2 + terrainExtraBreak + weatherWaterBreak + stratExtraBreak + masterTacBreak + eventSparkBreakW;
      const eventTacticMultW = (target.isBaguaCoreTarget && state.tacticalEvent && state.tacticalEvent.tacticMult > 1)
        ? state.tacticalEvent.tacticMult
        : 1;
      const eventSparkMultW = (sparkTacticRes.ignited && target.isKeyTarget && state.tacticalEvent && state.tacticalEvent.sparkDmgMult > 1)
        ? state.tacticalEvent.sparkDmgMult
        : 1;
      const raw = (strat.int * tactic.basePower + intDiff * tactic.intDiffWeight)
        * stratDmgMult
        * (1 + sealTacBonus + masterTacBonus)
        * weatherWaterMult
        * dailyWaterMult
        * sparkTacticMult
        * eventTacticMultW
        * eventSparkMultW
        * randRange(0.95, 1.07);
      const applied = applyDamageToEnemy(target, raw, { breakTicks: totalBreak, isFire: false });
      const dmg = applied.damage;
      const mDiff = adjustMorale(target, tactic.moraleDelta || -12);
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(strat, dmg, { shieldBroken: applied.shieldBrokenNow, killed: target.hp === 0 });
      }

      RetroSFX.debuff();
      RetroSFX.hit();
      triggerScreenShake();
      triggerHaptic([24, 24, 38]);
      triggerUnitAnimation(target.id, 'is-crit-hit', 440);
      if (typeof BattleVfxEngine !== 'undefined') {
        BattleVfxEngine.burst(target.id, applied.shieldBrokenNow ? 'shield_break' : 'hit');
      }
      if (typeof BattleClashStage !== 'undefined') {
        BattleClashStage.playFire(target);
      }
      const waterRowSprite = enemyRowSprites.get(target.id);
      if (waterRowSprite && !waterRowSprite.destroyed) waterRowSprite.setAnimState('hit');
      spawnFloatingText(target.id, applied.shielded ? `🛡水計 -${dmg}` : `🌊水計 -${dmg}`, 'morale-down');
      if (!sparkTacticRes.ignited) {
        triggerCenterFx(tactic.fxLabel, 'tactic');
        BattleCutin.show({
          charId: strat.id || 'karyoten',
          shout: '奇策・水淹七軍！',
          sub: `${ally.name} 引洪流沖擊 ${target.name}（-${dmg}・SP-${spCost}）`,
          theme: 'tactic'
        });
      }
      const waterNotes = [];
      if (sparkTacticRes.ignited) waterNotes.push(`🌪奇策點火+${Math.round((sparkTacticMult - 1) * 100)}%`);
      if (eventTacticMultW > 1) waterNotes.push(`🌀破陣奇策×${eventTacticMultW}`);
      if (eventSparkMultW > 1) waterNotes.push(`⚡破武霸體×${eventSparkMultW}`);
      if (activeWeather.id === 'rain') waterNotes.push('🌧暴雨洪流+35%・破盾+1');
      else if (activeWeather.id === 'fog') waterNotes.push('🌫濃霧計-12%');
      if (stratDmgMult > 1) waterNotes.push(strat.id === 'ouki' ? '軍師威懾+8%' : '軍師奇謀+12%');
      if (sealTacBonus > 0) waterNotes.push(`🔱智謀戰印+${Math.round(sealTacBonus * 100)}%`);
      if (masterTacBonus > 0) waterNotes.push(`💠主槽奇策+${Math.round(masterTacBonus * 100)}%`);
      if (terrainExtraBreak > 0) waterNotes.push(`${terrainAura.icon}城關破盾+${terrainExtraBreak}`);
      if (applied.shieldBrokenNow) {
        waterNotes.push(`破盾一擊・護盾-${Math.round((applied.mitigation || 0.6) * 100)}%→碎裂`);
      } else if (applied.shielded) {
        waterNotes.push(`護盾-${Math.round((applied.mitigation || 0.6) * 100)}%・破盾+${totalBreak}`);
      } else if (target.isBossUnit && target.bossShieldBrokenRound > 0 && !applied.phase2Triggered) {
        waterNotes.push('破防全額');
      }
      if (mDiff < 0) waterNotes.push(`士氣${mDiff}`);
      addLog(
        `${ally.name} 策應軍師 ${strat.name} 施放【${tactic.name}】洪流沖擊 ${target.name}，造成 ${dmg} 傷害${waterNotes.length ? `（${waterNotes.join('・')}）` : ''}！`,
        'sys'
      );

      if (target.hp === 0) {
        state.enemies.forEach((e) => { if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
        addLog(`${target.name} 在洪流中全滅！`, 'crit');
        handleBossFallCollapse(target);
        ensureValidLockedTarget();
      } else if (typeof EnemyIntentSystem !== 'undefined') {
        EnemyIntentSystem.tryInterrupt(target, `${strat.name}・水計`, strat);
      }
      updateUnitRowDom(target);
      if (target.hp > 0) flushEnemyDamagePostLogs(applied);
      applySparkTacticSplash(target, dmg);
    }
  } else if (tactic.type === 'heal_all') {
    const weatherHealMult = (activeWeather.healMult || 1) * (activeWeather.tacticMult || 1);
    const stratHealMult = strat.healBonusMult || 1;
    const diffHealMult = state.battleContext === 'daily' ? 1.0 : diff.allyHealMult;
    const healVal = Math.round(strat.int * tactic.healScale * diffHealMult * weatherHealMult * stratHealMult);
    let totalActualHeal = 0;
    RetroSFX.heal();
    triggerCenterFx(tactic.fxLabel, 'heal');
    getLiving(state.allies).forEach((u) => {
      const prev = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + healVal);
      const actualHeal = u.hp - prev;
      totalActualHeal += actualHeal;
      adjustMorale(u, tactic.moraleDelta || 0);
      triggerUnitAnimation(u.id, 'is-healed', 420);
      if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(u.id, 'heal');
      spawnFloatingText(u.id, actualHeal > 0 ? `+${actualHeal}` : `士氣+${tactic.moraleDelta}`, actualHeal > 0 ? 'heal' : 'morale-up');
      updateUnitRowDom(u);
    });
    if (totalActualHeal > 0 && typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHeal(strat, totalActualHeal);
    }
    const healWeatherNote = activeWeather.id === 'rain' ? '（🌧暴雨潤軍+20%）' : activeWeather.id === 'fog' ? '（🌫濃霧-12%）' : '';
    addLog(`${ally.name} 策應軍師 ${strat.name} 發動【${tactic.name}】！我方全體回復約 ${healVal} 兵力${healWeatherNote}，士氣 +${tactic.moraleDelta}！`, 'heal');
  } else if (tactic.type === 'debuff_morale_all') {
    RetroSFX.debuff();
    triggerCenterFx(tactic.fxLabel, 'debuff');
    getLiving(state.enemies).forEach((e) => {
      const drop = Math.round((tactic.moraleDropBase + Math.max(0, strat.int - e.int) * tactic.intDiffWeight) * (activeWeather.tacticMult || 1));
      const actual = adjustMorale(e, -drop);
      triggerUnitAnimation(e.id, 'is-debuffed', 420);
      const debuffRowSprite = enemyRowSprites.get(e.id);
      if (debuffRowSprite && !debuffRowSprite.destroyed) debuffRowSprite.setAnimState('hit');
      spawnFloatingText(e.id, `士氣${actual}`, 'morale-down');
      updateUnitRowDom(e);
    });
    const debuffFaction = state.battleContext === 'traveler_spar'
      ? '神祕旅將'
      : state.battleContext === 'squad_vs'
        ? '好友軍團'
        : state.battleContext === 'boss_rush'
          ? '連戰名將軍'
          : state.battleContext === 'daily'
            ? '試煉敵軍'
            : (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node')
              ? CampaignEngine.getEnemyFactionLabel(undefined, 'zh')
              : '魏軍';
    addLog(`${ally.name} 策應軍師 ${strat.name} 施展【${tactic.name}】！${debuffFaction}全體軍心大亂，士氣大幅下降！`, 'debuff');
  } else if (tactic.type === 'dispel_enemy') {
    const brokenForm = getEnemyFormation();
    state.enemyFormationId = null;
    state.enemyFormationHitsOnCounter = 0;
    const terrainAura = getActiveTerrainAura();
    const weatherDispelBreak = activeWeather.extraDispelBreak || 0;
    const shieldTicks = Math.max(1, Number(tactic.shieldBreakTicks) || 2) + ((terrainAura && terrainAura.extraFireBreak) ? terrainAura.extraFireBreak : 0) + weatherDispelBreak;
    const moraleUp = Number(tactic.moraleBonus) || 6;
    let shieldsCracked = 0;
    let shieldsBroken = 0;
    let guardsCleared = 0;

    RetroSFX.formation();
    RetroSFX.debuff();
    if (!sparkTacticRes.ignited) {
      triggerCenterFx(tactic.fxLabel, 'form');
      BattleCutin.show({
        charId: strat.id || 'karyoten',
        shout: '看破玄機・解策破陣！',
        sub: `${ally.name} 策應軍師破陣削盾`,
        theme: 'tactic'
      });
    }
    getLiving(state.enemies).forEach((e) => {
      let hitFx = Boolean(brokenForm);
      if (e.isGuarding) {
        e.isGuarding = false;
        guardsCleared += 1;
        hitFx = true;
      }
      if (state.enemyIntents && state.enemyIntents[e.id] && state.enemyIntents[e.id].type === 'fortify') {
        if (typeof EnemyIntentSystem !== 'undefined' && typeof EnemyIntentSystem.replanSingle === 'function') {
          EnemyIntentSystem.replanSingle(e);
        } else {
          delete state.enemyIntents[e.id];
        }
        guardsCleared += 1;
        hitFx = true;
      }
      if (e.bossShieldActive) {
        e.bossShieldHitsLeft = Math.max(0, (e.bossShieldHitsLeft || 1) - shieldTicks);
        shieldsCracked += 1;
        hitFx = true;
        if (e.bossShieldHitsLeft <= 0) {
          e.bossShieldActive = false;
          e.bossShieldBrokenRound = state.round;
          shieldsBroken += 1;
          if (typeof RetroSFX !== 'undefined' && typeof RetroSFX.shieldBreakHorn === 'function') RetroSFX.shieldBreakHorn();
          if (typeof triggerShieldBreakFlash === 'function') triggerShieldBreakFlash(e.name);
          triggerScreenShake();
          if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(e.id, 'shield_break');
          spawnFloatingText(e.id, '🛡 護盾破解!', 'crit');
        } else {
          spawnFloatingText(e.id, `🛡 -${shieldTicks}層`, 'morale-down');
        }
      } else if (brokenForm) {
        spawnFloatingText(e.id, '破陣!', 'morale-down');
      }
      if (hitFx) {
        triggerUnitAnimation(e.id, 'is-debuffed', 420);
        const rowSp = enemyRowSprites.get(e.id);
        if (rowSp && !rowSp.destroyed) rowSp.setAnimState('hit');
      }
      updateUnitRowDom(e);
    });
    if (shieldsBroken > 0 && typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordDamage(strat, 0, { shieldBroken: true });
    }
    getLiving(state.allies).forEach((u) => {
      adjustMorale(u, moraleUp);
      triggerUnitAnimation(u.id, 'is-healed', 320);
      spawnFloatingText(u.id, `士氣+${moraleUp}`, 'morale-up');
      updateUnitRowDom(u);
    });
    const effects = [];
    if (brokenForm) effects.push(`破解敵軍【${brokenForm.name}】`);
    if (shieldsBroken > 0) effects.push('擊碎敵將護盾');
    else if (shieldsCracked > 0) effects.push(`削弱敵將護盾 ${shieldTicks} 層${weatherDispelBreak ? '（🌧暴雨助破）' : ''}`);
    if (guardsCleared > 0) effects.push('解除敵軍守備');
    effects.push(`我軍士氣 +${moraleUp}`);
    addLog(`${ally.name} 策應軍師 ${strat.name} 施展【${tactic.name}】！${effects.join('、')}！`, 'crit');
    applySparkTacticSplash(null, 0);
  }

  updateHeaderAndHints();
  await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs + 100));
  await completeAllyAction(ally, sessionId);
}

// 提案 O+：Lv.5／Lv.10 轉職主動覺醒絕技（飛將「一騎破陣」／奇策「連環妙計」，不新增 HUD 鈕、寫入計策抽屜）
function getActiveAwakeningSkill(langOverride) {
  const promo = getPromotionBonus();
  if (!promo || !promo.branchId || !V2_CONFIG.awakeningSkills || !V2_CONFIG.awakeningSkills[promo.branchId]) {
    return null;
  }
  const cfg = V2_CONFIG.awakeningSkills[promo.branchId];
  const lang = MuseCopy.getLang(langOverride);
  const effSp = getEffectiveTacticSpCost(cfg);
  return {
    ...cfg,
    tier: promo.tier || 1,
    effSp,
    locName: (cfg.names && (cfg.names[lang] || cfg.names.zh)) || cfg.id,
    locDesc: (cfg.descs && (cfg.descs[lang] || cfg.descs.zh)) || '',
    locShout: (cfg.shouts && (cfg.shouts[lang] || cfg.shouts.zh)) || ''
  };
}

async function executeAwakeningSkill() {
  if (state.isResolving || state.phase !== 'player') return false;
  const skill = getActiveAwakeningSkill();
  const ally = getActiveAlly();
  const strat = GAME_CONFIG.strategist;
  if (!skill || !ally || state.awakenCooldown > 0 || state.sp < skill.effSp) return false;

  BattleTutorial.onAttackExecuted();
  const sessionId = state.sessionId;
  state.isResolving = true;
  closeDrawer(false);
  state.sp = Math.max(0, state.sp - skill.effSp);
  state.awakenCooldown = (skill.cooldownRounds || 2) + 1; // 本回合結束減 1 → 冷卻 2 回合
  if (typeof BondComboSystem !== 'undefined') BondComboSystem.addGauge(skill.bondGain || 15);
  updateHeaderAndHints();
  updateCommandButtons();

  const activeWeather = (typeof WeatherAndEvents !== 'undefined')
    ? WeatherAndEvents.getWeather()
    : { id: 'clear', tacticMult: 1 };

  if (skill.branchId === 'vanguard') {
    const target = ensureValidLockedTarget();
    if (target) {
      const promo = getPromotionBonus();
      const mult = skill.tier >= 2 ? (skill.t2Mult || 2.45) : (skill.t1Mult || 2.15);
      const raw = ally.str * mult * (1 + (promo.critBonus || 0)) * randRange(0.96, 1.06);
      const applied = applyDamageToEnemy(target, raw, { breakTicks: skill.breakTicks || 2, isCrit: true });
      const dmg = applied.damage;
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(ally, dmg, { shieldBroken: applied.shieldBrokenNow, killed: target.hp === 0 });
        BattleMvpAndTitles.recordHighlight('⚡', `${ally.name}・${skill.locName} -${dmg}`);
      }
      RetroSFX.playDuelStrike('heavy', 'player');
      RetroSFX.playDuelHit(true, 0.05);
      triggerScreenShake();
      triggerHaptic([32, 24, 48]);
      triggerUnitAnimation(ally.id, 'is-celebrating', 380);
      triggerUnitAnimation(target.id, 'is-crit-hit', 480);
      if (typeof BattleVfxEngine !== 'undefined') {
        BattleVfxEngine.burst(target.id, applied.shieldBrokenNow ? 'shield_break' : 'bond');
      }
      if (typeof BattleClashStage !== 'undefined') {
        BattleClashStage.playAwaken('vanguard', ally, target);
      }
      const eSp = enemyRowSprites.get(target.id);
      if (eSp && !eSp.destroyed) eSp.setAnimState('hit');
      spawnFloatingText(target.id, `⚡覺醒 -${dmg}`, 'crit');
      triggerCenterFx(skill.locName, 'crit');
      BattleCutin.show({
        charId: ally.id,
        shout: skill.locShout,
        sub: `${skill.locName} → ${target.name}（-${dmg}・SP-${skill.effSp}）`,
        theme: 'gold',
        force: true
      });
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('bond', skill.locName);
      addLog(`⚡ 【轉職覺醒技】${ally.name} 施展 ${skill.locName}（T${skill.tier}）貫穿 ${target.name}，造成 ${dmg} 傷害（破盾+2・軍氣+15%）！`, 'crit');
      if (target.hp === 0) {
        state.enemies.forEach((e) => { if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
        addLog(`${target.name} 在覺醒一擊下潰滅！`, 'crit');
        handleBossFallCollapse(target);
        ensureValidLockedTarget();
      } else if (typeof EnemyIntentSystem !== 'undefined') {
        EnemyIntentSystem.tryInterrupt(target, `${ally.name}・${skill.locName}`, ally);
      }
      updateUnitRowDom(target);
      if (target.hp > 0) flushEnemyDamagePostLogs(applied);
    }
  } else {
    // 奇策覺醒技：連環妙計（即破敵陣＋敵全體計策傷＋破盾斷招＋全軍回血與士氣）
    const brokenForm = getEnemyFormation();
    state.enemyFormationId = null;
    state.enemyFormationHitsOnCounter = 0;
    const mult = skill.tier >= 2 ? (skill.t2Mult || 1.05) : (skill.t1Mult || 0.85);
    let totalDmg = 0;
    let totalHeal = 0;

    RetroSFX.formation();
    RetroSFX.fire();
    if (typeof BattleClashStage !== 'undefined') {
      BattleClashStage.playAwaken('tactician', ally, ensureValidLockedTarget() || getLiving(state.enemies)[0]);
    }
    triggerScreenShake();
    triggerHaptic([24, 24, 38]);
    triggerCenterFx(skill.locName, 'fire');
    BattleCutin.show({
      charId: 'karyoten',
      shout: skill.locShout,
      sub: `${skill.locName}（破敵陣・全體計策・我軍回血 12%・SP-${skill.effSp}）`,
      theme: 'tactic',
      force: true
    });
    if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('bond', skill.locName);

    const livingEnemies = getLiving(state.enemies);
    const fallenAoe = [];
    const postLogsAoe = [];
    livingEnemies.forEach((e) => {
      e.isGuarding = false;
      const raw = (strat.int * mult + Math.max(0, strat.int - e.int) * 0.45) * (activeWeather.tacticMult || 1) * randRange(0.95, 1.06);
      const applied = applyDamageToEnemy(e, raw, { breakTicks: 1, isFire: false });
      totalDmg += applied.damage;
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(strat, applied.damage, { shieldBroken: applied.shieldBrokenNow, killed: e.hp === 0 });
      }
      triggerUnitAnimation(e.id, 'is-crit-hit', 420);
      if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(e.id, applied.shieldBrokenNow ? 'shield_break' : 'fire');
      spawnFloatingText(e.id, `🌀-${applied.damage}`, 'fire');
      if (e.hp === 0) {
        fallenAoe.push(e);
      } else {
        if (typeof EnemyIntentSystem !== 'undefined') {
          EnemyIntentSystem.tryInterrupt(e, `${strat.name}・${skill.locName}`, strat);
        }
        postLogsAoe.push(applied);
      }
      updateUnitRowDom(e);
    });

    getLiving(state.allies).forEach((u) => {
      const prev = u.hp;
      const healAmt = Math.max(25, Math.round(u.maxHp * (skill.healPct || 0.12)));
      u.hp = Math.min(u.maxHp, u.hp + healAmt);
      totalHeal += (u.hp - prev);
      adjustMorale(u, skill.moraleGain || 10);
      triggerUnitAnimation(u.id, 'is-healed', 420);
      if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(u.id, 'heal');
      spawnFloatingText(u.id, `+${u.hp - prev || (skill.moraleGain || 10)}`, 'heal');
      updateUnitRowDom(u);
    });
    if (typeof BattleMvpAndTitles !== 'undefined') {
      if (totalHeal > 0) BattleMvpAndTitles.recordHeal(strat, totalHeal);
      BattleMvpAndTitles.recordHighlight('⚡', `${strat.name}・${skill.locName} (${totalDmg})`);
    }
    addLog(
      `🌀 【轉職覺醒技】${ally.name} 策應軍師發動 ${skill.locName}（T${skill.tier}）${brokenForm ? `：擊破【${brokenForm.name}】、` : '：'}敵全體總傷 ${totalDmg}、我軍回血 ${totalHeal}＋士氣 +${skill.moraleGain || 10}！`,
      'crit'
    );
    postLogsAoe.forEach((ap) => flushEnemyDamagePostLogs(ap));
    fallenAoe.forEach((fe) => {
      state.enemies.forEach((o) => { if (o.hp > 0) adjustMorale(o, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
      handleBossFallCollapse(fe);
    });
    ensureValidLockedTarget();
  }

  updateHeaderAndHints();
  await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs + 120));
  await completeAllyAction(ally, sessionId);
  return true;
}

// v59：📜 軍師錦囊（每戰 1 次、0 SP、不耗武將行動回合的主動逆轉計）
function executeStrategistStratagem() {
  if (state.isResolving || state.phase !== 'player' || state.stratagemUsed) return false;
  const strat = state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist();
  const langNow = MuseCopy.getLang();
  const locS = getLocStrategist(strat, langNow);
  const sg = getLocStratagem(strat, langNow);
  if (!sg) return false;

  closeDrawer(false);
  state.stratagemUsed = true;
  state.battleStratagemUsedCount = (state.battleStratagemUsedCount || 0) + 1;
  RetroSFX.formation();
  triggerCenterFx(`${sg.icon} ${sg.name}`, 'crit');

  const livingAllies = getLiving(state.allies);
  const livingEnemies = getLiving(state.enemies);

  if (sg.id === 'spark_order') {
    const existingSpark = (typeof InstinctSparkSystem !== 'undefined') ? InstinctSparkSystem.getActive() : null;
    const spGain = sg.spGain || 10;
    const mGain = sg.moraleGain || 10;
    state.sp = clamp((state.sp || 0) + spGain, 0, state.maxSp);
    let spawnedSpark = null;
    if (!existingSpark && typeof InstinctSparkSystem !== 'undefined') {
      const pickType = InstinctSparkSystem.pickTypeForBattle();
      spawnedSpark = InstinctSparkSystem.spawn(pickType, 'stratagem', { expiresRound: state.round });
    }
    let totalHeal = 0;
    livingAllies.forEach((u) => {
      adjustMorale(u, mGain);
      if (!spawnedSpark) {
        const healAmt = Math.max(24, Math.round(u.maxHp * (sg.fallbackHealPct || 0.14)));
        const prev = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + healAmt);
        const gained = u.hp - prev;
        totalHeal += gained;
        if (gained > 0) spawnFloatingText(u.id, `+${gained}`, 'heal');
      } else {
        spawnFloatingText(u.id, `🔥士+${mGain}`, 'crit');
      }
      updateUnitRowDom(u);
    });
    if (typeof BattleMvpAndTitles !== 'undefined') {
      if (totalHeal > 0) BattleMvpAndTitles.recordHeal(strat, totalHeal);
      BattleMvpAndTitles.recordHighlight('📜', `${strat.name} 施展錦囊【${strat.stratagem.name}】`);
    }
    addLog(
      spawnedSpark
        ? `📜【軍師錦囊・戰機點火令】${strat.name} 看破戰局，免費召喚本回合本能火種！全軍士氣 +${mGain}・SP +${spGain}（不耗行動）！`
        : `📜【軍師錦囊・戰機點火令】${strat.name} 把握火種良機！全軍回血 ${totalHeal}・士氣 +${mGain}・SP +${spGain}（不耗行動）！`,
      'crit'
    );
  } else if (sg.id === 'dance_focus') {
    state.stratagemBuff = {
      id: 'dance_focus',
      expiresRound: state.round,
      atkBonus: sg.atkBonus || 0.18,
      chargeBonus: sg.chargeBonus || 0.30,
      qteDurBonusMs: sg.qteDurBonusMs || 260,
      qtePerfectBonus: sg.qtePerfectBonus || 0.045,
      qteGoodBonus: sg.qteGoodBonus || 0.05
    };
    livingAllies.forEach((u) => {
      spawnFloatingText(u.id, '🌬凝神+18%', 'crit');
      updateUnitRowDom(u);
    });
    if (typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHighlight('📜', `${strat.name} 施展錦囊【${strat.stratagem.name}】`);
    }
    addLog(`📜【軍師錦囊・巫舞凝神訣】${strat.name} 定神點穴！本回合全軍無視八卦偏斜、QTE 一閃視窗+260ms、普攻 +18%＆突擊率 +30%（不耗行動）！`, 'crit');
  } else if (sg.id === 'swift_logistics') {
    state.stratagemBuff = {
      id: 'swift_logistics',
      expiresRound: state.round,
      freeFormSwitch: true
    };
    state.formationChangedThisRound = false;
    const bondGain = sg.bondGain || 25;
    if (typeof BondComboSystem !== 'undefined') BondComboSystem.addGauge(bondGain);
    let healedTotal = 0;
    livingAllies.forEach((u) => {
      const line = getUnitLinePos(u, state.allies);
      if (line === 'front') {
        const amt = Math.max(28, Math.round(u.maxHp * (sg.frontHealPct || 0.15)));
        const prev = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + amt);
        const gained = u.hp - prev;
        healedTotal += gained;
        if (gained > 0) spawnFloatingText(u.id, `+${gained}`, 'heal');
      }
      if ((u.morale || 0) < (sg.moraleFloor || 85)) {
        u.morale = sg.moraleFloor || 85;
      }
      updateUnitRowDom(u);
    });
    if (typeof BattleMvpAndTitles !== 'undefined') {
      if (healedTotal > 0) BattleMvpAndTitles.recordHeal(strat, healedTotal);
      BattleMvpAndTitles.recordHighlight('📜', `${strat.name} 施展錦囊【${strat.stratagem.name}】`);
    }
    addLog(`📜【軍師錦囊・連環變陣策】${strat.name} 調度兵站！本回合無限免費變陣、軍氣 +${bondGain}%、前排回血 ${healedTotal}、全軍士氣穩至 85+（不耗行動）！`, 'crit');
  } else if (sg.id === 'great_roar') {
    state.stratagemBuff = {
      id: 'great_roar',
      expiresRound: state.round,
      atkBonus: sg.atkBonus || 0.20
    };
    const brokenForm = getEnemyFormation();
    if (brokenForm) {
      state.enemyFormationId = null;
      state.enemyFormationHitsOnCounter = 0;
    }
    const shBreak = sg.shieldBreakAll || 2;
    const mDrop = sg.enemyMoraleDrop || 18;
    let shieldsShaved = 0;
    livingEnemies.forEach((e) => {
      adjustMorale(e, -mDrop);
      if (e.bossShieldActive && e.bossShieldHitsLeft > 0) {
        e.bossShieldHitsLeft = Math.max(0, e.bossShieldHitsLeft - shBreak);
        shieldsShaved += 1;
        if (e.bossShieldHitsLeft <= 0) {
          e.bossShieldActive = false;
          e.bossShieldBrokenRound = state.round;
          spawnFloatingText(e.id, '🛡霸體碎裂!', 'crit');
        } else {
          spawnFloatingText(e.id, `🛡-${shBreak}`, 'crit');
        }
      } else {
        spawnFloatingText(e.id, `士氣-${mDrop}`, 'morale-down');
      }
      triggerUnitAnimation(e.id, 'is-debuffed', 400);
      updateUnitRowDom(e);
    });
    if (typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHighlight('📜', `${strat.name} 施展錦囊【${strat.stratagem.name}】`);
    }
    addLog(
      `📜【軍師錦囊・怪鳥大軍令】${strat.name} 威震全場${brokenForm ? `，一聲震碎敵軍【${brokenForm.name}】` : ''}！全敵士氣 -${mDrop}${shieldsShaved > 0 ? `・護盾 -${shBreak} 層` : ''}，本回合我軍武力攻擊 +20%（不耗行動）！`,
      'crit'
    );
  }

  renderAll();
  return true;
}

function applyFormation(formationId) {
  if (state.isResolving || state.phase !== 'player') return;
  if (formationId === state.formationId) { closeDrawer(); return; }
  const nextForm = getFormation(formationId);
  const rushMod = getActiveRushModifiers();
  const hasSwiftStratagem = Boolean(state.stratagemBuff && state.stratagemBuff.id === 'swift_logistics' && state.stratagemBuff.expiresRound === state.round);
  const deepT = getDeepText();
  const locForm = (deepT.formations && deepT.formations[nextForm.id]) || null;
  state.formationId = nextForm.id;
  state.formationChangedThisRound = !(rushMod.freeFormSwitch || hasSwiftStratagem);

  RetroSFX.formation();
  triggerCenterFx(locForm ? locForm.name : nextForm.name, 'form');
  addLog(`變換陣型為【${locForm ? locForm.name : nextForm.name}】（${locForm ? locForm.short : nextForm.shortEffect}）！`, 'sys');
  closeDrawer(false);
  renderAll();
}

async function useItem(itemId, targetId = null) {
  if (state.isResolving || state.phase !== 'player') return;
  const item = GAME_CONFIG.items.find((i) => i.id === itemId);
  const actor = getActiveAlly();
  if (!item || !actor || (state.items[itemId] || 0) <= 0) return;

  const dailyMod = getActiveDailyModifier();
  if (item.id === 'rations' && dailyMod && dailyMod.banRations) {
    RetroSFX.debuff();
    addLog('⏳ 今日試煉詞條【絕糧背水】生效中：本戰禁用軍糧！', 'sys');
    return;
  }
  if (item.id === 'rations' && typeof TacticalEventSystem !== 'undefined' && TacticalEventSystem.isRationsBanned()) {
    RetroSFX.debuff();
    addLog('🩸 朱海戰役事件【斷糧背水】生效中：本戰全場禁用軍糧（請靠激勵／固守／覺醒破局）！', 'sys');
    return;
  }
  if (item.id === 'rations' && state.rationsBlockedRound === state.round) {
    RetroSFX.debuff();
    addLog('⚠ 突發軍情【糧道受阻】：本回合暫時無法補給軍糧（下回合恢復）！', 'sys');
    return;
  }

  const strat = state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist();
  const diff = getDifficultyCfg();
  const itemType = item.type || 'heal_ally';

  if (itemType === 'heal_ally') {
    const target = state.allies.find((a) => a.id === targetId && a.hp > 0);
    if (!target) return;
    const sessionId = state.sessionId;
    state.isResolving = true;
    closeDrawer(false);
    state.items[itemId] -= 1;

    const before = target.hp;
    const stratHealMult = strat.healBonusMult || 1;
    const diffHealMult = state.battleContext === 'daily' ? 1.0 : diff.allyHealMult;
    const healAmt = Math.round(item.healAmount * diffHealMult * stratHealMult);
    target.hp = Math.min(target.maxHp, target.hp + healAmt);
    const healed = target.hp - before;
    adjustMorale(target, item.moraleBonus || 0);
    if (healed > 0 && typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHeal(actor, healed);
    }

    RetroSFX.heal();
    triggerUnitAnimation(target.id, 'is-healed', 420);
    if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(target.id, 'heal');
    spawnFloatingText(target.id, `+${healed}`, 'heal');
    triggerCenterFx(item.name, 'heal');
    addLog(`${actor.name} 使用【${item.name}】，${target.name} 回復 ${healed} 兵力並提升士氣 +${item.moraleBonus}！`, 'heal');

    updateUnitRowDom(target);
    updateHeaderAndHints();
    updateCommandButtons();
    await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
    await completeAllyAction(actor, sessionId);
    return;
  }

  if (itemType === 'restore_sp') {
    const sessionId = state.sessionId;
    state.isResolving = true;
    closeDrawer(false);
    state.items[itemId] -= 1;

    const prevSp = state.sp;
    const gainRaw = Number(item.spAmount) || 30;
    state.sp = Math.min(state.maxSp, state.sp + gainRaw);
    const actualSp = state.sp - prevSp;
    const moraleAdd = Number(item.moraleBonus) || 4;
    adjustMorale(actor, moraleAdd);

    RetroSFX.heal();
    triggerUnitAnimation(actor.id, 'is-healed', 380);
    if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(actor.id, 'heal');
    spawnFloatingText(actor.id, `SP +${actualSp}`, 'morale-up');
    triggerCenterFx(item.name, 'tactic');
    addLog(`💊 ${actor.name} 服用【${item.name}】，軍師 ${strat.name} 策略值回復 +${actualSp} SP（目前 ${state.sp}/${state.maxSp}），士氣 +${moraleAdd}！`, 'heal');

    updateUnitRowDom(actor);
    updateHeaderAndHints();
    updateCommandButtons();
    await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
    await completeAllyAction(actor, sessionId);
    return;
  }

  if (itemType === 'revive_ally') {
    const target = state.allies.find((a) => a.id === targetId && a.hp <= 0);
    if (!target) return;
    const sessionId = state.sessionId;
    state.isResolving = true;
    closeDrawer(false);
    state.items[itemId] -= 1;

    const reviveHp = Math.max(1, Math.round(target.maxHp * (item.revivePct || 0.5)));
    target.hp = reviveHp;
    target.morale = clamp(item.moraleSet || 68, 30, 100);
    target.isGuarding = false;
    if (typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordHeal(actor, reviveHp);
    }

    RetroSFX.levelUp();
    renderUnitsStateOnly();
    triggerUnitAnimation(target.id, 'is-healed', 520);
    if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.burst(target.id, 'heal');
    spawnFloatingText(target.id, `✨+${reviveHp}`, 'heal');
    triggerCenterFx(item.name, 'heal');
    addLog(`✨ ${actor.name} 使用【${item.name}】，喚醒 ${target.name} 重返戰線（兵力 ${target.hp}/${target.maxHp}・士氣 ${target.morale}）！`, 'crit');

    updateUnitRowDom(target);
    updateHeaderAndHints();
    updateCommandButtons();
    await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
    await completeAllyAction(actor, sessionId);
    return;
  }

  if (itemType === 'damage_enemy') {
    const target = (targetId ? state.enemies.find((e) => e.id === targetId && e.hp > 0) : null) || ensureValidLockedTarget();
    if (!target) return;
    const sessionId = state.sessionId;
    state.isResolving = true;
    closeDrawer(false);
    state.items[itemId] -= 1;

    const activeWeather = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : { id: 'clear', fireMult: 1 };
    const weatherMult = activeWeather.id === 'gale' ? 1.18 : (activeWeather.id === 'rain' ? 0.85 : 1);
    const flammableOilMult = (target.isFlammableTarget && state.tacticalEvent && state.tacticalEvent.flammableMult > 1)
      ? state.tacticalEvent.flammableMult
      : 1;
    const raw = (Number(item.flatDamage) || 155) * weatherMult * flammableOilMult * randRange(0.95, 1.06);
    const ticks = Number(item.breakTicks) || 2;
    const applied = applyDamageToEnemy(target, raw, { breakTicks: ticks, isFire: true });
    const dmg = applied.damage;
    const mDiff = adjustMorale(target, item.moraleDelta || -8);
    if (typeof BattleMvpAndTitles !== 'undefined') {
      BattleMvpAndTitles.recordDamage(actor, dmg, { shieldBroken: applied.shieldBrokenNow, killed: target.hp === 0 });
    }

    RetroSFX.fire();
    triggerScreenShake();
    triggerHaptic([24, 24, 34]);
    triggerUnitAnimation(target.id, 'is-crit-hit', 420);
    if (typeof BattleVfxEngine !== 'undefined') {
      BattleVfxEngine.burst(target.id, applied.shieldBrokenNow ? 'shield_break' : 'fire');
    }
    const rowSp = enemyRowSprites.get(target.id);
    if (rowSp && !rowSp.destroyed) rowSp.setAnimState('hit');
    spawnFloatingText(target.id, applied.shielded ? `🛢-${dmg}` : `🔥-${dmg}`, 'fire');
    triggerCenterFx(item.name, 'fire');
    const oilNotes = [];
    if (flammableOilMult > 1) oilNotes.push(`🔥易燃井闌×${flammableOilMult}`);
    if (applied.shieldBrokenNow) {
      oilNotes.push(`破盾一擊・護盾-${Math.round((applied.mitigation || 0.6) * 100)}%→碎裂`);
    } else if (applied.shielded) {
      oilNotes.push(`護盾-${Math.round((applied.mitigation || 0.6) * 100)}%・破盾+${ticks}`);
    } else if (target.isBossUnit && target.bossShieldBrokenRound > 0 && !applied.phase2Triggered) {
      oilNotes.push('破防全額');
    }
    if (mDiff < 0) oilNotes.push(`士氣${mDiff}`);
    addLog(`🛢 ${actor.name} 投擲【${item.name}】轟擊 ${target.name}，造成 ${dmg} 傷害${oilNotes.length ? `（${oilNotes.join('・')}）` : ''}！`, 'fire');

    if (target.hp === 0) {
      state.enemies.forEach((e) => { if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall); });
      addLog(`${target.name} 在火勢中全滅！`, 'crit');
      handleBossFallCollapse(target);
      ensureValidLockedTarget();
    } else if (typeof EnemyIntentSystem !== 'undefined') {
      EnemyIntentSystem.tryInterrupt(target, `${actor.name}・破城火油`, actor);
    }
    updateUnitRowDom(target);
    if (target.hp > 0) flushEnemyDamagePostLogs(applied);
    updateHeaderAndHints();
    updateCommandButtons();
    await sleep(getBattleDelay(GAME_CONFIG.stage.actionDelayMs));
    await completeAllyAction(actor, sessionId);
  }
}

async function useItemOnAlly(itemId, allyId) {
  return useItem(itemId, allyId);
}

async function runEnemyPhase(sessionId) {
  if (sessionId !== state.sessionId) return;
  state.phase = 'enemy';
  state.isResolving = true;
  updateHeaderAndHints();
  updateCommandButtons();
  renderUnitsStateOnly();

  const livingEnemies = getLiving(state.enemies);
  if (livingEnemies.length === 0) { checkBattleOutcome(); return; }

  // P1 + v44：單回合敵方對同一我方目標集火上限（試煉獨立於童子兵：標準 2 次／修羅 3 次；主線童子兵 1 次、伍長／千人將 2 次）
  const maxFocusPerAlly = state.battleContext === 'daily'
    ? (state.dailyTrialTier === 'shura' ? 3 : 2)
    : (v2Prefs.difficulty === 'kid' ? 1 : 2);
  const focusHitsThisRound = new Map();
  const plannedFocusHits = new Map();
  let overflowGuards = 0;

  const enemyPhaseFaction = state.battleContext === 'traveler_spar'
    ? '神祕旅將'
    : state.battleContext === 'quick_skirmish'
      ? '魏軍'
      : state.battleContext === 'squad_vs'
        ? '好友軍團'
        : state.battleContext === 'boss_rush'
          ? '連戰名將軍'
          : state.battleContext === 'daily'
            ? '試煉敵軍'
            : (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node' || (state.battleContext === 'random' && CampaignEngine.isNodeChapter()))
              ? CampaignEngine.getEnemyFactionLabel(undefined, 'zh')
              : '魏軍';
  addLog(`— R.${state.round} ${enemyPhaseFaction}反擊開始 —`, 'enemy');
  await sleep(getBattleDelay(240));

  let parryPromptedThisRound = false;
  for (let eIdx = 0; eIdx < livingEnemies.length; eIdx += 1) {
    const enemy = livingEnemies[eIdx];
    if (sessionId !== state.sessionId) return;
    const livingAllies = getLiving(state.allies);
    if (livingAllies.length === 0) break;

    // 提案 J：依本回合敵軍預告意圖真實執行（昏迷斷招／結陣回防／蓄力重斬／鎖定打擊）
    const intent = (typeof EnemyIntentSystem !== 'undefined') ? EnemyIntentSystem.getIntent(enemy.id) : null;
    if (intent && intent.type === 'stunned') {
      triggerUnitAnimation(enemy.id, 'is-debuffed', 340);
      spawnFloatingText(enemy.id, '💫 昏迷', 'morale-down');
      addLog(`💫 ${enemy.name} 蓄力已遭我軍打斷，本回合昏迷無法行動！`, 'sys');
      updateUnitRowDom(enemy);
      await sleep(getBattleDelay(Math.round(GAME_CONFIG.stage.enemyActionDelayMs * 0.7)));
      continue;
    }
    if (intent && intent.type === 'fortify') {
      enemy.isGuarding = true;
      adjustMorale(enemy, 8);
      triggerUnitAnimation(enemy.id, 'is-healed', 320);
      spawnFloatingText(enemy.id, '🛡 結陣', 'morale-up');
      RetroSFX.formation();
      if (v2Prefs.difficulty === 'hard' && (enemy.isBossUnit || enemy.isGeneral)) {
        getLiving(state.enemies).forEach((e) => {
          if (e.id !== enemy.id) {
            adjustMorale(e, 5);
            updateUnitRowDom(e);
          }
        });
        addLog(`🛡 ${enemy.name} 依預告發動【結陣回防】並鼓舞友軍（減傷 20%・自身士氣 +8・友軍士氣 +5）！`, 'enemy');
      } else {
        addLog(`🛡 ${enemy.name} 依預告發動【結陣回防】（本回合減傷 20%・士氣 +8）！`, 'enemy');
      }
      updateUnitRowDom(enemy);
      await sleep(getBattleDelay(GAME_CONFIG.stage.enemyActionDelayMs));
      continue;
    }

    let target = null;
    let guardIntercepted = false;
    let retargetReason = '';
    let usedPlannedTarget = false;
    const planned = (intent && intent.targetId) ? livingAllies.find((a) => a.id === intent.targetId) : null;
    // v62 P2-4：原預告目標以 plannedFocusHits 獨立計次，不被前位敵軍的「固守吸火／淵援護」擠出原預告而無故改襲他人
    const plannedEligible = Boolean(planned && (plannedFocusHits.get(planned.id) || 0) < maxFocusPerAlly);
    const guardingEligible = livingAllies.filter((a) => a.isGuarding && (focusHitsThisRound.get(a.id) || 0) < maxFocusPerAlly);
    if (guardingEligible.length > 0 && (!planned || !planned.isGuarding) && Math.random() < 0.78) {
      const minG = Math.min(...guardingEligible.map((a) => focusHitsThisRound.get(a.id) || 0));
      const leastG = guardingEligible.filter((a) => (focusHitsThisRound.get(a.id) || 0) === minG);
      target = leastG[Math.floor(Math.random() * leastG.length)] || guardingEligible[0];
      guardIntercepted = true;
      if (planned && target && target.id !== planned.id) {
        retargetReason = `🛡固守吸火(原襲${planned.name})`;
      }
    } else if (plannedEligible) {
      target = planned;
      usedPlannedTarget = true;
    }
    if (!target) {
      target = pickEnemyTarget(enemy, livingAllies, focusHitsThisRound, maxFocusPerAlly);
      if (target && intent && intent.targetId && target.id !== intent.targetId) {
        if (!planned) {
          retargetReason = `原目標${intent.targetName || ''}已倒改襲`;
        } else {
          retargetReason = `集火上限轉襲`;
        }
      }
    }

    if (target) {
      // v53 路線 A：淵【副長死守】每回合 1 次自動援護信或低血（<45%）友軍（自身血 >25% 且未超集火上限）
      let enTraitIntercept = false;
      let enRescuedName = '';
      if (!guardIntercepted && target.id !== 'en') {
        const enTrait = getHeroTraitDef('en');
        const enUnit = livingAllies.find((a) => a.id === 'en');
        const enMinHp = (enTrait && enTrait.minSelfHpRatio) || 0.25;
        const rescueRatio = (enTrait && enTrait.allyRescueHpRatio) || 0.45;
        const needRescue = target.id === 'shin' || (target.hp / Math.max(1, target.maxHp) < rescueRatio);
        if (
          enUnit &&
          enUnit.hp > enUnit.maxHp * enMinHp &&
          enUnit.enInterceptUsedRound !== state.round &&
          (focusHitsThisRound.get('en') || 0) < maxFocusPerAlly &&
          needRescue
        ) {
          enUnit.enInterceptUsedRound = state.round;
          enTraitIntercept = true;
          enRescuedName = target.name;
          target = enUnit;
        }
      }
      focusHitsThisRound.set(target.id, (focusHitsThisRound.get(target.id) || 0) + 1);
      if (usedPlannedTarget && !guardIntercepted && !enTraitIntercept) {
        plannedFocusHits.set(target.id, (plannedFocusHits.get(target.id) || 0) + 1);
      }
      const isHeavyNow = Boolean(intent && intent.type === 'heavy_charge');
      let parryGrade = 'skip';
      const shouldOfferParry = Boolean(
        !parryPromptedThisRound &&
        !v2Prefs.autoBattle &&
        v2Prefs.activeTiming &&
        typeof ActiveTimingQTE !== 'undefined' &&
        (isHeavyNow || enemy.isBossUnit || enemy.isGeneral || eIdx === 0)
      );
      if (shouldOfferParry) {
        parryPromptedThisRound = true;
        const pRes = await ActiveTimingQTE.prompt({ kind: 'parry', actorName: enemy.name, targetName: target.name });
        if (sessionId !== state.sessionId) return;
        parryGrade = (pRes && pRes.grade) || 'skip';
      }
      if (isHeavyNow) {
        const heavyMult = state.battleContext === 'daily'
          ? (state.dailyTrialTier === 'shura' ? 2.15 : 1.70)
          : (v2Prefs.difficulty === 'hard' ? 1.80 : 1.65);
        await executeNormalAttack(enemy, target, { damageMult: heavyMult, isHeavyCharge: true, parryGrade, guardIntercepted, retargetReason, enTraitIntercept, enRescuedName });
      } else {
        await executeNormalAttack(enemy, target, { parryGrade, guardIntercepted, retargetReason, enTraitIntercept, enRescuedName });
      }
      if (checkBattleOutcome()) return;
    } else {
      overflowGuards += 1;
      enemy.isGuarding = true;
      adjustMorale(enemy, 5);
      triggerUnitAnimation(enemy.id, 'is-healed', 320);
      spawnFloatingText(enemy.id, '守備整陣', 'morale-up');
      RetroSFX.formation();
      addLog(`${enemy.name} 見陣前已滿，改採【守備整陣】（防禦姿態、士氣 +5）！`, 'enemy');
      updateUnitRowDom(enemy);
    }
    await sleep(getBattleDelay(GAME_CONFIG.stage.enemyActionDelayMs));
  }

  state.lastRoundEnemyFocusCap = maxFocusPerAlly;
  state.lastRoundEnemyFocusCounts = Object.fromEntries(focusHitsThisRound);
  state.lastRoundEnemyOverflowGuards = overflowGuards;

  if (sessionId !== state.sessionId) return;
  endOfRoundCleanup();
}

function pickEnemyTarget(enemy, livingAllies, focusCounts = null, maxFocus = 2) {
  const eligible = focusCounts
    ? livingAllies.filter((a) => (focusCounts.get(a.id) || 0) < maxFocus)
    : livingAllies;
  if (eligible.length === 0) return null;

  // 我方有人開啟【固守】時優先吸收 78% 敵方火力（同時遵守單回合計次上限）
  const guarding = eligible.filter((a) => a.isGuarding);
  if (guarding.length > 0 && Math.random() < 0.78) {
    if (focusCounts) {
      const minG = Math.min(...guarding.map((a) => focusCounts.get(a.id) || 0));
      const leastG = guarding.filter((a) => (focusCounts.get(a.id) || 0) === minG);
      return leastG[Math.floor(Math.random() * leastG.length)];
    }
    return guarding[Math.floor(Math.random() * guarding.length)];
  }

  const isRangedEnemy = enemy.icon === 'archer' || enemy.icon === 'bow';
  if (isRangedEnemy && Math.random() < 0.45) {
    return [...eligible].sort((a, b) => a.hp - b.hp)[0];
  }

  // 提案 C：近戰敵軍優先撞擊【前排】我軍（85% 攔截掩護後排）
  const frontEligible = eligible.filter((a) => getUnitLinePos(a, state.allies) === 'front');
  const pool = (!isRangedEnemy && frontEligible.length > 0 && Math.random() < 0.85) ? frontEligible : eligible;

  if (focusCounts) {
    const minHits = Math.min(...pool.map((a) => focusCounts.get(a.id) || 0));
    const leastFocused = pool.filter((a) => (focusCounts.get(a.id) || 0) === minHits);
    return leastFocused[Math.floor(Math.random() * leastFocused.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function endOfRoundCleanup() {
  const strat = state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist();
  const prevSp = state.sp;
  const isFixedRuleBattle = state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs';
  const promoSpRegen = isFixedRuleBattle ? 0 : (getPromotionBonus().spRegen || 0);
  const endgameAura = isFixedRuleBattle ? null : getEndgameHiShinAura();
  const endgameSpRegen = (endgameAura && endgameAura.spRegen) ? endgameAura.spRegen : 0;
  const dailyMod = getActiveDailyModifier();
  const dailySpRegen = (dailyMod && dailyMod.extraSpRegen) ? dailyMod.extraSpRegen : 0;
  const rushMod = getActiveRushModifiers();
  const rushSpRegen = rushMod.spRegen || 0;
  const terrainAura = getActiveTerrainAura();
  const terrainSpRegen = (terrainAura && terrainAura.spRegen) ? terrainAura.spRegen : 0;
  const activeSealEnd = state.battleContext === 'daily' ? null : getActiveWarSeal();
  const sealSpRegen = (activeSealEnd && activeSealEnd.id === 'tactician' && activeSealEnd.stats.spRegenBonus) ? activeSealEnd.stats.spRegenBonus : 0;
  const hardSpRegen = (!isFixedRuleBattle && v2Prefs.difficulty === 'hard') ? 2 : 0;
  state.sp = Math.min(state.maxSp, state.sp + strat.spRegenPerRound + promoSpRegen + endgameSpRegen + dailySpRegen + rushSpRegen + terrainSpRegen + sealSpRegen + hardSpRegen);
  const spGain = state.sp - prevSp;

  // v53 路線 C：暗寶戰術主槽【鐵壁續航槽】回合末全員回血
  const masterBuildEnd = getMasterRelicBuild();
  if (masterBuildEnd && masterBuildEnd.roundHealPct > 0) {
    let anyHealed = false;
    getLiving(state.allies).forEach((u) => {
      if (u.hp < u.maxHp) {
        const gain = Math.max(8, Math.round(u.maxHp * masterBuildEnd.roundHealPct));
        const before = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + gain);
        if (u.hp > before) {
          anyHealed = true;
          spawnFloatingText(u.id, `💠+${u.hp - before}`, 'heal');
          updateUnitRowDom(u);
        }
      }
    });
    if (anyHealed) {
      addLog(`💠 暗寶主槽【鐵壁續航】發動：我軍傷員回合末回復 ${Math.round(masterBuildEnd.roundHealPct * 100)}% 兵力！`, 'heal');
    }
  }

  // 提案 G：不屈飛信神裝共鳴（回合末回血與加士氣）
  if (state.battleContext === 'boss_rush' && (rushMod.roundHealPct > 0 || rushMod.roundMorale > 0)) {
    getLiving(state.allies).forEach((u) => {
      if (rushMod.roundHealPct > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * rushMod.roundHealPct));
      if (rushMod.roundMorale > 0) adjustMorale(u, rushMod.roundMorale);
      updateUnitRowDom(u);
    });
    addLog(`🚩 神裝共鳴【不屈飛信】發動：我軍全體回復 ${Math.round(rushMod.roundHealPct * 100)}% 兵力、士氣 +${rushMod.roundMorale}！`, 'heal');
  }

  state.enemies.forEach((e) => { if (e) e.isGuarding = false; });
  state.allies.forEach((a) => { if (a) a.isGuarding = false; });
  state.roundHitsByEnemy = {};
  if (state.allOutCooldown > 0) state.allOutCooldown -= 1;
  if (state.awakenCooldown > 0) state.awakenCooldown -= 1;

  const curEnemyForm = getEnemyFormation();
  if (curEnemyForm && curEnemyForm.moraleRegen > 0) {
    getLiving(state.enemies).forEach((e) => {
      adjustMorale(e, curEnemyForm.moraleRegen);
      updateUnitRowDom(e);
    });
    addLog(`☯ 敵軍【${curEnemyForm.name}】運轉不息，敵方全體士氣 +${curEnemyForm.moraleRegen}！`, 'enemy');
  }

  if (state.tacticalEvent && state.tacticalEvent.turnLimit > 0 && state.round >= state.tacticalEvent.turnLimit && getLiving(state.enemies).length > 0) {
    TacticalEventSystem.triggerTimeoutDefeat();
    return;
  }

  state.round += 1;
  if (state.rationsBlockedRound && state.rationsBlockedRound < state.round) {
    state.rationsBlockedRound = 0;
  }
  state.actedAllyIds = [];
  state.formationChangedThisRound = false;
  state.phase = 'player';
  state.isResolving = false;
  advanceActiveAllyCursor();
  ensureValidLockedTarget();
  if (typeof EnemyIntentSystem !== 'undefined') EnemyIntentSystem.planForRound();

  // Ch.4–Ch.8 守將若仍在陣且原陣已被破，標準於第 3 回合、千人將於第 2 回合起可重整布陣一次
  const redeployMinRound = v2Prefs.difficulty === 'hard' ? 2 : 3;
  if (
    !state.tacticalEvent &&
    state.round >= redeployMinRound &&
    !state.enemyFormationId &&
    !state.enemyFormationRedeployed &&
    (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node')
  ) {
    const livingBoss = state.enemies.find((e) => e.hp > 0 && (e.isBossUnit || resolveBossVisual(e)));
    const activeCh = CampaignEngine.getActiveChapter();
    const reFormId = livingBoss && activeCh
      ? CampaignEngine.getNodeEnemyFormation(activeCh.id, state.activeNodeId, state.dualWaveIndex)
      : null;
    if (reFormId && ENEMY_FORMATIONS[reFormId]) {
      state.enemyFormationId = reFormId;
      state.enemyFormationHitsOnCounter = 0;
      state.enemyFormationRedeployed = true;
      const reForm = ENEMY_FORMATIONS[reFormId];
      RetroSFX.formation();
      triggerCenterFx(`敵重布${reForm.name}`, 'form');
      addLog(`🚩 守將【${livingBoss.name}】號令全軍重整【${reForm.name}】！${reForm.counterHint}`, 'enemy');
    }
  }

  addLog(`第 ${state.round} 回合開始！${strat.name} 回復 ${spGain} SP（目前 ${state.sp}/${state.maxSp}）。`, 'sys');
  if (state.tacticalEvent && state.tacticalEvent.awakeningPerRound > 0) {
    const awkPct = Math.round(TacticalEventSystem.getAwakeningBonus() * 100);
    if (state.tacticalEvent.moraleFloor > 0) {
      getLiving(state.allies).forEach((u) => {
        if (u.morale < state.tacticalEvent.moraleFloor) {
          u.morale = state.tacticalEvent.moraleFloor;
          updateUnitRowDom(u);
        }
      });
    }
    if (awkPct > 0) {
      addLog(`🩸【飛信背水覺醒】第 ${state.round} 回合：全軍普攻累積 +${awkPct}%（士氣鎖定 ≥${state.tacticalEvent.moraleFloor || 75}）！`, 'crit');
    }
  }
  if (typeof InstinctSparkSystem !== 'undefined') {
    InstinctSparkSystem.onRoundStart(state.round);
  }
  if (typeof TacticalEventSystem !== 'undefined') {
    TacticalEventSystem.syncUi();
  }
  if (typeof WeatherAndEvents !== 'undefined') {
    WeatherAndEvents.maybeShiftWeatherOnNewRound();
    WeatherAndEvents.maybeTriggerBattleEvent();
  }
  BattleTutorial.onRoundCompleted();
  saveProgress(true);
  renderAll();
  if (v2Prefs.autoBattle) scheduleAutoTurn();
}

/* =======================================================================
   九、底部抽屜面板（戰術／陣型／道具／撤退確認）
   ======================================================================= */
function openDrawer(kind) {
  if (state.isResolving && kind !== 'restart') return;
  RetroSFX.click();
  destroyStrategistDrawerSprite();
  state.openDrawer = kind;
  DOM.drawerBody.innerHTML = '';
  const deepT = getDeepText();
  const langNow = MuseCopy.getLang();

  if (kind === 'tactics') {
    const strat = state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist();
    const locS = getLocStrategist(strat, langNow);
    const locked = ensureValidLockedTarget();
    const locLocked = locked ? (langNow === 'zh' ? locked.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(locked.name, langNow) : locked.name)) : '—';
    const activeEF = getEnemyFormation();
    const activeW = (typeof WeatherAndEvents !== 'undefined') ? WeatherAndEvents.getWeather() : { id: 'clear' };
    DOM.drawerTitle.textContent = `${deepT.tacticsTitle} (${locS.name} · INT ${strat.int})`;
    DOM.drawerSub.textContent = `SP ${state.sp}/${state.maxSp} ｜ ${locLocked}${activeEF ? ` · ${langNow === 'zh' ? activeEF.shortTag : replaceV34Entities(activeEF.shortTag, langNow)}` : ''}`;

    const stratCard = document.createElement('div');
    stratCard.className = 'drawer-strategist-card';
    const efQuote = activeEF
      ? (langNow === 'en'
          ? `"Enemy holds [${replaceV34Entities(activeEF.name, 'en')}]! Counter with Dispel or White Horse!"`
          : `「敵軍正布【${activeEF.name}】！${activeEF.counterHint}」`)
      : locS.quote;
    stratCard.innerHTML = `
      <div class="drawer-strategist-portrait" id="drawer-karyoten-portrait" aria-hidden="true"></div>
      <div class="drawer-strategist-info">
        <span class="drawer-strategist-name">${strat.icon || '🪶'} ${locS.name} · ${locS.role}</span>
        <span class="drawer-strategist-quote">${efQuote}</span>
      </div>
    `;
    DOM.drawerBody.appendChild(stratCard);
    const portraitEl = stratCard.querySelector('#drawer-karyoten-portrait');
    if (portraitEl) {
      strategistSprites.drawer = new ShinVoxelSprite(portraitEl, {
        characterId: strat.id,
        size: 56,
        autoSize: true,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 2.5,
        maxBackingPx: 180
      });
    }

    // v59：📜 軍師錦囊（每戰 1 次、0 SP、不耗武將回合）
    const activeSg = (typeof getLocStratagem === 'function') ? getLocStratagem(strat, langNow) : null;
    if (activeSg) {
      const sgBtn = document.createElement('button');
      sgBtn.type = 'button';
      sgBtn.id = 'btn-drawer-stratagem';
      sgBtn.className = `drawer-option is-stratagem ${state.stratagemUsed ? 'is-used' : ''}`;
      sgBtn.disabled = Boolean(state.stratagemUsed);
      const sgBadge = state.stratagemUsed
        ? (langNow === 'en' ? '✓ Used' : langNow === 'ja' ? '✓ 使用済' : langNow === 'ko' ? '✓ 사용 완료' : '✓ 已施展')
        : (langNow === 'en' ? 'FREE · 1×' : langNow === 'ja' ? '無料・1戦1回' : langNow === 'ko' ? '무료 · 1회' : '免費・1戰1次');
      const sgPrefix = langNow === 'en' ? 'Stratagem' : langNow === 'ja' ? '軍師錦嚢' : langNow === 'ko' ? '군사 금낭' : '軍師錦囊';
      sgBtn.innerHTML = `
        <div class="opt-left">
          <span class="opt-name">${activeSg.icon} 📜 ${sgPrefix}・${activeSg.name}</span>
          <span class="opt-desc">${activeSg.shortDesc}</span>
        </div>
        <span class="opt-cost">${sgBadge}</span>
      `;
      sgBtn.addEventListener('click', () => executeStrategistStratagem());
      DOM.drawerBody.appendChild(sgBtn);
    }

    GAME_CONFIG.tactics.forEach((t, idx) => {
      const effSp = getEffectiveTacticSpCost(t);
      const locTac = (deepT.tactics && deepT.tactics[t.id]) || null;
      const tacName = locTac ? locTac.name : t.name;
      const tacDesc = locTac ? locTac.desc : t.desc;
      const isRec = Boolean(
        (t.id === 'dispel' && activeEF) ||
        (t.id === 'fire_attack' && ((activeEF && activeEF.id === 'yulin_e') || activeW.id === 'gale')) ||
        (t.id === 'water_flood' && activeW.id === 'rain')
      );
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `drawer-option ${isRec ? 'is-recommended' : ''}`;
      btn.disabled = state.sp < effSp;
      btn.innerHTML = `
        <div class="opt-left">
          <span class="opt-name">${tacName}<span class="kbd-hint">${idx + 1}</span>${isRec ? ' ★' : ''}</span>
          <span class="opt-desc">${tacDesc}</span>
        </div>
        <span class="opt-cost">${effSp < t.spCost ? `${effSp} SP (-${t.spCost - effSp})` : `${effSp} SP`}</span>
      `;
      btn.addEventListener('click', () => executeTactic(t.id));
      DOM.drawerBody.appendChild(btn);
    });

    // 提案 O+：轉職主動覺醒絕技卡（Lv.5 轉職即啟用；未達 Lv.5 顯示解鎖引導）
    const awakenSkill = getActiveAwakeningSkill(langNow);
    const awBtn = document.createElement('button');
    awBtn.type = 'button';
    awBtn.id = 'btn-drawer-awaken';
    if (awakenSkill) {
      const onCd = state.awakenCooldown > 0;
      const notEnoughSp = state.sp < awakenSkill.effSp;
      awBtn.className = 'drawer-option is-awaken';
      awBtn.disabled = onCd || notEnoughSp;
      const cdTxt = langNow === 'en' ? `CD ${state.awakenCooldown}T`
        : langNow === 'ja' ? `CD ${state.awakenCooldown}T`
          : langNow === 'ko' ? `쿨 ${state.awakenCooldown}턴`
            : `冷卻 ${state.awakenCooldown}回合`;
      const costTag = onCd ? cdTxt : `${awakenSkill.effSp} SP`;
      awBtn.innerHTML = `
        <div class="opt-left">
          <span class="opt-name">${awakenSkill.locName} <span class="hud-tag">T${awakenSkill.tier}</span></span>
          <span class="opt-desc">${awakenSkill.locDesc}</span>
        </div>
        <span class="opt-cost">${costTag}</span>
      `;
      awBtn.addEventListener('click', () => executeAwakeningSkill());
    } else {
      awBtn.className = 'drawer-option is-awaken is-locked';
      awBtn.disabled = true;
      const lockTitle = langNow === 'en' ? '🔒 Awakening Mastery (Lv.5 Promotion)'
        : langNow === 'ja' ? '🔒 覚醒奥義（Lv.5 転職で解放）'
          : langNow === 'ko' ? '🔒 각성 오의 (Lv.5 전직 해금)'
            : '🔒 轉職主動覺醒技（Lv.5 軍營編隊選路線解鎖）';
      const lockDesc = langNow === 'en' ? 'Vanguard: Vanguard Breaker (-2 Shield & Stun) · Tactician: Chain Stratagem (AoE + Strip + Heal)'
        : langNow === 'ja' ? '猛将：一騎破陣（盾2破壊＆中断）／ 軍略：連環妙計（全体計略＋敵陣破壊＋回復）'
          : langNow === 'ko' ? '맹장: 일기파진(방패-2·차단) · 군략: 연환묘계(전체 피해·적진 파괴·회복)'
            : '飛將系「⚡一騎破陣」破盾斷招 ／ 奇策系「🌀連環妙計」破敵陣＋全體計策＋回血';
      awBtn.innerHTML = `
        <div class="opt-left">
          <span class="opt-name">${lockTitle}</span>
          <span class="opt-desc">${lockDesc}</span>
        </div>
        <span class="opt-cost">Lv.5</span>
      `;
    }
    DOM.drawerBody.appendChild(awBtn);
  } else if (kind === 'formation') {
    const curForm = getFormation();
    const curLoc = (deepT.formations && deepT.formations[curForm.id]) || null;
    const activeEF = getEnemyFormation();
    const locEfShort = activeEF
      ? (langNow === 'zh' ? activeEF.shortTag : (typeof localizeGameLine === 'function' ? localizeGameLine(activeEF.shortTag, langNow) : activeEF.shortTag))
      : '';
    const hasSwiftStrat = Boolean(state.stratagemBuff && state.stratagemBuff.id === 'swift_logistics' && state.stratagemBuff.expiresRound === state.round);
    const freeSwitch = Boolean(getActiveRushModifiers().freeFormSwitch || hasSwiftStrat);
    const freeSwitchNote = hasSwiftStrat
      ? (langNow === 'en' ? ' (🐎 Fluid Logistics: Unlimited shifts this round)'
          : langNow === 'ja' ? '（🐎 連環変陣策：本ターン無制限で陣形切替）'
            : langNow === 'ko' ? ' (🐎 연환 변진책: 이번 턴 진형 전환 무제한)'
              : '（🐎 連環變陣策：本回合無限免費變陣）')
      : (langNow === 'en' ? ' (🐎 Red Hare: Unlimited shifts this round)'
          : langNow === 'ja' ? '（🐎 赤兎疾走：本ターン無制限で陣形切替）'
            : langNow === 'ko' ? ' (🐎 적토 질주: 이번 턴 진형 전환 무제한)'
              : '（🐎 赤兔疾馳：本回合不限次數變陣）');
    const switchedNote = langNow === 'en' ? ' (Switched this round; next turn available)'
      : langNow === 'ja' ? '（本ターン変更済・次ターン再切替可）'
        : langNow === 'ko' ? ' (이번 턴 변경 완료 · 다음 턴 재변경 가능)'
          : '（本回合已變陣，下回合可再次切換）';
    DOM.drawerTitle.textContent = deepT.formTitle;
    DOM.drawerSub.textContent = freeSwitch
      ? `${curLoc ? curLoc.name : curForm.name}${freeSwitchNote}`
      : state.formationChangedThisRound
        ? `${curLoc ? curLoc.name : curForm.name}${switchedNote}`
        : `${curLoc ? curLoc.name : curForm.name}${locEfShort ? ` ｜ ${locEfShort}` : ''}`;

    GAME_CONFIG.formations.forEach((f, idx) => {
      const isCurrent = f.id === state.formationId;
      const locF = (deepT.formations && deepT.formations[f.id]) || null;
      const fName = locF ? locF.name : f.name;
      const fDesc = locF ? locF.desc : f.desc;
      const fShort = locF ? locF.short : f.shortEffect;
      const isCounterRec = !isCurrent && f.id === 'white_horse' && activeEF && activeEF.id === 'chongfang';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `drawer-option ${isCurrent ? 'is-current' : isCounterRec ? 'is-recommended' : ''}`;
      btn.disabled = !isCurrent && state.formationChangedThisRound;
      const curTag = langNow === 'en' ? 'Active' : langNow === 'ja' ? '使用中' : langNow === 'ko' ? '사용 중' : '使用中';
      btn.innerHTML = `
        <div class="opt-left">
          <span class="opt-name">${fName}<span class="kbd-hint">${idx + 1}</span>${isCounterRec ? ' ★' : ''}</span>
          <span class="opt-desc">${fDesc}</span>
        </div>
        <span class="opt-cost ${isCurrent ? 'active-tag' : ''}">${isCurrent ? curTag : fShort}</span>
      `;
      btn.addEventListener('click', () => applyFormation(f.id));
      DOM.drawerBody.appendChild(btn);
    });
  } else if (kind === 'items') {
    const stratUi = (deepT && deepT.stratUi) || {};
    const eventRationsBanned = Boolean(typeof TacticalEventSystem !== 'undefined' && TacticalEventSystem.isRationsBanned());
    const dailyModBag = (typeof getActiveDailyModifier === 'function') ? getActiveDailyModifier() : null;
    const dailyRationsBanned = Boolean(dailyModBag && dailyModBag.banRations);
    const fullBattleRationsBanned = eventRationsBanned || dailyRationsBanned;
    const rationsBlocked = state.rationsBlockedRound === state.round || fullBattleRationsBanned;
    const locUnitName = (u) => (!u ? '' : (langNow === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, langNow) : u.name)));
    const moraleShort = langNow === 'en' ? 'Mor' : langNow === 'ko' ? '사' : '士';
    const fallenAllies = state.allies.filter((a) => a && a.hp <= 0);
    const defaultTabId = (fallenAllies.length > 0 && (state.items.revive_pill || 0) > 0)
      ? 'revive_pill'
      : ((state.sp < 18 || fullBattleRationsBanned) && (state.items.sp_tonic || 0) > 0)
        ? 'sp_tonic'
        : (fullBattleRationsBanned && (state.items.siege_oil || 0) > 0)
          ? 'siege_oil'
          : 'rations';
    let selectedItemId = defaultTabId;

    const renderItemTabBody = (itemId) => {
      selectedItemId = itemId;
      DOM.drawerBody.innerHTML = '';
      const activeItem = GAME_CONFIG.items.find((it) => it.id === itemId) || GAME_CONFIG.items[0];
      const locIt = getLocItem(activeItem, langNow);
      const cnt = state.items[activeItem.id] || 0;
      const cap = typeof getItemWildDropCap === 'function' ? getItemWildDropCap(activeItem.id) : cnt;
      const fullTag = cap > 0 && cnt >= cap
        ? (langNow === 'en' ? ' (MAX)' : langNow === 'ja' ? '（満）' : langNow === 'ko' ? ' (상한)' : '（滿）')
        : '';
      DOM.drawerTitle.textContent = `${deepT.itemTitle}：${activeItem.icon || ''} ${locIt.name}`;
      DOM.drawerSub.textContent = (activeItem.id === 'rations' && rationsBlocked)
        ? (eventRationsBanned
            ? (langNow === 'en' ? '🩸 Shukai Starvation Event: Rations banned ALL battle (SP Tonic, Revive & Oil work!)'
                : langNow === 'ja' ? '🩸 朱海断糧イベント：本戦は全ターン兵糧禁止（智復丹・招魂丹・火油は使用可！）'
                  : langNow === 'ko' ? '🩸 주해 단량 이벤트: 이번 전투 전체 턴 군량 금지 (지복단·초혼단·화유 사용 가능!)'
                    : '🩸 朱海【斷糧背水】事件：本戰全場禁用軍糧（智復丹／招魂丹／火油仍可使用！）')
            : dailyRationsBanned
              ? (langNow === 'en' ? '⏳ Daily [Starvation Stand]: Rations banned ALL battle (other items & Rally work!)'
                  : langNow === 'ja' ? '⏳ 日替試練【絶糧背水】：本戦は全ターン兵糧禁止（他道具・激励は使用可！）'
                    : langNow === 'ko' ? '⏳ 일일 시련 【절량 배수】: 이번 전투 전체 턴 군량 금지 (다른 도구·격려 사용 가능!)'
                      : '⏳ 今日試煉【絕糧背水】：本戰全場禁用軍糧（其他道具與激勵仍可使用！）')
              : (langNow === 'en' ? '⚠ Supply line blocked this round (Rations paused; SP Tonic & Oil still work!)'
                  : langNow === 'ja' ? '⚠ 本ターン【兵糧寸断】兵糧停止中（智復丹・招魂丹・火油は使用可！）'
                    : langNow === 'ko' ? '⚠ 이번 턴 【보급 차단】 군량 일시 중단 (지복단·초혼단·화유는 사용 가능!)'
                      : '⚠ 本回合【糧道受阻】軍糧暫停（智復丹／招魂丹／火油仍可使用！）'))
        : `×${cnt}/${cap}${fullTag} ｜ ${locIt.desc}`;

      // 4-item tab strip
      const tabStrip = document.createElement('div');
      tabStrip.className = 'item-bag-tabs';
      tabStrip.setAttribute('role', 'tablist');
      GAME_CONFIG.items.forEach((it) => {
        const li = getLocItem(it, langNow);
        const c = state.items[it.id] || 0;
        const cCap = typeof getItemWildDropCap === 'function' ? getItemWildDropCap(it.id) : c;
        const isTabBanned = it.id === 'rations' && fullBattleRationsBanned;
        const tabBtn = document.createElement('button');
        tabBtn.type = 'button';
        tabBtn.className = `item-bag-tab ${it.id === selectedItemId ? 'is-active' : ''} ${c <= 0 ? 'is-empty' : ''} ${isTabBanned ? 'is-banned' : ''}`;
        tabBtn.dataset.itemTab = it.id;
        tabBtn.setAttribute('role', 'tab');
        tabBtn.setAttribute('aria-selected', String(it.id === selectedItemId));
        tabBtn.textContent = isTabBanned
          ? `🚫 ${li.name} (${langNow === 'en' ? 'Banned' : langNow === 'ja' ? '禁止' : langNow === 'ko' ? '금지' : '禁用'})`
          : `${it.icon || ''} ${li.name} ×${c}/${cCap}`;
        tabBtn.addEventListener('click', () => {
          RetroSFX.click();
          renderItemTabBody(it.id);
        });
        tabStrip.appendChild(tabBtn);
      });
      DOM.drawerBody.appendChild(tabStrip);

      if (activeItem.id === 'rations' && rationsBlocked) {
        const blocked = document.createElement('div');
        blocked.className = 'drawer-confirm-text';
        blocked.id = 'rations-blocked-notice';
        blocked.textContent = eventRationsBanned
          ? (langNow === 'en'
              ? '🩸 Shukai [Starvation Awakening]: Rations are banned for the ENTIRE battle (will NOT restore next turn). Switch to SP Tonic / Revive Pill / Siege Oil, or use Guard, Rally & Awakening stacks!'
              : langNow === 'ja'
                ? '🩸 朱海イベント【断糧背水】：本戦は全ターン兵糧禁止です（次ターンも復旧しません）。智復丹・招魂丹・破城火油や「激励」「固守」と背水覚醒で突破してください！'
                : langNow === 'ko'
                  ? '🩸 주해 이벤트 【단량 배수】: 이번 전투 전체 턴에서 군량 사용이 금지됩니다 (다음 턴에도 복구되지 않음). 지복단·초혼단·파성 화유 또는 「격려」「고수」와 배수 각성으로 돌파하세요!'
                  : '🩸 朱海戰役事件【斷糧背水】：本戰全場禁用軍糧（不會於下回合恢復）！請改用智復丹／招魂丹／破城火油，並善用「激勵」「固守」與背水覺醒增傷破局！')
          : dailyRationsBanned
            ? (langNow === 'en'
                ? '⏳ Daily Trial [Starvation Stand]: Rations are banned for the ENTIRE battle (will NOT restore next turn). Rely on SP Tonic / Siege Oil, Guard & Rally!'
                : langNow === 'ja'
                  ? '⏳ 日替試練【絶糧背水】：本戦は全ターン兵糧禁止です（次ターンも復旧しません）。智復丹・破城火油や「激励」「固守」をご活用ください！'
                  : langNow === 'ko'
                    ? '⏳ 일일 시련 【절량 배수】: 이번 전투 전체 턴에서 군량이 금지됩니다 (다음 턴에도 복구되지 않음). 지복단·파성 화유와 「격려」「고수」를 활용하세요!'
                    : '⏳ 今日試煉詞條【絕糧背水】：本戰全場禁用軍糧（不會於下回合恢復）！請改用智復丹／破城火油或「激勵」「固守」迎戰！')
            : (langNow === 'en'
                ? '⚠ Supply line disrupted this round! Rations are paused until next turn — switch to SP Tonic / Siege Oil or use Rally!'
                : langNow === 'ja'
                  ? '⚠ 突発軍情【兵糧寸断】：本ターン兵糧は停止中（次ターン復旧）。智復丹・破城火油や「激励」をご活用ください！'
                  : langNow === 'ko'
                    ? '⚠ 돌발 군정 【보급 차단】: 이번 턴 군량 배급 중단(다음 턴 복구). 지복단·파성 화유 또는 「격려」를 사용하세요!'
                    : '⚠ 突發軍情【糧道受阻】：本回合暫停配發軍糧（下回合恢復），可改用智復丹／破城火油或發動「激勵」！');
        DOM.drawerBody.appendChild(blocked);
        return;
      }

      if (cnt <= 0) {
        const empty = document.createElement('div');
        empty.className = 'drawer-confirm-text';
        empty.textContent = langNow === 'en'
          ? `Out of ${locIt.name}! Rest at Camp on the map to replenish your supply bag.`
          : langNow === 'ja'
            ? `【${locIt.name}】を使い切りました！戦後マップの「陣営休養」で補充できます。`
            : langNow === 'ko'
              ? `【${locIt.name}】 모두 소진! 전투 후 맵의 「진영 휴식」으로 배낭을 보충하세요.`
              : `【${locIt.name}】已用盡！戰後可於地圖「營地休整」補滿行囊。`;
        DOM.drawerBody.appendChild(empty);
        return;
      }

      const itemType = activeItem.type || 'heal_ally';
      if (itemType === 'heal_ally') {
        const lowest = [...getLiving(state.allies)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const stratHealMult = (state.battleContext === 'daily' ? GAME_CONFIG.strategist : getActiveStrategist()).healBonusMult || 1;
        const diffHealMult = state.battleContext === 'daily' ? 1.0 : getDifficultyCfg().allyHealMult;
        const effHeal = Math.round(activeItem.healAmount * diffHealMult * stratHealMult);
        state.allies.forEach((ally, idx) => {
          const isDead = ally.hp <= 0;
          const isFull = ally.hp >= ally.maxHp;
          const isRec = lowest && lowest.id === ally.id && !isFull;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `drawer-option ${isRec ? 'is-recommended' : ''}`;
          btn.disabled = isDead;
          btn.innerHTML = `
            <div class="opt-left">
              <span class="opt-name">${locUnitName(ally)}<span class="kbd-hint">${idx + 1}</span>${isRec ? ' ★' : ''}</span>
              <span class="opt-desc">HP ${ally.hp}/${ally.maxHp} ｜ ${moraleShort} ${ally.morale}</span>
            </div>
            <span class="opt-cost">${isDead ? 'KO' : isFull ? '+Morale' : `+${Math.min(effHeal, ally.maxHp - ally.hp)} HP`}</span>
          `;
          btn.addEventListener('click', () => useItem(activeItem.id, ally.id));
          DOM.drawerBody.appendChild(btn);
        });
      } else if (itemType === 'restore_sp') {
        const gain = Math.min(activeItem.spAmount || 30, Math.max(0, state.maxSp - state.sp));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `drawer-option ${state.sp < state.maxSp ? 'is-recommended' : ''}`;
        const useLabel = (stratUi.useTonicBtn || '服下智復丹（SP +{amt}・士氣 +4）').replace('{amt}', String(activeItem.spAmount || 30));
        btn.innerHTML = `
          <div class="opt-left">
            <span class="opt-name">💊 ${useLabel}<span class="kbd-hint">1</span></span>
            <span class="opt-desc">SP ${state.sp}/${state.maxSp} → ${Math.min(state.maxSp, state.sp + (activeItem.spAmount || 30))}/${state.maxSp}${state.sp >= state.maxSp ? ` · ${stratUi.spFullHint || ''}` : ''}</span>
          </div>
          <span class="opt-cost">+${gain} SP</span>
        `;
        btn.addEventListener('click', () => useItem(activeItem.id, null));
        DOM.drawerBody.appendChild(btn);
      } else if (itemType === 'revive_ally') {
        if (fallenAllies.length === 0) {
          const ok = document.createElement('div');
          ok.className = 'drawer-confirm-text';
          ok.textContent = stratUi.allAlive || '目前我軍全員生龍活虎，無需使用招魂丹！';
          DOM.drawerBody.appendChild(ok);
          return;
        }
        fallenAllies.forEach((ally, idx) => {
          const revHp = Math.max(1, Math.round(ally.maxHp * (activeItem.revivePct || 0.5)));
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'drawer-option is-recommended';
          btn.innerHTML = `
            <div class="opt-left">
              <span class="opt-name">✨ ${locUnitName(ally)}<span class="kbd-hint">${idx + 1}</span> ★</span>
              <span class="opt-desc">KO → HP ${revHp}/${ally.maxHp} ｜ ${moraleShort} ${activeItem.moraleSet || 68}</span>
            </div>
            <span class="opt-cost">REVIVE</span>
          `;
          btn.addEventListener('click', () => useItem(activeItem.id, ally.id));
          DOM.drawerBody.appendChild(btn);
        });
      } else if (itemType === 'damage_enemy') {
        const locked = ensureValidLockedTarget();
        getLiving(state.enemies).forEach((enemy, idx) => {
          const isRec = (locked && locked.id === enemy.id) || Boolean(enemy.bossShieldActive);
          const shieldTxt = enemy.bossShieldActive
            ? (langNow === 'en' ? ` · 🛡${enemy.bossShieldHitsLeft}` : langNow === 'ko' ? ` · 🛡방패${enemy.bossShieldHitsLeft}` : ` ・🛡盾${enemy.bossShieldHitsLeft}`)
            : '';
          const breakTag = langNow === 'en' ? 'Break +2' : langNow === 'ja' ? '盾破壊 +2' : langNow === 'ko' ? '파방 +2' : '破盾 +2';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `drawer-option ${isRec ? 'is-recommended' : ''}`;
          btn.innerHTML = `
            <div class="opt-left">
              <span class="opt-name">🛢 ${locUnitName(enemy)}<span class="kbd-hint">${idx + 1}</span>${isRec ? ' ★' : ''}</span>
              <span class="opt-desc">HP ${enemy.hp}/${enemy.maxHp}${shieldTxt}</span>
            </div>
            <span class="opt-cost">${breakTag}</span>
          `;
          btn.addEventListener('click', () => useItem(activeItem.id, enemy.id));
          DOM.drawerBody.appendChild(btn);
        });
      }
    };

    renderItemTabBody(selectedItemId);
  } else if (kind === 'bond') {
    const v23T = getV23Text(langNow);
    const locked = ensureValidLockedTarget();
    const available = (typeof BondComboSystem !== 'undefined') ? BondComboSystem.getAvailableCombos() : [];
    const pct = Math.round(state.bondGauge || 0);
    DOM.drawerTitle.textContent = `${v23T.bondDrawerTitle}（${pct}%）`;
    DOM.drawerSub.textContent = `${locked ? locked.name : '—'} ｜ ${v23T.bondDrawerSub}`;

    if (available.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'drawer-confirm-text';
      empty.textContent = v23T.bondEmpty;
      DOM.drawerBody.appendChild(empty);
    } else {
      available.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `drawer-option ${idx === 0 ? 'is-recommended' : ''}`;
        btn.disabled = pct < 100;
        btn.innerHTML = `
          <div class="opt-left">
            <span class="opt-name">${c.icon} ${c.name}<span class="kbd-hint">${idx + 1}</span>${idx === 0 ? ' ★' : ''}</span>
            <span class="opt-desc">${c.desc}</span>
          </div>
          <span class="opt-cost">${pct >= 100 ? (v23T.bondFire || '🔥 發動') : `${pct}%`}</span>
        `;
        btn.addEventListener('click', () => BondComboSystem.execute(c.id));
        DOM.drawerBody.appendChild(btn);
      });
    }
  } else if (kind === 'retreat' || kind === 'restart') {
    const isRetreat = kind === 'retreat';
    const isDaily = state.battleContext === 'daily';
    const isBossRush = state.battleContext === 'boss_rush';
    const isSquadVs = state.battleContext === 'squad_vs';
    const isTravelerSpar = state.battleContext === 'traveler_spar';
    const isQuickSkirmish = state.battleContext === 'quick_skirmish';
    const isEventReplay = state.battleContext === 'event_replay';
    const isSixGenerals = state.battleContext === 'six_generals';
    const activeCh = CampaignEngine.getActiveChapter();
    const mapLabel = activeCh ? activeCh.mapTitle : GAME_CONFIG.stage.stageName;
    DOM.drawerTitle.textContent = isQuickSkirmish
      ? (isRetreat ? (langNow === 'en' ? 'Exit Skirmish Trial' : langNow === 'ja' ? '初戦試遊を終了' : langNow === 'ko' ? '첫전투 체험 종료' : '退出首戰試玩') : (langNow === 'en' ? 'Restart Skirmish' : langNow === 'ja' ? '初戦試遊をやり直す' : langNow === 'ko' ? '첫전투 다시 체험' : '重玩首戰試玩'))
      : isEventReplay
        ? (isRetreat
            ? (langNow === 'en' ? 'Exit Event Replay' : langNow === 'ja' ? 'イベント再演を終了' : langNow === 'ko' ? '이벤트 재연 종료' : '結束戰役事件重演')
            : (langNow === 'en' ? 'Restart Event Replay' : langNow === 'ja' ? 'イベント再演をやり直す' : langNow === 'ko' ? '이벤트 재연 다시 시작' : '重開事件重演'))
        : isSixGenerals
          ? (isRetreat
              ? (langNow === 'en' ? 'Exit Six Generals Trial' : langNow === 'ja' ? '六将討伐を撤退' : langNow === 'ko' ? '육장 토벌 철수' : '撤出六將終局討伐')
              : (langNow === 'en' ? 'Restart Trial (R.1)' : langNow === 'ja' ? '試練をやり直す (R.1)' : langNow === 'ko' ? '시련 다시 시작 (R.1)' : '重開本場六將試煉'))
          : isTravelerSpar
            ? (isRetreat ? '結束旅將切磋回地圖' : '重新切磋旅將')
            : isSquadVs
              ? (isRetreat ? '退出好友軍團切磋' : '重戰好友軍團')
              : isBossRush
                ? (isRetreat ? '結算撤離名將連戰' : '重啟名將連戰 (W.1)')
                : isDaily
                  ? (isRetreat ? '退出每日試煉' : '重戰今日試煉')
                  : (isRetreat ? `撤退回${mapLabel}` : '重新開局');
    DOM.drawerSub.textContent = isQuickSkirmish
      ? `目前進度：R.${state.round}・演練模式・不影響主線存檔`
      : isEventReplay
        ? (langNow === 'en'
            ? `R.${state.round} · Simulated Replay · Main save & party untouched`
            : langNow === 'ja'
              ? `R.${state.round}・演武模擬・本編セーブと兵力は完全無傷`
              : langNow === 'ko'
                ? `R.${state.round} · 연무 시뮬레이션 · 메인 세이브·병력 무손실`
                : `目前進度：R.${state.round}・演武模擬・主線存檔與兵力完全無損`)
        : isSixGenerals
          ? (langNow === 'en'
              ? `R.${state.round} · Six Generals Endgame · Main party & map untouched`
              : langNow === 'ja'
                ? `R.${state.round}・六将終局討伐・本編兵力＆セーブ完全無傷`
                : langNow === 'ko'
                  ? `R.${state.round} · 육장 종국 토벌 · 메인 병력·세이브 무손실`
                  : `目前進度：R.${state.round}・六將終局討伐・主線兵力與存檔無損`)
          : isTravelerSpar
            ? `友軍切磋・返回地圖主線兵力完全無損`
            : isSquadVs
              ? `對手碼 ${state.squadChallengeCode || '------'}・不影響主線存檔`
              : isBossRush && typeof BossRushEngine !== 'undefined'
                ? `第 ${BossRushEngine.getRunState().wave} 波・已破 ${BossRushEngine.getRunState().clearedWaves} 波・不影響主線存檔`
                : `目前進度：R.${state.round}${isDaily ? '・不影響主線存檔' : ''}`;

    const msg = document.createElement('div');
    msg.className = 'drawer-confirm-text';
    msg.textContent = isQuickSkirmish
      ? (isRetreat
          ? '確定結束這場首戰試玩並回到標題畫面嗎？你的既有主線存檔完全不受影響。'
          : '要以滿狀態重新進行蛇甘先鋒首戰試玩，還是返回標題畫面？')
      : isEventReplay
        ? (isRetreat
            ? (langNow === 'en'
                ? 'Exit this Campaign Event Replay now? Your main party HP, items, warmup buff, and save progress will be fully restored.'
                : langNow === 'ja'
                  ? 'この戦役イベント再演を終了しますか？本編の兵力・携行品・余威バフ・セーブは全て完全復元されます。'
                  : langNow === 'ko'
                    ? '이 전역 이벤트 재연을 종료할까요? 메인 부대의 병력·배낭·버프·저장 진행이 모두 완전 복원됩니다.'
                    : '確定結束這場戰役事件重演嗎？主線隊伍的兵力、行囊、餘威加持與存檔進度將完整無損還原。')
            : (langNow === 'en'
                ? 'Restart this Campaign Event Replay from Round 1 with full HP & fresh supplies?'
                : langNow === 'ja'
                  ? 'この戦役イベント再演を第 1 ターンから満状態でやり直しますか？'
                  : langNow === 'ko'
                    ? '이 전역 이벤트 재연을 1턴 완전 회복 상태로 다시 시작할까요?'
                    : '要以滿狀態從第 1 回合重新演練這場戰役事件關嗎？'))
        : isSixGenerals
          ? (isRetreat
              ? (langNow === 'en'
                  ? 'Withdraw to the Six Generals Lobby? Your main campaign party, items, and win streak remain 100% untouched.'
                  : langNow === 'ja'
                    ? '六将終局討伐ロビーへ戻りますか？本編の兵力・携行品・連勝記録は全て完全無傷です。'
                    : langNow === 'ko'
                      ? '육장 종국 토벌 로비로 복귀할까요? 메인 부대 병력·배낭·연승 기록이 모두 안전합니다.'
                      : '確定撤出並返回「六將終局討伐」大廳嗎？主線隊伍兵力、行囊與連勝紀錄毫髮無傷。')
              : (langNow === 'en'
                  ? 'Restart this Six Generals Trial from Round 1 with full HP, SP, and fresh Stratagem?'
                  : langNow === 'ja'
                    ? '本試練を第 1 ターン・満状態＆軍師錦嚢リフレッシュで再戦しますか？'
                    : langNow === 'ko'
                      ? '이 육장 시련을 1턴 완전 회복과 군사 금낭 초기화 상태로 재도전할까요?'
                      : '要以滿狀態＋軍師錦囊重置從第 1 回合重新挑戰本場六將試煉嗎？'))
          : isTravelerSpar
            ? (isRetreat
                ? `確定結束這場旅將切磋並返回【${mapLabel}】嗎？你的主線隊伍兵力、士氣與進度將完整還原。`
                : `要以滿狀態重新與神祕旅將切磋，還是返回標題畫面？`)
            : isSquadVs
              ? (isRetreat
                  ? `確定結束對好友軍團碼【${state.squadChallengeCode || '------'}】的切磋並回到約戰大廳嗎？主線存檔完全不受影響。`
                  : `要以滿狀態重新挑戰好友軍團碼【${state.squadChallengeCode || '------'}】，還是回到標題畫面？`)
              : isBossRush
                ? (isRetreat
                    ? '確定結算本次無盡名將車輪戰並撤離嗎？目前連破波數與祝福紀錄將寫入歷史最佳，主線存檔完全不受影響。'
                    : '要以滿狀態從第 1 波（縛虎申）重新開啟一輪無盡名將車輪戰，還是回到標題畫面？')
                : isDaily
                  ? (isRetreat
                      ? '確定退出本次每日試煉並回到標題大廳嗎？主線戰役存檔完全不受影響。'
                      : '要以滿狀態重新挑戰今日試煉（R.1），還是返回標題畫面？')
                  : (isRetreat
                      ? `確定要撤離這場戰鬥並返回【${mapLabel}】地圖嗎？將保留目前兵力、士氣與進度，並提供 1.8 秒／6 步安全緩衝。`
                      : `要重新開始「${activeCh ? activeCh.title : GAME_CONFIG.stage.stageFullTitle}」或返回標題畫面嗎？`);

    const actions = document.createElement('div');
    actions.className = 'drawer-confirm-actions';

    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.className = 'confirm-btn danger';
    btnOk.textContent = isQuickSkirmish
      ? (isRetreat ? '返回標題畫面' : '重玩首戰試玩 (R.1)')
      : isEventReplay
        ? (isRetreat
            ? (langNow === 'en' ? 'Exit Replay (Restore Main)' : langNow === 'ja' ? '無傷で終了' : langNow === 'ko' ? '무손실 종료' : '無損結束重演')
            : (langNow === 'en' ? 'Replay Event (R.1)' : langNow === 'ja' ? 'イベント再演 (R.1)' : langNow === 'ko' ? '다시 재연 (R.1)' : '重開事件重演 (R.1)'))
        : isSixGenerals
          ? (isRetreat
              ? (langNow === 'en' ? 'Return to Six Generals' : langNow === 'ja' ? '六将ロビーへ戻る' : langNow === 'ko' ? '육장 로비로 복귀' : '返回六將討伐大廳')
              : (langNow === 'en' ? 'Retry Trial (R.1)' : langNow === 'ja' ? '試練を再戦 (R.1)' : langNow === 'ko' ? '시련 재도전 (R.1)' : '重開本試煉 (R.1)'))
          : isTravelerSpar
            ? (isRetreat ? '無損返回地圖' : '重新切磋 (R.1)')
            : isSquadVs
              ? (isRetreat ? '退出回約戰大廳' : '重戰好友軍團 (R.1)')
              : isBossRush
                ? (isRetreat ? '結算撤離回連戰大廳' : '重啟第 1 波 (W.1)')
                : isDaily
                  ? (isRetreat ? '退出回試煉大廳' : '重戰今日試煉 (R.1)')
                  : (isRetreat ? '撤退回地圖 (1.8s緩衝)' : '重新開局 (R.1)');
    btnOk.addEventListener('click', () => {
      RetroSFX.click();
      if (isQuickSkirmish) {
        closeDrawer(false);
        if (isRetreat) returnToTitle();
        else initQuickSkirmish();
        return;
      }
      if (isEventReplay) {
        closeDrawer(false);
        if (isRetreat) {
          if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.exitEventReplay === 'function') {
            TacticalEventSystem.exitEventReplay();
          } else {
            enterMapPhase({ grantSafe: true, saveNow: false });
          }
        } else {
          const rep = TravelerSparBackup.getActiveEventReplay ? TravelerSparBackup.getActiveEventReplay() : null;
          if (rep && typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.launchEventReplay === 'function') {
            TacticalEventSystem.launchEventReplay(rep.chId, rep.nodeId, rep.source || 'camp', rep.returnScreen || 'map');
          }
        }
        return;
      }
      if (isSixGenerals) {
        closeDrawer(false);
        const curTrialId = state.activeSixGeneralsId;
        if (isRetreat) {
          TravelerSparBackup.restoreIfNeeded();
          returnToTitle();
          if (typeof BossRushEngine !== 'undefined' && typeof BossRushEngine.open === 'function') {
            BossRushEngine.open(null, 'six_generals');
          }
        } else if (typeof BossRushEngine !== 'undefined' && typeof BossRushEngine.startSixGeneralsTrial === 'function') {
          BossRushEngine.startSixGeneralsTrial(curTrialId);
        }
        return;
      }
      if (isTravelerSpar) {
        const trav = TravelerSparBackup.getActiveTraveler();
        closeDrawer(false);
        if (isRetreat) {
          enterMapPhase({ grantSafe: true, saveNow: false, announce: `已結束與【${trav ? trav.name : '旅將'}】的切磋，主線兵力完整保留！` });
        } else if (trav && typeof MapExplorer !== 'undefined' && MapExplorer.launchTravelerSpar) {
          MapExplorer.launchTravelerSpar(trav);
        }
        return;
      }
      if (isSquadVs && typeof SquadChallengeArena !== 'undefined') {
        const curCode = state.squadChallengeCode;
        closeDrawer(false);
        if (isRetreat) {
          returnToTitle();
          PvpSetup.open('squad_code', curCode);
        } else {
          SquadChallengeArena.launchCodeChallenge(curCode);
        }
        return;
      }
      if (isBossRush && typeof BossRushEngine !== 'undefined') {
        closeDrawer(false);
        if (isRetreat) {
          BossRushEngine.onRunEnded('retreat');
          returnToTitle();
          BossRushEngine.open();
        } else {
          BossRushEngine.startRun();
        }
        return;
      }
      if (isDaily) {
        const curDateKey = state.dailyTrialDateKey;
        closeDrawer(false);
        if (isRetreat) {
          returnToTitle();
          if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.open(curDateKey);
        } else if (typeof DailyTrialEngine !== 'undefined') {
          DailyTrialEngine.launch(curDateKey);
        }
        return;
      }
      if (isRetreat) {
        state.hasActiveBattle = false;
        if (CampaignEngine.isNodeChapter() && state.activeNodeId) {
          const nd = CampaignEngine.getNode(activeCh.id, state.activeNodeId);
          if (nd && Math.hypot(mapState.x - nd.x, mapState.y - nd.y) <= 48) {
            MapExplorer.stepBackFromNode(nd);
          }
        } else if (!CampaignEngine.isNodeChapter() && !mapState.bossCleared && Math.hypot(mapState.x - MAP_CONFIG.bossGate.bossX, mapState.y - MAP_CONFIG.bossGate.bossY) <= MAP_CONFIG.bossGate.triggerRadius + 14) {
          mapState.x = MAP_CONFIG.bossGate.retreatX;
          mapState.y = MAP_CONFIG.bossGate.retreatY;
          mapState.facing = -1;
        }
        enterMapPhase({
          grantSafe: true,
          saveNow: true,
          announce: `成功撤回【${mapLabel}】！獲得 1.8 秒／6 步安全緩衝。`
        });
      } else {
        initNewBattle(true);
      }
    });

    const btnSecond = document.createElement('button');
    btnSecond.type = 'button';
    btnSecond.className = 'confirm-btn';
    btnSecond.textContent = isRetreat ? '取消繼續作戰' : '回到標題畫面';
    btnSecond.addEventListener('click', () => {
      RetroSFX.click();
      if (isRetreat) closeDrawer(false);
      else returnToTitle();
    });

    actions.appendChild(btnOk);
    actions.appendChild(btnSecond);
    DOM.drawerBody.appendChild(msg);
    DOM.drawerBody.appendChild(actions);
  }

  DOM.drawerBackdrop.classList.remove('hidden');
}

function closeDrawer(playSound = true) {
  if (playSound && state.openDrawer) RetroSFX.click();
  destroyStrategistDrawerSprite();
  state.openDrawer = null;
  DOM.drawerBackdrop.classList.add('hidden');
}

/* =======================================================================
   九之二、一騎討（單挑）系統（轉向保留 duelState、防連點、結算回寫存檔）
   ======================================================================= */
function isDuelEligibleEnemy(unit) {
  return Boolean(
    unit &&
    unit.hp > 0 &&
    (unit.icon === 'boss' || unit.isGeneral || DUEL_CONFIG.eligibleEnemyIds.includes(unit.id))
  );
}

function isDuelEligibleAlly(unit) {
  return Boolean(
    unit &&
    unit.hp > 0 &&
    unit.isGeneral !== false &&
    (DUEL_CONFIG.eligibleAllyIds.includes(unit.id) || unit.id === 'ouki')
  );
}

function getDuelChallenger() {
  const active = getActiveAlly();
  if (isDuelEligibleAlly(active)) return active;
  return state.allies.find(isDuelEligibleAlly) || null;
}

function getDuelFighters() {
  if (duelState.mode === 'pvp') {
    return { challenger: duelState.pvpP1Unit, target: duelState.pvpP2Unit };
  }
  return {
    challenger: getUnitById(duelState.challengerId),
    target: getUnitById(duelState.targetId)
  };
}

function getDuelMove(moveId) {
  return DUEL_CONFIG.moves.find((m) => m.id === moveId) || DUEL_CONFIG.moves[0];
}

function getCounterMoveId(enemyMoveId) {
  const found = DUEL_CONFIG.moves.find((m) => m.beats === enemyMoveId);
  return found ? found.id : 'heavy';
}

function pickDuelEnemyMove() {
  const total = DUEL_CONFIG.moves.reduce((sum, m) => sum + (m.enemyWeight || 1), 0);
  let roll = Math.random() * total;
  for (const move of DUEL_CONFIG.moves) {
    roll -= (move.enemyWeight || 1);
    if (roll <= 0) return move;
  }
  return DUEL_CONFIG.moves[0];
}

function prepareDuelTelegraph() {
  if (duelState.mode === 'battle' && state.battleContext !== 'daily' && getDifficultyCfg().duelHint) {
    duelState.telegraphMove = pickDuelEnemyMove();
  } else {
    duelState.telegraphMove = null;
  }
}

function getDuelEntryStatus() {
  const target = ensureValidLockedTarget();
  const challenger = getDuelChallenger();
  const remaining = Math.max(0, DUEL_CONFIG.maxUsesPerBattle - duelState.usedCount);

  const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
  const locNm = (u) => (!u ? '' : (curLang === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, curLang) : u.name)));
  if (duelState.active) {
    return { canStart: false, challenger, target, remaining, subText: curLang === 'en' ? 'Duel in progress' : curLang === 'ja' ? '一騎討ち進行中' : curLang === 'ko' ? '일기토 진행 중' : '單挑進行中' };
  }
  if (remaining <= 0) {
    return {
      canStart: false,
      challenger,
      target,
      remaining,
      subText: curLang === 'en'
        ? `Used (${duelState.usedCount}/${DUEL_CONFIG.maxUsesPerBattle})`
        : curLang === 'ja'
          ? `回数上限 (${duelState.usedCount}/${DUEL_CONFIG.maxUsesPerBattle})`
          : curLang === 'ko'
            ? `횟수 소진 (${duelState.usedCount}/${DUEL_CONFIG.maxUsesPerBattle})`
            : `本戰役已達上限 (${duelState.usedCount}/${DUEL_CONFIG.maxUsesPerBattle})`
    };
  }
  if (!isDuelEligibleEnemy(target)) {
    return {
      canStart: false,
      challenger,
      target,
      remaining,
      subText: curLang === 'en'
        ? `Lock enemy Boss (${remaining}/${DUEL_CONFIG.maxUsesPerBattle} left)`
        : curLang === 'ja'
          ? `敵将をロック（残 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}）`
          : curLang === 'ko'
            ? `적장을 조준 (잔여 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle})`
            : `請鎖定敵方主將（剩 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}）`
    };
  }
  if (!challenger) {
    return { canStart: false, challenger, target, remaining, subText: curLang === 'en' ? 'No ready ally' : curLang === 'ja' ? '行動可能な味方なし' : curLang === 'ko' ? '행동 가능 아군 없음' : '我方無可用武將' };
  }
  if (state.isResolving || state.phase !== 'player') {
    return { canStart: false, challenger, target, remaining, subText: curLang === 'en' ? 'Resolving...' : curLang === 'ja' ? '行動中' : curLang === 'ko' ? '정산 중' : '行動結算中' };
  }
  return {
    canStart: true,
    challenger,
    target,
    remaining,
    subText: curLang === 'en'
      ? `${locNm(challenger)} vs ${locNm(target)} · ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}`
      : curLang === 'ja'
        ? `${locNm(challenger)} vs ${locNm(target)}・残 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}`
        : curLang === 'ko'
          ? `${locNm(challenger)} vs ${locNm(target)} · 잔여 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}`
          : `${challenger.name} vs ${target.name}・剩 ${remaining}/${DUEL_CONFIG.maxUsesPerBattle}`
  };
}

function pushDuelLog(text, type = 'sys') {
  duelState.log.push({ text, type });
  if (duelState.log.length > 12) duelState.log.shift();
}

function triggerDuelCardAnim(cardEl, className, duration = 400) {
  if (!cardEl) return;
  cardEl.classList.remove('is-hit', 'is-crit-hit', 'is-lunge-up', 'is-lunge-down');
  void cardEl.offsetWidth;
  cardEl.classList.add(className);
  setTimeout(() => cardEl.classList.remove(className), duration);
}

// 提案 Q1：一騎討 2.0 兵刃粒子火花層（純記憶體、閒置自動停 rAF、背景零排程、遵守 reduced-motion）
const DuelVfxEngine = (() => {
  const MAX_PARTICLES = 64;
  const particles = [];
  const rings = [];
  const slashes = [];
  let rafId = null;
  let lastTs = 0;
  let burstsTotal = 0;
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;

  function syncCanvas() {
    const cvs = DOM.duelVfxCanvas;
    const host = DOM.duelArena;
    if (!cvs || !host) return false;
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    const nextDpr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    if (viewW !== w || viewH !== h || dpr !== nextDpr) {
      viewW = w;
      viewH = h;
      dpr = nextDpr;
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    return true;
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function clear() {
    stopLoop();
    particles.length = 0;
    rings.length = 0;
    slashes.length = 0;
    const cvs = DOM.duelVfxCanvas;
    if (cvs) {
      const c = cvs.getContext('2d');
      if (c) c.clearRect(0, 0, cvs.width, cvs.height);
    }
  }

  function renderFrame(dt) {
    const cvs = DOM.duelVfxCanvas;
    if (!cvs) return;
    const c = cvs.getContext('2d');
    if (!c) return;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, viewW, viewH);

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const rg = rings[i];
      rg.age += dt;
      if (rg.age >= rg.life) { rings.splice(i, 1); continue; }
      const p = rg.age / rg.life;
      const rad = rg.r0 + (rg.r1 - rg.r0) * (1 - (1 - p) * (1 - p));
      c.globalAlpha = Math.max(0, 1 - p);
      c.strokeStyle = rg.color;
      c.lineWidth = Math.max(1, 3.2 * (1 - p));
      c.beginPath();
      c.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      c.stroke();
    }

    for (let i = slashes.length - 1; i >= 0; i -= 1) {
      const sl = slashes[i];
      sl.age += dt;
      if (sl.age >= sl.life) { slashes.splice(i, 1); continue; }
      const p = sl.age / sl.life;
      c.globalAlpha = Math.max(0, 1 - p);
      c.strokeStyle = sl.color;
      c.lineWidth = Math.max(1.5, 5 * (1 - p));
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sl.x - Math.cos(sl.ang) * sl.len, sl.y - Math.sin(sl.ang) * sl.len);
      c.lineTo(sl.x + Math.cos(sl.ang) * sl.len, sl.y + Math.sin(sl.ang) * sl.len);
      c.stroke();
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) { particles.splice(i, 1); continue; }
      pt.vx *= pt.drag;
      pt.vy = pt.vy * pt.drag + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      c.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
      c.fillStyle = pt.color;
      const sz = Math.max(2, pt.size * (1 - 0.3 * (pt.age / pt.life)));
      c.fillRect(Math.round(pt.x - sz * 0.5), Math.round(pt.y - sz * 0.5), Math.round(sz), Math.round(sz));
    }
    c.restore();
  }

  function step(ts) {
    if (document.hidden || !DOM.duelDialog || !DOM.duelDialog.open) {
      clear();
      return;
    }
    const dt = lastTs ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    renderFrame(dt);
    if (particles.length === 0 && rings.length === 0 && slashes.length === 0) {
      stopLoop();
      return;
    }
    rafId = requestAnimationFrame(step);
  }

  function ensureLoop() {
    if (rafId === null && !document.hidden && DOM.duelDialog && DOM.duelDialog.open) {
      lastTs = 0;
      rafId = requestAnimationFrame(step);
    }
  }

  function burst(kind = 'clash') {
    burstsTotal += 1;
    if (document.hidden || !DOM.duelDialog || !DOM.duelDialog.open) return;
    if (prefersReducedMotion()) return;
    if (!syncCanvas()) return;

    let cx = viewW * 0.5;
    let cy = viewH * 0.5;
    let palette = ['#fff6c4', '#ffd84d', '#4de3ff', '#ffffff'];
    let count = 22;

    if (kind === 'player_win') {
      cy = viewH * 0.24;
      palette = ['#ffd84d', '#ff9436', '#ff4d4d', '#ffffff'];
      count = 26;
      slashes.push({ x: cx, y: cy, ang: -0.45, len: Math.min(72, viewW * 0.26), color: '#ffd84d', age: 0, life: 0.28 });
      rings.push({ x: cx, y: cy, r0: 10, r1: 64, color: '#ffd84d', age: 0, life: 0.34 });
    } else if (kind === 'enemy_win') {
      cy = viewH * 0.76;
      palette = ['#ff6b6b', '#ff3b3b', '#ffaa44', '#ffffff'];
      count = 24;
      slashes.push({ x: cx, y: cy, ang: 0.45, len: Math.min(68, viewW * 0.24), color: '#ff6b6b', age: 0, life: 0.28 });
      rings.push({ x: cx, y: cy, r0: 10, r1: 60, color: '#ff5252', age: 0, life: 0.34 });
    } else if (kind === 'ko') {
      cy = viewH * 0.5;
      palette = ['#ffd84d', '#ff6b4a', '#ffffff', '#4de3ff'];
      count = 36;
      rings.push({ x: cx, y: cy, r0: 12, r1: 96, color: '#ffd84d', age: 0, life: 0.46 });
      rings.push({ x: cx, y: cy, r0: 6, r1: 66, color: '#ffffff', age: 0, life: 0.34 });
    } else if (kind === 'swap') {
      cy = viewH * 0.5;
      palette = ['#4de3ff', '#ffd84d', '#7aff9e', '#ffffff'];
      count = 20;
      rings.push({ x: cx, y: cy, r0: 8, r1: 72, color: '#4de3ff', age: 0, life: 0.42 });
    } else {
      slashes.push({ x: cx, y: cy, ang: -0.5, len: 46, color: '#ffffff', age: 0, life: 0.24 });
      slashes.push({ x: cx, y: cy, ang: 0.5, len: 46, color: '#ffd84d', age: 0, life: 0.24 });
      rings.push({ x: cx, y: cy, r0: 6, r1: 48, color: '#4de3ff', age: 0, life: 0.30 });
    }

    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 195;
      particles.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        gravity: 210,
        drag: 0.94,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length],
        age: 0,
        life: 0.28 + Math.random() * 0.26
      });
    }
    ensureLoop();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
  });

  return {
    burst,
    clear,
    getStatus: () => ({
      rafActive: rafId !== null,
      particlesCount: particles.length,
      burstsTotal
    })
  };
})();
window[GAME_CONFIG.namespace].DuelVfxEngine = DuelVfxEngine;

function getLocDuelMove(moveId) {
  const base = getDuelMove(moveId);
  const v23T = getV23Text();
  const loc = v23T.duelMoves && v23T.duelMoves[base.id];
  return {
    ...base,
    locName: (loc && loc.name) || base.name,
    locSub: (loc && loc.sub) || ''
  };
}

function renderDuelGauntletBar() {
  if (!DOM.duelGauntletBar) return;
  const is3v3 = duelState.mode === 'pvp' && duelState.pvpFormat === '3v3' &&
    Array.isArray(duelState.pvpP1Queue) && duelState.pvpP1Queue.length > 1;
  DOM.duelGauntletBar.classList.toggle('hidden', !is3v3);
  if (!is3v3) {
    DOM.duelGauntletBar.innerHTML = '';
    return;
  }
  const curLangG = MuseCopy.getLang();
  const renderSide = (queue, curIdx, sideLabel, cls) => {
    const pips = queue.map((u, idx) => {
      const isKo = idx < curIdx || (duelState.finished && idx === curIdx && ((cls === 'p1' && duelState.winner === 'enemy') || (cls === 'p2' && duelState.winner === 'player')));
      const isAct = !isKo && idx === curIdx;
      const gName = curLangG === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, curLangG) : u.name);
      return `<span class="duel-gauntlet-pip ${isAct ? 'is-active' : ''} ${isKo ? 'is-ko' : ''}">${idx + 1}.${gName}</span>`;
    }).join('');
    return `<div class="duel-gauntlet-side ${cls}"><strong style="color:${cls === 'p1' ? 'var(--accent-cyan)' : '#ff8f8f'};">${sideLabel}</strong>${pips}</div>`;
  };
  DOM.duelGauntletBar.innerHTML =
    renderSide(duelState.pvpP1Queue, duelState.pvpP1Idx, '1P', 'p1') +
    `<span style="color:var(--accent-gold);font-weight:900;">VS</span>` +
    renderSide(duelState.pvpP2Queue, duelState.pvpP2Idx, '2P', 'p2');
}

function renderDuelDots(container, wins) {
  const v23T = getV23Text();
  const needed = DUEL_CONFIG.winsNeeded;
  let html = `<span class="duel-win-label">${v23T.duelWinDotLabel || '勝'}</span>`;
  for (let i = 0; i < needed; i += 1) {
    html += `<span class="duel-win-dot ${i < wins ? 'on' : ''}"></span>`;
  }
  container.innerHTML = html;
}

function renderDuelHpBar(fillEl, textEl, hp, maxHp) {
  const pct = clamp(maxHp > 0 ? (hp / maxHp) * 100 : 0, 0, 100);
  fillEl.style.width = `${pct}%`;
  fillEl.classList.toggle('mid', pct <= 55 && pct > 25);
  fillEl.classList.toggle('low', pct <= 25);
  textEl.textContent = `${hp}/${maxHp}`;
}

function renderDuelControls() {
  const v23T = getV23Text();
  const disableMoves = !duelState.active || duelState.locked || duelState.finished || (duelState.mode === 'pvp' && duelState.pvpStage === 'pass');
  DOM.duelActions.classList.toggle('hidden', duelState.finished);
  DOM.duelFinishBar.classList.toggle('hidden', !duelState.finished);
  if (DOM.duelRulesHint && v23T.duelRulesHint) {
    DOM.duelRulesHint.textContent = v23T.duelRulesHint;
  }

  const showKidHint = duelState.active && !duelState.finished && !duelState.locked && duelState.mode === 'battle' && Boolean(duelState.telegraphMove);
  const hintCounterId = showKidHint ? getCounterMoveId(duelState.telegraphMove.id) : null;

  if (DOM.duelKidHint) {
    if (showKidHint) {
      const { target } = getDuelFighters();
      const curLang = MuseCopy.getLang();
      const rawTName = target?.name || (v23T.duelEnemyRole || '敵將');
      const tName = curLang === 'zh' ? rawTName : (typeof replaceV34Entities === 'function' ? replaceV34Entities(rawTName, curLang) : rawTName);
      const eMove = getLocDuelMove(duelState.telegraphMove.id).locName;
      const cMove = getLocDuelMove(hintCounterId).locName;
      let lead = '💡 ';
      if (duelState.lastResult === 'player') lead = '🌟 ';
      else if (duelState.lastResult === 'enemy') lead = '💪 ';
      else if (duelState.lastResult === 'draw') lead = '✨ ';
      DOM.duelKidHint.textContent = curLang === 'en'
        ? `${lead}Hint: ${tName} prepares [${eMove}] — tap glowing [${cMove}]!`
        : curLang === 'ja'
          ? `${lead}ヒント：${tName}は【${eMove}】の構え！光る【${cMove}】を押そう！`
          : curLang === 'ko'
            ? `${lead}힌트: ${tName}이(가) [${eMove}] 준비 중! 빛나는 [${cMove}]를 누르세요!`
            : `${lead}小軍師加油：${tName}想出【${eMove}】，按發光的【${cMove}】就對囉！`;
      DOM.duelKidHint.classList.remove('hidden');
    } else {
      DOM.duelKidHint.classList.add('hidden');
    }
  }

  DOM.duelActions.querySelectorAll('.duel-move-btn').forEach((btn) => {
    const mv = getLocDuelMove(btn.dataset.move);
    const titleEl = btn.querySelector('.duel-move-title');
    const subEl = btn.querySelector('.duel-move-sub');
    if (titleEl && mv.locName) titleEl.textContent = mv.locName;
    if (subEl && mv.locSub) subEl.textContent = mv.locSub;
    btn.disabled = disableMoves;
    btn.classList.toggle('is-hint-glow', Boolean(hintCounterId && btn.dataset.move === hintCounterId));
  });
  DOM.btnDuelFinish.disabled = !duelState.finished || duelState.locked;
  DOM.btnDuelFinish.textContent = duelState.mode === 'pvp'
    ? (v23T.duelFinishPvp || '結束雙人對決・返回')
    : (v23T.duelFinishBattle || '結束單挑・回寫戰場');
  if (DOM.btnDuelRematch) {
    const showRematch = duelState.mode === 'pvp' && duelState.finished;
    DOM.btnDuelRematch.classList.toggle('hidden', !showRematch);
    DOM.btnDuelRematch.disabled = !showRematch || duelState.locked;
    const pT = typeof getPText === 'function' ? getPText() : null;
    DOM.btnDuelRematch.textContent = (pT && pT.duelRematch) || '↻ 再戰一局';
  }
}

const PVP_NAMED_GENERALS = [
  { id: 'ch3_rinko', name: '猛將輪虎', title: '廉頗四天王', bossKey: 'ch3_rinko', icon: 'boss', str: 95, int: 82, hp: 600, maxHp: 600, morale: 80, quote: '「飛信隊的信嗎？就讓我輪虎雙刃領教你的斤兩！」' },
  { id: 'ch4_kanmei', name: '大將汗明', title: '楚國第一巨將', bossKey: 'ch4_kanmei', icon: 'boss', str: 98, int: 76, hp: 600, maxHp: 600, morale: 85, quote: '「老夫乃楚國至強大將汗明！擋路者盡數粉碎！」' },
  { id: 'ch7_houken', name: '武神龐煖', title: '趙國三大天・武神', bossKey: 'ch7_houken', icon: 'boss', str: 100, int: 68, hp: 600, maxHp: 600, morale: 88, quote: '「吾乃武神龐煖！凡人豈能阻擋求道之刃！」' },
  { id: 'ch8_riboku', name: '大將軍李牧', title: '天下總帥・趙國三大天', bossKey: 'ch8_riboku', icon: 'boss', str: 96, int: 99, hp: 600, maxHp: 600, morale: 90, quote: '「能站到老夫面前，已值得讚賞。來一較高下吧！」' }
];

function syncDuelAllyAvatar(challenger) {
  const bossSig = challenger ? resolveBossVisual(challenger) : null;
  const ltPreset = challenger && challenger.lieutenantPreset
    ? (allyRosterPresets[challenger.lieutenantPreset] || enemyRosterPresets[challenger.lieutenantPreset] || null)
    : null;
  const basePreset = bossSig
    ? getBossVoxelPreset(bossSig)
    : (ltPreset || (challenger && (allyRosterPresets[challenger.id] || enemyRosterPresets[challenger.id])));
  const preset = basePreset ? { ...basePreset, facing: -1 } : null;
  if (preset) {
    DOM.duelAllyIcon.classList.add('is-voxel');
    DOM.duelAllyIcon.style.borderColor = bossSig ? bossSig.frameColor : preset.palette.slotBorder;
    DOM.duelAllyIcon.style.background = bossSig && bossSig.slotBg ? bossSig.slotBg : '';
    const reuse = duelSprites.ally && !duelSprites.ally.destroyed &&
      duelSprites.ally.characterId === preset.id &&
      DOM.duelAllyIcon.contains(duelSprites.ally.canvas);
    if (!reuse) {
      if (duelSprites.ally) {
        duelSprites.ally.destroy();
        duelSprites.ally = null;
      }
      duelSprites.ally = new ShinVoxelSprite(DOM.duelAllyIcon, {
        characterId: preset.id,
        preset,
        size: 104,
        autoSize: true,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 3.25,
        maxBackingPx: 360
      });
    }
    shinSprites.duel = duelSprites.ally;
  } else {
    if (duelSprites.ally) {
      duelSprites.ally.destroy();
      duelSprites.ally = null;
    }
    shinSprites.duel = null;
    DOM.duelAllyIcon.classList.remove('is-voxel');
    DOM.duelAllyIcon.style.borderColor = '';
    DOM.duelAllyIcon.style.background = '';
    DOM.duelAllyIcon.innerHTML = PIXEL_ICONS[challenger?.icon] || PIXEL_ICONS.sword;
  }
}

function syncDuelEnemyAvatar(target) {
  const bossSig = target ? resolveBossVisual(target) : null;
  const ltPreset = target && target.lieutenantPreset
    ? (enemyRosterPresets[target.lieutenantPreset] || allyRosterPresets[target.lieutenantPreset] || null)
    : null;
  const basePreset = bossSig
    ? getBossVoxelPreset(bossSig)
    : (ltPreset || (target && (enemyRosterPresets[target.id] || allyRosterPresets[target.id])));
  const preset = basePreset ? { ...basePreset, facing: 1 } : null;
  if (DOM.duelEnemyIcon) {
    DOM.duelEnemyIcon.style.borderColor = bossSig ? bossSig.frameColor : '';
    DOM.duelEnemyIcon.style.boxShadow = bossSig ? `0 0 12px ${bossSig.frameColor}55` : '';
    DOM.duelEnemyIcon.style.background = bossSig && bossSig.slotBg ? bossSig.slotBg : '';
  }
  if (preset) {
    DOM.duelEnemyIcon.classList.add('is-voxel');
    const reuse = duelSprites.enemy && !duelSprites.enemy.destroyed &&
      duelSprites.enemy.characterId === preset.id &&
      DOM.duelEnemyIcon.contains(duelSprites.enemy.canvas);
    if (!reuse) {
      if (duelSprites.enemy) {
        duelSprites.enemy.destroy();
        duelSprites.enemy = null;
      }
      duelSprites.enemy = new ShinVoxelSprite(DOM.duelEnemyIcon, {
        characterId: preset.id,
        preset,
        size: 104,
        autoSize: true,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 3.25,
        maxBackingPx: 360
      });
    }
  } else {
    if (duelSprites.enemy) {
      duelSprites.enemy.destroy();
      duelSprites.enemy = null;
    }
    DOM.duelEnemyIcon.classList.remove('is-voxel');
    DOM.duelEnemyIcon.innerHTML = PIXEL_ICONS[target?.icon] || PIXEL_ICONS.boss;
  }
}

function canCancelDuel() {
  if (!duelState.active || duelState.locked || duelState.finished) return false;
  if (duelState.mode === 'pvp') return true;
  return duelState.round === 1 && !duelState.lastResult && duelState.playerWins === 0 && duelState.enemyWins === 0;
}

function cancelDuelModal() {
  if (!canCancelDuel()) return false;
  const wasBattle = duelState.mode === 'battle';
  RetroSFX.click();
  if (wasBattle) {
    duelState.usedCount = Math.max(0, duelState.usedCount - 1);
  }
  if (DOM.duelDialog && DOM.duelDialog.open) DOM.duelDialog.close();
  resetDuelState(false);
  if (state.gamePhase === 'battle') syncBattleBgmWithRage();
  else RetroSFX.setBgmMode(state.gamePhase === 'map' ? resolveMapBgmMode() : 'none');
  if (wasBattle) {
    updateCommandButtons();
    addLog('已取消一騎討，保留本場單挑次數。', 'sys');
  }
  return true;
}

function renderDuelModal() {
  if (!duelState.active) return;
  const { challenger, target } = getDuelFighters();
  if (!challenger || !target) return;

  const curLang = MuseCopy.getLang();
  const locDuelFighter = (u) => (!u ? '' : (curLang === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, curLang) : u.name)));
  const allyNameLoc = locDuelFighter(challenger);
  const enemyNameLoc = locDuelFighter(target);

  const v23T = getV23Text();
  const isPvp = duelState.mode === 'pvp';
  const is3v3 = isPvp && duelState.pvpFormat === '3v3';
  const enemyBossSig = !isPvp ? resolveBossVisual(target) : null;
  const locEnemyBossVis = enemyBossSig && typeof getLocBossVisual === 'function' ? getLocBossVisual(enemyBossSig, curLang) : null;
  const allyStrVal = Number.isFinite(duelState.challengerStr) ? duelState.challengerStr : challenger.str;
  const enemyStrVal = Number.isFinite(duelState.targetStr) ? duelState.targetStr : target.str;
  if (DOM.duelTitle) {
    setTextWithSword(
      DOM.duelTitle,
      is3v3 ? (v23T.duel3v3Title || '⚔ 3v3 車輪對決') : isPvp ? (v23T.duelPvpTitle || '⚔ 雙人一騎討') : (v23T.duelTitle || '⚔ 一騎討')
    );
  }
  if (DOM.duelAllyRoleTag) DOM.duelAllyRoleTag.textContent = isPvp ? '1P' : (v23T.duelAllyRole || '我將');
  if (DOM.duelEnemyRoleTag) {
    const cornerLoc = locEnemyBossVis ? locEnemyBossVis.cornerTag : (enemyBossSig ? enemyBossSig.cornerTag : '');
    DOM.duelEnemyRoleTag.textContent = isPvp
      ? '2P'
      : (enemyBossSig ? `${enemyBossSig.classIcon}${cornerLoc}` : (v23T.duelEnemyRole || '敵將'));
    DOM.duelEnemyRoleTag.style.borderColor = enemyBossSig ? enemyBossSig.frameColor : '';
    DOM.duelEnemyRoleTag.style.color = enemyBossSig ? enemyBossSig.frameColor : '';
  }

  DOM.duelRoundTag.textContent = duelState.finished
    ? (duelState.koWin ? (v23T.duelKoTag || 'KO 決勝') : (v23T.duelOverTag || '勝負已分'))
    : (v23T.duelRoundFmt || '第 {r} / {max} 合')
        .replace('{r}', String(duelState.round))
        .replace('{max}', String(duelState.maxRounds));
  const baseScore = is3v3
    ? `1P ${duelState.playerWins}:${duelState.enemyWins} 2P · KO ${duelState.pvpTeam1Wins}-${duelState.pvpTeam2Wins}`
    : isPvp
      ? `1P ${duelState.playerWins} : ${duelState.enemyWins} 2P`
      : `${v23T.duelAllyRole || '我'} ${duelState.playerWins} : ${duelState.enemyWins} ${v23T.duelEnemyRole || '敵'}`;
  DOM.duelScorePill.textContent = duelState.finished && duelState.koWin
    ? `KO · ${baseScore}`
    : baseScore;
  if (DOM.btnDuelCancel) {
    const allowCancel = canCancelDuel();
    DOM.btnDuelCancel.classList.toggle('hidden', !allowCancel);
    DOM.btnDuelCancel.textContent = isPvp ? (v23T.duelEnd || '✕ 結束') : (v23T.duelCancel || '✕ 取消');
    DOM.btnDuelCancel.title = isPvp ? (v23T.duelEnd || '✕ 結束') : (v23T.duelCancel || '✕ 取消');
  }

  renderDuelGauntletBar();

  syncDuelEnemyAvatar(target);
  DOM.duelEnemyName.textContent = enemyNameLoc;
  DOM.duelEnemyStr.textContent = `${v23T.duelStrTag || '武'} ${enemyStrVal}`;
  renderDuelDots(DOM.duelEnemyDots, duelState.enemyWins);
  renderDuelHpBar(DOM.duelEnemyHpFill, DOM.duelEnemyHpText, duelState.enemyHp, duelState.enemyMaxHp);

  syncDuelAllyAvatar(challenger);
  DOM.duelAllyName.textContent = allyNameLoc;
  DOM.duelAllyStr.textContent = `${v23T.duelStrTag || '武'} ${allyStrVal}`;
  renderDuelDots(DOM.duelAllyDots, duelState.playerWins);
  renderDuelHpBar(DOM.duelAllyHpFill, DOM.duelAllyHpText, duelState.playerHp, duelState.playerMaxHp);

  const enemyMoveObj = duelState.lastEnemyMove ? getLocDuelMove(duelState.lastEnemyMove) : null;
  const allyMoveObj = duelState.lastPlayerMove ? getLocDuelMove(duelState.lastPlayerMove) : null;
  const prevPrefix = v23T.duelPrevPrefix || '上一合：';
  const waitTxt = v23T.duelWait || '待命';

  DOM.duelEnemyMove.textContent = enemyMoveObj ? `${prevPrefix}${enemyMoveObj.locName}` : waitTxt;
  DOM.duelEnemyMove.className = `duel-move-badge ${enemyMoveObj ? enemyMoveObj.id : ''}`;
  DOM.duelAllyMove.textContent = allyMoveObj ? `${prevPrefix}${allyMoveObj.locName}` : waitTxt;
  DOM.duelAllyMove.className = `duel-move-badge ${allyMoveObj ? allyMoveObj.id : ''}`;

  DOM.duelEnemyQuote.textContent = typeof getLocDuelQuote === 'function' ? getLocDuelQuote(duelState.enemyQuote, curLang, target.id) : duelState.enemyQuote;
  DOM.duelAllyQuote.textContent = typeof getLocDuelQuote === 'function' ? getLocDuelQuote(duelState.allyQuote, curLang, challenger.id) : duelState.allyQuote;

  if (duelState.finished) {
    const koNote = duelState.koWin ? ' (KO)' : '';
    const pT = typeof getPText === 'function' ? getPText() : null;
    if (duelState.winner === 'player') {
      if (is3v3 && pT && pT.duel3v3ChampP1) {
        DOM.duelClashBadge.textContent = pT.duel3v3ChampP1
          .replace('{ally}', allyNameLoc)
          .replace('{s1}', String(duelState.pvpTeam1Wins))
          .replace('{s2}', String(duelState.pvpTeam2Wins));
      } else {
        DOM.duelClashBadge.textContent = (isPvp ? (v23T.duelResWinPvpFmt || '★ 1P {ally} 獲勝{ko}！') : (v23T.duelResWinBattleFmt || '★ 一騎討勝利{ko}！{ally} 擊潰 {enemy}！'))
          .replace('{ko}', koNote)
          .replace('{ally}', allyNameLoc)
          .replace('{enemy}', enemyNameLoc);
      }
      DOM.duelClashBadge.className = 'duel-clash-badge win';
    } else if (duelState.winner === 'enemy') {
      if (is3v3 && pT && pT.duel3v3ChampP2) {
        DOM.duelClashBadge.textContent = pT.duel3v3ChampP2
          .replace('{enemy}', enemyNameLoc)
          .replace('{s1}', String(duelState.pvpTeam1Wins))
          .replace('{s2}', String(duelState.pvpTeam2Wins));
      } else {
        DOM.duelClashBadge.textContent = (isPvp ? (v23T.duelResLosePvpFmt || '★ 2P {enemy} 獲勝{ko}！') : (v23T.duelResLoseBattleFmt || '✕ 一騎討敗陣{ko}！{ally} 不敵 {enemy}…'))
          .replace('{ko}', koNote)
          .replace('{ally}', allyNameLoc)
          .replace('{enemy}', enemyNameLoc);
      }
      DOM.duelClashBadge.className = 'duel-clash-badge lose';
    } else {
      DOM.duelClashBadge.textContent = v23T.duelResDraw || '＝ 旗鼓相當！雙方各退一步，平手收場';
      DOM.duelClashBadge.className = 'duel-clash-badge draw';
    }
  } else if (isPvp && duelState.pvpStage === 'p1') {
    DOM.duelClashBadge.textContent = (v23T.duelTurnP1Fmt || '【輪到 1P {name}】請暗中選擇本合招式！')
      .replace('{name}', allyNameLoc);
    DOM.duelClashBadge.className = 'duel-clash-badge win';
  } else if (isPvp && duelState.pvpStage === 'p2') {
    DOM.duelClashBadge.textContent = (v23T.duelTurnP2Fmt || '【輪到 2P {name}】請選擇招式正面交鋒！')
      .replace('{name}', enemyNameLoc);
    DOM.duelClashBadge.className = 'duel-clash-badge lose';
  } else if (duelState.lastResult === 'player') {
    DOM.duelClashBadge.textContent = (v23T.duelWinFmt || '{side}得勢！【{winMove}】壓制【{loseMove}】')
      .replace('{side}', isPvp ? '1P' : (v23T.duelAllyRole || '我方'))
      .replace('{winMove}', allyMoveObj ? allyMoveObj.locName : '')
      .replace('{loseMove}', enemyMoveObj ? enemyMoveObj.locName : '');
    DOM.duelClashBadge.className = 'duel-clash-badge win';
  } else if (duelState.lastResult === 'enemy') {
    DOM.duelClashBadge.textContent = (v23T.duelLoseFmt || '{side}佔優！【{winMove}】克制【{loseMove}】')
      .replace('{side}', isPvp ? '2P' : (v23T.duelEnemyRole || '敵將'))
      .replace('{winMove}', enemyMoveObj ? enemyMoveObj.locName : '')
      .replace('{loseMove}', allyMoveObj ? allyMoveObj.locName : '');
    DOM.duelClashBadge.className = 'duel-clash-badge lose';
  } else if (duelState.lastResult === 'draw') {
    DOM.duelClashBadge.textContent = (v23T.duelDrawFmt || '兵刃相交！【{move}】對撞，雙方互損！')
      .replace('{move}', allyMoveObj ? allyMoveObj.locName : '');
    DOM.duelClashBadge.className = 'duel-clash-badge draw';
  } else {
    DOM.duelClashBadge.textContent = v23T.duelClashIdle || '請擇一招式（出招前可按右上取消）・先勝兩合或歸零決勝';
    DOM.duelClashBadge.className = 'duel-clash-badge';
  }

  if (DOM.duelPassVeil) {
    DOM.duelPassVeil.classList.toggle('hidden', !(isPvp && duelState.pvpStage === 'pass' && !duelState.finished));
  }

  const visibleLogs = duelState.log.slice(-3);
  DOM.duelLogBox.innerHTML = visibleLogs
    .map((entry) => {
      const locLine = curLang === 'zh' ? entry.text : (typeof localizeGameLine === 'function' ? localizeGameLine(entry.text, curLang) : entry.text);
      return `<div class="duel-log-line ${entry.type}">${locLine}</div>`;
    })
    .join('');

  renderDuelControls();
}

function openDuelModal() {
  const status = getDuelEntryStatus();
  if (!status.canStart) return;

  closeDrawer(false);
  const { challenger, target } = status;

  duelState.active = true;
  duelState.mode = 'battle';
  duelState.pvpFormat = '1v1';
  duelState.pvpP1Queue = [];
  duelState.pvpP2Queue = [];
  duelState.pvpP1Idx = 0;
  duelState.pvpP2Idx = 0;
  duelState.pvpTeam1Wins = 0;
  duelState.pvpTeam2Wins = 0;
  duelState.pvpStage = 'p1';
  duelState.pvpP1Move = null;
  duelState.pvpP1Unit = null;
  duelState.pvpP2Unit = null;
  duelState.challengerId = challenger.id;
  duelState.targetId = target.id;
  duelState.challengerStr = challenger.str;
  duelState.targetStr = target.str;
  duelState.koWin = false;
  duelState.round = 1;
  duelState.maxRounds = DUEL_CONFIG.maxRounds;
  duelState.playerWins = 0;
  duelState.enemyWins = 0;
  duelState.log = [];
  duelState.locked = false;
  duelState.usedCount += 1;
  duelState.playerHp = challenger.hp;
  duelState.playerMaxHp = challenger.maxHp;
  duelState.enemyHp = target.hp;
  duelState.enemyMaxHp = target.maxHp;
  duelState.lastPlayerMove = null;
  duelState.lastEnemyMove = null;
  duelState.lastResult = null;
  duelState.finished = false;
  duelState.winner = null;
  duelState.rewardHpApplied = false;
  const rawAllyOpen = DUEL_CONFIG.lines.open.ally[challenger.id] || DUEL_CONFIG.lines.open.ally.default;
  duelState.allyQuote = String(rawAllyOpen || '').replace(/\{target\}/g, target.name || '敵將');
  duelState.enemyQuote = DUEL_CONFIG.lines.open.enemy[target.id] || DUEL_CONFIG.lines.open.enemy.default;
  prepareDuelTelegraph();

  pushDuelLog(`${challenger.name} (STR ${duelState.challengerStr}) vs ${target.name} (STR ${duelState.targetStr})`, 'sys');
  RetroSFX.setBgmMode('duel', { triggerGong: true });

  updateCommandButtons();
  renderDuelModal();
  if (!DOM.duelDialog.open) DOM.duelDialog.showModal();
  if (duelSprites.ally) duelSprites.ally.resize();
  if (duelSprites.enemy) duelSprites.enemy.resize();
}

function buildPvpFighterUnit(id, fallbackUnit) {
  const allStats = [...getAllStandardAllyDefs(), V2_CONFIG.oukiUnit, ...GAME_CONFIG.enemies, ...PVP_NAMED_GENERALS];
  const base = allStats.find((u) => u.id === id) || fallbackUnit || GAME_CONFIG.allies[0];
  return { ...base, hp: 600, maxHp: 600 };
}

function openPvpDuelModal(p1OrTeam, p2OrTeam, format = '1v1') {
  const is3v3 = format === '3v3' || (Array.isArray(p1OrTeam) && p1OrTeam.length > 1);
  const p1Ids = Array.isArray(p1OrTeam) ? p1OrTeam.slice(0, 3) : [p1OrTeam || 'shin'];
  const p2Ids = Array.isArray(p2OrTeam) ? p2OrTeam.slice(0, 3) : [p2OrTeam || 'bakukoshin'];
  const q1 = p1Ids.map((id) => buildPvpFighterUnit(id, GAME_CONFIG.allies[0]));
  const q2 = p2Ids.map((id) => buildPvpFighterUnit(id, GAME_CONFIG.enemies[0]));
  const base1 = q1[0];
  const base2 = q2[0];

  duelState.active = true;
  duelState.mode = 'pvp';
  duelState.pvpFormat = is3v3 ? '3v3' : '1v1';
  duelState.pvpP1Queue = q1;
  duelState.pvpP2Queue = q2;
  duelState.pvpP1Idx = 0;
  duelState.pvpP2Idx = 0;
  duelState.pvpTeam1Wins = 0;
  duelState.pvpTeam2Wins = 0;
  duelState.pvpStage = 'p1';
  duelState.pvpP1Move = null;
  duelState.pvpP1Unit = base1;
  duelState.pvpP2Unit = base2;
  duelState.challengerStr = base1.str;
  duelState.targetStr = base2.str;
  duelState.koWin = false;
  duelState.telegraphMove = null;
  duelState.challengerId = base1.id;
  duelState.targetId = base2.id;
  duelState.round = 1;
  duelState.maxRounds = DUEL_CONFIG.maxRounds;
  duelState.playerWins = 0;
  duelState.enemyWins = 0;
  duelState.log = [];
  duelState.locked = false;
  duelState.playerHp = base1.hp;
  duelState.playerMaxHp = base1.maxHp;
  duelState.enemyHp = base2.hp;
  duelState.enemyMaxHp = base2.maxHp;
  duelState.lastPlayerMove = null;
  duelState.lastEnemyMove = null;
  duelState.lastResult = null;
  duelState.finished = false;
  duelState.winner = null;
  duelState.allyQuote = base1.quote || V2_CONFIG.codexBios[base1.id]?.quote || '「1P 參戰！」';
  duelState.enemyQuote = base2.quote || V2_CONFIG.codexBios[base2.id]?.quote || '「2P 接招！」';

  const tagPrefix = is3v3 ? '[3v3]' : '[1v1]';
  pushDuelLog(`${tagPrefix} [1P]${base1.name} (${base1.str}) vs [2P]${base2.name} (${base2.str})!`, 'sys');
  RetroSFX.setBgmMode('duel', { triggerGong: true });
  renderDuelModal();
  if (!DOM.duelDialog.open) DOM.duelDialog.showModal();
  if (duelSprites.ally) duelSprites.ally.resize();
  if (duelSprites.enemy) duelSprites.enemy.resize();
}

async function handleDuelMove(moveId) {
  if (!duelState.active || duelState.locked || duelState.finished) return;
  if (duelState._unlockAtMs && Date.now() < duelState._unlockAtMs) return;

  const { challenger, target } = getDuelFighters();
  if (!challenger || !target) return;
  const curLang = MuseCopy.getLang();
  const locMoveName = (u) => (!u ? '' : (curLang === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, curLang) : u.name)));
  const allyLocName = locMoveName(challenger);
  const enemyLocName = locMoveName(target);
  const v23T = getV23Text();
  const isPvp = duelState.mode === 'pvp';
  const is3v3 = isPvp && duelState.pvpFormat === '3v3';
  const allyTag = isPvp ? `[1P]${challenger.name}` : challenger.name;
  const enemyTag = isPvp ? `[2P]${target.name}` : target.name;
  const allyStr = Number.isFinite(duelState.challengerStr) ? duelState.challengerStr : challenger.str;
  const enemyStr = Number.isFinite(duelState.targetStr) ? duelState.targetStr : target.str;

  // 雙人熱座模式：1P 選完後先切交接遮罩，並設 450ms 防連點保護，等 2P 接手選完再同時開牌！
  if (isPvp) {
    if (duelState.pvpStage === 'p1') {
      RetroSFX.click();
      duelState.pvpP1Move = moveId;
      duelState.pvpStage = 'pass';
      if (duelState._passArmTimer) {
        clearTimeout(duelState._passArmTimer);
        duelState._passArmTimer = null;
      }
      if (DOM.duelPassBadge) {
        DOM.duelPassBadge.textContent = (v23T.duelPassBadgeFmt || '🤝 第 {r} 合・親子／好友交接')
          .replace('{r}', String(duelState.round));
      }
      if (DOM.duelPassTitle) {
        DOM.duelPassTitle.textContent = (v23T.duelPassTitleFmt || '[密] 1P {name} 已密選招式！')
          .replace('{name}', allyLocName);
      }
      if (DOM.duelPassDesc) {
        DOM.duelPassDesc.textContent = (v23T.duelPassDescFmt || '請把畫面交給 2P（{name}），別偷看喔！準備好後按下按鈕出招！')
          .replace('{name}', enemyLocName);
      }
      if (DOM.btnDuelPassReady) {
        DOM.btnDuelPassReady.disabled = true;
        DOM.btnDuelPassReady.textContent = (v23T.duelPassWaitFmt || '請遞給 2P（{name}）…')
          .replace('{name}', enemyLocName);
        duelState._passArmTimer = setTimeout(() => {
          duelState._passArmTimer = null;
          if (duelState.active && duelState.mode === 'pvp' && duelState.pvpStage === 'pass' && DOM.btnDuelPassReady) {
            const curV23T = getV23Text();
            const l2 = MuseCopy.getLang();
            const e2Name = l2 === 'zh' ? target.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(target.name, l2) : target.name);
            DOM.btnDuelPassReady.disabled = false;
            DOM.btnDuelPassReady.textContent = (curV23T.duelPassReadyFmt || '▸ 我是 2P（{name}）・開始選招')
              .replace('{name}', e2Name);
          }
        }, 450);
      }
      renderDuelModal();
      return;
    }
    if (duelState.pvpStage !== 'p2') return;
  }

  const sessionId = state.sessionId;
  duelState.locked = true;
  renderDuelControls();

  const playerMove = getLocDuelMove(isPvp ? duelState.pvpP1Move : moveId);
  const enemyMove = isPvp
    ? getLocDuelMove(moveId)
    : getLocDuelMove((duelState.telegraphMove || pickDuelEnemyMove()).id);
  const mult = DUEL_CONFIG.multipliers;

  let outcome = 'draw';
  if (playerMove.beats === enemyMove.id) outcome = 'player';
  else if (enemyMove.beats === playerMove.id) outcome = 'enemy';

  const allyMod = 1 + clamp((allyStr - enemyStr) * mult.strDiffWeight, -mult.strDiffClamp, mult.strDiffClamp);
  const enemyMod = 1 + clamp((enemyStr - allyStr) * mult.strDiffWeight, -mult.strDiffClamp, mult.strDiffClamp);
  const variance = randRange(mult.varianceMin, mult.varianceMax);
  const diff = getDifficultyCfg();
  const dailyMod = duelState.mode === 'battle' ? getActiveDailyModifier() : null;
  const dailyDuelMult = (dailyMod && dailyMod.duelMult) ? dailyMod.duelMult : 1;

  let enemyDmg = 0;
  let playerDmg = 0;

  if (outcome === 'player') {
    enemyDmg = Math.max(mult.minWinDamage, Math.round(allyStr * mult.baseDamageScale * allyMod * mult.win * variance * dailyDuelMult));
    duelState.enemyHp = Math.max(0, duelState.enemyHp - enemyDmg);
    duelState.playerWins += 1;
    RetroSFX.playDuelStrike(playerMove.id, 'player');
    RetroSFX.playDuelHit(true, 0.065);
    DuelVfxEngine.burst('player_win');
    if (typeof triggerDuelClashFx === 'function') triggerDuelClashFx('player', `[${playerMove.locName}] -${enemyDmg}`);
    if (typeof VoiceAnnouncer !== 'undefined' && VoiceAnnouncer.speakDuel) {
      VoiceAnnouncer.speakDuel(playerMove.id, 'player', challenger.name);
    }
    triggerScreenShake();
    triggerHaptic([26, 20, 36]);
    triggerDuelCardAnim(DOM.duelAllyCard, 'is-lunge-up', 260);
    triggerDuelCardAnim(DOM.duelEnemyCard, 'is-crit-hit', 420);
    if (duelSprites.ally && !duelSprites.ally.destroyed) duelSprites.ally.setAnimState('attack');
    if (duelSprites.enemy && !duelSprites.enemy.destroyed) duelSprites.enemy.setAnimState('hit');
    pushDuelLog(
      `R.${duelState.round}: ${allyTag} [${playerMove.locName}] > [${enemyMove.locName}], ${enemyTag} -${enemyDmg}${dailyDuelMult > 1 ? ' (×1.35)' : ''}`,
      'win'
    );
  } else if (outcome === 'enemy') {
    const dmgScale = duelState.mode === 'battle'
      ? (state.battleContext === 'daily' ? (state.dailyTrialTier === 'shura' ? 1.35 : 1.15) : diff.enemyDmgMult)
      : 1;
    playerDmg = Math.max(mult.minWinDamage, Math.round(enemyStr * mult.baseDamageScale * enemyMod * mult.win * variance * dmgScale));
    duelState.playerHp = Math.max(0, duelState.playerHp - playerDmg);
    duelState.enemyWins += 1;
    RetroSFX.playDuelStrike(enemyMove.id, 'enemy');
    RetroSFX.playDuelHit(false, 0.065);
    DuelVfxEngine.burst('enemy_win');
    if (typeof triggerDuelClashFx === 'function') triggerDuelClashFx('enemy', `[${enemyMove.locName}] -${playerDmg}`);
    if (typeof VoiceAnnouncer !== 'undefined' && VoiceAnnouncer.speakDuel) {
      VoiceAnnouncer.speakDuel(enemyMove.id, 'enemy', target.name);
    }
    triggerHaptic(24);
    triggerDuelCardAnim(DOM.duelEnemyCard, 'is-lunge-down', 260);
    triggerDuelCardAnim(DOM.duelAllyCard, 'is-hit', 360);
    if (duelSprites.ally && !duelSprites.ally.destroyed) duelSprites.ally.setAnimState('hit');
    if (duelSprites.enemy && !duelSprites.enemy.destroyed) duelSprites.enemy.setAnimState('attack');
    pushDuelLog(
      `R.${duelState.round}: ${enemyTag} [${enemyMove.locName}] > [${playerMove.locName}], ${allyTag} -${playerDmg}`,
      'lose'
    );
  } else {
    enemyDmg = Math.max(mult.minDrawDamage, Math.round(allyStr * mult.baseDamageScale * mult.draw * variance * dailyDuelMult));
    playerDmg = Math.max(mult.minDrawDamage, Math.round(enemyStr * mult.baseDamageScale * mult.draw * variance));
    duelState.enemyHp = Math.max(0, duelState.enemyHp - enemyDmg);
    duelState.playerHp = Math.max(0, duelState.playerHp - playerDmg);
    RetroSFX.playDuelStrike(playerMove.id, 'draw');
    RetroSFX.duelClash();
    DuelVfxEngine.burst('clash');
    if (typeof triggerDuelClashFx === 'function') triggerDuelClashFx('draw', `[${playerMove.locName}]`);
    if (typeof VoiceAnnouncer !== 'undefined' && VoiceAnnouncer.speakDuel) {
      VoiceAnnouncer.speakDuel(playerMove.id, 'draw', '');
    }
    triggerHaptic(18);
    triggerDuelCardAnim(DOM.duelEnemyCard, 'is-hit', 340);
    triggerDuelCardAnim(DOM.duelAllyCard, 'is-hit', 340);
    if (duelSprites.ally && !duelSprites.ally.destroyed) duelSprites.ally.setAnimState('attack');
    if (duelSprites.enemy && !duelSprites.enemy.destroyed) duelSprites.enemy.setAnimState('attack');
    setTimeout(() => {
      if (duelState.active && duelSprites.ally && !duelSprites.ally.destroyed) {
        duelSprites.ally.setAnimState('hit');
      }
      if (duelState.active && duelSprites.enemy && !duelSprites.enemy.destroyed) {
        duelSprites.enemy.setAnimState('hit');
      }
    }, 210);
    pushDuelLog(
      `R.${duelState.round}: [${playerMove.locName}] CLASH! ${enemyTag} -${enemyDmg} / ${allyTag} -${playerDmg}`,
      'draw'
    );
  }

  duelState.lastPlayerMove = playerMove.id;
  duelState.lastEnemyMove = enemyMove.id;
  duelState.lastResult = outcome;
  duelState.allyQuote = DUEL_CONFIG.lines.clash[playerMove.id];
  duelState.enemyQuote = DUEL_CONFIG.lines.clash[enemyMove.id];
  renderDuelModal();

  await sleep(DUEL_CONFIG.resolveDelayMs);
  if (sessionId !== state.sessionId || !duelState.active) return;

  const enemyKo = duelState.enemyHp <= 0;
  const playerKo = duelState.playerHp <= 0;
  const reachedWinCap = duelState.playerWins >= DUEL_CONFIG.winsNeeded || duelState.enemyWins >= DUEL_CONFIG.winsNeeded;
  const reachedMaxRound = duelState.round >= duelState.maxRounds;

  if (enemyKo || playerKo || reachedWinCap || reachedMaxRound) {
    let winner = 'draw';
    let koWin = false;
    if (enemyKo && !playerKo) { winner = 'player'; koWin = true; }
    else if (playerKo && !enemyKo) { winner = 'enemy'; koWin = true; }
    else if (enemyKo && playerKo) winner = 'draw';
    else if (duelState.playerWins > duelState.enemyWins) winner = 'player';
    else if (duelState.enemyWins > duelState.playerWins) winner = 'enemy';

    // 提案 Q3：2P 熱座 3v3 車輪戰換陣邏輯（勝者帶殘血＋150 喘息回復續戰下一將！）
    if (is3v3) {
      if (winner === 'player') {
        duelState.pvpTeam1Wins += 1;
        duelState.pvpP2Idx += 1;
        duelState.playerHp = clamp(duelState.playerHp + 150, 150, duelState.playerMaxHp);
      } else if (winner === 'enemy') {
        duelState.pvpTeam2Wins += 1;
        duelState.pvpP1Idx += 1;
        duelState.enemyHp = clamp(duelState.enemyHp + 150, 150, duelState.enemyMaxHp);
      } else {
        duelState.pvpP1Idx += 1;
        duelState.pvpP2Idx += 1;
      }

      const hasNextP1 = duelState.pvpP1Idx < duelState.pvpP1Queue.length;
      const hasNextP2 = duelState.pvpP2Idx < duelState.pvpP2Queue.length;

      if (hasNextP1 && hasNextP2) {
        const next1 = duelState.pvpP1Queue[duelState.pvpP1Idx];
        const next2 = duelState.pvpP2Queue[duelState.pvpP2Idx];
        const p1Swapped = duelState.pvpP1Unit !== next1;
        const p2Swapped = duelState.pvpP2Unit !== next2;
        duelState.pvpP1Unit = next1;
        duelState.pvpP2Unit = next2;
        duelState.challengerId = next1.id;
        duelState.targetId = next2.id;
        duelState.challengerStr = next1.str;
        duelState.targetStr = next2.str;
        if (p1Swapped) { duelState.playerHp = next1.maxHp; duelState.playerMaxHp = next1.maxHp; }
        if (p2Swapped) { duelState.enemyHp = next2.maxHp; duelState.enemyMaxHp = next2.maxHp; }
        duelState.round = 1;
        duelState.playerWins = 0;
        duelState.enemyWins = 0;
        duelState.lastPlayerMove = null;
        duelState.lastEnemyMove = null;
        duelState.lastResult = null;
        duelState.pvpStage = 'p1';
        duelState.pvpP1Move = null;
        duelState.locked = false;
        duelState._unlockAtMs = Date.now() + 260;
        duelState.allyQuote = next1.quote || V2_CONFIG.codexBios[next1.id]?.quote || '「1P 參戰！」';
        duelState.enemyQuote = next2.quote || V2_CONFIG.codexBios[next2.id]?.quote || '「2P 接招！」';
        RetroSFX.formation();
        DuelVfxEngine.burst('swap');
        pushDuelLog(`⚡ [3v3 SWAP] [1P]${next1.name} (${duelState.playerHp}) vs [2P]${next2.name} (${duelState.enemyHp})!`, 'sys');
        renderDuelModal();
        if (duelSprites.ally) duelSprites.ally.resize();
        if (duelSprites.enemy) duelSprites.enemy.resize();
        return;
      }

      // 3v3 全員分出勝負：判定總冠軍
      const p1Rem = Math.max(0, duelState.pvpP1Queue.length - duelState.pvpP1Idx);
      const p2Rem = Math.max(0, duelState.pvpP2Queue.length - duelState.pvpP2Idx);
      winner = p1Rem > p2Rem ? 'player' : p2Rem > p1Rem ? 'enemy' : 'draw';
    }

    duelState.finished = true;
    duelState.winner = winner;
    duelState.koWin = koWin;
    duelState.locked = false;
    duelState.rewardHpApplied = false;

    // v62 P2-3：單挑勝負確定當下即刻結算勝負追加兵力損益，讓結算視窗 HP 與返回戰場後 100% 精準一致
    if (duelState.mode === 'battle') {
      const rwKeyNow = winner === 'player' ? 'win' : winner === 'enemy' ? 'lose' : 'draw';
      const rwNow = DUEL_CONFIG.rewards[rwKeyNow] || { challengerHpDelta: 0, targetHpDelta: 0 };
      const minAllyEnd = winner === 'player' ? 1 : 0;
      const minEnemyEnd = winner === 'enemy' ? 1 : 0;
      duelState.playerHp = clamp(duelState.playerHp + (rwNow.challengerHpDelta || 0), minAllyEnd, duelState.playerMaxHp);
      duelState.enemyHp = clamp(duelState.enemyHp + (rwNow.targetHpDelta || 0), minEnemyEnd, duelState.enemyMaxHp);
      duelState.rewardHpApplied = true;
    }

    // 單挑結算觸發收尾鑼＋爆發粒子＋語音播報
    RetroSFX.playDuelStrike('finish', winner);
    DuelVfxEngine.burst('ko');
    if (typeof VoiceAnnouncer !== 'undefined' && VoiceAnnouncer.speakDuel) {
      VoiceAnnouncer.speakDuel('finish', winner, winner === 'player' ? challenger.name : winner === 'enemy' ? target.name : '');
    }

    const koText = koWin ? ' (KO)' : '';
    const hpSyncTag = duelState.mode === 'battle'
      ? ` ｜ ${challenger.name} HP ${duelState.playerHp} / ${target.name} HP ${duelState.enemyHp}`
      : '';
    if (winner === 'player') {
      duelState.allyQuote = DUEL_CONFIG.lines.finish.playerWin.ally;
      duelState.enemyQuote = DUEL_CONFIG.lines.finish.playerWin.enemy;
      pushDuelLog(`★ ${allyTag} WIN${koText}!${hpSyncTag}`, 'win');
      RetroSFX.victory(0.28);
    } else if (winner === 'enemy') {
      duelState.allyQuote = DUEL_CONFIG.lines.finish.enemyWin.ally;
      duelState.enemyQuote = DUEL_CONFIG.lines.finish.enemyWin.enemy;
      pushDuelLog(`★ ${enemyTag} WIN${koText}!${hpSyncTag}`, 'lose');
      RetroSFX.defeat(0.28);
    } else {
      duelState.allyQuote = DUEL_CONFIG.lines.finish.draw.ally;
      duelState.enemyQuote = DUEL_CONFIG.lines.finish.draw.enemy;
      pushDuelLog(`＝ DRAW!${hpSyncTag}`, 'draw');
      RetroSFX.formation(0.28);
    }

    renderDuelModal();
    DOM.btnDuelFinish.focus();
  } else {
    duelState.round += 1;
    duelState.pvpStage = 'p1';
    duelState.pvpP1Move = null;
    prepareDuelTelegraph();
    duelState.locked = false;
    duelState._unlockAtMs = Date.now() + 260;
    renderDuelModal();
  }
}

async function settleAndCloseDuel() {
  if (!duelState.active || !duelState.finished || duelState.locked) return;

  duelState.locked = true;
  const wasPvp = duelState.mode === 'pvp';

  if (wasPvp) {
    v2Progress.pvpPlayed = true;
    unlockSticker('great_general', false);
    saveV2Meta();
    if (DOM.duelDialog.open) DOM.duelDialog.close();
    resetDuelState(false);
    if (state.gamePhase === 'battle') syncBattleBgmWithRage();
    else RetroSFX.setBgmMode(state.gamePhase === 'map' ? resolveMapBgmMode() : 'none');
    refreshTitleSaveState();
    return;
  }

  const sessionId = state.sessionId;
  const challenger = getUnitById(duelState.challengerId);
  const target = getUnitById(duelState.targetId);
  const winner = duelState.winner;
  const rewardKey = winner === 'player' ? 'win' : winner === 'enemy' ? 'lose' : 'draw';
  const reward = DUEL_CONFIG.rewards[rewardKey];
  const finalPlayerWins = duelState.playerWins;
  const finalEnemyWins = duelState.enemyWins;
  const duelEndAllyHp = duelState.playerHp;
  const duelEndEnemyHp = duelState.enemyHp;
  const hpAlreadySettled = Boolean(duelState.rewardHpApplied);

  if (winner === 'player' && state.battleContext !== 'daily' && state.battleContext !== 'boss_rush' && state.battleContext !== 'squad_vs') {
    const isEggDuel = Boolean(
      (challenger && challenger.id === 'ouki') ||
      state.battleUsedEasterEgg ||
      state.allies.some((a) => a.id === 'ouki')
    );
    if (!v2Progress.standardStats) v2Progress.standardStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
    if (!v2Progress.bonusStats) v2Progress.bonusStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
    if (isEggDuel) {
      v2Progress.bonusStats.duelWins += 1;
      v2Progress.usedEasterEgg = true;
    } else {
      v2Progress.standardStats.duelWins += 1;
    }
    v2Progress.duelWinsTotal = Math.max(
      v2Progress.duelWinsTotal + 1,
      v2Progress.standardStats.duelWins + v2Progress.bonusStats.duelWins
    );
    saveV2Meta();
    if (v2Progress.duelWinsTotal >= 2) unlockSticker('duel_master', true);
  }

  if (challenger && target) {
    const beforeAllyHp = challenger.hp;
    const beforeEnemyHp = target.hp;
    const allyDelta = hpAlreadySettled ? 0 : reward.challengerHpDelta;
    const enemyDelta = hpAlreadySettled ? 0 : reward.targetHpDelta;

    let brokeShield = false;
    if (winner === 'player') {
      challenger.hp = clamp(duelEndAllyHp + allyDelta, 1, challenger.maxHp);
      target.hp = clamp(duelEndEnemyHp + enemyDelta, 0, target.maxHp);
      if (target.bossShieldActive) {
        target.bossShieldActive = false;
        target.bossShieldHitsLeft = 0;
        target.bossShieldBrokenRound = state.round;
        brokeShield = true;
      }
      if (typeof BondComboSystem !== 'undefined') BondComboSystem.addGauge(30);
      if (typeof BattleMvpAndTitles !== 'undefined') {
        BattleMvpAndTitles.recordDamage(challenger, Math.max(0, beforeEnemyHp - target.hp), {
          shieldBroken: brokeShield,
          killed: target.hp === 0
        });
      }
    } else if (winner === 'enemy') {
      challenger.hp = clamp(duelEndAllyHp + allyDelta, 0, challenger.maxHp);
      target.hp = clamp(duelEndEnemyHp + enemyDelta, 1, target.maxHp);
    } else {
      challenger.hp = clamp(duelEndAllyHp + allyDelta, 0, challenger.maxHp);
      target.hp = clamp(duelEndEnemyHp + enemyDelta, 0, target.maxHp);
    }

    if (challenger.hp > 0) adjustMorale(challenger, reward.challengerMorale);
    state.allies.forEach((a) => {
      if (a.hp > 0 && a.id !== challenger.id) adjustMorale(a, reward.allyTeamMorale);
    });

    if (target.hp > 0) adjustMorale(target, reward.targetMorale);
    state.enemies.forEach((e) => {
      if (e.hp > 0 && e.id !== target.id) adjustMorale(e, reward.enemyTeamMorale);
    });

    const allyHpDiff = challenger.hp - beforeAllyHp;
    const enemyHpDiff = target.hp - beforeEnemyHp;
    const outcomeLabel = winner === 'player' ? '勝' : winner === 'enemy' ? '敗' : '平';
    const logType = winner === 'player' ? 'crit' : winner === 'enemy' ? 'enemy' : 'sys';

    // v62 P3：先印單挑勝負與兵力變動，再印破盾／斷招／主將陣亡潰散，確保戰報時序清晰
    addLog(
      `【一騎討・${outcomeLabel}】${challenger.name} vs ${target.name}（${finalPlayerWins}:${finalEnemyWins}）｜${challenger.name} 兵力 ${beforeAllyHp}→${challenger.hp}、${target.name} 兵力 ${beforeEnemyHp}→${target.hp}，全軍士氣變動！`,
      logType
    );
    if (brokeShield) {
      addLog(`💥 【一騎討破盾】${challenger.name} 單挑勝出，直接擊碎 ${target.name} 的鐵壁護盾！`, 'crit');
    }
    if (winner === 'player' && target.hp > 0 && typeof EnemyIntentSystem !== 'undefined') {
      EnemyIntentSystem.tryInterrupt(target, `${challenger.name}・一騎討勝出`, challenger);
    }

    if (target.hp === 0) {
      addLog(`${target.name} 在一騎討中重創潰散，退出戰線！`, 'crit');
      state.enemies.forEach((e) => {
        if (e.hp > 0) adjustMorale(e, -GAME_CONFIG.combat.moraleLossOnAllyFall);
      });
      handleBossFallCollapse(target);
      ensureValidLockedTarget();
    }
    if (challenger.hp === 0) {
      addLog(`${challenger.name} 在一騎討中力竭退場！`, 'enemy');
      state.allies.forEach((a) => {
        if (a.hp > 0) adjustMorale(a, -GAME_CONFIG.combat.moraleLossOnAllyFall);
      });
    }

    if (DOM.duelDialog.open) DOM.duelDialog.close();
    resetDuelState(false);

    if (winner === 'player' && typeof BattleCutin !== 'undefined') {
      BattleCutin.show({
        charId: challenger.id,
        sub: `一騎討大勝（${finalPlayerWins}:${finalEnemyWins}）・士氣激昂！`,
        theme: 'gold',
        force: true
      });
    }
    triggerCenterFx(
      winner === 'player' ? '單挑大勝！' : winner === 'enemy' ? '單挑受挫' : '單挑平手',
      winner === 'player' ? 'crit' : winner === 'enemy' ? 'debuff' : 'form'
    );
    const enemyRowSprite = enemyRowSprites.get(target.id);
    if (enemyHpDiff < 0) {
      triggerUnitAnimation(target.id, winner === 'player' ? 'is-crit-hit' : 'is-hit', 420);
      spawnFloatingText(target.id, `${enemyHpDiff}`, winner === 'player' ? 'crit' : 'dmg');
      if (enemyRowSprite && !enemyRowSprite.destroyed) enemyRowSprite.setAnimState('hit');
    } else if (winner === 'enemy' && enemyRowSprite && !enemyRowSprite.destroyed) {
      enemyRowSprite.setAnimState('attack');
    }
    const rowSprite = allyRowSprites.get(challenger.id);
    if (allyHpDiff < 0) {
      triggerUnitAnimation(challenger.id, 'is-hit', 360);
      spawnFloatingText(challenger.id, `${allyHpDiff}`, 'dmg');
      if (rowSprite && !rowSprite.destroyed) rowSprite.setAnimState('hit');
    } else if (allyHpDiff > 0) {
      triggerUnitAnimation(challenger.id, 'is-healed', 420);
      spawnFloatingText(challenger.id, `+${allyHpDiff}`, 'heal');
      if (winner === 'player' && rowSprite && !rowSprite.destroyed) rowSprite.setAnimState('attack');
    }

    if (!state.actedAllyIds.includes(challenger.id)) {
      state.actedAllyIds.push(challenger.id);
    }
  } else {
    if (DOM.duelDialog.open) DOM.duelDialog.close();
    resetDuelState(false);
  }

  if (checkBattleOutcome()) return;

  syncBattleBgmWithRage();
  const hasMoreAllies = advanceActiveAllyCursor();
  saveProgress(true);
  renderAll();

  if (!hasMoreAllies) {
    state.isResolving = true;
    updateCommandButtons();
    await sleep(getBattleDelay(420));
    if (sessionId !== state.sessionId) return;
    await runEnemyPhase(sessionId);
  } else if (v2Prefs.autoBattle) {
    scheduleAutoTurn();
  }
}

/* =======================================================================
   十、DOM 差量渲染
   ======================================================================= */
function buildUnitRowsOnce() {
  destroyShinRowSprite();
  DOM.enemyList.innerHTML = '';
  DOM.allyList.innerHTML = '';

  state.enemies.forEach((unit, idx) => {
    const unitId = unit.id;
    const row = createUnitRowElement(unit);
    row.addEventListener('click', () => {
      const liveUnit = getUnitById(unitId);
      if (!liveUnit || liveUnit.hp <= 0) return;
      state.lockedTargetId = unitId;
      RetroSFX.target();
      BattleTutorial.onTargetSelected();
      renderUnitsStateOnly();
      updateHeaderAndHints();
      updateCommandButtons();
    });
    DOM.enemyList.appendChild(row);
    const bossSig = resolveBossVisual(unit);
    const ltPreset = !bossSig && unit.lieutenantPreset
      ? (enemyRosterPresets[unit.lieutenantPreset] || allyRosterPresets[unit.lieutenantPreset])
      : null;
    const basePreset = bossSig ? getBossVoxelPreset(bossSig) : (ltPreset || enemyRosterPresets[unitId]);
    const preset = basePreset ? { ...basePreset, facing: -1 } : null;
    if (preset) {
      const slot = row.querySelector(`[data-voxel-slot="${unitId}-row"]`);
      if (slot) {
        slot.style.borderColor = bossSig ? bossSig.frameColor : preset.palette.slotBorder;
        slot.style.background = bossSig && bossSig.slotBg ? bossSig.slotBg : preset.palette.slotBg;
        const sprite = new ShinVoxelSprite(slot, {
          characterId: preset.id,
          preset,
          size: 44,
          autoSize: false,
          variant: 'row',
          supersample: 1.25,
          maxScale: 1.75,
          maxBackingPx: 72,
          fpsLimit: 12,
          phaseOffsetMs: 11 + idx * 19
        });
        enemyRowSprites.set(unitId, sprite);
        if (bossSig) {
          const emblem = document.createElement('span');
          emblem.className = 'boss-slot-emblem';
          emblem.title = bossSig.unitClass;
          emblem.textContent = bossSig.classIcon;
          slot.appendChild(emblem);
        }
      }
    }
  });

  state.allies.forEach((unit, idx) => {
    const unitId = unit.id;
    const row = createUnitRowElement(unit);
    row.addEventListener('click', () => {
      toggleAllyLinePos(unitId);
    });
    DOM.allyList.appendChild(row);
    const basePreset = allyRosterPresets[unit.id];
    const preset = basePreset ? { ...basePreset, facing: 1 } : null;
    if (preset) {
      const slot = row.querySelector(`[data-voxel-slot="${unit.id}-row"]`);
      if (slot) {
        slot.style.borderColor = preset.palette.slotBorder;
        slot.style.background = preset.palette.slotBg;
        const sprite = new ShinVoxelSprite(slot, {
          characterId: preset.id,
          preset,
          size: 44,
          autoSize: false,
          variant: 'row',
          supersample: 1.25,
          maxScale: 1.75,
          maxBackingPx: 72,
          fpsLimit: 12,
          phaseOffsetMs: idx * 23
        });
        allyRowSprites.set(unit.id, sprite);
        if (unit.id === 'shin') shinSprites.row = sprite;
      }
    }
  });

  ensureHudStrategistSprite();
}

function createUnitRowElement(unit) {
  const row = document.createElement('div');
  const bossSig = unit.side === 'enemy' ? resolveBossVisual(unit) : null;
  const isLt = unit.side === 'enemy' && !bossSig && Boolean(unit.isLieutenant);
  row.className = `unit-row ${unit.side === 'enemy' ? 'enemy-unit' : 'ally-unit'}${bossSig ? ' is-boss-sig' : isLt ? ' is-lt-unit' : ''}`;
  row.dataset.unitId = unit.id;
  if (bossSig) {
    row.style.setProperty('--boss-frame', bossSig.frameColor);
    row.dataset.bossKey = bossSig.key;
  }
  row.setAttribute('role', 'button');
  row.setAttribute('tabindex', '0');
  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); }
  });

  const hasVoxelPreset = unit.side === 'ally'
    ? Boolean(allyRosterPresets[unit.id])
    : Boolean(bossSig || (unit.lieutenantPreset && (enemyRosterPresets[unit.lieutenantPreset] || allyRosterPresets[unit.lieutenantPreset])) || enemyRosterPresets[unit.id]);
  const avatarMarkup = hasVoxelPreset
    ? `<span class="unit-voxel-slot" data-voxel-slot="${unit.id}-row" aria-hidden="true"></span>`
    : (PIXEL_ICONS[unit.icon] || PIXEL_ICONS.spear);
  const rank = getCurrentRank();
  const uiT = getUiText();
  const linePos = getUnitLinePos(unit);
  const linePillMarkup = `<span class="unit-line-pill ${linePos === 'back' ? 'is-back' : ''}" title="${unit.side === 'ally' ? '點擊切換前／後排：前排+10%攻並掩護後排，後排受掩護-18%傷' : '敵軍陣位（前排／後排）'}">${linePos === 'back' ? uiT.lineBack : uiT.lineFront}</span>`;
  const flankPillMarkup = unit.side === 'enemy'
    ? `<span class="unit-flank-pill hidden" title="本回合已遭另一陣位擊中，立即派對側陣位攻擊發動側翼夾擊！">${uiT.flankPrimed}</span>`
    : '';
  const keyTargetMarkup = unit.side === 'enemy'
    ? '<span class="unit-key-target-pill hidden" title=""></span>'
    : '';
  const intentPillMarkup = unit.side === 'enemy'
    ? '<span class="unit-intent-pill hidden" title=""></span>'
    : '';
  const allyTraitMarkup = unit.side === 'ally' && getHeroTraitDef(unit.id)
    ? '<span class="unit-trait-pill" title=""></span>'
    : '';
  const isFixedLvBattle = state.battleContext === 'daily' || state.battleContext === 'boss_rush';
  const displayLv = isFixedLvBattle ? 5 : rank.lv;
  const lvMarkup = unit.side === 'ally' && displayLv >= 2
    ? `<span class="unit-lv-tag">Lv${displayLv}</span>`
    : (bossSig
        ? `<span class="boss-corner-pill" title="${bossSig.unitClass}">${bossSig.cornerTag}</span>`
        : (isLt ? `<span class="lt-corner-pill" title="${unit.title || '有名副將'}">${unit.lieutenantTag || '副將'}</span>` : ''));

  row.innerHTML = `
    <div class="unit-main">
      <span class="unit-cursor"></span>
      ${avatarMarkup}
      ${linePillMarkup}
      <span class="unit-name">${unit.name}</span>
      ${lvMarkup}
      ${keyTargetMarkup}
      ${allyTraitMarkup}
      ${flankPillMarkup}
      ${intentPillMarkup}
    </div>
    <div class="unit-hp-wrap">
      <div class="hp-bar-track"><div class="hp-bar-fill"></div></div>
      <span class="hp-text"></span>
    </div>
    <div class="unit-meta">
      <span class="stat-str">武${unit.str}</span>
      <span class="morale-badge"></span>
    </div>
    <div class="unit-fx-overlay">
      <div class="unit-flash-veil"></div>
    </div>
  `;
  return row;
}

function updateUnitRowDom(unit) {
  const row = document.querySelector(`.unit-row[data-unit-id="${unit.id}"]`);
  if (!row) return;

  const isDead = unit.hp <= 0;
  const isLocked = unit.side === 'enemy' && !isDead && state.lockedTargetId === unit.id;
  const activeAlly = state.phase === 'player' ? getActiveAlly() : null;
  const isActing = unit.side === 'ally' && !isDead && activeAlly && activeAlly.id === unit.id;
  const isActed = unit.side === 'ally' && !isDead && state.actedAllyIds.includes(unit.id);
  const isGuardingAlly = unit.side === 'ally' && !isDead && Boolean(unit.isGuarding);
  const isShielded = unit.side === 'enemy' && !isDead && Boolean(unit.bossShieldActive);
  const isRouting = unit.side === 'enemy' && !isDead && Boolean(unit.isRouting);
  const uiT = getUiText();

  row.classList.toggle('is-dead', isDead);
  row.classList.toggle('is-locked', isLocked);
  row.classList.toggle('is-acting', Boolean(isActing));
  row.classList.toggle('is-acted', isActed);
  row.classList.toggle('is-guarding', isGuardingAlly);
  row.classList.toggle('is-boss-shielded', isShielded);

  const lineEl = row.querySelector('.unit-line-pill');
  if (lineEl) {
    const lp = getUnitLinePos(unit);
    lineEl.classList.toggle('is-back', lp === 'back');
    lineEl.textContent = lp === 'back' ? uiT.lineBack : uiT.lineFront;
  }

  const traitEl = row.querySelector('.unit-trait-pill');
  if (traitEl && unit.side === 'ally') {
    const curTLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
    const locTrait = getLocHeroTrait(unit.id, curTLang);
    if (locTrait) {
      traitEl.title = `${locTrait.icon} ${locTrait.name}：${locTrait.shortDesc}`;
      traitEl.classList.remove('is-resting', 'is-spent');
      if (unit.id === 'kyokai' && unit.breathRest) {
        traitEl.textContent = curTLang === 'en' ? '🌬Rest' : curTLang === 'ko' ? '🌬조식' : '🌬調息';
        traitEl.classList.add('is-resting');
      } else if (unit.id === 'bihei' && unit.biheiFeignUsed) {
        traitEl.textContent = '🎭';
        traitEl.classList.add('is-spent');
      } else {
        traitEl.textContent = locTrait.icon;
      }
    }
  }

  const flankEl = row.querySelector('.unit-flank-pill');
  if (flankEl && unit.side === 'enemy') {
    let flankReady = false;
    if (!isDead && activeAlly && state.phase === 'player') {
      const activeLine = getUnitLinePos(activeAlly, state.allies);
      const rec = state.roundHitsByEnemy && state.roundHitsByEnemy[unit.id];
      const opp = activeLine === 'front' ? 'back' : 'front';
      flankReady = Boolean(rec && rec.lines && rec.lines[opp]);
    }
    flankEl.textContent = uiT.flankPrimed;
    flankEl.classList.toggle('hidden', !flankReady);
  }

  const keyTargetEl = row.querySelector('.unit-key-target-pill');
  if (keyTargetEl && unit.side === 'enemy') {
    const showKey = !isDead && Boolean(unit.isKeyTarget);
    keyTargetEl.classList.toggle('hidden', !showKey);
    if (showKey) {
      const curKLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
      const isFlam = Boolean(unit.isFlammableTarget);
      const isHouken = Boolean(unit.isHoukenRaidTarget);
      const isBagua = Boolean(unit.isBaguaCoreTarget);
      keyTargetEl.classList.toggle('is-flammable', isFlam);
      keyTargetEl.classList.toggle('is-houken', isHouken);
      keyTargetEl.classList.toggle('is-bagua', isBagua);
      if (isFlam) {
        keyTargetEl.textContent = curKLang === 'en' ? '🔥BURN×1.8' : curKLang === 'ja' ? '🔥焼却×1.8' : curKLang === 'ko' ? '🔥소각×1.8' : '🔥焚塔×1.8';
        keyTargetEl.title = curKLang === 'en'
          ? 'Key Objective: Destroy this Siege Tower to win immediately (Fire, Siege Oil & Sparks deal 1.8× DMG). Click any enemy to switch aim.'
          : curKLang === 'ja'
            ? '勝利目標：攻城井闌を焼却すれば即時勝利（火計・火油・本能点火は 1.8×）。他の敵も自由に照準切替可！'
            : curKLang === 'ko'
              ? '승리 목표: 공성 정란 파괴 시 즉시 승리 (화계·화유·본능 점화 1.8×). 다른 적 클릭으로 조준 전환 가능!'
              : '本戰關鍵目標：焚毀此塔即刻獲勝（火攻／火油／本能點火享 1.8× 傷）；點擊其他敵軍仍可自由切換目標！';
      } else if (isHouken) {
        const shLeft = (unit.bossShieldActive && unit.bossShieldHitsLeft > 0) ? unit.bossShieldHitsLeft : 0;
        keyTargetEl.textContent = shLeft > 0
          ? (curKLang === 'en' ? `⚡SHIELD ${shLeft}` : curKLang === 'ja' ? `⚡覇体盾${shLeft}` : curKLang === 'ko' ? `⚡패체방${shLeft}` : `⚡武神盾${shLeft}`)
          : (curKLang === 'en' ? '⚡SPARK×1.5' : curKLang === 'ja' ? '⚡破覇×1.5' : curKLang === 'ko' ? '⚡점화×1.5' : '⚡破霸×1.5');
        keyTargetEl.title = curKLang === 'en'
          ? 'Key Objective: Repel Houken Raider within 5 rounds! Instinct Spark deals 1.5× DMG & +2 extra Shield Break.'
          : curKLang === 'ja'
            ? '勝利目標：5ターン以内に龐煖夜襲分身を撃退せよ！本能点火で 1.5× 破覇傷＆追加破盾 +2！'
            : curKLang === 'ko'
              ? '승리 목표: 5턴 내 방난 야습 분신 격퇴 시 즉시 승리! 본능 점화 시 1.5× 피해 및 추가 파방 +2!'
              : '本戰關鍵目標：限 5 回合內擊退龐煖夜襲分身即勝！本能點火造成 1.5× 破霸傷且額外破盾 +2！';
      } else if (isBagua) {
        keyTargetEl.textContent = curKLang === 'en' ? '🌀CORE×1.65' : curKLang === 'ja' ? '🌀陣眼×1.65' : curKLang === 'ko' ? '🌀진안×1.65' : '🌀陣眼×1.65';
        keyTargetEl.title = curKLang === 'en'
          ? 'Key Objective: Defeat this backline Bagua Core within 5 rounds! Tactics deal 1.65× DMG (auto-aimed; click any enemy to switch).'
          : curKLang === 'ja'
            ? '勝利目標：5ターン以内に後衛の八卦陣眼を撃破せよ！火攻・水計が 1.65× 破陣ダメージ（他敵へ切替可）。'
            : curKLang === 'ko'
              ? '승리 목표: 5턴 내 후열 팔괘 진안 격파 시 즉시 승리! 화공·수계 책략 1.65× 피해 (다른 적 클릭 전환 가능).'
              : '本戰關鍵目標：限 5 回合內擊破後排八卦陣眼策師即勝！火攻／水計對陣眼造成 1.65× 破陣傷（點擊他敵可切目標）。';
      } else {
        keyTargetEl.textContent = curKLang === 'en' ? '🎯KEY TARGET' : curKLang === 'ja' ? '🎯斬首目標' : curKLang === 'ko' ? '🎯참수목표' : '🎯斬首目標';
        keyTargetEl.title = curKLang === 'en'
          ? 'Key Objective: Defeat this backline Supply Captain to win immediately! Auto-aimed at battle start (click any enemy to switch).'
          : curKLang === 'ja'
            ? '勝利目標：後衛の輜重隊長を討てば即時勝利！開戦時に自動照準されます（他の敵クリックで切替可）。'
            : curKLang === 'ko'
              ? '승리 목표: 후열 치중대장 처치 시 즉시 승리! 개전 시 자동 조준됩니다 (다른 적 클릭으로 전환 가능).'
              : '本戰關鍵目標：斬殺後排輜重隊長即刻獲勝！開場自動瞄準此人（點擊任一敵軍仍可自由切換目標）。';
      }
    } else {
      keyTargetEl.classList.remove('is-flammable', 'is-houken', 'is-bagua');
      keyTargetEl.textContent = '';
      keyTargetEl.title = '';
    }
  }

  const intentEl = row.querySelector('.unit-intent-pill');
  if (intentEl && unit.side === 'enemy') {
    const intent = (!isDead && typeof EnemyIntentSystem !== 'undefined') ? EnemyIntentSystem.getIntent(unit.id) : null;
    if (intent && intent.badge) {
      const intentRound = Number(intent.round) || Number(state.round) || 1;
      intentEl.dataset.round = String(intentRound);
      intentEl.textContent = '';
      const roundSpan = document.createElement('span');
      roundSpan.className = 'intent-round-tag';
      roundSpan.textContent = `R${intentRound}·`;
      intentEl.append(roundSpan, document.createTextNode(String(intent.badge)));
      intentEl.title = intent.desc || '';
      intentEl.classList.remove('hidden', 'is-focus', 'is-charge', 'is-fortify', 'is-stunned');
      if (intent.cls && intent.cls !== 'is-strike') intentEl.classList.add(intent.cls);
    } else {
      intentEl.textContent = '';
      delete intentEl.dataset.round;
      intentEl.title = '';
      intentEl.classList.add('hidden');
      intentEl.classList.remove('is-focus', 'is-charge', 'is-fortify', 'is-stunned');
    }
  }

  const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
  const nameEl = row.querySelector('.unit-name');
  if (nameEl) {
    nameEl.textContent = curLang === 'zh'
      ? unit.name
      : (typeof replaceV34Entities === 'function' ? replaceV34Entities(unit.name, curLang) : unit.name);
  }
  const bossPill = row.querySelector('.boss-corner-pill');
  if (bossPill && unit.side === 'enemy') {
    if (!isDead && unit.isKeyTarget) {
      bossPill.classList.add('hidden');
    } else {
      bossPill.classList.remove('hidden');
    }
    const bossSig = resolveBossVisual(unit);
    const rawTag = bossSig ? bossSig.cornerTag : '守將';
    const baseTag = curLang === 'zh'
      ? rawTag
      : (() => {
          const r = typeof replaceV34Entities === 'function' ? replaceV34Entities(rawTag, curLang) : rawTag;
          return curLang === 'en' && /[\u4e00-\u9fff]/.test(r) ? 'BOSS' : r;
        })();
    const mitPct = Math.round((typeof unit.bossShieldMitigation === 'number' ? unit.bossShieldMitigation : 0.6) * 100);
    const shieldTitle = unit.bossPhase2Triggered ? '激昂護盾' : '鐵壁護盾';
    const isBroken = !isDead && !isShielded && Number(unit.bossShieldBrokenRound) > 0;
    bossPill.classList.toggle('is-shield-on', isShielded);
    bossPill.textContent = isShielded
      ? (curLang === 'en' ? (unit.bossPhase2Triggered ? '🔥SHD' : '🛡SHD') : curLang === 'ko' ? (unit.bossPhase2Triggered ? '🔥방' : '🛡방') : (unit.bossPhase2Triggered ? '🔥盾' : '🛡盾'))
      : isBroken
        ? (curLang === 'en' ? (unit.bossPhase2Triggered ? '🔥BRK' : '⚡BRK') : curLang === 'ko' ? (unit.bossPhase2Triggered ? '🔥파방' : '⚡파방') : (unit.bossPhase2Triggered ? '🔥破防' : '⚡破防'))
        : baseTag;
    bossPill.title = curLang === 'en'
      ? (isShielded
          ? `Boss Shield active (${unit.bossShieldHitsLeft || 1} hits to break · -${mitPct}% dmg)`
          : isBroken
            ? 'Shield Broken! Full damage taken'
            : `${baseTag}${unit.bossPhase2Ready ? ' (Phase 2 at ≤50% HP)' : ''}`)
      : isShielded
        ? `${baseTag}・${shieldTitle}啟動中（剩 ${unit.bossShieldHitsLeft || 1} 擊破盾・減傷 ${mitPct}%${unit.bossPhase2Reason ? `・${unit.bossPhase2Reason}` : ''}）`
        : isBroken
          ? `${baseTag}・破防生效中（全額受擊，無護盾減傷${unit.bossPhase2Ready ? '；HP ≤ 50% 觸發二階狂怒' : (unit.bossPhase2Reason ? `；二階由 ${unit.bossPhase2Reason} 觸發` : '')}）`
          : `${bossSig ? bossSig.unitClass : '守將'}${unit.bossPhase2Ready ? '（HP ≤ 50% 觸發二階狂怒）' : ''}`;
  }

  const cursorEl = row.querySelector('.unit-cursor');
  cursorEl.textContent = isDead ? '✕' : isLocked ? '◎' : isActing ? '▸' : isGuardingAlly ? '🛡' : isActed ? '✓' : '';

  const hpPct = clamp((unit.hp / unit.maxHp) * 100, 0, 100);
  const fillEl = row.querySelector('.hp-bar-fill');
  fillEl.style.width = `${hpPct}%`;
  fillEl.classList.toggle('mid', hpPct <= 55 && hpPct > 25);
  fillEl.classList.toggle('low', hpPct <= 25);
  row.querySelector('.hp-text').textContent = `${unit.hp}/${unit.maxHp}`;
  const strEl = row.querySelector('.stat-str');
  if (strEl) {
    const strPfx = curLang === 'en' ? 'ATK' : curLang === 'ko' ? '무' : '武';
    strEl.textContent = `${strPfx}${unit.str}`;
  }

  const moraleEl = row.querySelector('.morale-badge');
  const isHighM = !isDead && !isRouting && unit.morale >= GAME_CONFIG.combat.chargeMoraleThreshold;
  const isLowM = !isDead && (isRouting || unit.morale < GAME_CONFIG.combat.lowMoraleThreshold);
  moraleEl.classList.toggle('high', isHighM);
  moraleEl.classList.toggle('low', isLowM);
  moraleEl.classList.toggle('is-routing', isRouting);
  const mPfx = curLang === 'en' ? 'M' : curLang === 'ko' ? '사' : '士';
  const routTag = curLang === 'en' ? '!' : curLang === 'ko' ? '붕' : '潰';
  moraleEl.textContent = isRouting ? `${mPfx}${unit.morale}${routTag}` : isHighM ? `${mPfx}${unit.morale}★` : isLowM ? `${mPfx}${unit.morale}▼` : `${mPfx}${unit.morale}`;
  moraleEl.title = curLang === 'en'
    ? (isRouting ? 'Enemy routed! Morale collapsed' : isHighM ? 'High Morale (≥80): chance for 1.4x Charge!' : isLowM ? 'Low Morale (<40): reduced attack dmg' : 'Morale: 80+ (★) Charge, <40 (▼) Weakened')
    : isRouting
      ? '敵將陣亡、軍心潰散！即將投降'
      : isHighM
        ? '高昂士氣（≥80）：普攻機率觸發 1.4 倍突擊！'
        : isLowM
          ? '士氣低落（<40）：普攻傷害下降'
          : '士氣值：達 80（★）觸發突擊，低於 40（▼）降傷';
}

function renderUnitsStateOnly() {
  state.enemies.forEach(updateUnitRowDom);
  state.allies.forEach(updateUnitRowDom);
}

function updateHeaderAndHints() {
  const form = getFormation();
  const locked = ensureValidLockedTarget();
  const activeAlly = getActiveAlly();
  const activeCh = CampaignEngine.getActiveChapter();
  const isDaily = state.battleContext === 'daily';
  const isBossRush = state.battleContext === 'boss_rush';
  const isSquadVs = state.battleContext === 'squad_vs';
  const isTravelerSpar = state.battleContext === 'traveler_spar';
  const isQuickSkirmish = state.battleContext === 'quick_skirmish';
  const isEventReplay = state.battleContext === 'event_replay';
  const isSixGenerals = state.battleContext === 'six_generals';
  const uiT = getUiText();
  const deepT = getDeepText();
  const v23T = getV23Text();
  const langNow = MuseCopy.getLang();
  const locForm = (deepT.formations && deepT.formations[form.id]) || null;
  const terrainAura = getActiveTerrainAura();
  const activeW = (typeof WeatherAndEvents !== 'undefined')
    ? WeatherAndEvents.getWeather()
    : (V2_CONFIG.weathers && V2_CONFIG.weathers.clear) || { id: 'clear', icon: '☀', labels: { zh: '晴' }, desc: '' };
  const weatherLabel = (activeW.labels && (activeW.labels[langNow] || activeW.labels.zh)) || '晴';
  const rushWave = (isBossRush && typeof BossRushEngine !== 'undefined') ? BossRushEngine.getRunState().wave : 1;
  const enemyFaction = isTravelerSpar
    ? (v23T.factionSpar || '神祕旅將')
    : isQuickSkirmish
      ? (v23T.factionWei || '魏軍')
      : isEventReplay
        ? (() => {
            const repRef = (typeof TravelerSparBackup !== 'undefined' && TravelerSparBackup.getActiveEventReplay) ? TravelerSparBackup.getActiveEventReplay() : null;
            const repCh = repRef ? CampaignEngine.getChapter(repRef.chId) : null;
            return (repCh && getLocChapter(repCh.id, langNow).faction) || CampaignEngine.getEnemyFactionLabel();
          })()
        : isSixGenerals
          ? (langNow === 'en' ? 'Six Generals Foes' : langNow === 'ja' ? '六将終局軍' : langNow === 'ko' ? '육장 종국군' : '六將終局精銳')
          : isSquadVs
            ? `${state.squadChallengeCode || 'VS'}`.trim()
            : isBossRush
              ? (v23T.factionRush || '連戰名將軍')
              : isDaily
                ? (v23T.factionDaily || '試煉敵軍')
                : (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node' || (state.battleContext === 'random' && CampaignEngine.isNodeChapter()))
                  ? CampaignEngine.getEnemyFactionLabel()
                  : (v23T.factionWei || '魏軍');

  const curLang = MuseCopy.getLang();
  const locUnit = (u) => (!u ? '' : (curLang === 'zh' ? u.name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(u.name, curLang) : u.name)));
  DOM.hudGameTitle.textContent = curLang === 'en' ? 'Feixin Tactics' : curLang === 'ja' ? '吞食戦国：飛信伝' : curLang === 'ko' ? '천하통일: 비신전' : GAME_CONFIG.stage.gameTitle;
  DOM.hudStage.textContent =
    isQuickSkirmish ? (curLang === 'en' ? 'Skirmish' : curLang === 'ja' ? '初戦試遊' : curLang === 'ko' ? '첫전투 체험' : '首戰試玩') :
    isEventReplay ? (curLang === 'en' ? '🔁 Replay' : curLang === 'ja' ? '🔁 再演' : curLang === 'ko' ? '🔁 재연' : '🔁 事件重演') :
    isSixGenerals ? (curLang === 'en' ? '👑 Six Generals' : curLang === 'ja' ? '👑 六将討伐' : curLang === 'ko' ? '👑 육장 토벌' : '👑 六將討伐') :
    isTravelerSpar ? (v23T.stageSpar || '旅將切磋') :
    isSquadVs ? `VS ${state.squadChallengeCode || ''}`.trim() :
    isBossRush ? `${deepT.rushHudTag} W.${rushWave}` :
    isDaily ? (v23T.stageDaily || '每日試煉') :
    state.battleContext === 'random' ? (v23T.stageAmbush || '伏兵戰') :
    state.battleContext === 'boss' ? (v23T.stageBoss || '隘口戰') :
    state.battleContext === 'elite' ? (v23T.stageElite || '精銳戰') :
    (state.battleContext === 'chapter_node' || state.battleContext === 'ch8_node')
      ? (getLocChapter(activeCh.id, curLang).hudShort || CampaignEngine.getMapTheme().hudShort)
      : (getLocChapter('ch1', curLang).hudShort || GAME_CONFIG.stage.stageName);
  DOM.hudRound.textContent = `R.${state.round}`;
  const rawTerrainName = state.currentBattleTerrain || GAME_CONFIG.stage.terrain;
  const terrainName = curLang === 'zh' ? rawTerrainName : (typeof replaceV34Entities === 'function' ? replaceV34Entities(rawTerrainName, curLang) : rawTerrainName);
  const terrainShortLoc = (terrainAura && deepT.terrainShort && deepT.terrainShort[terrainAura.id]) || terrainName;
  const terrainHudSafe = (curLang === 'en' || curLang === 'ko') && /[\u4e00-\u9fff]/.test(terrainName)
    ? terrainShortLoc.split('·')[0].trim()
    : terrainName;
  DOM.hudTerrain.textContent = `${terrainAura ? terrainAura.icon : ''}${terrainHudSafe}·${activeW.icon}${weatherLabel}`;
  DOM.hudTerrain.dataset.weather = activeW.id || 'clear';
  DOM.hudTerrain.title = `${terrainAura ? `${terrainAura.icon} ${terrainShortLoc}` : terrainName}｜${activeW.icon}${weatherLabel}`;
  const activeStratHud = isDaily ? GAME_CONFIG.strategist : getActiveStrategist();
  const locStratObj = getLocStrategist(activeStratHud, curLang);
  const locStratShort = locStratObj.shortName;
  DOM.hudStrategist.textContent = locStratShort;
  DOM.hudStrategist.title = `${locStratObj.name} · ${locStratObj.role}`;
  DOM.hudSpVal.textContent = `SP ${state.sp}/${state.maxSp}`;

  if (DOM.centerTerrainAura && terrainAura) {
    const auraTag = (deepT.terrainShort && deepT.terrainShort[terrainAura.id]) || terrainAura.shortTag;
    DOM.centerTerrainAura.textContent = `${terrainAura.icon} ${auraTag}｜${activeW.icon}${weatherLabel}`;
    DOM.centerTerrainAura.title = DOM.hudTerrain.title;
  }

  if (DOM.rushHudStrip) {
    if (isBossRush && typeof BossRushEngine !== 'undefined') {
      const rDefs = BossRushEngine.getActiveBlessingDefs ? BossRushEngine.getActiveBlessingDefs() : [];
      const rSyns = BossRushEngine.getActiveSynergies ? BossRushEngine.getActiveSynergies() : [];
      const rDilTags = BossRushEngine.getResolvedDilemmaTags ? BossRushEngine.getResolvedDilemmaTags() : [];
      const rWeekly = BossRushEngine.getWeeklyModifier ? BossRushEngine.getWeeklyModifier() : null;
      const rUi = getRushUiText();
      const chips = [];
      rSyns.slice(0, 2).forEach((s) => {
        chips.push(`<span class="rush-hud-chip is-synergy">✨${s.icon}${s.name}</span>`);
      });
      if (rDilTags.length > 0) {
        chips.push(`<span class="rush-hud-chip is-dilemma">🃏${rDilTags[rDilTags.length - 1]}${rDilTags.length > 1 ? `×${rDilTags.length}` : ''}</span>`);
      }
      if (rDefs.length > 0) {
        chips.push(`<span class="rush-hud-chip">${rUi.hudBlessing || '🔥祝福'}×${rDefs.length}</span>`);
      } else if (rWeekly) {
        chips.push(`<span class="rush-hud-chip">${rWeekly.icon}${rWeekly.name}</span>`);
      }
      if (chips.length > 0) {
        const tipLines = [];
        if (rWeekly) tipLines.push(`${rUi.seasonLabel || '賽季'}：${rWeekly.name}（${rWeekly.desc}）`);
        if (rSyns.length > 0) tipLines.push(`${rUi.resPillSyn || '✨共鳴'}：${rSyns.map((s) => `${s.name}(${s.desc})`).join('／')}`);
        if (rDefs.length > 0) tipLines.push(`${rUi.hudBlessing || '🔥祝福'}：${rDefs.map((b) => b.name).join('・')}`);
        if (rDilTags.length > 0) tipLines.push(`${rUi.resPillDil || '🃏決斷'}：${rDilTags.join('・')}`);
        DOM.rushHudStrip.innerHTML = chips.join('');
        DOM.rushHudStrip.title = tipLines.join('\n');
        DOM.rushHudStrip.classList.remove('hidden');
      } else {
        DOM.rushHudStrip.innerHTML = '';
        DOM.rushHudStrip.classList.add('hidden');
      }
    } else {
      DOM.rushHudStrip.innerHTML = '';
      DOM.rushHudStrip.classList.add('hidden');
    }
  }
  if (typeof TacticalEventSystem !== 'undefined') TacticalEventSystem.syncUi();
  if (typeof InstinctSparkSystem !== 'undefined') InstinctSparkSystem.syncUi();

  if (DOM.enemyPanelTitle) {
    DOM.enemyPanelTitle.textContent = `${enemyFaction} (${v23T.lockHint || '點選鎖定'})`;
  }
  if (DOM.allyPanelTitle) {
    DOM.allyPanelTitle.textContent = uiT.allyHeader;
  }
  if (DOM.enemyFormPill) {
    const activeEF = getEnemyFormation();
    if (activeEF) {
      DOM.enemyFormPill.textContent = curLang === 'zh' ? activeEF.shortTag : (typeof replaceV34Entities === 'function' ? replaceV34Entities(activeEF.shortTag, curLang) : activeEF.shortTag);
      DOM.enemyFormPill.style.setProperty('--ef-color', activeEF.color);
      DOM.enemyFormPill.title = curLang === 'zh' ? `敵軍當前陣型【${activeEF.name}】：${activeEF.counterHint}` : replaceV34Entities(activeEF.name, curLang);
      DOM.enemyFormPill.classList.remove('hidden');
    } else {
      DOM.enemyFormPill.textContent = '';
      DOM.enemyFormPill.classList.add('hidden');
    }
  }
  if (DOM.btnToMap) {
    DOM.btnToMap.textContent = (isDaily || isBossRush || isSquadVs || isQuickSkirmish || isEventReplay) ? uiT.hudExit : uiT.hudMap;
    DOM.btnToMap.title = isQuickSkirmish
      ? (curLang === 'en' ? 'Exit Skirmish Trial to Title (main save untouched)' : curLang === 'ja' ? '初戦試遊を終了しタイトルへ戻る（本編セーブ無影響）' : curLang === 'ko' ? '첫전투 체험 종료 후 타이틀로 복귀 (메인 세이브 무영향)' : '結束首戰試玩並返回標題（不影響主線存檔）')
      : isEventReplay
        ? (curLang === 'en' ? 'Exit Event Replay (main save & party untouched)' : curLang === 'ja' ? 'イベント再演を終了（本編セーブ・兵力無傷）' : curLang === 'ko' ? '이벤트 재연 종료 (메인 세이브·병력 무손실)' : '結束戰役事件重演並返回（主線存檔與兵力完全無損）')
        : isTravelerSpar
          ? '結束旅將切磋並返回地圖（主線兵力完全無損）'
          : isSquadVs
            ? '退出好友軍團切磋並回到約戰大廳（不影響主線存檔）'
            : isBossRush
              ? '結算撤離名將連戰並回到大廳（保留歷史最佳，不影響主線存檔）'
              : isDaily
                ? '退出每日試煉並回到試煉大廳（不影響主線存檔）'
                : (activeCh ? `返回${activeCh.mapTitle}地圖` : '返回地圖');
  }
  if (DOM.btnResultRestart) {
    setTextWithSword(DOM.btnResultRestart, isQuickSkirmish
      ? (curLang === 'en' ? '⚡ Play Again' : curLang === 'ja' ? '⚡ もう一度試遊' : curLang === 'ko' ? '⚡ 다시 체험' : '⚡ 再玩一次')
      : isEventReplay
        ? (curLang === 'en' ? '🔁 Replay Again' : curLang === 'ja' ? '🔁 もう一度再演' : curLang === 'ko' ? '🔁 다시 재연' : '🔁 再演一次')
        : isTravelerSpar
          ? (v23T.resultRetrySpar || '⚔ 再次切磋')
          : isSquadVs
            ? (curLang === 'en' ? '⚔ Rematch Squad' : curLang === 'ja' ? '⚔ 再戦' : curLang === 'ko' ? '⚔ 재대결' : '⚔ 再戰好友軍團')
            : isBossRush
              ? (curLang === 'en' ? '🔥 New Run (W.1)' : curLang === 'ja' ? '🔥 新規挑戦 (W.1)' : curLang === 'ko' ? '🔥 새 도전 (W.1)' : '🔥 再開新輪 (W.1)')
              : isDaily
                ? (curLang === 'en' ? 'Retry Daily' : curLang === 'ja' ? '試練再挑戦' : curLang === 'ko' ? '시련 재도전' : '再戰今日試煉')
                : (curLang === 'en' ? '⚔ Retry Ch.1 Boss (Full HP)' : curLang === 'ja' ? '⚔ Ch.1 BOSS再戦（全回復）' : curLang === 'ko' ? '⚔ Ch.1 BOSS 재전 (완전회복)' : '⚔ 重戰 Ch.1 BOSS（滿狀態）'));
  }

  DOM.enemyCountTag.textContent = `${getLiving(state.enemies).length}/${state.enemies.length}`;
  DOM.allyCountTag.textContent = `${getLiving(state.allies).length}/${state.allies.length}`;

  DOM.centerFormationName.textContent = locForm ? locForm.name : form.name;
  DOM.centerFormationEffect.textContent = locForm ? locForm.short : form.shortEffect;
  DOM.formationMiniGrid.innerHTML = form.dots.map((d) => `<span class="f-dot ${d ? 'on' : ''}"></span>`).join('');

  const locActiveAlly = locUnit(activeAlly);
  const locLockedEnemy = locUnit(locked);
  DOM.centerTurnPill.textContent =
    state.phase === 'enemy' ? (curLang === 'en' ? `${enemyFaction} Turn` : curLang === 'ja' ? `${enemyFaction}の反撃` : curLang === 'ko' ? `${enemyFaction} 반격` : `${enemyFaction}進攻中`) :
    state.phase === 'victory' ? (curLang === 'en' ? 'Victory!' : curLang === 'ja' ? '我軍大勝' : curLang === 'ko' ? '아군 대승' : '我軍大勝') :
    state.phase === 'defeat' ? (curLang === 'en' ? 'Retreat' : curLang === 'ja' ? '全軍撤退' : curLang === 'ko' ? '전군 철수' : '全軍撤退') :
    activeAlly ? (curLang === 'en' ? `Turn: ${locActiveAlly}` : curLang === 'ja' ? `行動：${locActiveAlly}` : curLang === 'ko' ? `차례: ${locActiveAlly}` : `輪到：${activeAlly.name}`) :
    (curLang === 'en' ? 'Resolving...' : curLang === 'ja' ? '結算中' : curLang === 'ko' ? '정산 중' : '結算中');

  const logHeadTitle = document.querySelector('.log-panel .log-header span:first-child');
  if (logHeadTitle) {
    logHeadTitle.textContent = curLang === 'en' ? 'Battle Log' : curLang === 'ja' ? '戦報ログ' : curLang === 'ko' ? '전투 기록' : '戰報紀錄';
  }
  const lockedIsKey = Boolean(locked && locked.isKeyTarget);
  DOM.logTargetHint.textContent = locked
    ? (lockedIsKey
        ? (curLang === 'en' ? `🎯 Aim: ${locLockedEnemy} (Key)` : curLang === 'ja' ? `🎯 照準：${locLockedEnemy}（目標）` : curLang === 'ko' ? `🎯 조준: ${locLockedEnemy} (핵심)` : `🎯 瞄準關鍵：${locked.name}`)
        : (curLang === 'en' ? `Aim: ${locLockedEnemy}` : curLang === 'ja' ? `照準：${locLockedEnemy}` : curLang === 'ko' ? `조준: ${locLockedEnemy}` : `瞄準：${locked.name}`))
    : (curLang === 'en' ? 'Aim: None' : curLang === 'ja' ? '照準：なし' : curLang === 'ko' ? '조준: 없음' : '瞄準：無');
  DOM.logTargetHint.title = lockedIsKey
    ? (curLang === 'en'
        ? 'Auto-aimed at the event Key Target (defeat to win immediately). Click any enemy row to switch target freely!'
        : curLang === 'ja'
          ? 'イベント重要目標を自動照準中（撃破で即時勝利）。他の敵をクリックして自由に切替可能です！'
          : curLang === 'ko'
            ? '이벤트 핵심 목표 자동 조준 중 (처치 시 즉시 승리). 다른 적을 클릭해 자유롭게 전환할 수 있습니다!'
            : '已自動瞄準本戰關鍵目標（擊破即刻獲勝）；點擊任一敵軍列仍可自由切換集火目標！')
    : (curLang === 'en'
        ? 'Current focus target (click any enemy row to switch).'
        : curLang === 'ja'
          ? '現在の集中攻撃対象（敵行クリックで切替可能）。'
          : curLang === 'ko'
            ? '현재 집중 공격 대상 (적 행 클릭으로 전환 가능).'
            : '目前集火瞄準目標（點擊任一敵軍列可隨時切換）。');
  DOM.cmdAttackTarget.textContent = locked
    ? (curLang === 'en' ? `Hit ${locLockedEnemy}` : curLang === 'ja' ? `${locLockedEnemy}へ` : curLang === 'ko' ? `${locLockedEnemy}` : `打 ${locked.name}`)
    : (curLang === 'en' ? 'No Target' : curLang === 'ja' ? '標的なし' : curLang === 'ko' ? '대상 없음' : '無目標');
  DOM.cmdSpHint.textContent = `${locStratShort} SP ${state.sp}`;
  DOM.cmdFormHint.textContent = locForm ? locForm.name : form.name;

  const rationsCnt = state.items.rations ?? 0;
  const totalBag = GAME_CONFIG.items.reduce((acc, it) => acc + (state.items[it.id] || 0), 0);
  const bagLabel = (deepT.stratUi && deepT.stratUi.bagHint) || '行囊';
  const dailyModHud = (typeof getActiveDailyModifier === 'function') ? getActiveDailyModifier() : null;
  const rationsBanNow = Boolean(
    (typeof TacticalEventSystem !== 'undefined' && TacticalEventSystem.isRationsBanned()) ||
    (dailyModHud && dailyModHud.banRations)
  );
  DOM.cmdItemHint.textContent = rationsBanNow
    ? (curLang === 'en' ? `🩸 No Rations (${totalBag - rationsCnt})` : curLang === 'ja' ? `🩸 兵糧禁止·残${totalBag - rationsCnt}` : curLang === 'ko' ? `🩸 군량금지 (${totalBag - rationsCnt})` : `🩸 禁軍糧·餘${totalBag - rationsCnt}`)
    : state.rationsBlockedRound === state.round
      ? (curLang === 'en' ? `⚠ Oil/SP (${totalBag - rationsCnt})` : curLang === 'ja' ? `⚠ 兵糧止·残${totalBag - rationsCnt}` : curLang === 'ko' ? `⚠ 보급차단 (${totalBag - rationsCnt})` : `⚠ 糧阻·餘${totalBag - rationsCnt}`)
      : `${bagLabel} ×${totalBag} (🍙${rationsCnt})`;
  if (DOM.cmdRetreatSub) {
    DOM.cmdRetreatSub.textContent = isQuickSkirmish
      ? (curLang === 'en' ? 'Exit Trial' : curLang === 'ja' ? '試遊終了' : curLang === 'ko' ? '체험 종료' : '退出試玩')
      : isEventReplay
        ? (curLang === 'en' ? 'Exit Replay' : curLang === 'ja' ? '再演終了' : curLang === 'ko' ? '재연 종료' : '退出重演')
        : isSquadVs
          ? (curLang === 'en' ? 'Exit Spar' : curLang === 'ja' ? '切磋終了' : curLang === 'ko' ? '대련 종료' : '退出切磋')
          : isBossRush
            ? deepT.rushRetreatSub
            : (isDaily ? uiT.retreatDailySub : uiT.retreatMapSub);
  }
}

function updateCommandButtons() {
  const curLang = MuseCopy.getLang();
  const disabled = state.isResolving || state.phase !== 'player' || duelState.active;
  const allOutBlocked = state.allOutCooldown > 0;
  DOM.cmdGrid.querySelectorAll('.cmd-btn').forEach((btn) => {
    btn.disabled = disabled || (btn.dataset.cmd === 'allout' && allOutBlocked);
  });
  if (DOM.cmdAlloutSub) {
    DOM.cmdAlloutSub.textContent = allOutBlocked
      ? (curLang === 'en' ? 'Cooldown (1T)' : curLang === 'ja' ? '冷却中(次T)' : curLang === 'ko' ? '쿨타임(1턴)' : '冷卻中(下回合)')
      : (curLang === 'en' ? '80% Pwr · -5 Mor' : curLang === 'ja' ? '80%威・士-5' : curLang === 'ko' ? '80%위력·사-5' : '80%威・士-5');
  }
  if (DOM.btnAllyGuard) {
    DOM.btnAllyGuard.disabled = disabled || !getActiveAlly();
  }
  if (typeof BondComboSystem !== 'undefined') {
    BondComboSystem.syncUi();
  }

  const duelStatus = getDuelEntryStatus();
  DOM.btnDuelEntry.disabled = !duelStatus.canStart;
  DOM.duelEntrySub.textContent = duelStatus.subText;
}

function renderLogs() {
  const curLang = typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh');
  DOM.logList.innerHTML = state.logs.map((entry) => {
    const src = entry.raw || entry.text || '';
    const line = typeof localizeGameLine === 'function' ? localizeGameLine(src, curLang) : src;
    return `<div class="log-line ${entry.type}">${line}</div>`;
  }).join('');
  DOM.logList.scrollTop = DOM.logList.scrollHeight;
}

function syncSfxButtonUi() {
  const on = RetroSFX.isEnabled();
  const { bgmVolume, sfxVolume } = RetroSFX.getVolumes();
  const isNight = RetroSFX.getAudioProfile() === 'night';
  const bgmPct = Math.round(bgmVolume * 100);
  const sfxPct = Math.round(sfxVolume * 100);
  if (!on && typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.cancel();

  const uiT = getUiText();
  const langNow = MuseCopy.getLang();
  const v34T = typeof getV34Text === 'function' ? getV34Text(langNow) : null;
  const muteLabel = langNow === 'en' ? 'OFF' : (langNow === 'ko' ? '음✕' : '靜');
  DOM.btnSfxToggle.textContent = on ? uiT.hudSfx : muteLabel;
  DOM.btnSfxToggle.style.opacity = on ? '1' : '0.55';
  DOM.btnSfxToggle.title = on
    ? (isNight ? (v34T ? v34T.audioNight : '🌙 深夜耳機') : uiT.hudSfx)
    : (v34T ? v34T.mixerMuted : '已靜音');
  if (DOM.btnMapSfx) {
    DOM.btnMapSfx.textContent = on ? uiT.hudSfx : muteLabel;
    DOM.btnMapSfx.style.opacity = on ? '1' : '0.55';
    DOM.btnMapSfx.title = DOM.btnSfxToggle.title;
  }
  if (DOM.btnTitleSfx) {
    DOM.btnTitleSfx.textContent = on ? uiT.hudSfx : muteLabel;
    DOM.btnTitleSfx.classList.toggle('is-muted', !on);
    DOM.btnTitleSfx.title = DOM.btnSfxToggle.title;
  }
  [DOM.btnAudioMixer, DOM.btnTitleMixer, DOM.btnMapMixer].forEach((btn) => {
    if (!btn) return;
    btn.style.opacity = on ? '1' : '0.68';
    btn.style.color = on && isNight ? '#a9d6ff' : '';
  });
  const mixerTitleEl = DOM.audioMixerPopover ? DOM.audioMixerPopover.querySelector('.audio-mixer-title') : null;
  if (mixerTitleEl) {
    mixerTitleEl.textContent = langNow === 'en' ? 'Audio Mixer' : langNow === 'ja' ? '音量ミキサー' : langNow === 'ko' ? '음량 믹서' : '音量分級';
  }
  const mixerVoiceLabelEl = DOM.audioMixerPopover ? DOM.audioMixerPopover.querySelector('.audio-voice-row .audio-slider-label') : null;
  if (mixerVoiceLabelEl) {
    mixerVoiceLabelEl.textContent = langNow === 'en' ? '🗣 Voice' : langNow === 'ja' ? '🗣 音声案内' : langNow === 'ko' ? '🗣 음성 안내' : '🗣 語音播報';
  }
  if (DOM.audioMixerState) {
    DOM.audioMixerState.textContent = !on
      ? (v34T ? v34T.mixerMuted : '已靜音')
      : (isNight ? (v34T ? v34T.mixerNight : '🌙 深夜') : (v34T ? v34T.mixerOn : '啟用'));
    DOM.audioMixerState.classList.toggle('is-muted', !on);
    DOM.audioMixerState.classList.toggle('is-night', on && isNight);
  }
  if (DOM.btnAudioProfileStd) {
    DOM.btnAudioProfileStd.classList.toggle('is-active', !isNight);
    if (v34T) DOM.btnAudioProfileStd.textContent = v34T.audioStd;
  }
  if (DOM.btnAudioProfileNight) {
    DOM.btnAudioProfileNight.classList.toggle('is-active', isNight);
    if (v34T) DOM.btnAudioProfileNight.textContent = v34T.audioNight;
  }
  if (DOM.btnAudioVoice) {
    const voiceOn = Boolean(v2Prefs.voiceAnnounce);
    DOM.btnAudioVoice.classList.toggle('is-active', voiceOn && on);
    DOM.btnAudioVoice.setAttribute('aria-pressed', String(voiceOn));
    DOM.btnAudioVoice.textContent = voiceOn
      ? (on ? (v34T ? v34T.on : '開') : (v34T ? v34T.mixerVoiceMuted : '靜音中'))
      : (v34T ? v34T.off : '關');
    DOM.btnAudioVoice.title = v34T ? v34T.voiceLabel : '親子語音播報';
  }
  const eraCur = typeof RetroSFX.getAudioEra === 'function' ? RetroSFX.getAudioEra() : 'hybrid';
  const eraLabels = langNow === 'en'
    ? { '8bit': '8-bit', hybrid: 'Hybrid', '16bit': '16-bit' }
    : langNow === 'ja'
      ? { '8bit': '純8-bit', hybrid: '8+16混合', '16bit': '純16-bit' }
      : langNow === 'ko'
        ? { '8bit': '8-bit', hybrid: '혼합', '16bit': '16-bit' }
        : { '8bit': '純8-bit', hybrid: '8+16混合', '16bit': '純16-bit' };
  const eraFootTag = eraCur === '8bit'
    ? (langNow === 'en' ? 'Pure 8-bit' : langNow === 'ja' ? '純8-bit' : langNow === 'ko' ? '순수 8-bit' : '純8-bit')
    : eraCur === '16bit'
      ? (langNow === 'en' ? 'Pure 16-bit' : langNow === 'ja' ? '純16-bit' : langNow === 'ko' ? '순수 16-bit' : '純16-bit')
      : (langNow === 'en' ? '8+16 Hybrid' : langNow === 'ja' ? '8+16混合' : langNow === 'ko' ? '8+16 혼합' : '8+16混合');
  if (DOM.popoverAudioEra) {
    DOM.popoverAudioEra.setAttribute('aria-label', langNow === 'en' ? 'Audio Era Mode' : langNow === 'ja' ? '音源モード切替' : langNow === 'ko' ? '음원 모드 전환' : '音源世代三段切換');
    DOM.popoverAudioEra.querySelectorAll('button[data-audio-era]').forEach((b) => {
      const k = b.dataset.audioEra;
      if (eraLabels[k]) b.textContent = eraLabels[k];
      const active = k === eraCur;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }
  if (DOM.audioMixerFoot) {
    DOM.audioMixerFoot.textContent = isNight
      ? `${eraFootTag} · ${v34T ? v34T.mixerFootNight : '深夜耳機：柔化高頻＋溫和動態，久聽不刺耳'}`
      : `${eraFootTag} · ${v34T ? v34T.mixerFootStd : '4層：底鼓/Drone・軍鼓/號角・打擊・讓位'}`;
  }
  if (DOM.sliderBgmVol && Number(DOM.sliderBgmVol.value) !== bgmPct) {
    DOM.sliderBgmVol.value = String(bgmPct);
  }
  if (DOM.valBgmVol) DOM.valBgmVol.textContent = `${bgmPct}%`;
  if (DOM.sliderSfxVol && Number(DOM.sliderSfxVol.value) !== sfxPct) {
    DOM.sliderSfxVol.value = String(sfxPct);
  }
  if (DOM.valSfxVol) DOM.valSfxVol.textContent = `${sfxPct}%`;

  // 若軍營設定頁正開著，即時同步設定內的開音／BGM／SFX 滑桿與三段混音世代
  const hubBgm = document.getElementById('hub-slider-bgm');
  const hubBgmVal = document.getElementById('hub-val-bgm');
  const hubSfx = document.getElementById('hub-slider-sfx');
  const hubSfxVal = document.getElementById('hub-val-sfx');
  const segAudioOn = document.getElementById('seg-audio-enabled');
  const segAudioEra = document.getElementById('seg-audio-era');
  if (hubBgm && Number(hubBgm.value) !== bgmPct) hubBgm.value = String(bgmPct);
  if (hubBgmVal) hubBgmVal.textContent = `${bgmPct}%`;
  if (hubSfx && Number(hubSfx.value) !== sfxPct) hubSfx.value = String(sfxPct);
  if (hubSfxVal) hubSfxVal.textContent = `${sfxPct}%`;
  if (segAudioOn) {
    segAudioOn.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('is-active', (b.dataset.audioOn === 'true') === on);
    });
  }
  if (segAudioEra) {
    segAudioEra.querySelectorAll('.seg-btn').forEach((b) => {
      const k = b.dataset.audioEra;
      if (eraLabels[k]) b.textContent = eraLabels[k];
      b.classList.toggle('is-active', k === eraCur);
    });
  }
}

function renderAll() {
  if (
    DOM.enemyList.querySelectorAll('.unit-row').length !== state.enemies.length ||
    DOM.allyList.querySelectorAll('.unit-row').length !== state.allies.length
  ) {
    buildUnitRowsOnce();
  }
  renderUnitsStateOnly();
  updateHeaderAndHints();
  updateCommandButtons();
  renderLogs();
  if (typeof BattleClashStage !== 'undefined') BattleClashStage.syncStandby();
}

