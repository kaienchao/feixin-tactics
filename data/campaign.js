'use strict';
/* 吞食戰國：飛信傳 — 核心設定、陣型、單挑、地圖與八章戰役資料 (v31) */

/* =======================================================================
   一、頂部集中設定物件（所有角色數值、戰術、陣型、道具與戰鬥規則）
   直接修改 GAME_CONFIG 即可即時試玩調整平衡！
   ======================================================================= */
const GAME_CONFIG = {
  namespace: 'tstd_feixin_v1',
  savePrefix: 'tstd_feixin_v1',

  stage: {
    gameTitle: '吞食戰國：飛信傳',
    stageName: '蛇甘平原',
    stageFullTitle: '蛇甘平原初陣',
    terrain: '丘陵',
    defaultFormationId: 'dispersed',
    actionDelayMs: 360,
    allOutDelayMs: 250,
    enemyActionDelayMs: 380,
    maxLogEntries: 80
  },

  combat: {
    // 普攻基礎傷害 = 武力 * (目前兵力 / 最大兵力) * attackScale * 浮動倍率
    attackScale: 1.65,
    varianceMin: 0.92,
    varianceMax: 1.08,
    minDamage: 1,

    // 士氣系統（0~100）
    moraleMin: 0,
    moraleMax: 100,
    chargeMoraleThreshold: 80,   // >= 80 機率觸發突擊
    chargeBaseChance: 0.35,      // 士氣 80 基礎突擊率 35%
    chargeBonusPerPoint: 0.012,  // 每超過 80 一點 +1.2%
    chargeMultiplier: 1.4,       // 突擊傷害 1.4 倍

    lowMoraleThreshold: 30,      // < 30 傷害降低
    lowMoraleMultiplier: 0.72,   // 低士氣降傷 28%

    // 戰中士氣變動
    moraleGainOnCharge: 4,
    moraleGainOnKill: 8,
    moraleLossOnHitRatio: 0.22,
    moraleLossOnHeavyHit: 5,
    moraleLossOnAllyFall: 6
  },

  // v54：本能火種（戰機點火）規則常數
  instinctSparks: {
    startRound: 2,
    intervalRounds: 2,
    types: {
      strike: {
        id: 'strike',
        icon: '🔥',
        dmgMult: 1.35,
        extraBreak: 1,
        followUpMult: 0.55,
        teamMoraleBonus: 6,
        formations: ['crane_wing', 'white_horse']
      },
      tactic: {
        id: 'tactic',
        icon: '🌪',
        tacticDmgMult: 1.30,
        spRefundRatio: 0.40,
        splashRatio: 0.35,
        enemyMoraleDrop: 10,
        tacticIds: ['fire_attack', 'water_flood', 'dispel']
      },
      fortify: {
        id: 'fortify',
        icon: '🛡',
        dmgCutRatio: 0.25,
        bondGain: 28,
        counterBreak: 1,
        formations: ['fish_scale']
      }
    }
  },

  strategist: {
    id: 'karyoten',
    name: '河了貂',
    shortName: '貂',
    int: 88,
    maxSp: 80,
    initialSp: 80,
    spRegenPerRound: 8
  },

  // v40：可任命軍師名冊（沿用既有 voxel 角色庫，切換即換戰場頭像、SP 上限與軍師光環）
  strategistRoster: [
    {
      id: 'karyoten',
      icon: '🦉',
      name: '河了貂',
      shortName: '貂',
      role: '本陣軍師・全能回策',
      int: 88,
      maxSpBonus: 0,
      spRegenPerRound: 8,
      spCostFlat: 0,
      tacticDmgMult: 1.0,
      healBonusMult: 1.0,
      startMoraleBonus: 0,
      extraTonic: 0,
      extraShieldBreak: 0,
      passiveDesc: '每回合軍師回 SP +8（基準+3），火／水／激勵全線均衡穩健。',
      quote: '「交給我河了貂！看清敵軍破綻，一舉逆轉戰局！」',
      stratagem: {
        id: 'spark_order',
        icon: '🔥',
        name: '戰機點火令',
        shortDesc: '免費召喚本能火種（已有則全軍回血+14%）＋全軍士氣+10・SP+10',
        moraleGain: 10,
        spGain: 10,
        fallbackHealPct: 0.14
      }
    },
    {
      id: 'kyokai',
      icon: '🗡',
      name: '羌瘣',
      shortName: '瘣',
      role: '巫舞奇謀・副長兼任',
      dualRoleFrontline: true,
      int: 92,
      maxSpBonus: 0,
      spRegenPerRound: 5,
      spCostFlat: -3,
      tacticDmgMult: 1.12,
      healBonusMult: 1.0,
      startMoraleBonus: 0,
      extraTonic: 0,
      extraShieldBreak: 0,
      passiveDesc: '全戰術消耗 -3 SP、火計／水計威力 +12%（前線副長兼任，僅套用軍師策略光環，不重複加武力）。',
      quote: '「呼吸已定……以最少的破綻，一舉貫穿敵陣要害。」',
      stratagem: {
        id: 'dance_focus',
        icon: '🌬',
        name: '巫舞凝神訣',
        shortDesc: '本回合全軍無視八卦偏斜、QTE 一閃視窗+260ms、普攻+18%＆突擊率+30%',
        atkBonus: 0.18,
        chargeBonus: 0.30,
        qteDurBonusMs: 260,
        qtePerfectBonus: 0.045,
        qteGoodBonus: 0.05
      }
    },
    {
      id: 'sosui',
      icon: '🐎',
      name: '楚水',
      shortName: '楚',
      role: '兵站副長・鐵壁續航',
      requiresRecruitId: 'sosui',
      requiresChapterId: 'ch2',
      unlockHint: '通關 Ch.2 入隊解鎖',
      int: 85,
      maxSpBonus: 16,
      spRegenPerRound: 6,
      spCostFlat: 0,
      tacticDmgMult: 1.0,
      healBonusMult: 1.18,
      startMoraleBonus: 0,
      extraTonic: 1,
      extraShieldBreak: 0,
      passiveDesc: '最大 SP +16、激勵與軍糧回血 +18%、每戰額外多帶 1 顆智復丹（通關 Ch.2 楚水入隊後解鎖）。',
      quote: '「穩住兵站與傷兵，雙連戰再長我們也撐得住！」',
      stratagem: {
        id: 'swift_logistics',
        icon: '🐎',
        name: '連環變陣策',
        shortDesc: '本回合無限免費變陣＋軍氣+25%＋前排回血+15%＋低迷士氣補滿至85',
        bondGain: 25,
        frontHealPct: 0.15,
        moraleFloor: 85
      }
    },
    {
      id: 'ouki',
      icon: '👑',
      name: '王騎',
      shortName: '王',
      role: '天下大將軍・威懾破盾',
      int: 98,
      maxSpBonus: 8,
      spRegenPerRound: 6,
      spCostFlat: 0,
      tacticDmgMult: 1.08,
      healBonusMult: 1.0,
      startMoraleBonus: 10,
      extraTonic: 0,
      extraShieldBreak: 1,
      requiresOukiUnlock: true,
      passiveDesc: '最大 SP +8・每回合回 SP +6・開戰全軍士氣 +10・火計／水計 +8% 且額外破盾 +1 段（僅套用軍師策略光環，需取得王騎令旗解鎖）。',
      quote: '「ンフフ……讓大將軍親自指點戰場大勢吧！」',
      stratagem: {
        id: 'great_roar',
        icon: '👑',
        name: '怪鳥大軍令',
        shortDesc: '即破敵軍陣型＋全敵護盾-2＆士氣-18＋本回合我軍武力攻擊+20%',
        shieldBreakAll: 2,
        enemyMoraleDrop: 18,
        atkBonus: 0.20
      }
    }
  ],

  allies: [
    { id: 'shin',   name: '信',   icon: 'sword',  str: 92, int: 45, maxHp: 520, hp: 520, morale: 86 },
    { id: 'kyokai', name: '羌瘣', icon: 'blade',  str: 96, int: 78, maxHp: 440, hp: 440, morale: 82 },
    { id: 'en',     name: '淵',   icon: 'shield', str: 74, int: 62, maxHp: 560, hp: 560, morale: 75 },
    { id: 'bihei',  name: '尾平', icon: 'spear',  str: 58, int: 48, maxHp: 460, hp: 460, morale: 66 },
    { id: 'suugen', name: '崇',   icon: 'spear',  str: 66, int: 56, maxHp: 480, hp: 480, morale: 72 }
  ],

  enemies: [
    { id: 'bakukoshin', name: '縛虎申',     icon: 'boss',   str: 90, int: 60, maxHp: 820, hp: 820, morale: 84 },
    { id: 'wei_inf_a',  name: '魏重步兵甲', icon: 'heavy',  str: 70, int: 40, maxHp: 620, hp: 620, morale: 62 },
    { id: 'wei_inf_b',  name: '魏重步兵乙', icon: 'heavy',  str: 70, int: 40, maxHp: 620, hp: 620, morale: 60 },
    { id: 'wei_arc_a',  name: '魏弓手甲',   icon: 'archer', str: 76, int: 48, maxHp: 420, hp: 420, morale: 56 },
    { id: 'wei_arc_b',  name: '魏弓手乙',   icon: 'archer', str: 76, int: 48, maxHp: 420, hp: 420, morale: 52 }
  ],

  tactics: [
    {
      id: 'fire_attack',
      name: '火攻',
      spCost: 18,
      type: 'damage_single',
      basePower: 2.35,
      intDiffWeight: 0.55,
      moraleDelta: -10,
      fxLabel: '火攻！',
      desc: '對鎖定敵軍施放猛烈火計（不受我方兵力衰減），造成高額傷害並削弱士氣。'
    },
    {
      id: 'water_flood',
      name: '水計',
      spCost: 17,
      type: 'water_single',
      basePower: 2.28,
      intDiffWeight: 0.56,
      moraleDelta: -12,
      fxLabel: '水淹七軍！',
      desc: '引急流沖擊鎖定敵軍（🌧暴雨天威力 +35% 且額外破盾 +1），破盾 2 層並沖散士氣。'
    },
    {
      id: 'rally',
      name: '激勵',
      spCost: 16,
      type: 'heal_all',
      healScale: 1.55,
      moraleDelta: 14,
      fxLabel: '激勵！',
      desc: '鼓舞全軍，回復我方全體存活單位兵力，並大幅提升士氣 +14。'
    },
    {
      id: 'feint',
      name: '疑兵',
      spCost: 14,
      type: 'debuff_morale_all',
      moraleDropBase: 26,
      intDiffWeight: 0.22,
      fxLabel: '疑兵！',
      desc: '佈下疑兵擾亂敵軍軍心，使敵方全體士氣大幅下降（低於 40 將降傷）。'
    },
    {
      id: 'dispel',
      name: '解策計',
      spCost: 14,
      type: 'dispel_enemy',
      moraleBonus: 6,
      shieldBreakTicks: 2,
      fxLabel: '破陣解策！',
      desc: '破解敵軍陣型（沖方／魚鱗／八卦陣）、削弱敵將護盾 2 層並提振我軍士氣 +6。'
    }
  ],

  formations: [
    {
      id: 'dispersed',
      name: '散開陣',
      shortEffect: '攻防均衡',
      atkMult: 1.0,
      defMult: 1.0,
      dots: [1, 0, 1, 0, 1, 0, 1, 0, 1],
      desc: '標準散開隊形，攻守平衡無破綻（攻擊 100%／受損 100%）。'
    },
    {
      id: 'fish_scale',
      name: '魚鱗陣',
      shortEffect: '受損-28%',
      atkMult: 0.9,
      defMult: 0.72,
      dots: [0, 1, 0, 1, 1, 1, 0, 1, 0],
      desc: '重甲層層護衛，大幅降低敵軍傷害（受損 -28%／攻擊 -10%）。'
    },
    {
      id: 'crane_wing',
      name: '鶴翼陣',
      shortEffect: '攻擊+25%',
      atkMult: 1.25,
      defMult: 1.15,
      dots: [1, 0, 1, 1, 0, 1, 0, 1, 0],
      desc: '兩翼包抄猛攻，顯著強化我方輸出（攻擊 +25%／受損 +15%）。'
    },
    {
      id: 'white_horse',
      name: '白馬陣',
      shortEffect: '破沖方二連',
      atkMult: 1.05,
      defMult: 1.08,
      dots: [0, 1, 0, 1, 1, 1, 1, 0, 1],
      desc: '疾馳騎射！剋敵【沖方陣】必發二連擊並速破陣（攻 +5%／受損 +8%，平時 22% 追擊）。'
    }
  ],

  // v40：《吞食天地II》經典行軍四寶（回兵／回 SP／復活／破盾火油）
  items: [
    {
      id: 'rations',
      icon: '🍙',
      type: 'heal_ally',
      name: '軍糧',
      initialCount: 5,
      healAmount: 230,
      moraleBonus: 6,
      desc: '回復指定友軍 230 兵力並小幅提振士氣 +6。'
    },
    {
      id: 'sp_tonic',
      icon: '💊',
      type: 'restore_sp',
      name: '智復丹',
      initialCount: 2,
      spAmount: 30,
      moraleBonus: 4,
      desc: '瞬時回復軍師策略值 +30 SP 並提振出手武將士氣 +4（不受糧道受阻影響）。'
    },
    {
      id: 'revive_pill',
      icon: '✨',
      type: 'revive_ally',
      name: '招魂丹',
      initialCount: 1,
      revivePct: 0.5,
      moraleSet: 68,
      desc: '喚醒一名已陣亡的我方武將重返戰線，回復 50% 兵力與士氣 68！'
    },
    {
      id: 'siege_oil',
      icon: '🛢',
      type: 'damage_enemy',
      name: '破城火油',
      initialCount: 2,
      flatDamage: 155,
      breakTicks: 2,
      moraleDelta: -8,
      desc: '向鎖定敵軍投擲烈焰火油：不耗 SP 造成 155 基礎火傷、強破 2 層護盾並降士氣 -8！'
    }
  ],

  // v41：名器戰印 3 流派配裝（依已尋獲暗寶數 0–4 / 5–12 / 13+ 自動升級共鳴 I / II / III 階）
  warSeals: [
    {
      id: 'breaker',
      icon: '⚔',
      name: '破陣猛攻印',
      archetype: '突擊破盾流',
      tiers: [
        { singleAtkBonus: 0.08, brokenAtkBonus: 0.15, chargeBreakBonus: 1, hitBondBonus: 0 },
        { singleAtkBonus: 0.12, brokenAtkBonus: 0.20, chargeBreakBonus: 1, hitBondBonus: 2 },
        { singleAtkBonus: 0.16, brokenAtkBonus: 0.26, chargeBreakBonus: 1, hitBondBonus: 4 }
      ]
    },
    {
      id: 'tactician',
      icon: '📜',
      name: '智謀連計印',
      archetype: '省策回藍流',
      tiers: [
        { tacticDmgBonus: 0.10, spDiscount: 0.10, spRegenBonus: 2 },
        { tacticDmgBonus: 0.16, spDiscount: 0.15, spRegenBonus: 4 },
        { tacticDmgBonus: 0.22, spDiscount: 0.20, spRegenBonus: 6 }
      ]
    },
    {
      id: 'ironwall',
      icon: '🛡',
      name: '鐵壁反擊印',
      archetype: '減傷荊棘流',
      tiers: [
        { defCut: 0.08, thornPct: 0.22, hitHeal: 0, counterBreak: 0 },
        { defCut: 0.12, thornPct: 0.32, hitHeal: 18, counterBreak: 0 },
        { defCut: 0.16, thornPct: 0.45, hitHeal: 28, counterBreak: 1 }
      ]
    }
  ],

  // v53 路線 A：飛信隊角色專屬戰場絕活（每名武將 1 招不可取代的被動／連攜特技）
  heroTraits: {
    shin: {
      id: 'shin',
      icon: '🔥',
      name: '斬首突進',
      shortDesc: '對主將+8%傷；擊殺敵軍時士氣+10、軍氣+12%，並免費對殘敵發動追擊斬（0.60×，每回合 1 次）',
      bossDmgBonus: 0.08,
      killPursuitMult: 0.60,
      killMoraleGain: 10,
      killBondGain: 12
    },
    kyokai: {
      id: 'kyokai',
      icon: '🌬',
      name: '巫舞深呼吸',
      shortDesc: '單點普攻發動「巫舞連斬」（追加 0.58× 斬擊＋破盾+1），次輪調息回血 10% 後再啟巫舞',
      twinSlashMult: 0.58,
      twinBreakBonus: 1,
      restHealPct: 0.10
    },
    en: {
      id: 'en',
      icon: '🛡',
      name: '副長死守',
      shortDesc: '每回合 1 次：信或低血（<45%）友軍遇襲時自動援護扛傷（自身血>25%），該擊減傷 30%',
      interceptDefCut: 0.30,
      minSelfHpRatio: 0.25,
      allyRescueHpRatio: 0.45
    },
    bihei: {
      id: 'bihei',
      icon: '🎭',
      name: '戰場裝死',
      shortDesc: '每場 1 次：受致命傷時倒地裝死保留 8% 兵力存活，全軍士氣+10、軍氣+15% 並偷襲反刺（0.45×）',
      surviveHpPct: 0.08,
      rallyMorale: 10,
      rallyBond: 15,
      sneakCounterMult: 0.45
    },
    suugen: {
      id: 'suugen',
      icon: '⚔',
      name: '步兵劍陣反擊',
      shortDesc: '受近戰攻擊存活時反斬 42% 武力傷害（破盾+1），並振奮前排同袍士氣 +4',
      counterStrRatio: 0.42,
      frontMoraleGain: 4
    },
    sosui: {
      id: 'sosui',
      icon: '🐎',
      name: '騎兵切後排',
      shortDesc: '攻擊敵方後排／弓策單位時無視前排掩護，傷害 +22% 並額外削弱目標士氣 -8',
      backlineDmgBonus: 0.22,
      backlineMoraleCut: 8
    },
    gakurai: {
      id: 'gakurai',
      icon: '🦬',
      name: '飛麃重騎輾壓',
      shortDesc: '鎮守前排時對護盾／結陣敵軍傷害 +18%，且單點普攻額外破盾 +1 層',
      frontShieldDmgBonus: 0.18,
      frontExtraBreak: 1
    },
    naki: {
      id: 'naki',
      icon: '🗡',
      name: '游擊背刺斬',
      shortDesc: '攻擊半血以下（≤55%）或破防／昏迷目標時傷害 +30%，並回復自身 8% 該擊傷害兵力',
      execHpRatio: 0.55,
      execDmgBonus: 0.30,
      execLeechPct: 0.08
    },
    ouki: {
      id: 'ouki',
      icon: '👑',
      name: '怪鳥威壓',
      shortDesc: '普攻震懾敵軍全線（其餘敵軍士氣 -6）並附帶額外破盾 +1 層',
      aoeMoraleCut: 6,
      extraBreak: 1
    }
  },

  // v53 路線 C：25 暗寶 2 格「戰術主槽」流派詞條（全收集基礎值照常保留，再挑 2 件啟動主槽特效）
  relicMasterMaxSlots: 2,
  relicMasterArchetypes: {
    assault: {
      id: 'assault',
      icon: '⚔',
      name: '破陣猛攻槽',
      shortEffect: '單體普攻 +10%・突擊率 +8%',
      singleAtkBonus: 0.10,
      chargeChanceBonus: 0.08
    },
    tactics: {
      id: 'tactics',
      icon: '🔥',
      name: '烈火奇策槽',
      shortEffect: '火計／水計威力 +14%・戰術耗 SP -2',
      tacticDmgBonus: 0.14,
      spCostFlat: -2
    },
    sustain: {
      id: 'sustain',
      icon: '🛡',
      name: '鐵壁續航槽',
      shortEffect: '受擊減傷 -8%・回合末全員回血 +4%',
      defCut: 0.08,
      roundHealPct: 0.04
    },
    swift: {
      id: 'swift',
      icon: '⚡',
      name: '疾風連攜槽',
      shortEffect: '軍氣獲取 +25%・開戰全軍士氣 +8',
      bondGainMult: 0.25,
      startMoraleBonus: 8
    },
    breaker: {
      id: 'breaker',
      icon: '👑',
      name: '霸主破盾槽',
      shortEffect: '突擊／計策破盾 +1 層・破防後傷害 +14%',
      extraBreak: 1,
      brokenAtkBonus: 0.14
    }
  },
  relicMasterMap: {
    chest_rations: 'sustain',
    chest_steed: 'swift',
    chest_bronze_blade: 'assault',
    chest_ouki_scroll: 'breaker',
    ch2_bracer: 'sustain',
    ch2_tally: 'tactics',
    ch2_steed_charm: 'sustain',
    ch3_spear: 'assault',
    ch3_scroll: 'tactics',
    ch3_ration_pack: 'sustain',
    ch4_shield: 'sustain',
    ch4_drum: 'swift',
    ch4_powder: 'tactics',
    ch5_quiver: 'assault',
    ch5_tally: 'tactics',
    ch5_elixir: 'sustain',
    ch6_banner: 'swift',
    ch6_charm: 'tactics',
    ch6_blade: 'assault',
    ch7_jade: 'sustain',
    ch7_tome: 'tactics',
    ch7_sword: 'assault',
    ch8_jinxian: 'sustain',
    ch8_thunder: 'tactics',
    ch8_fulong: 'breaker'
  },

  // v59：⚡ 一鍵 3 套流派快換（猛攻／奇策／鐵壁；自動套用陣型＋名器戰印＋已解鎖優先軍師＋已尋獲對應暗寶主槽）
  buildPresets: [
    {
      id: 'vanguard',
      icon: '⚔',
      name: '破陣猛攻',
      shortLabel: '⚔ 猛攻',
      desc: '鶴翼陣＋破陣戰印＋猛攻／破盾主槽，直貫前排速破護盾',
      formationId: 'crane_wing',
      warSealId: 'breaker',
      stratPriority: ['ouki', 'karyoten', 'kyokai', 'sosui'],
      relicArchPriority: ['assault', 'breaker', 'swift']
    },
    {
      id: 'tactician',
      icon: '🔥',
      name: '烈火奇策',
      shortLabel: '🔥 奇策',
      desc: '白馬陣＋奇策戰印＋奇策／疾風主槽，高頻火水連環破陣',
      formationId: 'white_horse',
      warSealId: 'tactician',
      stratPriority: ['kyokai', 'karyoten', 'ouki', 'sosui'],
      relicArchPriority: ['tactics', 'swift', 'assault']
    },
    {
      id: 'ironwall',
      icon: '🛡',
      name: '鐵壁續航',
      shortLabel: '🛡 鐵壁',
      desc: '魚鱗陣＋鐵壁戰印＋續航／破盾主槽，穩守反震長線消耗戰',
      formationId: 'fish_scale',
      warSealId: 'ironwall',
      stratPriority: ['sosui', 'karyoten', 'ouki', 'kyokai'],
      relicArchPriority: ['sustain', 'breaker', 'tactics']
    }
  ],

  // v59：🏆 六將終局討伐（Lv.10→Lv.20 真本隊無雙試煉：帶自己完整暗寶／雙主槽／轉職／軍師錦囊開打，直衝 Lv.20 天下無雙大將軍！）
  sixGeneralsTrials: [
    {
      id: 'trial_zhao_heavens',
      order: 1,
      icon: '⚡',
      recLv: 12,
      name: '試煉壹・趙三大天聯軍',
      subtitle: '武神龐煖 × 鬼神馬南慈聯手鎮關',
      terrain: '荒谷',
      enemyFormationId: 'chongfang',
      bossKey: 'ch7_houken',
      firstXp: 1600,
      repeatXp: 700,
      desc: '本隊原等級真槍實彈！擊破沖方陣下雙武神精銳（5 層護盾），首通直送 +1600 EXP 直衝 Lv.12+！',
      enemies: [
        { id: 'sg1_houken', name: '武神・龐煖', title: '趙三大天・武神真身', bossKey: 'ch7_houken', icon: 'boss', str: 142, int: 68, maxHp: 3100, hp: 3100, morale: 92, linePos: 'front', isGeneral: true, isBossUnit: true, bossShieldLayers: 5 },
        { id: 'sg1_bananji', name: '鬼神・馬南慈', title: '雁門鐵壁副帥', bossKey: 'ch6_bananji', icon: 'boss', str: 130, int: 66, maxHp: 1850, hp: 1850, morale: 88, linePos: 'front', isLieutenant: true, lieutenantPreset: 'kanmei_mace', lieutenantTag: '鬼神' },
        { id: 'sg1_guard', name: '趙三大天親衛', title: '重裝盾衛', icon: 'heavy', str: 112, int: 54, maxHp: 1280, hp: 1280, morale: 82, linePos: 'front' },
        { id: 'sg1_arch_a', name: '趙精銳連弩甲', title: '後排狙擊', icon: 'archer', str: 116, int: 62, maxHp: 960, hp: 960, morale: 78, linePos: 'back' },
        { id: 'sg1_arch_b', name: '趙精銳連弩乙', title: '後排狙擊', icon: 'archer', str: 116, int: 62, maxHp: 960, hp: 960, morale: 78, linePos: 'back' }
      ]
    },
    {
      id: 'trial_coalition_wall',
      order: 2,
      icon: '🔥',
      recLv: 16,
      requiresTrialId: 'trial_zhao_heavens',
      name: '試煉貳・合縱六國重陣',
      subtitle: '楚巨將汗明 × 輪虎 × 吳鳳明聯軍',
      terrain: '城垛',
      enemyFormationId: 'yulin_e',
      bossKey: 'ch4_kanmei',
      firstXp: 2800,
      repeatXp: 1150,
      desc: '魚鱗重陣＋6 層巨盾硬仗！善用火攻、軍師錦囊與暗寶主槽撕開合縱聯軍，首通 +2800 EXP 覺醒 Lv.15 飛信軍神光環！',
      enemies: [
        { id: 'sg2_kanmei', name: '楚國巨將・汗明', title: '合縱總先鋒・楚第一豪將', bossKey: 'ch4_kanmei', icon: 'boss', str: 158, int: 72, maxHp: 4200, hp: 4200, morale: 94, linePos: 'front', isGeneral: true, isBossUnit: true, bossShieldLayers: 6 },
        { id: 'sg2_rinko', name: '廉頗四天王・輪虎', title: '雙刃破陣猛將', bossKey: 'ch3_rinko', icon: 'boss', str: 146, int: 78, maxHp: 2350, hp: 2350, morale: 90, linePos: 'front', isLieutenant: true, lieutenantPreset: 'rinko_dual', lieutenantTag: '雙刃' },
        { id: 'sg2_heavy', name: '楚霸王重步', title: '重鎧先鋒', icon: 'heavy', str: 126, int: 56, maxHp: 1520, hp: 1520, morale: 84, linePos: 'front' },
        { id: 'sg2_gohoumei', name: '魏軍師・吳鳳明', title: '後排火計軍師', bossKey: 'ch4_gohoumei', icon: 'boss', str: 118, int: 96, maxHp: 1950, hp: 1950, morale: 88, linePos: 'back', isLieutenant: true, lieutenantPreset: 'riboku_strat', lieutenantTag: '神算' },
        { id: 'sg2_arch', name: '合縱重弩手', title: '城垛強弓', icon: 'archer', str: 128, int: 64, maxHp: 1160, hp: 1160, morale: 82, linePos: 'back' }
      ]
    },
    {
      id: 'trial_supreme_duo',
      order: 3,
      icon: '👑',
      recLv: 20,
      requiresTrialId: 'trial_coalition_wall',
      name: '試煉參・天下無雙雙主將',
      subtitle: '天下總帥李牧 × 武神龐煖終極對決',
      terrain: '關隘',
      enemyFormationId: 'bagua',
      bossKey: 'ch8_riboku',
      firstXp: 4600,
      repeatXp: 1700,
      desc: '八卦秘陣下的雙主將終局考驗！擊潰李牧與龐煖全陣，首通豪贈 +4600 EXP 衝頂 Lv.20「天下無雙大將軍」並奪「👑 六將無雙」金印！',
      enemies: [
        { id: 'sg3_riboku', name: '天下總帥・李牧', title: '趙國軍神・終極棋局', bossKey: 'ch8_riboku', icon: 'boss', str: 168, int: 99, maxHp: 5200, hp: 5200, morale: 98, linePos: 'back', isGeneral: true, isBossUnit: true, bossShieldLayers: 6 },
        { id: 'sg3_houken', name: '武神・龐煖（極）', title: '雙主將・前排破軍武神', bossKey: 'ch7_houken', icon: 'boss', str: 174, int: 70, maxHp: 3600, hp: 3600, morale: 96, linePos: 'front', isBossUnit: true, bossShieldLayers: 4 },
        { id: 'sg3_guard_a', name: '青歌親衛甲', title: '司馬尚精兵', icon: 'heavy', str: 138, int: 64, maxHp: 1750, hp: 1750, morale: 88, linePos: 'front' },
        { id: 'sg3_guard_b', name: '青歌親衛乙', title: '司馬尚精兵', icon: 'heavy', str: 138, int: 64, maxHp: 1750, hp: 1750, morale: 88, linePos: 'front' },
        { id: 'sg3_arch', name: '八卦秘陣強弓', title: '洛陽御弓', icon: 'archer', str: 142, int: 74, maxHp: 1420, hp: 1420, morale: 86, linePos: 'back' }
      ]
    }
  ]
};

