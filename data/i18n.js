'use strict';
/* 吞食戰國：飛信傳 — V2 階級／難度／稱號／Boss Rush 2.0 與中英日韓四語包 (v31) */
const V2_CONFIG = {
  difficulties: {
    kid: {
      id: 'kid',
      label: '童子兵',
      sub: '兒童提示・輕鬆',
      enemyDmgMult: 0.62,
      enemyHpMult: 1.0,
      bossHpMult: 1.0,
      enemyStrBonus: 0,
      allyHealMult: 1.25,
      postBattleHealPct: 0.30,
      duelHint: true,
      xpMult: 1.15
    },
    normal: {
      id: 'normal',
      label: '伍長',
      sub: '經典平衡',
      enemyDmgMult: 1.08,
      enemyHpMult: 1.12,
      bossHpMult: 1.28,
      enemyStrBonus: 4,
      allyHealMult: 1.0,
      postBattleHealPct: 0,
      duelHint: false,
      xpMult: 1.0
    },
    hard: {
      id: 'hard',
      label: '千人將',
      sub: '老手硬派',
      enemyDmgMult: 1.38,
      enemyHpMult: 1.28,
      bossHpMult: 1.48,
      enemyStrBonus: 8,
      allyHealMult: 0.90,
      postBattleHealPct: 0,
      duelHint: false,
      xpMult: 1.35
    }
  },

  maxLevel: 20,

  ranks: [
    { lv: 1,  title: '伍長',           xp: 0,     hpBonus: 0,   strBonus: 0 },
    { lv: 2,  title: '什長',           xp: 120,   hpBonus: 28,  strBonus: 2 },
    { lv: 3,  title: '百人將',         xp: 300,   hpBonus: 60,  strBonus: 4 },
    { lv: 4,  title: '三百人將',       xp: 540,   hpBonus: 96,  strBonus: 6 },
    { lv: 5,  title: '五百人將',       xp: 840,   hpBonus: 136, strBonus: 9 },
    { lv: 6,  title: '千人將',         xp: 1200,  hpBonus: 180, strBonus: 12 },
    { lv: 7,  title: '二千人將',       xp: 1620,  hpBonus: 228, strBonus: 15 },
    { lv: 8,  title: '三千人將',       xp: 2100,  hpBonus: 280, strBonus: 18 },
    { lv: 9,  title: '五千人將',       xp: 2640,  hpBonus: 336, strBonus: 22 },
    { lv: 10, title: '大將軍',         xp: 3250,  hpBonus: 400, strBonus: 26 },
    { lv: 11, title: '鎮國將軍',       xp: 3950,  hpBonus: 430, strBonus: 28 },
    { lv: 12, title: '破虜將軍',       xp: 4750,  hpBonus: 460, strBonus: 30 },
    { lv: 13, title: '征東將軍',       xp: 5650,  hpBonus: 490, strBonus: 32 },
    { lv: 14, title: '驃騎將軍',       xp: 6650,  hpBonus: 520, strBonus: 34 },
    { lv: 15, title: '飛信軍神',       xp: 7750,  hpBonus: 555, strBonus: 36 },
    { lv: 16, title: '秦國六將',       xp: 8950,  hpBonus: 590, strBonus: 38 },
    { lv: 17, title: '戰國霸將',       xp: 10250, hpBonus: 625, strBonus: 40 },
    { lv: 18, title: '震世武神',       xp: 11650, hpBonus: 665, strBonus: 42 },
    { lv: 19, title: '天下大將軍',     xp: 13150, hpBonus: 710, strBonus: 45 },
    { lv: 20, title: '天下無雙大將軍', xp: 14800, hpBonus: 760, strBonus: 48 }
  ],

  stickers: [
    { id: 'first_win',       icon: '⚔', name: '初陣首勝',   desc: '贏得第一場蛇甘平原戰役' },
    { id: 'duel_master',     icon: '🔥', name: '一騎討達人', desc: '在單挑中擊敗敵將累計 2 次' },
    { id: 'treasure_hunter', icon: '💎', name: '平原尋寶王', desc: '開啟 3 個以上蛇甘平原寶箱' },
    { id: 'flawless',        icon: '🛡', name: '零陣亡奇蹟', desc: '我方全員存活贏得一場戰役' },
    { id: 'rank_up',         icon: '⭐', name: '飛信晉升',   desc: '飛信隊累積軍功升至 Lv.2 什長以上' },
    { id: 'boss_slayer',     icon: '👑', name: '縛虎申擊破', desc: '攻克東北隘口守將縛虎申' },
    { id: 'secret_code',     icon: '🎮', name: '秘技發現者', desc: '輸入懷舊秘技或解鎖王騎令旗' },
    { id: 'great_general',   icon: '🐉', name: '天下大將軍', desc: '完成雙人單挑或再克魏軍精銳本陣' }
  ],

  oukiUnit: {
    id: 'ouki',
    name: '王騎',
    icon: 'boss',
    str: 99,
    int: 92,
    maxHp: 680,
    hp: 680,
    morale: 96
  },

  chapterRecruits: [
    {
      id: 'sosui',
      name: '楚水',
      icon: 'spear',
      str: 84,
      int: 78,
      maxHp: 530,
      hp: 530,
      morale: 80,
      recruitChapter: 'ch2',
      roleTag: 'Ch.2入隊・副長騎',
      unlockHint: '通關第二章・馬陽迎擊戰入隊'
    },
    {
      id: 'gakurai',
      name: '岳雷',
      icon: 'shield',
      str: 88,
      int: 58,
      maxHp: 590,
      hp: 590,
      morale: 82,
      recruitChapter: 'ch4',
      roleTag: 'Ch.4入隊・飛麃重騎',
      unlockHint: '通關第四章・函谷關守衛戰入隊'
    },
    {
      id: 'naki',
      name: '那貴',
      icon: 'blade',
      str: 91,
      int: 80,
      maxHp: 490,
      hp: 490,
      morale: 84,
      recruitChapter: 'ch6',
      roleTag: 'Ch.6入隊・游擊騎',
      unlockHint: '通關第六章・朱海平原決戰入隊'
    }
  ],

  furiganaHints: [
    ['縛虎申', '縛虎申（ㄈㄨˋ ㄏㄨˇ ㄕㄣ）'],
    ['羌瘣', '羌瘣（ㄑㄧㄤ ㄏㄨㄟˋ）'],
    ['河了貂', '河了貂（ㄏㄜˊ ㄌㄜ˙ ㄉㄧㄠ）'],
    ['蛇甘平原', '蛇甘平原（ㄕㄜˊ ㄍㄢ）'],
    ['一騎討', '一騎討（一對一猜拳單挑）'],
    ['王騎', '王騎（ㄨㄤˊ ㄑㄧˊ・大將軍）'],
    ['隘口', '隘口（ㄞˋ ㄎㄡˇ・關口）']
  ],

  codexBios: {
    shin:           { role: '秦軍・飛信隊隊長', quote: '「我要成為天下大將軍！」', bio: '憑著一腔熱血與無匹突破力衝鋒陷陣的少年隊長，高士氣突擊威力驚人。' },
    kyokai:         { role: '秦軍・副長（巫舞）', quote: '「呼吸放慢……接下來就是我的節奏。」', bio: '身懷傳說刺客流派「蚩尤」巫舞的少女劍士；非城戶村起點，於蛇甘前線循戰火暫列同伍並肩作戰，並於後段正式入隊成為飛信隊副長。' },
    karyoten:       { role: '飛信隊軍師', quote: '「大家聽我號令，火攻與陣型交給我！」', bio: '頭戴招牌草編貓頭鷹兜帽的鬼才軍師，掌管 SP 施放火攻、激勵與解策計。' },
    en:             { role: '飛信隊副長（先遣鐵盾）', quote: '「別怕！有老夫頂在最前面！」', bio: '於城戶官道主動接應新兵同行的秦軍先遣老將，持巨盾穩住陣腳，日後成為飛信隊最堅實防線。' },
    bihei:          { role: '飛信隊步兵', quote: '「雖然有點抖，但我絕不丟下同伴！」', bio: '與信同自城戶村出發的活寶長槍兵，關鍵時刻總能咬牙撐住、帶動士氣。' },
    suugen:         { role: '飛信隊步兵長（義勇）', quote: '「劍舉高！跟著隊長殺出血路！」', bio: '於徵兵校場結伴同行的秦國義勇精銳劍士，劍術扎實、統率步兵陣列有條不紊。' },
    sosui:          { role: '飛信隊副長（騎兵隊）', quote: '「騎兵翼交給我楚水，絕不讓陣線動搖！」', bio: '通關第二章馬陽後入隊的沉穩騎兵副長，攻守兼備且擅長穩定全軍陣腳。' },
    gakurai:        { role: '秦軍・飛麃重騎隊長', quote: '「為了麃公大人的意志，重騎碾過去！」', bio: '通關第四章函谷關後歸隊的原麃公軍飛麃重騎悍將，血量雄厚、正面衝鋒無堅不摧。' },
    naki:           { role: '飛信隊游擊精銳隊長', quote: '「別看我懶散，真砍起來可是比誰都快。」', bio: '通關第六章朱海平原後正式加入的奇襲名將，高武力高士氣擅長繞背收割強敵。' },
    ouki:           { role: '秦國六大將軍（彩蛋）', quote: '「ンフフ…來見識天下大將軍的風景吧！」', bio: '「秦之怪鳥」傳奇大將軍！透過 Ch.1 王騎令旗金箱或秘技解鎖；參戰時戰績獨立標記為【彩蛋戰績】。' },
    bakukoshin:     { role: 'Ch.1 蛇甘隘口守將', quote: '「休想越過蛇甘平原隘口一步！」', bio: '頭戴猩紅雙角戰盔的豪勇猛將，揮舞巨型鋸齒重戟鎮守蛇甘平原東北隘口。' },
    ch2_zhaozhuang: { role: 'Ch.2 趙軍・馬陽總將', quote: '「竟能連破三關殺到馬陽古城？來接下本陣之勢！」', bio: '坐鎮馬陽古城的趙軍總帥，統率前鋒輕騎與萬極重騎嚴守山谷防線。' },
    ch3_rinko:      { role: 'Ch.3 廉頗四天王・雙刃輪虎', quote: '「雙刃交錯之間，便定勝負！」', bio: '頭繫額帶、身披飛揚紅圍巾的輕敏雙刀名將，雙手曲刃出招凌厲如風。' },
    ch4_kanmei:     { role: 'Ch.4 合縱聯軍・楚巨將汗明', quote: '「在老夫巨錘面前，一切皆為齏粉！」', bio: '頭戴楚王金冠、肩披厚重帝王戰披的魁梧巨漢，揮舞撼地巨錘震懾函谷關。' },
    ch7_houken:     { role: 'Ch.7 趙軍・三大天武神龐煖', quote: '「凡人，憑你也敢站在武的頂點之前？」', bio: '自稱求道武神的絕世猛將，揮舞破天長矛於東進決戰阻攔飛信隊去路。' },
    ch8_riboku:     { role: 'Ch.8 天下聯軍・總帥李牧', quote: '「這場天下棋局，早已算定十步之後。」', bio: '身披白貂毛領錦袍、手持指揮羽扇的智謀總帥，擅布八卦奇陣鎮守洛陽終戰。' },
    rinko_dual:     { role: 'Ch.3 廉頗四天王・雙刃輪虎', quote: '「雙刃交錯之間，便定勝負！」', bio: '頭繫額帶、身披飛揚紅圍巾的輕敏雙刀名將，雙手曲刃出招凌厲如風。' },
    kanmei_mace:    { role: 'Ch.4 合縱聯軍・楚巨將汗明', quote: '「在老夫巨錘面前，一切皆為齏粉！」', bio: '頭戴楚王金冠、肩披厚重帝王戰披的魁梧巨漢，揮舞撼地巨錘震懾函谷關。' },
    riboku_strat:   { role: 'Ch.8 天下聯軍・總帥李牧', quote: '「這場天下棋局，早已算定十步之後。」', bio: '身披白貂毛領錦袍、手持指揮羽扇的智謀總帥，擅布八卦奇陣鎮守洛陽終戰。' }
  },

  // Phase A：Lv.5（一轉）／Lv.10（二轉覺醒）可切換雙線轉職分岐
  promotionBranches: {
    vanguard: {
      id: 'vanguard',
      icon: '⚔',
      name: '猛將破盾線',
      t1Title: '破陣猛將（Lv.5）',
      t2Title: '天下武神（Lv.10）',
      t1Desc: '全軍武力 +8・突擊門檻降至 75・對 Boss 護盾額外破盾 +1 段',
      t2Desc: '全軍武力 +16・突擊門檻 70・破盾 +1 段＋突擊威力再 +15%',
      t1: { str: 8, hp: 20, sp: 0, spDiscount: 0, spRegen: 0, chargeThreshold: 75, critBonus: 0, extraBreak: 1 },
      t2: { str: 16, hp: 50, sp: 0, spDiscount: 0, spRegen: 0, chargeThreshold: 70, critBonus: 0.15, extraBreak: 1 }
    },
    tactician: {
      id: 'tactician',
      icon: '📜',
      name: '軍略奇策線',
      t1Title: '軍略先鋒（Lv.5）',
      t2Title: '無雙大將軍（Lv.10）',
      t1Desc: 'SP 上限 +15・計策耗 SP -20%・全軍兵力上限 +60',
      t2Desc: 'SP 上限 +30・計策耗 SP -30%・兵力上限 +140・每回合回 SP +4',
      t1: { str: 2, hp: 60, sp: 15, spDiscount: 0.20, spRegen: 0, chargeThreshold: 80, critBonus: 0, extraBreak: 0 },
      t2: { str: 6, hp: 140, sp: 30, spDiscount: 0.30, spRegen: 4, chargeThreshold: 80, critBonus: 0, extraBreak: 0 }
    }
  },

  // 提案 O+：轉職分岐主動覺醒絕技（Lv.5 一轉解鎖、Lv.10 二轉倍率強化，寫入既有計策抽屜零新增鍵名）
  awakeningSkills: {
    vanguard: {
      id: 'awaken_vanguard',
      branchId: 'vanguard',
      icon: '⚡',
      spCost: 22,
      cooldownRounds: 2,
      t1Mult: 2.15,
      t2Mult: 2.45,
      breakTicks: 2,
      bondGain: 15,
      names: {
        zh: '⚡ 一騎破陣',
        ja: '⚡ 一騎破陣',
        en: '⚡ Vanguard Breaker',
        ko: '⚡ 일기파진'
      },
      descs: {
        zh: '飛將主動覺醒技：2.15×（二轉2.45×）破甲重斬＋必破 2 盾＋斷敵蓄力＋軍氣+15%（冷卻2回合）',
        ja: '猛将覚醒奥義：2.15×(二転2.45×)貫通斬＋鉄壁2層破壊＋大技中断＋軍気+15%(CD 2T)',
        en: 'Active Mastery: 2.15x (T2 2.45x) pierce, -2 Shield, Interrupt Charge, +15% Bond (2T CD)',
        ko: '맹장 각성 오의: 2.15×(2전 2.45×) 관통 베기＋방패 -2＋강공 차단＋군기 +15%(2턴 쿨)'
      },
      shouts: {
        zh: '轉職覺醒・一騎破陣斬！',
        ja: '覚醒奥義・一騎破陣斬！',
        en: 'AWAKEN · VANGUARD BREAKER!',
        ko: '각성 오의 · 일기파진참!'
      }
    },
    tactician: {
      id: 'awaken_tactician',
      branchId: 'tactician',
      icon: '🌀',
      spCost: 20,
      cooldownRounds: 2,
      t1Mult: 0.85,
      t2Mult: 1.05,
      healPct: 0.12,
      moraleGain: 10,
      bondGain: 15,
      names: {
        zh: '🌀 連環妙計',
        ja: '🌀 連環妙計',
        en: '🌀 Chain Stratagem',
        ko: '🌀 연환묘계'
      },
      descs: {
        zh: '奇策主動覺醒技：即破敵陣＋敵全體 0.85×（二轉1.05×）智謀傷＋破盾斷招＋我軍回血 12%（冷卻2回合）',
        ja: '軍略覚醒奥義：敵陣破壊＋敵全体0.85×(二転1.05×)計略＋破盾中断＋味方12%回復(CD 2T)',
        en: 'Active Mastery: Strip Enemy Form, 0.85x (T2 1.05x) AoE, Break & Stun, Heal 12% (2T CD)',
        ko: '군략 각성 오의: 적진 파괴＋적 전체 0.85×(2전 1.05×) 계략＋파방/차단＋아군 12% 회복(2턴 쿨)'
      },
      shouts: {
        zh: '轉職覺醒・連環妙計破萬軍！',
        ja: '覚醒奥義・連環妙計！',
        en: 'AWAKEN · CHAIN STRATAGEM!',
        ko: '각성 오의 · 연환묘계!'
      }
    }
  },

  // Phase A：同章暗寶全收齊（Ch.1 4/4、Ch.2–8 3/3）自動啟動章節套裝共鳴
  chapterSetBonuses: [
    { chapterId: 'ch1', name: '蛇甘初陣共鳴', effect: '全軍武 +3', bonuses: { str: 3 } },
    { chapterId: 'ch2', name: '馬陽破趙共鳴', effect: '全軍兵 +35', bonuses: { hp: 35 } },
    { chapterId: 'ch3', name: '山陽火襲共鳴', effect: '火計威 +15', bonuses: { fire: 15 } },
    { chapterId: 'ch4', name: '函谷鐵壁共鳴', effect: '兵 +50・武 +2', bonuses: { hp: 50, str: 2 } },
    { chapterId: 'ch5', name: '鄴城斷糧共鳴', effect: '乾糧 +1・SP +6', bonuses: { rations: 1, sp: 6 } },
    { chapterId: 'ch6', name: '朱海覺醒共鳴', effect: '全軍武 +4', bonuses: { str: 4 } },
    { chapterId: 'ch7', name: '東進破神共鳴', effect: '火威 +18・SP +8', bonuses: { fire: 18, sp: 8 } },
    { chapterId: 'ch8', name: '洛陽一統共鳴', effect: '武 +6・兵 +60', bonuses: { str: 6, hp: 60 } }
  ],

  // Phase A：16-bit 奧義 Cut-in 橫幅台詞
  cutinLines: {
    shin:     { title: '飛信隊長・信', shout: '一刀斷岳・破陣突擊！' },
    kyokai:   { title: '副長・羌瘣', shout: '巫舞・墮天一閃！' },
    ouki:     { title: '秦國六將・王騎', shout: '天下大將軍・威震八荒！' },
    karyoten: { title: '軍師・河了貂', shout: '奇策發動・火燒連營！' },
    en:       { title: '副長・淵', shout: '鐵壁突進・一步不退！' },
    bihei:    { title: '步兵・尾平', shout: '兄弟上啊・拚命一擊！' },
    suugen:   { title: '劍隊・崇', shout: '百人劍勢・連斬貫穿！' },
    sosui:    { title: '副將・楚水', shout: '輕騎穿插・側翼突破！' },
    gakurai:  { title: '飛麃重騎・岳雷', shout: '重騎衝陣・踏平敵營！' },
    naki:     { title: '奇襲將・那貴', shout: '夜行奇襲・直取要害！' },
    allout:   { title: '飛信隊・全員突擊', shout: '全軍總攻擊・勢如破竹！' }
  },

  // Phase B + v43：每日戰國試煉（Daily Seed）6 種雙刃戰術詞條（保留原 ID、附四語與雙刃攻防規則）
  dailyModifiers: [
    {
      id: 'fire_x2', icon: '🔥', name: '烈火焚營', desc: '火／水計威 ×1.55・SP耗 -20%，但敵軍傷害 +12%',
      fireMult: 1.55, spDiscount: 0.20, enemyDmgBonus: 0.12,
      names: { zh: '烈火焚營', ja: '烈火焼営', en: 'Blazing Siege', ko: '열화 분영' },
      descs: {
        zh: '火／水計威 ×1.55・計策耗 SP -20%，但敵軍攻勢 +12%',
        ja: '火・水計威力×1.55・SP消費-20%、ただし敵火力+12%',
        en: 'Fire/Water ×1.55 & -20% SP cost, but Enemy DMG +12%',
        ko: '화/수계 위력 ×1.55 · SP 소모 -20%, 단 적 화력 +12%'
      }
    },
    {
      id: 'duel_fury', icon: '⚔', name: '武神戰場', desc: '一騎討 ×1.35・突擊破盾 +1，但敵將初盾 +1・武 +4',
      duelMult: 1.35, extraBreak: 1, extraBossShield: 1, enemyStrBonus: 4,
      names: { zh: '武神戰場', ja: '武神戦場', en: 'Bushin Arena', ko: '무신 전장' },
      descs: {
        zh: '一騎討傷害 ×1.35・前排突擊破盾 +1，但敵將初盾 +1・武力 +4',
        ja: '一騎討ち×1.35・突撃破盾+1、ただし敵大将の初盾+1・武+4',
        en: 'Duel DMG ×1.35 & Charge +1 break, but Boss +1 Shield & +4 STR',
        ko: '일기토 ×1.35 · 돌격 파방 +1, 단 적장 초기 방패 +1 · 무력 +4'
      }
    },
    {
      id: 'iron_wall', icon: '🛡', name: '鐵壁破陣', desc: '敵將初盾 +2 段，但破防後受擊威力 ×1.30',
      extraBossShield: 2, postBreakMult: 1.30,
      names: { zh: '鐵壁破陣', ja: '鉄壁破陣', en: 'Iron Bastion', ko: '철벽 파진' },
      descs: {
        zh: '敵將初盾 +2 段，但擊碎護盾後受擊威力 ×1.30',
        ja: '敵大将の初盾+2層、ただし破防後の被ダメ×1.30',
        en: 'Boss +2 initial Shield hits, but takes ×1.30 DMG once broken',
        ko: '적장 초기 방패 +2단, 단 방패 파괴 후 피해 ×1.30'
      }
    },
    {
      id: 'speed_blitz', icon: '🐎', name: '疾風閃擊', desc: '開局士氣 +12，但敵軍傷害 +15%（互拚速攻）',
      startMorale: 12, enemyDmgBonus: 0.15,
      names: { zh: '疾風閃擊', ja: '疾風閃撃', en: 'Gale Blitz', ko: '질풍 섬격' },
      descs: {
        zh: '全軍開局士氣 +12，但敵軍火力 +15%・速戰決勝！',
        ja: '全軍開戦士気+12、ただし敵火力+15%の高速戦！',
        en: 'Allies start +12 Morale, but Enemy DMG +15% — high-tempo clash!',
        ko: '아군 개전 사기 +12, 단 적 화력 +15% 초고속 승부!'
      }
    },
    {
      id: 'no_rations', icon: '⏳', name: '絕糧背水', desc: '禁用軍糧・全軍武 +14%・破城火油 +1',
      banRations: true, allyStrMult: 1.14, bonusOil: 1,
      names: { zh: '絕糧背水', ja: '絶糧背水', en: 'Zero Rations', ko: '절량 배수' },
      descs: {
        zh: '本戰禁用軍糧（0 份），但全軍武力 +14% 並加配破城火油 +1',
        ja: '兵糧使用不可、ただし全軍武力+14%＆破城火油+1支給',
        en: 'Rations banned (0), but Allies +14% STR & +1 Siege Oil',
        ko: '군량 사용 불가(0), 단 아군 무력 +14% 및 파성 화유 +1 지급'
      }
    },
    {
      id: 'tactics_free', icon: '📜', name: '軍師全開', desc: '開局 SP 滿＋每回合 +6，但敵二階護盾 +1',
      extraSpRegen: 6, extraP2Shield: 1,
      names: { zh: '軍師全開', ja: '軍師全開', en: 'Grand Strategist', ko: '군사 전개' },
      descs: {
        zh: '開局 SP 全滿＋每回合額外 +6 SP，但敵將二階狂怒護盾 +1 段',
        ja: '開戦SP全快＋毎ターン+6SP、ただし敵二段階護盾+1層',
        en: 'Full SP & +6 SP/turn, but Boss Phase-2 Enraged Shield +1 hit',
        ko: '개전 SP 가득 + 매 턴 +6 SP, 단 적장 2단계 보호막 +1단'
      }
    }
  ],

  // 提案 C：戰場地形光環（5 大原型，對應 Ch.1–Ch.8 與每日試煉所有地形）
  terrainAuras: [
    {
      id: 'fort', icon: '🏯', name: '城關險隘', shortTag: '城關・前排-12%・火解破盾+1',
      desc: '前排【前】受擊減傷 12%，火計與解策計額外破盾 +1 段',
      keywords: ['關隘', '城牆', '城堡', '城垛', '古城', '大門', '皇城', '城鎮', '前哨', '隘口', '箭樓', '城關'],
      frontDefMult: 0.88, extraFireBreak: 1
    },
    {
      id: 'forest', icon: '🌲', name: '密林火勢', shortTag: '密林・火+22%・夾擊+8%',
      desc: '火計威力 +22%，前後排側翼夾擊傷害額外 +8%',
      keywords: ['草叢', '密林', '山林', '林'],
      fireMult: 1.22, flankBonus: 0.08
    },
    {
      id: 'canyon', icon: '⛰', name: '狹谷伏擊', shortTag: '峽谷・後排+15%・回SP+3',
      desc: '後排【後】與弓手攻擊 +15%，每回合軍師額外回 SP +3',
      keywords: ['峽谷', '棧道', '決戰台', '荒谷', '山道'],
      backAtkMult: 1.15, spRegen: 3
    },
    {
      id: 'plains', icon: '🐎', name: '馳騁原野', shortTag: '原野・騎陣+12%・突擊+10%',
      desc: '白馬陣／鋒矢陣威力 +12%，高士氣突擊倍率 +10%',
      keywords: ['平原', '草原', '原野', '官道', '河岸', '河渡', '中軍', '右翼'],
      cavFormMult: 1.12, chargeDmgBonus: 0.10
    },
    {
      id: 'hills', icon: '🏔', name: '高地優勢', shortTag: '高地・攻+10%・突率+8%',
      desc: '我軍居高臨下普攻 +10%、高士氣突擊觸發率 +8%',
      keywords: ['丘陵', '高坡', '山關', '高地', '旗陣'],
      allyAtkMult: 1.10, chargeChanceBonus: 0.08
    }
  ],

  // 提案 D：四語核心介面字典（繁中 / 日 / 英 / 韓，嚴格控字長防溢出）
  uiI18n: {
    zh: {
      startPrefix: '開始戰役・探索',
      newCampaignPrefix: '🗺 新開戰役・',
      continueBtn: '繼續進度',
      pvpBtn: '⚔ 雙人單挑',
      quickBtn: '⚡ 首戰試玩',
      guideBtn: '📖 玩法指南',
      diffNames: { kid: '童子兵', normal: '伍長', hard: '千人將' },
      diffSubs: { kid: '提示・輕鬆', normal: '經典平衡', hard: '硬派挑戰' },
      dailyBtn: '📅 今日試煉',
      dailyTodo: '未戰',
      codexBtn: '📜 圖鑑勳章',
      settingsBtn: '⚙ 設定秘技',
      footHint: '▲ 點章節開天下輿圖 ｜ ▸ 支援鍵盤・觸控・手把與離線暢玩',
      cmdAttack: '攻擊', cmdAllOut: '總攻擊', cmdTactics: '戰術',
      cmdForm: '陣型', cmdItems: '道具', cmdRetreat: '撤退',
      cmdDuel: '⚔ 一騎討', cmdGuard: '🛡固守',
      hudMap: '地圖', hudExit: '退出', hudHub: '營', hudSfx: '音', hudRestart: '重開',
      retreatMapSub: '返回地圖', retreatDailySub: '退出試煉',
      allyHeader: '秦軍・飛信隊（點切換前/後）',
      lineFront: '前', lineBack: '後', flankPrimed: '⚡待夾擊',
      dailyCertTitle: '每日戰國試煉證書',
      dailyDialogPrefix: '📅 每日戰國試煉',
      dailyLaunchNew: '⚔ 開始今日試煉',
      dailyLaunchRetry: '⚔ 再戰拚更快回合',
      dailyCopyDone: '📋 複製戰報＋連結',
      dailyCopyInvite: '📋 複製約戰連結',
      dailyCertBtn: '📸 試煉證書圖',
      langLabel: '介面與戰報語言'
    },
    ja: {
      startPrefix: '戦役出陣・',
      newCampaignPrefix: '🗺 新規出陣・',
      continueBtn: 'つづきから',
      pvpBtn: '⚔ 2P 一騎討',
      quickBtn: '⚡ 初戦お試し',
      guideBtn: '📖 遊び方',
      diffNames: { kid: '見習い', normal: '伍長', hard: '千人将' },
      diffSubs: { kid: 'ヒント・易', normal: '標準バランス', hard: '上級者向け' },
      dailyBtn: '📅 日替試練',
      dailyTodo: '未挑戦',
      codexBtn: '📜 図鑑勲章',
      settingsBtn: '⚙ 設定秘技',
      footHint: '▲ 章選択で天下輿図 ｜ ▸ キーボード・タッチ・離線対応',
      cmdAttack: '攻撃', cmdAllOut: '総攻撃', cmdTactics: '戦術',
      cmdForm: '陣形', cmdItems: '道具', cmdRetreat: '撤退',
      cmdDuel: '⚔ 一騎討', cmdGuard: '🛡固守',
      hudMap: '地図', hudExit: '退出', hudHub: '営', hudSfx: '音', hudRestart: '再戦',
      retreatMapSub: '地図へ戻る', retreatDailySub: '試練終了',
      allyHeader: '秦軍・飛信隊（タップで前/後）',
      lineFront: '前', lineBack: '後', flankPrimed: '⚡挟撃可',
      dailyCertTitle: 'デイリー戦国試練 戦功証',
      dailyDialogPrefix: '📅 日替戦国試練',
      dailyLaunchNew: '⚔ 本日の試練へ',
      dailyLaunchRetry: '⚔ 最短ターン挑戦',
      dailyCopyDone: '📋 戦報＋URLコピー',
      dailyCopyInvite: '📋 挑戦URLコピー',
      dailyCertBtn: '📸 試練証PNG',
      langLabel: '表示言語 / Language'
    },
    en: {
      startPrefix: 'Campaign · ',
      newCampaignPrefix: '🗺 New Run · ',
      continueBtn: 'Continue',
      pvpBtn: '⚔ 2P Duel',
      quickBtn: '⚡ Skirmish',
      guideBtn: '📖 Guide',
      diffNames: { kid: 'Cadet', normal: 'Captain', hard: 'General' },
      diffSubs: { kid: 'Hints · Easy', normal: 'Balanced', hard: 'Hardcore' },
      dailyBtn: '📅 Daily',
      dailyTodo: 'NEW',
      codexBtn: '📜 Codex',
      settingsBtn: '⚙ Settings',
      footHint: '▲ Tap chapter for Atlas | ▸ Keys, Touch, Gamepad & Offline',
      cmdAttack: 'Attack', cmdAllOut: 'All-Out', cmdTactics: 'Tactics',
      cmdForm: 'Form', cmdItems: 'Items', cmdRetreat: 'Retreat',
      cmdDuel: '⚔ Duel', cmdGuard: '🛡Guard',
      hudMap: 'Map', hudExit: 'Exit', hudHub: 'Camp', hudSfx: 'SFX', hudRestart: 'Reset',
      retreatMapSub: 'To Map', retreatDailySub: 'Exit Trial',
      allyHeader: 'Hi Shin (Tap Front/Back)',
      lineFront: 'F', lineBack: 'B', flankPrimed: '⚡FLANK',
      dailyCertTitle: 'DAILY SENGOKU TRIAL CERT',
      dailyDialogPrefix: '📅 Daily Trial',
      dailyLaunchNew: '⚔ Start Daily Trial',
      dailyLaunchRetry: '⚔ Retry Faster Clear',
      dailyCopyDone: '📋 Copy Grid & Link',
      dailyCopyInvite: '📋 Copy Challenge Link',
      dailyCertBtn: '📸 Trial PNG',
      langLabel: 'UI & Share Language'
    },
    ko: {
      startPrefix: '전역 출진 · ',
      newCampaignPrefix: '🗺 새 전역 · ',
      continueBtn: '이어하기',
      pvpBtn: '⚔ 2P 일기토',
      quickBtn: '⚡ 빠른 체험',
      guideBtn: '📖 플레이 안내',
      diffNames: { kid: '초보병', normal: '오장', hard: '천인장' },
      diffSubs: { kid: '힌트・쉬움', normal: '표준 밸런스', hard: '고수 도전' },
      dailyBtn: '📅 일일시련',
      dailyTodo: '미도전',
      codexBtn: '📜 도감훈장',
      settingsBtn: '⚙ 설정비기',
      footHint: '▲ 챕터 클릭 천하도 ｜ ▸ 키보드・터치・패드・오프라인',
      cmdAttack: '공격', cmdAllOut: '총공격', cmdTactics: '전술',
      cmdForm: '진형', cmdItems: '도구', cmdRetreat: '철수',
      cmdDuel: '⚔ 일기토', cmdGuard: '🛡고수',
      hudMap: '지도', hudExit: '나가기', hudHub: '진영', hudSfx: '음', hudRestart: '재시작',
      retreatMapSub: '지도로', retreatDailySub: '시련 종료',
      allyHeader: '진군・비신대 (클릭 전/후열)',
      lineFront: '전', lineBack: '후', flankPrimed: '⚡협공준비',
      dailyCertTitle: '일일 전국 시련 전보증서',
      dailyDialogPrefix: '📅 일일 전국 시련',
      dailyLaunchNew: '⚔ 오늘 시련 도전',
      dailyLaunchRetry: '⚔ 최단 턴 재도전',
      dailyCopyDone: '📋 전보+링크 복사',
      dailyCopyInvite: '📋 도전 링크 복사',
      dailyCertBtn: '📸 시련증 PNG',
      langLabel: '언어 설정 / Language'
    }
  },

  // 提案 E：無盡名將車輪戰（Boss Rush）9 種 3 選 1 戰場祝福（Roguelite 構築）
  rushBlessings: [
    { id: 'blood_edge',       icon: '⚔',  name: '修羅利刃', desc: '全軍普攻威力 +12%（可疊加）', atkMultBonus: 0.12 },
    { id: 'iron_bastion',     icon: '🛡', name: '不動如山', desc: '全軍兵力上限 +120 並立即回復 35% 兵力', maxHpBonus: 120, healPct: 0.35 },
    { id: 'pincer_master',    icon: '⚡', name: '夾擊奇兵', desc: '前+後側翼夾擊傷害 +20%・額外破盾 +1', flankBonus: 0.20, flankBreak: 1 },
    { id: 'flame_god',        icon: '🔥', name: '火神連營', desc: '火計威力 +35%・計策耗 SP -15%', fireMultBonus: 0.35, spDiscount: 0.15 },
    { id: 'morale_banner',    icon: '🚩', name: '飛信軍旗', desc: '每波開局全軍士氣 +15・突擊倍率 +15%', waveMorale: 15, critBonus: 0.15 },
    { id: 'field_medic',      icon: '🍙', name: '隨軍醫官', desc: '全員回復 55% 兵力（復活陣亡將）＋軍糧 +2', healPct: 0.55, revivePct: 0.45, rationsBonus: 2 },
    { id: 'strategist_surge', icon: '📜', name: '軍師無雙', desc: 'SP 上限 +20・每回合額外回 SP +6（立刻滿 SP）', maxSpBonus: 20, spRegen: 6, fullSp: true },
    { id: 'vanguard_break',   icon: '💥', name: '破甲先鋒', desc: '前排普攻 +15%・我軍每擊額外破盾 +1', frontAtkBonus: 0.15, extraBreak: 1 },
    { id: 'swift_horse',      icon: '🐎', name: '赤兔疾馳', desc: '單回合變換陣型不限次數・全軍受擊減傷 10%', freeFormSwitch: true, defReduction: 0.10 }
  ],

  // 提案 G：名將連戰 4 組祝福神裝共鳴（雙祝福同時持有即觸發）
  rushSynergies: [
    {
      id: 'blazing_strat',
      icon: '🔥',
      name: '爆炎連環',
      requires: ['flame_god', 'strategist_surge'],
      reqLabel: '火神連營＋軍師無雙',
      desc: '火攻額外 +25%・火攻破盾 +1',
      fireMultBonus: 0.25,
      extraFireBreak: 1
    },
    {
      id: 'crimson_breaker',
      icon: '⚔',
      name: '破軍血刃',
      requires: ['blood_edge', 'vanguard_break'],
      reqLabel: '修羅利刃＋破甲先鋒',
      desc: '全軍普攻 +15%・突擊倍率 +15%',
      atkMultBonus: 0.15,
      critBonus: 0.15
    },
    {
      id: 'gale_pincer',
      icon: '⚡',
      name: '疾風包抄',
      requires: ['pincer_master', 'swift_horse'],
      reqLabel: '夾擊奇兵＋赤兔疾馳',
      desc: '側翼夾擊 +20%・全軍受擊減傷 +10%',
      flankBonus: 0.20,
      defReduction: 0.10
    },
    {
      id: 'unyielding_feixin',
      icon: '🚩',
      name: '不屈飛信',
      requires: ['morale_banner', 'field_medic'],
      reqLabel: '飛信軍旗＋隨軍醫官',
      desc: '每回合末存活友軍自動回血 6%・士氣 +5',
      roundHealPct: 0.06,
      roundMorale: 5
    }
  ],

  // 提案 G：每週輪替名將連戰賽季詞條
  rushWeeklyMods: [
    { id: 'crimson_week',   icon: '⚔', name: '血戰之週', desc: '我軍普攻 +10%・敵將兵力 +10%', atkMultBonus: 0.10, enemyHpMult: 1.10 },
    { id: 'wildfire_week',  icon: '🔥', name: '火攻之週', desc: '火計威力 +25%・計策耗 SP -10%', fireMultBonus: 0.25, spDiscount: 0.10 },
    { id: 'iron_week',      icon: '🛡', name: '鐵壁之週', desc: '全軍受擊減傷 10%・名將護盾 +1 層', defReduction: 0.10, bonusBossShield: 1 },
    { id: 'pincer_week',    icon: '⚡', name: '包抄之週', desc: '前後排夾擊 +25%・夾擊破盾 +1', flankBonus: 0.25, flankBreak: 1 },
    { id: 'charge_week',    icon: '🚩', name: '突擊之週', desc: '突擊傷害 +20%・每波開局士氣 +10', critBonus: 0.20, waveMorale: 10 },
    { id: 'tactician_week', icon: '📜', name: '軍師之週', desc: '每回合額外回 SP +5・變陣不限次數', spRegen: 5, freeFormSwitch: true }
  ],

  // v27（Roguelite 2.0）：名將連戰波間「2 選 1 戰術抉擇事件」（高風險回報 vs 穩健整補，僅存於該輪記憶體）
  rushDilemmas: [
    {
      id: 'blood_oath',
      icon: '🔥',
      title: '軍營血誓：死戰或休養？',
      desc: '連番苦戰後飛信隊士氣高昂，前鋒請命立下破釜血誓。',
      optionA: {
        key: 'risk',
        tag: '血誓',
        label: '⚔ 立下血誓（風險）',
        desc: '存活全軍扣 18% 現有兵力 → 本輪普攻 +18%・下波開局軍氣 +35%',
        costHpPct: 0.18,
        mod: { atkMultBonus: 0.18 },
        nextWaveBondBonus: 35
      },
      optionB: {
        key: 'safe',
        tag: '休養',
        label: '🍙 焚香休整（穩健）',
        desc: '存活全軍回復 28% 兵力・全軍士氣 +12',
        healPct: 0.28,
        moraleGain: 12
      }
    },
    {
      id: 'night_raid',
      icon: '🌙',
      title: '夜襲敵營：劫糧或養銳？',
      desc: '斥候回報下一波名將輜重營守備鬆懈，可趁夜奇襲。',
      optionA: {
        key: 'risk',
        tag: '奇襲',
        label: '⚡ 夜襲輜重（風險）',
        desc: '下波主將護盾直接 -1 層・軍糧 +2（我軍全體士氣 -8）',
        moraleDelta: -8,
        rationsBonus: 2,
        nextWaveShieldBreak: 1
      },
      optionB: {
        key: 'safe',
        tag: '養銳',
        label: '📜 養精蓄銳（穩健）',
        desc: 'SP 立即全滿・存活全軍回復 22% 兵力',
        fullSp: true,
        healPct: 0.22
      }
    },
    {
      id: 'field_forge',
      icon: '⚒',
      title: '隨軍鐵匠：淬鋒或修甲？',
      desc: '軍營爐火正旺，鐵匠只來得及趕工打造一批戰備。',
      optionA: {
        key: 'risk',
        tag: '淬鋒',
        label: '🔥 急鍛破甲刃（風險）',
        desc: '消耗 1 份軍糧（無糧則扣 15 SP）→ 本輪突擊倍率 +20%・火計 +20%',
        costRationOrSp: { rations: 1, sp: 15 },
        mod: { critBonus: 0.20, fireMultBonus: 0.20 }
      },
      optionB: {
        key: 'safe',
        tag: '修甲',
        label: '🛡 加固玄鐵甲（穩健）',
        desc: '本輪全軍受擊減傷 +8%・存活全軍回復 15% 兵力',
        healPct: 0.15,
        mod: { defReduction: 0.08 }
      }
    },
    {
      id: 'scout_intel',
      icon: '🦅',
      title: '斥候密報：破陣或激軍？',
      desc: '飛信斥候摸清敵方側翼破綻，但調度軍師部署需耗費心力。',
      optionA: {
        key: 'risk',
        tag: '破綻',
        label: '⚡ 鎖定側翼弱點（風險）',
        desc: '消耗 18 SP → 本輪前後夾擊傷害 +22%・夾擊破盾 +1',
        costSp: 18,
        mod: { flankBonus: 0.22, flankBreak: 1 }
      },
      optionB: {
        key: 'safe',
        tag: '激軍',
        label: '🚩 擂鼓振軍心（穩健）',
        desc: '全軍士氣 +16・下波開局軍氣 +25%',
        moraleGain: 16,
        nextWaveBondBonus: 25
      }
    },
    {
      id: 'medic_caravan',
      icon: '🏮',
      title: '商隊偶遇：軍醫或烈酒？',
      desc: '亂世游商行經軍營，願以珍貴藥石或壯膽烈酒結交飛信隊。',
      optionA: {
        key: 'risk',
        tag: '烈酒',
        label: '🔥 豪飲壯膽酒（攻勢）',
        desc: '本輪全軍普攻 +14%・每回合額外回 SP +4（軍糧 -1 若有）',
        costRationIfAny: 1,
        mod: { atkMultBonus: 0.14, spRegen: 4 }
      },
      optionB: {
        key: 'safe',
        tag: '軍醫',
        label: '🍙 徵召隨軍醫（續航）',
        desc: '復活所有陣亡將士（40% 兵力）＋存活全軍回血 30%',
        revivePct: 0.40,
        healPct: 0.30
      }
    },
    {
      id: 'drum_pact',
      icon: '🥁',
      title: '戰鼓盟約：強襲或固本？',
      desc: '下一波強敵逼近，信提議趁敵未穩先聲奪人。',
      optionA: {
        key: 'risk',
        tag: '強襲',
        label: '💥 急行強襲陣（風險）',
        desc: '存活全軍扣 12% 兵力 → 本輪普攻 +15%・SP 上限 +15',
        costHpPct: 0.12,
        maxSpBonus: 15,
        mod: { atkMultBonus: 0.15 }
      },
      optionB: {
        key: 'safe',
        tag: '固本',
        label: '🛡 築壘固軍本（穩健）',
        desc: '全軍兵力上限 +80・軍糧 +1',
        maxHpBonus: 80,
        rationsBonus: 1
      }
    }
  ],

  // v28：無盡名將車輪戰（Boss Rush 2.0）全 4 語在地化字典（zh/ja/en/ko）
  rushI18n: {
    ui: {
      zh: {
        lobbySub: '八大名將無盡車輪戰（Roguelite 週賽同種子）',
        lobbyRules: '⚖ 統一 Lv.5 精銳武裝起跑・週賽同種子祝福＆抉擇・雙祝福湊對即覺醒「神裝共鳴」・主線存檔零污染！',
        seasonLabel: '賽季',
        weekBest: '本週最高',
        modLabel: '詞條',
        codexHead: '🏆 歷史戰績＆神裝共鳴圖鑑',
        runsLabel: '累計',
        runsUnit: '輪',
        peakLabel: '討伐',
        noneYet: '尚無',
        unlocked: '✓ 已解鎖',
        locked: '◇ 未解鎖',
        noBuildYet: '尚未留下祝福構築紀錄，立即挑戰第 1 波解鎖神裝共鳴！',
        btnStart: '🔥 開始週賽連戰 (W.1)',
        btnCert: '📸 連戰證書',
        btnCopy: '📋 複製約戰碼',
        lobbyTip: '全球同週抽到相同祝福與波間抉擇，複製連結即可發起週賽踢館！',
        copyOk: '✅ 已複製週賽連戰戰報與 ?rush= 踢館連結，快貼給好友 PK！',
        copyFallback: 'ℹ 可按「📸 連戰證書」下載圖片分享！',
        draftTitle: '🔥 第 {w} 波突破！擇 1 項戰場祝福',
        nextWave: '下一波',
        dilemmaHead: '波間軍情抉擇：',
        dilemmaBadge: '2 選 1 戰術事件',
        dilemmaDone: '✅ 已決斷',
        pickBtn: '擇此出擊',
        synergyTrigger: '✨觸發',
        synergyDescPrefix: '✨共鳴：',
        cashoutBtn: '🚪 見好就收・結算撤離',
        hudBlessing: '🔥祝福',
        resPillBuild: '🔥 祝福構築',
        resPillNone: '尚未構築祝福',
        resPillSyn: '✨共鳴',
        resPillDil: '🃏決斷'
      },
      ja: {
        lobbySub: '八大名将・無限連戦（週間同一シード）',
        lobbyRules: '⚖ 公平 Lv.5 精鋭装備開始・週間同一シードの祝福＆二択イベント・2種揃えて「神装共鳴」発動・本編セーブ無傷！',
        seasonLabel: '週間',
        weekBest: '今週最高',
        modLabel: 'ルール',
        codexHead: '🏆 戦績＆神装共鳴図鑑',
        runsLabel: '挑戦',
        runsUnit: '回',
        peakLabel: '最高討伐',
        noneYet: 'なし',
        unlocked: '✓ 解放済',
        locked: '◇ 未解放',
        noBuildYet: 'まだ祝福構築の記録がありません。第 1 波に挑んで共鳴を解放しよう！',
        btnStart: '🔥 週間連戦を開始 (W.1)',
        btnCert: '📸 戦績カード',
        btnCopy: '📋 挑戦リンク',
        lobbyTip: '同じ週は全世界で同じ祝福＆イベント抽選。リンク共有でフレンドと記録対決！',
        copyOk: '✅ 週間連戦レポートと ?rush= 挑戦リンクをコピーしました！',
        copyFallback: 'ℹ 「📸 戦績カード」から画像を保存して共有できます！',
        draftTitle: '🔥 第 {w} 波突破！戦場祝福を 1 つ選択',
        nextWave: '次の波',
        dilemmaHead: '幕間イベント：',
        dilemmaBadge: '2択戦術イベント',
        dilemmaDone: '✅ 決断済',
        pickBtn: 'これを選ぶ',
        synergyTrigger: '✨発動',
        synergyDescPrefix: '✨共鳴：',
        cashoutBtn: '🚪 ここで撤退・戦績確定',
        hudBlessing: '🔥祝福',
        resPillBuild: '🔥 祝福構築',
        resPillNone: '祝福なし',
        resPillSyn: '✨共鳴',
        resPillDil: '🃏決断'
      },
      en: {
        lobbySub: 'Endless Boss Rush 2.0 (Weekly Shared Seed)',
        lobbyRules: '⚖ Fair Lv.5 Armed Squad Start · Same weekly draft & dilemmas globally · Pair blessings for Synergies · Main save safe!',
        seasonLabel: 'Week',
        weekBest: 'Week Best',
        modLabel: 'Mod',
        codexHead: '🏆 Records & Synergy Codex',
        runsLabel: 'Runs',
        runsUnit: '',
        peakLabel: 'Peak',
        noneYet: 'None',
        unlocked: '✓ Unlocked',
        locked: '◇ Locked',
        noBuildYet: 'No build recorded yet — clear Wave 1 to draft blessings & unlock Synergies!',
        btnStart: '🔥 Start Weekly Rush (W.1)',
        btnCert: '📸 Share Card',
        btnCopy: '📋 Copy PK Link',
        lobbyTip: 'Same weekly seed gives every player the exact same drafts & dilemmas — share your link to PK!',
        copyOk: '✅ Copied Boss Rush report & ?rush= Rival PK link!',
        copyFallback: 'ℹ Tap Share Card to save and share your run!',
        draftTitle: '🔥 Wave {w} Cleared! Pick 1 Blessing',
        nextWave: 'Next',
        dilemmaHead: 'Camp Dilemma: ',
        dilemmaBadge: '2-Choice Event',
        dilemmaDone: '✅ Chosen',
        pickBtn: 'Pick',
        synergyTrigger: '✨Synergy',
        synergyDescPrefix: '✨Synergy: ',
        cashoutBtn: '🚪 Cash Out & Finish Run',
        hudBlessing: '🔥Buffs',
        resPillBuild: '🔥 Build',
        resPillNone: 'No blessings',
        resPillSyn: '✨Synergy',
        resPillDil: '🃏Oath'
      },
      ko: {
        lobbySub: '무한 명장 보스러시 2.0 (주간 동일 시드)',
        lobbyRules: '⚖ 공정 Lv.5 정예 무장 출발 · 주간 동일 축복＆이택 이벤트 · 조합 시「신장 공명」발동 · 본편 세이브 무손실!',
        seasonLabel: '주간',
        weekBest: '주간 최고',
        modLabel: '규칙',
        codexHead: '🏆 기록 및 신장 공명 도감',
        runsLabel: '도전',
        runsUnit: '회',
        peakLabel: '최고 토벌',
        noneYet: '없음',
        unlocked: '✓ 해금',
        locked: '◇ 미해금',
        noBuildYet: '아직 축복 기록이 없습니다. 1파를 돌파해 공명을 해금하세요!',
        btnStart: '🔥 주간 보스러시 시작 (W.1)',
        btnCert: '📸 전적 카드',
        btnCopy: '📋 도전 링크',
        lobbyTip: '같은 주에는 전 세계 동일 축복·이벤트가 등장! 링크를 공유해 친구와 대결하세요!',
        copyOk: '✅ 보스러시 전보와 ?rush= 도전 링크가 복사되었습니다!',
        copyFallback: 'ℹ 전적 카드 버튼으로 이미지를 저장해 공유할 수 있습니다!',
        draftTitle: '🔥 {w}파 돌파! 전장 축복 1개 선택',
        nextWave: '다음 웨이브',
        dilemmaHead: '막간 군정 결단: ',
        dilemmaBadge: '양자택일 이벤트',
        dilemmaDone: '✅ 결단 완료',
        pickBtn: '선택 출격',
        synergyTrigger: '✨공명',
        synergyDescPrefix: '✨공명: ',
        cashoutBtn: '🚪 여기서 결산 및 철수',
        hudBlessing: '🔥축복',
        resPillBuild: '🔥 축복 구축',
        resPillNone: '축복 없음',
        resPillSyn: '✨공명',
        resPillDil: '🃏결단'
      }
    },
    blessings: {
      ja: {
        blood_edge:       { name: '修羅の刃', desc: '全軍通常攻撃 +12%（重複可）' },
        iron_bastion:     { name: '不動如山', desc: '最大兵力 +120・即時 35% 回復' },
        pincer_master:    { name: '挟撃奇兵', desc: '前後挟撃ダメ +20%・追加破盾 +1' },
        flame_god:        { name: '火神連営', desc: '火計威力 +35%・計略消費SP -15%' },
        morale_banner:    { name: '飛信軍旗', desc: '各波開幕士気 +15・突撃倍率 +15%' },
        field_medic:      { name: '従軍医官', desc: '全員 55% 回復（戦闘不能復活）＋兵糧 +2' },
        strategist_surge: { name: '軍師無双', desc: '最大SP +20・毎ターンSP +6（即時全回復）' },
        vanguard_break:   { name: '破甲先鋒', desc: '前衛攻撃 +15%・攻撃毎に追加破盾 +1' },
        swift_horse:      { name: '赤兎疾駆', desc: '陣形変更回数無制限・被ダメ -10%' }
      },
      en: {
        blood_edge:       { name: 'Asura Blade', desc: 'Allies Normal ATK +12% (stackable)' },
        iron_bastion:     { name: 'Iron Bastion', desc: 'Max HP +120 & heal 35% immediately' },
        pincer_master:    { name: 'Pincer Ambush', desc: 'Flank DMG +20% & +1 Shield Break' },
        flame_god:        { name: 'Blaze Camp', desc: 'Fire Tactic +35% & SP cost -15%' },
        morale_banner:    { name: 'Hi Shin Banner', desc: '+15 Morale per wave & Crit DMG +15%' },
        field_medic:      { name: 'Field Medic', desc: 'Heal 55% HP (revive KO allies) & Rations +2' },
        strategist_surge: { name: 'Master Tactician', desc: 'Max SP +20, +6 SP/turn & refill SP now' },
        vanguard_break:   { name: 'Armor Breaker', desc: 'Front-line ATK +15% & +1 Shield Break/hit' },
        swift_horse:      { name: 'Red Hare Dash', desc: 'Unlimited formation shifts & -10% DMG taken' }
      },
      ko: {
        blood_edge:       { name: '수라의 칼날', desc: '아군 일반 공격 +12% (중첩 가능)' },
        iron_bastion:     { name: '부동여산', desc: '최대 병력 +120 및 즉시 35% 회복' },
        pincer_master:    { name: '협공 기병', desc: '전후 협공 피해 +20% · 추가 파방 +1' },
        flame_god:        { name: '화신 연영', desc: '화계 위력 +35% · 계략 SP 소모 -15%' },
        morale_banner:    { name: '비신 군기', desc: '매 웨이브 사기 +15 · 돌격 배율 +15%' },
        field_medic:      { name: '종군 의관', desc: '전원 55% 회복 (전투불능 부활) + 군량 +2' },
        strategist_surge: { name: '군사 무쌍', desc: '최대 SP +20 · 매 턴 SP +6 (즉시 완충)' },
        vanguard_break:   { name: '파갑 선봉', desc: '전열 공격 +15% · 공격마다 추가 파방 +1' },
        swift_horse:      { name: '적토 질주', desc: '진형 변경 무제한 · 받는 피해 -10%' }
      }
    },
    synergies: {
      ja: {
        blazing_strat:    { name: '爆炎連環', reqLabel: '火神連営＋軍師無双', desc: '火計さらに +25%・火計破盾 +1' },
        crimson_breaker:  { name: '破軍血刃', reqLabel: '修羅の刃＋破甲先鋒', desc: '全軍通常攻撃 +15%・突撃倍率 +15%' },
        gale_pincer:      { name: '疾風包囲', reqLabel: '挟撃奇兵＋赤兎疾駆', desc: '挟撃ダメ +20%・被ダメ軽減 +10%' },
        unyielding_feixin:{ name: '不屈飛信', reqLabel: '飛信軍旗＋従軍医官', desc: '毎ターン終了時 兵力 6% 回復・士気 +5' }
      },
      en: {
        blazing_strat:    { name: 'Inferno Chain', reqLabel: 'Blaze Camp + Master Tactician', desc: 'Fire DMG +25% & Fire Shield Break +1' },
        crimson_breaker:  { name: 'Blood Shatter', reqLabel: 'Asura Blade + Armor Breaker', desc: 'Allies Normal ATK +15% & Crit DMG +15%' },
        gale_pincer:      { name: 'Gale Pincer', reqLabel: 'Pincer Ambush + Red Hare Dash', desc: 'Flank DMG +20% & DMG Taken -10%' },
        unyielding_feixin:{ name: 'Unyielding Hi Shin', reqLabel: 'Hi Shin Banner + Field Medic', desc: 'End of turn: Heal 6% HP & Morale +5' }
      },
      ko: {
        blazing_strat:    { name: '폭염 연환', reqLabel: '화신 연영 + 군사 무쌍', desc: '화계 추가 +25% · 화계 파방 +1' },
        crimson_breaker:  { name: '파군 혈인', reqLabel: '수라의 칼날 + 파갑 선봉', desc: '아군 일반 공격 +15% · 돌격 배율 +15%' },
        gale_pincer:      { name: '질풍 포위', reqLabel: '협공 기병 + 적토 질주', desc: '협공 피해 +20% · 받는 피해 -10%' },
        unyielding_feixin:{ name: '불굴 비신', reqLabel: '비신 군기 + 종군 의관', desc: '매 턴 종료 시 생존 아군 6% 회복 · 사기 +5' }
      }
    },
    weekly: {
      ja: {
        crimson_week:   { name: '血戦の週', desc: '味方通常攻撃 +10%・敵将兵力 +10%' },
        wildfire_week:  { name: '火攻の週', desc: '火計威力 +25%・計略消費SP -10%' },
        iron_week:      { name: '鉄壁の週', desc: '味方被ダメ -10%・名将シールド +1 層' },
        pincer_week:    { name: '挟撃の週', desc: '前後挟撃 +25%・挟撃破盾 +1' },
        charge_week:    { name: '突撃の週', desc: '突撃ダメ +20%・各波開幕士気 +10' },
        tactician_week: { name: '軍師の週', desc: '毎ターンSP +5・陣形変更無制限' }
      },
      en: {
        crimson_week:   { name: 'Blood Week', desc: 'Ally Normal ATK +10% · Enemy Boss HP +10%' },
        wildfire_week:  { name: 'Wildfire Week', desc: 'Fire DMG +25% · Tactic SP cost -10%' },
        iron_week:      { name: 'Iron Wall Week', desc: 'Ally DMG Taken -10% · Boss Shield +1' },
        pincer_week:    { name: 'Pincer Week', desc: 'Flank DMG +25% · Flank Shield Break +1' },
        charge_week:    { name: 'Charge Week', desc: 'Crit DMG +20% · +10 Start Morale/wave' },
        tactician_week: { name: 'Tactician Week', desc: '+5 SP/turn · Unlimited formation shifts' }
      },
      ko: {
        crimson_week:   { name: '혈전의 주', desc: '아군 일반 공격 +10% · 적장 병력 +10%' },
        wildfire_week:  { name: '화공의 주', desc: '화계 위력 +25% · 계략 SP 소모 -10%' },
        iron_week:      { name: '철벽의 주', desc: '아군 받는 피해 -10% · 보스 실드 +1' },
        pincer_week:    { name: '포위의 주', desc: '전후 협공 +25% · 협공 파방 +1' },
        charge_week:    { name: '돌격의 주', desc: '돌격 피해 +20% · 웨이브 시작 사기 +10' },
        tactician_week: { name: '군사의 주', desc: '매 턴 SP +5 · 진형 변경 무제한' }
      }
    },
    dilemmas: {
      ja: {
        blood_oath:    { title: '軍営血誓：決死か休養か？', desc: '連戦を経て士気が高まる前衛が血誓を願い出た。', aTag: '血誓', aLabel: '⚔ 血誓を結ぶ（リスク）', aDesc: '現兵力 -18% → 本挑戦中 攻撃 +18%・次波開幕軍気 +35%', bTag: '休養', bLabel: '🍙 陣中で休養（安定）', bDesc: '生存全員 28% 回復・士気 +12' },
        night_raid:    { title: '夜襲奇襲：兵糧奪取か温存か？', desc: '次波の敵輜重営に隙あり。奇襲をかけるか？', aTag: '奇襲', aLabel: '⚡ 輜重を夜襲（リスク）', aDesc: '次波敵将シールド -1 層・兵糧 +2（味方士気 -8）', bTag: '温存', bLabel: '📜 英気を養う（安定）', bDesc: 'SP 全回復・生存全員 22% 回復' },
        field_forge:   { title: '従軍鍛冶：研刃か修甲か？', desc: '炉火が燃え盛る。鍛冶師は一組しか仕上げられない。', aTag: '研刃', aLabel: '🔥 破甲刃を急鍛（リスク）', aDesc: '兵糧 1 消費（無ければ SP-15）→ 突撃 +20%・火計 +20%', bTag: '修甲', bLabel: '🛡 玄鉄甲を補強（安定）', bDesc: '本挑戦中 被ダメ軽減 +8%・全員 15% 回復' },
        scout_intel:   { title: '斥候密報：弱点看破か鼓舞か？', desc: '敵側翼の綻びを発見したが軍師の調整が必要だ。', aTag: '看破', aLabel: '⚡ 側翼弱点を突く（リスク）', aDesc: 'SP -18 → 本挑戦中 挟撃 +22%・挟撃破盾 +1', bTag: '鼓舞', bLabel: '🚩 戦鼓で士気高揚（安定）', bDesc: '全軍士気 +16・次波開幕軍気 +25%' },
        medic_caravan: { title: '行商遭遇：軍医か烈酒か？', desc: '乱世の隊商が秘薬か烈酒のいずれかを譲るという。', aTag: '烈酒', aLabel: '🔥 烈酒で奮起（攻勢）', aDesc: '本挑戦中 攻撃 +14%・毎ターンSP +4（兵糧 -1 あれば）', bTag: '軍医', bLabel: '🍙 従軍医を徴用（回復）', bDesc: '戦闘不能を 40% で復活＋生存全員 30% 回復' },
        drum_pact:     { title: '戦鼓盟約：強行軍か固本か？', desc: '強敵迫る。先手を打つか基盤を固めるか。', aTag: '強襲', aLabel: '💥 急行強襲陣（リスク）', aDesc: '現兵力 -12% → 本挑戦中 攻撃 +15%・最大SP +15', bTag: '固本', bLabel: '🛡 陣地を固める（安定）', bDesc: '最大兵力 +80・兵糧 +1' }
      },
      en: {
        blood_oath:    { title: 'Blood Oath: All-In or Rest?', desc: 'Your vanguard offers a fierce blood oath before the next boss.', aTag: 'Oath', aLabel: '⚔ Swear Blood Oath (Risk)', aDesc: '-18% current HP → +18% ATK all run & +35% Bond next wave', bTag: 'Rest', bLabel: '🍙 Camp Rest (Safe)', bDesc: 'Heal surviving allies +28% HP & +12 Morale' },
        night_raid:    { title: 'Night Raid: Ambush or Regroup?', desc: 'Scouts spotted an opening in the enemy supply camp.', aTag: 'Raid', aLabel: '⚡ Raid Supplies (Risk)', aDesc: 'Next Boss Shield -1 layer & Rations +2 (Allies Morale -8)', bTag: 'Regroup', bLabel: '📜 Regroup (Safe)', bDesc: 'Refill SP to full & heal surviving allies +22% HP' },
        field_forge:   { title: 'Field Forge: Hone or Reinforce?', desc: 'Only enough coals remain for one urgent battlefield upgrade.', aTag: 'Forge', aLabel: '🔥 Temper Blades (Risk)', aDesc: 'Spend 1 Ration (or 15 SP) → Crit +20% & Fire +20% all run', bTag: 'Armor', bLabel: '🛡 Reinforce Armor (Safe)', bDesc: 'DMG Taken -8% all run & heal +15% HP' },
        scout_intel:   { title: 'Scout Report: Exploit or Rally?', desc: 'Scouts mapped enemy flank gaps, requiring heavy planning.', aTag: 'Flank', aLabel: '⚡ Exploit Flanks (Risk)', aDesc: 'Spend 18 SP → Flank DMG +22% & Flank Break +1 all run', bTag: 'Rally', bLabel: '🚩 Rally Drums (Safe)', bDesc: 'Allies Morale +16 & +25% Bond next wave' },
        medic_caravan: { title: 'Wandering Caravan: Wine or Medic?', desc: 'A wartime merchant offers bold war-wine or battlefield medicine.', aTag: 'Wine', aLabel: '🔥 Drink War-Wine (Aggro)', aDesc: '+14% ATK & +4 SP/turn all run (-1 Ration if held)', bTag: 'Medic', bLabel: '🍙 Hire Medics (Sustain)', bDesc: 'Revive all KO allies at 40% HP & heal living +30% HP' },
        drum_pact:     { title: 'War Drum Pact: Blitz or Fortify?', desc: 'A stronger general approaches. Strike fast or dig in?', aTag: 'Blitz', aLabel: '💥 Forced March (Risk)', aDesc: '-12% current HP → +15% ATK & Max SP +15 all run', bTag: 'Fortify', bLabel: '🛡 Fortify Camp (Safe)', bDesc: 'Allies Max HP +80 & Rations +1' }
      },
      ko: {
        blood_oath:    { title: '군영 혈서: 결사전인가 휴식인가?', desc: '연전 끝에 선봉이 결사의 혈서를 청했습니다.', aTag: '혈서', aLabel: '⚔ 혈서 결의 (리스크)', aDesc: '현재 병력 -18% → 공격 +18% · 다음 웨이브 군기 +35%', bTag: '휴식', bLabel: '🍙 진영 휴식 (안정)', bDesc: '생존 아군 28% 회복 · 사기 +12' },
        night_raid:    { title: '야습 기습: 군량 탈취인가 정비인가?', desc: '척후가 다음 적장 보급대의 빈틈을 포착했습니다.', aTag: '기습', aLabel: '⚡ 보급대 야습 (리스크)', aDesc: '다음 보스 실드 -1층 · 군량 +2 (아군 사기 -8)', bTag: '정비', bLabel: '📜 재정비 (안정)', bDesc: 'SP 완전 회복 · 생존 아군 22% 회복' },
        field_forge:   { title: '종군 대장간: 연마인가 보강인가?', desc: '화로에 남은 시간은 장비 한 벌분뿐입니다.', aTag: '연마', aLabel: '🔥 파갑도 급조 (리스크)', aDesc: '군량 1 소모 (없으면 SP-15) → 돌격 +20% · 화계 +20%', bTag: '보강', bLabel: '🛡 현철갑 보강 (안정)', bDesc: '받는 피해 -8% · 생존 아군 15% 회복' },
        scout_intel:   { title: '척후 밀보: 측면 간파인가 고무인가?', desc: '적 측면 허점을 찾았으나 군사의 배치가 필요합니다.', aTag: '간파', aLabel: '⚡ 측면 약점 공략 (리스크)', aDesc: 'SP -18 → 전후 협공 +22% · 협공 파방 +1', bTag: '고무', bLabel: '🚩 전고 사기 진작 (안정)', bDesc: '아군 사기 +16 · 다음 웨이브 군기 +25%' },
        medic_caravan: { title: '상단 조우: 군의인가 독주인가?', desc: '난세의 행상이 영약 또는 독주를 내놓았습니다.', aTag: '독주', aLabel: '🔥 호쾌한 독주 (공세)', aDesc: '아군 공격 +14% · 매 턴 SP +4 (군량 -1 보유 시)', bTag: '군의', bLabel: '🍙 종군 의관 영입 (지속)', bDesc: '전투불능 아군 40% 부활 + 생존 아군 30% 회복' },
        drum_pact:     { title: '전고 맹약: 강습인가 축성인가?', desc: '강적이 다가옵니다. 선제 강습할지 본진을 다질지 선택하세요.', aTag: '강습', aLabel: '💥 급행 강습진 (리스크)', aDesc: '현재 병력 -12% → 공격 +15% · 최대 SP +15', bTag: '축성', bLabel: '🛡 본진 보강 (안정)', bDesc: '최대 병력 +80 · 군량 +1' }
      }
    }
  },

  // 輕量天氣系統 MVP（4 種天氣：僅存於戰鬥記憶體，絕不污染永久存檔）
  weathers: {
    clear: {
      id: 'clear', icon: '☀',
      labels: { zh: '晴', ja: '晴', en: 'Clear', ko: '맑음' },
      desc: '天清氣朗，火計、水計、回血與突擊皆為標準倍率',
      fireMult: 1, waterMult: 1, healMult: 1, tacticMult: 1, chargeChanceBonus: 0, critDmgBonus: 0, extraFireBreak: 0, extraWaterBreak: 0, extraDispelBreak: 0
    },
    rain: {
      id: 'rain', icon: '🌧',
      labels: { zh: '暴雨', ja: '豪雨', en: 'Rain', ko: '폭우' },
      desc: '火攻 -22%・水計 +35%（破盾+1）・激勵回血 +20%・解策破盾 +1（火弱水強）',
      fireMult: 0.78, waterMult: 1.35, healMult: 1.20, tacticMult: 1, chargeChanceBonus: 0, critDmgBonus: 0, extraFireBreak: 0, extraWaterBreak: 1, extraDispelBreak: 1
    },
    fog: {
      id: 'fog', icon: '🌫',
      labels: { zh: '濃霧', ja: '濃霧', en: 'Fog', ko: '짙은안개' },
      desc: '計策威力 -12%・高士氣突擊率 +12%／暴傷 +15%',
      fireMult: 1, waterMult: 1, healMult: 1, tacticMult: 0.88, chargeChanceBonus: 0.12, critDmgBonus: 0.15, extraFireBreak: 0, extraWaterBreak: 0, extraDispelBreak: 0
    },
    gale: {
      id: 'gale', icon: '🌪',
      labels: { zh: '強風', ja: '強風', en: 'Gale', ko: '강풍' },
      desc: '火勢借風 +25%・火攻額外破盾 +1（火強）',
      fireMult: 1.25, waterMult: 1, healMult: 1, tacticMult: 1, chargeChanceBonus: 0, critDmgBonus: 0, extraFireBreak: 1, extraWaterBreak: 0, extraDispelBreak: 0
    }
  },
  chapterDefaultWeather: {
    ch1: 'clear', ch2: 'fog', ch3: 'rain', ch4: 'gale',
    ch5: 'clear', ch6: 'fog', ch7: 'rain', ch8: 'gale'
  },

  // 提案 I：羈絆連攜必殺技（4 組經典雙人合體技，軍氣 100% 觸發，必破 2 盾並可斷招）
  bondCombos: [
    {
      id: 'shin_ouki',
      icon: '👑',
      name: '天下大將軍・鉾影繼承',
      partners: ['shin', 'ouki'],
      requireIds: ['shin', 'ouki'],
      shout: '繼承這把大矛・直取天下！',
      desc: '鎖定主目標 2.35× 斬擊＋全體餘波 0.9×・破盾 +2・必斷蓄力・全軍士氣 +15',
      mode: 'splash_all',
      mainMult: 2.35,
      splashMult: 0.9,
      breakTicks: 2,
      teamMorale: 15,
      theme: 'dual'
    },
    {
      id: 'shin_kyokai',
      icon: '⚡',
      name: '飛信雙閃・巫舞破軍',
      partners: ['shin', 'kyokai'],
      requireIds: ['shin', 'kyokai'],
      shout: '雙刃齊鳴・一閃破陣！',
      desc: '對鎖定敵將 2.25× 雙武合擊（無視陣型減傷）・破盾 +2・必斷蓄力・雙方士氣 +12',
      mode: 'single_pierce',
      mainMult: 2.25,
      breakTicks: 2,
      teamMorale: 12,
      theme: 'dual'
    },
    {
      id: 'shin_karyoten',
      icon: '🔥',
      name: '奇策火襲・飛信包抄',
      partners: ['shin', 'karyoten'],
      requireIds: ['shin'],
      shout: '火勢借風・一舉破陣！',
      desc: '火計＋包抄橫掃最多 3 名敵軍（享強風/暗寶火威）・破敵陣＋破盾 +2・必斷蓄力・回 SP +15',
      mode: 'fire_aoe3',
      mainMult: 1.55,
      breakTicks: 2,
      spGain: 15,
      clearFormation: true,
      theme: 'fire'
    },
    {
      id: 'feixin_vanguard',
      icon: '🚩',
      name: '伍長死戰・飛信突圍',
      partners: ['shin', 'en'],
      requireIds: [],
      minLiving: 2,
      shout: '飛信隊一個都不能少・突圍！',
      desc: '聯手強擊 1.9×・破盾 +2・必斷蓄力・全軍回復 15% 兵力＋士氣 +12',
      mode: 'strike_heal',
      mainMult: 1.9,
      breakTicks: 2,
      healPct: 0.15,
      teamMorale: 12,
      theme: 'dual'
    }
  ],

  // 提案 K：8 枚可收集／配戴大將軍稱號印章（寫入 tstd_feixin_v1_meta，不新增鍵名）
  titles: [
    { id: 'shakan_breaker', icon: '⚔', name: '蛇甘破軍', desc: '通關第一章「蛇甘平原」', color: '#ffd84d' },
    { id: 'wuzhang_sage',   icon: '👑', name: '五丈破陣', desc: '通關第八章洛陽終戰（天下一統）', color: '#ff6b4a' },
    { id: 'flawless_god',   icon: '🛡', name: '零陣亡戰神', desc: '以全軍無陣亡（0 KO）贏得一場正式戰役或連戰', color: '#4de3ff' },
    { id: 'bond_general',   icon: '💥', name: '羈絆雙璧', desc: '戰鬥中施放至少 1 次「羈絆連攜必殺技」', color: '#ff9436' },
    { id: 'tactic_breaker', icon: '⚡', name: '破勢神算', desc: '成功打斷敵將蓄力大招（斷招反制）', color: '#54f078' },
    { id: 'rush_veteran',   icon: '🔥', name: '連戰豪傑', desc: '無盡名將車輪戰連破第 3 波以上（W.3+）', color: '#ff7070' },
    { id: 'relic_collector',    icon: '🎒', name: '暗寶宗師', desc: '累計尋獲 10 件以上戰國暗寶', color: '#c7a4ff' },
    { id: 'mvp_commander',      icon: '🏆', name: '飛信軍魂', desc: '累計獲得 3 場勝利並獲評本戰 MVP', color: '#ffe57f' },
    { id: 'daily_streak_3',     icon: '🔥', name: '試煉三連冠', desc: '連續 3 天通關「每日戰國試煉」', color: '#ffad4d' },
    { id: 'daily_streak_7',     icon: '🌟', name: '百戰七日魂', desc: '連續 7 天通關「每日戰國試煉」', color: '#6ef5ff' },
    { id: 'daily_shura_master', icon: '👹', name: '修羅破軍者', desc: '以純手動攻克「🔥 修羅試煉」', color: '#ff5c5c' },
    { id: 'six_generals_lord',  icon: '👑', name: '六將無雙', desc: '攻克「六將終局討伐」全部 3 試煉（Lv.12/16/20）', color: '#ffd84d' }
  ],

  // 提案 M＋S5＋Q2：v24 四語全球完全體（涵蓋連攜技／敵意圖／MVP／稱號／演武／軍營7分頁／分享卡／一騎討2.0／3v3車輪戰）
  v23I18n: {
    zh: {
      btnClose: '✕ 關閉',
      hubTitle: '飛信隊軍營・圖鑑與設定',
      hubTabs: { campaign: '🗺 戰役', squad: '⚔ 編隊', drill: '🎯 演武', codex: '📜 圖鑑', stickers: '🏅 貼紙', settings: '⚙ 設定', manual: '📖 說明' },
      bondBtn: '💥連攜',
      bondReady: 'MAX!',
      bondDrawerTitle: '💥 羈絆連攜必殺技',
      bondDrawerSub: '必破 2 層護盾・直斷敵軍蓄力大招',
      bondFire: '🔥 發動',
      bondEmpty: '尚無可用連攜組合（需至少 2 名存活將領）。',
      bossSlainStamp: '討取！',
      bossSlainSub: '討伐成功！',
      mvpLabel: '本戰 MVP：',
      mvpUnlockedPrefix: '🎖 新稱號解鎖：',
      mvpUnlockedSuffix: '（可於軍營「編隊」配戴印章）',
      mvpFlawless: '💎 全員滿血無損全勝！',
      mvpZeroKo: '🛡 全員存活全勝（零陣亡）！',
      mvpStats: { dmg: '輸出', brk: '破盾', itr: '斷招', heal: '救援', kill: '擊破', fallback: '全軍協同作戰' },
      shareTitle: '📸 16-BIT 飛信隊戰報卡',
      shareModeCert: '🏅 軍功證書',
      shareModeHighlight: '⚡ 本戰高光卡',
      shareDownload: '💾 下載圖檔',
      shareCopy: '📋 複製戰報',
      shareNative: '📤 一鍵分享',
      shareVariantMain: '↻ 主文案',
      shareVariantAlt: '↻ 副文案',
      shareStatusHighlight: '⚡ 本戰高光戰報卡已生成！可切換四語、切換軍功證書或一鍵下載分享！',
      shareStatusRush: '🔥 無盡名將連戰專屬證書已生成！可切換四語、下載 PNG 或複製流派戰報！',
      shareStatusDaily: '每日試煉專屬證書已生成！可切換四語、下載 PNG 或複製不劇透約戰文！',
      shareStatusCert: '可切換四語／主副文案，一鍵下載戰報圖或複製貼給好友！',
      shareDownloaded: '✅ 已下載 16-bit 戰報圖，快傳給親友炫耀戰功！',
      shareCopied: '✅ 已複製多語戰報文與約戰連結，可直接貼到 LINE／Discord！',
      shareCopiedFallback: 'ℹ 已準備戰報卡，可直接按「下載圖檔」分享！',
      shareNativeOk: '✅ 已開啟系統分享！',
      shareNativeCombo: '✅ 已下載戰報圖並複製戰報文，直接貼給好友挑戰吧！',
      resultShareBtn: '📸 本戰高光戰報卡',
      highlightTitle: '本戰高光戰報',
      highlightSub: 'TACTICAL HIGHLIGHT',
      highlightMetrics: ['本戰總傷害', '斷招 / 破盾', '羈絆連攜', '存活將士'],
      highlightMomentsLabel: '高光戰術時刻',
      highlightEmpty: '穩紮穩打奪下勝利！善用斷招、夾擊與連攜寫下傳奇！',
      drillTab: '🎯 演武',
      drillArchery: '🏹 百步穿楊',
      drillArcherySub: '15秒 5 箭抓紅心',
      drillDrum: '🥁 疾風戰鼓',
      drillDrumSub: '15秒三軌擊鼓節奏',
      drillScore: '分數',
      drillTime: '剩餘',
      drillBest: '最高',
      drillArrowUnit: '箭',
      drillShootBtn: '🏹 放箭射擊！（Space / 點擊）',
      drillPads: ['🥁 左鼓 (A/1)', '🥁 中鼓 (S/2)', '🥁 右鼓 (D/3)'],
      drillStart: '▶ 開始 15 秒演武',
      drillRestart: '↻ 重新開始 15 秒演武',
      drillGoalHint: '70 分達標：下戰享士氣 +10、開局軍氣 +20%！',
      drillHintArchery: '🎯 瞄準中央紅心放箭！（空白鍵／點擊）',
      drillHintDrum: '🥁 鼓點落至金線時擊鼓！（A/S/D 或 1/2/3）',
      drillBull: '紅心百步穿楊！',
      drillInner: '內環命中！',
      drillOuter: '外環命中',
      drillMiss: '落空',
      drillNewBest: '・新紀錄！',
      drillStatsFmt: '累計演武達標：{clears} 次 ｜ 🗺 Ch.2–8 旅將奇遇已結識：{trav}/7 位',
      drillPass: '演武達標！下戰開局士氣+10・軍氣+20%',
      drillFail: '尚未達 70 分門檻，再練一局！',
      drillBuffActive: '下戰熱身加持就緒（開局士氣+10・軍氣+20%）',
      travelerBadge: '★ 神祕旅將奇遇',
      travelerSpar: '⚔ 切磋實戰（兵力無損）',
      travelerStudy: '📜 請益兵法（回血＋熱身）',
      travelerStudied: '✓ 本章已請益（切磋勝出仍享熱身）',
      travelerStudiedBadge: '✓ 本章已請益',
      travelerLeave: '拱手暫別',
      stageSpar: '旅將切磋',
      stageDaily: '每日試煉',
      stageAmbush: '伏兵戰',
      stageBoss: '隘口戰',
      stageElite: '精銳戰',
      factionSpar: '神祕旅將',
      factionRush: '連戰名將軍',
      factionDaily: '試煉敵軍',
      factionWei: '魏軍',
      lockHint: '點選鎖定',
      resultRetrySpar: '⚔ 再次切磋',
      duelTitle: '⚔ 一騎討',
      duelPvpTitle: '⚔ 雙人一騎討',
      duel3v3Title: '⚔ 3v3 車輪對決',
      duelAllyRole: '我將',
      duelEnemyRole: '敵將',
      duelCancel: '✕ 取消',
      duelEnd: '✕ 結束',
      duelWait: '待命',
      duelPrevPrefix: '上一合：',
      duelStrTag: '武',
      duelWinDotLabel: '勝',
      duelKoTag: 'KO 決勝',
      duelOverTag: '勝負已分',
      duelRoundFmt: '第 {r} / {max} 合',
      duelRulesHint: '猛攻破守勢 ・ 守勢剋突刺 ・ 突刺剋猛攻',
      duelFinishBattle: '結束單挑・回寫戰場',
      duelFinishPvp: '結束雙人對決・返回',
      duelClashIdle: '請擇一招式（出招前可按右上取消）・先勝兩合或歸零決勝',
      duelTurnP1Fmt: '【輪到 1P {name}】請暗中選擇本合招式！',
      duelTurnP2Fmt: '【輪到 2P {name}】請選擇招式正面交鋒！',
      duelWinFmt: '{side}得勢！【{winMove}】壓制【{loseMove}】',
      duelLoseFmt: '{side}佔優！【{winMove}】克制【{loseMove}】',
      duelDrawFmt: '兵刃相交！【{move}】對撞，雙方互損！',
      duelResWinBattleFmt: '★ 一騎討勝利{ko}！{ally} 擊潰 {enemy}！',
      duelResLoseBattleFmt: '✕ 一騎討敗陣{ko}！{ally} 不敵 {enemy}…',
      duelResWinPvpFmt: '★ 1P {ally} 獲勝{ko}！',
      duelResLosePvpFmt: '★ 2P {enemy} 獲勝{ko}！',
      duelResDraw: '＝ 旗鼓相當！雙方各退一步，平手收場',
      duelMoves: {
        heavy: { name: '猛攻', sub: '破守勢' },
        guard: { name: '守勢', sub: '剋突刺' },
        thrust: { name: '突刺', sub: '剋猛攻' }
      },
      duelPassBadgeFmt: '🤝 第 {r} 合・親子／好友交接',
      duelPassTitleFmt: '[密] 1P {name} 已密選招式！',
      duelPassDescFmt: '請把畫面交給 2P（{name}），別偷看喔！準備好後按下按鈕出招！',
      duelPassWaitFmt: '請遞給 2P（{name}）…',
      duelPassReadyFmt: '▸ 我是 2P（{name}）・開始選招',
      pvpSetupTitle: '雙人單挑 ／ 好友軍團約戰',
      pvpTabHotseat: '🔥 同機雙人單挑',
      pvpTabCode: '🤝 6字軍團約戰碼',
      pvpFormat1v1: '🔥 1v1 單挑（三戰兩勝）',
      pvpFormat3v3: '🏆 3v3 車輪戰（先鋒→大將）',
      pvpDesc1v1: '同一支手機／平板輪流密選招式！1P 選完後自動遮罩交給 2P，三戰兩勝定天下！',
      pvpDesc3v3: '各選 3 位武將依序出戰（先鋒→副將→大將）！勝者帶殘血＋喘息回復續戰下一將！',
      pvpP1Pick1v1: '1P 選擇武將',
      pvpP2Pick1v1: '2P 選擇武將',
      pvpP1Pick3v3: '1P 挑選 3 將（出場序）',
      pvpP2Pick3v3: '2P 挑選 3 將（出場序）',
      pvpLaunch1v1: '⚔ 開始 1v1 雙人一騎討！',
      pvpLaunch3v3: '🏆 開始 3v3 車輪對決！',
      pvpNeed3: '請雙方各選滿 3 位武將',
      intents: {
        charge: '💢蓄力斬!',
        fortify: '🛡結陣',
        focus: '🎯瞄',
        strike: '⚔襲',
        stunned: '💫斷招!'
      },
      bondCombos: {
        shin_ouki: { name: '天下大將軍・鉾影繼承', shout: '繼承這把大矛・直取天下！', desc: '主目標 2.35×＋餘波 0.9×・破盾 +2・必斷蓄力・士氣 +15' },
        shin_kyokai: { name: '飛信雙閃・巫舞破軍', shout: '雙刃齊鳴・一閃破陣！', desc: '主目標 2.25×（無視陣型減傷）・破盾 +2・必斷蓄力・士氣 +12' },
        shin_karyoten: { name: '奇策火襲・飛信包抄', shout: '火勢借風・一舉破陣！', desc: '火計橫掃最多 3 敵・破敵陣＋破盾 +2・必斷蓄力・回 SP +15' },
        feixin_vanguard: { name: '伍長死戰・飛信突圍', shout: '飛信隊一個都不能少・突圍！', desc: '聯手強擊 1.9×・破盾 +2・必斷蓄力・全軍回血 15%＋士氣 +12' }
      },
      titles: {
        shakan_breaker: { name: '蛇甘破軍', desc: '通關第一章「蛇甘平原」' },
        wuzhang_sage: { name: '五丈破陣', desc: '通關第八章洛陽終戰（天下一統）' },
        flawless_god: { name: '零陣亡戰神', desc: '以全軍無陣亡（0 KO）贏得一場正式戰役或連戰' },
        bond_general: { name: '羈絆雙璧', desc: '戰鬥中施放至少 1 次「羈絆連攜必殺技」' },
        tactic_breaker: { name: '破勢神算', desc: '成功打斷敵將蓄力大招（斷招反制）' },
        rush_veteran: { name: '連戰豪傑', desc: '無盡名將車輪戰連破第 3 波以上（W.3+）' },
        relic_collector: { name: '暗寶宗師', desc: '累計尋獲 10 件以上戰國暗寶' },
        mvp_commander: { name: '飛信軍魂', desc: '累計獲得 3 場勝利並獲評本戰 MVP' },
        daily_streak_3: { name: '試煉三連冠', desc: '連續 3 天通關「每日戰國試煉」' },
        daily_streak_7: { name: '百戰七日魂', desc: '連續 7 天通關「每日戰國試煉」' },
        daily_shura_master: { name: '修羅破軍者', desc: '以純手動攻克「🔥 修羅試煉」' },
        six_generals_lord: { name: '六將無雙', desc: '攻克「六將終局討伐」全部 3 試煉（Lv.12/16/20）' }
      }
    },
    ja: {
      btnClose: '✕ 閉じる',
      hubTitle: '飛信隊軍営・図鑑と設定',
      hubTabs: { campaign: '🗺 戦役', squad: '⚔ 編隊', drill: '🎯 演武', codex: '📜 図鑑', stickers: '🏅 勲章', settings: '⚙ 設定', manual: '📖 指南' },
      bondBtn: '💥連撃',
      bondReady: 'MAX!',
      bondDrawerTitle: '💥 絆連撃奥義',
      bondDrawerSub: '鉄壁2層破壊・敵の大技を即中断',
      bondFire: '🔥 発動',
      bondEmpty: '使用可能な絆連撃がありません（生存2名以上必要）。',
      bossSlainStamp: '討ち取ったり！',
      bossSlainSub: '敵将討伐！',
      mvpLabel: '戦場 MVP：',
      mvpUnlockedPrefix: '🎖 新称号解放：',
      mvpUnlockedSuffix: '（軍営「編隊」で装備可）',
      mvpFlawless: '💎 全員満HP完勝！',
      mvpZeroKo: '🛡 全員生存で完勝（0戦闘不能）！',
      mvpStats: { dmg: '与ダメ', brk: '盾破壊', itr: '中断', heal: '回復', kill: '撃破', fallback: '全軍協同作戦' },
      shareTitle: '📸 16-BIT 飛信隊戦報カード',
      shareModeCert: '🏅 戦功証書',
      shareModeHighlight: '⚡ 戦場ハイライト',
      shareDownload: '💾 画像保存',
      shareCopy: '📋 戦報コピー',
      shareNative: '📤 シェア',
      shareVariantMain: '↻ 通常文',
      shareVariantAlt: '↻ 別文案',
      shareStatusHighlight: '⚡ ハイライトカード生成完了！言語切替や保存・共有が可能！',
      shareStatusRush: '🔥 無尽連戦証書を生成！PNG保存やテキスト共有ができます！',
      shareStatusDaily: '本日の試練証書を生成！ネタバレ無しで共有しよう！',
      shareStatusCert: '4言語・文案を切替えて画像保存またはコピーできます！',
      shareDownloaded: '✅ 16-bit 戦報画像を保存しました！',
      shareCopied: '✅ 多言語戦報テキストをコピーしました！',
      shareCopiedFallback: 'ℹ 戦報カード準備完了！「画像保存」で共有できます。',
      shareNativeOk: '✅ 共有メニューを開きました！',
      shareNativeCombo: '✅ 画像保存とテキストコピーが完了しました！',
      resultShareBtn: '📸 ハイライトカード',
      highlightTitle: '戦場ハイライト戦報',
      highlightSub: 'BATTLE HIGHLIGHT',
      highlightMetrics: ['総ダメージ', '中断 / 破盾', '絆連撃', '生存将兵'],
      highlightMomentsLabel: '戦術ハイライト',
      highlightEmpty: '堅実な指揮で勝利！中断・挟撃・絆連撃で伝説を刻め！',
      drillTab: '🎯 演武',
      drillArchery: '🏹 百歩穿楊',
      drillArcherySub: '15秒・5射で中心を狙え',
      drillDrum: '🥁 疾風戦鼓',
      drillDrumSub: '15秒・3レーンリズム鼓動',
      drillScore: '得点',
      drillTime: '残り',
      drillBest: '最高',
      drillArrowUnit: '射',
      drillShootBtn: '🏹 放矢！（Space / タップ）',
      drillPads: ['🥁 左鼓 (A/1)', '🥁 中鼓 (S/2)', '🥁 右鼓 (D/3)'],
      drillStart: '▶ 15秒演武を開始',
      drillRestart: '↻ 15秒演武をやり直す',
      drillGoalHint: '70点達成で次戦開幕 士気+10・軍気+20%！',
      drillHintArchery: '🎯 中央の赤い的を狙って射抜け！（Space / タップ）',
      drillHintDrum: '🥁 金線に合わせて鼓を叩け！（A/S/D または 1/2/3）',
      drillBull: 'ド真ん中！',
      drillInner: '内環ヒット！',
      drillOuter: '外環ヒット',
      drillMiss: 'ミス',
      drillNewBest: '・新記録！',
      drillStatsFmt: '演武達成：{clears} 回 ｜ 🗺 Ch.2–8 旅将：{trav}/7 名',
      drillPass: '演武達成！次戦開幕 士気+10・軍気+20%',
      drillFail: '70点未満…もう一度挑戦！',
      drillBuffActive: '次戦ウォームアップ有効（士気+10・軍気+20%）',
      travelerBadge: '★ 旅将奇遇',
      travelerSpar: '⚔ 手合わせ実戦（兵損なし）',
      travelerStudy: '📜 兵法指南（回復＋次戦強化）',
      travelerStudied: '✓ この章は指南済（手合わせで強化可）',
      travelerStudiedBadge: '✓ 指南済',
      travelerLeave: 'また後ほど',
      stageSpar: '旅将手合わせ',
      stageDaily: '本日試練',
      stageAmbush: '伏兵戦',
      stageBoss: '隘口戦',
      stageElite: '精鋭戦',
      factionSpar: '旅将隊',
      factionRush: '連戦名将軍',
      factionDaily: '試練敵軍',
      factionWei: '魏軍',
      lockHint: 'タップ照準',
      resultRetrySpar: '⚔ 再び手合わせ',
      duelTitle: '⚔ 一騎討ち',
      duelPvpTitle: '⚔ 2P 一騎討ち',
      duel3v3Title: '⚔ 3v3 勝ち抜き戦',
      duelAllyRole: '自軍',
      duelEnemyRole: '敵将',
      duelCancel: '✕ 中止',
      duelEnd: '✕ 終了',
      duelWait: '待機',
      duelPrevPrefix: '前合：',
      duelStrTag: '武',
      duelWinDotLabel: '勝',
      duelKoTag: 'KO 決着',
      duelOverTag: '勝負あり',
      duelRoundFmt: '第 {r} / {max} 合',
      duelRulesHint: '猛攻は守勢を破る・守勢は突刺に勝つ・突刺は猛攻に勝つ',
      duelFinishBattle: '一騎討ち終了・戦場へ戻る',
      duelFinishPvp: '2P対戦終了・戻る',
      duelClashIdle: '技を選べ（初回は右上で中止可）・2勝先取かKOで決着',
      duelTurnP1Fmt: '【1P {name} の番】秘密裏に技を選べ！',
      duelTurnP2Fmt: '【2P {name} の番】正面から技を叩き込め！',
      duelWinFmt: '{side}優勢！【{winMove}】が【{loseMove}】を破る！',
      duelLoseFmt: '{side}優勢！【{winMove}】が【{loseMove}】を制す！',
      duelDrawFmt: '鍔迫り合い！【{move}】相打ち！',
      duelResWinBattleFmt: '★ 一騎討ち勝利{ko}！{ally} が {enemy} を撃破！',
      duelResLoseBattleFmt: '✕ 敗北{ko}… {ally} は {enemy} に屈した',
      duelResWinPvpFmt: '★ 1P {ally} の勝利{ko}！',
      duelResLosePvpFmt: '★ 2P {enemy} の勝利{ko}！',
      duelResDraw: '＝ 互角！双方引き分け',
      duelMoves: {
        heavy: { name: '猛攻', sub: '守勢を破る' },
        guard: { name: '守勢', sub: '突刺に勝つ' },
        thrust: { name: '突刺', sub: '猛攻に勝つ' }
      },
      duelPassBadgeFmt: '🤝 第 {r} 合・交代タイム',
      duelPassTitleFmt: '[秘] 1P {name} が技を決定！',
      duelPassDescFmt: '2P（{name}）へ端末を渡してください！準備ができたら押して選技！',
      duelPassWaitFmt: '2P（{name}）へ交代中…',
      duelPassReadyFmt: '▸ 2P（{name}）選技開始',
      pvpSetupTitle: '2P 一騎討ち ／ 軍団対戦コード',
      pvpTabHotseat: '🔥 同機 2P 対戦',
      pvpTabCode: '🤝 6文字対戦コード',
      pvpFormat1v1: '🔥 1v1 決闘（2勝先取）',
      pvpFormat3v3: '🏆 3v3 勝ち抜き（先鋒→大将）',
      pvpDesc1v1: '1台の端末で交代入力！1P選択後に遮蔽幕が出て2Pへ交代、2勝先取！',
      pvpDesc3v3: '3武将を先鋒→副将→大将で選出！勝者は残HP＋小回復で連戦！',
      pvpP1Pick1v1: '1P 武将選択',
      pvpP2Pick1v1: '2P 武将選択',
      pvpP1Pick3v3: '1P 3名選出（出場順）',
      pvpP2Pick3v3: '2P 3名選出（出場順）',
      pvpLaunch1v1: '⚔ 1v1 一騎討ち開始！',
      pvpLaunch3v3: '🏆 3v3 勝ち抜き開始！',
      pvpNeed3: '両軍とも3名選出してください',
      intents: {
        charge: '💢溜め斬!',
        fortify: '🛡堅陣',
        focus: '🎯狙',
        strike: '⚔撃',
        stunned: '💫中断!'
      },
      bondCombos: {
        shin_ouki: { name: '天下大将軍・矛影継承', shout: 'この矛を継ぎ、天下を獲る！', desc: '主目標2.35×＋全体余波0.9×・盾破壊+2・中断・士気+15' },
        shin_kyokai: { name: '飛信双閃・巫舞破軍', shout: '双刃共鳴・一閃破陣！', desc: '主目標2.25×（陣形軽減無視）・盾破壊+2・中断・士気+12' },
        shin_karyoten: { name: '奇策火襲・飛信包囲', shout: '風を借りて敵陣を焼き払え！', desc: '最大3体へ火計掃射・敵陣破壊＋盾+2・中断・SP+15' },
        feixin_vanguard: { name: '伍長死戦・飛信突破', shout: '誰一人欠けさせない・突破だ！', desc: '連携強撃1.9×・盾破壊+2・中断・全軍15%回復＋士気+12' }
      },
      titles: {
        shakan_breaker: { name: '蛇甘破軍', desc: '第1章「蛇甘平原」を制覇' },
        wuzhang_sage: { name: '五丈破陣', desc: '第8章・洛陽最終決戦を制覇' },
        flawless_god: { name: '無傷戦神', desc: '味方撃破0で戦役または連戦に勝利' },
        bond_general: { name: '絆の双璧', desc: '戦闘で「絆連撃奥義」を1回以上発動' },
        tactic_breaker: { name: '破勢神算', desc: '敵将の溜め大技を中断して反撃' },
        rush_veteran: { name: '連戦豪傑', desc: '無尽連戦で第3波（W.3+）を突破' },
        relic_collector: { name: '秘宝宗師', desc: '戦国秘宝を累計10個以上収集' },
        mvp_commander: { name: '飛信軍魂', desc: '累計3勝を達成し戦場MVPを獲得' },
        daily_streak_3: { name: '試練三連冠', desc: '毎日戦国試練を3日連続クリア' },
        daily_streak_7: { name: '百戦七日魂', desc: '毎日戦国試練を7日連続クリア' },
        daily_shura_master: { name: '修羅破軍者', desc: '完全手動で「🔥 修羅試練」を制覇' },
        six_generals_lord: { name: '六将無双', desc: '「六将終局討伐」全3試練（Lv.12/16/20）を制覇' }
      }
    },
    en: {
      btnClose: '✕ Close',
      hubTitle: 'Hi Shin Camp · Codex & Settings',
      hubTabs: { campaign: '🗺 War', squad: '⚔ Squad', drill: '🎯 Drill', codex: '📜 Codex', stickers: '🏅 Badges', settings: '⚙ Opts', manual: '📖 Guide' },
      bondBtn: '💥BOND',
      bondReady: 'MAX!',
      bondDrawerTitle: '💥 Bond Dual-Tech',
      bondDrawerSub: 'Breaks 2 Shield layers & Interrupts Heavy Charge',
      bondFire: '🔥 CAST',
      bondEmpty: 'Need at least 2 living officers to unleash a Bond Dual-Tech.',
      bossSlainStamp: 'SLAIN!',
      bossSlainSub: 'GENERAL DEFEATED!',
      mvpLabel: 'BATTLE MVP: ',
      mvpUnlockedPrefix: '🎖 Title Unlocked: ',
      mvpUnlockedSuffix: ' (Equip in Squad)',
      mvpFlawless: '💎 Full-HP Flawless Victory!',
      mvpZeroKo: '🛡 Zero Casualties! All Allies Survived!',
      mvpStats: { dmg: 'DMG', brk: 'Break', itr: 'Stun', heal: 'Heal', kill: 'KO', fallback: 'United Assault' },
      shareTitle: '📸 16-BIT War Report Card',
      shareModeCert: '🏅 War Record',
      shareModeHighlight: '⚡ Battle Highlight',
      shareDownload: '💾 Save PNG',
      shareCopy: '📋 Copy Text',
      shareNative: '📤 Share',
      shareVariantMain: '↻ Main Copy',
      shareVariantAlt: '↻ Alt Copy',
      shareStatusHighlight: '⚡ Highlight Card ready! Switch language, save PNG or share!',
      shareStatusRush: '🔥 Boss Rush Certificate ready! Download PNG or copy recap!',
      shareStatusDaily: 'Daily Trial Certificate ready! Copy spoiler-free grid!',
      shareStatusCert: 'Switch 4 languages or copy variants, then save or share!',
      shareDownloaded: '✅ Saved 16-bit PNG war card!',
      shareCopied: '✅ Copied report text & link to clipboard!',
      shareCopiedFallback: 'ℹ Card ready — tap Save PNG to share!',
      shareNativeOk: '✅ Opened system share sheet!',
      shareNativeCombo: '✅ Saved PNG & copied share text!',
      resultShareBtn: '📸 Battle Highlight Card',
      highlightTitle: 'BATTLE HIGHLIGHT',
      highlightSub: 'TACTICAL RECAP',
      highlightMetrics: ['TOTAL DMG', 'STUN / BREAK', 'BOND TECHS', 'SURVIVORS'],
      highlightMomentsLabel: 'KEY MOMENTS',
      highlightEmpty: 'Clean tactical win! Chain Interrupts, Pincers & Bond Techs!',
      drillTab: '🎯 Drill',
      drillArchery: '🏹 Bullseye Archery',
      drillArcherySub: '15s · 5 Arrows Timing',
      drillDrum: '🥁 War Drum Beat',
      drillDrumSub: '15s · 3-Lane Rhythm',
      drillScore: 'SCORE',
      drillTime: 'LEFT',
      drillBest: 'BEST',
      drillArrowUnit: ' arr',
      drillShootBtn: '🏹 LOOSE ARROW! (Space / Tap)',
      drillPads: ['🥁 Left (A/1)', '🥁 Mid (S/2)', '🥁 Right (D/3)'],
      drillStart: '▶ Start 15s Camp Drill',
      drillRestart: '↻ Restart 15s Drill',
      drillGoalHint: 'Score 70+ for next-battle +10 Morale & +20% Bond!',
      drillHintArchery: '🎯 Hit the red center bullseye! (Space / Tap)',
      drillHintDrum: '🥁 Tap when beats cross the gold line! (A/S/D or 1/2/3)',
      drillBull: 'BULLSEYE!',
      drillInner: 'INNER HIT!',
      drillOuter: 'OUTER HIT',
      drillMiss: 'MISS',
      drillNewBest: ' · NEW BEST!',
      drillStatsFmt: 'Drills Cleared: {clears}  |  🗺 Ch.2–8 Travelers Met: {trav}/7',
      drillPass: 'Drill Cleared! Next battle: +10 Morale, +20% Bond!',
      drillFail: 'Score 70+ to earn the next-battle warmup buff!',
      drillBuffActive: 'Warmup Buff Ready (+10 Morale & +20% Bond)',
      travelerBadge: '★ Wandering General',
      travelerSpar: '⚔ Friendly Spar (0 Loss)',
      travelerStudy: '📜 Study Tactics (Heal+Buff)',
      travelerStudied: '✓ Studied This Ch. (Spar for Buff)',
      travelerStudiedBadge: '✓ Studied',
      travelerLeave: 'Farewell',
      stageSpar: 'Friendly Spar',
      stageDaily: 'Daily Trial',
      stageAmbush: 'Ambush',
      stageBoss: 'Gate Boss',
      stageElite: 'Elite Duel',
      factionSpar: 'Wandering General',
      factionRush: 'Boss Rush Host',
      factionDaily: 'Trial Army',
      factionWei: 'Wei Army',
      lockHint: 'Tap to Lock',
      resultRetrySpar: '⚔ Spar Again',
      duelTitle: '⚔ General Duel',
      duelPvpTitle: '⚔ 2P Hotseat Duel',
      duel3v3Title: '⚔ 3v3 Gauntlet',
      duelAllyRole: 'ALLY',
      duelEnemyRole: 'FOE',
      duelCancel: '✕ Cancel',
      duelEnd: '✕ Exit',
      duelWait: 'Ready',
      duelPrevPrefix: 'Last: ',
      duelStrTag: 'STR',
      duelWinDotLabel: 'W',
      duelKoTag: 'KO FINISH',
      duelOverTag: 'DECIDED',
      duelRoundFmt: 'Bout {r} / {max}',
      duelRulesHint: 'Heavy > Guard · Guard > Thrust · Thrust > Heavy',
      duelFinishBattle: 'End Duel · Return to Battle',
      duelFinishPvp: 'Finish 2P Match · Exit',
      duelClashIdle: 'Pick your stance · First to 2 wins or KO takes the duel',
      duelTurnP1Fmt: '[1P {name}] Secretly choose your stance!',
      duelTurnP2Fmt: '[2P {name}] Choose your counter stance!',
      duelWinFmt: '{side} strikes! [{winMove}] breaks [{loseMove}]!',
      duelLoseFmt: '{side} prevails! [{winMove}] counters [{loseMove}]!',
      duelDrawFmt: 'Steel clashes! Both used [{move}]!',
      duelResWinBattleFmt: '★ Duel Victory{ko}! {ally} overwhelms {enemy}!',
      duelResLoseBattleFmt: '✕ Duel Defeat{ko}! {ally} yields to {enemy}…',
      duelResWinPvpFmt: '★ 1P {ally} Wins{ko}!',
      duelResLosePvpFmt: '★ 2P {enemy} Wins{ko}!',
      duelResDraw: '= Evenly Matched! Mutual Standstill',
      duelMoves: {
        heavy: { name: 'Heavy', sub: 'Breaks Guard' },
        guard: { name: 'Guard', sub: 'Stops Thrust' },
        thrust: { name: 'Thrust', sub: 'Beats Heavy' }
      },
      duelPassBadgeFmt: '🤝 Bout {r} · Pass Device',
      duelPassTitleFmt: '[SECRET] 1P {name} Locked Stance!',
      duelPassDescFmt: 'Pass the screen to 2P ({name}) — no peeking! Tap below when ready.',
      duelPassWaitFmt: 'Passing to 2P ({name})…',
      duelPassReadyFmt: '▸ I am 2P ({name}) · Pick Move',
      pvpSetupTitle: '2P Duel / Squad Code Arena',
      pvpTabHotseat: '🔥 2P Hotseat Duel',
      pvpTabCode: '🤝 6-Char Squad Code',
      pvpFormat1v1: '🔥 1v1 Duel (Best of 3)',
      pvpFormat3v3: '🏆 3v3 Gauntlet (Team Relay)',
      pvpDesc1v1: 'Share one device! 1P picks secretly, privacy veil hides it for 2P, first to 2 wins!',
      pvpDesc3v3: 'Pick 3 generals in order! Winners keep HP + breather heal vs the next challenger!',
      pvpP1Pick1v1: '1P Choose General',
      pvpP2Pick1v1: '2P Choose General',
      pvpP1Pick3v3: '1P Pick 3 Generals (Order)',
      pvpP2Pick3v3: '2P Pick 3 Generals (Order)',
      pvpLaunch1v1: '⚔ Start 1v1 Hotseat Duel!',
      pvpLaunch3v3: '🏆 Start 3v3 Gauntlet!',
      pvpNeed3: 'Both players must pick 3 generals',
      intents: {
        charge: '💢CHARGE!',
        fortify: '🛡GUARD',
        focus: '🎯AIM',
        strike: '⚔HIT',
        stunned: '💫STUN!'
      },
      bondCombos: {
        shin_ouki: { name: 'Glaive of Heavens', shout: 'Inherit the Great Glaive!', desc: '2.35x main + 0.9x AoE, -2 Shield, Interrupts, +15 Morale' },
        shin_kyokai: { name: 'Twin Flash Dance', shout: 'Twin Blades Cleave the Line!', desc: '2.25x pierce (ignores form), -2 Shield, Interrupts, +12 Morale' },
        shin_karyoten: { name: 'Blazing Flank Gambit', shout: 'Ride the Wind & Burn!', desc: 'Fire AoE up to 3 foes, breaks Form & 2 Shields, +15 SP' },
        feixin_vanguard: { name: 'Hi Shin Breakthrough', shout: 'Leave No One Behind!', desc: '1.9x strike, -2 Shield, Interrupts, Heal 15% + 12 Morale' }
      },
      titles: {
        shakan_breaker: { name: 'Dakan Breaker', desc: 'Clear Ch.1 Dakan Plains' },
        wuzhang_sage: { name: 'Realm Unifier', desc: 'Clear Ch.8 Luoyang Finale' },
        flawless_god: { name: 'Flawless War God', desc: 'Win a campaign or rush battle with 0 ally KOs' },
        bond_general: { name: 'Twin Bond', desc: 'Unleash at least 1 Bond Dual-Tech in battle' },
        tactic_breaker: { name: 'Charge Breaker', desc: 'Interrupt an enemy heavy charge attack' },
        rush_veteran: { name: 'Gauntlet Hero', desc: 'Clear Wave 3+ in Endless Boss Rush' },
        relic_collector: { name: 'Relic Master', desc: 'Collect 10+ Warring States Relics' },
        mvp_commander: { name: 'Hi Shin Soul', desc: 'Earn 3 victories and Battle MVP honors' },
        daily_streak_3: { name: '3-Day Streak', desc: 'Clear Daily Trial for 3 consecutive days' },
        daily_streak_7: { name: '7-Day Tactician', desc: 'Clear Daily Trial for 7 consecutive days' },
        daily_shura_master: { name: 'Shura Conqueror', desc: 'Clear Shura Daily Trial with manual command' },
        six_generals_lord: { name: 'Six Generals Lord', desc: 'Clear all 3 Six Generals Endgame Trials (Lv.12/16/20)' }
      }
    },
    ko: {
      btnClose: '✕ 닫기',
      hubTitle: '비신대 군영 · 도감 및 설정',
      hubTabs: { campaign: '🗺 전역', squad: '⚔ 편대', drill: '🎯 연무', codex: '📜 도감', stickers: '🏅 훈장', settings: '⚙ 설정', manual: '📖 안내' },
      bondBtn: '💥연격',
      bondReady: 'MAX!',
      bondDrawerTitle: '💥 인연 합체 필살기',
      bondDrawerSub: '방패 2겹 파괴・적 강공 즉시 차단',
      bondFire: '🔥 발동',
      bondEmpty: '발동 가능한 인연 연격이 없습니다(생존 2인 이상 필요).',
      bossSlainStamp: '토벌!',
      bossSlainSub: '적장 토벌 성공!',
      mvpLabel: '전투 MVP: ',
      mvpUnlockedPrefix: '🎖 새 칭호 해금: ',
      mvpUnlockedSuffix: ' (군영 편대에서 장착)',
      mvpFlawless: '💎 전원 만피 무손실 완승!',
      mvpZeroKo: '🛡 전원 생존 완승 (0 전사)!',
      mvpStats: { dmg: '피해', brk: '파방', itr: '차단', heal: '회복', kill: '격파', fallback: '전군 협동 작전' },
      shareTitle: '📸 16-BIT 비신대 전보 카드',
      shareModeCert: '🏅 전공 증서',
      shareModeHighlight: '⚡ 전투 하이라이트',
      shareDownload: '💾 PNG 저장',
      shareCopy: '📋 전보 복사',
      shareNative: '📤 공유하기',
      shareVariantMain: '↻ 기본 문구',
      shareVariantAlt: '↻ 보조 문구',
      shareStatusHighlight: '⚡ 하이라이트 카드 완성! 언어 변경 및 저장/공유 가능!',
      shareStatusRush: '🔥 무한 연전 증서 완성! PNG 저장 또는 텍스트 복사 가능!',
      shareStatusDaily: '일일 시련 증서 완성! 스포일러 없이 공유하세요!',
      shareStatusCert: '4개 언어 전환 후 전보 이미지 저장 또는 복사!',
      shareDownloaded: '✅ 16-bit 전보 이미지를 저장했습니다!',
      shareCopied: '✅ 다국어 전보 문구와 링크를 복사했습니다!',
      shareCopiedFallback: 'ℹ 카드 준비 완료! PNG 저장으로 공유하세요!',
      shareNativeOk: '✅ 시스템 공유 창을 열었습니다!',
      shareNativeCombo: '✅ 이미지 저장 및 전보 문구 복사 완료!',
      resultShareBtn: '📸 전투 하이라이트 카드',
      highlightTitle: '전투 하이라이트 전보',
      highlightSub: 'BATTLE HIGHLIGHT',
      highlightMetrics: ['총 피해량', '차단 / 파방', '인연 연격', '생존 장수'],
      highlightMomentsLabel: '핵심 전술 순간',
      highlightEmpty: '완벽한 지휘로 승리! 차단・협공・인연 연격으로 전설을 쓰세요!',
      drillTab: '🎯 연무',
      drillArchery: '🏹 백보천양',
      drillArcherySub: '15초・5발 정중앙 조준',
      drillDrum: '🥁 질풍전고',
      drillDrumSub: '15초・3레인 북 리듬',
      drillScore: '점수',
      drillTime: '남음',
      drillBest: '최고',
      drillArrowUnit: '발',
      drillShootBtn: '🏹 활 쏘기! (Space / 탭)',
      drillPads: ['🥁 좌고 (A/1)', '🥁 중고 (S/2)', '🥁 우고 (D/3)'],
      drillStart: '▶ 15초 연무 시작',
      drillRestart: '↻ 15초 연무 재시작',
      drillGoalHint: '70점 달성 시 다음 전투 사기+10・군기+20%!',
      drillHintArchery: '🎯 중앙 과녁을 노려 발사! (Space / 탭)',
      drillHintDrum: '🥁 황금선에 맞춰 북을 치세요! (A/S/D 또는 1/2/3)',
      drillBull: '명중!',
      drillInner: '내환 명중!',
      drillOuter: '외환 명중',
      drillMiss: '빗나감',
      drillNewBest: ' · 신기록!',
      drillStatsFmt: '연무 달성: {clears}회  |  🗺 Ch.2–8 방랑 명장: {trav}/7명',
      drillPass: '연무 통과! 다음 전투 사기+10・군기+20%',
      drillFail: '70점 이상 달성 시 다음 전투 버프 획득!',
      drillBuffActive: '다음 전투 워밍업 준비 완료(사기+10・군기+20%)',
      travelerBadge: '★ 방랑 명장 기우',
      travelerSpar: '⚔ 친선 대련(손실 없음)',
      travelerStudy: '📜 병법 전수(회복＋버프)',
      travelerStudied: '✓ 본 장 전수 완료 (대련 가능)',
      travelerStudiedBadge: '✓ 전수 완료',
      travelerLeave: '다음에 뵙겠습니다',
      stageSpar: '방랑 대련',
      stageDaily: '일일 시련',
      stageAmbush: '복병전',
      stageBoss: '관문 결전',
      stageElite: '정예전',
      factionSpar: '방랑 명장',
      factionRush: '연전 명장군',
      factionDaily: '시련 적군',
      factionWei: '위군',
      lockHint: '터치 조준',
      resultRetrySpar: '⚔ 다시 대련',
      duelTitle: '⚔ 일기토',
      duelPvpTitle: '⚔ 2P 일기토',
      duel3v3Title: '⚔ 3v3 릴레이 결투',
      duelAllyRole: '아군',
      duelEnemyRole: '적장',
      duelCancel: '✕ 취소',
      duelEnd: '✕ 종료',
      duelWait: '대기',
      duelPrevPrefix: '이전: ',
      duelStrTag: '무',
      duelWinDotLabel: '승',
      duelKoTag: 'KO 결착',
      duelOverTag: '승부 결정',
      duelRoundFmt: '{r} / {max} 합',
      duelRulesHint: '맹공 > 수세 · 수세 > 돌격 · 돌격 > 맹공',
      duelFinishBattle: '일기토 종료 · 전장 복귀',
      duelFinishPvp: '2P 대결 종료 · 나가기',
      duelClashIdle: '기술을 선택하세요 · 2승 선취 또는 KO 승리',
      duelTurnP1Fmt: '[1P {name}] 비밀리에 기술을 선택하세요!',
      duelTurnP2Fmt: '[2P {name}] 맞설 기술을 선택하세요!',
      duelWinFmt: '{side} 우세! [{winMove}]이(가) [{loseMove}] 제압!',
      duelLoseFmt: '{side} 우세! [{winMove}]이(가) [{loseMove}] 격파!',
      duelDrawFmt: '격돌! 양측 모두 [{move}] 사용!',
      duelResWinBattleFmt: '★ 일기토 승리{ko}! {ally}이(가) {enemy} 격파!',
      duelResLoseBattleFmt: '✕ 일기토 패배{ko}… {ally} 후퇴',
      duelResWinPvpFmt: '★ 1P {ally} 승리{ko}!',
      duelResLosePvpFmt: '★ 2P {enemy} 승리{ko}!',
      duelResDraw: '= 막상막하! 무승부',
      duelMoves: {
        heavy: { name: '맹공', sub: '수세 격파' },
        guard: { name: '수세', sub: '돌격 차단' },
        thrust: { name: '돌격', sub: '맹공 제압' }
      },
      duelPassBadgeFmt: '🤝 {r}합 · 기기 교대',
      duelPassTitleFmt: '[비밀] 1P {name} 선택 완료!',
      duelPassDescFmt: '2P({name})에게 화면을 넘겨주세요! 준비되면 아래 버튼을 누르세요.',
      duelPassWaitFmt: '2P({name})에게 넘기는 중…',
      duelPassReadyFmt: '▸ 2P({name}) 기술 선택',
      pvpSetupTitle: '2P 일기토 / 군단 대전 코드',
      pvpTabHotseat: '🔥 동기기 2P 대결',
      pvpTabCode: '🤝 6자 대전 코드',
      pvpFormat1v1: '🔥 1v1 결투 (3판 2선승)',
      pvpFormat3v3: '🏆 3v3 릴레이 (선봉→대장)',
      pvpDesc1v1: '한 기기로 번갈아 입력! 1P 선택 후 가림막으로 보호, 3판 2선승!',
      pvpDesc3v3: '장수 3명을 순서대로 선택! 승자는 남은 체력+소회복으로 연전!',
      pvpP1Pick1v1: '1P 장수 선택',
      pvpP2Pick1v1: '2P 장수 선택',
      pvpP1Pick3v3: '1P 장수 3명 선택 (출전순)',
      pvpP2Pick3v3: '2P 장수 3명 선택 (출전순)',
      pvpLaunch1v1: '⚔ 1v1 일기토 시작!',
      pvpLaunch3v3: '🏆 3v3 릴레이 결투 시작!',
      pvpNeed3: '양측 모두 3명을 선택하세요',
      intents: {
        charge: '💢강공!',
        fortify: '🛡진형',
        focus: '🎯조준',
        strike: '⚔공격',
        stunned: '💫차단!'
      },
      bondCombos: {
        shin_ouki: { name: '천하대장군・창영계승', shout: '대창을 이어 천하를 취한다!', desc: '주목표 2.35×＋전체 0.9×・방패 -2・차단・사기 +15' },
        shin_kyokai: { name: '비신쌍섬・무무파군', shout: '쌍검 공명・일섬파진!', desc: '주목표 2.25×(진형 무시)・방패 -2・차단・사기 +12' },
        shin_karyoten: { name: '기책화공・비신포위', shout: '바람을 타고 적진을 불태워라!', desc: '최대 3인 화공・적진/방패 파괴・차단・SP +15' },
        feixin_vanguard: { name: '오장사전・비신돌파', shout: '비신대는 포기하지 않는다!', desc: '협공 1.9×・방패 -2・차단・전군 15% 회복＋사기 +12' }
      },
      titles: {
        shakan_breaker: { name: '사감파군', desc: '제1장 사감평원 클리어' },
        wuzhang_sage: { name: '오장파진', desc: '제8장 낙양 최종 결전 클리어' },
        flawless_god: { name: '무상전신', desc: '아군 전사 0명으로 정규전 승리' },
        bond_general: { name: '인연쌍벽', desc: '전투 중 인연 합체 필살기 1회 이상 발동' },
        tactic_breaker: { name: '파세신산', desc: '적장의 강공 예고를 차단하여 기절시킴' },
        rush_veteran: { name: '연전호걸', desc: '무한 명장 연전 3웨이브(W.3+) 돌파' },
        relic_collector: { name: '비보종사', desc: '숨겨진 전국 비보 10개 이상 수집' },
        mvp_commander: { name: '비신군혼', desc: '누적 3승 및 전투 MVP 달성' },
        daily_streak_3: { name: '시련 3연관', desc: '일일 전국 시련 3일 연속 클리어' },
        daily_streak_7: { name: '백전 7일 혼', desc: '일일 전국 시련 7일 연속 클리어' },
        daily_shura_master: { name: '수라 파군자', desc: '수동 지휘로 「🔥 수라 시련」 격파' },
        six_generals_lord: { name: '육장 무쌍', desc: '「육장 종국 토벌」 전체 3시련(Lv.12/16/20) 제패' }
      }
    }
  },

  // 提案 P＋Q+：全八章劇情／輿圖／節點／16名將圖鑑／25件暗寶／轉職覺醒／3v3再戰 四語全球包（zh 直讀原生資料）
  pI18n: {
    ui: {
      zh: {
        duelRematch: '↻ 再戰一局',
        duel3v3ChampP1: '🏆 1P 軍團奪冠！（{ally} 終結・KO {s1}-{s2}）',
        duel3v3ChampP2: '🏆 2P 軍團奪冠！（{enemy} 終結・KO {s1}-{s2}）',
        dlgSkip: '跳過 ⏭',
        dlgNext: '▼ 下一句',
        dlgClose: '▼ 關閉',
        noSave: '（尚無存檔）',
        recLvFmt: '建議 Lv.{lv}',
        statusCleared: '★ 標準制霸',
        statusStoryCleared: '🌱 體驗完成',
        statusHardCleared: '👑 千人將制霸',
        statusActive: '● 進行中',
        statusUnlocked: '✓ 已解鎖',
        statusLocked: '🔒 未解鎖',
        shortCleared: '標準制霸',
        shortStoryCleared: '體驗完成',
        shortHardCleared: '千人將制霸',
        shortActive: '進行中',
        shortUnlocked: '已解鎖',
        shortLocked: '未解鎖',
        lockedNeedPrevFmt: '須先通關【{prev}】',
        squadName: '飛信隊',
        oukiSquad: '彩蛋王騎',
        stdWins: '標準勝',
        relics: '暗寶',
        stickers: '貼紙',
        eggOnFmt: '👑 彩蛋王騎開啟・彩蛋勝 {w}',
        eggSplitFmt: '👑 彩蛋分標：彩蛋勝 {w}',
        mapTag: '地圖',
        nodesTag: '節點',
        gateCleared: '已克隘口',
        allyShort: '我',
        enemyShort: '敵',
        atlasHead: '🗺 天下輿圖・戰國八章總覽（點據點預覽／出陣）',
        atlasStatsFmt: '制霸 {c}/{t}｜暗寶 {f}/{a}',
        atlasEnterMap: '▸ 進地圖',
        atlasSwitchCh: '▸ 切換章節',
        atlasLaunch: '▸ 出陣',
        bossLabel: 'BOSS：',
        curLvFmt: '目前 Lv.{lv}',
        puzzleSolvedTag: '✓ 機關已破',
        puzzleLockedTag: '🔒 實地解謎',
        puzzleSolvedFmt: '✓ 已破解【{node}】：{hint}',
        puzzleClueFallbackFmt: '機關【{node}】藏於【{map}】，實地抵達即可互動推敲（防爆雷：答案預設隱藏）。',
        chapterRelicsFmt: '本章暗寶 {f}/{t}：',
        codexBustHint: '點擊觸發武將揮擊與語音！',
        codexTip: '💡 點擊左側體素頭像可試看揮擊動作與音色！',
        codexOukiLocked: '「開啟 Ch.1 王騎令旗金箱或輸入懷舊秘技 OUKI 解鎖…」',
        stdProgressTitle: '🏅 標準進度（純飛信隊）',
        eggProgressTitle: '👑 彩蛋戰績（王騎模式）',
        activeBadge: '進行中',
        standbyBadge: '待切換',
        eggRecorded: '已留紀錄',
        eggClean: '純淨零彩蛋',
        stdStatsFmt: '勝場 <strong>{w}</strong>・單挑 <strong>{d}</strong>・破章 <strong>{c}/{t}</strong>',
        eggStatsFmt: '彩蛋勝 <strong>{w}</strong>・單挑 <strong>{d}</strong>・彩蛋破章 <strong>{c}/{t}</strong>',
        promoHead: '⭐ 飛信隊轉職分岐（Lv.5 一轉・Lv.10 二轉覺醒）',
        promoReady: '可點選轉職！',
        promoLvReqFmt: 'Lv.{lv}/5 解鎖',
        promoTier1: '一轉進階',
        promoTier2: '二轉覺醒階',
        promoUnlockedSubFmt: '已達 Lv.{lv}（{tier}），可隨時免費切換流派，主動覺醒技即時生效！',
        promoLockedSubFmt: '目前 Lv.{lv} {rank}，升至 Lv.5 即可轉職並解鎖主動覺醒絕技，Lv.10 自動二轉！',
        promoCurrent: '✓ 目前流派',
        promoPick: '▸ 轉職此路線',
        promoLockedBtn: '🔒 Lv.5 解鎖',
        promoActiveTag: '主動技：',
        titlesHeadFmt: '🎖 大將軍稱號印章（{u}/{t}）',
        titleEquippedFmt: '配戴中：{icon}{name}',
        titleNone: '尚未配戴',
        titlesSub: '點擊已解鎖稱號即可配戴！印章將烙印於標題看板、PNG 戰報證書與約戰分享文！',
        titleEquippedBtn: '✓ 配戴中',
        titleEquipBtn: '▸ 配戴',
        titleLockedBtn: '未解鎖',
        oukiPanelTitle: '👑 王騎彩蛋助陣（第 6 席）',
        oukiOnBtn: '開（彩蛋）',
        oukiOffBtn: '關（標準）',
        oukiActiveSub: '目前【彩蛋 6 人】計入彩蛋戰績',
        oukiStdSub: '目前【標準 5 人】計入標準進度',
        rosterHeadFmt: '⚔ 飛信隊先發編隊（{a}/5 席・章節入隊 {r}/{tr}）',
        rosterSub: '通關 Ch.2（楚水）、Ch.4（岳雷）、Ch.6（那貴）自動入隊，可隨時與先發輪換！',
        captainFixed: '隊長固定',
        recruitFallback: '推章入隊',
        activeBenchBtn: '先發中・換下',
        deployBtn: '▸ 上陣先發',
        statStr: '武',
        statHp: '兵',
        statMorale: '士',
        gearHeadFmt: '🎒 全 {t} 件暗寶裝備欄（已裝備 {f}/{t}・套裝共鳴 {sa}/{st}）',
        gearSettingsBtn: '📋 設定詳表',
        gearSub: '基礎值 → 暗寶＋章節套裝共鳴＋階級轉職加成後實值（永久生效、重載不疊加）：',
        gearShinStr: '信武力',
        gearShinHp: '信兵力',
        gearMaxSp: 'SP 上限',
        gearRations: '軍糧上限',
        gearFire: '火計威力',
        gearSpeed: '行軍移速',
        filterAll: '全部',
        filterOwned: '已裝備',
        filterMissing: '未取得',
        relicActiveTag: '裝備生效',
        relicMissingTag: '未取得',
        relicAllDone: '🎉 此分類已全數收齊！',
        relicSourceChest: '實地金箱',
        relicSourceNode: '過關暗寶',
        mapSafeCamp: '安全區（可休整）',
        mapEncRoadAvoid: '大道免遇',
        mapEncRoadLure: '大道・引敵中',
        mapEncRoadNorm: '遇敵：中(9%)',
        mapEncAmbushAvoid: '伏兵帶・避敵(約3.6%)',
        mapEncAmbushLure: '伏兵帶・速刷',
        mapEncAmbushNorm: '遇敵：高',
        mapSafeBufFmt: '緩衝 {t}',
        mapAmbushWarn: '⚠ 伏兵逼近！',
        mapZoneGate: '戰役節點',
        mapCh1Camp: '起點營地',
        mapCh1Road: '丘陵大道',
        mapCh1Grass: '草叢地帶',
        mapCh1Gate: '終點隘口',
        mapCh1Boss: '守將縛虎申',
        mapCh1Cleared: '隘口已通關',
        mapCh1ClearedShort: '隘口已克',
        mapSafeZone: '安全區',
        mapWinsFmt: '勝場 {w}',
        mapNodeProgFmt: '節點 {c}/{t}',
        mapObjNodeFmt: '下一站：{node}（第 {n}/{t} 關・暗寶 {f}/{a}）',
        mapObjNodeClrFmt: '★ {clear}・暗寶 {f}/{a}',
        mapObjCh1Fmt: '隘口：縛虎申（建議Lv.1・寶箱 {c}/{t}）',
        mapObjCh1ClrFmt: '★ 隘口已克・寶箱 {c}/{t}（可挑戰精銳）',
        mapLeaderFmt: '領隊：{name}（Lv.{lv} {rank}）',
        mapPartyFmt: '隊 {a}/{t}',
        mapDeadShort: '休',
        mapHintNodeFmt: '隘口條件：依序破 1→{t} 節點（下關：{node}・建議 Lv.{lv}）',
        mapHintNodeClrFmt: '★ {ch}已制霸・點左上標題可開「天下輿圖」切章',
        mapHintCh1Fmt: '隘口條件：擊敗東北縛虎申開啟後方金箱（寶箱 {c}/{t}）',
        mapHintCh1ClrFmt: '隘口已通・點「精銳」挑戰二番戰或點左上標題切章'
      },
      ja: {
        duelRematch: '↻ もう一戦',
        duel3v3ChampP1: '🏆 1P軍団優勝！（{ally}決着・KO {s1}-{s2}）',
        duel3v3ChampP2: '🏆 2P軍団優勝！（{enemy}決着・KO {s1}-{s2}）',
        dlgSkip: 'スキップ ⏭',
        dlgNext: '▼ 次へ',
        dlgClose: '▼ 閉じる',
        noSave: '（セーブなし）',
        recLvFmt: '推奨 Lv.{lv}',
        statusCleared: '★ 標準制覇',
        statusStoryCleared: '🌱 体験完了',
        statusHardCleared: '👑 千人将制覇',
        statusActive: '● 進行中',
        statusUnlocked: '✓ 解放済',
        statusLocked: '🔒 未解放',
        shortCleared: '標準制覇',
        shortStoryCleared: '体験完了',
        shortHardCleared: '千人将制覇',
        shortActive: '進行中',
        shortUnlocked: '解放済',
        shortLocked: '未解放',
        lockedNeedPrevFmt: '先に【{prev}】を攻略',
        squadName: '飛信隊',
        oukiSquad: '王騎(彩蛋)',
        stdWins: '通常勝',
        relics: '秘宝',
        stickers: '勲章',
        eggOnFmt: '👑 王騎彩蛋ON・彩蛋勝 {w}',
        eggSplitFmt: '👑 彩蛋記録：彩蛋勝 {w}',
        mapTag: 'マップ',
        nodesTag: '拠点',
        gateCleared: '関所突破',
        allyShort: '味方',
        enemyShort: '敵',
        atlasHead: '🗺 天下輿図・戦国八章（拠点タップで出陣）',
        atlasStatsFmt: '制覇 {c}/{t}｜秘宝 {f}/{a}',
        atlasEnterMap: '▸ マップへ',
        atlasSwitchCh: '▸ 章切替',
        atlasLaunch: '▸ 出陣',
        bossLabel: 'BOSS：',
        curLvFmt: '現在 Lv.{lv}',
        puzzleSolvedTag: '✓ 謎解済',
        puzzleLockedTag: '🔒 現地解謎',
        puzzleSolvedFmt: '✓ 突破済【{node}】：{hint}',
        puzzleClueFallbackFmt: '【{node}】は【{map}】に隠されている。現地で調査して解け。',
        chapterRelicsFmt: '本章秘宝 {f}/{t}：',
        codexBustHint: 'タップで攻撃モーションとボイス再生！',
        codexTip: '💡 左のボクセル武将をタップで演武プレビュー！',
        codexOukiLocked: '「第1章の王騎令旗宝箱または秘技 OUKI で解放…」',
        stdProgressTitle: '🏅 通常進行（純・飛信隊）',
        eggProgressTitle: '👑 彩蛋戦績（王騎モード）',
        activeBadge: '稼働中',
        standbyBadge: '待機中',
        eggRecorded: '記録あり',
        eggClean: '純粋クリア',
        stdStatsFmt: '勝利 <strong>{w}</strong>・一騎討 <strong>{d}</strong>・制覇 <strong>{c}/{t}</strong>',
        eggStatsFmt: '彩蛋勝 <strong>{w}</strong>・一騎討 <strong>{d}</strong>・制覇 <strong>{c}/{t}</strong>',
        promoHead: '⭐ 飛信隊・転職分岐（Lv.5 一転／Lv.10 二転覚醒）',
        promoReady: '転職可能！',
        promoLvReqFmt: 'Lv.{lv}/5 解放',
        promoTier1: '一転',
        promoTier2: '二転覚醒',
        promoUnlockedSubFmt: 'Lv.{lv}（{tier}）到達！いつでも無料で系統切替＆覚醒奥義が使用可能！',
        promoLockedSubFmt: '現在 Lv.{lv} {rank}。Lv.5 で転職＆覚醒奥義解放、Lv.10 で二転覚醒！',
        promoCurrent: '✓ 選択中',
        promoPick: '▸ この系統へ',
        promoLockedBtn: '🔒 Lv.5解放',
        promoActiveTag: '覚醒奥義：',
        promoBranches: {
          vanguard: {
            name: '猛将破盾ルート',
            t1Title: '破陣猛将 (Lv.5)',
            t2Title: '天下武神 (Lv.10)',
            t1Desc: '全軍武力+8・突撃閾値75・Boss鉄壁追加破盾+1',
            t2Desc: '全軍武力+16・突撃閾値70・破盾+1＆突撃威力+15%'
          },
          tactician: {
            name: '軍略奇策ルート',
            t1Title: '軍略先鋒 (Lv.5)',
            t2Title: '無双大将軍 (Lv.10)',
            t1Desc: 'SP上限+15・計略SP-20%・全軍兵力上限+60',
            t2Desc: 'SP上限+30・計略SP-30%・兵力+140・毎T SP+4'
          }
        },
        titlesHeadFmt: '🎖 大将軍称号印章（{u}/{t}）',
        titleEquippedFmt: '装備中：{icon}{name}',
        titleNone: '未装備',
        titlesSub: '解放した称号をタップで装備！タイトル・PNG戦報・対戦コードに刻印されます！',
        titleEquippedBtn: '✓ 装備中',
        titleEquipBtn: '▸ 装備',
        titleLockedBtn: '未解放',
        oukiPanelTitle: '👑 王騎彩蛋助陣（6人目）',
        oukiOnBtn: 'ON(彩蛋)',
        oukiOffBtn: 'OFF(通常)',
        oukiActiveSub: '現在【彩蛋6人】彩蛋戦績に記録',
        oukiStdSub: '現在【通常5人】通常進行に記録',
        rosterHeadFmt: '⚔ 飛信隊スタメン編成（{a}/5枠・仲間 {r}/{tr}）',
        rosterSub: '第2章(楚水)・第4章(岳雷)・第6章(那貴)制覇で自動加入！いつでも交代可能！',
        captainFixed: '隊長固定',
        recruitFallback: '章クリア加入',
        activeBenchBtn: '出陣中・外す',
        deployBtn: '▸ 出陣させる',
        statStr: '武',
        statHp: '兵',
        statMorale: '士',
        gearHeadFmt: '🎒 全{t}秘宝装備（装備 {f}/{t}・共鳴 {sa}/{st}）',
        gearSettingsBtn: '📋 詳細一覧',
        gearSub: '基礎値 → 秘宝＋章セット共鳴＋階級転職の実数値（永続・重複なし）：',
        gearShinStr: '信の武力',
        gearShinHp: '信の兵力',
        gearMaxSp: 'SP上限',
        gearRations: '兵糧上限',
        gearFire: '火計威力',
        gearSpeed: '行軍速度',
        filterAll: '全て',
        filterOwned: '所持',
        filterMissing: '未取得',
        relicActiveTag: '発動中',
        relicMissingTag: '未取得',
        relicAllDone: '🎉 このカテゴリは全て収集済！',
        relicSourceChest: '宝箱',
        relicSourceNode: '攻略報酬',
        rankTitles: ['伍長', '什長', '百人将', '三百人将', '五百人将', '千人将', '二千人将', '三千人将', '五千人将', '大将軍', '鎮国将軍', '破虜将軍', '征東将軍', '驃騎将軍', '飛信軍神', '秦国六将', '戦国覇将', '震世武神', '天下大将軍', '天下無双大将軍'],
        mapSafeCamp: '安全区（休養可）',
        mapEncRoadAvoid: '本道・回避',
        mapEncRoadLure: '本道・誘敵中',
        mapEncRoadNorm: '遭遇：中(9%)',
        mapEncAmbushAvoid: '伏兵帯・回避(約3.6%)',
        mapEncAmbushLure: '伏兵帯・連戦',
        mapEncAmbushNorm: '遭遇：高',
        mapSafeBufFmt: '保護 {t}',
        mapAmbushWarn: '⚠ 伏兵接近！',
        mapZoneGate: '戦役拠点',
        mapCh1Camp: '出発本営',
        mapCh1Road: '丘陵本道',
        mapCh1Grass: '深草地帯',
        mapCh1Gate: '東北関所',
        mapCh1Boss: '守将・縛虎申',
        mapCh1Cleared: '関所制圧済',
        mapCh1ClearedShort: '関所突破',
        mapSafeZone: '安全区',
        mapWinsFmt: '勝利 {w}',
        mapNodeProgFmt: '拠点 {c}/{t}',
        mapObjNodeFmt: '次目標：{node}（第{n}/{t}拠点・秘宝 {f}/{a}）',
        mapObjNodeClrFmt: '★ {clear}・秘宝 {f}/{a}',
        mapObjCh1Fmt: '関所：縛虎申（推奨Lv.1・宝箱 {c}/{t}）',
        mapObjCh1ClrFmt: '★ 関所突破・宝箱 {c}/{t}（精鋭挑戦可）',
        mapLeaderFmt: '先導：{name}（Lv.{lv} {rank}）',
        mapPartyFmt: '隊 {a}/{t}',
        mapDeadShort: '休',
        mapHintNodeFmt: '攻略条件：1→{t}拠点を順に突破（次：{node}・推奨Lv.{lv}）',
        mapHintNodeClrFmt: '★ {ch}制覇済・左上タイトルから天下輿図で章切替',
        mapHintCh1Fmt: '攻略条件：東北の縛虎申を撃破し奥の金箱を開け（{c}/{t}）',
        mapHintCh1ClrFmt: '関所突破済・「出陣」で精鋭戦または左上から章切替'
      },
      en: {
        duelRematch: '↻ Rematch',
        duel3v3ChampP1: '🏆 1P Team Champion! ({ally} wins · KO {s1}-{s2})',
        duel3v3ChampP2: '🏆 2P Team Champion! ({enemy} wins · KO {s1}-{s2})',
        dlgSkip: 'Skip ⏭',
        dlgNext: '▼ Next',
        dlgClose: '▼ Close',
        noSave: '(No Save)',
        recLvFmt: 'Rec Lv.{lv}',
        statusCleared: '★ Std Clear',
        statusStoryCleared: '🌱 Story Clear',
        statusHardCleared: '👑 Grand Clear',
        statusActive: '● Active',
        statusUnlocked: '✓ Open',
        statusLocked: '🔒 Locked',
        shortCleared: 'Std Clear',
        shortStoryCleared: 'Story Clear',
        shortHardCleared: 'Grand Clear',
        shortActive: 'Active',
        shortUnlocked: 'Open',
        shortLocked: 'Locked',
        lockedNeedPrevFmt: 'Clear [{prev}] first',
        squadName: 'Hi Shin Unit',
        oukiSquad: 'Ouki Bonus',
        stdWins: 'Wins',
        relics: 'Relics',
        stickers: 'Badges',
        eggOnFmt: '👑 Ouki Bonus ON · Egg Wins {w}',
        eggSplitFmt: '👑 Bonus Split · Egg Wins {w}',
        mapTag: 'Map',
        nodesTag: 'Nodes',
        gateCleared: 'Pass Cleared',
        allyShort: 'Allies',
        enemyShort: 'Foes',
        atlasHead: '🗺 World Atlas · 8-Chapter Campaign (Tap node to deploy)',
        atlasStatsFmt: 'Cleared {c}/{t} | Relics {f}/{a}',
        atlasEnterMap: '▸ Enter Map',
        atlasSwitchCh: '▸ Switch',
        atlasLaunch: '▸ Deploy',
        bossLabel: 'BOSS: ',
        curLvFmt: 'Current Lv.{lv}',
        puzzleSolvedTag: '✓ Solved',
        puzzleLockedTag: '🔒 Field Puzzle',
        puzzleSolvedFmt: '✓ Solved [{node}]: {hint}',
        puzzleClueFallbackFmt: 'Mechanism [{node}] lies in [{map}]. Visit on map to deduce the sequence.',
        chapterRelicsFmt: 'Chapter Relics {f}/{t}: ',
        codexBustHint: 'Tap to preview attack swing & voice!',
        codexTip: '💡 Tap the voxel bust on the left to preview attack & voice!',
        codexOukiLocked: '"Open the Ch.1 Ouki Banner Chest or enter cheat code OUKI to unlock..."',
        stdProgressTitle: '🏅 Standard Record (Pure Hi Shin)',
        eggProgressTitle: '👑 Bonus Record (Ouki Mode)',
        activeBadge: 'Active',
        standbyBadge: 'Standby',
        eggRecorded: 'Recorded',
        eggClean: 'Pure Run',
        stdStatsFmt: 'Wins <strong>{w}</strong> · Duels <strong>{d}</strong> · Cleared <strong>{c}/{t}</strong>',
        eggStatsFmt: 'Bonus Wins <strong>{w}</strong> · Duels <strong>{d}</strong> · Cleared <strong>{c}/{t}</strong>',
        promoHead: '⭐ Class Promotion Paths (Lv.5 Tier 1 · Lv.10 Awakening)',
        promoReady: 'Ready to Promote!',
        promoLvReqFmt: 'Lv.{lv}/5 Unlock',
        promoTier1: 'Tier 1',
        promoTier2: 'Tier 2 Awakened',
        promoUnlockedSubFmt: 'Reached Lv.{lv} ({tier}). Switch paths anytime for free — active awakening skill ready!',
        promoLockedSubFmt: 'Current: Lv.{lv} {rank}. Reach Lv.5 to unlock promotion & Active Awakening Skill (Tier 2 at Lv.10).',
        promoCurrent: '✓ Active Path',
        promoPick: '▸ Select Path',
        promoLockedBtn: '🔒 Lv.5 Req',
        promoActiveTag: 'Active Skill: ',
        promoBranches: {
          vanguard: {
            name: 'Vanguard Breaker',
            t1Title: 'Assault Captain (Lv.5)',
            t2Title: 'War God (Lv.10)',
            t1Desc: 'All STR +8 · Charge at 75 Morale · Extra +1 Boss Shield Break',
            t2Desc: 'All STR +16 · Charge at 70 · +1 Shield Break & +15% Charge DMG'
          },
          tactician: {
            name: 'Grand Tactician',
            t1Title: 'Field Strategist (Lv.5)',
            t2Title: 'Grand General (Lv.10)',
            t1Desc: 'Max SP +15 · Tactic SP -20% · All Max HP +60',
            t2Desc: 'Max SP +30 · Tactic SP -30% · Max HP +140 · +4 SP/Turn'
          }
        },
        titlesHeadFmt: '🎖 Grand General Seals ({u}/{t})',
        titleEquippedFmt: 'Equipped: {icon}{name}',
        titleNone: 'None Equipped',
        titlesSub: 'Tap any unlocked seal to equip! Stamped onto Title banner, Share Card & 6-Char Challenge!',
        titleEquippedBtn: '✓ Equipped',
        titleEquipBtn: '▸ Equip',
        titleLockedBtn: 'Locked',
        oukiPanelTitle: '👑 Ouki Bonus Ally (6th Slot)',
        oukiOnBtn: 'ON (Bonus)',
        oukiOffBtn: 'OFF (Std)',
        oukiActiveSub: 'Bonus 6-unit squad (logged to Bonus Record)',
        oukiStdSub: 'Standard 5-unit squad (logged to Standard Record)',
        rosterHeadFmt: '⚔ Active Lineup ({a}/5 Slots · Recruits {r}/{tr})',
        rosterSub: 'Clear Ch.2 (Sosui), Ch.4 (Gakurai), Ch.6 (Naki) to recruit and rotate anytime!',
        captainFixed: 'Captain',
        recruitFallback: 'Story Recruit',
        activeBenchBtn: 'Active · Bench',
        deployBtn: '▸ Deploy',
        statStr: 'STR',
        statHp: 'HP',
        statMorale: 'MOR',
        gearHeadFmt: '🎒 All {t} War Relics ({f}/{t} Owned · {sa}/{st} Sets Active)',
        gearSettingsBtn: '📋 Full Audit',
        gearSub: 'Base → Final stats with Relics, Chapter Sets & Promotion (permanent, no reload stacking):',
        gearShinStr: 'Shin STR',
        gearShinHp: 'Shin HP',
        gearMaxSp: 'Max SP',
        gearRations: 'Rations Cap',
        gearFire: 'Fire Power',
        gearSpeed: 'March Speed',
        filterAll: 'All',
        filterOwned: 'Owned',
        filterMissing: 'Missing',
        relicActiveTag: 'Active',
        relicMissingTag: 'Missing',
        relicAllDone: '🎉 Category 100% collected!',
        relicSourceChest: 'Map Chest',
        relicSourceNode: 'Stage Drop',
        rankTitles: ['Squad Leader', '10-Man Cmdr', '100-Man Cmdr', '300-Man Cmdr', '500-Man Cmdr', '1000-Man Cmdr', '2000-Man Cmdr', '3000-Man Cmdr', '5000-Man Cmdr', 'General', 'Vanguard Gen.', 'Conqueror Gen.', 'Eastern Gen.', 'Cavalry Gen.', 'Hi Shin War God', 'Qin Six Great', 'Warring Hegemon', 'Peerless God', 'Great General', 'Supreme General'],
        mapSafeCamp: 'Safe Camp (Rest)',
        mapEncRoadAvoid: 'Road · Avoid',
        mapEncRoadLure: 'Road · Lure',
        mapEncRoadNorm: 'Enc: Med (9%)',
        mapEncAmbushAvoid: 'Ambush · Avoid(~3.6%)',
        mapEncAmbushLure: 'Ambush · Grind',
        mapEncAmbushNorm: 'Enc: High',
        mapSafeBufFmt: 'Safe {t}',
        mapAmbushWarn: '⚠ Ambush Near!',
        mapZoneGate: 'Campaign Node',
        mapCh1Camp: 'Base Camp',
        mapCh1Road: 'Hill Road',
        mapCh1Grass: 'Tall Grass',
        mapCh1Gate: 'NE Pass',
        mapCh1Boss: 'Boss: Bakukoshin',
        mapCh1Cleared: 'Pass Cleared',
        mapCh1ClearedShort: 'Pass Won',
        mapSafeZone: 'Safe Zone',
        mapWinsFmt: 'Wins {w}',
        mapNodeProgFmt: 'Nodes {c}/{t}',
        mapObjNodeFmt: 'Next: {node} (Node {n}/{t} · Relics {f}/{a})',
        mapObjNodeClrFmt: '★ {clear} · Relics {f}/{a}',
        mapObjCh1Fmt: 'Pass: Bakukoshin (Lv.1 · Chests {c}/{t})',
        mapObjCh1ClrFmt: '★ Pass Cleared · Chests {c}/{t} (Elite Ready)',
        mapLeaderFmt: 'Lead: {name} (Lv.{lv} {rank})',
        mapPartyFmt: 'Unit {a}/{t}',
        mapDeadShort: 'KO',
        mapHintNodeFmt: 'Goal: Clear nodes 1→{t} (Next: {node} · Rec Lv.{lv})',
        mapHintNodeClrFmt: '★ {ch} Cleared · Tap top-left title for World Atlas',
        mapHintCh1Fmt: 'Goal: Defeat NE Boss Bakukoshin to reach rear chest ({c}/{t})',
        mapHintCh1ClrFmt: 'Pass cleared! Tap Fight for Elite battle or Atlas to switch chapter.'
      },
      ko: {
        duelRematch: '↻ 재대결',
        duel3v3ChampP1: '🏆 1P 군단 우승! ({ally} 마무리 · KO {s1}-{s2})',
        duel3v3ChampP2: '🏆 2P 군단 우승! ({enemy} 마무리 · KO {s1}-{s2})',
        dlgSkip: '건너뛰기 ⏭',
        dlgNext: '▼ 다음',
        dlgClose: '▼ 닫기',
        noSave: '(저장 없음)',
        recLvFmt: '권장 Lv.{lv}',
        statusCleared: '★ 표준 제패',
        statusStoryCleared: '🌱 체험 완료',
        statusHardCleared: '👑 천인장 제패',
        statusActive: '● 진행 중',
        statusUnlocked: '✓ 해금',
        statusLocked: '🔒 잠김',
        shortCleared: '표준 제패',
        shortStoryCleared: '체험 완료',
        shortHardCleared: '천인장 제패',
        shortActive: '진행 중',
        shortUnlocked: '해금',
        shortLocked: '잠김',
        lockedNeedPrevFmt: '먼저 [{prev}] 클리어',
        squadName: '비신대',
        oukiSquad: '왕기(특전)',
        stdWins: '표준승',
        relics: '비보',
        stickers: '훈장',
        eggOnFmt: '👑 왕기 특전 ON · 특전승 {w}',
        eggSplitFmt: '👑 특전 분리 · 특전승 {w}',
        mapTag: '지도',
        nodesTag: '거점',
        gateCleared: '관문 돌파',
        allyShort: '아군',
        enemyShort: '적군',
        atlasHead: '🗺 천하여도 · 전국 8장 총람 (거점 탭으로 출진)',
        atlasStatsFmt: '제패 {c}/{t} | 비보 {f}/{a}',
        atlasEnterMap: '▸ 지도로',
        atlasSwitchCh: '▸ 장 전환',
        atlasLaunch: '▸ 출진',
        bossLabel: 'BOSS: ',
        curLvFmt: '현재 Lv.{lv}',
        puzzleSolvedTag: '✓ 해독 완료',
        puzzleLockedTag: '🔒 현장 해독',
        puzzleSolvedFmt: '✓ 돌파 완료 [{node}]: {hint}',
        puzzleClueFallbackFmt: '장치 [{node}]은(는) [{map}]에 숨겨져 있습니다. 현장에서 추리해 해독하세요.',
        chapterRelicsFmt: '이번 장 비보 {f}/{t}: ',
        codexBustHint: '탭하여 무장 공격 동작과 음성 미리보기!',
        codexTip: '💡 왼쪽 복셀 무장을 탭하면 공격 모션과 음성을 들을 수 있어요!',
        codexOukiLocked: '"제1장 왕기 령기 상자를 열거나 비기 OUKI 입력 시 해금..."',
        stdProgressTitle: '🏅 표준 진행 (순수 비신대)',
        eggProgressTitle: '👑 특전 전적 (왕기 모드)',
        activeBadge: '진행 중',
        standbyBadge: '대기 중',
        eggRecorded: '기록 있음',
        eggClean: '순수 플레이',
        stdStatsFmt: '승리 <strong>{w}</strong> · 일기토 <strong>{d}</strong> · 제패 <strong>{c}/{t}</strong>',
        eggStatsFmt: '특전승 <strong>{w}</strong> · 일기토 <strong>{d}</strong> · 제패 <strong>{c}/{t}</strong>',
        promoHead: '⭐ 비신대 전직 분기 (Lv.5 1차 · Lv.10 2차 각성)',
        promoReady: '전직 가능!',
        promoLvReqFmt: 'Lv.{lv}/5 해금',
        promoTier1: '1차 전직',
        promoTier2: '2차 각성',
        promoUnlockedSubFmt: 'Lv.{lv} ({tier}) 달성! 언제든 무료로 전직 전환 및 각성 오의를 사용할 수 있습니다!',
        promoLockedSubFmt: '현재 Lv.{lv} {rank}. Lv.5 달성 시 전직 및 액티브 각성 오의 해금 (Lv.10 2차 각성)!',
        promoCurrent: '✓ 현재 루트',
        promoPick: '▸ 이 루트로 전직',
        promoLockedBtn: '🔒 Lv.5 필요',
        promoActiveTag: '액티브 오의: ',
        promoBranches: {
          vanguard: {
            name: '맹장 파방 루트',
            t1Title: '파진맹장 (Lv.5)',
            t2Title: '천하무신 (Lv.10)',
            t1Desc: '전군 무력+8 · 돌격 사기 75 · 보스 방패 추가 파괴+1',
            t2Desc: '전군 무력+16 · 돌격 사기 70 · 방패파괴+1 & 돌격위력+15%'
          },
          tactician: {
            name: '군략 기책 루트',
            t1Title: '군략선봉 (Lv.5)',
            t2Title: '무쌍대장군 (Lv.10)',
            t1Desc: 'SP 최대+15 · 계략 SP-20% · 전군 병력 최대+60',
            t2Desc: 'SP 최대+30 · 계략 SP-30% · 병력+140 · 매턴 SP+4'
          }
        },
        titlesHeadFmt: '🎖 대장군 칭호 인장 ({u}/{t})',
        titleEquippedFmt: '장착 중: {icon}{name}',
        titleNone: '미장착',
        titlesSub: '해금된 칭호를 탭해 장착하세요! 타이틀, PNG 전보, 대전 코드에 각인됩니다!',
        titleEquippedBtn: '✓ 장착 중',
        titleEquipBtn: '▸ 장착',
        titleLockedBtn: '잠김',
        oukiPanelTitle: '👑 왕기 특전 참전 (6번 슬롯)',
        oukiOnBtn: 'ON(특전)',
        oukiOffBtn: 'OFF(표준)',
        oukiActiveSub: '현재 [특전 6인] 특전 전적에 기록',
        oukiStdSub: '현재 [표준 5인] 표준 진행에 기록',
        rosterHeadFmt: '⚔ 비신대 선발 편성 ({a}/5석 · 합류 {r}/{tr})',
        rosterSub: '제2장(초수), 제4장(악뢰), 제6장(나귀) 클리어 시 자동 합류! 언제든 교체 가능!',
        captainFixed: '대장 고정',
        recruitFallback: '장 돌파 합류',
        activeBenchBtn: '선발 · 교체',
        deployBtn: '▸ 선발 출전',
        statStr: '무',
        statHp: '병',
        statMorale: '사',
        gearHeadFmt: '🎒 전체 {t} 비보 장비 ({f}/{t} 보유 · 공명 {sa}/{st})',
        gearSettingsBtn: '📋 상세 목록',
        gearSub: '기본치 → 비보+장 세트 공명+전직 보너스 실수치 (영구 적용, 중복 없음):',
        gearShinStr: '신 무력',
        gearShinHp: '신 병력',
        gearMaxSp: '최대 SP',
        gearRations: '군량 한도',
        gearFire: '화공 위력',
        gearSpeed: '행군 속도',
        filterAll: '전체',
        filterOwned: '보유',
        filterMissing: '미획득',
        relicActiveTag: '적용 중',
        relicMissingTag: '미획득',
        relicAllDone: '🎉 이 분류는 모두 수집 완료!',
        relicSourceChest: '현장 상자',
        relicSourceNode: '돌파 보상',
        rankTitles: ['오장', '십장', '백인장', '삼백인장', '오백인장', '천인장', '이천인장', '삼천인장', '오천인장', '대장군', '진국장군', '파로장군', '정동장군', '표기장군', '비신군신', '진국육장', '전국패장', '진세무신', '천하대장군', '천하무쌍대장군'],
        mapSafeCamp: '안전 구역 (휴식)',
        mapEncRoadAvoid: '대로 · 회피',
        mapEncRoadLure: '대로 · 유인',
        mapEncRoadNorm: '조우: 중(9%)',
        mapEncAmbushAvoid: '복병대 · 회피(약3.6%)',
        mapEncAmbushLure: '복병대 · 연전',
        mapEncAmbushNorm: '조우: 높음',
        mapSafeBufFmt: '보호 {t}',
        mapAmbushWarn: '⚠ 복병 접근!',
        mapZoneGate: '전역 거점',
        mapCh1Camp: '출발 본영',
        mapCh1Road: '구릉 대로',
        mapCh1Grass: '수풀 지대',
        mapCh1Gate: '동북 관문',
        mapCh1Boss: '수장 박호신',
        mapCh1Cleared: '관문 제압',
        mapCh1ClearedShort: '관문 돌파',
        mapSafeZone: '안전 구역',
        mapWinsFmt: '승리 {w}',
        mapNodeProgFmt: '거점 {c}/{t}',
        mapObjNodeFmt: '다음 목표: {node} ({n}/{t}거점 · 비보 {f}/{a})',
        mapObjNodeClrFmt: '★ {clear} · 비보 {f}/{a}',
        mapObjCh1Fmt: '관문: 박호신 (권장Lv.1 · 상자 {c}/{t})',
        mapObjCh1ClrFmt: '★ 관문 돌파 · 상자 {c}/{t} (정예 도전)',
        mapLeaderFmt: '선봉: {name} (Lv.{lv} {rank})',
        mapPartyFmt: '대 {a}/{t}',
        mapDeadShort: '휴',
        mapHintNodeFmt: '돌파 조건: 1→{t} 거점 순차 격파 (다음: {node} · 권장Lv.{lv})',
        mapHintNodeClrFmt: '★ {ch} 제패 완료 · 좌상단 타이틀에서 천하여도 이동',
        mapHintCh1Fmt: '돌파 조건: 동북 박호신 격파 후 후방 상자 확보 ({c}/{t})',
        mapHintCh1ClrFmt: '관문 돌파! 전투 버튼으로 정예전 또는 여도에서 장 전환'
      }
    },
    chapters: {
      ja: {
        ch0: {
          title: '序章・城戸村出陣・蛇甘官道集結', shortTitle: 'Ch.0 城戸官道', mapTitle: '城戸官道', hudShort: '城戸官道',
          bossSummary: '官道木橋(先遣・淵)→徴兵校場(義勇・崇)→外林哨(暫定同行・羌瘣)→誓詞碑(5人組)', faction: '魏偵察隊', region: '秦西・城戸官道', clearTag: '5人組結成',
          puzzleTitle: '城戸村出陣・蛇甘官道集結', shortHint: '同郷の尾平と出発し、官道で先遣の淵・義勇の崇・戦火を辿る羌瘣と合流しよう！', clueHint: '',
          opening: [
            { speaker: 'shin', text: '城戸村から出陣だ！尾平、同村の2人で先に出るぞ——官道で秦軍の先遣や義勇仲間と合流して、5人組を揃えて蛇甘平原へ突撃だ！' },
            { speaker: 'karyoten', text: '矢印や【🧭 自動移動】で官道を辿って合流しよう！経験者は【⏩ スキップ→Ch.1】や設定から即5人で Ch.1 へ飛べるよ！' }
          ],
          nodeLabels: { ch0_en: '官道木橋・先遣淵同行', ch0_suugen: '徴兵校場・義勇崇同行', ch0_kyokai: '外林前哨・羌瘣暫定同行', ch0_depart: '前線誓詞碑・蛇甘へ' }
        },
        ch1: {
          title: '第一章・蛇甘平原の初陣', shortTitle: 'Ch.1 蛇甘平原', mapTitle: '蛇甘平原', hudShort: '蛇甘平原',
          bossSummary: '縛虎申＋魏重歩兵＋魏弓兵', faction: '魏軍', region: '秦・関中南原', clearTag: '蛇甘制圧',
          puzzleTitle: '初陣行軍の心得', shortHint: '草むらで宝箱を探し、東北関所の縛虎申を撃破せよ！', clueHint: '',
          opening: [
            { speaker: 'shin', text: 'ここが蛇甘平原か！みんな俺に続け、東北の関所をぶち抜いて天下の大将軍になるぞ！' },
            { speaker: 'karyoten', text: '信、突っ走りすぎ！草むらには魏軍の伏兵だけじゃなく、兵糧や神兵の宝箱もあるよ！' }
          ],
          nodeLabels: { shakan_boss: '東北関所・縛虎申' }
        },
        ch2: {
          title: '第二章・馬陽迎撃戦', shortTitle: 'Ch.2 馬陽', mapTitle: '馬陽山谷', hudShort: '馬陽山谷',
          bossSummary: '馬陽前関→南翼烽火→北渡古砦→趙荘本陣', faction: '趙軍・馬陽', region: '趙西・北境山関', clearTag: '馬陽制覇',
          puzzleTitle: '馬陽・南翼烽火の謎', shortHint: '烽火台で方角の口訣を解き、北渡から趙荘本陣へ！', clueHint: '南翼烽火台の古碑で狼煙の順を現地調査して点火せよ。',
          opening: [
            { speaker: 'shin', text: '第二章・馬陽迎撃戦！趙軍の先鋒が前関を越えたぞ、飛信隊で北嶺から突破だ！' },
            { speaker: 'karyoten', text: 'まずは馬陽前関を抜き、山頂の南翼烽火台で狼煙の順を解いて趙荘本陣を目指そう！' }
          ],
          nodeLabels: { mayang_pass: '馬陽前関', mayang_beacon: '南翼烽火台', mayang_ferry: '北渡古砦', mayang_boss: '馬陽古城' }
        },
        ch3: {
          title: '第三章・山陽包囲戦', shortTitle: 'Ch.3 山陽', mapTitle: '山陽城郊', hudShort: '山陽城郊',
          bossSummary: '山陽前哨→三営火計→密林坂→輪虎本陣', faction: '魏軍・山陽', region: '魏東・中原河谷', clearTag: '山陽制覇',
          puzzleTitle: '山陽・順風火計の陣', shortHint: '風向きを読み三営に火を放ち、輪虎の夜襲陣へ迫れ！', clueHint: '三営火計陣で風向きと点火順を現地推察せよ。',
          opening: [
            { speaker: 'shin', text: '第三章・山陽包囲戦！廉頗四天王の輪虎が東北高地にいるらしい、俺が必ず討ち取る！' },
            { speaker: 'karyoten', text: 'まず山陽前哨鎮を落とし、三営火計陣で順風に火を放ってから輪虎に挑もう！' }
          ],
          nodeLabels: { sanyang_outpost: '山陽前哨鎮', sanyang_fire: '三営火計陣', sanyang_slope: '山陽密林坂', sanyang_boss: '輪虎夜襲陣' }
        },
        ch4: {
          title: '第四章・函谷関防衛戦', shortTitle: 'Ch.4 函谷関', mapTitle: '函谷関壁', hudShort: '函谷関',
          bossSummary: '西門砦→三門聯防→火攻台→合従連戦(臨武君→汗明)', faction: '合従軍', region: '秦東・天下の雄関', clearTag: '函谷死守',
          puzzleTitle: '函谷関・三門聯防の陣', shortHint: '三門の守りを固め、合従軍の二連総攻を跳ね返せ！', clueHint: '三門聯防で防衛配備の順を現地確認し布陣せよ。',
          opening: [
            { speaker: 'shin', text: '第四章・函谷関防衛戦！六国合従軍が押し寄せたぞ、この鉄壁で天下の大軍を止め切る！' },
            { speaker: 'karyoten', text: '西門砦を守り、三門聯防を整えて、合従軍総大将との二連決戦に備えよう！' }
          ],
          nodeLabels: { hangu_vanguard: '函谷西門砦', hangu_gates: '攻城井闌焼却', hangu_rampart: '城壁火攻台', hangu_boss: '合従総攻' }
        },
        ch5: {
          title: '第五章・鄴城兵糧戦', shortTitle: 'Ch.5 鄴城', mapTitle: '鄴城兵糧道', hudShort: '鄴城糧道',
          bossSummary: '列尾前城→夜襲断糧→閼与糧道→尭雲決戦', faction: '趙軍・鄴城', region: '趙南・密林糧道', clearTag: '糧道遮断',
          puzzleTitle: '鄴城・夜襲断糧戦', shortHint: '北の密林を抜け巡察をかわし、趙軍の兵糧線を絶て！', clueHint: '4ターン以内に後衛の趙輜重隊長を斬首すれば即時勝利！',
          opening: [
            { speaker: 'shin', text: '第五章・鄴城兵糧戦！列尾と閼与の糧道を一気に斬り落とし、趙軍の補給を断つぞ！' },
            { speaker: 'karyoten', text: '北の密林は巡察が厳しいよ。迂回ルートを現地で見極めて、尭雲の陣へ奇襲をかけよう！' }
          ],
          nodeLabels: { ye_liewei: '列尾前城', ye_stealth: '夜襲断糧', ye_supply: '閼与糧道', ye_boss: '糧道決戦' }
        },
        ch6: {
          title: '第六章・朱海平原決戦', shortTitle: 'Ch.6 朱海平原', mapTitle: '朱海平原', hudShort: '朱海平原',
          bossSummary: '両翼伝令→断糧覚醒戦→中軍左翼→馬南慈決戦', faction: '趙軍・朱海', region: '趙東・大平原', clearTag: '朱海制覇',
          puzzleTitle: '朱海・断糧背水覚醒戦', shortHint: '両翼を連携させ、飛信隊の覚醒陣で馬南慈中軍を砕け！', clueHint: '兵糧禁止・6ターン全滅戦！毎ターン覚醒攻撃+8%・士気下限75！',
          opening: [
            { speaker: 'shin', text: '第六章・朱海平原決戦！もう退路はねえ、飛信隊全員で覚醒して大平原を突き破るぞ！' },
            { speaker: 'kyokai', text: 'まず東の伝令を断ち、右翼高地で覚醒陣を完成させてから馬南慈の中軍を貫く。' }
          ],
          nodeLabels: { shukai_wings: '両翼伝令兵', shukai_gate: '断糧覚醒戦', shukai_flank: '中軍左翼砦', shukai_boss: '朱海中軍決戦' }
        },
        ch7: {
          title: '第七章・咸陽東進戦', shortTitle: 'Ch.7 咸陽東進', mapTitle: '東進官道', hudShort: '東進官道',
          bossSummary: '斜谷険関→武神夜襲戦→葫蘆峡→武神二連戦', faction: '趙軍・東進', region: '秦東・絶壁渓谷', clearTag: '東進突破',
          puzzleTitle: '東進・武神夜襲破覇戦', shortHint: '5ターン以内に開戦の本能点火で3層覇体を砕き、龐煖夜襲を撃退せよ！', clueHint: '5ターン以内に龐煖夜襲分身（3層盾）を撃退（点火 1.5×＆追加破盾 +2）！',
          opening: [
            { speaker: 'shin', text: '第七章・咸陽東進戦！絶壁の桟道を駆け抜け、武神・龐煖を斬って洛陽へ道を拓く！' },
            { speaker: 'karyoten', text: '南岸の夜営に【武神夜襲戦】が迫るよ！開戦の本能点火で3層覇体盾を一気に砕こう！' }
          ],
          nodeLabels: { east_pass: '斜谷険関', east_stele: '武神夜襲戦', east_gorge: '葫蘆峡伏陣', east_duel: '武神試練関' }
        },
        ch8: {
          title: '第八章・洛陽最終決戦', shortTitle: 'Ch.8 決戦洛陽', mapTitle: '関中洛陽', hudShort: '洛陽皇城',
          bossSummary: '渭水関→李牧八卦陣→長安→洛陽二連戦(副帥→李牧)', faction: '天下連合軍', region: '中原・洛陽皇城', clearTag: '天下統一',
          puzzleTitle: '五丈原・李牧八卦陣破陣戦', shortHint: '5ターン以内に火攻・水計で後衛の八卦陣眼を貫き、大陣を瓦解せよ！', clueHint: '開戦SP+20＆奇策火種！5ターン以内に後衛の八卦陣眼を計略 1.65× で撃破！',
          opening: [
            { speaker: 'shin', text: 'ついに最終章・洛陽決戦！渭水関を越え、李牧八卦陣と長安を抜けて天下統一を掴むぞ！' },
            { speaker: 'karyoten', text: '南の五丈原には【李牧八卦陣】が布かれているよ！開戦SP+20と奇策点火で後衛陣眼を叩こう！' }
          ],
          nodeLabels: { weishui_pass: '渭水関', wuzhang_puzzle: '李牧八卦陣', changan_gate: '長安城門', luoyang_dual: '洛陽二連戦' }
        }
      },
      en: {
        ch0: {
          title: 'Prologue · Joto Road Muster', shortTitle: 'Ch.0 Joto Road', mapTitle: 'Joto Road', hudShort: 'Joto Road',
          bossSummary: 'Bridge(Vanguard En) → Yard(Volunteer Suugen) → Woods(Temp. Kyokai) → Rally (5/5)', faction: 'Wei Scouts', region: 'W. Qin · Joto Road', clearTag: '5/5 Go-Squad',
          puzzleTitle: 'Joto Village to Dakan Road', shortHint: 'Depart Joto Village with Bihei to meet Vanguard En, Volunteer Suugen & temporary companion Kyokai!', clueHint: '',
          opening: [
            { speaker: 'shin', text: 'Leaving Joto Village! Just the two of us from our village, Bihei—let us link up with Qin vanguard and volunteer allies on the Dakan Road!' },
            { speaker: 'karyoten', text: 'Follow the guide arrow or tap Auto-Walk to form a 5-man squad! Veterans can tap Skip to Ch.1 anytime to jump straight in with all 5 heroes.' }
          ],
          nodeLabels: { ch0_en: 'Bridge · Vanguard En', ch0_suugen: 'Yard · Volunteer Suugen', ch0_kyokai: 'Woods · Temp. Kyokai', ch0_depart: 'Front Gate · To Ch.1' }
        },
        ch1: {
          title: 'Ch.1 · First Battle at Dakan Plains', shortTitle: 'Ch.1 Dakan Plains', mapTitle: 'Dakan Plains', hudShort: 'Dakan Plains',
          bossSummary: 'Bakukoshin + Wei Infantry & Archers', faction: 'Wei Army', region: 'Qin · Southern Plains', clearTag: 'Dakan Won',
          puzzleTitle: 'First Campaign Briefing', shortHint: 'Search tall grass for golden chests and defeat Bakukoshin at the NE Pass!', clueHint: '',
          opening: [
            { speaker: 'shin', text: 'So this is Dakan Plains! Stick with me, squad—we break the NE Pass today and rise as Great Generals!' },
            { speaker: 'karyoten', text: "Don't rush blindly, Shin! Tall grass hides Wei ambushes, plus golden chests with rations and forged weapons!" }
          ],
          nodeLabels: { shakan_boss: 'NE Pass · Bakukoshin' }
        },
        ch2: {
          title: 'Ch.2 · Battle of Bayou', shortTitle: 'Ch.2 Bayou', mapTitle: 'Bayou Valley', hudShort: 'Bayou Valley',
          bossSummary: 'Front Pass → S. Beacon → N. Ford → Zhao Zhuang', faction: 'Zhao · Bayou', region: 'W. Zhao · Mountain Pass', clearTag: 'Bayou Won',
          puzzleTitle: 'Bayou · South Beacon Mechanism', shortHint: 'Light the mountain beacon in sequence to march on Zhao Zhuang!', clueHint: 'Inspect the South Beacon stele on the ridge to deduce the lighting order.',
          opening: [
            { speaker: 'shin', text: 'Chapter 2: Bayou! Zhao vanguards already crossed the pass—Hi Shin Unit, charge the northern ridge!' },
            { speaker: 'karyoten', text: 'Break the Front Pass first, deduce the South Beacon sequence at the summit, then strike Zhao Zhuang!' }
          ],
          nodeLabels: { mayang_pass: 'Bayou Front Pass', mayang_beacon: 'South Beacon', mayang_ferry: 'North Ford Fort', mayang_boss: 'Bayou Citadel' }
        },
        ch3: {
          title: 'Ch.3 · Siege of Sanyou', shortTitle: 'Ch.3 Sanyou', mapTitle: 'Sanyou Outskirts', hudShort: 'Sanyou',
          bossSummary: 'Outpost → 3-Camp Fire → Forest Slope → Rinko', faction: 'Wei · Sanyou', region: 'E. Wei · River Valley', clearTag: 'Sanyou Won',
          puzzleTitle: 'Sanyou · Windfire Trap', shortHint: 'Read the wind across the three camps before facing Rinko!', clueHint: 'Inspect the Three-Camp Fire Trap in person to deduce the ignition order.',
          opening: [
            { speaker: 'shin', text: "Chapter 3: Sanyou! One of Renpa's Four Heavenly Kings, Rinko, waits on the NE ridge—he's mine!" },
            { speaker: 'karyoten', text: 'Take Sanyou Outpost first, ignite the Three-Camp Fire Trap with the wind, then advance on Rinko!' }
          ],
          nodeLabels: { sanyang_outpost: 'Sanyou Outpost', sanyang_fire: '3-Camp Fire Trap', sanyang_slope: 'Forest Slope', sanyang_boss: 'Rinko Night Raid' }
        },
        ch4: {
          title: 'Ch.4 · Defense of Kankoku Pass', shortTitle: 'Ch.4 Kankoku', mapTitle: 'Kankoku Wall', hudShort: 'Kankoku Pass',
          bossSummary: 'W. Bastion → Burn Siege Tower → Fire Wall → Coalition Dual', faction: 'Coalition Army', region: 'E. Qin · Great Gate', clearTag: 'Kankoku Held',
          puzzleTitle: 'Kankoku · Burn Siege Tower Event', shortHint: 'Torch the giant Siege Tower within 5 rounds using Fire, Oil & Sparks!', clueHint: 'Destroy the flammable Siege Tower within 5 rounds (Fire/Oil/Sparks ×1.8)!',
          opening: [
            { speaker: 'shin', text: 'Chapter 4: Kankoku Pass! The Six-State Coalition is here—Hi Shin Unit holds this iron wall!' },
            { speaker: 'karyoten', text: 'Hold the West Bastion, torch the giant Siege Tower, and brace for the Coalition dual battle!' }
          ],
          nodeLabels: { hangu_vanguard: 'West Bastion', hangu_gates: 'Burn Siege Tower', hangu_rampart: 'Rampart Fire Wall', hangu_boss: 'Coalition Assault' }
        },
        ch5: {
          title: 'Ch.5 · Gyou Supply Campaign', shortTitle: 'Ch.5 Gyou', mapTitle: 'Gyou Supply Road', hudShort: 'Gyou Road',
          bossSummary: 'Retsubi → Night Supply Raid → Atsuyo Road → Gyouun', faction: 'Zhao · Gyou', region: 'S. Zhao · Supply Woods', clearTag: 'Gyou Cut',
          puzzleTitle: 'Gyou · Night Supply Raid Event', shortHint: 'Slay the backline Supply Captain in 4 rounds to sever Zhao supplies!', clueHint: 'Assassinate the backline Supply Captain within 4 rounds for instant victory!',
          opening: [
            { speaker: 'shin', text: 'Chapter 5: Gyou Supply Line! Push west through Retsubi and Atsuyo—cut Zhao supplies clean in half!' },
            { speaker: 'karyoten', text: 'Patrols guard the northern woods. Ambush the night supply captain before facing Gyouun!' }
          ],
          nodeLabels: { ye_liewei: 'Retsubi Outpost', ye_stealth: 'Night Supply Raid', ye_supply: 'Atsuyo Supply Road', ye_boss: 'Supply Showdown' }
        },
        ch6: {
          title: 'Ch.6 · Battle of Shukai Plains', shortTitle: 'Ch.6 Shukai', mapTitle: 'Shukai Plains', hudShort: 'Shukai Plains',
          bossSummary: 'Wing Couriers → Starvation Awakening → Left Flank → Bananji', faction: 'Zhao · Shukai', region: 'E. Zhao · Great Plains', clearTag: 'Shukai Won',
          puzzleTitle: 'Shukai · Starvation Awakening Event', shortHint: 'No Rations! Wipe the Zhao flank in 6 rounds with +8% ATK/round Awakening!', clueHint: 'Rations banned! Wipe all foes in 6 rounds (+8% ATK/round & morale floor 75)!',
          opening: [
            { speaker: 'shin', text: 'Chapter 6: Shukai Plains! No retreat left—awaken the whole Hi Shin Unit and smash straight through!' },
            { speaker: 'kyokai', text: "First cut off the east couriers, push through the Starvation Awakening clash, then break Bananji's center." }
          ],
          nodeLabels: { shukai_wings: 'Wing Couriers', shukai_gate: 'Starvation Awakening', shukai_flank: 'Center Left Fort', shukai_boss: 'Shukai Center Boss' }
        },
        ch7: {
          title: 'Ch.7 · Eastern Push from Kanyou', shortTitle: 'Ch.7 East Push', mapTitle: 'Eastern Gorge', hudShort: 'Eastern Gorge',
          bossSummary: 'Valley Pass → Bushin Night Raid → Gourd Gorge → Houken Dual', faction: 'Zhao · Vanguard', region: 'E. Qin · Steep Gorge', clearTag: 'East Broken',
          puzzleTitle: 'East · Bushin Night Raid Event', shortHint: 'Repel Houken Raider (3-layer Shield) in 5 rounds with the opening Strike Spark!', clueHint: 'Repel Houken Raider in 5 rounds (Opening Strike Spark ×1.5 & +2 Break)!',
          opening: [
            { speaker: 'shin', text: 'Chapter 7: Eastern Push! Charge down Gourd Gorge, strike down Bushin Houken, and open the road to Luoyang!' },
            { speaker: 'karyoten', text: 'Bushin Night Raid strikes the south camp! Ignite the opening Strike Spark to shatter his 3-layer shield!' }
          ],
          nodeLabels: { east_pass: 'Valley Pass', east_stele: 'Bushin Night Raid', east_gorge: 'Gourd Ambush', east_duel: 'Bushin Trial' }
        },
        ch8: {
          title: 'Ch.8 · Final Battle of Luoyang', shortTitle: 'Ch.8 Luoyang', mapTitle: 'Luoyang Road', hudShort: 'Luoyang',
          bossSummary: 'Weishui Pass → Riboku Bagua Array → Changan → Luoyang Dual (Riboku)', faction: 'Grand Alliance', region: 'Central · Imperial Luoyang', clearTag: 'Realm Unified',
          puzzleTitle: 'Wuzhang · Riboku Bagua Array Event', shortHint: 'Blast the backline Bagua Core in 5 rounds (+20 SP & Tactic Spark ×1.65)!', clueHint: 'Defeat the backline Bagua Core within 5 rounds (Tactics ×1.65 & +20 SP on R1)!',
          opening: [
            { speaker: 'shin', text: 'The Final Chapter: Luoyang! Cross Weishui, shatter Riboku’s Bagua Array, take Changan, and unify the realm!' },
            { speaker: 'karyoten', text: 'Riboku’s Bagua Array blocks Wuzhang Plains! Use the opening +20 SP and Tactic Spark to destroy the backline Core!' }
          ],
          nodeLabels: { weishui_pass: 'Weishui Pass', wuzhang_puzzle: 'Riboku Bagua Array', changan_gate: 'Changan Gate', luoyang_dual: 'Luoyang Dual Boss' }
        }
      },
      ko: {
        ch0: {
          title: '서장 · 성호마을 출진 · 사감 관도 집결', shortTitle: 'Ch.0 성호관도', mapTitle: '성호관도', hudShort: '성호관도',
          bossSummary: '관도 목교(선발 연)→징병 교장(의용 숭)→외곽 숲(임시 동행 강외)→출진 비석(5인 편대)', faction: '위 정찰대', region: '진 서부 · 성호관도', clearTag: '5인 편대 결성',
          puzzleTitle: '성호마을 출진 · 사감 관도 집결', shortHint: '고향 친구 미평과 출발해 관도에서 선발대 연·의용군 숭·전화를 따라온 강외와 5인 편대를 꾸리세요!', clueHint: '',
          opening: [
            { speaker: 'shin', text: '성호마을에서 출발이다! 미평, 우리 마을에선 둘뿐이지만 관도에서 진군 선발대와 의용군 동료들을 만나 5인 편대를 맞춰 사감평원으로 돌격하자!' },
            { speaker: 'karyoten', text: '화살표나 자동이동으로 관도를 따라 합류해! 숙련자는 상단 스킵 버튼이나 설정에서 바로 5인으로 Ch.1에 진입할 수 있어!' }
          ],
          nodeLabels: { ch0_en: '관도 목교 · 선발 연 동행', ch0_suugen: '징병 교장 · 의용 숭 동행', ch0_kyokai: '외곽 초소 · 강외 임시 동행', ch0_depart: '전선 비석 · Ch.1 출진' }
        },
        ch1: {
          title: '제1장 · 사감평원 첫 출진', shortTitle: 'Ch.1 사감평원', mapTitle: '사감평원', hudShort: '사감평원',
          bossSummary: '박호신 + 위 중보병/궁병', faction: '위군', region: '진 · 관중 남원', clearTag: '사감 제압',
          puzzleTitle: '초진 행군 안내', shortHint: '수풀에서 금상자를 찾고 동북 관문의 박호신을 격파하라!', clueHint: '',
          opening: [
            { speaker: 'shin', text: '여기가 사감평원이군! 다들 나만 따라와, 동북 관문을 뚫고 천하대장군이 된다!' },
            { speaker: 'karyoten', text: '신, 너무 앞서가지 마! 수풀엔 위군 복병도 있지만 군량과 신병 상자도 숨어 있어!' }
          ],
          nodeLabels: { shakan_boss: '동북 관문 · 박호신' }
        },
        ch2: {
          title: '제2장 · 마양 요격전', shortTitle: 'Ch.2 마양', mapTitle: '마양 산곡', hudShort: '마양 산곡',
          bossSummary: '마양 전관→남익 봉화→북도 고채→조장 본진', faction: '조군 · 마양', region: '조 서부 · 북경 산관', clearTag: '마양 제패',
          puzzleTitle: '마양 · 남익 봉화대', shortHint: '봉화대 순서를 해독하고 북도를 넘어 조장 본진을 쳐라!', clueHint: '남익 봉화대 현장에서 점화 단서를 확인해 해독하세요.',
          opening: [
            { speaker: 'shin', text: '제2장 마양 요격전! 조군 선봉이 전관을 넘었어, 비신대 북령으로 돌파한다!' },
            { speaker: 'karyoten', text: '먼저 마양 전관을 뚫고, 남익 봉화대에서 점화 순서를 풀어 조장 본진을 공격하자!' }
          ],
          nodeLabels: { mayang_pass: '마양 전관', mayang_beacon: '남익 봉화대', mayang_ferry: '북도 고채', mayang_boss: '마양 고성' }
        },
        ch3: {
          title: '제3장 · 산양 포위전', shortTitle: 'Ch.3 산양', mapTitle: '산양 성교', hudShort: '산양 성교',
          bossSummary: '산양 전초→삼영 화계→밀림 언덕→윤호 본진', faction: '위군 · 산양', region: '위 동부 · 중원 하곡', clearTag: '산양 제패',
          puzzleTitle: '산양 · 순풍 화계진', shortHint: '바람 방향을 읽어 삼영을 불태우고 윤호 본진으로 진격하라!', clueHint: '삼영 화계진 현장에서 풍향 단서를 읽어 해독하세요.',
          opening: [
            { speaker: 'shin', text: '제3장 산양 포위전! 염파 사천왕 윤호가 동북 고지에 있다더군, 내가 직접 꺾어주마!' },
            { speaker: 'karyoten', text: '산양 전초진을 점령하고 삼영 화계진에 불을 붙인 뒤 윤호와 결전을 벌이자!' }
          ],
          nodeLabels: { sanyang_outpost: '산양 전초진', sanyang_fire: '삼영 화계진', sanyang_slope: '산양 밀림고개', sanyang_boss: '윤호 야습진' }
        },
        ch4: {
          title: '제4장 · 함곡관 수성전', shortTitle: 'Ch.4 함곡관', mapTitle: '함곡관 성벽', hudShort: '함곡관',
          bossSummary: '서문 보루→정란 소각→화공대→합종 연전(임무군→한명)', faction: '합종군', region: '진 동부 · 천하 웅관', clearTag: '함곡 사수',
          puzzleTitle: '함곡관 · 공성 정란 소각전', shortHint: '5턴 내 화공·화유·본능 점화로 공성 정란을 불태우라!', clueHint: '5턴 내 공성 정란 소각 (화공·화유·본능 점화 1.8× 피해)!',
          opening: [
            { speaker: 'shin', text: '제4장 함곡관 수성전! 육국 합종군이 몰려왔다, 이 철벽에서 천하 대군을 막아낸다!' },
            { speaker: 'karyoten', text: '서문 보루를 지키고 공성 정란을 불태워 합종군 총공격 2연전에 대비하자!' }
          ],
          nodeLabels: { hangu_vanguard: '함곡 서문보', hangu_gates: '정란 소각', hangu_rampart: '성벽 화공대', hangu_boss: '합종 총공격' }
        },
        ch5: {
          title: '제5장 · 업성 군량전', shortTitle: 'Ch.5 업성', mapTitle: '업성 군량로', hudShort: '업성 군량로',
          bossSummary: '열미 전성→야습 단량→알여 군량로→요운 결전', faction: '조군 · 업성', region: '조 남부 · 밀림 보급로', clearTag: '군량 차단',
          puzzleTitle: '업성 · 야습 단량 참수전', shortHint: '4턴 내 후열 치중대장을 처치해 조군 보급선을 끊어라!', clueHint: '4턴 내 후열 치중대장 참수 시 즉시 승리!',
          opening: [
            { speaker: 'shin', text: '제5장 업성 군량전! 열미와 알여 군량로를 연속 돌파해 조군 보급선을 끊어버리자!' },
            { speaker: 'karyoten', text: '북쪽 밀림 야습으로 치중대장을 먼저 베고 요운을 기습하자!' }
          ],
          nodeLabels: { ye_liewei: '열미 전성', ye_stealth: '야습 단량', ye_supply: '알여 군량로', ye_boss: '군량 결전' }
        },
        ch6: {
          title: '제6장 · 주해평원 결전', shortTitle: 'Ch.6 주해평원', mapTitle: '주해평원', hudShort: '주해평원',
          bossSummary: '양익 전령→단량 각성전→중군 좌익→마남자 결전', faction: '조군 · 주해', region: '조 동부 · 대평원', clearTag: '주해 제패',
          puzzleTitle: '주해 · 단량 배수 각성전', shortHint: '군량 금지・6턴 전멸전! 매 턴 각성 공격+8%로 마남자 전선을 뚫어라!', clueHint: '군량 금지・6턴 내 전멸 시 승리 (매 턴 각성 +8%, 사기 하한 75)!',
          opening: [
            { speaker: 'shin', text: '제6장 주해평원 결전! 물러설 곳은 없다, 비신대 전원 각성해서 평원을 뚫어버리자!' },
            { speaker: 'kyokai', text: '먼저 동쪽 전령을 끊고 단량 배수 각성전을 돌파한 뒤 마남자 중군을 뚫는다.' }
          ],
          nodeLabels: { shukai_wings: '양익 전령병', shukai_gate: '단량 각성전', shukai_flank: '중군 좌익채', shukai_boss: '주해 중군 결전' }
        },
        ch7: {
          title: '제7장 · 함양 동진전', shortTitle: 'Ch.7 함양 동진', mapTitle: '동진 관도', hudShort: '동진 관도',
          bossSummary: '사곡 험관→무신 야습전→호로협→무신 2연전', faction: '조군 · 동진', region: '진 동부 · 험준 협곡', clearTag: '동진 돌파',
          puzzleTitle: '동진 · 무신 야습 파패전', shortHint: '5턴 내 개전 본능 점화로 3층 패체 방패를 깨고 방난 야습을 격퇴하라!', clueHint: '5턴 내 방난 야습 분신 격퇴 (개전 본능 점화 1.5× & 추가 파방 +2)!',
          opening: [
            { speaker: 'shin', text: '제7장 함양 동진전! 절벽 잔도를 돌파해 무신 방난을 베고 낙양으로 길을 연다!' },
            { speaker: 'karyoten', text: '남안 야영에 【무신 야습전】이 들이닥쳤어! 개전 본능 점화로 3층 방패를 깨뜨리자!' }
          ],
          nodeLabels: { east_pass: '사곡 험관', east_stele: '무신 야습전', east_gorge: '호로협 복진', east_duel: '무신 시련관' }
        },
        ch8: {
          title: '제8장 · 낙양 최종 결전', shortTitle: 'Ch.8 결전 낙양', mapTitle: '관중 낙양', hudShort: '낙양 황성',
          bossSummary: '위수관→이목 팔괘진→장안→낙양 2연전(부수→이목)', faction: '천하연합군', region: '중원 · 낙양 황성', clearTag: '천하 통일',
          puzzleTitle: '오장원 · 이목 팔괘진 파진전', shortHint: '5턴 내 화공·수계 책략으로 후열 팔괘 진안을 격파해 대진을 무너뜨려라!', clueHint: '개전 SP+20 & 기책 화종! 5턴 내 후열 팔괘 진안 격파 (책략 1.65×)!',
          opening: [
            { speaker: 'shin', text: '드디어 최종장 낙양 결전! 위수관을 건너 이목 팔괘진과 장안을 뚫고 천하를 통일한다!' },
            { speaker: 'karyoten', text: '남쪽 오장원에 【이목 팔괘진】이 펼쳐져 있어! 개전 SP+20과 기책 점화로 후열 진안을 부수자!' }
          ],
          nodeLabels: { weishui_pass: '위수관', wuzhang_puzzle: '이목 팔괘진', changan_gate: '장안 성문', luoyang_dual: '낙양 2연전' }
        }
      }
    },
    codex: {
      ja: {
        shin: { name: '信', role: '秦軍・飛信隊隊長', quote: '「俺は天下の大将軍になる男だ！」', bio: '熱い闘志と圧倒的な突破力で先陣を切る若き隊長。高士気時の突撃は驚異的。' },
        kyokai: { name: '羌瘣', role: '秦軍・副長（巫舞）', quote: '「呼吸を落とす……ここからは私の間合いだ。」', bio: '伝説の暗殺剣「蚩尤」の巫舞を操る剣士。城戸村出身ではなく戦火を辿り蛇甘前線で暫定同行し、後段で正式入隊する。' },
        karyoten: { name: '河了貂', role: '飛信隊軍師', quote: '「みんな合図に合わせて！火計と陣形は任せて！」', bio: '藁の蓑がトレードマークの軍師。SPを操り火計・激励・解策計で戦局を支配する。' },
        en: { name: '淵', role: '飛信隊副長（先遣鉄盾）', quote: '「怖気づくな！このワシが最前線で支える！」', bio: '城戸官道で新兵を援護し同行する秦軍先遣の古参。重盾と高い兵力で陣線を堅く支える。' },
        bihei: { name: '尾平', role: '飛信隊歩兵', quote: '「足は震えてるけど、仲間は絶対に見捨てねえ！」', bio: '信と城戸村から共に出陣したムードメーカー。土壇場で踏ん張り隊の士気を盛り上げる槍兵。' },
        suugen: { name: '崇原', role: '飛信隊歩兵長（義勇）', quote: '「剣を掲げろ！隊長に続いて血路を拓くぞ！」', bio: '徴兵校場で合流し同行する秦の義勇精鋭剣士。確かな剣技で歩兵列を整然と率いる実力者。' },
        sosui: { name: '楚水', role: '飛信隊副長（騎兵）', quote: '「騎兵翼はこの楚水に任せろ、陣形は崩させん！」', bio: '第2章馬陽制覇後に加入する沈着な騎兵副長。攻守のバランスに優れる。' },
        gakurai: { name: '岳雷', role: '秦軍・飛麃重騎隊長', quote: '「麃公様の意志を継ぎ、重騎で押し潰す！」', bio: '第4章函谷関後に合流する飛麃重騎の猛将。屈強な兵力で正面突破を担う。' },
        naki: { name: '那貴', role: '飛信隊遊撃隊長', quote: '「気だるそうに見えるか？斬る時ゃ誰より速いぜ。」', bio: '第6章朱海平原後に正式加入する奇襲の名手。高い武力と士気で強敵を狩る。' },
        ouki: { name: '王騎', role: '秦国六大将軍（彩蛋）', quote: '「ンフフ…天下の大将軍の景色を見せてあげましょう！」', bio: '「秦の怪鳥」と謳われた伝説の大将軍。参戦時は【彩蛋戦績】として別枠記録。' },
        bakukoshin: { name: '縛虎申', role: 'Ch.1 蛇甘関所守将', quote: '「蛇甘平原の関所は一歩たりとも通さん！」', bio: '真紅の双角兜を纏う猛将。鋸歯の重戟を振るい東北関所に立ちはだかる。' },
        ch2_zhaozhuang: { name: '趙荘', role: 'Ch.2 趙軍・馬陽総大将', quote: '「三関を抜いて馬陽まで来たか…本陣の威を受けよ！」', bio: '馬陽古城を統べる趙軍総大将。先鋒騎兵と重騎で山谷の守りを固める。' },
        ch3_rinko: { name: '猛将輪虎', role: 'Ch.3 廉頗四天王・双刃', quote: '「双刃が交わる刹那、勝負は決まる！」', bio: '赤いマフラーを翻す疾風の双剣将。目にも留まらぬ連撃で飛信隊に迫る。' },
        ch4_kanmei: { name: '大将汗明', role: 'Ch.4 合従軍・楚の巨将', quote: '「ワシの巨錘の前では、すべて塵と化す！」', bio: '楚の金冠を戴く至強の巨漢。大地を揺るがす巨錘で函谷関を威圧する。' },
        ch7_houken: { name: '武神龐煖', role: 'Ch.7 趙軍・三大天武神', quote: '「凡人ごときが、武の極みに立つ資格があるか？」', bio: '求道の果てに武神を名乗る絶世の怪物。破天の大矛で東進の道を阻む。' },
        ch8_riboku: { name: '大将軍李牧', role: 'Ch.8 天下連合・総帥', quote: '「この天下の盤面は、十手先まで読み切っている。」', bio: '白貂の袍と羽扇を携える稀代の知将。八卦の奇陣で洛陽最終戦を統べる。' }
      },
      en: {
        shin: { name: 'Shin', role: 'Qin · Hi Shin Captain', quote: '"I will become a Great General under the Heavens!"', bio: 'A fiery young captain whose relentless charge breaks enemy lines at high morale.' },
        kyokai: { name: 'Kyoukai', role: 'Qin · Lt. (Shiyuu Dance)', quote: '"Slow your breath... now you are in my rhythm."', bio: 'Master of the Shiyuu sword dance; not from Joto Village, she follows the flames of war as a temporary front-line companion before formally joining later.' },
        karyoten: { name: 'Karyo Ten', role: 'Hi Shin Strategist', quote: '"Follow my signal—leave Fire Tactics and Formations to me!"', bio: 'Owl-hooded genius strategist managing SP for Fire, Rally, and Counter-Formation plays.' },
        en: { name: 'En', role: 'Hi Shin Lt. (Vanguard Shield)', quote: '"Stand firm! Old En holds the front line!"', bio: 'Steadfast Qin vanguard veteran who escorts recruits along Joto Road and anchors the front line.' },
        bihei: { name: 'Bihei', role: 'Hi Shin Spearman', quote: '"My knees are shaking, sure—but I never leave a comrade!"', bio: "Shin's loyal comrade who marches out of Joto Village beside him and lifts squad morale." },
        suugen: { name: 'Suugen', role: 'Infantry Cmdr (Volunteer)', quote: '"Raise your blades! Carve a path behind Captain Shin!"', bio: 'Skilled Qin volunteer swordsman who links up at the muster yard and leads the infantry line.' },
        sosui: { name: 'Sosui', role: 'Cavalry Lieutenant', quote: '"Leave the cavalry flank to me—our line will not waver!"', bio: 'Composed cavalry officer joining after Ch.2 Bayou; excels at steady offense and defense.' },
        gakurai: { name: 'Gakurai', role: 'Hi Hyou Heavy Cav', quote: '"For Duke Hyou—crush straight through them!"', bio: 'Heavy cavalry veteran joining after Ch.4 Kankoku with towering HP and sheer frontal force.' },
        naki: { name: 'Naki', role: 'Recon & Ambush Capt.', quote: '"Look lazy? Wait until my blade starts swinging."', bio: 'Swift ambush specialist joining after Ch.6 Shukai; high STR and morale finisher.' },
        ouki: { name: 'Ouki', role: 'Qin Six Great (Bonus)', quote: '"Nfufu... behold the view of a Great General!"', bio: 'The legendary Monstrous Bird of Qin! Unlocked via Ch.1 Chest or OUKI cheat (tracked in Bonus Record).' },
        bakukoshin: { name: 'Bakukoshin', role: 'Ch.1 Dakan Pass Boss', quote: '"Not a single step past the Dakan Plains pass!"', bio: 'Fierce horned-helm general wielding a jagged heavy halberd at the NE Pass.' },
        ch2_zhaozhuang: { name: 'Zhao Zhuang', role: 'Ch.2 Zhao Bayou Cmdr', quote: '"Through three gates to Bayou? Face our main force!"', bio: 'Supreme commander of Bayou Citadel directing mountain cavalry and heavy guards.' },
        ch3_rinko: { name: 'Rinko', role: 'Ch.3 Twin-Blade General', quote: '"Victory is decided the instant twin blades cross!"', bio: "Agile dual-sword master of Renpa's Four Heavenly Kings, striking like wind." },
        ch4_kanmei: { name: 'Kanmei', role: 'Ch.4 Chu Colossus', quote: '"Before my great mace, all crumbles to dust!"', bio: 'Towering champion of Chu shaking Kankoku Pass with his earth-shattering mace.' },
        ch7_houken: { name: 'Houken', role: 'Ch.7 Three Heavens Bushin', quote: '"Mere mortals dare stand before the pinnacle of might?"', bio: 'Self-proclaimed Pathseeker Bushin blocking the Eastern Push with his heavens-splitting glaive.' },
        ch8_riboku: { name: 'Riboku', role: 'Ch.8 Supreme Strategist', quote: '"This board of the realm was solved ten moves ago."', bio: 'Peerless grand strategist commanding the Eight-Trigram array at the Imperial Luoyang finale.' }
      },
      ko: {
        shin: { name: '신', role: '진군 · 비신대 대장', quote: '"나는 천하대장군이 될 사나이다!"', bio: '불타는 투지와 돌파력으로 선봉을 뚫는 소년 대장. 높은 사기 돌격이 압도적이다.' },
        kyokai: { name: '강외', role: '진군 · 부장 (무무)', quote: '"호흡을 가다듬는다… 지금부터는 내 리듬이야."', bio: '치우 무무를 펼치는 검객. 성호마을 출신이 아니며 전화를 따라 전선에서 임시 동행한 뒤 후반에 정식 입대한다.' },
        karyoten: { name: '하료초', role: '비신대 군사', quote: '"모두 신호에 맞춰! 화공과 진형은 나한테 맡겨!"', bio: '부엉이 두건을 쓴 천재 군사. SP로 화공·격려·해책계를 지휘한다.' },
        en: { name: '연', role: '비신대 부장 (선발 철방패)', quote: '"겁먹지 마라! 이 몸이 최전선에서 버텨주마!"', bio: '성호 관도에서 신병을 호위하며 동행하는 진군 선발대 베테랑. 거대 방패로 최전선을 지킨다.' },
        bihei: { name: '미평', role: '비신대 보병', quote: '"다리는 좀 떨려도 동료는 절대 안 버려!"', bio: '신과 성호마을에서 함께 출진한 고향 창병. 위기 순간 끝까지 버텨 사기를 끌어올린다.' },
        suugen: { name: '숭원', role: '비신대 보병장 (의용)', quote: '"검을 들어라! 대장을 따라 혈로를 뚫는다!"', bio: '징병 교장에서 합류해 동행하는 진나라 의용군 정예 검사. 탄탄한 검술로 보병 대열을 이끈다.' },
        sosui: { name: '초수', role: '비신대 기병 부장', quote: '"기병 측면은 내게 맡겨라, 진형은 흔들리지 않는다!"', bio: '제2장 마양 제패 후 합류하는 침착한 기병 부장. 공수 균형이 뛰어나다.' },
        gakurai: { name: '악뢰', role: '진군 · 비표 중기 대장', quote: '"표공 어르신의 뜻대로 중기병으로 밀어버린다!"', bio: '제4장 함곡관 후 합류하는 중기병 맹장. 막강한 병력으로 정면을 돌파한다.' },
        naki: { name: '나귀', role: '비신대 유격 대장', quote: '"나른해 보여도 벨 땐 누구보다 빠르다고."', bio: '제6장 주해평원 후 정식 합류하는 기습 명장. 높은 무력과 사기로 강적을 벤다.' },
        ouki: { name: '왕기', role: '진국 육대장군 (특전)', quote: '"응후후… 천하대장군의 풍경을 보여주지!"', bio: '진의 괴조라 불린 전설의 대장군. 참전 시 [특전 전적]으로 분리 기록된다.' },
        bakukoshin: { name: '박호신', role: 'Ch.1 사감 관문 수장', quote: '"사감평원 관문은 한 걸음도 못 지나간다!"', bio: '붉은 쌍각 투구의 맹장. 톱날 중극을 휘두르며 동북 관문을 지킨다.' },
        ch2_zhaozhuang: { name: '조장', role: 'Ch.2 조군 마양 총대장', quote: '"삼관을 뚫고 마양까지 왔나? 본진의 위세를 받아라!"', bio: '마양 고성을 지키는 조군 총수. 선봉 기병과 중기병으로 산곡 방어선을 구축한다.' },
        ch3_rinko: { name: '맹장 윤호', role: 'Ch.3 염파 사천왕 · 쌍검', quote: '"쌍검이 교차하는 순간 승부는 끝난다!"', bio: '붉은 목도리를 휘날리는 질풍의 쌍검 명장. 번개 같은 연격으로 비신대를 압박한다.' },
        ch4_kanmei: { name: '대장 한명', role: 'Ch.4 합종군 · 초 거장', quote: '"내 거대 철퇴 앞에선 모두 가루가 될 뿐!"', bio: '초나라 최강의 거한. 대지를 울리는 철퇴로 함곡관 성벽을 위협한다.' },
        ch7_houken: { name: '무신 방난', role: 'Ch.7 조군 삼대천 무신', quote: '"필부가 감히 무의 정점 앞에 서려 하는가?"', bio: '구도의 무신을 자처하는 절세 괴물. 파천의 대모로 동진의 길을 가로막는다.' },
        ch8_riboku: { name: '대장군 이목', role: 'Ch.8 천하연합 총수', quote: '"이 천하의 바둑판은 이미 열 수 앞까지 읽었다."', bio: '흰 담비 털옷과 우선을 든 희대의 지장. 팔괘 기진으로 낙양 최종전을 지휘한다.' }
      }
    },
    sets: {
      ja: {
        ch1: { name: '蛇甘初陣共鳴', effect: '全軍武+3' },
        ch2: { name: '馬陽破趙共鳴', effect: '全軍兵+35' },
        ch3: { name: '山陽火襲共鳴', effect: '火計威+15' },
        ch4: { name: '函谷鉄壁共鳴', effect: '兵+50・武+2' },
        ch5: { name: '鄴城断糧共鳴', effect: '兵糧+1・SP+6' },
        ch6: { name: '朱海覚醒共鳴', effect: '全軍武+4' },
        ch7: { name: '東進破神共鳴', effect: '火威+18・SP+8' },
        ch8: { name: '洛陽統一共鳴', effect: '武+6・兵+60' }
      },
      en: {
        ch1: { name: 'Dakan Set', effect: 'All STR +3' },
        ch2: { name: 'Bayou Set', effect: 'All HP +35' },
        ch3: { name: 'Sanyou Set', effect: 'Fire DMG +15' },
        ch4: { name: 'Kankoku Set', effect: 'HP +50 · STR +2' },
        ch5: { name: 'Gyou Set', effect: 'Rations +1 · SP +6' },
        ch6: { name: 'Shukai Set', effect: 'All STR +4' },
        ch7: { name: 'East Set', effect: 'Fire +18 · SP +8' },
        ch8: { name: 'Luoyang Set', effect: 'STR +6 · HP +60' }
      },
      ko: {
        ch1: { name: '사감 초진 공명', effect: '전군 무+3' },
        ch2: { name: '마양 파조 공명', effect: '전군 병+35' },
        ch3: { name: '산양 화습 공명', effect: '화공 위력+15' },
        ch4: { name: '함곡 철벽 공명', effect: '병+50 · 무+2' },
        ch5: { name: '업성 단량 공명', effect: '군량+1 · SP+6' },
        ch6: { name: '주해 각성 공명', effect: '전군 무+4' },
        ch7: { name: '동진 파신 공명', effect: '화공+18 · SP+8' },
        ch8: { name: '낙양 통일 공명', effect: '무+6 · 병+60' }
      }
    },
    relics: {
      ja: {
        chest_rations: { n: '行軍兵糧箱', e: '兵糧+1' }, chest_steed: { n: '名馬赤兎鞍具', e: '速度+18%' },
        chest_bronze_blade: { n: '古秦鍛鋼剣匣', e: '全軍武+6' }, chest_ouki_scroll: { n: '王騎令旗金箱', e: '王騎解放' },
        ch2_bracer: { n: '玄鉄の籠手', e: '全軍武+3' }, ch2_tally: { n: '飛信兵符', e: 'SP上限+5' }, ch2_steed_charm: { n: '赤駒玉佩', e: '全軍兵+25' },
        ch3_spear: { n: '破甲短槍', e: '全軍武+3' }, ch3_scroll: { n: '火計竹簡', e: '火計+15' }, ch3_ration_pack: { n: '秘道兵糧袋', e: '兵糧+1' },
        ch4_shield: { n: '鉄壁大盾', e: '全軍兵+35' }, ch4_drum: { n: '激励軍鼓', e: 'SP上限+6' }, ch4_powder: { n: '破城火油筒', e: '火計+20' },
        ch5_quiver: { n: '連弩矢筒', e: '全軍武+4' }, ch5_tally: { n: '断糧兵符', e: 'SP上限+6' }, ch5_elixir: { n: '行軍秘薬', e: '全軍兵+40' },
        ch6_banner: { n: '覚醒軍旗', e: '全軍武+4' }, ch6_charm: { n: '蚩尤護符', e: 'SP上限+8' }, ch6_blade: { n: '飛信破陣刃', e: '全軍武+5' },
        ch7_jade: { n: '回気玉佩', e: 'SP上限+8' }, ch7_tome: { n: '破陣兵法巻', e: '火計+25' }, ch7_sword: { n: '神鉄長剣', e: '全軍武+6' },
        ch8_jinxian: { n: '金仙兵糧丸', e: '兵糧+1・兵+50' }, ch8_thunder: { n: '破雷宝玉', e: '火計+30・SP+10' }, ch8_fulong: { n: '伏龍玄盾', e: '全軍武+6・兵+60' }
      },
      en: {
        chest_rations: { n: 'March Ration Box', e: 'Rations +1' }, chest_steed: { n: 'Red Steed Saddle', e: 'Speed +18%' },
        chest_bronze_blade: { n: 'Qin Forged Blade', e: 'All STR +6' }, chest_ouki_scroll: { n: 'Ouki Banner Chest', e: 'Unlock Ouki' },
        ch2_bracer: { n: 'Dark Iron Bracer', e: 'All STR +3' }, ch2_tally: { n: 'Hi Shin Tally', e: 'Max SP +5' }, ch2_steed_charm: { n: 'Crimson Jade', e: 'All HP +25' },
        ch3_spear: { n: 'Armor-Piercer', e: 'All STR +3' }, ch3_scroll: { n: 'Fire Scroll', e: 'Fire +15' }, ch3_ration_pack: { n: 'Secret Rations', e: 'Rations +1' },
        ch4_shield: { n: 'Iron Greatshield', e: 'All HP +35' }, ch4_drum: { n: 'Rally War Drum', e: 'Max SP +6' }, ch4_powder: { n: 'Siege Oil Keg', e: 'Fire +20' },
        ch5_quiver: { n: 'Crossbow Quiver', e: 'All STR +4' }, ch5_tally: { n: 'Supply Seal', e: 'Max SP +6' }, ch5_elixir: { n: 'March Elixir', e: 'All HP +40' },
        ch6_banner: { n: 'Awakening Banner', e: 'All STR +4' }, ch6_charm: { n: 'Shiyuu Charm', e: 'Max SP +8' }, ch6_blade: { n: 'Breaker Blade', e: 'All STR +5' },
        ch7_jade: { n: 'Spirit Jade', e: 'Max SP +8' }, ch7_tome: { n: 'Tactics Tome', e: 'Fire +25' }, ch7_sword: { n: 'Divine Iron Sword', e: 'All STR +6' },
        ch8_jinxian: { n: 'Golden Elixir', e: 'Rations +1 · HP +50' }, ch8_thunder: { n: 'Stormbreaker Orb', e: 'Fire +30 · SP +10' }, ch8_fulong: { n: 'Dragon Aegis', e: 'STR +6 · HP +60' }
      },
      ko: {
        chest_rations: { n: '행군 건량 상자', e: '군량+1' }, chest_steed: { n: '명마 적토 안장', e: '속도+18%' },
        chest_bronze_blade: { n: '고진 단강 검함', e: '전군 무+6' }, chest_ouki_scroll: { n: '왕기 령기 금상자', e: '왕기 해금' },
        ch2_bracer: { n: '현철 호완', e: '전군 무+3' }, ch2_tally: { n: '비신 병부', e: 'SP+5' }, ch2_steed_charm: { n: '적구 옥패', e: '전군 병+25' },
        ch3_spear: { n: '파갑 단창', e: '전군 무+3' }, ch3_scroll: { n: '화계 죽간', e: '화공+15' }, ch3_ration_pack: { n: '비밀 군량주머니', e: '군량+1' },
        ch4_shield: { n: '철벽 대방패', e: '전군 병+35' }, ch4_drum: { n: '격려 군고', e: 'SP+6' }, ch4_powder: { n: '파성 화유통', e: '화공+20' },
        ch5_quiver: { n: '연노 화살통', e: '전군 무+4' }, ch5_tally: { n: '단량 병부', e: 'SP+6' }, ch5_elixir: { n: '행군 비약', e: '전군 병+40' },
        ch6_banner: { n: '각성 군기', e: '전군 무+4' }, ch6_charm: { n: '치우 부적', e: 'SP+8' }, ch6_blade: { n: '비신 파진도', e: '전군 무+5' },
        ch7_jade: { n: '회기 옥패', e: 'SP+8' }, ch7_tome: { n: '파진 병법서', e: '화공+25' }, ch7_sword: { n: '신철 장검', e: '전군 무+6' },
        ch8_jinxian: { n: '금선 군량환', e: '군량+1·병+50' }, ch8_thunder: { n: '파뢰 보옥', e: '화공+30·SP+10' }, ch8_fulong: { n: '복룡 현순', e: '무+6·병+60' }
      }
    }
  },

  // 提案 N：Ch.2–Ch.8 地圖神祕旅將切磋／古碑奇遇點（每章 1 處獨立奇遇，支援切磋實戰或請益兵法）
  chapterTravelers: {
    ch2: {
      id: 'trav_ch2', x: 390, y: 456, name: '蒙恬', role: '樂華隊隊長・游騎奇遇',
      preset: 'sosui', color: '#4de3ff', icon: '🐎',
      quote: '「信，馬陽山谷地形險惡，要不要跟我的樂華游騎先過兩招熱熱身？」',
      desc: '【樂華游騎切磋】：可與蒙恬進行一場不耗主線兵力的友誼演武，或請益游騎機動兵法（立刻全軍回復 25% 兵力＋下戰開場軍氣 +25%・SP +15）！',
      sparTitle: '奇遇切磋・樂華游騎隊', sparTerrain: '山谷', enemyForm: 'chongfang', strScale: 0.92, hpScale: 0.88
    },
    ch3: {
      id: 'trav_ch3', x: 424, y: 464, name: '王賁', role: '玉鳳隊隊長・槍術奇遇',
      preset: 'shin', color: '#87c5ff', icon: '🔱',
      quote: '「山陽之戰不容失手。飛信隊若連我玉鳳的槍勢都接不下，就趁早退後！」',
      desc: '【玉鳳槍陣切磋】：接受王賁友誼槍陣挑戰（勝出獲軍功＋演武熱身），或觀摩龍指槍法（全軍回復 25%＋下戰開場士氣 +10・軍氣 +25%）！',
      sparTitle: '奇遇切磋・玉鳳槍騎隊', sparTerrain: '平原', enemyForm: 'yulin_e', strScale: 0.98, hpScale: 0.95
    },
    ch4: {
      id: 'trav_ch4', x: 430, y: 128, name: '騰將軍', role: '王騎遺脈・六將古法',
      preset: 'ouki', color: '#ffd84d', icon: '⚔',
      quote: '「法魯法魯…合縱軍兵臨函谷關，讓我看看飛信隊對護盾與斷招的火候吧！」',
      desc: '【騰將軍指點】：與騰將軍進行高階破盾切磋，或領悟王騎軍六將古兵法（全軍回復 25%＋下戰開場軍氣 +25%・SP 回滿）！',
      sparTitle: '奇遇切磋・騰將軍親衛', sparTerrain: '城關', enemyForm: 'chongfang', strScale: 1.04, hpScale: 1.02
    },
    ch5: {
      id: 'trav_ch5', x: 512, y: 462, name: '桓騎密探', role: '野戰奇襲・心理奇策',
      preset: 'naki', color: '#ff8a5b', icon: '🗡',
      quote: '「嘿，正攻打鄴城太費勁啦——要試試我們野戰軍的側翼伏擊手法嗎？」',
      desc: '【野戰奇襲切磋】：與桓騎先鋒演練前後排夾擊，或換取趙軍糧道情資（全軍回復 25%＋下戰開場士氣 +10・軍氣 +25%）！',
      sparTitle: '奇遇切磋・桓騎奇襲隊', sparTerrain: '密林', enemyForm: 'yulin_e', strScale: 1.06, hpScale: 1.04
    },
    ch6: {
      id: 'trav_ch6', x: 146, y: 442, name: '羌禮', role: '蚩尤雙刃・巫舞切磋',
      preset: 'kyokai', color: '#c7a4ff', icon: '⚡',
      quote: '「喂，信！朱海平原殺氣正濃，先陪我試試新磨好的雙刃呼吸法吧！」',
      desc: '【蚩尤劍道切磋】：迎戰高速突擊巫舞隊（絕佳斷招練習），或共鳴呼吸法（全軍回復 25%＋下戰開場軍氣 +30%・士氣 +12）！',
      sparTitle: '奇遇切磋・蚩尤劍道試煉', sparTerrain: '平原', enemyForm: 'yulin_e', strScale: 1.1, hpScale: 1.05
    },
    ch7: {
      id: 'trav_ch7', x: 324, y: 118, name: '昌平君', role: '秦國軍總司令・咸陽兵書',
      preset: 'karyoten', color: '#54f078', icon: '📜',
      quote: '「河了貂、信，咸陽東進關乎大秦命脈。先在我推演的八卦陣中驗收成果！」',
      desc: '【總司令兵學推演】：破演昌平君八卦試煉陣，或研讀咸陽兵書（全軍回復 25%＋下戰開場 SP 回滿・軍氣 +25%）！',
      sparTitle: '奇遇切磋・咸陽兵學陣', sparTerrain: '城關', enemyForm: 'bagua', strScale: 1.12, hpScale: 1.08
    },
    ch8: {
      id: 'trav_ch8', x: 432, y: 116, name: '秦王密使', role: '咸陽王詔・洛陽犒師',
      preset: 'ouki', color: '#ffe57f', icon: '👑',
      quote: '「奉秦王嬴政密詔：洛陽雙戰在即，賜飛信隊王師演武與御前犒軍！」',
      desc: '【御前王師切磋】：與大秦親衛演練終局雙武陣，或接領王詔犒師（全軍回復 35%＋下戰開場士氣 +15・軍氣 +35%・SP 回滿）！',
      sparTitle: '奇遇切磋・大秦御前親衛', sparTerrain: '隘口', enemyForm: 'bagua', strScale: 1.16, hpScale: 1.12
    }
  },

  // 提案 F：深度四語本地化表（Boss Rush／戰術／陣型／道具／地圖 HUD／教學／地形光環）
  deepI18n: {
    zh: {
      rushBtn: '🔥 名將連戰', rushTitle: '🔥 無盡名將車輪戰', rushCertTitle: '無盡名將連戰證書',
      rushHudTag: '連戰', rushRetreatSub: '結算撤離',
      mapBattle: '戰局', mapHub: '營', mapTitle: '標題', mapHeal: '營地休整',
      encModes: { normal: '⚔ 一般', lure: '🥁 引敵', avoid: '🥷 避敵' },
      tutSteps: ['①選敵', '②攻擊', '③結束回合'],
      tacticsTitle: '軍師戰術', formTitle: '切換陣型（不耗行動）', itemTitle: '行軍行囊',
      rationsName: '軍糧', rationsDesc: '回復單一我方武將 230 兵力並提升士氣 +6',
      itemsCatalog: {
        rations:     { name: '軍糧',     desc: '回復單一存活我方武將 230 兵力並提升士氣 +6' },
        sp_tonic:    { name: '智復丹',   desc: '立即回復軍師 SP +30 並提振出手武將士氣 +4（不畏糧道受阻）' },
        revive_pill: { name: '招魂丹',   desc: '喚醒一名已陣亡我方武將重返戰線（回復 50% 兵力・士氣 68）' },
        siege_oil:   { name: '破城火油', desc: '不耗 SP 焚燒鎖定敵軍（155 基礎傷・破盾 +2・敵士氣 -8）' }
      },
      stratUi: {
        head: '🪶 軍師任命（《吞食天地》核心軍制）',
        sub: '自由指派本陣軍師！即時切換戰場頭像與專屬戰術光環（楚水另加 SP 上限 +16、王騎 +8；免費切換、自動保存）。',
        current: '✓ 現任軍師',
        appoint: '▸ 任命軍師',
        locked: '🔒 需王騎令旗',
        lockedRecruit: '🔒 需 Ch.2 入隊',
        dualRoleBadge: '⚔ 副長兼任・僅套用軍師光環（不重複加武力）',
        bagHint: '行囊',
        allAlive: '目前我軍全員生龍活虎，無需使用招魂丹！',
        spFullHint: '目前軍師策略值已滿，可留待長戰使用！',
        useTonicBtn: '服下智復丹（SP +{amt}・士氣 +4）'
      },
      strategists: {
        karyoten: { name: '河了貂', short: '貂', role: '本陣軍師・全能回策', passive: '每回合軍師回 SP +8（基準+3），全計策均衡穩健', quote: '「交給我河了貂！看清敵軍破綻，一舉逆轉戰局！」' },
        kyokai:   { name: '羌瘣',   short: '瘣', role: '巫舞奇謀・副長兼任', passive: '全戰術消耗 -3 SP、火計／水計傷害 +12%（僅軍師光環，不重複加武力）', quote: '「呼吸已定……以最少的破綻，一舉貫穿敵陣要害。」' },
        sosui:    { name: '楚水',   short: '楚', role: '兵站副長・鐵壁續航', passive: '最大 SP +16、激勵／軍糧回血 +18%、每戰加帶 +1 智復丹（通關 Ch.2 解鎖）', quote: '「穩住兵站與傷兵，雙連戰再長我們也撐得住！」' },
        ouki:     { name: '王騎',   short: '王', role: '天下大將軍・威懾破盾', passive: '開戰全軍士氣 +10、智力 98、火／水計破盾額外 +1 段', quote: '「ンフフ……讓大將軍親自指點戰場大勢吧！」' }
      },
      tactics: {
        fire_attack: { name: '火攻', desc: '以火勢焚燒鎖定敵軍，造成高智力傷害、降士氣並破盾 +2' },
        water_flood: { name: '水計', desc: '引洪流沖擊鎖定敵軍（🌧暴雨天威力 +35%・破盾 +3），沖散士氣' },
        rally:       { name: '激勵', desc: '回復全體我軍兵力並提升士氣 +14' },
        feint:       { name: '疑兵', desc: '動搖全體敵軍軍心，大幅降低敵軍士氣' },
        dispel:      { name: '解策計', desc: '破解敵軍奇陣、削弱 Boss 護盾 2 層並提振全軍士氣' }
      },
      warSealUi: {
        head: '🔱 名器戰印配裝（3 流派暗寶共鳴）',
        sub: '依已尋獲暗寶數（0–4＝I 階｜5–12＝II 階｜13+＝III 階）動態升階！進場前自由切換主印流派（自動保存）。',
        tierFmt: '暗寶共鳴 {tier} 階（{found}/25）',
        active: '✓ 配裝中',
        equip: '▸ 切換此戰印',
        seals: {
          breaker:   { name: '破陣猛攻印', role: '突擊破盾流', descFmt: '單點/突擊傷 +{atk}%（破防王 +{brk}%）、突擊額外破盾 +1{bond}' },
          tactician: { name: '智謀連計印', role: '省策回藍流', descFmt: '火/水計威力 +{tac}%、計策省 SP -{disc}%、每回合額外回 SP +{reg}' },
          ironwall:  { name: '鐵壁反擊印', role: '減傷荊棘流', descFmt: '全軍受損 -{def}%、前排/固守受擊反震 {thorn}% 武力{extra}' }
        }
      },
      heroTraitsUi: {
        traits: {
          shin:    { name: '斬首突進', shortDesc: '對主將+8%傷；擊殺敵軍時士氣+10、軍氣+12%，並免費對殘敵發動追擊斬（0.60×，每回合 1 次）' },
          kyokai:  { name: '巫舞深呼吸', shortDesc: '單點普攻發動「巫舞連斬」（追加 0.58× 斬擊＋破盾+1），次輪調息回血 10% 後再啟巫舞' },
          en:      { name: '副長死守', shortDesc: '每回合 1 次：信或低血（<45%）友軍遇襲時自動援護扛傷（自身血>25%），該擊減傷 30%' },
          bihei:   { name: '戰場裝死', shortDesc: '每場 1 次：受致命傷時倒地裝死保留 8% 兵力存活，全軍士氣+10、軍氣+15% 並偷襲反刺（0.45×）' },
          suugen:  { name: '步兵劍陣反擊', shortDesc: '受近戰攻擊存活時反斬 42% 武力傷害（破盾+1），並振奮前排同袍士氣 +4' },
          sosui:   { name: '騎兵切後排', shortDesc: '攻擊敵方後排／弓策單位時無視前排掩護，傷害 +22% 並額外削弱目標士氣 -8' },
          gakurai: { name: '飛麃重騎輾壓', shortDesc: '鎮守前排時對護盾／結陣敵軍傷害 +18%，且單點普攻額外破盾 +1 層' },
          naki:    { name: '游擊背刺斬', shortDesc: '攻擊半血以下（≤55%）或破防／昏迷目標時傷害 +30%，並回復自身 8% 該擊傷害兵力' },
          ouki:    { name: '怪鳥威壓', shortDesc: '普攻震懾敵軍全線（其餘敵軍士氣 -6）並附帶額外破盾 +1 層' }
        }
      },
      masterRelicUi: {
        headFmt: '💠 暗寶戰術主槽構築（{c}/{m} 槽）',
        keepBaseBadge: '25件基礎加成照常保留',
        sub: '已尋獲暗寶除永久疊加面板外，另可挑選 2 件裝入「戰術主槽」啟動進階流派詞條（破陣／奇策／續航／連攜／破盾自由混搭；FX2- 完整備份）。',
        slotLabelFmt: '戰術主槽 {n}',
        emptyTag: '空槽',
        emptyHint: '點選下方已尋獲暗寶「💠 裝入主槽」啟動進階流派詞條',
        removeBtn: '✕ 卸下',
        equipBtn: '💠 裝入主槽',
        equippedBtn: '✓ 主槽生效中',
        perkPrefix: '💠 主槽詞條：',
        stackNote: '（同流派 70%）',
        archetypes: {
          assault: { name: '破陣猛攻槽', shortEffect: '單體普攻 +10%・突擊率 +8%' },
          tactics: { name: '烈火奇策槽', shortEffect: '火計／水計威力 +14%・戰術耗 SP -2' },
          sustain: { name: '鐵壁續航槽', shortEffect: '受擊減傷 -8%・回合末全員回血 +4%' },
          swift:   { name: '疾風連攜槽', shortEffect: '軍氣獲取 +25%・開戰全軍士氣 +8' },
          breaker: { name: '霸主破盾槽', shortEffect: '突擊／計策破盾 +1 層・破防後傷害 +14%' }
        }
      },
      formations: {
        dispersed:   { name: '散開陣', short: '攻防均衡', desc: '標準散開隊形，攻守平衡無破綻（攻100%／受損100%）' },
        fish_scale:  { name: '魚鱗陣', short: '受損-28%', desc: '重甲層層護衛，大幅降低敵軍傷害（受損-28%／攻-10%）' },
        crane_wing:  { name: '鶴翼陣', short: '攻擊+25%', desc: '兩翼包抄猛攻，顯著強化我方輸出（攻+25%／受損+15%）' },
        white_horse: { name: '白馬陣', short: '破沖方二連', desc: '疾馳騎射！剋【沖方陣】必二連破陣，平時 22% 追擊' }
      },
      terrainShort: {
        fort: '城關・前排-12%・火解破盾+1',
        forest: '密林・火+22%・夾擊+8%',
        canyon: '峽谷・後排+15%・回SP+3',
        plains: '原野・騎陣+12%・突擊+10%',
        hills: '高地・攻+10%・突率+8%'
      }
    },
    ja: {
      rushBtn: '🔥 名将連戦', rushTitle: '🔥 無限名将ボスラッシュ', rushCertTitle: '無限名将連戦 戦功証',
      rushHudTag: '連戦', rushRetreatSub: '連戦清算',
      mapBattle: '戦局', mapHub: '営', mapTitle: '表題', mapHeal: '野営休養',
      encModes: { normal: '⚔ 通常', lure: '🥁 誘敵', avoid: '🥷 回避' },
      tutSteps: ['①敵選択', '②攻撃', '③ターン終了'],
      tacticsTitle: '軍師戦術', formTitle: '陣形変更（行動消費なし）', itemTitle: '行軍道具',
      rationsName: '兵糧', rationsDesc: '味方1名の兵力230回復・士気+6',
      itemsCatalog: {
        rations:     { name: '兵糧',     desc: '生存味方1名の兵力を230回復・士気+6' },
        sp_tonic:    { name: '智復丹',   desc: '軍師SPを+30即時回復・行動武将の士気+4（糧道封鎖無視）' },
        revive_pill: { name: '招魂丹',   desc: '撤退した味方1名を戦線へ復帰（兵力50%・士気68）' },
        siege_oil:   { name: '破城火油', desc: 'SP消費なしで敵へ火炎投擲（基礎155・盾破壊+2・敵士気-8）' }
      },
      stratUi: {
        head: '🪶 軍師任命（軍師光環切替）',
        sub: '本陣軍師を自由に任命！戦場アイコン・固有光環を即時切替（楚水は最大SP+16、王騎は+8；無料・自動保存）。',
        current: '✓ 現任軍師',
        appoint: '▸ 軍師任命',
        locked: '🔒 王騎令旗が必要',
        lockedRecruit: '🔒 Ch.2合流で解放',
        dualRoleBadge: '⚔ 前線兼任・軍師効果のみ（武力重複なし）',
        bagHint: '道具',
        allAlive: '現在味方は全員健在！招魂丹は不要です。',
        spFullHint: '軍師SPは満タンです。長期戦まで温存できます！',
        useTonicBtn: '智復丹を使用（SP +{amt}・士気 +4）'
      },
      strategists: {
        karyoten: { name: '河了貂', short: '貂', role: '本陣軍師・万能回復', passive: '毎ターンSP +8回復（基準+3）、攻守計略が均衡', quote: '「アタシ河了貂に任せな！敵の隙を突くよ！」' },
        kyokai:   { name: '羌瘣',   short: '瘣', role: '巫舞奇謀・副長兼任', passive: '全戦術消費 -3 SP、火計／水計の威力 +12%（軍師光環のみ）', quote: '「呼吸は整った……最小の隙で敵陣を貫く。」' },
        sosui:    { name: '楚水',   short: '楚', role: '兵站副長・鉄壁継戦', passive: '最大SP +16、激励・兵糧回復 +18%、智復丹 +1携行（Ch.2制覇で解放）', quote: '「兵站と負傷兵を守れば、連戦でも崩れぬ！」' },
        ouki:     { name: '王騎',   short: '王', role: '天下の大将軍・威圧破盾', passive: '開戦全軍士気 +10、知力98、火／水計の盾破壊さらに+1', quote: '「ンフフ……大将軍自らが戦局を導きましょう！」' }
      },
      tactics: {
        fire_attack: { name: '火計', desc: '狙った敵を業火で焼き、士気低下＋盾破壊+2' },
        water_flood: { name: '水計', desc: '濁流で標的を押し流す（🌧豪雨で威力+35%・盾破壊+3）' },
        rally:       { name: '激励', desc: '味方全体の兵力を回復し、士気+14' },
        feint:       { name: '疑兵', desc: '敵軍全体の戦意を揺さぶり士気を大幅低下' },
        dispel:      { name: '解策計', desc: '敵陣形を解除し、将盾2層削減＋味方士気上昇' }
      },
      warSealUi: {
        head: '🔱 名器戦印ビルド（3 流派・秘宝共鳴）',
        sub: '秘宝収集数（0–4＝I階／5–12＝II階／13+＝III階）で自動強化！出陣前に流派切替可能。',
        tierFmt: '秘宝共鳴 {tier} 階（{found}/25）',
        active: '✓ 装備中',
        equip: '▸ 戦印を装備',
        seals: {
          breaker:   { name: '破陣猛攻印', role: '突撃破盾型', descFmt: '単体/突撃ダメ +{atk}%（破防王 +{brk}%）・突撃盾破壊 +1{bond}' },
          tactician: { name: '智謀連計印', role: '省SP連計型', descFmt: '火/水計威力 +{tac}%・計略SP -{disc}%・毎ターンSP +{reg}' },
          ironwall:  { name: '鉄壁反撃印', role: '軽減反震型', descFmt: '味方被ダメ -{def}%・前衛/固守被弾で武力{thorn}%反震{extra}' }
        }
      },
      heroTraitsUi: {
        traits: {
          shin:    { name: '斬首突進', shortDesc: '敵将へ+8%傷；撃破時に士気+10・軍気+12%、残敵へ無料追撃（0.60×・毎ターン1回）' },
          kyokai:  { name: '巫舞深呼吸', shortDesc: '単体攻撃で「巫舞連斬」（0.58×追撃＋破盾+1）、次行動は調息で兵力10%回復し再起動' },
          en:      { name: '副長死守', shortDesc: '毎ターン1回：信や低兵力(<45%)の味方を自動庇い（自身兵力>25%）、被ダメ30%軽減' },
          bihei:   { name: '死んだフリ', shortDesc: '1戦1回：致命傷を8%兵力で耐え抜き、全軍士気+10・軍気+15%＆不意打ち反撃(0.45×)' },
          suugen:  { name: '剣陣反撃', shortDesc: '近接被弾で生存時に武力42%反撃（破盾+1）、前衛同胞の士気+4' },
          sosui:   { name: '騎兵後衛穿ち', shortDesc: '敵後衛・弓策への攻撃で前衛庇い無視、威力+22%＆対象士気-8' },
          gakurai: { name: '飛麃重騎蹂躙', shortDesc: '前衛配置で盾/防御敵へ+18%傷、単体攻撃の盾破壊さらに+1' },
          naki:    { name: '遊撃背刺斬', shortDesc: 'HP55%以下・破防・気絶の敵へ+30%傷、与ダメ8%分を自身回復' },
          ouki:    { name: '怪鳥の威圧', shortDesc: '通常攻撃で他敵全員の士気-6＆さらに盾破壊+1' }
        }
      },
      masterRelicUi: {
        headFmt: '💠 暗宝戦術主槽ビルド（{c}/{m} 枠）',
        keepBaseBadge: '25件基礎効果は常時維持',
        sub: '獲得済みの暗宝は常時強化に加え、2件を「戦術主槽」へ装着し固有流派効果を発動可能（FX2-保存対応）。',
        slotLabelFmt: '戦術主槽 {n}',
        emptyTag: '空枠',
        emptyHint: '下の獲得済み暗宝から「💠 主槽装着」を選択',
        removeBtn: '✕ 解除',
        equipBtn: '💠 主槽装着',
        equippedBtn: '✓ 主槽発動中',
        perkPrefix: '💠 主槽効果：',
        stackNote: '（同流派70%）',
        archetypes: {
          assault: { name: '破陣猛攻枠', shortEffect: '単体攻撃 +10%・突撃率 +8%' },
          tactics: { name: '烈火奇策枠', shortEffect: '火/水計威力 +14%・戦術SP -2' },
          sustain: { name: '鉄壁継戦枠', shortEffect: '被ダメ -8%・ターン末全員回復 +4%' },
          swift:   { name: '疾風連係枠', shortEffect: '軍気獲得 +25%・開戦全軍士気 +8' },
          breaker: { name: '覇王破盾枠', shortEffect: '突撃/計略破盾 +1・破防後ダメ +14%' }
        }
      },
      formations: {
        dispersed:   { name: '散開陣', short: '攻守均衡', desc: '隙のない標準陣形（攻撃100%／被ダメ100%）' },
        fish_scale:  { name: '魚鱗陣', short: '被ダメ-28%', desc: '重装守備陣形（被ダメ-28%／攻撃-10%）' },
        crane_wing:  { name: '鶴翼陣', short: '攻撃+25%', desc: '両翼から包囲猛攻（攻撃+25%／被ダメ+15%）' },
        white_horse: { name: '白馬陣', short: '沖方特効・連撃', desc: '【沖方陣】へ必ず2連撃破陣！通常時も22%追撃' }
      },
      terrainShort: {
        fort: '城関・前衛-12%・火解盾+1',
        forest: '密林・火+22%・挟撃+8%',
        canyon: '峡谷・後衛+15%・SP+3',
        plains: '原野・騎陣+12%・突撃+10%',
        hills: '高地・攻+10%・突率+8%'
      }
    },
    en: {
      rushBtn: '🔥 Boss Rush', rushTitle: '🔥 Endless Boss Rush', rushCertTitle: 'ENDLESS BOSS RUSH CERT',
      rushHudTag: 'Rush', rushRetreatSub: 'Cash Out',
      mapBattle: 'Fight', mapHub: 'Camp', mapTitle: 'Title', mapHeal: 'Camp Rest',
      encModes: { normal: '⚔ Norm', lure: '🥁 Lure', avoid: '🥷 Avoid' },
      tutSteps: ['①Target', '②Attack', '③End Turn'],
      tacticsTitle: 'Strategist Tactics', formTitle: 'Switch Formation (Free)', itemTitle: 'Supply Bag',
      rationsName: 'Rations', rationsDesc: 'Heal 1 ally for 230 HP and +6 Morale',
      itemsCatalog: {
        rations:     { name: 'Rations',     desc: 'Heal 1 living ally for 230 HP and +6 Morale' },
        sp_tonic:    { name: 'SP Tonic',    desc: 'Restore +30 Strategist SP & +4 actor Morale (works even if supply blocked)' },
        revive_pill: { name: 'Revive Pill', desc: 'Revive 1 fallen ally back into combat at 50% HP & 68 Morale!' },
        siege_oil:   { name: 'Siege Oil',   desc: 'Zero-SP fire jar on locked foe: 155 base dmg, breaks 2 shields & -8 Morale' }
      },
      stratUi: {
        head: '🪶 Appoint Strategist (Command Aura)',
        sub: 'Appoint your HQ strategist! Swaps HUD portrait & aura instantly (Sosui adds +16 Max SP, Ouki +8; free & auto-saved).',
        current: '✓ Appointed',
        appoint: '▸ Appoint',
        locked: '🔒 Requires Ouki Banner',
        lockedRecruit: '🔒 Clear Ch.2 to Recruit',
        dualRoleBadge: '⚔ Frontline Dual-Role (Aura Only, No Double STR)',
        bagHint: 'Bag',
        allAlive: 'All allies are standing strong — no Revive Pill needed!',
        spFullHint: 'Strategist SP is already full — save your tonic for longer clashes!',
        useTonicBtn: 'Drink SP Tonic (SP +{amt} · +4 Morale)'
      },
      strategists: {
        karyoten: { name: 'Karyo Ten', short: 'Ten', role: 'HQ Strategist · Balanced Regen', passive: '+8 SP regen/turn (+3 base) with balanced fire/water/rally tactics', quote: '"Leave it to me, Karyo Ten! Spot their flaw and turn the tide!"' },
        kyokai:   { name: 'Kyoukai',   short: 'Kyo', role: 'Lt. Dual-Role · Low-SP Surge', passive: 'All tactics -3 SP; Fire & Water +12% (strategist aura only, no double STR)', quote: '"Breath steady... strike the enemy seam with minimal waste."' },
        sosui:    { name: 'Sosui',     short: 'Sos', role: 'Logistics Lt. · Endurance', passive: 'Max SP +16, Rally/Rations +18%, +1 SP Tonic/battle (unlocks after Ch.2)', quote: '"Hold the supply line and patch the wounded — we will outlast them!"' },
        ouki:     { name: 'Ouki',      short: 'Ouk', role: 'Great General · Shield Breaker', passive: '+10 starting team Morale, INT 98, Fire/Water break +1 extra shield', quote: '"Nfufu... let a Great General personally read the battlefield!"' }
      },
      tactics: {
        fire_attack: { name: 'Fire Attack', desc: 'INT fire nuke on locked foe, drops morale & breaks +2 shield' },
        water_flood: { name: 'Water Flood', desc: 'INT torrent strike (🌧 Rain +35% DMG & +3 shield break), drops morale' },
        rally:       { name: 'Rally', desc: 'Heal all living allies and boost team Morale +14' },
        feint:       { name: 'Feint', desc: 'Rattle all enemies and sharply drop their Morale' },
        dispel:      { name: 'Dispel', desc: 'Shatter enemy formation, strip 2 Boss shield layers & +Morale' }
      },
      warSealUi: {
        head: '🔱 Relic War Seal Build (3 Archetypes)',
        sub: 'Auto-scales with found Relics (0–4: Tier I · 5–12: Tier II · 13+: Tier III). Swap freely before battle!',
        tierFmt: 'Relic Resonance Tier {tier} ({found}/25)',
        active: '✓ Equipped',
        equip: '▸ Equip Seal',
        seals: {
          breaker:   { name: 'Breaker Seal', role: 'Charge & Shield-Break', descFmt: 'Single/Charge DMG +{atk}% (+{brk}% vs Broken Boss), Charge breaks +1 shield{bond}' },
          tactician: { name: 'Tactician Seal', role: 'Chain Stratagem & SP', descFmt: 'Fire/Water DMG +{tac}%, Tactics SP -{disc}%, +{reg} SP regen/turn' },
          ironwall:  { name: 'Ironwall Seal', role: 'Guard & Thorn Counter', descFmt: 'Allies take -{def}% DMG; Front/Guard hits reflect {thorn}% STR thorn dmg{extra}' }
        }
      },
      heroTraitsUi: {
        traits: {
          shin:    { name: 'Decapitation Surge', shortDesc: '+8% DMG vs Generals; on kill, +10 Morale, +12% Gauge & free 0.60x pursuit slash (1/turn)' },
          kyokai:  { name: 'Shiyuu Breath Dance', shortDesc: 'Single attack fires a 0.58x Twin Slash (+1 break), then rests next turn (+10% HP) to recharge' },
          en:      { name: "Lieutenant's Shield", shortDesc: '1/turn: auto-intercepts hits aimed at Shin or <45% HP allies (if >25% HP) with -30% DMG' },
          bihei:   { name: 'Feign Death', shortDesc: '1/battle: survives lethal hit at 8% HP, rallies all allies (+10 Morale, +15% Gauge) & 0.45x counter' },
          suugen:  { name: 'Blade Counter', shortDesc: 'Counters surviving melee hits for 42% STR (+1 break) and boosts frontline Morale +4' },
          sosui:   { name: 'Backline Cavalry', shortDesc: 'Ignores frontline cover vs backline/archers, deals +22% DMG & drops target Morale -8' },
          gakurai: { name: 'Hi Hyou Crush', shortDesc: 'From Frontline, +18% DMG vs shielded/guarding foes and +1 shield break on single attacks' },
          naki:    { name: 'Guerrilla Execute', shortDesc: '+30% DMG vs foes <=55% HP, broken, or stunned, healing self for 8% of damage dealt' },
          ouki:    { name: 'General Dread', shortDesc: 'Attacks rattle all other living enemies (-6 Morale) and strip +1 extra shield' }
        }
      },
      masterRelicUi: {
        headFmt: '💠 Relic Master Slots ({c}/{m} Equipped)',
        keepBaseBadge: 'All 25 Base Stats Always Kept',
        sub: 'Keep all permanent relic stats, plus socket 2 owned relics into Master Slots for build perks (saved in FX2-).',
        slotLabelFmt: 'Master Slot {n}',
        emptyTag: 'Empty',
        emptyHint: 'Click "💠 Socket" on any owned relic below to activate its archetype perk',
        removeBtn: '✕ Remove',
        equipBtn: '💠 Socket',
        equippedBtn: '✓ Socketed',
        perkPrefix: '💠 Master Perk: ',
        stackNote: ' (Same-type 70%)',
        archetypes: {
          assault: { name: 'Assault Slot', shortEffect: 'Single ATK +10% · Charge Rate +8%' },
          tactics: { name: 'Stratagem Slot', shortEffect: 'Fire/Water DMG +14% · Tactic SP -2' },
          sustain: { name: 'Bastion Slot', shortEffect: 'Incoming DMG -8% · Round Team Heal +4%' },
          swift:   { name: 'Vanguard Slot', shortEffect: 'Bond Gauge +25% · Opening Morale +8' },
          breaker: { name: 'Sovereign Slot', shortEffect: 'Charge/Tactic Break +1 · Broken Boss +14%' }
        }
      },
      formations: {
        dispersed:   { name: 'Dispersed', short: 'Balanced', desc: 'Versatile baseline formation (ATK 100% / Taken 100%)' },
        fish_scale:  { name: 'Fish Scale', short: 'DEF -28% DMG', desc: 'Armored defense formation (Taken -28% / ATK -10%)' },
        crane_wing:  { name: 'Crane Wing', short: 'ATK +25%', desc: 'Enveloping assault wings (ATK +25% / Taken +15%)' },
        white_horse: { name: 'White Horse', short: 'Anti-Chong 2x', desc: 'Guaranteed 2x strike vs Chongfang; 22% follow-up normally' }
      },
      terrainShort: {
        fort: 'Fort · Front-12% · Break+1',
        forest: 'Forest · Fire+22% · Flank+8%',
        canyon: 'Canyon · Back+15% · SP+3',
        plains: 'Plains · Cav+12% · Crit+10%',
        hills: 'Hills · ATK+10% · Crit+8%'
      }
    },
    ko: {
      rushBtn: '🔥 명장연전', rushTitle: '🔥 무한 명장 보스러시', rushCertTitle: '무한 명장연전 전보증서',
      rushHudTag: '연전', rushRetreatSub: '정산 철수',
      mapBattle: '전투', mapHub: '진영', mapTitle: '제목', mapHeal: '야영휴식',
      encModes: { normal: '⚔ 일반', lure: '🥁 유인', avoid: '🥷 회피' },
      tutSteps: ['①적 선택', '②공격', '③턴 종료'],
      tacticsTitle: '군사 전술', formTitle: '진형 변경 (행동 미소모)', itemTitle: '행군 배낭',
      rationsName: '군량', rationsDesc: '아군 1명 병력 230 회복 + 사기 +6',
      itemsCatalog: {
        rations:     { name: '군량',     desc: '생존 아군 1명 병력 230 회복 + 사기 +6' },
        sp_tonic:    { name: '지복단',   desc: '군사 SP +30 즉시 회복 + 행동 무장 사기 +4 (보급 차단 무시)' },
        revive_pill: { name: '초혼단',   desc: '전투불능 아군 1명을 전선으로 부활 (병력 50%·사기 68)' },
        siege_oil:   { name: '파성화유', desc: 'SP 미소모 화염 투척 (기초 155 피해·방패 -2·적 사기 -8)' }
      },
      stratUi: {
        head: '🪶 군사 임명 (지휘 오라 전환)',
        sub: '본진 군사를 자유롭게 임명! 전장 초상화·전용 오라가 즉시 적용됩니다 (초수 최대 SP+16, 왕기 +8).',
        current: '✓ 현임 군사',
        appoint: '▸ 군사 임명',
        locked: '🔒 왕기 영기 필요',
        lockedRecruit: '🔒 Ch.2 합류 해금',
        dualRoleBadge: '⚔ 전선 겸임 · 군사 오라만 적용 (무력 중복 없음)',
        bagHint: '배낭',
        allAlive: '현재 아군 전원 건재하여 초혼단이 필요 없습니다!',
        spFullHint: '군사 SP가 가득 찼습니다. 장기전에 아껴 두세요!',
        useTonicBtn: '지복단 복용 (SP +{amt} · 사기 +4)'
      },
      strategists: {
        karyoten: { name: '하료초', short: '초', role: '본진 군사 · 만능 회복', passive: '매 턴 SP +8 회복 (기본+3), 화/수/격려 균형', quote: '"나 하료초에게 맡겨! 적의 빈틈을 꿰뚫어 반격하자!"' },
        kyokai:   { name: '강외',   short: '외', role: '무무 기모 · 부장 겸임', passive: '모든 전술 SP -3, 화공/수계 피해 +12% (군사 오라만 적용)', quote: '"호흡은 잡혔다…… 최소의 빈틈으로 적진을 뚫는다."' },
        sosui:    { name: '초수',   short: '수', role: '병참 부장 · 철벽 지속', passive: '최대 SP +16, 격려·군량 회복 +18%, 매 전투 지복단 +1 (Ch.2 클리어 해금)', quote: '"보급과 부상병을 지키면 연전에서도 무너지지 않는다!"' },
        ouki:     { name: '왕기',   short: '왕', role: '천하 대장군 · 위압 파방', passive: '개전 아군 사기 +10, 지력 98, 화/수계 방패 파괴 +1', quote: '"응후후…… 대장군이 직접 전장을 지휘해 드리죠!"' }
      },
      tactics: {
        fire_attack: { name: '화공', desc: '조준 적에게 화염 지력 피해, 사기 저하 + 방패파괴 +2' },
        water_flood: { name: '수계', desc: '격류로 적 강타 (🌧폭우 시 피해 +35%·방패파괴 +3), 사기 저하' },
        rally:       { name: '격려', desc: '아군 전체 병력 회복 및 사기 +14' },
        feint:       { name: '의병', desc: '적군 전체 사기를 크게 떨어뜨림' },
        dispel:      { name: '해책계', desc: '적 진형 해제, 보스 방패 2층 파괴 + 아군 사기 상승' }
      },
      warSealUi: {
        head: '🔱 명기 전인 빌드 (3유파 비보 공명)',
        sub: '수집한 비보 수(0–4: I단계 · 5–12: II단계 · 13+: III단계)로 자동 승급! 출전 전 자유 교체.',
        tierFmt: '비보 공명 {tier}단계 ({found}/25)',
        active: '✓ 장착 중',
        equip: '▸ 전인 장착',
        seals: {
          breaker:   { name: '파진 맹공 전인', role: '돌격 파방형', descFmt: '단일/돌격 피해 +{atk}% (파방 보스 +{brk}%), 돌격 방패 파괴 +1{bond}' },
          tactician: { name: '지모 연계 전인', role: '절약 연격형', descFmt: '화/수계 피해 +{tac}%, 전술 SP -{disc}%, 매 턴 SP +{reg}' },
          ironwall:  { name: '철벽 반격 전인', role: '감경 반사형', descFmt: '아군 피격 -{def}%, 전열/고수 피격 시 무력 {thorn}% 반사{extra}' }
        }
      },
      heroTraitsUi: {
        traits: {
          shin:    { name: '참수 돌진', shortDesc: '적장 +8% 피해; 격파 시 사기+10·군기+12% 및 잔적 무료 추격참 (0.60x, 턴당 1회)' },
          kyokai:  { name: '무무 심호흡', shortDesc: '단일 공격 시 무무 연참(0.58x 추가타·파방+1), 다음 행동 조식으로 병력 10% 회복' },
          en:      { name: '부장 사수', shortDesc: '턴당 1회: 신 또는 저체력(<45%) 아군 피격 시 자동 엄호(본인>25%), 피해 30% 감경' },
          bihei:   { name: '죽은 척 회피', shortDesc: '전투당 1회: 치명상 시 병력 8%로 생존, 전군 사기+10·군기+15% 및 기습 반격(0.45x)' },
          suugen:  { name: '보병 검진 반격', shortDesc: '근접 피격 생존 시 무력 42% 반격(파방+1) 및 전열 동료 사기 +4' },
          sosui:   { name: '기병 후열 돌파', shortDesc: '적 후열/궁수 공격 시 전열 엄호 무시, 피해 +22% 및 적 사기 -8' },
          gakurai: { name: '비표 중기 유린', shortDesc: '전열 배치 시 방패/방어 적에게 +18% 피해, 단일 공격 방패 파괴 +1' },
          naki:    { name: '유격 배후 참격', shortDesc: '체력 55% 이하·파방·기절 적에게 +30% 피해 및 피해량 8% 자가 회복' },
          ouki:    { name: '괴조의 위압', shortDesc: '공격 시 다른 생존 적 전원 사기 -6 및 방패 파괴 +1' }
        }
      },
      masterRelicUi: {
        headFmt: '💠 암보 전술 주슬롯 빌드 ({c}/{m} 장착)',
        keepBaseBadge: '25개 기본 스탯 상시 유지',
        sub: '보유 암보의 영구 능력치는 그대로 유지되며, 2개를 주슬롯에 장착해 유파 특효를 발동합니다 (FX2- 백업 지원).',
        slotLabelFmt: '전술 주슬롯 {n}',
        emptyTag: '빈 슬롯',
        emptyHint: '아래 보유 암보의 "💠 슬롯 장착"을 눌러 특효를 활성화하세요',
        removeBtn: '✕ 해제',
        equipBtn: '💠 슬롯 장착',
        equippedBtn: '✓ 장착 중',
        perkPrefix: '💠 주슬롯 특효: ',
        stackNote: ' (동유파 70%)',
        archetypes: {
          assault: { name: '파진 맹공 슬롯', shortEffect: '단일 공격 +10% · 돌격률 +8%' },
          tactics: { name: '열화 기책 슬롯', shortEffect: '화/수계 피해 +14% · 전술 SP -2' },
          sustain: { name: '철벽 지속 슬롯', shortEffect: '피격 피해 -8% · 턴 말 전원 회복 +4%' },
          swift:   { name: '질풍 연계 슬롯', shortEffect: '군기 획득 +25% · 개전 아군 사기 +8' },
          breaker: { name: '패왕 파방 슬롯', shortEffect: '돌격/계책 파방 +1 · 파방 보스 +14%' }
        }
      },
      formations: {
        dispersed:   { name: '산개진', short: '공방균형', desc: '빈틈없는 표준 만능 진형 (공 100% / 피격 100%)' },
        fish_scale:  { name: '어린진', short: '피해-28%', desc: '중갑 철벽 수비 진형 (피해 -28% / 공 -10%)' },
        crane_wing:  { name: '학익진', short: '공격+25%', desc: '양익 포위 맹공 진형 (공 +25% / 피해 +15%)' },
        white_horse: { name: '백마진', short: '충방특효・연격', desc: '【충방진】 2연격 파진! 평시 22% 추가 추격' }
      },
      terrainShort: {
        fort: '성관・전열-12%・파괴+1',
        forest: '밀림・화+22%・협공+8%',
        canyon: '협곡・후열+15%・SP+3',
        plains: '평야・기진+12%・돌격+10%',
        hills: '고지・공+10%・돌격+8%'
      }
    }
  }
};

// Muse-2 多語文案包（繁中 / 日 / 英 / 韓；嚴格遵守 maxChars 與 truncate_ellipsis 防撐高）
const MUSE2_COPY = {
  header_badge: {
    zh: { text: '飛信改寫戰國', maxChars: 12, overflowPolicy: 'truncate_ellipsis' },
    ja: { text: '飛信で天下へ', maxChars: 12, overflowPolicy: 'truncate_ellipsis' },
    en: { text: 'Rewrite War', maxChars: 12, overflowPolicy: 'truncate_ellipsis' },
    ko: { text: '전국 개혁 전령', maxChars: 12, overflowPolicy: 'truncate_ellipsis' }
  },
  share_card: {
    zh: {
      main: { text: '我的戰報出爐啦！一封飛信改寫戰國，來跟我一起吞食天下！ #吞食戰國 #飛信傳', maxChars: 60, overflowPolicy: 'truncate_ellipsis' },
      alt:  { text: '戰國由我改寫！點開我的戰報，看看這局誰能吞下天下？ #吞食戰國 #飛信傳', maxChars: 60, overflowPolicy: 'truncate_ellipsis' }
    },
    ja: {
      main: { text: '私の戦報が出たよ！飛信一通で戦国を変えて、一緒に天下を狙おう！ #戦国ゲーム #飛信伝', maxChars: 65, overflowPolicy: 'truncate_ellipsis' },
      alt:  { text: '戦国は私が書き換える。私の戦報をチェックして、天下統一に挑もう！ #戦国ゲーム #飛信伝', maxChars: 65, overflowPolicy: 'truncate_ellipsis' }
    },
    en: {
      main: { text: 'My war report is in! One letter can rewrite the war—join me and claim the realm! #Sengoku #WarReport', maxChars: 140, overflowPolicy: 'truncate_ellipsis' },
      alt:  { text: 'I rewrote the war with a single letter. Check my report—think you can conquer the realm? #Sengoku #WarReport', maxChars: 140, overflowPolicy: 'truncate_ellipsis' }
    },
    ko: {
      main: { text: '내 전보가 나왔어! 전령 하나로 전국을 바꾸고, 함께 천하를 노려보자! #전국시대 #전보', maxChars: 70, overflowPolicy: 'truncate_ellipsis' },
      alt:  { text: '전국은 내가 다시 쓴다! 내 전보를 확인하고 천하 통일에 도전해 봐! #전국시대 #전보', maxChars: 70, overflowPolicy: 'truncate_ellipsis' }
    }
  },
  battle_result: {
    first_win: {
      zh: { text: '首戰告捷！飛信一到，戰國變天。來看看我的戰報！', maxChars: 36, overflowPolicy: 'truncate_ellipsis' },
      ja: { text: '初陣、勝利！飛信が届けば、戦国が変わる。私の戦報を見て！', maxChars: 40, overflowPolicy: 'truncate_ellipsis' },
      en: { text: 'First victory! When the letter lands, the war changes. See my report!', maxChars: 90, overflowPolicy: 'truncate_ellipsis' },
      ko: { text: '첫 승리! 전령이 닿으면 전국이 바뀐다. 내 전보를 봐!', maxChars: 45, overflowPolicy: 'truncate_ellipsis' }
    },
    win_streak: {
      zh: { text: '連勝進行中，天下正在被我一口口吞下！', maxChars: 36, overflowPolicy: 'truncate_ellipsis' },
      ja: { text: '連勝中！天下を少しずつ呑み込んでいく！', maxChars: 40, overflowPolicy: 'truncate_ellipsis' },
      en: { text: 'On a winning streak—devouring the realm, one battle at a time!', maxChars: 90, overflowPolicy: 'truncate_ellipsis' },
      ko: { text: '연승 중! 천하를 한 판씩 집어삼키는 중!', maxChars: 45, overflowPolicy: 'truncate_ellipsis' }
    },
    comeback_win: {
      zh: { text: '絕境逆轉！最後一封飛信，改寫了整場戰局！', maxChars: 36, overflowPolicy: 'truncate_ellipsis' },
      ja: { text: '大逆転！最後の飛信が戦局を書き換えた！', maxChars: 40, overflowPolicy: 'truncate_ellipsis' },
      en: { text: 'Comeback! One last letter rewrote the entire battle!', maxChars: 90, overflowPolicy: 'truncate_ellipsis' },
      ko: { text: '대역전! 마지막 전령이 전황을 완전히 바꿨다!', maxChars: 45, overflowPolicy: 'truncate_ellipsis' }
    },
    defeat_retry: {
      zh: { text: '這局雖敗，飛信未停。下一回合，我再戰天下！', maxChars: 36, overflowPolicy: 'truncate_ellipsis' },
      ja: { text: '敗れても、飛信は止まらない。次の一手で天下を狙う！', maxChars: 40, overflowPolicy: 'truncate_ellipsis' },
      en: { text: 'Defeated, not done. The next letter changes everything!', maxChars: 90, overflowPolicy: 'truncate_ellipsis' },
      ko: { text: '졌지만 끝이 아니다. 다음 전령으로 다시 천하에 도전한다!', maxChars: 45, overflowPolicy: 'truncate_ellipsis' }
    },
    unify_realm: {
      zh: { text: '天下已入我手！這封飛信，寫完了戰國結局。', maxChars: 36, overflowPolicy: 'truncate_ellipsis' },
      ja: { text: '天下統一！この飛信が戦国の結末を書いた。', maxChars: 40, overflowPolicy: 'truncate_ellipsis' },
      en: { text: 'The realm is mine! This letter wrote the war’s ending.', maxChars: 90, overflowPolicy: 'truncate_ellipsis' },
      ko: { text: '천하 통일! 이 전령이 전국의 결말을 썼다.', maxChars: 45, overflowPolicy: 'truncate_ellipsis' }
    }
  }
};

const MUSE2_LANGS = ['zh', 'ja', 'en', 'ko'];

function truncateMuseText(text, maxChars, policy = 'truncate_ellipsis') {
  const chars = [...String(text || '')];
  const limit = Number(maxChars);
  if (!Number.isFinite(limit) || limit <= 0 || chars.length <= limit) return chars.join('');
  if (policy === 'truncate_ellipsis') {
    return `${chars.slice(0, Math.max(1, limit - 1)).join('')}…`;
  }
  return chars.slice(0, limit).join('');
}

/* =======================================================================
   v34：全球四語零出戲包（戰報日誌／地圖橫幅／Boss 確認框／設定／貼紙／說明書）
   ======================================================================= */
const V34_I18N = {
  stickers: {
    ja: {
      first_win:       { name: '初陣の勝利',   desc: '蛇甘平原の初戦に勝利する' },
      duel_master:     { name: '一騎討ち名人', desc: '一騎討ちで敵将を累計2回撃破' },
      treasure_hunter: { name: '平原のトレジャー王', desc: '隠し宝箱／暗宝を3個以上獲得' },
      flawless:        { name: '全員生還の奇跡', desc: '味方全員生存で戦役に勝利する' },
      rank_up:         { name: '飛信昇格',     desc: '軍功を積みLv.2什長以上に昇格' },
      boss_slayer:     { name: '縛虎申撃破',   desc: '東北関所の守将・縛虎申を撃破' },
      secret_code:     { name: '秘技発見者',   desc: '懐古秘技を入力または王騎令旗を獲得' },
      great_general:   { name: '天下の大将軍', desc: '2人対戦または魏軍精鋭本陣を制覇' }
    },
    en: {
      first_win:       { name: 'First Victory',    desc: 'Win your first battle on Dakan Plains' },
      duel_master:     { name: 'Duel Master',      desc: 'Defeat enemy generals in 2 total duels' },
      treasure_hunter: { name: 'Treasure Hunter',  desc: 'Collect 3 or more hidden relics or chests' },
      flawless:        { name: 'Zero-KO Miracle',  desc: 'Win a battle with every ally surviving' },
      rank_up:         { name: 'Hi Shin Rank Up',  desc: 'Earn EXP to reach Lv.2 Ten-Man Commander' },
      boss_slayer:     { name: 'Bakukoshin Slayer', desc: 'Defeat NE Gate guardian Bakukoshin' },
      secret_code:     { name: 'Code Breaker',     desc: 'Enter the retro cheat code or claim Ouki Banner' },
      great_general:   { name: 'Great General',    desc: 'Complete 2P Duel or defeat Wei Elite HQ' }
    },
    ko: {
      first_win:       { name: '첫 승전고',    desc: '사감평원 첫 전투에서 승리' },
      duel_master:     { name: '일기토 달인',  desc: '일기토로 적장을 누적 2회 격파' },
      treasure_hunter: { name: '평원 보물왕',  desc: '숨겨진 보물/비보를 3개 이상 획득' },
      flawless:        { name: '전원 생존 기적', desc: '아군 전원 생존으로 전투 승리' },
      rank_up:         { name: '비신대 승급',  desc: '군공을 쌓아 Lv.2 십장 이상 승급' },
      boss_slayer:     { name: '박호신 격파',  desc: '동북 관문 수장 박호신 격파' },
      secret_code:     { name: '비기 발견자',  desc: '레트로 비기 입력 또는 왕기 령기 획득' },
      great_general:   { name: '천하대장군',   desc: '2인 대전 완료 또는 위군 정예 본진 제압' }
    }
  },
  manual: {
    zh: {
      prev: '◂ 上一頁', next: '下一頁 ▸', pageFmt: '第 {p} / {t} 頁'
    },
    ja: {
      prev: '◂ 前へ', next: '次へ ▸', pageFmt: '{p} / {t} ページ',
      pages: [
        {
          title: '📖 壱・3ステップ入門と操作（レトロ説明書）',
          html: `
            <div class="manual-quickstart">
              <div class="manual-qs-title">🚩 最初に何をする？（3ステップ開始）</div>
              <ol style="margin:4px 0 0;padding-left:18px;line-height:1.55;">
                <li><strong>「戦役出陣」でマップへ</strong>：光る矢印や <strong>🧭 自動移動</strong> に沿って金宝箱を回収（永続強化）。傷ついたら本陣キャンプで無料全回復！</li>
                <li><strong>敵の予告を見て関所ボスを撃破</strong>：敵行の右タグ（例 <code>R1·⚔襲信</code>）が今ターンの狙い。前/後衛切替・【🛡固守】・火計/一騎討ちで護盾を砕こう。</li>
                <li><strong>制覇で次章＆仲間解放</strong>：守将を倒すと次章と新戦友が解放。軍営「⚔ 編隊」で仲間入替・戦印・軍師を編成！</li>
              </ol>
            </div>
            <ul style="margin:6px 0 0;padding-left:18px;">
              <li><strong>マップ探索</strong>：WASD／矢印キー、タップ移動、<strong>🧭 自動移動</strong>ボタン、さらに <strong>Switch/Xbox コントローラー</strong>に対応！</li>
              <li><strong>全25種の暗宝（宝箱＋突破証）</strong>：Ch.1の草むら4宝箱やCh.2–8の隠し宝箱で永続強化（「⚔ 編隊」で確認可能）。</li>
              <li><strong>新戦友の合流</strong>：Ch.2（楚水）、Ch.4（岳雷）、Ch.6（那貴）制覇で合流し、「⚔ 編隊」で自由に入れ替え可能！</li>
              <li><strong>本陣キャンプ</strong>：キャンプで兵力・士気・SP・兵糧を無料回復。</li>
            </ul>`
        },
        {
          title: '⚔ 弐・戦闘公式・陣形倍率・護盾と経験値曲線',
          html: `
            <ul style="margin:0;padding-left:18px;line-height:1.58;">
              <li><strong>ダメージ＆突撃公式</strong>：通常攻撃は「武力 × 残兵力比」で算出。士気 80 以上で <strong>1.4倍突撃</strong>（基礎率 28%・濃霧 +12%）。前衛は攻/被 +10%、後衛は被ダメ -18%。前後挟撃で <strong>+22%＆破盾 +1</strong>！</li>
              <li><strong>総攻撃＆🛡固守</strong>：総攻撃＝<strong>当ターン未行動の生存味方のみ順に基礎ダメ × 80%</strong>（残り1名で発動時はその1名のみ）・士気 -5・冷却 1T・各 1 層削盾。固守は被ダメ <strong>-55%</strong>・士気 +10・<strong>78%</strong> で敵攻撃を庇う。</li>
              <li><strong>BOSS 護盾破層表（被ダメ -60%）</strong>：見習い Ch.1–3 は 3 撃／Ch.4–8 は 4 撃、標準 5 撃、千人将 6 撃；HP 50% 二段階は再盾。<strong>一騎討ち</strong>は 1 戦につき上限 <strong>2 回</strong>（2 本先取で即破盾・軍気 +30%）、蓄力断招成功でさらに <strong>SP +6〜8 回復</strong>！</li>
              <li><strong>🐎 味方四陣倍率＆相性（兵種相性なし）</strong>：本作は<strong>陣形相性</strong>＋前後衛／地形補正を採用（槍・騎・弓の三すくみ倍率なし）。<strong>散開陣</strong>（攻100%/被100%）・<strong>魚鱗陣</strong>（攻-10%/被-28%、火計弱点）・<strong>鶴翼陣</strong>（攻+25%/被+15%）・<strong>白馬陣</strong>（攻+5%/被+8%、22%追撃・敵沖方陣へ確定2連破陣）。</li>
              <li><strong>EXP 曲線とレベル減衰（上限 Lv.20）</strong>：目安 <code>Lv.2(120) / Lv.5(840) / Lv.8(2100) / Lv.10(3250) / Lv.15(7750) / Lv.20(14800)</code>。格下野戦は自動減衰（<code>+1Lv=70% / +2Lv=45% / +3Lv+=25%</code>；格上 -2Lv は <code>115%</code>）；Lv.9–20 は千人将精鋭・名将連戦・終盤オーラ向け！</li>
            </ul>`
        },
        {
          title: '🎮 参・2人対戦＆懐古秘技',
          html: `
            <ul style="margin:0;padding-left:18px;">
              <li><strong>2人ホットシート一騎討ち</strong>：タイトルの「⚔ 2P一騎討ち」で飛信隊＆歴代名将（輪虎・汗明・龐煖・李牧）が1台で激突！</li>
              <li><strong>CRTフィルター</strong>：設定画面で「クラシック / アーケード / クリア」を切替可能。</li>
              <li><strong>伝説の秘技</strong>：キーボードで <code>↑↑↓↓←→←→BA</code>、タイトル徽章を<strong>7回連打</strong>、または設定で <code>OUKI</code> 入力で【王騎】参戦（標準戦績と分離記録）！</li>
            </ul>`
        }
      ]
    },
    en: {
      prev: '◂ Prev', next: 'Next ▸', pageFmt: 'Page {p} / {t}',
      pages: [
        {
          title: '📖 I. 3-Step Quick Start & Controls',
          html: `
            <div class="manual-quickstart">
              <div class="manual-qs-title">🚩 What Should I Do First? (3 Steps)</div>
              <ol style="margin:4px 0 0;padding-left:18px;line-height:1.55;">
                <li><strong>Start Campaign &amp; Loot Chests</strong>: Follow the glowing guide arrow (or tap <strong>🧭 Auto-Walk</strong>) to grab Gold Chests for permanent buffs; rest free at Base Camp anytime.</li>
                <li><strong>Read Enemy Intents &amp; Break Bosses</strong>: Each enemy row shows its turn target (e.g. <code>R1·⚔</code>). Tap allies to swap Front/Back, use <strong>🛡 Guard</strong> to draw aggro, and break Boss shields with Fire or Duels.</li>
                <li><strong>Clear Gates to Unlock Chapters</strong>: Defeat the gate boss to unlock the next chapter &amp; recruits, then customize your lineup, War Seal &amp; Strategist in <strong>Camp → Squad</strong>.</li>
              </ol>
            </div>
            <ul style="margin:6px 0 0;padding-left:18px;">
              <li><strong>Map Exploration</strong>: Supports WASD/Arrows, click-to-walk, one-tap <strong>🧭 Auto-Walk</strong>, touch D-pad, and <strong>Switch/Xbox gamepads</strong>!</li>
              <li><strong>All 25 Hidden Relics</strong>: Open field chests in Ch.1–Ch.8 and claim node tokens for permanent squad buffs (track them in Squad).</li>
              <li><strong>Recruit Allies</strong>: Clear Ch.2 (Sosui), Ch.4 (Gakurai), and Ch.6 (Naki) to unlock new allies you can freely swap in <strong>Squad</strong>.</li>
              <li><strong>Base Camp</strong>: Step onto camp to restore HP, Morale, SP, and Rations.</li>
            </ul>`
        },
        {
          title: '⚔ II. Combat Formulas, Formations & EXP Curve',
          html: `
            <ul style="margin:0;padding-left:18px;line-height:1.58;">
              <li><strong>Damage &amp; Charge</strong>: Attacks scale with STR × remaining HP ratio. Morale 80+ unlocks <strong>1.4× Charge</strong> (28% base, +12% in Fog). Front line: +10% DMG dealt/taken; Back line: -18% taken. Front+Back <strong>Flank Pincer</strong> adds +22% DMG &amp; +1 shield break!</li>
              <li><strong>All-Out &amp; 🛡 Guard</strong>: All-Out strikes with <strong>each remaining unacted ally × 80% base DMG</strong> (if cast on the last ally, only that ally strikes; -5 Morale, 1T cooldown, 1 shield tick/ally). Guard cuts damage taken by <strong>55%</strong>, grants +10 Morale, and intercepts enemy hits at <strong>78%</strong> chance.</li>
              <li><strong>Boss Shields, Duels (2/Battle) &amp; Interrupts</strong>: Shields (-60% DMG): 3 hits in Story Ch.1–3 / 4 hits Ch.4–8, 5 hits Standard, 6 hits Grand. <strong>Duels</strong> are capped at <strong>2 uses per battle</strong> (remaining count shown on button; win instantly shatters shield &amp; +30% Bond). Interrupting a Heavy Charge also refunds <strong>+6–8 SP</strong>!</li>
              <li><strong>🐎 4 Formations (No Weapon Triangle)</strong>: Counters are <strong>Formation-based</strong> + Line/Terrain (Spear/Cav/Bow have no extra RPS multiplier). <strong>Dispersed</strong> (100%/100%) · <strong>Fish-Scale</strong> (-10% Atk / -28% Taken, Fire-weak) · <strong>Crane Wing</strong> (+25% Atk / +15% Taken) · <strong>White Horse</strong> (+5% Atk / +8% Taken, 22% follow-up, double-hit breaks Enemy Wedge).</li>
              <li><strong>EXP Curve &amp; Overlevel Decay (Cap Lv.20)</strong>: Milestones <code>Lv.2(120) / Lv.5(840) / Lv.8(2100) / Lv.10(3250) / Lv.15(7750) / Lv.20(14800)</code>. Overleveled random fights decay EXP (<code>+1Lv=70% / +2Lv=45% / +3Lv+=25%</code>; underleveled -2Lv grants <code>115%</code>); Lv.9–20 powers Grand adaptive elites, Boss Rush &amp; Endgame Auras!</li>
            </ul>`
        },
        {
          title: '🎮 III. 2P Hotseat Duel & Retro Secrets',
          html: `
            <ul style="margin:0;padding-left:18px;">
              <li><strong>2P Hotseat Duel</strong>: Tap <strong>2P Duel</strong> on the Title screen for pass-and-play clashes with Hi Shin heroes and legendary bosses (Rinko, Kanmei, Houken, Riboku)!</li>
              <li><strong>CRT Filter</strong>: Switch between Classic CRT, Arcade, and Crisp Clean in Settings.</li>
              <li><strong>Secret Cheat Code</strong>: Enter <code>↑↑↓↓←→←→BA</code>, tap the Title crest <strong>7 times</strong>, or type <code>OUKI</code> in Settings to summon Great General <strong>Ouki</strong> (tracked separately from Standard wins)!</li>
            </ul>`
        }
      ]
    },
    ko: {
      prev: '◂ 이전', next: '다음 ▸', pageFmt: '{p} / {t} 쪽',
      pages: [
        {
          title: '📖 1. 3단계 빠른 시작 및 조작법',
          html: `
            <div class="manual-quickstart">
              <div class="manual-qs-title">🚩 처음 무엇을 해야 하나요? (3단계 입문)</div>
              <ol style="margin:4px 0 0;padding-left:18px;line-height:1.55;">
                <li><strong>「전역 출진」으로 맵 탐험</strong>: 빛나는 화살표나 <strong>🧭 자동이동</strong>으로 금상자 비보를 먼저 획득하세요. 본진 캠프에서 언제든 무료 회복!</li>
                <li><strong>적 예고 확인 후 관문 보스 격파</strong>: 적 우측 예고 태그를 보고 아군 전/후열 전환, 【🛡고수】 어그로 엄호, 화공/일기토로 보스 보호막을 깨세요.</li>
                <li><strong>관문 돌파로 다음 장 &amp; 동료 해금</strong>: 보스를 쓰러뜨리면 다음 장과 동료가 열립니다. 군영 「⚔ 편대」에서 편성·전인·군사를 교체하세요!</li>
              </ol>
            </div>
            <ul style="margin:6px 0 0;padding-left:18px;">
              <li><strong>맵 탐색</strong>: WASD/방향키, 클릭 이동, 원탭 <strong>🧭 자동이동</strong>, 터치 방향키 및 <strong>Switch/Xbox 게임패드</strong> 지원!</li>
              <li><strong>전체 25종 비보</strong>: Ch.1–Ch.8 현장 금상자와 거점 보상으로 영구 강화 (「⚔ 편대」에서 확인).</li>
              <li><strong>동료 영입</strong>: Ch.2(초수), Ch.4(악뢰), Ch.6(나귀) 클리어 시 합류하여 「⚔ 편대」에서 자유롭게 교체 가능!</li>
              <li><strong>본진 캠프</strong>: 캠프 휴식으로 병력, 사기, SP, 군량을 무료 회복합니다.</li>
            </ul>`
        },
        {
          title: '⚔ 2. 전투 공식, 진형 배율 & 경험치 곡선',
          html: `
            <ul style="margin:0;padding-left:18px;line-height:1.58;">
              <li><strong>피해 &amp; 돌격 공식</strong>: 일반 공격은 「무력 × 잔여 병력비」로 계산. 사기 80+ 시 <strong>1.4배 돌격</strong> (기본 확률 28%, 짙은 안개 +12%). 전열 공/피격 +10%, 후열 피격 -18%, 전후 <strong>협공</strong> 시 +22% &amp; 방패파괴 +1!</li>
              <li><strong>총공격 &amp; 🛡 고수</strong>: 총공격＝<strong>미행동 생존 아군만 순차로 기초피해 × 80%</strong>(마지막 1인만 남은 경우 본인만 타격)·사기 -5·쿨타임 1턴·각 1타 차감. 고수는 피해 <strong>-55%</strong>·사기 +10·<strong>78%</strong> 확률로 적 공격 엄호!</li>
              <li><strong>보스 보호막 &amp; 일기토 (전투당 2회)</strong>: 보호막(-60%): 견습 Ch.1–3 3타/Ch.4–8 4타, 오장 5타, 천인장 6타. <strong>일기토</strong>는 전투당 <strong>최대 2회</strong>(버튼에 잔여 표시, 2선승 시 즉시 파방+군기 30%)이며, 적 차지 차단 시 <strong>SP +6~8 회복</strong>!</li>
              <li><strong>🐎 아군 4대 진형 (병종 상성 없음)</strong>: 본작은 <strong>진형 상성</strong>과 전후열/지형 보정 기준(창·기·궁 별도 가위바위보 배율 없음). <strong>산개진</strong>(100%/100%)·<strong>어린진</strong>(-10%/-28%, 화공 약점)·<strong>학익진</strong>(+25%/+15%)·<strong>백마진</strong>(+5%/+8%, 22% 추격·적 충방진 확정 2연격파).</li>
              <li><strong>EXP 곡선 &amp; 고레벨 감쇠 (상한 Lv.20)</strong>: 기준 <code>Lv.2(120) / Lv.5(840) / Lv.8(2100) / Lv.10(3250) / Lv.15(7750) / Lv.20(14800)</code>. 권장 레벨 초과 야전은 EXP 자동 감쇠(<code>+1Lv=70% / +2Lv=45% / +3Lv+=25%</code>; -2Lv 도전은 <code>115%</code>); Lv.9–20은 천인장 정예·명장연전·종반 오라 전용!</li>
            </ul>`
        },
        {
          title: '🎮 3. 2인 대전 및 레트로 비기',
          html: `
            <ul style="margin:0;padding-left:18px;">
              <li><strong>2인 핫시트 일기토</strong>: 타이틀 「⚔ 2인 일기토」에서 비신대와 명장들(윤호·한명·방난·이목)로 한 화면 대결!</li>
              <li><strong>CRT 필터</strong>: 설정에서 클래식 / 아케이드 / 선명 3종 화면 모드 전환.</li>
              <li><strong>전설의 비기</strong>: 키보드 <code>↑↑↓↓←→←→BA</code> 입력, 타이틀 배지 <strong>7회 연타</strong>, 또는 설정에서 <code>OUKI</code> 입력 시 【왕기】 참전 (표준 전적과 분리 기록)!</li>
            </ul>`
        }
      ]
    }
  },
  settings: {
    zh: {
      stdWins: '標準勝', bonusWins: '彩蛋勝', relics: '暗寶', shareBtn: '📸 戰報卡', lockedSticker: '未解鎖貼紙',
      settingsLegend: '✨ 金框亮起＝目前啟用中｜藍框「預設：…」為原廠建議值（重新整理自動保留）',
      secBasic: '🎮 基本與戰鬥操控', secAudio: '🔊 音樂、音效與語音', secSave: '💾 彩蛋、戰力與存檔管理',
      defPrefix: '預設', relicJumpBtn: '⚔ 前往編隊詳表',
      langSub: '繁中 / 日本語 / English / 한국어（標題、指令、戰報與軍營同步切換）',
      diffLabel: '遊戲難度', diffSub: '童子兵附單挑發光提示與戰後回血',
      diffKid: '童子兵', diffNormal: '伍長', diffHard: '千人將',
      skipPrologueLabel: '🌱 新手村序章（Ch.0）', skipPrologueSub: '新開局從 2 人集結至 5 人再赴 Ch.1；切換「略過」可立即滿編 5 人直進 Ch.1', skipProloguePlay: '體驗集結', skipPrologueSkip: '⏩ 略過→Ch.1',
      encLabel: '野地遇敵策略', encNormal: '⚔ 一般', encLure: '🥁 引敵', encAvoid: '🥷 避敵',
      encDescs: {
        normal: '標準行軍：大道 9%（保底 20 步）／伏兵帶 14.5%（保底 12 步）',
        lure: '鳴鼓刷等：遇敵顯著加快，伏兵戰勝軍功 +30% 並繳獲軍糧 +1',
        avoid: '隱行趕路：大道 0% 免遇伏兵；高危伏兵帶降至約 3.6%（保底 26 步）'
      },
      oukiTitle: '👑 彩蛋模式：王騎參戰', oukiOn: '開（6人）', oukiOff: '關（5人）',
      oukiUnlockedFmt: '已解鎖｜標準勝 {sw}・彩蛋勝 {bw}',
      oukiLockedHint: '開啟 Ch.1 隘口後「王騎令旗金箱」或輸入秘技解鎖',
      relicAuditFmt: '🎒 暗寶驗收總覽：已尋獲 {f} / {t}',
      statShinStr: '信武力（基礎→實值）', statShinHp: '信兵力（基礎→實值）',
      statSp: 'SP 上限', statRations: '軍糧上限', statFire: '火計加成', statSpeed: '行軍移速',
      pillAll: '全部', pillMissing: '未尋獲', foundTag: '已尋獲', missingTag: '未尋獲',
      sourcePrefix: '來源章節', allRelicsDone: '🎉 恭喜！全 25 件暗寶已全數尋獲收齊！',
      crtLabel: '懷舊 CRT 濾鏡', crtSub: '紅白機掃描線與暗角層次', crtClassic: '經典', crtArcade: '濃彩', crtOff: '純淨',
      kidHelpLabel: '注音／白話小提示', kidHelpSub: '對話框顯示難字注音（如縛虎申、羌瘣）',
      bigBtnLabel: '兒童大按鈕觸控', bigBtnSub: '放大方向鍵與戰鬥指令熱區',
      audioLabel: '音訊輸出模式', audioSub: '深夜耳機 800ms 柔化高頻與動態，久聽不刺耳', audioStd: '標準音場', audioNight: '🌙 深夜耳機',
      voiceLabel: '🗣 親子語音播報', voiceSub: '戰鬥開打／突擊／火攻四語朗讀（靜音與切背景自動零排程）',
      qteLabel: '⚡ 一閃／見切即時判定', qteSub: '手動普攻觸發黃金一閃（+25%・破盾+1）、敵將重擊觸發見切反震（AUTO 自動跳過）',
      wildAutoLabel: '🤖 野戰續開 AUTO', wildAutoSub: '開啟後連續野戰自動保留 AUTO 省手操；遇 BOSS／章節戰仍自動暫停防翻車',
      langAltLabel: '標語／戰報語系', langAltSub: '即時切換中／日／英／韓全介面、戰報與分享卡',
      miscLabel: '震動／效能計／新手教學', miscSub: '回饋、FPS 監測與地圖／戰鬥操作導引',
      haptics: '震動', on: '開', off: '關', tutReplay: '重看教學', tutOn: '教學開',
      pwLabel: '📜 FC 懷舊密碼存檔／秘技輸入', pwCopy: '複製目前密碼', pwApply: '套用密碼／秘技（試試輸入 OUKI）',
      pwCopied: '已複製軍令密碼！可傳給好友或換機延續軍功！',
      resetLabel: '🗑 清除存檔／重開新遊戲', resetSub: '清空所有進度、暗寶、貼紙與新手教學狀態（回到 Lv.1 全新開局）',
      resetArm: '清除存檔', resetWarn: '⚠ 二次確認：此操作會永久刪除所有章節進度、25 件暗寶、軍功並重置教學（保留語言與音效設定），確定要全新開始嗎？',
      resetCancel: '取消保留', resetConfirm: '確定清除並重開',
      mixerMuted: '已靜音', mixerNight: '🌙 深夜', mixerOn: '啟用', mixerVoiceMuted: '靜音中',
      mixerFootNight: '深夜耳機：柔化高頻＋溫和動態，久聽不刺耳',
      mixerFootStd: '4層：底鼓/Drone・軍鼓/號角・打擊・讓位',
      tutHead: '🧭 新手快速操作導引', tutTag: '可隨時於設定重看',
      tutS1: '<strong>行軍移動</strong>：直接點擊地圖自動尋路、按 <strong>🧭 導航</strong>，或使用鍵盤 WASD／方向鍵、右下虛擬方向鍵。',
      tutS2: '<strong>尋寶強化</strong>：走到閃光<strong>金色寶箱／破關信物點</strong>自動領取 25 件永久強化暗寶；回起點營地可免費休整。',
      tutS3: '<strong>攻克隘口</strong>：前往紅旗目標開戰，首場戰鬥將自動開啟「①選敵 → ②攻擊 → ③結束回合」三步教學！',
      tutManualBtn: '📖 完整說明', tutCloseBtn: '開始行軍探索 ▸',
      dlgSkip: '跳過 ✕', dlgNext: '▼ 點擊繼續', bossCancel: '暫緩撤步',
      travSpar: '⚔ 切磋實戰', travStudy: '📜 請益兵法', travLeave: '暫別'
    },
    ja: {
      stdWins: '標準勝', bonusWins: '特戦勝', relics: '暗宝', shareBtn: '📸 戦報カード', lockedSticker: '未獲得の勲章',
      settingsLegend: '✨ 金枠＝現在有効｜青タグ「初期：…」は推奨初期値（再読込でも自動保持）',
      secBasic: '🎮 基本・バトル操作', secAudio: '🔊 サウンド・音声', secSave: '💾 隠し要素・戦力・セーブ管理',
      defPrefix: '初期', relicJumpBtn: '⚔ 編隊で詳細を見る',
      langSub: '繁中 / 日本語 / English / 한국어（UI・戦報・軍営を即時切替）',
      diffLabel: 'ゲーム難易度', diffSub: '見習いは一騎討ちヒント＋戦後回復付き',
      diffKid: '見習い', diffNormal: '伍長', diffHard: '千人将',
      skipPrologueLabel: '🌱 初心者村序章（Ch.0）', skipPrologueSub: '新規開始で2人から5人へ集結；「スキップ」で即5人編成のまま Ch.1 へ直行', skipProloguePlay: '集結を体験', skipPrologueSkip: '⏩ スキップ',
      encLabel: '野戦エンカウント方針', encNormal: '⚔ 標準', encLure: '🥁 誘引', encAvoid: '🥷 回避',
      encDescs: {
        normal: '標準行軍：街道 9%（天井20歩）／伏兵帯 14.5%（天井12歩）',
        lure: '鳴鼓稼ぎ：遭遇率アップ、伏兵戦勝利でEXP+30%＆兵糧+1',
        avoid: '隠密行軍：街道 0% 回避、伏兵帯は約 3.6%（天井 26 歩）まで低下'
      },
      oukiTitle: '👑 隠し要素：王騎参戦', oukiOn: 'ON（6人）', oukiOff: 'OFF（5人）',
      oukiUnlockedFmt: '解放済｜標準勝 {sw}・特戦勝 {bw}',
      oukiLockedHint: 'Ch.1 関所後の「王騎令旗」または秘技 OUKI で解放',
      relicAuditFmt: '🎒 暗宝サマリー：獲得 {f} / {t}',
      statShinStr: '信の武力（基礎→実値）', statShinHp: '信の兵力（基礎→実値）',
      statSp: 'SP 上限', statRations: '兵糧上限', statFire: '火計威力', statSpeed: '行軍速度',
      pillAll: '全て', pillMissing: '未獲得', foundTag: '獲得済', missingTag: '未獲得',
      sourcePrefix: '入手章', allRelicsDone: '🎉 全25種の暗宝をコンプリート！',
      crtLabel: 'レトロ CRT フィルター', crtSub: '走査線とブラウン管風ビネット演出', crtClassic: '標準', crtArcade: '鮮明', crtOff: 'なし',
      kidHelpLabel: 'ふりがな／親切ヒント', kidHelpSub: '会話欄に難しい漢字の補足を表示',
      bigBtnLabel: '大きめタッチボタン', bigBtnSub: '十字キーと戦闘コマンドの判定を拡大',
      audioLabel: 'オーディオ出力プリセット', audioSub: '深夜ヘッドホンは800msで高域と音圧を柔化', audioStd: '標準音場', audioNight: '🌙 深夜用',
      voiceLabel: '🗣 音声アナウンス', voiceSub: '開戦・突撃・火計の四語読み上げ（消音時は完全停止）',
      qteLabel: '⚡ 一閃／見切り QTE', qteSub: '手動攻撃で一閃(+25%・破盾+1)、敵強攻撃で見切り反撃（AUTO時は自動省略）',
      wildAutoLabel: '🤖 野戦 AUTO 継続', wildAutoSub: 'ONで連続野戦中もAUTOを維持；BOSS・章拠点戦は安全のため自動一時停止',
      langAltLabel: '表示・戦報の言語', langAltSub: '繁中 / 日本語 / EN / 한국어 を即時切替',
      miscLabel: '振動／FPS表示／チュートリアル', miscSub: '触覚フィードバック・FPS監視・操作ガイド',
      haptics: '振動', on: 'ON', off: 'OFF', tutReplay: '再表示', tutOn: '表示中',
      pwLabel: '📜 FC 復活の呪文／秘技入力', pwCopy: '呪文をコピー', pwApply: '適用（OUKI を試そう）',
      pwCopied: '復活の呪文をコピーしました！',
      resetLabel: '🗑 セーブ消去／最初から', resetSub: '全進捗・暗宝・勲章・チュートリアルを初期化（Lv.1へ）',
      resetArm: 'データ消去', resetWarn: '⚠ 最終確認：すべての戦役進捗・暗宝25種・軍功を削除しガイドを初期化します（言語・音量設定は保持）。よろしいですか？',
      resetCancel: 'キャンセル', resetConfirm: '完全消去して再起動',
      mixerMuted: '消音中', mixerNight: '🌙 深夜', mixerOn: '有効', mixerVoiceMuted: '消音中',
      mixerFootNight: '深夜ヘッドホン：高域を柔化し長時間でも快適',
      mixerFootStd: '4層：低音/ドローン・太鼓/角笛・打撃・ダッキング',
      tutHead: '🧭 クイック操作ガイド', tutTag: '設定からいつでも再確認',
      tutS1: '<strong>行軍移動</strong>：マップタップ、<strong>🧭 自動移動</strong>、WASD／矢印キー、右下十字キーで移動。',
      tutS2: '<strong>宝箱回収</strong>：光る<strong>金箱／突破証</strong>に触れて全25種の暗宝を収集。本陣キャンプで無料回復。',
      tutS3: '<strong>関所突破</strong>：赤旗目標へ進軍。初戦は「①敵選択 → ②攻撃 → ③ターン終了」3歩ガイド付き！',
      tutManualBtn: '📖 説明書', tutCloseBtn: '探索スタート ▸',
      dlgSkip: 'スキップ ✕', dlgNext: '▼ クリックで続行', bossCancel: '後で挑む',
      travSpar: '⚔ 手合わせ', travStudy: '📜 兵法を学ぶ', travLeave: '立ち去る'
    },
    en: {
      stdWins: 'Std Wins', bonusWins: 'Bonus Wins', relics: 'Relics', shareBtn: '📸 Share Card', lockedSticker: 'Locked Badge',
      settingsLegend: '✨ Gold border = Active · Blue tag [Default: …] = Recommended (saved across reloads)',
      secBasic: '🎮 General & Controls', secAudio: '🔊 Audio & Voice', secSave: '💾 Bonus, Stats & Save Data',
      defPrefix: 'Default', relicJumpBtn: '⚔ View All in Squad',
      langSub: 'ZH / JA / EN / KO (Instantly updates UI, battle logs, camp & share cards)',
      diffLabel: 'Difficulty', diffSub: 'Story mode includes duel hints & post-battle recovery',
      diffKid: 'Story', diffNormal: 'Standard', diffHard: 'Grand Gen',
      skipPrologueLabel: '🌱 Village Prologue (Ch.0)', skipPrologueSub: 'New runs muster 2→5 heroes before Ch.1; switch to Skip for instant 5-hero Ch.1 start', skipProloguePlay: 'Play Muster', skipPrologueSkip: '⏩ Skip→Ch.1',
      encLabel: 'Encounter Policy', encNormal: '⚔ Normal', encLure: '🥁 Lure', encAvoid: '🥷 Avoid',
      encDescs: {
        normal: 'Standard march: Road 9% (pity 20 steps) / Ambush 14.5% (pity 12 steps)',
        lure: 'War drums: Faster ambushes, +30% EXP & +1 Ration on ambush wins',
        avoid: 'Stealth march: 0% road ambushes; tall-grass zones drop to ~3.6% (pity 26 steps)'
      },
      oukiTitle: '👑 Bonus Mode: General Ouki', oukiOn: 'ON (6)', oukiOff: 'OFF (5)',
      oukiUnlockedFmt: 'Unlocked | Std Wins {sw} · Bonus Wins {bw}',
      oukiLockedHint: 'Open the Ch.1 post-gate Ouki Banner chest or enter secret code OUKI',
      relicAuditFmt: '🎒 Relic Summary: Found {f} / {t}',
      statShinStr: 'Shin STR (Base→Now)', statShinHp: 'Shin HP (Base→Now)',
      statSp: 'Max SP', statRations: 'Max Rations', statFire: 'Fire Bonus', statSpeed: 'March Speed',
      pillAll: 'All', pillMissing: 'Missing', foundTag: 'Found', missingTag: 'Missing',
      sourcePrefix: 'Chapter', allRelicsDone: '🎉 All 25 hidden relics collected!',
      crtLabel: 'Retro CRT Filter', crtSub: 'Classic 16-bit scanlines & vignette', crtClassic: 'Classic', crtArcade: 'Vivid', crtOff: 'Clean',
      kidHelpLabel: 'Reading Helper', kidHelpSub: 'Show simplified pronunciation hints in dialogues',
      bigBtnLabel: 'Large Touch Controls', bigBtnSub: 'Enlarge D-pad and battle command buttons',
      audioLabel: 'Audio Output Profile', audioSub: 'Night Headphones gently rolls off highs (800ms smooth transition)', audioStd: 'Standard', audioNight: '🌙 Night',
      voiceLabel: '🗣 Voice Announcer', voiceSub: '4-lang battle callouts (zero-schedule when muted/backgrounded)',
      qteLabel: '⚡ Active Timing QTE', qteSub: 'Golden Flash (+25% dmg, +1 break) on attack & Deflect counter on boss charges',
      wildAutoLabel: '🤖 Keep Wild AUTO', wildAutoSub: 'Retains AUTO across consecutive wild skirmishes; safely pauses on Boss & Chapter battles',
      langAltLabel: 'UI & Report Language', langAltSub: 'Switch ZH / JA / EN / KO across all screens & logs',
      miscLabel: 'Haptics / FPS / Tutorial', miscSub: 'Touch vibration, FPS counter & onboarding guide',
      haptics: 'Haptics', on: 'ON', off: 'OFF', tutReplay: 'Replay Guide', tutOn: 'Guide ON',
      pwLabel: '📜 Retro Password / Secret Code', pwCopy: 'Copy Code', pwApply: 'Apply Code (Try OUKI)',
      pwCopied: 'Password copied! Share or resume progress anytime.',
      resetLabel: '🗑 Reset Save / New Game', resetSub: 'Clear all chapters, 25 relics, badges & tutorials back to Lv.1',
      resetArm: 'Clear Save', resetWarn: '⚠ Confirm Reset: Permanently erase all chapter progress, 25 relics, EXP & tutorials (language & audio settings are kept)?',
      resetCancel: 'Keep Save', resetConfirm: 'Confirm & Restart',
      mixerMuted: 'Muted', mixerNight: '🌙 Night', mixerOn: 'Active', mixerVoiceMuted: 'Muted',
      mixerFootNight: 'Night Headphones: Soft highs & gentle dynamics for late-night play',
      mixerFootStd: '4-Bus: Drone · Drums/Horn · SFX · Auto-Ducking',
      tutHead: '🧭 Quick Controls Guide', tutTag: 'Replay anytime in Settings',
      tutS1: '<strong>March</strong>: Tap the map, hit <strong>🧭 Auto-Walk</strong>, or use WASD/Arrows & D-pad.',
      tutS2: '<strong>Treasure</strong>: Walk into glowing <strong>Gold Chests / Tokens</strong> to collect 25 permanent relics. Rest free at Camp.',
      tutS3: '<strong>Siege Gates</strong>: Reach the red flag to fight. Your first battle includes a 3-step Target → Attack → End Turn guide!',
      tutManualBtn: '📖 Full Guide', tutCloseBtn: 'Start Exploring ▸',
      dlgSkip: 'Skip ✕', dlgNext: '▼ Continue', bossCancel: 'Hold Back',
      travSpar: '⚔ Friendly Spar', travStudy: '📜 Study Tactics', travLeave: 'Farewell'
    },
    ko: {
      stdWins: '표준 승', bonusWins: '특전 승', relics: '비보', shareBtn: '📸 전보 카드', lockedSticker: '미획득 훈장',
      settingsLegend: '✨ 금색 테두리 = 현재 활성 · 파란 태그 [기본: …] = 권장 기본값 (새로고침 유지)',
      secBasic: '🎮 기본 및 전투 조작', secAudio: '🔊 음악·효과음·음성', secSave: '💾 특전·전력·저장 관리',
      defPrefix: '기본', relicJumpBtn: '⚔ 편대에서 상세 보기',
      langSub: '繁中 / 日本語 / English / 한국어 (전 화면·전투 로그·군영 즉시 전환)',
      diffLabel: '게임 난이도', diffSub: '견습 난이도는 일기토 힌트 및 전후 회복 지원',
      diffKid: '견습', diffNormal: '오장', diffHard: '천인장',
      skipPrologueLabel: '🌱 초보마을 서장 (Ch.0)', skipPrologueSub: '새 시작 시 2인→5인 집결 체험; 「건너뛰기」 선택 시 즉시 5인 편대로 Ch.1 직행', skipProloguePlay: '집결 체험', skipPrologueSkip: '⏩ 건너뛰기',
      encLabel: '야전 조우 전략', encNormal: '⚔ 일반', encLure: '🥁 유인', encAvoid: '🥷 회피',
      encDescs: {
        normal: '표준 행군: 대로 9% (천장 20보) / 복병대 14.5% (천장 12보)',
        lure: '북소리 유인: 조우 속도 증가, 복병 승리 시 군공 +30% & 군량 +1',
        avoid: '은밀 이동: 대로 0% 조우 없음, 복병대는 약 3.6%(천장 26보)로 감소'
      },
      oukiTitle: '👑 특전 모드: 왕기 참전', oukiOn: 'ON(6인)', oukiOff: 'OFF(5인)',
      oukiUnlockedFmt: '해금됨 | 표준 승 {sw} · 특전 승 {bw}',
      oukiLockedHint: 'Ch.1 관문 뒤 「왕기 령기」 상자 또는 비기 OUKI로 해금',
      relicAuditFmt: '🎒 비보 요약: 획득 {f} / {t}',
      statShinStr: '신 무력 (기본→실치)', statShinHp: '신 병력 (기본→실치)',
      statSp: '최대 SP', statRations: '군량 한도', statFire: '화공 위력', statSpeed: '행군 속도',
      pillAll: '전체', pillMissing: '미획득', foundTag: '획득', missingTag: '미획득',
      sourcePrefix: '출처 장', allRelicsDone: '🎉 전체 25종 비보를 모두 수집했습니다!',
      crtLabel: '레트로 CRT 필터', crtSub: '스캔라인 및 클래식 브라운관 효과', crtClassic: '클래식', crtArcade: '선명', crtOff: '끄기',
      kidHelpLabel: '읽기 도우미', kidHelpSub: '대화창에 쉬운 발음 힌트 표시',
      bigBtnLabel: '큰 터치 버튼', bigBtnSub: '방향키와 전투 커맨드 버튼 확대',
      audioLabel: '오디오 출력 프리셋', audioSub: '심야 헤드폰은 800ms로 고음을 부드럽게 완화', audioStd: '표준 음장', audioNight: '🌙 심야용',
      voiceLabel: '🗣 음성 안내', voiceSub: '개전·돌격·화공 4개국어 안내 (음소거 시 완전 정지)',
      qteLabel: '⚡ 일섬/간파 타이밍 QTE', qteSub: '수동 공격 시 황금 일섬(+25%·파방+1), 적 강공격 시 간파 반격 (AUTO 생략)',
      wildAutoLabel: '🤖 야전 AUTO 유지', wildAutoSub: '연속 야전에서 AUTO를 자동 유지하며, 보스/장 거점전에서는 안전하게 자동 일시정지',
      langAltLabel: 'UI / 전보 언어', langAltSub: '繁中 / 日本語 / EN / 한국어 즉시 전환',
      miscLabel: '진동 / FPS / 튜토리얼', miscSub: '진동 피드백, FPS 모니터, 조작 가이드',
      haptics: '진동', on: '켜짐', off: '꺼짐', tutReplay: '가이드 재실행', tutOn: '가이드 켜짐',
      pwLabel: '📜 레트로 암호 / 비기 입력', pwCopy: '암호 복사', pwApply: '적용 (OUKI 입력해 보기)',
      pwCopied: '군령 암호를 복사했습니다!',
      resetLabel: '🗑 저장 초기화 / 새 게임', resetSub: '모든 진행도·비보 25종·훈장·가이드를 Lv.1로 초기화',
      resetArm: '저장 삭제', resetWarn: '⚠ 최종 확인: 모든 장 진행도, 비보 25종, 군공 및 가이드를 영구 삭제합니다 (언어·오디오 설정은 유지). 진행할까요?',
      resetCancel: '취소 유지', resetConfirm: '삭제 후 재시작',
      mixerMuted: '음소거', mixerNight: '🌙 심야', mixerOn: '활성', mixerVoiceMuted: '음소거',
      mixerFootNight: '심야 헤드폰: 고음 완화로 장시간 플레이에 편안함',
      mixerFootStd: '4레이어: 드론 · 북/호각 · 타격 · 자동 덕킹',
      tutHead: '🧭 빠른 조작 가이드', tutTag: '설정에서 언제든 다시 보기',
      tutS1: '<strong>행군 이동</strong>: 맵 터치, <strong>🧭 자동이동</strong>, WASD/방향키, 우하단 방향키 사용.',
      tutS2: '<strong>보물 강화</strong>: 빛나는 <strong>금상자/돌파 증표</strong>로 25종 영구 비보 획득. 캠프 무료 휴식.',
      tutS3: '<strong>관문 돌파</strong>: 붉은 깃발 목표와 개전! 첫 전투는 3단계 타깃→공격→턴 종료 가이드 제공.',
      tutManualBtn: '📖 전체 안내', tutCloseBtn: '탐색 시작 ▸',
      dlgSkip: '건너뛰기 ✕', dlgNext: '▼ 계속', bossCancel: '잠시 후퇴',
      travSpar: '⚔ 실전 대련', travStudy: '📜 병법 전수', travLeave: '작별'
    }
  },
  bossDialog: {
    ja: {
      dualPrefix: '⚔ 二連戦：',
      ch1TitleRematch: '高難度制覇戦（{diff}）・縛虎申',
      ch1TitleRemote: '速攻決戦・東北関所 縛虎申',
      ch1TitleMain: '東北関所守将・縛虎申',
      ch1Quote: '「蛇甘平原の関所は一歩たりとも通さん！来い、飛信隊！」',
      ch1DescRematch: '⚔ 【{diff}】高難度制覇戦：縛虎申を撃破すると独立した【{diff}】制覇記録を刻みます（宝箱は重複なし）。🛡 開幕鉄壁護盾あり！',
      ch1DescRemote: '⚠ 速攻決戦確認：関所まで約 {steps} 歩。即時開戦すると道中の宝箱（{c}/{t}）を飛ばします。🛡 守将は鉄壁護盾を展開！',
      ch1DescMain: '関所条件：縛虎申を撃破し後方の「王騎令旗」を開放（推奨 Lv.1・宝箱 {c}/{t}｜隊長「{leader}」{a}/{ta}人）。🛡 火計・一騎討ちで破盾せよ！',
      ch1BtnRematch: '【{diff}】縛虎申に挑む！',
      ch1BtnRemote: '速攻開戦（探索スキップ）',
      ch1BtnMain: '縛虎申と開戦！',
      eliteTitle: '二番戦・魏軍精鋭本陣突襲',
      eliteQuote: '「縛虎申が敗れただと？魏軍精鋭旗本の底力を見せてやる！」',
      eliteDesc: '高難度追加戦（推奨 Lv.2+）：縛虎申精鋭再臨（兵力+25%・武力+6・二段階護盾）！勝利で大量EXP＆「🐉 天下の大将軍」勲章獲得！',
      eliteBtn: '精鋭旗本と開戦！',
      nodeTitleRematch: '高難度制覇戦（{diff}）・{base}',
      nodeTitleRemote: '速攻突入・{base}',
      nodeQuoteFallback: '「飛信隊の行く手を阻む者は容赦せん！」',
      nodeDescRematch: '⚔ 【{diff}】高難度制覇戦：撃破で独立した【{diff}】制覇記録を登録（推奨 Lv.{rec}・現在 Lv.{lv}）。🛡 守将は鉄壁護盾を展開！',
      nodeDescRemote: '⚠ 速攻確認：【{node}】まで約 {steps} 歩。行軍と野戦を飛ばして開戦します（突破暗宝は獲得可｜拠点 {idx}/{tot}・推奨 Lv.{rec}）。🛡 鉄壁護盾に注意！',
      nodeDescMain: '拠点 {idx}/{tot}（推奨 Lv.{rec}・現在 Lv.{lv}）｜【{ch}・{node}】へ突入しますか？🛡 守将は鉄壁護盾を展開！',
      nodeBtnRematchDual: '【{diff}】二連戦に挑む！',
      nodeBtnRematch: '【{diff}】{lead}に挑む！',
      nodeBtnRemoteDual: '速攻開戦（二連戦）',
      nodeBtnRemote: '速攻開戦（行軍スキップ）',
      nodeBtnMainDual: '二連戦・{lead}と開戦！',
      nodeBtnMain: '{lead}と開戦！'
    },
    en: {
      dualPrefix: '⚔ 2-Wave Boss: ',
      ch1TitleRematch: 'Mastery Challenge ({diff}) · Bakukoshin',
      ch1TitleRemote: 'Quick Siege · NE Gate Bakukoshin',
      ch1TitleMain: 'NE Gate Guardian · Bakukoshin',
      ch1Quote: '"Not one step past Dakan Gate! Show me your steel, Hi Shin Unit!"',
      ch1DescRematch: '⚔ [{diff}] Mastery Trial: Defeating Bakukoshin records an independent [{diff}] clear (chests do not re-drop). 🛡 Boss opens with Iron Shield!',
      ch1DescRemote: '⚠ Quick Siege: ~{steps} steps from NE Gate. Engaging now skips exploration & unopened chests ({c}/{t}). 🛡 Boss opens with Iron Shield!',
      ch1DescMain: 'Gate Objective: Defeat Bakukoshin to clear Dakan Plains and unlock Ouki Banner chest (Rec. Lv.1 · Chests {c}/{t} | Leader {leader} {a}/{ta}). 🛡 Break Iron Shield with Fire or Duels!',
      ch1BtnRematch: 'Challenge [{diff}] Bakukoshin!',
      ch1BtnRemote: 'Quick Battle (Skip March)',
      ch1BtnMain: 'Engage Bakukoshin!',
      eliteTitle: 'Rematch · Wei Elite HQ Assault',
      eliteQuote: '"Bakukoshin fell? Then face the full might of Wei\'s elite guard!"',
      eliteDesc: 'High-difficulty rematch (Rec. Lv.2+): Elite Bakukoshin returns (+25% HP, +6 STR, 2-phase shield)! Win massive EXP and unlock the Great General badge!',
      eliteBtn: 'Engage Wei Elite HQ!',
      nodeTitleRematch: 'Mastery Challenge ({diff}) · {base}',
      nodeTitleRemote: 'Quick Siege · {base}',
      nodeQuoteFallback: '"None shall pass the Hi Shin Unit\'s wrath—prepare for battle!"',
      nodeDescRematch: '⚔ [{diff}] Mastery Trial: Clearing this finale logs an independent [{diff}] clear (Rec. Lv.{rec} · Now Lv.{lv}). 🛡 Boss opens with Iron Shield!',
      nodeDescRemote: '⚠ Quick Siege: ~{steps} steps from [{node}]. Skips road march & ambushes (node relics still granted | Node {idx}/{tot} · Rec. Lv.{rec}). 🛡 Watch for Iron Shield!',
      nodeDescMain: 'Node {idx}/{tot} (Rec. Lv.{rec} · Now Lv.{lv}) | Ready to storm [{ch} · {node}]? 🛡 Boss opens with Iron Shield!',
      nodeBtnRematchDual: 'Challenge [{diff}] 2-Wave!',
      nodeBtnRematch: 'Challenge [{diff}] {lead}!',
      nodeBtnRemoteDual: 'Quick Battle (2-Wave)',
      nodeBtnRemote: 'Quick Battle (Skip March)',
      nodeBtnMainDual: 'Engage 2-Wave · {lead}!',
      nodeBtnMain: 'Engage {lead}!'
    },
    ko: {
      dualPrefix: '⚔ 2연전: ',
      ch1TitleRematch: '고난도 제패전 ({diff}) · 박호신',
      ch1TitleRemote: '속공 결전 · 동북 관문 박호신',
      ch1TitleMain: '동북 관문 수장 · 박호신',
      ch1Quote: '「사감평원 관문은 한 걸음도 못 지나간다! 덤벼라, 비신대!」',
      ch1DescRematch: '⚔ 【{diff}】 고난도 제패전: 박호신 격파 시 독립된 【{diff}】 제패 기록이 저장됩니다 (상자 중복 없음). 🛡 수장은 철벽 보호막 보유!',
      ch1DescRemote: '⚠ 속공 결전 알림: 관문까지 약 {steps}보. 즉시 개전 시 도중 탐색과 미개봉 상자({c}/{t})를 건너뜁니다. 🛡 철벽 보호막 주의!',
      ch1DescMain: '관문 조건: 박호신을 격파해 사감평원을 돌파하고 후방 「왕기 령기」 상자 개방 (권장 Lv.1 · 상자 {c}/{t} | 선봉 {leader} {a}/{ta}). 🛡 화공/일기토로 파방!',
      ch1BtnRematch: '【{diff}】 박호신 도전!',
      ch1BtnRemote: '속공 개전 (탐색 생략)',
      ch1BtnMain: '박호신과 개전!',
      eliteTitle: '2차전 · 위군 정예 본진 돌습',
      eliteQuote: '「박호신이 패했단 말인가? 위군 정예 기본의 위력을 맛보아라!」',
      eliteDesc: '고난도 추가전 (권장 Lv.2+): 정예 박호신 재림 (병력+25%·무력+6·2단계 보호막)! 승리 시 대량 군공 및 「🐉 천하대장군」 훈장 해금!',
      eliteBtn: '정예 본진과 개전!',
      nodeTitleRematch: '고난도 제패전 ({diff}) · {base}',
      nodeTitleRemote: '속공 돌입 · {base}',
      nodeQuoteFallback: '「비신대를 막는 자는 용서치 않는다!」',
      nodeDescRematch: '⚔ 【{diff}】 고난도 제패전: 보스 격파 시 독립 【{diff}】 제패 기록이 저장됩니다 (권장 Lv.{rec} · 현재 Lv.{lv}). 🛡 철벽 보호막 보유!',
      nodeDescRemote: '⚠ 속공 알림: 【{node}】까지 약 {steps}보. 행군과 야전을 건너뛰고 개전합니다 (돌파 비보 정상 획득 | 거점 {idx}/{tot} · 권장 Lv.{rec}). 🛡 보호막 주의!',
      nodeDescMain: '거점 {idx}/{tot} (권장 Lv.{rec} · 현재 Lv.{lv}) | 【{ch} · {node}】 공략을 시작할까요? 🛡 수장은 철벽 보호막 보유!',
      nodeBtnRematchDual: '【{diff}】 2연전 도전!',
      nodeBtnRematch: '【{diff}】 {lead} 도전!',
      nodeBtnRemoteDual: '속공 개전 (2연전)',
      nodeBtnRemote: '속공 개전 (행군 생략)',
      nodeBtnMainDual: '2연전 · {lead} 개전!',
      nodeBtnMain: '{lead}과(와) 개전!'
    }
  },
  // v43：每日試煉大廳＋標準／修羅分階＋結算覆蓋層＋8大名將試煉題名 四語完全包
  dailyUi: {
    zh: {
      tierStd: '⚖ 標準試煉',
      tierStdSub: '強化雙階名將・Lv.5 公平編制',
      tierShura: '🔥 修羅試煉',
      tierShuraSub: '禁 AUTO・高壓強盾・首破 +50 EXP',
      bossMetaFmt: '主將：{boss}（兵 {hp}・武 {str}）｜地形：{terrain}｜敵陣：{form}',
      formNone: '無',
      fairRuleStd: '⚖ 公平 Lv.5 五將・手操衝 A/S（開 AUTO 僅普攻且最高 B 級）',
      fairRuleShura: '🔥 修羅禁 AUTO・敵傷大幅強化・破關解鎖「👹 修羅破軍者」',
      modHeaderFmt: '{icon} 今日雙刃詞條：{name}',
      streakFmt: '連勝 {streak} 天｜累計 {total} 勝',
      gradeRule: '評級：S（≤6回合全員存活・純手操）｜A（≤8回合≥4人・純手操）｜B（通關／AUTO上限）',
      autoCapNote: '（⚙ 本戰啟用 AUTO 托管，評級上限鎖定 B 級；純手操可衝 A/S！）',
      rewardStripFmt: '🎁 分級軍功：B +60 / A +95 / S +140（修羅首破 +50）｜今日已領 {claimed} EXP{supplyTag}',
      supplyBonusTag: '・首 S 贈乾糧＋火油',
      supplyClaimedTag: '・首 S 補給已領',
      streakMileFmt: '🏅 連勝里程碑：3天🔥三連冠 · 7天🌟七日魂 · 修羅👹破軍者',
      btnToday: '↻ 今日',
      btnCertTitle: '開啟每日試煉專屬 PNG 戰績證書',
      launchStdNew: '⚔ 挑戰標準試煉',
      launchStdRetry: '↻ 再戰標準（衝高評級補差額）',
      launchShuraNew: '🔥 挑戰修羅試煉（禁 AUTO）',
      launchShuraRetry: '🔥 再戰修羅（刷新極限回合）',
      lobbyFoot: '全球同日同種子（主將・敵陣・雙刃詞條每日更換），同日升等評級可補領差額 EXP！',
      copiedOk: '✅ 已複製不劇透 Emoji 戰報與約戰連結，快貼到群組開戰！',
      copiedFallback: 'ℹ 可直接選取上方虛線框內文字複製分享給好友！',
      resTitleWinFmt: '每日試煉・評級 {grade}！',
      resTitleWinShuraFmt: '🔥 修羅試煉・評級 {grade}！',
      resTitleLose: '每日試煉・惜敗…',
      resTitleLoseShura: '🔥 修羅試煉・惜敗…',
      resBadgeWinFmt: '📅 每日試煉 #{date}｜{tierTag} 評級 {grade}（{rewardTxt}）',
      resBadgeLoseFmt: '📅 每日試煉 #{date}｜{tierTag}・{modIcon} {modName}',
      resRewardExpFmt: '+{xp} EXP',
      resRewardDone: '今日滿額已領',
      resTaglineWin: '一鍵複製不劇透 Emoji 戰報＋約戰連結，看看好友幾回合通關！',
      resTaglineLose: '試煉敵軍攻勢兇猛！請手動【解策計】破陣、抓準【固守／火油／激勵】抗住二階震盪波！',
      resDescWinFmt: '{title}（{modIcon} {modName}）通關！連續試煉紀錄：{streak} 天。{supplyNote}',
      resDescLoseFmt: '{title}（{modIcon} {modName}）攻勢凌厲！建議純手操破陣斷招，勿靠 AUTO 硬扛。',
      resSupplyNote: ' 🎁 首次 S 級補給：主線行囊軍糧 +1、破城火油 +1！',
      resModeWinFmt: '🏆 {tierTag} 評級 {grade}｜{grid}',
      resModeLose: '⚖ 公平標準賽（Lv.5 統編・不影響主線存檔）',
      resStatRound: '總回合',
      resStatSurv: '存活將士',
      resStatHp: '殘餘兵力',
      resBtnLobby: '📅 檢視今日試煉',
      resBtnCopy: '📋 複製試煉戰報',
      resBtnRetry: '↻ 再戰今日試煉',
      resBtnTitle: '回到標題',
      shuraTag: '修羅',
      stdTag: '標準',
      bossTitles: {
        daily_bakukoshin: '蛇甘鐵戟・縛虎申試煉',
        daily_zhaozhuang: '馬陽伏陣・趙莊試煉',
        daily_rinko: '山陽雙刃・輪虎試煉',
        daily_kanmei: '函谷巨錘・汗明試煉',
        daily_gyoun: '鄴城剛槍・堯雲試煉',
        daily_bananji: '朱海鬼神・馬南慈試煉',
        daily_houken: '三大天武神・龐煖試煉',
        daily_riboku: '天下棋局・李牧試煉'
      }
    },
    ja: {
      tierStd: '⚖ 標準試練',
      tierStdSub: '二段階強化ボス・公平 Lv.5 編制',
      tierShura: '🔥 修羅試練',
      tierShuraSub: 'AUTO禁止・重厚護盾・初破 +50 EXP',
      bossMetaFmt: '大将：{boss}（兵 {hp}・武 {str}）｜地形：{terrain}｜敵陣：{form}',
      formNone: 'なし',
      fairRuleStd: '⚖ 公平 Lv.5 五将・手動でA/S狙い（AUTOは通常攻撃のみ＆上限B）',
      fairRuleShura: '🔥 修羅はAUTO禁止・敵火力大幅上昇・制覇で称号「👹 修羅破軍者」解放',
      modHeaderFmt: '{icon} 本日の双刃ルール：{name}',
      streakFmt: '連続 {streak} 日｜累計 {total} 勝',
      gradeRule: '評価：S（6ターン以内・全員生存・手動）｜A（8ターン以内・4人以上・手動）｜B（勝利/AUTO上限）',
      autoCapNote: '（⚙ AUTO使用により評価上限は B 級です。手動指揮で A/S を狙おう！）',
      rewardStripFmt: '🎁 段階報酬：B +60 / A +95 / S +140（修羅初破 +50）｜本日受取 {claimed} EXP{supplyTag}',
      supplyBonusTag: '・初Sで兵糧＆火油+1',
      supplyClaimedTag: '・初S補給受取済',
      streakMileFmt: '🏅 連続記録称号：3日🔥三連冠・7日🌟七日魂・修羅👹破軍者',
      btnToday: '↻ 本日',
      btnCertTitle: '日替試練専用PNG証書を開く',
      launchStdNew: '⚔ 標準試練に挑戦',
      launchStdRetry: '↻ 標準再戦（上位評価で差額EXP）',
      launchShuraNew: '🔥 修羅試練に挑戦（AUTO禁止）',
      launchShuraRetry: '🔥 修羅再戦（最短ターン更新）',
      lobbyFoot: '毎日同シードで出題！同日に評価を上げると差額EXPを追加獲得できます。',
      copiedOk: '✅ ネタバレ無しEmoji戦報と挑戦URLをコピーしました！',
      copiedFallback: 'ℹ 上の枠内テキストを選択してコピーできます！',
      resTitleWinFmt: '日替試練・評価 {grade}！',
      resTitleWinShuraFmt: '🔥 修羅試練・評価 {grade}！',
      resTitleLose: '日替試練・惜敗…',
      resTitleLoseShura: '🔥 修羅試練・惜敗…',
      resBadgeWinFmt: '📅 日替試練 #{date}｜{tierTag} 評価 {grade}（{rewardTxt}）',
      resBadgeLoseFmt: '📅 日替試練 #{date}｜{tierTag}・{modIcon} {modName}',
      resRewardExpFmt: '+{xp} EXP',
      resRewardDone: '本日上限受取済',
      resTaglineWin: 'ネタバレ無しEmoji戦報＆挑戦リンクを共有し、友人とターン数を競おう！',
      resTaglineLose: '試練の猛攻は苛烈！手動で【解策計・破城火油・固守・激励】を駆使して突破せよ！',
      resDescWinFmt: '{title}（{modIcon} {modName}）撃破！連続記録：{streak} 日。{supplyNote}',
      resDescLoseFmt: '{title}（{modIcon} {modName}）の猛攻！AUTO頼みを避け、手動で陣形破り＆中断を狙え！',
      resSupplyNote: ' 🎁 本日初S補給：本編の兵糧+1・破城火油+1！',
      resModeWinFmt: '🏆 {tierTag} 評価 {grade}｜{grid}',
      resModeLose: '⚖ 公平標準戦（Lv.5統編・本編セーブ無影響）',
      resStatRound: '総ターン',
      resStatSurv: '生存将兵',
      resStatHp: '残存兵力',
      resBtnLobby: '📅 本日の試練へ',
      resBtnCopy: '📋 試練戦報コピー',
      resBtnRetry: '↻ 試練再挑戦',
      resBtnTitle: 'タイトルへ',
      shuraTag: '修羅',
      stdTag: '標準',
      bossTitles: {
        daily_bakukoshin: '蛇甘鉄戟・縛虎申試練',
        daily_zhaozhuang: '馬陽伏陣・趙荘試練',
        daily_rinko: '山陽双刃・輪虎試練',
        daily_kanmei: '函谷巨錘・汗明試練',
        daily_gyoun: '鄴城剛槍・尭雲試練',
        daily_bananji: '朱海鬼神・馬南慈試練',
        daily_houken: '三大天武神・龐煖試練',
        daily_riboku: '天下棋局・李牧試練'
      }
    },
    en: {
      tierStd: '⚖ Standard Trial',
      tierStdSub: '2-Phase Boss · Fair Lv.5 Squad',
      tierShura: '🔥 Shura Trial',
      tierShuraSub: 'No AUTO · Heavy Shield · +50 Bonus EXP',
      bossMetaFmt: 'Boss: {boss} (HP {hp} · STR {str}) | {terrain} | Form: {form}',
      formNone: 'None',
      fairRuleStd: '⚖ Fair Lv.5 Squad · Manual for A/S (AUTO = basic hits & B-cap)',
      fairRuleShura: '🔥 Shura: Manual Only · High Enemy DMG · Unlocks "👹 Shura Conqueror"',
      modHeaderFmt: '{icon} Daily Double-Edged Rule: {name}',
      streakFmt: '{streak}-Day Streak | {total} Wins',
      gradeRule: 'Ranks: S (≤6T, 5/5, Manual) | A (≤8T, ≥4, Manual) | B (Clear / AUTO cap)',
      autoCapNote: ' (⚙ AUTO used—rank capped at B; clear manually for A/S!)',
      rewardStripFmt: '🎁 Tiered EXP: B +60 / A +95 / S +140 (Shura +50) | Today: {claimed} EXP{supplyTag}',
      supplyBonusTag: ' · 1st S: +Ration & Oil',
      supplyClaimedTag: ' · S-Supply Claimed',
      streakMileFmt: '🏅 Titles: 3d 🔥Streak · 7d 🌟Tactician · Shura 👹Conqueror',
      btnToday: '↻ Today',
      btnCertTitle: 'Open Daily Trial PNG Certificate',
      launchStdNew: '⚔ Launch Standard Trial',
      launchStdRetry: '↻ Retry Standard (Earn Rank Delta)',
      launchShuraNew: '🔥 Launch Shura Trial (Manual Only)',
      launchShuraRetry: '🔥 Retry Shura (Beat Best Turns)',
      lobbyFoot: 'Global daily seed changes every day! Upgrading rank same day awards the EXP delta.',
      copiedOk: '✅ Spoiler-free Emoji grid & challenge URL copied!',
      copiedFallback: 'ℹ Select and copy the text box above to challenge friends!',
      resTitleWinFmt: 'Daily Trial · Rank {grade}!',
      resTitleWinShuraFmt: '🔥 Shura Trial · Rank {grade}!',
      resTitleLose: 'Daily Trial · Defeat…',
      resTitleLoseShura: '🔥 Shura Trial · Defeat…',
      resBadgeWinFmt: '📅 Daily Trial #{date} | {tierTag} Rank {grade} ({rewardTxt})',
      resBadgeLoseFmt: '📅 Daily Trial #{date} | {tierTag} · {modIcon} {modName}',
      resRewardExpFmt: '+{xp} EXP',
      resRewardDone: 'Daily Cap Claimed',
      resTaglineWin: 'Copy your spoiler-free Emoji grid & challenge link to rival friends!',
      resTaglineLose: 'Trial enemies hit hard! Command manually—Dispel, Siege Oil, Guard & Rally to survive!',
      resDescWinFmt: '{title} ({modIcon} {modName}) cleared! Streak: {streak}d.{supplyNote}',
      resDescLoseFmt: '{title} ({modIcon} {modName}) crushed the squad! Manual tactics beat autopilot.',
      resSupplyNote: ' 🎁 1st S-Rank Supply: +1 Ration & +1 Siege Oil added to Campaign!',
      resModeWinFmt: '🏆 {tierTag} Rank {grade} | {grid}',
      resModeLose: '⚖ Fair Standard Lv.5 Trial (Main save untouched)',
      resStatRound: 'Turns',
      resStatSurv: 'Survivors',
      resStatHp: 'HP Left',
      resBtnLobby: '📅 Daily Lobby',
      resBtnCopy: '📋 Copy Grid',
      resBtnRetry: '↻ Retry Trial',
      resBtnTitle: 'Title Screen',
      shuraTag: 'SHURA',
      stdTag: 'STD',
      bossTitles: {
        daily_bakukoshin: 'Dakan Halberd · Bakukoshin Trial',
        daily_zhaozhuang: 'Bayou Ambush · Chousou Trial',
        daily_rinko: 'Sanyou Twin Blades · Rinko Trial',
        daily_kanmei: 'Kankoku Colossus · Kanmei Trial',
        daily_gyoun: 'Gyou Iron Spear · Gyouun Trial',
        daily_bananji: 'Shukai Demon · Bananji Trial',
        daily_houken: 'Three Heavens · Houken Trial',
        daily_riboku: 'Grand Chessboard · Riboku Trial'
      }
    },
    ko: {
      tierStd: '⚖ 표준 시련',
      tierStdSub: '2단계 강화 보스 · 공정 Lv.5 편성',
      tierShura: '🔥 수라 시련',
      tierShuraSub: 'AUTO 금지 · 강화 방패 · 첫 돌파 +50 EXP',
      bossMetaFmt: '주장: {boss} (병력 {hp} · 무력 {str}) | 지형: {terrain} | 적진: {form}',
      formNone: '없음',
      fairRuleStd: '⚖ 공정 Lv.5 5장 · 수동으로 A/S 도전 (AUTO는 기본 공격만·최고 B등급)',
      fairRuleShura: '🔥 수라 AUTO 금지 · 적 화력 강화 · 격파 시 「👹 수라 파군자」 해금',
      modHeaderFmt: '{icon} 오늘의 양날 규칙: {name}',
      streakFmt: '연속 {streak}일 | 누적 {total}승',
      gradeRule: '등급: S (6턴 이내·전원 생존·수동) | A (8턴 이내·4명↑·수동) | B (승리/AUTO 상한)',
      autoCapNote: ' (⚙ AUTO 사용으로 등급 상한이 B로 제한됩니다. 순수 수동으로 A/S 도전!)',
      rewardStripFmt: '🎁 등급 보상: B +60 / A +95 / S +140 (수라 +50) | 오늘 획득 {claimed} EXP{supplyTag}',
      supplyBonusTag: ' · 첫 S 군량·화유+1',
      supplyClaimedTag: ' · 첫 S 보급 완료',
      streakMileFmt: '🏅 연속 칭호: 3일🔥3연관 · 7일🌟7일 혼 · 수라👹파군자',
      btnToday: '↻ 오늘',
      btnCertTitle: '일일 시련 전용 PNG 증서 열기',
      launchStdNew: '⚔ 표준 시련 도전',
      launchStdRetry: '↻ 표준 재도전 (상위 등급 차액 EXP)',
      launchShuraNew: '🔥 수라 시련 도전 (AUTO 금지)',
      launchShuraRetry: '🔥 수라 재도전 (최단 턴 경신)',
      lobbyFoot: '매일 전 세계 동일 시드! 같은 날 등급을 올리면 차액 EXP를 추가 획득합니다.',
      copiedOk: '✅ 스포일러 없는 Emoji 전보와 도전 링크를 복사했습니다!',
      copiedFallback: 'ℹ 위 점선 상자의 텍스트를 직접 복사해 공유하세요!',
      resTitleWinFmt: '일일 시련 · 등급 {grade}!',
      resTitleWinShuraFmt: '🔥 수라 시련 · 등급 {grade}!',
      resTitleLose: '일일 시련 · 석패…',
      resTitleLoseShura: '🔥 수라 시련 · 석패…',
      resBadgeWinFmt: '📅 일일 시련 #{date} | {tierTag} 등급 {grade} ({rewardTxt})',
      resBadgeLoseFmt: '📅 일일 시련 #{date} | {tierTag} · {modIcon} {modName}',
      resRewardExpFmt: '+{xp} EXP',
      resRewardDone: '오늘 한도 수령 완료',
      resTaglineWin: '스포일러 없는 Emoji 전보와 도전 링크로 친구와 턴 기록을 겨뤄 보세요!',
      resTaglineLose: '시련 적군의 맹공! 수동으로 【파책계·파성 화유·고수·격려】를 활용해 돌파하세요!',
      resDescWinFmt: '{title} ({modIcon} {modName}) 돌파! 연속 기록: {streak}일.{supplyNote}',
      resDescLoseFmt: '{title} ({modIcon} {modName})의 맹공! AUTO 대신 수동 지휘로 진형을 파훼하세요.',
      resSupplyNote: ' 🎁 첫 S등급 보급: 메인 배낭 군량 +1 · 파성 화유 +1!',
      resModeWinFmt: '🏆 {tierTag} 등급 {grade} | {grid}',
      resModeLose: '⚖ 공정 표준전 (Lv.5 편성 · 메인 세이브 무영향)',
      resStatRound: '총 턴',
      resStatSurv: '생존 장수',
      resStatHp: '잔여 병력',
      resBtnLobby: '📅 오늘의 시련 보기',
      resBtnCopy: '📋 시련 전보 복사',
      resBtnRetry: '↻ 시련 재도전',
      resBtnTitle: '타이틀로',
      shuraTag: '수라',
      stdTag: '표준',
      bossTitles: {
        daily_bakukoshin: '사감 철극 · 박호신 시련',
        daily_zhaozhuang: '마양 복진 · 조장 시련',
        daily_rinko: '산양 쌍인 · 윤호 시련',
        daily_kanmei: '함곡 거추 · 한명 시련',
        daily_gyoun: '업성 강창 · 요운 시련',
        daily_bananji: '주해 귀신 · 마남자 시련',
        daily_houken: '삼대천 무신 · 방난 시련',
        daily_riboku: '천하 기국 · 이목 시련'
      }
    }
  },
  mapPortalUi: {
    zh: {
      gateNextFmt: '🚩進軍Ch.{n}',
      gateGrand: '👑凱旋出關',
      gateCampExit: '🗺撤出輿圖',
      navChestsFmt: '🧭 尋箱({n})',
      navPortal: '🚩 往出關口',
      btnNextChFmt: '🚀 前進 Ch.{n}',
      btnAtlas: '🗺 天下輿圖',
      intelNextChFmt: '🚀 前進 {ch}',
      hintClearedChestsFmt: '★ 本章已破！尚餘 {n} 箱暗寶可尋，或走進終點旗門／點「🚀 前進 Ch.{next}」出關',
      hintClearedReadyFmt: '★ 本章全清！走進終點旗門或點「🚀 前進 Ch.{next}」進軍（按 M 開輿圖 / Esc 撤出）',
      hintGrandClearedFmt: '★ 天下制霸！走進終點旗門或按 M／Esc 開啟「天下輿圖」自由轉戰各章',
      resNextChFmt: '🚀 前進 {ch}',
      resNextChChestsFmt: '🚀 前進 {ch}（餘 {n} 箱）',
      advanceBadge: '🚩 隘口出關',
      grandBadge: '👑 全章凱旋',
      campExitBadge: '🏕 營地撤軍',
      escMenuBadge: '🗺 戰役選單',
      advanceTitleFmt: '🚩 進軍下一章・{ch}',
      grandTitle: '👑 凱旋榮歸・天下輿圖',
      campExitTitle: '🏕 暫離地圖・撤出營門',
      escMenuTitle: '🗺 地圖快捷選單（Esc）',
      advanceDescFmt: '本章隘口已破！大軍可即刻揮師前往【{ch}】（{lv}），隨時仍可由「天下輿圖」回訪本章。',
      grandDesc: '飛信隊已橫掃洛陽！可開啟「天下輿圖」重溫各章、挑戰千人將高難度制霸，或回營編隊。',
      campExitDesc: '已抵達營門撤出線，目前探索進度將自動保存。請選擇接下來要前往的去處：',
      escMenuDesc: '按 M 可直開天下輿圖、按 Esc 可隨時呼出或關閉此選單，行軍進度自動保存。',
      warnChestsFmt: '💎 提醒：本章尚餘 {n} 個未開暗寶／金箱，仍可先回頭尋寶再出關！',
      btnAdvanceFmt: '🚀 進軍 {ch}',
      btnOpenAtlas: '🗺 天下輿圖',
      btnHuntChestsFmt: '🧭 先回頭尋箱 ({n})',
      btnOpenSquad: '⚔ 軍營編隊',
      btnReturnTitle: '🏠 返回標題',
      btnStayMap: '留在地圖',
      bannerCampStay: '繼續留在本章地圖探索（隨時走出營門或按 M／Esc 即可撤出）',
      bannerAdvanceStay: '暫留本章地圖（隨時走入終點旗門或點下方「🚀 前進」鈕即可出關）'
    },
    ja: {
      gateNextFmt: '🚩進軍Ch.{n}',
      gateGrand: '👑凱旋出口',
      gateCampExit: '🗺輿図へ撤退',
      navChestsFmt: '🧭 宝箱({n})',
      navPortal: '🚩 出口へ',
      btnNextChFmt: '🚀 次へ Ch.{n}',
      btnAtlas: '🗺 天下輿図',
      intelNextChFmt: '🚀 進軍 {ch}',
      hintClearedChestsFmt: '★ 関所突破！残り宝箱 {n} 個。探索するか出口旗門／「🚀 次へ Ch.{next}」で進軍！',
      hintClearedReadyFmt: '★ 本章完全制覇！出口旗門または「🚀 次へ Ch.{next}」で次章へ（M 輿図 / Esc 撤退）',
      hintGrandClearedFmt: '★ 天下統一！出口旗門または M／Esc で「天下輿図」を開き自由に転戦できます',
      resNextChFmt: '🚀 次章へ：{ch}',
      resNextChChestsFmt: '🚀 次章へ：{ch}（残{n}箱）',
      advanceBadge: '🚩 関所突破・次章へ',
      grandBadge: '👑 全章凱旋',
      campExitBadge: '🏕 陣地撤退門',
      escMenuBadge: '🗺 マップメニュー',
      advanceTitleFmt: '🚩 次章へ進軍・{ch}',
      grandTitle: '👑 凱旋帰還・天下輿図',
      campExitTitle: '🏕 マップから撤退',
      escMenuTitle: '🗺 マップショートカット（Esc）',
      advanceDescFmt: '本章の関所を突破しました！このまま【{ch}】（{lv}）へ進軍できます（後から再訪可能）。',
      grandDesc: '洛陽決戦を制覇しました！「天下輿図」から他章への転戦や高難度制覇に挑めます。',
      campExitDesc: '陣地の撤退門に到着しました。進行状況は自動保存されます。移動先を選んでください：',
      escMenuDesc: 'Mキーで天下輿図、Escキーで撤退メニューをいつでも開閉できます。',
      warnChestsFmt: '💎 注意：本章には未開封の宝箱・暗宝が残り {n} 個あります！',
      btnAdvanceFmt: '🚀 {ch}へ進軍',
      btnOpenAtlas: '🗺 天下輿図',
      btnHuntChestsFmt: '🧭 宝箱を回収 ({n})',
      btnOpenSquad: '⚔ 軍営・編隊',
      btnReturnTitle: '🏠 タイトルへ',
      btnStayMap: 'マップに残る',
      bannerCampStay: '探索を続けます（陣地出口・M／Esc でいつでも撤退できます）',
      bannerAdvanceStay: '探索を続けます（出口旗門または下の進軍ボタンで次章へ進めます）'
    },
    en: {
      gateNextFmt: '🚩To Ch.{n}',
      gateGrand: '👑Atlas Gate',
      gateCampExit: '🗺Exit Map',
      navChestsFmt: '🧭 Chests({n})',
      navPortal: '🚩 To Exit',
      btnNextChFmt: '🚀 Next Ch.{n}',
      btnAtlas: '🗺 World Atlas',
      intelNextChFmt: '🚀 Advance: {ch}',
      hintClearedChestsFmt: '★ Cleared! {n} chests left — hunt relics or take the Exit Gate / "🚀 Next Ch.{next}"!',
      hintClearedReadyFmt: '★ 100% Cleared! Enter the Exit Gate or tap "🚀 Next Ch.{next}" (M: Atlas / Esc: Exit)',
      hintGrandClearedFmt: '★ Campaign Cleared! Take the Gate or press M / Esc to open the World Atlas.',
      resNextChFmt: '🚀 Advance: {ch}',
      resNextChChestsFmt: '🚀 Advance: {ch} ({n} chests left)',
      advanceBadge: '🚩 Pass Cleared',
      grandBadge: '👑 Grand Victory',
      campExitBadge: '🏕 Camp Exit Gate',
      escMenuBadge: '🗺 Map Menu',
      advanceTitleFmt: '🚩 Advance to {ch}',
      grandTitle: '👑 Return to World Atlas',
      campExitTitle: '🏕 Leave Chapter Map',
      escMenuTitle: '🗺 Quick Map Menu (Esc)',
      advanceDescFmt: 'Chapter cleared! March straight into {ch} ({lv}), or revisit anytime via World Atlas.',
      grandDesc: 'Luoyang conquered! Open World Atlas to replay chapters or tackle Grand General mastery.',
      campExitDesc: 'You reached the camp exit line. Progress is auto-saved — choose where to go:',
      escMenuDesc: 'Press M for World Atlas or Esc to toggle this quick exit menu anytime.',
      warnChestsFmt: '💎 Heads up: {n} unopened chests/relics remain in this chapter!',
      btnAdvanceFmt: '🚀 March to {ch}',
      btnOpenAtlas: '🗺 World Atlas',
      btnHuntChestsFmt: '🧭 Hunt Chests ({n})',
      btnOpenSquad: '⚔ Squad & Camp',
      btnReturnTitle: '🏠 Title Screen',
      btnStayMap: 'Stay on Map',
      bannerCampStay: 'Staying on map (walk to Camp Exit or press M / Esc anytime to leave)',
      bannerAdvanceStay: 'Staying on map (enter the Exit Gate or tap Next Chapter anytime)'
    },
    ko: {
      gateNextFmt: '🚩진군Ch.{n}',
      gateGrand: '👑개선 출구',
      gateCampExit: '🗺여도 철수',
      navChestsFmt: '🧭 상자({n})',
      navPortal: '🚩 출구 이동',
      btnNextChFmt: '🚀 다음 Ch.{n}',
      btnAtlas: '🗺 천하여도',
      intelNextChFmt: '🚀 진군 {ch}',
      hintClearedChestsFmt: '★ 제패 완료! 남은 상자 {n}개 — 탐색하거나 출구 관문/「🚀 다음 Ch.{next}」으로 진군!',
      hintClearedReadyFmt: '★ 완전 제패! 출구 관문 또는 「🚀 다음 Ch.{next}」으로 진군 (M 여도 / Esc 철수)',
      hintGrandClearedFmt: '★ 천하 제패! 출구 관문 또는 M/Esc로 천하여도를 열어 자유롭게 전전하세요',
      resNextChFmt: '🚀 다음 장: {ch}',
      resNextChChestsFmt: '🚀 다음 장: {ch} (남은 {n}상자)',
      advanceBadge: '🚩 관문 돌파',
      grandBadge: '👑 전장 개선',
      campExitBadge: '🏕 영지 철수문',
      escMenuBadge: '🗺 지도 메뉴',
      advanceTitleFmt: '🚩 다음 장 진군 · {ch}',
      grandTitle: '👑 개선 귀환 · 천하여도',
      campExitTitle: '🏕 지도에서 철수',
      escMenuTitle: '🗺 지도 빠른 메뉴 (Esc)',
      advanceDescFmt: '현재 장을 돌파했습니다! [{ch}] ({lv})로 즉시 진군할 수 있습니다 (언제든 재방문 가능).',
      grandDesc: '낙양 결전을 제패했습니다! 천하여도에서 다른 장이나 천인장 난이도에 도전하세요.',
      campExitDesc: '영지 철수선에 도착했습니다. 진행 상황은 자동 저장됩니다. 이동할 곳을 선택하세요:',
      escMenuDesc: 'M 키로 천하여도, Esc 키로 빠른 철수 메뉴를 언제든 열 수 있습니다.',
      warnChestsFmt: '💎 알림: 이 장에 아직 열지 않은 보물상자/비보가 {n}개 남아 있습니다!',
      btnAdvanceFmt: '🚀 {ch} 진군',
      btnOpenAtlas: '🗺 천하여도',
      btnHuntChestsFmt: '🧭 상자 먼저 찾기 ({n})',
      btnOpenSquad: '⚔ 군영 편대',
      btnReturnTitle: '🏠 타이틀로',
      btnStayMap: '지도에 남기',
      bannerCampStay: '지도를 계속 탐색합니다 (영지 출구 또는 M/Esc로 언제든 철수 가능)',
      bannerAdvanceStay: '지도를 계속 탐색합니다 (출구 관문 또는 하단 다음 장 버튼으로 즉시 진군)'
    }
  }
};

function getMapPortalUiText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  return (V34_I18N.mapPortalUi && V34_I18N.mapPortalUi[l]) || V34_I18N.mapPortalUi.zh;
}

function getDailyUiText(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  return (V34_I18N.dailyUi && V34_I18N.dailyUi[l]) || V34_I18N.dailyUi.zh;
}

function getLocDailyModifier(mod, lang) {
  if (!mod) return { icon: '⚔', name: '', desc: '' };
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  return {
    icon: mod.icon || '⚔',
    name: (mod.names && mod.names[l]) || mod.name || '',
    desc: (mod.descs && mod.descs[l]) || mod.desc || ''
  };
}

function getLocDailyBossTitle(bossDef, lang) {
  if (!bossDef) return '';
  const ui = getDailyUiText(lang);
  return (ui.bossTitles && ui.bossTitles[bossDef.id]) || bossDef.title || '';
}

function getV34Text(lang) {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  return V34_I18N.settings[l] || V34_I18N.settings.zh;
}

function getLocSticker(sticker, lang) {
  if (!sticker) return { name: '', desc: '' };
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  if (l === 'zh') return { name: sticker.name, desc: sticker.desc };
  const ov = V34_I18N.stickers[l] && V34_I18N.stickers[l][sticker.id];
  return ov ? { name: ov.name, desc: ov.desc } : { name: sticker.name, desc: sticker.desc };
}

const _v34EntityCache = {};
function getV34EntityPairs(lang) {
  if (_v34EntityCache[lang]) return _v34EntityCache[lang];
  const map = new Map();
  const add = (zh, loc) => {
    if (zh && loc && zh !== loc && /[\u4e00-\u9fff]/.test(zh)) map.set(zh, loc);
  };
  // Allies, enemies & bosses
  const staticNames = {
    ja: {
      '飛信隊': '飛信隊', '河了貂': '河了貂', '縛虎申': '縛虎申', '王騎': '王騎',
      '羌瘣': '羌瘣', '尾平': '尾平', '楚水': '楚水', '岳雷': '岳雷', '那貴': '那貴',
      '趙莊': '趙荘', '輪虎': '輪虎', '臨武君': '臨武君', '汗明': '汗明', '堯雲': '尭雲',
      '馬南慈': '馬南慈', '龐煖': '龐煖', '李牧': '李牧', '吳鳳明': '呉鳳明', '慶舍': '慶舎',
      '紀慧': '紀慧', '司馬尚': '司馬尚', '馬呈': '馬呈', '馮忌': '馮忌', '萬極': '万極',
      '魏重步兵甲': '魏重歩兵甲', '魏重步兵乙': '魏重歩兵乙', '魏弓手甲': '魏弓手甲', '魏弓手乙': '魏弓手乙',
      '趙重步兵甲': '趙重歩兵甲', '趙重步兵乙': '趙重歩兵乙', '趙弓手甲': '趙弓手甲', '趙弓手乙': '趙弓手乙',
      '魏精銳步兵': '魏精鋭歩兵', '魏連弩弓手': '魏連弩弓手', '魏軍突騎長': '魏軍突騎長',
      '精銳縛虎申': '精鋭縛虎申', '猛將輪虎': '猛将輪虎', '大將汗明': '大将汗明', '武神龐煖': '武神龐煖', '大將軍李牧': '大将軍李牧',
      '魏軍': '魏軍', '趙軍': '趙軍', '合縱軍': '合従軍', '合縱聯軍': '合従連合軍', '天下聯軍': '天下連合軍',
      '趙軍・馬陽': '趙軍・馬陽', '魏軍・山陽': '魏軍・山陽', '趙軍・鄴城': '趙軍・鄴城', '趙軍・朱海': '趙軍・朱海', '趙軍・東進': '趙軍・東進',
      '敵軍': '敵軍', '秦軍': '秦軍', '神祕旅將': '謎の旅将', '好友軍團': 'フレンド軍団', '連戰名將軍': '連戦名将軍', '試煉敵軍': '試練敵軍',
      '沖方陣': '沖方陣', '魚鱗陣': '魚鱗陣', '八卦陣': '八卦陣', '白馬陣': '白馬陣', '鶴翼陣': '鶴翼陣', '鋒矢陣': '鋒矢陣', '方圓陣': '方円陣', '散開陣': '散開陣',
      '火計': '火計', '火攻': '火計', '水計': '水計', '水淹七軍': '水計', '解策計': '解策計', '鼓舞': '鼓舞', '回春計': '回春計', '疑心計': '疑心計', '激勵': '激励',
      '行軍乾糧': '兵糧', '軍糧': '兵糧', '智復丹': '智復丹', '招魂丹': '招魂丹', '破城火油': '破城火油',
      '童子兵': '見習い', '伍長': '伍長', '千人將': '千人将',
      '蛇甘平原': '蛇甘平原', '馬陽山谷': '馬陽峡谷', '函谷關': '函谷関', '朱海平原': '朱海平原', '洛陽': '洛陽',
      '東北隘口': '東北関所', '隘口': '関所', '城關': '城関', '山關': '山関', '峽谷': '峡谷', '原野': '原野', '密林': '密林',
      '山林': '山林', '丘陵深草': '丘陵の深草', '蛇甘草叢': '蛇甘の草むら', '草叢': '草むら',
      '關隘': '関所', '城垛': '城壁', '荒谷': '荒谷',
      '洛陽御林衛甲': '洛陽近衛甲', '洛陽御林衛': '洛陽近衛', '八卦強弓隊甲': '八卦強弓甲', '八卦強弓隊乙': '八卦強弓乙', '司馬尚親衛': '司馬尚親衛',
      '趙重盾步兵甲': '趙重盾歩兵甲', '趙山林弓手甲': '趙山林弓手甲', '趙山林弓手乙': '趙山林弓手乙',
      '廉頗親衛步甲': '廉頗親衛歩甲', '姜燕神弓手甲': '姜燕神弓甲', '姜燕神弓手乙': '姜燕神弓乙', '輪動精銳隊': '輪動精鋭隊',
      '楚軍重步兵甲': '楚軍重歩兵甲', '合縱連弩手甲': '合従連弩甲', '合縱連弩手乙': '合従連弩乙', '臨武君先鋒': '臨武君先鋒',
      '雷雲重步隊甲': '雷雲重歩隊甲', '趙軍強弓隊甲': '趙軍強弓甲', '趙軍強弓隊乙': '趙軍強弓乙', '馬呈重騎長': '馬呈重騎長',
      '雁門鐵壁步甲': '雁門鉄壁歩甲', '趙北境弓隊甲': '趙北境弓甲', '趙北境弓隊乙': '趙北境弓乙', '岳嬰突騎將': '岳嬰突騎将',
      '趙本陣重衛甲': '趙本陣重衛甲', '趙精銳箭隊甲': '趙精鋭箭隊甲', '趙精銳箭隊乙': '趙精鋭箭隊乙', '紀慧離眼將': '紀慧離眼将',
      '丘陵': '丘陵', '山道': '山道', '城壁': '城壁', '平原': '平原', '荒草': '草むら', '高地': '高地',
      '魏攻城井闌': '魏攻城井闌', '井闌盾衛甲': '井闌盾衛甲', '井闌盾衛乙': '井闌盾衛乙', '塔樓火箭手': '塔楼火箭手',
      '趙輜重隊長': '趙輜重隊長', '護糧盾衛甲': '護糧盾衛甲', '護糧長槍衛': '護糧長槍衛', '密林哨弓': '密林哨弓',
      '趙右翼破陣將': '趙右翼破陣将', '峩龍精銳步甲': '峩龍精鋭歩甲', '峩龍精銳步乙': '峩龍精鋭歩乙', '朱海追擊弓騎': '朱海追撃弓騎',
      '城牆火線': '城壁火線', '密林夜道': '密林夜道', '朱海血原': '朱海血原',
      '焚毀攻城井闌': '攻城井闌焼却', '夜襲斷糧': '夜襲断糧', '斷糧覺醒戰': '断糧覚醒戦',
      '武神夜襲戰': '武神夜襲戦', '李牧八卦陣': '李牧八卦陣',
      '龐煖夜襲分身': '龐煖夜襲分身', '夜襲求道親衛甲': '求道親衛甲', '夜襲求道親衛乙': '求道親衛乙', '暗夜狙影弓': '暗夜狙影弓',
      '八卦乾門盾衛': '八卦乾門盾衛', '八卦坤門槍衛': '八卦坤門槍衛', '震門雷弩手': '震門雷弩手', '八卦陣眼策師': '八卦陣眼軍師',
      '夜營峽谷': '夜営峡谷', '五丈原雷陣': '五丈原雷陣',
      '破陣猛攻印': '破陣猛攻印', '智謀奇策印': '智謀奇策印', '鐵壁堅守印': '鉄壁堅守印',
      '函谷焚塔餘威': '函谷焚塔余威', '破武餘威': '破武余威', '破陣先機': '破陣先機',
      '本能火種': '本能の火種', '斬將破綻': '斬将破綻',
      '奇策焚陣': '奇策焚陣', '鐵壁逆撲': '鉄壁逆襲', '易燃井闌': '炎上井闌', '斷糧背水': '断糧背水',
      '六將無雙': '六将無双', '六將終局討伐': '六将終局討伐',
      '戰機點火令': '戦機点火令', '巫舞凝神訣': '巫舞凝神訣', '連環變陣策': '連環変陣策', '怪鳥大軍令': '怪鳥大軍令',
      '試煉壹・趙三大天聯軍': '試練壱・趙三大天連合', '試煉貳・合縱六國重陣': '試練弐・合従六国重陣', '試煉參・天下無雙雙主將': '試練参・天下無双双主将',
      '武神・龐煖（極）': '武神・龐煖（極）', '武神・龐煖': '武神・龐煖', '鬼神・馬南慈': '鬼神・馬南慈',
      '趙三大天親衛': '趙三大天親衛', '趙精銳連弩甲': '趙精鋭連弩甲', '趙精銳連弩乙': '趙精鋭連弩乙',
      '楚國巨將・汗明': '楚国巨将・汗明', '廉頗四天王・輪虎': '廉頗四天王・輪虎', '楚霸王重步': '楚覇王重歩',
      '魏軍師・吳鳳明': '魏軍師・呉鳳明', '合縱重弩手': '合従重弩手',
      '天下總帥・李牧': '天下総帥・李牧', '青歌親衛甲': '青歌親衛甲', '青歌親衛乙': '青歌親衛乙', '八卦秘陣強弓': '八卦秘陣強弓'
    },
    en: {
      '飛信隊': 'Hi Shin Unit', '河了貂': 'Karyo Ten', '縛虎申': 'Bakukoshin', '王騎': 'Ouki',
      '羌瘣': 'Kyoukai', '尾平': 'Bihei', '楚水': 'Sosui', '岳雷': 'Gakurai', '那貴': 'Naki',
      '趙莊': 'Chousou', '輪虎': 'Rinko', '臨武君': 'Rinbukun', '汗明': 'Kanmei', '堯雲': 'Gyouun',
      '馬南慈': 'Bananji', '龐煖': 'Houken', '李牧': 'Riboku', '吳鳳明': 'Gohoumei', '慶舍': 'Keisha',
      '紀慧': 'Kisui', '司馬尚': 'Shibashou', '馬呈': 'Batei', '馮忌': 'Fuuki', '萬極': 'Mangoku',
      '精銳縛虎申': 'Elite Bakukoshin', '猛將輪虎': 'General Rinko', '大將汗明': 'Great Gen Kanmei',
      '武神龐煖': 'Bushin Houken', '大將軍李牧': 'Great Gen Riboku',
      '魏重步兵甲': 'Wei Heavy Inf A', '魏重步兵乙': 'Wei Heavy Inf B', '魏弓手甲': 'Wei Archer A', '魏弓手乙': 'Wei Archer B',
      '魏精銳步兵甲': 'Wei Elite Inf A', '魏精銳步兵': 'Wei Elite Inf', '魏連弩弓手甲': 'Wei Crossbow A', '魏連弩弓手乙': 'Wei Crossbow B', '魏連弩弓手': 'Wei Crossbow', '魏軍突騎長': 'Wei Raider Cpt',
      '趙重步兵甲': 'Zhao Heavy Inf A', '趙重步兵乙': 'Zhao Heavy Inf B', '趙弓手甲': 'Zhao Archer A', '趙弓手乙': 'Zhao Archer B',
      '洛陽御林衛甲': 'Luoyang Guard A', '洛陽御林衛': 'Luoyang Guard', '八卦強弓隊甲': 'Bagua Archer A', '八卦強弓隊乙': 'Bagua Archer B', '司馬尚親衛': 'Shibashou Guard',
      '趙重盾步兵甲': 'Zhao Shield Inf A', '趙山林弓手甲': 'Zhao Woods Bow A', '趙山林弓手乙': 'Zhao Woods Bow B',
      '廉頗親衛步甲': 'Renpa Guard A', '姜燕神弓手甲': 'Kyouen Archer A', '姜燕神弓手乙': 'Kyouen Archer B', '輪動精銳隊': 'Rinko Elite',
      '楚軍重步兵甲': 'Chu Heavy Inf A', '合縱連弩手甲': 'Coalition Bow A', '合縱連弩手乙': 'Coalition Bow B', '臨武君先鋒': 'Rinbukun Van',
      '雷雲重步隊甲': 'Raiun Heavy Inf A', '趙軍強弓隊甲': 'Zhao Longbow A', '趙軍強弓隊乙': 'Zhao Longbow B', '馬呈重騎長': 'Batei Heavy Cav',
      '雁門鐵壁步甲': 'Ganmon Shield A', '趙北境弓隊甲': 'North Bow A', '趙北境弓隊乙': 'North Bow B', '岳嬰突騎將': 'Gakuei Raider',
      '趙本陣重衛甲': 'Zhao HQ Guard A', '趙精銳箭隊甲': 'Zhao Elite Bow A', '趙精銳箭隊乙': 'Zhao Elite Bow B', '紀慧離眼將': 'Lord Kisui',
      '趙前鋒': 'Zhao Vanguard', '先鋒馮忌': 'Vanguard Fuuki', '馮忌先鋒': 'Vanguard Fuuki',
      '魏軍斥候伏兵': 'Wei Scout Ambush', '魏重盾巡邏隊': 'Wei Shield Patrol', '蛇甘平原游擊隊': 'Dakan Skirmishers',
      '魏軍': 'Wei Army', '趙軍': 'Zhao Army', '合縱軍': 'Coalition Army', '合縱聯軍': 'Coalition Army', '天下聯軍': 'Imperial Alliance',
      '趙軍・馬陽': 'Zhao · Bayou', '魏軍・山陽': 'Wei · Sanyou', '趙軍・鄴城': 'Zhao · Gyou', '趙軍・朱海': 'Zhao · Shukai', '趙軍・東進': 'Zhao · East',
      '敵軍': 'Enemy Army', '秦軍': 'Qin Army', '神祕旅將': 'Mystery Wanderer', '好友軍團': 'Friend Squad', '連戰名將軍': 'Boss Rush Host', '試煉敵軍': 'Trial Garrison',
      '沖方陣': 'Wedge Form.', '魚鱗陣': 'Fish-Scale Form.', '八卦陣': 'Eight-Trigram Form.',
      '白馬陣': 'White Horse', '鶴翼陣': 'Crane Wing', '鋒矢陣': 'Arrowhead', '方圓陣': 'Square Guard', '散開陣': 'Scatter',
      '火攻': 'Fire Tactic', '火計': 'Fire Tactic', '水計': 'Water Flood', '水淹七軍': 'Water Flood', '解策計': 'Dispel Tactic', '回春計': 'Recovery', '疑心計': 'Confusion', '激勵': 'Inspire', '軍師鼓舞': 'Tactician Rally',
      '行軍乾糧': 'March Rations', '軍糧': 'Rations', '智復丹': 'SP Tonic', '招魂丹': 'Revive Pill', '破城火油': 'Siege Oil',
      '童子兵': 'Story', '伍長': 'Standard', '千人將': 'Grand Gen',
      '蛇甘平原': 'Dakan Plains', '馬陽山谷': 'Bayou Valley', '函谷關': 'Kankoku Pass', '朱海平原': 'Shukai Plains', '洛陽': 'Luoyang',
      '東北隘口': 'NE Pass', '隘口': 'Pass', '城關': 'Fort Gate', '山關': 'Mtn Gate', '峽谷': 'Canyon', '原野': 'Plains', '密林': 'Forest',
      '山林': 'Woods', '丘陵深草': 'Hill Brush', '蛇甘草叢': 'Dakan Brush', '關隘': 'Gate Pass', '城垛': 'Rampart', '荒谷': 'Ravine',
      '丘陵': 'Hills', '山道': 'Pass', '草叢': 'Grass', '晴空': 'Clear', '暴雨': 'Storm', '濃霧': 'Fog', '強風': 'Gale',
      '鐵壁護盾': 'Iron Shield', '激昂護盾': 'Enraged Shield', '血戰狂怒': 'Blood Fury', '不屈飛信': 'Unbroken Hi Shin',
      '雙連戰': '2-Wave Boss', '首戰勝利': 'Victory', '平手': 'Draw', '敵將勝': 'Enemy Win', '我方勝': 'Ally Win',
      '魏攻城井闌': 'Wei Siege Tower', '井闌盾衛甲': 'Tower Shield A', '井闌盾衛乙': 'Tower Halberd B', '塔樓火箭手': 'Tower Firebow',
      '趙輜重隊長': 'Zhao Supply Capt.', '護糧盾衛甲': 'Convoy Shield A', '護糧長槍衛': 'Convoy Spear B', '密林哨弓': 'Woods Scout Bow',
      '趙右翼破陣將': 'Zhao Wing Breaker', '峩龍精銳步甲': 'Chogaryu Guard A', '峩龍精銳步乙': 'Chogaryu Halberd B', '朱海追擊弓騎': 'Shukai Horse Bow',
      '龐煖夜襲分身': 'Houken Raider', '夜襲求道親衛甲': 'Bushin Guard A', '夜襲求道親衛乙': 'Bushin Blade B', '暗夜狙影弓': 'Night Shadow Bow',
      '八卦乾門盾衛': 'Bagua Shield A', '八卦坤門槍衛': 'Bagua Spear B', '震門雷弩手': 'Thunder Crossbow', '八卦陣眼策師': 'Bagua Core Tactician',
      '城牆火線': 'Wall Fireline', '密林夜道': 'Night Woods', '朱海血原': 'Shukai Bloodfield',
      '夜營峽谷': 'Night Camp Gorge', '五丈原雷陣': 'Wuzhang Thunder Field',
      '焚毀攻城井闌': 'Burn Siege Tower', '夜襲斷糧': 'Night Supply Raid', '斷糧覺醒戰': 'Starvation Awakening',
      '武神夜襲戰': 'Bushin Night Raid', '李牧八卦陣': 'Riboku Bagua Array',
      '易燃×1.8': 'BURN ×1.8', '斬首目標': 'TARGET', '斷糧覺醒': 'AWAKEN', '霸體3層': 'SHIELD 3', '策計×1.65': 'TACTIC ×1.65',
      '破陣猛攻印': 'Breaker War Seal', '智謀奇策印': 'Tactician War Seal', '鐵壁堅守印': 'Ironwall War Seal',
      '函谷焚塔餘威': 'Hangu Scorch Afterglow', '破武餘威': 'Bushin Breaker Ward', '破陣先機': 'Bagua Break Edge',
      '本能火種': 'Instinct Spark', '斬將破綻': 'Strike Opening',
      '奇策焚陣': 'Tactic Blaze', '鐵壁逆撲': 'Ironwall Counter', '易燃井闌': 'Flammable Tower', '斷糧背水': 'Starvation Stand',
      '六將無雙': 'Six Generals Lord', '六將終局討伐': 'Six Generals Endgame',
      '戰機點火令': 'Spark Signal', '巫舞凝神訣': 'Shiyuu Focus', '連環變陣策': 'Fluid Logistics', '怪鳥大軍令': 'Great General Roar',
      '試煉壹・趙三大天聯軍': 'Trial I · Zhao Three Great Heavens', '試煉貳・合縱六國重陣': 'Trial II · Coalition Fortress', '試煉參・天下無雙雙主將': 'Trial III · Dual Commanders',
      '武神・龐煖（極）': 'Bushin Houken (EX)', '武神・龐煖': 'Bushin Houken', '鬼神・馬南慈': 'Demon Bananji',
      '趙三大天親衛': 'Great Heavens Guard', '趙精銳連弩甲': 'Zhao Elite Bow A', '趙精銳連弩乙': 'Zhao Elite Bow B',
      '楚國巨將・汗明': 'Giant Kanmei', '廉頗四天王・輪虎': 'General Rinko', '楚霸王重步': 'Chu Overlord Guard',
      '魏軍師・吳鳳明': 'Strategist Gohoumei', '合縱重弩手': 'Coalition Heavy Bow',
      '天下總帥・李牧': 'Supreme Riboku', '青歌親衛甲': 'Seika Guard A', '青歌親衛乙': 'Seika Guard B', '八卦秘陣強弓': 'Bagua Royal Bow',
      '信': 'Shin', '淵': 'En', '崇': 'Suugen'
    },
    ko: {
      '飛信隊': '비신대', '河了貂': '하료초', '縛虎申': '박호신', '王騎': '왕기',
      '羌瘣': '강외', '尾平': '미평', '楚水': '초수', '岳雷': '악뢰', '那貴': '나귀',
      '趙莊': '조장', '輪虎': '윤호', '臨武君': '임무군', '汗明': '한명', '堯雲': '요운',
      '馬南慈': '마남자', '龐煖': '방난', '李牧': '이목', '吳鳳明': '오봉명', '慶舍': '경사',
      '紀慧': '기혜', '司馬尚': '사마상', '馬呈': '마정', '馮忌': '풍기', '萬極': '만극',
      '精銳縛虎申': '정예 박호신', '猛將輪虎': '맹장 윤호', '大將汗明': '대장 한명',
      '武神龐煖': '무신 방난', '大將軍李牧': '대장군 이목',
      '魏重步兵甲': '위 중보병 갑', '魏重步兵乙': '위 중보병 을', '魏弓手甲': '위 궁수 갑', '魏弓手乙': '위 궁수 을',
      '魏精銳步兵甲': '위 정예 보병 갑', '魏精銳步兵': '위 정예 보병', '魏連弩弓手甲': '위 연노 궁수 갑', '魏連弩弓手乙': '위 연노 궁수 을', '魏連弩弓手': '위 연노 궁수', '魏軍突騎長': '위군 돌기장',
      '趙重步兵甲': '조 중보병 갑', '趙重步兵乙': '조 중보병 을', '趙弓手甲': '조 궁수 갑', '趙弓手乙': '조 궁수 을',
      '洛陽御林衛甲': '낙양 어림위 갑', '洛陽御林衛': '낙양 어림위', '八卦強弓隊甲': '팔괘 강궁대 갑', '八卦強弓隊乙': '팔괘 강궁대 을', '司馬尚親衛': '사마상 친위대',
      '趙重盾步兵甲': '조 중방패 보병 갑', '趙山林弓手甲': '조 산림 궁수 갑', '趙山林弓手乙': '조 산림 궁수 을',
      '廉頗親衛步甲': '염파 친위보병 갑', '姜燕神弓手甲': '강연 신궁수 갑', '姜燕神弓手乙': '강연 신궁수 을', '輪動精銳隊': '윤호 정예대',
      '楚軍重步兵甲': '초군 중보병 갑', '合縱連弩手甲': '합종 연노수 갑', '合縱連弩手乙': '합종 연노수 을', '臨武君先鋒': '임무군 선봉',
      '雷雲重步隊甲': '뇌운 중보대 갑', '趙軍強弓隊甲': '조군 강궁대 갑', '趙軍強弓隊乙': '조군 강궁대 을', '馬呈重騎長': '마정 중기장',
      '雁門鐵壁步甲': '안문 철벽보병 갑', '趙北境弓隊甲': '조 북경 궁대 갑', '趙北境弓隊乙': '조 북경 궁대 을', '岳嬰突騎將': '악영 돌기장',
      '趙本陣重衛甲': '조 본진 중위 갑', '趙精銳箭隊甲': '조 정예 궁대 갑', '趙精銳箭隊乙': '조 정예 궁대 을', '紀慧離眼將': '기혜 이안장',
      '趙前鋒': '조 선봉', '先鋒馮忌': '선봉 풍기', '馮忌先鋒': '선봉 풍기',
      '魏軍斥候伏兵': '위군 척후 복병', '魏重盾巡邏隊': '위 중방패 순찰대', '蛇甘平原游擊隊': '사감평원 유격대',
      '魏軍': '위군', '趙軍': '조군', '合縱軍': '합종군', '合縱聯軍': '합종 연합군', '天下聯軍': '천하 연합군',
      '趙軍・馬陽': '조군·마양', '魏軍・山陽': '위군·산양', '趙軍・鄴城': '조군·업성', '趙軍・朱海': '조군·주해', '趙軍・東進': '조군·동진',
      '敵軍': '적군', '秦軍': '진군', '神祕旅將': '신비한 나그네 장수', '好友軍團': '친구 군단', '連戰名將軍': '연전 명장군', '試煉敵軍': '시련 적군',
      '沖方陣': '충방진', '魚鱗陣': '어린진', '八卦陣': '팔괘진', '白馬陣': '백마진', '鶴翼陣': '학익진', '鋒矢陣': '봉시진', '方圓陣': '방원진', '散開陣': '산개진',
      '火攻': '화공', '火計': '화계', '水計': '수계', '水淹七軍': '수계', '解策計': '파책계', '回春計': '회춘계', '疑心計': '의심계', '激勵': '격려', '軍師鼓舞': '군사 고무',
      '行軍乾糧': '행군 건량', '軍糧': '군량', '智復丹': '지복단', '招魂丹': '초혼단', '破城火油': '파성 화유',
      '童子兵': '견습', '伍長': '오장', '千人將': '천인장',
      '蛇甘平原': '사감평원', '馬陽山谷': '마양 계곡', '函谷關': '함곡관', '朱海平原': '주해평원', '洛陽': '낙양',
      '東北隘口': '동북 관문', '隘口': '관문', '城關': '성관', '山關': '산관', '峽谷': '협곡', '原野': '평원', '密林': '밀림',
      '山林': '산림', '丘陵深草': '구릉 수풀', '蛇甘草叢': '사감 수풀', '草叢': '수풀', '荒草': '수풀', '關隘': '관문', '城垛': '성벽', '荒谷': '황곡',
      '丘陵': '구릉', '山道': '산길', '城壁': '성벽', '平原': '평원', '高地': '고지', '晴空': '맑음', '暴雨': '폭우', '濃霧': '짙은 안개', '強風': '강풍',
      '鐵壁護盾': '철벽 보호막', '激昂護盾': '격앙 보호막', '血戰狂怒': '혈전 광분', '不屈飛信': '불굴 비신',
      '雙連戰': '2연전 보스', '首戰勝利': '첫 승리', '平手': '무승부', '敵將勝': '적장 승', '我方勝': '아군 승',
      '魏攻城井闌': '위 공성 정란', '井闌盾衛甲': '정란 방패위 갑', '井闌盾衛乙': '정란 극위 을', '塔樓火箭手': '망루 화전수',
      '趙輜重隊長': '조 치중대장', '護糧盾衛甲': '호량 방패위 갑', '護糧長槍衛': '호량 장창위', '密林哨弓': '밀림 초병궁',
      '趙右翼破陣將': '조 우익 파진장', '峩龍精銳步甲': '아룡 정예보병 갑', '峩龍精銳步乙': '아룡 정예극 을', '朱海追擊弓騎': '주해 추격궁기',
      '龐煖夜襲分身': '방난 야습 분신', '夜襲求道親衛甲': '야습 친위 갑', '夜襲求道親衛乙': '야습 친위 을', '暗夜狙影弓': '암야 저격궁',
      '八卦乾門盾衛': '팔괘 건문 방패위', '八卦坤門槍衛': '팔괘 곤문 창위', '震門雷弩手': '진문 뇌노수', '八卦陣眼策師': '팔괘 진안 책사',
      '城牆火線': '성벽 화선', '密林夜道': '밀림 야도', '朱海血原': '주해 혈원',
      '夜營峽谷': '야영 협곡', '五丈原雷陣': '오장원 뇌진',
      '焚毀攻城井闌': '정란 소각', '夜襲斷糧': '야습 단량', '斷糧覺醒戰': '단량 각성전',
      '武神夜襲戰': '무신 야습전', '李牧八卦陣': '이목 팔괘진',
      '易燃×1.8': '화염×1.8', '斬首目標': '참수목표', '斷糧覺醒': '단량각성', '霸體3層': '패체3층', '策計×1.65': '책략×1.65',
      '破陣猛攻印': '파진 맹공 전인', '智謀奇策印': '지모 기책 전인', '鐵壁堅守印': '철벽 견수 전인',
      '函谷焚塔餘威': '함곡 분탑 여위', '破武餘威': '파무 여위', '破陣先機': '파진 선기',
      '本能火種': '본능 불씨', '斬將破綻': '참장 파탄',
      '奇策焚陣': '기책 분진', '鐵壁逆撲': '철벽 역습', '易燃井闌': '가연 정란', '斷糧背水': '단량 배수',
      '六將無雙': '육장 무쌍', '六將終局討伐': '육장 종국 토벌',
      '戰機點火令': '전기 점화령', '巫舞凝神訣': '무무 응신결', '連環變陣策': '연환 변진책', '怪鳥大軍令': '괴조 대군령',
      '試煉壹・趙三大天聯軍': '시련 1 · 조 삼대천 연합', '試煉貳・合縱六國重陣': '시련 2 · 합종 육국 중진', '試煉參・天下無雙雙主將': '시련 3 · 천하무쌍 쌍주장',
      '武神・龐煖（極）': '무신 방난(극)', '武神・龐煖': '무신 방난', '鬼神・馬南慈': '귀신 마남자',
      '趙三大天親衛': '조 삼대천 친위', '趙精銳連弩甲': '조 정예 연노 갑', '趙精銳連弩乙': '조 정예 연노 을',
      '楚國巨將・汗明': '초 거장 한명', '廉頗四天王・輪虎': '염파 사천왕 윤호', '楚霸王重步': '초 패왕 중보',
      '魏軍師・吳鳳明': '위 군사 오봉명', '合縱重弩手': '합종 중노수',
      '天下總帥・李牧': '천하 총수 이목', '青歌親衛甲': '청가 친위 갑', '青歌親衛乙': '청가 친위 을', '八卦秘陣強弓': '팔괘 비진 강궁',
      '信': '신', '淵': '연', '崇': '숭'
    }
  };
  const bucket = staticNames[lang] || {};
  Object.keys(bucket).forEach((k) => add(k, bucket[k]));
  // Merge v43 Daily Trial boss titles & double-edged modifiers automatically
  try {
    const zhDailyTitles = V34_I18N.dailyUi && V34_I18N.dailyUi.zh && V34_I18N.dailyUi.zh.bossTitles;
    const locDailyTitles = V34_I18N.dailyUi && V34_I18N.dailyUi[lang] && V34_I18N.dailyUi[lang].bossTitles;
    if (zhDailyTitles && locDailyTitles) {
      Object.keys(zhDailyTitles).forEach((id) => add(zhDailyTitles[id], locDailyTitles[id]));
    }
    (V2_CONFIG.dailyModifiers || []).forEach((m) => {
      if (m && m.names && m.names[lang]) add(m.name, m.names[lang]);
    });
  } catch (_) {}
  // Merge dynamic data from V2_CONFIG.pI18n & CAMPAIGN_CHAPTERS
  try {
    const pCodex = V2_CONFIG.pI18n && V2_CONFIG.pI18n.codex && V2_CONFIG.pI18n.codex[lang];
    if (pCodex && typeof GAME_CONFIG !== 'undefined') {
      [...(GAME_CONFIG.allies || []), ...(GAME_CONFIG.enemies || []), ...(V2_CONFIG.chapterRecruits || [])].forEach((u) => {
        if (u && pCodex[u.id] && pCodex[u.id].name) add(u.name, pCodex[u.id].name);
      });
    }
    const pChs = V2_CONFIG.pI18n && V2_CONFIG.pI18n.chapters && V2_CONFIG.pI18n.chapters[lang];
    if (pChs && typeof CAMPAIGN_CHAPTERS !== 'undefined') {
      CAMPAIGN_CHAPTERS.forEach((ch) => {
        const lch = pChs[ch.id];
        if (!lch) return;
        add(ch.title, lch.title);
        add(ch.shortTitle, lch.shortTitle);
        add(ch.faction, lch.faction);
        if (lch.nodeLabels) {
          (ch.nodes || []).forEach((nd) => {
            if (lch.nodeLabels[nd.id]) add(nd.label, lch.nodeLabels[nd.id]);
          });
        }
      });
    }
    const pRelics = V2_CONFIG.pI18n && V2_CONFIG.pI18n.relics && V2_CONFIG.pI18n.relics[lang];
    if (pRelics && typeof CAMPAIGN_CHAPTERS !== 'undefined') {
      CAMPAIGN_CHAPTERS.forEach((ch) => {
        (ch.hiddenItems || []).forEach((it) => {
          if (pRelics[it.id] && pRelics[it.id].n) add(it.name, pRelics[it.id].n);
        });
      });
    }
    const stMap = V34_I18N.stickers[lang];
    if (stMap && V2_CONFIG.stickers) {
      V2_CONFIG.stickers.forEach((s) => {
        if (stMap[s.id]) add(s.name, stMap[s.id].name);
      });
    }
  } catch (_) {}
  // Sort longest Chinese key first so multi-char names beat 1-char names like 信/淵/崇
  const pairs = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
  _v34EntityCache[lang] = pairs;
  return pairs;
}

function replaceV34Entities(str, lang) {
  let out = String(str || '');
  const pairs = getV34EntityPairs(lang);
  for (let i = 0; i < pairs.length; i += 1) {
    const [k, v] = pairs[i];
    if (out.includes(k)) out = out.split(k).join(v);
  }
  return out;
}

// v42: 4-language Boss visual signature chips (unitClass & cornerTag) for Boss Confirm & Duel
const BOSS_VISUAL_I18N = {
  ja: {
    bakukoshin: { unitClass: '重戟猛将', cornerTag: '魏守将' },
    bakukoshin_elite: { unitClass: '精鋭旗本', cornerTag: '二番戦' },
    ch2_fengji: { unitClass: '軽騎先鋒', cornerTag: '趙前衛' },
    ch2_mangoku: { unitClass: '復讐重騎', cornerTag: '趙重騎' },
    ch2_zhaozhuang: { unitClass: '趙軍本陣', cornerTag: '趙総将' },
    ch3_genpou: { unitClass: '智謀老将', cornerTag: '玄峰営' },
    ch3_kyouen: { unitClass: '神弓伏撃', cornerTag: '中華十弓' },
    ch3_rinko: { unitClass: '双刃猛将', cornerTag: '四天王' },
    ch4_gohoumei: { unitClass: '攻城軍師', cornerTag: '魏火龍' },
    ch4_chuvanguard: { unitClass: '火攻精鋭', cornerTag: '楚先陣' },
    ch4_rinbukun: { unitClass: '巨錘悍将', cornerTag: '終戦1/2' },
    ch4_kanmei: { unitClass: '楚国巨将', cornerTag: '終戦2/2' },
    ch5_zhaovanguard: { unitClass: '城防前衛', cornerTag: '列尾守将' },
    ch5_batei: { unitClass: '護糧重騎', cornerTag: '重騎長' },
    ch5_gyoun: { unitClass: '剛槍老将', cornerTag: '趙老将' },
    ch6_gakuei: { unitClass: '右翼突騎', cornerTag: '突騎営' },
    ch6_chogaryu: { unitClass: '智勇旗将', cornerTag: '智将本隊' },
    ch6_bananji: { unitClass: '鉄壁鬼神', cornerTag: '北方鬼神' },
    ch7_futei: { unitClass: '疾風剣騎', cornerTag: '快騎隊' },
    ch7_kisui: { unitClass: '離眼領主', cornerTag: '離眼城主' },
    ch7_kinmou: { unitClass: '本陣副帥', cornerTag: '終戦1/2' },
    ch7_houken: { unitClass: '三大天武神', cornerTag: '終戦2/2' },
    ch8_weiwuzu: { unitClass: '鉄壁重歩', cornerTag: '魏武卒' },
    ch8_xuanjia: { unitClass: '関中玄甲', cornerTag: '長安守将' },
    ch8_halberd: { unitClass: '双戟近衛', cornerTag: '終戦1/2' },
    ch8_riboku: { unitClass: '天下総帥', cornerTag: '終戦2/2' },
    ch4_siege_tower: { unitClass: '炎上攻城塔', cornerTag: '火×1.8' },
    ch5_supply_raid: { unitClass: '後衛輜重将', cornerTag: '斬首目標' },
    ch6_awakening: { unitClass: '朱海先鋒将', cornerTag: '断糧覚醒' },
    ch7_houken_raid: { unitClass: '武神夜襲', cornerTag: '覇体3層' },
    ch8_bagua_array: { unitClass: '八卦陣眼', cornerTag: '計略×1.65' }
  },
  en: {
    bakukoshin: { unitClass: 'Halberd General', cornerTag: 'Wei Guard' },
    bakukoshin_elite: { unitClass: 'Elite Guard', cornerTag: 'Rematch' },
    ch2_fengji: { unitClass: 'Light Cavalry', cornerTag: 'Zhao Van' },
    ch2_mangoku: { unitClass: 'Vengeance Cav', cornerTag: 'Heavy Cav' },
    ch2_zhaozhuang: { unitClass: 'Zhao HQ', cornerTag: 'Zhao Cmd' },
    ch3_genpou: { unitClass: 'Grand Tactician', cornerTag: 'Genpou HQ' },
    ch3_kyouen: { unitClass: 'Ten Bows', cornerTag: 'Master Bow' },
    ch3_rinko: { unitClass: 'Twin-Blade Ace', cornerTag: '4 Heavens' },
    ch4_gohoumei: { unitClass: 'Siege Master', cornerTag: 'Fire Dragon' },
    ch4_chuvanguard: { unitClass: 'Fire Vanguard', cornerTag: 'Chu Elite' },
    ch4_rinbukun: { unitClass: 'Great Mace', cornerTag: 'Final 1/2' },
    ch4_kanmei: { unitClass: 'Chu Colossus', cornerTag: 'Final 2/2' },
    ch5_zhaovanguard: { unitClass: 'Gate Sentinel', cornerTag: 'Retsubi' },
    ch5_batei: { unitClass: 'Supply Heavy Cav', cornerTag: 'Cav Cpt' },
    ch5_gyoun: { unitClass: 'Iron Spear Vet', cornerTag: 'Zhao Vet' },
    ch6_gakuei: { unitClass: 'Right-Wing Cav', cornerTag: 'Raider HQ' },
    ch6_chogaryu: { unitClass: 'Banner Tactician', cornerTag: 'Main Corps' },
    ch6_bananji: { unitClass: 'Iron Demon', cornerTag: 'North Demon' },
    ch7_futei: { unitClass: 'Gale Swordsman', cornerTag: 'Swift Cav' },
    ch7_kisui: { unitClass: 'Lord of Rigan', cornerTag: 'Rigan Lord' },
    ch7_kinmou: { unitClass: 'HQ Deputy', cornerTag: 'Final 1/2' },
    ch7_houken: { unitClass: 'Three Heavens', cornerTag: 'Final 2/2' },
    ch8_weiwuzu: { unitClass: 'Iron Heavy Inf', cornerTag: 'Wei Guard' },
    ch8_xuanjia: { unitClass: 'Black Armor', cornerTag: 'Changan' },
    ch8_halberd: { unitClass: 'Twin-Halberd', cornerTag: 'Final 1/2' },
    ch8_riboku: { unitClass: 'Grand Marshal', cornerTag: 'Final 2/2' },
    ch4_siege_tower: { unitClass: 'Flammable Tower', cornerTag: 'BURN ×1.8' },
    ch5_supply_raid: { unitClass: 'Backline Convoy', cornerTag: 'TARGET' },
    ch6_awakening: { unitClass: 'Shukai Raider', cornerTag: 'AWAKEN' },
    ch7_houken_raid: { unitClass: 'Bushin Raider', cornerTag: 'SHIELD 3' },
    ch8_bagua_array: { unitClass: 'Bagua Core', cornerTag: 'TACTIC ×1.65' }
  },
  ko: {
    bakukoshin: { unitClass: '중극 맹장', cornerTag: '위 수장' },
    bakukoshin_elite: { unitClass: '정예 기병', cornerTag: '2차전' },
    ch2_fengji: { unitClass: '경기 선봉', cornerTag: '조 선봉' },
    ch2_mangoku: { unitClass: '복수 중기병', cornerTag: '조 중기병' },
    ch2_zhaozhuang: { unitClass: '조군 본진', cornerTag: '조 총장' },
    ch3_genpou: { unitClass: '지모 노장', cornerTag: '현봉영' },
    ch3_kyouen: { unitClass: '신궁 복병', cornerTag: '중화십궁' },
    ch3_rinko: { unitClass: '쌍인 맹장', cornerTag: '사천왕' },
    ch4_gohoumei: { unitClass: '공성 군사', cornerTag: '위 화룡' },
    ch4_chuvanguard: { unitClass: '화공 정예', cornerTag: '초 선진' },
    ch4_rinbukun: { unitClass: '거추 한장', cornerTag: '종전 1/2' },
    ch4_kanmei: { unitClass: '초국 거장', cornerTag: '종전 2/2' },
    ch5_zhaovanguard: { unitClass: '성방 전위', cornerTag: '열미 수장' },
    ch5_batei: { unitClass: '호량 중기병', cornerTag: '중기장' },
    ch5_gyoun: { unitClass: '강창 노장', cornerTag: '조 노장' },
    ch6_gakuei: { unitClass: '우익 돌기', cornerTag: '돌기영' },
    ch6_chogaryu: { unitClass: '지용 기장', cornerTag: '지장 본대' },
    ch6_bananji: { unitClass: '철벽 귀신', cornerTag: '북방 귀신' },
    ch7_futei: { unitClass: '질풍 검기', cornerTag: '쾌기대' },
    ch7_kisui: { unitClass: '이안 영주', cornerTag: '이안 성주' },
    ch7_kinmou: { unitClass: '본진 부수', cornerTag: '종전 1/2' },
    ch7_houken: { unitClass: '삼대천 무신', cornerTag: '종전 2/2' },
    ch8_weiwuzu: { unitClass: '철벽 중보병', cornerTag: '위무졸' },
    ch8_xuanjia: { unitClass: '관중 현갑', cornerTag: '장안 수장' },
    ch8_halberd: { unitClass: '쌍극 근위', cornerTag: '종전 1/2' },
    ch8_riboku: { unitClass: '천하 총수', cornerTag: '종전 2/2' },
    ch4_siege_tower: { unitClass: '가연 공성탑', cornerTag: '화×1.8' },
    ch5_supply_raid: { unitClass: '후열 치중대장', cornerTag: '참수목표' },
    ch6_awakening: { unitClass: '주해 선봉장', cornerTag: '단량각성' },
    ch7_houken_raid: { unitClass: '무신 야습', cornerTag: '패체3층' },
    ch8_bagua_array: { unitClass: '팔괘 진안', cornerTag: '책략×1.65' }
  }
};

function getLocBossVisual(sig, lang) {
  if (!sig) return null;
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (lang || 'zh');
  if (l === 'zh') return { unitClass: sig.unitClass, cornerTag: sig.cornerTag };
  const entry = BOSS_VISUAL_I18N[l] && sig.key ? BOSS_VISUAL_I18N[l][sig.key] : null;
  if (entry) return { unitClass: entry.unitClass, cornerTag: entry.cornerTag };
  return {
    unitClass: replaceV34Entities(sig.unitClass || '', l),
    cornerTag: replaceV34Entities(sig.cornerTag || '', l)
  };
}

// v42: 4-language Duel quotes (open, clash, finish, PvP named generals)
const DUEL_QUOTES_I18N = {
  '「縛虎申！由我信來砍下你的首級！」': {
    ja: '「縛虎申！この信が貴様の首を討ち取ってやる！」',
    en: '"Bakukoshin! I\'m Shin, and I\'m taking your head!"',
    ko: '「박호신! 나 신이 네 목을 베어 주마!」'
  },
  '「巫舞將起……一決勝負吧。」': {
    ja: '「巫舞が目を覚ます……勝負だ。」',
    en: '"The priestess dance awakens... Let us settle this."',
    ko: '「무무가 깨어난다…… 승부를 가리자.」'
  },
  '「敢與我飛信隊一騎討嗎！放馬過來！」': {
    ja: '「飛信隊と一騎討ちとはな！かかって来い！」',
    en: '"Daring to duel the Hi Shin Unit? Bring it on!"',
    ko: '「비신대와 일기토라니! 덤벼라!」'
  },
  '「哼，無名小卒也敢叫陣？老夫一刀劈了你！」': {
    ja: '「ふん、無名の小僧が吼えるな！一刀両断にしてくれる！」',
    en: '"Hmph, a nameless brat dares challenge me? I\'ll cleave you in two!"',
    ko: '「흥, 무명 졸개가 감히 도전하느냐? 단칼에 베어 주마!」'
  },
  '「休得狂妄！接本將一招！」': {
    ja: '「生意気な！我が一撃を受けよ！」',
    en: '"Insolent fool! Taste my blade!"',
    ko: '「건방지구나! 본 장수의 일격을 받아라!」'
  },
  '全力劈斬，勢如破竹！': {
    ja: '渾身の剛斬、破竹の勢い！',
    en: 'All-out heavy cleave—unstoppable force!',
    ko: '전력 강타, 파죽지세!'
  },
  '沉肩架盾，以靜制動！': {
    ja: '盾を構え、静をもって動を制す！',
    en: 'Braced guard—stillness counters haste!',
    ko: '어깨를 낮추고 방패로 빈틈을 노린다!'
  },
  '疾電突進，直取要害！': {
    ja: '電光石火の突刺、急所を貫く！',
    en: 'Lightning thrust—straight for the vitals!',
    ko: '전광석화 돌진, 급소를 꿰뚫는다!'
  },
  '「贏了！這就是飛信隊的氣魄！」': {
    ja: '「勝った！これが飛信隊の気迫だ！」',
    en: '"Victory! That\'s the spirit of the Hi Shin Unit!"',
    ko: '「이겼다! 이것이 비신대의 기백이다!」'
  },
  '「可惡……竟然被這小子壓制了！」': {
    ja: '「くそっ……この小僧に押し切られるとは！」',
    en: '"Curse it... overwhelmed by this kid!"',
    ko: '「제길…… 이 애송이에게 밀리다니!」'
  },
  '「唔……好沉重的刀勢……」': {
    ja: '「ぐっ……なんという重い太刀筋だ……」',
    en: '"Ugh... what crushing blade weight..."',
    ko: '「으윽…… 엄청난 칼날의 무게로군……」'
  },
  '「哈哈！憑你們還不夠格！」': {
    ja: '「ははは！貴様らごときでは役不足よ！」',
    en: '"Hahaha! You\'re nowhere near my league!"',
    ko: '「하하! 너희 실력으론 어림도 없다!」'
  },
  '「旗鼓相當……下次定分勝負！」': {
    ja: '「互角か……次こそ決着をつける！」',
    en: '"Evenly matched... Next time we settle it!"',
    ko: '「막상막하군…… 다음엔 반드시 결판을 내자!」'
  },
  '「有點本事，暫且記下你的名字！」': {
    ja: '「やるな……貴様の名、覚えておこう！」',
    en: '"Not bad. I\'ll remember your name!"',
    ko: '「제법이군, 네 이름을 기억해 두겠다!」'
  },
  '「飛信隊的信嗎？就讓我輪虎雙刃領教你的斤兩！」': {
    ja: '「飛信隊の信か？この輪虎の双刃で試してやる！」',
    en: '"Shin of Hi Shin? Let Rinko\'s twin blades test your mettle!"',
    ko: '「비신대의 신인가? 나 윤호의 쌍검으로 실력을 시험해 주마!」'
  },
  '「老夫乃楚國至強大將汗明！擋路者盡數粉碎！」': {
    ja: '「我こそ楚国最強の大将・汗明！阻む者は悉く粉砕する！」',
    en: '"I am Kanmei, mightiest giant of Chu! All in my path shatter!"',
    ko: '「나야말로 초국 최강의 대장 한명! 막아서는 자는 모두 분쇄한다!」'
  },
  '「吾乃武神龐煖！凡人豈能阻擋求道之刃！」': {
    ja: '「我は武神・龐煖！凡夫が求道の刃を止められるか！」',
    en: '"I am Bushin Houken! No mortal can halt the blade of the Path!"',
    ko: '「나는 무신 방난! 범인이 구도의 칼날을 막을 수 있으랴!」'
  },
  '「能站到老夫面前，已值得讚賞。來一較高下吧！」': {
    ja: '「私の前に立てただけでも称賛に値する。いざ勝負！」',
    en: '"Standing before me earns respect. Let us cross blades!"',
    ko: '「내 앞에 선 것만으로도 칭찬할 만하다. 자, 겨뤄 보자!」'
  },
  '「1P 參戰！」': { ja: '「1P 参戦！」', en: '"1P Enters the Ring!"', ko: '「1P 참전!」' },
  '「2P 接招！」': { ja: '「2P 勝負！」', en: '"2P Ready to Clash!"', ko: '「2P 받아라!」' }
};

function getLocDuelQuote(rawQuote, lang, unitId = '') {
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : (lang || 'zh');
  const q = String(rawQuote || '');
  if (l === 'zh' || !q) return q;
  if (DUEL_QUOTES_I18N[q] && DUEL_QUOTES_I18N[q][l]) return DUEL_QUOTES_I18N[q][l];
  if (unitId && typeof getLocCodex === 'function') {
    const bio = getLocCodex(unitId, l);
    if (bio && bio.quote && typeof V2_CONFIG !== 'undefined' && V2_CONFIG.codexBios && V2_CONFIG.codexBios[unitId] && V2_CONFIG.codexBios[unitId].quote === q) {
      return bio.quote;
    }
  }
  return typeof localizeGameLine === 'function' ? localizeGameLine(q, l) : replaceV34Entities(q, l);
}

function localizeGameLine(rawText, lang) {
  const s = String(rawText || '');
  const l = (typeof MuseCopy !== 'undefined' && MuseCopy.getLang) ? MuseCopy.getLang(lang) : ((typeof v2Prefs !== 'undefined' && v2Prefs.lang) || 'zh');
  if (l === 'zh' || !s) return s;

  let t = s;

  // 1. Structured battle-log & map-banner sentence templates FIRST (on untouched raw Chinese)
  const rules = [
    // Opening battle intro logs & terrain auras
    [/^飛信隊強攻蛇甘平原東北隘口！.*$/, {
      ja: '飛信隊が蛇甘平原・東北関所へ突入！魏軍猛将【縛虎申】と主力護衛を迎撃せよ！',
      en: 'Hi Shin Unit storms Dakan Plains NE Gate! Engage Wei Boss [Bakukoshin] and his guard!',
      ko: '비신대 사감평원 동북 관문 강공! 위군 맹장 【박호신】과 주력 호위를 격파하라!'
    }],
    [/^飛信隊強攻【(.+?)】！.*$/, (m) => ({
      ja: `飛信隊が【${m[1]}】へ突入！敵守将を撃破し戦線を押し上げろ！`,
      en: `Hi Shin Unit storms [${m[1]}]! Defeat the enemy commander to advance!`,
      ko: `비신대 【${m[1]}】 강공! 적 수장을 격파하고 전선을 돌파하라!`
    })],
    [/^飛信隊主動截擊【(.+?)】！.*$/, (m) => ({
      ja: `飛信隊が【${m[1]}】を先制迎撃！撃退してマップへ戻ろう。`,
      en: `Hi Shin Unit intercepts [${m[1]}]! Defeat the ambush to return to the map.`,
      ko: `비신대 【${m[1]}】 선제 요격! 복병을 물리치고 맵으로 복귀하세요.`
    })],
    [/^(🥁 鳴鼓誘敵成功！)?在(.+?)遭遇【(.+?)】伏擊！(.*)$/, (m) => ({
      ja: `${m[1] ? '🥁 鳴鼓誘引成功！' : ''}${m[2]}で【${m[3]}】の伏兵に遭遇！${m[4] ? '（勝利時EXP+30%・兵糧+1）' : ''}`,
      en: `${m[1] ? '🥁 War Drums! ' : ''}Ambushed by [${m[3]}] at ${m[2]}!${m[4] ? ' (+30% EXP & +1 Ration on win)' : ''}`,
      ko: `${m[1] ? '🥁 북소리 유인 성공! ' : ''}${m[2]}에서 【${m[3]}】 복병과 조우!${m[4] ? ' (승리 시 군공+30%·군량+1)' : ''}`
    })],
    [/^🔥 終極二番戰.*$/, {
      ja: '🔥 二番戦！魏軍精鋭本陣が突襲！二段階護盾の精鋭縛虎申を撃破せよ！',
      en: '🔥 Rematch! Wei Elite HQ attacks—defeat Elite Bakukoshin and his 2-phase shield!',
      ko: '🔥 2차전! 위군 정예 본진 돌습! 2단계 보호막의 정예 박호신을 격파하라!'
    }],
    [/^📅 每日戰國試煉 #(.+?)【(.+?)】開戰！.*$/, (m) => ({
      ja: `📅 毎日戦国試練 #${m[1]}【${m[2]}】開戦！統一Lv.5・手動6ターン全員生存Sランクを狙え！`,
      en: `📅 Daily Trial #${m[1]} [${m[2]}] begins! Fair Lv.5 squad—clear manually in ≤6 turns for S-Rank!`,
      ko: `📅 일일 시련 #${m[1]} 【${m[2]}】 개전! 공정 Lv.5 편대·수동 6턴 전원 생존 S등급 도전!`
    })],
    [/^🔥 無盡名將連戰第 (\d+) 波【(.+?)】開戰！.*$/, (m) => ({
      ja: `🔥 名将連戦 第${m[1]}波【${m[2]}】開戦！（兵力引継ぎ・祝福構築で突破せよ！）`,
      en: `🔥 Boss Rush Wave ${m[1]} [${m[2]}] begins! (HP carries over—build blessing synergies!)`,
      ko: `🔥 명장 연전 제${m[1]}파 【${m[2]}】 개전! (병력 계승 · 축복 공명으로 돌파!)`
    })],
    [/^🤝 好友軍團非同步切磋開戰！.*$/, {
      ja: '🤝 フレンド軍団との非同期模擬戦が開戦！（本編セーブには一切影響なし）',
      en: '🤝 Friend Squad Spar begins! (Zero impact on your main campaign save!)',
      ko: '🤝 친구 군단 비동기 대련 개전! (메인 세이브 영향 없음!)'
    }],
    [/^(.+?) 地形光環【城關險隘】：.*$/, (m) => ({
      ja: `${m[1]} 地形オーラ【城関険隘】：前衛被ダメ-12%、火計・解策計の破盾+1！`,
      en: `${m[1]} Terrain Aura [Fortress Gate]: Front row takes -12% dmg; Fire & Dispel gain +1 Shield Break!`,
      ko: `${m[1]} 지형 오라 【성관 험애】: 전열 피해 -12%, 화공·파책계 보호막 파괴 +1단!`
    })],
    [/^(.+?) 地形光環【密林火勢】：.*$/, (m) => ({
      ja: `${m[1]} 地形オーラ【密林火勢】：火計威力+22%、挟撃ダメージ+8%！`,
      en: `${m[1]} Terrain Aura [Dense Forest]: Fire Tactics +22% dmg; Flank strikes +8% dmg!`,
      ko: `${m[1]} 지형 오라 【밀림 화세】: 화공 위력 +22%, 협공 피해 +8%!`
    })],
    [/^(.+?) 地形光環【狹谷伏擊】：.*$/, (m) => ({
      ja: `${m[1]} 地形オーラ【狭谷伏撃】：後衛＆弓手火力+15%、毎ターンSP+3！`,
      en: `${m[1]} Terrain Aura [Narrow Canyon]: Back row & archers +15% dmg; +3 extra SP per turn!`,
      ko: `${m[1]} 지형 오라 【협곡 복병】: 후열·궁수 공격 +15%, 매 턴 SP +3 추가 회복!`
    })],
    [/^(.+?) 地形光環【馳騁原野】：.*$/, (m) => ({
      ja: `${m[1]} 地形オーラ【馳騁原野】：白馬陣／鋒矢陣威力+12%、突撃倍率+10%！`,
      en: `${m[1]} Terrain Aura [Open Plains]: White Horse & Arrowhead +12% dmg; Charge bonus +10%!`,
      ko: `${m[1]} 지형 오라 【질주 평원】: 백마진·봉시진 위력 +12%, 돌격 배율 +10%!`
    })],
    [/^(.+?) 地形光環【高地優勢】：.*$/, (m) => ({
      ja: `${m[1]} 地形オーラ【高地優勢】：味方通常攻撃+10%、突撃発動率+8%！`,
      en: `${m[1]} Terrain Aura [High Ground]: Allies gain +10% attack dmg & +8% Charge rate!`,
      ko: `${m[1]} 지형 오라 【고지 우세】: 아군 일반 공격 +10%, 돌격 발동률 +8%!`
    })],
    // Exact / fixed announcements
    [/^⏸ 新戰開打已暫停 AUTO.*$/, {
      ja: '⏸ 新戦開始につき AUTO を一時停止（右上の「AUTO」でいつでも再開可）。',
      en: '⏸ AUTO paused for the new battle (tap "AUTO" anytime to resume).',
      ko: '⏸ 새 전투 시작으로 AUTO 일시정지 (우상단 「AUTO」로 언제든 재개).'
    }],
    [/^🏳 敵軍群龍無首、殘兵望風潰逃！.*$/, {
      ja: '🏳 敵軍は大将を失い総崩れ！残兵が潰走し大勝利！',
      en: '🏳 Leaderless enemy remnants flee in panic! Swift victory!',
      ko: '🏳 적군이 주장을 잃고 총붕괴! 잔병이 궤주하며 대승!'
    }],
    [/^💥 飛信軍氣已滿（100%）.*$/, {
      ja: '💥 飛信軍気が満タン（100%）！【絆連携必殺技】（キー B）発動可能！',
      en: '💥 Hi Shin Gauge FULL (100%)! Bond Combo Ultimate ready (Key B)!',
      ko: '💥 비신 군기 최대치(100%)! 【유대 연계 필살기】(단축키 B) 발동 가능!'
    }],
    [/^🐎 【白馬陣】疾騎二連穿陣.*$/, {
      ja: '🐎 【白馬陣】疾駆二連撃で敵の【沖方陣】を突き崩した！',
      en: '🐎 [White Horse] Twin cavalry charge shatters the enemy [Wedge Formation]!',
      ko: '🐎 【백마진】 질풍 2연격으로 적의 【충방진】을 돌파 붕괴!'
    }],
    [/^⏳ 「總攻擊」整軍冷卻中.*$/, {
      ja: '⏳ 「総攻撃」は次ターンまで冷却中。通常攻撃・計策・【🛡 固守】を選択！',
      en: '⏳ All-Out Attack is cooling down (ready next turn). Use Attack, Tactics, or Guard!',
      ko: '⏳ 「총공격」 재정비 쿨타임 중 (다음 턴 가능). 공격·계책·【🛡 고수】를 선택하세요!'
    }],
    [/^⏳ 今日試煉詞條【絕糧背水】.*$/, {
      ja: '⏳ 本日の試練条件【絶糧背水】：本戦は兵糧使用不可！',
      en: '⏳ Daily Trial Modifier [No Rations]: Rations disabled for this battle!',
      ko: '⏳ 오늘의 시련 조건 【절량배수】: 이번 전투는 군량 사용 불가!'
    }],
    [/^⚠ 突發軍情【糧道受阻】.*$/, {
      ja: '⚠ 突発軍情【糧道寸断】：このターンは兵糧補給不可（次ターン回復）！',
      en: '⚠ Field Event [Supply Raided]: Rations unavailable this turn (restores next turn)!',
      ko: '⚠ 돌발 군정 【군량로 차단】: 이번 턴 군량 보급 불가 (다음 턴 회복)!'
    }],
    [/^⚡ 突發軍情【士氣爆發】.*$/, {
      ja: '⚡ 突発軍情【士気高揚】：戦鼓が響き渡り全軍士気 +12！',
      en: '⚡ Field Event [Morale Surge]: War drums roar—all allies gain +12 Morale!',
      ko: '⚡ 돌발 군정 【사기 폭발】: 전장의 북소리에 아군 전체 사기 +12!'
    }],
    [/^已取消一騎討，保留本場單挑次數。$/, {
      ja: '一騎討ちをキャンセルしました（回数は消費されません）。',
      en: 'Duel canceled—your duel charge has been kept.',
      ko: '일기토를 취소했습니다 (사용 횟수 유지).'
    }],
    [/^🎮【懷舊秘技發動】.*$/, {
      ja: '🎮【懐古秘技発動】天下の大将軍【王騎】参戦！全軍兵力＆士気全快！',
      en: '🎮 [Secret Cheat] Great General Ouki joins the fray! Full HP & Morale!',
      ko: '🎮 【레트로 비기 발동】 천하대장군 【왕기】 참전! 전군 병력·사기 완치!'
    }],
    [/^🎮 秘技發動！.*$/, {
      ja: '🎮 秘技発動！天下の大将軍【王騎】が飛信隊に参戦！',
      en: '🎮 Secret Code! Great General Ouki joins the Hi Shin Unit!',
      ko: '🎮 비기 발동! 천하대장군 【왕기】가 비신대에 합류!'
    }],
    [/^進入前進營地.*$/, {
      ja: '前進キャンプに入った（安全地帯・無料休養可）',
      en: 'Entered Base Camp (Safe Zone · Free Rest)',
      ko: '전진 캠프 진입 (안전 구역 · 무료 휴식 가능)'
    }],
    [/^暫緩攻關.*$/, {
      ja: '突入を見送った。キャンプ休養や宝箱探索を続けよう！',
      en: 'Held back from engaging. Rest at camp or explore for chests first!',
      ko: '공략을 보류했습니다. 캠프 휴식이나 보물 탐색을 계속하세요!'
    }],
    // Parameterized battle logs
    [/^第 1 回合開始，請指揮飛信隊迎戰(.+)！$/, (m) => ({
      ja: `第1ターン開始！飛信隊を指揮し ${m[1]} を迎え撃て！`,
      en: `Turn 1 begins! Lead the Hi Shin Unit against ${m[1]}!`,
      ko: `1턴 개시! 비신대를 지휘해 ${m[1]}을(를) 격퇴하라!`
    })],
    [/^第 (\d+) 回合開始！(.+?) 回復 (\d+) SP（目前 (\d+)\/(\d+)）。$/, (m) => ({
      ja: `第${m[1]}ターン開始！${m[2]}が SP +${m[3]} 回復（${m[4]}/${m[5]}）。`,
      en: `Turn ${m[1]} begins! ${m[2]} restores +${m[3]} SP (${m[4]}/${m[5]}).`,
      ko: `${m[1]}턴 개시! ${m[2]} SP +${m[3]} 회복 (현재 ${m[4]}/${m[5]}).`
    })],
    [/^已讀取 R\.(\d+) 存檔，戰役繼續！$/, (m) => ({
      ja: `R.${m[1]} のセーブデータを再開しました！`,
      en: `Loaded Round ${m[1]} save—battle resumes!`,
      ko: `R.${m[1]} 저장 데이터를 불러왔습니다. 전투를 이어갑니다!`
    })],
    [/^🛡 守將【(.+?)】開啟「鐵壁護盾」（減傷 (\d+)%.*$/, (m) => ({
      ja: `🛡 守将【${m[1]}】が「鉄壁護盾」を展開（被ダメ-${m[2]}%・火計/突撃/一騎討ちで破盾）！`,
      en: `🛡 Boss [${m[1]}] raises Iron Shield (-${m[2]}% dmg; break fast with Fire, Charge, or Duel)!`,
      ko: `🛡 수장 【${m[1]}】이(가) 「철벽 보호막」 전개 (피해-${m[2]}%, 화공/돌격/일기토로 파방)!`
    })],
    [/^🚩 敵軍擺出【(.+?)】！(.*)$/, (m) => ({
      ja: `🚩 敵軍が【${m[1]}】を展開！`,
      en: `🚩 Enemy deploys [${m[1]}]! Counter with White Horse / Fire / Dispel!`,
      ko: `🚩 적군이 【${m[1]}】 진형을 전개!`
    })],
    [/^🚩 終戰布陣：敵軍擺出【(.+?)】！(.*)$/, (m) => ({
      ja: `🚩 最終布陣：敵軍が【${m[1]}】を展開！`,
      en: `🚩 Final Wave Formation: Enemy deploys [${m[1]}]!`,
      ko: `🚩 최종 진형: 적군이 【${m[1]}】 전개!`
    })],
    [/^🚩 守將【(.+?)】號令全軍重整【(.+?)】！(.*)$/, (m) => ({
      ja: `🚩 守将【${m[1]}】の号令で【${m[2]}】を再編！`,
      en: `🚩 Boss [${m[1]}] rallies the enemy into [${m[2]}]!`,
      ko: `🚩 수장 【${m[1]}】의 호령으로 【${m[2]}】 재편성!`
    })],
    [/^☯ 敵軍【(.+?)】運轉不息，敵方全體士氣 \+(\d+)！$/, (m) => ({
      ja: `☯ 敵軍【${m[1]}】が機能し敵全体士気 +${m[2]}！`,
      en: `☯ Enemy [${m[1]}] resonates—all enemies gain +${m[2]} Morale!`,
      ko: `☯ 적군 【${m[1]}】 운용으로 적 전체 사기 +${m[2]}!`
    })],
    [/^— (?:R\.(\d+)\s+)?(.+?)反擊開始 —$/, (m) => ({
      ja: `— ${m[1] ? `R.${m[1]} ` : ''}${m[2]}の反撃ターン —`,
      en: `— ${m[1] ? `R.${m[1]} ` : ''}${m[2]} Counterattack —`,
      ko: `— ${m[1] ? `R.${m[1]} ` : ''}${m[2]} 반격 개시 —`
    })],
    [/^⚔ 飛信隊發動「總攻擊」（出陣：(.+?)｜.*$/, (m) => ({
      ja: `⚔ 飛信隊「総攻撃」発動（出撃：${m[1]}｜80%威力・士気-5・次ターン冷却）！`,
      en: `⚔ Hi Shin Unit launches ALL-OUT ATTACK (${m[1]} | 80% power, -5 Morale, 1T CD)!`,
      ko: `⚔ 비신대 「총공격」 발동 (출진: ${m[1]} | 80% 위력·사기 -5·다음 턴 쿨타임)!`
    })],
    [/^🛡 (.+?) 展開【固守】姿態（本回合受擊減傷 55%、士氣 \+(\d+).*$/, (m) => ({
      ja: `🛡 ${m[1]} が【固守】を展開（被ダメ-55%・士気+${m[2]}・軍気+14%・味方援護）！`,
      en: `🛡 ${m[1]} takes [Guard] stance (-55% dmg, Morale +${m[2]}, Gauge +14%, shields allies)!`,
      ko: `🛡 ${m[1]} 【고수】 태세 전개 (피해-55%·사기+${m[2]}·군기+14%·아군 엄호)!`
    })],
    [/^🛡【見切格擋】(.+?) 精準看破 (.+?) 攻勢！受擊減至 (\d+)(.*)$/, (m) => ({
      ja: `🛡【見切り】${m[1]}が${m[2]}の攻撃を見切った！被ダメ${m[3]}${m[4].replace(/ 並反震 (\d+) 傷/, '・反撃$1傷')}`,
      en: `🛡 [Deflect!] ${m[1]} parries ${m[2]}! Damage cut to ${m[3]}${m[4].replace(/ 並反震 (\d+) 傷/, ' & counters for $1')}`,
      ko: `🛡 【간파 방어】 ${m[1]}이(가) ${m[2]} 공세 간파! 피해 ${m[3]}${m[4].replace(/ 並反震 (\d+) 傷/, ' 및 반격 $1 피해')}`
    })],
    [/^💢【蓄力大招】(.+?) 釋放蓄力重斬擊中 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `💢【強攻撃】${m[1]}の渾身撃が${m[2]}に命中！${m[3]}ダメージ${m[4]}`,
      en: `💢 [Charged Strike] ${m[1]} unleashes heavy blow on ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `💢 【차지 강격】 ${m[1]}의 필살 일격이 ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^⚡【完美一閃】(.+?) 抓準黃金瞬機劈向 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `⚡【完璧一閃】${m[1]}が黄金の一撃で${m[2]}に${m[3]}ダメージ${m[4]}`,
      en: `⚡ [Golden Flash!] ${m[1]} strikes ${m[2]} with perfect timing for ${m[3]} dmg${m[4]}`,
      ko: `⚡ 【완벽 일섬】 ${m[1]}이(가) 황금 타이밍으로 ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^⚡【斷招反制】(.+?) 精準擊潰 (.+?) 的蓄力架勢.*$/, (m) => ({
      ja: `⚡【割り込み反撃】${m[1]}が${m[2]}の溜めを粉砕！敵は行動不能（軍気+22%）！`,
      en: `⚡ [Interrupt!] ${m[1]} shatters ${m[2]}'s charge! Enemy stunned (+22% Gauge)!`,
      ko: `⚡ 【차지 차단】 ${m[1]}이(가) ${m[2]}의 기 모으기 격파! 적 기절 (군기+22%)!`
    })],
    [/^(.+?) 士氣低落，攻擊 (.+?) 造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `${m[1]}（士気低）が${m[2]}を攻撃、${m[3]}ダメージ${m[4]}`,
      en: `${m[1]} (low morale) hits ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `${m[1]}(사기 저하)이(가) ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^(.+?) 發動突擊(?:衝向|猛攻) (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `🔥 ${m[1]}の突撃！${m[2]}に${m[3]}ダメージ${m[4]}`,
      en: `🔥 ${m[1]} CHARGES ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `🔥 ${m[1]}의 돌격! ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^(.+?) 攻擊 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `${m[1]}が${m[2]}に攻撃、${m[3]}ダメージ${m[4]}`,
      en: `${m[1]} attacks ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `${m[1]}이(가) ${m[2]} 공격, ${m[3]} 피해${m[4]}`
    })],
    [/^(.+?) 兵力潰散，退出戰線！$/, (m) => ({
      ja: `${m[1]}は兵力壊滅、戦線離脱！`,
      en: `${m[1]} is routed from the battlefield!`,
      ko: `${m[1]} 병력 궤멸, 전선 이탈!`
    })],
    [/^(.+?) 在火勢中全滅！$/, (m) => ({
      ja: `${m[1]}は業火に飲まれ全滅！`,
      en: `${m[1]} is engulfed by flames and defeated!`,
      ko: `${m[1]} 화염 속에서 전멸!`
    })],
    [/^(.+?) 在覺醒一擊下潰滅！$/, (m) => ({
      ja: `${m[1]}は覚醒一撃で撃破された！`,
      en: `${m[1]} falls to the Awakened Strike!`,
      ko: `${m[1]} 각성 일격에 궤멸!`
    })],
    [/^⚡ 主將【(.+?)】陣亡！.*$/, (m) => ({
      ja: `⚡ 敵将【${m[1]}】討ち取り！敵軍士気大崩落(-35)、残兵潰散状態（被ダメ+50%）！`,
      en: `⚡ Enemy Boss [${m[1]}] falls! Enemy morale collapses (-35) and minions rout (+50% dmg taken)!`,
      ko: `⚡ 적장 【${m[1]}】 전사! 적 사기 대붕괴(-35), 잔병 궤산 상태 (피해+50%)!`
    })],
    [/^🚩 主將陣亡，敵軍【(.+?)】隨即瓦解！$/, (m) => ({
      ja: `🚩 大将討死により敵の【${m[1]}】が崩壊！`,
      en: `🚩 With their leader fallen, enemy [${m[1]}] collapses!`,
      ko: `🚩 주장 전사로 적의 【${m[1]}】이(가) 붕괴!`
    })],
    [/^(.+?) 策應軍師 (.+?) 施放【(.+?)】焚燒 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `${m[1]}が軍師${m[2]}と【${m[3]}】を発動！${m[4]}に${m[5]}ダメージ${m[6]}`,
      en: `${m[1]} & ${m[2]} unleash [${m[3]}] on ${m[4]} for ${m[5]} dmg${m[6]}`,
      ko: `${m[1]}·군사 ${m[2]} 【${m[3]}】 발동! ${m[4]}에게 ${m[5]} 피해${m[6]}`
    })],
    [/^(.+?) 策應軍師 (.+?) 發動【(.+?)】！我方全體回復約 (\d+) 兵力(.*)，士氣 \+(\d+)！$/, (m) => ({
      ja: `${m[1]}＆${m[2]}が【${m[3]}】発動！味方全体約${m[4]}回復・士気+${m[6]}！`,
      en: `${m[1]} & ${m[2]} cast [${m[3]}]! All allies recover ~${m[4]} HP & +${m[6]} Morale!`,
      ko: `${m[1]}·${m[2]} 【${m[3]}】 발동! 아군 전체 약 ${m[4]} 회복 · 사기 +${m[6]}!`
    })],
    [/^(.+?) 策應軍師 (.+?) 施展【(.+?)】！(.+?)全體軍心大亂.*$/, (m) => ({
      ja: `${m[1]}＆${m[2]}が【${m[3]}】を放つ！${m[4]}全体の士気が激減！`,
      en: `${m[1]} & ${m[2]} cast [${m[3]}]! ${m[4]} morale plummets!`,
      ko: `${m[1]}·${m[2]} 【${m[3]}】 시전! ${m[4]} 전체 사기 급락!`
    })],
    [/^(.+?) 策應軍師 (.+?) 施展【(.+?)】！(.*)$/, (m) => ({
      ja: `${m[1]}＆${m[2]}が【${m[3]}】を発動！敵陣形を破り護盾を削った！`,
      en: `${m[1]} & ${m[2]} cast [${m[3]}]! Enemy formation shattered & shield stripped!`,
      ko: `${m[1]}·${m[2]} 【${m[3]}】 시전! 적 진형 파훼 및 보호막 약화!`
    })],
    [/^變換陣型為【(.+?)】（(.+?)）！$/, (m) => ({
      ja: `陣形を【${m[1]}】（${m[2]}）へ変更！`,
      en: `Switched formation to [${m[1]}] (${m[2]})!`,
      ko: `진형을 【${m[1]}】(${m[2]})으로 전환!`
    })],
    [/^(.+?) 使用【(.+?)】，(.+?) 回復 (\d+) 兵力並提升士氣 \+(\d+)！$/, (m) => ({
      ja: `${m[1]}が【${m[2]}】を使用！${m[3]}の兵力+${m[4]}・士気+${m[5]}！`,
      en: `${m[1]} uses [${m[2]}]—${m[3]} recovers ${m[4]} HP & +${m[5]} Morale!`,
      ko: `${m[1]}이(가) 【${m[2]}】 사용! ${m[3]} 병력 +${m[4]}, 사기 +${m[5]}!`
    })],
    [/^💫 (.+?) 蓄力已遭我軍打斷.*$/, (m) => ({
      ja: `💫 ${m[1]}は溜めを潰され行動不能！`,
      en: `💫 ${m[1]}'s charge was broken—stunned this turn!`,
      ko: `💫 ${m[1]}의 차지가 차단되어 이번 턴 행동 불가!`
    })],
    [/^🛡 (.+?) 依預告發動【結陣回防】並鼓舞友軍.*$/, (m) => ({
      ja: `🛡 ${m[1]}が【結陣防御】を実行（被ダメ-20%・自身士気+8・敵軍全員士気+5）！`,
      en: `🛡 ${m[1]} executes Grand [Fortify] (-20% dmg, +8 Morale & rallies all enemies +5 Morale)!`,
      ko: `🛡 ${m[1]} 【결진 방어】 발동 (피해-20%·자신 사기+8·적군 전체 사기+5 고무)!`
    })],
    [/^🛡 (.+?) 依預告發動【結陣回防】.*$/, (m) => ({
      ja: `🛡 ${m[1]}が【結陣防御】を実行（被ダメ-20%・士気+8）！`,
      en: `🛡 ${m[1]} executes [Fortify] (-20% dmg taken, +8 Morale)!`,
      ko: `🛡 ${m[1]} 예고대로 【결진 방어】 발동 (피해-20%·사기+8)!`
    })],
    [/^(.+?) 見陣前已滿，改採【守備整陣】.*$/, (m) => ({
      ja: `${m[1]}は【守備整陣】を選択（防御態勢・士気+5）！`,
      en: `${m[1]} switches to [Defensive Regroup] (Guard stance, +5 Morale)!`,
      ko: `${m[1]} 【수비 정돈】 전환 (방어 태세 · 사기 +5)!`
    })],
    [/^💥 【一騎討破盾】(.+?) 單挑勝出，直接擊碎 (.+?) 的鐵壁護盾！$/, (m) => ({
      ja: `💥【一騎討ち破盾】${m[1]}が勝利し${m[2]}の鉄壁護盾を粉砕！`,
      en: `💥 [Duel Break!] ${m[1]} wins the duel and shatters ${m[2]}'s Iron Shield!`,
      ko: `💥 【일기토 파방】 ${m[1]} 승리로 ${m[2]}의 철벽 보호막 분쇄!`
    })],
    [/^【一騎討・(.+?)】(.+?) vs (.+?)（(\d+:\d+)）｜(.+?) 兵力 (\d+)→(\d+)、(.+?) 兵力 (\d+)→(\d+).*$/, (m) => ({
      ja: `【一騎討ち・${m[1]}】${m[2]} vs ${m[3]}（${m[4]}）｜${m[5]} ${m[6]}→${m[7]}、${m[8]} ${m[9]}→${m[10]}！`,
      en: `[Duel · ${m[1]}] ${m[2]} vs ${m[3]} (${m[4]}) | ${m[5]} HP ${m[6]}→${m[7]}, ${m[8]} HP ${m[9]}→${m[10]}!`,
      ko: `【일기토 · ${m[1]}】 ${m[2]} vs ${m[3]} (${m[4]}) | ${m[5]} ${m[6]}→${m[7]}, ${m[8]} ${m[9]}→${m[10]}!`
    })],
    [/^(.+?) 在一騎討中重創潰散.*$/, (m) => ({
      ja: `${m[1]}は一騎討ちで重傷を負い戦線離脱！`,
      en: `${m[1]} is defeated in the duel and exits battle!`,
      ko: `${m[1]} 일기토에서 중상으로 전선 이탈!`
    })],
    [/^(.+?) 在一騎討中力竭退場！$/, (m) => ({
      ja: `${m[1]}は一騎討ちで力尽きた！`,
      en: `${m[1]} falls exhausted in the duel!`,
      ko: `${m[1]} 일기토에서 탈진 퇴장!`
    })],
    [/^🌦 戰場天象變化：【(.+?)】—(.*)$/, (m) => ({
      ja: `🌦 戦場天候変化：【${m[1]}】`,
      en: `🌦 Battlefield Weather shifts: [${m[1]}]`,
      ko: `🌦 전장 기상 변화: 【${m[1]}】`
    })],
    [/^🏅 解鎖(?:戰功)?貼紙【(.+?)】！$/, (m) => ({
      ja: `🏅 戦功勲章【${m[1]}】を解放！`,
      en: `🏅 Badge Unlocked: [${m[1]}]!`,
      ko: `🏅 전공 훈장 【${m[1]}】 해금!`
    })],
    [/^⭐ 飛信隊晉升【Lv\.(\d+)\/(\d+) (.+?)】！.*$/, (m) => ({
      ja: `⭐ 飛信隊昇格【Lv.${m[1]}/${m[2]} ${m[3]}】！全軍武力＆兵力上限アップ！`,
      en: `⭐ Hi Shin Unit Rank Up! [Lv.${m[1]}/${m[2]} ${m[3]}] All STR & Max HP increased!`,
      ko: `⭐ 비신대 승급! 【Lv.${m[1]}/${m[2]} ${m[3]}】 전군 무력·최대 병력 상승!`
    })],
    [/^🗺 已解鎖下一章【(.+?)】！.*$/, (m) => ({
      ja: `🗺 次章【${m[1]}】が解放されました！左上の天下輿図から進軍可能！`,
      en: `🗺 Next Chapter Unlocked: [${m[1]}]! Open the World Atlas to advance!`,
      ko: `🗺 다음 장 【${m[1]}】 해금! 좌상단 천하여도에서 이동 가능!`
    })],
    [/^🎖 新戰友【(.+?)】正式加入飛信隊！.*$/, (m) => ({
      ja: `🎖 新戦友【${m[1]}】が飛信隊に加入！「⚔ 編隊」から出陣切替可能！`,
      en: `🎖 New Ally [${m[1]}] joins the Hi Shin Unit! Swap roster in Squad tab!`,
      ko: `🎖 새 동료 【${m[1]}】 비신대 합류! 「⚔ 편대」에서 출전 교체 가능!`
    })],
    [/^🔥 (.+?) 1\/2 突破！強敵【(.+?)】.*$/, (m) => ({
      ja: `🔥 ${m[1]} 1/2 突破！強敵【${m[2]}】が鉄壁護盾で本陣出撃（2/2最終戦・SP+15・士気+8）！`,
      en: `🔥 ${m[1]} Wave 1/2 cleared! Boss [${m[2]}] enters with Iron Shield (Wave 2/2 · SP +15, Morale +8)!`,
      ko: `🔥 ${m[1]} 1/2 돌파! 강적 【${m[2]}】 철벽 보호막 전개하며 본진 출격 (2/2 최종전 · SP+15 · 사기+8)!`
    })],
    [/^🏆 每日戰國試煉 #(.+?) 通關！評級【(.+?)】（R\.(\d+)・存活 (\d+)\/(\d+)）！$/, (m) => ({
      ja: `🏆 毎日戦国試練 #${m[1]} クリア！評価【${m[2]}】（R.${m[3]}・生存 ${m[4]}/${m[5]}）！`,
      en: `🏆 Daily Trial #${m[1]} Cleared! Grade [${m[2]}] (R.${m[3]} · Alive ${m[4]}/${m[5]})!`,
      ko: `🏆 일일 시련 #${m[1]} 클리어! 등급 【${m[2]}】 (R.${m[3]} · 생존 ${m[4]}/${m[5]})!`
    })],
    [/^營地休整完成！.*×(\d+).*$/, (m) => ({
      ja: `キャンプ休養完了！兵力・士気・SP・兵糧（×${m[1]}）全回復！`,
      en: `Camp rest complete! HP, Morale, SP & Rations (×${m[1]}) fully restored!`,
      ko: `캠프 휴식 완료! 병력·사기·SP·군량(×${m[1]}) 모두 회복!`
    })],
    [/^🥁 鳴鼓引敵！遭遇 (.+?)（軍功 \+30%）$/, (m) => ({
      ja: `🥁 鳴鼓誘引！${m[1]}と遭遇（EXP +30%）`,
      en: `🥁 War Drums! Ambush: ${m[1]} (+30% EXP)`,
      ko: `🥁 북소리 유인! ${m[1]} 조우 (군공 +30%)`
    })],
    [/^遭遇 (.+?)！$/, (m) => ({
      ja: `${m[1]}と遭遇！`,
      en: `Encountered ${m[1]}!`,
      ko: `${m[1]} 조우!`
    })],
    [/^(?:🎁 開啟|✨ 領取破關信物|🎁 開啟實地金箱)【(.+?)】！.*$/, (m) => ({
      ja: `🎁 【${m[1]}】を獲得！飛信隊が永続強化された！`,
      en: `🎁 Obtained [${m[1]}]! Permanent squad bonus activated!`,
      ko: `🎁 【${m[1]}】 획득! 비신대 영구 강화 적용!`
    })],
    [/^🔒 隘口條件：須先突破【(.+?)】才可挑戰【(.+?)】！$/, (m) => ({
      ja: `🔒 解放条件：先に【${m[1]}】を突破してから【${m[2]}】へ挑めます！`,
      en: `🔒 Locked: Clear [${m[1]}] first before challenging [${m[2]}]!`,
      ko: `🔒 돌파 조건: 먼저 【${m[1]}】을(를) 격파해야 【${m[2]}】 도전 가능!`
    })],
    [/^(.+?)開戰（(.+?)難度）！.*$/, (m) => ({
      ja: `${m[1]} 開戦（${m[2]}）！敵列タップでロックオン、味方列で隊列調整。`,
      en: `${m[1]} begins (${m[2]})! Tap enemies to target; tap allies to toggle row.`,
      ko: `${m[1]} 개전 (${m[2]})! 적을 탭해 조준하고 아군 열을 조정하세요.`
    })],
    [/^💥【羈絆連攜・(.+?)】(.+?)×(.+?) 聯手爆發：(.+)！$/, (m) => ({
      ja: `💥【絆連携・${m[1]}】${m[2]}×${m[3]} 連携爆発：${m[4]}！`,
      en: `💥 [Bond Combo · ${m[1]}] ${m[2]}×${m[3]} strike: ${m[4]}!`,
      ko: `💥 【유대 연계 · ${m[1]}】 ${m[2]}×${m[3]} 합동 폭발: ${m[4]}!`
    })],
    [/^⚡ 【轉職覺醒技】(.+?) 施展 (.+?)（T(\d+)）貫穿 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `⚡【覚醒技】${m[1]}の${m[2]}（T${m[3]}）が${m[4]}を貫通！${m[5]}ダメージ${m[6]}`,
      en: `⚡ [Awakened Skill] ${m[1]} casts ${m[2]} (T${m[3]}) through ${m[4]} for ${m[5]} dmg${m[6]}`,
      ko: `⚡ 【각성기】 ${m[1]} ${m[2]}(T${m[3]}) 발동! ${m[4]}에게 ${m[5]} 피해${m[6]}`
    })],
    [/^🏆 (.+?)！擊潰【(.+?)】（軍功 \+(\d+).*$/, (m) => ({
      ja: `🏆 ${m[1]}！【${m[2]}】撃破（EXP +${m[3]}）！`,
      en: `🏆 Victory! Cleared [${m[2]}] (+${m[3]} EXP)!`,
      ko: `🏆 ${m[1]}! 【${m[2]}】 격파 (군공 +${m[3]})!`
    })],
    [/^👑【天下無雙大將軍光環】.*$/, {
      ja: '👑【天下無双の大将軍オーラ】(Lv.20)：開幕軍気+45%・全軍士気+12・毎T SP+6・突撃+18%＆破盾+1！',
      en: '👑 [Peerless Great General Aura] (Lv.20): +45% Gauge, +12 Morale, +6 SP/turn, +18% Charge & +1 Shield Break!',
      ko: '👑 【천하무쌍 대장군 오라】(Lv.20): 개막 군기+45%·사기+12·매턴 SP+6·돌격+18%·파방+1!'
    }],
    [/^⚡【飛信軍神光環】.*$/, {
      ja: '⚡【飛信軍神オーラ】(Lv.15)：開幕軍気+25%・全軍士気+6・毎T SP+3・突撃+10%！',
      en: '⚡ [Hi Shin War God Aura] (Lv.15): +25% Gauge, +6 Morale, +3 SP/turn & +10% Charge dmg!',
      ko: '⚡ 【비신 군신 오라】(Lv.15): 개막 군기+25%·사기+6·매턴 SP+3·돌격+10%!'
    }],
    [/^🏅【千人將雙金印】.*$/, {
      ja: '🏅【千人将・双金印】手操＆無傷制覇を達成！特別軍功 +20% ＆ 栄誉証書に刻印！',
      en: '🏅 [Grand General Twin Gold Seals!] Manual (No-AUTO) + Flawless victory! +20% Prestige EXP!',
      ko: '🏅 【천인장 쌍금인】 수동(No-AUTO) & 무손실 제패 달성! 특별 군공 +20% & 증서 각인!'
    }],
    [/^🎖【千人將金印：手操制霸】.*$/, {
      ja: '🎖【千人将金印・手動制覇】AUTO不使用で千人将を制覇！栄誉証書に刻印！',
      en: '🎖 [Grand General Gold Seal: Manual] Cleared Grand General without AUTO! Etched on Certificate!',
      ko: '🎖 【천인장 금인: 수동 제패】 AUTO 없이 천인장 제패! 영예 증서에 각인!'
    }],
    [/^👑【千人將金印：無傷制霸】.*$/, {
      ja: '👑【千人将金印・無傷制覇】全員生存で千人将を制覇！栄誉証書に刻印！',
      en: '👑 [Grand General Gold Seal: Flawless] All allies survived on Grand General! Etched on Certificate!',
      ko: '👑 【천인장 금인: 무손실 제패】 전원 생존으로 천인장 제패! 영예 증서에 각인!'
    }],
    [/^✅ 新手三步操演完成！.*$/, {
      ja: '✅ 3ステップ入門完了！「一騎討」「戦術」「AUTO/2×」を活用して勝利を掴め！',
      en: '✅ 3-Step Tutorial complete! Master Duel, Tactics & AUTO/2× to prevail!',
      ko: '✅ 3단계 입문 완료! 「일기토」「전술」「AUTO/2×」로 승리를 거머쥐세요!'
    }],
    [/^💥 【(.+?)】(鐵壁護盾|激昂護盾)碎裂（破防生效）！.*$/, (m) => ({
      ja: `💥【${m[1]}】の${m[2]}が砕裂（破防発動）！後続攻撃は全額命中・軽減なし！`,
      en: `💥 [${m[1]}]'s ${m[2] === '激昂護盾' ? 'Enraged Shield' : 'Iron Shield'} shatters (BREAK)! Follow-up hits deal full damage!`,
      ko: `💥 【${m[1]}】 ${m[2] === '激昂護盾' ? '격앙 보호막' : '철벽 보호막'} 분쇄 (파방 발동)! 후속 공격 전액 피해!`
    })],
    [/^🔥 【(.+?)】HP 跌破 50%（(\d+)\/(\d+)・(\d+)%），觸發二階「血戰狂怒」（激昂護盾 (\d+) 擊減傷 (\d+)%・士氣 \+(\d+)）！$/, (m) => ({
      ja: `🔥【${m[1]}】HP50%未満（${m[2]}/${m[3]}・${m[4]}%）、二段階「血戦狂怒」発動（激昂護盾 ${m[5]}撃・軽減${m[6]}%・士気+${m[7]}）！`,
      en: `🔥 [${m[1]}] drops below 50% HP (${m[2]}/${m[3]} · ${m[4]}%) — Phase 2 [Blood Fury]! (Enraged Shield ${m[5]} hits, -${m[6]}% dmg, +${m[7]} Morale)`,
      ko: `🔥 【${m[1]}】 HP 50% 미만 (${m[2]}/${m[3]} · ${m[4]}%), 2단계 「혈전 광노」 발동 (격앙 보호막 ${m[5]}회·피해-${m[6]}%·사기+${m[7]})!`
    })],
    [/^【突擊】(.+?) 士氣高昂猛衝 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `🔥【突撃】${m[1]}が気迫の猛突進！${m[2]}に${m[3]}ダメージ${m[4]}`,
      en: `🔥 [CHARGE] ${m[1]} charges fiercely at ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `🔥 【돌격】 ${m[1]} 사기 충천 맹돌진! ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^⚡【側翼夾擊】(.+?) 配合陣位前後合擊 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `⚡【挟撃】${m[1]}が前後陣位連携で${m[2]}に${m[3]}ダメージ${m[4]}`,
      en: `⚡ [Flank Strike] ${m[1]} coordinates a pincer on ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `⚡ 【측면 협공】 ${m[1]} 전후열 협공으로 ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^⚔【千人將精銳補齊】敵軍感應飛信隊 Lv\.(\d+) 威壓，精銳集結（兵力 ×([\d.]+)・武力 \+(\d+)(・守將護盾 \+1)?）！$/, (m) => ({
      ja: `⚔【千人将・精鋭補完】Lv.${m[1]}飛信隊に対抗し敵精鋭が集結（兵力 ×${m[2]}・武力 +${m[3]}${m[4] ? '・守将護盾 +1' : ''}）！`,
      en: `⚔ [Grand General Scaling] Enemies reinforce against Lv.${m[1]} Hi Shin Unit (HP ×${m[2]} · STR +${m[3]}${m[4] ? ' · Boss Shield +1' : ''})!`,
      ko: `⚔ 【천인장 정예 보정】 Lv.${m[1]} 비신대에 맞서 적 정예 집결 (병력 ×${m[2]} · 무력 +${m[3]}${m[4] ? ' · 수장 보호막 +1' : ''})!`
    })],
    [/^(.+?) 策應軍師 (.+?) 施放【水計】洪流沖擊 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `🌊 ${m[1]}が軍師${m[2]}と連携し【水計】を発動！${m[3]}に${m[4]}ダメージ${m[5]}`,
      en: `🌊 ${m[1]} & Strategist ${m[2]} unleash [Water Flood] on ${m[3]} for ${m[4]} dmg${m[5]}`,
      ko: `🌊 ${m[1]}·군사 ${m[2]} 【수계】 발동! ${m[3]}에게 ${m[4]} 피해${m[5]}`
    })],
    [/^(.+?) 在洪流中全滅！$/, (m) => ({
      ja: `🌊 ${m[1]}は濁流に飲まれ壊滅！`,
      en: `🌊 ${m[1]} is swept away by the torrent!`,
      ko: `🌊 ${m[1]} 격류에 휩쓸려 전멸!`
    })],
    [/^💊 (.+?) 服用【智復丹】，軍師 (.+?) 策略值回復 \+(\d+) SP（目前 (\d+)\/(\d+)），士氣 \+(\d+)！$/, (m) => ({
      ja: `💊 ${m[1]}が【智復丹】を使用！軍師${m[2]}のSP +${m[3]}（現在 ${m[4]}/${m[5]}）・士気 +${m[6]}！`,
      en: `💊 ${m[1]} uses [SP Tonic]! Strategist ${m[2]} restores +${m[3]} SP (${m[4]}/${m[5]}) & +${m[6]} Morale!`,
      ko: `💊 ${m[1]} 【지복단】 복용! 군사 ${m[2]} SP +${m[3]} (${m[4]}/${m[5]}) · 사기 +${m[6]}!`
    })],
    [/^✨ (.+?) 使用【招魂丹】，喚醒 (.+?) 重返戰線（兵力 (\d+)\/(\d+)・士氣 (\d+)）！$/, (m) => ({
      ja: `✨ ${m[1]}が【招魂丹】を使用！${m[2]}が戦線復帰（兵力 ${m[3]}/${m[4]}・士気 ${m[5]}）！`,
      en: `✨ ${m[1]} uses [Revive Pill]! ${m[2]} rejoins the fight (HP ${m[3]}/${m[4]} · Morale ${m[5]})!`,
      ko: `✨ ${m[1]} 【초혼단】 사용! ${m[2]} 전선 복귀 (병력 ${m[3]}/${m[4]} · 사기 ${m[5]})!`
    })],
    [/^🛢 (.+?) 投擲【破城火油】轟擊 (.+?)，造成 (\d+) 傷害(.*)$/, (m) => ({
      ja: `🛢 ${m[1]}が【破城火油】を投擲！${m[2]}に${m[3]}ダメージ${m[4]}`,
      en: `🛢 ${m[1]} hurls [Siege Oil] at ${m[2]} for ${m[3]} dmg${m[4]}`,
      ko: `🛢 ${m[1]} 【파성화유】 투척! ${m[2]}에게 ${m[3]} 피해${m[4]}`
    })],
    [/^🪶 軍師【(.+?)】坐鎮威懾：開戰全軍士氣 \+(\d+)！$/, (m) => ({
      ja: `🪶 軍師【${m[1]}】の威光により開戦全軍士気 +${m[2]}！`,
      en: `🪶 Strategist [${m[1]}] Command Aura: All allies start with +${m[2]} Morale!`,
      ko: `🪶 군사 【${m[1]}】 위압 오라: 개전 아군 사기 +${m[2]}!`
    })],
    [/^🔱 鐵壁戰印反震！(.+?) 反傷 (.+?) (\d+) 傷害(.*)！$/, (m) => ({
      ja: `🔱 鉄壁戦印反震！${m[1]}が${m[2]}へ${m[3]}反撃ダメージ${m[4]}！`,
      en: `🔱 Ironwall Seal Thorns! ${m[1]} counters ${m[2]} for ${m[3]} dmg${m[4]}!`,
      ko: `🔱 철벽 전인 반사! ${m[1]} → ${m[2]} ${m[3]} 반격 피해${m[4]}!`
    })],
    [/^暫返【(.+?)】（1\.8 秒／6 步安全緩衝，點「續戰」可回原戰局）$/, (m) => ({
      ja: `【${m[1]}】へ一時退避（1.8秒／6歩安全保護、「続戦」で元の戦局へ復帰）`,
      en: `Paused to [${m[1]}] (1.8s / 6-step grace; tap Resume to return to battle)`,
      ko: `【${m[1]}】 임시 복귀 (1.8초/6보 안전 보호 · 「속전」으로 전투 복귀)`
    })],
    [/^返回【(.+?)】地圖（1\.8 秒／6 步安全緩衝）$/, (m) => ({
      ja: `【${m[1]}】マップへ帰還（1.8秒／6歩安全保護）`,
      en: `Returned to [${m[1]}] map (1.8s / 6-step grace)`,
      ko: `【${m[1]}】 맵 복귀 (1.8초/6보 안전 보호)`
    })],
    [/^營地休整完成！全軍兵力、士氣、SP 與行軍行囊（共 ×(\d+)）恢復！$/, (m) => ({
      ja: `陣営休養完了！全軍兵力・士気・SPと携行袋（計 ×${m[1]}）を全回復！`,
      en: `Camp rest complete! Full HP, Morale, SP & Supply Bag (×${m[1]}) restored!`,
      ko: `진영 휴식 완료! 아군 병력·사기·SP 및 행군 배낭(총 ×${m[1]}) 완전 회복!`
    })],
    [/^已取消一騎討，保留本場單挑次數。$/, {
      ja: '一騎討ちをキャンセルしました（残り回数は消費されません）。',
      en: 'Duel canceled—your duel uses remain intact.',
      ko: '일기토를 취소했습니다 (이번 전투 잔여 횟수 보존).'
    }],
    [/^進入前進營地（安全區，可點擊休整）$/, {
      ja: '前進陣営に入場（安全地帯・休養で全回復可能）',
      en: 'Entered Forward Camp (Safe Zone — tap Rest to recover)',
      ko: '전진 진영 진입 (안전 구역 · 휴식으로 완전 회복)'
    }],
    [/^暫緩攻關，.*$/, {
      ja: '攻城を一時見合わせました。陣営で休養や探索をしてから挑めます！',
      en: 'Assault postponed — explore chests or rest at Camp before engaging!',
      ko: '공격을 잠시 보류했습니다. 보물 탐색이나 진영 휴식 후 재도전하세요!'
    }],
    [/^🔒 隘口條件：須先突破【(.+?)】才可挑戰【(.+?)】！$/, (m) => ({
      ja: `🔒 関所条件：先に【${m[1]}】を突破してから【${m[2]}】へ挑もう！`,
      en: `🔒 Gate Requirement: Clear [${m[1]}] first before challenging [${m[2]}]!`,
      ko: `🔒 관문 조건: 먼저 【${m[1]}】 돌파 후 【${m[2]}】 도전 가능!`
    })],
    [/^🔥 修羅試煉禁止使用 AUTO，請親手指揮破盾剋陣！$/, {
      ja: '🔥 修羅試練はAUTO禁止です！手動指揮で破盾・陣形対抗を狙え！',
      en: '🔥 AUTO is locked in Shura Trial — command manually to break shields & counter formations!',
      ko: '🔥 수라 시련은 AUTO 금지입니다! 직접 지휘해 방패를 깨고 진형을 파훼하세요!'
    }],
    [/^🔥 修羅每日試煉 #(.+?)【(.+?)】開戰！.*$/, (m) => ({
      ja: `🔥 修羅日替試練 #${m[1]}【${m[2]}】開戦！AUTO禁止・重厚二段階護盾を完全手動で突破せよ！`,
      en: `🔥 Shura Daily Trial #${m[1]} [${m[2]}] begins! Manual Only—break the reinforced 2-phase Boss!`,
      ko: `🔥 수라 일일 시련 #${m[1]} 【${m[2]}】 개전! AUTO 금지 · 강화 2단계 보스를 직접 격파하라!`
    })],
    [/^🏆 (🔥 修羅)?每日戰國試煉 #(.+?) 通關！評級【([SAB])】（R\.(\d+)・存活 (\d+)\/(\d+)(.*)）！$/, (m) => ({
      ja: `🏆 ${m[1] ? '🔥 修羅' : ''}日替試練 #${m[2]} 突破！評価【${m[3]}】（R.${m[4]}・生存 ${m[5]}/${m[6]}${m[7]}）！`,
      en: `🏆 ${m[1] ? '🔥 Shura ' : ''}Daily Trial #${m[2]} Cleared! Rank [${m[3]}] (R.${m[4]} · ${m[5]}/${m[6]} Alive${m[7]})!`,
      ko: `🏆 ${m[1] ? '🔥 수라 ' : ''}일일 시련 #${m[2]} 돌파! 등급 【${m[3]}】 (R.${m[4]} · 생존 ${m[5]}/${m[6]}${m[7]})!`
    })],
    [/^每日試煉落敗！.*$/, {
      ja: '日替試練に惜敗！本編セーブには影響なし、すぐに本日の試練へ再挑戦可能！',
      en: 'Daily Trial defeat! Main campaign save is untouched—retry today’s seed anytime!',
      ko: '일일 시련 석패! 메인 세이브는 무영향이며 오늘의 시련에 즉시 재도전할 수 있습니다!'
    }],
    [/^(☀|🌧|🌫|🌪|💨) 戰場天候【(.+?)】：(.+?)！$/, (m) => {
      const wMap = {
        '暴雨': {
          ja: '🌧 戦場天候【豪雨】：火計-22%・水計+35%（破盾+1）・激励回復+20%・解策破盾+1！',
          en: '🌧 Weather [Rain]: Fire -22%, Water +35% (+1 break), Rally Heal +20%, Dispel +1 break!',
          ko: '🌧 전장 날씨 【폭우】: 화공 -22% · 수계 +35%(파방+1) · 격려 회복 +20% · 파책 파방+1!'
        },
        '濃霧': {
          ja: '🌫 戦場天候【濃霧】：計策威力-12%・高士気突撃率+12%・暴撃ダメ+15%！',
          en: '🌫 Weather [Fog]: Tactics -12%, High-Morale Charge +12% & Crit DMG +15%!',
          ko: '🌫 전장 날씨 【짙은 안개】: 계책 -12% · 고사기 돌격률 +12% · 치명 피해 +15%!'
        },
        '強風': {
          ja: '🌪 戦場天候【強風】：火計威力+25%・火計追加破盾+1（火勢強化）！',
          en: '🌪 Weather [Gale]: Fire DMG +25% & Fire Attack +1 extra Shield Break!',
          ko: '🌪 전장 날씨 【강풍】: 화공 위력 +25% · 화공 추가 파방 +1!'
        }
      };
      return wMap[m[2]] || {
        ja: `${m[1]} 戦場天候【${m[2]}】：通常倍率！`,
        en: `${m[1]} Weather [${m[2]}]: Standard combat rates!`,
        ko: `${m[1]} 전장 날씨 【${m[2]}】: 표준 전투 배율!`
      };
    }],
    [/^🌊 【(.+?)】震盪波橫掃全軍（全體損兵 (\d+)%，固守減半）！$/, (m) => ({
      ja: `🌊 【${m[1]}】の衝撃波が全軍を襲う（全体HP -${m[2]}%、固守で半減）！`,
      en: `🌊 [${m[1]}] unleashes a Battlefield Shockwave (-${m[2]}% max HP to all allies, halved by Guard)!`,
      ko: `🌊 【${m[1]}】 충격파가 전군을 강타 (전체 최대 병력 -${m[2]}%, 고수 시 반감)!`
    })],
    [/^🚩 【(.+?)】重整陣勢，再次展開【(.+?)】！$/, (m) => ({
      ja: `🚩 【${m[1]}】が陣を立て直し、【${m[2]}】を再展開！`,
      en: `🚩 [${m[1]}] rallies the line and re-deploys [${m[2]}]!`,
      ko: `🚩 【${m[1]}】 진형을 재정비해 【${m[2]}】 재전개!`
    })],
    // v55：v54 本能火種與三大名戰役事件關／事件重演四語完整模板（零殘留中字）
    [/^🔥 戰役事件關【(.+?)】開打！.*$/, (m) => ({
      ja: `🔥 戦役イベント戦【${m[1]}】開戦！本能の火種と専用条件を活かして一気に突破せよ！`,
      en: `🔥 Campaign Event [${m[1]}] begins! Ignite Instinct Sparks and exploit the event rule to win!`,
      ko: `🔥 전역 이벤트전 【${m[1]}】 개전! 본능 불씨와 전용 승리 조건으로 일거에 돌파하라!`
    })],
    [/^🔁 戰役事件重演【(.+?)】開打！.*$/, (m) => ({
      ja: `🔁 戦役イベント再演【${m[1]}】開始！（演武模擬・本編セーブ／兵力無影響）`,
      en: `🔁 Event Replay [${m[1]}] begins! (Simulated drill — main save & party untouched)`,
      ko: `🔁 전역 이벤트 재연 【${m[1]}】 개전! (연무 시뮬레이션 · 메인 세이브 무영향)`
    })],
    [/^🔥【函谷事件關】.*$/, {
      ja: '🔥【函谷イベント戦】5ターン以内に【魏攻城井闌】を焼却せよ！火攻・火油・本能点火は 1.8× 炎上ダメージ！',
      en: '🔥 [Hangu Event] Destroy the Wei Siege Tower within 5 rounds! Fire, Siege Oil & Sparks deal 1.8× burn DMG!',
      ko: '🔥 [함곡 이벤트전] 5턴 내 위 공성 정란을 불태우면 즉시 승리! 화공·화유·본능 점화는 1.8× 화염 피해!'
    }],
    [/^🥷【鄴城事件關】.*$/, {
      ja: '🥷【鄴城イベント戦】4ターン以内に後衛の【趙輜重隊長】を斬首すれば即時勝利！楚水や火計・本能点火を活用せよ！',
      en: '🥷 [Ye Night Raid] Slay the backline Zhao Supply Capt. within 4 rounds! Aim auto-locks target (click any foe to switch).',
      ko: '🥷 [업성 이벤트전] 4턴 내 후열 조 치중대장을 처치하면 즉시 승리! 자동 조준됨(다른 적 클릭 시 전환 가능).'
    }],
    [/^🩸【朱海事件關】.*$/, {
      ja: '🩸【朱海イベント戦】兵糧禁止・6ターン以内に全滅せよ！背水覚醒で毎ターン攻撃 +8%・士気下限 75！',
      en: '🩸 [Shukai Awakening] Rations banned all battle! Wipe all foes in 6 rounds. Awakening +8% ATK/turn & Morale floor 75!',
      ko: '🩸 [주해 이벤트전] 전 턴 군량 금지! 6턴 내 적 전멸 시 승리. 매 턴 각성 공격 +8% · 사기 하한 75 유지!'
    }],
    [/^🩸【飛信背水覺醒】第 (\d+) 回合：全軍普攻累積 \+(\d+)%（士氣鎖定 ≥(\d+)）！$/, (m) => ({
      ja: `🩸【飛信背水覚醒】第 ${m[1]} ターン：全軍通常攻撃累計 +${m[2]}%（士気下限 ≥${m[3]}）！`,
      en: `🩸 [Hi Shin Awakening] Turn ${m[1]}: All allies' strike ATK +${m[2]}% total (Morale floor ≥${m[3]})!`,
      ko: `🩸 [비신 배수 각성] ${m[1]}턴: 아군 전체 일반 공격 누적 +${m[2]}% (사기 하한 ≥${m[3]})!`
    })],
    [/^🩸 朱海戰役事件【斷糧背水】生效中.*$/, {
      ja: '🩸 朱海イベント【断糧背水】発動中：本戦は全ターン兵糧禁止（激励・固守・覚醒で突破せよ）！',
      en: '🩸 Shukai [Starvation Stand] active: Rations banned for the entire battle (use Rally, Guard & Awakening)!',
      ko: '🩸 주해 이벤트 【단량 배수】 발동 중: 이번 전투 전체 군량 금지 (격려·고수·각성으로 돌파)!'
    }],
    [/^⏳ 今日試煉詞條【絕糧背水】生效中.*$/, {
      ja: '⏳ 日替試練【絶糧背水】発動中：本戦は全ターン兵糧禁止！',
      en: '⏳ Daily Trial [Starvation Stand] active: Rations banned for the entire battle!',
      ko: '⏳ 일일 시련 【절량 배수】 발동 중: 이번 전투 전체 군량 금지!'
    }],
    [/^🔥【攻城井闌焚毀】.*$/, {
      ja: '🔥【攻城井闌炎上】巨塔が崩れ落ち、護衛軍が総崩れ！飛信隊の電撃勝利！',
      en: '🔥 [Siege Tower Burned] The towering machine collapses and the escort routs — instant Hi Shin victory!',
      ko: '🔥 [공성 정란 소각] 거대한 정란이 무너지며 호위군이 궤산! 비신대 속전 승리!'
    }],
    [/^🥷【輜重隊長伏誅】.*$/, {
      ja: '🥷【輜重隊長討死】趙軍糧隊は指揮を失い逃走、夜襲断糧が大成功！',
      en: '🥷 [Supply Capt. Slain] The Zhao convoy scatters in panic — Night Supply Raid succeeds!',
      ko: '🥷 [치중대장 토벌] 조군 보급대가 지휘를 잃고 도주! 야습 단량 대성공!'
    }],
    [/^(🔥|🌪|🛡)【本能火種・(.+?)】戰機浮現(（敵將二階狂怒露破綻！）)?！手操【(.+?)】即可點火破局（本回合有效）！$/, (m) => {
      const hintMap = {
        '斬將破綻': { ja: '前衛単攻／鶴翼・白馬陣', en: 'Front Attack / Crane Wing / White Horse', ko: '전열 공격 / 학익·백마진' },
        '奇策焚陣': { ja: '火計・水計・解策計', en: 'Fire / Water / Dispel Tactic', ko: '화계·수계·파책계 시전' },
        '鐵壁逆撲': { ja: '固守／魚鱗陣で迎撃', en: 'Guard / Fish-Scale Counter', ko: '고수 / 어린진 방어' }
      };
      const hm = hintMap[m[2]];
      return {
        ja: `${m[1]}【本能の火種・${m[2]}】戦機到来${m[3] ? '（敵将二段階狂怒の隙！）' : ''}！手動で【${hm ? hm.ja : m[4]}】を発動し点火せよ（本ターン有効）！`,
        en: `${m[1]} [Instinct Spark · ${m[2]}] Opening appeared${m[3] ? ' (Boss Phase 2 gap!)' : ''}! Manually trigger [${hm ? hm.en : m[4]}] this turn to ignite!`,
        ko: `${m[1]} [본능 불씨 · ${m[2]}] 전기 포착${m[3] ? ' (보스 2단계 광분 빈틈!)' : ''}! 수동으로 [${hm ? hm.ko : m[4]}] 실행 시 점화(이번 턴 한정)!`
      };
    }],
    [/^🔥【本能點火・全軍追擊】(.+?) 點燃戰機（全軍士氣 \+(\d+)），(.+?) 順勢衝鋒追斬 (.+?)！$/, (m) => ({
      ja: `🔥【本能点火・全軍追撃】${m[1]}が戦機を点火（全軍士気 +${m[2]}）、${m[3]}が${m[4]}へ追撃斬！`,
      en: `🔥 [Spark Ignited · Follow-Up] ${m[1]} ignites the opening (Team Morale +${m[2]}); ${m[3]} charges in to strike ${m[4]}!`,
      ko: `🔥 [본능 점화 · 전군 추격] ${m[1]} 전기 점화(아군 사기 +${m[2]}), ${m[3]}이(가) ${m[4]}에게 추격 참격!`
    })],
    [/^🔥【本能點火・斬將破綻】(.+?) 點燃戰機破敵，全軍士氣 \+(\d+)！$/, (m) => ({
      ja: `🔥【本能点火・斬将破綻】${m[1]}が戦機を点火、全軍士気 +${m[2]}！`,
      en: `🔥 [Spark Ignited · Strike Opening] ${m[1]} ignites the opening — all allies gain +${m[2]} Morale!`,
      ko: `🔥 [본능 점화 · 참장 파탄] ${m[1]} 전기 점화! 아군 전체 사기 +${m[2]}!`
    })],
    [/^🌪【本能點火・奇策焚陣】返還 (\d+) SP（目前 (\d+)\/(\d+)）！餘波濺射 (\d+) 隊敵軍（約 -(\d+) 傷・敵全體士氣 -(\d+)）！$/, (m) => ({
      ja: `🌪【本能点火・奇策焚陣】SP +${m[1]} 返還（${m[2]}/${m[3]}）！余波が敵 ${m[4]} 隊へ波及（約 -${m[5]}・敵士気 -${m[6]}）！`,
      en: `🌪 [Spark Ignited · Tactic Blaze] Refunded ${m[1]} SP (${m[2]}/${m[3]})! Shockwave splashes ${m[4]} foes (~${m[5]} dmg · Enemy Morale -${m[6]})!`,
      ko: `🌪 [본능 점화 · 기책 분진] ${m[1]} SP 반환(${m[2]}/${m[3]})! 여파가 적 ${m[4]}부대 타격(약 -${m[5]} · 적 사기 -${m[6]})!`
    })],
    [/^🛡【本能點火・鐵壁逆撲】(.+?) 抓準戰機！本回合全軍受擊 -(\d+)%、軍氣 \+(\d+)%(?:，反震 (.+?) -(\d+)（破盾\+(\d+)）)?！$/, (m) => ({
      ja: `🛡【本能点火・鉄壁逆襲】${m[1]}が戦機を掴む！本ターン被ダメ -${m[2]}%・軍気 +${m[3]}%${m[4] ? `、${m[4]}へ反撃 -${m[5]}（盾削+${m[6]}）` : ''}！`,
      en: `🛡 [Spark Ignited · Ironwall Counter] ${m[1]} seizes the moment! Team DMG taken -${m[2]}%, Gauge +${m[3]}%${m[4] ? `, counter-striking ${m[4]} for -${m[5]} (Break +${m[6]})` : ''}!`,
      ko: `🛡 [본능 점화 · 철벽 역습] ${m[1]} 전기 포착! 이번 턴 피격 -${m[2]}% · 군기 +${m[3]}%${m[4] ? `, ${m[4]}에게 반격 -${m[5]} (파방+${m[6]})` : ''}!`
    })],
    [/^⏳ 未能在 5 回合內焚毀魏軍攻城井闌.*$/, {
      ja: '⏳ 5ターン以内に攻城井闌を破壊できず撤退しました。火攻・破城火油と本能点火を合わせて再挑戦しよう！',
      en: '⏳ The Siege Tower survived 5 rounds. Regroup and combine Fire Attack, Siege Oil & Instinct Sparks!',
      ko: '⏳ 5턴 내 공성 정란을 파괴하지 못해 철수했습니다. 화공·파성 화유와 본능 점화를 조합해 재도전하세요!'
    }],
    [/^⏳ 超過 4 回合，趙軍輜重隊長已率糧車脫逃.*$/, {
      ja: '⏳ 4ターンを超過し輜重隊長が逃亡しました。陣容を整えて再度夜襲を仕掛けよう！',
      en: '⏳ After 4 rounds the Supply Captain escaped with the convoy. Regroup and strike the backline faster!',
      ko: '⏳ 4턴이 지나 치중대장이 도주했습니다. 진형을 정비하고 후열을 집중 타격해 재도전하세요!'
    }],
    [/^⏳ 超過 6 回合仍未全殲趙右翼精銳.*$/, {
      ja: '⏳ 6ターン以内に趙右翼を殲滅できず撤退しました。激励・固守と覚醒火力を合わせて再挑戦しよう！',
      en: '⏳ Unable to wipe the Zhao flank within 6 rounds. Combine Guard, Rally & Awakening stacks to break through!',
      ko: '⏳ 6턴 내 조 우익을 전멸시키지 못해 철수했습니다. 고수·격려와 각성 화력을 조합해 재도전하세요!'
    }],
    [/^⏳ 超過 5 回合仍未逼退龐煖夜襲分身.*$/, {
      ja: '⏳ 5ターン以内に龐煖夜襲分身を撃退できず撤退しました。開戦時の本能点火で3層盾を一気に砕こう！',
      en: '⏳ Failed to repel Houken Raider within 5 rounds. Regroup and ignite the opening Strike Spark to shatter his 3-layer shield!',
      ko: '⏳ 5턴 내 방난 야습 분신을 격퇴하지 못해 철수했습니다. 개전 본능 점화로 3층 방패를 빠르게 깨뜨려 보세요!'
    }],
    [/^⏳ 超過 5 回合仍未擊破後排八卦陣眼.*$/, {
      ja: '⏳ 5ターン以内に後衛の八卦陣眼を撃破できず撤退しました。開戦の奇策点火と火攻・水計で陣眼を貫こう！',
      en: '⏳ Failed to shatter the Bagua Core within 5 rounds. Regroup and blast the backline Core with Tactics and the opening Tactic Spark!',
      ko: '⏳ 5턴 내 팔괘 진안을 깨뜨리지 못해 철수했습니다. 개전 기책 점화와 화공·수계로 후열 진안을 집중 타격하세요!'
    }],
    [/^⚡【武神夜襲事件關】.*$/, {
      ja: '⚡【武神夜襲イベント戦】5ターン以内に【龐煖夜襲分身】（3層覇体盾）を撃退せよ！開戦即「斬将破綻」火種発生、点火で 1.5×＆追加破盾 +2！',
      en: '⚡ [Bushin Night Raid] Repel Houken Raider (3-layer Bushin Shield) in 5 rounds! Starts with Strike Spark: igniting deals 1.5× DMG & +2 extra Shield Break!',
      ko: '⚡ [무신 야습 이벤트전] 5턴 내 전열 방난 야습 분신(3층 패체 방패)을 격퇴하면 승리! 개전 시 참장 파탄 화종 발동, 점화 시 1.5× 피해 및 추가 파방 +2!'
    }],
    [/^🌀【李牧八卦陣事件關】.*$/, {
      ja: '🌀【李牧八卦陣イベント戦】5ターン以内に後衛の【八卦陣眼軍師】を討て（開戦SP+20＆奇策火種）！火攻・水計で陣眼へ 1.65× 破陣ダメージ！',
      en: '🌀 [Riboku Bagua Array] Defeat the backline Bagua Core Tactician in 5 rounds (+20 SP & Tactic Spark on R1)! Tactics deal 1.65× DMG to the Core!',
      ko: '🌀 [이목 팔괘진 이벤트전] 5턴 내 후열 팔괘 진안 책사를 격파하면 승리(개전 SP+20 & 기책 화종)! 화공·수계 책략이 진안에 1.65× 피해!'
    }],
    // v58：補齊 ShareCard 戰報亮點 7 類記錄句型（確保切換語言或跨局產卡 EN/KO/JA 零中文殘留）
    [/^(.+?) 點燃【(.+?)】$/, (m) => ({
      ja: `${m[1]} が【${m[2]}】を点火`,
      en: `${m[1]} ignited [${m[2]}]`,
      ko: `${m[1]} 【${m[2]}】 점화`
    })],
    [/^(.+?) 擊碎鐵壁護盾$/, (m) => ({
      ja: `${m[1]} が鉄壁盾を粉砕`,
      en: `${m[1]} shattered Ironwall Shield`,
      ko: `${m[1]} 철벽 방패 파괴`
    })],
    [/^(.+?) 斷招 (.+)$/, (m) => ({
      ja: `${m[1]} が ${m[2]} の技を中断`,
      en: `${m[1]} interrupted ${m[2]}`,
      ko: `${m[1]} ${m[2]} 기술 차단`
    })],
    [/^(.+?) 完美一閃 (.+?) \((-\d+)\)$/, (m) => ({
      ja: `${m[1]} 黄金一閃 ${m[2]} (${m[3]})`,
      en: `${m[1]} Golden Flash ${m[2]} (${m[3]})`,
      ko: `${m[1]} 황금 일섬 ${m[2]} (${m[3]})`
    })],
    [/^(.+?) 見切反震 (.+?) \((-\d+)\)$/, (m) => ({
      ja: `${m[1]} 見切り反撃 ${m[2]} (${m[3]})`,
      en: `${m[1]} Parry Counter ${m[2]} (${m[3]})`,
      ko: `${m[1]} 간파 반격 ${m[2]} (${m[3]})`
    })],
    [/^(.+?) 戰場裝死反刺 (.+?) \((-\d+)\)$/, (m) => ({
      ja: `${m[1]} 死んだふり反撃 ${m[2]} (${m[3]})`,
      en: `${m[1]} Feign-Death Counter ${m[2]} (${m[3]})`,
      ko: `${m[1]} 죽은 척 반격 ${m[2]} (${m[3]})`
    })],
    [/^(.+?) 側翼夾擊 (.+?) \((-\d+)\)$/, (m) => ({
      ja: `${m[1]} 側面挟撃 ${m[2]} (${m[3]})`,
      en: `${m[1]} Flank Pincer ${m[2]} (${m[3]})`,
      ko: `${m[1]} 측면 협공 ${m[2]} (${m[3]})`
    })],
    // v59：軍師錦囊＆六將終局討伐戰報規則（4 語零中字殘留）
    [/^(.+?) 施展錦囊【(.+?)】$/, (m) => ({
      ja: `${m[1]} が錦嚢【${m[2]}】を発動`,
      en: `${m[1]} activated Stratagem [${m[2]}]`,
      ko: `${m[1]} 금낭 【${m[2]}】 발동`
    })],
    [/^📜【軍師錦囊・戰機點火令】(.+?) 看破戰局，免費召喚本回合本能火種！全軍士氣 \+(\d+)・SP \+(\d+)（不耗行動）！$/, (m) => ({
      ja: `📜【軍師錦嚢・戦機点火令】${m[1]}が戦局を見切り本能火種を強制出現！全軍士気 +${m[2]}・SP +${m[3]}（行動消費なし）！`,
      en: `📜 [Stratagem · Spark Signal] ${m[1]} spawns an Instinct Spark! Team Morale +${m[2]} & +${m[3]} SP (Free Action)!`,
      ko: `📜 [군사 금낭 · 전기 점화령] ${m[1]} 본능 불씨 즉시 소환! 아군 사기 +${m[2]} · SP +${m[3]} (행동 미소모)!`
    })],
    [/^📜【軍師錦囊・戰機點火令】(.+?) 把握火種良機！全軍回血 (\d+)・士氣 \+(\d+)・SP \+(\d+)（不耗行動）！$/, (m) => ({
      ja: `📜【軍師錦嚢・戦機点火令】${m[1]}が戦機を活かす！全軍回復 ${m[2]}・士気 +${m[3]}・SP +${m[4]}（行動消費なし）！`,
      en: `📜 [Stratagem · Spark Signal] ${m[1]} seizes the spark! Team healed ${m[2]} HP, Morale +${m[3]}, +${m[4]} SP (Free Action)!`,
      ko: `📜 [군사 금낭 · 전기 점화령] ${m[1]} 전기 활용! 전원 회복 ${m[2]} · 사기 +${m[3]} · SP +${m[4]} (행동 미소모)!`
    })],
    [/^📜【軍師錦囊・巫舞凝神訣】(.+?) 定神點穴！.*$/, (m) => ({
      ja: `📜【軍師錦嚢・巫舞凝神訣】${m[1]}が精神統一！本ターン八卦偏向無効・一閃+260ms・単攻+18%＆突撃+30%（行動消費なし）！`,
      en: `📜 [Stratagem · Shiyuu Focus] ${m[1]} sharpens focus! Bypass Bagua deflect, +260ms QTE, +18% ATK & +30% Charge this turn (Free)!`,
      ko: `📜 [군사 금낭 · 무무 응신결] ${m[1]} 정신 집중! 이번 턴 팔괘 편향 무시 · 일섬+260ms · 공격+18% & 돌격+30% (무료)!`
    })],
    [/^📜【軍師錦囊・連環變陣策】(.+?) 調度兵站！本回合無限免費變陣、軍氣 \+(\d+)%、前排回血 (\d+)、全軍士氣穩至 85\+（不耗行動）！$/, (m) => ({
      ja: `📜【軍師錦嚢・連環変陣策】${m[1]}が兵站を掌握！本ターン陣形切替無制限・軍気 +${m[2]}%・前衛回復 ${m[3]}・士気 85+（行動消費なし）！`,
      en: `📜 [Stratagem · Fluid Logistics] ${m[1]} rallies supply lines! Free Formation shifts, Gauge +${m[2]}%, Front healed ${m[3]}, Morale ≥85 (Free)!`,
      ko: `📜 [군사 금낭 · 연환 변진책] ${m[1]} 병참 지휘! 이번 턴 진형 전환 무제한 · 군기 +${m[2]}% · 전열 회복 ${m[3]} · 사기 85+ (무료)!`
    })],
    [/^📜【軍師錦囊・怪鳥大軍令】(.+?) 威震全場(?:，一聲震碎敵軍【(.+?)】)?！全敵士氣 -(\d+)(?:・護盾 -(\d+) 層)?，本回合我軍武力攻擊 \+20%（不耗行動）！$/, (m) => ({
      ja: `📜【軍師錦嚢・怪鳥大軍令】${m[1]}の咆哮${m[2] ? `で敵【${m[2]}】を粉砕` : ''}！敵全体士気 -${m[3]}${m[4] ? `・盾 -${m[4]}層` : ''}、本ターン物理攻撃 +20%（行動消費なし）！`,
      en: `📜 [Stratagem · Great General Roar] ${m[1]} shakes the field${m[2] ? `, shattering [${m[2]}]` : ''}! All foes Morale -${m[3]}${m[4] ? ` & Shield -${m[4]}` : ''}, Team ATK +20% (Free)!`,
      ko: `📜 [군사 금낭 · 괴조 대군령] ${m[1]}의 포효${m[2] ? `로 적 [${m[2]}] 파괴` : ''}! 적 전체 사기 -${m[3]}${m[4] ? ` · 방패 -${m[4]}층` : ''}, 이번 턴 공격 +20% (무료)!`
    })],
    [/^👑 六將終局討伐【(.+?)】開戰！本隊真・Lv\.(\d+) 全暗寶＋雙主槽出擊(?:（敵布【(.+?)】）)?——.*$/, (m) => ({
      ja: `👑 六将終局討伐【${m[1]}】開戦！真・本隊 Lv.${m[2]} 全暗宝＆主枠2槽出陣${m[3] ? `（敵陣【${m[3]}】）` : ''}——軍師錦嚢と本能点火で討て！`,
      en: `👑 Six Generals Endgame [${m[1]}] Start! True Lv.${m[2]} squad with all Relics & 2 Master Slots${m[3] ? ` (Enemy [${m[3]}])` : ''} — unleash Stratagems & Sparks!`,
      ko: `👑 육장 종국 토벌 [${m[1]}] 개전! 진 본대 Lv.${m[2]} 전체 비보·주슬롯 출진${m[3] ? ` (적 진형 [${m[3]}])` : ''} — 군사 금낭과 본능 점화로 돌파하세요!`
    })],
    [/^👑 六將終局討伐大勝！【(.+?)】(首通制霸|再戰凱旋)（軍功 \+(\d+)・目前 Lv\.(\d+)・進度 (\d+)\/(\d+)）！$/, (m) => ({
      ja: `👑 六将終局討伐制覇！【${m[1]}】${m[2] === '首通制霸' ? '初回制覇' : '再戦凱旋'}（EXP +${m[3]}・現在 Lv.${m[4]}・${m[5]}/${m[6]}）！`,
      en: `👑 Six Generals Victory! [${m[1]}] ${m[2] === '首通制霸' ? 'First Clear' : 'Cleared'} (+${m[3]} EXP · Lv.${m[4]} · ${m[5]}/${m[6]})!`,
      ko: `👑 육장 종국 토벌 승리! [${m[1]}] ${m[2] === '首通制霸' ? '최초 제패' : '재전 승리'} (+${m[3]} EXP · Lv.${m[4]} · ${m[5]}/${m[6]})!`
    })],
    [/^👑 六將終局討伐暫挫！.*$/, {
      ja: '👑 六将終局討伐は一時撤退！本編の兵力とセーブは無傷、流派と軍師錦嚢を見直して再戦しよう！',
      en: '👑 Six Generals Trial halted — main party & save remain 100% intact. Swap presets or stratagem and retry anytime!',
      ko: '👑 육장 종국 토벌 일시 후퇴 — 메인 병력과 세이브는 완전 안전합니다. 유파와 군사 금낭을 조정해 재도전하세요!'
    }],
    [/^🤝 好友軍團非同步切磋開戰！對手碼【([A-Z0-9]+)】（(.+?)）— 勝敗完全不影響主線存檔！$/, (m) => ({
      ja: `🤝 フレンド軍団非同期模擬戦開戦！対戦コード【${m[1]}】（${m[2]}）— 本編セーブ影響なし！`,
      en: `🤝 Friend Squad Async Spar Start! Rival Code [${m[1]}] (${m[2]}) — Zero impact on main save!`,
      ko: `🤝 친구 군단 비동기 대련 개전! 상대 코드 【${m[1]}】 (${m[2]}) — 메인 세이브 무영향!`
    })],
    [/^🔁 事件重演大勝！以 (\d+) 回合重破【(.+?)】（演武模擬・不影響主線存檔）！$/, (m) => ({
      ja: `🔁 イベント再演大勝！${m[1]}ターンで【${m[2]}】を再突破（演武模擬・本編セーブ無影響）！`,
      en: `🔁 Event Replay Victory! Cleared [${m[2]}] in R.${m[1]} (Simulated drill — main save untouched)!`,
      ko: `🔁 이벤트 재연 대승! ${m[1]}턴 만에 【${m[2]}】 재돌파 (연무 시뮬레이션 · 메인 세이브 무영향)!`
    })],
    [/^🔁 事件重演結束！主線存檔與兵力完整還原，隨時可再演武挑戰！$/, {
      ja: '🔁 イベント再演終了！本編セーブと兵力は完全復元、いつでも再挑戦できます！',
      en: '🔁 Event Replay ended! Main save & party state fully restored — replay anytime!',
      ko: '🔁 이벤트 재연 종료! 메인 세이브와 병력이 완전 복원되었으며 언제든 재도전 가능합니다!'
    }],
    [/^🔥 下戰享「函谷焚塔餘威」（開戰士氣 \+(\d+)・軍氣 \+(\d+)%）！$/, (m) => ({
      ja: `🔥 次戦「函谷焚塔余威」発動（開戦士気 +${m[1]}・軍気 +${m[2]}%）！`,
      en: `🔥 Next battle gains [Hangu Scorch Afterglow] (Start Morale +${m[1]} · Gauge +${m[2]}%)!`,
      ko: `🔥 다음 전투 「함곡 분탑 여위」 부여 (개전 사기 +${m[1]} · 군기 +${m[2]}%)!`
    })],
    [/^⚡ 下戰享「破武餘威」（開戰士氣 \+(\d+)・軍氣 \+(\d+)%・SP 全滿）！$/, (m) => ({
      ja: `⚡ 次戦「破武余威」発動（開戦士気 +${m[1]}・軍気 +${m[2]}%・SP全快）！`,
      en: `⚡ Next battle gains [Bushin Breaker Ward] (Start Morale +${m[1]} · Gauge +${m[2]}% · Full SP)!`,
      ko: `⚡ 다음 전투 「파무 여위」 부여 (개전 사기 +${m[1]} · 군기 +${m[2]}% · SP 최대)!`
    })],
    [/^🌀 下戰享「破陣先機」（開戰士氣 \+(\d+)・軍氣 \+(\d+)%・SP 全滿）！$/, (m) => ({
      ja: `🌀 次戦「破陣先機」発動（開戦士気 +${m[1]}・軍気 +${m[2]}%・SP全快）！`,
      en: `🌀 Next battle gains [Bagua Break Edge] (Start Morale +${m[1]} · Gauge +${m[2]}% · Full SP)!`,
      ko: `🌀 다음 전투 「파진 선기」 부여 (개전 사기 +${m[1]} · 군기 +${m[2]}% · SP 최대)!`
    })],
    [/^🥷 截獲趙軍軍糧 \+(\d+)（持有 (\d+)\/(\d+)）！$/, (m) => ({
      ja: `🥷 趙軍兵糧 +${m[1]} 奪取（所持 ${m[2]}/${m[3]}）！`,
      en: `🥷 Seized Zhao Rations +${m[1]} (Held ${m[2]}/${m[3]})!`,
      ko: `🥷 조군 군량 +${m[1]} 노획 (보유 ${m[2]}/${m[3]})!`
    })],
    [/^🥷 截獲趙軍糧車（軍糧已滿 (\d+)\/(\d+)）！$/, (m) => ({
      ja: `🥷 趙軍糧車を奪取（兵糧上限 ${m[1]}/${m[2]}）！`,
      en: `🥷 Seized Zhao supply wagons (Rations at cap ${m[1]}/${m[2]})!`,
      ko: `🥷 조군 보급 수레 노획 (군량 상한 ${m[1]}/${m[2]})!`
    })]
  ];

  for (let i = 0; i < rules.length; i += 1) {
    const [rx, tpl] = rules[i];
    const match = t.match(rx);
    if (match) {
      const resolved = typeof tpl === 'function' ? tpl(match) : tpl;
      if (resolved && resolved[l]) {
        t = resolved[l];
        break;
      }
    }
  }

  // 2. Translate inline combat modifier tags AFTER structured sentences matched
  const inlineNotes = {
    ja: [
      ['🔥本能點火×', '🔥本能点火×'], ['🔥易燃井闌×', '🔥炎上井闌×'], ['⚡破武霸體×', '⚡破覇×'], ['🌀破陣奇策×', '🌀破陣計×'], ['🩸背水覺醒+', '🩸背水覚醒+'], ['🌬巫舞凝神+18%', '🌬巫舞凝神+18%'], ['👑怪鳥大軍令+20%', '👑怪鳥大軍令+20%'], ['🔥本能點火', '🔥本能点火'],
      ['破防！護盾碎裂，接續攻擊全額命中', '破防！護盾砕裂、後続全額命中'],
      ['🌧暴雨洪流+35%・破盾+1', '🌧豪雨濁流+35%・盾破壊+1'], ['軍師奇謀+12%', '軍師奇謀+12%'], ['軍師威懾+8%', '軍師威圧+8%'],
      ['🔱破陣戰印+', '🔱破陣戦印+'], ['🔱智謀戰印+', '🔱智謀戦印+'], ['🔱鐵壁戰印-', '🔱鉄壁戦印-'], ['・回血+', '・回復+'],
      ['破盾！', '盾破壊！'], ['總攻×0.8', '総攻×0.8'], ['破防全額', '破防全額'], ['護盾-64%', '護盾-64%'], ['護盾-56%', '護盾-56%'], ['護盾-45%', '護盾-45%'], ['護盾-48%', '護盾-48%'], ['護盾-52%', '護盾-52%'],
      ['護盾-60%', '護盾-60%'], ['護盾-50%', '護盾-50%'], ['鐵壁護盾', '鉄壁護盾'], ['激昂護盾', '激昂護盾'],
      ['固守減傷-55%', '固守-55%'], ['固守-55%', '固守-55%'], ['固守減傷', '固守減傷'], ['🛡固守掩護', '🛡固守庇護'], ['🛡見切格擋-45%', '🛡見切り-45%'],
      ['格擋-20%', '防御-20%'], ['結陣回防-20%', '結陣回防-20%'], ['敵守備-20%', '敵守備-20%'], ['潰散×1.5', '潰散×1.5'],
      ['白馬破沖方', '白馬破衝方'], ['八卦偏斜×0.45', '八卦偏向×0.45'], ['鐵壁破防×', '鉄壁破防×'],
      ['低士氣×0.75', '低士気×0.75'], ['連斬×1.1', '連斬×1.1'], ['💞飛信雙璧+6%', '💞飛信双璧+6%'], ['💞鐵血老兵-4%', '💞鉄血老兵-4%'],
      ['👑無雙突擊+18%', '👑無双突撃+18%'], ['⚡軍神突擊+10%', '⚡軍神突撃+10%'], ['💢蓄力斬×1.8', '💢千人将強斬×1.8'],
      ['💢蓄力斬×1.65', '💢強斬×1.65'], ['⚡完美一閃×1.25', '⚡黄金一閃×1.25'],
      ['前+後夾擊×', '前後挟撃×'], ['前+後', '前後'],
      ['城關破盾+', '城関破盾+'], ['城關前排-', '城関前衛-'], ['密林火勢+', '密林火勢+'], ['原野騎陣+', '原野騎陣+'], ['峽谷後排+', '峡谷後衛+'],
      ['前排掩護-18%', '前衛掩護-18%'], ['前排+', '前衛+'], ['後排+', '後衛+'], ['高地+', '高地+'], ['破盾一擊', '破盾一撃'], ['鎖血破盾', '耐性上限破盾'], ['→碎裂', '→砕裂'],
      ['削盾-4', '盾削-4'], ['削盾-3', '盾削-3'], ['削盾-2', '盾削-2'], ['・剩', '・残'], ['擊', '撃'],
      ['火勢增強', '火勢増強'], ['雨勢減弱', '雨勢減弱'], ['強風助燃', '強風助燃'], ['霧中失準', '霧中減衰'],
      ['已行動減半', '行動済半減'], ['連攜增傷', '連携増強'], ['白馬陣二連', '白馬二連'],
      ['主將陣亡潰散+50%', '大将討死・潰散+50%'], ['軍氣+', '軍気+'], ['士氣+', '士気+'], ['士氣-', '士気-'], ['士氣 ', '士気 '],
      ['☀ 晴', '☀ 晴'], ['🌧 暴雨', '🌧 豪雨'], ['🌫 濃霧', '🌫 濃霧'], ['💨 強風', '💨 強風'],
      ['破盾+4', '破盾+4'], ['破盾+3', '破盾+3'], ['破盾+2', '破盾+2'], ['破盾+1', '破盾+1'], ['剩 ', '残'], [' 段', '段']
    ],
    en: [
      ['🔥本能點火×', '🔥Spark ×'], ['🔥易燃井闌×', '🔥Burn ×'], ['⚡破武霸體×', '⚡Bushin Break ×'], ['🌀破陣奇策×', '🌀Bagua Break ×'], ['🩸背水覺醒+', '🩸Awaken +'], ['🌬巫舞凝神+18%', '🌬Shiyuu Focus +18%'], ['👑怪鳥大軍令+20%', '👑Great Roar +20%'], ['🔥本能點火', '🔥Spark'],
      ['（友）', ' (Friend)'], ['好友軍團約戰', 'Friend Squad Spar'], ['約戰', 'VS'],
      ['破防！護盾碎裂，接續攻擊全額命中', 'SHIELD BROKEN! Full damage'],
      ['🌧暴雨洪流+35%・破盾+1', '🌧Rain Torrent +35% · Break +1'], ['軍師奇謀+12%', 'Strategist +12%'], ['軍師威懾+8%', 'Strategist +8%'],
      ['🔱破陣戰印+', '🔱Breaker Seal +'], ['🔱智謀戰印+', '🔱Tactician Seal +'], ['🔱鐵壁戰印-', '🔱Ironwall Seal -'], ['・回血+', ' · Heal +'],
      ['水淹七軍', 'Water Flood'], ['水計', 'Water Flood'], ['智復丹', 'SP Tonic'], ['招魂丹', 'Revive Pill'], ['破城火油', 'Siege Oil'],
      ['破盾！', 'Shield Break!'], ['總攻×0.8', 'All-Out ×0.8'], ['破防全額', 'BREAK Full DMG'],
      ['護盾-64%', 'Shield -64%'], ['護盾-60%', 'Shield -60%'], ['護盾-56%', 'Shield -56%'], ['護盾-52%', 'Shield -52%'], ['護盾-50%', 'Shield -50%'], ['護盾-48%', 'Shield -48%'], ['護盾-45%', 'Shield -45%'],
      ['鐵壁護盾', 'Iron Shield'], ['激昂護盾', 'Enraged Shield'],
      ['👑無雙突擊+18%', '👑Peerless +18%'], ['⚡軍神突擊+10%', '⚡War God +10%'], ['💢蓄力斬×1.8', '💢Grand Charge ×1.8'],
      ['💢蓄力斬×1.65', '💢Charge ×1.65'], ['⚡完美一閃×1.25', '⚡Golden Flash ×1.25'], ['連斬×1.1', 'Chain ×1.1'],
      ['💞飛信雙璧+6%', '💞Twin Blades +6%'], ['💞鐵血老兵-4%', '💞Iron Vets -4%'],
      ['固守減傷-55%', 'Guard -55%'], ['固守-55%', 'Guard -55%'], ['固守減傷', 'Guard'], ['🛡固守掩護', '🛡Guard Cover'], ['🛡見切格擋-45%', '🛡Deflect -45%'],
      ['格擋-20%', 'Block -20%'], ['結陣回防-20%', 'Fortify -20%'], ['敵守備-20%', 'Enemy Guard -20%'],
      ['潰散×1.5', 'Routed ×1.5'], ['白馬破沖方', 'White Horse Breaks Wedge'], ['八卦偏斜×0.45', 'Bagua Deflect ×0.45'],
      ['低士氣×0.75', 'Low Morale ×0.75'], ['鐵壁破防×', 'Break Bonus ×'],
      ['前+後夾擊×', 'Front+Back FLANK ×'], ['前+後', 'Front+Back '],
      ['前排掩護-18%', 'Front Cover -18%'], ['前排+', 'Front +'], ['後排+', 'Back +'], ['高地+', 'Hills +'], ['破盾一擊', 'Shield Break'], ['鎖血破盾', 'Cap-Break'], ['→碎裂', '→Shattered'],
      ['削盾-4', 'Shave -4'], ['削盾-3', 'Shave -3'], ['削盾-2', 'Shave -2'], ['・剩', ' · '], ['擊', ' left'],
      ['城關破盾+', 'Fort Break +'], ['城關前排-', 'Fort Front -'], ['密林火勢+', 'Forest Fire +'], ['原野騎陣+', 'Plains Cav +'], ['峽谷後排+', 'Canyon Back +'],
      ['暴擊', 'CRIT'], ['突擊', 'CHARGE'], ['夾擊', 'FLANK'], ['破防', 'BREAK'], ['弱點', 'WEAK'],
      ['火勢增強', 'Fire Boost'], ['雨勢減弱', 'Rain Dampened'], ['強風助燃', 'Gale Boost'], ['霧中失準', 'Fog Grazing'],
      ['已行動減半', 'Acted 50%'], ['連攜增傷', 'Bond Boost'], ['白馬陣二連', 'White Horse 2x'],
      ['主將陣亡潰散+50%', 'Routed +50%'], ['（剩 ', ' ('], [' 段）', ' hits left)'],
      ['☀ 晴', '☀ Clear'], ['🌧 暴雨', '🌧 Storm'], ['🌫 濃霧', '🌫 Fog'], ['💨 強風', '💨 Gale'],
      ['剩 ', ''], [' 段', ' hits left'], ['破盾+4', 'Break +4'], ['破盾+3', 'Break +3'], ['破盾+2', 'Break +2'], ['破盾+1', 'Break +1'],
      ['軍氣+', 'Gauge +'], ['士氣+', 'Morale +'], ['士氣-', 'Morale -'], ['士氣 ', 'Morale '], ['兵力', 'HP'], ['全滿', 'FULL']
    ],
    ko: [
      ['🔥本能點火×', '🔥본능점화×'], ['🔥易燃井闌×', '🔥가연정란×'], ['⚡破武霸體×', '⚡파무패체×'], ['🌀破陣奇策×', '🌀파진기책×'], ['🩸背水覺醒+', '🩸배수각성+'], ['🌬巫舞凝神+18%', '🌬무무응신+18%'], ['👑怪鳥大軍令+20%', '👑괴조군령+20%'], ['🔥本能點火', '🔥본능점화'],
      ['（友）', ' (친구)'], ['好友軍團約戰', '친구 군단 대련'], ['約戰', '대전'],
      ['破防！護盾碎裂，接續攻擊全額命中', '파방! 보호막 파괴, 후속 전액 피해'],
      ['🌧暴雨洪流+35%・破盾+1', '🌧폭우 격류+35%·방패파괴+1'], ['軍師奇謀+12%', '군사 기모+12%'], ['軍師威懾+8%', '군사 위압+8%'],
      ['🔱破陣戰印+', '🔱파진전인+'], ['🔱智謀戰印+', '🔱지모전인+'], ['🔱鐵壁戰印-', '🔱철벽전인-'], ['・回血+', '·회복+'],
      ['破盾！', '방패 파괴!'], ['總攻×0.8', '총공×0.8'], ['破防全額', '파방 전액'], ['護盾-64%', '보호막 -64%'], ['護盾-56%', '보호막 -56%'], ['護盾-45%', '보호막 -45%'], ['護盾-48%', '보호막 -48%'], ['護盾-52%', '보호막 -52%'],
      ['護盾-60%', '보호막 -60%'], ['護盾-50%', '보호막 -50%'], ['鐵壁護盾', '철벽 보호막'], ['激昂護盾', '격앙 보호막'],
      ['固守減傷-55%', '고수 -55%'], ['固守-55%', '고수 -55%'], ['固守減傷', '고수 감경'], ['🛡固守掩護', '🛡고수 엄호'], ['🛡見切格擋-45%', '🛡간파 방어-45%'],
      ['格擋-20%', '방어-20%'], ['結陣回防-20%', '진형 방어-20%'], ['敵守備-20%', '적 수비 -20%'], ['潰散×1.5', '궤산 ×1.5'],
      ['白馬破沖方', '백마진 충방 파훼'], ['八卦偏斜×0.45', '팔괘 편향 ×0.45'], ['鐵壁破防×', '파방 증폭×'],
      ['低士氣×0.75', '저사기 ×0.75'], ['連斬×1.1', '연참 ×1.1'], ['💞飛信雙璧+6%', '💞비신 쌍벽 +6%'], ['💞鐵血老兵-4%', '💞철혈 노병 -4%'],
      ['👑無雙突擊+18%', '👑무쌍 돌격+18%'], ['⚡軍神突擊+10%', '⚡군신 돌격+10%'], ['💢蓄力斬×1.8', '💢천인장 강격×1.8'],
      ['💢蓄力斬×1.65', '💢강격×1.65'], ['⚡完美一閃×1.25', '⚡황금 일섬×1.25'],
      ['前+後夾擊×', '전후 협공×'], ['前+後', '전후 '],
      ['城關破盾+', '성관 파방+'], ['城關前排-', '성관 전열-'], ['密林火勢+', '밀림 화세+'], ['原野騎陣+', '평원 기진+'], ['峽谷後排+', '협곡 후열+'],
      ['前排掩護-18%', '전열 엄호-18%'], ['前排+', '전열+'], ['後排+', '후열+'], ['高地+', '고지+'], ['破盾一擊', '파방 일격'], ['鎖血破盾', '상한 파방'], ['→碎裂', '→파괴'],
      ['削盾-4', '보호막-4'], ['削盾-3', '보호막-3'], ['削盾-2', '보호막-2'], ['・剩', '·잔'], ['擊', '타'],
      ['暴擊', '치명'], ['突擊', '돌격'], ['夾擊', '협공'], ['破防', '파방'], ['弱點', '약점'],
      ['火勢增強', '화세 강화'], ['雨勢減弱', '우천 약화'], ['強風助燃', '강풍 화력↑'], ['霧中失準', '안개 명중↓'],
      ['已行動減半', '행동완료 반감'], ['連攜增傷', '연계 증폭'], ['白馬陣二連', '백마진 2연격'],
      ['主將陣亡潰散+50%', '주장 전사 붕괴+50%'], ['（剩 ', ' (잔여 '], [' 段）', '단)'],
      ['☀ 晴', '☀ 맑음'], ['🌧 暴雨', '🌧 폭우'], ['🌫 濃霧', '🌫 짙은 안개'], ['💨 強風', '💨 강풍'],
      ['剩 ', '잔여 '], [' 段', '단'], ['破盾+4', '파방+4'], ['破盾+3', '파방+3'], ['破盾+2', '파방+2'], ['破盾+1', '파방+1'],
      ['軍氣+', '군기+'], ['士氣+', '사기+'], ['士氣-', '사기-'], ['士氣 ', '사기 '], ['兵力', '병력'], ['全滿', '가득']
    ]
  };
  const noteList = inlineNotes[l] || [];
  for (let i = 0; i < noteList.length; i += 1) {
    if (t.includes(noteList[i][0])) t = t.split(noteList[i][0]).join(noteList[i][1]);
  }

  // 3. Entity name replacement pass (allies, bosses, chapters, formations, tactics, relics)
  t = replaceV34Entities(t, l);

  // 4. Residual safety glossaries (EN & KO) + JA Shinjitai normalization so zero stray TC leaks
  if (l === 'en') {
    if (/[\u4e00-\u9fff]/.test(t)) {
      const fallbackPairs = [
        ['血戰狂怒！', 'Blood Fury! '], ['激昂護盾展開', 'Enraged Shield raised'],
        ['主力崩潰！', ' HQ collapsed! '], ['已討伐演練', 'Practice Rematch'], ['制霸', ' Clear'],
        ['童子兵', 'Story'], ['伍長', 'Standard'], ['千人將', 'Grand Gen'], ['標準', 'Standard'], ['體驗', 'Story'],
        ['隘口', ' Pass '], ['初陣', ' First Clash'], ['高地', 'Hills'],
        ['地形光環', 'Terrain Aura'], ['生效', 'Active'], ['傷害', ' dmg'], ['全額', ' Full'],
        ['軍功', 'EXP'], ['士氣', 'Morale'], ['兵力', 'HP'], ['全軍', 'All Allies'],
        ['我方', 'Allies'], ['敵方', 'Enemies'], ['回復', 'Recovers'], ['提升', 'Boosts'],
        ['破盾', 'Shield Break'], ['減傷', 'DMG Cut'], ['回合', 'Turn'], ['連戰', 'Waves'],
        ['第 ', 'No. '], ['波', ' Wave'], ['勝出', 'Wins'], ['勝利', 'Victory'], ['敗北', 'Defeat'],
        ['切磋', 'Spar'], ['旅將', 'Wanderer'], ['暗寶', 'Relics'], ['寶箱', 'Chest'],
        ['觸發', 'Triggers'], ['陣型', 'Formation'], ['護盾', 'Shield'], ['突擊', 'Charge'],
        ['計策', 'Tactic'], ['總攻擊', 'All-Out'], ['總攻', 'All-Out'], ['固守', 'Guard'], ['一騎討', 'Duel'],
        ['突破', 'Cleared'], ['擊破', 'Defeated'], ['退場', 'Down'], ['潰散', 'Routed'],
        ['開戰', 'Battle Start'], ['存檔', 'Save'], ['難度', 'Mode'], ['反擊', 'Counter'], ['點燃', 'Ignites'],
        ['進入', 'Entered '], ['安全區', 'Safe Zone'], ['高危伏兵帶', 'Ambush Zone'],
        ['軍師', 'Strategist'], ['行囊', 'Bag'], ['暴雨', 'Rain'], ['洪流', 'Torrent']
      ];
      for (let i = 0; i < fallbackPairs.length; i += 1) {
        if (t.includes(fallbackPairs[i][0])) t = t.split(fallbackPairs[i][0]).join(fallbackPairs[i][1]);
      }
    }
    const enPunct = [['・', ' · '], ['（', ' ('], ['）', ')'], ['【', '['], ['】', ']'], ['：', ': '], ['！', '!'], ['，', ', '], ['。', '.'], ['、', ', ']];
    for (let i = 0; i < enPunct.length; i += 1) {
      if (t.includes(enPunct[i][0])) t = t.split(enPunct[i][0]).join(enPunct[i][1]);
    }
  } else if (l === 'ko' && /[\u4e00-\u9fff]/.test(t)) {
    const koFallbackPairs = [
      ['血戰狂怒！', '혈전 광분! '], ['激昂護盾展開', '격앙 보호막 전개'],
      ['主力崩潰！', ' 본진 붕괴! '], ['已討伐演練', '토벌 완료 연습'], ['制霸', ' 제패'], ['初陣', ' 첫 출전'],
      ['地形光環', '지형 오라'], ['生效', '발동'], ['傷害', ' 피해'], ['全額', ' 전액'],
      ['軍功', '군공'], ['軍氣', '군기'], ['士氣', '사기'], ['兵力', '병력'], ['全軍', '아군 전체'],
      ['我方', '아군'], ['敵方', '적군'], ['回復', '회복'], ['提升', '상승'], ['恢復', '회복'],
      ['破盾', '방패 파괴'], ['破防', '파방'], ['減傷', '피해 감경'], ['回合', '턴'], ['連戰', '연전'],
      ['第 ', '제 '], ['波', '파'], ['勝出', '승리'], ['勝利', '승리'], ['敗北', '패배'],
      ['切磋', '대련'], ['旅將', '나그네 장수'], ['暗寶', '비보'], ['寶箱', '보물상자'],
      ['觸發', '발동'], ['陣型', '진형'], ['護盾', '보호막'], ['突擊', '돌격'],
      ['計策', '계책'], ['總攻擊', '총공격'], ['總攻', '총공'], ['固守', '고수'], ['一騎討', '일기토'],
      ['突破', '돌파'], ['擊破', '격파'], ['退場', '퇴장'], ['潰散', '궤산'], ['碎裂', '파괴'],
      ['開戰', '개전'], ['存檔', '저장'], ['難度', '난이도'], ['反擊', '반격'], ['續戰', '속전'], ['點燃', '점화'],
      ['進入', '진입 '], ['安全區', '안전 구역'], ['高危伏兵帶', '고위험 복병 지대'], ['緩衝', '보호'],
      ['軍師', '군사'], ['行囊', '배낭'], ['暴雨', '폭우'], ['洪流', '격류'], ['前排', '전열'], ['後排', '후열'],
      ['步', '보'], ['秒', '초'], ['段', '단'], ['層', '층'], ['點', '클릭']
    ];
    for (let i = 0; i < koFallbackPairs.length; i += 1) {
      if (t.includes(koFallbackPairs[i][0])) t = t.split(koFallbackPairs[i][0]).join(koFallbackPairs[i][1]);
    }
  } else if (l === 'ja') {
    const jaShinjitai = [
      ['鐵', '鉄'], ['關', '関'], ['氣', '気'], ['擊', '撃'], ['戰', '戦'], ['將', '将'],
      ['步', '歩'], ['續', '続'], ['點', '点'], ['勵', '励'], ['實', '実'], ['營', '営'],
      ['醫', '医'], ['縱', '縦'], ['莊', '荘'], ['吳', '呉'], ['萬', '万'], ['堯', '尭'],
      ['舍', '舎'], ['雙', '双'], ['覺', '覚'], ['劍', '剣'], ['銳', '鋭'], ['險', '険'],
      ['峽', '峡'], ['壓', '圧'], ['對', '対'], ['與', '与'], ['發', '発'], ['來', '来'],
      ['從', '従'], ['應', '応'], ['當', '当'], ['讓', '譲'], ['圓', '円'], ['聲', '声'],
      ['體', '体'], ['國', '国'], ['廣', '広'], ['歸', '帰'], ['會', '会'], ['經', '経'],
      ['總', '総'], ['數', '数'], ['獨', '独'], ['壞', '壊'], ['殘', '残'], ['亂', '乱'],
      ['變', '変'], ['傳', '伝'], ['轉', '転'], ['團', '団'], ['圖', '図'], ['龍', '竜'],
      ['寶', '宝'], ['條', '条'], ['榮', '栄'], ['樂', '楽'], ['歡', '歓'], ['圍', '囲'],
      ['邊', '辺'], ['遲', '遅'], ['隱', '隠'], ['雜', '雑'], ['靈', '霊'], ['餘', '余'],
      ['驅', '駆'], ['驗', '験'], ['齊', '斉'], ['碎', '砕'], ['據', '拠'], ['擇', '択'],
      ['擔', '担'], ['斷', '断'], ['盡', '尽'], ['禮', '礼'], ['稱', '称'], ['穩', '穏'],
      ['繪', '絵'], ['絕', '絶'], ['繼', '継'], ['舉', '挙'], ['舊', '旧'], ['處', '処'],
      ['號', '号'], ['裝', '装'], ['覽', '覧'], ['觀', '観'], ['觸', '触'], ['說', '説'],
      ['證', '証'], ['讚', '賛'], ['豐', '豊'], ['輕', '軽'], ['辭', '辞'], ['遙', '遥'],
      ['層', '層'], ['攜', '携']
    ];
    for (let i = 0; i < jaShinjitai.length; i += 1) {
      if (t.includes(jaShinjitai[i][0])) t = t.split(jaShinjitai[i][0]).join(jaShinjitai[i][1]);
    }
  }
  return t;
}


