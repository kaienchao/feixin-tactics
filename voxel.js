'use strict';
/* 吞食戰國：飛信傳 — 16-bit 高清體素精靈與我敵角色造型表 (v31) */
/* =======================================================================
   二、像素小圖示 SVG 與 8-bit 合成音效
   ======================================================================= */
const PIXEL_ICONS = {
  sword:  `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="11" y="2" width="3" height="3" fill="#ffd84d"/><rect x="9" y="4" width="3" height="3" fill="#e8eefc"/><rect x="7" y="6" width="3" height="3" fill="#e8eefc"/><rect x="5" y="8" width="3" height="3" fill="#cdd9f5"/><rect x="3" y="8" width="2" height="2" fill="#ffd84d"/><rect x="6" y="11" width="2" height="2" fill="#ffd84d"/><rect x="2" y="12" width="3" height="2" fill="#ff5454"/></svg>`,
  blade:  `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="12" y="1" width="2" height="4" fill="#4de3ff"/><rect x="10" y="4" width="2" height="4" fill="#e8f9ff"/><rect x="8" y="7" width="2" height="3" fill="#4de3ff"/><rect x="5" y="9" width="4" height="2" fill="#f0f4ff"/><rect x="3" y="11" width="3" height="3" fill="#2a86b5"/><rect x="2" y="4" width="4" height="2" fill="#ffffff"/></svg>`,
  shield: `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="2" width="10" height="8" fill="#639bff"/><rect x="4" y="3" width="8" height="6" fill="#24478f"/><rect x="7" y="3" width="2" height="8" fill="#ffd84d"/><rect x="4" y="5" width="8" height="2" fill="#ffd84d"/><rect x="5" y="10" width="6" height="3" fill="#639bff"/><rect x="7" y="13" width="2" height="2" fill="#639bff"/></svg>`,
  spear:  `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="11" y="1" width="3" height="3" fill="#f0f4ff"/><rect x="10" y="3" width="2" height="2" fill="#c7d5f0"/><rect x="8" y="5" width="2" height="2" fill="#d9944c"/><rect x="6" y="7" width="2" height="2" fill="#d9944c"/><rect x="4" y="9" width="2" height="2" fill="#d9944c"/><rect x="2" y="11" width="2" height="3" fill="#a8692c"/></svg>`,
  boss:   `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="2" width="2" height="4" fill="#ffd84d"/><rect x="12" y="2" width="2" height="4" fill="#ffd84d"/><rect x="4" y="4" width="8" height="6" fill="#d93848"/><rect x="5" y="6" width="2" height="2" fill="#ffd84d"/><rect x="9" y="6" width="2" height="2" fill="#ffd84d"/><rect x="3" y="10" width="10" height="4" fill="#8f212f"/><rect x="6" y="10" width="4" height="4" fill="#ffd84d"/></svg>`,
  heavy:  `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="5" fill="#9eaac4"/><rect x="5" y="4" width="6" height="2" fill="#2a3245"/><rect x="3" y="7" width="10" height="7" fill="#a8323e"/><rect x="5" y="8" width="6" height="5" fill="#6e1d26"/><rect x="7" y="8" width="2" height="5" fill="#d4dceb"/></svg>`,
  archer: `<svg class="unit-sprite" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="4" height="2" fill="#e09f4f"/><rect x="3" y="4" width="2" height="8" fill="#e09f4f"/><rect x="4" y="12" width="4" height="2" fill="#e09f4f"/><rect x="7" y="3" width="1" height="10" fill="#d6dfef"/><rect x="5" y="7" width="8" height="2" fill="#ff6b6b"/><rect x="12" y="6" width="2" height="4" fill="#ffd84d"/></svg>`
};

/* =======================================================================
   二之二、飛信隊六角獨立造型表 (allyRosterPresets) 與敵將單挑胸像表 (enemyDuelPresets)
   參考《王者天下》飛信隊輪廓：每名角色具備獨立體型比例、髮型／頭飾幾何、
   眼神與眉角斜度、披風／斗篷剪裁色塊與專屬武器剪影，絕不共用單一模板。
   ======================================================================= */
const allyRosterPresets = {
  shin: {
    id: 'shin',
    name: '信',
    shortName: '信',
    title: '飛信隊隊長',
    archetype: 'shin_vanguard',
    facing: -1,
    hairStyle: 'shinSpikyTopknot',
    cloakStyle: 'shinCrimsonCape',
    armorStyle: 'shinBlueLamellar',
    weaponStyle: 'shinLongsword',
    proportions: { headW: 2.08, headH: 3.53, shoulderW: 3.12, torsoW: 2.02, camScale: 10.9, originX: 0.42, originY: 1.34 },
    eyeStyle: {
      heightScale: 1.0,
      browTilt: 0.25,
      browThick: 0.22,
      irisGrad: ['#0f172a', '#1f3769', '#4177c9'],
      pupilColor: '#090e1a',
      catchlight: '#ffffff',
      subLight: 'rgba(205, 242, 255, 0.94)',
      mouthStyle: 'firm',
      cheekAlpha: 0.22,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(66, 136, 224, 0.28)', 'rgba(22, 42, 78, 0.12)'],
      slotBorder: 'rgba(77, 227, 255, 0.56)',
      slotBg: 'radial-gradient(circle at 50% 60%, #182a4a 0%, #070b14 84%)',
      slashMain: '#4de3ff',
      slashCore: '#fff5bd',
      silhouetteTint: 'rgba(130, 198, 255, 0.20)',
      skinFront: ['#fadac0', '#edc098', '#d49b70'],
      skinTop: ['#ffe7d1', '#f2c8a2'],
      skinSide: '#bf845a',
      hairFront: ['#2d3854', '#181e30', '#0e121f'],
      hairTop: ['#465880', '#202840'],
      hairSide: '#121726',
      cloakOuter: ['#ff4a57', '#cc1e2c', '#730d17'],
      cloakMid: ['#de2836', '#9e1420', '#5c0a12'],
      cloakDeep: ['#ad1724', '#6b0c16'],
      armorBase: ['#29559e', '#17366e', '#0d2047'],
      armorLame: ['#376bc2', '#1d4487', '#122b5c'],
      trim: ['#fff4ba', '#ffd24a', '#b57e12'],
      accent: ['#ff5762', '#cf2532', '#8a121c']
    }
  },

  kyokai: {
    id: 'kyokai',
    name: '羌瘣',
    shortName: '瘣',
    title: '飛信隊副長・蚩尤',
    archetype: 'kyokai_shiyuu',
    facing: -1,
    hairStyle: 'kyokaiHeadbandBob',
    cloakStyle: 'kyokaiAquaShawl',
    armorStyle: 'kyokaiShiyuuTunic',
    weaponStyle: 'kyokaiShiyuuBlade',
    proportions: { headW: 1.94, headH: 3.44, shoulderW: 2.66, torsoW: 1.76, camScale: 10.6, originX: 0.43, originY: 1.33 },
    eyeStyle: {
      heightScale: 0.78,
      browTilt: -0.05,
      browThick: 0.14,
      irisGrad: ['#0c1c2c', '#184b68', '#52d6f4'],
      pupilColor: '#07111c',
      catchlight: '#f4feff',
      subLight: 'rgba(130, 240, 255, 0.92)',
      mouthStyle: 'calm',
      cheekAlpha: 0.14,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(77, 227, 255, 0.28)', 'rgba(18, 56, 76, 0.12)'],
      slotBorder: 'rgba(122, 240, 255, 0.62)',
      slotBg: 'radial-gradient(circle at 50% 60%, #14364a 0%, #070d14 84%)',
      slashMain: '#8af7ff',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(150, 244, 255, 0.22)',
      skinFront: ['#fff0e6', '#f5d8c4', '#dfb599'],
      skinTop: ['#fff7f0', '#f7dfd0'],
      skinSide: '#cfa286',
      hairFront: ['#222838', '#111520', '#090b12'],
      hairTop: ['#38435e', '#171c2b'],
      hairSide: '#0e111a',
      cloakOuter: ['#f5fbff', '#cae4f5', '#7eaac7'],
      cloakMid: ['#d6eefc', '#8cbcd9', '#4c7b99'],
      cloakDeep: ['#7ba9c7', '#3f6985'],
      armorBase: ['#edf5fc', '#bdd4e8', '#7d9db8'],
      armorLame: ['#30a8c4', '#1d738c', '#11485c'],
      trim: ['#7ef4ff', '#2db7d4', '#186c82'],
      accent: ['#d63848', '#8f1a26', '#590d16']
    }
  },

  karyoten: {
    id: 'karyoten',
    name: '河了貂',
    shortName: '貂',
    title: '飛信隊軍師',
    archetype: 'karyoten_owl',
    facing: -1,
    hairStyle: 'karyotenOwlHood',
    cloakStyle: 'karyotenOwlMino',
    armorStyle: 'karyotenStrategistRobe',
    weaponStyle: 'karyotenScrollBaton',
    proportions: { headW: 2.12, headH: 3.46, shoulderW: 2.76, torsoW: 1.92, camScale: 10.8, originX: 0.43, originY: 1.33 },
    eyeStyle: {
      heightScale: 1.14,
      browTilt: -0.14,
      browThick: 0.16,
      irisGrad: ['#47260b', '#a85f1b', '#f2b844'],
      pupilColor: '#211004',
      catchlight: '#fffef2',
      subLight: 'rgba(255, 232, 165, 0.94)',
      mouthStyle: 'smile',
      cheekAlpha: 0.28,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(245, 194, 78, 0.30)', 'rgba(84, 52, 18, 0.14)'],
      slotBorder: 'rgba(255, 216, 77, 0.65)',
      slotBg: 'radial-gradient(circle at 50% 60%, #3a2a14 0%, #0d0a08 84%)',
      slashMain: '#ffd866',
      slashCore: '#fff9db',
      silhouetteTint: 'rgba(255, 214, 112, 0.22)',
      skinFront: ['#fce1c7', '#f0c49e', '#d69d72'],
      skinTop: ['#ffebd6', '#f5cba6'],
      skinSide: '#c2885d',
      hairFront: ['#3d291d', '#24160f', '#140c08'],
      hairTop: ['#573b29', '#2b1b12'],
      hairSide: '#1c110b',
      cloakOuter: ['#ebd184', '#c9973e', '#85581b'],
      cloakMid: ['#d6ac54', '#9e6c24', '#633f11'],
      cloakDeep: ['#a17029', '#5e3b10'],
      armorBase: ['#d9b05b', '#a8762a', '#6b4613'],
      armorLame: ['#523925', '#362315', '#1f130b'],
      trim: ['#e84a4a', '#a82222', '#6b1111'],
      accent: ['#fff0b8', '#e3b342', '#946817']
    }
  },

  en: {
    id: 'en',
    name: '淵',
    shortName: '淵',
    title: '飛信隊副長・堅盾老將',
    archetype: 'en_bulwark',
    facing: -1,
    hairStyle: 'enVeteranHelm',
    cloakStyle: 'enHeavyMantle',
    armorStyle: 'enBulwarkPlate',
    weaponStyle: 'enTowerShield',
    proportions: { headW: 2.16, headH: 3.48, shoulderW: 3.42, torsoW: 2.24, camScale: 11.2, originX: 0.42, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.88,
      browTilt: 0.08,
      browThick: 0.26,
      irisGrad: ['#241710', '#4d3121', '#855c3e'],
      pupilColor: '#120a06',
      catchlight: '#fff8ec',
      subLight: 'rgba(235, 214, 186, 0.85)',
      mouthStyle: 'sternBeard',
      cheekAlpha: 0.14,
      facialFeature: 'veteranStubble'
    },
    palette: {
      bgGlow: ['rgba(108, 162, 224, 0.24)', 'rgba(34, 52, 68, 0.12)'],
      slotBorder: 'rgba(130, 178, 232, 0.56)',
      slotBg: 'radial-gradient(circle at 50% 60%, #1d2e3d 0%, #090d12 84%)',
      slashMain: '#a6d2ff',
      slashCore: '#ffeaa8',
      silhouetteTint: 'rgba(155, 195, 240, 0.20)',
      skinFront: ['#e8bfa0', '#d19e78', '#b07b56'],
      skinTop: ['#f0ccb0', '#d9a882'],
      skinSide: '#9e6a48',
      hairFront: ['#4d3d34', '#2e241f', '#1a1411'],
      hairTop: ['#665449', '#382c26'],
      hairSide: '#241c18',
      cloakOuter: ['#52705a', '#354f3d', '#1e3024'],
      cloakMid: ['#3f5947', '#263b2d', '#16241b'],
      cloakDeep: ['#2b4032', '#17241c'],
      armorBase: ['#4c688f', '#2f4566', '#1b2a42'],
      armorLame: ['#6785ad', '#3b567a', '#213552'],
      trim: ['#e8c47a', '#b5883a', '#73511a'],
      accent: ['#9ab4d4', '#5c7596', '#334661']
    }
  },

  bihei: {
    id: 'bihei',
    name: '尾平',
    shortName: '尾平',
    title: '飛信隊槍兵',
    archetype: 'bihei_spearman',
    facing: -1,
    hairStyle: 'biheiShaggyBandana',
    cloakStyle: 'biheiShortPoncho',
    armorStyle: 'biheiBrigandine',
    weaponStyle: 'biheiInfantrySpear',
    proportions: { headW: 1.98, headH: 3.44, shoulderW: 2.76, torsoW: 1.84, camScale: 10.8, originX: 0.42, originY: 1.34 },
    eyeStyle: {
      heightScale: 1.04,
      browTilt: -0.20,
      browThick: 0.18,
      irisGrad: ['#29180e', '#59351f', '#9c6438'],
      pupilColor: '#140b06',
      catchlight: '#ffffff',
      subLight: 'rgba(255, 238, 200, 0.90)',
      mouthStyle: 'bucktooth',
      cheekAlpha: 0.24,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(186, 152, 76, 0.25)', 'rgba(64, 52, 24, 0.12)'],
      slotBorder: 'rgba(204, 168, 92, 0.58)',
      slotBg: 'radial-gradient(circle at 50% 60%, #302817 0%, #0b0a08 84%)',
      slashMain: '#ffd27a',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(224, 186, 114, 0.20)',
      skinFront: ['#f5cfb0', '#e3b088', '#c48d64'],
      skinTop: ['#fce0c7', '#e8ba94'],
      skinSide: '#b07b54',
      hairFront: ['#4a3628', '#2b1e16', '#17100b'],
      hairTop: ['#664b38', '#36261b'],
      hairSide: '#211710',
      cloakOuter: ['#c28748', '#945f2a', '#5e3915'],
      cloakMid: ['#a67038', '#75491e', '#4a2c10'],
      cloakDeep: ['#7d5024', '#472a10'],
      armorBase: ['#738254', '#4e5938', '#2f3620'],
      armorLame: ['#cbb084', '#9e8259', '#6e5737'],
      trim: ['#d65645', '#962f22', '#5c1810'],
      accent: ['#9fb06b', '#6d7a45', '#424a28']
    }
  },

  suugen: {
    id: 'suugen',
    name: '崇',
    shortName: '崇',
    title: '飛信隊步兵長',
    archetype: 'suugen_captain',
    facing: -1,
    hairStyle: 'suugenSweptEyepatch',
    cloakStyle: 'suugenHalfCape',
    armorStyle: 'suugenOfficerCuirass',
    weaponStyle: 'suugenCaptainSword',
    proportions: { headW: 2.02, headH: 3.50, shoulderW: 3.04, torsoW: 1.96, camScale: 10.9, originX: 0.42, originY: 1.34 },
    eyeStyle: {
      heightScale: 0.90,
      browTilt: 0.20,
      browThick: 0.21,
      irisGrad: ['#291b10', '#694722', '#cf963c'],
      pupilColor: '#120b06',
      catchlight: '#fff9e6',
      subLight: 'rgba(255, 224, 152, 0.90)',
      mouthStyle: 'smirk',
      cheekAlpha: 0.14,
      facialFeature: 'eyepatchRight'
    },
    palette: {
      bgGlow: ['rgba(196, 68, 88, 0.26)', 'rgba(46, 22, 34, 0.12)'],
      slotBorder: 'rgba(224, 96, 118, 0.58)',
      slotBg: 'radial-gradient(circle at 50% 60%, #301722 0%, #09080e 84%)',
      slashMain: '#ff8a9e',
      slashCore: '#fff3d6',
      silhouetteTint: 'rgba(235, 120, 142, 0.22)',
      skinFront: ['#f2ccae', '#dfa983', '#bf8760'],
      skinTop: ['#fadbc2', '#e6b691'],
      skinSide: '#ab7652',
      hairFront: ['#3d2f2b', '#221917', '#120d0c'],
      hairTop: ['#57443e', '#2c211e'],
      hairSide: '#1a1311',
      cloakOuter: ['#a82e40', '#781b2a', '#470d17'],
      cloakMid: ['#852030', '#57121e', '#330810'],
      cloakDeep: ['#5c1420', '#330810'],
      armorBase: ['#3c4b66', '#232e42', '#121826'],
      armorLame: ['#52668a', '#2e3c57', '#1a2336'],
      trim: ['#e8c67e', '#b3893b', '#6e4e18'],
      accent: ['#d6e2f2', '#95a8c2', '#55657d']
    }
  },
  sosui: {
    id: 'sosui',
    name: '楚水',
    shortName: '楚水',
    title: '飛信隊副長・騎兵隊長',
    archetype: 'sosui_cavalry_vice',
    facing: -1,
    hairStyle: 'ribokuStrategistHair',
    cloakStyle: 'suugenHalfCape',
    armorStyle: 'shinBlueLamellar',
    weaponStyle: 'biheiInfantrySpear',
    proportions: { headW: 2.02, headH: 3.48, shoulderW: 3.02, torsoW: 1.98, camScale: 10.9, originX: 0.42, originY: 1.34 },
    eyeStyle: {
      heightScale: 0.84,
      browTilt: 0.14,
      browThick: 0.18,
      irisGrad: ['#102636', '#2a6c94', '#7ed4ff'],
      pupilColor: '#08121c',
      catchlight: '#f0faff',
      subLight: 'rgba(170, 232, 255, 0.88)',
      mouthStyle: 'calm',
      cheekAlpha: 0.10,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(77, 198, 255, 0.28)', 'rgba(20, 48, 76, 0.14)'],
      slotBorder: 'rgba(92, 212, 255, 0.68)',
      slotBg: 'radial-gradient(circle at 50% 60%, #15344d 0%, #070c14 84%)',
      slashMain: '#6ce2ff',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(108, 226, 255, 0.22)',
      skinFront: ['#f2ccaf', '#dea985', '#be8762'],
      skinTop: ['#f9dac2', '#e6b593'],
      skinSide: '#ab7654',
      hairFront: ['#273445', '#151d29', '#0a0e14'],
      hairTop: ['#3c4e66', '#1d2736'],
      hairSide: '#111721',
      cloakOuter: ['#206f9e', '#124666', '#082336'],
      cloakMid: ['#18587d', '#0d344d', '#051926'],
      cloakDeep: ['#0f3c57', '#051824'],
      armorBase: ['#2f496e', '#1b2c45', '#0d1624'],
      armorLame: ['#426899', '#253d5e', '#121f33'],
      trim: ['#e6f5ff', '#9bd2f5', '#4c86b3'],
      accent: ['#ffd866', '#bd8c1c', '#6e4f0a']
    }
  },
  gakurai: {
    id: 'gakurai',
    name: '岳雷',
    shortName: '岳雷',
    title: '秦軍・飛麃重騎隊長',
    archetype: 'gakurai_hi_hyou',
    facing: -1,
    hairStyle: 'enVeteranHelm',
    cloakStyle: 'enHeavyMantle',
    armorStyle: 'enBulwarkPlate',
    weaponStyle: 'oukiGreatGlaive',
    proportions: { headW: 2.18, headH: 3.52, shoulderW: 3.46, torsoW: 2.28, camScale: 11.3, originX: 0.42, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.80,
      browTilt: 0.28,
      browThick: 0.26,
      irisGrad: ['#2e1909', '#8a4e16', '#f2b138'],
      pupilColor: '#140a03',
      catchlight: '#fff6d6',
      subLight: 'rgba(255, 208, 112, 0.88)',
      mouthStyle: 'sternBeard',
      cheekAlpha: 0.12,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(242, 168, 56, 0.28)', 'rgba(54, 34, 16, 0.16)'],
      slotBorder: 'rgba(242, 178, 72, 0.68)',
      slotBg: 'radial-gradient(circle at 50% 60%, #3d2814 0%, #0b0907 84%)',
      slashMain: '#ffb84d',
      slashCore: '#fff6cc',
      silhouetteTint: 'rgba(255, 184, 77, 0.22)',
      skinFront: ['#e0b08b', '#c48d66', '#9e6b46'],
      skinTop: ['#ebb994', '#cf9870'],
      skinSide: '#8f5e3d',
      hairFront: ['#2b221e', '#171210', '#0a0807'],
      hairTop: ['#42342e', '#211916'],
      hairSide: '#140f0d',
      cloakOuter: ['#332d30', '#1d191c', '#0d0b0d'],
      cloakMid: ['#262124', '#141114', '#080708'],
      cloakDeep: ['#1a1618', '#080708'],
      armorBase: ['#473c36', '#2b2420', '#14110f'],
      armorLame: ['#704c2c', '#452d18', '#21150a'],
      trim: ['#ffe8a3', '#e0a636', '#8a5d10'],
      accent: ['#d95238', '#8c2a19', '#4a120a']
    }
  },
  naki: {
    id: 'naki',
    name: '那貴',
    shortName: '那貴',
    title: '飛信隊游擊精銳隊長',
    archetype: 'naki_raider_captain',
    facing: -1,
    hairStyle: 'rinkoHeadbandSpikes',
    cloakStyle: 'rinkoSplitScarf',
    armorStyle: 'rinkoAgileScale',
    weaponStyle: 'rinkoDualBlades',
    proportions: { headW: 2.00, headH: 3.48, shoulderW: 2.94, torsoW: 1.92, camScale: 10.9, originX: 0.42, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.78,
      browTilt: 0.24,
      browThick: 0.20,
      irisGrad: ['#2c1638', '#8c44bd', '#e0a3ff'],
      pupilColor: '#13081a',
      catchlight: '#fcf2ff',
      subLight: 'rgba(224, 163, 255, 0.90)',
      mouthStyle: 'smirk',
      cheekAlpha: 0.12,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(186, 102, 255, 0.28)', 'rgba(42, 18, 64, 0.16)'],
      slotBorder: 'rgba(196, 122, 255, 0.68)',
      slotBg: 'radial-gradient(circle at 50% 60%, #2f1847 0%, #0a0710 84%)',
      slashMain: '#c982ff',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(201, 130, 255, 0.22)',
      skinFront: ['#f0c8ab', '#dba784', '#ba8461'],
      skinTop: ['#f7d6bc', '#e3b28f'],
      skinSide: '#a87453',
      hairFront: ['#292233', '#16111c', '#0b080e'],
      hairTop: ['#40364f', '#1e1826'],
      hairSide: '#120e17',
      cloakOuter: ['#7b2cbf', '#4c187a', '#250a3d'],
      cloakMid: ['#5f2096', '#39115c', '#1c072e'],
      cloakDeep: ['#401466', '#180626'],
      armorBase: ['#2b2e42', '#181a29', '#0b0c14'],
      armorLame: ['#473a66', '#2a2240', '#151021'],
      trim: ['#ecd6ff', '#b87cff', '#6634a8'],
      accent: ['#ffca66', '#bd8322', '#6b460c']
    }
  },
  ouki: {
    id: 'ouki',
    name: '王騎',
    shortName: '王',
    title: '秦國六大將軍・怪鳥',
    archetype: 'ouki_great_general',
    facing: -1,
    hairStyle: 'oukiPlumedHelm',
    cloakStyle: 'bossWarlordCape',
    armorStyle: 'bossSpikedPlate',
    weaponStyle: 'oukiGreatGlaive',
    proportions: { headW: 2.20, headH: 3.58, shoulderW: 3.68, torsoW: 2.38, camScale: 11.4, originX: 0.42, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.86,
      browTilt: 0.24,
      browThick: 0.26,
      irisGrad: ['#2a180a', '#8c5318', '#ffd84d'],
      pupilColor: '#140a04',
      catchlight: '#fffbe0',
      subLight: 'rgba(255, 224, 128, 0.94)',
      mouthStyle: 'oukiSmirk',
      cheekAlpha: 0.14,
      facialFeature: 'oukiMustache'
    },
    palette: {
      bgGlow: ['rgba(255, 210, 72, 0.34)', 'rgba(148, 28, 46, 0.18)'],
      slotBorder: 'rgba(255, 216, 77, 0.85)',
      slotBg: 'radial-gradient(circle at 50% 60%, #422414 0%, #0d080c 84%)',
      slashMain: '#ffd84d',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(255, 216, 77, 0.28)',
      skinFront: ['#f0c7a5', '#d9a47c', '#b57e58'],
      skinTop: ['#f7d6b8', '#e3b088'],
      skinSide: '#9e6c49',
      hairFront: ['#292233', '#16111c', '#0b080f'],
      hairTop: ['#413652', '#1d1726'],
      hairSide: '#120e17',
      cloakOuter: ['#d92638', '#9c1422', '#5c0912'],
      cloakMid: ['#b81c2c', '#7a0f1a', '#45070d'],
      cloakDeep: ['#7a0f1a', '#45070d'],
      armorBase: ['#f5cc58', '#ba8a1e', '#6e4d0a'],
      armorLame: ['#ffe48a', '#cfa02c', '#825d10'],
      trim: ['#fff2b8', '#ffd24d', '#a67414'],
      accent: ['#ff4d5e', '#c91c2e', '#750c18']
    }
  }
};