const ENEMY_FORMATIONS = {
  chongfang: {
    id: 'chongfang',
    name: '沖方陣',
    shortTag: '敵・沖方陣',
    atkMult: 1.15,
    defMult: 0.85,
    deflectChance: 0,
    moraleRegen: 0,
    color: '#ff8247',
    counterHint: '切【白馬陣】必發二連擊破陣，或用【解策計】破除！'
  },
  yulin_e: {
    id: 'yulin_e',
    name: '魚鱗陣',
    shortTag: '敵・魚鱗陣',
    atkMult: 0.95,
    defMult: 0.78,
    deflectChance: 0,
    moraleRegen: 0,
    color: '#5ea8ff',
    counterHint: '以【火攻】無視防陣焚燒，或用【解策計】瓦解！'
  },
  bagua: {
    id: 'bagua',
    name: '八卦陣',
    shortTag: '敵・八卦陣',
    atkMult: 1.05,
    defMult: 0.72,
    deflectChance: 0.20,
    moraleRegen: 5,
    color: '#c87dff',
    counterHint: '高減傷＋偏斜奇陣！速用【解策計】破陣或【疑兵】降士氣！'
  }
};

const DUEL_CONFIG = {
  maxRounds: 3,
  winsNeeded: 2,
  maxUsesPerBattle: 2,
  resolveDelayMs: 520,
  eligibleEnemyIds: ['bakukoshin'],
  eligibleAllyIds: ['shin', 'kyokai', 'en', 'bihei', 'suugen'],

  multipliers: {
    baseDamageScale: 1.55,
    win: 1.45,
    draw: 0.52,
    lose: 0,
    strDiffWeight: 0.012,
    strDiffClamp: 0.25,
    varianceMin: 0.94,
    varianceMax: 1.06,
    minWinDamage: 20,
    minDrawDamage: 10
  },

  moves: [
    { id: 'heavy',  name: '猛攻', beats: 'guard',  hint: '破守勢', enemyWeight: 0.36 },
    { id: 'guard',  name: '守勢', beats: 'thrust', hint: '剋突刺', enemyWeight: 0.32 },
    { id: 'thrust', name: '突刺', beats: 'heavy',  hint: '剋猛攻', enemyWeight: 0.32 }
  ],

  rewards: {
    win: {
      challengerHpDelta: 30,
      targetHpDelta: -70,
      challengerMorale: 18,
      allyTeamMorale: 12,
      targetMorale: -22,
      enemyTeamMorale: -12
    },
    lose: {
      challengerHpDelta: -40,
      targetHpDelta: 20,
      challengerMorale: -16,
      allyTeamMorale: -10,
      targetMorale: 14,
      enemyTeamMorale: 8
    },
    draw: {
      challengerHpDelta: 0,
      targetHpDelta: 0,
      challengerMorale: 6,
      allyTeamMorale: 3,
      targetMorale: 4,
      enemyTeamMorale: 2
    }
  },

  lines: {
    open: {
      ally: {
        shin: '「{target}！由我信來砍下你的首級！」',
        kyokai: '「巫舞將起……一決勝負吧。」',
        default: '「敢與我飛信隊一騎討嗎！放馬過來！」'
      },
      enemy: {
        bakukoshin: '「哼，無名小卒也敢叫陣？老夫一刀劈了你！」',
        default: '「休得狂妄！接本將一招！」'
      }
    },
    clash: {
      heavy:  '全力劈斬，勢如破竹！',
      guard:  '沉肩架盾，以靜制動！',
      thrust: '疾電突進，直取要害！'
    },
    finish: {
      playerWin: {
        ally: '「贏了！這就是飛信隊的氣魄！」',
        enemy: '「可惡……竟然被這小子壓制了！」'
      },
      enemyWin: {
        ally: '「唔……好沉重的刀勢……」',
        enemy: '「哈哈！憑你們還不夠格！」'
      },
      draw: {
        ally: '「旗鼓相當……下次定分勝負！」',
        enemy: '「有點本事，暫且記下你的名字！」'
      }
    }
  }
};

