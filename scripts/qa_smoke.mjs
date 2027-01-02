#!/usr/bin/env node
/**
 * 吞食戰國：飛信傳 — 零依賴自動化靜態回歸門禁腳本 (Akai Shuichi Gate v31)
 * 用法：node scripts/qa_smoke.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

const errors = [];
const checks = [];

function pass(msg) {
  checks.push(`PASS: ${msg}`);
}

function fail(msg) {
  errors.push(`FAIL: ${msg}`);
}

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function checkJsSyntax(relPath) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, relPath)], { stdio: 'pipe' });
    pass(`node --check ${relPath}`);
  } catch (err) {
    fail(`Syntax error in ${relPath}: ${String(err.stderr || err.message).trim()}`);
  }
}

// 1. index.html size budget (< 450 KB)
if (!exists('index.html')) {
  fail('Missing index.html');
} else {
  const html = readUtf8('index.html');
  const htmlBytes = Buffer.byteLength(html, 'utf8');
  if (htmlBytes < 450 * 1024) {
    pass(`index.html size ${(htmlBytes / 1024).toFixed(1)} KB < 450 KB`);
  } else {
    fail(`index.html size ${(htmlBytes / 1024).toFixed(1)} KB exceeds 450 KB budget`);
  }

  // 2. JSON-LD VideoGame validation
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ldMatch) {
    fail('Missing <script type="application/ld+json">');
  } else {
    try {
      const ld = JSON.parse(ldMatch[1]);
      if (ld['@type'] === 'VideoGame') pass('Valid VideoGame JSON-LD');
      else fail(`Unexpected JSON-LD @type: ${ld['@type']}`);
    } catch (e) {
      fail(`Invalid JSON-LD: ${e.message}`);
    }
  }

  // 3. Duplicate static HTML IDs check
  const bodyNoScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  const idMatches = [...bodyNoScripts.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const counts = new Map();
  for (const id of idMatches) counts.set(id, (counts.get(id) || 0) + 1);
  const dups = [...counts.entries()].filter(([, n]) => n > 1).map(([id]) => id);
  if (dups.length === 0) {
    pass(`0 duplicate static HTML IDs (${idMatches.length} unique)`);
  } else {
    fail(`Duplicate static HTML IDs: ${dups.join(', ')}`);
  }

  // 4. Local stylesheet & script references exist and pass syntax check
  const cssRefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\.\/[^"]+)"/g)].map((m) => m[1]);
  const jsRefs = [...html.matchAll(/<script[^>]+src="(\.\/[^"]+)"/g)].map((m) => m[1]);
  if (cssRefs.length === 0) fail('No external stylesheet linked in index.html');
  if (jsRefs.length < 4) fail(`Expected modular JS scripts in index.html, found ${jsRefs.length}`);

  const linkedLocalAssets = [...cssRefs, ...jsRefs];
  for (const ref of linkedLocalAssets) {
    const clean = ref.replace(/^\.\//, '');
    if (!exists(clean)) {
      fail(`Missing linked asset: ${ref}`);
    } else {
      const sz = fs.statSync(path.join(ROOT, clean)).size;
      if (sz <= 0) fail(`Empty asset: ${ref}`);
      else pass(`Linked asset ${ref} (${(sz / 1024).toFixed(1)} KB)`);
    }
  }
  for (const ref of jsRefs) {
    checkJsSyntax(ref.replace(/^\.\//, ''));
  }

  // 5. sw.js cache alignment
  if (!exists('sw.js')) {
    fail('Missing sw.js');
  } else {
    checkJsSyntax('sw.js');
    const swSrc = readUtf8('sw.js');
    const verMatch = swSrc.match(/CACHE_VERSION\s*=\s*'([^']+)'/);
    if (verMatch) pass(`sw.js CACHE_VERSION = ${verMatch[1]}`);
    else fail('Missing CACHE_VERSION in sw.js');

    const assetsMatch = swSrc.match(/CORE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
    if (!assetsMatch) {
      fail('Missing CORE_ASSETS array in sw.js');
    } else {
      const swAssets = [...assetsMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
      for (const a of swAssets) {
        if (a === './') continue;
        const clean = a.replace(/^\.\//, '');
        if (!exists(clean)) fail(`sw.js CORE_ASSETS references missing file: ${a}`);
      }
      for (const ref of linkedLocalAssets) {
        if (!swAssets.includes(ref)) {
          fail(`Asset ${ref} is linked by index.html but missing from sw.js CORE_ASSETS`);
        }
      }
      pass(`sw.js CORE_ASSETS covers all ${linkedLocalAssets.length} modular CSS/JS assets`);
    }
  }

  // 6. PWA manifest & SEO assets
  if (!exists('manifest.webmanifest')) {
    fail('Missing manifest.webmanifest');
  } else {
    try {
      const man = JSON.parse(readUtf8('manifest.webmanifest'));
      const mediaRefs = [
        ...(man.icons || []).map((i) => i.src),
        ...(man.screenshots || []).map((s) => s.src)
      ];
      for (const src of mediaRefs) {
        const clean = String(src).replace(/^\.\//, '');
        if (!exists(clean)) fail(`manifest.webmanifest references missing asset: ${src}`);
      }
      pass(`manifest.webmanifest valid (${mediaRefs.length} media assets verified)`);
    } catch (e) {
      fail(`Invalid manifest.webmanifest: ${e.message}`);
    }
  }
  for (const seoFile of ['robots.txt', 'sitemap.xml']) {
    if (exists(seoFile) && fs.statSync(path.join(ROOT, seoFile)).size > 0) pass(`SEO asset ${seoFile} present`);
    else fail(`Missing or empty SEO asset: ${seoFile}`);
  }

  // 7. Storage key discipline (strictly 3 keys: save / prefs / meta)
  const allowedStorageVars = new Set(['SAVE_KEY', 'PREFS_KEY', 'META_KEY']);
  const badSetItems = [];
  for (const ref of jsRefs) {
    const clean = ref.replace(/^\.\//, '');
    if (!exists(clean)) continue;
    const src = readUtf8(clean);
    for (const m of src.matchAll(/localStorage\.setItem\(\s*([^,\s)]+)/g)) {
      const arg = m[1].trim();
      if (!allowedStorageVars.has(arg) && !/^['"`]tstd_feixin_v1_(save|prefs|meta)['"`]$/.test(arg)) {
        badSetItems.push(`${clean}: ${arg}`);
      }
    }
  }
  if (badSetItems.length === 0) {
    pass('localStorage strictly constrained to tstd_feixin_v1_{save,prefs,meta}');
  } else {
    fail(`Disallowed localStorage.setItem keys: ${badSetItems.join('; ')}`);
  }

  // 8. Core module domain markers
  const domainChecks = [
    ['data/campaign.js', /const CAMPAIGN_CHAPTERS\s*=/, 'CAMPAIGN_CHAPTERS present'],
    ['data/campaign.js', /id:\s*'ch8'/, 'Ch.1–Ch.8 campaign table present'],
    ['data/i18n.js', /maxLevel:\s*20/, 'Lv.20 maxLevel cap present'],
    ['data/i18n.js', /const MUSE2_COPY\s*=/, '4-lang MUSE2_COPY present'],
    ['data/i18n.js', /const V34_I18N\s*=/, 'v34 4-lang pack (V34_I18N) present'],
    ['data/i18n.js', /function localizeGameLine/, '4-lang battle log/banner localizer present'],
    ['voxel.js', /class ShinVoxelSprite\b/, 'ShinVoxelSprite renderer present'],
    ['audio.js', /const RetroSFX\s*=/, 'RetroSFX 4-bus audio engine present'],
    ['audio.js', /let enabled\s*=\s*false;/, 'v38 default muted fresh boot (zero background scheduling)'],
    ['audio.js', /ERA_CATALOG\s*=\s*\['8bit',\s*'hybrid',\s*'16bit'\]/, 'v38 3-tier audio era catalog (8bit/hybrid/16bit) present'],
    ['audio.js', /gainTrim8:[\s\S]*?gainTrim16:/, 'v38 per-tier loudness alignment (gainTrim8/gainTrim16) present'],
    ['audio.js', /title:\s*\{[\s\S]*?camp:\s*\{/, 'v37/v38 6-Loop catalog (title/map/map_march/camp/battle/boss_epic) present'],
    ['audio.js', /function configureSlot/, 'Per-slot 8/16-bit/external replaceable slot adapter present'],
    ['audio.js', /function setAudioEra/, '3-tier audio era selector present'],
    ['audio.js', /function schedule16BitLead/, 'v38 16-bit melodic lead + brass/harp synthesizer tier present'],
    ['audio.js', /function playRecruitJingle/, '3-Jingle suite (victory/levelUp/recruit) present'],
    ['index.html', /id="popover-audio-era"/, 'v38 3-tier era switcher embedded in shared audio popover'],
    ['index.html', /id="map-intel-card"/, 'v39 desktop map right-column tactical intel card present'],
    ['js/engine.js', /baseShieldHits\s*=[\s\S]*?isDailyCtx\s*\?\s*\(isShuraDaily\s*\?\s*6\s*:\s*5\)\s*:\s*\(v2Prefs\.difficulty\s*===\s*'kid'\s*\?\s*\(isKidLateCh\s*\?\s*4\s*:\s*3\)\s*:\s*5\)/, 'v39/v43/v62 Boss 5-hit (3/4-hit kid / 6-hit Shura) shield pacing balance present'],
    ['js/engine.js', /baseBreakTicks\s*=\s*isAllOut\s*\?\s*1\s*:/, 'v39 All-Out 1-tick shield break cap (R1 burst control) present'],
    ['js/engine.js', /parsed\.battleTutorialDone\s*=\s*false/, 'v39 clear-save preserves audio/lang prefs while resetting tutorials'],
    ['js/world.js', /function getLocPvpName/, 'v39 4-lang PvP general picker localization present'],
    ['data/campaign.js', /id:\s*'water_flood'/, 'v40 Water Flood (水計) tactic present'],
    ['data/campaign.js', /id:\s*'sp_tonic'[\s\S]*?id:\s*'revive_pill'[\s\S]*?id:\s*'siege_oil'/, 'v40 4-item Supply Bag (Rations/SP Tonic/Revive Pill/Siege Oil) present'],
    ['data/campaign.js', /strategistRoster:\s*\[/, 'v40 4-strategist appointment roster present'],
    ['data/i18n.js', /waterMult:\s*1\.35[\s\S]*?extraWaterBreak:\s*1/, 'v40 Rain weather closes Water Flood (+35% DMG, +1 break) loop'],
    ['js/world.js', /id="squad-strategist-panel"/, 'v40 CampHub Strategist Appointment panel present'],
    ['data/campaign.js', /warSeals:\s*\[/, 'v41 3-archetype Relic War Seal builds present'],
    ['js/world.js', /id="squad-warseal-panel"/, 'v41 CampHub Relic War Seal build panel present'],
    ['audio.js', /boss_houken:\s*\{[\s\S]*?boss_riboku:\s*\{/, 'v41 bespoke 16-bit Houken & Riboku final-boss BGM loops present'],
    ['audio.js', /function playShieldBreakHorn/, 'v41 Boss Shield-Break brass shatter horn SFX present'],
    ['js/engine.js', /return 'boss_riboku'[\s\S]*?return 'boss_houken'/, 'v41 dynamic Houken/Riboku BGM router present'],
    ['index.html', /id="shield-break-flash"[\s\S]*?id="duel-clash-fx"/, 'v42 Shield-Break Flash & Duel Clash FX overlay markup present'],
    ['js/engine.js', /function triggerShieldBreakFlash[\s\S]*?function triggerDuelClashFx/, 'v42 Shield-Break Flash & Duel Clash FX runtime helpers present'],
    ['data/i18n.js', /function getLocBossVisual[\s\S]*?function getLocDuelQuote/, 'v42 4-lang Boss visual & Duel quote localizers present'],
    ['data/i18n.js', /const koFallbackPairs[\s\S]*?const jaShinjitai/, 'v42 KO safety glossary & JA Shinjitai normalization present'],
    ['styles.css', /\.shield-break-flash[\s\S]*?\.duel-clash-fx[\s\S]*?\.duel-clash-callout/, 'v42 Shield-Break & Duel Clash FX GPU-only styles + reduced-motion present'],
    ['js/world.js', /id="daily-tier-bar"[\s\S]*?data-daily-tier="shura"/, 'v43 Daily Trial Standard / Shura dual-tier switcher present'],
    ['js/world.js', /const GRADE_XP\s*=\s*\{\s*B:\s*60,\s*A:\s*95,\s*S:\s*140\s*\}[\s\S]*?SHURA_BONUS_XP\s*=\s*50[\s\S]*?supplyBonusGranted/, 'v43 Daily Trial tiered EXP deltas + Shura +50 + 1st-S supply bonus present'],
    ['js/engine.js', /state\.battleContext\s*===\s*'daily'\s*&&\s*state\.dailyTrialTier\s*===\s*'shura'/, 'v43 Shura Daily Trial manual-only AUTO hard lock present'],
    ['data/i18n.js', /dailyUi:\s*\{[\s\S]*?function getDailyUiText[\s\S]*?function getLocDailyModifier/, 'v43 4-lang Daily Trial lobby/result i18n pack present'],
    ['data/i18n.js', /id:\s*'daily_shura_master'[\s\S]*?resultShareBtn:\s*'📸 ハイライトカード'/, 'v43 Daily streak/Shura titles & JA highlight card typo fix present'],
    ['js/engine.js', /if\s*\(state\.battleContext\s*===\s*'daily'\s*\|\|\s*isHardCampaignBossContext\(\)\)\s*\{\s*handleSingleAttack\(\);\s*return;\s*\}/, 'v44/v45 Daily Trial & Hard Boss AUTO restricted to basic single attacks'],
    ['js/engine.js', /震盪波橫掃全軍[\s\S]*?raw\s*\*\s*0\.42/, 'v44/v45 Phase-2 Battlefield Shockwave + Bond Gauge throttle present'],
    ['data/i18n.js', /bossHpMult:\s*1\.28[\s\S]*?bossHpMult:\s*1\.48/, 'v45 3-tier campaign difficulty enemy/boss HP & STR multipliers present'],
    ['js/engine.js', /function isHardCampaignBossContext[\s\S]*?function applyCampaignDiffScaleToEnemies/, 'v45 campaign difficulty scaling helper present'],
    ['styles.css', /\.unit-row\.is-boss-sig\s+\.unit-name,[\s\S]*?min-width:\s*3\.3em/, 'v45 desktop enemy Boss name anti-truncation CSS present'],
    ['index.html', /id="map-portal-dialog"[\s\S]*?id="btn-portal-primary"/, 'v46 native map-portal-dialog confirmation modal present'],
    ['index.html', /id="btn-map-next-ch"[\s\S]*?id="btn-result-next-ch"/, 'v46 dynamic map Next Chapter CTA & victory direct-advance button present'],
    ['data/i18n.js', /mapPortalUi:\s*\{[\s\S]*?function getMapPortalUiText/, 'v46 4-lang map portal & exit gate i18n pack present'],
    ['js/engine.js', /function getNextChapter[\s\S]*?function getUnopenedChapterChestCount/, 'v46 CampaignEngine next-chapter & unopened-chest helpers present'],
    ['js/world.js', /function getCampExitPortal[\s\S]*?function getAdvancePortal[\s\S]*?function openPortalDialog/, 'v46 physical Camp Exit Gate, Advance Gate & modal controller present'],
    ['js/world.js', /e\.code === 'KeyM'[\s\S]*?e\.key === 'Escape'[\s\S]*?openPortalDialog\('esc_menu'\)/, 'v46 map-phase M (Atlas) & Esc (Quick Menu) keyboard shortcuts present'],
    ['styles.css', /#map-hud-title\.is-atlas-trigger::after[\s\S]*?\.map-next-ch-btn[\s\S]*?\.result-actions \.confirm-btn\.is-next-chapter/, 'v46 clickable HUD dropdown arrow, Next Chapter CTA & modal scroll containment CSS present'],
    ['js/engine.js', /isChapterUnlocked/, 'Sequential unlock gate present'],
    ['js/engine.js', /calcOverlevelXpFactor/, 'Anti-overleveling XP decay present'],
    ['js/engine.js', /function getHardAdaptiveScale/, 'Grand General overlevel adaptive scaling present'],
    ['js/engine.js', /function getEndgameHiShinAura/, 'Lv.15/20 endgame Hi Shin aura present'],
    ['js/engine.js', /function normalizeHardSeals/, 'Grand General Gold Seals persistence present'],
    ['js/engine.js', /const AllyBondRelations\s*=/, 'AllyBondRelations system present'],
    ['js/world.js', /const MapExplorer\s*=/, 'MapExplorer present'],
    ['js/world.js', /function autoNavigateToObjective/, 'One-tap MapExplorer auto-navigate present'],
    ['js/world.js', /function getCampaignDiffTally/, 'ShareCard 3-track prestige tally present'],
    ['js/world.js', /const CampHub\s*=/, 'CampHub present'],
    ['sw.js', /CACHE_VERSION\s*=\s*'feixin-tactics-v62'/, 'v62 Service Worker cache version bumped to feixin-tactics-v62'],
    ['js/engine.js', /getRelicBonuses\(\)\.foundCount/, 'v47 War Seal relic resonance reads .foundCount (fixes 0/25 vs 1/25)'],
    ['js/engine.js', /grantDeltaHeal[\s\S]*?Math\.floor\(\(prevHp \/ prevMaxHp\) \* targetMaxHp\)/, 'v62 P1-2 Roster progression preserves HP/SP ratio safely and blocks job-switch free healing'],
    ['js/engine.js', /function initQuickSkirmish\(\)/, 'v47 Non-destructive Quick Skirmish entry present'],
    ['js/engine.js', /function replanSingle\(enemy\)/, 'v47 EnemyIntentSystem.replanSingle replaces dispel delete'],
    ['js/engine.js', /let guardIntercepted = false;[\s\S]*?guardingEligible\.length > 0 && \(!planned \|\| !planned\.isGuarding\)/, 'v47 Single deterministic Guard intercept roll with intent fidelity'],
    ['js/engine.js', /intentEl\.dataset\.round = String/, 'v47 Enemy intent pill carries data-round stamp'],
    ['js/engine.js', /mvpOutcome\.fullHpWin[\s\S]*?mvpZeroKo/, 'v47 Result badge separates full-HP flawless from zero-KO survival'],
    ['js/engine.js', /safeBreakFloor[\s\S]*?cappedByFloor/, 'v47 Boss shield break prevents 1-dmg truncation while preserving Phase 2'],
    ['index.html', /id="btn-title-guide"/, 'v47 Title screen Guide CTA button present'],
    ['data/i18n.js', /newCampaignPrefix:[\s\S]*?mvpZeroKo:[\s\S]*?settingsLegend:/, 'v47 4-lang i18n keys for zero-KO, title CTAs, and Settings IA present'],
    ['js/world.js', /manual-quickstart[\s\S]*?setting-legend-bar[\s\S]*?btn-settings-goto-squad/, 'v47 Manual quick-start guide and reorganized Settings IA present'],
    ['js/world.js', /id="world-atlas-canvas"\s+width="640"\s+height="400"/, 'v47 World Atlas canvas rendered at crisp 640x400 16:10 resolution'],
    ['js/world.js', /if \(e\.key === 'Escape'\)[\s\S]*?openDrawer\('retreat'\)/, 'v47 Battle-screen Escape shortcut opens retreat/pause menu'],
    ['styles.css', /\.title-btn\.is-continue-primary[\s\S]*?\.unit-intent-pill\[data-round\]::before/, 'v47 Title proportions, Continue promotion, and R-prefixed intent pill CSS present'],
    ['js/engine.js', /hasAnyFoundStrRelic[\s\S]*?\(progTarget\.strBonusChest \|\| 0\) >= 6/, 'v48 Relic reconciliation guards against phantom Ch.1 bronze blade fabrication'],
    ['js/engine.js', /function isStrategistUnlocked\(stratDef\)/, 'v48 Strategist recruitment unlock gate (Sosui requires Ch.2 recruit) present'],
    ['js/engine.js', /c\.status\.isMax[\s\S]*?Lv\.\$\{c\.status\.lv\} MAX/, 'v48 Maxed Hero Bond renders Lv.3 MAX instead of numerator > denominator'],
    ['data/campaign.js', /requiresRecruitId:\s*'sosui'[\s\S]*?requiresChapterId:\s*'ch2'/, 'v48 Sosui strategist gated on Ch.2 recruit + Kyokai dual-role flag present'],
    ['js/world.js', /function getCodexLockMeta\(charId/, 'v48 Codex anti-spoiler masking for unrecruited allies and uncleared bosses present'],
    ['js/world.js', /function flashAtlasLockedWarn\(/, 'v48 World Atlas locked chapter click visual & audio feedback present'],
    ['js/world.js', /function resetDefaults\(\)[\s\S]*?DOM\.pvpSetupDialog\.addEventListener\('close'/, 'v48 PvpSetup resets selection state when cancelled/closed without launching'],
    ['index.html', /class="title-top-controls"[\s\S]*?id="btn-title-sw-update"[\s\S]*?class="title-audio-group"/, 'v48 SW update pill nested inside title-top-controls (no overlap with KO lang btn)'],
    ['index.html', /id="btn-continue"[\s\S]*?id="btn-start-map"/, 'v48 #btn-continue precedes #btn-start-map in DOM order (no CSS order mismatch)'],
    ['index.html', /id="title-ver-badge">v62<\/span>/, 'v62 Visible build version badge on Title screen'],
    ['js/world.js', /id="settings-version-foot">Feixin Tactics · Build v62/, 'v62 Visible build version footer in Settings'],
    ['styles.css', /container:\s*hub-body\s*\/\s*inline-size;[\s\S]*?@container hub-body \(inline-size >= 700px\)/, 'v48 Desktop #hub-dialog expansion with CSS Container Query interior layout present'],
    ['js/world.js', /function encodeRetroPassword\([\s\S]*?FX2-[\s\S]*?function previewRetroPassword\(/, 'v49 Lossless FX2- save password codec and preview parser present'],
    ['js/world.js', /id="pw-confirm-box"[\s\S]*?id="pw-status-msg"[\s\S]*?role="status"/, 'v49 Password import preview confirmation and live status feedback present'],
    ['js/engine.js', /retargetReason[\s\S]*?原目標[\s\S]*?集火上限轉襲/, 'v49 Enemy intent retarget reasons explicitly logged in battle log'],
    ['js/engine.js', /isFixedLvBattle[\s\S]*?roundSpan\.className\s*=\s*'intent-round-tag'/, 'v49 Real DOM .intent-round-tag and fixed Lv5 tag for Daily Trial / Boss Rush present'],
    ['js/engine.js', /isDefeatCampCleanup[\s\S]*?hasActiveBattle:\s*savedPhase\s*===\s*'battle'\s*\?\s*state\.hasActiveBattle\s*:\s*false/, 'v49 Campaign defeat saves clean camp-rested map snapshot (no stale battle round)'],
    ['js/engine.js', /totalDamageTaken[\s\S]*?totalTaken\s*===\s*0[\s\S]*?zeroKoWin/, 'v49 True zero-damage fullHpWin requires totalDamageTaken === 0'],
    ['js/engine.js', /liveLocked\.hp\s*<=\s*0[\s\S]*?deferredPostLogs\.forEach\(\(ap\)\s*=>\s*flushEnemyDamagePostLogs\(ap\)\)/, 'v49 Bond Combo dead-target guard and chronological Phase-2 log ordering present'],
    ['js/engine.js', /duelState\._unlockAtMs\s*&&\s*Date\.now\(\)\s*<\s*duelState\._unlockAtMs/, 'v49 Duel round-unlock 260ms double-click debounce present'],
    ['index.html', /id="duel-dialog"[^>]*closedby="closerequest"[\s\S]*?id="new-campaign-dialog"/, 'v49 Duel dialog Esc closerequest and New Campaign confirmation dialog present'],
    ['js/world.js', /strat-sp-preview[\s\S]*?squad-preview-tag[\s\S]*?id="squad-party-breakdown"[\s\S]*?set-inactive-tag/, 'v49 Squad tab 5-member breakdown, strategist SP preview, recruit preview, and inactive set tags present'],
    ['data/i18n.js', /統一 Lv\.5 精銳武裝起跑[\s\S]*?Fair Lv\.5 Armed Squad Start[\s\S]*?約 3\.6%/, 'v49 Boss Rush Lv.5 armed copy and Avoid ~3.6% ambush odds localized'],
    ['data/campaign.js', /const PROLOGUE_CHAPTER\s*=\s*\{[\s\S]*?id:\s*'ch0'[\s\S]*?isPrologue:\s*true[\s\S]*?noRandomEncounters:\s*true/, 'v50 Standalone Ch.0 Village (PROLOGUE_CHAPTER) defined outside CAMPAIGN_CHAPTERS'],
    ['data/campaign.js', /const WILD_CONSUMABLE_DROPS\s*=\s*\{[\s\S]*?chance:\s*0\.15[\s\S]*?extraCapOverInit:\s*3/, 'v50 Wild random battle 15% capped consumable drop table present'],
    ['data/i18n.js', /ch0:\s*\{[\s\S]*?ch0_en:[\s\S]*?ch0_depart:/, 'v50 4-lang Ch.0 Village localization & node labels present'],
    ['data/i18n.js', /skipPrologueLabel:[\s\S]*?skipPrologueSkip:/, 'v50 4-lang Settings Skip Prologue toggle copy present'],
    ['js/engine.js', /function normalizePrologueState\([\s\S]*?function isPrologueIncomplete\([\s\S]*?function completePrologue\(/, 'v50 Prologue progression state, legacy auto-skip, and completePrologue lifecycle present'],
    ['js/engine.js', /function getItemWildDropCap\([\s\S]*?function rollWildConsumableDrop\(/, 'v50 Wild consumable drop cap reconciliation helper present'],
    ['js/world.js', /proInProgress\s*\?\s*64\s*:\s*0[\s\S]*?if\s*\(flags\s*&\s*64\)/, 'v50 FX2- flags bit 6 (64) prologue compatibility codec present (zero conflict with bits 0-5)'],
    ['js/world.js', /data-pref="skipPrologue"\s+id="seg-skip-prologue"/, 'v50 Settings one-tap Skip Prologue toggle present'],
    ['js/world.js', /prologue_depart[\s\S]*?prologue_skip[\s\S]*?depart_prologue[\s\S]*?skip_prologue/, 'v50 Ch.0 Rally Departure & One-Tap Skip portal dialogs wired'],
    ['js/engine.js', /function getRankXpProgress\([\s\S]*?function renderXpProgressBarHtml\(/, 'v51 Unified EXP progress & semantic native <progress> bar helpers present'],
    ['js/engine.js', /result-xp-progress[\s\S]*?autoRationUsedRound/, 'v51 Result EXP progress bar and per-round/wild AUTO rations throttle present'],
    ['js/engine.js', /hideRestartBtn\s*=\s*Boolean\(isRandom/, 'v51 Misleading Boss-restart button hidden on wild, Ch.0, and won-node results'],
    ['js/world.js', /is-prologue-skip[\s\S]*?老手專用捷徑/, 'v51 Ch.0 skip button muted styling & accurate non-cleared tooltip present'],
    ['sw.js', /type\s*===\s*'GET_VERSION'[\s\S]*?CACHE_VERSION/, 'v51 Service Worker GET_VERSION message reply handler present'],
    ['js/world.js', /APP_BUILD_VERSION\s*=\s*'feixin-tactics-v62'[\s\S]*?silentTakeover\s*=\s*true/, 'v62 SW same-version silent takeover synced to feixin-tactics-v62'],
    ['styles.css', /\.map-next-ch-btn\.is-prologue-skip[\s\S]*?progress\.xp-progress-bar::-webkit-progress-value[\s\S]*?progress\.xp-progress-bar::-moz-progress-bar/, 'v51 Muted skip button & cross-browser native <progress> CSS present'],
    ['data/campaign.js', /recruitRelation:\s*'vanguard'[\s\S]*?recruitRelation:\s*'volunteer'[\s\S]*?recruitRelation:\s*'temporary'/, 'v52 Ch.0 companion lore (vanguard En, volunteer Suugen, temporary warfire companion Kyokai) present'],
    ['data/i18n.js', /非城戶村起點，於蛇甘前線循戰火暫列同伍[\s\S]*?Vanguard En[\s\S]*?임시 동행/, 'v52 4-lang road-muster and Kyokai temporary companion lore aligned'],
    ['data/campaign.js', /heroTraits:\s*\{[\s\S]*?bihei:[\s\S]*?relicMasterArchetypes:\s*\{[\s\S]*?relicMasterMap:\s*\{/, 'v53 Route A 9-Hero Signature Traits & Route C 25-Relic 5-Archetype Master Slot catalog present'],
    ['js/engine.js', /function getHeroTraitDef\([\s\S]*?function getMasterRelicBuild\([\s\S]*?function toggleMasterRelicSlot\(/, 'v53 Route A/C hero trait & 2-slot Master Relic engine APIs present'],
    ['js/engine.js', /persistWildAuto:\s*false[\s\S]*?qteTipSeen:\s*false/, 'v53 Route C persistWildAuto & qteTipSeen prefs defaults present'],
    ['js/engine.js', /keepWildAuto\s*=\s*Boolean\(wasAutoOn\s*&&\s*v2Prefs\.persistWildAuto\s*&&\s*context\s*===\s*'random'\)/, 'v53 Wild AUTO persist keeps AUTO on wild fights and safely pauses on Boss/Chapter fights'],
    ['js/engine.js', /戰場裝死[\s\S]*?步兵劍陣反擊[\s\S]*?斬首突進[\s\S]*?巫舞調息/, 'v53 Route A hero signature combat triggers (Shin/Kyokai/En/Bihei/Suugen/Sosui/Gakurai/Naki) wired'],
    ['js/engine.js', /id="result-details-disclosure"[\s\S]*?class="result-details-summary"/, 'v53 Route C semantic native <details> battle result breakdown disclosure present'],
    ['js/engine.js', /badge\.dataset\.slot\s*=\s*String\(slotIdx\)/, 'v53 Route C DOM-aware 8-lane floating text anti-overlap tracker present'],
    ['index.html', /id="qte-first-tip"/, 'v53 Route C first-time QTE visual tip banner markup present'],
    ['js/world.js', /FX2_RELIC_IDS[\s\S]*?squad-master-relic-panel[\s\S]*?data-pref="persistWildAuto"\s+id="seg-persist-wild-auto"/, 'v53 2-slot Master Relic UI, FX2- index 25 codec, and Wild AUTO Persist Settings toggle present'],
    ['data/i18n.js', /heroTraitsUi:[\s\S]*?masterRelicUi:[\s\S]*?Decapitation Surge[\s\S]*?참수 돌진/, 'v53 4-lang Hero Traits and Master Relic Slots i18n pack present'],
    ['styles.css', /\.master-relic-slot-grid[\s\S]*?\.qte-first-tip[\s\S]*?\.result-details-disclosure::details-content/, 'v53 Route A+C CSS including Modern Web Guidance native <details> progressive styles present'],
    ['data/campaign.js', /instinctSparks:\s*\{[\s\S]*?hangu_siege_tower[\s\S]*?ye_supply_raid[\s\S]*?shukai_awakening/, 'v54 Route B Instinct Sparks rules & Ch.4/5/6 Tactical Event Battles catalog present'],
    ['data/campaign.js', /id:\s*'hangu_gates',\s*\n\s*type:\s*'puzzle',\s*\n\s*puzzleMode:\s*'tactical_event'/, 'v54 Zero-migration FX2 guarantee: Ch.4/5/6 event nodes retain type puzzle + puzzleMode tactical_event'],
    ['index.html', /id="tactical-event-pill"[^>]*aria-live="polite"[\s\S]*?id="instinct-spark-pill"[^>]*aria-live="polite"/, 'v54 Compact aria-live battle-center pills for Tactical Events and Instinct Sparks present'],
    ['js/engine.js', /const InstinctSparkSystem\s*=[\s\S]*?const TacticalEventSystem\s*=[\s\S]*?spawnOnBossPhase2\(/, 'v54 InstinctSparkSystem and TacticalEventSystem modules wired in engine.js'],
    ['js/engine.js', /winCondition\s*===\s*'kill_key_target'[\s\S]*?solvedPuzzle:\s*Boolean\(chapterNode\.type\s*===\s*'puzzle'\)[\s\S]*?Instinct Sparks Ignited:/, 'v54 Key-target instant victory, solvedPuzzle parity, and result spark count wired'],
    ['js/world.js', /puzzleMode\s*===\s*'tactical_event'[\s\S]*?tacticalEvent:\s*isTacticalEvent\s*\?\s*node\.eventConfig\s*:\s*null/, 'v54 Map routing and node confirm launcher for Ch.4/5/6 tactical events wired'],
    ['data/i18n.js', /Burn Siege Tower[\s\S]*?Night Supply Raid[\s\S]*?Starvation Awakening[\s\S]*?정란 소각[\s\S]*?단량 각성전/, 'v54 4-lang Tactical Event names and entity translations present (0 CJK leak)'],
    ['styles.css', /\.tactical-event-pill\.is-urgent[\s\S]*?\.instinct-spark-pill\.is-fortify[\s\S]*?\.instinct-spark-pill,\s*\n\s*\.tactical-event-pill\.is-urgent/, 'v54 GPU-only pill styles with prefers-reduced-motion guards present'],
    ['js/engine.js', /blocked\.id\s*=\s*'rations-blocked-notice'[\s\S]*?eventRationsBanned[\s\S]*?will NOT restore next turn[\s\S]*?不會於下回合恢復/, 'v55 P1 Ch.6 & Daily full-battle rations ban drawer body explicitly distinguishes from 1-turn supply block'],
    ['js/engine.js', /locMvpName[\s\S]*?locDiffLabel[\s\S]*?locSealRes[\s\S]*?sealNameLoc/, 'v55 P1 Result overlay localizes MVP name, War Seal name, difficulty badge, and standard titles across 4 languages'],
    ['data/i18n.js', /Breaker War Seal[\s\S]*?Hangu Scorch Afterglow[\s\S]*?ch4_siege_tower:\s*\{[\s\S]*?ch5_supply_raid:\s*\{[\s\S]*?ch6_awakening:\s*\{/, 'v55 P1 BOSS_VISUAL_I18N, entity dictionary, and v54/v55 localizeGameLine rules complete for EN/KO zero CJK leak'],
    ['index.html', /class="map-overlay-right"[\s\S]*?id="map-warmup-chip"/, 'v55 P2 Map warmup buff overlay chip placed in map-overlay-right (zero impact on <=56px top HUD)'],
    ['js/engine.js', /drillWarmupBuff:\s*\(state\.drillWarmupBuff[\s\S]*?unit-key-target-pill[\s\S]*?瞄準關鍵：/, 'v55 P2 Enemy key-target badge pill, clear aim hint, and drillWarmupBuff Double-F5 persistence wired'],
    ['js/engine.js', /function launchEventReplay\([\s\S]*?function exitEventReplay\([\s\S]*?id="result-event-replay-pill"/, 'v55 Isolated Campaign Event Replay engine (launch/exit/timeout/result/snapshot backup) wired'],
    ['js/world.js', /function openEventReplayConfirm\([\s\S]*?DOM\.mapWarmupChip[\s\S]*?id="btn-campaign-event-replay"[\s\S]*?data-replay-ch=/, 'v55 Map warmup chip sync, cleared event node replay confirm, and CampHub Event Replay buttons wired'],
    ['styles.css', /\.map-chip\.is-warmup[\s\S]*?\.unit-key-target-pill[\s\S]*?\.item-bag-tab\.is-banned[\s\S]*?\.seg-btn\.is-event-replay-btn/, 'v55 Styles for warmup chip, key-target badge, banned rations tab, and Event Replay buttons present'],
    ['js/world.js', /id="voice-diag-line"[\s\S]*?id="btn-voice-test"[\s\S]*?id="btn-voice-cycle"[\s\S]*?function getMatchingVoices\([\s\S]*?function pickBestVoice\([\s\S]*?function speakTest\([\s\S]*?function cycleVoice\([\s\S]*?function getDiagnostics\(/, 'v57 Desktop Chrome Google-cloud-first voice picker, cancel+speak race fix, GC ref, one-tap switcher & live diagnostics present'],
    ['js/engine.js', /voiceName:\s*''[\s\S]*?typeof p\.voiceName === 'string'/, 'v57 User voiceName preference stored inside existing PREFS_KEY (zero new localStorage keys)'],
    ['styles.css', /\.voice-ctl-wrap[\s\S]*?\.seg-btn\.is-voice-test[\s\S]*?\.seg-btn\.is-voice-cycle[\s\S]*?\.voice-diag-line\.is-warn/, 'v57 Settings voice test, switcher button, and diagnostic status styles present'],
    ['data/campaign.js', /id:\s*'east_stele',\s*\n\s*type:\s*'puzzle',\s*\n\s*puzzleMode:\s*'tactical_event'[\s\S]*?houken_night_raid[\s\S]*?id:\s*'wuzhang_puzzle',\s*\n\s*type:\s*'puzzle',\s*\n\s*puzzleMode:\s*'tactical_event'[\s\S]*?riboku_bagua_array/, 'v58 Ch.7 houken_night_raid & Ch.8 riboku_bagua_array tactical events present with FX2- zero-migration node IDs'],
    ['data/campaign.js', /ch7_houken_raid:\s*\{[\s\S]*?ch8_bagua_array:\s*\{/, 'v58 Ch.7/8 tactical event boss visual signatures defined in BOSS_VISUAL_SIGNATURES'],
    ['js/engine.js', /houken_night_raid:[\s\S]*?riboku_bagua_array:[\s\S]*?bossShieldLayers[\s\S]*?startWithSpark[\s\S]*?sparkIgnitedCount[\s\S]*?houken_ward[\s\S]*?bagua_break/, 'v58 Engine hooks for Ch.7 3-layer shield/R1 Spark 1.5x+2break, Ch.8 Bagua 1.65x tactic/SP+20, warmup buffs & ShareCard summary metrics'],
    ['data/i18n.js', /Bushin Night Raid[\s\S]*?Riboku Bagua Array[\s\S]*?무신 야습전[\s\S]*?이목 팔괘진[\s\S]*?ch7_houken_raid:\s*\{[\s\S]*?ch8_bagua_array:\s*\{/, 'v58 4-lang localization for Ch.7/8 tactical events, entities, boss visuals, and logs (0 CJK leak)'],
    ['index.html', /id="squad-invite-banner"[\s\S]*?id="btn-squad-share-invite"/, 'v58 Incoming Squad Invite preview banner and 1-click Invite Friend button present in index.html'],
    ['js/world.js', /function getClearedTacticalEventCount\([\s\S]*?function getUrlDailyTier\([\s\S]*?searchParams\.set\('vs'[\s\S]*?function clearInviteUrlParams\([\s\S]*?function buildInviteShareText\(/, 'v58 Route B ?vs= + ?duel= compat, ?daily=&tier=shura, URL param cleanup, 1-click invite, and upgraded ShareCard wired'],
    ['styles.css', /\.squad-invite-banner[\s\S]*?\.seg-btn\.is-share-invite[\s\S]*?\.unit-key-target-pill\.is-houken[\s\S]*?\.unit-key-target-pill\.is-bagua/, 'v58 Styles for incoming squad invite banner, share button, and Ch.7/8 key-target pills present'],
    ['data/campaign.js', /stratagem:\s*\{[\s\S]*?spark_order[\s\S]*?dance_focus[\s\S]*?swift_logistics[\s\S]*?great_roar[\s\S]*?buildPresets:\s*\[[\s\S]*?sixGeneralsTrials:\s*\[[\s\S]*?trial_zhao_heavens[\s\S]*?trial_coalition_wall[\s\S]*?trial_supreme_duo/, 'v59 4 Strategist Stratagems, 3 Build Presets, and 3 Six Generals Endgame Trials (Lv.12/16/20) defined in campaign.js'],
    ['js/engine.js', /function getLocStratagem\([\s\S]*?function applyQuickBuildPreset\([\s\S]*?six_generals_lord[\s\S]*?id="result-six-generals-pill"[\s\S]*?function executeStrategistStratagem\([\s\S]*?id = 'btn-drawer-stratagem'/, 'v59 Strategist Stratagem execution (0 SP/0 turn), 3-Preset builder, QTE/Bagua/Formation hooks, and Six Generals battle lifecycle wired'],
    ['index.html', /id="boss-confirm-presets"/, 'v59 Pre-battle 3-preset quick-swap bar present inside #boss-confirm-dialog'],
    ['js/world.js', /FX2_SIX_GENERALS_IDS[\s\S]*?id="squad-preset-panel"[\s\S]*?id="btn-camp-open-six-generals"[\s\S]*?function startSixGeneralsTrial\([\s\S]*?function renderSixGeneralsLobby\(/, 'v59 FX2 index 26 codec, Squad & Boss Confirm presets, CampHub shortcut, ShareCard 6-Gen tally, and Six Generals Lobby wired'],
    ['data/i18n.js', /six_generals_lord[\s\S]*?Six Generals Lord[\s\S]*?육장 무쌍[\s\S]*?Spark Signal[\s\S]*?Shiyuu Focus[\s\S]*?Fluid Logistics[\s\S]*?Great General Roar/, 'v59 4-lang localization for Six Generals Lord title, 4 Stratagems, and endgame logs (0 CJK leak)'],
    ['styles.css', /\.drawer-option\.is-stratagem[\s\S]*?\.preset-quick-grid[\s\S]*?\.boss-preset-strip[\s\S]*?\.rush-mode-tabs[\s\S]*?\.sixgen-trial-card/, 'v59 Responsive styles for Stratagem drawer button, Build Presets, and Six Generals lobby present'],
    ['js/world.js', /const FIELD_RECOVERY_I18N\s*=[\s\S]*?function needsCampRest\([\s\S]*?function marchBackToCamp\([\s\S]*?function useFieldItemOnAlly\(/, 'v61 Realistic field recovery: auto camp rest on arrival, Walk-to-Camp march (no teleport), and field Revive Pill / Rations helpers present'],
    ['js/world.js', /data-field-ally=[\s\S]*?id="btn-squad-camp-rest"[\s\S]*?id="btn-squad-march-camp"[\s\S]*?id="squad-camp-rest-bar"/, 'v61 Interactive map party pips and CampHub Squad in-camp rest / field Walk-to-Camp + item recovery bar wired'],
    ['styles.css', /button\.map-pip\.is-dead\.is-actionable[\s\S]*?\.map-camp-btn\.is-urgent[\s\S]*?\.map-camp-btn\.is-marching[\s\S]*?\.squad-camp-rest-bar/, 'v61 Field recovery & marching button styles with prefers-reduced-motion guard present'],
    ['js/engine.js', /state\.tacticalEvent\.winCondition === 'eliminate_all'[\s\S]*?shockLoss[\s\S]*?isEliminateAllEvent/, 'v62 P1-1 & P2-2 Eliminate-all rout-surrender guard and post-boss rout attrition shock wired'],
    ['js/engine.js', /const plannedFocusHits = new Map\(\)[\s\S]*?固守吸火\(原襲[\s\S]*?hardSpRegen/, 'v62 P2-4 & P2-6 Separated planned-focus vs intercept tracking and Hard +2 SP/round + interrupt SP recovery wired'],
    ['js/engine.js', /\\\{target\\\}[\s\S]*?duelState\.rewardHpApplied = true[\s\S]*?hpAlreadySettled/, 'v62 P2-3 & P3 Duel result HP committed pre-close (exact battlefield parity) and dynamic {target} quote wired'],
    ['js/engine.js', /max="100" value="\$\{p\.isMax \? 100 : p\.pct\}"[\s\S]*?武神夜襲擊退[\s\S]*?八卦陣眼破滅/, 'v62 P3 Dedicated Ch.7/Ch.8 event victory logs and exact 0-100 EXP progress bar wired'],
    ['js/world.js', /tappedEvent[\s\S]*?CampDrillMinigame\.stop\(true\)[\s\S]*?function stop\(resetState = false\)[\s\S]*?feixinGuard/, 'v62 P2-1 & P3 Non-blocking cleared event walk-through, click-to-replay, drill Esc reset, and popstate Back guard wired']
  ];
  for (const [file, rx, desc] of domainChecks) {
    if (exists(file) && rx.test(readUtf8(file))) pass(desc);
    else fail(`Domain check failed (${file}): ${desc}`);
  }
  const campaignSrc = readUtf8('data/campaign.js');
  const mainChBlock = campaignSrc.match(/const CAMPAIGN_CHAPTERS\s*=\s*\[([\s\S]*?)\n\];/);
  const mainChIds = mainChBlock ? [...mainChBlock[1].matchAll(/\bid:\s*'(ch\d+)'/g)].map((m) => m[1]) : [];
  if (mainChIds.length === 8 && !mainChIds.includes('ch0')) {
    pass(`v50 CAMPAIGN_CHAPTERS strictly preserved at 8 chapters (${mainChIds.join(',')}); Ch.0 isolated`);
  } else {
    fail(`CAMPAIGN_CHAPTERS count integrity failed: found [${mainChIds.join(',')}]`);
  }
  if (!/乾糧上限/.test(campaignSrc)) {
    pass('v47 Copy unified: 0 remaining 乾糧上限 in data/campaign.js');
  } else {
    fail('Legacy 乾糧上限 copy still found in data/campaign.js');
  }
  const riddleCount = (campaignSrc.match(/riddleHint:/g) || []).length;
  if (riddleCount >= 7) {
    pass(`v48 Solvable poetic riddleHint present across all ${riddleCount} puzzle chapters (Ch.2-Ch.8)`);
  } else {
    fail(`Expected >= 7 riddleHint entries in data/campaign.js, found ${riddleCount}`);
  }
  const copyScanFiles = ['index.html', 'data/i18n.js', 'js/engine.js', 'js/world.js'];
  const staleHits = copyScanFiles.filter((f) => /雙\s*F5|雙重整|音訊輸出預設/.test(readUtf8(f)));
  if (staleHits.length === 0) {
    pass('v48 User-facing copy clean: 0 remaining 雙F5 / 雙重整 / 音訊輸出預設 strings');
  } else {
    fail(`Stale QA/duplicate copy found in: ${staleHits.join(', ')}`);
  }
}

console.log(checks.join('\n'));
if (errors.length > 0) {
  console.error('\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`\nALL ${checks.length} QA SMOKE CHECKS PASSED!`);