const enemyRosterPresets = {
  bakukoshin: {
    id: 'bakukoshin',
    name: '縛虎申',
    shortName: '縛',
    title: '秦魏交鋒猛將',
    archetype: 'bakukoshin_warlord',
    facing: 1,
    hairStyle: 'bakukoshinHornedHelm',
    cloakStyle: 'bossWarlordCape',
    armorStyle: 'bossSpikedPlate',
    weaponStyle: 'bossHeavyGlaive',
    proportions: { headW: 2.18, headH: 3.56, shoulderW: 3.52, torsoW: 2.30, camScale: 11.4, originX: 0.58, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.84,
      browTilt: 0.34,
      browThick: 0.28,
      irisGrad: ['#450d08', '#b83d14', '#ffd042'],
      pupilColor: '#210504',
      catchlight: '#fff4c2',
      subLight: 'rgba(255, 198, 72, 0.92)',
      mouthStyle: 'roarBeard',
      cheekAlpha: 0.16,
      facialFeature: 'warlordBeard'
    },
    palette: {
      bgGlow: ['rgba(235, 64, 78, 0.30)', 'rgba(84, 18, 28, 0.14)'],
      slotBorder: 'rgba(255, 107, 107, 0.72)',
      slotBg: 'radial-gradient(circle at 50% 60%, #421420 0%, #0b060a 84%)',
      slashMain: '#ff6454',
      slashCore: '#ffe680',
      silhouetteTint: 'rgba(255, 118, 92, 0.24)',
      skinFront: ['#e0b08d', '#c78f67', '#a16b47'],
      skinTop: ['#ebbf9d', '#cf9a72'],
      skinSide: '#94613f',
      hairFront: ['#2b2326', '#171214', '#0b080a'],
      hairTop: ['#403539', '#1f181b'],
      hairSide: '#120e10',
      cloakOuter: ['#9e1e2b', '#69101a', '#3b070e'],
      cloakMid: ['#6e1520', '#450a12', '#260409'],
      cloakDeep: ['#470c14', '#240408'],
      armorBase: ['#7a1d2a', '#4a0f18', '#26060b'],
      armorLame: ['#a82838', '#691521', '#380910'],
      trim: ['#fff0a6', '#f2bd33', '#9e6f0e'],
      accent: ['#c2cbd9', '#7d889c', '#454d5c']
    }
  },

  wei_inf_a: {
    id: 'wei_inf_a',
    name: '魏重步兵甲',
    shortName: '重甲',
    title: '魏軍重盾前衛',
    archetype: 'wei_heavy_steel',
    facing: 1,
    hairStyle: 'weiHeavyVisorHelm',
    cloakStyle: 'weiInfantryMantle',
    armorStyle: 'weiHeavyShieldPlate',
    weaponStyle: 'weiSteelTowerShield',
    proportions: { headW: 2.12, headH: 3.46, shoulderW: 3.30, torsoW: 2.16, camScale: 11.2, originX: 0.58, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.80,
      browTilt: 0.22,
      browThick: 0.24,
      irisGrad: ['#1d212b', '#4d576e', '#9db2d4'],
      pupilColor: '#0c0f14',
      catchlight: '#f0f6ff',
      subLight: 'rgba(205, 224, 250, 0.85)',
      mouthStyle: 'firm',
      cheekAlpha: 0.10,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(180, 62, 76, 0.26)', 'rgba(46, 24, 34, 0.12)'],
      slotBorder: 'rgba(214, 96, 112, 0.62)',
      slotBg: 'radial-gradient(circle at 50% 60%, #341821 0%, #0a080d 84%)',
      slashMain: '#ff8a96',
      slashCore: '#e8f1ff',
      silhouetteTint: 'rgba(210, 116, 128, 0.20)',
      skinFront: ['#e2b696', '#c99672', '#a67452'],
      skinTop: ['#ecc3a4', '#d19e7a'],
      skinSide: '#966544',
      hairFront: ['#2b2a33', '#18181f', '#0d0d12'],
      hairTop: ['#41404d', '#22212b'],
      hairSide: '#15151c',
      cloakOuter: ['#9e2b38', '#6b1822', '#3d0c12'],
      cloakMid: ['#731d28', '#4a1018', '#29070c'],
      cloakDeep: ['#4f121a', '#2b080d'],
      armorBase: ['#7a879e', '#4c576b', '#2a3240'],
      armorLame: ['#a83342', '#6e1c27', '#3d0d14'],
      trim: ['#e4edf7', '#9aa9bf', '#5a687d'],
      accent: ['#ff5462', '#bd2432', '#73101a']
    }
  },

  wei_inf_b: {
    id: 'wei_inf_b',
    name: '魏重步兵乙',
    shortName: '重乙',
    title: '魏軍重裝銅盾兵',
    archetype: 'wei_heavy_bronze',
    facing: 1,
    hairStyle: 'weiHeavyBronzeHelm',
    cloakStyle: 'weiInfantryMantle',
    armorStyle: 'weiHeavyShieldPlate',
    weaponStyle: 'weiBronzeTowerShield',
    proportions: { headW: 2.12, headH: 3.46, shoulderW: 3.28, torsoW: 2.16, camScale: 11.2, originX: 0.58, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.82,
      browTilt: 0.16,
      browThick: 0.24,
      irisGrad: ['#2b1b12', '#784c24', '#cfa04c'],
      pupilColor: '#140c08',
      catchlight: '#fff8e0',
      subLight: 'rgba(245, 214, 152, 0.85)',
      mouthStyle: 'sternBeard',
      cheekAlpha: 0.10,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(176, 94, 62, 0.25)', 'rgba(48, 26, 24, 0.12)'],
      slotBorder: 'rgba(218, 134, 96, 0.60)',
      slotBg: 'radial-gradient(circle at 50% 60%, #331e1b 0%, #0b0809 84%)',
      slashMain: '#ffad78',
      slashCore: '#fff0c4',
      silhouetteTint: 'rgba(218, 148, 102, 0.20)',
      skinFront: ['#dbb090', '#c2906c', '#9e6f4e'],
      skinTop: ['#e6bd9d', '#cc9974'],
      skinSide: '#8f6041',
      hairFront: ['#332824', '#1f1714', '#120d0b'],
      hairTop: ['#4a3a35', '#291f1c'],
      hairSide: '#1c1512',
      cloakOuter: ['#75303f', '#4f1d28', '#2e0e16'],
      cloakMid: ['#57222e', '#38131c', '#210a10'],
      cloakDeep: ['#3d1620', '#210a10'],
      armorBase: ['#6b6373', '#433d4a', '#26222b'],
      armorLame: ['#8a2f3a', '#591a22', '#330c12'],
      trim: ['#f2cf83', '#b88a35', '#6e4d16'],
      accent: ['#d68849', '#995524', '#5c2f10']
    }
  },

  wei_arc_a: {
    id: 'wei_arc_a',
    name: '魏弓手甲',
    shortName: '弓甲',
    title: '魏軍長弓射手',
    archetype: 'wei_archer_amber',
    facing: 1,
    hairStyle: 'weiArcherLeatherCap',
    cloakStyle: 'weiQuiverMantle',
    armorStyle: 'weiLightArcherVest',
    weaponStyle: 'weiRecurveBow',
    proportions: { headW: 1.96, headH: 3.44, shoulderW: 2.66, torsoW: 1.80, camScale: 10.8, originX: 0.58, originY: 1.34 },
    eyeStyle: {
      heightScale: 0.78,
      browTilt: 0.16,
      browThick: 0.18,
      irisGrad: ['#2e1d0f', '#7d4d1d', '#e09d38'],
      pupilColor: '#140c05',
      catchlight: '#fffaf0',
      subLight: 'rgba(255, 224, 150, 0.90)',
      mouthStyle: 'calm',
      cheekAlpha: 0.12,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(224, 148, 66, 0.26)', 'rgba(64, 38, 18, 0.12)'],
      slotBorder: 'rgba(232, 166, 78, 0.62)',
      slotBg: 'radial-gradient(circle at 50% 60%, #362413 0%, #0b0907 84%)',
      slashMain: '#ffba66',
      slashCore: '#fff7d6',
      silhouetteTint: 'rgba(238, 178, 96, 0.22)',
      skinFront: ['#f0c6a5', '#dba680', '#ba845d'],
      skinTop: ['#f7d3b7', '#e3b08a'],
      skinSide: '#a87450',
      hairFront: ['#3d2b22', '#241812', '#140d0a'],
      hairTop: ['#573e31', '#2e1f17'],
      hairSide: '#1c120e',
      cloakOuter: ['#b87439', '#824c1e', '#4f2b0f'],
      cloakMid: ['#915726', '#613614', '#3b1f0a'],
      cloakDeep: ['#693b17', '#3d200b'],
      armorBase: ['#945d36', '#633a1e', '#3b200e'],
      armorLame: ['#6e2932', '#47161d', '#290a0e'],
      trim: ['#ff6e66', '#c4322b', '#781612'],
      accent: ['#f5d27a', '#bd9235', '#735316']
    }
  },

  wei_arc_b: {
    id: 'wei_arc_b',
    name: '魏弓手乙',
    shortName: '弓乙',
    title: '魏軍輕甲伏弓兵',
    archetype: 'wei_archer_olive',
    facing: 1,
    hairStyle: 'weiArcherScoutHood',
    cloakStyle: 'weiQuiverMantle',
    armorStyle: 'weiLightArcherVest',
    weaponStyle: 'weiDarkRecurveBow',
    proportions: { headW: 1.96, headH: 3.44, shoulderW: 2.64, torsoW: 1.78, camScale: 10.8, originX: 0.58, originY: 1.34 },
    eyeStyle: {
      heightScale: 0.84,
      browTilt: 0.11,
      browThick: 0.17,
      irisGrad: ['#1f2418', '#546133', '#b0bf5a'],
      pupilColor: '#0e120a',
      catchlight: '#fcfff2',
      subLight: 'rgba(228, 240, 170, 0.88)',
      mouthStyle: 'smirk',
      cheekAlpha: 0.10,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(176, 152, 74, 0.24)', 'rgba(44, 42, 22, 0.12)'],
      slotBorder: 'rgba(198, 174, 88, 0.58)',
      slotBg: 'radial-gradient(circle at 50% 60%, #2b2917 0%, #090a08 84%)',
      slashMain: '#e6d06e',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(208, 192, 108, 0.20)',
      skinFront: ['#ebbf9f', '#d4a07b', '#b37e59'],
      skinTop: ['#f2ccb0', '#dba984'],
      skinSide: '#9e6c4a',
      hairFront: ['#2b2e26', '#181a15', '#0d0f0c'],
      hairTop: ['#404539', '#21241d'],
      hairSide: '#141712',
      cloakOuter: ['#6e6945', '#4a462b', '#2b2918'],
      cloakMid: ['#545033', '#36331e', '#1f1d10'],
      cloakDeep: ['#3b3822', '#211f11'],
      armorBase: ['#6b5d3f', '#473d27', '#292215'],
      armorLame: ['#5c2832', '#3b151d', '#210a0f'],
      trim: ['#ffe07a', '#c4972d', '#755512'],
      accent: ['#e06a5a', '#9e382b', '#5e1c14']
    }
  },

  rinko_dual: {
    id: 'rinko_dual',
    name: '猛將輪虎',
    shortName: '輪虎',
    title: '廉頗四天王・雙刃猛將',
    archetype: 'rinko_dual_blades',
    facing: 1,
    hairStyle: 'rinkoHeadbandSpikes',
    cloakStyle: 'rinkoSplitScarf',
    armorStyle: 'rinkoAgileScale',
    weaponStyle: 'rinkoDualBlades',
    proportions: { headW: 2.02, headH: 3.48, shoulderW: 2.94, torsoW: 1.92, camScale: 11.0, originX: 0.56, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.78,
      browTilt: 0.28,
      browThick: 0.20,
      irisGrad: ['#3b0c18', '#b81d44', '#ff7092'],
      pupilColor: '#1a040a',
      catchlight: '#fff2f6',
      subLight: 'rgba(255, 165, 190, 0.90)',
      mouthStyle: 'smirk',
      cheekAlpha: 0.12,
      facialFeature: 'cheekScars'
    },
    palette: {
      bgGlow: ['rgba(255, 77, 109, 0.30)', 'rgba(72, 16, 30, 0.14)'],
      slotBorder: 'rgba(255, 77, 109, 0.76)',
      slotBg: 'radial-gradient(circle at 50% 60%, #4d1222 0%, #0d0508 84%)',
      slashMain: '#ff5978',
      slashCore: '#fff2f6',
      silhouetteTint: 'rgba(255, 98, 130, 0.24)',
      skinFront: ['#f0c6a6', '#dba682', '#b8825e'],
      skinTop: ['#f8d4b8', '#e3b08c'],
      skinSide: '#a6714f',
      hairFront: ['#2b2029', '#171018', '#0a070c'],
      hairTop: ['#423240', '#201621'],
      hairSide: '#120d14',
      cloakOuter: ['#c41d3c', '#7a0e24', '#3d0511'],
      cloakMid: ['#94142d', '#5c091a', '#2e040c'],
      cloakDeep: ['#610b1c', '#2b030b'],
      armorBase: ['#422230', '#26121b', '#12080c'],
      armorLame: ['#663044', '#3d1927', '#1f0b13'],
      trim: ['#ffd2dc', '#ff5978', '#a31736'],
      accent: ['#f0f4ff', '#a8b6cf', '#58647a']
    }
  },

  kanmei_mace: {
    id: 'kanmei_mace',
    name: '大將汗明',
    shortName: '汗明',
    title: '楚國第一巨將・狼牙重錘',
    archetype: 'kanmei_colossus_mace',
    facing: 1,
    hairStyle: 'kanmeiWarCrown',
    cloakStyle: 'kanmeiColossusCape',
    armorStyle: 'kanmeiTitanPlate',
    weaponStyle: 'kanmeiGreatMace',
    proportions: { headW: 2.24, headH: 3.58, shoulderW: 3.74, torsoW: 2.48, camScale: 11.7, originX: 0.58, originY: 1.36 },
    eyeStyle: {
      heightScale: 0.82,
      browTilt: 0.36,
      browThick: 0.30,
      irisGrad: ['#421f06', '#bd6c12', '#ffe066'],
      pupilColor: '#1f0c02',
      catchlight: '#fff9d6',
      subLight: 'rgba(255, 224, 102, 0.92)',
      mouthStyle: 'roarBeard',
      cheekAlpha: 0.14,
      facialFeature: 'none'
    },
    palette: {
      bgGlow: ['rgba(255, 210, 77, 0.32)', 'rgba(84, 46, 10, 0.16)'],
      slotBorder: 'rgba(255, 210, 77, 0.78)',
      slotBg: 'radial-gradient(circle at 50% 60%, #573a10 0%, #0e0904 84%)',
      slashMain: '#ffd24d',
      slashCore: '#fff9d6',
      silhouetteTint: 'rgba(255, 198, 72, 0.24)',
      skinFront: ['#dba57d', '#bf845a', '#99603b'],
      skinTop: ['#e8b690', '#c98e64'],
      skinSide: '#8c5634',
      hairFront: ['#2b1d17', '#170f0c', '#0b0706'],
      hairTop: ['#422d24', '#1f1410'],
      hairSide: '#140d0a',
      cloakOuter: ['#c97b12', '#824b08', '#422403'],
      cloakMid: ['#9e5b0c', '#613405', '#301902'],
      cloakDeep: ['#6e3c07', '#2b1502'],
      armorBase: ['#99611a', '#5e380d', '#301c05'],
      armorLame: ['#c47e22', '#7a4a10', '#3d2306'],
      trim: ['#fff6bd', '#ffd24d', '#b87d14'],
      accent: ['#d93829', '#8c1d14', '#470c08']
    }
  },

  riboku_strat: {
    id: 'riboku_strat',
    name: '大將軍李牧',
    shortName: '李牧',
    title: '趙國三大天・天下總帥',
    archetype: 'riboku_imperial_strategist',
    facing: 1,
    hairStyle: 'ribokuStrategistHair',
    cloakStyle: 'ribokuFurMantle',
    armorStyle: 'ribokuCourtRobe',
    weaponStyle: 'ribokuCommandFan',
    proportions: { headW: 2.04, headH: 3.50, shoulderW: 2.88, torsoW: 1.94, camScale: 10.9, originX: 0.56, originY: 1.35 },
    eyeStyle: {
      heightScale: 0.74,
      browTilt: 0.08,
      browThick: 0.16,
      irisGrad: ['#16263d', '#3a6494', '#9ec9f5'],
      pupilColor: '#09111c',
      catchlight: '#f5fbff',
      subLight: 'rgba(180, 224, 255, 0.88)',
      mouthStyle: 'calm',
      cheekAlpha: 0.08,
      facialFeature: 'strategistGoatee'
    },
    palette: {
      bgGlow: ['rgba(255, 216, 77, 0.28)', 'rgba(34, 52, 92, 0.18)'],
      slotBorder: 'rgba(255, 216, 77, 0.76)',
      slotBg: 'radial-gradient(circle at 50% 60%, #4d3e14 0%, #0a0912 84%)',
      slashMain: '#ffd84d',
      slashCore: '#ffffff',
      silhouetteTint: 'rgba(232, 220, 178, 0.24)',
      skinFront: ['#f5d2b8', '#e0b799', '#c29678'],
      skinTop: ['#fae0cc', '#e8c1a3'],
      skinSide: '#b0866a',
      hairFront: ['#d6be86', '#a88f58', '#6b5932'],
      hairTop: ['#edd8a4', '#bfa66b'],
      hairSide: '#8c7645',
      cloakOuter: ['#ece3cc', '#b8ab88', '#6e6248'],
      cloakMid: ['#cfc3a5', '#968a6c', '#574e39'],
      cloakDeep: ['#8c7f62', '#4a4230'],
      armorBase: ['#293b6b', '#182445', '#0c1224'],
      armorLame: ['#3b5494', '#233461', '#111a33'],
      trim: ['#fff8cc', '#ffd84d', '#b88b14'],
      accent: ['#63e6c5', '#2a9c82', '#135244']
    }
  }
};

const enemyDuelPresets = {
  bakukoshin: enemyRosterPresets.bakukoshin,
  rinko_dual: enemyRosterPresets.rinko_dual,
  kanmei_mace: enemyRosterPresets.kanmei_mace,
  riboku_strat: enemyRosterPresets.riboku_strat
};

function resolveRosterPreset(characterId) {
  if (!characterId) return allyRosterPresets.shin;
  if (characterId === 'ten' || characterId === '貂') return allyRosterPresets.karyoten;
  if (allyRosterPresets[characterId]) return allyRosterPresets[characterId];
  if (enemyRosterPresets[characterId]) return enemyRosterPresets[characterId];
  if (enemyDuelPresets[characterId]) return enemyDuelPresets[characterId];
  return allyRosterPresets.shin;
}

/* =======================================================================
   二之三、高清體素角色胸像＋武器剪影動態精靈 (ShinVoxelSprite)
   沿用 DPR×1.5 超取樣防呆、idle/attack/hit 狀態機與共用節流排程，
   支援 allyRosterPresets 全角色與一騎討雙邊胸像（深色描邊＋高光層次）
   ======================================================================= */
class ShinVoxelSprite {
  static instances = new Set();
  static _sharedRafId = null;
  static _frameCache = new Map();
  static CACHE_FRAMES = 8;
  static CACHE_CYCLE_SEC = 2.205; // 2.205 * 2.85 ≈ 2π，確保待機呼吸無縫循環
  static stats = {
    cacheHits: 0,
    cacheMisses: 0,
    prebakedFrames: 0,
    prebakeMs: 0,
    fps: 60,
    adaptiveScale: 1
  };
  static _fpsCount = 0;
  static _fpsStartMs = performance.now();
  static _prebaking = false;

  static create(container, options = {}) {
    return new ShinVoxelSprite(container, options);
  }

  static setAllAnimState(animState) {
    ShinVoxelSprite.instances.forEach((inst) => inst.setAnimState(animState));
  }

  static resizeAll() {
    ShinVoxelSprite.instances.forEach((inst) => inst.resize());
  }