const MAP_CONFIG = {
  width: 960,
  height: 560,
  moveSpeed: 152,
  playerRadius: 14,
  trailSpacingPx: 10,
  maxTrailPoints: 120,
  followerMoveGapPx: 28,
  followerIdleGapPx: 19,
  safeBufferMs: 1800,
  safeBufferSteps: 6,

  spawn: { x: 118, y: 454, facing: 1 },
  campZone: { x: 24, y: 368, w: 204, h: 168, label: '起點營地' },
  grassZones: [
    { id: 'grass_south', x: 262, y: 326, w: 198, h: 174, label: '蛇甘草叢' },
    { id: 'grass_mid',   x: 428, y: 150, w: 214, h: 160, label: '丘陵深草' },
    { id: 'grass_north', x: 164, y: 92,  w: 208, h: 152, label: '北側荒草' }
  ],
  bossGate: {
    x: 752,
    y: 36,
    w: 184,
    h: 160,
    bossX: 846,
    bossY: 106,
    triggerRadius: 68,
    retreatX: 734,
    retreatY: 196,
    label: '終點隘口'
  },
  obstacles: [
    { x: 642, y: 20,  w: 66,  h: 120, kind: 'cliff' },
    { x: 786, y: 218, w: 156, h: 72,  kind: 'cliff' },
    { x: 286, y: 264, w: 86,  h: 42,  kind: 'rock'  },
    { x: 540, y: 350, w: 104, h: 50,  kind: 'rock'  }
  ],
  roadPoints: [
    { x: 122, y: 454 },
    { x: 256, y: 438 },
    { x: 432, y: 356 },
    { x: 512, y: 246 },
    { x: 694, y: 222 },
    { x: 742, y: 176 },
    { x: 844, y: 112 }
  ],

  encounter: {
    hills:     { minSteps: 8, chancePerStep: 0.09,  pitySteps: 20, label: '丘陵大道' },
    tallgrass: { minSteps: 4, chancePerStep: 0.145, pitySteps: 12, label: '高危伏兵帶' }
  },

  encounterModes: {
    normal: {
      id: 'normal', label: '一般', icon: '⚔',
      rateMul: 1.0, pityMul: 1.0, minMul: 1.0, hillsZero: false,
      xpMul: 1.0, rationBonus: 0,
      desc: '標準行軍：大道 9%（保底 20 步）／伏兵帶 14.5%（保底 12 步）'
    },
    lure: {
      id: 'lure', label: '引敵', icon: '🥁',
      rateMul: 1.75, pityMul: 0.65, minMul: 0.6, hillsZero: false,
      xpMul: 1.30, rationBonus: 1,
      desc: '鳴鼓刷等：遇敵顯著加快，伏兵戰勝軍功 +30% 並繳獲軍糧 +1'
    },
    avoid: {
      id: 'avoid', label: '避敵', icon: '🥷',
      rateMul: 0.25, pityMul: 2.2, minMul: 1.8, hillsZero: true,
      xpMul: 1.0, rationBonus: 0,
      desc: '隱行趕路：大道 0% 免遇伏兵；高危伏兵帶降至約 3.6%（保底 26 步）'
    }
  },

  randomEncounters: [
    {
      title: '魏軍斥候伏兵',
      terrain: '草叢',
      hpScale: 0.72,
      unitIds: ['wei_inf_a', 'wei_arc_a', 'wei_arc_b']
    },
    {
      title: '魏重盾巡邏隊',
      terrain: '丘陵',
      hpScale: 0.78,
      unitIds: ['wei_inf_a', 'wei_inf_b', 'wei_arc_a']
    },
    {
      title: '蛇甘平原游擊隊',
      terrain: '草叢',
      hpScale: 0.75,
      unitIds: ['wei_inf_a', 'wei_inf_b', 'wei_arc_a', 'wei_arc_b']
    }
  ],

  // 蛇甘平原 4 處隱藏寶箱（草叢、丘陵、隘口後秘寶；與 Ch.1 暗寶完全同源）
  chests: [
    {
      id: 'chest_rations',
      x: 342,
      y: 448,
      name: '行軍乾糧箱',
      rewardType: 'rations',
      amount: 3,
      sticker: 'treasure_hunter',
      desc: '在草叢中發現前鋒遺留的軍糧！永久軍糧上限 +2・立即補給 +3！',
      speaker: 'karyoten',
      line: '太好了！這箱乾糧不只立刻補給，還能擴充飛信隊的常備糧草！'
    },
    {
      id: 'chest_steed',
      x: 244,
      y: 162,
      name: '名馬赤兔駒鞍具',
      rewardType: 'speed',
      amount: 18,
      desc: '獲得駿馬鞍具！地圖行軍速度永久 +18%、全軍士氣 +12！',
      speaker: 'shin',
      line: '喔喔！好馬配好鞍，這樣衝陣速度肯定快上一大截！'
    },
    {
      id: 'chest_bronze_blade',
      x: 562,
      y: 238,
      name: '古秦鍛鋼劍匣',
      rewardType: 'str_boost',
      amount: 6,
      desc: '發現古秦寶劍！飛信隊全員武力永久 +6！',
      speaker: 'kyokai',
      line: '這把劍的鋒芒……很不錯。全員戰力都提升了。'
    },
    {
      id: 'chest_ouki_scroll',
      x: 892,
      y: 72,
      name: '王騎令旗金箱',
      rewardType: 'unlock_ouki',
      amount: 1,
      requireBossClear: true,
      desc: '打開隘口密箱！獲得「王騎令旗金箱」— 解鎖天下大將軍【王騎】參戰（全員士氣與威望大振）！',
      speaker: 'ouki',
      line: 'ンフフ…竟然能突破縛虎申的隘口？好吧，信童子，老夫就陪你走一遭！'
    }
  ]
};


