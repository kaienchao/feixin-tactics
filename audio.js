'use strict';
/* 吞食戰國：飛信傳 — 4 層 Bus WebAudio 音效引擎與深夜耳機模式 (v31) */
const RetroSFX = (() => {
  const DEFAULT_BGM_VOLUME = 0.82;
  const DEFAULT_SFX_VOLUME = 0.95;
  const SYNTH_MAKEUP_GAIN = 2.85; // 補償 WebAudio 合成器多層 Bus 級聯衰減（+9.1 dB），由後級 Limiter 保護防破音
  const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3, P4: 4 };

  // Muse-1 WebAudio Handoff v0.1.0（保留瀏覽器精確項與近似項標註，不更動既有存檔鍵名）
  const MUSE1_SPEC = {
    version: '0.1.0',
    constraints: { saveKey: 'night_mode.enabled', renameSaveKeys: false, backgroundScheduling: false },
    transition: { durationMs: 800, method: 'AudioParam.setTargetAtTime', timeConstantMs: 267 },
    modes: {
      normal: {
        master: {
          gain: 0.8,
          integratedLufsTarget: -16,
          truePeakCeilingDbtp: -1,
          loudnessRangeCeilingLu: 10,
          limiterApprox: { type: 'DynamicsCompressor', thresholdDb: -8, ratio: 4, attackMs: 8, releaseMs: 180, kneeDb: 6 }
        },
        panLimit: 0.8,
        buses: {
          bgm:      { gain: 0.5,  filter: { type: 'lowpass', frequencyHz: 16000 }, targetLufs: -20, peakCeilingDbtp: -6 },
          combat:   { gain: 0.9,  filter: { type: 'lowpass', frequencyHz: 16000 }, shortTermLufsCeiling: -14, peakCeilingDbtp: -3, maxVoices: 8 },
          ui:       { gain: 0.6,  filter: { type: 'lowpass', frequencyHz: 12000 }, targetLufs: -18, peakCeilingDbtp: -6 },
          ambience: { gain: 0.25, filter: { type: 'lowpass', frequencyHz: 12000 }, targetLufs: -28, peakCeilingDbtp: -8, reverbWet: 0.15, stereoWidth: 1.0 }
        }
      },
      night_mode: {
        master: {
          gain: 0.5,
          integratedLufsTarget: -22,
          truePeakCeilingDbtp: -3,
          loudnessRangeCeilingLu: 6,
          limiterApprox: { type: 'DynamicsCompressor', thresholdDb: -16, ratio: 4, attackMs: 10, releaseMs: 200, kneeDb: 6 }
        },
        panLimit: 0.5,
        buses: {
          bgm:      { gain: 0.25, filter: { type: 'lowpass', frequencyHz: 7000 }, targetLufs: -26, peakCeilingDbtp: -9 },
          combat:   { gain: 0.34, filter: { type: 'lowpass', frequencyHz: 6000 }, shortTermLufsCeiling: -20, peakCeilingDbtp: -9, maxVoices: 4 },
          ui:       { gain: 0.18, filter: { type: 'lowpass', frequencyHz: 4000 }, targetLufs: -28, peakCeilingDbtp: -12 },
          ambience: { gain: 0.15, filter: { type: 'lowpass', frequencyHz: 8000 }, targetLufs: -32, peakCeilingDbtp: -14, reverbWet: 0.25, stereoWidth: 0.7 }
        }
      }
    },
    events: {
      letter:  { id: 'letter',  name: '飛信送達', bus: 'ui',     cooldownMs: 1500, priority: 'P1', maxVoices: { normal: 1, night_mode: 1 }, duckingMs: { normal: 600, night_mode: 400 }, ducking: [{ bus: 'bgm', gainMultiplier: { normal: 0.63, night_mode: 0.8 } }] },
      sword:   { id: 'sword',   name: '刀劍命中', bus: 'combat', cooldownMs: 80,   priority: 'P2', maxVoices: { normal: 4, night_mode: 2 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] },
      arrows:  { id: 'arrows',  name: '箭矢齊射', bus: 'combat', cooldownMs: 250,  priority: 'P3', maxVoices: { normal: 6, night_mode: 3 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] },
      hooves:  { id: 'hooves',  name: '馬蹄衝鋒', bus: 'combat', cooldownMs: 500,  priority: 'P2', maxVoices: { normal: 2, night_mode: 1 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] },
      siege:   { id: 'siege',   name: '攻城撞擊', bus: 'combat', cooldownMs: 800,  priority: 'P1', maxVoices: { normal: 1, night_mode: 1 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] },
      alarm:   { id: 'alarm',   name: '敵襲警報', bus: 'ui',     cooldownMs: 5000, priority: 'P0', maxVoices: { normal: 1, night_mode: 1 }, duckingMs: { normal: 600, night_mode: 600 }, ducking: [{ bus: 'bgm', gainMultiplier: { normal: 0.63, night_mode: 0.63 } }, { bus: 'combat', gainMultiplier: { normal: 0.7, night_mode: 0.7 } }], repeats: { normal: 2, night_mode: 1 } },
      victory: { id: 'victory', name: '勝利結算', bus: 'ui',     cooldownMs: 1000, priority: 'P1', maxVoices: { normal: 1, night_mode: 1 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] },
      click:   { id: 'click',   name: 'UI 點擊',  bus: 'ui',     cooldownMs: 50,   priority: 'P4', maxVoices: { normal: 2, night_mode: 1 }, duckingMs: { normal: 0, night_mode: 0 },     ducking: [] }
    },
    // 瀏覽器端近似項目明確標註（WebAudio 原生不提供 BS.1770/TruePeak/LRA/M-S/brickwall/IR）
    browserApproximations: [
      { fields: ['modes.*.master.integratedLufsTarget', 'modes.*.buses.*.targetLufs', 'modes.*.buses.combat.shortTermLufsCeiling'], note: 'WebAudio 無內建 BS.1770 響度量測，以 Gain staging 近似' },
      { fields: ['modes.*.master.truePeakCeilingDbtp', 'modes.*.buses.*.peakCeilingDbtp'], note: '無 true-peak oversampling，峰值上限為近似值' },
      { fields: ['modes.*.master.limiterApprox'], note: '以 DynamicsCompressor 近似 Limiter，非 brickwall limiter' },
      { fields: ['modes.*.master.loudnessRangeCeilingLu'], note: '瀏覽器端無即時 LRA 量測，僅為驗收目標' },
      { fields: ['modes.*.buses.ambience.reverbWet'], note: '未掛載 ConvolverNode IR，以低通環境底鳴近似' },
      { fields: ['modes.*.buses.ambience.stereoWidth', 'modes.*.panLimit'], note: '以 StereoPanner 夾限 Pan 近似，非 M/S 寬度處理' },
      { fields: ['modes.*.buses.*.filter'], note: '規格頻段 EQ 以單一低通濾波器近似' }
    ],
    exactInBrowser: ['gain', 'filter.frequencyHz', 'transition.durationMs', 'cooldownMs', 'priority', 'maxVoices', 'duckingMs', 'panLimit']
  };

  let ctx = null;
  let masterCompressor = null;
  let makeupGain = null;
  let masterGain = null;
  let bgmLowBus = null;
  let bgmMidBus = null;
  let bgmWarmFilter = null;
  let bgmFilter = null;
  let bgmModeGain = null;
  let bgmBusGain = null;
  let bgmGain = null;
  let combatFilter = null;
  let combatBusGain = null;
  let uiFilter = null;
  let uiBusGain = null;
  let ambienceFilter = null;
  let ambienceBusGain = null;
  let sfxFilter = null; // 向下相容別名 → 指向 combatFilter
  let sfxGain = null;
  let noiseBuffer = null;
  let droneNodes = null;

  const ERA_CATALOG = ['8bit', 'hybrid', '16bit'];
  const LOOP_CATALOG = ['title', 'map', 'map_march', 'camp', 'battle', 'boss_epic', 'boss_houken', 'boss_riboku', 'duel'];
  const JINGLE_CATALOG = ['victory', 'levelUp', 'recruit'];
  // v38/v41：逐槽位三段音源分層清單（純 8-bit / 8+16 混合 / 純 16-bit）＋ 雙世代響度對齊 gainTrim8 / gainTrim16
  const SLOT_BASE_CONFIG = {
    title:       { kind: 'loop',   hybridTier: '8bit',  gainTrim8: 0.98, gainTrim16: 0.88 },
    map:         { kind: 'loop',   hybridTier: '8bit',  gainTrim8: 0.98, gainTrim16: 0.88 },
    map_march:   { kind: 'loop',   hybridTier: '8bit',  gainTrim8: 0.99, gainTrim16: 0.88 },
    camp:        { kind: 'loop',   hybridTier: '16bit', gainTrim8: 0.96, gainTrim16: 0.90 },
    battle:      { kind: 'loop',   hybridTier: '8bit',  gainTrim8: 1.00, gainTrim16: 0.88 },
    boss_epic:   { kind: 'loop',   hybridTier: '16bit', gainTrim8: 0.98, gainTrim16: 0.86 },
    boss_houken: { kind: 'loop',   hybridTier: '16bit', gainTrim8: 0.98, gainTrim16: 0.85 },
    boss_riboku: { kind: 'loop',   hybridTier: '16bit', gainTrim8: 0.98, gainTrim16: 0.86 },
    duel:        { kind: 'loop',   hybridTier: '8bit',  gainTrim8: 1.00, gainTrim16: 0.88 },
    victory:     { kind: 'jingle', hybridTier: '8bit',  gainTrim8: 1.00, gainTrim16: 0.92 },
    levelUp:     { kind: 'jingle', hybridTier: '8bit',  gainTrim8: 1.00, gainTrim16: 0.92 },
    recruit:     { kind: 'jingle', hybridTier: '8bit',  gainTrim8: 1.00, gainTrim16: 0.92 }
  };

  let enabled = false;           // v38：新局預設靜音（零背景排程），玩家手動開音後自動寫入 prefs 跨重整記憶
  let bgmVolume = DEFAULT_BGM_VOLUME;
  let sfxVolume = DEFAULT_SFX_VOLUME;
  let audioProfile = 'standard'; // 'standard' (Muse-1 normal) | 'night' (Muse-1 night_mode)
  let audioEra = 'hybrid';       // '8bit' (純 8-bit) | 'hybrid' (8+16 混合分層) | '16bit' (純 16-bit)
  let audioSource = 'webaudio';  // 'webaudio' (default synth) | 'external' (global external mode)
  const slotOverrides = Object.create(null);
  const externalManifest = { loops: Object.create(null), jingles: Object.create(null) };
  const externalTierUrls = Object.create(null);
  const externalBufferCache = new Map();
  const externalPendingLoads = new Map();
  let pulse25Wave = null;
  let externalBgmSource = null;
  let externalFallbackCount = 0;
  let onDemandLoadCount = 0;
  let hasUserGesture = false;
  let pendingGestureUnlock = false;

  let bgmMode = 'none'; // 'none' | 'title' | 'map' | 'map_march' | 'camp' | 'battle' | 'boss_epic' | 'boss_houken' | 'boss_riboku' | 'duel'
  let rageIntensity = false; // Boss <50% HP 狂怒二階動態加速 (+15% tempo)
  let schedulerTimer = null;
  let fadeTimer = null;
  let nextNoteTime = 0;
  let stepIndex = 0;
  let barIndex = 0;
  let scheduledBeats = 0;
  let snareBeats = 0;
  let gongCount = 0;
  let duckCount = 0;
  let lastDuckMs = 0;
  let strikeCount = 0;
  let hitCount = 0;
  let lastStrike = null;
  let fanfareCount = 0;
  let levelUpCount = 0;
  let recruitCount = 0;
  let timingComboCount = 0;
  let shieldBreakHornCount = 0;

  // Muse-1 事件冷卻、優先級與聲部上限追蹤
  const eventLastPlayedMs = Object.create(null);
  const eventPlayedCounts = Object.create(null);
  let activeVoices = [];
  let cooldownDrops = 0;
  let voiceDrops = 0;

  // v36：致敬 FC 2A03 編制（脈波主旋律＋三角低音＋戰鼓/噪聲軍鼓）的 100% 原創 5 大 Loop（標題／行軍前段／行軍後段／一般戰／BOSS戰 ＋ 單挑）
  const BGM_PRESETS = {
    // Loop 1：標題主旋律「飛信啟程」（明快 D 五聲英雄序曲，溫潤不搶話）
    title: {
      stepSec: 0.25,
      tight: false,
      targetGain: 0.88,
      droneLevel: 0.026,
      droneFreqs: [73.42, 110.00], // D2 + A2
      drums: [0.64, 0, 0, 0.30, 0.56, 0, 0.34, 0],
      snare: [0, 0, 0.26, 0, 0, 0, 0.28, 0.18],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 146.83, dur: 0.90, level: 0.040 },
        '2:0': { freq: 196.00, dur: 0.85, level: 0.040 }
      },
      lead: {
        '0:0': { freq: 587.33, dur: 0.36, level: 0.036 }, // D5
        '0:2': { freq: 659.25, dur: 0.22, level: 0.034 }, // E5
        '0:4': { freq: 739.99, dur: 0.36, level: 0.038 }, // F#5
        '0:6': { freq: 880.00, dur: 0.38, level: 0.040 }, // A5
        '1:0': { freq: 987.77, dur: 0.42, level: 0.040 }, // B5
        '1:3': { freq: 880.00, dur: 0.22, level: 0.036 }, // A5
        '1:4': { freq: 739.99, dur: 0.34, level: 0.036 }, // F#5
        '1:6': { freq: 659.25, dur: 0.34, level: 0.034 }, // E5
        '2:0': { freq: 783.99, dur: 0.36, level: 0.038 }, // G5
        '2:2': { freq: 739.99, dur: 0.22, level: 0.034 }, // F#5
        '2:4': { freq: 659.25, dur: 0.34, level: 0.036 }, // E5
        '2:6': { freq: 587.33, dur: 0.36, level: 0.036 }, // D5
        '3:0': { freq: 440.00, dur: 0.26, level: 0.034 }, // A4
        '3:2': { freq: 659.25, dur: 0.34, level: 0.036 }, // E5
        '3:4': { freq: 587.33, dur: 0.72, level: 0.042 }  // D5 終止
      },
      bass: {
        '0:0': { freq: 146.83, dur: 0.42, level: 0.056 }, // D3
        '0:4': { freq: 220.00, dur: 0.40, level: 0.052 }, // A3
        '1:0': { freq: 123.47, dur: 0.42, level: 0.056 }, // B2
        '1:4': { freq: 185.00, dur: 0.40, level: 0.052 }, // F#3
        '2:0': { freq: 196.00, dur: 0.42, level: 0.056 }, // G3
        '2:4': { freq: 146.83, dur: 0.40, level: 0.052 }, // D3
        '3:0': { freq: 110.00, dur: 0.42, level: 0.056 }, // A2
        '3:4': { freq: 146.83, dur: 0.60, level: 0.058 }  // D3
      },
      synth16Style: 'harp',
      pad16: {
        '0:0': { freqs: [293.66, 369.99, 440.00], dur: 1.85, level: 0.022 }, // D
        '1:0': { freqs: [246.94, 293.66, 369.99], dur: 1.85, level: 0.022 }, // Bm
        '2:0': { freqs: [196.00, 246.94, 293.66], dur: 1.85, level: 0.022 }, // G
        '3:0': { freqs: [220.00, 277.18, 329.63], dur: 1.85, level: 0.023 }  // A7
      }
    },
    // Loop 4：一般戰「沙場交鋒」（疾走 8-bit 戰鼓＋緊湊脈波戰調，殘血狂怒自動 +15% 加速）
    battle: {
      stepSec: 0.22,
      tight: false,
      targetGain: 0.96,
      droneLevel: 0.044,
      droneFreqs: [73.42, 110.00], // D2 + A2 沉穩古戰場低鳴
      drums: [1.0, 0, 0.56, 0.40, 0.88, 0, 0.56, 0.32],
      snare: [0, 0, 0.44, 0, 0, 0.36, 0.52, 0.30],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 146.83, dur: 0.95, level: 0.052 }, // D3
        '2:0': { freq: 110.00, dur: 0.90, level: 0.050 }, // A2
        '3:4': { freq: 164.81, dur: 0.85, level: 0.052 }  // E3
      },
      lead: {
        '0:0': { freq: 587.33, dur: 0.24, level: 0.036 }, // D5
        '0:2': { freq: 659.25, dur: 0.18, level: 0.034 }, // E5
        '0:3': { freq: 698.46, dur: 0.22, level: 0.036 }, // F5
        '0:5': { freq: 587.33, dur: 0.20, level: 0.034 }, // D5
        '0:6': { freq: 880.00, dur: 0.34, level: 0.040 }, // A5
        '1:0': { freq: 783.99, dur: 0.26, level: 0.038 }, // G5
        '1:2': { freq: 698.46, dur: 0.20, level: 0.035 }, // F5
        '1:4': { freq: 659.25, dur: 0.28, level: 0.036 }, // E5
        '1:6': { freq: 523.25, dur: 0.30, level: 0.035 }, // C5
        '2:0': { freq: 587.33, dur: 0.24, level: 0.037 }, // D5
        '2:2': { freq: 698.46, dur: 0.20, level: 0.036 }, // F5
        '2:4': { freq: 880.00, dur: 0.28, level: 0.040 }, // A5
        '2:6': { freq: 932.33, dur: 0.32, level: 0.040 }, // Bb5
        '3:0': { freq: 880.00, dur: 0.28, level: 0.038 }, // A5
        '3:2': { freq: 698.46, dur: 0.20, level: 0.036 }, // F5
        '3:4': { freq: 659.25, dur: 0.24, level: 0.036 }, // E5
        '3:6': { freq: 587.33, dur: 0.36, level: 0.040 }  // D5
      },
      bass: {
        '0:0': { freq: 146.83, dur: 0.20, level: 0.058 },
        '0:2': { freq: 146.83, dur: 0.18, level: 0.052 },
        '0:4': { freq: 174.61, dur: 0.20, level: 0.056 },
        '0:6': { freq: 220.00, dur: 0.22, level: 0.058 },
        '1:0': { freq: 130.81, dur: 0.22, level: 0.056 },
        '1:4': { freq: 196.00, dur: 0.22, level: 0.056 },
        '2:0': { freq: 116.54, dur: 0.22, level: 0.058 },
        '2:4': { freq: 146.83, dur: 0.22, level: 0.056 },
        '3:0': { freq: 110.00, dur: 0.22, level: 0.058 },
        '3:4': { freq: 164.81, dur: 0.26, level: 0.058 }
      },
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [293.66, 349.23, 440.00], dur: 1.56, level: 0.022 }, // Dm
        '1:0': { freqs: [261.63, 329.63, 392.00], dur: 1.56, level: 0.022 }, // C
        '2:0': { freqs: [233.08, 293.66, 349.23], dur: 1.56, level: 0.022 }, // Bb
        '3:0': { freqs: [220.00, 277.18, 329.63], dur: 1.56, level: 0.024 }  // A7
      }
    },
    // Loop 5：BOSS 戰「天下決戰」（Ch.4–8 守將／雙連戰／每日試煉／名將連戰：壓迫 C 小調雙脈波＋戰號＋重鼓）
    boss_epic: {
      stepSec: 0.20,
      tight: true,
      targetGain: 0.99,
      droneLevel: 0.052,
      droneFreqs: [65.41, 98.00], // C2 + G2 史詩低沉五度
      drums: [1.0, 0.36, 0.74, 0.44, 0.96, 0.38, 0.80, 0.56],
      snare: [0, 0.38, 0.56, 0.34, 0.44, 0.48, 0.68, 0.76],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 130.81, dur: 0.88, level: 0.060 }, // C3
        '1:0': { freq: 155.56, dur: 0.84, level: 0.058 }, // Eb3
        '2:0': { freq: 116.54, dur: 0.88, level: 0.060 }, // Bb2
        '3:0': { freq: 98.00,  dur: 0.84, level: 0.058 }, // G2
        '3:4': { freq: 196.00, dur: 0.76, level: 0.060 }  // G3
      },
      lead: {
        '0:0': { freq: 523.25, dur: 0.24, level: 0.040 }, // C5
        '0:2': { freq: 622.25, dur: 0.18, level: 0.038 }, // Eb5
        '0:3': { freq: 587.33, dur: 0.18, level: 0.036 }, // D5
        '0:4': { freq: 523.25, dur: 0.22, level: 0.038 }, // C5
        '0:6': { freq: 783.99, dur: 0.34, level: 0.044 }, // G5
        '1:0': { freq: 739.99, dur: 0.22, level: 0.040 }, // F#5 緊張半音
        '1:2': { freq: 783.99, dur: 0.20, level: 0.042 }, // G5
        '1:4': { freq: 932.33, dur: 0.30, level: 0.042 }, // Bb5
        '1:6': { freq: 783.99, dur: 0.28, level: 0.040 }, // G5
        '2:0': { freq: 698.46, dur: 0.24, level: 0.040 }, // F5
        '2:2': { freq: 622.25, dur: 0.20, level: 0.038 }, // Eb5
        '2:4': { freq: 587.33, dur: 0.24, level: 0.038 }, // D5
        '2:6': { freq: 622.25, dur: 0.28, level: 0.040 }, // Eb5
        '3:0': { freq: 783.99, dur: 0.22, level: 0.042 }, // G5
        '3:2': { freq: 698.46, dur: 0.18, level: 0.038 }, // F5
        '3:4': { freq: 587.33, dur: 0.22, level: 0.038 }, // D5
        '3:6': { freq: 493.88, dur: 0.34, level: 0.042 }  // B4 導音回 C5
      },
      bass: {
        '0:0': { freq: 130.81, dur: 0.18, level: 0.062 },
        '0:2': { freq: 130.81, dur: 0.18, level: 0.056 },
        '0:4': { freq: 155.56, dur: 0.18, level: 0.060 },
        '0:6': { freq: 196.00, dur: 0.20, level: 0.062 },
        '1:0': { freq: 103.83, dur: 0.20, level: 0.060 },
        '1:4': { freq: 155.56, dur: 0.20, level: 0.060 },
        '2:0': { freq: 116.54, dur: 0.20, level: 0.060 },
        '2:4': { freq: 174.61, dur: 0.20, level: 0.060 },
        '3:0': { freq: 98.00,  dur: 0.20, level: 0.062 },
        '3:4': { freq: 146.83, dur: 0.22, level: 0.062 }
      },
      // 16-bit 模式專屬銅管弦樂合奏墊音（純 8-bit 模式自動略過，保留俐落 2A03 晶片質感）
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [261.63, 311.13, 392.00], dur: 1.42, level: 0.024 }, // Cm
        '1:0': { freqs: [207.65, 261.63, 311.13], dur: 1.42, level: 0.024 }, // Ab
        '2:0': { freqs: [233.08, 293.66, 349.23], dur: 1.42, level: 0.024 }, // Bb
        '3:0': { freqs: [196.00, 246.94, 293.66], dur: 1.42, level: 0.026 }  // G7 導音張力
      }
    },
    // v41 Loop 6：武神龐煖專屬「武神降臨」（Ch.7 咸陽／車輪戰龐煖波：D 弗里吉亞低銅管壓迫＋狂暴雙鼓）
    boss_houken: {
      stepSec: 0.192,
      tight: true,
      targetGain: 1.0,
      droneLevel: 0.056,
      droneFreqs: [73.42, 77.78], // D2 + Eb2 弗里吉亞半音窒息壓迫
      drums: [1.0, 0.52, 0.88, 0.44, 1.0, 0.56, 0.90, 0.68],
      snare: [0, 0.44, 0.62, 0.46, 0.52, 0.58, 0.74, 0.84],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 146.83, dur: 0.86, level: 0.064 }, // D3
        '1:0': { freq: 155.56, dur: 0.86, level: 0.064 }, // Eb3 凶煞半音
        '2:0': { freq: 130.81, dur: 0.84, level: 0.060 }, // C3
        '3:0': { freq: 110.00, dur: 0.88, level: 0.064 }, // A2
        '3:4': { freq: 155.56, dur: 0.72, level: 0.064 }  // Eb3 回逼 D3
      },
      lead: {
        '0:0': { freq: 587.33, dur: 0.22, level: 0.042 }, // D5
        '0:2': { freq: 622.25, dur: 0.20, level: 0.042 }, // Eb5
        '0:4': { freq: 698.46, dur: 0.20, level: 0.040 }, // F5
        '0:6': { freq: 622.25, dur: 0.26, level: 0.042 }, // Eb5
        '1:0': { freq: 783.99, dur: 0.24, level: 0.044 }, // G5
        '1:2': { freq: 830.61, dur: 0.22, level: 0.044 }, // Ab5 武神殺氣
        '1:4': { freq: 783.99, dur: 0.18, level: 0.040 }, // G5
        '1:6': { freq: 622.25, dur: 0.28, level: 0.042 }, // Eb5
        '2:0': { freq: 698.46, dur: 0.22, level: 0.040 }, // F5
        '2:2': { freq: 622.25, dur: 0.18, level: 0.038 }, // Eb5
        '2:4': { freq: 587.33, dur: 0.22, level: 0.040 }, // D5
        '2:6': { freq: 523.25, dur: 0.26, level: 0.040 }, // C5
        '3:0': { freq: 622.25, dur: 0.20, level: 0.042 }, // Eb5
        '3:2': { freq: 587.33, dur: 0.18, level: 0.040 }, // D5
        '3:4': { freq: 554.37, dur: 0.24, level: 0.042 }, // C#5
        '3:6': { freq: 440.00, dur: 0.32, level: 0.044 }  // A4 猛劈起勢
      },
      bass: {
        '0:0': { freq: 146.83, dur: 0.18, level: 0.066 },
        '0:2': { freq: 146.83, dur: 0.18, level: 0.060 },
        '0:4': { freq: 155.56, dur: 0.18, level: 0.064 },
        '0:6': { freq: 146.83, dur: 0.18, level: 0.062 },
        '1:0': { freq: 155.56, dur: 0.20, level: 0.066 },
        '1:4': { freq: 116.54, dur: 0.20, level: 0.062 },
        '2:0': { freq: 130.81, dur: 0.20, level: 0.062 },
        '2:4': { freq: 116.54, dur: 0.20, level: 0.062 },
        '3:0': { freq: 110.00, dur: 0.20, level: 0.066 },
        '3:4': { freq: 155.56, dur: 0.22, level: 0.066 }
      },
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [146.83, 220.00, 293.66], dur: 1.38, level: 0.026 }, // D5 power
        '1:0': { freqs: [155.56, 233.08, 311.13], dur: 1.38, level: 0.026 }, // Eb5 dark
        '2:0': { freqs: [130.81, 196.00, 261.63], dur: 1.38, level: 0.025 }, // C5
        '3:0': { freqs: [110.00, 164.81, 220.00], dur: 1.38, level: 0.028 }  // A5 tension
      }
    },
    // v41 Loop 7：大將軍李牧專屬「天下棋局・終章」（Ch.8 洛陽終戰／車輪戰李牧波：E 和聲小調宮廷戰鼓＋壯烈弦銅管）
    boss_riboku: {
      stepSec: 0.188,
      tight: true,
      targetGain: 1.0,
      droneLevel: 0.052,
      droneFreqs: [82.41, 123.47], // E2 + B2 壯闊終戰五度
      drums: [1.0, 0.34, 0.72, 0.50, 0.94, 0.38, 0.82, 0.60],
      snare: [0.22, 0.42, 0.64, 0.36, 0.48, 0.56, 0.78, 0.86],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 164.81, dur: 0.92, level: 0.062 }, // E3
        '1:0': { freq: 130.81, dur: 0.88, level: 0.060 }, // C3
        '2:0': { freq: 110.00, dur: 0.88, level: 0.060 }, // A2
        '3:0': { freq: 123.47, dur: 0.86, level: 0.062 }, // B2
        '3:4': { freq: 246.94, dur: 0.74, level: 0.062 }  // B3 高鳴終章
      },
      lead: {
        '0:0': { freq: 659.25, dur: 0.24, level: 0.042 }, // E5
        '0:2': { freq: 739.99, dur: 0.18, level: 0.038 }, // F#5
        '0:3': { freq: 783.99, dur: 0.18, level: 0.040 }, // G5
        '0:4': { freq: 987.77, dur: 0.32, level: 0.044 }, // B5 史詩揚起
        '0:6': { freq: 932.33, dur: 0.22, level: 0.040 }, // Bb5 -> A5
        '1:0': { freq: 1046.50, dur: 0.28, level: 0.045 }, // C6 頂峰
        '1:2': { freq: 987.77, dur: 0.20, level: 0.042 }, // B5
        '1:4': { freq: 880.00, dur: 0.24, level: 0.042 }, // A5
        '1:6': { freq: 783.99, dur: 0.26, level: 0.040 }, // G5
        '2:0': { freq: 880.00, dur: 0.24, level: 0.042 }, // A5
        '2:2': { freq: 783.99, dur: 0.18, level: 0.038 }, // G5
        '2:4': { freq: 739.99, dur: 0.22, level: 0.040 }, // F#5
        '2:6': { freq: 659.25, dur: 0.28, level: 0.040 }, // E5
        '3:0': { freq: 739.99, dur: 0.20, level: 0.042 }, // F#5
        '3:2': { freq: 783.99, dur: 0.18, level: 0.040 }, // G5
        '3:4': { freq: 622.25, dur: 0.24, level: 0.042 }, // D#5 和聲小調導音
        '3:6': { freq: 739.99, dur: 0.32, level: 0.044 }  // F#5 歸 E5
      },
      bass: {
        '0:0': { freq: 164.81, dur: 0.18, level: 0.062 },
        '0:2': { freq: 164.81, dur: 0.18, level: 0.056 },
        '0:4': { freq: 196.00, dur: 0.18, level: 0.060 },
        '0:6': { freq: 246.94, dur: 0.20, level: 0.062 },
        '1:0': { freq: 130.81, dur: 0.20, level: 0.062 },
        '1:4': { freq: 196.00, dur: 0.20, level: 0.060 },
        '2:0': { freq: 110.00, dur: 0.20, level: 0.062 },
        '2:4': { freq: 164.81, dur: 0.20, level: 0.060 },
        '3:0': { freq: 123.47, dur: 0.20, level: 0.064 },
        '3:4': { freq: 185.00, dur: 0.22, level: 0.064 }
      },
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [329.63, 392.00, 493.88], dur: 1.38, level: 0.025 }, // Em
        '1:0': { freqs: [261.63, 329.63, 392.00], dur: 1.38, level: 0.025 }, // C
        '2:0': { freqs: [220.00, 261.63, 329.63], dur: 1.38, level: 0.025 }, // Am
        '3:0': { freqs: [246.94, 311.13, 369.99], dur: 1.38, level: 0.027 }  // B7 終章宏大張力
      }
    },
    // 一騎討單挑：緊湊雙鼓點（主戰鼓＋軍鼓/副鼓交錯推進）與低沉張力 Drone
    duel: {
      stepSec: 0.205,
      tight: true,
      targetGain: 1.0,
      droneLevel: 0.055,
      droneFreqs: [73.42, 103.83], // D2 + G#2 緊繃單挑低鳴
      drums: [1.0, 0, 0.74, 0.48, 0.94, 0, 0.78, 0.54],
      snare: [0.42, 0.70, 0.36, 0.80, 0.44, 0.72, 0.86, 0.94],
      hornCycleBars: 4,
      horns: {
        '1:0': { freq: 110.00, dur: 0.74, level: 0.054 }, // A2
        '3:0': { freq: 146.83, dur: 0.68, level: 0.056 }  // D3
      },
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [146.83, 220.00, 293.66], dur: 1.45, level: 0.023 }, // D5
        '1:0': { freqs: [146.83, 207.65, 293.66], dur: 1.45, level: 0.023 }, // Ddim tension
        '2:0': { freqs: [130.81, 196.00, 261.63], dur: 1.45, level: 0.023 }, // C5
        '3:0': { freqs: [110.00, 164.81, 220.00], dur: 1.45, level: 0.024 }  // A5
      }
    },
    // Loop 2：行軍前段（Ch.1–Ch.3）「中原初陣」— 輕快五聲 8-bit 原野行軍曲
    map: {
      stepSec: 0.29,
      tight: false,
      targetGain: 0.92,
      droneLevel: 0.030,
      droneFreqs: [73.42, 110.00], // D2 + A2
      drums: [0.74, 0, 0, 0.38, 0.64, 0, 0.34, 0],
      snare: [0, 0, 0.30, 0, 0, 0, 0.32, 0],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 293.66, dur: 0.55, level: 0.044 },
        '2:0': { freq: 220.00, dur: 0.55, level: 0.042 }
      },
      lead: {
        '0:0': { freq: 587.33, dur: 0.32, level: 0.036 }, // D5
        '0:2': { freq: 659.25, dur: 0.24, level: 0.034 }, // E5
        '0:4': { freq: 783.99, dur: 0.32, level: 0.038 }, // G5
        '0:6': { freq: 880.00, dur: 0.34, level: 0.040 }, // A5
        '1:0': { freq: 880.00, dur: 0.44, level: 0.038 }, // A5
        '1:4': { freq: 783.99, dur: 0.30, level: 0.036 }, // G5
        '1:6': { freq: 659.25, dur: 0.30, level: 0.034 }, // E5
        '2:0': { freq: 587.33, dur: 0.32, level: 0.036 }, // D5
        '2:2': { freq: 659.25, dur: 0.24, level: 0.034 }, // E5
        '2:4': { freq: 587.33, dur: 0.30, level: 0.036 }, // D5
        '2:6': { freq: 440.00, dur: 0.34, level: 0.034 }, // A4
        '3:0': { freq: 493.88, dur: 0.30, level: 0.034 }, // B4
        '3:2': { freq: 587.33, dur: 0.26, level: 0.036 }, // D5
        '3:4': { freq: 659.25, dur: 0.56, level: 0.038 }  // E5
      },
      bass: {
        '0:0': { freq: 146.83, dur: 0.38, level: 0.054 },
        '0:4': { freq: 220.00, dur: 0.36, level: 0.050 },
        '1:0': { freq: 196.00, dur: 0.38, level: 0.054 },
        '1:4': { freq: 146.83, dur: 0.36, level: 0.050 },
        '2:0': { freq: 146.83, dur: 0.38, level: 0.054 },
        '2:4': { freq: 110.00, dur: 0.36, level: 0.050 },
        '3:0': { freq: 123.47, dur: 0.38, level: 0.052 },
        '3:4': { freq: 164.81, dur: 0.42, level: 0.054 }
      },
      synth16Style: 'harp',
      pad16: {
        '0:0': { freqs: [293.66, 329.63, 440.00], dur: 2.10, level: 0.022 }, // Dadd9
        '1:0': { freqs: [196.00, 293.66, 392.00], dur: 2.10, level: 0.022 }, // G5
        '2:0': { freqs: [293.66, 369.99, 440.00], dur: 2.10, level: 0.022 }, // D
        '3:0': { freqs: [246.94, 329.63, 392.00], dur: 2.10, level: 0.022 }  // Em7
      }
    },
    // Loop 3：行軍後段（Ch.4–Ch.8）「大秦東征」— 雄渾 8-bit 進軍曲＋馬蹄軍鼓
    map_march: {
      stepSec: 0.26,
      tight: false,
      targetGain: 0.94,
      droneLevel: 0.036,
      droneFreqs: [65.41, 98.00], // C2 + G2 雄渾行軍五度
      drums: [0.84, 0, 0.44, 0, 0.78, 0, 0.48, 0.34],
      snare: [0, 0.28, 0.38, 0, 0, 0.30, 0.42, 0.34],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 261.63, dur: 0.54, level: 0.048 },
        '2:0': { freq: 196.00, dur: 0.54, level: 0.046 }
      },
      lead: {
        '0:0': { freq: 523.25, dur: 0.30, level: 0.038 }, // C5
        '0:2': { freq: 587.33, dur: 0.22, level: 0.035 }, // D5
        '0:4': { freq: 622.25, dur: 0.32, level: 0.038 }, // Eb5
        '0:6': { freq: 783.99, dur: 0.34, level: 0.042 }, // G5
        '1:0': { freq: 698.46, dur: 0.38, level: 0.040 }, // F5
        '1:4': { freq: 622.25, dur: 0.30, level: 0.038 }, // Eb5
        '1:6': { freq: 587.33, dur: 0.28, level: 0.036 }, // D5
        '2:0': { freq: 523.25, dur: 0.30, level: 0.038 }, // C5
        '2:2': { freq: 622.25, dur: 0.24, level: 0.036 }, // Eb5
        '2:4': { freq: 587.33, dur: 0.30, level: 0.038 }, // D5
        '2:6': { freq: 392.00, dur: 0.32, level: 0.036 }, // G4
        '3:0': { freq: 466.16, dur: 0.30, level: 0.036 }, // Bb4
        '3:2': { freq: 587.33, dur: 0.26, level: 0.038 }, // D5
        '3:4': { freq: 523.25, dur: 0.58, level: 0.042 }  // C5
      },
      bass: {
        '0:0': { freq: 130.81, dur: 0.34, level: 0.058 },
        '0:4': { freq: 196.00, dur: 0.34, level: 0.054 },
        '1:0': { freq: 174.61, dur: 0.34, level: 0.058 },
        '1:4': { freq: 155.56, dur: 0.34, level: 0.054 },
        '2:0': { freq: 103.83, dur: 0.34, level: 0.058 },
        '2:4': { freq: 130.81, dur: 0.34, level: 0.054 },
        '3:0': { freq: 116.54, dur: 0.34, level: 0.056 },
        '3:4': { freq: 130.81, dur: 0.44, level: 0.058 }
      },
      synth16Style: 'brass',
      pad16: {
        '0:0': { freqs: [261.63, 311.13, 392.00], dur: 1.85, level: 0.022 }, // Cm
        '1:0': { freqs: [174.61, 207.65, 261.63], dur: 1.85, level: 0.022 }, // Fm
        '2:0': { freqs: [207.65, 261.63, 311.13], dur: 1.85, level: 0.022 }, // Ab
        '3:0': { freqs: [233.08, 293.66, 349.23], dur: 1.85, level: 0.023 }  // Bb
      }
    },
    // Loop 6（v37 新增）：城池／軍營安營曲「飛信軍帳」（預設 16-bit 溫潤豎琴弦樂，純 8-bit 則轉俐落懷舊城鎮小調）
    camp: {
      stepSec: 0.31,
      tight: false,
      targetGain: 0.90,
      droneLevel: 0.028,
      droneFreqs: [98.00, 146.83], // G2 + D3 溫和安營低音
      drums: [0.34, 0, 0, 0, 0.28, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0.16, 0],
      hornCycleBars: 4,
      horns: {
        '0:0': { freq: 196.00, dur: 0.95, level: 0.032 },
        '2:0': { freq: 164.81, dur: 0.90, level: 0.030 }
      },
      lead: {
        '0:0': { freq: 392.00, dur: 0.38, level: 0.034 }, // G4
        '0:2': { freq: 493.88, dur: 0.32, level: 0.034 }, // B4
        '0:4': { freq: 587.33, dur: 0.44, level: 0.036 }, // D5
        '0:6': { freq: 783.99, dur: 0.42, level: 0.038 }, // G5
        '1:0': { freq: 659.25, dur: 0.48, level: 0.036 }, // E5
        '1:4': { freq: 587.33, dur: 0.40, level: 0.034 }, // D5
        '1:6': { freq: 493.88, dur: 0.36, level: 0.034 }, // B4
        '2:0': { freq: 523.25, dur: 0.42, level: 0.036 }, // C5
        '2:2': { freq: 587.33, dur: 0.30, level: 0.034 }, // D5
        '2:4': { freq: 659.25, dur: 0.44, level: 0.036 }, // E5
        '2:6': { freq: 587.33, dur: 0.36, level: 0.034 }, // D5
        '3:0': { freq: 493.88, dur: 0.34, level: 0.034 }, // B4
        '3:2': { freq: 440.00, dur: 0.32, level: 0.034 }, // A4
        '3:4': { freq: 392.00, dur: 0.85, level: 0.038 }  // G4
      },
      bass: {
        '0:0': { freq: 196.00, dur: 0.52, level: 0.048 }, // G3
        '0:4': { freq: 146.83, dur: 0.50, level: 0.044 }, // D3
        '1:0': { freq: 164.81, dur: 0.52, level: 0.048 }, // E3
        '1:4': { freq: 123.47, dur: 0.50, level: 0.044 }, // B2
        '2:0': { freq: 130.81, dur: 0.52, level: 0.048 }, // C3
        '2:4': { freq: 164.81, dur: 0.50, level: 0.044 }, // E3
        '3:0': { freq: 146.83, dur: 0.52, level: 0.048 }, // D3
        '3:4': { freq: 196.00, dur: 0.65, level: 0.050 }  // G3
      },
      synth16Style: 'harp',
      pad16: {
        '0:0': { freqs: [196.00, 246.94, 293.66], dur: 2.15, level: 0.024 }, // G
        '1:0': { freqs: [164.81, 196.00, 246.94], dur: 2.15, level: 0.024 }, // Em
        '2:0': { freqs: [130.81, 164.81, 196.00], dur: 2.15, level: 0.024 }, // C
        '3:0': { freqs: [146.83, 185.00, 220.00], dur: 2.15, level: 0.024 }  // D
      }
    }
  };

  const clampNum = (val, min, max) => Math.max(min, Math.min(max, val));
  const getModeKey = () => (audioProfile === 'night' ? 'night_mode' : 'normal');
  const getModeCfg = () => MUSE1_SPEC.modes[getModeKey()];

  function sanitizeVolume(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.round(clampNum(n, 0, 1) * 100) / 100;
  }

  function resolveSlotConfig(slotId) {
    const base = SLOT_BASE_CONFIG[slotId] || { kind: 'loop', hybridTier: '8bit', gainTrim8: 1.0, gainTrim16: 0.90 };
    const ov = slotOverrides[slotId] || {};
    const eraTier = audioEra === '8bit' ? '8bit' : audioEra === '16bit' ? '16bit' : base.hybridTier;
    const synthFallbackTier = (ov.tier === '8bit' || ov.tier === '16bit') ? ov.tier : eraTier;
    const slotTierMap = externalTierUrls[slotId] || null;
    const tierSpecificUrl = (ov.tierUrls && ov.tierUrls[synthFallbackTier]) || (slotTierMap && slotTierMap[synthFallbackTier]) || null;
    const genericUrl = ov.externalUrl || (base.kind === 'jingle' ? externalManifest.jingles[slotId] : externalManifest.loops[slotId]) || null;
    const extUrl = tierSpecificUrl || genericUrl || null;
    let tier = synthFallbackTier;
    if (ov.tier === 'external' || (audioSource === 'external' && !ov.tier) || (ov.autoTierExternal && tierSpecificUrl)) {
      tier = 'external';
    }
    const baseTrim = synthFallbackTier === '16bit' ? (base.gainTrim16 ?? 0.90) : (base.gainTrim8 ?? 1.0);
    const gainTrim = Number.isFinite(Number(ov.gainTrim)) ? clampNum(Number(ov.gainTrim), 0.4, 1.5) : baseTrim;
    return {
      slotId,
      kind: base.kind,
      tier,
      synthFallbackTier,
      gainTrim: Number(gainTrim.toFixed(2)),
      externalUrl: extUrl
    };
  }

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const prefs = JSON.parse(raw);
      if (typeof prefs.sfx === 'boolean') enabled = prefs.sfx;
      if (prefs.bgmVolume !== undefined) bgmVolume = sanitizeVolume(prefs.bgmVolume, DEFAULT_BGM_VOLUME);
      if (prefs.sfxVolume !== undefined) sfxVolume = sanitizeVolume(prefs.sfxVolume, DEFAULT_SFX_VOLUME);
      if (prefs.audioEra === '8bit' || prefs.audioEra === 'hybrid' || prefs.audioEra === '16bit') {
        audioEra = prefs.audioEra;
      }
      if (prefs.night_mode && typeof prefs.night_mode.enabled === 'boolean') {
        audioProfile = prefs.night_mode.enabled ? 'night' : 'standard';
      } else if (prefs.audioProfile === 'night' || prefs.audioProfile === 'standard') {
        audioProfile = prefs.audioProfile;
      }
    }
  } catch (_) {}

  function persistPref() {
    try {
      let existing = {};
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') existing = parsed;
      }
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        ...existing,
        sfx: enabled,
        bgmVolume,
        sfxVolume,
        audioProfile,
        audioEra,
        night_mode: { ...(existing.night_mode || {}), enabled: audioProfile === 'night' }
      }));
    } catch (_) {}
  }

  function createNoiseBuffer(c) {
    const length = Math.max(1, Math.floor(c.sampleRate * 0.40));
    const buf = c.createBuffer(1, length, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function ensureCtx() {
    if (!enabled || document.hidden) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      const now = ctx.currentTime;
      const m = getModeCfg();
      const lim = m.master.limiterApprox;

      // Master Limiter 近似（DynamicsCompressorNode）→ destination
      masterCompressor = ctx.createDynamicsCompressor();
      masterCompressor.threshold.setValueAtTime(lim.thresholdDb, now);
      masterCompressor.ratio.setValueAtTime(lim.ratio, now);
      masterCompressor.attack.setValueAtTime(lim.attackMs / 1000, now);
      masterCompressor.release.setValueAtTime(lim.releaseMs / 1000, now);
      masterCompressor.knee.setValueAtTime(lim.kneeDb, now);
      masterCompressor.connect(ctx.destination);

      // 工作室補償增益（+9.1 dB，位於 masterGain 之後、Limiter 之前，既放大聽感又防削波破音）
      makeupGain = ctx.createGain();
      makeupGain.gain.setValueAtTime(SYNTH_MAKEUP_GAIN, now);
      makeupGain.connect(masterCompressor);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(m.master.gain, now);
      masterGain.connect(makeupGain);

      // Bus 1: BGM（低／中頻戰鼓與號角 → 溫潤低通 → Muse-1 BGM LPF → modeGain → busGain → bgmGain → masterGain）
      bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(bgmVolume, now);
      bgmGain.connect(masterGain);

      bgmBusGain = ctx.createGain();
      bgmBusGain.gain.setValueAtTime(m.buses.bgm.gain, now);
      bgmBusGain.connect(bgmGain);

      bgmModeGain = ctx.createGain();
      bgmModeGain.gain.setValueAtTime(0, now);
      bgmModeGain.connect(bgmBusGain);

      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.setValueAtTime(m.buses.bgm.filter.frequencyHz, now);
      bgmFilter.Q.setValueAtTime(0.6, now);
      bgmFilter.connect(bgmModeGain);

      bgmWarmFilter = ctx.createBiquadFilter();
      bgmWarmFilter.type = 'lowpass';
      bgmWarmFilter.frequency.setValueAtTime(2400, now);
      bgmWarmFilter.Q.setValueAtTime(0.65, now);
      bgmWarmFilter.connect(bgmFilter);

      bgmLowBus = ctx.createGain();
      bgmLowBus.gain.setValueAtTime(1.28, now);
      bgmLowBus.connect(bgmWarmFilter);

      bgmMidBus = ctx.createGain();
      bgmMidBus.gain.setValueAtTime(1.75, now);
      bgmMidBus.connect(bgmWarmFilter);

      // SFX 使用者總音量匯流排
      sfxGain = ctx.createGain();
      sfxGain.gain.setValueAtTime(sfxVolume, now);
      sfxGain.connect(masterGain);

      // Bus 2: Combat（刀劍／箭矢／馬蹄／攻城／一騎討）
      combatBusGain = ctx.createGain();
      combatBusGain.gain.setValueAtTime(m.buses.combat.gain, now);
      combatBusGain.connect(sfxGain);

      combatFilter = ctx.createBiquadFilter();
      combatFilter.type = 'lowpass';
      combatFilter.frequency.setValueAtTime(m.buses.combat.filter.frequencyHz, now);
      combatFilter.Q.setValueAtTime(0.6, now);
      combatFilter.connect(combatBusGain);
      sfxFilter = combatFilter;

      // Bus 3: UI（點擊／飛信送達／敵襲警報／勝利結算）
      uiBusGain = ctx.createGain();
      uiBusGain.gain.setValueAtTime(m.buses.ui.gain, now);
      uiBusGain.connect(sfxGain);

      uiFilter = ctx.createBiquadFilter();
      uiFilter.type = 'lowpass';
      uiFilter.frequency.setValueAtTime(m.buses.ui.filter.frequencyHz, now);
      uiFilter.Q.setValueAtTime(0.6, now);
      uiFilter.connect(uiBusGain);

      // Bus 4: Ambience（古戰場低鳴 Drone 環境層，受 bgmGain 與靜音／背景零排程同控）
      ambienceBusGain = ctx.createGain();
      ambienceBusGain.gain.setValueAtTime(m.buses.ambience.gain, now);
      ambienceBusGain.connect(bgmGain);

      ambienceFilter = ctx.createBiquadFilter();
      ambienceFilter.type = 'lowpass';
      ambienceFilter.frequency.setValueAtTime(m.buses.ambience.filter.frequencyHz, now);
      ambienceFilter.Q.setValueAtTime(0.6, now);
      ambienceFilter.connect(ambienceBusGain);

      noiseBuffer = createNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Muse-1 800ms 平滑過渡（AudioParam.setTargetAtTime, timeConstant = 0.267s）
  function setTargetSmooth(param, targetVal, tauSec = MUSE1_SPEC.transition.timeConstantMs / 1000, allowNeg = false) {
    if (!ctx || !param) return;
    try {
      const now = ctx.currentTime;
      const safeTarget = allowNeg ? targetVal : Math.max(0, targetVal);
      param.cancelScheduledValues(now);
      param.setTargetAtTime(safeTarget, now, Math.max(0.015, tauSec));
    } catch (_) {}
  }

  function applyAudioProfileNodes(tauSec = MUSE1_SPEC.transition.timeConstantMs / 1000) {
    if (!ctx || !enabled || document.hidden) return;
    const m = getModeCfg();
    const lim = m.master.limiterApprox;
    if (masterGain) setTargetSmooth(masterGain.gain, m.master.gain, tauSec);
    if (masterCompressor) {
      setTargetSmooth(masterCompressor.threshold, lim.thresholdDb, tauSec, true);
      setTargetSmooth(masterCompressor.ratio, lim.ratio, tauSec);
    }
    if (bgmBusGain) setTargetSmooth(bgmBusGain.gain, m.buses.bgm.gain, tauSec);
    if (bgmFilter) setTargetSmooth(bgmFilter.frequency, m.buses.bgm.filter.frequencyHz, tauSec);
    if (combatBusGain) setTargetSmooth(combatBusGain.gain, m.buses.combat.gain, tauSec);
    if (combatFilter) setTargetSmooth(combatFilter.frequency, m.buses.combat.filter.frequencyHz, tauSec);
    if (uiBusGain) setTargetSmooth(uiBusGain.gain, m.buses.ui.gain, tauSec);
    if (uiFilter) setTargetSmooth(uiFilter.frequency, m.buses.ui.filter.frequencyHz, tauSec);
    if (ambienceBusGain) setTargetSmooth(ambienceBusGain.gain, m.buses.ambience.gain, tauSec);
    if (ambienceFilter) setTargetSmooth(ambienceFilter.frequency, m.buses.ambience.filter.frequencyHz, tauSec);
  }

  function rampParam(param, targetVal, durationSec) {
    if (!ctx || !param) return;
    try {
      const now = ctx.currentTime;
      const safeTarget = Math.max(0, targetVal);
      param.cancelScheduledValues(now);
      param.setValueAtTime(Math.max(0, param.value), now);
      param.linearRampToValueAtTime(safeTarget, now + Math.max(0.015, durationSec));
    } catch (_) {}
  }

  function stopExternalBgm() {
    if (!externalBgmSource) return;
    const src = externalBgmSource;
    externalBgmSource = null;
    try { src.stop(0); } catch (_) {}
    try { src.disconnect(); } catch (_) {}
  }

  function stopScheduler() {
    stopExternalBgm();
    if (schedulerTimer !== null) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (fadeTimer !== null) {
      clearTimeout(fadeTimer);
      fadeTimer = null;
    }
  }

  // v37：正統 FC 2A03 25% 佔空比脈波 PeriodicWave（快取複用，零額外分配）
  function getPulse25Wave(c) {
    if (pulse25Wave) return pulse25Wave;
    try {
      if (typeof c.createPeriodicWave === 'function') {
        const harmonics = 16;
        const real = new Float32Array(harmonics);
        const imag = new Float32Array(harmonics);
        for (let n = 1; n < harmonics; n += 1) {
          imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
        }
        pulse25Wave = c.createPeriodicWave(real, imag);
        return pulse25Wave;
      }
    } catch (_) {}
    return null;
  }

  // v36/v37：FC 2A03 風格脈波主旋律（8-bit 槽使用 25% 脈波清脆晶片聲，完整受深夜耳機濾波與 4 層 Bus 控制）
  function schedulePulseLead(c, dest, time, freq, dur = 0.24, level = 0.038, use25Duty = true) {
    try {
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      const wave = use25Duty ? getPulse25Wave(c) : null;
      if (wave) osc.setPeriodicWave(wave);
      else osc.type = 'square';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(audioProfile === 'night' ? 1850 : 3200, time);
      filter.Q.setValueAtTime(0.7, time);
      const safeDur = Math.max(0.06, dur);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level * 1.45, time + 0.007);
      gain.gain.setValueAtTime(level * 1.18, time + safeDur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + safeDur + 0.015);
    } catch (_) {}
  }

  // v36：FC 2A03 風格三角波行進低音（紮實清亮，錨定 8-bit 律動）
  function scheduleTriBass(c, dest, time, freq, dur = 0.28, level = 0.056) {
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      const safeDur = Math.max(0.06, dur);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level * 1.65, time + 0.006);
      gain.gain.setValueAtTime(level * 1.45, time + safeDur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + safeDur + 0.015);
    } catch (_) {}
  }

  // v37：16-bit 史詩銅管弦樂合奏（雙失諧鋸齒波 ±5 cents ＋ 動態低通濾波包絡，供 BOSS 戰 16-bit 層使用）
  function schedule16BitBrass(c, dest, time, freqs = [], dur = 1.2, level = 0.024) {
    if (!Array.isArray(freqs) || freqs.length === 0) return;
    try {
      const safeDur = Math.max(0.18, dur);
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      filter.type = 'lowpass';
      const peakCutoff = audioProfile === 'night' ? 1450 : 2400;
      filter.frequency.setValueAtTime(680, time);
      filter.frequency.linearRampToValueAtTime(peakCutoff, time + Math.min(0.14, safeDur * 0.22));
      filter.frequency.exponentialRampToValueAtTime(audioProfile === 'night' ? 920 : 1380, time + safeDur);
      filter.Q.setValueAtTime(1.1, time);

      const perNote = level / Math.sqrt(freqs.length);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(perNote * 1.65, time + Math.min(0.12, safeDur * 0.18));
      gain.gain.setValueAtTime(perNote * 1.35, time + safeDur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);
      filter.connect(gain);
      gain.connect(dest);

      freqs.forEach((f) => {
        [-5, 5].forEach((detune) => {
          const osc = c.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, time);
          osc.detune.setValueAtTime(detune, time);
          osc.connect(filter);
          osc.start(time);
          osc.stop(time + safeDur + 0.02);
        });
      });
    } catch (_) {}
  }

  // v37：16-bit 溫潤城池豎琴／弦樂墊音（三角＋泛音正弦波柔化合奏，供城池／軍營 camp 16-bit 層使用）
  function schedule16BitHarpPad(c, dest, time, freqs = [], dur = 1.8, level = 0.024) {
    if (!Array.isArray(freqs) || freqs.length === 0) return;
    try {
      const safeDur = Math.max(0.24, dur);
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(audioProfile === 'night' ? 1400 : 2100, time);
      filter.Q.setValueAtTime(0.65, time);

      const perNote = level / Math.sqrt(freqs.length);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(perNote * 1.55, time + Math.min(0.24, safeDur * 0.25));
      gain.gain.setValueAtTime(perNote * 1.25, time + safeDur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);
      filter.connect(gain);
      gain.connect(dest);

      freqs.forEach((f, idx) => {
        const osc = c.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -3 : 4, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + safeDur + 0.02);
      });
    } catch (_) {}
  }

  // v38：16-bit 溫潤主旋律音色（brass 走雙失諧鋸齒＋三角低通掃頻；harp 走三角＋八度柔泛音，與 8-bit 25% 脈波拉開聽感）
  function schedule16BitLead(c, dest, time, freq, dur = 0.28, level = 0.036, style = 'brass') {
    try {
      const safeDur = Math.max(0.08, dur);
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      filter.type = 'lowpass';
      const isHarp = style === 'harp';
      const peakCut = audioProfile === 'night' ? (isHarp ? 1650 : 1550) : (isHarp ? 2750 : 2550);
      filter.frequency.setValueAtTime(isHarp ? 1100 : 860, time);
      filter.frequency.linearRampToValueAtTime(peakCut, time + Math.min(0.045, safeDur * 0.25));
      filter.frequency.exponentialRampToValueAtTime(audioProfile === 'night' ? 980 : 1480, time + safeDur);
      filter.Q.setValueAtTime(isHarp ? 0.7 : 0.95, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level * 1.24, time + Math.min(0.018, safeDur * 0.16));
      gain.gain.setValueAtTime(level * 1.02, time + safeDur * 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);
      filter.connect(gain);
      gain.connect(dest);

      const osc1 = c.createOscillator();
      osc1.type = isHarp ? 'triangle' : 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc1.detune.setValueAtTime(-4, time);
      osc1.connect(filter);
      osc1.start(time);
      osc1.stop(time + safeDur + 0.02);

      const osc2 = c.createOscillator();
      const subG = c.createGain();
      osc2.type = isHarp ? 'sine' : 'triangle';
      osc2.frequency.setValueAtTime(isHarp ? freq * 2 : freq, time);
      osc2.detune.setValueAtTime(isHarp ? 2 : 5, time);
      subG.gain.setValueAtTime(isHarp ? 0.24 : 0.58, time);
      osc2.connect(subG);
      subG.connect(filter);
      osc2.start(time);
      osc2.stop(time + safeDur + 0.02);
    } catch (_) {}
  }

  // v36/v37/v38：逐槽位可替換音源介面（按需懶載入＋併發去重，僅於實際播放該槽位世代時抓取並自動對齊 gainTrim，失敗無縫退回 Web Audio）
  async function loadExternalAudioBuffer(url) {
    if (!url || !ctx) return null;
    if (externalBufferCache.has(url)) return externalBufferCache.get(url);
    if (externalPendingLoads.has(url)) return externalPendingLoads.get(url);
    onDemandLoadCount += 1;
    const reqPromise = (async () => {
      try {
        const res = await fetch(url);
        if (!res || !res.ok) return null;
        const arr = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        externalBufferCache.set(url, buf);
        return buf;
      } catch (_) {
        return null;
      } finally {
        externalPendingLoads.delete(url);
      }
    })();
    externalPendingLoads.set(url, reqPromise);
    return reqPromise;
  }

  function tryStartExternalLoop(mode, fadeInSec = 0.36) {
    const slotCfg = resolveSlotConfig(mode);
    if (slotCfg.tier !== 'external' || !enabled || document.hidden || bgmMode !== mode) return false;
    const url = slotCfg.externalUrl;
    if (!url) {
      externalFallbackCount += 1;
      return false;
    }
    const c = ensureCtx();
    if (!c || !bgmModeGain || !bgmGain) return false;
    loadExternalAudioBuffer(url).then((buf) => {
      if (!enabled || document.hidden || bgmMode !== mode || resolveSlotConfig(mode).tier !== 'external') return;
      if (!buf) {
        externalFallbackCount += 1;
        startScheduler(0.04, fadeInSec, true);
        return;
      }
      stopExternalBgm();
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(bgmModeGain);
      const alignedGain = clampNum((BGM_PRESETS[mode]?.targetGain || 0.92) * slotCfg.gainTrim, 0.2, 1.25);
      rampParam(bgmGain.gain, bgmVolume, 0.05);
      rampParam(bgmModeGain.gain, alignedGain, fadeInSec);
      src.start(0);
      externalBgmSource = src;
    });
    return true;
  }

  function tryPlayExternalJingle(jingleId, baseDelay = 0, fallbackFn = null) {
    if (!enabled || document.hidden) return false;
    const slotCfg = resolveSlotConfig(jingleId);
    const url = slotCfg.tier === 'external' ? slotCfg.externalUrl : null;
    if (!url) {
      if (slotCfg.tier === 'external') externalFallbackCount += 1;
      if (typeof fallbackFn === 'function') fallbackFn();
      return false;
    }
    const c = ensureCtx();
    const dest = getBusFilter('ui');
    if (!c || !dest) return false;
    loadExternalAudioBuffer(url).then((buf) => {
      if (!enabled || document.hidden) return;
      if (!buf) {
        externalFallbackCount += 1;
        if (typeof fallbackFn === 'function') fallbackFn();
        return;
      }
      try {
        duckBgm(850, 0.28, baseDelay);
        const src = c.createBufferSource();
        const trimGain = c.createGain();
        trimGain.gain.setValueAtTime(slotCfg.gainTrim, c.currentTime);
        src.buffer = buf;
        src.connect(trimGain);
        trimGain.connect(dest);
        src.start(c.currentTime + Math.max(0, baseDelay));
      } catch (_) {
        if (typeof fallbackFn === 'function') fallbackFn();
      }
    });
    return true;
  }

  function stopDrone(immediate = false) {
    if (!droneNodes) return;
    const nodes = droneNodes;
    droneNodes = null;
    try {
      const now = ctx ? ctx.currentTime : 0;
      if (!immediate && ctx && nodes.gain) {
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setValueAtTime(Math.max(0, nodes.gain.gain.value), now);
        nodes.gain.gain.linearRampToValueAtTime(0, now + 0.08);
      }
      const stopAt = immediate || !ctx ? now : now + 0.095;
      nodes.osc1.stop(stopAt);
      nodes.osc2.stop(stopAt);
      nodes.lfo.stop(stopAt);
      if (immediate) {
        nodes.osc1.disconnect();
        nodes.osc2.disconnect();
        nodes.lfo.disconnect();
        nodes.lfoGain.disconnect();
        nodes.filter.disconnect();
        nodes.gain.disconnect();
      }
    } catch (_) {}
  }

  function startDrone(preset, fadeInSec = 0.42, slotTier = '8bit') {
    stopDrone(true);
    if (!enabled || document.hidden || !ctx || !ambienceFilter || !preset) return;
    try {
      const now = ctx.currentTime;
      const [f1, f2] = preset.droneFreqs || [73.42, 110.00];
      // 8-bit 槽大幅減薄 Drone 凸顯清脆晶片輪廓；16-bit 槽維持飽滿管弦氛圍
      const tierDroneMult = slotTier === '16bit' ? 1.0 : 0.26;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(195, now);
      filter.Q.setValueAtTime(0.85, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime((preset.droneLevel || 0.036) * 2.2 * tierDroneMult, now + Math.max(0.12, fadeInSec));

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(f1, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(f2, now);
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.42, now);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(preset.tight ? 0.34 : 0.19, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(24, now);

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(ambienceFilter);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      droneNodes = { osc1, osc2, osc2Gain, lfo, lfoGain, filter, gain };
    } catch (_) {
      droneNodes = null;
    }
  }

  // 靜音與背景分頁立即清排程、關 Drone、清聲部並暫停 AudioContext，零背景排程殘留
  function suspendAudioImmediately() {
    stopScheduler();
    stopDrone(true);
    activeVoices = [];
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const m = getModeCfg();
      if (bgmModeGain) {
        bgmModeGain.gain.cancelScheduledValues(now);
        bgmModeGain.gain.setValueAtTime(0, now);
      }
      if (bgmGain) {
        bgmGain.gain.cancelScheduledValues(now);
        bgmGain.gain.setValueAtTime(bgmVolume, now);
      }
      if (combatBusGain) {
        combatBusGain.gain.cancelScheduledValues(now);
        combatBusGain.gain.setValueAtTime(m.buses.combat.gain, now);
      }
      if (masterGain && !enabled) {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(0, now);
      }
      if (ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } catch (_) {}
  }

  // 單匯流排讓位（支援 BGM 180ms 暴擊讓位及 Muse-1 400–600ms 事件讓位）
  function duckBus(busName, duckRatio = 0.63, durationMs = 180, delaySec = 0) {
    if (!enabled || document.hidden || !ctx) return;
    const m = getModeCfg();
    const node = busName === 'combat' ? combatBusGain : bgmGain;
    const base = busName === 'combat' ? m.buses.combat.gain : bgmVolume;
    if (!node) return;
    try {
      const totalSec = clampNum(durationMs, 100, 900) / 1000;
      const start = ctx.currentTime + Math.max(0, delaySec);
      const attackSec = 0.016;
      const holdSec = Math.min(0.12, totalSec * 0.28);
      const minFloor = audioProfile === 'night' ? 0.36 : 0.14;
      const floor = Math.max(0, base * clampNum(duckRatio, minFloor, 0.88));

      node.gain.cancelScheduledValues(start);
      node.gain.setValueAtTime(delaySec > 0 ? base : Math.max(0, node.gain.value), start);
      node.gain.linearRampToValueAtTime(floor, start + attackSec);
      node.gain.setValueAtTime(floor, start + attackSec + holdSec);
      node.gain.linearRampToValueAtTime(base, start + totalSec);

      duckCount += 1;
      lastDuckMs = Math.round(totalSec * 1000);
    } catch (_) {}
  }

  function duckBgm(durationMs = 180, duckRatio = 0.30, delaySec = 0) {
    duckBus('bgm', duckRatio, durationMs, delaySec);
  }

  // Muse-1 事件冷卻、優先級（P0>P1>P2>P3>P4）與聲部上限裁決器
  function acquireEventVoice(eventId, voiceDurationMs = 240) {
    if (!enabled || document.hidden) return null;
    const spec = MUSE1_SPEC.events[eventId];
    if (!spec) return null;
    const nowMs = performance.now();
    const lastMs = eventLastPlayedMs[eventId] || -Infinity;
    if (nowMs - lastMs < spec.cooldownMs) {
      cooldownDrops += 1;
      return null;
    }
    activeVoices = activeVoices.filter((v) => v.expiresAtMs > nowMs);
    const modeKey = getModeKey();
    const eventCap = spec.maxVoices[modeKey] || 1;
    const rank = PRIORITY_RANK[spec.priority] ?? 4;

    // 檢查同事件聲部上限
    const sameEvent = activeVoices.filter((v) => v.id === eventId);
    if (sameEvent.length >= eventCap) {
      voiceDrops += 1;
      return null;
    }
    // 檢查 combat 總聲部上限（normal 8 / night_mode 4），高優先級可搶佔低優先級聲部
    const busCap = MUSE1_SPEC.modes[modeKey].buses[spec.bus]?.maxVoices;
    if (busCap) {
      const busVoices = activeVoices.filter((v) => v.bus === spec.bus);
      if (busVoices.length >= busCap) {
        let lowestIdx = -1;
        let lowestRank = rank;
        activeVoices.forEach((v, idx) => {
          if (v.bus === spec.bus && v.priorityRank > lowestRank) {
            lowestRank = v.priorityRank;
            lowestIdx = idx;
          }
        });
        if (lowestIdx === -1) {
          voiceDrops += 1;
          return null;
        }
        activeVoices.splice(lowestIdx, 1);
      }
    }

    eventLastPlayedMs[eventId] = nowMs;
    eventPlayedCounts[eventId] = (eventPlayedCounts[eventId] || 0) + 1;
    activeVoices.push({ id: eventId, bus: spec.bus, priorityRank: rank, expiresAtMs: nowMs + Math.max(80, voiceDurationMs) });

    // 執行事件規格指定的跨匯流排讓位
    const duckMs = spec.duckingMs[modeKey] || 0;
    if (duckMs > 0 && Array.isArray(spec.ducking)) {
      spec.ducking.forEach((d) => {
        const mult = d.gainMultiplier[modeKey];
        if (typeof mult === 'number') duckBus(d.bus, mult, duckMs);
      });
    }
    return spec;
  }

  // Layer 1：底層低頻戰鼓
  function scheduleTaiko(c, dest, time, accent = 1, tight = false) {
    try {
      const bodyOsc = c.createOscillator();
      const bodyGain = c.createGain();
      bodyOsc.type = 'sine';
      const startFreq = tight ? 124 : 106;
      const endFreq = tight ? 54 : 45;
      const dropDur = tight ? 0.105 : 0.20;
      const tailDur = tight ? 0.19 : 0.34;
      bodyOsc.frequency.setValueAtTime(startFreq, time);
      bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, time + dropDur);

      const peak = (tight ? 0.21 : 0.23) * accent;
      bodyGain.gain.setValueAtTime(0.0001, time);
      bodyGain.gain.linearRampToValueAtTime(peak, time + 0.008);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + tailDur);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(dest);
      bodyOsc.start(time);
      bodyOsc.stop(time + tailDur + 0.02);

      const skinOsc = c.createOscillator();
      const skinFilter = c.createBiquadFilter();
      const skinGain = c.createGain();
      skinOsc.type = 'triangle';
      skinOsc.frequency.setValueAtTime(tight ? 182 : 158, time);
      skinOsc.frequency.exponentialRampToValueAtTime(tight ? 84 : 70, time + (tight ? 0.085 : 0.15));
      skinFilter.type = 'lowpass';
      skinFilter.frequency.setValueAtTime(265, time);
      skinGain.gain.setValueAtTime(0.0001, time);
      skinGain.gain.linearRampToValueAtTime(0.082 * accent, time + 0.006);
      skinGain.gain.exponentialRampToValueAtTime(0.0001, time + (tight ? 0.115 : 0.185));
      skinOsc.connect(skinFilter);
      skinFilter.connect(skinGain);
      skinGain.connect(dest);
      skinOsc.start(time);
      skinOsc.stop(time + (tight ? 0.13 : 0.205));

      if (noiseBuffer) {
        const noise = c.createBufferSource();
        noise.buffer = noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(tight ? 185 : 148, time);
        bp.Q.setValueAtTime(1.4, time);
        const nGain = c.createGain();
        nGain.gain.setValueAtTime(0.0001, time);
        nGain.gain.linearRampToValueAtTime(0.040 * accent, time + 0.004);
        nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.052);
        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(dest);
        noise.start(time);
        noise.stop(time + 0.062);
      }
    } catch (_) {}
  }

  // Layer 2：中層軍鼓（戰場節奏點綴；單挑模式搭配副戰鼓形成緊湊雙鼓點）
  function scheduleSnare(c, dest, time, accent = 0.5, tight = false) {
    try {
      // 鼓身中低頻木腔（單挑雙鼓點時更紮實）
      const shellOsc = c.createOscillator();
      const shellFilter = c.createBiquadFilter();
      const shellGain = c.createGain();
      shellOsc.type = 'triangle';
      shellOsc.frequency.setValueAtTime(tight ? 226 : 196, time);
      shellOsc.frequency.exponentialRampToValueAtTime(tight ? 116 : 122, time + (tight ? 0.068 : 0.08));
      shellFilter.type = 'lowpass';
      shellFilter.frequency.setValueAtTime(tight ? 520 : 440, time);
      shellGain.gain.setValueAtTime(0.0001, time);
      shellGain.gain.linearRampToValueAtTime((tight ? 0.088 : 0.052) * accent, time + 0.004);
      shellGain.gain.exponentialRampToValueAtTime(0.0001, time + (tight ? 0.092 : 0.105));
      shellOsc.connect(shellFilter);
      shellFilter.connect(shellGain);
      shellGain.connect(dest);
      shellOsc.start(time);
      shellOsc.stop(time + 0.12);

      // 柔和軍鼓響弦（嚴格帶通於 620Hz，避免刺耳高頻）
      if (noiseBuffer) {
        const wire = c.createBufferSource();
        wire.buffer = noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(tight ? 680 : 590, time);
        bp.Q.setValueAtTime(1.65, time);
        const wGain = c.createGain();
        wGain.gain.setValueAtTime(0.0001, time);
        wGain.gain.linearRampToValueAtTime((tight ? 0.048 : 0.032) * accent, time + 0.003);
        wGain.gain.exponentialRampToValueAtTime(0.0001, time + (tight ? 0.072 : 0.085));
        wire.connect(bp);
        bp.connect(wGain);
        wGain.connect(dest);
        wire.start(time);
        wire.stop(time + 0.095);
      }
    } catch (_) {}
  }

  // Layer 2：中層溫潤號角點綴（開闊中頻讓手機／筆電喇叭也能清晰聽見主旋律）
  function scheduleHorn(c, dest, time, freq, duration, level = 0.056) {
    try {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(1.0, time);
      lp.frequency.setValueAtTime(520, time);
      lp.frequency.linearRampToValueAtTime(1480, time + Math.min(0.32, duration * 0.4));
      lp.frequency.linearRampToValueAtTime(620, time + duration);

      const gain = c.createGain();
      const atk = Math.min(0.18, duration * 0.25);
      const relStart = Math.max(time + atk, time + duration - 0.34);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + atk);
      gain.gain.setValueAtTime(level * 0.88, relStart);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      const oscA = c.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, time);
      oscA.detune.setValueAtTime(-4, time);

      const oscB = c.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(freq, time);
      oscB.detune.setValueAtTime(4, time);

      oscA.connect(lp);
      oscB.connect(lp);
      lp.connect(gain);
      gain.connect(dest);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + duration + 0.03);
      oscB.stop(time + duration + 0.03);
    } catch (_) {}
  }

  // 開鑼／收尾鑼（溫潤青銅泛音，不刺耳）
  function playGong(delay = 0, isClosing = false) {
    try {
      const c = ensureCtx();
      if (!c || !sfxFilter) return;
      const now = c.currentTime + Math.max(0, delay);
      gongCount += 1;
      duckBgm(isClosing ? 195 : 175, isClosing ? 0.24 : 0.34, delay);

      scheduleTaiko(c, sfxFilter, now, isClosing ? 1.12 : 1.05, false);

      const dur = isClosing ? 1.68 : 1.38;
      const gongFilter = c.createBiquadFilter();
      gongFilter.type = 'lowpass';
      gongFilter.frequency.setValueAtTime(isClosing ? 860 : 920, now);
      gongFilter.frequency.exponentialRampToValueAtTime(isClosing ? 390 : 460, now + dur);
      gongFilter.Q.setValueAtTime(0.9, now);

      const gongBus = c.createGain();
      gongBus.gain.setValueAtTime(0.0001, now);
      gongBus.gain.linearRampToValueAtTime(isClosing ? 0.175 : 0.15, now + 0.015);
      gongBus.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      gongFilter.connect(gongBus);
      gongBus.connect(sfxFilter);

      const scale = isClosing ? 0.88 : 1.0;
      const partials = [
        { f: 118 * scale, type: 'sine',     g: 0.44 },
        { f: 172 * scale, type: 'triangle', g: 0.29 },
        { f: 238 * scale, type: 'sine',     g: 0.20 },
        { f: 314 * scale, type: 'triangle', g: 0.14 },
        { f: 428 * scale, type: 'sine',     g: 0.09 }
      ];
      partials.forEach((p) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(p.f * 1.018, now);
        osc.frequency.exponentialRampToValueAtTime(p.f, now + 0.26);
        g.gain.setValueAtTime(p.g, now);
        osc.connect(g);
        g.connect(gongFilter);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      });

      if (noiseBuffer) {
        const shimmer = c.createBufferSource();
        shimmer.buffer = noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isClosing ? 470 : 520, now);
        bp.Q.setValueAtTime(2.5, now);
        const sGain = c.createGain();
        sGain.gain.setValueAtTime(0.0001, now);
        sGain.gain.linearRampToValueAtTime(0.048, now + 0.01);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + (isClosing ? 0.34 : 0.28));
        shimmer.connect(bp);
        bp.connect(sGain);
        sGain.connect(gongFilter);
        shimmer.start(now);
        shimmer.stop(now + 0.36);
      }
    } catch (_) {}
  }

  // Layer 4：單挑招式音效（揮砍 heavy、格擋 guard、穿刺 thrust、收尾鑼 finish）
  function playDuelStrike(move, outcome = 'draw') {
    try {
      const c = ensureCtx();
      if (!c || !sfxFilter) return;
      const now = c.currentTime;
      const kind = String(move || 'heavy').toLowerCase();
      strikeCount += 1;
      lastStrike = { move: kind, outcome };

      if (kind === 'finish' || kind === 'gong' || kind === 'closing') {
        playGong(0, true);
        return;
      }

      if (kind === 'heavy') {
        // 揮砍：沉重風切＋低中頻刀勁
        if (noiseBuffer) {
          const swish = c.createBufferSource();
          swish.buffer = noiseBuffer;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(560, now);
          bp.frequency.exponentialRampToValueAtTime(175, now + 0.14);
          bp.Q.setValueAtTime(1.5, now);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
          swish.connect(bp);
          bp.connect(g);
          g.connect(sfxFilter);
          swish.start(now);
          swish.stop(now + 0.17);
        }
        const blade = c.createOscillator();
        const bLp = c.createBiquadFilter();
        const bGain = c.createGain();
        blade.type = 'sawtooth';
        blade.frequency.setValueAtTime(280, now);
        blade.frequency.exponentialRampToValueAtTime(92, now + 0.14);
        bLp.type = 'lowpass';
        bLp.frequency.setValueAtTime(1120, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.088, now + 0.012);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
        blade.connect(bLp);
        bLp.connect(bGain);
        bGain.connect(sfxFilter);
        blade.start(now);
        blade.stop(now + 0.17);

        if (outcome === 'player' || outcome === 'enemy') {
          duckBgm(180, 0.34);
        }
      } else if (kind === 'guard') {
        // 格擋：金屬盾刃交擊（鏗！）＋厚重受阻悶響
        const clangFreqs = [530, 810, 1110];
        clangFreqs.forEach((f, idx) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = idx === 1 ? 'square' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.15);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(idx === 0 ? 0.072 : 0.042, now + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, now + (0.13 + idx * 0.025));
          osc.connect(g);
          g.connect(sfxFilter);
          osc.start(now);
          osc.stop(now + 0.19);
        });
        const thud = c.createOscillator();
        const tGain = c.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(168, now);
        thud.frequency.exponentialRampToValueAtTime(72, now + 0.085);
        tGain.gain.setValueAtTime(0.0001, now);
        tGain.gain.linearRampToValueAtTime(0.11, now + 0.006);
        tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
        thud.connect(tGain);
        tGain.connect(sfxFilter);
        thud.start(now);
        thud.stop(now + 0.12);

        if (outcome === 'player') {
          duckBgm(165, 0.42);
        }
      } else if (kind === 'thrust') {
        // 穿刺：疾風突刺＋銳利破甲刃鳴
        if (noiseBuffer) {
          const zip = c.createBufferSource();
          zip.buffer = noiseBuffer;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(340, now);
          bp.frequency.exponentialRampToValueAtTime(1180, now + 0.055);
          bp.frequency.exponentialRampToValueAtTime(420, now + 0.11);
          bp.Q.setValueAtTime(2.0, now);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.095, now + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
          zip.connect(bp);
          bp.connect(g);
          g.connect(sfxFilter);
          zip.start(now);
          zip.stop(now + 0.13);
        }
        const pierce = c.createOscillator();
        const pGain = c.createGain();
        pierce.type = 'triangle';
        pierce.frequency.setValueAtTime(710, now + 0.012);
        pierce.frequency.exponentialRampToValueAtTime(235, now + 0.095);
        pGain.gain.setValueAtTime(0.0001, now + 0.012);
        pGain.gain.linearRampToValueAtTime(0.082, now + 0.02);
        pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);
        pierce.connect(pGain);
        pGain.connect(sfxFilter);
        pierce.start(now + 0.012);
        pierce.stop(now + 0.125);

        if (outcome === 'player') {
          duckBgm(180, 0.35);
        }
      }
    } catch (_) {}
  }

  // Layer 4：單挑命中／暴擊打擊（暴擊或重擊時對 bgmGain 讓位約 180ms）
  function playDuelHit(isCrit = false, delay = 0) {
    try {
      const c = ensureCtx();
      if (!c || !sfxFilter) return;
      const now = c.currentTime + Math.max(0, delay);
      const crit = Boolean(isCrit);
      hitCount += 1;

      // 重擊／暴擊讓位約 180ms；一般命中輕微讓位以保打擊清晰度
      duckBgm(crit ? 180 : 145, crit ? 0.25 : 0.50, delay);

      // 1. 低頻胸腔重擊衝擊
      const punch = c.createOscillator();
      const pGain = c.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(crit ? 168 : 142, now);
      punch.frequency.exponentialRampToValueAtTime(crit ? 40 : 52, now + (crit ? 0.14 : 0.095));
      pGain.gain.setValueAtTime(0.0001, now);
      pGain.gain.linearRampToValueAtTime(crit ? 0.22 : 0.145, now + 0.006);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + (crit ? 0.175 : 0.12));
      punch.connect(pGain);
      pGain.connect(sfxFilter);
      punch.start(now);
      punch.stop(now + 0.19);

      // 2. 破甲／劈斬衝擊噪聲
      if (noiseBuffer) {
        const crunch = c.createBufferSource();
        crunch.buffer = noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(crit ? 540 : 380, now);
        bp.Q.setValueAtTime(1.25, now);
        const cGain = c.createGain();
        cGain.gain.setValueAtTime(0.0001, now);
        cGain.gain.linearRampToValueAtTime(crit ? 0.125 : 0.078, now + 0.005);
        cGain.gain.exponentialRampToValueAtTime(0.0001, now + (crit ? 0.12 : 0.075));
        crunch.connect(bp);
        bp.connect(cGain);
        cGain.connect(sfxFilter);
        crunch.start(now);
        crunch.stop(now + 0.135);
      }

      // 3. 暴擊補上高張力刃鳴閃擊
      if (crit) {
        const slash = c.createOscillator();
        const sGain = c.createGain();
        slash.type = 'square';
        slash.frequency.setValueAtTime(490, now + 0.01);
        slash.frequency.exponentialRampToValueAtTime(740, now + 0.045);
        slash.frequency.exponentialRampToValueAtTime(240, now + 0.15);
        sGain.gain.setValueAtTime(0.0001, now + 0.01);
        sGain.gain.linearRampToValueAtTime(0.068, now + 0.018);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);
        slash.connect(sGain);
        sGain.connect(sfxFilter);
        slash.start(now + 0.01);
        slash.stop(now + 0.18);
      } else {
        const bite = c.createOscillator();
        const bGain = c.createGain();
        bite.type = 'sawtooth';
        bite.frequency.setValueAtTime(230, now);
        bite.frequency.exponentialRampToValueAtTime(112, now + 0.085);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.055, now + 0.006);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        bite.connect(bGain);
        bGain.connect(sfxFilter);
        bite.start(now);
        bite.stop(now + 0.11);
      }
    } catch (_) {}
  }

  function schedulerTick() {
    if (!enabled || bgmMode === 'none' || !ctx || !bgmLowBus || !bgmMidBus || document.hidden) {
      stopScheduler();
      return;
    }
    const preset = BGM_PRESETS[bgmMode];
    if (!preset) {
      stopScheduler();
      return;
    }

    const now = ctx.currentTime;
    // 避免分頁休眠或卡頓後累積補播
    if (nextNoteTime < now - 0.12) {
      nextNoteTime = now + 0.04;
    }

    const isBossTrack = bgmMode === 'boss_epic' || bgmMode === 'boss_houken' || bgmMode === 'boss_riboku';
    const isRageActive = rageIntensity && (bgmMode === 'battle' || isBossTrack);
    const tempoMult = isRageActive ? 1.15 : 1.0;
    const effectiveStepSec = preset.stepSec / tempoMult;

    let guard = 0;
    while (nextNoteTime < now + 0.16 && guard < 2) {
      const drumAccent = preset.drums[stepIndex] || 0;
      if (drumAccent > 0) {
        scheduleTaiko(ctx, bgmLowBus, nextNoteTime, isRageActive ? Math.min(1.0, drumAccent + 0.08) : drumAccent, preset.tight || isRageActive);
        scheduledBeats += 1;
      }

      const baseSnare = preset.snare ? (preset.snare[stepIndex] || 0) : 0;
      const snareAccent = isRageActive
        ? (baseSnare > 0 ? Math.min(1.0, baseSnare + 0.14) : (stepIndex % 2 === 1 ? 0.30 : 0))
        : baseSnare;
      if (snareAccent > 0) {
        scheduleSnare(ctx, bgmMidBus, nextNoteTime, snareAccent, preset.tight || isRageActive);
        snareBeats += 1;
      }

      const slotCfg = resolveSlotConfig(bgmMode);
      const activeTier = slotCfg.tier === 'external' ? slotCfg.synthFallbackTier : slotCfg.tier;
      const cycleBar = barIndex % preset.hornCycleBars;
      const stepKey = `${cycleBar}:${stepIndex}`;
      const hornNote = preset.horns && preset.horns[stepKey];
      if (hornNote) {
        const hornMult = activeTier === '16bit' ? 1.05 : 0.72;
        scheduleHorn(ctx, bgmMidBus, nextNoteTime, hornNote.freq, hornNote.dur / tempoMult, hornNote.level * hornMult);
      } else if (isRageActive && (barIndex % 2 === 1) && stepIndex === 4) {
        // 狂怒二階於偶數小節補一段低鳴急促戰號增強張力
        const rageHornFreq = bgmMode === 'boss_houken' ? 155.56 : (bgmMode === 'boss_riboku' ? 246.94 : (bgmMode === 'boss_epic' ? 196.00 : 164.81));
        scheduleHorn(ctx, bgmMidBus, nextNoteTime, rageHornFreq, 0.56, 0.052);
      }

      const leadNote = preset.lead && preset.lead[stepKey];
      if (leadNote) {
        if (activeTier === '16bit') {
          schedule16BitLead(ctx, bgmMidBus, nextNoteTime, leadNote.freq, leadNote.dur / tempoMult, leadNote.level, preset.synth16Style || 'brass');
        } else {
          schedulePulseLead(ctx, bgmMidBus, nextNoteTime, leadNote.freq, leadNote.dur / tempoMult, leadNote.level, true);
        }
      }
      const bassNote = preset.bass && preset.bass[stepKey];
      if (bassNote) {
        scheduleTriBass(ctx, bgmLowBus, nextNoteTime, bassNote.freq, bassNote.dur / tempoMult, bassNote.level);
      }
      if (activeTier === '16bit' && preset.pad16 && preset.pad16[stepKey]) {
        const p16 = preset.pad16[stepKey];
        if (preset.synth16Style === 'harp') {
          schedule16BitHarpPad(ctx, bgmMidBus, nextNoteTime, p16.freqs, p16.dur / tempoMult, p16.level);
        } else {
          schedule16BitBrass(ctx, bgmMidBus, nextNoteTime, p16.freqs, p16.dur / tempoMult, p16.level);
        }
      }

      nextNoteTime += effectiveStepSec;
      stepIndex += 1;
      if (stepIndex >= preset.drums.length) {
        stepIndex = 0;
        barIndex += 1;
      }
      guard += 1;
    }
  }

  function setRageIntensity(active) {
    const next = Boolean(active);
    const was = rageIntensity;
    rageIntensity = next;
    // 僅在未靜音、前景分頁且處於戰場 BGM 時補一段低沉號角過渡，絕不在靜音/背景排程
    const isCombatBgm = bgmMode === 'battle' || bgmMode === 'boss_epic' || bgmMode === 'boss_houken' || bgmMode === 'boss_riboku';
    if (next && !was && enabled && !document.hidden && isCombatBgm && ctx && bgmMidBus) {
      try {
        const freq = bgmMode === 'boss_houken' ? 146.83 : (bgmMode === 'boss_riboku' ? 164.81 : (bgmMode === 'boss_epic' ? 130.81 : 146.83));
        scheduleHorn(ctx, bgmMidBus, ctx.currentTime + 0.02, freq, 0.62, 0.068);
      } catch (_) {}
    }
    return rageIntensity;
  }

  function startScheduler(startDelay = 0.08, fadeInSec = 0.36, forceSynth = false) {
    stopScheduler();
    if (!enabled || bgmMode === 'none' || document.hidden) return;
    const preset = BGM_PRESETS[bgmMode];
    if (!preset) return;
    const slotCfg = resolveSlotConfig(bgmMode);
    if (!forceSynth && slotCfg.tier === 'external' && tryStartExternalLoop(bgmMode, fadeInSec)) {
      return;
    }
    const c = ensureCtx();
    if (!c || !bgmModeGain || !bgmGain) return;

    const synthTier = slotCfg.tier === 'external' ? slotCfg.synthFallbackTier : slotCfg.tier;
    const alignedTargetGain = clampNum(preset.targetGain * slotCfg.gainTrim, 0.2, 1.25);
    stepIndex = 0;
    barIndex = 0;
    nextNoteTime = c.currentTime + startDelay;
    rampParam(bgmGain.gain, bgmVolume, 0.05);
    rampParam(bgmModeGain.gain, alignedTargetGain, fadeInSec);
    startDrone(preset, fadeInSec, synthTier);
    schedulerTimer = setInterval(schedulerTick, 60);
    schedulerTick();
  }

  function setBgmMode(nextMode, options = {}) {
    const normalized = BGM_PRESETS[nextMode] ? nextMode : 'none';
    const prevMode = bgmMode;
    bgmMode = normalized;
    if (normalized === 'none' || normalized === 'title' || normalized === 'map' || normalized === 'map_march' || normalized === 'camp') {
      rageIntensity = false;
    }

    if (options.triggerGong && enabled && !document.hidden) {
      playGong(0, false);
    }

    // 靜音或隱藏分頁時僅記錄目標模式，不啟動也不累積排程
    if (!enabled || document.hidden) {
      pendingGestureUnlock = false;
      stopScheduler();
      stopDrone(true);
      return;
    }

    if (normalized === 'none') {
      pendingGestureUnlock = false;
      stopScheduler();
      stopDrone(false);
      if (ctx && bgmModeGain) rampParam(bgmModeGain.gain, 0, 0.24);
      return;
    }

    // 瀏覽器自動播放合規：首載未互動前僅掛載待解鎖狀態，零 AudioContext 警告、零提前排程
    if (options.fromStartup && !hasUserGesture && !ctx) {
      pendingGestureUnlock = true;
      return;
    }
    pendingGestureUnlock = false;

    if (prevMode === normalized && (schedulerTimer !== null || externalBgmSource !== null)) {
      return;
    }

    stopScheduler();
    stopDrone(false);
    const c = ensureCtx();
    if (!c || !bgmModeGain) return;

    // 平滑切回主戰場或切入單挑緊湊雙鼓點
    if (prevMode !== 'none') {
      const fadeOutSec = normalized === 'duel' ? 0.14 : 0.22;
      const fadeInSec = normalized === 'duel' ? 0.24 : 0.40;
      rampParam(bgmModeGain.gain, 0, fadeOutSec);
      fadeTimer = setTimeout(() => {
        fadeTimer = null;
        if (!enabled || document.hidden || bgmMode !== normalized) return;
        startScheduler(0.05, fadeInSec);
      }, Math.round(fadeOutSec * 1000) + 15);
    } else {
      startScheduler(0.08, 0.40);
    }
  }

  function setBgmVolume(val) {
    bgmVolume = sanitizeVolume(val, bgmVolume);
    persistPref();
    if (ctx && bgmGain && enabled && !document.hidden) {
      rampParam(bgmGain.gain, bgmVolume, 0.025);
    }
    return bgmVolume;
  }

  function setSfxVolume(val) {
    sfxVolume = sanitizeVolume(val, sfxVolume);
    persistPref();
    if (ctx && sfxGain && enabled && !document.hidden) {
      rampParam(sfxGain.gain, sfxVolume, 0.025);
    }
    return sfxVolume;
  }

  function getBusFilter(busName) {
    if (busName === 'ui') return uiFilter || sfxFilter;
    if (busName === 'ambience') return ambienceFilter || bgmFilter;
    return combatFilter || sfxFilter;
  }

  function tone(freq, duration, type = 'square', gainVal = 0.055, delay = 0, busName = 'combat', pan = 0) {
    try {
      const c = ensureCtx();
      const dest = getBusFilter(busName);
      if (!c || !dest) return;
      const now = c.currentTime + Math.max(0, delay);
      const osc = c.createOscillator();
      const gain = c.createGain();
      const boosted = clampNum(gainVal * 1.45, 0.002, 0.42);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(boosted, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      if (pan !== 0 && typeof c.createStereoPanner === 'function') {
        const panner = c.createStereoPanner();
        const lim = getModeCfg().panLimit;
        panner.pan.setValueAtTime(clampNum(pan, -lim, lim), now);
        gain.connect(panner);
        panner.connect(dest);
      } else {
        gain.connect(dest);
      }
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  // v36/v38：3 組原創 Jingle（勝利凱旋／軍階晉升／新戰友入隊），隨世代切換 8-bit 晶片 / 16-bit 合奏並對齊 gainTrim
  function playSynthVictoryJingle(pan = 0, baseDelay = 0) {
    duckBgm(950, 0.28, baseDelay);
    const slotCfg = resolveSlotConfig('victory');
    const is16 = (slotCfg.tier === 'external' ? slotCfg.synthFallbackTier : slotCfg.tier) === '16bit';
    const trim = slotCfg.gainTrim;
    const lead = [
      { f: 523.25, d: 0.11, t: 0.00 }, // C5
      { f: 523.25, d: 0.09, t: 0.12 }, // C5
      { f: 523.25, d: 0.09, t: 0.22 }, // C5
      { f: 523.25, d: 0.22, t: 0.32 }, // C5
      { f: 415.30, d: 0.22, t: 0.56 }, // Ab4
      { f: 466.16, d: 0.22, t: 0.80 }, // Bb4
      { f: 523.25, d: 0.14, t: 1.04 }, // C5
      { f: 466.16, d: 0.11, t: 1.18 }, // Bb4
      { f: 523.25, d: 0.48, t: 1.30 }  // C5 凱旋長音
    ];
    const bass = [
      { f: 261.63, d: 0.30, t: 0.00 }, // C4
      { f: 207.65, d: 0.22, t: 0.56 }, // Ab3
      { f: 233.08, d: 0.22, t: 0.80 }, // Bb3
      { f: 261.63, d: 0.48, t: 1.30 }, // C4
      { f: 392.00, d: 0.46, t: 1.30 }  // G4 五度和聲
    ];
    lead.forEach((n) => tone(n.f, n.d, is16 ? 'sawtooth' : 'square', 0.044 * trim, baseDelay + n.t, 'ui', pan));
    bass.forEach((n) => tone(n.f, n.d, 'triangle', 0.056 * trim, baseDelay + n.t, 'ui', pan));
    const uiDest = getBusFilter('ui');
    if (is16 && ctx && uiDest) {
      const nowT = ctx.currentTime + Math.max(0, baseDelay);
      schedule16BitBrass(ctx, uiDest, nowT + 0.56, [207.65, 261.63, 311.13], 0.24, 0.022 * trim);
      schedule16BitBrass(ctx, uiDest, nowT + 0.80, [233.08, 293.66, 349.23], 0.24, 0.022 * trim);
      schedule16BitBrass(ctx, uiDest, nowT + 1.30, [261.63, 329.63, 392.00], 0.56, 0.028 * trim);
    }
    if (ctx && bgmLowBus) {
      const nowT = ctx.currentTime + Math.max(0, baseDelay);
      scheduleTaiko(ctx, bgmLowBus, nowT, 0.72 * trim, true);
      scheduleTaiko(ctx, bgmLowBus, nowT + 1.30, 0.92 * trim, false);
    }
  }

  function playLevelUpJingle(baseDelay = 0) {
    if (!enabled || document.hidden) return false;
    ensureCtx();
    levelUpCount += 1;
    const synthFallback = () => {
      duckBgm(700, 0.34, baseDelay);
      const slotCfg = resolveSlotConfig('levelUp');
      const is16 = (slotCfg.tier === 'external' ? slotCfg.synthFallbackTier : slotCfg.tier) === '16bit';
      const trim = slotCfg.gainTrim;
      const lead = [
        { f: 587.33, d: 0.08, t: 0.00 }, // D5
        { f: 739.99, d: 0.08, t: 0.085 }, // F#5
        { f: 880.00, d: 0.09, t: 0.17 }, // A5
        { f: 739.99, d: 0.08, t: 0.265 }, // F#5
        { f: 880.00, d: 0.10, t: 0.35 }, // A5
        { f: 1174.66, d: 0.36, t: 0.46 } // D6 晉升輝煌長音
      ];
      const bass = [
        { f: 293.66, d: 0.22, t: 0.00 },
        { f: 220.00, d: 0.20, t: 0.26 },
        { f: 293.66, d: 0.38, t: 0.46 },
        { f: 440.00, d: 0.34, t: 0.46 }
      ];
      lead.forEach((n) => tone(n.f, n.d, is16 ? 'triangle' : 'square', 0.042 * trim, baseDelay + n.t, 'ui', 0));
      bass.forEach((n) => tone(n.f, n.d, 'triangle', 0.056 * trim, baseDelay + n.t, 'ui', 0));
      const uiDest = getBusFilter('ui');
      if (is16 && ctx && uiDest) {
        const nowT = ctx.currentTime + Math.max(0, baseDelay);
        schedule16BitHarpPad(ctx, uiDest, nowT + 0.46, [293.66, 369.99, 440.00, 587.33], 0.44, 0.026 * trim);
      }
    };
    tryPlayExternalJingle('levelUp', baseDelay, synthFallback);
    return true;
  }

  function playRecruitJingle(baseDelay = 0) {
    if (!enabled || document.hidden) return false;
    ensureCtx();
    recruitCount += 1;
    const synthFallback = () => {
      duckBgm(760, 0.32, baseDelay);
      const slotCfg = resolveSlotConfig('recruit');
      const is16 = (slotCfg.tier === 'external' ? slotCfg.synthFallbackTier : slotCfg.tier) === '16bit';
      const trim = slotCfg.gainTrim;
      const lead = [
        { f: 523.25, d: 0.10, t: 0.00 }, // C5
        { f: 659.25, d: 0.10, t: 0.11 }, // E5
        { f: 783.99, d: 0.12, t: 0.22 }, // G5
        { f: 880.00, d: 0.11, t: 0.35 }, // A5
        { f: 783.99, d: 0.10, t: 0.47 }, // G5
        { f: 1046.50, d: 0.40, t: 0.58 } // C6 戰友入隊結尾
      ];
      const bass = [
        { f: 261.63, d: 0.22, t: 0.00 },
        { f: 349.23, d: 0.20, t: 0.35 },
        { f: 261.63, d: 0.40, t: 0.58 },
        { f: 392.00, d: 0.36, t: 0.58 }
      ];
      lead.forEach((n) => tone(n.f, n.d, is16 ? 'triangle' : 'square', 0.042 * trim, baseDelay + n.t, 'ui', 0));
      bass.forEach((n) => tone(n.f, n.d, 'triangle', 0.056 * trim, baseDelay + n.t, 'ui', 0));
      const uiDest = getBusFilter('ui');
      if (is16 && ctx && uiDest) {
        const nowT = ctx.currentTime + Math.max(0, baseDelay);
        schedule16BitHarpPad(ctx, uiDest, nowT + 0.58, [261.63, 329.63, 392.00, 523.25], 0.48, 0.026 * trim);
      }
    };
    tryPlayExternalJingle('recruit', baseDelay, synthFallback);
    return true;
  }

  // Muse-1 8 大事件落地（含冷卻、聲部上限、優先級搶佔、多 Bus 讓位與夜間 repeats 降次）
  function playEvent(eventId, pan = 0, baseDelay = 0) {
    if (!enabled || document.hidden) return false;
    ensureCtx();
    const durMap = { letter: 420, sword: 180, arrows: 280, hooves: 340, siege: 420, alarm: 520, victory: 580, click: 80 };
    const spec = acquireEventVoice(eventId, durMap[eventId] || 220);
    if (!spec) return false;
    const modeKey = getModeKey();
    if (eventId === 'click') {
      tone(520, 0.045, 'triangle', 0.05, baseDelay, 'ui', pan);
    } else if (eventId === 'letter') {
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.11, 'triangle', 0.062, baseDelay + i * 0.075, 'ui', pan));
    } else if (eventId === 'sword') {
      tone(210, 0.075, 'sawtooth', 0.06, baseDelay, 'combat', pan);
      tone(120, 0.095, 'triangle', 0.065, baseDelay + 0.042, 'combat', pan);
    } else if (eventId === 'arrows') {
      [660, 540, 420].forEach((f, i) => tone(f, 0.065, 'triangle', 0.045, baseDelay + i * 0.048, 'combat', pan + (i - 1) * 0.25));
    } else if (eventId === 'hooves') {
      [135, 118, 148, 122].forEach((f, i) => tone(f, 0.055, 'triangle', 0.06, baseDelay + i * 0.072, 'combat', pan));
    } else if (eventId === 'siege') {
      duckBgm(180, 0.34, baseDelay);
      tone(110, 0.18, 'sawtooth', 0.075, baseDelay, 'combat', pan);
      tone(68, 0.24, 'sine', 0.085, baseDelay + 0.04, 'combat', pan);
    } else if (eventId === 'alarm') {
      const reps = spec.repeats ? (spec.repeats[modeKey] || 1) : 1;
      for (let r = 0; r < reps; r += 1) {
        const off = baseDelay + r * 0.22;
        tone(440, 0.09, 'sawtooth', 0.055, off, 'ui', pan);
        tone(330, 0.10, 'triangle', 0.055, off + 0.095, 'ui', pan);
      }
    } else if (eventId === 'victory') {
      fanfareCount += 1;
      tryPlayExternalJingle('victory', baseDelay, () => playSynthVictoryJingle(pan, baseDelay));
    }
    return true;
  }

  // v29：一閃連斬／見切格擋完美連段音效（隨連段遞增音高，靜音／切背景零排程）
  function playTimingCombo(kind = 'strike', streak = 1) {
    if (!enabled || document.hidden) return false;
    ensureCtx();
    timingComboCount += 1;
    const step = Math.min(4, Math.max(0, (Number(streak) || 1) - 1));
    const pitchMult = Math.pow(1.06, step);
    if (kind === 'parry') {
      tone(587.33 * pitchMult, 0.075, 'triangle', 0.068, 0, 'ui', -0.15);
      tone(880.00 * pitchMult, 0.12, 'sine', 0.072, 0.045, 'ui', 0.15);
      tone(1174.66 * pitchMult, 0.18, 'triangle', 0.052, 0.095, 'ui', 0);
    } else {
      tone(523.25 * pitchMult, 0.065, 'square', 0.045, 0, 'combat', -0.18);
      tone(659.25 * pitchMult, 0.08, 'triangle', 0.066, 0.048, 'ui', 0.06);
      tone(783.99 * pitchMult, 0.11, 'triangle', 0.068, 0.096, 'ui', 0.18);
      if (step >= 1) {
        tone(1046.50 * pitchMult, 0.16, 'sine', 0.055, 0.145, 'ui', 0);
      }
    }
    return true;
  }

  function setAudioProfile(profile) {
    const next = profile === 'night' || profile === 'night_mode' ? 'night' : 'standard';
    audioProfile = next;
    persistPref();
    // Muse-1 規格：800ms 過渡（AudioParam.setTargetAtTime, timeConstant = 267ms）
    applyAudioProfileNodes(MUSE1_SPEC.transition.timeConstantMs / 1000);
    return audioProfile;
  }

  function setAudioEra(era) {
    const next = era === '8bit' ? '8bit' : era === '16bit' ? '16bit' : 'hybrid';
    audioEra = next;
    persistPref();
    if (enabled && !document.hidden && bgmMode !== 'none' && (schedulerTimer !== null || externalBgmSource !== null)) {
      startScheduler(0.05, 0.24);
    }
    return audioEra;
  }

  function configureSlot(slotId, opts = {}) {
    if (!SLOT_BASE_CONFIG[slotId] || !opts || typeof opts !== 'object') return null;
    const prev = slotOverrides[slotId] || {};
    const next = { ...prev };
    if (opts.tier === '8bit' || opts.tier === '16bit' || opts.tier === 'external') {
      next.tier = opts.tier;
    } else if (opts.tier === null || opts.tier === 'auto') {
      delete next.tier;
    }
    if (opts.autoTierExternal !== undefined) {
      if (opts.autoTierExternal) next.autoTierExternal = true;
      else delete next.autoTierExternal;
    }
    if (opts.gainTrim !== undefined) {
      if (opts.gainTrim === null) delete next.gainTrim;
      else if (Number.isFinite(Number(opts.gainTrim))) next.gainTrim = clampNum(Number(opts.gainTrim), 0.4, 1.5);
    }
    if (opts.externalUrl !== undefined) {
      if (typeof opts.externalUrl === 'string' && opts.externalUrl.trim()) {
        next.externalUrl = opts.externalUrl.trim();
        if (SLOT_BASE_CONFIG[slotId].kind === 'jingle') externalManifest.jingles[slotId] = next.externalUrl;
        else externalManifest.loops[slotId] = next.externalUrl;
      } else {
        delete next.externalUrl;
        if (SLOT_BASE_CONFIG[slotId].kind === 'jingle') delete externalManifest.jingles[slotId];
        else delete externalManifest.loops[slotId];
      }
    }
    if (opts.tierUrls !== undefined) {
      if (opts.tierUrls === null) {
        delete next.tierUrls;
        delete externalTierUrls[slotId];
      } else if (opts.tierUrls && typeof opts.tierUrls === 'object') {
        const cleanMap = Object.create(null);
        ['8bit', '16bit'].forEach((tKey) => {
          const u = opts.tierUrls[tKey];
          if (typeof u === 'string' && u.trim()) cleanMap[tKey] = u.trim();
        });
        if (Object.keys(cleanMap).length > 0) {
          next.tierUrls = cleanMap;
          externalTierUrls[slotId] = cleanMap;
        } else {
          delete next.tierUrls;
          delete externalTierUrls[slotId];
        }
      }
    }
    slotOverrides[slotId] = next;
    if (bgmMode === slotId && enabled && !document.hidden && (schedulerTimer !== null || externalBgmSource !== null)) {
      startScheduler(0.05, 0.24);
    }
    return resolveSlotConfig(slotId);
  }

  function registerExternalTracks(manifest = {}) {
    const applyGroup = (groupObj, catalog, targetMap) => {
      if (!groupObj || typeof groupObj !== 'object') return;
      catalog.forEach((k) => {
        const entry = groupObj[k];
        if (typeof entry === 'string' && entry.trim()) {
          targetMap[k] = entry.trim();
        } else if (entry && typeof entry === 'object') {
          const patch = {};
          let touched = false;
          if (typeof entry.url === 'string' && entry.url.trim()) {
            targetMap[k] = entry.url.trim();
            patch.externalUrl = entry.url.trim();
            touched = true;
          }
          if (entry.tierUrls && typeof entry.tierUrls === 'object') {
            patch.tierUrls = entry.tierUrls;
            touched = true;
          }
          if (Number.isFinite(Number(entry.gainTrim))) {
            patch.gainTrim = Number(entry.gainTrim);
            touched = true;
          }
          if (entry.autoActivate) {
            patch.tier = 'external';
            touched = true;
          }
          if (entry.autoTierExternal) {
            patch.autoTierExternal = true;
            touched = true;
          }
          if (touched) configureSlot(k, patch);
        }
      });
    };
    if (manifest) {
      applyGroup(manifest.loops, LOOP_CATALOG, externalManifest.loops);
      applyGroup(manifest.jingles, JINGLE_CATALOG, externalManifest.jingles);
    }
    return getAudioManifest();
  }

  function setAudioSource(sourceName) {
    const next = sourceName === 'external' ? 'external' : 'webaudio';
    audioSource = next;
    if (enabled && !document.hidden && bgmMode !== 'none' && (schedulerTimer !== null || externalBgmSource !== null)) {
      startScheduler(0.05, 0.25);
    }
    return audioSource;
  }

  function buildSlotManifestSnapshot() {
    const slots = Object.create(null);
    [...LOOP_CATALOG, ...JINGLE_CATALOG].forEach((id) => {
      const cfg = resolveSlotConfig(id);
      slots[id] = {
        kind: cfg.kind,
        tier: cfg.tier,
        synthFallbackTier: cfg.synthFallbackTier,
        gainTrim: cfg.gainTrim,
        hasExternal: Boolean(cfg.externalUrl)
      };
    });
    return slots;
  }

  function getAudioManifest() {
    return {
      source: audioSource,
      era: audioEra,
      eraCatalog: [...ERA_CATALOG],
      loops: [...LOOP_CATALOG],
      jingles: [...JINGLE_CATALOG],
      slots: buildSlotManifestSnapshot(),
      registeredExternalLoops: Object.keys(externalManifest.loops),
      registeredExternalJingles: Object.keys(externalManifest.jingles),
      registeredTierSlots: Object.keys(externalTierUrls),
      onDemandLoadCount,
      cachedExternalCount: externalBufferCache.size
    };
  }

  function setEnabled(nextEnabled) {
    const next = Boolean(nextEnabled);
    if (enabled === next) return enabled;
    enabled = next;
    persistPref();
    if (!enabled) {
      pendingGestureUnlock = false;
      suspendAudioImmediately();
    } else if (!document.hidden) {
      hasUserGesture = true;
      pendingGestureUnlock = false;
      const c = ensureCtx();
      if (c) applyAudioProfileNodes(0.07);
      if (c && bgmGain) rampParam(bgmGain.gain, bgmVolume, 0.05);
      if (c && sfxGain) rampParam(sfxGain.gain, sfxVolume, 0.05);
      if (bgmMode !== 'none') startScheduler(0.08, 0.32);
    }
    return enabled;
  }

  // 首次使用者手勢自動解鎖標題／現有 BGM（合規零警告、靜音時零排程）
  function handleFirstGestureUnlock() {
    hasUserGesture = true;
    document.removeEventListener('pointerdown', handleFirstGestureUnlock, true);
    document.removeEventListener('keydown', handleFirstGestureUnlock, true);
    if (pendingGestureUnlock && enabled && !document.hidden && bgmMode !== 'none' && schedulerTimer === null && externalBgmSource === null) {
      pendingGestureUnlock = false;
      startScheduler(0.06, 0.36);
    }
  }
  document.addEventListener('pointerdown', handleFirstGestureUnlock, { capture: true, passive: true });
  document.addEventListener('keydown', handleFirstGestureUnlock, { capture: true, passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      suspendAudioImmediately();
    } else if (enabled && hasUserGesture) {
      const c = ensureCtx();
      if (c) applyAudioProfileNodes(0.08);
      if (bgmMode !== 'none') startScheduler(0.09, 0.30);
    }
  });

  window.addEventListener('pagehide', () => {
    suspendAudioImmediately();
  });

  function playShieldBreakHorn(baseDelay = 0) {
    if (!enabled || document.hidden) return false;
    const c = ensureCtx();
    if (!c) return false;
    try {
      const nowT = c.currentTime + Math.max(0, Number(baseDelay) || 0);
      const dest = combatBusGain || sfxGain || c.destination;
      shieldBreakHornCount += 1;
      duckBgm(240, 0.42);
      // 破防碎裂聲＋激昂雙音銅管號角（D4 → A4 → D5）
      tone(880, 0.05, 'square', 0.048, baseDelay, 'combat', -0.15);
      tone(660, 0.06, 'sawtooth', 0.045, baseDelay + 0.035, 'combat', 0.15);
      scheduleHorn(c, dest, nowT + 0.04, 293.66, 0.22, 0.064);
      scheduleHorn(c, dest, nowT + 0.18, 440.00, 0.36, 0.072);
      if (audioEra === '16bit' || audioEra === 'hybrid') {
        schedule16BitBrass(c, dest, nowT + 0.18, [293.66, 440.00, 587.33], 0.34, 0.026);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    getVolumes: () => ({ bgmVolume, sfxVolume }),
    setBgmVolume,
    setSfxVolume,
    getAudioProfile: () => audioProfile,
    setAudioProfile,
    toggleNightMode: () => setAudioProfile(audioProfile === 'night' ? 'standard' : 'night'),
    getAudioEra: () => audioEra,
    setAudioEra,
    configureSlot,
    getSlotConfig: (slotId) => resolveSlotConfig(slotId),
    registerExternalTracks,
    setAudioSource,
    getAudioSource: () => audioSource,
    getAudioManifest,
    getMuse1Spec: () => MUSE1_SPEC,
    playEvent,
    playTimingCombo,
    shieldBreakHorn: playShieldBreakHorn,
    getState: () => {
      const m = getModeCfg();
      const preset = BGM_PRESETS[bgmMode] || null;
      const activeSlot = bgmMode !== 'none' ? resolveSlotConfig(bgmMode) : null;
      const isRageActive = rageIntensity && (bgmMode === 'battle' || bgmMode === 'boss_epic' || bgmMode === 'boss_houken' || bgmMode === 'boss_riboku');
      const tempoMultiplier = isRageActive ? 1.15 : 1.0;
      return {
        enabled,
        bgmMode,
        audioEra,
        eraCatalog: [...ERA_CATALOG],
        audioSource,
        activeSlotTier: activeSlot ? activeSlot.tier : 'none',
        activeSlotGainTrim: activeSlot ? activeSlot.gainTrim : 1,
        loopCatalog: [...LOOP_CATALOG],
        jingleCatalog: [...JINGLE_CATALOG],
        slotManifest: buildSlotManifestSnapshot(),
        pendingGestureUnlock,
        externalFallbackCount,
        onDemandLoadCount,
        cachedExternalCount: externalBufferCache.size,
        externalLoopActive: externalBgmSource !== null,
        rageIntensity: isRageActive,
        tempoMultiplier,
        effectiveStepSec: preset ? Number((preset.stepSec / tempoMultiplier).toFixed(4)) : 0,
        bgmVolume,
        sfxVolume,
        makeupGain: SYNTH_MAKEUP_GAIN,
        audioProfile,
        nightModeEnabled: audioProfile === 'night',
        modeKey: getModeKey(),
        transitionMs: MUSE1_SPEC.transition.durationMs,
        transitionMethod: MUSE1_SPEC.transition.method,
        timeConstantMs: MUSE1_SPEC.transition.timeConstantMs,
        buses: Object.keys(m.buses),
        panLimit: m.panLimit,
        schedulerActive: schedulerTimer !== null,
        fadePending: fadeTimer !== null,
        droneActive: droneNodes !== null,
        activeVoiceCount: activeVoices.filter((v) => v.expiresAtMs > performance.now()).length,
        cooldownDrops,
        voiceDrops,
        eventPlayedCounts: { ...eventPlayedCounts },
        scheduledBeats,
        snareBeats,
        gongCount,
        duckCount,
        lastDuckMs,
        strikeCount,
        hitCount,
        lastStrike,
        fanfareCount,
        levelUpCount,
        recruitCount,
        timingComboCount,
        shieldBreakHornCount,
        browserApproximationsCount: MUSE1_SPEC.browserApproximations.length,
        ctxState: ctx ? ctx.state : 'uninitialized'
      };
    },
    setBgmMode,
    setRageIntensity,
    toggle: () => setEnabled(!enabled),
    click: () => playEvent('click'),
    target: () => tone(640, 0.05, 'triangle', 0.045, 0, 'ui'),
    hit: () => playEvent('sword', -0.2),
    crit: () => {
      playEvent('siege', 0);
      tone(440, 0.06, 'square', 0.05, 0, 'combat', 0.2);
      tone(620, 0.07, 'triangle', 0.06, 0.045, 'combat', -0.2);
    },
    fire: () => {
      duckBgm(180, 0.36);
      playEvent('arrows', 0.15);
      tone(290, 0.08, 'sawtooth', 0.05, 0, 'combat');
      tone(160, 0.12, 'sawtooth', 0.055, 0.08, 'combat');
    },
    heal: () => {
      tone(392, 0.07, 'triangle', 0.055, 0, 'ui');
      tone(523, 0.07, 'triangle', 0.055, 0.07, 'ui');
      tone(659, 0.12, 'triangle', 0.055, 0.14, 'ui');
    },
    debuff: () => {
      tone(330, 0.08, 'square', 0.045, 0, 'combat');
      tone(240, 0.09, 'square', 0.045, 0.07, 'combat');
      tone(165, 0.14, 'square', 0.045, 0.14, 'combat');
    },
    formation: (baseDelay = 0) => {
      playEvent('hooves', 0, baseDelay);
      tone(330, 0.06, 'triangle', 0.048, baseDelay, 'ui');
      tone(440, 0.09, 'triangle', 0.048, baseDelay + 0.06, 'ui');
    },
    alarm: (baseDelay = 0) => playEvent('alarm', 0, baseDelay),
    letter: (baseDelay = 0) => playEvent('letter', 0, baseDelay),
    arrows: (pan = 0) => playEvent('arrows', pan),
    hooves: (pan = 0) => playEvent('hooves', pan),
    siege: (pan = 0) => playEvent('siege', pan),
    victory: (baseDelay = 0) => playEvent('victory', 0, baseDelay),
    defeat: (baseDelay = 0) => { [294, 262, 220, 175].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.048, baseDelay + i * 0.14, 'ui')); },
    duelStart: () => playGong(0, false),
    playClosingGong: (delay = 0) => playGong(delay, true),
    playDuelStrike,
    playDuelHit,
    duelClash: () => { tone(340, 0.06, 'sawtooth', 0.05, 0, 'combat'); tone(240, 0.085, 'triangle', 0.055, 0.045, 'combat'); },
    chest: () => {
      playEvent('letter');
      [392, 494, 587, 784].forEach((f, i) => tone(f, 0.11, 'triangle', 0.055, i * 0.075, 'ui'));
    },
    levelUp: (baseDelay = 0) => playLevelUpJingle(baseDelay),
    recruit: (baseDelay = 0) => playRecruitJingle(baseDelay),
    secret: () => {
      playEvent('letter');
      [523, 659, 784, 1046, 988, 1046].forEach((f, i) => tone(f, 0.10, 'square', 0.042, i * 0.07, 'ui'));
    },
    voiceBlip: (charId = 'shin') => {
      const voiceMap = {
        shin:       { f: 420, t: 'triangle' },
        kyokai:     { f: 560, t: 'sine' },
        karyoten:   { f: 650, t: 'triangle' },
        en:         { f: 245, t: 'triangle' },
        bihei:      { f: 495, t: 'triangle' },
        suugen:     { f: 340, t: 'triangle' },
        ouki:       { f: 205, t: 'triangle' },
        bakukoshin: { f: 180, t: 'sawtooth' }
      };
      const v = voiceMap[charId] || voiceMap.shin;
      const jitter = (Math.random() - 0.5) * 34;
      tone(v.f + jitter, 0.032, v.t, 0.032, 0, 'ui');
    }
  };
})();