  static async _yieldMain() {
    if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') {
      return scheduler.yield();
    }
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  // 閒置非阻塞預烘焙：利用 scheduler.yield() 分片烘焙全部武將待機幀，確保 INP < 50ms
  static async prebakeAll(targetPx = 56) {
    if (ShinVoxelSprite._prebaking) return;
    ShinVoxelSprite._prebaking = true;
    const t0 = performance.now();
    try { if (performance.mark) performance.mark('feixin:prebake-start'); } catch (_) {}

    const allPresets = [
      ...Object.values(allyRosterPresets),
      ...Object.values(enemyRosterPresets)
    ];
    const temp = Object.create(ShinVoxelSprite.prototype);
    temp.container = null;
    temp.variant = 'row';
    temp.size = 44;
    temp.autoSize = false;
    temp.dpr = 1;
    temp.effectiveScale = targetPx / 44;
    temp.renderScale = targetPx / 44;
    temp.animState = 'idle';
    temp.birthMs = 0;
    temp.stateStartMs = 0;
    temp.attackDurationMs = 460;
    temp.hitDurationMs = 420;
    temp.destroyed = false;
    temp.layerCanvas = null;
    temp.layerCtx = null;
    temp.inkCanvas = null;
    temp.inkCtx = null;
    temp.canvas = document.createElement('canvas');
    temp.canvas.width = targetPx;
    temp.canvas.height = targetPx;
    temp.ctx = temp.canvas.getContext('2d');

    let sliceStart = performance.now();
    for (let pIdx = 0; pIdx < allPresets.length; pIdx += 1) {
      const preset = allPresets[pIdx];
      const key = `${preset.id}:row:${targetPx}:${preset.facing || -1}`;
      let bucket = ShinVoxelSprite._frameCache.get(key);
      if (!bucket) {
        bucket = new Array(ShinVoxelSprite.CACHE_FRAMES);
        ShinVoxelSprite._frameCache.set(key, bucket);
      }
      temp.preset = preset;
      temp.characterId = preset.id;
      for (let s = 0; s < ShinVoxelSprite.CACHE_FRAMES; s += 1) {
        if (!bucket[s]) {
          const canonicalNow = (s / ShinVoxelSprite.CACHE_FRAMES) * ShinVoxelSprite.CACHE_CYCLE_SEC * 1000;
          temp._bypassCache = true;
          temp._drawFrame(canonicalNow);
          temp._bypassCache = false;
          const snap = document.createElement('canvas');
          snap.width = targetPx;
          snap.height = targetPx;
          snap.getContext('2d').drawImage(temp.canvas, 0, 0);
          bucket[s] = snap;
          ShinVoxelSprite.stats.prebakedFrames += 1;
        }
        if (performance.now() - sliceStart > 12) {
          await ShinVoxelSprite._yieldMain();
          sliceStart = performance.now();
        }
      }
    }
    ShinVoxelSprite.stats.prebakeMs = Math.round(performance.now() - t0);
    try {
      if (performance.mark) performance.mark('feixin:prebake-end');
      if (performance.measure) performance.measure('feixin:prebake', 'feixin:prebake-start', 'feixin:prebake-end');
    } catch (_) {}
    ShinVoxelSprite._prebaking = false;
  }

  static _ensureSharedLoop() {
    if (ShinVoxelSprite._sharedRafId !== null || ShinVoxelSprite.instances.size === 0) return;
    const step = (now) => {
      ShinVoxelSprite._sharedRafId = null;
      if (ShinVoxelSprite.instances.size === 0) return;
      if (!document.hidden) {
        ShinVoxelSprite._fpsCount += 1;
        const span = now - ShinVoxelSprite._fpsStartMs;
        if (span >= 500) {
          const fps = Math.round((ShinVoxelSprite._fpsCount * 1000) / span);
          ShinVoxelSprite.stats.fps = fps;
          ShinVoxelSprite.stats.adaptiveScale = fps < 42 ? 1.5 : 1;
          ShinVoxelSprite._fpsCount = 0;
          ShinVoxelSprite._fpsStartMs = now;
          const hud = document.getElementById('perf-hud');
          if (hud && !hud.classList.contains('hidden')) {
            const st = ShinVoxelSprite.stats;
            hud.textContent = `FPS ${st.fps} | Cache ${st.cacheHits}/${st.cacheHits + st.cacheMisses} | Bake ${st.prebakeMs}ms`;
          }
        }
        ShinVoxelSprite.instances.forEach((inst) => inst._tickFromShared(now));
      }
      if (ShinVoxelSprite.instances.size > 0) {
        ShinVoxelSprite._sharedRafId = requestAnimationFrame(step);
      }
    };
    ShinVoxelSprite._sharedRafId = requestAnimationFrame(step);
  }

  static _stopSharedLoopIfEmpty() {
    if (ShinVoxelSprite.instances.size === 0 && ShinVoxelSprite._sharedRafId !== null) {
      cancelAnimationFrame(ShinVoxelSprite._sharedRafId);
      ShinVoxelSprite._sharedRafId = null;
    }
  }

  constructor(container, options = {}) {
    this.container = container;
    this.preset = options.preset || resolveRosterPreset(options.characterId || 'shin');
    this.characterId = this.preset.id;
    this.variant = options.variant || 'bust'; // 'bust' | 'row'
    const isRow = this.variant === 'row';
    this.defaultSize = options.size || (isRow ? 44 : 104);
    this.size = this.defaultSize;
    this.autoSize = options.autoSize ?? !isRow;
    this.supersample = options.supersample ?? (isRow ? 1.25 : 1.5);
    this.maxScale = options.maxScale ?? (isRow ? 1.75 : 3.25);
    this.maxBackingPx = options.maxBackingPx ?? (isRow ? 72 : 360);
    this.fpsLimit = options.fpsLimit ?? (isRow ? 12 : 60);
    this.phaseOffsetMs = options.phaseOffsetMs ?? (ShinVoxelSprite.instances.size * 19);
    this.dpr = 1;
    this.effectiveScale = 1.5;
    this.renderScale = 1.5;
    this.animState = 'idle';
    this.stateStartMs = performance.now();
    this.birthMs = this.stateStartMs - this.phaseOffsetMs * 8;
    this.lastDrawMs = 0;
    this.attackDurationMs = options.attackDurationMs || 460;
    this.hitDurationMs = options.hitDurationMs || 420;
    this.destroyed = false;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'shin-voxel-canvas';
    this.canvas.dataset.characterId = this.characterId;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');

    // 僅胸像模式啟用離屏輪廓緩衝，供深色描邊與高光層次合成；戰場列直接繪製省效能
    this.layerCanvas = isRow ? null : document.createElement('canvas');
    this.layerCtx = this.layerCanvas ? this.layerCanvas.getContext('2d') : null;
    this.inkCanvas = isRow ? null : document.createElement('canvas');
    this.inkCtx = this.inkCanvas ? this.inkCanvas.getContext('2d') : null;

    if (this.container) {
      this.container.innerHTML = '';
      this.container.appendChild(this.canvas);
    }

    this.resize();
    ShinVoxelSprite.instances.add(this);
    this.renderNow(performance.now());
    ShinVoxelSprite._ensureSharedLoop();
  }