// 八章戰役資料表（Ch.1 完整骨架＋Ch.8 四大節點即時可玩；Ch.2–Ch.7 欄位對齊預留擴充）
const CAMPAIGN_CHAPTERS = [
  {
    id: 'ch1',
    order: 1,
    status: 'playable',
    title: '第一章・蛇甘平原初陣',
    shortTitle: 'Ch.1 蛇甘平原',
    mapTitle: '蛇甘平原',
    terrain: '丘陵',
    bossSummary: '縛虎申＋魏重步兵甲/乙＋魏弓手甲/乙',
    atlasPos: { x: 0.17, y: 0.64, region: '秦・關中南原', lvTag: 'Lv.1', flagshipBossKey: 'bakukoshin' },
    nodes: [
      { id: 'shakan_boss', type: 'battle', order: 1, label: '東北隘口・縛虎申', x: 830, y: 112, requires: [], bossKey: 'bakukoshin' }
    ],
    hiddenItems: [
      { id: 'chest_rations', name: '行軍乾糧箱', effect: '軍糧上限 +2・補給 +3', hint: 'Ch.1 南側草叢實地金箱', sourceType: 'chest', bonuses: { rations: 2 } },
      { id: 'chest_steed', name: '名馬赤兔駒鞍具', effect: '行軍移速 +18%・士氣 +12', hint: 'Ch.1 北側荒草實地金箱', sourceType: 'chest', bonuses: { speedPct: 18 } },
      { id: 'chest_bronze_blade', name: '古秦鍛鋼劍匣', effect: '全員永久武力 +6', hint: 'Ch.1 丘陵深草實地金箱', sourceType: 'chest', bonuses: { str: 6 } },
      { id: 'chest_ouki_scroll', name: '王騎令旗金箱', effect: '解鎖王騎參戰・全員武力 +2', hint: 'Ch.1 擊破縛虎申後隘口破關信物點', sourceType: 'token', bonuses: { unlocksOuki: true, str: 2 } }
    ],
    puzzleHint: {
      title: '初陣行軍提示',
      shortHint: '先搜草叢金寶箱補強戰力，再直攻東北隘口縛虎申！',
      kidHint: '💡 小軍師提示：跟著領隊旁的發光箭頭走，先撿金寶箱再挑戰縛虎申！'
    }
  },
  {
    id: 'ch2',
    order: 2,
    status: 'playable',
    title: '第二章・馬陽迎擊戰',
    shortTitle: 'Ch.2 馬陽',
    mapTitle: '馬陽山谷',
    terrain: '山林',
    bossSummary: '馬陽前關→南翼烽火→北渡古砦→趙莊本陣',
    atlasPos: { x: 0.41, y: 0.28, region: '趙西・北境山關', lvTag: 'Lv.2', flagshipBossKey: 'ch2_zhaozhuang' },
    mapTheme: {
      hudShort: 'Ch.2 馬陽',
      campLabel: '馬陽前進營地・安全區',
      zoneCamp: '馬陽營地',
      zoneRoad: '山林官道',
      bgStops: ['#16261f', '#213327', '#30271e'],
      roadOuter: 'rgba(54, 42, 34, 0.85)',
      roadInner: '#6b5842',
      dustColor: '#d9f2b4',
      clearTag: '馬陽全破'
    },
    mapLayout: {
      style: 'mountain_horseshoe',
      spawn: { x: 118, y: 452, facing: 1 },
      campZone: { x: 28, y: 376, w: 188, h: 150 },
      roadWaypoints: [
        { x: 118, y: 452 }, { x: 146, y: 318 }, { x: 215, y: 210 },
        { x: 342, y: 126 }, { x: 485, y: 118 }, { x: 638, y: 148 },
        { x: 735, y: 224 }, { x: 794, y: 326 }, { x: 806, y: 434 }
      ],
      rivers: [
        { width: 28, color: '#1b4e68', foam: 'rgba(155, 224, 255, 0.35)', pts: [[640, 0], [656, 130], [674, 258], [634, 396], [596, 560]] }
      ],
      bridges: [{ x: 660, y: 162, w: 46, h: 24, angle: 0.25 }],
      mountains: [
        { x: 365, y: 332, r: 44 }, { x: 440, y: 300, r: 52 }, { x: 520, y: 338, r: 46 },
        { x: 472, y: 416, r: 48 }, { x: 378, y: 432, r: 38 }, { x: 865, y: 126, r: 42 }
      ],
      forests: [
        { x: 88, y: 166, r: 34 }, { x: 274, y: 298, r: 28 }, { x: 564, y: 234, r: 30 }, { x: 716, y: 472, r: 30 }
      ],
      ambushZones: [
        { id: 'ch2_amb_west',  x: 256, y: 120, w: 170, h: 108, label: '北嶺伏兵林', kind: 'forest' },
        { id: 'ch2_amb_east',  x: 544, y: 178, w: 136, h: 112, label: '趙軍峽谷伏', kind: 'canyon' },
        { id: 'ch2_amb_south', x: 642, y: 306, w: 128, h: 106, label: '古道埋伏區', kind: 'brush' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第二章・馬陽迎擊戰！趙軍先鋒已經越過前關，飛信隊準備繞行北嶺突破馬陽山谷！' },
      { speaker: 'karyoten', text: '先北上破「馬陽前關」，再到山頂「南翼烽火台」依兵法口訣「東出山道、北登峰頂、再東渡溪、北望古城」舉火，即可東進決戰趙莊！' }
    ],
    nodes: [
      {
        id: 'mayang_pass',
        type: 'battle',
        order: 1,
        label: '馬陽前關',
        x: 215,
        y: 210,
        requires: [],
        terrain: '山關',
        bossKey: 'ch2_fengji',
        bossName: '馮忌先鋒',
        bossTitle: '馬陽前關・馮忌輕騎先鋒',
        bossQuote: '「秦軍百人隊也敢阻攔趙軍前鋒？踏平他們！」',
        bossDesc: '第二章首戰！擊破馮忌輕騎先鋒，奪取關隘暗寶「玄鐵護腕」（全員武力 +2・兵力上限 +20）！',
        hpScale: 1.0,
        strBonus: 2,
        rewardItemId: 'ch2_bracer',
        rewardType: 'heal_str',
        rewardAmount: 2,
        rewardDesc: '玄鐵護腕：全員永久武力 +2・兵力上限 +20！'
      },
      {
        id: 'mayang_beacon',
        type: 'puzzle',
        order: 2,
        label: '南翼烽火台',
        x: 485,
        y: 118,
        requires: ['mayang_pass'],
        puzzleTitle: '⚡ 馬陽・南翼烽火暗號',
        sequence: ['right', 'up', 'right', 'up'],
        rewardItemId: 'ch2_tally',
        rewardType: 'sp_xp',
        rewardAmount: 75,
        rewardDesc: '飛信兵符：軍師 SP 上限 +6・全滿＋軍功 +75 EXP！'
      },
      {
        id: 'mayang_ferry',
        type: 'battle',
        order: 3,
        label: '北渡古砦',
        x: 735,
        y: 224,
        requires: ['mayang_beacon'],
        terrain: '河渡',
        bossKey: 'ch2_mangoku',
        bossName: '萬極先鋒',
        bossTitle: '北渡古砦・萬極復仇重騎',
        bossQuote: '「南翼烽火竟被秦人奪走……休想跨過北渡一步！」',
        bossDesc: '攻破萬極鎮守的北渡古砦，奪取暗寶「赤駒玉珮」（軍糧上限 +1・兵力上限 +15・士氣 +15），直指馬陽古城！',
        hpScale: 1.08,
        strBonus: 3,
        rewardItemId: 'ch2_steed_charm',
        rewardType: 'morale_rations',
        rewardAmount: 2,
        rewardDesc: '赤駒玉珮：軍糧上限 +1・兵力上限 +15・士氣 +15！'
      },
      {
        id: 'mayang_boss',
        type: 'battle',
        order: 4,
        label: '馬陽古城',
        x: 806,
        y: 434,
        requires: ['mayang_ferry'],
        terrain: '古城',
        bossKey: 'ch2_zhaozhuang',
        bossName: '趙莊',
        bossTitle: '馬陽古城・趙軍總將趙莊',
        bossQuote: '「竟能連破三關殺到馬陽古城？來接下趙軍總帥的陣勢吧！」',
        bossDesc: '第二章最終戰！擊敗馬陽古城總將趙莊，奪回馬陽山谷並開啟第三章・山陽合圍戰！',
        hpScale: 1.18,
        strBonus: 4
      }
    ],
    hiddenItems: [
      { id: 'ch2_bracer', name: '玄鐵護腕', effect: '全員武力 +2・兵力上限 +20', hint: 'Ch.2 西北山林實地金箱', sourceType: 'chest', bonuses: { str: 2, hp: 20 } },
      { id: 'ch2_tally', name: '飛信兵符', effect: 'SP 上限 +6・軍功 +75', hint: 'Ch.2 南翼烽火台破關信物點', sourceType: 'token', bonuses: { sp: 6 } },
      { id: 'ch2_steed_charm', name: '赤駒玉珮', effect: '軍糧上限 +1・兵力上限 +15', hint: 'Ch.2 北渡古砦破關信物點', sourceType: 'token', bonuses: { rations: 1, hp: 15 } }
    ],
    mapChests: [
      { id: 'ch2_bracer', kind: 'chest', x: 112, y: 152, requiresNode: null, name: '玄鐵護腕金箱', desc: '全員永久武力 +2・兵力上限 +20', speaker: 'shin', line: '西北密林裡藏著魏趙交鋒遺留的玄鐵護腕！全員戰力再提升！', instantType: 'heal_str' },
      { id: 'ch2_tally', kind: 'token', x: 564, y: 190, requiresNode: 'mayang_beacon', name: '飛信兵符信物', desc: '軍師 SP 上限 +6・全軍士氣 +10', speaker: 'karyoten', line: '烽火台解陣後顯現的古兵符，我的策謀調度空間更大了！', instantType: 'sp_full' },
      { id: 'ch2_steed_charm', kind: 'token', x: 716, y: 472, requiresNode: 'mayang_ferry', name: '赤駒玉珮信物', desc: '軍糧上限 +1・兵力上限 +15・補給 +2', speaker: 'kyokai', line: '北渡破砦後於南岸林間拾得赤駒玉珮，行軍補給更充裕！', instantType: 'morale_rations', amount: 2 }
    ],
    puzzleHint: {
      title: '馬陽・南翼烽火口訣',
      riddleHint: '石碑殘文：「日出東嶺再登北峰，如是往復兩回，烽火自明」（提示：上北・下南・左西・右東）',
      shortHint: '口訣：「東出山道 → 北登峰頂 → 再東渡溪 → 北望古城」（上北下南左西右東）',
      kidHint: '💡 小軍師提示：上=北、下=南、左=西、右=東；烽火台先往「東(右)、北(上)」再重複一次！'
    }
  },
  {
    id: 'ch3',
    order: 3,
    status: 'playable',
    title: '第三章・山陽合圍戰',
    shortTitle: 'Ch.3 山陽',
    mapTitle: '山陽城郊',
    terrain: '平原／河岸',
    bossSummary: '山陽前哨→三營火計→密林坡→輪虎本陣',
    atlasPos: { x: 0.67, y: 0.51, region: '魏東・中原河谷', lvTag: 'Lv.3', flagshipBossKey: 'ch3_rinko' },
    mapTheme: {
      hudShort: 'Ch.3 山陽',
      campLabel: '山陽渡口營地・安全區',
      zoneCamp: '山陽營地',
      zoneRoad: '河岸古道',
      bgStops: ['#1a2630', '#2b2c25', '#3b261f'],
      roadOuter: 'rgba(64, 48, 36, 0.85)',
      roadInner: '#735c44',
      dustColor: '#ffd99e',
      clearTag: '山陽全破'
    },
    mapLayout: {
      style: 'river_valley_scurve',
      spawn: { x: 118, y: 110, facing: 1 },
      campZone: { x: 28, y: 34, w: 188, h: 146 },
      roadWaypoints: [
        { x: 118, y: 110 }, { x: 132, y: 266 }, { x: 196, y: 392 },
        { x: 330, y: 444 }, { x: 468, y: 434 }, { x: 526, y: 312 },
        { x: 562, y: 186 }, { x: 706, y: 142 }, { x: 838, y: 128 }
      ],
      rivers: [
        { width: 32, color: '#1b506c', foam: 'rgba(170, 232, 255, 0.34)', pts: [[0, 268], [186, 260], [362, 304], [542, 314], [748, 286], [960, 344]] }
      ],
      bridges: [
        { x: 134, y: 264, w: 40, h: 24, angle: 1.48 },
        { x: 526, y: 312, w: 44, h: 24, angle: 1.38 }
      ],
      mountains: [
        { x: 344, y: 134, r: 44 }, { x: 752, y: 448, r: 48 }, { x: 856, y: 428, r: 42 }
      ],
      forests: [
        { x: 482, y: 128, r: 34 }, { x: 642, y: 222, r: 34 }, { x: 288, y: 356, r: 28 }, { x: 642, y: 452, r: 30 }
      ],
      ambushZones: [
        { id: 'ch3_amb_river', x: 248, y: 348, w: 162, h: 112, label: '河灣長草伏', kind: 'brush' },
        { id: 'ch3_amb_slope', x: 452, y: 232, w: 142, h: 116, label: '密林斥候帶', kind: 'forest' },
        { id: 'ch3_amb_night', x: 626, y: 98,  w: 152, h: 110, label: '夜襲伏兵林', kind: 'forest' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第三章・山陽合圍戰！聽說廉頗四天王之一的輪虎就在東北高地，我一定要親手擊敗他！' },
      { speaker: 'karyoten', text: '從西北渡口南渡先克「山陽前哨鎮」，再到三營火計陣依「西迎逆風、南焚前營、東燒中營、北合圍陣」縱火，就能北渡密林坡迎戰輪虎！' }
    ],
    nodes: [
      {
        id: 'sanyang_outpost',
        type: 'battle',
        order: 1,
        label: '山陽前哨鎮',
        x: 196,
        y: 392,
        requires: [],
        terrain: '城鎮',
        bossKey: 'ch3_genpou',
        bossName: '玄峰斥候長',
        bossTitle: '山陽前哨鎮・玄峰斥候營',
        bossQuote: '「想深入山陽河岸？先衝破我前哨盾牆再說！」',
        bossDesc: '第三章首戰！平定山陽前哨鎮斥候營，奪取暗寶「破甲短矛」（全員永久武力 +3）！',
        hpScale: 1.12,
        strBonus: 4,
        rewardItemId: 'ch3_spear',
        rewardType: 'str_boost',
        rewardAmount: 3,
        rewardDesc: '破甲短矛：全員永久武力 +3！'
      },
      {
        id: 'sanyang_fire',
        type: 'puzzle',
        order: 2,
        label: '三營火計陣',
        x: 468,
        y: 434,
        requires: ['sanyang_outpost'],
        puzzleTitle: '⚡ 山陽・三營火計機關',
        sequence: ['left', 'down', 'right', 'up'],
        rewardItemId: 'ch3_scroll',
        rewardType: 'sp_xp',
        rewardAmount: 85,
        rewardDesc: '火計竹簡：火計威力 +18・SP 上限 +6・軍功 +85 EXP！'
      },
      {
        id: 'sanyang_slope',
        type: 'battle',
        order: 3,
        label: '山陽密林坡',
        x: 562,
        y: 186,
        requires: ['sanyang_fire'],
        terrain: '密林',
        bossKey: 'ch3_kyouen',
        bossName: '姜燕弓帥',
        bossTitle: '山陽密林坡・姜燕伏擊陣',
        bossQuote: '「糧營起火又如何？密林坡早已佈下箭雨天羅地網！」',
        bossDesc: '擊潰密林坡伏兵，開啟秘道暗寶「秘道軍糧袋」（軍糧上限 +2・立即補給 +3），直取輪虎本陣！',
        hpScale: 1.2,
        strBonus: 5,
        rewardItemId: 'ch3_ration_pack',
        rewardType: 'heal_rations',
        rewardAmount: 3,
        rewardDesc: '秘道軍糧袋：軍糧上限 +2・立即補給 +3！'
      },
      {
        id: 'sanyang_boss',
        type: 'battle',
        order: 4,
        label: '輪虎夜襲陣',
        x: 838,
        y: 128,
        requires: ['sanyang_slope'],
        terrain: '山陽高地',
        bossKey: 'ch3_rinko',
        bossName: '猛將輪虎',
        bossTitle: '山陽決戰・四天王輪虎本陣',
        bossQuote: '「哈哈！有意思的秦國小子，就讓我輪虎親手試試你的刀鋒！」',
        bossDesc: '第三章最終戰！擊敗廉頗四天王・猛將輪虎，正式奪下山陽要地！',
        hpScale: 1.32,
        strBonus: 6
      }
    ],
    hiddenItems: [
      { id: 'ch3_spear', name: '破甲短矛', effect: '全員永久武力 +3', hint: 'Ch.3 河灣南林實地金箱', sourceType: 'chest', bonuses: { str: 3 } },
      { id: 'ch3_scroll', name: '火計竹簡', effect: '火計威力 +18・SP 上限 +6', hint: 'Ch.3 三營火計陣破關信物點', sourceType: 'token', bonuses: { fire: 18, sp: 6 } },
      { id: 'ch3_ration_pack', name: '秘道軍糧袋', effect: '軍糧上限 +2・補給 +3', hint: 'Ch.3 山陽密林坡破關信物點', sourceType: 'token', bonuses: { rations: 2 } }
    ],
    mapChests: [
      { id: 'ch3_spear', kind: 'chest', x: 288, y: 356, requiresNode: null, name: '破甲短矛金箱', desc: '全員永久武力 +3', speaker: 'shin', line: '河灣林地找到魏軍遺落的破甲短矛，正好拿來對付輪虎！', instantType: 'str_boost' },
      { id: 'ch3_scroll', kind: 'token', x: 642, y: 452, requiresNode: 'sanyang_fire', name: '火計竹簡信物', desc: '火計威力 +18・SP 上限 +6', speaker: 'karyoten', line: '火營暗號破開後，東南秘林浮現火計竹簡！火攻威力暴增！', instantType: 'sp_full' },
      { id: 'ch3_ration_pack', kind: 'token', x: 642, y: 222, requiresNode: 'sanyang_slope', name: '秘道軍糧袋信物', desc: '軍糧上限 +2・立即補給 +3', speaker: 'bihei', line: '密林坡東側秘道藏著滿滿乾糧！大夥吃飽再戰輪虎！', instantType: 'heal_rations', amount: 3 }
    ],
    puzzleHint: {
      title: '山陽・順風火計口訣',
      riddleHint: '石碑殘文：「先向西迎逆風，再逆時針沿南、東、北繞營一圈縱火」（上北・下南・左西・右東）',
      shortHint: '口訣：「西迎逆風 → 南焚前營 → 東燒中營 → 北合圍陣」（逆時針繞營一圈）',
      kidHint: '💡 小軍師提示：從「西(左)」開始逆時針走一圈：左→下→右→上！'
    }
  },
  {
    id: 'ch4',
    order: 4,
    status: 'playable',
    title: '第四章・函谷關守衛戰',
    shortTitle: 'Ch.4 函谷關',
    mapTitle: '函谷關牆',
    terrain: '關隘',
    bossSummary: '西門堡→三門聯防→火攻台→合縱雙連戰（臨武君→汗明）',
    atlasPos: { x: 0.34, y: 0.56, region: '秦東・天下雄關', lvTag: 'Lv.4', flagshipBossKey: 'ch4_kanmei' },
    mapTheme: {
      hudShort: 'Ch.4 函谷關',
      campLabel: '函谷關內營・安全區',
      zoneCamp: '關內大營',
      zoneRoad: '城牆馬道',
      bgStops: ['#201a28', '#332125', '#46211e'],
      roadOuter: 'rgba(72, 42, 38, 0.88)',
      roadInner: '#6f5446',
      dustColor: '#ffb88c',
      clearTag: '函谷守成'
    },
    mapLayout: {
      style: 'fortress_wall_siege',
      spawn: { x: 116, y: 280, facing: 1 },
      campZone: { x: 28, y: 204, w: 182, h: 152 },
      roadWaypoints: [
        { x: 116, y: 280 }, { x: 256, y: 274 }, { x: 356, y: 134 },
        { x: 382, y: 276 }, { x: 442, y: 412 }, { x: 558, y: 294 },
        { x: 654, y: 178 }, { x: 758, y: 254 }, { x: 832, y: 356 }
      ],
      walls: [
        { x: 266, y: 24, w: 22, h: 214 },
        { x: 266, y: 318, w: 22, h: 218 },
        { x: 544, y: 24, w: 22, h: 228 },
        { x: 544, y: 342, w: 22, h: 194 }
      ],
      mountains: [
        { x: 112, y: 82, r: 44 }, { x: 116, y: 482, r: 44 }, { x: 874, y: 110, r: 46 }
      ],
      ambushZones: [
        { id: 'ch4_amb_west',  x: 312, y: 204, w: 154, h: 132, label: '甕城混戰帶', kind: 'siege' },
        { id: 'ch4_amb_mid',   x: 584, y: 242, w: 156, h: 114, label: '城垛突擊區', kind: 'siege' },
        { id: 'ch4_amb_south', x: 576, y: 382, w: 156, h: 100, label: '楚軍伏兵壕', kind: 'canyon' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第四章・函谷關守衛戰！六國合縱軍壓境而來，飛信隊就在這道鐵壁關牆擋下天下大軍！' },
      { speaker: 'karyoten', text: '從關內大營北守「西門堡」，再到「三門聯防」依口訣「西守外門、北固箭樓、東巡城垛、南閉甕城」布防，備戰合縱總攻雙連戰！' }
    ],
    nodes: [
      {
        id: 'hangu_vanguard',
        type: 'battle',
        order: 1,
        label: '函谷西門堡',
        x: 356,
        y: 134,
        requires: [],
        terrain: '西門城堡',
        bossKey: 'ch4_gohoumei',
        bossName: '吳鳳明先鋒',
        bossTitle: '函谷西門堡・合縱攻城隊',
        bossQuote: '「雲梯衝車全數壓上！今日便要拆了這座函谷關！」',
        bossDesc: '第四章首戰！擊退西門堡攻城先鋒，取得城牆暗寶「鐵壁大盾」（全員武力 +3・兵力上限 +30）！',
        hpScale: 1.24,
        strBonus: 6,
        rewardItemId: 'ch4_shield',
        rewardType: 'heal_str',
        rewardAmount: 3,
        rewardDesc: '鐵壁大盾：全員永久武力 +3・兵力上限 +30！'
      },
      {
        id: 'hangu_gates',
        type: 'puzzle',
        puzzleMode: 'tactical_event',
        order: 2,
        label: '焚毀攻城井闌',
        x: 442,
        y: 412,
        requires: ['hangu_vanguard'],
        terrain: '城牆火線',
        puzzleTitle: '🔥 函谷關・限回合焚毀攻城井闌',
        bossKey: 'ch4_siege_tower',
        bossName: '魏攻城井闌',
        bossTitle: '函谷三門・合縱巨型井闌車',
        bossQuote: '「巨木井闌壓上城頭！五回合內不焚毀此塔，三門便守不住了！」',
        bossDesc: '🔥 函谷戰役事件關：限 5 回合內焚毀【魏攻城井闌】即勝！火攻、破城火油與本能點火對井闌造成 1.8× 焚燒傷害；破關贈下戰開戰士氣 +10・軍氣 +15% 餘威＋暗寶【激勵軍鼓】！',
        eventConfig: {
          id: 'hangu_siege_tower',
          turnLimit: 5,
          winCondition: 'kill_key_target',
          keyTargetId: 'wei_siege_tower',
          flammableMult: 1.8,
          noBossShield: true,
          bonusRewardType: 'scorch_warmup',
          moraleBonus: 10,
          bondBonus: 15
        },
        enemies: [
          { id: 'wei_siege_tower', name: '魏攻城井闌', title: '函谷三門・易燃巨型攻城塔', bossKey: 'ch4_siege_tower', icon: 'boss', str: 74, int: 40, maxHp: 980, hp: 980, morale: 76, linePos: 'front', isKeyTarget: true, isFlammableTarget: true, noBossShield: true },
          { id: 'wei_inf_a', name: '井闌盾衛甲', title: '攻城車前排重盾衛', icon: 'heavy', str: 72, int: 42, maxHp: 580, hp: 580, morale: 66, linePos: 'front' },
          { id: 'wei_inf_b', name: '井闌盾衛乙', title: '攻城車前排長戟衛', icon: 'heavy', str: 70, int: 42, maxHp: 560, hp: 560, morale: 64, linePos: 'front' },
          { id: 'wei_arc_a', name: '塔樓火箭手', title: '井闌頂層狙擊弓隊', icon: 'archer', str: 76, int: 48, maxHp: 440, hp: 440, morale: 62, linePos: 'back' }
        ],
        sequence: ['left', 'up', 'right', 'down'],
        rewardItemId: 'ch4_drum',
        rewardType: 'sp_xp',
        rewardAmount: 95,
        rewardDesc: '激勵軍鼓：SP 上限 +8・全軍士氣 +18・軍功 +95 EXP！'
      },
      {
        id: 'hangu_rampart',
        type: 'battle',
        order: 3,
        label: '城垛火攻台',
        x: 654,
        y: 178,
        requires: ['hangu_gates'],
        terrain: '城牆箭樓',
        bossKey: 'ch4_chuvanguard',
        bossName: '楚軍悍將',
        bossTitle: '城垛火攻台・楚軍先陣精銳',
        bossQuote: '「休想點燃火油！奪下火攻台，大門便開了！」',
        bossDesc: '奪回城垛火攻台並取得暗寶「破城火油筒」（火計威力 +30・軍糧上限 +1），備戰合縱總攻！',
        hpScale: 1.32,
        strBonus: 7,
        rewardItemId: 'ch4_powder',
        rewardType: 'sp_rations',
        rewardAmount: 2,
        rewardDesc: '破城火油筒：火計威力 +30・軍糧上限 +1！'
      },
      {
        id: 'hangu_boss',
        type: 'dual_battle',
        order: 4,
        label: '合縱總攻',
        x: 832,
        y: 356,
        requires: ['hangu_rampart'],
        terrain: '函谷大門',
        bossKey: 'ch4_kanmei',
        bossTitle: '函谷關終戰・合縱總攻（1/2 → 2/2）',
        bossQuote: '「合縱大軍總攻開始！能接下楚軍兩大猛將再談守關吧！」',
        bossDesc: '第四章雙連戰！須連續擊破兩大楚軍主力：① 先鋒臨武君 → ② 楚國第一大將・汗明！勝出即力退合縱軍！',
        waves: [
          { title: '合縱總攻 1/2・楚軍先鋒臨武君', bossName: '臨武君', bossKey: 'ch4_rinbukun', hpScale: 1.30, strBonus: 7 },
          { title: '合縱總攻 2/2・楚國巨將汗明', bossName: '大將汗明', bossKey: 'ch4_kanmei', hpScale: 1.48, strBonus: 9 }
        ]
      }
    ],
    hiddenItems: [
      { id: 'ch4_shield', name: '鐵壁大盾', effect: '全員武力 +3・兵力上限 +30', hint: 'Ch.4 函谷北牆軍械庫實地金箱', sourceType: 'chest', bonuses: { str: 3, hp: 30 } },
      { id: 'ch4_drum', name: '激勵軍鼓', effect: 'SP 上限 +8・軍功 +95', hint: 'Ch.4 三門聯防甕城破關信物點', sourceType: 'token', bonuses: { sp: 8 } },
      { id: 'ch4_powder', name: '破城火油筒', effect: '火計威力 +30・軍糧上限 +1', hint: 'Ch.4 東城垛火油庫破關信物點', sourceType: 'token', bonuses: { fire: 30, rations: 1 } }
    ],
    mapChests: [
      { id: 'ch4_shield', kind: 'chest', x: 140, y: 140, requiresNode: null, name: '鐵壁大盾金箱', desc: '全員武力 +3・兵力上限 +30', speaker: 'en', line: '關牆北側庫房藏著秦國秘藏的鐵壁大盾！守關更穩如泰山！', instantType: 'heal_str' },
      { id: 'ch4_drum', kind: 'token', x: 356, y: 468, requiresNode: 'hangu_gates', name: '激勵軍鼓信物', desc: 'SP 上限 +8・全軍士氣 +14', speaker: 'karyoten', line: '三門聯防啟動後，南甕城鼓台現出激勵軍鼓！全軍士氣大振！', instantType: 'sp_full' },
      { id: 'ch4_powder', kind: 'token', x: 736, y: 120, requiresNode: 'hangu_rampart', name: '破城火油筒信物', desc: '火計威力 +30・軍糧上限 +1', speaker: 'shin', line: '奪回城垛後開啟火油庫信物，對付合縱軍就靠這批猛火油了！', instantType: 'sp_rations', amount: 2 }
    ],
    puzzleHint: {
      title: '函谷關・三門聯防口訣',
      riddleHint: '石碑殘文：「由西外門起巡，順時針經北樓、東垛，最終閉南甕城」（上北・下南・左西・右東）',
      shortHint: '口訣：「西守外門 → 北固箭樓 → 東巡城垛 → 南閉甕城」（順時針巡關一圈）',
      kidHint: '💡 小軍師提示：從「西(左)」開始順時針巡關一圈：左→上→右→下！'
    }
  },
  {
    id: 'ch5',
    order: 5,
    status: 'playable',
    title: '第五章・鄴城糧道戰',
    shortTitle: 'Ch.5 鄴城',
    mapTitle: '鄴城糧道',
    terrain: '密林／糧道',
    bossSummary: '列尾前城→密林繞道→閼與糧道→堯雲決戰',
    atlasPos: { x: 0.61, y: 0.24, region: '趙南・密林糧道', lvTag: 'Lv.5', flagshipBossKey: 'ch5_gyoun' },
    mapTheme: {
      hudShort: 'Ch.5 鄴城',
      campLabel: '列尾前進營地・安全區',
      zoneCamp: '列尾營地',
      zoneRoad: '鄴城糧道',
      bgStops: ['#0f201b', '#172e25', '#233b28'],
      roadOuter: 'rgba(34, 62, 46, 0.85)',
      roadInner: '#635c46',
      dustColor: '#b9eb9a',
      clearTag: '鄴城斷糧'
    },
    mapLayout: {
      style: 'forest_raid_west',
      spawn: { x: 836, y: 454, facing: -1 },
      campZone: { x: 746, y: 382, w: 186, h: 148 },
      roadWaypoints: [
        { x: 836, y: 454 }, { x: 702, y: 446 }, { x: 578, y: 426 },
        { x: 586, y: 274 }, { x: 540, y: 152 }, { x: 396, y: 204 },
        { x: 292, y: 314 }, { x: 198, y: 230 }, { x: 156, y: 126 }
      ],
      rivers: [
        { width: 24, color: '#174857', foam: 'rgba(165, 240, 215, 0.28)', pts: [[384, 0], [420, 186], [398, 376], [426, 560]] }
      ],
      bridges: [{ x: 406, y: 202, w: 42, h: 22, angle: -0.3 }],
      forests: [
        { x: 722, y: 162, r: 44 }, { x: 812, y: 230, r: 40 }, { x: 676, y: 296, r: 34 },
        { x: 468, y: 312, r: 36 }, { x: 156, y: 426, r: 44 }, { x: 266, y: 464, r: 36 }, { x: 304, y: 108, r: 34 }
      ],
      mountains: [{ x: 862, y: 92, r: 42 }],
      ambushZones: [
        { id: 'ch5_amb_east', x: 562, y: 232, w: 150, h: 120, label: '東林劫糧帶', kind: 'forest' },
        { id: 'ch5_amb_mid',  x: 342, y: 166, w: 140, h: 118, label: '渡橋伏擊叢', kind: 'brush' },
        { id: 'ch5_amb_west', x: 146, y: 196, w: 122, h: 114, label: '堯雲巡騎帶', kind: 'canyon' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第五章・鄴城糧道戰！由東南營地西進奇襲，連克列尾與閼與糧道，把趙軍補給線一口氣斬斷！' },
      { speaker: 'karyoten', text: '北側密林巡邏嚴密，繞道暗號是「北潛密林、東誘巡騎、南繞斷崖、西襲糧道」，解開就能奇襲馬呈與悍將堯雲！' }
    ],
    nodes: [
      {
        id: 'ye_liewei',
        type: 'battle',
        order: 1,
        label: '列尾前城',
        x: 578,
        y: 426,
        requires: [],
        terrain: '前哨城',
        bossKey: 'ch5_zhaovanguard',
        bossName: '趙軍先鋒',
        bossTitle: '列尾前城・趙軍急襲先鋒',
        bossQuote: '「想深入趙國腹地？列尾城牆就是秦軍的盡頭！」',
        bossDesc: '突破列尾前城守軍可搜得城樓暗寶「連弩箭匣」（全員永久武力 +3），打通北上密林道！',
        hpScale: 1.34,
        strBonus: 7,
        rewardItemId: 'ch5_quiver',
        rewardType: 'heal_str',
        rewardAmount: 3,
        rewardDesc: '連弩箭匣：全員永久武力 +3！'
      },
      {
        id: 'ye_stealth',
        type: 'puzzle',
        puzzleMode: 'tactical_event',
        order: 2,
        label: '夜襲斷糧',
        x: 540,
        y: 152,
        requires: ['ye_liewei'],
        terrain: '密林夜道',
        puzzleTitle: '🥷 鄴城・夜襲斷糧斬首戰',
        bossKey: 'ch5_supply_raid',
        bossName: '趙輜重隊長',
        bossTitle: '鄴城糧道・夜間護糧輜重隊',
        bossQuote: '「秦軍夜襲！重盾衛頂在前方，護送糧車立刻撤退！」',
        bossDesc: '🥷 鄴城戰役事件關：限 4 回合內斬殺後排【趙輜重隊長】即刻奪糧獲勝！善用楚水穿後、奇策火計與本能點火直取後排；勝後額外奪得軍糧 +2＋暗寶【斷糧兵符】！',
        eventConfig: {
          id: 'ye_supply_raid',
          turnLimit: 4,
          winCondition: 'kill_key_target',
          keyTargetId: 'zhao_supply_capt',
          noBossShield: true,
          bonusRewardType: 'bonus_rations',
          bonusRations: 2
        },
        enemies: [
          { id: 'wei_inf_a', name: '護糧盾衛甲', title: '夜間糧隊前排盾衛', icon: 'heavy', str: 74, int: 42, maxHp: 640, hp: 640, morale: 68, linePos: 'front' },
          { id: 'wei_inf_b', name: '護糧長槍衛', title: '夜間糧隊前排長槍', icon: 'heavy', str: 76, int: 44, maxHp: 610, hp: 610, morale: 66, linePos: 'front' },
          { id: 'zhao_supply_capt', name: '趙輜重隊長', title: '鄴城軍糧押運主官（後排關鍵目標）', bossKey: 'ch5_supply_raid', icon: 'boss', str: 72, int: 68, maxHp: 760, hp: 760, morale: 72, linePos: 'back', isKeyTarget: true, noBossShield: true },
          { id: 'wei_arc_a', name: '密林哨弓', title: '糧道暗哨弓隊', icon: 'archer', str: 78, int: 48, maxHp: 460, hp: 460, morale: 62, linePos: 'back' }
        ],
        sequence: ['up', 'right', 'down', 'left'],
        rewardItemId: 'ch5_tally',
        rewardType: 'sp_xp',
        rewardAmount: 105,
        rewardDesc: '斷糧兵符：SP 上限 +8・軍功 +105 EXP！'
      },
      {
        id: 'ye_supply',
        type: 'battle',
        order: 3,
        label: '閼與糧道',
        x: 292,
        y: 314,
        requires: ['ye_stealth'],
        terrain: '密林官道',
        bossKey: 'ch5_batei',
        bossName: '馬呈重騎長',
        bossTitle: '閼與糧道・趙軍護糧重騎',
        bossQuote: '「竟從密林抄我後路？護糧精騎，列陣衝鋒！」',
        bossDesc: '奪下閼與糧道可取得暗寶「行軍秘藥」（軍糧上限 +2・兵力上限 +25），直指堯雲本陣！',
        hpScale: 1.44,
        strBonus: 8,
        rewardItemId: 'ch5_elixir',
        rewardType: 'heal_rations',
        rewardAmount: 3,
        rewardDesc: '行軍秘藥：軍糧上限 +2・兵力上限 +25！'
      },
      {
        id: 'ye_boss',
        type: 'battle',
        order: 4,
        label: '糧道決戰',
        x: 156,
        y: 126,
        requires: ['ye_supply'],
        terrain: '鄴城外圍',
        bossKey: 'ch5_gyoun',
        bossName: '悍將堯雲',
        bossTitle: '鄴城外圍・趙國老將堯雲本陣',
        bossQuote: '「飛信隊的小子，讓我見識繼承大將軍之槍的器量！」',
        bossDesc: '第五章終戰！迎擊趙軍老練猛將「堯雲」精銳重騎＋連弩營，勝出即完成鄴城斷糧！',
        hpScale: 1.56,
        strBonus: 10
      }
    ],
    hiddenItems: [
      { id: 'ch5_quiver', name: '連弩箭匣', effect: '全員永久武力 +3', hint: 'Ch.5 東林巡道實地金箱', sourceType: 'chest', bonuses: { str: 3 } },
      { id: 'ch5_tally', name: '斷糧兵符', effect: 'SP 上限 +8・軍功 +105', hint: 'Ch.5 密林繞道破關信物點', sourceType: 'token', bonuses: { sp: 8 } },
      { id: 'ch5_elixir', name: '行軍秘藥', effect: '軍糧上限 +2・兵力上限 +25', hint: 'Ch.5 閼與糧道破關信物點', sourceType: 'token', bonuses: { rations: 2, hp: 25 } }
    ],
    mapChests: [
      { id: 'ch5_quiver', kind: 'chest', x: 760, y: 240, requiresNode: null, name: '連弩箭匣金箱', desc: '全員永久武力 +3', speaker: 'shin', line: '東林巡邏小道藏著精製連弩箭匣！飛信隊攻勢更銳利！', instantType: 'str_boost' },
      { id: 'ch5_tally', kind: 'token', x: 468, y: 296, requiresNode: 'ye_stealth', name: '斷糧兵符信物', desc: 'SP 上限 +8・全軍士氣 +12', speaker: 'karyoten', line: '繞開密林巡騎後拾獲斷糧兵符，趙軍糧草調度一覽無遺！', instantType: 'sp_full' },
      { id: 'ch5_elixir', kind: 'token', x: 204, y: 438, requiresNode: 'ye_supply', name: '行軍秘藥信物', desc: '軍糧上限 +2・兵力上限 +25・補給 +3', speaker: 'kyokai', line: '西南密林藥棧收獲行軍秘藥，連番苦戰也能撐住！', instantType: 'heal_rations', amount: 3 }
    ],
    puzzleHint: {
      title: '鄴城・密林繞道口訣',
      riddleHint: '石碑殘文：「先北潛密林，再順時針繞行東、南、西直襲糧道」（上北・下南・左西・右東）',
      shortHint: '口訣：「北潛密林 → 東誘巡騎 → 南繞斷崖 → 西襲糧道」（自北順時針繞圈）',
      kidHint: '💡 小軍師提示：從「北(上)」開始順時針繞一圈：上→右→下→左！'
    }
  },
  {
    id: 'ch6',
    order: 6,
    status: 'playable',
    title: '第六章・朱海平原決戰',
    shortTitle: 'Ch.6 朱海平原',
    mapTitle: '朱海平原',
    terrain: '草原／高坡',
    bossSummary: '兩翼傳令→右翼覺醒→中軍左翼→馬南慈決戰',
    atlasPos: { x: 0.79, y: 0.34, region: '趙東・大平原戰場', lvTag: 'Lv.6', flagshipBossKey: 'ch6_bananji' },
    mapTheme: {
      hudShort: 'Ch.6 朱海',
      campLabel: '朱海右翼營地・安全區',
      zoneCamp: '右翼營地',
      zoneRoad: '朱海草原',
      bgStops: ['#2b1e12', '#422a16', '#59331a'],
      roadOuter: 'rgba(84, 52, 26, 0.85)',
      roadInner: '#8a6845',
      dustColor: '#ffe0a3',
      clearTag: '朱海全破'
    },
    mapLayout: {
      style: 'steppe_wing_envelopment',
      spawn: { x: 480, y: 462, facing: 1 },
      campZone: { x: 386, y: 394, w: 188, h: 140 },
      roadWaypoints: [
        { x: 480, y: 462 }, { x: 642, y: 446 }, { x: 776, y: 396 },
        { x: 816, y: 266 }, { x: 782, y: 148 }, { x: 526, y: 246 },
        { x: 216, y: 224 }, { x: 332, y: 138 }, { x: 482, y: 118 }
      ],
      mountains: [
        { x: 112, y: 448, r: 48 }, { x: 214, y: 468, r: 42 }, { x: 110, y: 108, r: 42 }, { x: 896, y: 486, r: 38 }
      ],
      forests: [
        { x: 312, y: 348, r: 30 }, { x: 654, y: 316, r: 28 }, { x: 636, y: 112, r: 26 }
      ],
      ambushZones: [
        { id: 'ch6_amb_right',  x: 678, y: 214, w: 158, h: 122, label: '右翼伏騎原', kind: 'brush' },
        { id: 'ch6_amb_center', x: 386, y: 206, w: 192, h: 116, label: '朱海中軍混戰', kind: 'siege' },
        { id: 'ch6_amb_left',   x: 256, y: 102, w: 152, h: 104, label: '左翼草伏帶', kind: 'brush' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第六章・朱海平原決戰！沒有退路了，飛信隊從中央本營左右夾擊、全軍覺醒殺穿平原！' },
      { speaker: 'kyokai', text: '先東襲截斷兩翼傳令兵，在東北高地依「東斬傳令、南合右翼、西包中軍、北衝本陣」喚醒覺醒陣，再橫掃西翼直破馬南慈中軍！' }
    ],
    nodes: [
      {
        id: 'shukai_wings',
        type: 'battle',
        order: 1,
        label: '兩翼傳令兵',
        x: 776,
        y: 396,
        requires: [],
        terrain: '草原右翼',
        bossKey: 'ch6_gakuei',
        bossName: '岳嬰突騎',
        bossTitle: '朱海右翼・岳嬰急襲突騎營',
        bossQuote: '「右翼已成死局！秦軍小隊就葬身在這片草原吧！」',
        bossDesc: '斬斷敵軍兩翼傳令可奪取暗寶「覺醒軍旗」（軍糧上限 +1・兵力上限 +25・士氣 +15），開啟飛信覺醒陣！',
        hpScale: 1.44,
        strBonus: 9,
        rewardItemId: 'ch6_banner',
        rewardType: 'morale_rations',
        rewardAmount: 2,
        rewardDesc: '覺醒軍旗：軍糧上限 +1・兵力上限 +25・士氣 +15！'
      },
      {
        id: 'shukai_gate',
        type: 'puzzle',
        puzzleMode: 'tactical_event',
        order: 2,
        label: '斷糧覺醒戰',
        x: 782,
        y: 148,
        requires: ['shukai_wings'],
        terrain: '朱海血原',
        puzzleTitle: '🩸 朱海平原・斷糧背水覺醒戰',
        bossKey: 'ch6_awakening',
        bossName: '趙右翼破陣將',
        bossTitle: '朱海右翼・背水覺醒死鬥',
        bossQuote: '「糧草斷絕三天了？看這群秦國餓狼還能撐幾回合！」',
        bossDesc: '🩸 朱海戰役事件關：全場禁用【軍糧】，限 6 回合內全殲敵軍！背水激發飛信覺醒——每回合全軍普攻累積 +8%、士氣不低於 75；破關得暗寶【蚩尤護符】！',
        eventConfig: {
          id: 'shukai_awakening',
          turnLimit: 6,
          winCondition: 'wipe_all',
          banRations: true,
          awakeningPerRound: 0.08,
          moraleFloor: 75,
          noBossShield: true
        },
        enemies: [
          { id: 'shukai_raider_lead', name: '趙右翼破陣將', title: '朱海右翼・趙軍精銳先鋒', bossKey: 'ch6_awakening', icon: 'boss', str: 84, int: 56, maxHp: 940, hp: 940, morale: 80, linePos: 'front', noBossShield: true },
          { id: 'wei_inf_a', name: '峩龍精銳步甲', title: '趙峩龍右翼重步', icon: 'heavy', str: 74, int: 46, maxHp: 640, hp: 640, morale: 70, linePos: 'front' },
          { id: 'wei_inf_b', name: '峩龍精銳步乙', title: '趙峩龍右翼長戟', icon: 'heavy', str: 72, int: 44, maxHp: 620, hp: 620, morale: 68, linePos: 'front' },
          { id: 'wei_arc_a', name: '朱海追擊弓騎', title: '朱海草原輕弓騎', icon: 'archer', str: 76, int: 50, maxHp: 500, hp: 500, morale: 66, linePos: 'back' }
        ],
        sequence: ['right', 'down', 'left', 'up'],
        rewardItemId: 'ch6_charm',
        rewardType: 'sp_xp',
        rewardAmount: 115,
        rewardDesc: '蚩尤護符：SP 上限 +10・火計威力 +15・軍功 +115 EXP！'
      },
      {
        id: 'shukai_flank',
        type: 'battle',
        order: 3,
        label: '中軍左翼砦',
        x: 216,
        y: 224,
        requires: ['shukai_gate'],
        terrain: '高坡旗陣',
        bossKey: 'ch6_chogaryu',
        bossName: '趙峩龍',
        bossTitle: '高坡旗陣・智將趙峩龍本隊',
        bossQuote: '「居然激發出覺醒之火……但我手中這桿槍豈容你們越過！」',
        bossDesc: '攻克高坡旗陣可獲得暗寶「飛信破陣刃」（全員永久武力 +4），打開直衝中軍的缺口！',
        hpScale: 1.56,
        strBonus: 10,
        rewardItemId: 'ch6_blade',
        rewardType: 'str_boost',
        rewardAmount: 4,
        rewardDesc: '飛信破陣刃：全員永久武力 +4！'
      },
      {
        id: 'shukai_boss',
        type: 'battle',
        order: 4,
        label: '朱海中軍決戰',
        x: 482,
        y: 118,
        requires: ['shukai_flank'],
        terrain: '朱海中軍',
        bossKey: 'ch6_bananji',
        bossName: '猛將馬南慈',
        bossTitle: '朱海中軍・雁門猛將馬南慈',
        bossQuote: '「殺到本陣前了嗎？讓你們嚐嚐北方鬼神的鐵拳！」',
        bossDesc: '第六章終戰！決戰馬南慈與中軍兩翼精銳，擊破即奠定朱海平原大捷！',
        hpScale: 1.70,
        strBonus: 12
      }
    ],
    hiddenItems: [
      { id: 'ch6_banner', name: '覺醒軍旗', effect: '軍糧上限 +1・兵力上限 +25', hint: 'Ch.6 右翼丘林實地金箱', sourceType: 'chest', bonuses: { rations: 1, hp: 25 } },
      { id: 'ch6_charm', name: '蚩尤護符', effect: 'SP 上限 +10・火計威力 +15', hint: 'Ch.6 右翼覺醒陣破關信物點', sourceType: 'token', bonuses: { sp: 10, fire: 15 } },
      { id: 'ch6_blade', name: '飛信破陣刃', effect: '全員永久武力 +4', hint: 'Ch.6 左翼高坡破關信物點', sourceType: 'token', bonuses: { str: 4 } }
    ],
    mapChests: [
      { id: 'ch6_banner', kind: 'chest', x: 654, y: 316, requiresNode: null, name: '覺醒軍旗金箱', desc: '軍糧上限 +1・兵力上限 +25・士氣 +15', speaker: 'shin', line: '高舉覺醒軍旗！飛信隊全員覺醒的時刻到了！', instantType: 'morale_rations', amount: 2 },
      { id: 'ch6_charm', kind: 'token', x: 636, y: 112, requiresNode: 'shukai_gate', name: '蚩尤護符信物', desc: 'SP 上限 +10・火計威力 +15', speaker: 'kyokai', line: '覺醒陣啟動後顯現的蚩尤護符，讓我的巫舞氣息更為澄澈！', instantType: 'sp_full' },
      { id: 'ch6_blade', kind: 'token', x: 312, y: 348, requiresNode: 'shukai_flank', name: '飛信破陣刃信物', desc: '全員永久武力 +4', speaker: 'shin', line: '攻破左翼高坡後拾獲精鑄破陣刃，直取馬南慈中軍！', instantType: 'str_boost' }
    ],
    puzzleHint: {
      title: '朱海・飛信覺醒口訣',
      riddleHint: '石碑殘文：「自東斬令起兵，順時針包抄南翼、西軍，終向北衝破本陣」（上北・下南・左西・右東）',
      shortHint: '口訣：「東斬傳令 → 南合右翼 → 西包中軍 → 北衝本陣」（自東順時針合圍）',
      kidHint: '💡 小軍師提示：從「東(右)」開始順時針合圍一圈：右→下→左→上！'
    }
  },
  {
    id: 'ch7',
    order: 7,
    status: 'playable',
    title: '第七章・咸陽東進戰',
    shortTitle: 'Ch.7 咸陽東進',
    mapTitle: '東進官道',
    terrain: '峽谷／古棧道',
    bossSummary: '斜谷險關→武神夜襲戰→葫蘆峽→武神雙連戰',
    atlasPos: { x: 0.25, y: 0.37, region: '秦東・險峻峽谷', lvTag: 'Lv.7', flagshipBossKey: 'ch7_houken' },
    mapTheme: {
      hudShort: 'Ch.7 東進',
      campLabel: '東進關隘營地・安全區',
      zoneCamp: '東進營地',
      zoneRoad: '險峻峽谷',
      bgStops: ['#1a1326', '#2e1a2e', '#471b27'],
      roadOuter: 'rgba(72, 34, 52, 0.86)',
      roadInner: '#6b5358',
      dustColor: '#ffb5c2',
      clearTag: '破武神全通'
    },
    mapLayout: {
      style: 'canyon_hairpin',
      spawn: { x: 834, y: 110, facing: -1 },
      campZone: { x: 744, y: 36, w: 186, h: 146 },
      roadWaypoints: [
        { x: 834, y: 110 }, { x: 696, y: 128 }, { x: 574, y: 154 },
        { x: 626, y: 294 }, { x: 596, y: 422 }, { x: 446, y: 448 },
        { x: 312, y: 378 }, { x: 230, y: 266 }, { x: 176, y: 148 }
      ],
      gorges: [
        { x: 364, y: 24, w: 128, h: 256 },
        { x: 742, y: 278, w: 186, h: 244 }
      ],
      rivers: [
        { width: 26, color: '#24234e', foam: 'rgba(205, 160, 255, 0.32)', pts: [[470, 0], [452, 240], [446, 448], [412, 560]] }
      ],
      bridges: [{ x: 446, y: 448, w: 46, h: 24, angle: 0.12 }],
      mountains: [
        { x: 76, y: 448, r: 48 }, { x: 164, y: 486, r: 42 }, { x: 82, y: 290, r: 36 }
      ],
      ambushZones: [
        { id: 'ch7_amb_east',   x: 530, y: 222, w: 144, h: 132, label: '棧道斷崖伏', kind: 'canyon' },
        { id: 'ch7_amb_bridge', x: 372, y: 368, w: 156, h: 104, label: '峽底伏兵叢', kind: 'brush' },
        { id: 'ch7_amb_gorge',  x: 176, y: 216, w: 138, h: 112, label: '武神巡獵帶', kind: 'canyon' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '第七章・咸陽東進戰！從東北關營沿著絕壁棧道殺下葫蘆峽，斬落武神龐煖直取洛陽！' },
      { speaker: 'karyoten', text: '南岸夜營遭遇【武神夜襲戰】！開場自帶本能火種，限 5 回合內以本能點火擊碎 3 層武神霸體並擊退龐煖夜襲分身！' }
    ],
    nodes: [
      {
        id: 'east_pass',
        type: 'battle',
        order: 1,
        label: '斜谷險關',
        x: 574,
        y: 154,
        requires: [],
        terrain: '峽谷棧道',
        bossKey: 'ch7_futei',
        bossName: '傅抵快騎',
        bossTitle: '斜谷險關・趙軍疾風快騎',
        bossQuote: '「想過斜谷棧道？先跟上我的劍速再說吧！」',
        bossDesc: '攻破斜谷險關可於驛站古井尋得暗寶「回氣玉佩」（SP 上限 +10・兵力上限 +30），推進至武神夜襲戰！',
        hpScale: 1.54,
        strBonus: 10,
        rewardItemId: 'ch7_jade',
        rewardType: 'heal_sp',
        rewardDesc: '回氣玉佩：SP 上限 +10・兵力上限 +30！'
      },
      {
        id: 'east_stele',
        type: 'puzzle',
        puzzleMode: 'tactical_event',
        order: 2,
        label: '武神夜襲戰',
        x: 596,
        y: 422,
        requires: ['east_pass'],
        terrain: '夜營峽谷',
        puzzleTitle: '⚡ 咸陽東進・武神夜襲破霸體戰',
        bossKey: 'ch7_houken_raid',
        bossName: '龐煖夜襲分身',
        bossTitle: '夜營強襲・武神霸體（3層護盾）',
        bossQuote: '「區區雜兵也敢阻我求道？在五合之內接下武神夜襲吧！」',
        bossDesc: '⚡ 咸陽東進戰役事件關：限 5 回合內擊退前排【龐煖夜襲分身】即勝！開場自帶【斬將破綻】火種，本能點火對夜襲分身造成 1.5× 破霸體傷且額外破盾 +2；勝出享下戰【破武餘威】（士氣 +12・軍氣 +20%・SP 全滿）＋暗寶【破陣兵法卷】！',
        eventConfig: {
          id: 'houken_night_raid',
          turnLimit: 5,
          winCondition: 'kill_key_target',
          keyTargetId: 'houken_raider',
          bossShieldLayers: 3,
          startWithSpark: 'strike',
          sparkDmgMult: 1.5,
          sparkBreakBonus: 2,
          bonusRewardType: 'houken_ward',
          moraleBonus: 12,
          bondBonus: 20,
          spFull: true
        },
        enemies: [
          { id: 'houken_raider', name: '龐煖夜襲分身', title: '武神夜襲・3層霸體護盾', bossKey: 'ch7_houken_raid', icon: 'boss', str: 96, int: 62, maxHp: 1180, hp: 1180, morale: 86, linePos: 'front', isBossUnit: true, isKeyTarget: true, isHoukenRaidTarget: true },
          { id: 'houken_guard_a', name: '夜襲求道親衛甲', title: '武神側翼重戟衛', icon: 'heavy', str: 84, int: 50, maxHp: 640, hp: 640, morale: 74, linePos: 'front', noBossShield: true },
          { id: 'houken_guard_b', name: '夜襲求道親衛乙', title: '武神側翼斷刃衛', icon: 'heavy', str: 82, int: 48, maxHp: 620, hp: 620, morale: 72, linePos: 'front', noBossShield: true },
          { id: 'houken_bow', name: '暗夜狙影弓', title: '夜營高崖暗箭手', icon: 'archer', str: 85, int: 56, maxHp: 500, hp: 500, morale: 70, linePos: 'back', noBossShield: true }
        ],
        sequence: ['down', 'up', 'left', 'right'],
        rewardItemId: 'ch7_tome',
        rewardType: 'sp_xp',
        rewardAmount: 125,
        rewardDesc: '破陣兵法卷：火計威力 +22・SP 上限 +8・軍功 +125 EXP！'
      },
      {
        id: 'east_gorge',
        type: 'battle',
        order: 3,
        label: '葫蘆峽伏陣',
        x: 312,
        y: 378,
        requires: ['east_stele'],
        terrain: '葫蘆峽谷',
        bossKey: 'ch7_kisui',
        bossName: '離眼紀慧',
        bossTitle: '葫蘆峽伏陣・離眼城主紀慧',
        bossQuote: '「竟能擊退武神夜襲？那就以離眼軍的信念攔下你們！」',
        bossDesc: '突破葫蘆峽伏陣可獲得暗寶「神鐵長劍」（全員永久武力 +4），直面武神試煉關雙連戰！',
        hpScale: 1.66,
        strBonus: 11,
        rewardItemId: 'ch7_sword',
        rewardType: 'str_boost',
        rewardAmount: 4,
        rewardDesc: '神鐵長劍：全員永久武力 +4！'
      },
      {
        id: 'east_duel',
        type: 'dual_battle',
        order: 4,
        label: '武神試煉關',
        x: 176,
        y: 148,
        requires: ['east_gorge'],
        terrain: '峽谷決戰台',
        bossKey: 'ch7_houken',
        bossTitle: '東進終戰・武神試煉關（1/2 → 2/2）',
        bossQuote: '「我乃武神龐煖！凡擋於求道之路者，皆化齏粉！」',
        bossDesc: '第七章雙連戰！須連續擊破：① 金毛本陣副帥 → ② 三大天・武神龐煖！勝出即徹底打通前往終章洛陽之路！',
        waves: [
          { title: '武神試煉 1/2・金毛精銳本陣', bossName: '金毛副帥', bossKey: 'ch7_kinmou', hpScale: 1.62, strBonus: 11 },
          { title: '武神試煉 2/2・三大天武神龐煖', bossName: '武神龐煖', bossKey: 'ch7_houken', hpScale: 1.84, strBonus: 13 }
        ]
      }
    ],
    hiddenItems: [
      { id: 'ch7_jade', name: '回氣玉佩', effect: 'SP 上限 +10・兵力上限 +30', hint: 'Ch.7 東進古井實地金箱', sourceType: 'chest', bonuses: { sp: 10, hp: 30 } },
      { id: 'ch7_tome', name: '破陣兵法卷', effect: '火計威力 +22・SP 上限 +8', hint: 'Ch.7 武神夜襲戰破關信物點', sourceType: 'token', bonuses: { fire: 22, sp: 8 } },
      { id: 'ch7_sword', name: '神鐵長劍', effect: '全員永久武力 +4', hint: 'Ch.7 葫蘆峽秘洞破關信物點', sourceType: 'token', bonuses: { str: 4 } }
    ],
    mapChests: [
      { id: 'ch7_jade', kind: 'chest', x: 696, y: 212, requiresNode: null, name: '回氣玉佩金箱', desc: 'SP 上限 +10・兵力上限 +30', speaker: 'karyoten', line: '東進古井旁藏著回氣玉佩，長途峽谷作戰不怕策略耗盡！', instantType: 'heal_sp' },
      { id: 'ch7_tome', kind: 'token', x: 500, y: 472, requiresNode: 'east_stele', name: '破陣兵法卷信物', desc: '火計威力 +22・SP 上限 +8', speaker: 'karyoten', line: '擊退武神夜襲後南岸石龕現出古兵法卷，破陣火計威力大漲！', instantType: 'sp_full' },
      { id: 'ch7_sword', kind: 'token', x: 162, y: 314, requiresNode: 'east_gorge', name: '神鐵長劍信物', desc: '全員永久武力 +4', speaker: 'shin', line: '突破葫蘆峽後於西壁尋得神鐵長劍，就拿這把劍斬落武神！', instantType: 'str_boost' }
    ],
    puzzleHint: {
      title: '東進・武神夜襲戰要訣',
      riddleHint: '石碑殘文：「先縱斷南北（南入絕谷再北攀古棧），後橫掃東西（西破伏陣終東迎武神）」（上北・下南・左西・右東）',
      shortHint: '戰術要訣：開場自帶「斬將破綻」火種，限 5 回合內手操前排點火破 3 層霸體並斬退龐煖夜襲分身！',
      kidHint: '💡 軍師線索：本戰開場立刻浮現「斬將破綻」火種——用信或羌瘣手操進攻點火，一擊破盾 +2 並享 1.5× 破霸傷！'
    }
  },
  {
    id: 'ch8',
    order: 8,
    status: 'playable',
    title: '第八章・決戰洛陽（終章）',
    shortTitle: 'Ch.8 決戰洛陽',
    mapTitle: '關中洛陽',
    terrain: '城關／古道',
    bossSummary: '渭水關→李牧八卦陣→長安→洛陽雙戰（雙戟副帥→李牧幻影）',
    atlasPos: { x: 0.54, y: 0.69, region: '中原・洛陽皇城', lvTag: 'Lv.8', flagshipBossKey: 'ch8_riboku' },
    mapTheme: {
      hudShort: 'Ch.8 洛陽',
      campLabel: '關中前進營地・安全區',
      zoneCamp: '關中營地',
      zoneRoad: '關中官道',
      bgStops: ['#1c1b2e', '#2a2234', '#3b2128'],
      roadOuter: 'rgba(66, 46, 52, 0.85)',
      roadInner: '#6c5648',
      dustColor: '#ffcf8f',
      clearTag: '洛陽全破'
    },
    mapLayout: {
      style: 'imperial_luoyang',
      spawn: { x: 118, y: 458, facing: 1 },
      campZone: { x: 26, y: 386, w: 188, h: 146 },
      roadWaypoints: [
        { x: 118, y: 458 }, { x: 204, y: 356 }, { x: 274, y: 244 },
        { x: 386, y: 326 }, { x: 472, y: 428 }, { x: 562, y: 312 },
        { x: 620, y: 176 }, { x: 752, y: 224 }, { x: 826, y: 336 }
      ],
      rivers: [
        { width: 34, color: '#1b4768', foam: 'rgba(255, 224, 150, 0.34)', pts: [[352, 0], [344, 178], [362, 336], [346, 560]] }
      ],
      bridges: [{ x: 356, y: 304, w: 48, h: 26, angle: 0.52 }],
      walls: [
        { x: 736, y: 204, w: 18, h: 260 },
        { x: 736, y: 204, w: 182, h: 18 },
        { x: 736, y: 446, w: 182, h: 18 }
      ],
      mountains: [
        { x: 120, y: 122, r: 48 }, { x: 226, y: 88, r: 40 }, { x: 506, y: 98, r: 42 }
      ],
      forests: [
        { x: 248, y: 476, r: 32 }, { x: 610, y: 468, r: 34 }
      ],
      ambushZones: [
        { id: 'ch8_amb_wei',   x: 152, y: 268, w: 114, h: 104, label: '渭南伏兵澤', kind: 'brush' },
        { id: 'ch8_amb_plain', x: 356, y: 244, w: 160, h: 118, label: '五丈原迷霧帶', kind: 'forest' },
        { id: 'ch8_amb_gate',  x: 556, y: 246, w: 148, h: 126, label: '洛陽外郭伏陣', kind: 'siege' }
      ]
    },
    introDialogue: [
      { speaker: 'shin', text: '終於來到最終章・決戰洛陽！渡過渭水關、破李牧八卦陣、攻下長安，直搗洛陽皇城！' },
      { speaker: 'karyoten', text: '南側五丈原布有【李牧八卦陣】！開場贈 SP+20 與奇策火種，限 5 回合內以火攻／水計轟破後排陣眼即可瓦解八卦大陣！' }
    ],
    nodes: [
      {
        id: 'weishui_pass',
        type: 'battle',
        order: 1,
        label: '渭水關',
        x: 274,
        y: 244,
        requires: [],
        terrain: '關隘',
        bossKey: 'ch8_weiwuzu',
        bossName: '魏武卒統帥',
        bossTitle: '渭水關守將・魏武卒統帥',
        bossQuote: '「想踏入關中？先問過我渭水關鐵壁大軍！」',
        bossDesc: '第八章首戰！擊破渭水關守軍可開啟暗格取得「金仙軍糧丸」（軍糧上限 +2・兵力上限 +40）並推進至李牧八卦陣！',
        hpScale: 1.66,
        strBonus: 11,
        rewardItemId: 'ch8_jinxian',
        rewardType: 'heal_sp',
        rewardDesc: '金仙軍糧丸：軍糧上限 +2・兵力上限 +40！'
      },
      {
        id: 'wuzhang_puzzle',
        type: 'puzzle',
        puzzleMode: 'tactical_event',
        order: 2,
        label: '李牧八卦陣',
        x: 472,
        y: 428,
        requires: ['weishui_pass'],
        terrain: '五丈原雷陣',
        puzzleTitle: '🌀 五丈原・斬破李牧八卦陣眼',
        bossKey: 'ch8_bagua_array',
        bossName: '八卦陣眼策師',
        bossTitle: '五丈原・八卦迷陣中樞策師',
        bossQuote: '「八卦偏斜之陣已成！五合內若尋不著陣眼，便永遠困死於此吧！」',
        bossDesc: '🌀 決戰洛陽戰役事件關：限 5 回合內擊破後排【八卦陣眼策師】即刻瓦解八卦大陣！開場贈 SP+20 與【奇策焚陣】火種，火攻／水計對陣眼造成 1.65× 破陣傷害；勝出享下戰【破陣先機】（士氣 +15・軍氣 +25%・SP 全滿）＋暗寶【破雷寶玉】！',
        eventConfig: {
          id: 'riboku_bagua_array',
          turnLimit: 5,
          winCondition: 'kill_key_target',
          keyTargetId: 'bagua_tactician',
          enemyFormationId: 'bagua',
          startSpBonus: 20,
          startWithSpark: 'tactic',
          tacticMult: 1.65,
          noBossShield: true,
          bonusRewardType: 'bagua_break',
          moraleBonus: 15,
          bondBonus: 25,
          spFull: true
        },
        enemies: [
          { id: 'bagua_guard_a', name: '八卦乾門盾衛', title: '八卦前排反震重盾', icon: 'heavy', str: 86, int: 56, maxHp: 740, hp: 740, morale: 78, linePos: 'front', noBossShield: true },
          { id: 'bagua_guard_b', name: '八卦坤門槍衛', title: '八卦前排聯防長槍', icon: 'heavy', str: 84, int: 54, maxHp: 720, hp: 720, morale: 76, linePos: 'front', noBossShield: true },
          { id: 'bagua_archer', name: '震門雷弩手', title: '八卦後排壓制強弩', icon: 'archer', str: 88, int: 62, maxHp: 560, hp: 560, morale: 74, linePos: 'back', noBossShield: true },
          { id: 'bagua_tactician', name: '八卦陣眼策師', title: '李牧秘陣・後排陣眼中樞', bossKey: 'ch8_bagua_array', icon: 'boss', str: 82, int: 92, maxHp: 980, hp: 980, morale: 86, linePos: 'back', isKeyTarget: true, isBaguaCoreTarget: true, noBossShield: true }
        ],
        sequence: ['up', 'up', 'down', 'right'],
        rewardItemId: 'ch8_thunder',
        rewardType: 'sp_xp',
        rewardAmount: 140,
        rewardDesc: '破雷寶玉：火計威力 +28・SP 上限 +10・軍功 +140 EXP！'
      },
      {
        id: 'changan_gate',
        type: 'battle',
        order: 3,
        label: '長安城門',
        x: 620,
        y: 176,
        requires: ['wuzhang_puzzle'],
        terrain: '城牆',
        bossKey: 'ch8_xuanjia',
        bossName: '玄甲統領',
        bossTitle: '長安守將・關中玄甲統領',
        bossQuote: '「李牧大人的八卦陣竟被正面擊破？那就用長安堅城埋葬飛信隊！」',
        bossDesc: '攻克長安城門後，將獲得城垛暗寶「伏龍玄盾」（全員永久武力 +6・兵力上限 +45）並直指最終洛陽雙戰！',
        hpScale: 1.78,
        strBonus: 13,
        rewardItemId: 'ch8_fulong',
        rewardType: 'str_boost',
        rewardAmount: 6,
        rewardDesc: '伏龍玄盾：全員永久武力 +6・兵力上限 +45！'
      },
      {
        id: 'luoyang_dual',
        type: 'dual_battle',
        order: 4,
        label: '洛陽雙戰',
        x: 826,
        y: 336,
        requires: ['changan_gate'],
        terrain: '洛陽皇城',
        bossKey: 'ch8_riboku',
        bossTitle: '終局連戰・洛陽雙戰（1/2 → 2/2）',
        bossQuote: '「能殺到洛陽城下，飛信隊果然名不虛傳！準備迎接雙重決戰吧！」',
        bossDesc: '本作最終極決戰！須連續擊破兩支主力大軍：① 聯軍前陣雙戟副帥 → ② 天下總帥・大將軍李牧（幻影）。戰勝即迎來「天下一統」結局！',
        waves: [
          { title: '洛陽雙戰 1/2・前陣雙戟副帥', bossName: '雙戟副帥', bossKey: 'ch8_halberd', hpScale: 1.74, strBonus: 13 },
          { title: '洛陽雙戰 2/2・天下總帥李牧', bossName: '大將軍李牧', bossKey: 'ch8_riboku', hpScale: 2.02, strBonus: 15 }
        ]
      }
    ],
    hiddenItems: [
      { id: 'ch8_jinxian', name: '金仙軍糧丸', effect: '軍糧上限 +2・兵力上限 +40', hint: 'Ch.8 渭南林營實地金箱', sourceType: 'chest', bonuses: { rations: 2, hp: 40 } },
      { id: 'ch8_thunder', name: '破雷寶玉', effect: '火計威力 +28・SP 上限 +10', hint: 'Ch.8 李牧八卦陣破關信物點', sourceType: 'token', bonuses: { fire: 28, sp: 10 } },
      { id: 'ch8_fulong', name: '伏龍玄盾', effect: '全員武力 +6・兵力上限 +45', hint: 'Ch.8 長安北郭秘庫破關信物點', sourceType: 'token', bonuses: { str: 6, hp: 45 } }
    ],
    mapChests: [
      { id: 'ch8_jinxian', kind: 'chest', x: 248, y: 476, requiresNode: null, name: '金仙軍糧丸金箱', desc: '軍糧上限 +2・兵力上限 +40', speaker: 'en', line: '渭南古林暗營藏著傳說中的金仙軍糧丸！洛陽決戰底氣十足！', instantType: 'heal_sp' },
      { id: 'ch8_thunder', kind: 'token', x: 610, y: 468, requiresNode: 'wuzhang_puzzle', name: '破雷寶玉信物', desc: '火計威力 +28・SP 上限 +10', speaker: 'karyoten', line: '八卦陣眼瓦解後，東南古壇現出破雷寶玉！策計威力達巔峰！', instantType: 'sp_full' },
      { id: 'ch8_fulong', kind: 'token', x: 676, y: 108, requiresNode: 'changan_gate', name: '伏龍玄盾信物', desc: '全員武力 +6・兵力上限 +45', speaker: 'shin', line: '長安城破後打開北郭秘庫，伏龍玄盾到手——直搗洛陽吧！', instantType: 'str_boost' }
    ],
    puzzleHint: {
      title: '五丈原・李牧八卦陣破陣要訣',
      clueHint: '突破前哨【渭水關】後踏入五丈原即可挑戰【李牧八卦陣】，5 回合內以策計擊破後排陣眼！',
      riddleHint: '古碑銘文：「兩度望北斗，一退避雷鳴，終朝旭日升」（以「上北・下南・左西・右東」推敲）',
      shortHint: '破陣要訣：敵軍布有八卦陣（偏斜普攻），開場自帶 SP+20 與奇策火種，以火攻／水計轟炸後排陣眼享 1.65× 破陣傷！',
      kidHint: '💡 軍師線索：開場已自動鎖定後排【八卦陣眼策師】並亮起【奇策焚陣】火種——立刻施放火攻或水計，直接引爆 1.65× 破陣＋全體波及！'
    }
  }
];

// 各章守將／雙連戰 BOSS 專屬視覺識別表（專屬色框、兵種徽章、稱號角標＋體素調色覆寫）
const BOSS_VISUAL_SIGNATURES = {
  bakukoshin: {
    key: 'bakukoshin', frameColor: '#ff5c5c', slotBg: 'radial-gradient(circle at 50% 60%, #4a1520 0%, #0b060a 84%)',
    classIcon: '⚔', unitClass: '重戟猛將', cornerTag: '魏守將', basePreset: 'bakukoshin'
  },
  bakukoshin_elite: {
    key: 'bakukoshin_elite', frameColor: '#ff9d3b', slotBg: 'radial-gradient(circle at 50% 60%, #562510 0%, #0b060a 84%)',
    classIcon: '🔥', unitClass: '精銳旗本', cornerTag: '二番戰', basePreset: 'bakukoshin',
    cloak: ['#c4451a', '#7c240c', '#3d0f05'], armor: ['#913012', '#571908', '#2b0b04'], trim: ['#fff4a8', '#ffb326', '#9e5c0a']
  },
  // Ch.2 馬陽迎擊戰（趙軍翠金系）
  ch2_fengji: {
    key: 'ch2_fengji', frameColor: '#58d68d', slotBg: 'radial-gradient(circle at 50% 60%, #163d2b 0%, #07100c 84%)',
    classIcon: '🐎', unitClass: '輕騎先鋒', cornerTag: '趙前鋒', basePreset: 'wei_inf_a',
    cloak: ['#2c8a57', '#1a5a38', '#0d2e1c'], armor: ['#35684d', '#1f4230', '#0f2319'], trim: ['#d4ff9c', '#7de39c', '#368553']
  },
  ch2_mangoku: {
    key: 'ch2_mangoku', frameColor: '#c06cff', slotBg: 'radial-gradient(circle at 50% 60%, #34194a 0%, #090610 84%)',
    classIcon: '🐎', unitClass: '復仇重騎', cornerTag: '趙重騎', basePreset: 'bakukoshin',
    cloak: ['#682b9c', '#3f1566', '#1f0836'], armor: ['#4d226e', '#2c1242', '#170824'], trim: ['#ebd0ff', '#ba72ff', '#6a2ea6']
  },
  ch2_zhaozhuang: {
    key: 'ch2_zhaozhuang', frameColor: '#3ee39c', slotBg: 'radial-gradient(circle at 50% 60%, #154534 0%, #07120e 84%)',
    classIcon: '👑', unitClass: '趙軍本陣', cornerTag: '趙總將', basePreset: 'bakukoshin',
    cloak: ['#1f8f63', '#125c3e', '#08301f'], armor: ['#24664e', '#143d2e', '#091f17'], trim: ['#fff2a8', '#f0c43d', '#997414']
  },
  // Ch.3 山陽合圍戰（廉頗軍藍銀／血紅系）
  ch3_genpou: {
    key: 'ch3_genpou', frameColor: '#66c2ff', slotBg: 'radial-gradient(circle at 50% 60%, #15354f 0%, #070d14 84%)',
    classIcon: '📜', unitClass: '智謀老將', cornerTag: '玄峰營', basePreset: 'riboku_strat',
    cloak: ['#2a6fa8', '#19456b', '#0b2236'], armor: ['#385f85', '#213a54', '#101d2b'], trim: ['#c8f0ff', '#6cc8ff', '#2c78ad']
  },
  ch3_kyouen: {
    key: 'ch3_kyouen', frameColor: '#ffbe4d', slotBg: 'radial-gradient(circle at 50% 60%, #473212 0%, #0d0a06 84%)',
    classIcon: '🏹', unitClass: '神弓伏擊', cornerTag: '中華十弓', basePreset: 'wei_arc_a',
    cloak: ['#a86d1c', '#69400e', '#362006'], armor: ['#7a541f', '#4a3210', '#261807'], trim: ['#fff0a6', '#ffbe4d', '#9e6814']
  },
  ch3_rinko: {
    key: 'ch3_rinko', frameColor: '#ff4d6d', slotBg: 'radial-gradient(circle at 50% 60%, #4d1222 0%, #0d0508 84%)',
    classIcon: '⚔', unitClass: '雙刃猛將', cornerTag: '四天王', basePreset: 'rinko_dual',
    cloak: ['#c41d3c', '#7a0e24', '#3d0511'], armor: ['#422230', '#26121b', '#12080c'], trim: ['#ffd2dc', '#ff5978', '#a31736']
  },
  // Ch.4 函谷關守衛戰（合縱魏青／楚焰金系）
  ch4_gohoumei: {
    key: 'ch4_gohoumei', frameColor: '#4de3ff', slotBg: 'radial-gradient(circle at 50% 60%, #123c47 0%, #060f14 84%)',
    classIcon: '📜', unitClass: '攻城軍師', cornerTag: '魏火龍', basePreset: 'riboku_strat',
    cloak: ['#1f8ba6', '#125769', '#082c36'], armor: ['#285c75', '#17384a', '#0a1c26'], trim: ['#c2f8ff', '#4de3ff', '#1e8aa3']
  },
  ch4_chuvanguard: {
    key: 'ch4_chuvanguard', frameColor: '#ff7b3b', slotBg: 'radial-gradient(circle at 50% 60%, #4d2210 0%, #0d0705 84%)',
    classIcon: '🔥', unitClass: '火攻精銳', cornerTag: '楚先陣', basePreset: 'wei_inf_b',
    cloak: ['#c74a1a', '#7c2b0c', '#3d1305'], armor: ['#8a3818', '#521f0c', '#290e05'], trim: ['#ffe0a8', '#ff8c42', '#a84714']
  },
  ch4_rinbukun: {
    key: 'ch4_rinbukun', frameColor: '#ff6640', slotBg: 'radial-gradient(circle at 50% 60%, #541d10 0%, #0e0605 84%)',
    classIcon: '🪓', unitClass: '巨錘悍將', cornerTag: '終戰1/2', basePreset: 'kanmei_mace',
    cloak: ['#cf3b1c', '#82200d', '#420e05'], armor: ['#7a2b1c', '#4a180f', '#240b07'], trim: ['#ffe4a6', '#ff8238', '#a33d0c']
  },
  ch4_kanmei: {
    key: 'ch4_kanmei', frameColor: '#ffd24d', slotBg: 'radial-gradient(circle at 50% 60%, #573a10 0%, #0e0904 84%)',
    classIcon: '👑', unitClass: '楚國巨將', cornerTag: '終戰2/2', basePreset: 'kanmei_mace',
    cloak: ['#c97b12', '#824b08', '#422403'], armor: ['#99611a', '#5e380d', '#301c05'], trim: ['#fff6bd', '#ffd24d', '#b87d14']
  },
  // Ch.5 鄴城糧道戰（蒼翠重甲／銅槍系）
  ch5_zhaovanguard: {
    key: 'ch5_zhaovanguard', frameColor: '#7be882', slotBg: 'radial-gradient(circle at 50% 60%, #1b4222 0%, #071008 84%)',
    classIcon: '🛡', unitClass: '城防前衛', cornerTag: '列尾守將', basePreset: 'wei_inf_a',
    cloak: ['#3c8f43', '#235928', '#102e13'], armor: ['#3d6642', '#233d27', '#101f12'], trim: ['#d6ffd9', '#7be882', '#358c3b']
  },
  ch5_batei: {
    key: 'ch5_batei', frameColor: '#ff8a54', slotBg: 'radial-gradient(circle at 50% 60%, #4d2816 0%, #0d0806 84%)',
    classIcon: '🐎', unitClass: '護糧重騎', cornerTag: '重騎長', basePreset: 'wei_inf_b',
    cloak: ['#b85426', '#703013', '#381608'], armor: ['#784024', '#4a2514', '#241109'], trim: ['#ffe2c2', '#ff965e', '#9c4c22']
  },
  ch5_gyoun: {
    key: 'ch5_gyoun', frameColor: '#4be8c8', slotBg: 'radial-gradient(circle at 50% 60%, #12453c 0%, #061210 84%)',
    classIcon: '🔱', unitClass: '剛槍老將', cornerTag: '趙老將', basePreset: 'bakukoshin',
    cloak: ['#1b8c76', '#0f5749', '#072b24'], armor: ['#26635c', '#153b36', '#091f1c'], trim: ['#ccfff4', '#5cf2d6', '#1f8a78']
  },
  // Ch.6 朱海平原決戰（烈日金銅／玄鐵鬼神系）
  ch6_gakuei: {
    key: 'ch6_gakuei', frameColor: '#ffaa44', slotBg: 'radial-gradient(circle at 50% 60%, #4c2f10 0%, #0e0905 84%)',
    classIcon: '🐎', unitClass: '右翼突騎', cornerTag: '突騎營', basePreset: 'wei_inf_a',
    cloak: ['#b86b1a', '#703e0d', '#381e06'], armor: ['#804f1e', '#4d2e10', '#261607'], trim: ['#ffebc2', '#ffaa44', '#9e5d14']
  },
  ch6_chogaryu: {
    key: 'ch6_chogaryu', frameColor: '#7da8ff', slotBg: 'radial-gradient(circle at 50% 60%, #1b2f57 0%, #070b14 84%)',
    classIcon: '📜', unitClass: '智勇旗將', cornerTag: '智將本隊', basePreset: 'riboku_strat',
    cloak: ['#335cb3', '#1d3770', '#0d1b38'], armor: ['#3a5182', '#223152', '#101829'], trim: ['#d6e6ff', '#82adff', '#3860b3']
  },
  ch6_bananji: {
    key: 'ch6_bananji', frameColor: '#ff5233', slotBg: 'radial-gradient(circle at 50% 60%, #521810 0%, #0d0504 84%)',
    classIcon: '🪓', unitClass: '鐵壁鬼神', cornerTag: '北方鬼神', basePreset: 'kanmei_mace',
    cloak: ['#a82816', '#69150b', '#360904'], armor: ['#543832', '#33201c', '#1a100e'], trim: ['#ffcfb8', '#ff6442', '#9e2a14']
  },
  // Ch.7 咸陽東進戰（疾風青／紫電武神系）
  ch7_futei: {
    key: 'ch7_futei', frameColor: '#54f0d8', slotBg: 'radial-gradient(circle at 50% 60%, #12423d 0%, #061010 84%)',
    classIcon: '⚔', unitClass: '疾風劍騎', cornerTag: '快騎隊', basePreset: 'rinko_dual',
    cloak: ['#229988', '#135e54', '#08302b'], armor: ['#2d6b66', '#1a423f', '#0c2120'], trim: ['#c8fff7', '#54f0d8', '#1d8a7a']
  },
  ch7_kisui: {
    key: 'ch7_kisui', frameColor: '#ff70a6', slotBg: 'radial-gradient(circle at 50% 60%, #4d1a30 0%, #0e060a 84%)',
    classIcon: '⚔', unitClass: '離眼領主', cornerTag: '離眼城主', basePreset: 'rinko_dual',
    cloak: ['#b53368', '#701b3e', '#380c1f'], armor: ['#692b49', '#3d172a', '#1f0b15'], trim: ['#ffd6e7', '#ff7bb0', '#9c2858']
  },
  ch7_kinmou: {
    key: 'ch7_kinmou', frameColor: '#98a8ff', slotBg: 'radial-gradient(circle at 50% 60%, #232a54 0%, #080a14 84%)',
    classIcon: '🏹', unitClass: '本陣副帥', cornerTag: '終戰1/2', basePreset: 'wei_arc_b',
    cloak: ['#4655a8', '#2a346b', '#141936'], armor: ['#464f7a', '#292f4a', '#141726'], trim: ['#dfe6ff', '#98a8ff', '#4859b0']
  },
  ch7_houken: {
    key: 'ch7_houken', frameColor: '#d966ff', slotBg: 'radial-gradient(circle at 50% 60%, #3d1259 0%, #0a0410 84%)',
    classIcon: '⚡', unitClass: '三大天武神', cornerTag: '終戰2/2', basePreset: 'bakukoshin',
    cloak: ['#7d20b8', '#4d1075', '#26063b'], armor: ['#451c63', '#290f3d', '#14061f'], trim: ['#f5d6ff', '#df78ff', '#8724b5']
  },
  // Ch.8 決戰洛陽（帝王紫金／雙戟近衛系）
  ch8_weiwuzu: {
    key: 'ch8_weiwuzu', frameColor: '#5ea8ff', slotBg: 'radial-gradient(circle at 50% 60%, #163357 0%, #060c14 84%)',
    classIcon: '🛡', unitClass: '鐵壁重步', cornerTag: '魏武卒', basePreset: 'wei_inf_a',
    cloak: ['#2662ad', '#163c6e', '#0a1e38'], armor: ['#2f5282', '#1c3252', '#0d1829'], trim: ['#cfe6ff', '#6cb4ff', '#2868b5']
  },
  ch8_xuanjia: {
    key: 'ch8_xuanjia', frameColor: '#ff8a3d', slotBg: 'radial-gradient(circle at 50% 60%, #4d2610 0%, #0d0705 84%)',
    classIcon: '⚔', unitClass: '關中玄甲', cornerTag: '長安守將', basePreset: 'bakukoshin',
    cloak: ['#a84618', '#69280b', '#361305'], armor: ['#3a3542', '#221f29', '#110f14'], trim: ['#ffe2b8', '#ff9447', '#a64d14']
  },
  ch8_halberd: {
    key: 'ch8_halberd', frameColor: '#ff4d88', slotBg: 'radial-gradient(circle at 50% 60%, #52142b 0%, #0d0508 84%)',
    classIcon: '🔱', unitClass: '雙戟近衛', cornerTag: '終戰1/2', basePreset: 'bakukoshin',
    cloak: ['#c42058', '#7a1034', '#3d0619'], armor: ['#6e1d3b', '#420f22', '#210711'], trim: ['#ffd6e6', '#ff5e96', '#a31748']
  },
  ch8_riboku: {
    key: 'ch8_riboku', frameColor: '#ffd84d', slotBg: 'radial-gradient(circle at 50% 60%, #4d3e14 0%, #0a0912 84%)',
    classIcon: '👑', unitClass: '天下總帥', cornerTag: '終戰2/2', basePreset: 'riboku_strat',
    cloak: ['#ece3cc', '#b8ab88', '#6e6248'], armor: ['#293b6b', '#182445', '#0c1224'], trim: ['#fff8cc', '#ffd84d', '#b88b14']
  },
  // v54→v58：五大名戰役事件關專屬頭目視覺
  ch4_siege_tower: {
    key: 'ch4_siege_tower', frameColor: '#ff7b29', slotBg: 'radial-gradient(circle at 50% 60%, #59250b 0%, #100805 84%)',
    classIcon: '🔥', unitClass: '攻城井闌', cornerTag: '易燃×1.8', basePreset: 'kanmei_mace',
    cloak: ['#8a3b14', '#54210a', '#290f04'], armor: ['#7a5230', '#4d311a', '#26170c'], trim: ['#ffe0a3', '#ff8c38', '#b54a0e']
  },
  ch5_supply_raid: {
    key: 'ch5_supply_raid', frameColor: '#54e0a8', slotBg: 'radial-gradient(circle at 50% 60%, #103d30 0%, #06100d 84%)',
    classIcon: '🥷', unitClass: '輜重主官', cornerTag: '斬首目標', basePreset: 'riboku_strat',
    cloak: ['#1d6b57', '#114236', '#08211b'], armor: ['#354a5c', '#202e3b', '#0f161d'], trim: ['#c8ffe8', '#54e0a8', '#1d8a64']
  },
  ch6_awakening: {
    key: 'ch6_awakening', frameColor: '#ff4d5a', slotBg: 'radial-gradient(circle at 50% 60%, #4f121b 0%, #0e0508 84%)',
    classIcon: '🩸', unitClass: '破陣死鬥', cornerTag: '斷糧覺醒', basePreset: 'rinko_dual',
    cloak: ['#b81d2d', '#6e0f19', '#36070c'], armor: ['#472830', '#2b161b', '#14090c'], trim: ['#ffd6da', '#ff596a', '#a31626']
  },
  ch7_houken_raid: {
    key: 'ch7_houken_raid', frameColor: '#d966ff', slotBg: 'radial-gradient(circle at 50% 60%, #471466 0%, #0b0512 84%)',
    classIcon: '⚡', unitClass: '武神夜襲', cornerTag: '霸體3層', basePreset: 'bakukoshin',
    cloak: ['#8f2bd1', '#541480', '#290740'], armor: ['#4b206b', '#2d1142', '#170721'], trim: ['#f7d9ff', '#e485ff', '#932cc4']
  },
  ch8_bagua_array: {
    key: 'ch8_bagua_array', frameColor: '#4de3ff', slotBg: 'radial-gradient(circle at 50% 60%, #103e59 0%, #050c14 84%)',
    classIcon: '🌀', unitClass: '八卦陣眼', cornerTag: '策計×1.65', basePreset: 'riboku_strat',
    cloak: ['#1c7ca8', '#104c69', '#072536'], armor: ['#293f66', '#182742', '#0b1221'], trim: ['#d9f9ff', '#5ce8ff', '#1e8bb0']
  }
};

const bossVoxelPresetCache = new Map();
function resolveBossVisual(source, waveIdx = 0) {
  if (!source) return null;
  if (source.bossVisual && source.bossVisual.key) return source.bossVisual;
  const wave = Array.isArray(source.waves) ? (source.waves[waveIdx] || source.waves[0]) : null;
  const key = (wave && wave.bossKey) || source.bossKey || (source.id === 'bakukoshin' ? 'bakukoshin' : null);
  if (key && BOSS_VISUAL_SIGNATURES[key]) return BOSS_VISUAL_SIGNATURES[key];
  return null;
}

function getBossVoxelPreset(visual) {
  if (!visual || !visual.key) return enemyRosterPresets.bakukoshin;
  if (bossVoxelPresetCache.has(visual.key)) return bossVoxelPresetCache.get(visual.key);
  const base = enemyRosterPresets[visual.basePreset] || enemyRosterPresets.bakukoshin;
  const pal = {
    ...base.palette,
    slotBorder: visual.frameColor,
    slotBg: visual.slotBg || base.palette.slotBg,
    slashMain: visual.frameColor
  };
  if (visual.cloak) {
    pal.cloakOuter = visual.cloak;
    pal.cloakMid = [visual.cloak[1], visual.cloak[2], visual.cloak[2]];
    pal.cloakDeep = [visual.cloak[2], '#0b0810'];
  }
  if (visual.armor) {
    pal.armorBase = visual.armor;
    pal.armorLame = [visual.armor[0], visual.armor[1], visual.armor[2]];
  }
  if (visual.trim) {
    pal.trim = visual.trim;
  }
  const derived = {
    ...base,
    id: `boss_${visual.key}`,
    palette: pal
  };
  bossVoxelPresetCache.set(visual.key, derived);
  return derived;
}

// v50：獨立「新手村（Ch.0 序章）」設定（刻意獨立於 CAMPAIGN_CHAPTERS 之外，絕不影響 8/8 制霸與 25/25 暗寶帳目）
const PROLOGUE_CHAPTER = {
  id: 'ch0',
  order: 0,
  isPrologue: true,
  noRandomEncounters: true,
  status: 'playable',
  title: '序章・城戶村出征・蛇甘官道集結',
  shortTitle: 'Ch.0 城戶官道',
  mapTitle: '城戶官道',
  terrain: '出村官道',
  bossSummary: '官道木橋(先遣淵)→徵兵校場(義勇崇)→外林哨(暫列羌瘣)→誓師碑(五人同伍)',
  atlasPos: { x: 0.14, y: 0.72, region: '秦西・城戶官道', lvTag: '序章', flagshipBossKey: 'ch2_fengji' },
  mapTheme: {
    hudShort: 'Ch.0 城戶官道',
    campLabel: '城戶村口・出發處',
    zoneCamp: '城戶村口',
    zoneRoad: '蛇甘官道',
    bgStops: ['#1c2d20', '#273a26', '#333120'],
    roadOuter: 'rgba(72, 58, 38, 0.85)',
    roadInner: '#8a7250',
    dustColor: '#f5e2a8',
    clearTag: '五人同伍就位'
  },
  mapLayout: {
    style: 'village_road',
    spawn: { x: 108, y: 360, facing: 1 },
    campZone: { x: 26, y: 292, w: 162, h: 142 },
    roadWaypoints: [
      { x: 108, y: 360 }, { x: 265, y: 342 }, { x: 432, y: 285 },
      { x: 615, y: 245 }, { x: 785, y: 260 }
    ],
    rivers: [
      { width: 22, color: '#24667d', foam: 'rgba(182, 236, 255, 0.42)', pts: [[298, 0], [292, 180], [284, 342], [274, 560]] }
    ],
    bridges: [{ x: 284, y: 342, w: 48, h: 26, angle: -0.08 }],
    mountains: [
      { x: 486, y: 112, r: 42 }, { x: 564, y: 102, r: 48 }, { x: 760, y: 112, r: 44 }
    ],
    forests: [
      { x: 185, y: 196, r: 32 }, { x: 545, y: 368, r: 34 }, { x: 668, y: 368, r: 36 }, { x: 375, y: 424, r: 30 }
    ],
    ambushZones: []
  },
  puzzleHint: {
    title: '城戶村出征・蛇甘官道集結',
    shortHint: '與同村尾平出發，沿蛇甘官道會合先遣淵、義勇崇與循戰火暫列同行的羌瘣！',
    clueHint: '與同村尾平出發，沿蛇甘官道會合先遣淵、義勇崇與循戰火暫列同行的羌瘣！'
  },
  introDialogue: [
    { speaker: 'shin', text: '從城戶村出發啦！尾平，同村就我們倆先趕赴蛇甘平原——沿著官道正好能和秦軍先遣與義勇同伴會合，湊齊五人同伍再衝上戰場！' },
    { speaker: 'karyoten', text: '跟隨發光箭頭或按【🧭 導航】就能沿官道集結五人伍！老手若想直接五人開打 Ch.1，隨時也能點右方【⏩ 略過→Ch.1】或進設定切換喔！' }
  ],
  nodes: [
    {
      id: 'ch0_en',
      type: 'battle',
      order: 1,
      label: '官道木橋・先遣淵同行',
      x: 265,
      y: 342,
      requires: [],
      terrain: '官道橋',
      bossKey: 'ch2_fengji',
      bossName: '魏探路輕兵',
      bossTitle: '官道木橋・魏軍探子',
      bossQuote: '「兩個秦國新兵也敢擋道？吃我一槍！」',
      bossDesc: '序章第 1 站（2人初陣）：擊退官道木橋的 1 名魏軍探子，與奉命接應新兵的秦軍先遣【淵】結伴同行（2→3 人）！',
      unitIds: ['wei_inf_a'],
      hpScale: 0.44,
      strBonus: -10,
      noShield: true,
      recruitCoreId: 'en',
      recruitRelation: 'vanguard',
      prologueXp: 10,
      recruitQuote: '「信、尾平，老夫是秦軍先遣淵！這段官道不太平，就由我持盾同行護你們前往蛇甘！」'
    },
    {
      id: 'ch0_suugen',
      type: 'battle',
      order: 2,
      label: '徵兵校場・義勇崇同行',
      x: 432,
      y: 285,
      requires: ['ch0_en'],
      terrain: '徵兵校場',
      bossKey: 'ch2_mangoku',
      bossName: '魏巡邏什長',
      bossTitle: '徵兵校場・魏軍巡哨隊',
      bossQuote: '「才三個人就想破陣？放箭！」',
      bossDesc: '序章第 2 站（3人會戰）：聯手擊退 2 名魏軍巡哨，與同樣趕赴徵召的秦國義勇劍士【崇】結陣同行（3→4 人）！',
      unitIds: ['wei_inf_a', 'wei_arc_a'],
      hpScale: 0.50,
      strBonus: -8,
      noShield: true,
      recruitCoreId: 'suugen',
      recruitRelation: 'volunteer',
      prologueXp: 10,
      recruitQuote: '「身手不錯嘛！我崇也是赴蛇甘報到的義勇兵，這一路步兵陣線就交給我吧！」'
    },
    {
      id: 'ch0_kyokai',
      type: 'battle',
      order: 3,
      label: '外林前哨・羌瘣暫列同行',
      x: 615,
      y: 245,
      requires: ['ch0_suugen'],
      terrain: '前線竹林',
      bossKey: 'ch2_fengji',
      bossName: '魏先遣什長',
      bossTitle: '蛇甘外林・魏軍先遣隊',
      bossQuote: '「這名劍客身法詭異，快架起盾陣圍住她！」',
      bossDesc: '序章第 3 站（4人破盾教學）：擊破帶 2 層輕盾的先遣什長（3 敵），與循戰火至此的神秘劍客【羌瘣】暫列同伍（非同村起點，後段正式入隊），五人成伍！',
      unitIds: ['bakukoshin', 'wei_inf_a', 'wei_arc_a'],
      hpScale: 0.54,
      strBonus: -6,
      shieldHits: 2,
      recruitCoreId: 'kyokai',
      recruitRelation: 'temporary',
      prologueXp: 15,
      recruitQuote: '「……我並非同村出身，只是循著戰火而來。既同編一伍，這場蛇甘之戰便暫且同行。」'
    },
    {
      id: 'ch0_depart',
      type: 'rally',
      order: 4,
      label: '前線誓師碑・赴蛇甘平原',
      x: 785,
      y: 260,
      requires: ['ch0_kyokai'],
      terrain: '官道口',
      prologueXp: 15,
      rallyTitle: '🚩 五人同伍就位・誓師赴蛇甘！',
      rallyDesc: '城戶村出發的信與尾平，沿官道會合先遣淵、義勇崇與循戰火暫列同行的羌瘣——五人成伍！領取起步軍功並全員滿血直赴【第一章・蛇甘平原】！'
    }
  ],
  hiddenItems: [],
  mapChests: []
};

// v50：野地隨機遇敵 15% 消耗品戰利品掉落表（嚴守單一上限對帳，不污染 25 件暗寶與 3 存檔鍵）
const WILD_CONSUMABLE_DROPS = {
  chance: 0.15,
  extraCapOverInit: 3,
  pool: [
    { itemId: 'sp_tonic',    weight: 45 },
    { itemId: 'siege_oil',   weight: 35 },
    { itemId: 'revive_pill', weight: 20 }
  ]
};

const SAVE_KEY = `${GAME_CONFIG.savePrefix}_save`;
const PREFS_KEY = `${GAME_CONFIG.savePrefix}_prefs`;