  resize() {
    if (this.destroyed || !this.canvas) return;
    if (this.autoSize && this.container) {
      const rect = this.container.getBoundingClientRect();
      const measured = Math.round(Math.min(rect.width, rect.height));
      if (measured >= 18) {
        this.size = measured;
      }
    }
    const rawDpr = Math.max(1, window.devicePixelRatio || 1);
    const effScale = Math.min(rawDpr * this.supersample, this.maxScale);
    const targetPx = Math.max(24, Math.min(Math.round(this.size * effScale), this.maxBackingPx));
    const nextRenderScale = targetPx / this.size;

    if (
      this.dpr !== rawDpr ||
      this.canvas.width !== targetPx ||
      this.canvas.height !== targetPx ||
      Math.abs(this.renderScale - nextRenderScale) > 0.001
    ) {
      this.dpr = rawDpr;
      this.effectiveScale = effScale;
      this.renderScale = nextRenderScale;
      this.canvas.width = targetPx;
      this.canvas.height = targetPx;
      this.canvas.style.width = '100%';
      this.canvas.style.height = '100%';
      if (this.layerCanvas && this.inkCanvas) {
        this.layerCanvas.width = targetPx;
        this.layerCanvas.height = targetPx;
        this.inkCanvas.width = targetPx;
        this.inkCanvas.height = targetPx;
      }
      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
      }
      this.renderNow(performance.now());
    }
  }

  getAnimState() {
    return this.animState;
  }

  getMetrics() {
    return {
      characterId: this.characterId,
      archetype: this.preset.archetype,
      hairStyle: this.preset.hairStyle,
      cloakStyle: this.preset.cloakStyle,
      weaponStyle: this.preset.weaponStyle,
      variant: this.variant,
      size: this.size,
      dpr: this.dpr,
      supersample: this.supersample,
      effectiveScale: Math.round(this.effectiveScale * 100) / 100,
      backingWidth: this.canvas ? this.canvas.width : 0,
      backingHeight: this.canvas ? this.canvas.height : 0,
      fpsLimit: this.fpsLimit,
      animState: this.animState
    };
  }

  setAnimState(nextState) {
    if (this.destroyed) return;
    if (nextState !== 'idle' && nextState !== 'attack' && nextState !== 'hit') return;
    this.animState = nextState;
    this.stateStartMs = performance.now();
    this.lastDrawMs = 0;
    this.renderNow(this.stateStartMs);
  }

  renderNow(now = performance.now()) {
    if (this.destroyed || !this.ctx) return;
    this.lastDrawMs = now;
    this._drawFrame(now);
  }

  _tickFromShared(now) {
    if (this.destroyed) return;
    // 畫面外或所屬容器隱藏時跳過繪製，節省背景 CPU 與電量
    if (this.container && this.container.offsetParent === null) return;
    const baseInterval = this.animState === 'idle' && this.fpsLimit < 60
      ? (1000 / this.fpsLimit)
      : 0;
    const minInterval = baseInterval > 0 ? baseInterval * ShinVoxelSprite.stats.adaptiveScale : 0;
    if (minInterval <= 0 || (now - this.lastDrawMs) >= minInterval) {
      this.lastDrawMs = now;
      this._drawFrame(now);
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    ShinVoxelSprite.instances.delete(this);
    ShinVoxelSprite._stopSharedLoopIfEmpty();
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.layerCanvas = null;
    this.layerCtx = null;
    this.inkCanvas = null;
    this.inkCtx = null;
  }

  _drawWeaponBackdropSilhouette(ctx, size, preset, breathe) {
    const pal = preset.palette;
    const facing = preset.facing || -1;
    ctx.save();
    // 以角色朝向擺放戲劇化武器剪影背光，加強胸像＋武器特寫層次
    if (facing === 1) {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    ctx.translate(size * 0.72, size * 0.44 + breathe * 1.1);
    ctx.rotate(-0.24);
    ctx.fillStyle = pal.silhouetteTint || 'rgba(130, 198, 255, 0.18)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = Math.max(0.9, size * 0.012);

    const ws = preset.weaponStyle;
    ctx.beginPath();
    if (ws === 'kyokaiShiyuuBlade') {
      ctx.moveTo(0, -size * 0.44);
      ctx.lineTo(size * 0.055, -size * 0.30);
      ctx.lineTo(size * 0.045, size * 0.30);
      ctx.lineTo(-size * 0.035, size * 0.30);
      ctx.lineTo(-size * 0.035, -size * 0.32);
      ctx.closePath();
    } else if (ws === 'karyotenScrollBaton') {
      ctx.roundRect(-size * 0.10, -size * 0.28, size * 0.20, size * 0.56, 3);
    } else if (ws === 'enTowerShield') {
      ctx.moveTo(-size * 0.18, -size * 0.32);
      ctx.lineTo(size * 0.18, -size * 0.32);
      ctx.lineTo(size * 0.16, size * 0.18);
      ctx.lineTo(0, size * 0.36);
      ctx.lineTo(-size * 0.16, size * 0.18);
      ctx.closePath();
    } else if (ws === 'biheiInfantrySpear') {
      ctx.moveTo(0, -size * 0.46);
      ctx.lineTo(size * 0.095, -size * 0.22);
      ctx.lineTo(size * 0.03, -size * 0.16);
      ctx.lineTo(size * 0.03, size * 0.38);
      ctx.lineTo(-size * 0.03, size * 0.38);
      ctx.lineTo(-size * 0.03, -size * 0.16);
      ctx.lineTo(-size * 0.095, -size * 0.22);
      ctx.closePath();
    } else if (ws === 'suugenCaptainSword') {
      ctx.moveTo(0, -size * 0.44);
      ctx.lineTo(size * 0.068, -size * 0.28);
      ctx.lineTo(size * 0.052, size * 0.24);
      ctx.lineTo(size * 0.14, size * 0.24);
      ctx.lineTo(size * 0.14, size * 0.30);
      ctx.lineTo(-size * 0.14, size * 0.30);
      ctx.lineTo(-size * 0.14, size * 0.24);
      ctx.lineTo(-size * 0.052, size * 0.24);
      ctx.lineTo(-size * 0.068, -size * 0.28);
      ctx.closePath();
    } else if (ws === 'weiSteelTowerShield' || ws === 'weiBronzeTowerShield') {
      ctx.moveTo(-size * 0.16, -size * 0.36);
      ctx.lineTo(size * 0.16, -size * 0.36);
      ctx.lineTo(size * 0.16, size * 0.24);
      ctx.lineTo(0, size * 0.38);
      ctx.lineTo(-size * 0.16, size * 0.24);
      ctx.closePath();
    } else if (ws === 'weiRecurveBow' || ws === 'weiDarkRecurveBow') {
      ctx.moveTo(-size * 0.04, -size * 0.42);
      ctx.quadraticCurveTo(size * 0.24, 0, -size * 0.04, size * 0.42);
      ctx.lineTo(-size * 0.10, size * 0.36);
      ctx.quadraticCurveTo(size * 0.14, 0, -size * 0.10, -size * 0.36);
      ctx.closePath();
    } else if (ws === 'rinkoDualBlades') {
      // 輪虎：交叉雙曲刃特寫剪影
      ctx.moveTo(-size * 0.16, -size * 0.42);
      ctx.quadraticCurveTo(size * 0.04, -size * 0.12, size * 0.14, size * 0.34);
      ctx.lineTo(size * 0.06, size * 0.36);
      ctx.quadraticCurveTo(-size * 0.04, -size * 0.10, -size * 0.22, -size * 0.36);
      ctx.closePath();
      ctx.moveTo(size * 0.20, -size * 0.40);
      ctx.quadraticCurveTo(size * 0.02, -size * 0.08, -size * 0.14, size * 0.34);
      ctx.lineTo(-size * 0.06, size * 0.36);
      ctx.quadraticCurveTo(size * 0.08, -size * 0.08, size * 0.26, -size * 0.34);
      ctx.closePath();
    } else if (ws === 'kanmeiGreatMace') {
      // 汗明：狼牙重錘特寫剪影
      ctx.moveTo(-size * 0.22, -size * 0.42);
      ctx.lineTo(size * 0.22, -size * 0.42);
      ctx.lineTo(size * 0.26, -size * 0.10);
      ctx.lineTo(size * 0.06, -size * 0.04);
      ctx.lineTo(size * 0.05, size * 0.42);
      ctx.lineTo(-size * 0.05, size * 0.42);
      ctx.lineTo(-size * 0.06, -size * 0.04);
      ctx.lineTo(-size * 0.26, -size * 0.10);
      ctx.closePath();
    } else if (ws === 'ribokuCommandFan') {
      // 李牧：軍師大羽扇剪影
      ctx.moveTo(0, size * 0.34);
      ctx.lineTo(-size * 0.26, -size * 0.16);
      ctx.quadraticCurveTo(0, -size * 0.46, size * 0.26, -size * 0.16);
      ctx.closePath();
    } else if (ws === 'bossHeavyGlaive' || ws === 'oukiGreatGlaive') {
      ctx.moveTo(-size * 0.04, -size * 0.46);
      ctx.lineTo(size * 0.20, -size * 0.28);
      ctx.lineTo(size * 0.15, -size * 0.02);
      ctx.lineTo(size * 0.05, size * 0.05);
      ctx.lineTo(size * 0.04, size * 0.42);
      ctx.lineTo(-size * 0.04, size * 0.42);
      ctx.closePath();
    } else {
      // shinLongsword 寬刃彎刀剪影
      ctx.moveTo(size * 0.04, -size * 0.45);
      ctx.quadraticCurveTo(size * 0.13, -size * 0.18, size * 0.08, size * 0.24);
      ctx.lineTo(-size * 0.05, size * 0.24);
      ctx.quadraticCurveTo(-size * 0.02, -size * 0.16, -size * 0.04, -size * 0.36);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawFrame(now) {
    const outCtx = this.ctx;
    const size = this.size;
    const isBust = this.variant !== 'row';
    const preset = this.preset;
    const pal = preset.palette;
    const prop = preset.proportions;
    const eyeCfg = preset.eyeStyle;
    const facing = preset.facing || -1; // -1 = 我方朝右前, +1 = 敵將朝左前
    const wSide = facing === 1 ? -1 : 1; // 武器手側（朝前景邊緣）
    const cSide = -wSide;                // 披風／副手側

    const elapsed = (now - this.birthMs) / 1000;
    const stateElapsedMs = now - this.stateStartMs;

    if (this.animState === 'attack' && stateElapsedMs >= this.attackDurationMs) {
      this.animState = 'idle';
      this.stateStartMs = now;
    } else if (this.animState === 'hit' && stateElapsedMs >= this.hitDurationMs) {
      this.animState = 'idle';
      this.stateStartMs = now;
    }

    // 精靈預烘焙幀快取：戰場列與地圖待機直接 drawImage 貼圖，大幅節省 80%+ 體素重繪開銷
    if (!isBust && this.animState === 'idle' && !this._bypassCache && this.canvas && this.canvas.width > 0) {
      const cycle = ShinVoxelSprite.CACHE_CYCLE_SEC;
      const phase = ((elapsed % cycle) + cycle) % cycle;
      const slot = Math.floor((phase / cycle) * ShinVoxelSprite.CACHE_FRAMES) % ShinVoxelSprite.CACHE_FRAMES;
      const key = `${this.characterId}:row:${this.canvas.width}:${facing}`;
      let bucket = ShinVoxelSprite._frameCache.get(key);
      if (bucket && bucket[slot]) {
        outCtx.setTransform(1, 0, 0, 1, 0, 0);
        outCtx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        outCtx.drawImage(bucket[slot], 0, 0);
        ShinVoxelSprite.stats.cacheHits += 1;
        return;
      }
      if (!bucket) {
        bucket = new Array(ShinVoxelSprite.CACHE_FRAMES);
        ShinVoxelSprite._frameCache.set(key, bucket);
      }
      const canonicalNow = this.birthMs + (slot / ShinVoxelSprite.CACHE_FRAMES) * cycle * 1000;
      this._bypassCache = true;
      this._drawFrame(canonicalNow);
      this._bypassCache = false;
      const snap = document.createElement('canvas');
      snap.width = this.canvas.width;
      snap.height = this.canvas.height;
      snap.getContext('2d').drawImage(this.canvas, 0, 0);
      bucket[slot] = snap;
      ShinVoxelSprite.stats.cacheMisses += 1;
      return;
    }

    const breathe = Math.sin(elapsed * 2.85);
    const capeWave = Math.sin(elapsed * 4.0);
    const capeWaveLag = Math.sin(elapsed * 4.0 - 0.85);
    const shimmerPos = (elapsed * 0.65) % 2.4;

    let bodyOffsetY = breathe * 0.11;
    let bodyOffsetX = 0;
    let bodyOffsetZ = 0;
    let torsoPitch = breathe * 0.024;
    let headYaw = Math.sin(elapsed * 1.32) * 0.05 * (-facing);
    let headPitch = breathe * 0.028;
    let weaponArmPitch = -0.84 + breathe * 0.06;
    let weaponArmYaw = 0.06 * wSide + Math.sin(elapsed * 2.15) * 0.03;
    let offArmPitch = 0.24 - breathe * 0.055;
    let capeAngle1 = 0.48 + capeWave * 0.13;
    let capeAngle2 = 0.28 + capeWaveLag * 0.15;
    let slashAlpha = 0;
    let slashProgress = 0;
    let hitFlashAlpha = 0;
    let shakePxX = 0;
    let shakePxY = 0;

    if (this.animState === 'attack') {
      const p = Math.max(0, Math.min(1, stateElapsedMs / this.attackDurationMs));
      if (p < 0.24) {
        const k = p / 0.24;
        bodyOffsetZ = -0.48 * k;
        torsoPitch = -0.14 * k;
        weaponArmPitch = -0.84 - 0.72 * k;
        weaponArmYaw = (0.06 - 0.18 * k) * wSide;
        offArmPitch = 0.24 + 0.42 * k;
        capeAngle1 = 0.48 + 0.24 * k;
        capeAngle2 = 0.28 + 0.22 * k;
      } else if (p < 0.66) {
        const k = (p - 0.24) / 0.42;
        const ease = 1 - Math.pow(1 - k, 3);
        bodyOffsetZ = -0.48 + 1.92 * ease;
        bodyOffsetY += Math.sin(k * Math.PI) * 0.32;
        torsoPitch = -0.14 + 0.32 * ease;
        weaponArmPitch = -1.56 + 2.24 * ease;
        weaponArmYaw = (-0.12 + 0.46 * ease) * wSide;
        offArmPitch = 0.66 - 0.86 * ease;
        capeAngle1 = 0.72 + 0.38 * ease;
        capeAngle2 = 0.50 + 0.35 * ease;
        slashProgress = k;
        slashAlpha = Math.sin(k * Math.PI) * 0.96;
      } else {
        const k = (p - 0.66) / 0.34;
        const inv = 1 - k;
        bodyOffsetZ = 1.44 * inv;
        torsoPitch = 0.18 * inv;
        weaponArmPitch = -0.84 + 1.52 * inv;
        weaponArmYaw = (0.06 + 0.30 * inv) * wSide;
        offArmPitch = 0.24 - 0.44 * inv;
        capeAngle1 = 0.48 + 0.62 * inv;
        capeAngle2 = 0.28 + 0.56 * inv;
      }
    } else if (this.animState === 'hit') {
      const p = Math.max(0, Math.min(1, stateElapsedMs / this.hitDurationMs));
      const decay = 1 - p;
      shakePxX = Math.sin(p * Math.PI * 9) * (size * 0.05) * decay;
      shakePxY = Math.cos(p * Math.PI * 7) * (size * 0.022) * decay;
      bodyOffsetZ = -0.75 * Math.sin(p * Math.PI);
      torsoPitch = -0.24 * Math.sin(p * Math.PI);
      headPitch = -0.20 * Math.sin(p * Math.PI);
      weaponArmPitch = -1.10 * decay - 0.84 * p;
      capeAngle1 = 0.48 - 0.20 * decay;
      capeAngle2 = 0.28 + 0.30 * Math.sin(p * Math.PI * 3);
      hitFlashAlpha = p < 0.24 ? 0.88 : (p > 0.36 && p < 0.62 ? 0.68 : Math.max(0, 0.28 * decay));
    }

    // 清空主畫布與繪製背景光暈＋武器剪影層
    outCtx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    outCtx.clearRect(0, 0, size, size);
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    if (isBust) {
      const bgGlow = outCtx.createRadialGradient(
        size * (facing === 1 ? 0.56 : 0.44), size * 0.42, size * 0.06,
        size * 0.50, size * 0.52, size * 0.64
      );
      bgGlow.addColorStop(0, pal.bgGlow[0]);
      bgGlow.addColorStop(0.56, pal.bgGlow[1]);
      bgGlow.addColorStop(1, 'rgba(5, 8, 16, 0)');
      outCtx.fillStyle = bgGlow;
      outCtx.fillRect(0, 0, size, size);
      this._drawWeaponBackdropSilhouette(outCtx, size, preset, breathe);
    }

    // 胸像模式先畫於 layerCtx 以便外圍疊加深色描邊；戰場列直接繪於 outCtx 節流省效能
    const ctx = (isBust && this.layerCtx) ? this.layerCtx : outCtx;
    if (ctx !== outCtx) {
      ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    const camYaw = facing === 1 ? 0.34 : -0.34;
    const camPitch = 0.16;
    const cosY = Math.cos(camYaw);
    const sinY = Math.sin(camYaw);
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);

    const unitScale = size / prop.camScale;
    const originX = size * prop.originX + shakePxX;
    const originY = size * prop.originY + shakePxY;

    const rotX = (pt, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return { x: pt.x, y: pt.y * c - pt.z * s, z: pt.y * s + pt.z * c };
    };
    const rotY = (pt, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return { x: pt.x * c + pt.z * s, y: pt.y, z: -pt.x * s + pt.z * c };
    };

    const projectPt = (pt) => {
      const x1 = pt.x * cosY - pt.z * sinY;
      const z1 = pt.x * sinY + pt.z * cosY;
      const y2 = pt.y * cosP - z1 * sinP;
      const z2 = pt.y * sinP + z1 * cosP;
      return {
        x: x1,
        y: y2,
        z: z2,
        sx: originX + x1 * unitScale,
        sy: originY - y2 * unitScale
      };
    };

    const faces = [];
    const defaultStroke = isBust ? 'rgba(6, 10, 22, 0.44)' : 'rgba(6, 10, 22, 0.56)';

    const pushQuad = (pts3d, fill, stroke = defaultStroke, zBias = 0, rim = null, sortAnchor3d = null) => {
      const proj = pts3d.map(projectPt);
      const e1x = proj[1].x - proj[0].x;
      const e1y = proj[1].y - proj[0].y;
      const e2x = proj[2].x - proj[0].x;
      const e2y = proj[2].y - proj[0].y;
      const nz = e1x * e2y - e1y * e2x;
      if (nz <= 0.0001) return;
      const zBase = sortAnchor3d
        ? projectPt(sortAnchor3d).z
        : (proj[0].z + proj[1].z + proj[2].z + proj[3].z) * 0.25;
      faces.push({ proj, fill, stroke, zAvg: zBase + zBias, rim });
    };

    const addBox = (box, colors, transformFn, zBias = 0) => {
      const x0 = Math.min(box.x0, box.x1);
      const x1 = Math.max(box.x0, box.x1);
      const y0 = Math.min(box.y0, box.y1);
      const y1 = Math.max(box.y0, box.y1);
      const z0 = Math.min(box.z0, box.z1);
      const z1 = Math.max(box.z0, box.z1);
      const raw = [
        { x: x0, y: y0, z: z1 },
        { x: x1, y: y0, z: z1 },
        { x: x1, y: y1, z: z1 },
        { x: x0, y: y1, z: z1 },
        { x: x0, y: y0, z: z0 },
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x0, y: y1, z: z0 }
      ];
      const v = transformFn ? raw.map(transformFn) : raw;
      const stroke = colors.stroke === undefined ? defaultStroke : colors.stroke;
      pushQuad([v[0], v[1], v[2], v[3]], colors.front, stroke, zBias, colors.rimFront || null);
      pushQuad([v[5], v[4], v[7], v[6]], colors.back || colors.side, stroke, zBias);
      pushQuad([v[1], v[5], v[6], v[2]], colors.right || colors.side, stroke, zBias, colors.rimRight || null);
      pushQuad([v[4], v[0], v[3], v[7]], colors.left || colors.side, stroke, zBias, colors.rimLeft || null);
      pushQuad([v[3], v[2], v[6], v[7]], colors.top, stroke, zBias, colors.rimTop || null);
      pushQuad([v[4], v[5], v[1], v[0]], colors.bottom || colors.side, stroke, zBias);
    };

    const addFrontPatch = (x0, y0, x1, y1, z, fill, transformFn, zBias = 0.04, sortAnchor = null, stroke = null) => {
      const ax0 = Math.min(x0, x1);
      const ax1 = Math.max(x0, x1);
      const raw = [
        { x: ax0, y: y0, z },
        { x: ax1, y: y0, z },
        { x: ax1, y: y1, z },
        { x: ax0, y: y1, z }
      ];
      const v = transformFn ? raw.map(transformFn) : raw;
      const anchor3d = sortAnchor ? (transformFn ? transformFn(sortAnchor) : sortAnchor) : null;
      pushQuad(v, fill, stroke, zBias, null, anchor3d);
    };

    const addTiltedPatch = (x0, x1, yBotL, yBotR, thick, z, fill, transformFn, zBias = 0.05, sortAnchor = null) => {
      const raw = [
        { x: x0, y: yBotL, z },
        { x: x1, y: yBotR, z },
        { x: x1, y: yBotR + thick, z },
        { x: x0, y: yBotL + thick, z }
      ];
      const v = transformFn ? raw.map(transformFn) : raw;
      const anchor3d = sortAnchor ? (transformFn ? transformFn(sortAnchor) : sortAnchor) : null;
      pushQuad(v, fill, null, zBias, null, anchor3d);
    };

    const makeMat = (frontGrad, topGrad, sideColor, rimTop = null, stroke = defaultStroke) => ({
      front: Array.isArray(frontGrad) ? { grad: frontGrad, dir: 'd' } : frontGrad,
      top: Array.isArray(topGrad) ? { grad: topGrad, dir: 'h' } : topGrad,
      left: Array.isArray(frontGrad) ? { grad: [frontGrad[0], frontGrad[frontGrad.length - 1]], dir: 'v' } : sideColor,
      right: sideColor,
      side: sideColor,
      back: sideColor,
      stroke,
      rimTop
    });

    const skinMat = makeMat(pal.skinFront, pal.skinTop, pal.skinSide, null, 'rgba(105, 62, 36, 0.30)');
    const hairMat = makeMat(pal.hairFront, pal.hairTop, pal.hairSide, 'rgba(150, 178, 224, 0.30)');
    const armorBaseMat = makeMat(pal.armorBase, [pal.armorBase[0], pal.armorBase[1]], pal.armorBase[pal.armorBase.length - 1], 'rgba(165, 208, 255, 0.38)');
    const armorLameMat = makeMat(pal.armorLame, [pal.armorLame[0], pal.armorLame[1]], pal.armorLame[pal.armorLame.length - 1], 'rgba(195, 228, 255, 0.48)');
    const trimMat = makeMat(pal.trim, ['#fffdf0', pal.trim[0]], pal.trim[pal.trim.length - 1], 'rgba(255, 252, 224, 0.68)', 'rgba(72, 46, 8, 0.38)');
    const accentMat = makeMat(pal.accent, pal.accent[0], pal.accent[pal.accent.length - 1], 'rgba(255, 220, 220, 0.38)');
    const cloakOuterMat = makeMat(pal.cloakOuter, [pal.cloakOuter[0], pal.cloakOuter[1]], pal.cloakOuter[pal.cloakOuter.length - 1], 'rgba(255, 232, 224, 0.46)');
    const cloakMidMat = makeMat(pal.cloakMid, pal.cloakMid[0], pal.cloakMid[pal.cloakMid.length - 1]);
    const cloakDeepMat = makeMat(pal.cloakDeep, pal.cloakDeep[0], pal.cloakDeep[pal.cloakDeep.length - 1]);

    const rootTransform = (pt) => {
      let p = { x: pt.x, y: pt.y - 4.2, z: pt.z };
      p = rotX(p, torsoPitch);
      return {
        x: p.x + bodyOffsetX,
        y: p.y + 4.2 + bodyOffsetY,
        z: p.z + bodyOffsetZ
      };
    };

    const capeUpperTf = (pt) => {
      let p = { x: pt.x, y: pt.y - 7.85, z: pt.z + 1.15 };
      p = rotX(p, -capeAngle1);
      p = { x: p.x, y: p.y + 7.85, z: p.z - 1.15 };
      return rootTransform(p);
    };
    const capeJoint = capeUpperTf({ x: 0, y: 4.6, z: -1.6 });
    const capeLowerTf = (pt) => {
      let p = { x: pt.x, y: pt.y - 4.6, z: pt.z + 1.6 };
      p = rotX(p, -(capeAngle1 + capeAngle2));
      return { x: p.x + capeJoint.x, y: p.y + capeJoint.y, z: p.z + capeJoint.z };
    };

    const sw = prop.shoulderW;
    const tw = prop.torsoW;
    const hw = prop.headW;
    const headTopY = 8.35 + prop.headH;

    /* ==================== 1. 獨立披風／斗篷剪裁（按角色獨立幾何） ==================== */
    if (preset.cloakStyle === 'shinCrimsonCape') {
      // 信：高領立體紅披風＋三褶波浪摺痕＋金下擺
      addBox({ x0: -2.95, y0: 7.55, z0: -1.78, x1: 2.55, y1: 8.55, z1: -0.78 }, cloakOuterMat, rootTransform, -0.02);
      addBox({ x0: -3.85, y0: 4.55, z0: -2.25, x1: -2.15, y1: 7.95, z1: -1.32 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -2.22, y0: 4.55, z0: -1.82, x1: -0.15, y1: 7.90, z1: -1.14 }, cloakMidMat, capeUpperTf, -0.06);
      addBox({ x0: -0.22, y0: 4.55, z0: -2.02, x1: 2.35, y1: 7.85, z1: -1.18 }, cloakDeepMat, capeUpperTf, -0.07);
      addBox({ x0: -4.15, y0: 2.85, z0: -2.28, x1: -2.15, y1: 4.65, z1: -1.35 }, cloakOuterMat, capeLowerTf, -0.08);
      addBox({ x0: -2.22, y0: 2.85, z0: -1.85, x1: 0.45, y1: 4.65, z1: -1.20 }, cloakMidMat, capeLowerTf, -0.09);
      addBox({ x0: -4.15, y0: 2.52, z0: -2.28, x1: 0.45, y1: 2.88, z1: -1.28 }, trimMat, capeLowerTf, -0.08);
    } else if (preset.cloakStyle === 'kyokaiAquaShawl') {
      // 羌瘣：輕盈雪白水藍絲巾披肩＋雙尾飄帶（完全不同於厚重披風）
      addBox({ x0: -2.35, y0: 7.52, z0: -1.32, x1: 2.35, y1: 8.38, z1: 1.05 }, cloakOuterMat, rootTransform, 0.01);
      addBox({ x0: -3.75, y0: 5.20, z0: -2.10, x1: -2.10, y1: 7.95, z1: -1.25 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -2.95, y0: 3.15, z0: -2.18, x1: -1.85, y1: 5.35, z1: -1.42 }, cloakMidMat, capeLowerTf, -0.07);
      addBox({ x0: -4.25, y0: 3.60, z0: -2.30, x1: -3.02, y1: 5.85, z1: -1.55 }, cloakOuterMat, capeLowerTf, -0.06);
      addBox({ x0: -4.25, y0: 3.35, z0: -2.30, x1: -3.02, y1: 3.64, z1: -1.55 }, trimMat, capeLowerTf, -0.06);
    } else if (preset.cloakStyle === 'karyotenOwlMino') {
      // 河了貂：標誌性圓弧多層編織羽毛蓑衣斗篷（三段覆瓦層＋紅領繩結）
      addBox({ x0: -2.85, y0: 6.75, z0: -1.72, x1: 2.85, y1: 8.28, z1: 1.44 }, cloakOuterMat, rootTransform, 0.03);
      addBox({ x0: -3.28, y0: 5.35, z0: -1.88, x1: 3.15, y1: 6.85, z1: 1.54 }, cloakMidMat, rootTransform, 0.02);
      addBox({ x0: -3.55, y0: 3.92, z0: -1.96, x1: 3.32, y1: 5.45, z1: 1.48 }, cloakOuterMat, rootTransform, 0.01);
      // 紅繩領結與蓑衣羽紋
      const minoAnchor = { x: 0, y: 7.62, z: 1.46 };
      addFrontPatch(-1.35, 7.72, 1.35, 8.08, 1.48, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, minoAnchor);
      addFrontPatch(-0.42, 7.12, 0.42, 7.78, 1.50, pal.trim[0], rootTransform, 0.06, minoAnchor);
      if (isBust) {
        const featherAnchor = { x: 0, y: 6.10, z: 1.56 };
        [-2.2, -1.1, 0, 1.1, 2.2].forEach((fx) => {
          addFrontPatch(fx - 0.24, 5.65, fx + 0.24, 6.22, 1.58, pal.cloakDeep[1], rootTransform, 0.05, featherAnchor);
          addFrontPatch(fx - 0.18, 4.30, fx + 0.18, 4.86, 1.52, pal.cloakDeep[0], rootTransform, 0.05, { x: 0, y: 4.58, z: 1.50 });
        });
      }
    } else if (preset.cloakStyle === 'enHeavyMantle') {
      // 淵：厚實深森軍用戰披＋銅扣寬肩護墊
      addBox({ x0: -3.55, y0: 7.35, z0: -1.90, x1: 3.35, y1: 8.48, z1: -0.75 }, cloakOuterMat, rootTransform, -0.02);
      addBox({ x0: -3.95, y0: 4.35, z0: -2.18, x1: -1.55, y1: 7.72, z1: -1.15 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -1.62, y0: 4.35, z0: -1.92, x1: 2.95, y1: 7.65, z1: -1.12 }, cloakMidMat, capeUpperTf, -0.06);
      addBox({ x0: -4.05, y0: 3.05, z0: -2.18, x1: 1.45, y1: 4.45, z1: -1.25 }, cloakDeepMat, capeLowerTf, -0.08);
    } else if (preset.cloakStyle === 'biheiShortPoncho') {
      // 尾平：步兵短赭褐粗布披巾（斜掛單肩不規則下擺）
      addBox({ x0: -2.85, y0: 7.22, z0: -1.48, x1: 2.38, y1: 8.32, z1: 1.08 }, cloakOuterMat, rootTransform, 0.02);
      addBox({ x0: -3.45, y0: 5.58, z0: -1.85, x1: -1.65, y1: 7.68, z1: -0.95 }, cloakMidMat, capeUpperTf, -0.04);
      addBox({ x0: -1.72, y0: 5.95, z0: -1.72, x1: 0.85, y1: 7.45, z1: -1.05 }, cloakDeepMat, capeUpperTf, -0.06);
      addFrontPatch(-2.25, 7.35, -1.55, 7.82, 1.12, pal.trim[0], rootTransform, 0.05, { x: -1.9, y: 7.58, z: 1.10 });
    } else if (preset.cloakStyle === 'suugenHalfCape') {
      // 崇：俐落非對稱深緋紅左肩半披風＋銀扣
      addBox({ x0: -3.15, y0: 7.48, z0: -1.62, x1: -0.25, y1: 8.48, z1: 1.15 }, cloakOuterMat, rootTransform, 0.03);
      addBox({ x0: -3.95, y0: 4.35, z0: -2.12, x1: -1.45, y1: 7.85, z1: -1.10 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -4.25, y0: 2.95, z0: -2.18, x1: -1.75, y1: 4.45, z1: -1.25 }, cloakMidMat, capeLowerTf, -0.07);
      addFrontPatch(-1.95, 7.52, -1.25, 8.05, 1.19, { grad: pal.accent, dir: 'd' }, rootTransform, 0.06, { x: -1.6, y: 7.78, z: 1.17 });
    } else if (preset.cloakStyle === 'weiInfantryMantle') {
      // 魏重步兵：厚實短幅軍披（右後收束，突顯重盾與方正鎧肩）
      addBox({ x0: -2.45, y0: 7.45, z0: -1.72, x1: 2.95, y1: 8.42, z1: -0.78 }, cloakOuterMat, rootTransform, -0.02);
      addBox({ x0: 1.55, y0: 4.85, z0: -2.10, x1: 3.45, y1: 7.82, z1: -1.18 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -1.65, y0: 4.95, z0: -1.85, x1: 1.62, y1: 7.72, z1: -1.14 }, cloakMidMat, capeUpperTf, -0.06);
    } else if (preset.cloakStyle === 'weiQuiverMantle') {
      // 魏弓手：斜掛箭筒＋露肩羽箭尾羽（甲朱紅羽／乙金黃羽）與輕捷短圍巾
      const quiverMat = makeMat(['#6e4828', '#422814', '#261509'], '#8c5e36', '#36200f');
      addBox({ x0: -2.15, y0: 7.55, z0: -1.28, x1: 2.35, y1: 8.32, z1: 1.04 }, cloakOuterMat, rootTransform, 0.01);
      // 右後肩斜背箭筒與 3 支箭羽
      addBox({ x0: 1.55, y0: 6.45, z0: -2.28, x1: 3.05, y1: 9.75, z1: -1.12 }, quiverMat, rootTransform, -0.03);
      addBox({ x0: 1.72, y0: 9.68, z0: -2.12, x1: 2.12, y1: 11.15, z1: -1.72 }, trimMat, rootTransform, -0.02);
      addBox({ x0: 2.18, y0: 9.72, z0: -1.96, x1: 2.58, y1: 11.32, z1: -1.56 }, trimMat, rootTransform, -0.02);
      addBox({ x0: 2.58, y0: 9.65, z0: -1.78, x1: 2.95, y1: 10.95, z1: -1.38 }, accentMat, rootTransform, -0.02);
    } else if (preset.cloakStyle === 'rinkoSplitScarf') {
      // 輪虎：緊束高領緋紅刺客圍巾＋朝身後飛揚的雙叉燕尾飄帶
      const tailA0 = Math.min(cSide * 1.45, cSide * 3.85);
      const tailA1 = Math.max(cSide * 1.45, cSide * 3.85);
      const tailB0 = Math.min(cSide * 2.55, cSide * 4.55);
      const tailB1 = Math.max(cSide * 2.55, cSide * 4.55);
      addBox({ x0: -2.28, y0: 7.48, z0: -1.34, x1: 2.28, y1: 8.46, z1: 1.24 }, cloakOuterMat, rootTransform, 0.04);
      addBox({ x0: -2.02, y0: 7.12, z0: 0.92, x1: 2.02, y1: 7.62, z1: 1.38 }, trimMat, rootTransform, 0.05);
      addBox({ x0: tailA0, y0: 5.55, z0: -2.22, x1: tailA1, y1: 8.05, z1: -1.28 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: tailB0, y0: 3.45, z0: -2.35, x1: tailB1, y1: 5.85, z1: -1.52 }, cloakMidMat, capeLowerTf, -0.07);
      addBox({ x0: tailA0, y0: 3.85, z0: -2.05, x1: tailA1 * 0.72, y1: 5.75, z1: -1.35 }, cloakDeepMat, capeLowerTf, -0.08);
    } else if (preset.cloakStyle === 'kanmeiColossusCape') {
      // 汗明：巨幅楚國帝王毛領厚戰披（寬幅覆肩＋金邊下擺）
      const c0 = Math.min(cSide * 1.65, cSide * 4.55);
      const c1 = Math.max(cSide * 1.65, cSide * 4.55);
      addBox({ x0: -3.65, y0: 7.45, z0: -2.10, x1: 3.65, y1: 8.95, z1: -0.68 }, trimMat, rootTransform, -0.01);
      addBox({ x0: -3.25, y0: 4.15, z0: -2.36, x1: 3.25, y1: 7.95, z1: -1.22 }, cloakMidMat, capeUpperTf, -0.05);
      addBox({ x0: c0, y0: 4.05, z0: -2.42, x1: c1, y1: 8.15, z1: -1.28 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -3.35, y0: 2.65, z0: -2.44, x1: 3.45, y1: 4.25, z1: -1.36 }, cloakDeepMat, capeLowerTf, -0.08);
      addBox({ x0: -3.35, y0: 2.38, z0: -2.44, x1: 3.45, y1: 2.72, z1: -1.34 }, trimMat, capeLowerTf, -0.07);
    } else if (preset.cloakStyle === 'ribokuFurMantle') {
      // 李牧：華貴象牙白貂皮高毛領＋大將軍長披風（一眼可辨的文武大帥剪裁）
      const furMat = makeMat(['#ffffff', '#ebe3cf', '#bfb396'], ['#ffffff', '#f5efe0'], '#b3a78c', 'rgba(255, 255, 255, 0.86)');
      const f0 = Math.min(cSide * 1.35, cSide * 3.75);
      const f1 = Math.max(cSide * 1.35, cSide * 3.75);
      addBox({ x0: -2.95, y0: 7.42, z0: -1.86, x1: 2.95, y1: 8.84, z1: 1.05 }, furMat, rootTransform, 0.02);
      addBox({ x0: -2.55, y0: 4.35, z0: -2.18, x1: 2.55, y1: 7.82, z1: -1.16 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: f0, y0: 4.25, z0: -2.26, x1: f1, y1: 7.92, z1: -1.24 }, cloakMidMat, capeUpperTf, -0.05);
      addBox({ x0: -2.65, y0: 2.72, z0: -2.24, x1: 2.85, y1: 4.45, z1: -1.28 }, cloakDeepMat, capeLowerTf, -0.08);
      addBox({ x0: -2.65, y0: 2.48, z0: -2.24, x1: 2.85, y1: 2.78, z1: -1.26 }, trimMat, capeLowerTf, -0.07);
    } else {
      // 縛虎申（敵將）：巨幅破陣深緋黑戰將披風（向朝向後方右飛）
      addBox({ x0: -2.85, y0: 7.45, z0: -1.88, x1: 3.45, y1: 8.68, z1: -0.78 }, cloakOuterMat, rootTransform, -0.02);
      addBox({ x0: 1.85, y0: 4.35, z0: -2.30, x1: 4.15, y1: 8.05, z1: -1.25 }, cloakOuterMat, capeUpperTf, -0.04);
      addBox({ x0: -2.45, y0: 4.35, z0: -1.95, x1: 1.92, y1: 7.90, z1: -1.18 }, cloakMidMat, capeUpperTf, -0.06);
      addBox({ x0: 1.65, y0: 2.75, z0: -2.35, x1: 4.45, y1: 4.48, z1: -1.32 }, cloakDeepMat, capeLowerTf, -0.08);
    }

    /* ==================== 2. 獨立軀幹／護甲剪裁 ==================== */
    if (preset.armorStyle !== 'karyotenStrategistRobe') {
      addBox({ x0: -tw, y0: 4.45, z0: -1.12, x1: tw, y1: 8.05, z1: 1.08 }, armorBaseMat, rootTransform);
      addBox({ x0: -1.15, y0: 7.95, z0: -0.92, x1: 1.15, y1: 8.50, z1: 0.92 }, {
        front: { grad: [pal.armorBase[1], pal.armorBase[2]], dir: 'v' },
        top: pal.armorBase[0],
        side: pal.armorBase[2],
        stroke: defaultStroke
      }, rootTransform);
    } else {
      // 河了貂：蓑衣內露暖棕戰袍與護頸
      addBox({ x0: -1.22, y0: 7.95, z0: -0.95, x1: 1.22, y1: 8.48, z1: 0.98 }, armorLameMat, rootTransform);
    }

    if (preset.armorStyle === 'shinBlueLamellar') {
      // 信：三段層疊深藍戰甲＋金中脊＋紅戰帶
      const lameTopA = { x: 0, y: 7.27, z: 1.26 };
      const lameMidA = { x: 0, y: 6.17, z: 1.22 };
      addBox({ x0: -1.92, y0: 6.72, z0: 0.72, x1: 1.92, y1: 7.82, z1: 1.26 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: -1.86, y0: 5.72, z0: 0.72, x1: 1.86, y1: 6.62, z1: 1.22 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: -1.80, y0: 4.78, z0: 0.72, x1: 1.80, y1: 5.62, z1: 1.18 }, armorBaseMat, rootTransform, 0.02);
      addFrontPatch(-1.72, 7.52, 1.72, 7.78, 1.29, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, lameTopA);
      addFrontPatch(-0.46, 6.72, 0.46, 7.56, 1.29, { grad: pal.trim, dir: 'd' }, rootTransform, 0.05, lameTopA);
      addFrontPatch(-0.44, 5.72, 0.44, 6.62, 1.25, { grad: pal.trim, dir: 'v' }, rootTransform, 0.05, lameMidA);
      addBox({ x0: -2.10, y0: 3.72, z0: -1.18, x1: 2.10, y1: 4.62, z1: 1.20 }, accentMat, rootTransform, 0.02);
      addBox({ x0: -0.68, y0: 3.82, z0: 1.10, x1: 0.68, y1: 4.54, z1: 1.34 }, trimMat, rootTransform, 0.05);
      // 雙層肩甲
      addBox({ x0: -sw, y0: 7.22, z0: -1.28, x1: -1.85, y1: 8.28, z1: 1.30 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: -sw - 0.1, y0: 6.52, z0: -1.22, x1: -1.96, y1: 7.26, z1: 1.24 }, armorBaseMat, rootTransform, 0.02);
      addBox({ x0: 1.85, y0: 7.22, z0: -1.28, x1: sw, y1: 8.28, z1: 1.30 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: 1.96, y0: 6.52, z0: -1.22, x1: sw + 0.1, y1: 7.26, z1: 1.24 }, armorBaseMat, rootTransform, 0.02);
    } else if (preset.armorStyle === 'kyokaiShiyuuTunic') {
      // 羌瘣：修身雪白青紋交領武服＋青玉束腰（無笨重肩甲）
      const tunicA = { x: 0, y: 6.3, z: 1.14 };
      addFrontPatch(-1.62, 5.05, 1.62, 7.62, 1.13, { grad: pal.armorBase, dir: 'v' }, rootTransform, 0.03, tunicA);
      addTiltedPatch(-1.35, 0.25, 7.68, 6.42, 0.36, 1.16, { grad: pal.armorLame, dir: 'h' }, rootTransform, 0.05, tunicA);
      addTiltedPatch(-0.25, 1.35, 6.42, 7.68, 0.36, 1.16, { grad: pal.armorLame, dir: 'h' }, rootTransform, 0.05, tunicA);
      addBox({ x0: -1.88, y0: 3.82, z0: -1.16, x1: 1.88, y1: 4.88, z1: 1.18 }, armorLameMat, rootTransform, 0.03);
      addFrontPatch(-1.72, 4.18, 1.72, 4.48, 1.21, pal.trim[0], rootTransform, 0.06, { x: 0, y: 4.35, z: 1.19 });
      addBox({ x0: -sw, y0: 7.05, z0: -1.08, x1: -1.72, y1: 8.05, z1: 1.08 }, cloakOuterMat, rootTransform, 0.02);
      addBox({ x0: 1.72, y0: 7.05, z0: -1.08, x1: sw, y1: 8.05, z1: 1.08 }, cloakOuterMat, rootTransform, 0.02);
    } else if (preset.armorStyle === 'enBulwarkPlate') {
      // 淵：寬厚鐵藍重胸甲＋交叉銅護胸帶＋厚重肩甲
      const plateA = { x: 0, y: 6.4, z: 1.28 };
      addBox({ x0: -2.14, y0: 5.15, z0: 0.72, x1: 2.14, y1: 7.82, z1: 1.28 }, armorLameMat, rootTransform, 0.02);
      addFrontPatch(-1.95, 7.35, 1.95, 7.72, 1.31, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, plateA);
      addTiltedPatch(-1.85, 1.85, 7.18, 5.45, 0.36, 1.31, { grad: pal.trim, dir: 'd' }, rootTransform, 0.06, plateA);
      addBox({ x0: -2.32, y0: 3.72, z0: -1.22, x1: 2.32, y1: 4.78, z1: 1.26 }, trimMat, rootTransform, 0.03);
      addBox({ x0: -sw, y0: 6.75, z0: -1.36, x1: -2.05, y1: 8.32, z1: 1.38 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: 2.05, y0: 6.75, z0: -1.36, x1: sw, y1: 8.32, z1: 1.38 }, armorLameMat, rootTransform, 0.03);
      addFrontPatch(-sw + 0.1, 7.95, -2.15, 8.22, 1.40, pal.trim[0], rootTransform, 0.06, { x: -2.7, y: 7.6, z: 1.38 });
      addFrontPatch(2.15, 7.95, sw - 0.1, 8.22, 1.40, pal.trim[0], rootTransform, 0.06, { x: 2.7, y: 7.6, z: 1.38 });
    } else if (preset.armorStyle === 'biheiBrigandine') {
      // 尾平：橄欖綠皮甲背心＋米褐麻衣＋繩索腰帶
      const vestA = { x: 0, y: 6.3, z: 1.22 };
      addBox({ x0: -1.78, y0: 5.05, z0: 0.72, x1: 1.78, y1: 7.58, z1: 1.22 }, armorBaseMat, rootTransform, 0.02);
      addFrontPatch(-0.22, 5.15, 0.22, 7.45, 1.24, pal.armorLame[1], rootTransform, 0.05, vestA);
      addBox({ x0: -1.94, y0: 3.85, z0: -1.16, x1: 1.94, y1: 4.65, z1: 1.18 }, trimMat, rootTransform, 0.03);
      addBox({ x0: -sw, y0: 6.82, z0: -1.06, x1: -1.76, y1: 7.92, z1: 1.06 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: 1.76, y0: 6.82, z0: -1.06, x1: sw, y1: 7.92, z1: 1.06 }, armorLameMat, rootTransform, 0.02);
    } else if (preset.armorStyle === 'suugenOfficerCuirass') {
      // 崇：深鐵灰步兵長精銳胸甲＋斜白戰帶＋右肩單甲
      const officerA = { x: 0, y: 6.4, z: 1.24 };
      addBox({ x0: -1.88, y0: 5.08, z0: 0.72, x1: 1.88, y1: 7.75, z1: 1.24 }, armorLameMat, rootTransform, 0.02);
      addFrontPatch(-1.72, 7.38, 1.72, 7.68, 1.27, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, officerA);
      addTiltedPatch(-1.70, 1.65, 5.20, 7.32, 0.38, 1.28, { grad: pal.accent, dir: 'h' }, rootTransform, 0.06, officerA);
      addBox({ x0: -2.06, y0: 3.78, z0: -1.18, x1: 2.06, y1: 4.68, z1: 1.20 }, cloakOuterMat, rootTransform, 0.02);
      addBox({ x0: 1.85, y0: 6.95, z0: -1.24, x1: sw, y1: 8.22, z1: 1.26 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: -sw, y0: 6.95, z0: -1.20, x1: -1.85, y1: 7.95, z1: 1.20 }, cloakOuterMat, rootTransform, 0.03);
    } else if (preset.armorStyle === 'weiHeavyShieldPlate') {
      // 魏重步兵甲／乙：厚重魏式紅鐵胸甲＋中央豎脊＋寬肩箱甲
      const heavyA = { x: 0, y: 6.4, z: 1.28 };
      addBox({ x0: -2.08, y0: 5.05, z0: 0.72, x1: 2.08, y1: 7.86, z1: 1.28 }, armorLameMat, rootTransform, 0.02);
      addFrontPatch(-1.92, 7.42, 1.92, 7.76, 1.31, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, heavyA);
      addFrontPatch(-0.34, 5.15, 0.34, 7.48, 1.31, { grad: pal.trim, dir: 'v' }, rootTransform, 0.05, heavyA);
      addBox({ x0: -2.24, y0: 3.75, z0: -1.20, x1: 2.24, y1: 4.72, z1: 1.24 }, armorBaseMat, rootTransform, 0.03);
      addBox({ x0: -sw, y0: 6.82, z0: -1.32, x1: -1.96, y1: 8.32, z1: 1.34 }, armorBaseMat, rootTransform, 0.03);
      addBox({ x0: 1.96, y0: 6.82, z0: -1.32, x1: sw, y1: 8.32, z1: 1.34 }, armorBaseMat, rootTransform, 0.03);
      addFrontPatch(-sw + 0.12, 7.92, -2.02, 8.20, 1.37, pal.trim[0], rootTransform, 0.06, { x: -2.6, y: 7.6, z: 1.34 });
      addFrontPatch(2.02, 7.92, sw - 0.12, 8.20, 1.37, pal.trim[0], rootTransform, 0.06, { x: 2.6, y: 7.6, z: 1.34 });
    } else if (preset.armorStyle === 'weiLightArcherVest') {
      // 魏弓手甲／乙：輕便皮鱗斥候背心＋斜跨箭筒皮帶＋輕革護肩
      const arcA = { x: 0, y: 6.3, z: 1.20 };
      addBox({ x0: -1.72, y0: 5.05, z0: 0.72, x1: 1.72, y1: 7.62, z1: 1.20 }, armorBaseMat, rootTransform, 0.02);
      addTiltedPatch(-1.60, 1.55, 5.30, 7.40, 0.34, 1.24, { grad: pal.trim, dir: 'h' }, rootTransform, 0.06, arcA);
      addBox({ x0: -1.86, y0: 3.85, z0: -1.14, x1: 1.86, y1: 4.65, z1: 1.16 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: -sw, y0: 7.05, z0: -1.02, x1: -1.68, y1: 7.98, z1: 1.04 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: 1.68, y0: 7.05, z0: -1.02, x1: sw, y1: 7.98, z1: 1.04 }, armorLameMat, rootTransform, 0.02);
    } else if (preset.armorStyle === 'bossSpikedPlate') {
      // 縛虎申：霸氣猩紅黑金重鎧＋巨型尖刺肩甲＋虎頭金紋胸牌
      const bossA = { x: 0, y: 6.45, z: 1.32 };
      addBox({ x0: -2.22, y0: 4.95, z0: 0.72, x1: 2.22, y1: 7.92, z1: 1.32 }, armorLameMat, rootTransform, 0.02);
      addFrontPatch(-1.95, 7.45, 1.95, 7.82, 1.35, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, bossA);
      addBox({ x0: -0.88, y0: 5.75, z0: 1.22, x1: 0.88, y1: 7.12, z1: 1.48 }, trimMat, rootTransform, 0.06);
      addBox({ x0: -2.38, y0: 3.70, z0: -1.26, x1: 2.38, y1: 4.78, z1: 1.30 }, trimMat, rootTransform, 0.03);
      // 巨大肩甲＋金屬肩刺
      addBox({ x0: -sw, y0: 6.82, z0: -1.42, x1: -2.08, y1: 8.48, z1: 1.42 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: 2.08, y0: 6.82, z0: -1.42, x1: sw, y1: 8.48, z1: 1.42 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: -sw - 0.35, y0: 8.32, z0: -0.38, x1: -sw + 0.45, y1: 9.25, z1: 0.38 }, trimMat, rootTransform, 0.05);
      addBox({ x0: sw - 0.45, y0: 8.32, z0: -0.38, x1: sw + 0.35, y1: 9.25, z1: 0.38 }, trimMat, rootTransform, 0.05);
    } else if (preset.armorStyle === 'rinkoAgileScale') {
      // 輪虎：貼身暗緋鱗甲背心＋交叉銀紋胸帶＋流線尖角輕肩甲
      const rkA = { x: 0, y: 6.35, z: 1.24 };
      addBox({ x0: -1.86, y0: 5.02, z0: 0.72, x1: 1.86, y1: 7.68, z1: 1.22 }, armorLameMat, rootTransform, 0.02);
      addTiltedPatch(-1.68, 1.68, 7.28, 5.28, 0.32, 1.26, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, rkA);
      addTiltedPatch(-1.68, 1.68, 5.28, 7.28, 0.32, 1.26, { grad: pal.accent, dir: 'h' }, rootTransform, 0.06, rkA);
      addBox({ x0: -1.98, y0: 3.82, z0: -1.16, x1: 1.98, y1: 4.72, z1: 1.20 }, cloakOuterMat, rootTransform, 0.03);
      addBox({ x0: -0.58, y0: 3.92, z0: 1.14, x1: 0.58, y1: 4.62, z1: 1.32 }, trimMat, rootTransform, 0.05);
      addBox({ x0: -sw, y0: 7.05, z0: -1.14, x1: -1.82, y1: 8.15, z1: 1.16 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: 1.82, y0: 7.05, z0: -1.14, x1: sw, y1: 8.15, z1: 1.16 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: -sw - 0.16, y0: 7.82, z0: -0.55, x1: -sw + 0.38, y1: 8.38, z1: 0.55 }, trimMat, rootTransform, 0.04);
      addBox({ x0: sw - 0.38, y0: 7.82, z0: -0.55, x1: sw + 0.16, y1: 8.38, z1: 0.55 }, trimMat, rootTransform, 0.04);
    } else if (preset.armorStyle === 'kanmeiTitanPlate') {
      // 汗明：特大號楚國重金雙層胸鎧＋巨型方盾肩甲＋玄鐵金紋戰腰
      const kmA = { x: 0, y: 6.45, z: 1.38 };
      addBox({ x0: -2.42, y0: 4.82, z0: 0.74, x1: 2.42, y1: 8.02, z1: 1.38 }, armorLameMat, rootTransform, 0.02);
      addFrontPatch(-2.22, 7.42, 2.22, 7.90, 1.41, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, kmA);
      addBox({ x0: -1.08, y0: 5.55, z0: 1.24, x1: 1.08, y1: 7.22, z1: 1.56 }, trimMat, rootTransform, 0.06);
      addFrontPatch(-0.62, 5.95, 0.62, 6.82, 1.59, { grad: pal.accent, dir: 'v' }, rootTransform, 0.07, kmA);
      addBox({ x0: -2.58, y0: 3.62, z0: -1.32, x1: 2.58, y1: 4.82, z1: 1.36 }, accentMat, rootTransform, 0.03);
      addBox({ x0: -0.95, y0: 3.74, z0: 1.24, x1: 0.95, y1: 4.72, z1: 1.48 }, trimMat, rootTransform, 0.05);
      // 雙層巨無霸肩甲
      addBox({ x0: -sw, y0: 6.72, z0: -1.52, x1: -2.20, y1: 8.68, z1: 1.52 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: 2.20, y0: 6.72, z0: -1.52, x1: sw, y1: 8.68, z1: 1.52 }, armorLameMat, rootTransform, 0.03);
      addBox({ x0: -sw - 0.24, y0: 7.95, z0: -1.18, x1: -2.35, y1: 8.95, z1: 1.18 }, trimMat, rootTransform, 0.05);
      addBox({ x0: 2.35, y0: 7.95, z0: -1.18, x1: sw + 0.24, y1: 8.95, z1: 1.18 }, trimMat, rootTransform, 0.05);
    } else if (preset.armorStyle === 'ribokuCourtRobe') {
      // 李牧：文官大帥深藍錦袍＋斜襟金線滾邊＋翠玉腰佩（無重鎧尖刺，剪影截然不同）
      const rbA = { x: 0, y: 6.35, z: 1.22 };
      addBox({ x0: -1.92, y0: 4.85, z0: 0.70, x1: 1.92, y1: 7.82, z1: 1.20 }, armorBaseMat, rootTransform, 0.02);
      addTiltedPatch(-1.62, 1.48, 7.68, 5.10, 0.36, 1.24, { grad: pal.trim, dir: 'h' }, rootTransform, 0.05, rbA);
      addTiltedPatch(-1.42, 0.42, 5.20, 7.62, 0.26, 1.23, { grad: pal.armorLame, dir: 'v' }, rootTransform, 0.04, rbA);
      addBox({ x0: -2.02, y0: 3.78, z0: -1.16, x1: 2.02, y1: 4.72, z1: 1.22 }, trimMat, rootTransform, 0.03);
      addBox({ x0: -0.46, y0: 3.86, z0: 1.16, x1: 0.46, y1: 4.64, z1: 1.36 }, accentMat, rootTransform, 0.06);
      addBox({ x0: -sw, y0: 6.95, z0: -1.12, x1: -1.85, y1: 8.02, z1: 1.12 }, armorLameMat, rootTransform, 0.02);
      addBox({ x0: 1.85, y0: 6.95, z0: -1.12, x1: sw, y1: 8.02, z1: 1.12 }, armorLameMat, rootTransform, 0.02);
    }

    /* ==================== 3. 副手側手臂 ==================== */
    const offArmX = cSide * (tw + 0.44);
    const offArmTf = (pt) => {
      let p = { x: pt.x - offArmX, y: pt.y - 7.1, z: pt.z };
      p = rotX(p, offArmPitch);
      p = { x: p.x + offArmX, y: p.y + 7.1, z: p.z };
      return rootTransform(p);
    };
    const sleeveMat = preset.armorStyle === 'biheiBrigandine' ? armorLameMat : armorBaseMat;
    addBox({ x0: offArmX - 0.46, y0: 5.05, z0: -0.76, x1: offArmX + 0.46, y1: 6.82, z1: 0.76 }, sleeveMat, offArmTf);
    addBox({ x0: offArmX - 0.50, y0: 4.55, z0: -0.80, x1: offArmX + 0.50, y1: 5.10, z1: 0.80 }, armorLameMat, offArmTf, 0.02);
    addBox({ x0: offArmX - 0.40, y0: 3.88, z0: -0.70, x1: offArmX + 0.40, y1: 4.58, z1: 0.70 }, skinMat, offArmTf);
    if (preset.weaponStyle === 'rinkoDualBlades') {
      // 輪虎副手第二把反握曲刀（真正 3D 雙刃骨架！）
      const offBladeSteel = makeMat(['#d8e6fa', '#7d93b5', '#445470'], ['#ffffff', '#e6f0ff'], '#586a8a', 'rgba(255, 255, 255, 0.90)');
      addBox({ x0: offArmX - 0.18, y0: 4.10, z0: -0.45, x1: offArmX + 0.18, y1: 4.55, z1: 1.15 }, cloakOuterMat, offArmTf, 0.08);
      addBox({ x0: offArmX - 0.42, y0: 3.92, z0: 1.10, x1: offArmX + 0.42, y1: 4.72, z1: 1.48 }, trimMat, offArmTf, 0.10);
      addBox({ x0: offArmX - 0.15, y0: 4.16, z0: 1.46, x1: offArmX + 0.15, y1: 4.74, z1: 5.25 }, offBladeSteel, offArmTf, 0.12);
      addBox({ x0: offArmX - 0.13, y0: 4.44, z0: 5.15, x1: offArmX + 0.13, y1: 5.02, z1: 6.35 }, trimMat, offArmTf, 0.13);
    }

    /* ==================== 4. 頭部：獨立五官、眼神角度、臉部特徵與髮型頭飾 ==================== */
    const headTf = (pt) => {
      let p = { x: pt.x, y: pt.y - 8.35, z: pt.z };
      p = rotY(p, headYaw);
      p = rotX(p, headPitch);
      p = { x: p.x, y: p.y + 8.35, z: p.z };
      return rootTransform(p);
    };

    const faceZ = 1.96;
    const faceAnchor = { x: 0, y: 10.12, z: faceZ };
    addBox({ x0: -hw, y0: 8.35, z0: -1.96, x1: hw, y1: headTopY, z1: faceZ }, skinMat, headTf);

    // 額頭陰影、氣色、鼻樑與專屬嘴型／鬍鬚
    addFrontPatch(-hw + 0.08, 10.72, hw - 0.08, 11.16, faceZ + 0.01, 'rgba(32, 20, 38, 0.16)', headTf, 0.015, faceAnchor);
    if (isBust && eyeCfg.cheekAlpha > 0) {
      addFrontPatch(-1.66, 9.18, -1.00, 9.50, faceZ + 0.01, `rgba(226, 108, 92, ${eyeCfg.cheekAlpha})`, headTf, 0.018, faceAnchor);
      addFrontPatch(1.00, 9.18, 1.66, 9.50, faceZ + 0.01, `rgba(226, 108, 92, ${eyeCfg.cheekAlpha})`, headTf, 0.018, faceAnchor);
      addFrontPatch(-0.14, 9.30, 0.14, 9.70, faceZ + 0.01, 'rgba(154, 94, 62, 0.28)', headTf, 0.02, faceAnchor);
    }

    // 嘴型與鬍鬚差異化（避免共用單一張臉）
    if (eyeCfg.mouthStyle === 'bucktooth') {
      // 尾平標誌性露門牙爽朗大笑
      addFrontPatch(-0.62, 8.70, 0.62, 9.10, faceZ + 0.016, '#5c1f1a', headTf, 0.026, faceAnchor);
      addFrontPatch(-0.34, 8.76, -0.04, 9.08, faceZ + 0.022, '#ffffff', headTf, 0.035, faceAnchor);
      addFrontPatch(0.04, 8.76, 0.34, 9.08, faceZ + 0.022, '#ffffff', headTf, 0.035, faceAnchor);
    } else if (eyeCfg.mouthStyle === 'smile') {
      // 河了貂明朗微揚嘴角
      addFrontPatch(-0.42, 8.84, 0.42, 8.98, faceZ + 0.016, 'rgba(164, 82, 58, 0.82)', headTf, 0.025, faceAnchor);
      addFrontPatch(-0.52, 8.92, -0.34, 9.04, faceZ + 0.016, 'rgba(164, 82, 58, 0.72)', headTf, 0.025, faceAnchor);
      addFrontPatch(0.34, 8.92, 0.52, 9.04, faceZ + 0.016, 'rgba(164, 82, 58, 0.72)', headTf, 0.025, faceAnchor);
    } else if (eyeCfg.mouthStyle === 'calm') {
      // 羌瘣冷靜內斂小嘴
      addFrontPatch(-0.32, 8.86, 0.32, 8.97, faceZ + 0.016, 'rgba(150, 88, 76, 0.74)', headTf, 0.025, faceAnchor);
    } else if (eyeCfg.mouthStyle === 'smirk') {
      // 崇斜揚自信戰笑
      addTiltedPatch(-0.44, 0.52, 8.82, 8.98, 0.14, faceZ + 0.016, 'rgba(128, 68, 48, 0.84)', headTf, 0.025, faceAnchor);
    } else if (eyeCfg.mouthStyle === 'sternBeard') {
      // 淵沉穩老將鬍碴
      addFrontPatch(-0.88, 8.40, 0.88, 8.76, faceZ + 0.016, pal.hairFront[1], headTf, 0.025, faceAnchor);
      addFrontPatch(-0.66, 8.92, 0.66, 9.14, faceZ + 0.018, pal.hairFront[0], headTf, 0.028, faceAnchor);
      addFrontPatch(-0.36, 8.78, 0.36, 8.90, faceZ + 0.02, 'rgba(110, 62, 42, 0.82)', headTf, 0.03, faceAnchor);
    } else if (eyeCfg.mouthStyle === 'roarBeard') {
      // 縛虎申濃密猛將落腮鬍與戰吼嘴
      addBox({ x0: -2.14, y0: 8.08, z0: 1.56, x1: 2.14, y1: 9.22, z1: 2.12 }, hairMat, headTf, 0.03);
      addBox({ x0: -1.18, y0: 7.62, z0: 1.62, x1: 1.18, y1: 8.22, z1: 2.10 }, hairMat, headTf, 0.03);
      addFrontPatch(-0.56, 8.66, 0.56, 8.96, 2.15, '#420d0d', headTf, 0.05, { x: 0, y: 8.75, z: 2.12 });
      addFrontPatch(-0.44, 8.82, 0.44, 8.94, 2.16, '#fff2d9', headTf, 0.06, { x: 0, y: 8.75, z: 2.12 });
    } else if (eyeCfg.mouthStyle === 'oukiSmirk') {
      // 王騎招牌厚唇自信微笑與大將軍濃鬚
      addBox({ x0: -1.65, y0: 8.98, z0: 1.84, x1: 1.65, y1: 9.28, z1: 2.14 }, hairMat, headTf, 0.04);
      addBox({ x0: -0.78, y0: 8.15, z0: 1.84, x1: 0.78, y1: 8.48, z1: 2.12 }, hairMat, headTf, 0.04);
      addFrontPatch(-0.72, 8.62, 0.72, 8.92, faceZ + 0.025, '#c46a5e', headTf, 0.05, faceAnchor);
      addFrontPatch(-0.52, 8.74, 0.52, 8.84, faceZ + 0.03, '#fff6e0', headTf, 0.055, faceAnchor);
    } else if (isBust) {
      addFrontPatch(-0.46, 8.86, 0.46, 9.01, faceZ + 0.016, 'rgba(148, 84, 56, 0.78)', headTf, 0.025, faceAnchor);
    }

    // 雙眼（獨立眼高、瞳色與斜角眉型；崇右眼覆蓋黑皮眼罩）
    const eyeH = 0.72 * (eyeCfg.heightScale || 1.0);
    const eyeBaseY = 9.95 - eyeH * 0.5;
    const drawEye = (cx, isLeft) => {
      if (eyeCfg.facialFeature === 'eyepatchRight' && !isLeft) return;
      const ex0 = cx - 0.48;
      const ex1 = cx + 0.48;
      addFrontPatch(ex0, eyeBaseY, ex1, eyeBaseY + eyeH, faceZ + 0.015, '#f2f6ff', headTf, 0.03, faceAnchor);
      const ix0 = isLeft ? cx - 0.32 : cx - 0.40;
      const ix1 = isLeft ? cx + 0.40 : cx + 0.32;
      addFrontPatch(ix0, eyeBaseY + 0.02, ix1, eyeBaseY + eyeH - 0.05, faceZ + 0.02, { grad: eyeCfg.irisGrad, dir: 'v' }, headTf, 0.04, faceAnchor);
      addFrontPatch(ix0 + 0.14, eyeBaseY + eyeH * 0.24, ix1 - 0.14, eyeBaseY + eyeH * 0.78, faceZ + 0.022, eyeCfg.pupilColor, headTf, 0.045, faceAnchor);
      addFrontPatch(ex0 - 0.06, eyeBaseY + eyeH - 0.11, ex1 + 0.06, eyeBaseY + eyeH + 0.05, faceZ + 0.025, '#121829', headTf, 0.05, faceAnchor);
      // 主眼神光
      addFrontPatch(ix0 + 0.05, eyeBaseY + eyeH * 0.58, ix0 + 0.30, eyeBaseY + eyeH * 0.88, faceZ + 0.03, eyeCfg.catchlight, headTf, 0.06, faceAnchor);
      if (isBust) {
        addFrontPatch(ix1 - 0.22, eyeBaseY + eyeH * 0.08, ix1 - 0.05, eyeBaseY + eyeH * 0.28, faceZ + 0.03, eyeCfg.subLight, headTf, 0.06, faceAnchor);
      }
    };
    drawEye(-0.88, true);
    drawEye(0.88, false);

    // 獨立斜角眉型（browTilt > 0 為英氣／兇狠上挑劍眉，< 0 為開朗或沉靜眉弧）
    const browY = eyeBaseY + eyeH + 0.16;
    const bt = eyeCfg.browTilt || 0;
    const bTh = eyeCfg.browThick || 0.20;
    addTiltedPatch(-1.48, -0.32, browY + bt * 0.55, browY - bt * 0.55, bTh, faceZ + 0.025, pal.hairFront[1], headTf, 0.055, faceAnchor);
    if (eyeCfg.facialFeature !== 'eyepatchRight') {
      addTiltedPatch(0.32, 1.48, browY - bt * 0.55, browY + bt * 0.55, bTh, faceZ + 0.025, pal.hairFront[1], headTf, 0.055, faceAnchor);
    }

    // 崇（步兵長）專屬黑皮獨眼眼罩與斜繫帶
    if (eyeCfg.facialFeature === 'eyepatchRight') {
      const patchMat = makeMat(['#2f333d', '#16181f', '#0a0b0f'], '#454b59', '#0e1015', 'rgba(180, 195, 220, 0.32)');
      addBox({ x0: 0.28, y0: 9.48, z0: 1.88, x1: 1.52, y1: 10.48, z1: 2.16 }, patchMat, headTf, 0.07);
      addTiltedPatch(-2.02, 2.04, 11.12, 9.85, 0.22, faceZ + 0.032, '#171921', headTf, 0.065, faceAnchor);
    }

    // 縛虎申臉頰戰疤／輪虎雙頰刀疤／李牧軍師雅鬚
    if (preset.id === 'bakukoshin' && isBust) {
      addTiltedPatch(-1.32, -0.78, 9.20, 9.68, 0.10, faceZ + 0.025, 'rgba(166, 48, 48, 0.72)', headTf, 0.05, faceAnchor);
    } else if (eyeCfg.facialFeature === 'cheekScars') {
      addTiltedPatch(-1.42, -0.82, 9.26, 9.64, 0.11, faceZ + 0.025, 'rgba(184, 38, 62, 0.78)', headTf, 0.052, faceAnchor);
      addTiltedPatch(0.86, 1.44, 9.62, 9.24, 0.10, faceZ + 0.025, 'rgba(184, 38, 62, 0.72)', headTf, 0.052, faceAnchor);
    } else if (eyeCfg.facialFeature === 'strategistGoatee') {
      addFrontPatch(-0.42, 8.38, 0.42, 8.64, faceZ + 0.018, pal.hairFront[1], headTf, 0.032, faceAnchor);
      addFrontPatch(-0.22, 8.16, 0.22, 8.42, faceZ + 0.018, pal.hairFront[2], headTf, 0.032, faceAnchor);
    }

    /* ==================== 5. 獨立髮型／頭盔／兜帽幾何 ==================== */
    if (preset.hairStyle === 'shinSpikyTopknot') {
      // 信：深色刺蝟側毛＋金屬護額戰徽＋高束紅金髮髻
      const helmMetal = makeMat(['#9bc0f0', '#5a7fb5', '#344f7a'], ['#e0f0ff', '#8fb4e8'], '#324970', 'rgba(235, 246, 255, 0.75)');
      addBox({ x0: -2.22, y0: 9.05, z0: -2.14, x1: 2.22, y1: 12.22, z1: 0.35 }, hairMat, headTf);
      addBox({ x0: -2.22, y0: 11.35, z0: -2.12, x1: 2.22, y1: 12.30, z1: 2.10 }, hairMat, headTf);
      addBox({ x0: -2.22, y0: 8.85, z0: 0.32, x1: -1.96, y1: 11.35, z1: 1.55 }, hairMat, headTf, 0.01);
      addBox({ x0: 1.96, y0: 8.85, z0: 0.32, x1: 2.22, y1: 11.35, z1: 1.55 }, hairMat, headTf, 0.01);
      // 招牌外翹尖刺髮束
      addBox({ x0: -2.72, y0: 10.45, z0: -0.95, x1: -2.15, y1: 11.20, z1: 0.25 }, hairMat, headTf, 0.02);
      addBox({ x0: 2.15, y0: 10.45, z0: -0.95, x1: 2.72, y1: 11.20, z1: 0.25 }, hairMat, headTf, 0.02);
      addFrontPatch(-1.98, 10.78, -1.18, 11.38, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.07, faceAnchor);
      addFrontPatch(-0.46, 10.82, 0.42, 11.38, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.07, faceAnchor);
      addFrontPatch(1.18, 10.78, 1.98, 11.38, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.07, faceAnchor);
      const helmA = { x: 0, y: 11.41, z: 2.22 };
      addBox({ x0: -2.32, y0: 11.08, z0: -2.20, x1: 2.32, y1: 11.74, z1: 2.22 }, helmMetal, headTf, 0.03);
      addBox({ x0: -1.18, y0: 11.02, z0: 2.06, x1: 1.18, y1: 11.86, z1: 2.38 }, trimMat, headTf, 0.06);
      addBox({ x0: -0.45, y0: 11.72, z0: 2.10, x1: 0.45, y1: 12.18, z1: 2.36 }, trimMat, headTf, 0.07);
      if (isBust && shimmerPos < 1.0) {
        const sx0 = -2.1 + shimmerPos * 3.4;
        const sx1 = Math.min(2.15, sx0 + 0.72);
        if (sx1 > sx0) addFrontPatch(Math.max(-2.15, sx0), 11.12, sx1, 11.70, 2.25, 'rgba(255, 255, 255, 0.46)', headTf, 0.08, helmA);
      }
      addBox({ x0: -1.02, y0: 12.22, z0: -1.12, x1: 1.02, y1: 12.64, z1: 0.56 }, accentMat, headTf, 0.03);
      addBox({ x0: -0.94, y0: 12.58, z0: -1.16, x1: 0.94, y1: 13.78, z1: 0.48 }, hairMat, headTf, 0.03);
      addBox({ x0: -0.62, y0: 13.45, z0: -1.72, x1: 0.62, y1: 14.18, z1: -0.62 }, hairMat, headTf, 0.03);
    } else if (preset.hairStyle === 'kyokaiHeadbandBob') {
      // 羌瘣：齊瀏海烏黑長鬢直髮＋標誌性白布頭巾與赤菱結＋飄動白布尾（無髮髻無頭盔）
      const whiteCloth = makeMat(['#ffffff', '#dcebf7', '#a6c4db'], ['#ffffff', '#e6f3fc'], '#9cb9cf', 'rgba(255, 255, 255, 0.82)');
      addBox({ x0: -2.14, y0: 7.45, z0: -2.18, x1: 2.14, y1: 12.06, z1: 0.28 }, hairMat, headTf);
      addBox({ x0: -2.14, y0: 11.35, z0: -2.12, x1: 2.14, y1: 12.16, z1: 2.08 }, hairMat, headTf);
      // 垂落雙頰的筆直黑長鬢（標誌剪裁）
      addBox({ x0: -2.16, y0: 7.38, z0: 0.30, x1: -1.80, y1: 11.35, z1: 1.72 }, hairMat, headTf, 0.02);
      addBox({ x0: 1.80, y0: 7.38, z0: 0.30, x1: 2.16, y1: 11.35, z1: 1.72 }, hairMat, headTf, 0.02);
      // 齊整微碎瀏海
      addFrontPatch(-1.82, 10.68, 1.82, 11.18, 2.02, { grad: pal.hairFront, dir: 'v' }, headTf, 0.06, faceAnchor);
      // 招牌白布頭巾（寬幅包額＋中央深紅蚩尤菱紋＋左側飄尾）
      const hbA = { x: 0, y: 11.32, z: 2.24 };
      addBox({ x0: -2.26, y0: 10.92, z0: -2.24, x1: 2.26, y1: 11.82, z1: 2.20 }, whiteCloth, headTf, 0.04);
      addFrontPatch(-2.22, 10.96, 2.22, 11.10, 2.22, pal.armorLame[0], headTf, 0.05, hbA);
      addFrontPatch(-0.56, 11.16, 0.56, 11.66, 2.23, { grad: pal.accent, dir: 'd' }, headTf, 0.06, hbA);
      // 頭巾飄動尾帶
      addBox({ x0: -3.28, y0: 9.75 + capeWave * 0.25, z0: -2.25, x1: -2.20, y1: 11.38, z1: -1.45 }, whiteCloth, headTf, 0.02);
      addBox({ x0: -3.85, y0: 8.85 + capeWaveLag * 0.30, z0: -2.35, x1: -2.95, y1: 10.22 + capeWave * 0.20, z1: -1.65 }, whiteCloth, headTf, 0.01);
    } else if (preset.hairStyle === 'karyotenOwlHood') {
      // 河了貂：標誌性編織草金貓頭鷹兜帽＋雙尖羽耳＋帽簷下露出黑棕碎瀏海
      addBox({ x0: -2.52, y0: 8.45, z0: -2.42, x1: 2.52, y1: 12.42, z1: 1.55 }, cloakOuterMat, headTf, 0.02);
      addBox({ x0: -2.54, y0: 11.08, z0: -2.38, x1: 2.54, y1: 12.52, z1: 2.38 }, cloakOuterMat, headTf, 0.04);
      // 貓頭鷹雙側尖耳羽簇（一眼辨識度極高！）
      addBox({ x0: -2.72, y0: 12.35, z0: -1.10, x1: -1.42, y1: 13.78, z1: 1.25 }, cloakOuterMat, headTf, 0.05);
      addBox({ x0: -2.35, y0: 13.68, z0: -0.75, x1: -1.55, y1: 14.32, z1: 0.85 }, cloakMidMat, headTf, 0.05);
      addBox({ x0: 1.42, y0: 12.35, z0: -1.10, x1: 2.72, y1: 13.78, z1: 1.25 }, cloakOuterMat, headTf, 0.05);
      addBox({ x0: 1.55, y0: 13.68, z0: -0.75, x1: 2.35, y1: 14.32, z1: 0.85 }, cloakMidMat, headTf, 0.05);
      // 兜帽正面深棕貓頭鷹眉紋與帽簷下碎瀏海
      const hoodA = { x: 0, y: 11.78, z: 2.40 };
      addFrontPatch(-2.32, 11.88, 2.32, 12.20, 2.41, pal.cloakDeep[1], headTf, 0.06, hoodA);
      addFrontPatch(-0.42, 11.30, 0.42, 11.90, 2.41, pal.cloakDeep[0], headTf, 0.06, hoodA);
      addFrontPatch(-1.82, 10.84, -0.75, 11.24, 2.02, pal.hairFront[0], headTf, 0.06, faceAnchor);
      addFrontPatch(-0.45, 10.82, 0.55, 11.24, 2.02, pal.hairFront[1], headTf, 0.06, faceAnchor);
      addFrontPatch(0.85, 10.84, 1.82, 11.24, 2.02, pal.hairFront[0], headTf, 0.06, faceAnchor);
    } else if (preset.hairStyle === 'enVeteranHelm') {
      // 淵：秦軍老將鐵藍鋼笠兜＋護頰鐵板＋青銅盔脊＋短鬢
      const ironHelm = makeMat(['#8aa5c7', '#4e6787', '#293a52'], ['#cce0fa', '#7692b8'], '#2b3b52', 'rgba(220, 238, 255, 0.68)');
      addBox({ x0: -2.26, y0: 8.85, z0: -2.18, x1: 2.26, y1: 11.35, z1: 0.45 }, hairMat, headTf);
      // 圓拱秦兜與寬護額簷
      addBox({ x0: -2.56, y0: 11.05, z0: -2.42, x1: 2.56, y1: 11.72, z1: 2.44 }, ironHelm, headTf, 0.04);
      addBox({ x0: -2.28, y0: 11.68, z0: -2.18, x1: 2.28, y1: 12.78, z1: 2.05 }, ironHelm, headTf, 0.04);
      addBox({ x0: -1.45, y0: 12.72, z0: -1.45, x1: 1.45, y1: 13.38, z1: 1.25 }, ironHelm, headTf, 0.04);
      addBox({ x0: -0.36, y0: 11.12, z0: -2.05, x1: 0.36, y1: 13.56, z1: 2.50 }, trimMat, headTf, 0.07);
      // 兩側護頰甲板
      addBox({ x0: -2.48, y0: 8.75, z0: 0.25, x1: -2.06, y1: 11.15, z1: 1.65 }, ironHelm, headTf, 0.03);
      addBox({ x0: 2.06, y0: 8.75, z0: 0.25, x1: 2.48, y1: 11.15, z1: 1.65 }, ironHelm, headTf, 0.03);
    } else if (preset.hairStyle === 'biheiShaggyBandana') {
      // 尾平：狂野蓬鬆不規則棕黑刺髮＋草綠布頭巾與側邊大繩結
      const bandanaMat = makeMat(pal.accent, [pal.accent[0], pal.accent[1]], pal.accent[2], 'rgba(235, 248, 195, 0.45)');
      addBox({ x0: -2.24, y0: 9.05, z0: -2.20, x1: 2.24, y1: 12.45, z1: 0.55 }, hairMat, headTf);
      addBox({ x0: -2.28, y0: 11.55, z0: -2.18, x1: 2.28, y1: 12.68, z1: 2.06 }, hairMat, headTf);
      // 蓬鬆向外爆炸的尖刺髮簇（左右非對稱活潑輪廓）
      addBox({ x0: -2.92, y0: 11.30, z0: -1.05, x1: -2.18, y1: 12.55, z1: 0.45 }, hairMat, headTf, 0.02);
      addBox({ x0: 2.18, y0: 11.45, z0: -0.85, x1: 2.95, y1: 12.75, z1: 0.55 }, hairMat, headTf, 0.02);
      addBox({ x0: -1.35, y0: 12.62, z0: -1.20, x1: 0.25, y1: 13.78, z1: 0.65 }, hairMat, headTf, 0.03);
      addBox({ x0: 0.45, y0: 12.58, z0: -1.45, x1: 1.85, y1: 13.52, z1: 0.35 }, hairMat, headTf, 0.03);
      // 綁額布頭巾＋左側結尾
      addBox({ x0: -2.28, y0: 10.95, z0: -2.22, x1: 2.28, y1: 11.68, z1: 2.22 }, bandanaMat, headTf, 0.04);
      addBox({ x0: -2.85, y0: 10.65, z0: 0.25, x1: -2.18, y1: 11.52, z1: 1.15 }, bandanaMat, headTf, 0.05);
      addBox({ x0: -3.28, y0: 9.85, z0: -0.15, x1: -2.55, y1: 10.82, z1: 0.65 }, bandanaMat, headTf, 0.04);
    } else if (preset.hairStyle === 'suugenSweptEyepatch') {
      // 崇：向後掠起的高層次棕黑武士亂髮＋額前單束垂落碎瀏海（搭配右眼眼罩）
      addBox({ x0: -2.20, y0: 8.95, z0: -2.35, x1: 2.20, y1: 12.42, z1: 0.45 }, hairMat, headTf);
      addBox({ x0: -2.24, y0: 11.45, z0: -2.45, x1: 2.24, y1: 12.72, z1: 2.02 }, hairMat, headTf);
      // 後掠高脊髮峰與側掠髮尾
      addBox({ x0: -1.68, y0: 12.58, z0: -2.75, x1: 1.68, y1: 13.68, z1: 0.35 }, hairMat, headTf, 0.02);
      addBox({ x0: -1.25, y0: 12.05, z0: -3.05, x1: 1.25, y1: 13.15, z1: -1.75 }, hairMat, headTf, 0.01);
      addBox({ x0: -2.72, y0: 11.35, z0: -1.65, x1: -2.10, y1: 12.45, z1: -0.25 }, hairMat, headTf, 0.02);
      // 額前垂落單縷瀏海
      addFrontPatch(-1.05, 10.42, -0.25, 11.55, 2.08, { grad: pal.hairFront, dir: 'v' }, headTf, 0.075, faceAnchor);
      addFrontPatch(1.22, 10.75, 1.98, 11.50, 2.06, { grad: pal.hairFront, dir: 'v' }, headTf, 0.075, faceAnchor);
    } else if (preset.hairStyle === 'weiHeavyVisorHelm') {
      // 魏重步兵甲：寒鋼方頂魏兜＋亮銀護額眉脊＋兩側護頰＋直立緋紅馬尾盔纓
      const weiSteelHelm = makeMat(pal.armorBase, ['#b8c7db', pal.armorBase[0]], pal.armorBase[2], 'rgba(232, 244, 255, 0.72)');
      addBox({ x0: -2.28, y0: 8.85, z0: -2.24, x1: 2.28, y1: 11.20, z1: 0.25 }, hairMat, headTf);
      addBox({ x0: -2.50, y0: 11.02, z0: -2.36, x1: 2.50, y1: 11.74, z1: 2.40 }, weiSteelHelm, headTf, 0.04);
      addBox({ x0: -2.24, y0: 11.70, z0: -2.12, x1: 2.24, y1: 12.74, z1: 1.98 }, weiSteelHelm, headTf, 0.04);
      // 亮銀護額鼻樑條與頭頂銀座
      addBox({ x0: -2.42, y0: 11.06, z0: 2.18, x1: 2.42, y1: 11.42, z1: 2.48 }, trimMat, headTf, 0.06);
      addBox({ x0: -0.34, y0: 10.65, z0: 2.12, x1: 0.34, y1: 11.88, z1: 2.50 }, trimMat, headTf, 0.07);
      // 方正鋼鐵護頰
      addBox({ x0: -2.46, y0: 8.68, z0: -0.25, x1: -2.02, y1: 11.12, z1: 1.56 }, weiSteelHelm, headTf, 0.03);
      addBox({ x0: 2.02, y0: 8.68, z0: -0.25, x1: 2.46, y1: 11.12, z1: 1.56 }, weiSteelHelm, headTf, 0.03);
      // 招牌高聳緋紅盔纓（與乙的寬簷銅盔明顯區分）
      addBox({ x0: -0.58, y0: 12.68, z0: -0.88, x1: 0.58, y1: 13.06, z1: 0.68 }, trimMat, headTf, 0.05);
      addBox({ x0: -0.44, y0: 13.02, z0: -1.32, x1: 0.44, y1: 14.12, z1: 0.58 }, accentMat, headTf, 0.06);
      addBox({ x0: -0.38, y0: 12.42, z0: -1.96, x1: 0.38, y1: 13.52, z1: -1.10 }, accentMat, headTf, 0.04);
    } else if (preset.hairStyle === 'weiHeavyBronzeHelm') {
      // 魏重步兵乙：煙鐵圓頂重盔＋古銅寬額簷＋雙側短銅翼＋護頸錣（甲乙輪廓與色階差異化）
      const weiIronHelm = makeMat(pal.armorBase, ['#9d95a8', pal.armorBase[0]], pal.armorBase[2], 'rgba(245, 224, 180, 0.60)');
      addBox({ x0: -2.30, y0: 8.75, z0: -2.26, x1: 2.30, y1: 11.15, z1: 0.18 }, weiIronHelm, headTf, 0.01);
      addBox({ x0: -2.62, y0: 10.98, z0: -2.42, x1: 2.62, y1: 11.68, z1: 2.44 }, trimMat, headTf, 0.04);
      addBox({ x0: -2.32, y0: 11.64, z0: -2.18, x1: 2.32, y1: 12.68, z1: 2.02 }, weiIronHelm, headTf, 0.04);
      addBox({ x0: -1.58, y0: 12.62, z0: -1.52, x1: 1.58, y1: 13.24, z1: 1.32 }, weiIronHelm, headTf, 0.04);
      // 中央古銅盔頂鉚脊與兩側短銅翼
      addBox({ x0: -0.46, y0: 11.02, z0: 2.18, x1: 0.46, y1: 12.35, z1: 2.54 }, trimMat, headTf, 0.07);
      addBox({ x0: -3.02, y0: 11.42, z0: -0.25, x1: -2.26, y1: 12.48, z1: 0.85 }, trimMat, headTf, 0.05);
      addBox({ x0: 2.26, y0: 11.42, z0: -0.25, x1: 3.02, y1: 12.48, z1: 0.85 }, trimMat, headTf, 0.05);
      addBox({ x0: -2.44, y0: 8.85, z0: 0.12, x1: -2.02, y1: 11.05, z1: 1.48 }, weiIronHelm, headTf, 0.03);
      addBox({ x0: 2.02, y0: 8.85, z0: 0.12, x1: 2.44, y1: 11.05, z1: 1.48 }, weiIronHelm, headTf, 0.03);
    } else if (preset.hairStyle === 'weiArcherLeatherCap') {
      // 魏弓手甲：貼頭琥珀革皮斥候帽＋朱紅束額皮帶＋金扣與側耳皮簾
      const leatherCap = makeMat(pal.armorBase, ['#c28655', pal.armorBase[0]], pal.armorBase[2], 'rgba(255, 224, 178, 0.56)');
      addBox({ x0: -2.14, y0: 8.85, z0: -2.16, x1: 2.14, y1: 11.25, z1: 0.35 }, hairMat, headTf);
      addBox({ x0: -2.22, y0: 11.20, z0: -2.20, x1: 2.22, y1: 12.48, z1: 2.16 }, leatherCap, headTf, 0.04);
      addBox({ x0: -1.64, y0: 12.42, z0: -1.68, x1: 1.64, y1: 13.06, z1: 1.46 }, leatherCap, headTf, 0.04);
      // 兩側俐落革耳簾
      addBox({ x0: -2.30, y0: 9.25, z0: -1.15, x1: -1.92, y1: 11.25, z1: 1.05 }, leatherCap, headTf, 0.03);
      addBox({ x0: 1.92, y0: 9.25, z0: -1.15, x1: 2.30, y1: 11.25, z1: 1.05 }, leatherCap, headTf, 0.03);
      // 朱紅額帶＋中央金扣＋額前碎髮
      addBox({ x0: -2.28, y0: 10.95, z0: -2.24, x1: 2.28, y1: 11.54, z1: 2.26 }, trimMat, headTf, 0.06);
      addBox({ x0: -0.44, y0: 10.90, z0: 2.12, x1: 0.44, y1: 11.62, z1: 2.38 }, accentMat, headTf, 0.07);
      addFrontPatch(-1.72, 10.58, -0.78, 11.02, 2.02, { grad: pal.hairFront, dir: 'v' }, headTf, 0.06, faceAnchor);
      addFrontPatch(0.72, 10.58, 1.72, 11.02, 2.02, { grad: pal.hairFront, dir: 'v' }, headTf, 0.06, faceAnchor);
    } else if (preset.hairStyle === 'weiArcherScoutHood') {
      // 魏弓手乙：橄欖暗布尖尾伏兵兜帽＋金黃護額布巾＋斜分暗髮（與弓手甲明顯不同剪裁與冷暖色階）
      addBox({ x0: -2.38, y0: 8.65, z0: -2.35, x1: 2.38, y1: 12.52, z1: 1.48 }, cloakOuterMat, headTf, 0.02);
      addBox({ x0: -2.42, y0: 11.05, z0: -2.30, x1: 2.42, y1: 12.64, z1: 2.32 }, cloakOuterMat, headTf, 0.04);
      // 向後收尖的伏兵兜帽尖頂（非貓頭鷹雙耳）
      addBox({ x0: -1.52, y0: 12.48, z0: -2.65, x1: 1.52, y1: 13.38, z1: 0.95 }, cloakMidMat, headTf, 0.04);
      addBox({ x0: -0.96, y0: 12.05, z0: -3.22, x1: 0.96, y1: 13.02, z1: -2.10 }, cloakDeepMat, headTf, 0.03);
      // 金黃護額頭帶與斜瀏海
      addBox({ x0: -2.30, y0: 10.92, z0: 1.45, x1: 2.30, y1: 11.46, z1: 2.36 }, trimMat, headTf, 0.06);
      addFrontPatch(-1.75, 10.48, -0.15, 10.98, 2.03, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
      addFrontPatch(1.02, 10.60, 1.78, 10.98, 2.03, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
    } else if (preset.hairStyle === 'oukiPlumedHelm') {
      // 王騎：黃金大將軍曲翼盔＋高聳猩紅怪鳥羽纓＋厚重護頰金甲
      const goldHelm = makeMat(pal.armorBase, ['#fff4bd', '#e8ba3a'], '#78550c', 'rgba(255, 248, 200, 0.85)');
      addBox({ x0: -2.56, y0: 11.02, z0: -2.44, x1: 2.56, y1: 12.66, z1: 2.42 }, goldHelm, headTf, 0.04);
      addBox({ x0: -1.92, y0: 12.56, z0: -1.96, x1: 1.92, y1: 13.42, z1: 1.82 }, goldHelm, headTf, 0.05);
      // 護頸黑髮與雙側厚金護頰
      addBox({ x0: -2.62, y0: 8.40, z0: -2.42, x1: 2.62, y1: 11.12, z1: 0.28 }, hairMat, headTf, 0.01);
      addBox({ x0: -2.64, y0: 8.85, z0: 0.15, x1: -2.08, y1: 11.12, z1: 1.72 }, goldHelm, headTf, 0.04);
      addBox({ x0: 2.08, y0: 8.85, z0: 0.15, x1: 2.64, y1: 11.12, z1: 1.72 }, goldHelm, headTf, 0.04);
      // 中央「怪鳥」展翅金徽＋高聳飄動赤羽纓
      addBox({ x0: -1.25, y0: 11.15, z0: 2.18, x1: 1.25, y1: 12.62, z1: 2.60 }, trimMat, headTf, 0.07);
      addBox({ x0: -0.78, y0: 13.35, z0: -1.15, x1: 0.78, y1: 14.55, z1: 0.95 }, accentMat, headTf, 0.06);
      addBox({ x0: -0.62, y0: 13.75 + capeWave * 0.25, z0: -2.65, x1: 0.62, y1: 14.78, z1: -0.85 }, cloakOuterMat, headTf, 0.05);
    } else if (preset.hairStyle === 'rinkoHeadbandSpikes') {
      // 輪虎：狂野後掠尖刺黑髮＋暗紅金屬額帶＋飄動側結帶（無頭盔，俐落雙刀刺客輪廓）
      const rib0 = Math.min(cSide * 2.18, cSide * 3.55);
      const rib1 = Math.max(cSide * 2.18, cSide * 3.55);
      addBox({ x0: -2.18, y0: 8.95, z0: -2.28, x1: 2.18, y1: 12.35, z1: 0.35 }, hairMat, headTf);
      addBox({ x0: -2.22, y0: 11.42, z0: -2.32, x1: 2.22, y1: 12.64, z1: 2.04 }, hairMat, headTf);
      // 爆炸尖刺髮束與高挑頂峰
      addBox({ x0: -2.88, y0: 11.35, z0: -1.25, x1: -2.05, y1: 12.48, z1: 0.25 }, hairMat, headTf, 0.02);
      addBox({ x0: 2.05, y0: 11.35, z0: -1.25, x1: 2.88, y1: 12.48, z1: 0.25 }, hairMat, headTf, 0.02);
      addBox({ x0: -1.48, y0: 12.56, z0: -2.55, x1: 1.48, y1: 13.86, z1: 0.45 }, hairMat, headTf, 0.03);
      addBox({ x0: -0.92, y0: 13.45, z0: -2.95, x1: 0.92, y1: 14.28, z1: -0.85 }, hairMat, headTf, 0.03);
      // 招牌緋紅額帶＋中央鋒利菱紋銀扣＋側飛飄尾
      addBox({ x0: -2.28, y0: 10.95, z0: -2.26, x1: 2.28, y1: 11.68, z1: 2.24 }, cloakOuterMat, headTf, 0.05);
      addBox({ x0: -0.66, y0: 10.92, z0: 2.12, x1: 0.66, y1: 11.74, z1: 2.38 }, trimMat, headTf, 0.07);
      addBox({ x0: rib0, y0: 9.75 + capeWave * 0.28, z0: -2.18, x1: rib1, y1: 11.28, z1: -1.32 }, cloakOuterMat, headTf, 0.04);
      addFrontPatch(-1.85, 10.55, -0.92, 11.04, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
      addFrontPatch(0.88, 10.55, 1.85, 11.04, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
    } else if (preset.hairStyle === 'kanmeiWarCrown') {
      // 汗明：巨型楚王黃金戰冠＋霸氣三叉金冕＋狂放披肩黑獅鬃（寬大厚重剪裁）
      const chuGold = makeMat(pal.trim, ['#fffbe0', pal.trim[0]], pal.trim[2], 'rgba(255, 250, 210, 0.88)');
      // 濃密披肩獅鬃長髮
      addBox({ x0: -2.86, y0: 7.75, z0: -2.62, x1: 2.86, y1: 12.15, z1: 0.42 }, hairMat, headTf, 0.01);
      addBox({ x0: -3.12, y0: 8.65, z0: -1.75, x1: -2.22, y1: 11.65, z1: 0.95 }, hairMat, headTf, 0.02);
      addBox({ x0: 2.22, y0: 8.65, z0: -1.75, x1: 3.12, y1: 11.65, z1: 0.95 }, hairMat, headTf, 0.02);
      // 楚國帝王黃金額箍與高聳三叉冠冕
      addBox({ x0: -2.62, y0: 11.08, z0: -2.42, x1: 2.62, y1: 12.22, z1: 2.48 }, chuGold, headTf, 0.05);
      addBox({ x0: -0.78, y0: 12.12, z0: 1.55, x1: 0.78, y1: 14.35, z1: 2.62 }, chuGold, headTf, 0.07);
      addBox({ x0: -0.44, y0: 12.45, z0: 2.42, x1: 0.44, y1: 13.75, z1: 2.74 }, accentMat, headTf, 0.08);
      addBox({ x0: -2.48, y0: 12.08, z0: 0.85, x1: -1.48, y1: 13.68, z1: 2.15 }, chuGold, headTf, 0.06);
      addBox({ x0: 1.48, y0: 12.08, z0: 0.85, x1: 2.48, y1: 13.68, z1: 2.15 }, chuGold, headTf, 0.06);
      addBox({ x0: -1.35, y0: 12.15, z0: -1.45, x1: 1.35, y1: 13.25, z1: 0.95 }, accentMat, headTf, 0.04);
    } else if (preset.hairStyle === 'ribokuStrategistHair') {
      // 李牧：淡金銀飄逸文官長髮＋中分垂鬢＋金玉束冠髮簪（徹底跳脫武將頭盔輪廓）
      addBox({ x0: -2.24, y0: 7.55, z0: -2.35, x1: 2.24, y1: 12.22, z1: 0.35 }, hairMat, headTf);
      addBox({ x0: -2.24, y0: 11.35, z0: -2.24, x1: 2.24, y1: 12.42, z1: 2.12 }, hairMat, headTf);
      // 兩側自然垂落長鬢與優雅斜分瀏海
      addBox({ x0: -2.26, y0: 7.82, z0: 0.28, x1: -1.86, y1: 11.35, z1: 1.78 }, hairMat, headTf, 0.02);
      addBox({ x0: 1.86, y0: 7.82, z0: 0.28, x1: 2.26, y1: 11.35, z1: 1.78 }, hairMat, headTf, 0.02);
      addFrontPatch(-1.92, 10.65, -0.35, 11.42, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
      addFrontPatch(0.35, 10.65, 1.92, 11.42, 2.04, { grad: pal.hairFront, dir: 'v' }, headTf, 0.065, faceAnchor);
      // 頭頂精緻文官金冠＋橫插翠玉長簪
      addBox({ x0: -1.16, y0: 12.25, z0: -1.18, x1: 1.16, y1: 13.52, z1: 0.96 }, trimMat, headTf, 0.05);
      addBox({ x0: -0.68, y0: 12.48, z0: 0.72, x1: 0.68, y1: 13.38, z1: 1.16 }, accentMat, headTf, 0.06);
      addBox({ x0: -2.55, y0: 12.78, z0: -0.22, x1: 2.55, y1: 13.10, z1: 0.22 }, trimMat, headTf, 0.06);
    } else {
      // 縛虎申（敵將）：猩紅黑金雙角霸主頭盔＋高聳金牛角＋護頸錣
      const bossHelm = makeMat(['#8c1d2c', '#4a0d16', '#210509'], ['#bd2d40', '#5e121e'], '#2e080e', 'rgba(255, 180, 180, 0.55)');
      addBox({ x0: -2.52, y0: 11.02, z0: -2.42, x1: 2.52, y1: 12.68, z1: 2.38 }, bossHelm, headTf, 0.04);
      addBox({ x0: -1.85, y0: 12.58, z0: -1.95, x1: 1.85, y1: 13.38, z1: 1.75 }, bossHelm, headTf, 0.04);
      // 護頸紅漆甲片
      addBox({ x0: -2.62, y0: 8.55, z0: -2.45, x1: 2.62, y1: 11.12, z1: 0.25 }, bossHelm, headTf, 0.01);
      // 中央金虎額徽
      addBox({ x0: -0.95, y0: 11.05, z0: 2.18, x1: 0.95, y1: 12.42, z1: 2.56 }, trimMat, headTf, 0.07);
      // 招牌雙側金牛角（由頭盔兩側向外上衝）
      addBox({ x0: -3.45, y0: 11.65, z0: 0.25, x1: -2.35, y1: 12.48, z1: 1.35 }, trimMat, headTf, 0.06);
      addBox({ x0: -3.72, y0: 12.42, z0: 0.35, x1: -2.92, y1: 14.32, z1: 1.25 }, trimMat, headTf, 0.07);
      addBox({ x0: 2.35, y0: 11.65, z0: 0.25, x1: 3.45, y1: 12.48, z1: 1.35 }, trimMat, headTf, 0.06);
      addBox({ x0: 2.92, y0: 12.42, z0: 0.35, x1: 3.72, y1: 14.32, z1: 1.25 }, trimMat, headTf, 0.07);
    }

    /* ==================== 6. 主手側手臂＋專屬武器剪影特寫 ==================== */
    const wx = wSide * (tw + 0.44);
    const weaponArmTf = (pt) => {
      let p = { x: pt.x - wx, y: pt.y - 7.1, z: pt.z };
      p = rotX(p, weaponArmPitch);
      p = rotY(p, weaponArmYaw);
      p = { x: p.x + wx, y: p.y + 7.1, z: p.z };
      return rootTransform(p);
    };

    addBox({ x0: wx - 0.46, y0: 5.05, z0: -0.76, x1: wx + 0.46, y1: 6.82, z1: 0.76 }, sleeveMat, weaponArmTf);
    addBox({ x0: wx - 0.50, y0: 4.55, z0: -0.80, x1: wx + 0.50, y1: 5.10, z1: 0.80 }, armorLameMat, weaponArmTf, 0.02);
    addBox({ x0: wx - 0.40, y0: 4.02, z0: -0.70, x1: wx + 0.40, y1: 4.60, z1: 0.70 }, skinMat, weaponArmTf);

    const bladeSteel = makeMat(['#b5cbe8', '#6b85ad', '#485f85'], ['#ffffff', '#dbeaff'], '#58729c', 'rgba(255, 255, 255, 0.88)', 'rgba(20, 34, 58, 0.48)');
    const bladeEdge = makeMat(['#ffffff', '#e0f0ff', '#b4cdf0'], '#ffffff', '#a5bee3', 'rgba(255, 255, 255, 0.96)', 'rgba(84, 122, 174, 0.42)');
    const woodShaft = makeMat(['#b87c42', '#7d4d22', '#4a2b10'], '#d69a5c', '#5e3817');
    let gleamAnchor = { x: wx, y: 4.90, z: 4.4 };

    if (preset.weaponStyle === 'shinLongsword') {
      // 信：紅纏柄＋金護手＋寬鍛鋼長刀
      addBox({ x0: wx - 0.24, y0: 4.18, z0: -0.82, x1: wx + 0.24, y1: 4.78, z1: -0.40 }, trimMat, weaponArmTf, 0.08);
      addBox({ x0: wx - 0.20, y0: 4.22, z0: -0.40, x1: wx + 0.20, y1: 4.74, z1: 1.25 }, accentMat, weaponArmTf, 0.09);
      addBox({ x0: wx - 0.64, y0: 3.92, z0: 1.22, x1: wx + 0.64, y1: 5.10, z1: 1.72 }, trimMat, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.19, y0: 4.22, z0: 1.70, x1: wx + 0.19, y1: 4.78, z1: 6.25 }, bladeSteel, weaponArmTf, 0.13);
      addBox({ x0: wx - 0.16, y0: 4.74, z0: 1.70, x1: wx + 0.16, y1: 5.04, z1: 6.50 }, bladeEdge, weaponArmTf, 0.15);
      addBox({ x0: wx - 0.14, y0: 4.44, z0: 6.22, x1: wx + 0.14, y1: 4.98, z1: 7.35 }, bladeEdge, weaponArmTf, 0.16);
    } else if (preset.weaponStyle === 'kyokaiShiyuuBlade') {
      // 羌瘣：修長「綠穗」名劍（白布柄＋青玉劍格＋細長靈光直刃）
      const whiteGrip = makeMat(['#ffffff', '#d8eaf5', '#9ab8cc'], '#ffffff', '#94b2c7');
      const spiritEdge = makeMat(['#ffffff', '#c7fbff', '#5cdff5'], '#ffffff', '#6ecde0', '#ffffff');
      addBox({ x0: wx - 0.16, y0: 4.24, z0: -0.75, x1: wx + 0.16, y1: 4.68, z1: 1.32 }, whiteGrip, weaponArmTf, 0.09);
      addBox({ x0: wx - 0.42, y0: 4.08, z0: 1.28, x1: wx + 0.42, y1: 4.86, z1: 1.62 }, trimMat, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.11, y0: 4.34, z0: 1.60, x1: wx + 0.11, y1: 4.76, z1: 6.85 }, spiritEdge, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.09, y0: 4.44, z0: 6.80, x1: wx + 0.09, y1: 4.74, z1: 7.85 }, bladeEdge, weaponArmTf, 0.16);
      gleamAnchor = { x: wx, y: 4.74, z: 5.2 };
    } else if (preset.weaponStyle === 'karyotenScrollBaton') {
      // 河了貂：展開戰術竹簡兵書＋紅封印絲帶＋軍師指揮羽杖
      const scrollPaper = makeMat(['#fff7dc', '#e8d49e', '#bda164'], '#fffdf0', '#a88c52', 'rgba(255, 252, 230, 0.8)');
      addBox({ x0: wx - 0.24, y0: 4.10, z0: 0.45, x1: wx + 0.24, y1: 4.72, z1: 5.15 }, woodShaft, weaponArmTf, 0.10);
      addBox({ x0: wx - 0.56, y0: 3.92, z0: 1.55, x1: wx + 0.56, y1: 5.12, z1: 4.35 }, scrollPaper, weaponArmTf, 0.13);
      addBox({ x0: wx - 0.60, y0: 3.88, z0: 2.68, x1: wx + 0.60, y1: 5.16, z1: 3.22 }, trimMat, weaponArmTf, 0.15);
      addBox({ x0: wx - 0.34, y0: 4.02, z0: 5.10, x1: wx + 0.34, y1: 4.92, z1: 6.12 }, cloakOuterMat, weaponArmTf, 0.14);
      gleamAnchor = { x: wx, y: 5.02, z: 3.0 };
    } else if (preset.weaponStyle === 'enTowerShield') {
      // 淵：巨型秦軍青銅十字紋鐵盾（護於前胸右側）＋短戟刃露鋒
      const shieldRim = makeMat(['#a4bbd9', '#5a7396', '#2e4059'], ['#ddeaff', '#7c96ba'], '#31445e', 'rgba(224, 240, 255, 0.72)');
      addBox({ x0: wx - 0.18, y0: 4.22, z0: 1.40, x1: wx + 0.18, y1: 4.78, z1: 6.45 }, bladeSteel, weaponArmTf, 0.10);
      addBox({ x0: wx - 0.96, y0: 3.05, z0: 1.65, x1: wx + 0.96, y1: 6.35, z1: 2.28 }, shieldRim, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.76, y0: 3.28, z0: 2.18, x1: wx + 0.76, y1: 6.12, z1: 2.42 }, armorBaseMat, weaponArmTf, 0.15);
      addBox({ x0: wx - 0.24, y0: 3.28, z0: 2.34, x1: wx + 0.24, y1: 6.12, z1: 2.54 }, trimMat, weaponArmTf, 0.16);
      addBox({ x0: wx - 0.76, y0: 4.46, z0: 2.34, x1: wx + 0.76, y1: 4.96, z1: 2.54 }, trimMat, weaponArmTf, 0.16);
      gleamAnchor = { x: wx, y: 4.95, z: 2.56 };
    } else if (preset.weaponStyle === 'biheiInfantrySpear') {
      // 尾平：長木桿步兵槍＋柳葉鋼槍頭＋飄動紅槍纓
      addBox({ x0: wx - 0.18, y0: 4.26, z0: -2.20, x1: wx + 0.18, y1: 4.66, z1: 5.15 }, woodShaft, weaponArmTf, 0.10);
      addBox({ x0: wx - 0.44, y0: 3.92 + capeWave * 0.12, z0: 4.45, x1: wx + 0.44, y1: 4.92, z1: 5.32 }, trimMat, weaponArmTf, 0.13);
      addBox({ x0: wx - 0.34, y0: 4.18, z0: 5.20, x1: wx + 0.34, y1: 4.86, z1: 6.55 }, bladeSteel, weaponArmTf, 0.15);
      addBox({ x0: wx - 0.18, y0: 4.30, z0: 6.50, x1: wx + 0.18, y1: 4.76, z1: 7.85 }, bladeEdge, weaponArmTf, 0.16);
      gleamAnchor = { x: wx, y: 4.78, z: 6.4 };
    } else if (preset.weaponStyle === 'suugenCaptainSword') {
      // 崇：步兵長雙刃古秦青銅格直劍＋白纏柄
      const whiteWrap = makeMat(['#f2f5fa', '#c6d1e0', '#8b99ad'], '#ffffff', '#8896ab');
      addBox({ x0: wx - 0.22, y0: 4.20, z0: -0.78, x1: wx + 0.22, y1: 4.72, z1: -0.35 }, trimMat, weaponArmTf, 0.08);
      addBox({ x0: wx - 0.18, y0: 4.24, z0: -0.35, x1: wx + 0.18, y1: 4.68, z1: 1.24 }, whiteWrap, weaponArmTf, 0.09);
      addBox({ x0: wx - 0.68, y0: 3.98, z0: 1.20, x1: wx + 0.68, y1: 4.96, z1: 1.66 }, trimMat, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.16, y0: 4.24, z0: 1.64, x1: wx + 0.16, y1: 4.82, z1: 6.45 }, bladeSteel, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.12, y0: 4.44, z0: 1.64, x1: wx + 0.12, y1: 4.94, z1: 7.55 }, bladeEdge, weaponArmTf, 0.16);
      gleamAnchor = { x: wx, y: 4.86, z: 5.0 };
    } else if (preset.weaponStyle === 'weiSteelTowerShield') {
      // 魏重步兵甲：直立寒鋼邊框緋紅魏式巨盾＋中央亮銀豎脊與鋼盾臍＋盾後鋼槍鋒
      const weiSteelRim = makeMat(['#c7d4e6', '#72829c', '#3d4759'], ['#eef5ff', '#9aa9bf'], '#434f63', 'rgba(236, 246, 255, 0.78)');
      const shieldTf = (pt) => {
        let p = { x: pt.x - wx, y: pt.y - 6.2, z: pt.z };
        p = rotX(p, weaponArmPitch * 0.25 + 0.12);
        p = rotY(p, weaponArmYaw * 0.55);
        p = { x: p.x + wx, y: p.y + 6.2, z: p.z };
        return rootTransform(p);
      };
      addBox({ x0: wx - 0.16, y0: 4.40, z0: 1.65, x1: wx + 0.16, y1: 4.88, z1: 6.45 }, bladeSteel, weaponArmTf, 0.08);
      addBox({ x0: wx - 0.13, y0: 4.50, z0: 5.85, x1: wx + 0.13, y1: 4.84, z1: 7.35 }, bladeEdge, weaponArmTf, 0.09);
      addBox({ x0: wx - 1.04, y0: 4.10, z0: 1.80, x1: wx + 1.04, y1: 8.32, z1: 2.40 }, weiSteelRim, shieldTf, 0.14);
      addBox({ x0: wx - 0.80, y0: 4.36, z0: 2.30, x1: wx + 0.80, y1: 8.06, z1: 2.54 }, armorLameMat, shieldTf, 0.15);
      // 中央亮銀豎脊＋菱形鋼盾臍（對比乙的雙橫古銅條）
      addBox({ x0: wx - 0.22, y0: 4.36, z0: 2.46, x1: wx + 0.22, y1: 8.06, z1: 2.66 }, trimMat, shieldTf, 0.16);
      addBox({ x0: wx - 0.44, y0: 5.82, z0: 2.56, x1: wx + 0.44, y1: 6.62, z1: 2.76 }, trimMat, shieldTf, 0.17);
      gleamAnchor = { x: wx, y: 6.50, z: 2.80 };
    } else if (preset.weaponStyle === 'weiBronzeTowerShield') {
      // 魏重步兵乙：直立古銅包邊煙鐵巨盾＋雙橫古銅加固條＋赭銅盾臍＋寬鐵刃（與甲明顯差異）
      const shieldTf = (pt) => {
        let p = { x: pt.x - wx, y: pt.y - 6.2, z: pt.z };
        p = rotX(p, weaponArmPitch * 0.25 + 0.12);
        p = rotY(p, weaponArmYaw * 0.55);
        p = { x: p.x + wx, y: p.y + 6.2, z: p.z };
        return rootTransform(p);
      };
      addBox({ x0: wx - 0.18, y0: 4.36, z0: 1.65, x1: wx + 0.18, y1: 4.92, z1: 6.35 }, bladeSteel, weaponArmTf, 0.08);
      addBox({ x0: wx - 1.04, y0: 4.10, z0: 1.80, x1: wx + 1.04, y1: 8.32, z1: 2.40 }, trimMat, shieldTf, 0.14);
      addBox({ x0: wx - 0.78, y0: 4.36, z0: 2.30, x1: wx + 0.78, y1: 8.06, z1: 2.54 }, armorBaseMat, shieldTf, 0.15);
      // 雙橫古銅補強條＋中央赭銅盾心
      addBox({ x0: wx - 0.80, y0: 7.04, z0: 2.46, x1: wx + 0.80, y1: 7.46, z1: 2.66 }, trimMat, shieldTf, 0.16);
      addBox({ x0: wx - 0.80, y0: 4.96, z0: 2.46, x1: wx + 0.80, y1: 5.38, z1: 2.66 }, trimMat, shieldTf, 0.16);
      addBox({ x0: wx - 0.44, y0: 5.80, z0: 2.56, x1: wx + 0.44, y1: 6.62, z1: 2.76 }, accentMat, shieldTf, 0.17);
      gleamAnchor = { x: wx, y: 6.50, z: 2.80 };
    } else if (preset.weaponStyle === 'weiRecurveBow' || preset.weaponStyle === 'weiDarkRecurveBow') {
      // 魏弓手甲／乙：直立反曲複合長弓＋緊繃弓弦＋搭弦鋼鏃長箭（甲琥珀木弓配赤羽箭；乙烏漆弓配金羽箭）
      const isDarkBow = preset.weaponStyle === 'weiDarkRecurveBow';
      const bowTf = (pt) => {
        let p = { x: pt.x - wx, y: pt.y - 6.6, z: pt.z };
        p = rotX(p, weaponArmPitch * 0.34 + 0.22);
        p = rotY(p, weaponArmYaw * 0.65);
        p = { x: p.x + wx, y: p.y + 6.6, z: p.z };
        return rootTransform(p);
      };
      const bowWoodMat = isDarkBow
        ? makeMat(['#695c44', '#403726', '#211c13'], '#8c7c5d', '#2b2418', 'rgba(255, 232, 165, 0.48)')
        : makeMat(['#eba859', '#b5712b', '#693c0f'], '#ffd18f', '#804c18', 'rgba(255, 238, 198, 0.56)');
      const bowTipMat = isDarkBow ? trimMat : accentMat;
      const bowStringMat = makeMat(['#fffef7', '#e0e7f0', '#9da8b8'], '#ffffff', '#b8c2d1', null, null);
      const arrowShaftMat = isDarkBow ? woodShaft : makeMat(['#deb378', '#a3743d', '#66431c'], '#f5ce96', '#7d5427');
      // 弓把與明顯向前拱起的反曲上下弓臂
      addBox({ x0: wx - 0.24, y0: 6.08, z0: 2.55, x1: wx + 0.24, y1: 7.08, z1: 3.22 }, isDarkBow ? armorLameMat : trimMat, bowTf, 0.14);
      addBox({ x0: wx - 0.22, y0: 7.00, z0: 2.38, x1: wx + 0.22, y1: 8.55, z1: 3.06 }, bowWoodMat, bowTf, 0.14);
      addBox({ x0: wx - 0.20, y0: 8.42, z0: 1.48, x1: wx + 0.20, y1: 9.88, z1: 2.48 }, bowWoodMat, bowTf, 0.13);
      addBox({ x0: wx - 0.18, y0: 9.72, z0: 1.02, x1: wx + 0.18, y1: 10.48, z1: 1.76 }, bowTipMat, bowTf, 0.14);
      addBox({ x0: wx - 0.22, y0: 4.65, z0: 2.32, x1: wx + 0.22, y1: 6.16, z1: 3.02 }, bowWoodMat, bowTf, 0.14);
      addBox({ x0: wx - 0.20, y0: 3.42, z0: 1.42, x1: wx + 0.20, y1: 4.78, z1: 2.42 }, bowWoodMat, bowTf, 0.13);
      addBox({ x0: wx - 0.18, y0: 2.86, z0: 0.96, x1: wx + 0.18, y1: 3.58, z1: 1.70 }, bowTipMat, bowTf, 0.14);
      // 緊繃弓弦
      addBox({ x0: wx - 0.06, y0: 3.30, z0: 0.98, x1: wx + 0.06, y1: 10.02, z1: 1.24 }, bowStringMat, bowTf, 0.11);
      // 搭弦長箭（彩色箭羽＋木桿＋亮鋼三角鏃，直指前方）
      addBox({ x0: wx - 0.32, y0: 6.32, z0: 0.72, x1: wx + 0.32, y1: 6.88, z1: 1.68 }, trimMat, bowTf, 0.15);
      addBox({ x0: wx - 0.12, y0: 6.46, z0: 0.80, x1: wx + 0.12, y1: 6.72, z1: 4.68 }, arrowShaftMat, bowTf, 0.15);
      addBox({ x0: wx - 0.30, y0: 6.28, z0: 4.55, x1: wx + 0.30, y1: 6.90, z1: 5.75 }, bladeEdge, bowTf, 0.17);
      gleamAnchor = { x: wx, y: 6.72, z: 5.1 };
    } else if (preset.weaponStyle === 'oukiGreatGlaive') {
      // 王騎：天下大將軍黃金龍紋大矛戟＋巨弧寬月刃＋緋紅流蘇
      const goldShaft = makeMat(['#ffe27d', '#c79522', '#6b4a0a'], '#fff5bd', '#876012', 'rgba(255, 245, 195, 0.85)');
      addBox({ x0: wx - 0.26, y0: 4.14, z0: -2.45, x1: wx + 0.26, y1: 4.74, z1: 3.65 }, goldShaft, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.44, y0: 3.96, z0: 3.20, x1: wx + 0.44, y1: 4.94, z1: 4.02 }, trimMat, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.54, y0: 3.55 + capeWave * 0.14, z0: 2.75, x1: wx + 0.54, y1: 4.35, z1: 3.55 }, cloakOuterMat, weaponArmTf, 0.12);
      addBox({ x0: wx - 0.26, y0: 3.86, z0: 3.95, x1: wx + 0.26, y1: 5.48, z1: 7.35 }, bladeSteel, weaponArmTf, 0.16);
      addBox({ x0: wx - 0.18, y0: 5.18, z0: 3.95, x1: wx + 0.18, y1: 5.76, z1: 7.95 }, bladeEdge, weaponArmTf, 0.18);
      addBox({ x0: wx - 0.18, y0: 4.32, z0: 7.25, x1: wx + 0.18, y1: 5.58, z1: 8.55 }, bladeEdge, weaponArmTf, 0.19);
      gleamAnchor = { x: wx, y: 5.52, z: 6.4 };
    } else if (preset.weaponStyle === 'rinkoDualBlades') {
      // 輪虎主手曲刀（搭配副手第二把反握曲刀，構成高辨識雙刃猛將）
      addBox({ x0: wx - 0.22, y0: 4.18, z0: -0.76, x1: wx + 0.22, y1: 4.74, z1: -0.35 }, trimMat, weaponArmTf, 0.08);
      addBox({ x0: wx - 0.18, y0: 4.22, z0: -0.35, x1: wx + 0.18, y1: 4.70, z1: 1.28 }, cloakOuterMat, weaponArmTf, 0.09);
      addBox({ x0: wx - 0.56, y0: 3.94, z0: 1.24, x1: wx + 0.56, y1: 5.02, z1: 1.68 }, trimMat, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.17, y0: 4.24, z0: 1.65, x1: wx + 0.17, y1: 4.86, z1: 5.85 }, bladeSteel, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.14, y0: 4.76, z0: 1.65, x1: wx + 0.14, y1: 5.14, z1: 6.35 }, bladeEdge, weaponArmTf, 0.16);
      addBox({ x0: wx - 0.13, y0: 4.92, z0: 5.75, x1: wx + 0.13, y1: 5.52, z1: 7.45 }, bladeEdge, weaponArmTf, 0.17);
      gleamAnchor = { x: wx, y: 5.18, z: 5.6 };
    } else if (preset.weaponStyle === 'kanmeiGreatMace') {
      // 汗明：巨型狼牙重戰錘（玄鐵長柄＋特大八面金刺錘頭）
      const ironMace = makeMat(['#5e6472', '#353945', '#191b22'], ['#949cae', '#4f5563'], '#262933', 'rgba(255, 240, 190, 0.72)');
      addBox({ x0: wx - 0.28, y0: 4.10, z0: -2.45, x1: wx + 0.28, y1: 4.76, z1: 4.45 }, woodShaft, weaponArmTf, 0.10);
      addBox({ x0: wx - 0.44, y0: 3.96, z0: 3.85, x1: wx + 0.44, y1: 4.92, z1: 4.58 }, trimMat, weaponArmTf, 0.13);
      // 巨型玄鐵重錘主體
      addBox({ x0: wx - 1.18, y0: 3.18, z0: 4.52, x1: wx + 1.18, y1: 5.88, z1: 7.42 }, ironMace, weaponArmTf, 0.16);
      // 錘頭六面黃金狼牙尖釘
      addBox({ x0: wx - 1.48, y0: 4.18, z0: 5.52, x1: wx + 1.48, y1: 4.88, z1: 6.42 }, trimMat, weaponArmTf, 0.17);
      addBox({ x0: wx - 0.42, y0: 2.82, z0: 5.52, x1: wx + 0.42, y1: 6.24, z1: 6.42 }, trimMat, weaponArmTf, 0.17);
      addBox({ x0: wx - 0.56, y0: 3.98, z0: 7.36, x1: wx + 0.56, y1: 5.08, z1: 8.15 }, trimMat, weaponArmTf, 0.18);
      gleamAnchor = { x: wx, y: 5.75, z: 6.1 };
    } else if (preset.weaponStyle === 'ribokuCommandFan') {
      // 李牧：軍師白羽金骨指揮大羽扇（展開多層白羽＋金扇骨＋翠玉流蘇）
      const fanFeather = makeMat(['#ffffff', '#eef3fa', '#c5d2e3'], ['#ffffff', '#f5f8fc'], '#b8c6d9', 'rgba(255, 255, 255, 0.94)');
      const fanTf = (pt) => {
        let p = { x: pt.x - wx, y: pt.y - 6.0, z: pt.z };
        p = rotX(p, weaponArmPitch * 0.35 + 0.25);
        p = rotY(p, weaponArmYaw * 0.55);
        p = { x: p.x + wx, y: p.y + 6.0, z: p.z };
        return rootTransform(p);
      };
      addBox({ x0: wx - 0.20, y0: 3.95, z0: 0.45, x1: wx + 0.20, y1: 4.65, z1: 2.35 }, trimMat, fanTf, 0.11);
      addBox({ x0: wx - 0.28, y0: 3.25 + capeWave * 0.12, z0: 0.35, x1: wx + 0.28, y1: 4.02, z1: 0.92 }, accentMat, fanTf, 0.10);
      // 展開扇面（由窄漸寬的白羽層次＋金扇骨條紋）
      addBox({ x0: wx - 0.72, y0: 4.45, z0: 2.15, x1: wx + 0.72, y1: 6.15, z1: 2.62 }, trimMat, fanTf, 0.13);
      addBox({ x0: wx - 1.38, y0: 5.25, z0: 2.35, x1: wx + 1.38, y1: 7.95, z1: 2.86 }, fanFeather, fanTf, 0.15);
      addBox({ x0: wx - 1.05, y0: 7.75, z0: 2.38, x1: wx + 1.05, y1: 8.68, z1: 2.84 }, fanFeather, fanTf, 0.16);
      addBox({ x0: wx - 0.18, y0: 5.05, z0: 2.68, x1: wx + 0.18, y1: 8.15, z1: 2.94 }, trimMat, fanTf, 0.17);
      gleamAnchor = { x: wx, y: 7.50, z: 2.95 };
    } else {
      // 縛虎申（敵將）：巨型重戰戟／鋸齒大刀＋金箍＋血紅戰纓
      const darkSteel = makeMat(['#d9e4f5', '#7b8aa3', '#3b4659'], ['#ffffff', '#c5d4eb'], '#49556b', 'rgba(255, 232, 180, 0.92)');
      addBox({ x0: wx - 0.24, y0: 4.16, z0: -2.05, x1: wx + 0.24, y1: 4.72, z1: 3.45 }, woodShaft, weaponArmTf, 0.10);
      addBox({ x0: wx - 0.36, y0: 4.06, z0: 2.95, x1: wx + 0.36, y1: 4.84, z1: 3.75 }, trimMat, weaponArmTf, 0.12);
      addBox({ x0: wx - 0.48, y0: 3.65, z0: 2.55, x1: wx + 0.48, y1: 4.35, z1: 3.35 }, cloakOuterMat, weaponArmTf, 0.11);
      addBox({ x0: wx - 0.24, y0: 3.92, z0: 3.70, x1: wx + 0.24, y1: 5.24, z1: 6.85 }, darkSteel, weaponArmTf, 0.14);
      addBox({ x0: wx - 0.16, y0: 4.95, z0: 3.70, x1: wx + 0.16, y1: 5.48, z1: 7.45 }, bladeEdge, weaponArmTf, 0.16);
      addBox({ x0: wx - 0.18, y0: 4.32, z0: 6.75, x1: wx + 0.18, y1: 5.38, z1: 7.95 }, bladeEdge, weaponArmTf, 0.17);
      gleamAnchor = { x: wx, y: 5.32, z: 5.8 };
    }

    /* ==================== 7. 畫家排序＋漸層著色＋描邊與高光稜線 ==================== */
    faces.sort((a, b) => a.zAvg - b.zAvg);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const baseStrokeW = Math.max(0.55, size / (isBust ? 112 : 76));

    for (let i = 0; i < faces.length; i += 1) {
      const f = faces[i];
      const p0 = f.proj[0], p1 = f.proj[1], p2 = f.proj[2], p3 = f.proj[3];

      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.closePath();

      if (typeof f.fill === 'string') {
        ctx.fillStyle = f.fill;
      } else if (f.fill && f.fill.grad) {
        let gx0, gy0, gx1, gy1;
        if (f.fill.dir === 'h') {
          gx0 = (p0.sx + p3.sx) * 0.5; gy0 = (p0.sy + p3.sy) * 0.5;
          gx1 = (p1.sx + p2.sx) * 0.5; gy1 = (p1.sy + p2.sy) * 0.5;
        } else if (f.fill.dir === 'd') {
          gx0 = p3.sx; gy0 = p3.sy;
          gx1 = p1.sx; gy1 = p1.sy;
        } else {
          gx0 = (p2.sx + p3.sx) * 0.5; gy0 = (p2.sy + p3.sy) * 0.5;
          gx1 = (p0.sx + p1.sx) * 0.5; gy1 = (p0.sy + p1.sy) * 0.5;
        }
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        const stops = f.fill.grad;
        if (stops.length === 2) {
          g.addColorStop(0, stops[0]);
          g.addColorStop(1, stops[1]);
        } else {
          for (let s = 0; s < stops.length; s += 1) {
            g.addColorStop(s / (stops.length - 1), stops[s]);
          }
        }
        ctx.fillStyle = g;
      }
      ctx.fill();

      if (f.stroke) {
        ctx.lineWidth = baseStrokeW;
        ctx.strokeStyle = f.stroke;
        ctx.stroke();
      }

      if (isBust && f.rim) {
        ctx.beginPath();
        ctx.moveTo(p3.sx, p3.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineWidth = Math.max(0.75, size / 96);
        ctx.strokeStyle = f.rim;
        ctx.stroke();
      }
    }

    // 胸像模式：以離屏墨線輪廓合成「深色外描邊＋高光主體」
    if (isBust && this.layerCanvas && this.inkCanvas && this.inkCtx) {
      const bw = this.canvas.width;
      const bh = this.canvas.height;
      const ink = this.inkCtx;
      ink.setTransform(1, 0, 0, 1, 0, 0);
      ink.clearRect(0, 0, bw, bh);
      ink.drawImage(this.layerCanvas, 0, 0);
      ink.globalCompositeOperation = 'source-in';
      ink.fillStyle = '#050812';
      ink.fillRect(0, 0, bw, bh);
      ink.globalCompositeOperation = 'source-over';

      outCtx.save();
      outCtx.setTransform(1, 0, 0, 1, 0, 0);
      const off = Math.max(1.2, Math.round(this.renderScale * 1.25));
      const dirs = [
        [-off, 0], [off, 0], [0, -off], [0, off],
        [-off, -off], [off, -off], [-off, off], [off, off]
      ];
      outCtx.globalAlpha = 0.92;
      for (let d = 0; d < dirs.length; d += 1) {
        outCtx.drawImage(this.inkCanvas, dirs[d][0], dirs[d][1]);
      }
      outCtx.globalAlpha = 1;
      outCtx.drawImage(this.layerCanvas, 0, 0);
      outCtx.restore();
      outCtx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    }

    // 武器刃鋒流光閃點（特寫胸像限定）
    if (isBust && this.animState === 'idle') {
      const gleamPhase = (elapsed * 0.92) % 3.2;
      if (gleamPhase < 0.8) {
        const t = gleamPhase / 0.8;
        const gleamWorld = weaponArmTf({
          x: gleamAnchor.x,
          y: gleamAnchor.y,
          z: gleamAnchor.z - 1.4 + t * 3.0
        });
        const gp = projectPt(gleamWorld);
        const r = size * 0.056 * Math.sin(t * Math.PI);
        if (r > 0.6) {
          outCtx.save();
          outCtx.globalAlpha = 0.88 * Math.sin(t * Math.PI);
          outCtx.strokeStyle = '#ffffff';
          outCtx.lineWidth = Math.max(0.85, size / 92);
          outCtx.beginPath();
          outCtx.moveTo(gp.sx - r, gp.sy);
          outCtx.lineTo(gp.sx + r, gp.sy);
          outCtx.moveTo(gp.sx, gp.sy - r);
          outCtx.lineTo(gp.sx, gp.sy + r);
          outCtx.stroke();
          outCtx.restore();
        }
      }
    }

    // 攻擊揮擊光弧特效
    if (slashAlpha > 0.02) {
      outCtx.save();
      outCtx.globalAlpha = slashAlpha;
      outCtx.strokeStyle = pal.slashMain || '#4de3ff';
      outCtx.lineWidth = Math.max(2.6, size * 0.06);
      outCtx.lineCap = 'round';
      const arcCx = originX + unitScale * (1.4 * wSide);
      const arcCy = originY - unitScale * 7.6;
      const arcStart = facing === 1
        ? (Math.PI - (-1.35 + slashProgress * 0.62) - 1.65)
        : (-1.35 + slashProgress * 0.62);
      const arcEnd = arcStart + 1.65;
      outCtx.beginPath();
      outCtx.arc(arcCx, arcCy, unitScale * 4.35, arcStart, arcEnd);
      outCtx.stroke();

      outCtx.strokeStyle = pal.slashCore || '#fff5bd';
      outCtx.lineWidth = Math.max(1.3, size * 0.028);
      outCtx.beginPath();
      outCtx.arc(arcCx, arcCy, unitScale * 3.92, arcStart + 0.12, arcEnd - 0.08);
      outCtx.stroke();
      outCtx.restore();
    }

    // 胸像底部柔和收邊漸層＋頂部高光邊緣層
    if (isBust) {
      const bottomFade = outCtx.createLinearGradient(0, size * 0.84, 0, size);
      bottomFade.addColorStop(0, 'rgba(6, 10, 20, 0)');
      bottomFade.addColorStop(1, 'rgba(6, 10, 20, 0.58)');
      outCtx.fillStyle = bottomFade;
      outCtx.fillRect(0, size * 0.84, size, size * 0.16);
    }

    // 受擊閃白（僅覆蓋角色輪廓）
    if (hitFlashAlpha > 0.01) {
      outCtx.save();
      outCtx.globalCompositeOperation = 'source-atop';
      outCtx.fillStyle = `rgba(255, 255, 255, ${hitFlashAlpha.toFixed(3)})`;
      outCtx.fillRect(0, 0, size, size);
      outCtx.restore();
    }
  }
}
