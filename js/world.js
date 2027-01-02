'use strict';
/* 吞食戰國：飛信傳 — 地圖探索、機關解謎、軍營中心、每日試煉、名將連戰與啟動器 (v31) */
/* =======================================================================
   十之二、蛇甘平原地圖探索、靜態層離屏快取、寶箱、隊列拖曳、遇敵與守門 BOSS
   直接複用 allyRosterPresets／enemyRosterPresets ＋ ShinVoxelSprite 離屏畫布
   ======================================================================= */
const MapExplorer = (() => {
  const ctx = DOM.mapCanvas ? DOM.mapCanvas.getContext('2d') : null;
  let bossDialogMode = 'boss'; // 'boss' | 'elite' | 'chapter_node'
  let pendingChapterNode = null;
  let resizeRafId = null;
  let portalCooldownUntilMs = 0;
  let activePortalMode = null; // 'advance' | 'camp_exit' | 'esc_menu'
  let pendingPortalNextChId = null;
  let portalPrimaryAction = 'atlas';
  let portalSecondaryAction = 'stay';
  let portalTertiaryAction = '';

  function isCurrentChapterCleared() {
    const activeCh = CampaignEngine.getActiveChapter();
    if (!activeCh) return false;
    if (CampaignEngine.isNodeChapter(activeCh.id)) {
      const chProg = CampaignEngine.getProgress(activeCh.id);
      return Boolean((chProg && chProg.cleared) || !CampaignEngine.getNextNode(activeCh.id));
    }
    const ch1Prog = CampaignEngine.getProgress('ch1');
    return Boolean(mapState.bossCleared || (ch1Prog && ch1Prog.cleared));
  }

  function getAvailableUnopenedChests() {
    const activeCh = CampaignEngine.getActiveChapter();
    if (!activeCh) return [];
    if (CampaignEngine.isNodeChapter(activeCh.id)) {
      const foundSet = new Set(CampaignEngine.getProgress(activeCh.id).foundItems || []);
      return (activeCh.mapChests || []).filter(
        (c) => !foundSet.has(c.id) && (!c.requiresNode || CampaignEngine.isNodeCleared(activeCh.id, c.requiresNode))
      );
    }
    const openedSet = new Set(syncCh1ChestsToMapState());
    return (MAP_CONFIG.chests || []).filter(
      (c) => !openedSet.has(c.id) && (!c.requireBossClear || mapState.bossCleared)
    );
  }

  function getCampExitPortal() {
    const activeCh = CampaignEngine.getActiveChapter();
    const cz = CampaignEngine.getMapCampZone(activeCh ? activeCh.id : undefined);
    const ui = getMapPortalUiText();
    let x = cz.x + 22;
    let y = cz.y + cz.h * 0.52;
    let edge = 'west';
    if (cz.x >= MAP_CONFIG.width * 0.62) {
      x = cz.x + cz.w - 22;
      edge = 'east';
    } else if (cz.x > 160 && cz.x + cz.w < MAP_CONFIG.width - 160) {
      x = cz.x + cz.w * 0.5;
      y = cz.y + cz.h - 18;
      edge = 'south';
    }
    return {
      x: clamp(x, 36, MAP_CONFIG.width - 36),
      y: clamp(y, 34, MAP_CONFIG.height - 34),
      radius: 26,
      edge,
      kind: 'camp_exit',
      label: ui.gateCampExit || '🗺撤出輿圖'
    };
  }

  function getAdvancePortal() {
    if (!isCurrentChapterCleared()) return null;
    const activeCh = CampaignEngine.getActiveChapter();
    if (!activeCh) return null;
    const ui = getMapPortalUiText();
    const nextCh = CampaignEngine.getNextChapter(activeCh.id);
    const hasNext = Boolean(nextCh && CampaignEngine.isChapterUnlocked(nextCh.id));
    let x = 900;
    let y = 148;
    if (CampaignEngine.isNodeChapter(activeCh.id)) {
      const finalNd = CampaignEngine.getFinalNode(activeCh.id);
      const cz = CampaignEngine.getMapCampZone(activeCh.id);
      if (finalNd) {
        const campCx = cz.x + cz.w * 0.5;
        const campCy = cz.y + cz.h * 0.5;
        const dx = finalNd.x - campCx;
        const dy = finalNd.y - campCy;
        if (Math.abs(dx) >= Math.abs(dy)) {
          x = finalNd.x + (dx >= 0 ? 68 : -68);
          y = finalNd.y;
        } else {
          x = finalNd.x;
          y = finalNd.y + (dy >= 0 ? 64 : -64);
        }
        x = clamp(x, 58, MAP_CONFIG.width - 56);
        y = clamp(y, 52, MAP_CONFIG.height - 52);
      }
    }
    const label = hasNext
      ? (ui.gateNextFmt || '🚩進軍Ch.{n}').replace('{n}', String(nextCh.order))
      : (ui.gateGrand || '👑凱旋出關');
    return {
      x,
      y,
      radius: 28,
      kind: hasNext ? 'next_chapter' : 'grand_atlas',
      nextCh: hasNext ? nextCh : null,
      label
    };
  }

  function nudgeAwayFromPoint(px, py, targetX, targetY, distPx = 38) {
    const dx = targetX - px;
    const dy = targetY - py;
    const len = Math.hypot(dx, dy) || 1;
    const nx = clamp(px + (dx / len) * distPx, 24, MAP_CONFIG.width - 24);
    const ny = clamp(py + (dy / len) * distPx, 24, MAP_CONFIG.height - 24);
    if (canStandAt(nx, ny)) {
      mapState.x = nx;
      mapState.y = ny;
    }
  }

  function openPortalDialog(mode = 'advance') {
    if (!DOM.mapPortalDialog || DOM.mapPortalDialog.open || state.gamePhase !== 'map') return false;
    const activeCh = CampaignEngine.getActiveChapter();
    const ui = getMapPortalUiText();
    const curLang = MuseCopy.getLang();
    const advPortal = getAdvancePortal();
    const nextCh = (advPortal && advPortal.nextCh) || CampaignEngine.getNextChapter(activeCh ? activeCh.id : 'ch1');
    const hasNext = Boolean(nextCh && CampaignEngine.isChapterUnlocked(nextCh.id));
    const locNextCh = hasNext ? getLocChapter(nextCh.id, curLang) : null;
    const nextMeta = hasNext ? CampaignEngine.getChapterMetaBadge(nextCh.id) : null;
    const unopenedCount = getAvailableUnopenedChests().length;

    activePortalMode = mode;
    pendingPortalNextChId = hasNext ? nextCh.id : null;
    clearAutoNav(false);
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.pointerDown = false;
    mapRuntime.isMoving = false;

    const isCh0 = Boolean(activeCh && activeCh.id === 'ch0');
    const isPrologueDepart = mode === 'prologue_depart';
    const isPrologueSkip = mode === 'prologue_skip';
    const isAdvance = mode === 'advance';
    const isEsc = mode === 'esc_menu';
    if (DOM.mapPortalBadges) {
      const badgeMain = isPrologueDepart
        ? (curLang === 'en' ? '🚩 5/5 Muster Complete' : curLang === 'ja' ? '🚩 5人集結完了' : curLang === 'ko' ? '🚩 5인 집결 완료' : '🚩 五人集結完成')
        : isPrologueSkip
          ? (curLang === 'en' ? '⏩ Skip Prologue' : curLang === 'ja' ? '⏩ 序章スキップ' : curLang === 'ko' ? '⏩ 서장 건너뛰기' : '⏩ 略過新手村')
          : isAdvance
            ? (hasNext ? ui.advanceBadge : ui.grandBadge)
            : (isEsc ? ui.escMenuBadge : ui.campExitBadge);
      const locCur = activeCh ? getLocChapter(activeCh.id, curLang) : null;
      DOM.mapPortalBadges.innerHTML = `
        <span class="boss-dialog-badge is-primary">${badgeMain}</span>
        ${locCur ? `<span class="boss-dialog-badge">${locCur.shortTitle}</span>` : ''}
      `;
    }
    if (DOM.mapPortalTitle) {
      if (isPrologueDepart) {
        DOM.mapPortalTitle.textContent = curLang === 'en' ? '🚩 5-Man Go-Squad Ready — March to Ch.1!'
          : curLang === 'ja' ? '🚩 五人組結成・Ch.1蛇甘平原へ出陣！'
          : curLang === 'ko' ? '🚩 5인 편대 결성 · Ch.1 사감평원 출진!'
          : '🚩 五人同伍就位・誓師赴 Ch.1 蛇甘平原！';
      } else if (isPrologueSkip) {
        DOM.mapPortalTitle.textContent = curLang === 'en' ? '⏩ Skip Prologue & Enter Ch.1 (5/5)?'
          : curLang === 'ja' ? '⏩ 序章をスキップして Ch.1 へ進みますか？'
          : curLang === 'ko' ? '⏩ 서장을 건너뛰고 Ch.1로 갈까요?'
          : '⏩ 確定略過序章・直入 Ch.1 嗎？';
      } else if (isAdvance) {
        DOM.mapPortalTitle.textContent = hasNext
          ? ui.advanceTitleFmt.replace('{ch}', locNextCh.shortTitle)
          : ui.grandTitle;
      } else {
        DOM.mapPortalTitle.textContent = isEsc ? ui.escMenuTitle : ui.campExitTitle;
      }
    }
    if (DOM.mapPortalDesc) {
      if (isPrologueDepart) {
        DOM.mapPortalDesc.textContent = curLang === 'en'
          ? 'Shin & Bihei from Joto Village are joined on the road by Vanguard En, Volunteer Suugen, and temporary companion Kyokai! Claim +15 starter EXP, heal to 100%, and march into Ch.1 Dakan Plains.'
          : curLang === 'ja'
            ? '城戸村発の信・尾平に、先遣の淵・義勇の崇・戦火を辿り暫定同行する羌瘣が合流し5人組が完成！起步軍功+15と全回復を得て第1章・蛇甘平原へ出陣します。'
            : curLang === 'ko'
              ? '성호마을 출신 신·미평이 관도에서 선발대 연, 의용군 숭, 전화를 따라 임시 동행하는 강외와 5인 오를 결성했습니다! 시작 군공 +15 및 완전 회복 후 제1장 사감평원으로 출진합니다.'
              : '自城戶村出發的信與尾平，沿官道會合秦軍先遣淵、義勇軍崇與循戰火暫列同行的羌瘣——五人同伍就位！領取起步軍功 +15 並全員滿血，開赴【第一章・蛇甘平原】（8/8 制霸自 Ch.1 起算）！';
      } else if (isPrologueSkip) {
        DOM.mapPortalDesc.textContent = curLang === 'en'
          ? 'All 5 core Hi Shin heroes will unlock immediately at full HP and march straight to Ch.1 Dakan Plains. You can re-enable Prologue anytime in Settings.'
          : curLang === 'ja'
            ? '飛信隊の初期5人が即座に揃い、全回復状態で第1章・蛇甘平原から開始します（設定画面からいつでも切替可能）。'
            : curLang === 'ko'
              ? '비신대 핵심 5인이 즉시 해금되어 완전 회복 상태로 제1장 사감평원에서 시작합니다 (설정에서 언제든 전환 가능).'
              : '將立即補齊飛信隊 5 名核心戰友並全員滿血直入【第一章・蛇甘平原】，同時記憶略過偏好（隨時可在設定頁切回）。';
      } else if (isAdvance) {
        DOM.mapPortalDesc.textContent = hasNext
          ? ui.advanceDescFmt
              .replace('{ch}', locNextCh.title || locNextCh.shortTitle)
              .replace('{lv}', nextMeta ? nextMeta.levelTag : `Lv.${nextCh.order}`)
          : ui.grandDesc;
      } else {
        DOM.mapPortalDesc.textContent = isEsc ? ui.escMenuDesc : ui.campExitDesc;
      }
    }
    if (DOM.mapPortalWarn) {
      const showWarn = (isAdvance && unopenedCount > 0) || isPrologueSkip;
      DOM.mapPortalWarn.classList.toggle('hidden', !showWarn);
      if (isPrologueSkip) {
        DOM.mapPortalWarn.textContent = curLang === 'en'
          ? '⚠ Veteran shortcut: skips remaining Ch.0 muster battles & up to 50 starter EXP.'
          : curLang === 'ja'
            ? '⚠ 経験者向け：残りの Ch.0 集結戦と起步軍功（最大 50 EXP）をスキップします。'
            : curLang === 'ko'
              ? '⚠ 숙련자용: 남은 Ch.0 집결 전투와 시작 군공(최대 50 EXP)을 건너뜁니다.'
              : '⚠ 老手專用捷徑：略過將跳過剩餘 Ch.0 集結教學與起步軍功（合計最高 50 EXP），建議初次遊玩先完成 3 場短戰！';
      } else if (showWarn) {
        DOM.mapPortalWarn.textContent = ui.warnChestsFmt.replace('{n}', String(unopenedCount));
      }
    }

    if (isPrologueDepart) {
      portalPrimaryAction = 'depart_prologue';
      portalSecondaryAction = '';
      portalTertiaryAction = '';
      if (DOM.btnPortalPrimary) {
        DOM.btnPortalPrimary.textContent = curLang === 'en' ? '🚀 March to Ch.1 (5/5)' : curLang === 'ja' ? '🚀 Ch.1 蛇甘平原へ出陣' : curLang === 'ko' ? '🚀 Ch.1 사감평원 출진' : '🚀 誓師出陣→Ch.1 蛇甘平原';
      }
      if (DOM.btnPortalSecondary) DOM.btnPortalSecondary.classList.add('hidden');
      if (DOM.btnPortalTertiary) DOM.btnPortalTertiary.classList.add('hidden');
    } else if (isPrologueSkip) {
      portalPrimaryAction = 'skip_prologue';
      portalSecondaryAction = '';
      portalTertiaryAction = '';
      if (DOM.btnPortalPrimary) {
        DOM.btnPortalPrimary.textContent = curLang === 'en' ? '⏩ Skip → Ch.1 (5/5)' : curLang === 'ja' ? '⏩ スキップ→Ch.1 (5人)' : curLang === 'ko' ? '⏩ 건너뛰기→Ch.1 (5인)' : '⏩ 略過新手村→Ch.1（5人）';
      }
      if (DOM.btnPortalSecondary) DOM.btnPortalSecondary.classList.add('hidden');
      if (DOM.btnPortalTertiary) DOM.btnPortalTertiary.classList.add('hidden');
    } else if (isAdvance) {
      portalPrimaryAction = hasNext ? 'advance' : 'atlas';
      portalSecondaryAction = unopenedCount > 0 ? 'hunt' : 'atlas';
      portalTertiaryAction = hasNext && unopenedCount > 0 ? 'atlas' : '';
      if (DOM.btnPortalPrimary) {
        DOM.btnPortalPrimary.textContent = hasNext
          ? ui.btnAdvanceFmt.replace('{ch}', locNextCh.shortTitle)
          : ui.btnOpenAtlas;
      }
      if (DOM.btnPortalSecondary) {
        DOM.btnPortalSecondary.classList.toggle('hidden', !hasNext && unopenedCount === 0);
        DOM.btnPortalSecondary.textContent = unopenedCount > 0
          ? ui.btnHuntChestsFmt.replace('{n}', String(unopenedCount))
          : ui.btnOpenAtlas;
      }
      if (DOM.btnPortalTertiary) {
        DOM.btnPortalTertiary.classList.toggle('hidden', !portalTertiaryAction);
        if (portalTertiaryAction === 'atlas') DOM.btnPortalTertiary.textContent = ui.btnOpenAtlas;
      }
    } else {
      portalPrimaryAction = isCh0 ? 'skip_prologue' : 'atlas';
      portalSecondaryAction = 'squad';
      portalTertiaryAction = 'title';
      if (DOM.btnPortalPrimary) {
        DOM.btnPortalPrimary.textContent = isCh0
          ? (curLang === 'en' ? '⏩ Skip Village → Ch.1' : curLang === 'ja' ? '⏩ 初心者村スキップ→Ch.1' : curLang === 'ko' ? '⏩ 초보마을 건너뛰기→Ch.1' : '⏩ 略過新手村→Ch.1')
          : ui.btnOpenAtlas;
      }
      if (DOM.btnPortalSecondary) {
        DOM.btnPortalSecondary.classList.remove('hidden');
        DOM.btnPortalSecondary.textContent = ui.btnOpenSquad;
      }
      if (DOM.btnPortalTertiary) {
        DOM.btnPortalTertiary.classList.remove('hidden');
        DOM.btnPortalTertiary.textContent = ui.btnReturnTitle;
      }
    }
    if (DOM.btnPortalCancel) {
      DOM.btnPortalCancel.textContent = ui.btnStayMap;
    }

    DOM.mapPortalDialog.returnValue = '';
    DOM.mapPortalDialog.showModal();
    return true;
  }

  function triggerQuickNextChapter() {
    if (state.gamePhase !== 'map' || mapRuntime.encounterLocked) return false;
    const activeCh = CampaignEngine.getActiveChapter();
    if (activeCh && activeCh.id === 'ch0') {
      RetroSFX.click();
      const readyToDepart = state.allies.length >= 5 || CampaignEngine.isNodeCleared('ch0', 'ch0_kyokai');
      return openPortalDialog(readyToDepart ? 'prologue_depart' : 'prologue_skip');
    }
    if (!activeCh || !isCurrentChapterCleared()) return false;
    const nextCh = CampaignEngine.getNextChapter(activeCh.id);
    if (nextCh && CampaignEngine.isChapterUnlocked(nextCh.id)) {
      const unopenedCount = getAvailableUnopenedChests().length;
      if (unopenedCount > 0) {
        RetroSFX.click();
        return openPortalDialog('advance');
      }
      RetroSFX.click();
      return CampaignEngine.switchChapter(nextCh.id, { enterMap: true });
    }
    RetroSFX.click();
    if (typeof CampHub !== 'undefined') CampHub.open('campaign');
    return true;
  }

  function inRect(x, y, r, pad = 0) {
    return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  }

  function getAmbushZoneAt(x, y) {
    const zones = CampaignEngine.getMapAmbushZones();
    for (let i = 0; i < zones.length; i += 1) {
      if (inRect(x, y, zones[i])) return zones[i];
    }
    return null;
  }

  function getZoneAt(x, y) {
    if (inRect(x, y, CampaignEngine.getMapCampZone())) return 'camp';
    if (CampaignEngine.isNodeChapter()) {
      const ch = CampaignEngine.getActiveChapter();
      for (let i = 0; i < ch.nodes.length; i += 1) {
        const nd = ch.nodes[i];
        if (Math.hypot(x - nd.x, y - nd.y) <= 46) return 'boss_gate';
      }
      if (getAmbushZoneAt(x, y)) return 'tallgrass';
      return 'hills';
    }
    const bg = MAP_CONFIG.bossGate;
    if (inRect(x, y, bg) || Math.hypot(x - bg.bossX, y - bg.bossY) <= bg.triggerRadius + 8) {
      return 'boss_gate';
    }
    if (getAmbushZoneAt(x, y)) return 'tallgrass';
    return 'hills';
  }

  function canStandAt(x, y) {
    const r = MAP_CONFIG.playerRadius;
    if (x < r + 8 || x > MAP_CONFIG.width - r - 8 || y < r + 8 || y > MAP_CONFIG.height - r - 8) {
      return false;
    }
    if (CampaignEngine.isNodeChapter()) {
      return true;
    }
    for (let i = 0; i < MAP_CONFIG.obstacles.length; i += 1) {
      if (inRect(x, y, MAP_CONFIG.obstacles[i], r - 2)) return false;
    }
    if (!mapState.bossCleared) {
      const bg = MAP_CONFIG.bossGate;
      if (Math.hypot(x - bg.bossX, y - bg.bossY) < 26) return false;
    }
    return true;
  }

  // 離屏快取靜態地形層（Ch.1 蛇甘平原／Ch.2–Ch.8 各章獨立地形配置共用同一離屏快取，省下每幀 70% 繪製）
  function bakeStaticLayer() {
    try { if (performance.mark) performance.mark('feixin:map-bake-start'); } catch (_) {}
    if (!mapRuntime.staticLayerCanvas) {
      mapRuntime.staticLayerCanvas = document.createElement('canvas');
      mapRuntime.staticLayerCanvas.width = MAP_CONFIG.width;
      mapRuntime.staticLayerCanvas.height = MAP_CONFIG.height;
    }
    const sctx = mapRuntime.staticLayerCanvas.getContext('2d');
    sctx.clearRect(0, 0, MAP_CONFIG.width, MAP_CONFIG.height);

    const cz = CampaignEngine.getMapCampZone();
    const drawTent = (tx, ty) => {
      sctx.fillStyle = '#1e355c';
      sctx.beginPath();
      sctx.moveTo(tx, ty - 18); sctx.lineTo(tx + 22, ty + 6); sctx.lineTo(tx - 22, ty + 6); sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = '#ffd84d';
      sctx.lineWidth = 1.2;
      sctx.stroke();
      sctx.fillStyle = '#0c1324';
      sctx.fillRect(tx - 5, ty - 4, 10, 10);
    };

    if (CampaignEngine.isNodeChapter()) {
      const activeCh = CampaignEngine.getActiveChapter();
      const theme = CampaignEngine.getMapTheme(activeCh.id);
      const layout = CampaignEngine.getMapLayout(activeCh.id) || {};
      const spawnPt = CampaignEngine.getMapSpawn(activeCh.id);

      // 1. 章節專屬地形底圖與地格
      const bgGrad = sctx.createLinearGradient(0, MAP_CONFIG.height, MAP_CONFIG.width, 0);
      bgGrad.addColorStop(0, theme.bgStops[0]);
      bgGrad.addColorStop(0.52, theme.bgStops[1]);
      bgGrad.addColorStop(1, theme.bgStops[2]);
      sctx.fillStyle = bgGrad;
      sctx.fillRect(0, 0, MAP_CONFIG.width, MAP_CONFIG.height);

      sctx.strokeStyle = 'rgba(255, 224, 175, 0.05)';
      sctx.lineWidth = 1;
      for (let gx = 0; gx <= MAP_CONFIG.width; gx += 40) {
        sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, MAP_CONFIG.height); sctx.stroke();
      }
      for (let gy = 0; gy <= MAP_CONFIG.height; gy += 40) {
        sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(MAP_CONFIG.width, gy); sctx.stroke();
      }

      // 1b. 章節專屬峽谷峭壁（Ch.7 等）
      (layout.gorges || []).forEach((g) => {
        sctx.fillStyle = 'rgba(10, 6, 16, 0.72)';
        sctx.fillRect(g.x + 5, g.y + 6, g.w, g.h);
        sctx.fillStyle = '#33202d';
        sctx.fillRect(g.x, g.y, g.w, g.h);
        sctx.fillStyle = '#4c3040';
        sctx.fillRect(g.x + 5, g.y + 5, g.w - 10, 16);
        sctx.strokeStyle = '#180d18';
        sctx.lineWidth = 2;
        sctx.strokeRect(g.x, g.y, g.w, g.h);
      });

      // 1c. 章節專屬蜿蜒河川
      (layout.rivers || []).forEach((rv) => {
        sctx.save();
        sctx.lineCap = 'round';
        sctx.lineJoin = 'round';
        sctx.strokeStyle = 'rgba(8, 22, 34, 0.65)';
        sctx.lineWidth = (rv.width || 28) + 8;
        sctx.beginPath();
        rv.pts.forEach(([px, py], i) => (i === 0 ? sctx.moveTo(px, py) : sctx.lineTo(px, py)));
        sctx.stroke();

        sctx.strokeStyle = rv.color || '#1b4e68';
        sctx.lineWidth = rv.width || 28;
        sctx.stroke();

        sctx.strokeStyle = rv.foam || 'rgba(168, 228, 255, 0.35)';
        sctx.lineWidth = 3;
        sctx.setLineDash([12, 14]);
        sctx.stroke();
        sctx.setLineDash([]);
        sctx.restore();
      });

      // 1d. 章節專屬像素山脈（致敬經典 FC 層疊山巒）
      (layout.mountains || []).forEach((m) => {
        const r = m.r || 42;
        sctx.fillStyle = 'rgba(6, 10, 14, 0.42)';
        sctx.beginPath();
        sctx.ellipse(m.x + 4, m.y + r * 0.42, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
        sctx.fill();

        sctx.fillStyle = '#4c3f34';
        sctx.beginPath();
        sctx.moveTo(m.x, m.y - r * 0.82);
        sctx.lineTo(m.x + r * 0.88, m.y + r * 0.45);
        sctx.lineTo(m.x - r * 0.88, m.y + r * 0.45);
        sctx.closePath();
        sctx.fill();

        sctx.fillStyle = '#75624e';
        sctx.beginPath();
        sctx.moveTo(m.x, m.y - r * 0.82);
        sctx.lineTo(m.x + r * 0.16, m.y + r * 0.45);
        sctx.lineTo(m.x - r * 0.88, m.y + r * 0.45);
        sctx.closePath();
        sctx.fill();

        sctx.fillStyle = '#c4ae8c';
        sctx.beginPath();
        sctx.moveTo(m.x, m.y - r * 0.82);
        sctx.lineTo(m.x + r * 0.24, m.y - r * 0.34);
        sctx.lineTo(m.x - r * 0.24, m.y - r * 0.34);
        sctx.closePath();
        sctx.fill();

        sctx.strokeStyle = '#1b1512';
        sctx.lineWidth = 1.6;
        sctx.beginPath();
        sctx.moveTo(m.x, m.y - r * 0.82);
        sctx.lineTo(m.x + r * 0.88, m.y + r * 0.45);
        sctx.lineTo(m.x - r * 0.88, m.y + r * 0.45);
        sctx.closePath();
        sctx.stroke();
      });

      // 1e. 章節專屬樹林／密林叢
      (layout.forests || []).forEach((f) => {
        const r = f.r || 32;
        const treeOffsets = [[-r * 0.38, -r * 0.14], [r * 0.34, -r * 0.18], [0, r * 0.16], [-r * 0.26, r * 0.28], [r * 0.3, r * 0.24]];
        treeOffsets.forEach(([ox, oy], idx) => {
          const tx = f.x + ox;
          const ty = f.y + oy;
          const tr = (r * 0.38) * (idx === 2 ? 1.15 : 0.92);
          sctx.fillStyle = 'rgba(4, 12, 8, 0.45)';
          sctx.beginPath(); sctx.arc(tx + 2, ty + 4, tr, 0, Math.PI * 2); sctx.fill();
          sctx.fillStyle = activeCh.id === 'ch6' ? '#6d5c28' : activeCh.id === 'ch3' ? '#5e4526' : '#245736';
          sctx.beginPath(); sctx.arc(tx, ty, tr, 0, Math.PI * 2); sctx.fill();
          sctx.fillStyle = activeCh.id === 'ch6' ? '#9c8238' : activeCh.id === 'ch3' ? '#8c6132' : '#3b824f';
          sctx.beginPath(); sctx.arc(tx - tr * 0.2, ty - tr * 0.22, tr * 0.56, 0, Math.PI * 2); sctx.fill();
        });
      });

      // 1f. 章節專屬長城／關牆城垛（函谷關、洛陽皇城等）
      (layout.walls || []).forEach((w) => {
        sctx.fillStyle = 'rgba(8, 6, 12, 0.55)';
        sctx.fillRect(w.x + 4, w.y + 5, w.w, w.h);
        sctx.fillStyle = '#5c4d49';
        sctx.fillRect(w.x, w.y, w.w, w.h);
        sctx.fillStyle = '#7e6b64';
        sctx.fillRect(w.x + 2, w.y + 2, Math.max(4, w.w - 4), Math.min(8, w.h - 4));
        sctx.strokeStyle = '#1e1619';
        sctx.lineWidth = 1.6;
        sctx.strokeRect(w.x, w.y, w.w, w.h);
        // 城垛齒口
        sctx.fillStyle = '#99847b';
        if (w.h > w.w) {
          for (let cy = w.y + 6; cy < w.y + w.h - 10; cy += 18) {
            sctx.fillRect(w.x - 2, cy, 4, 8);
            sctx.fillRect(w.x + w.w - 2, cy, 4, 8);
          }
        } else {
          for (let cx = w.x + 6; cx < w.x + w.w - 10; cx += 18) {
            sctx.fillRect(cx, w.y - 2, 8, 4);
          }
        }
      });

      // 2. 戰役獨立多折行軍官道（徹底告別單一斜線模板）
      const chRoad = Array.isArray(layout.roadWaypoints) && layout.roadWaypoints.length > 1
        ? layout.roadWaypoints
        : [{ x: spawnPt.x, y: spawnPt.y }, ...activeCh.nodes.map((n) => ({ x: n.x, y: n.y }))];
      sctx.lineCap = 'round';
      sctx.lineJoin = 'round';
      sctx.strokeStyle = theme.roadOuter;
      sctx.lineWidth = 42;
      sctx.beginPath();
      chRoad.forEach((p, idx) => (idx === 0 ? sctx.moveTo(p.x, p.y) : sctx.lineTo(p.x, p.y)));
      sctx.stroke();

      sctx.strokeStyle = theme.roadInner;
      sctx.lineWidth = 28;
      sctx.stroke();

      sctx.strokeStyle = 'rgba(255, 216, 128, 0.45)';
      sctx.lineWidth = 2;
      sctx.setLineDash([8, 10]);
      sctx.stroke();
      sctx.setLineDash([]);

      // 2b. 木造渡河橋樑
      (layout.bridges || []).forEach((br) => {
        sctx.save();
        sctx.translate(br.x, br.y);
        sctx.rotate(br.angle || 0);
        sctx.fillStyle = '#7a4d25';
        sctx.fillRect(-br.w * 0.5, -br.h * 0.5, br.w, br.h);
        sctx.strokeStyle = '#ffd87a';
        sctx.lineWidth = 1.6;
        sctx.strokeRect(-br.w * 0.5, -br.h * 0.5, br.w, br.h);
        sctx.strokeStyle = '#3d220c';
        sctx.lineWidth = 1.2;
        for (let px = -br.w * 0.36; px <= br.w * 0.36; px += 8) {
          sctx.beginPath(); sctx.moveTo(px, -br.h * 0.5); sctx.lineTo(px, br.h * 0.5); sctx.stroke();
        }
        sctx.restore();
      });

      // 3. 章節獨立位置前進營地（安全區）
      sctx.fillStyle = 'rgba(34, 68, 62, 0.58)';
      sctx.fillRect(cz.x, cz.y, cz.w, cz.h);
      sctx.strokeStyle = 'rgba(84, 240, 120, 0.68)';
      sctx.lineWidth = 2;
      sctx.strokeRect(cz.x, cz.y, cz.w, cz.h);
      drawTent(cz.x + 48, cz.y + 42);
      drawTent(cz.x + 114, cz.y + 38);
      sctx.font = 'bold 11px "Noto Sans TC", monospace';
      sctx.fillStyle = '#a4ffbb';
      sctx.fillText(theme.campLabel, cz.x + 8, cz.y + cz.h - 8);

      // 3b. Ch.2–Ch.8 高遇敵伏兵帶靜態底框（林／峽／戰壕／草叢差異化色調）
      CampaignEngine.getMapAmbushZones(activeCh.id).forEach((az) => {
        const palette = az.kind === 'siege'
          ? { fill: 'rgba(104, 34, 28, 0.42)', stroke: 'rgba(255, 134, 86, 0.62)', text: 'rgba(255, 206, 152, 0.92)' }
          : az.kind === 'canyon'
            ? { fill: 'rgba(86, 54, 26, 0.44)', stroke: 'rgba(247, 183, 49, 0.58)', text: 'rgba(255, 224, 148, 0.92)' }
            : { fill: 'rgba(24, 72, 38, 0.52)', stroke: 'rgba(138, 222, 118, 0.52)', text: 'rgba(255, 222, 150, 0.92)' };
        sctx.fillStyle = palette.fill;
        sctx.fillRect(az.x, az.y, az.w, az.h);
        sctx.save();
        sctx.strokeStyle = palette.stroke;
        sctx.lineWidth = 1.5;
        sctx.setLineDash([5, 4]);
        sctx.strokeRect(az.x, az.y, az.w, az.h);
        sctx.restore();
        sctx.font = 'bold 10px "Noto Sans TC", monospace';
        sctx.fillStyle = palette.text;
        sctx.fillText(`⚠ ${az.label}（高遇敵）`, az.x + 6, az.y + 13);
      });

      // 4. 章節四大關鍵節點石台底座（套用守將專屬色框識別）
      activeCh.nodes.forEach((nd) => {
        const cleared = CampaignEngine.isNodeCleared(activeCh.id, nd.id);
        const isPuzzle = nd.type === 'puzzle' && nd.puzzleMode !== 'tactical_event';
        const isRally = nd.type === 'rally';
        const isDual = nd.type === 'dual_battle';
        const bossSig = (!isPuzzle && !isRally) ? resolveBossVisual(nd, 0) : null;
        const padR = isDual ? 46 : 36;
        sctx.fillStyle = cleared
          ? 'rgba(42, 86, 76, 0.58)'
          : isPuzzle
            ? 'rgba(32, 62, 98, 0.62)'
            : isRally
              ? 'rgba(88, 66, 22, 0.62)'
              : isDual
                ? 'rgba(92, 20, 44, 0.66)'
                : 'rgba(66, 28, 36, 0.58)';
        sctx.beginPath();
        sctx.arc(nd.x, nd.y, padR, 0, Math.PI * 2);
        sctx.fill();
        sctx.strokeStyle = cleared ? '#ffd84d' : isPuzzle ? '#4de3ff' : isRally ? '#ffd84d' : (bossSig ? bossSig.frameColor : '#ff7b7b');
        sctx.lineWidth = isDual ? 2.6 : 2;
        sctx.stroke();

        // 城門、誓師碑或機關像素紋理
        if (isPuzzle) {
          sctx.strokeStyle = 'rgba(77, 227, 255, 0.45)';
          sctx.lineWidth = 1.4;
          sctx.strokeRect(nd.x - 16, nd.y - 16, 32, 32);
        } else if (isRally) {
          sctx.strokeStyle = 'rgba(255, 216, 77, 0.72)';
          sctx.lineWidth = 1.8;
          sctx.strokeRect(nd.x - 18, nd.y - 16, 36, 32);
        } else {
          sctx.fillStyle = cleared ? '#4e5f7a' : '#5e4346';
          sctx.fillRect(nd.x - 24, nd.y - padR + 4, 48, 10);
          sctx.strokeStyle = cleared ? '#ffd84d' : (bossSig ? bossSig.frameColor : '#1f161b');
          sctx.lineWidth = 1.5;
          sctx.strokeRect(nd.x - 24, nd.y - padR + 4, 48, 10);
        }
      });

      mapRuntime.staticLayerDirty = false;
      try {
        if (performance.mark) performance.mark('feixin:map-bake-end');
        if (performance.measure) performance.measure('feixin:map-static-bake', 'feixin:map-bake-start', 'feixin:map-bake-end');
      } catch (_) {}
      return;
    }

    // 1. 蛇甘平原丘陵底圖與柔和等高層次
    const bgGrad = sctx.createLinearGradient(0, MAP_CONFIG.height, MAP_CONFIG.width, 0);
    bgGrad.addColorStop(0, '#213524');
    bgGrad.addColorStop(0.55, '#2b3b24');
    bgGrad.addColorStop(1, '#362d22');
    sctx.fillStyle = bgGrad;
    sctx.fillRect(0, 0, MAP_CONFIG.width, MAP_CONFIG.height);

    // 丘陵等高線波紋與像素地格
    sctx.strokeStyle = 'rgba(255, 240, 195, 0.05)';
    sctx.lineWidth = 1;
    for (let gx = 0; gx <= MAP_CONFIG.width; gx += 40) {
      sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, MAP_CONFIG.height); sctx.stroke();
    }
    for (let gy = 0; gy <= MAP_CONFIG.height; gy += 40) {
      sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(MAP_CONFIG.width, gy); sctx.stroke();
    }
    sctx.fillStyle = 'rgba(138, 122, 74, 0.14)';
    [[360, 440, 120, 48], [620, 290, 130, 56], [470, 88, 110, 42]].forEach(([hx, hy, rx, ry]) => {
      sctx.beginPath(); sctx.ellipse(hx, hy, rx, ry, -0.18, 0, Math.PI * 2); sctx.fill();
    });

    // 2. 蜿蜒行軍土路（營地 -> 中央丘陵 -> 東北隘口）
    const rp = MAP_CONFIG.roadPoints;
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    sctx.strokeStyle = 'rgba(72, 54, 34, 0.72)';
    sctx.lineWidth = 42;
    sctx.beginPath();
    rp.forEach((p, idx) => (idx === 0 ? sctx.moveTo(p.x, p.y) : sctx.lineTo(p.x, p.y)));
    sctx.stroke();

    sctx.strokeStyle = '#755c3c';
    sctx.lineWidth = 30;
    sctx.stroke();

    sctx.strokeStyle = 'rgba(186, 152, 102, 0.38)';
    sctx.lineWidth = 2;
    sctx.setLineDash([8, 10]);
    sctx.stroke();
    sctx.setLineDash([]);

    // 3. 起點營地靜態設施（木柵、秦帳、標籤）
    sctx.fillStyle = 'rgba(40, 76, 56, 0.56)';
    sctx.fillRect(cz.x, cz.y, cz.w, cz.h);
    sctx.strokeStyle = 'rgba(84, 240, 120, 0.65)';
    sctx.lineWidth = 2;
    sctx.strokeRect(cz.x, cz.y, cz.w, cz.h);
    drawTent(cz.x + 48, cz.y + 42);
    drawTent(cz.x + 114, cz.y + 38);

    sctx.font = 'bold 11px "Noto Sans TC", monospace';
    sctx.fillStyle = '#a4ffbb';
    sctx.fillText('起點營地・安全區', cz.x + 8, cz.y + cz.h - 8);

    // 4. 草叢遇敵區靜態底框
    MAP_CONFIG.grassZones.forEach((gz) => {
      sctx.fillStyle = 'rgba(24, 68, 34, 0.72)';
      sctx.fillRect(gz.x, gz.y, gz.w, gz.h);
      sctx.strokeStyle = 'rgba(130, 214, 110, 0.42)';
      sctx.lineWidth = 1.5;
      sctx.strokeRect(gz.x, gz.y, gz.w, gz.h);
      sctx.font = 'bold 10px "Noto Sans TC", monospace';
      sctx.fillStyle = 'rgba(255, 214, 140, 0.88)';
      sctx.fillText(`${gz.label}（高遇敵）`, gz.x + 6, gz.y + 13);
    });

    // 5. 終點隘口底框
    const bg = MAP_CONFIG.bossGate;
    sctx.fillStyle = mapState.bossCleared ? 'rgba(42, 74, 112, 0.48)' : 'rgba(98, 22, 30, 0.48)';
    sctx.fillRect(bg.x, bg.y, bg.w, bg.h);
    sctx.strokeStyle = mapState.bossCleared ? '#ffd84d' : 'rgba(255, 92, 92, 0.82)';
    sctx.lineWidth = 2;
    sctx.strokeRect(bg.x, bg.y, bg.w, bg.h);
    sctx.fillStyle = mapState.bossCleared ? '#ffd84d' : '#ff9c9c';
    sctx.font = 'bold 11px "Noto Sans TC", monospace';
    sctx.fillText(mapState.bossCleared ? '終點隘口・已攻克' : '終點隘口・守門BOSS', bg.x + 8, bg.y + bg.h - 8);

    // 6. 岩石丘壁障礙物
    MAP_CONFIG.obstacles.forEach((ob) => {
      sctx.fillStyle = 'rgba(5, 8, 12, 0.42)';
      sctx.fillRect(ob.x + 4, ob.y + 6, ob.w, ob.h);
      sctx.fillStyle = ob.kind === 'cliff' ? '#4a3d34' : '#52493f';
      sctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      sctx.fillStyle = ob.kind === 'cliff' ? '#6b594b' : '#736759';
      sctx.fillRect(ob.x + 3, ob.y + 3, ob.w - 6, Math.max(8, ob.h * 0.34));
      sctx.strokeStyle = '#241d19';
      sctx.lineWidth = 2;
      sctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
    });

    mapRuntime.staticLayerDirty = false;
    try {
      if (performance.mark) performance.mark('feixin:map-bake-end');
      if (performance.measure) performance.measure('feixin:map-static-bake', 'feixin:map-bake-start', 'feixin:map-bake-end');
    } catch (_) {}
  }

  function getChapterClimate(chId) {
    const cid = chId || (CampaignEngine.getActiveChapter() ? CampaignEngine.getActiveChapter().id : 'ch1');
    if (cid === 'ch2' || cid === 'ch6') return { chId: cid, type: 'mist', count: 16 };
    if (cid === 'ch3') return { chId: cid, type: 'leaves', count: 22 };
    if (cid === 'ch4' || cid === 'ch5') return { chId: cid, type: 'embers', count: 26 };
    if (cid === 'ch7' || cid === 'ch8') return { chId: cid, type: 'snow', count: 28, royalGoldAsh: cid === 'ch8' };
    return { chId: cid, type: 'dust', count: 22 };
  }

  function initAmbientMotes() {
    if (mapRuntime.ambientMotes.length > 0) return;
    for (let i = 0; i < 28; i += 1) {
      mapRuntime.ambientMotes.push({
        x: Math.random() * MAP_CONFIG.width,
        y: Math.random() * MAP_CONFIG.height,
        vx: 10 + Math.random() * 14,
        vy: 6 + Math.random() * 10,
        size: 1.5 + Math.random() * 1.8,
        alpha: 0.28 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        tone: i % 3
      });
    }
  }

  function ensureSpritePool() {
    const ids = [
      ...Object.keys(allyRosterPresets),
      'bakukoshin',
      'wei_inf_a',
      'wei_arc_a'
    ];
    ids.forEach((id, idx) => {
      const existing = mapRuntime.spritePool.get(id);
      if (existing && !existing.destroyed) return;
      const preset = allyRosterPresets[id] || enemyRosterPresets[id];
      if (!preset) return;
      const sp = new ShinVoxelSprite(null, {
        characterId: preset.id,
        preset,
        size: 44,
        autoSize: false,
        variant: 'row',
        supersample: 1.25,
        maxScale: 1.75,
        maxBackingPx: 56,
        fpsLimit: 12,
        phaseOffsetMs: idx * 17
      });
      mapRuntime.spritePool.set(id, sp);
    });
  }

  function ensureSpriteInPool(id, customPreset) {
    const existing = mapRuntime.spritePool.get(id);
    if (existing && !existing.destroyed) return existing;
    const preset = customPreset || allyRosterPresets[id] || enemyRosterPresets[id];
    if (!preset) return null;
    const sp = new ShinVoxelSprite(null, {
      characterId: preset.id,
      preset,
      size: 44,
      autoSize: false,
      variant: 'row',
      supersample: 1.25,
      maxScale: 1.75,
      maxBackingPx: 56,
      fpsLimit: 12,
      phaseOffsetMs: (mapRuntime.spritePool.size * 19) % 120
    });
    mapRuntime.spritePool.set(id, sp);
    return sp;
  }

  function destroySpritePool() {
    mapRuntime.spritePool.forEach((sp) => sp.destroy());
    mapRuntime.spritePool.clear();
  }

  function destroyBossDialogSprite() {
    if (mapRuntime.bossDialogSprite) {
      mapRuntime.bossDialogSprite.destroy();
      mapRuntime.bossDialogSprite = null;
    }
  }

  function showBanner(text, durationMs = 2100) {
    if (!DOM.mapBannerToast || !text) return;
    const locText = typeof localizeGameLine === 'function' ? localizeGameLine(text) : text;
    DOM.mapBannerToast.textContent = locText;
    DOM.mapBannerToast.classList.add('show');
    clearTimeout(mapRuntime.bannerTimer);
    mapRuntime.bannerTimer = setTimeout(() => {
      DOM.mapBannerToast.classList.remove('show');
    }, durationMs);
  }

  function resize() {
    if (!DOM.mapCanvas || !DOM.mapStage) return;
    const rect = DOM.mapStage.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width));
    const h = Math.max(140, Math.round(rect.height));
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    if (mapRuntime.viewW !== w || mapRuntime.viewH !== h || mapRuntime.dpr !== dpr) {
      mapRuntime.viewW = w;
      mapRuntime.viewH = h;
      mapRuntime.dpr = dpr;
      DOM.mapCanvas.width = Math.round(w * dpr);
      DOM.mapCanvas.height = Math.round(h * dpr);
    }
    updateCamera(true);
  }

  function updateCamera(instant = false) {
    const vw = mapRuntime.viewW;
    const vh = mapRuntime.viewH;
    const targetX = vw >= MAP_CONFIG.width
      ? -(vw - MAP_CONFIG.width) * 0.5
      : clamp(mapState.x - vw * 0.5, 0, MAP_CONFIG.width - vw);
    const targetY = vh >= MAP_CONFIG.height
      ? -(vh - MAP_CONFIG.height) * 0.5
      : clamp(mapState.y - vh * 0.5, 0, MAP_CONFIG.height - vh);
    if (instant) {
      mapRuntime.camX = targetX;
      mapRuntime.camY = targetY;
    } else {
      mapRuntime.camX += (targetX - mapRuntime.camX) * 0.16;
      mapRuntime.camY += (targetY - mapRuntime.camY) * 0.16;
    }
  }

  function screenToWorld(clientX, clientY) {
    const rect = DOM.mapCanvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: clamp(sx + mapRuntime.camX, 20, MAP_CONFIG.width - 20),
      y: clamp(sy + mapRuntime.camY, 20, MAP_CONFIG.height - 20)
    };
  }

  function isInSafeBuffer(now = Date.now()) {
    // 防呆：safeUntilMs 採 Date.now() 牆鐘，若誤傳 rAF performance.now()（遠小於 1e12）則自動回退 Date.now()，防遇敵永久鎖死
    const wallNow = (Number.isFinite(now) && now > 1e12) ? now : Date.now();
    if (mapState.safeUntilMs > 0 && wallNow >= mapState.safeUntilMs) {
      mapState.safeUntilMs = 0;
    }
    return wallNow < mapState.safeUntilMs || mapState.safeSteps > 0;
  }

  function sampleTrailAtDistance(targetDist) {
    const trail = mapState.trail;
    if (!trail || trail.length === 0) {
      return { x: mapState.x, y: mapState.y, facing: mapState.facing };
    }
    let prevX = mapState.x;
    let prevY = mapState.y;
    let prevFacing = mapState.facing;
    let acc = 0;
    for (let i = 0; i < trail.length; i += 1) {
      const pt = trail[i];
      const seg = Math.hypot(pt.x - prevX, pt.y - prevY);
      if (acc + seg >= targetDist && seg > 0.001) {
        const t = (targetDist - acc) / seg;
        return {
          x: prevX + (pt.x - prevX) * t,
          y: prevY + (pt.y - prevY) * t,
          facing: Math.abs(prevX - pt.x) > 0.4 ? (prevX >= pt.x ? 1 : -1) : (pt.facing || prevFacing)
        };
      }
      acc += seg;
      prevX = pt.x;
      prevY = pt.y;
      prevFacing = pt.facing || prevFacing;
    }
    const last = trail[trail.length - 1];
    return { x: last.x, y: last.y, facing: last.facing || mapState.facing };
  }

  function updateFollowers(dt) {
    const party = getMapPartyOrder();
    const blendRate = mapRuntime.isMoving ? -5.0 : 2.8;
    mapRuntime.idleBlend = clamp(mapRuntime.idleBlend + blendRate * dt, 0, 1);
    const gap = MAP_CONFIG.followerMoveGapPx
      + (MAP_CONFIG.followerIdleGapPx - MAP_CONFIG.followerMoveGapPx) * mapRuntime.idleBlend;

    const lerpFactor = 1 - Math.exp(-12 * dt);
    for (let i = 1; i < party.length; i += 1) {
      const unit = party[i];
      const target = sampleTrailAtDistance(i * gap);
      const cur = mapRuntime.followerPos.get(unit.id);
      if (!cur) {
        mapRuntime.followerPos.set(unit.id, {
          x: target.x,
          y: target.y,
          facing: target.facing,
          moving: false
        });
      } else {
        const dx = (target.x - cur.x) * lerpFactor;
        const dy = (target.y - cur.y) * lerpFactor;
        cur.x += dx;
        cur.y += dy;
        const movedDist = Math.hypot(dx, dy);
        cur.moving = mapRuntime.isMoving || movedDist > 0.35;
        if (Math.abs(dx) > 0.22) {
          cur.facing = dx >= 0 ? 1 : -1;
        } else if (!cur.moving && Math.abs(mapState.x - cur.x) > 3) {
          cur.facing = mapState.facing;
        }
      }
    }
  }

  function checkChestPickup() {
    if (CampaignEngine.isNodeChapter()) {
      const activeCh = CampaignEngine.getActiveChapter();
      const mapChests = activeCh && Array.isArray(activeCh.mapChests) ? activeCh.mapChests : [];
      if (mapChests.length === 0) return;
      const chProg = CampaignEngine.getProgress(activeCh.id);
      for (let i = 0; i < mapChests.length; i += 1) {
        const ch = mapChests[i];
        if (chProg.foundItems.includes(ch.id)) continue;
        if (ch.requiresNode && !CampaignEngine.isNodeCleared(activeCh.id, ch.requiresNode)) continue;
        if (Math.hypot(mapState.x - ch.x, mapState.y - ch.y) <= 30) {
          chProg.foundItems.push(ch.id);
          if (mapRuntime.autoNavMode !== 'camp') clearAutoNav(false);
          RetroSFX.chest();
          triggerHaptic([20, 30, 40]);

          const relics = getRelicBonuses();
          state.maxSp = getMaxSpLimit();
          applyProgressionBonusesToRoster(state.allies, { grantDeltaHeal: true });
          const partialHeal = (pct = 0.45) => {
            state.allies.forEach((u) => {
              if (u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * pct));
            });
          };
          const itype = ch.instantType || '';
          if (itype === 'heal_str') {
            partialHeal(0.40);
            state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 8); });
          } else if (itype === 'sp_full') {
            state.sp = state.maxSp;
            state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 10); });
          } else if (itype === 'morale_rations') {
            state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 14); });
            state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (ch.amount || 2));
          } else if (itype === 'heal_rations') {
            partialHeal(0.45);
            state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (ch.amount || 3));
          } else if (itype === 'sp_rations') {
            state.sp = state.maxSp;
            state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + (ch.amount || 2));
          } else if (itype === 'heal_sp') {
            partialHeal(0.50);
            state.sp = state.maxSp;
            state.items.rations = Math.min(getBaseRationsLimit(), Math.max(state.items.rations || 0, getBaseRationsLimit()));
          }
          if (relics.foundCount >= 3) unlockSticker('treasure_hunter', true);
          saveV2Meta();
          saveProgress(false, 'map');
          const labelPrefix = ch.kind === 'token' ? '✨ 領取破關信物' : '🎁 開啟實地金箱';
          showBanner(`${labelPrefix}【${ch.name}】！${ch.desc}（暗寶 ${relics.foundCount}/${relics.totalCount}）`, 3000);
          syncMapUi(true);
          if (typeof FCDialogue !== 'undefined' && ch.line) {
            FCDialogue.enqueue([
              { speaker: ch.speaker || 'shin', text: `${ch.line}（獲得：${ch.desc}）` }
            ]);
          }
          return;
        }
      }
      return;
    }
    if (!Array.isArray(MAP_CONFIG.chests)) return;
    syncCh1ChestsToMapState();
    for (let i = 0; i < MAP_CONFIG.chests.length; i += 1) {
      const ch = MAP_CONFIG.chests[i];
      if (mapState.openedChests.includes(ch.id)) continue;
      if (ch.requireBossClear && !mapState.bossCleared) continue;
      if (Math.hypot(mapState.x - ch.x, mapState.y - ch.y) <= 30) {
        mapState.openedChests.push(ch.id);
        const ch1Prog = CampaignEngine.getProgress('ch1');
        if (!ch1Prog.foundItems.includes(ch.id)) ch1Prog.foundItems.push(ch.id);
        syncCh1ChestsToMapState();
        if (mapRuntime.autoNavMode !== 'camp') clearAutoNav(false);
        RetroSFX.chest();
        triggerHaptic([20, 30, 40]);

        const relics = getRelicBonuses();
        state.maxSp = getMaxSpLimit();
        if (ch.rewardType === 'rations') {
          state.items.rations = Math.min(getBaseRationsLimit(), (state.items.rations || 0) + ch.amount);
        } else if (ch.rewardType === 'speed') {
          v2Progress.speedBoots = true;
          state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 12); });
        } else if (ch.rewardType === 'str_boost') {
          if (ch.id === 'chest_bronze_blade') {
            v2Progress.strBonusChest = Math.max(v2Progress.strBonusChest || 0, 6);
          }
          applyProgressionBonusesToRoster(state.allies, { grantDeltaHeal: true });
        } else if (ch.rewardType === 'unlock_ouki') {
          v2Progress.oukiUnlocked = true;
          applyProgressionBonusesToRoster(state.allies, { grantDeltaHeal: true });
          ensureOukiInParty(true);
          unlockSticker('secret_code', true);
          RetroSFX.secret();
        }

        if (mapState.openedChests.length >= 3) {
          unlockSticker('treasure_hunter', true);
        }
        saveV2Meta();
        saveProgress(false, 'map');
        showBanner(`🎁 開啟【${ch.name}】！${ch.desc}`, 2800);
        syncMapUi(true);

        if (typeof FCDialogue !== 'undefined') {
          FCDialogue.enqueue([
            { speaker: ch.speaker || 'shin', text: `${ch.line}（獲得：${ch.desc}）` }
          ]);
        }
        return;
      }
    }
  }

  function buildRandomEnemySquad(zone) {
    const pool = MAP_CONFIG.randomEncounters;
    const preferred = zone === 'tallgrass'
      ? [pool[0], pool[2], pool[1]]
      : [pool[1], pool[0], pool[2]];
    const baseTpl = preferred[Math.floor(Math.random() * preferred.length)];
    const activeCh = CampaignEngine.getActiveChapter();
    const chOrder = activeCh ? activeCh.order : 1;
    const isNodeCh = CampaignEngine.isNodeChapter();
    const faction = isNodeCh ? CampaignEngine.getEnemyFactionLabel(activeCh.id, 'zh') : '魏軍';
    const ambushZone = zone === 'tallgrass' ? getAmbushZoneAt(mapState.x, mapState.y) : null;
    const hpMul = isNodeCh ? (1 + (chOrder - 1) * 0.14) : 1;
    const strAdd = isNodeCh ? (chOrder - 1) * 3 : 0;
    const factionCore = faction.split('・')[0];
    const factionPrefix = factionCore === '天下聯軍' ? '聯軍' : factionCore === '合縱聯軍' ? '合縱' : factionCore.replace(/軍$/, '');
    const tpl = {
      ...baseTpl,
      title: isNodeCh ? baseTpl.title.replace(/^魏軍/, factionCore).replace(/^魏/, factionPrefix) : baseTpl.title,
      terrain: ambushZone ? ambushZone.label : (isNodeCh ? CampaignEngine.getMapTheme(activeCh.id).zoneRoad : baseTpl.terrain)
    };
    const enemies = tpl.unitIds.map((uid) => {
      const base = GAME_CONFIG.enemies.find((e) => e.id === uid) || GAME_CONFIG.enemies[1];
      const scaledMaxHp = Math.max(220, Math.round((base.maxHp * tpl.hpScale * hpMul) / 10) * 10);
      return {
        ...base,
        name: isNodeCh ? base.name.replace(/^魏/, factionPrefix) : base.name,
        side: 'enemy',
        maxHp: scaledMaxHp,
        hp: scaledMaxHp,
        str: (base.str || 50) + strAdd,
        morale: clamp(base.morale, GAME_CONFIG.combat.moraleMin, GAME_CONFIG.combat.moraleMax)
      };
    });
    return { tpl, enemies, ambushZone };
  }

  function triggerRandomEncounter(zone, manual = false) {
    if (mapRuntime.encounterLocked || state.gamePhase !== 'map') return;
    mapRuntime.encounterLocked = true;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapState.stepsInDanger = 0;
    mapState.encounterCount += 1;

    const { tpl, enemies, ambushZone } = buildRandomEnemySquad(zone);
    const isLure = v2Prefs.encounterMode === 'lure';
    RetroSFX.alarm();
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.add('active');
    showBanner(isLure ? `🥁 鳴鼓引敵！遭遇 ${tpl.title}（軍功 +30%）` : `遭遇 ${tpl.title}！`, 820);

    clearTimeout(mapRuntime.encounterTimer);
    mapRuntime.encounterTimer = setTimeout(() => {
      mapRuntime.encounterTimer = null;
      if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
      mapRuntime.encounterLocked = false;
      if (state.gamePhase !== 'map') return;
      const placeLabel = ambushZone ? `【${ambushZone.label}】` : (zone === 'tallgrass' ? '伏兵草叢深處' : '行軍大道');
      startEncounterBattle({
        context: 'random',
        title: tpl.title,
        terrain: tpl.terrain,
        enemies,
        lureBonus: isLure,
        introLog: manual
          ? `飛信隊主動截擊【${tpl.title}】！擊退伏兵即可重返地圖。`
          : `${isLure ? '🥁 鳴鼓誘敵成功！' : ''}在${placeLabel}遭遇【${tpl.title}】伏擊！${isLure ? '（勝出享軍功 +30%・繳獲軍糧 +1）' : ''}`
      });
    }, 240);
  }

  function applyBossConfirmVisual(visual, fightLabel, isDual = false, dualWave1Name = '', dualWave2Name = '') {
    const sig = visual || BOSS_VISUAL_SIGNATURES.bakukoshin;
    const preset = getBossVoxelPreset(sig);
    const curLang = MuseCopy.getLang();
    const bdT = (typeof V34_I18N !== 'undefined' && V34_I18N.bossDialog && V34_I18N.bossDialog[curLang]) || null;
    const v34T = typeof getV34Text === 'function' ? getV34Text(curLang) : null;
    const locBossVis = typeof getLocBossVisual === 'function' ? getLocBossVisual(sig, curLang) : null;
    const locUnitClass = locBossVis ? locBossVis.unitClass : (curLang === 'zh' ? sig.unitClass : (typeof localizeGameLine === 'function' ? localizeGameLine(sig.unitClass, curLang) : sig.unitClass));
    const locCornerTag = locBossVis ? locBossVis.cornerTag : (curLang === 'zh' ? sig.cornerTag : (typeof replaceV34Entities === 'function' ? replaceV34Entities(sig.cornerTag, curLang) : sig.cornerTag));
    const locCornerClean = (curLang === 'en' || curLang === 'ko') && /[\u4e00-\u9fff]/.test(locCornerTag)
      ? (curLang === 'ko' ? '보스' : 'BOSS')
      : locCornerTag;
    const locClassClean = (curLang === 'en' || curLang === 'ko') && /[\u4e00-\u9fff]/.test(locUnitClass)
      ? (curLang === 'ko' ? '적 수장' : 'Boss Unit')
      : locUnitClass;
    const locW1 = curLang === 'zh' ? dualWave1Name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(dualWave1Name, curLang) : dualWave1Name);
    const locW2 = curLang === 'zh' ? dualWave2Name : (typeof replaceV34Entities === 'function' ? replaceV34Entities(dualWave2Name, curLang) : dualWave2Name);
    if (DOM.bossConfirmDialog) {
      DOM.bossConfirmDialog.style.setProperty('--boss-frame', sig.frameColor);
      const cancelBtn = DOM.bossConfirmDialog.querySelector('button[value="cancel"]');
      if (cancelBtn && v34T) cancelBtn.textContent = v34T.bossCancel;
    }
    if (DOM.bossConfirmPortrait) {
      DOM.bossConfirmPortrait.style.borderColor = sig.frameColor;
      DOM.bossConfirmPortrait.style.background = sig.slotBg || preset.palette.slotBg;
      DOM.bossConfirmPortrait.style.boxShadow = `0 0 12px ${sig.frameColor}55`;
    }
    if (DOM.bossConfirmBadges) {
      const dualChip = isDual
        ? `<span class="boss-class-chip" style="--boss-frame:#ffd84d;">${bdT ? bdT.dualPrefix : '⚔ 雙連戰：'}${locW1} → ${locW2}</span>`
        : '';
      DOM.bossConfirmBadges.innerHTML = `<span class="boss-class-chip" style="--boss-frame:${sig.frameColor};">${sig.classIcon} ${locClassClean}</span><span class="boss-class-chip" style="--boss-frame:${sig.frameColor};">${curLang === 'en' ? `[${locCornerClean}]` : `【${locCornerClean}】`}</span>${dualChip}`;
    }
    if (DOM.btnBossFight) {
      DOM.btnBossFight.textContent = fightLabel || (curLang === 'en' ? 'Engage!' : curLang === 'ja' ? 'ただちに迎撃！' : curLang === 'ko' ? '즉시 출격!' : '立即迎戰！');
    }
    destroyBossDialogSprite();
    if (DOM.bossConfirmPortrait) {
      mapRuntime.bossDialogSprite = new ShinVoxelSprite(DOM.bossConfirmPortrait, {
        characterId: preset.id,
        preset,
        size: 72,
        autoSize: false,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 2.4,
        maxBackingPx: 180
      });
      const corner = document.createElement('span');
      corner.className = 'boss-portrait-corner';
      corner.id = 'boss-confirm-corner';
      corner.textContent = `${sig.classIcon}${locCornerClean}`;
      corner.style.borderColor = sig.frameColor;
      corner.style.color = sig.frameColor;
      DOM.bossConfirmPortrait.appendChild(corner);
    }
    const presetStrip = document.getElementById('boss-confirm-presets');
    if (presetStrip && typeof GAME_CONFIG !== 'undefined' && Array.isArray(GAME_CONFIG.buildPresets)) {
      const activeChNow = CampaignEngine.getActiveChapter();
      const hidePresets = Boolean(activeChNow && activeChNow.id === 'ch0');
      presetStrip.classList.toggle('hidden', hidePresets);
      if (!hidePresets) {
        const curLang = MuseCopy.getLang();
        const renderStrip = (toastTxt = '') => {
          const curId = (typeof getActiveBuildPresetId === 'function') ? getActiveBuildPresetId() : '';
          const lbl = curLang === 'en' ? '⚡ Quick Preset:' : curLang === 'ja' ? '⚡ 戦前流派:' : curLang === 'ko' ? '⚡ 전투전 유파:' : '⚡ 戰前快換：';
          presetStrip.innerHTML = `
            <span class="boss-preset-lbl">${lbl}</span>
            <div class="boss-preset-btns">
              ${GAME_CONFIG.buildPresets.map((p) => {
                const locP = (typeof getLocBuildPreset === 'function') ? getLocBuildPreset(p, curLang) : p;
                return `<button type="button" class="seg-btn boss-preset-btn ${curId === p.id ? 'is-active' : ''}" data-boss-preset="${p.id}" title="${locP.desc}">${locP.shortLabel}</button>`;
              }).join('')}
            </div>
            ${toastTxt ? `<div class="boss-preset-toast">${toastTxt}</div>` : ''}
          `;
          presetStrip.querySelectorAll('button[data-boss-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (typeof applyQuickBuildPreset !== 'function') return;
              const res = applyQuickBuildPreset(btn.dataset.bossPreset);
              if (res && res.ok) {
                RetroSFX.formation();
                renderStrip(res.msg);
              }
            });
          });
        };
        renderStrip('');
      }
    }
  }

  function getDistanceToTargetGate(explicitNode = null) {
    const stridePx = 40;
    if (CampaignEngine.isNodeChapter()) {
      const activeCh = CampaignEngine.getActiveChapter();
      const nd = explicitNode || CampaignEngine.getNextNode(activeCh.id) || CampaignEngine.getFinalNode(activeCh.id);
      if (!nd) return { dist: 0, steps: 0, isRemote: false, targetLabel: activeCh.shortTitle };
      const dist = Math.hypot(mapState.x - nd.x, mapState.y - nd.y);
      return {
        dist,
        steps: Math.max(1, Math.round(dist / stridePx)),
        isRemote: dist > 130,
        targetLabel: nd.label
      };
    }
    const bg = MAP_CONFIG.bossGate;
    const dist = Math.hypot(mapState.x - bg.bossX, mapState.y - bg.bossY);
    return {
      dist,
      steps: Math.max(1, Math.round(dist / stridePx)),
      isRemote: dist > 130,
      targetLabel: '東北隘口'
    };
  }

  function openBossConfirm(options = {}) {
    if (!DOM.bossConfirmDialog || DOM.bossConfirmDialog.open) return;
    bossDialogMode = 'boss';
    pendingChapterNode = null;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.isMoving = false;

    const curLang = MuseCopy.getLang();
    const bdT = (typeof V34_I18N !== 'undefined' && V34_I18N.bossDialog && V34_I18N.bossDialog[curLang]) || null;
    const aliveCount = getLiving(state.allies).length;
    const leader = getMapLeaderUnit();
    const locLeaderName = getLocCodex(leader.id, curLang).name || leader.name;
    const chestCount = syncCh1ChestsToMapState().length;
    const totalChests = (MAP_CONFIG.chests || []).length;
    const gateInfo = getDistanceToTargetGate();
    const isRemote = Boolean(options.remote ?? gateInfo.isRemote);
    const isDiffRematch = Boolean(options.isDiffRematch);
    const uiT = getUiText(curLang);
    const diffLabel = (uiT.diffNames && uiT.diffNames[v2Prefs.difficulty]) || getDifficultyCfg().label;

    if (bdT) {
      DOM.bossConfirmTitle.textContent = isDiffRematch
        ? bdT.ch1TitleRematch.replace('{diff}', diffLabel)
        : isRemote ? bdT.ch1TitleRemote : bdT.ch1TitleMain;
      DOM.bossConfirmQuote.textContent = bdT.ch1Quote;
      DOM.bossConfirmDesc.textContent = (isDiffRematch
        ? bdT.ch1DescRematch
        : isRemote ? bdT.ch1DescRemote : bdT.ch1DescMain)
        .replace(/\{diff\}/g, diffLabel)
        .replace(/\{steps\}/g, String(gateInfo.steps))
        .replace(/\{c\}/g, String(chestCount))
        .replace(/\{t\}/g, String(totalChests))
        .replace(/\{leader\}/g, locLeaderName)
        .replace(/\{a\}/g, String(aliveCount))
        .replace(/\{ta\}/g, String(state.allies.length));
      applyBossConfirmVisual(
        BOSS_VISUAL_SIGNATURES.bakukoshin,
        isDiffRematch ? bdT.ch1BtnRematch.replace('{diff}', diffLabel) : (isRemote ? bdT.ch1BtnRemote : bdT.ch1BtnMain),
        false
      );
    } else {
      DOM.bossConfirmTitle.textContent = isDiffRematch
        ? `高難度制霸戰（${diffLabel}）・縛虎申`
        : isRemote
          ? '快速決戰・終點隘口守將縛虎申'
          : '終點隘口守將・縛虎申';
      DOM.bossConfirmQuote.textContent = DUEL_CONFIG.lines.open.enemy.bakukoshin;
      DOM.bossConfirmDesc.textContent = isDiffRematch
        ? `⚔ 【${diffLabel}】高難度制霸挑戰：擊敗縛虎申將寫入本章【${diffLabel}】獨立制霸紀錄（已開寶箱與首通獎勵不重複發放）。🛡 守將首回合持有鐵壁護盾！`
        : isRemote
          ? `⚠ 快速決戰提醒：目前距東北隘口約 ${gateInfo.steps} 步，立即開戰將跳過沿途探索與未開金箱（已開 ${chestCount}/${totalChests}）！亦可按「暫緩」自行行軍尋寶後迎戰。🛡 守將首回合持有鐵壁護盾！`
          : `隘口條件：擊敗縛虎申打通蛇甘平原並開啟後方「王騎令旗金箱」（建議 Lv.1・已開金箱 ${chestCount}/${totalChests}｜領隊「${leader.name}」${aliveCount}/${state.allies.length} 人）。🛡 守將首回合持有鐵壁護盾，善用火計／一騎討破盾！`;
      applyBossConfirmVisual(
        BOSS_VISUAL_SIGNATURES.bakukoshin,
        isDiffRematch ? `迎戰【${diffLabel}】縛虎申！` : (isRemote ? '快速開戰（跳過探索）' : '迎戰縛虎申！'),
        false
      );
    }
    DOM.bossConfirmDialog.returnValue = '';
    DOM.bossConfirmDialog.showModal();
  }

  function openEliteConfirm() {
    if (!DOM.bossConfirmDialog || DOM.bossConfirmDialog.open) return;
    bossDialogMode = 'elite';
    pendingChapterNode = null;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.isMoving = false;

    const curLang = MuseCopy.getLang();
    const bdT = (typeof V34_I18N !== 'undefined' && V34_I18N.bossDialog && V34_I18N.bossDialog[curLang]) || null;
    DOM.bossConfirmTitle.textContent = bdT ? bdT.eliteTitle : '二番戰・魏軍精銳本陣突襲';
    DOM.bossConfirmQuote.textContent = bdT ? bdT.eliteQuote : '「縛虎申敗了？哼，讓魏軍精銳旗本領教飛信隊的斤兩！」';
    DOM.bossConfirmDesc.textContent = bdT
      ? bdT.eliteDesc
      : '高難度追加戰役（建議 Lv.2+）：縛虎申精銳再臨（兵力 +25%、武力 +6、雙階段護盾）！獲勝可獲得大量軍功並解鎖「🐉 天下大將軍」勳章！是否出戰？';

    applyBossConfirmVisual(BOSS_VISUAL_SIGNATURES.bakukoshin_elite, bdT ? bdT.eliteBtn : '迎戰精銳旗本！', false);
    DOM.bossConfirmDialog.returnValue = '';
    DOM.bossConfirmDialog.showModal();
  }

  function stepBackFromNode(node) {
    if (!node) return;
    const sp = CampaignEngine.getMapSpawn();
    const dx = sp.x - node.x;
    const dy = sp.y - node.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    mapState.x = clamp(node.x + (dx / dist) * 52, 32, MAP_CONFIG.width - 32);
    mapState.y = clamp(node.y + (dy / dist) * 52, 32, MAP_CONFIG.height - 32);
    mapState.facing = dx >= 0 ? 1 : -1;
    mapState.zone = getZoneAt(mapState.x, mapState.y);
    mapState.trail.unshift({ x: mapState.x, y: mapState.y, facing: mapState.facing });
    if (mapState.trail.length > MAP_CONFIG.maxTrailPoints) mapState.trail.length = MAP_CONFIG.maxTrailPoints;
  }

  function openChapterNodeConfirm(node, options = {}) {
    if (!node || !DOM.bossConfirmDialog || DOM.bossConfirmDialog.open) return;
    const curLang = MuseCopy.getLang();
    const bdT = (typeof V34_I18N !== 'undefined' && V34_I18N.bossDialog && V34_I18N.bossDialog[curLang]) || null;
    const activeCh = CampaignEngine.getActiveChapter();
    const locCh = getLocChapter(activeCh.id, curLang);
    const locNodeLabel = locCh.nodeLabel(node.id, node.label);
    const rank = getCurrentRank();
    const totalNodes = (activeCh.nodes || []).length;
    const nodeIdx = Math.max(1, (activeCh.nodes || []).findIndex((n) => n.id === node.id) + 1);
    const gateInfo = getDistanceToTargetGate(node);
    const isRemote = Boolean(options.remote ?? gateInfo.isRemote);
    const isDiffRematch = Boolean(options.isDiffRematch);
    const uiT = getUiText(curLang);
    const diffLabel = (uiT.diffNames && uiT.diffNames[v2Prefs.difficulty]) || getDifficultyCfg().label;
    bossDialogMode = 'chapter_node';
    pendingChapterNode = node;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.isMoving = false;

    const isDual = node.type === 'dual_battle' && Array.isArray(node.waves) && node.waves.length > 1;
    const isTacticalEvent = Boolean(node.puzzleMode === 'tactical_event' && node.eventConfig);
    const evCopyLoc = (isTacticalEvent && typeof TacticalEventSystem !== 'undefined')
      ? TacticalEventSystem.getLocEvent(node.eventConfig.id, curLang)
      : null;
    const flagshipSig = isDual
      ? (resolveBossVisual(node, 1) || resolveBossVisual(node, 0))
      : resolveBossVisual(node, 0);
    const rawLeadName = isDual ? node.waves[1].bossName : (node.bossName || node.label);
    const locLeadName = curLang === 'zh'
      ? rawLeadName
      : (typeof replaceV34Entities === 'function' ? replaceV34Entities(rawLeadName, curLang) : rawLeadName);

    if (bdT) {
      const locBase = `${locCh.shortTitle} · ${locNodeLabel}`;
      DOM.bossConfirmTitle.textContent = isDiffRematch
        ? bdT.nodeTitleRematch.replace('{diff}', diffLabel).replace('{base}', locBase)
        : (isRemote ? bdT.nodeTitleRemote.replace('{base}', locBase) : locBase);
      DOM.bossConfirmQuote.textContent = isTacticalEvent && evCopyLoc
        ? evCopyLoc.pill
        : bdT.nodeQuoteFallback;
      DOM.bossConfirmDesc.textContent = isTacticalEvent && evCopyLoc
        ? `${evCopyLoc.ruleLog} (${nodeIdx}/${totalNodes} · Lv.${rank.lv})`
        : (isDiffRematch
            ? bdT.nodeDescRematch
            : isRemote ? bdT.nodeDescRemote : bdT.nodeDescMain)
            .replace(/\{diff\}/g, diffLabel)
            .replace(/\{ch\}/g, locCh.shortTitle)
            .replace(/\{node\}/g, locNodeLabel)
            .replace(/\{steps\}/g, String(gateInfo.steps))
            .replace(/\{idx\}/g, String(nodeIdx))
            .replace(/\{tot\}/g, String(totalNodes))
            .replace(/\{rec\}/g, String(activeCh.order))
            .replace(/\{lv\}/g, String(rank.lv));
      const fightLabel = isDiffRematch
        ? (isDual ? bdT.nodeBtnRematchDual.replace('{diff}', diffLabel) : bdT.nodeBtnRematch.replace('{diff}', diffLabel).replace('{lead}', locLeadName))
        : isRemote
          ? (isDual ? bdT.nodeBtnRemoteDual : bdT.nodeBtnRemote)
          : (isDual ? bdT.nodeBtnMainDual.replace('{lead}', locLeadName) : bdT.nodeBtnMain.replace('{lead}', locLeadName));
      applyBossConfirmVisual(
        flagshipSig,
        fightLabel,
        isDual,
        isDual ? node.waves[0].bossName : '',
        isDual ? node.waves[1].bossName : ''
      );
    } else {
      const baseTitle = node.bossTitle || `${activeCh.shortTitle}・${node.label}`;
      DOM.bossConfirmTitle.textContent = isDiffRematch
        ? `高難度制霸戰（${diffLabel}）・${baseTitle}`
        : (isRemote ? `快速攻關・${baseTitle}` : baseTitle);
      DOM.bossConfirmQuote.textContent = node.bossQuote || '「阻擋飛信隊者，格殺勿論！」';
      const baseDesc = node.bossDesc || `即將攻打【${activeCh.shortTitle}・${node.label}】，是否立即開戰？`;
      const recLvNode = Math.max(1, Number(activeCh.order) || 1);
      const shieldSuffix = isTacticalEvent ? '' : ' 🛡 守將首回合持有鐵壁護盾！';
      DOM.bossConfirmDesc.textContent = isDiffRematch
        ? `⚔ 【${diffLabel}】高難度制霸挑戰：擊破本章尾王將寫入獨立【${diffLabel}】制霸紀錄（首通暗寶已領取，不重複發放｜建議 Lv.${recLvNode}・目前 Lv.${rank.lv}）。${shieldSuffix}`
        : isRemote
          ? `⚠ 快速攻關提醒：目前距【${node.label}】約 ${gateInfo.steps} 步，立即開戰將跳過沿途行軍與隨機遭遇（過關暗寶仍會自動獲得）！（節點 ${nodeIdx}/${totalNodes}・建議 Lv.${recLvNode}・目前 Lv.${rank.lv}）${isTacticalEvent ? `｜${baseDesc}` : shieldSuffix}`
          : `節點 ${nodeIdx}/${totalNodes}（建議 Lv.${recLvNode}・目前 Lv.${rank.lv}）｜${baseDesc}${shieldSuffix}`;
      const fightLabel = isDiffRematch
        ? (isDual ? `挑戰【${diffLabel}】雙連戰！` : `挑戰【${diffLabel}】${rawLeadName}！`)
        : isRemote
          ? (isDual ? '快速開戰（雙連戰）' : isTacticalEvent ? '快速開戰（事件關）' : '快速開戰（跳過行軍）')
          : (isDual ? `迎戰雙連戰・${rawLeadName}！` : isTacticalEvent ? `展開事件戰・${node.label}！` : `迎戰${rawLeadName}！`);
      applyBossConfirmVisual(
        flagshipSig,
        fightLabel,
        isDual,
        isDual ? node.waves[0].bossName : '',
        isDual ? node.waves[1].bossName : ''
      );
    }
    DOM.bossConfirmDialog.returnValue = '';
    DOM.bossConfirmDialog.showModal();
  }

  let eventReplayCooldownUntilMs = 0;

  function setEventReplayCooldown(ms = 3500) {
    eventReplayCooldownUntilMs = Date.now() + Math.max(0, Number(ms) || 0);
  }

  function openEventReplayConfirm(chapter, node) {
    if (!chapter || !node || !node.eventConfig || !DOM.bossConfirmDialog || DOM.bossConfirmDialog.open) return;
    const curLang = MuseCopy.getLang();
    const locCh = getLocChapter(chapter.id, curLang);
    const locNodeLabel = locCh.nodeLabel(node.id, node.label);
    const evCopyLoc = (typeof TacticalEventSystem !== 'undefined')
      ? TacticalEventSystem.getLocEvent(node.eventConfig.id, curLang)
      : null;
    const flagshipSig = resolveBossVisual(node, 0);
    bossDialogMode = 'event_replay';
    pendingChapterNode = node;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.isMoving = false;

    DOM.bossConfirmTitle.textContent = curLang === 'en'
      ? `🔁 Event Replay · ${locCh.shortTitle} · ${locNodeLabel}`
      : curLang === 'ja'
        ? `🔁 戦役イベント再演・${locCh.shortTitle}・${locNodeLabel}`
        : curLang === 'ko'
          ? `🔁 전역 이벤트 재연 · ${locCh.shortTitle} · ${locNodeLabel}`
          : `🔁 戰役事件重演・${chapter.shortTitle}・${node.label}`;
    DOM.bossConfirmQuote.textContent = evCopyLoc ? evCopyLoc.pill : (node.bossQuote || '');
    DOM.bossConfirmDesc.textContent = curLang === 'en'
      ? `${evCopyLoc ? evCopyLoc.ruleLog : ''} — Simulated Event Replay: 0 EXP, 0 farm, and your main party HP, items, warmup buff, and save remain 100% untouched!`
      : curLang === 'ja'
        ? `${evCopyLoc ? evCopyLoc.ruleLog : ''}｜演武模擬：経験値・報酬なし。本編の兵力・携行品・余威バフ・セーブは全て完全保護されます！`
        : curLang === 'ko'
          ? `${evCopyLoc ? evCopyLoc.ruleLog : ''} — 연무 시뮬레이션: 경험치/보상 미지급이며 메인 부대 병력·배낭·버프·세이브는 100% 보존됩니다!`
          : `${evCopyLoc ? evCopyLoc.ruleLog : ''}｜演武模擬模式：0刷等、0獎勵灌水，主線隊伍兵力、行囊、餘威加持與存檔進度將完整無損還原！`;
    const fightLbl = curLang === 'en'
      ? '🔁 Start Event Replay!'
      : curLang === 'ja'
        ? '🔁 イベント再演を開始！'
        : curLang === 'ko'
          ? '🔁 이벤트 재연 시작!'
          : '🔁 開始事件重演！';
    applyBossConfirmVisual(flagshipSig, fightLbl, false);
    DOM.bossConfirmDialog.returnValue = '';
    DOM.bossConfirmDialog.showModal();
  }

  function launchChapterNodeBattle(node, waveIdx = 0) {
    if (!node || mapRuntime.encounterLocked) return;
    const activeCh = CampaignEngine.getActiveChapter();
    mapRuntime.encounterLocked = true;
    RetroSFX.alarm();
    if (node.type === 'dual_battle') RetroSFX.siege();
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.add('active');
    setTimeout(() => {
      if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
      mapRuntime.encounterLocked = false;
      const wave = Array.isArray(node.waves) ? (node.waves[waveIdx] || node.waves[0]) : null;
      const title = wave ? wave.title : `Ch.${activeCh.order} ${node.label}`;
      const enemies = CampaignEngine.buildChapterEnemies(node, waveIdx);
      const isTacticalEvent = Boolean(node.puzzleMode === 'tactical_event' && node.eventConfig);
      startEncounterBattle({
        context: 'chapter_node',
        activeNodeId: node.id,
        dualWaveIndex: waveIdx,
        title,
        terrain: node.terrain || activeCh.terrain || '城關',
        enemies,
        tacticalEvent: isTacticalEvent ? node.eventConfig : null,
        introLog: node.type === 'dual_battle'
          ? `終局雙連戰【${title}】開打！連續擊破兩波強敵即大獲全勝！`
          : isTacticalEvent
            ? `🔥 戰役事件關【${activeCh.shortTitle}・${node.label}】開打！善用本能火種與專屬破關條件一舉制敵！`
            : `飛信隊強攻【${activeCh.shortTitle}・${node.label}】！擊破敵守將即可推進戰線！`
      });
    }, 220);
  }

  function launchBossGateBattle(isElite = false) {
    if (mapRuntime.encounterLocked) return;
    mapRuntime.encounterLocked = true;
    RetroSFX.playDuelStrike('heavy', 'player');
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.add('active');
    setTimeout(() => {
      if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
      mapRuntime.encounterLocked = false;
      const enemies = cloneRoster(GAME_CONFIG.enemies, 'enemy');
      if (enemies[0]) {
        enemies[0].bossKey = isElite ? 'bakukoshin_elite' : 'bakukoshin';
      }
      if (isElite) {
        enemies.forEach((e) => {
          e.maxHp = Math.round((e.maxHp * 1.25) / 10) * 10;
          e.hp = e.maxHp;
          e.str += 6;
          e.morale = Math.min(98, e.morale + 10);
        });
      }
      startEncounterBattle({
        context: isElite ? 'elite' : 'boss',
        title: isElite ? '精銳決戰・魏軍旗本' : '隘口決戰・縛虎申',
        terrain: '隘口',
        enemies,
        introLog: isElite
          ? '二番戰開打！飛信隊直衝魏軍增援精銳本陣，決戰一觸即發！'
          : '飛信隊強攻蛇甘平原東北隘口！迎戰魏軍猛將【縛虎申】與主力護衛！'
      });
    }, 220);
  }

  let pendingTraveler = null;
  let travelerDialogSprite = null;
  let travelerCooldownUntilMs = 0;

  function getActiveTraveler() {
    if (!CampaignEngine.isNodeChapter()) return null;
    const activeCh = CampaignEngine.getActiveChapter();
    const cfg = activeCh && V2_CONFIG.chapterTravelers ? V2_CONFIG.chapterTravelers[activeCh.id] : null;
    if (!cfg) return null;
    return { ...cfg, chId: activeCh.id, title: cfg.role };
  }

  function destroyTravelerDialogSprite() {
    if (travelerDialogSprite) {
      travelerDialogSprite.destroy();
      travelerDialogSprite = null;
    }
    if (DOM.travelerPortrait) DOM.travelerPortrait.innerHTML = '';
  }

  function openTravelerConfirm(travOverride = null) {
    const trav = travOverride || getActiveTraveler();
    if (!trav || !DOM.travelerDialog || DOM.travelerDialog.open) return false;
    const v23T = getV23Text();
    pendingTraveler = trav;
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    destroyTravelerDialogSprite();
    if (!v2Progress.drill) v2Progress.drill = normalizeDrill(null);
    if (!Array.isArray(v2Progress.drill.travelersStudied)) v2Progress.drill.travelersStudied = [];
    const alreadyMet = v2Progress.drill.travelersMet.includes(trav.chId);
    const alreadyStudied = v2Progress.drill.travelersStudied.includes(trav.chId);
    const metCount = v2Progress.drill.travelersMet.length;

    DOM.travelerDialog.style.setProperty('--boss-frame', trav.color || '#ffd84d');
    if (DOM.travelerTitle) DOM.travelerTitle.textContent = `${trav.icon} ${trav.name}・${trav.role}`;
    if (DOM.travelerBadges) {
      DOM.travelerBadges.innerHTML = `
        <span class="boss-dialog-badge is-primary">${v23T.travelerBadge || '★ 奇遇旅將'}</span>
        <span class="boss-dialog-badge">${alreadyMet ? '✓ 已結識' : '✨ 初次相逢'}（${metCount}/7）</span>
        ${alreadyStudied ? `<span class="boss-dialog-badge">${v23T.travelerStudiedBadge || '✓ 本章已請益'}</span>` : ''}
      `;
    }
    if (DOM.travelerQuote) DOM.travelerQuote.textContent = trav.quote;
    if (DOM.travelerDesc) DOM.travelerDesc.textContent = trav.desc;
    if (DOM.btnTravelerSpar && v23T.travelerSpar) DOM.btnTravelerSpar.textContent = v23T.travelerSpar;
    if (DOM.btnTravelerStudy) {
      DOM.btnTravelerStudy.disabled = alreadyStudied;
      DOM.btnTravelerStudy.textContent = alreadyStudied
        ? (v23T.travelerStudied || '✓ 本章已請益（切磋勝出仍享熱身）')
        : (v23T.travelerStudy || '📜 請益兵法（回血＋熱身）');
    }
    if (DOM.btnTravelerLeave && v23T.travelerLeave) DOM.btnTravelerLeave.textContent = v23T.travelerLeave;

    if (DOM.travelerPortrait) {
      const preset = allyRosterPresets[trav.preset] || allyRosterPresets.shin;
      travelerDialogSprite = new ShinVoxelSprite(DOM.travelerPortrait, {
        characterId: preset.id,
        preset,
        size: 62,
        autoSize: false,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 2.0,
        maxBackingPx: 180
      });
    }
    DOM.travelerDialog.returnValue = '';
    DOM.travelerDialog.showModal();
    return true;
  }

  function launchTravelerSpar(travOverride = null) {
    const trav = travOverride || getActiveTraveler();
    if (!trav || mapRuntime.encounterLocked) return;
    mapRuntime.encounterLocked = true;
    travelerCooldownUntilMs = Date.now() + 4500;
    RetroSFX.playDuelStrike('heavy', 'player');
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.add('active');
    setTimeout(() => {
      if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
      mapRuntime.encounterLocked = false;
      const bossHp = Math.round((760 * (trav.hpScale || 1)) / 10) * 10;
      const guardHp = Math.round((420 * (trav.hpScale || 1)) / 10) * 10;
      const archHp = Math.round((340 * (trav.hpScale || 1)) / 10) * 10;
      const bossStr = Math.round(86 * (trav.strScale || 1));
      const guardStr = Math.round(62 * (trav.strScale || 1));
      const archStr = Math.round(60 * (trav.strScale || 1));
      const enemies = [
        {
          id: `spar_${trav.id}`,
          name: trav.name,
          title: trav.role,
          side: 'enemy',
          icon: 'boss',
          lieutenantPreset: trav.preset,
          isBossUnit: true,
          maxHp: bossHp,
          hp: bossHp,
          str: bossStr,
          int: 80,
          morale: 84,
          linePos: 'front'
        },
        {
          id: `spar_${trav.id}_inf`,
          name: `${trav.name}親衛甲`,
          title: '切磋親衛',
          side: 'enemy',
          icon: 'infantry',
          lieutenantPreset: 'wei_inf_a',
          maxHp: guardHp,
          hp: guardHp,
          str: guardStr,
          int: 52,
          morale: 76,
          linePos: 'front'
        },
        {
          id: `spar_${trav.id}_arc`,
          name: `${trav.name}策應弓`,
          title: '切磋游騎',
          side: 'enemy',
          icon: 'archer',
          lieutenantPreset: 'wei_arc_a',
          maxHp: archHp,
          hp: archHp,
          str: archStr,
          int: 58,
          morale: 74,
          linePos: 'back'
        }
      ];
      startEncounterBattle({
        context: 'traveler_spar',
        title: trav.sparTitle || `奇遇切磋・${trav.name}`,
        terrain: trav.sparTerrain || '平原',
        enemies,
        enemyFormationId: trav.enemyForm || null,
        introLog: `${trav.icon}【旅將切磋】與 ${trav.name}（${trav.role}）展開友誼演武！不損主線兵力，勝出即獲軍功與下戰熱身加持！`,
        travelerRef: trav
      });
    }, 220);
  }

  function applyTravelerStudy(trav) {
    if (!trav) return;
    if (!v2Progress.drill) v2Progress.drill = normalizeDrill(null);
    if (!Array.isArray(v2Progress.drill.travelersStudied)) v2Progress.drill.travelersStudied = [];
    if (trav.chId && v2Progress.drill.travelersStudied.includes(trav.chId)) {
      travelerCooldownUntilMs = Date.now() + 3000;
      stepBackFromNode(trav);
      RetroSFX.click();
      showBanner(`📜 本章已向【${trav.name}】請益過兵法！若想再暖身可選擇「切磋實戰」。`, 2400);
      return;
    }
    if (trav.chId && !v2Progress.drill.travelersMet.includes(trav.chId)) {
      v2Progress.drill.travelersMet.push(trav.chId);
    }
    if (trav.chId && !v2Progress.drill.travelersStudied.includes(trav.chId)) {
      v2Progress.drill.travelersStudied.push(trav.chId);
    }
    const healPct = trav.chId === 'ch8' ? 0.35 : 0.25;
    const fullSp = trav.chId === 'ch4' || trav.chId === 'ch7' || trav.chId === 'ch8';
    state.allies.forEach((u) => {
      if (u && u.hp > 0) {
        u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * healPct));
        adjustMorale(u, 6);
      }
    });
    state.maxSp = getMaxSpLimit();
    state.sp = fullSp ? state.maxSp : Math.min(state.maxSp, state.sp + 15);
    state.drillWarmupBuff = {
      active: true,
      moraleBonus: trav.chId === 'ch8' ? 15 : 10,
      bondBonus: trav.chId === 'ch8' ? 35 : (trav.chId === 'ch6' ? 30 : 25),
      spFull: fullSp,
      label: `${trav.name}兵法指點`
    };
    travelerCooldownUntilMs = Date.now() + 4500;
    stepBackFromNode(trav);
    saveV2Meta();
    saveProgress(false);
    RetroSFX.heal();
    syncMapUi(true);
    showBanner(`📜 向【${trav.name}】請益兵法！全軍回復 ${Math.round(healPct * 100)}%，下戰享「士氣+${state.drillWarmupBuff.moraleBonus}・軍氣+${state.drillWarmupBuff.bondBonus}%${fullSp ? '・SP全滿' : ''}」！`, 2800);
  }

  const FIELD_RECOVERY_I18N = {
    zh: {
      btnCampHeal: '⛺ 營地休整',
      btnCampRevive: '✨ 營地復活',
      btnMarchHeal: '🧭 尋路回營',
      btnMarchRevive: '🧭 尋路回營',
      btnMarchStop: '⏹ 停步回營',
      btnCampTip: '於營地免費復活陣亡隊友並補滿兵力、SP 與行囊',
      btnMarchTip: '自動尋路步行返回本章營地（途中有伏兵風險，可切「🍃 避敵」或吃藥；踏進營地自動免費復活補滿）',
      campSafeFull: '⛺ 進入前進營地（安全區，全軍狀態滿載）',
      autoRestRevive: '✨ 返營自動休整！已復活 {rev} 名隊友，全軍滿血、SP 與行囊（×{bag}）補滿！',
      autoRestHeal: '⛺ 返營自動休整！全軍兵力、士氣、SP 與行囊（×{bag}）已補滿！',
      restRevive: '✨ 營地復活整補完成！已喚醒 {rev} 名隊友，全軍滿血、SP 與行囊（×{bag}）補滿！',
      restHeal: '營地休整完成！全軍兵力、士氣、SP 與行軍行囊（共 ×{bag}）恢復！',
      marchCampStart: '🧭 開始行軍返回營地（途中有伏兵風險，可切「🍃 避敵」或點隊友吃藥；入營自動復活補滿）…',
      fieldReviveOk: '✨ 使用【招魂丹】喚醒 {name}（兵力 {hp}/{maxHp}，餘 ×{left}）！',
      fieldReviveEmpty: '✨ 招魂丹已用盡！點「🧭 尋路回營」走回營地即可免費全員復活補滿！',
      fieldHealOk: '🍙 使用【軍糧】為 {name} 回復 +{gain} 兵力（{hp}/{maxHp}，餘 ×{left}）！',
      fieldHealEmpty: '🍙 軍糧已用盡！點「🧭 尋路回營」走回營地即可免費補滿全員與行囊！',
      fieldFullHp: '✓ {name} 目前兵力已滿（{hp}/{maxHp}）！',
      pipDeadTip: '點擊消耗 1 顆招魂丹復活 {name}（餘 ×{pill}），或點「🧭 尋路回營」步行返營免費復活',
      pipHurtTip: '點擊消耗 1 份軍糧為 {name} 補血（餘 ×{rat}），或點「🧭 尋路回營」步行返營免費補滿',
      pipFullTip: '{name} 兵力已滿（{hp}/{maxHp}）',
      hintFallen: '⚠ 有 {n} 名隊友陣亡：點名字吃招魂丹，或點「🧭 尋路回營」步行返營免費復活！',
      hintFallenInCamp: '⚠ 有 {n} 名隊友陣亡：已身處營地，點「✨ 營地復活」立即免費滿血復活！'
    },
    ja: {
      btnCampHeal: '⛺ 陣営休養',
      btnCampRevive: '✨ 陣営復活',
      btnMarchHeal: '🧭 陣営へ帰還',
      btnMarchRevive: '🧭 陣営へ帰還',
      btnMarchStop: '⏹ 帰還停止',
      btnCampTip: '陣営で戦闘不能を無料蘇生し、兵力・SP・携行品を全快',
      btnMarchTip: '陣営まで自動で徒歩帰還します（道中伏兵あり・避敵切替可／到着で自動蘇生＆全快）',
      campSafeFull: '⛺ 前進陣営に入りました（安全区域・全軍万全）',
      autoRestRevive: '✨ 帰営自動休養！{rev}名を蘇生し、兵力・SP・携行品（×{bag}）全快！',
      autoRestHeal: '⛺ 帰営自動休養！全軍の兵力・士気・SP・携行品（×{bag}）全快！',
      restRevive: '✨ 陣営蘇生完了！{rev}名を復活させ、兵力・SP・携行品（×{bag}）全快！',
      restHeal: 'キャンプ休養完了！兵力・士気・SP・携行品（計 ×{bag}）全回復！',
      marchCampStart: '🧭 陣営へ徒歩帰還中（道中伏兵注意・「🍃 避敵」や携行品も活用可／入営で自動蘇生）…',
      fieldReviveOk: '✨【招魂丹】で {name} を蘇生（兵力 {hp}/{maxHp}・残 ×{left}）！',
      fieldReviveEmpty: '✨ 招魂丹が尽きました！「🧭 陣営へ帰還」で徒歩帰営すれば無料全員蘇生！',
      fieldHealOk: '🍙【兵糧】で {name} の兵力 +{gain} 回復（{hp}/{maxHp}・残 ×{left}）！',
      fieldHealEmpty: '🍙 兵糧が尽きました！「🧭 陣営へ帰還」で徒歩帰営すれば無料全快補給！',
      fieldFullHp: '✓ {name} の兵力は満タンです（{hp}/{maxHp}）！',
      pipDeadTip: 'タップで招魂丹を使い {name} を蘇生（残 ×{pill}）、または「🧭 陣営へ帰還」',
      pipHurtTip: 'タップで兵糧を使い {name} を回復（残 ×{rat}）、または「🧭 陣営へ帰還」',
      pipFullTip: '{name} 兵力満タン（{hp}/{maxHp}）',
      hintFallen: '⚠ {n}名が戦闘不能：名前タップで招魂丹、または「🧭 陣営へ帰還」で徒歩帰営！',
      hintFallenInCamp: '⚠ {n}名が戦闘不能：陣営内です。「✨ 陣営復活」で即無料蘇生！'
    },
    en: {
      btnCampHeal: '⛺ Camp Rest',
      btnCampRevive: '✨ Camp Revive',
      btnMarchHeal: '🧭 Walk to Camp',
      btnMarchRevive: '🧭 Walk to Camp',
      btnMarchStop: '⏹ Stop March',
      btnCampTip: 'Free camp rest: revive all fallen allies & restore full HP, SP & supplies',
      btnMarchTip: 'Auto-walk back to Base Camp on foot (ambushes active; switch to Avoid or use items; auto-revives on entry)',
      campSafeFull: '⛺ Entered Base Camp (Safe Zone · Squad at full strength)',
      autoRestRevive: '✨ Auto Camp Rest! Revived {rev} fallen hero(es) & refilled HP, SP & bag (×{bag})!',
      autoRestHeal: '⛺ Auto Camp Rest! Full HP, Morale, SP & supplies (×{bag}) restored!',
      restRevive: '✨ Camp Revive Complete! Revived {rev} fallen hero(es) & refilled HP, SP & bag (×{bag})!',
      restHeal: 'Camp rest complete! HP, Morale, SP & supplies (×{bag}) fully restored!',
      marchCampStart: '🧭 Marching back to Base Camp (watch for ambushes — toggle Avoid or use items; auto-revives on entry)…',
      fieldReviveOk: '✨ Used Revive Pill on {name} (HP {hp}/{maxHp} · left ×{left})!',
      fieldReviveEmpty: '✨ No Revive Pills left! Tap [🧭 Walk to Camp] to march back for a free full revive!',
      fieldHealOk: '🍙 Used Rations on {name} (+{gain} HP · {hp}/{maxHp} · left ×{left})!',
      fieldHealEmpty: '🍙 No Rations left! Tap [🧭 Walk to Camp] to march back for a free full refill!',
      fieldFullHp: '✓ {name} is already at full HP ({hp}/{maxHp})!',
      pipDeadTip: 'Tap to use 1 Revive Pill on {name} (×{pill} left), or tap [🧭 Walk to Camp]',
      pipHurtTip: 'Tap to use 1 Rations on {name} (×{rat} left), or tap [🧭 Walk to Camp]',
      pipFullTip: '{name} is at full HP ({hp}/{maxHp})',
      hintFallen: '⚠ {n} fallen: tap name for Revive Pill, or tap [🧭 Walk to Camp] to march back!',
      hintFallenInCamp: '⚠ {n} fallen: inside Base Camp — tap [✨ Camp Revive] for a free full revive!'
    },
    ko: {
      btnCampHeal: '⛺ 캠프 휴식',
      btnCampRevive: '✨ 캠프 부활',
      btnMarchHeal: '🧭 캠프 귀환',
      btnMarchRevive: '🧭 캠프 귀환',
      btnMarchStop: '⏹ 귀환 중지',
      btnCampTip: '캠프에서 전투불능 아군을 무료 부활하고 병력·SP·행낭 완전 회복',
      btnMarchTip: '본장 캠프까지 도보 자동 행군 (복병 주의·회피 전환 가능 / 진입 시 자동 무료 부활)',
      campSafeFull: '⛺ 전진 캠프 진입 (안전 구역 · 전군 상태 최상)',
      autoRestRevive: '✨ 귀영 자동 휴식! {rev}명 부활 완료 · 병력·SP·행낭(×{bag}) 완전 보급!',
      autoRestHeal: '⛺ 귀영 자동 휴식! 전군 병력·사기·SP·행낭(×{bag}) 완전 회복!',
      restRevive: '✨ 캠프 부활 완료! {rev}명 부활 · 병력·SP·행낭(×{bag}) 완전 보급!',
      restHeal: '캠프 휴식 완료! 병력·사기·SP·행낭(총 ×{bag}) 모두 회복!',
      marchCampStart: '🧭 캠프로 도보 귀환 행군 중 (복병 주의 · 회피/도구 활용 가능 · 진입 시 자동 부활)…',
      fieldReviveOk: '✨ 【초혼단】으로 {name} 부활 (병력 {hp}/{maxHp} · 잔여 ×{left})!',
      fieldReviveEmpty: '✨ 초혼단이 부족합니다! [🧭 캠프 귀환]으로 도보 복귀해 무료 부활하세요!',
      fieldHealOk: '🍙 【군량】으로 {name} 병력 +{gain} 회복 ({hp}/{maxHp} · 잔여 ×{left})!',
      fieldHealEmpty: '🍙 군량이 부족합니다! [🧭 캠프 귀환]으로 도보 복귀해 무료 보급하세요!',
      fieldFullHp: '✓ {name} 병력이 이미 가득합니다 ({hp}/{maxHp})!',
      pipDeadTip: '탭하여 초혼단으로 {name} 부활 (잔여 ×{pill}) 또는 [🧭 캠프 귀환]',
      pipHurtTip: '탭하여 군량으로 {name} 회복 (잔여 ×{rat}) 또는 [🧭 캠프 귀환]',
      pipFullTip: '{name} 병력 만땅 ({hp}/{maxHp})',
      hintFallen: '⚠ {n}명 전투불능: 이름 탭으로 초혼단 사용, 또는 [🧭 캠프 귀환] 도보 복귀!',
      hintFallenInCamp: '⚠ {n}명 전투불능: 캠프 안입니다. [✨ 캠프 부활]로 즉시 무료 부활!'
    }
  };

  function getFieldRecoveryText(langOverride) {
    const l = langOverride || (typeof MuseCopy !== 'undefined' ? MuseCopy.getLang() : (v2Prefs.lang || 'zh'));
    return FIELD_RECOVERY_I18N[l] || FIELD_RECOVERY_I18N.zh;
  }

  function needsCampRest() {
    if (!Array.isArray(state.allies) || state.allies.length === 0) return false;
    const hasHpNeed = state.allies.some((u) => u && u.hp < u.maxHp);
    const hasSpNeed = (state.sp || 0) < (state.maxSp || getMaxSpLimit());
    const hasBagNeed = (GAME_CONFIG.items || []).some((it) => (state.items[it.id] || 0) < getItemInitCount(it));
    return hasHpNeed || hasSpNeed || hasBagNeed;
  }

  function campRest(options = {}) {
    const { force = false, auto = false } = options;
    if (!force && (state.gamePhase !== 'map' || mapState.zone !== 'camp')) {
      return { ok: false, revivedCount: 0, totalBagRest: 0, msg: '' };
    }
    if (mapState.zone !== 'camp') {
      return { ok: false, reason: 'not_in_camp', revivedCount: 0, totalBagRest: 0, msg: '' };
    }
    const revivedCount = state.allies.filter((u) => u && u.hp <= 0).length;
    state.maxSp = getMaxSpLimit();
    state.allies.forEach((u) => {
      if (!u) return;
      const def = getAllStandardAllyDefs().find((d) => d.id === u.id) || (u.id === 'ouki' ? V2_CONFIG.oukiUnit : null);
      u.hp = u.maxHp;
      u.morale = Math.max(u.morale || 0, def ? def.morale : 72);
    });
    state.sp = state.maxSp;
    GAME_CONFIG.items.forEach((it) => {
      state.items[it.id] = Math.max(state.items[it.id] || 0, getItemInitCount(it));
    });
    const totalBagRest = GAME_CONFIG.items.reduce((acc, it) => acc + (state.items[it.id] || 0), 0);
    const frT = getFieldRecoveryText();
    const tpl = auto
      ? (revivedCount > 0 ? frT.autoRestRevive : frT.autoRestHeal)
      : (revivedCount > 0 ? frT.restRevive : frT.restHeal);
    const msg = tpl.replace('{rev}', String(revivedCount)).replace('{bag}', String(totalBagRest));
    RetroSFX.heal();
    if (state.gamePhase === 'map') {
      showBanner(msg, revivedCount > 0 ? 2800 : 2200);
      syncMapUi(true);
    }
    saveProgress(false);
    return { ok: true, revivedCount, totalBagRest, msg };
  }

  // v61：科學行軍修正 — 野外絕不免費瞬移回營！已在營地才免費整補，在野外改為真實步行尋路返回營地
  function marchBackToCamp() {
    if (state.gamePhase === 'battle' || mapRuntime.encounterLocked) {
      return { ok: false, mode: 'blocked', msg: '' };
    }
    if (typeof ensurePartyInitialized === 'function') ensurePartyInitialized();
    if (mapState.zone === 'camp') {
      return campRest({ force: true, auto: false });
    }
    if (state.gamePhase !== 'map' && typeof enterMapPhase === 'function') {
      enterMapPhase({ grantSafe: false, saveNow: false });
    }
    const navRes = autoNavigateToObjective('camp');
    return {
      ok: Boolean(navRes),
      mode: navRes && navRes.active ? 'marching' : 'paused',
      active: Boolean(navRes && navRes.active),
      msg: navRes && navRes.active ? getFieldRecoveryText().marchCampStart : ''
    };
  }

  function useFieldItemOnAlly(allyId) {
    if (state.gamePhase === 'battle' || mapRuntime.encounterLocked) return { ok: false, reason: 'in_battle', msg: '' };
    if (typeof ensurePartyInitialized === 'function') ensurePartyInitialized();
    const target = state.allies.find((u) => u && u.id === allyId);
    if (!target) return { ok: false, reason: 'not_found', msg: '' };
    const frT = getFieldRecoveryText();
    const locName = getLocCodex(target.id).name || target.name;

    if (target.hp <= 0) {
      const pillCount = state.items.revive_pill || 0;
      if (pillCount <= 0) {
        RetroSFX.debuff();
        if (state.gamePhase === 'map') showBanner(frT.fieldReviveEmpty, 2600);
        return { ok: false, reason: 'no_revive_pill', msg: frT.fieldReviveEmpty };
      }
      state.items.revive_pill = pillCount - 1;
      const itemDef = GAME_CONFIG.items.find((i) => i.id === 'revive_pill') || { revivePct: 0.5, moraleSet: 68 };
      target.hp = Math.max(1, Math.round(target.maxHp * (itemDef.revivePct || 0.5)));
      target.morale = Math.max(target.morale || 0, itemDef.moraleSet || 68);
      const msg = frT.fieldReviveOk
        .replace('{name}', locName)
        .replace('{hp}', String(target.hp))
        .replace('{maxHp}', String(target.maxHp))
        .replace('{left}', String(state.items.revive_pill));
      RetroSFX.heal();
      if (state.gamePhase === 'map') {
        showBanner(msg, 2400);
        syncMapUi(true);
      }
      saveProgress(false);
      return { ok: true, itemId: 'revive_pill', targetId: target.id, msg };
    }

    if (target.hp < target.maxHp) {
      const ratCount = state.items.rations || 0;
      if (ratCount <= 0) {
        RetroSFX.debuff();
        if (state.gamePhase === 'map') showBanner(frT.fieldHealEmpty, 2400);
        return { ok: false, reason: 'no_rations', msg: frT.fieldHealEmpty };
      }
      state.items.rations = ratCount - 1;
      const itemDef = GAME_CONFIG.items.find((i) => i.id === 'rations') || { healAmount: 230, moraleBonus: 6 };
      const strat = getActiveStrategist();
      const diff = getDifficultyCfg();
      const healAmt = Math.round((itemDef.healAmount || 230) * (diff.allyHealMult || 1) * (strat.healBonusMult || 1));
      const before = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + healAmt);
      const gained = target.hp - before;
      adjustMorale(target, itemDef.moraleBonus || 6);
      const msg = frT.fieldHealOk
        .replace('{name}', locName)
        .replace('{gain}', String(gained))
        .replace('{hp}', String(target.hp))
        .replace('{maxHp}', String(target.maxHp))
        .replace('{left}', String(state.items.rations));
      RetroSFX.heal();
      if (state.gamePhase === 'map') {
        showBanner(msg, 2200);
        syncMapUi(true);
      }
      saveProgress(false);
      return { ok: true, itemId: 'rations', targetId: target.id, gained, msg };
    }

    const fullMsg = frT.fieldFullHp
      .replace('{name}', locName)
      .replace('{hp}', String(target.hp))
      .replace('{maxHp}', String(target.maxHp));
    if (state.gamePhase === 'map') showBanner(fullMsg, 1500);
    return { ok: false, reason: 'full_hp', msg: fullMsg };
  }

  function clearAutoNav(refreshUi = false) {
    const hadAuto = Boolean(mapRuntime.autoNavLabel) || (mapRuntime.navQueue && mapRuntime.navQueue.length > 0);
    mapRuntime.moveTarget = null;
    mapRuntime.navQueue = [];
    mapRuntime.autoNavLabel = '';
    mapRuntime.autoNavMode = '';
    if (refreshUi && hadAuto) syncMapUi(true);
  }

  function isSegmentBlockedCh1(ax, ay, bx, by) {
    if (CampaignEngine.isNodeChapter()) return false;
    const obs = MAP_CONFIG.obstacles || [];
    if (!obs.length) return false;
    const pad = (MAP_CONFIG.playerRadius || 12) + 6;
    const steps = 14;
    for (let s = 1; s < steps; s += 1) {
      const t = s / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      for (let i = 0; i < obs.length; i += 1) {
        if (inRect(px, py, obs[i], pad)) return true;
      }
    }
    return false;
  }

  function buildAutoNavWaypoints(tx, ty) {
    const clampedDest = {
      x: clamp(tx, 20, MAP_CONFIG.width - 20),
      y: clamp(ty, 20, MAP_CONFIG.height - 20)
    };
    if (CampaignEngine.isNodeChapter() || !isSegmentBlockedCh1(mapState.x, mapState.y, clampedDest.x, clampedDest.y)) {
      return [clampedDest];
    }
    const rp = MAP_CONFIG.roadPoints || [];
    if (rp.length < 2) return [clampedDest];
    const nearestIdx = (px, py) => {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < rp.length; i += 1) {
        const d = Math.hypot(rp[i].x - px, rp[i].y - py);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      return bestIdx;
    };
    const iStart = nearestIdx(mapState.x, mapState.y);
    const iEnd = nearestIdx(clampedDest.x, clampedDest.y);
    const pts = [];
    const dir = iEnd >= iStart ? 1 : -1;
    for (let idx = iStart; ; idx += dir) {
      const p = rp[idx];
      if (Math.hypot(p.x - mapState.x, p.y - mapState.y) > 22) {
        pts.push({ x: p.x, y: p.y });
      }
      if (idx === iEnd) break;
    }
    pts.push(clampedDest);
    return pts;
  }

  function getNextObjectivePoint(mode = 'auto') {
    const isNodeCh = CampaignEngine.isNodeChapter();
    const activeCh = CampaignEngine.getActiveChapter();
    const locCh = getLocChapter(activeCh.id);
    const curLang = MuseCopy.getLang();
    const cz = CampaignEngine.getMapCampZone();
    const campPt = {
      x: cz.x + cz.w * 0.5,
      y: cz.y + cz.h * 0.5,
      kind: 'camp',
      label: curLang === 'en' ? 'Base Camp' : curLang === 'ja' ? '本陣キャンプ' : curLang === 'ko' ? '본진 캠프' : '本陣營地'
    };
    if (mode === 'camp') return campPt;

    const pickNearest = (list) => {
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < list.length; i += 1) {
        const d = Math.hypot(list[i].x - mapState.x, list[i].y - mapState.y);
        if (d < bestD) { bestD = d; best = list[i]; }
      }
      return best;
    };

    if (isNodeCh && activeCh) {
      const chProg = CampaignEngine.getProgress(activeCh.id);
      const foundSet = new Set(chProg.foundItems || []);
      const nextNode = CampaignEngine.getNextNode(activeCh.id);
      const openChests = (activeCh.mapChests || []).filter(
        (c) => !foundSet.has(c.id) && (!c.requiresNode || CampaignEngine.isNodeCleared(activeCh.id, c.requiresNode))
      );
      const tokenChest = openChests.find((c) => c.kind === 'token') || null;
      const nearChest = pickNearest(openChests);
      const nodePt = nextNode ? {
        x: nextNode.x,
        y: nextNode.y,
        kind: nextNode.type === 'puzzle' ? 'puzzle' : 'node',
        label: locCh.nodeLabel(nextNode.id, nextNode.label)
      } : null;
      const chestPt = (c) => ({
        x: c.x,
        y: c.y,
        kind: 'chest',
        label: getLocRelic(c, curLang).name || c.name
      });

      if (mode === 'main') {
        if (nodePt) return nodePt;
        if (nearChest) return chestPt(nearChest);
        const advPt = getAdvancePortal();
        if (advPt) return { x: advPt.x, y: advPt.y, kind: 'portal', label: advPt.label };
        return campPt;
      }
      if (tokenChest) return chestPt(tokenChest);
      if (nearChest) return chestPt(nearChest);
      if (nodePt) return nodePt;
      const advPt = getAdvancePortal();
      if (advPt) return { x: advPt.x, y: advPt.y, kind: 'portal', label: advPt.label };
      return campPt;
    }

    // Ch.1 蛇甘平原：支援 4 處金箱 + 東北隘口縛虎申 + 通關出關旗門 + 營地休整
    const openedSet = new Set(syncCh1ChestsToMapState());
    const openCh1Chests = (MAP_CONFIG.chests || []).filter(
      (c) => !openedSet.has(c.id) && (!c.requireBossClear || mapState.bossCleared)
    );
    const nearCh1Chest = pickNearest(openCh1Chests);
    const bg = MAP_CONFIG.bossGate;
    const bossPt = {
      x: bg.bossX - 24,
      y: bg.bossY + 24,
      kind: 'boss',
      label: curLang === 'en' ? 'NE Gate · Bakukoshin' : curLang === 'ja' ? '北東関所・縛虎申' : curLang === 'ko' ? '동북 관문·박호신' : '東北隘口・縛虎申'
    };
    const ch1ChestPt = (c) => ({
      x: c.x,
      y: c.y,
      kind: 'chest',
      label: getLocRelic(c, curLang).name || c.name
    });

    if (mode === 'main') {
      if (!mapState.bossCleared) return bossPt;
      if (nearCh1Chest) return ch1ChestPt(nearCh1Chest);
      const advPt = getAdvancePortal();
      if (advPt) return { x: advPt.x, y: advPt.y, kind: 'portal', label: advPt.label };
      return campPt;
    }
    if (nearCh1Chest) return ch1ChestPt(nearCh1Chest);
    if (!mapState.bossCleared) return bossPt;
    const advPt = getAdvancePortal();
    if (advPt) return { x: advPt.x, y: advPt.y, kind: 'portal', label: advPt.label };
    return campPt;
  }

  function autoNavigateToObjective(mode = 'auto') {
    if (state.gamePhase !== 'map' || mapRuntime.encounterLocked) return null;
    const curLang = MuseCopy.getLang();
    if (mapRuntime.autoNavLabel && mapRuntime.moveTarget && (!mapRuntime.autoNavMode || mapRuntime.autoNavMode === mode)) {
      clearAutoNav(true);
      RetroSFX.click();
      const cancelMsg = curLang === 'en'
        ? '⏹ Auto-walk paused'
        : curLang === 'ja'
          ? '⏹ 自動移動を停止しました'
          : curLang === 'ko'
            ? '⏹ 자동 이동을 중지했습니다'
            : '⏹ 已暫停自動尋路';
      showBanner(cancelMsg, 1400);
      return { active: false };
    }
    const target = getNextObjectivePoint(mode);
    if (!target) return null;
    if (target.kind === 'portal' && Math.hypot(target.x - mapState.x, target.y - mapState.y) <= 36) {
      RetroSFX.click();
      openPortalDialog('advance');
      return { active: false, target };
    }
    const waypoints = buildAutoNavWaypoints(target.x, target.y);
    mapRuntime.moveTarget = waypoints.shift();
    mapRuntime.navQueue = waypoints;
    mapRuntime.autoNavLabel = target.label;
    mapRuntime.autoNavMode = mode;
    RetroSFX.click();
    syncMapUi(true);
    const goMsg = mode === 'camp'
      ? getFieldRecoveryText(curLang).marchCampStart
      : (curLang === 'en'
          ? `🧭 Auto-walking → ${target.label}`
          : curLang === 'ja'
            ? `🧭 自動移動 →【${target.label}】`
            : curLang === 'ko'
              ? `🧭 자동 이동 →【${target.label}】`
              : `🧭 自動行軍前往【${target.label}】…`);
    showBanner(goMsg, mode === 'camp' ? 2800 : 1900);
    return { active: true, target };
  }

  function getMoveInputVector() {
    let vx = 0;
    let vy = 0;
    const k = mapRuntime.keysDown;
    const d = mapRuntime.dpadDirs;
    if (k.has('ArrowUp') || k.has('KeyW') || d.has('up')) vy -= 1;
    if (k.has('ArrowDown') || k.has('KeyS') || d.has('down')) vy += 1;
    if (k.has('ArrowLeft') || k.has('KeyA') || d.has('left')) vx -= 1;
    if (k.has('ArrowRight') || k.has('KeyD') || d.has('right')) vx += 1;

    // Gamepad API 手把支援（僅在連接手把時輪詢，零閒置開銷）
    if (vx === 0 && vy === 0 && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i += 1) {
        const gp = pads[i];
        if (!gp) continue;
        const ax = gp.axes[0] || 0;
        const ay = gp.axes[1] || 0;
        if (Math.abs(ax) > 0.25) vx += ax;
        if (Math.abs(ay) > 0.25) vy += ay;
        if (gp.buttons[12]?.pressed) vy -= 1;
        if (gp.buttons[13]?.pressed) vy += 1;
        if (gp.buttons[14]?.pressed) vx -= 1;
        if (gp.buttons[15]?.pressed) vx += 1;
        if (vx !== 0 || vy !== 0) break;
      }
    }

    if (vx !== 0 || vy !== 0) {
      clearAutoNav(true);
      const len = Math.hypot(vx, vy);
      return { vx: vx / len, vy: vy / len, maxDist: Infinity };
    }
    if (mapRuntime.moveTarget) {
      const dx = mapRuntime.moveTarget.x - mapState.x;
      const dy = mapRuntime.moveTarget.y - mapState.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        if (mapRuntime.navQueue && mapRuntime.navQueue.length > 0) {
          mapRuntime.moveTarget = mapRuntime.navQueue.shift();
          const ndx = mapRuntime.moveTarget.x - mapState.x;
          const ndy = mapRuntime.moveTarget.y - mapState.y;
          const ndist = Math.hypot(ndx, ndy);
          if (ndist >= 4) return { vx: ndx / ndist, vy: ndy / ndist, maxDist: ndist };
        }
        clearAutoNav(true);
        return { vx: 0, vy: 0, maxDist: 0 };
      }
      return { vx: dx / dist, vy: dy / dist, maxDist: dist };
    }
    return { vx: 0, vy: 0, maxDist: 0 };
  }

  function update(dt, nowMs) {
    if (state.gamePhase !== 'map') return;
    const dialogueOpen = DOM.fcDialogueBar && !DOM.fcDialogueBar.classList.contains('hidden');
    const puzzleOpen = Boolean(DOM.puzzleDialog && DOM.puzzleDialog.open);
    const travelerOpen = Boolean(DOM.travelerDialog && DOM.travelerDialog.open);
    const portalOpen = Boolean(DOM.mapPortalDialog && DOM.mapPortalDialog.open);
    if (mapRuntime.encounterLocked || (DOM.bossConfirmDialog && DOM.bossConfirmDialog.open) || puzzleOpen || dialogueOpen || travelerOpen || portalOpen) {
      mapRuntime.isMoving = false;
      updateFollowers(dt);
      return;
    }

    const wasMoving = mapRuntime.isMoving;
    const prevZone = mapState.zone;
    const { vx, vy, maxDist } = getMoveInputVector();
    let movedDist = 0;
    const speedMult = 1 + (getRelicBonuses().speedPct / 100);

    if (vx !== 0 || vy !== 0) {
      const step = Math.min(maxDist, MAP_CONFIG.moveSpeed * speedMult * dt);
      const nextX = mapState.x + vx * step;
      const nextY = mapState.y + vy * step;
      const oldX = mapState.x;
      const oldY = mapState.y;

      if (canStandAt(nextX, nextY)) {
        mapState.x = nextX;
        mapState.y = nextY;
      } else {
        if (canStandAt(nextX, mapState.y)) mapState.x = nextX;
        if (canStandAt(mapState.x, nextY)) mapState.y = nextY;
      }

      movedDist = Math.hypot(mapState.x - oldX, mapState.y - oldY);
      if (movedDist < 0.05 && mapRuntime.moveTarget) {
        if (mapRuntime.navQueue && mapRuntime.navQueue.length > 0) {
          mapRuntime.moveTarget = mapRuntime.navQueue.shift();
        } else {
          clearAutoNav(true);
        }
      }
      if (Math.abs(vx) > 0.12) {
        mapState.facing = vx >= 0 ? 1 : -1;
      }
    }

    mapRuntime.isMoving = movedDist > 0.08;
    if (mapRuntime.isMoving) {
      mapRuntime.walkPhase += dt * 11.5;
      mapRuntime.trailAccumPx += movedDist;
      mapRuntime.stepAccumPx += movedDist;

      // 每累積約 10px 記錄領隊軌跡點（Breadcrumb Trail 上限防呆）
      if (mapRuntime.trailAccumPx >= MAP_CONFIG.trailSpacingPx) {
        mapRuntime.trailAccumPx -= MAP_CONFIG.trailSpacingPx;
        mapState.trail.unshift({
          x: mapState.x,
          y: mapState.y,
          facing: mapState.facing
        });
        if (mapState.trail.length > MAP_CONFIG.maxTrailPoints) {
          mapState.trail.length = MAP_CONFIG.maxTrailPoints;
        }
        if (Math.random() < 0.65) {
          mapRuntime.dust.push({
            x: mapState.x - mapState.facing * 6 + randRange(-3, 3),
            y: mapState.y + 10,
            life: 0.36,
            maxLife: 0.36,
            color: mapState.zone === 'tallgrass' ? 'rgba(130, 232, 134, 0.7)' : 'rgba(222, 198, 150, 0.65)'
          });
          if (mapRuntime.dust.length > 26) mapRuntime.dust.shift();
        }
      }
    }

    // 檢查隱藏寶箱撿取（Ch.1）
    checkChestPickup();

    const nextZone = getZoneAt(mapState.x, mapState.y);
    mapState.zone = nextZone;

    // 進入新區域提示與自動存檔（v60/v61：真實步行返抵營地自動免費復活＋補滿）
    if (nextZone !== prevZone) {
      if (nextZone === 'camp') {
        if (mapRuntime.autoNavMode === 'camp') clearAutoNav(false);
        if (needsCampRest()) {
          campRest({ auto: true });
        } else {
          showBanner(getFieldRecoveryText().campSafeFull, 1600);
        }
      } else if (nextZone === 'tallgrass') {
        const az = getAmbushZoneAt(mapState.x, mapState.y);
        const azLabel = az ? az.label : '草叢地帶';
        const modeNote = v2Prefs.encounterMode === 'lure'
          ? '鳴鼓引敵中・伏兵將速現！'
          : v2Prefs.encounterMode === 'avoid'
            ? '隱行避敵中・伏兵率降至約 3.6%（保底 26 步）'
            : '高危伏兵帶・留心敵軍埋伏！';
        showBanner(`⚠ 進入【${azLabel}】（${modeNote}）`, 1650);
      } else if (!CampaignEngine.isNodeChapter() && nextZone === 'boss_gate') {
        showBanner(
          mapState.bossCleared
            ? '東北隘口已由飛信隊攻克！別忘了後方王騎令旗金箱！'
            : '⚔ 抵達東北隘口！擊敗守將【縛虎申】即可打通隘口並開後方金箱！',
          1900
        );
      }
      syncMapUi(true);
      scheduleSaveProgress(false, 'map', 250);
      mapRuntime.lastAutoSaveMs = nowMs;
    }

    // 累積步數、安全緩衝倒數與隨機遇敵檢定（依一般／引敵／避敵策略動態調整）
    if (mapRuntime.stepAccumPx >= MAP_CONFIG.trailSpacingPx) {
      const steps = Math.floor(mapRuntime.stepAccumPx / MAP_CONFIG.trailSpacingPx);
      mapRuntime.stepAccumPx -= steps * MAP_CONFIG.trailSpacingPx;
      const wallNowMs = Date.now();
      for (let s = 0; s < steps; s += 1) {
        if (mapState.safeSteps > 0) {
          mapState.safeSteps -= 1;
        } else if (!isInSafeBuffer(wallNowMs) && (nextZone === 'hills' || nextZone === 'tallgrass')) {
          const eCfg = getEffectiveEncounterParams(nextZone);
          if (eCfg.enabled) {
            mapState.stepsInDanger += 1;
            if (
              mapState.stepsInDanger >= eCfg.pitySteps ||
              (mapState.stepsInDanger >= eCfg.minSteps && Math.random() < eCfg.chancePerStep)
            ) {
              triggerRandomEncounter(nextZone, false);
              return;
            }
          }
        }
        if (nextZone !== 'camp' && typeof WeatherAndEvents !== 'undefined') {
          WeatherAndEvents.maybeTriggerMapEvent(nowMs);
        }
      }
    }

    // 關鍵節點／終點守門 BOSS／神祕旅將奇遇踩點偵測
    if (CampaignEngine.isNodeChapter()) {
      const activeTrav = getActiveTraveler();
      if (activeTrav && Date.now() >= travelerCooldownUntilMs && Math.hypot(mapState.x - activeTrav.x, mapState.y - activeTrav.y) <= 32) {
        RetroSFX.target();
        openTravelerConfirm(activeTrav);
        return;
      }
      const activeCh = CampaignEngine.getActiveChapter();
      for (let i = 0; i < activeCh.nodes.length; i += 1) {
        const nd = activeCh.nodes[i];
        const distToNode = Math.hypot(mapState.x - nd.x, mapState.y - nd.y);
        if (CampaignEngine.isNodeCleared(activeCh.id, nd.id)) {
          if (nd.type === 'puzzle' && nd.puzzleMode === 'tactical_event' && nd.eventConfig && distToNode <= 30) {
            // v62 P2-1：已破戰役事件格路過／自動尋路時絕不強彈攔截，改為非阻斷提示（點擊節點或軍營「戰役」分頁仍可隨時重演）
            if (!mapRuntime.autoNavMode && nowMs - (mapRuntime.lastPuzzleEchoMs || 0) > 4000) {
              mapRuntime.lastPuzzleEchoMs = nowMs;
              const linkedC = (activeCh.mapChests || []).find((mc) => mc.id === nd.rewardItemId);
              const picked = Boolean(linkedC && CampaignEngine.getProgress(activeCh.id).foundItems.includes(linkedC.id));
              const echoMsg = linkedC && !picked
                ? `⚡ 【${nd.label}】已突破！信物【${linkedC.name}】在旁待領（點擊此旗標或軍營「戰役」可重演）`
                : `🔁 【${nd.label}】已突破！直接點擊此旗標或於軍營「戰役」分頁隨時重演`;
              showBanner(echoMsg, 2200);
            }
          } else if (nd.type === 'puzzle' && distToNode <= 30 && nowMs - (mapRuntime.lastPuzzleEchoMs || 0) > 3500) {
            mapRuntime.lastPuzzleEchoMs = nowMs;
            const linkedC = (activeCh.mapChests || []).find((mc) => mc.id === nd.rewardItemId);
            const picked = Boolean(linkedC && CampaignEngine.getProgress(activeCh.id).foundItems.includes(linkedC.id));
            const echoMsg = linkedC && !picked
              ? `⚡ 【${nd.label}】已突破！破關信物點【${linkedC.name}】正在附近閃光待領取！`
              : `⚡ 【${nd.label}】石碑已啟動完畢，前方通道暢通無阻！`;
            showBanner(echoMsg, 2200);
          }
          continue;
        }
        if (distToNode <= 34) {
          if (!CampaignEngine.isNodeUnlocked(activeCh.id, nd.id)) {
            const reqLabels = (nd.requires || [])
              .filter((rid) => !CampaignEngine.isNodeCleared(activeCh.id, rid))
              .map((rid) => CampaignEngine.getNode(activeCh.id, rid)?.label || rid)
              .join('、');
            showBanner(`🔒 隘口條件：須先突破【${reqLabels || '前置節點'}】才可挑戰【${nd.label}】！`, 2300);
            stepBackFromNode(nd);
            return;
          }
          RetroSFX.target();
          if (nd.type === 'puzzle' && nd.puzzleMode !== 'tactical_event') {
            if (typeof WuzhangPuzzle !== 'undefined') WuzhangPuzzle.open(nd);
          } else if (nd.type === 'rally') {
            openPortalDialog('prologue_depart');
          } else {
            openChapterNodeConfirm(nd);
          }
          return;
        }
      }
    } else if (!mapState.bossCleared) {
      const bg = MAP_CONFIG.bossGate;
      if (Math.hypot(mapState.x - bg.bossX, mapState.y - bg.bossY) <= bg.triggerRadius) {
        RetroSFX.target();
        openBossConfirm();
        return;
      }
    }

    // v46：實體出關進軍門（破關亮起）與起點營地撤軍邊界門踩點偵測
    if (Date.now() >= portalCooldownUntilMs) {
      const advPortal = getAdvancePortal();
      if (advPortal && Math.hypot(mapState.x - advPortal.x, mapState.y - advPortal.y) <= advPortal.radius) {
        RetroSFX.click();
        openPortalDialog('advance');
        return;
      }
      const campExit = getCampExitPortal();
      if (campExit && Math.hypot(mapState.x - campExit.x, mapState.y - campExit.y) <= campExit.radius) {
        RetroSFX.click();
        openPortalDialog('camp_exit');
        return;
      }
    }

    // 停步或持續行軍定期節流自動存檔，重載後座標與隊列完全一致
    if ((wasMoving && !mapRuntime.isMoving) || (mapRuntime.isMoving && nowMs - mapRuntime.lastAutoSaveMs > 1800)) {
      scheduleSaveProgress(false, 'map', 280);
      mapRuntime.lastAutoSaveMs = nowMs;
    }

    // 塵土與風中微光粒子更新
    for (let i = mapRuntime.dust.length - 1; i >= 0; i -= 1) {
      mapRuntime.dust[i].life -= dt;
      mapRuntime.dust[i].y -= dt * 10;
      if (mapRuntime.dust[i].life <= 0) mapRuntime.dust.splice(i, 1);
    }
    if (!prefersReducedMotion() && !document.hidden) {
      const climate = getChapterClimate();
      const tSec = nowMs / 1000;
      const moteLimit = Math.min(climate.count, mapRuntime.ambientMotes.length);
      for (let i = 0; i < moteLimit; i += 1) {
        const m = mapRuntime.ambientMotes[i];
        if (climate.type === 'mist') {
          m.x = (m.x + (7 + m.vx * 0.35) * dt) % MAP_CONFIG.width;
          m.y = (m.y + Math.sin(tSec * 0.6 + m.phase) * 3.5 * dt + MAP_CONFIG.height) % MAP_CONFIG.height;
        } else if (climate.type === 'leaves') {
          m.x = (m.x + (12 + Math.sin(tSec * 2.1 + m.phase) * 16) * dt + MAP_CONFIG.width) % MAP_CONFIG.width;
          m.y = (m.y + (16 + m.vy * 1.4) * dt) % MAP_CONFIG.height;
          m.rot = (m.rot + dt * (2.2 + m.tone * 0.7)) % (Math.PI * 2);
        } else if (climate.type === 'embers') {
          m.x = (m.x + (6 + Math.sin(tSec * 3.1 + m.phase) * 13) * dt + MAP_CONFIG.width) % MAP_CONFIG.width;
          m.y = (m.y - (22 + m.vx * 0.85) * dt + MAP_CONFIG.height) % MAP_CONFIG.height;
        } else if (climate.type === 'snow') {
          m.x = (m.x + (6 + Math.sin(tSec * 1.5 + m.phase) * 11) * dt + MAP_CONFIG.width) % MAP_CONFIG.width;
          m.y = (m.y + (14 + m.vy * 1.1) * dt) % MAP_CONFIG.height;
        } else {
          m.x = (m.x + (11 + m.vx * 0.55) * dt) % MAP_CONFIG.width;
          m.y = (m.y + Math.sin(tSec * 1.3 + m.phase) * 4.5 * dt + MAP_CONFIG.height) % MAP_CONFIG.height;
        }
      }
    }

    updateFollowers(dt);
    updateCamera(false);

    if (nowMs - mapRuntime.lastUiSyncMs > 280) {
      syncMapUi(false);
      mapRuntime.lastUiSyncMs = nowMs;
    }
  }

  function drawUnitSprite(id, wx, wy, facing, isMoving, phaseOffset, options = {}) {
    const sp = mapRuntime.spritePool.get(id);
    const drawSize = options.size || 38;
    const bob = isMoving ? Math.abs(Math.sin(mapRuntime.walkPhase + phaseOffset)) * 3.6 : 0;
    const tilt = isMoving ? Math.sin(mapRuntime.walkPhase + phaseOffset) * 0.055 : 0;

    ctx.save();
    ctx.translate(wx, wy);

    // 地面投影與領隊／BOSS 光環
    ctx.fillStyle = 'rgba(4, 8, 12, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 10, drawSize * 0.30, drawSize * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (options.ringColor) {
      ctx.strokeStyle = options.ringColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 10, drawSize * 0.38, drawSize * 0.17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -bob);
    ctx.rotate(tilt);

    // allyRosterPresets 原設朝右，enemyRosterPresets 原設朝左
    const nativeFacingRight = Boolean(allyRosterPresets[id]);
    const flipX = nativeFacingRight ? (facing < 0 ? -1 : 1) : (facing > 0 ? -1 : 1);
    ctx.scale(flipX, 1);

    if (sp && sp.canvas) {
      ctx.drawImage(sp.canvas, -drawSize * 0.5, -drawSize * 0.72, drawSize, drawSize);
    }
    ctx.restore();

    if (options.label) {
      ctx.save();
      ctx.font = 'bold 10px "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(options.label).width + 8;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.84)';
      ctx.fillRect(wx - tw * 0.5, wy + 13, tw, 13);
      ctx.strokeStyle = options.labelColor || '#ffd84d';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx - tw * 0.5, wy + 13, tw, 13);
      ctx.fillStyle = options.labelColor || '#ffd84d';
      ctx.fillText(options.label, wx, wy + 23);
      ctx.restore();
    }
  }

  function drawTreasureChest(ch, t, opened, locked = false) {
    const isToken = ch.kind === 'token';
    ctx.save();
    ctx.translate(ch.x, ch.y);
    // 陰影
    ctx.fillStyle = 'rgba(4, 8, 12, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!opened && !locked) {
      const glow = 16 + Math.sin(t * 4.5 + ch.x) * 3;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glow);
      g.addColorStop(0, isToken ? 'rgba(77, 227, 255, 0.62)' : 'rgba(255, 224, 96, 0.55)');
      g.addColorStop(1, isToken ? 'rgba(77, 227, 255, 0)' : 'rgba(255, 216, 77, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, glow, 0, Math.PI * 2); ctx.fill();
    }

    if (isToken) {
      // 破關信物點：青金信物石匣／碑座
      ctx.globalAlpha = locked ? 0.45 : 1;
      ctx.fillStyle = opened ? '#283242' : locked ? '#1c2433' : '#17486b';
      ctx.fillRect(-10, -8, 20, 16);
      ctx.fillStyle = opened ? '#1c232e' : locked ? '#273144' : '#256fa1';
      ctx.fillRect(-8, -6, 16, 6);
      ctx.strokeStyle = opened ? '#5a6678' : locked ? '#7b879e' : '#4de3ff';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-10, -8, 20, 16);
      ctx.fillStyle = opened ? '#6a7588' : locked ? '#94a0b8' : '#ffd84d';
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(4, 0); ctx.lineTo(0, 4); ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // 實地金箱本體
      ctx.fillStyle = opened ? '#3d3328' : '#8c531e';
      ctx.fillRect(-10, -7, 20, 14);
      ctx.fillStyle = opened ? '#251f19' : '#c9802c';
      ctx.fillRect(-10, -7, 20, 5);
      ctx.strokeStyle = opened ? '#6a6054' : '#ffd84d';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-10, -7, 20, 14);
      // 金鎖扣
      ctx.fillStyle = opened ? '#5e564a' : '#fff0a6';
      ctx.fillRect(-2, -3, 4, 5);
    }

    if (!opened && !locked) {
      const sparkY = -12 - Math.abs(Math.sin(t * 4 + ch.y)) * 4;
      ctx.fillStyle = isToken ? '#a6f4ff' : '#fff5bd';
      ctx.fillRect(-1, sparkY, 2, 4);
      ctx.fillRect(-2, sparkY + 1, 4, 2);
    }

    // 精簡標籤（未開啟時標示「金箱」／「信物」或鎖定狀態）
    if (!opened && (ch.kind === 'chest' || ch.kind === 'token')) {
      ctx.font = 'bold 8.5px "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      const langTag = MuseCopy.getLang();
      const chestTxt = langTag === 'en' ? '🎁Chest' : langTag === 'ja' ? '🎁宝箱' : langTag === 'ko' ? '🎁상자' : '🎁金箱';
      const sealTxt = langTag === 'en' ? '✦Seal' : langTag === 'ja' ? '✦信物' : langTag === 'ko' ? '✦신물' : '✦信物';
      const lockSealTxt = langTag === 'en' ? '🔒Seal' : langTag === 'ja' ? '🔒信物' : langTag === 'ko' ? '🔒신물' : '🔒信物';
      const tag = locked ? lockSealTxt : (isToken ? sealTxt : chestTxt);
      const tw = ctx.measureText(tag).width + 6;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
      ctx.fillRect(-tw * 0.5, 11, tw, 11);
      ctx.fillStyle = locked ? '#94a0b8' : (isToken ? '#70ebff' : '#ffe17d');
      ctx.fillText(tag, 0, 19.5);
    }
    ctx.restore();
  }

  function render(nowMs) {
    if (!ctx || state.gamePhase !== 'map') return;
    if (mapRuntime.staticLayerDirty || !mapRuntime.staticLayerCanvas) {
      bakeStaticLayer();
    }
    const t = nowMs / 1000;
    const vw = mapRuntime.viewW;
    const vh = mapRuntime.viewH;
    const cz = CampaignEngine.getMapCampZone();
    const bg = MAP_CONFIG.bossGate;

    ctx.save();
    ctx.setTransform(mapRuntime.dpr, 0, 0, mapRuntime.dpr, 0, 0);
    ctx.fillStyle = '#0c1410';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(-Math.round(mapRuntime.camX), -Math.round(mapRuntime.camY));

    // 1. 一次貼上離屏烘焙的靜態地形層（取代原本每幀 60+ 條靜態筆畫）
    ctx.drawImage(mapRuntime.staticLayerCanvas, 0, 0);

    // 2. 動態營地篝火微光
    const firePulse = 14 + Math.sin(t * 7) * 3;
    const fireGrad = ctx.createRadialGradient(cz.x + cz.w - 28, cz.y + 48, 2, cz.x + cz.w - 28, cz.y + 48, firePulse);
    fireGrad.addColorStop(0, 'rgba(255, 224, 96, 0.9)');
    fireGrad.addColorStop(0.5, 'rgba(255, 118, 42, 0.45)');
    fireGrad.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath(); ctx.arc(cz.x + cz.w - 28, cz.y + 48, firePulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(cz.x + cz.w - 31, cz.y + 45, 6, 6);

    // 3–5. 依章節繪製動態場景元素（Ch.2–Ch.8 四大關鍵節點 vs Ch.1 草叢/隘口/寶箱）
    const isNodeCh = CampaignEngine.isNodeChapter();
    const activeCh = isNodeCh ? CampaignEngine.getActiveChapter() : null;
    const locActiveCh = activeCh ? getLocChapter(activeCh.id) : null;
    const theme = isNodeCh ? CampaignEngine.getMapTheme(activeCh.id) : null;
    const nextNode = isNodeCh ? CampaignEngine.getNextNode(activeCh.id) : null;
    const openedSet = new Set(mapState.openedChests || []);

    if (isNodeCh && activeCh) {
      activeCh.nodes.forEach((nd) => {
        const cleared = CampaignEngine.isNodeCleared(activeCh.id, nd.id);
        const unlocked = CampaignEngine.isNodeUnlocked(activeCh.id, nd.id);
        const isNext = Boolean(nextNode && nextNode.id === nd.id);
        const isPuzzle = nd.type === 'puzzle' && nd.puzzleMode !== 'tactical_event';
        const isRally = nd.type === 'rally';
        const bossSig = (!isPuzzle && !isRally) ? resolveBossVisual(nd, nd.type === 'dual_battle' ? 1 : 0) : null;
        const ringR = (nd.type === 'dual_battle' ? 40 : 30) + (isNext ? Math.sin(t * 5) * 3 : 0);

        ctx.strokeStyle = cleared
          ? 'rgba(255, 216, 77, 0.55)'
          : isNext
            ? (isPuzzle
                ? `rgba(77, 227, 255, ${0.55 + Math.sin(t * 5) * 0.3})`
                : isRally
                  ? `rgba(255, 216, 77, ${0.6 + Math.sin(t * 5) * 0.32})`
                  : (bossSig ? bossSig.frameColor : `rgba(255, 92, 92, ${0.55 + Math.sin(t * 5) * 0.3})`))
            : 'rgba(160, 174, 200, 0.35)';
        ctx.lineWidth = isNext ? 2.4 : 1.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isPuzzle) {
          const glyphPulse = 0.65 + Math.sin(t * 4.5) * 0.35;
          ctx.save();
          ctx.globalAlpha = cleared ? 0.45 : glyphPulse;
          ctx.fillStyle = cleared ? '#ffd84d' : '#4de3ff';
          ctx.font = 'bold 16px "Noto Sans TC", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(cleared ? '★' : '⚡', nd.x, nd.y + 5);
          ctx.restore();
        } else if (isRally) {
          const glyphPulse = 0.72 + Math.sin(t * 4.5) * 0.28;
          ctx.save();
          ctx.globalAlpha = unlocked ? glyphPulse : 0.45;
          ctx.fillStyle = '#ffd84d';
          ctx.font = 'bold 17px "Noto Sans TC", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(cleared ? '★' : '🚩', nd.x, nd.y + 6);
          ctx.restore();
        } else if (cleared) {
          ctx.fillStyle = '#c8b89a';
          ctx.fillRect(nd.x + 14, nd.y - 24, 3, 28);
          ctx.fillStyle = '#2b67c4';
          ctx.fillRect(nd.x + 17, nd.y - 22, 14, 12);
          ctx.fillStyle = '#ffd84d';
          ctx.font = 'bold 9px "Noto Sans TC", monospace';
          ctx.fillText('信', nd.x + 19, nd.y - 13);
        }

        // 節點銘牌
        ctx.save();
        ctx.font = 'bold 10px "Noto Sans TC", monospace';
        ctx.textAlign = 'center';
        const ndLbl = (locActiveCh && locActiveCh.nodeLabel(nd.id, nd.label)) || nd.label;
        const badgeText = cleared
          ? `✓ ${ndLbl}`
          : unlocked
            ? `${nd.order}. ${ndLbl}`
            : `🔒 ${ndLbl}`;
        const bw = ctx.measureText(badgeText).width + 10;
        const by = nd.y + (nd.type === 'dual_battle' ? 48 : 40);
        ctx.fillStyle = 'rgba(8, 12, 22, 0.88)';
        ctx.fillRect(nd.x - bw * 0.5, by, bw, 14);
        ctx.strokeStyle = cleared ? '#ffd84d' : isNext ? (isPuzzle ? '#4de3ff' : isRally ? '#ffd84d' : '#ff8a7a') : 'rgba(180,192,218,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(nd.x - bw * 0.5, by, bw, 14);
        ctx.fillStyle = cleared ? '#ffd84d' : isNext ? '#fff5c8' : '#b8c3dc';
        ctx.fillText(badgeText, nd.x, by + 10.5);
        ctx.restore();
      });

      // 5b. Ch.2–Ch.8 實地金箱與破關信物點（與 foundItems 單一真相來源同步）
      const chFoundSet = new Set(CampaignEngine.getProgress(activeCh.id).foundItems || []);
      (activeCh.mapChests || []).forEach((mc) => {
        const isOpened = chFoundSet.has(mc.id);
        const isLocked = Boolean(mc.requiresNode && !CampaignEngine.isNodeCleared(activeCh.id, mc.requiresNode));
        drawTreasureChest(mc, t, isOpened, isLocked);
      });

      // 5c. Ch.2–Ch.8 伏兵帶動態搖曳草葉／戰場沙塵警示紋
      CampaignEngine.getMapAmbushZones(activeCh.id).forEach((az) => {
        if (az.x + az.w < mapRuntime.camX - 20 || az.x > mapRuntime.camX + vw + 20) return;
        ctx.strokeStyle = az.kind === 'siege'
          ? 'rgba(255, 138, 92, 0.72)'
          : az.kind === 'canyon'
            ? 'rgba(247, 196, 86, 0.72)'
            : 'rgba(104, 208, 118, 0.78)';
        ctx.lineWidth = 1.5;
        for (let bx = az.x + 16; bx < az.x + az.w - 12; bx += 26) {
          for (let by = az.y + 22; by < az.y + az.h - 12; by += 26) {
            const sway = Math.sin(t * 3.4 + bx * 0.08 + by * 0.06) * 2.4;
            ctx.beginPath();
            ctx.moveTo(bx - 3, by); ctx.lineTo(bx - 4 + sway, by - 8);
            ctx.moveTo(bx, by);     ctx.lineTo(bx + sway, by - 10);
            ctx.moveTo(bx + 3, by); ctx.lineTo(bx + 4 + sway, by - 7);
            ctx.stroke();
          }
        }
      });
    } else {
      // 3. 動態搖曳深草（僅繪製視窗內可見草叢區）
      ctx.strokeStyle = '#52b862';
      ctx.lineWidth = 1.6;
      MAP_CONFIG.grassZones.forEach((gz) => {
        if (gz.x + gz.w < mapRuntime.camX - 20 || gz.x > mapRuntime.camX + vw + 20) return;
        for (let bx = gz.x + 14; bx < gz.x + gz.w - 10; bx += 22) {
          for (let by = gz.y + 18; by < gz.y + gz.h - 14; by += 24) {
            const sway = Math.sin(t * 3.2 + bx * 0.08 + by * 0.05) * 2.5;
            ctx.beginPath();
            ctx.moveTo(bx - 3, by); ctx.lineTo(bx - 5 + sway, by - 9);
            ctx.moveTo(bx, by);     ctx.lineTo(bx + sway, by - 11);
            ctx.moveTo(bx + 3, by); ctx.lineTo(bx + 5 + sway, by - 8);
            ctx.stroke();
          }
        }
      });

      // 4. 隘口警戒圈與飄動戰旗
      ctx.strokeStyle = mapState.bossCleared
        ? 'rgba(255, 216, 77, 0.45)'
        : `rgba(255, 84, 84, ${0.38 + Math.sin(t * 4) * 0.22})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(bg.bossX, bg.bossY, bg.triggerRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const flagX = bg.x + bg.w - 22;
      const flagY = bg.y + 24;
      const flagWave = Math.sin(t * 5.2) * 2;
      ctx.fillStyle = '#c8b89a';
      ctx.fillRect(flagX, flagY, 3, 34);
      ctx.fillStyle = mapState.bossCleared ? '#2b67c4' : '#b82132';
      ctx.fillRect(flagX + 3, flagY + 2 + flagWave * 0.3, 16, 14);
      ctx.fillStyle = '#ffd84d';
      ctx.font = 'bold 10px "Noto Sans TC", monospace';
      ctx.fillText(mapState.bossCleared ? '信' : '魏', flagX + 6, flagY + 13 + flagWave * 0.3);

      // 5. 隱藏寶箱（4 處）
      (MAP_CONFIG.chests || []).forEach((ch) => {
        if (ch.requireBossClear && !mapState.bossCleared) return;
        drawTreasureChest(ch, t, openedSet.has(ch.id));
      });
    }

    // 5d. v46：實體營地撤出門（起點營地邊緣）與破關出關旗門（終點隘口）
    const drawMapPortal = (portal, isAdvanceGate) => {
      if (!portal) return;
      const reduced = prefersReducedMotion();
      const pulse = reduced ? 0.5 : (0.5 + 0.5 * Math.sin(t * (isAdvanceGate ? 5.2 : 3.2)));
      const ringR = (isAdvanceGate ? 21 : 17) + (reduced ? 0 : pulse * 4);
      ctx.save();
      ctx.translate(portal.x, portal.y);

      // 地面光暈
      const glow = ctx.createRadialGradient(0, 2, 3, 0, 2, ringR + 8);
      if (isAdvanceGate) {
        glow.addColorStop(0, `rgba(255, 224, 96, ${0.48 + pulse * 0.24})`);
        glow.addColorStop(0.65, `rgba(255, 168, 42, ${0.22 + pulse * 0.14})`);
        glow.addColorStop(1, 'rgba(255, 168, 42, 0)');
      } else {
        glow.addColorStop(0, `rgba(77, 227, 255, ${0.34 + pulse * 0.18})`);
        glow.addColorStop(0.7, 'rgba(84, 240, 120, 0.12)');
        glow.addColorStop(1, 'rgba(77, 227, 255, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 2, ringR + 8, 0, Math.PI * 2); ctx.fill();

      // 脈衝傳送光環
      ctx.strokeStyle = isAdvanceGate ? '#ffd84d' : '#4de3ff';
      ctx.lineWidth = isAdvanceGate ? 2.1 : 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 4, ringR, ringR * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 復古戰國營門／雙柱旗門造型
      ctx.fillStyle = isAdvanceGate ? '#8c531e' : '#2a4a6a';
      ctx.fillRect(-13, -15, 4, 22);
      ctx.fillRect(9, -15, 4, 22);
      ctx.fillStyle = isAdvanceGate ? '#ffd84d' : '#56e6ff';
      ctx.fillRect(-16, -18, 32, 4);
      ctx.strokeStyle = '#0c1220';
      ctx.lineWidth = 1;
      ctx.strokeRect(-16, -18, 32, 4);

      // 門內方向箭／星輝
      ctx.fillStyle = isAdvanceGate ? '#fff5b8' : '#b8f6ff';
      ctx.font = 'bold 11px "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isAdvanceGate ? '★' : (portal.edge === 'east' ? '▸' : portal.edge === 'south' ? '▾' : '◂'), 0, -2);

      // 門牌標籤
      ctx.font = 'bold 9.5px "Noto Sans TC", monospace';
      const tw = ctx.measureText(portal.label).width + 10;
      ctx.fillStyle = isAdvanceGate ? 'rgba(32, 18, 6, 0.92)' : 'rgba(8, 16, 28, 0.9)';
      ctx.fillRect(-tw * 0.5, 11, tw, 13);
      ctx.strokeStyle = isAdvanceGate ? '#ffd84d' : '#4de3ff';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-tw * 0.5, 11, tw, 13);
      ctx.fillStyle = isAdvanceGate ? '#ffe88a' : '#9ff2ff';
      ctx.fillText(portal.label, 0, 20.5);
      ctx.restore();
    };
    const campExitPortal = getCampExitPortal();
    const advPortalRender = getAdvancePortal();
    drawMapPortal(campExitPortal, false);
    if (advPortalRender) drawMapPortal(advPortalRender, true);

    // 6. 點擊移動／一鍵導航目標波紋與路徑虛線
    if (mapRuntime.moveTarget) {
      const mt = mapRuntime.moveTarget;
      const isAuto = Boolean(mapRuntime.autoNavLabel);
      const q = mapRuntime.navQueue || [];
      const finalPt = q.length > 0 ? q[q.length - 1] : mt;
      const pulse = 7 + (Math.sin(t * 7) * 0.5 + 0.5) * 6;
      ctx.strokeStyle = isAuto ? 'rgba(77, 227, 255, 0.72)' : 'rgba(255, 216, 77, 0.5)';
      ctx.lineWidth = isAuto ? 1.8 : 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mapState.x, mapState.y);
      ctx.lineTo(mt.x, mt.y);
      for (let wi = 0; wi < q.length; wi += 1) {
        ctx.lineTo(q[wi].x, q[wi].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = isAuto ? '#4de3ff' : '#ffd84d';
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(finalPt.x, finalPt.y, pulse, 0, Math.PI * 2); ctx.stroke();
    }

    // 7. 領隊目標指引羅盤箭頭（讓小孩與玩家一眼知道下一節點／寶箱／出關旗門方向）
    const chFoundSetForGuide = isNodeCh && activeCh ? new Set(CampaignEngine.getProgress(activeCh.id).foundItems || []) : null;
    const nextNodeChest = isNodeCh && activeCh
      ? (activeCh.mapChests || []).find((c) => !chFoundSetForGuide.has(c.id) && (!c.requiresNode || CampaignEngine.isNodeCleared(activeCh.id, c.requiresNode)))
      : null;
    const nextChest = !isNodeCh ? (MAP_CONFIG.chests || []).find((c) => !openedSet.has(c.id) && (!c.requireBossClear || mapState.bossCleared)) : null;
    const advGuide = advPortalRender ? { x: advPortalRender.x, y: advPortalRender.y, color: '#ffd84d' } : null;
    const guideTarget = isNodeCh
      ? (nextNode
          ? (nextNodeChest && nextNodeChest.kind === 'token'
              ? { x: nextNodeChest.x, y: nextNodeChest.y, color: '#4de3ff' }
              : { x: nextNode.x, y: nextNode.y, color: nextNode.type === 'puzzle' ? '#4de3ff' : '#ff8a7a' })
          : (nextNodeChest ? { x: nextNodeChest.x, y: nextNodeChest.y, color: '#ffd84d' } : advGuide))
      : !mapState.bossCleared
        ? { x: bg.bossX, y: bg.bossY, color: '#ff8a7a' }
        : nextChest ? { x: nextChest.x, y: nextChest.y, color: '#ffd84d' } : advGuide;
    if (guideTarget) {
      const gdx = guideTarget.x - mapState.x;
      const gdy = guideTarget.y - mapState.y;
      const gdist = Math.hypot(gdx, gdy);
      if (gdist > 68) {
        const ang = Math.atan2(gdy, gdx);
        const arrowR = 27 + Math.sin(t * 5) * 2;
        const ax = mapState.x + Math.cos(ang) * arrowR;
        const ay = mapState.y + Math.sin(ang) * arrowR;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = guideTarget.color;
        ctx.beginPath();
        ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-2, 0); ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. 隊列跟隨足跡淡線＋塵土
    if (mapState.trail.length > 2) {
      ctx.strokeStyle = 'rgba(77, 227, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const maxPts = Math.min(18, mapState.trail.length);
      ctx.moveTo(mapState.x, mapState.y + 8);
      for (let i = 0; i < maxPts; i += 1) {
        ctx.lineTo(mapState.trail[i].x, mapState.trail[i].y + 8);
      }
      ctx.stroke();
    }

    mapRuntime.dust.forEach((p) => {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 9. 繪製所有角色（依 y 座標由上而下畫家排序：飛信隊領隊＋跟隨隊列＋章節守將）
    const drawables = [];
    const party = getMapPartyOrder();
    party.forEach((unit, idx) => {
      if (idx === 0) {
        drawables.push({
          y: mapState.y,
          draw: () => drawUnitSprite(unit.id, mapState.x, mapState.y, mapState.facing, mapRuntime.isMoving, 0, {
            size: 40,
            ringColor: isInSafeBuffer(Date.now()) ? 'rgba(77, 227, 255, 0.85)' : 'rgba(255, 216, 77, 0.85)',
            label: unit.name,
            labelColor: '#ffd84d'
          })
        });
      } else {
        const fp = mapRuntime.followerPos.get(unit.id) || sampleTrailAtDistance(idx * MAP_CONFIG.followerIdleGapPx);
        drawables.push({
          y: fp.y,
          draw: () => drawUnitSprite(unit.id, fp.x, fp.y, fp.facing, fp.moving, idx * 1.15, {
            size: 34
          })
        });
      }
    });

    if (isNodeCh && activeCh) {
      const finalNd = CampaignEngine.getFinalNode(activeCh.id);
      activeCh.nodes.forEach((nd) => {
        if ((nd.type === 'puzzle' && nd.puzzleMode !== 'tactical_event') || nd.type === 'rally' || CampaignEngine.isNodeCleared(activeCh.id, nd.id)) return;
        const isFinal = Boolean(finalNd && finalNd.id === nd.id);
        const sig = resolveBossVisual(nd, nd.type === 'dual_battle' ? 1 : 0);
        const preset = sig ? getBossVoxelPreset(sig) : null;
        const spriteId = preset ? preset.id : ((isFinal || nd.order >= 3) ? 'bakukoshin' : 'wei_inf_a');
        if (preset) ensureSpriteInPool(spriteId, preset);
        const size = isFinal ? 45 : 39;
        const unlocked = CampaignEngine.isNodeUnlocked(activeCh.id, nd.id);
        const guardianName = nd.type === 'dual_battle' && Array.isArray(nd.waves) && nd.waves[1]
          ? `${sig ? sig.classIcon : '👑'}${nd.waves[1].bossName}`
          : `${sig ? sig.classIcon : '⚔'}${nd.bossName || nd.label}`;
        drawables.push({
          y: nd.y,
          draw: () => drawUnitSprite(spriteId, nd.x, nd.y, -1, false, nd.order, {
            size,
            ringColor: unlocked ? (sig ? sig.frameColor : 'rgba(255, 84, 84, 0.88)') : 'rgba(140, 152, 180, 0.45)',
            label: unlocked ? guardianName : '',
            labelColor: sig ? sig.frameColor : '#ff9c9c'
          })
        });
      });
      // 提案 N2：Ch.2–Ch.8 神祕旅將奇遇點（發光旗環＋體素立繪）
      const activeTrav = getActiveTraveler();
      if (activeTrav) {
        const travPreset = allyRosterPresets[activeTrav.preset] || allyRosterPresets.shin;
        ensureSpriteInPool(activeTrav.preset, travPreset);
        const metList = (v2Progress.drill && Array.isArray(v2Progress.drill.travelersMet)) ? v2Progress.drill.travelersMet : [];
        const alreadyMet = metList.includes(activeTrav.chId);
        drawables.push({
          y: activeTrav.y,
          draw: () => {
            ctx.save();
            const pulse = 18 + Math.sin(t * 4.5) * 3.5;
            ctx.strokeStyle = activeTrav.color || '#4de3ff';
            ctx.globalAlpha = alreadyMet ? 0.38 : 0.72;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(activeTrav.x, activeTrav.y + 8, pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            drawUnitSprite(activeTrav.preset, activeTrav.x, activeTrav.y, -1, false, 2.3, {
              size: 38,
              ringColor: activeTrav.color || '#4de3ff',
              label: `${alreadyMet ? '✓' : '★'}${activeTrav.icon}${activeTrav.name}`,
              labelColor: activeTrav.color || '#4de3ff'
            });
          }
        });
      }
    } else if (!mapState.bossCleared) {
      drawables.push({
        y: bg.bossY - 12,
        draw: () => drawUnitSprite('wei_inf_a', bg.bossX - 30, bg.bossY - 12, -1, false, 0.6, { size: 34 })
      });
      drawables.push({
        y: bg.bossY + 14,
        draw: () => drawUnitSprite('wei_arc_a', bg.bossX + 26, bg.bossY + 14, -1, false, 1.4, { size: 32 })
      });
      drawables.push({
        y: bg.bossY,
        draw: () => drawUnitSprite('bakukoshin', bg.bossX, bg.bossY, -1, false, 0, {
          size: 44,
          ringColor: 'rgba(255, 84, 84, 0.88)',
          label: '⚔縛虎申',
          labelColor: '#ff7e7e'
        })
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((d) => d.draw());

    // 9b. 臨敵感應警示氣泡（步數逼近保底伏擊時於領隊頭頂微閃，增添懷舊 RPG 臨場感）
    if ((mapState.zone === 'hills' || mapState.zone === 'tallgrass') && !isInSafeBuffer(Date.now())) {
      const senseCfg = getEffectiveEncounterParams(mapState.zone);
      if (senseCfg.enabled && mapState.stepsInDanger >= Math.ceil(senseCfg.pitySteps * 0.68)) {
        const bob = Math.sin(t * 10) * 2.5;
        ctx.save();
        ctx.fillStyle = v2Prefs.encounterMode === 'lure' ? '#ff7d2c' : '#ff4d4d';
        ctx.strokeStyle = '#fff1b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mapState.x, mapState.y - 36 + bob, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff7d6';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', mapState.x, mapState.y - 32 + bob);
        ctx.restore();
      }
    }

    // 10. v29 章節微氣候環境粒子（零額外 Canvas，遵守 reduced-motion 與隱藏分頁零繪製）
    if (!prefersReducedMotion() && !document.hidden) {
      const climate = getChapterClimate(activeCh ? activeCh.id : 'ch1');
      const moteLimit = Math.min(climate.count, mapRuntime.ambientMotes.length);
      for (let i = 0; i < moteLimit; i += 1) {
        const m = mapRuntime.ambientMotes[i];
        if (climate.type === 'mist') {
          ctx.globalAlpha = 0.08 + m.alpha * 0.14;
          ctx.fillStyle = m.tone === 0 ? '#dff0fa' : '#b7d7eb';
          ctx.beginPath();
          ctx.ellipse(m.x, m.y, 18 + m.size * 7, 4.5 + m.size * 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (climate.type === 'leaves') {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot);
          ctx.globalAlpha = 0.55 + m.alpha * 0.35;
          ctx.fillStyle = m.tone === 0 ? '#e86a3c' : (m.tone === 1 ? '#f2b84b' : '#c9452c');
          const sz = 2.2 + m.size * 0.9;
          ctx.fillRect(-sz, -sz * 0.5, sz * 2, sz);
          ctx.restore();
        } else if (climate.type === 'embers') {
          const pulse = 0.65 + 0.35 * Math.sin(t * 6.5 + m.phase);
          const sz = 1.6 + m.size * 0.7;
          ctx.globalAlpha = (0.16 + m.alpha * 0.28) * pulse;
          ctx.fillStyle = '#ff6b35';
          ctx.beginPath();
          ctx.arc(m.x, m.y, sz * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = (0.68 + m.alpha * 0.32) * pulse;
          ctx.fillStyle = m.tone === 0 ? '#fff0a6' : (m.tone === 1 ? '#ffd84d' : '#ff8c42');
          ctx.fillRect(m.x - sz * 0.5, m.y - sz * 0.5, sz, sz);
        } else if (climate.type === 'snow') {
          const isRoyalAsh = climate.royalGoldAsh && (i % 5 === 0);
          const twinkle = 0.65 + 0.35 * Math.sin(t * 4.2 + m.phase);
          ctx.globalAlpha = (0.48 + m.alpha * 0.44) * twinkle;
          ctx.fillStyle = isRoyalAsh ? '#ffe58f' : (m.tone === 0 ? '#ffffff' : '#d8f0ff');
          const sz = isRoyalAsh ? (1.8 + m.size * 0.7) : (1.5 + m.size * 0.75);
          ctx.fillRect(m.x, m.y, sz, sz);
        } else {
          ctx.globalAlpha = m.alpha;
          ctx.fillStyle = theme ? theme.dustColor : (m.tone === 0 ? '#ffe9a6' : '#ffd27d');
          ctx.fillRect(m.x, m.y, m.size, m.size);
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 11. 右下角迷你雷達圖
    const mmW = 84;
    const mmH = 49;
    const mmX = vw - mmW - 6;
    const mmY = vh - mmH - 6;
    const sx = mmW / MAP_CONFIG.width;
    const sy = mmH / MAP_CONFIG.height;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
    ctx.fillRect(mmX, mmY, mmW, mmH);
    ctx.strokeStyle = 'rgba(240, 244, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mmX, mmY, mmW, mmH);

    if (isNodeCh && activeCh) {
      const lay = CampaignEngine.getMapLayout(activeCh.id) || {};
      // 迷你圖河川與關牆特徵
      (lay.rivers || []).forEach((rv) => {
        ctx.strokeStyle = 'rgba(77, 180, 235, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        rv.pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(mmX + px * sx, mmY + py * sy) : ctx.lineTo(mmX + px * sx, mmY + py * sy)));
        ctx.stroke();
      });
      (lay.walls || []).forEach((w) => {
        ctx.fillStyle = 'rgba(180, 152, 138, 0.65)';
        ctx.fillRect(mmX + w.x * sx, mmY + w.y * sy, Math.max(1.5, w.w * sx), Math.max(1.5, w.h * sy));
      });
      // 迷你圖 Ch.2–Ch.8 高遇敵伏兵帶
      ctx.fillStyle = 'rgba(255, 148, 54, 0.44)';
      CampaignEngine.getMapAmbushZones(activeCh.id).forEach((az) => {
        ctx.fillRect(mmX + az.x * sx, mmY + az.y * sy, az.w * sx, az.h * sy);
      });
    }
    ctx.fillStyle = 'rgba(84, 240, 120, 0.55)';
    ctx.fillRect(mmX + cz.x * sx, mmY + cz.y * sy, cz.w * sx, cz.h * sy);
    if (isNodeCh && activeCh) {
      activeCh.nodes.forEach((nd) => {
        const cleared = CampaignEngine.isNodeCleared(activeCh.id, nd.id);
        const isNext = Boolean(nextNode && nextNode.id === nd.id);
        const isStelePuzzle = nd.type === 'puzzle' && nd.puzzleMode !== 'tactical_event';
        const sig = (!isStelePuzzle && nd.type !== 'rally') ? resolveBossVisual(nd, nd.type === 'dual_battle' ? 1 : 0) : null;
        ctx.fillStyle = cleared ? '#ffd84d' : isNext ? (isStelePuzzle ? '#4de3ff' : nd.type === 'rally' ? '#ffd84d' : (sig ? sig.frameColor : '#ff5454')) : '#7b87a4';
        ctx.fillRect(mmX + nd.x * sx - 2.5, mmY + nd.y * sy - 2.5, 5, 5);
      });
      const chMmFound = new Set(CampaignEngine.getProgress(activeCh.id).foundItems || []);
      (activeCh.mapChests || []).forEach((mc) => {
        if (chMmFound.has(mc.id)) return;
        if (mc.requiresNode && !CampaignEngine.isNodeCleared(activeCh.id, mc.requiresNode)) return;
        ctx.fillStyle = mc.kind === 'token' ? '#4de3ff' : '#ffd84d';
        ctx.fillRect(mmX + mc.x * sx - 1.5, mmY + mc.y * sy - 1.5, 3, 3);
      });
      const activeTravMm = getActiveTraveler();
      if (activeTravMm) {
        ctx.fillStyle = activeTravMm.color || '#c7a4ff';
        ctx.fillRect(mmX + activeTravMm.x * sx - 2, mmY + activeTravMm.y * sy - 2, 4, 4);
      }
    } else {
      ctx.fillStyle = 'rgba(130, 214, 110, 0.45)';
      MAP_CONFIG.grassZones.forEach((gz) => {
        ctx.fillRect(mmX + gz.x * sx, mmY + gz.y * sy, gz.w * sx, gz.h * sy);
      });
      // 寶箱金點
      (MAP_CONFIG.chests || []).forEach((ch) => {
        if (openedSet.has(ch.id) || (ch.requireBossClear && !mapState.bossCleared)) return;
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(mmX + ch.x * sx - 1.5, mmY + ch.y * sy - 1.5, 3, 3);
      });
      ctx.fillStyle = mapState.bossCleared ? '#ffd84d' : '#ff5454';
      ctx.fillRect(mmX + bg.bossX * sx - 3, mmY + bg.bossY * sy - 3, 6, 6);
    }
    if (campExitPortal) {
      ctx.fillStyle = '#56e6ff';
      ctx.fillRect(mmX + campExitPortal.x * sx - 2, mmY + campExitPortal.y * sy - 2, 4, 4);
    }
    if (advPortalRender) {
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(mmX + advPortalRender.x * sx - 2.5, mmY + advPortalRender.y * sy - 2.5, 5, 5);
    }
    ctx.fillStyle = '#4de3ff';
    ctx.fillRect(mmX + mapState.x * sx - 2.5, mmY + mapState.y * sy - 2.5, 5, 5);

    ctx.restore();
  }

  function syncMapUi(force = false) {
    if (state.gamePhase !== 'map' && !force) return;
    const now = Date.now();
    const isNodeCh = CampaignEngine.isNodeChapter();
    const activeCh = CampaignEngine.getActiveChapter();
    const locCh = getLocChapter(activeCh.id);
    const pT = getPText();
    const curLang = MuseCopy.getLang();
    const theme = isNodeCh ? CampaignEngine.getMapTheme(activeCh.id) : null;
    const chProg = isNodeCh ? CampaignEngine.getProgress(activeCh.id) : null;
    const nextNode = isNodeCh ? CampaignEngine.getNextNode(activeCh.id) : null;
    const nextNodeLabel = nextNode ? locCh.nodeLabel(nextNode.id, nextNode.label) : '';
    const totalNodes = (activeCh.nodes || []).length;
    const totalItems = (activeCh.hiddenItems || []).length;
    const zone = mapState.zone;
    const activeAmbush = zone === 'tallgrass' ? getAmbushZoneAt(mapState.x, mapState.y) : null;
    const encModeCfg = getEncounterModeCfg();
    const effEnc = (zone === 'hills' || zone === 'tallgrass') ? getEffectiveEncounterParams(zone) : null;

    if (DOM.mapHudTitle) {
      DOM.mapHudTitle.textContent = locCh.hudShort || (isNodeCh ? theme.hudShort : '蛇甘平原');
    }
    if (DOM.mapScreen && activeCh) {
      DOM.mapScreen.setAttribute('aria-label', `${locCh.mapTitle} Map`);
    }
    if (DOM.mapCanvas && activeCh) {
      DOM.mapCanvas.setAttribute('aria-label', `${locCh.mapTitle} Map`);
    }

    const roadEncText = encModeCfg.id === 'avoid'
      ? (pT.mapEncRoadAvoid || '大道免遇')
      : encModeCfg.id === 'lure'
        ? (pT.mapEncRoadLure || '大道・引敵中')
        : (pT.mapEncRoadNorm || '遇敵：中(9%)');
    const roadEncCls = encModeCfg.id === 'avoid' ? 'is-safe' : encModeCfg.id === 'lure' ? 'is-alert' : '';
    const ambushEncText = encModeCfg.id === 'avoid'
      ? (pT.mapEncAmbushAvoid || '伏兵帶・避敵(約3.6%)')
      : encModeCfg.id === 'lure'
        ? (pT.mapEncAmbushLure || '伏兵帶・速刷')
        : (pT.mapEncAmbushNorm || '遇敵：高');
    const ambushEncCls = encModeCfg.id === 'avoid' ? '' : 'is-alert';

    const campZoneText = curLang === 'zh' ? (isNodeCh ? theme.zoneCamp : '起點營地') : (pT.mapCh1Camp || 'Camp');
    const roadZoneText = curLang === 'zh' ? (isNodeCh ? theme.zoneRoad : '丘陵大道') : (pT.mapCh1Road || 'Road');
    const grassZoneText = curLang === 'zh'
      ? (activeAmbush ? activeAmbush.label : (isNodeCh ? '伏兵高危帶' : '草叢地帶'))
      : (pT.mapCh1Grass || 'Ambush');

    const zoneMeta = isNodeCh
      ? ({
          camp:      { text: campZoneText, cls: 'zone-camp',  enc: pT.mapSafeCamp || '安全區（可休整）', encCls: 'is-safe' },
          hills:     { text: roadZoneText, cls: 'zone-hills', enc: roadEncText, encCls: roadEncCls },
          tallgrass: { text: grassZoneText, cls: 'zone-grass', enc: ambushEncText, encCls: ambushEncCls },
          boss_gate: { text: pT.mapZoneGate || '戰役節點', cls: 'zone-boss',  enc: nextNode ? nextNodeLabel : locCh.clearTag, encCls: nextNode ? 'is-alert' : 'is-safe' }
        }[zone] || { text: locCh.mapTitle, cls: 'zone-hills', enc: roadEncText, encCls: '' })
      : ({
          camp:      { text: campZoneText, cls: 'zone-camp',  enc: pT.mapSafeCamp || '安全區（可休整）', encCls: 'is-safe' },
          hills:     { text: roadZoneText, cls: 'zone-hills', enc: roadEncText, encCls: roadEncCls },
          tallgrass: { text: grassZoneText, cls: 'zone-grass', enc: ambushEncText, encCls: ambushEncCls },
          boss_gate: { text: pT.mapCh1Gate || '終點隘口', cls: 'zone-boss',  enc: mapState.bossCleared ? (pT.mapCh1Cleared || '隘口已通關') : (pT.mapCh1Boss || '守將縛虎申'), encCls: mapState.bossCleared ? 'is-safe' : 'is-alert' }
        }[zone] || { text: locCh.mapTitle, cls: 'zone-hills', enc: roadEncText, encCls: '' });

    if (DOM.mapZoneTag) {
      DOM.mapZoneTag.textContent = zoneMeta.text;
      DOM.mapZoneTag.className = `hud-tag ${zoneMeta.cls}`;
    }

    const safeSec = Math.max(0, Math.ceil((mapState.safeUntilMs - now) / 1000));
    const stepUnit = curLang === 'en' ? 'st' : curLang === 'ko' ? '보' : curLang === 'ja' ? '歩' : '步';
    const safeText = safeSec > 0 && mapState.safeSteps > 0
      ? `${safeSec}s/${mapState.safeSteps}${stepUnit}`
      : safeSec > 0
        ? `${safeSec}s`
        : `${mapState.safeSteps}${stepUnit}`;
    const chMeta = CampaignEngine.getChapterMetaBadge(activeCh.id);
    const bossChallenge = CampaignEngine.getChapterBossChallengeState(activeCh.id, v2Prefs.difficulty);
    if (DOM.mapStatusTag) {
      if (safeSec > 0 || mapState.safeSteps > 0) {
        DOM.mapStatusTag.textContent = (pT.mapSafeBufFmt || '緩衝 {t}').replace('{t}', safeText);
        DOM.mapStatusTag.className = 'hud-tag safe-pill';
      } else if (isNodeCh) {
        if (chProg.cleared) {
          DOM.mapStatusTag.textContent = chMeta.statusTag || locCh.clearTag || theme.clearTag;
          DOM.mapStatusTag.className = `hud-tag boss-clear ${chMeta.statusCls || ''}`.trim();
        } else {
          DOM.mapStatusTag.textContent = (pT.mapNodeProgFmt || '節點 {c}/{t}')
            .replace('{c}', String(chProg.clearedNodes.length))
            .replace('{t}', String(totalNodes));
          DOM.mapStatusTag.className = 'hud-tag';
        }
      } else if (mapState.bossCleared) {
        DOM.mapStatusTag.textContent = chMeta.statusTag || pT.mapCh1ClearedShort || '隘口已克';
        DOM.mapStatusTag.className = `hud-tag boss-clear ${chMeta.statusCls || ''}`.trim();
      } else if (zone === 'camp') {
        DOM.mapStatusTag.textContent = pT.mapSafeZone || '安全區';
        DOM.mapStatusTag.className = 'hud-tag zone-camp';
      } else {
        DOM.mapStatusTag.textContent = (pT.mapWinsFmt || '勝場 {w}').replace('{w}', String(mapState.randomWins));
        DOM.mapStatusTag.className = 'hud-tag';
      }
    }

    if (DOM.btnMapToBattle) {
      const canResume = state.hasActiveBattle && getLiving(state.enemies).length > 0 && getLiving(state.allies).length > 0;
      const gateInfo = getDistanceToTargetGate();
      const deepT = getDeepText(curLang);
      if (!canResume && !bossChallenge.allowFight) {
        DOM.btnMapToBattle.textContent = curLang === 'en' ? 'Slain' : curLang === 'ja' ? '討伐済' : curLang === 'ko' ? '토벌완료' : '已討伐';
        DOM.btnMapToBattle.title = chMeta.statusTag;
      } else if (!canResume && bossChallenge.isDiffRematch) {
        DOM.btnMapToBattle.textContent = curLang === 'en' ? 'Mastery' : curLang === 'ja' ? '制覇戦' : curLang === 'ko' ? '제패전' : '制霸戰';
        DOM.btnMapToBattle.title = `${getDifficultyCfg().label}・${locCh.shortTitle}`;
      } else if (isNodeCh) {
        const isSteleNext = Boolean(nextNode && nextNode.type === 'puzzle' && nextNode.puzzleMode !== 'tactical_event');
        const isEventNext = Boolean(nextNode && nextNode.puzzleMode === 'tactical_event');
        const isRemoteBattle = Boolean(nextNode && !isSteleNext && nextNode.type !== 'rally' && gateInfo.isRemote);
        DOM.btnMapToBattle.textContent = curLang !== 'zh'
          ? (isEventNext
              ? (curLang === 'en' ? 'Event' : curLang === 'ja' ? '事件戦' : '이벤트')
              : (isRemoteBattle ? (curLang === 'en' ? 'Boss' : curLang === 'ja' ? '直戦' : '직전') : deepT.mapBattle))
          : (canResume
              ? '續戰'
              : nextNode
                ? (isSteleNext ? '機關' : isEventNext ? '事件戰' : nextNode.type === 'rally' ? '出村' : (isRemoteBattle ? '直攻關卡' : '攻關'))
                : '已討伐');
        DOM.btnMapToBattle.title = canResume
          ? (curLang === 'en' ? 'Resume active battle' : curLang === 'ja' ? '中断中の戦闘を再開' : curLang === 'ko' ? '진행 중인 전투 재개' : '切回未完戰局')
          : nextNode
            ? (isRemoteBattle
                ? (curLang === 'en'
                    ? `Jump straight to stage fight: ${nextNodeLabel} (${gateInfo.steps})`
                    : curLang === 'ja'
                      ? `移動を省いて拠点戦へ直行：${nextNodeLabel}（${gateInfo.steps}）`
                      : curLang === 'ko'
                        ? `행군을 생략하고 거점전 직행: ${nextNodeLabel} (${gateInfo.steps})`
                        : `略過行軍直攻節點戰：${nextNodeLabel}（${gateInfo.steps}）`)
                : nextNodeLabel)
            : locCh.shortTitle;
      } else {
        const isRemoteBoss = !mapState.bossCleared && gateInfo.isRemote;
        DOM.btnMapToBattle.textContent = curLang !== 'zh'
          ? (isRemoteBoss ? (curLang === 'en' ? 'Boss' : curLang === 'ja' ? '直攻BOSS' : 'BOSS직전') : deepT.mapBattle)
          : (canResume ? '續戰' : mapState.bossCleared ? '精銳' : (isRemoteBoss ? '直攻BOSS' : '迎戰'));
        DOM.btnMapToBattle.title = isRemoteBoss
          ? (curLang === 'en'
              ? `Jump straight to Ch.1 Boss fight (${locCh.title})`
              : curLang === 'ja'
                ? `移動を省いて第1章BOSSへ直行（${locCh.title}）`
                : curLang === 'ko'
                  ? `행군을 생략하고 제1장 BOSS전 직행 (${locCh.title})`
                  : `略過行軍直接迎戰本關 BOSS（${locCh.title}）`)
          : locCh.title;
      }
    }

    const chestCount = syncCh1ChestsToMapState().length;
    const totalChests = (MAP_CONFIG.chests || []).length;
    const leader = getMapLeaderUnit();
    const livingCount = getLiving(state.allies).length;
    const rank = getCurrentRank();
    const xpInfo = typeof getRankXpProgress === 'function' ? getRankXpProgress() : null;
    const locRank = getLocRankTitle(rank.lv, rank.title);
    if (DOM.mapObjectiveChip) {
      if (isNodeCh) {
        const nextNodeOrder = nextNode ? (nextNode.order || Math.min(totalNodes, chProg.clearedNodes.length + 1)) : totalNodes;
        DOM.mapObjectiveChip.textContent = nextNode
          ? (pT.mapObjNodeFmt || '下一站：{node}（第 {n}/{t} 關・暗寶 {f}/{a}）')
              .replace('{node}', nextNodeLabel)
              .replace('{n}', String(nextNodeOrder))
              .replace('{c}', String(chProg.clearedNodes.length))
              .replace('{t}', String(totalNodes))
              .replace('{f}', String(chProg.foundItems.length))
              .replace('{a}', String(totalItems))
          : `${chMeta.statusTag}・${pT.relics || '暗寶'} ${chProg.foundItems.length}/${totalItems}`;
      } else {
        DOM.mapObjectiveChip.textContent = mapState.bossCleared
          ? `${chMeta.statusTag}・${pT.relicSourceChest || '寶箱'} ${chestCount}/${totalChests}${bossChallenge.isElite ? '（可戰精銳）' : ''}`
          : (pT.mapObjCh1Fmt || '隘口：縛虎申（建議Lv.1・寶箱 {c}/{t}）')
              .replace('{c}', String(chestCount))
              .replace('{t}', String(totalChests));
      }
    }

    if (DOM.mapWarmupChip) {
      const wBuff = state.drillWarmupBuff && state.drillWarmupBuff.active ? state.drillWarmupBuff : null;
      if (wBuff) {
        const isScorch = wBuff.source === 'hangu_scorch' || String(wBuff.label || '').includes('焚塔');
        const isHoukenWard = wBuff.source === 'houken_ward' || String(wBuff.label || '').includes('破武');
        const isBaguaBreak = wBuff.source === 'bagua_break' || String(wBuff.label || '').includes('破陣先機');
        const mB = Number(wBuff.moraleBonus) || 0;
        const bB = Number(wBuff.bondBonus) || 0;
        const spB = Boolean(wBuff.spFull);
        const chipTxt = isHoukenWard
          ? (curLang === 'en' ? `⚡ Bushin Ward +${mB}M/+${bB}%G${spB ? '/SP' : ''}`
              : curLang === 'ja' ? `⚡ 破武余威 士+${mB}・気+${bB}%${spB ? '・SP満' : ''}`
                : curLang === 'ko' ? `⚡ 파무여위 사+${mB}·기+${bB}%${spB ? '·SP가득' : ''}`
                  : `⚡ 破武餘威｜士+${mB}・氣+${bB}%${spB ? '・SP滿' : ''}`)
          : isBaguaBreak
            ? (curLang === 'en' ? `🌀 Bagua Edge +${mB}M/+${bB}%G${spB ? '/SP' : ''}`
                : curLang === 'ja' ? `🌀 破陣先機 士+${mB}・気+${bB}%${spB ? '・SP満' : ''}`
                  : curLang === 'ko' ? `🌀 파진선기 사+${mB}·기+${bB}%${spB ? '·SP가득' : ''}`
                    : `🌀 破陣先機｜士+${mB}・氣+${bB}%${spB ? '・SP滿' : ''}`)
            : isScorch
              ? (curLang === 'en' ? `🔥 Scorch +${mB}M/+${bB}%G`
                  : curLang === 'ja' ? `🔥 焚塔余威 士+${mB}・気+${bB}%`
                    : curLang === 'ko' ? `🔥 분탑여위 사+${mB}·기+${bB}%`
                      : `🔥 焚塔餘威｜士+${mB}・氣+${bB}%`)
              : (curLang === 'en' ? `🔥 Warmup +${mB}M/+${bB}%G${spB ? '/SP' : ''}`
                  : curLang === 'ja' ? `🔥 演武加護 士+${mB}・気+${bB}%${spB ? '・SP満' : ''}`
                    : curLang === 'ko' ? `🔥 예열버프 사+${mB}·기+${bB}%${spB ? '·SP가득' : ''}`
                      : `🔥 熱身加持｜士+${mB}・氣+${bB}%${spB ? '・SP滿' : ''}`);
        const chipTip = isHoukenWard
          ? (curLang === 'en'
              ? `Bushin Breaker Ward active: Next main battle starts with +${mB} Morale, +${bB}% Bond Gauge${spB ? ', Full SP' : ''} (preserved across isolated Event Replays).`
              : curLang === 'ja'
                ? `破武余威が有効：次の本編戦闘で開戦士気 +${mB}・軍気 +${bB}%${spB ? '・SP全快' : ''}（イベント再演では消費されません）。`
                : curLang === 'ko'
                  ? `파무 여위 활성: 다음 본편 전투 개전 시 사기 +${mB} · 군기 +${bB}%${spB ? ' · SP 최대' : ''} (이벤트 재연 시 소모되지 않음).`
                  : `破武餘威生效中：下一場主線戰鬥開戰享士氣 +${mB}・軍氣 +${bB}%${spB ? '・SP全滿' : ''}（獨立演武／事件重演不會消耗）。`)
          : isBaguaBreak
            ? (curLang === 'en'
                ? `Bagua Break Edge active: Next main battle starts with +${mB} Morale, +${bB}% Bond Gauge${spB ? ', Full SP' : ''} (preserved across isolated Event Replays).`
                : curLang === 'ja'
                  ? `破陣先機が有効：次の本編戦闘で開戦士気 +${mB}・軍気 +${bB}%${spB ? '・SP全快' : ''}（イベント再演では消費されません）。`
                  : curLang === 'ko'
                    ? `파진 선기 활성: 다음 본편 전투 개전 시 사기 +${mB} · 군기 +${bB}%${spB ? ' · SP 최대' : ''} (이벤트 재연 시 소모되지 않음).`
                    : `破陣先機生效中：下一場主線戰鬥開戰享士氣 +${mB}・軍氣 +${bB}%${spB ? '・SP全滿' : ''}（獨立演武／事件重演不會消耗）。`)
            : isScorch
              ? (curLang === 'en'
                  ? `Hangu Scorch Afterglow active: Your next main battle starts with +${mB} Morale & +${bB}% Bond Gauge (preserved across isolated Event Replays).`
                  : curLang === 'ja'
                    ? `函谷焚塔余威が有効：次の本編戦闘で開戦士気 +${mB}・軍気 +${bB}%（イベント再演では消費されません）。`
                    : curLang === 'ko'
                      ? `함곡 분탑 여위 활성: 다음 본편 전투 개전 시 사기 +${mB} · 군기 +${bB}% (이벤트 재연 시 소모되지 않음).`
                      : `函谷焚塔餘威生效中：下一場主線戰鬥開戰即享士氣 +${mB}・軍氣 +${bB}%（獨立演武／事件重演不會消耗）。`)
              : (curLang === 'en'
                  ? `Next-battle Warmup Buff active: Starts with +${mB} Morale, +${bB}% Bond Gauge${spB ? ', Full SP' : ''}.`
                  : curLang === 'ja'
                    ? `次戦熱身加護が有効：開戦士気 +${mB}・軍気 +${bB}%${spB ? '・SP全快' : ''}。`
                    : curLang === 'ko'
                      ? `다음 전투 예열 버프 활성: 개전 사기 +${mB} · 군기 +${bB}%${spB ? ' · SP 최대' : ''}.`
                      : `下戰熱身加持生效中：下場主線戰鬥開戰享士氣 +${mB}・軍氣 +${bB}%${spB ? '・SP全滿' : ''}！`);
        DOM.mapWarmupChip.textContent = chipTxt;
        DOM.mapWarmupChip.title = chipTip;
        DOM.mapWarmupChip.classList.remove('hidden');
      } else {
        DOM.mapWarmupChip.textContent = '';
        DOM.mapWarmupChip.title = '';
        DOM.mapWarmupChip.classList.add('hidden');
      }
    }

    if (DOM.mapEncounterChip) {
      const isImminent = Boolean(
        !(safeSec > 0 || mapState.safeSteps > 0) &&
        effEnc && effEnc.enabled &&
        mapState.stepsInDanger >= Math.ceil(effEnc.pitySteps * 0.68)
      );
      if (safeSec > 0 || mapState.safeSteps > 0) {
        DOM.mapEncounterChip.textContent = (pT.mapSafeBufFmt || '緩衝 {t}').replace('{t}', safeText);
        DOM.mapEncounterChip.className = 'map-chip is-safe';
      } else if (isImminent) {
        DOM.mapEncounterChip.textContent = pT.mapAmbushWarn || '⚠ 伏兵逼近！';
        DOM.mapEncounterChip.className = 'map-chip is-imminent';
      } else {
        DOM.mapEncounterChip.textContent = zoneMeta.enc;
        DOM.mapEncounterChip.className = `map-chip ${zoneMeta.encCls}`;
      }
    }
    if (DOM.btnMapEncMode) {
      const encDeepT = getDeepText();
      DOM.btnMapEncMode.textContent = (encDeepT.encModes && encDeepT.encModes[encModeCfg.id]) || `${encModeCfg.icon} ${encModeCfg.label}`;
      DOM.btnMapEncMode.classList.toggle('is-lure', encModeCfg.id === 'lure');
      DOM.btnMapEncMode.classList.toggle('is-avoid', encModeCfg.id === 'avoid');
    }

    if (DOM.mapLeaderLabel && leader) {
      const locLeaderName = getLocCodex(leader.id).name || leader.name;
      const baseLeaderTxt = (pT.mapLeaderFmt || '領隊：{name}（Lv.{lv} {rank}）')
        .replace('{name}', locLeaderName)
        .replace('{lv}', String(rank.lv))
        .replace('{rank}', locRank);
      const xpSuffix = xpInfo && typeof formatXpProgressInline === 'function'
        ? `・${formatXpProgressInline(curLang, xpInfo)}`
        : '';
      DOM.mapLeaderLabel.textContent = `${baseLeaderTxt}${xpSuffix}`;
    }
    if (DOM.mapPartyCount) {
      const isCh0Count = Boolean(activeCh && activeCh.id === 'ch0');
      if (isCh0Count) {
        const joinedCnt = state.allies.length;
        const musterLbl = curLang === 'en' ? 'Muster' : curLang === 'ja' ? '集結' : curLang === 'ko' ? '집결' : '集結';
        DOM.mapPartyCount.textContent = livingCount < joinedCnt
          ? `${musterLbl} ${joinedCnt}/5 (${livingCount})`
          : `${musterLbl} ${joinedCnt}/5`;
      } else {
        DOM.mapPartyCount.textContent = (pT.mapPartyFmt || '隊 {a}/{t}')
          .replace('{a}', String(livingCount))
          .replace('{t}', String(state.allies.length));
      }
    }

    const frT = getFieldRecoveryText(curLang);
    const fallenCount = state.allies.filter((u) => u && u.hp <= 0).length;
    const pillNow = state.items.revive_pill || 0;
    const ratNow = state.items.rations || 0;

    if (DOM.mapPartyPips) {
      DOM.mapPartyPips.innerHTML = state.allies.map((u) => {
        const isDead = u.hp <= 0;
        const isHurt = !isDead && u.hp < u.maxHp;
        const isLeader = leader && u.id === leader.id;
        const isLow = !isDead && u.hp / u.maxHp <= 0.45;
        const cls = [
          isDead ? 'is-dead' : isLeader ? 'is-leader' : isLow ? 'is-low' : '',
          (isDead || isHurt) ? 'is-actionable' : ''
        ].filter(Boolean).join(' ');
        const pct = Math.round((u.hp / u.maxHp) * 100);
        const locUnitName = getLocCodex(u.id).name || u.name;
        const tip = isDead
          ? frT.pipDeadTip.replace('{name}', locUnitName).replace('{pill}', String(pillNow))
          : isHurt
            ? frT.pipHurtTip.replace('{name}', locUnitName).replace('{rat}', String(ratNow))
            : frT.pipFullTip.replace('{name}', locUnitName).replace('{hp}', String(u.hp)).replace('{maxHp}', String(u.maxHp));
        const safeTip = tip.replace(/"/g, '&quot;');
        const labelTxt = isDead ? `${locUnitName} ${pT.mapDeadShort || '休'}` : `${locUnitName} ${pct}%`;
        return `<button type="button" class="map-pip ${cls}" data-field-ally="${u.id}" title="${safeTip}" aria-label="${safeTip}">${labelTxt}</button>`;
      }).join('');
    }

    const isAutoNav = Boolean(mapRuntime.autoNavLabel && mapRuntime.moveTarget);
    const isMarchingCamp = Boolean(isAutoNav && mapRuntime.autoNavMode === 'camp');
    const needsHeal = needsCampRest();
    if (DOM.btnMapCampHeal) {
      DOM.btnMapCampHeal.classList.toggle('hidden', !needsHeal && !isMarchingCamp);
      DOM.btnMapCampHeal.classList.toggle('is-urgent', fallenCount > 0 && !isMarchingCamp);
      DOM.btnMapCampHeal.classList.toggle('is-marching', isMarchingCamp);
      if (isMarchingCamp) {
        DOM.btnMapCampHeal.textContent = frT.btnMarchStop;
        DOM.btnMapCampHeal.title = frT.btnMarchTip;
      } else if (needsHeal) {
        if (zone === 'camp') {
          DOM.btnMapCampHeal.textContent = fallenCount > 0 ? frT.btnCampRevive : frT.btnCampHeal;
          DOM.btnMapCampHeal.title = frT.btnCampTip;
        } else {
          DOM.btnMapCampHeal.textContent = fallenCount > 0 ? frT.btnMarchRevive : frT.btnMarchHeal;
          DOM.btnMapCampHeal.title = frT.btnMarchTip;
        }
      }
    }
    const chCleared = isCurrentChapterCleared();
    const mpUi = getMapPortalUiText(curLang);
    const unopenedList = getAvailableUnopenedChests();
    const unopenedCount = unopenedList.length;
    const nextCh = activeCh ? CampaignEngine.getNextChapter(activeCh.id) : null;
    const hasNextCh = Boolean(chCleared && nextCh && CampaignEngine.isChapterUnlocked(nextCh.id));
    if (DOM.btnMapAutoNav) {
      const isObjNav = Boolean(isAutoNav && !isMarchingCamp);
      DOM.btnMapAutoNav.classList.toggle('is-active', isObjNav);
      if (isObjNav) {
        DOM.btnMapAutoNav.textContent = curLang === 'en' ? '⏹ Stop' : curLang === 'ja' ? '⏹ 停止' : curLang === 'ko' ? '⏹ 정지' : '⏹ 停步';
      } else if (chCleared && unopenedCount > 0) {
        DOM.btnMapAutoNav.textContent = (mpUi.navChestsFmt || '🧭 尋箱({n})').replace('{n}', String(unopenedCount));
      } else if (chCleared) {
        DOM.btnMapAutoNav.textContent = mpUi.navPortal || '🚩 往出關口';
      } else {
        DOM.btnMapAutoNav.textContent = curLang === 'en' ? '🧭 Auto-Walk' : curLang === 'ja' ? '🧭 自動移動' : curLang === 'ko' ? '🧭 자동이동' : '🧭 導航';
      }
    }
    if (DOM.btnMapNextCh) {
      const isCh0Now = Boolean(activeCh && activeCh.id === 'ch0');
      DOM.btnMapNextCh.classList.toggle('hidden', !chCleared && !isCh0Now);
      if (isCh0Now) {
        const readyOut = state.allies.length >= 5 || CampaignEngine.isNodeCleared('ch0', 'ch0_kyokai');
        DOM.btnMapNextCh.classList.toggle('is-prologue-skip', !readyOut);
        DOM.btnMapNextCh.textContent = readyOut
          ? (curLang === 'en' ? '🚀 To Ch.1' : curLang === 'ja' ? '🚀 Ch.1へ' : curLang === 'ko' ? '🚀 Ch.1 출진' : '🚀 出村→Ch.1')
          : (curLang === 'en' ? '⏩ Skip→Ch.1' : curLang === 'ja' ? '⏩ スキップ→Ch.1' : curLang === 'ko' ? '⏩ 건너뛰기' : '⏩ 略過→Ch.1');
        DOM.btnMapNextCh.title = readyOut
          ? (curLang === 'en'
              ? 'All 5 heroes assembled! Depart Joto Village for Ch.1 Dakan Plains.'
              : curLang === 'ja'
                ? '5人集結完了！城戸村を出発して第1章・蛇甘平原へ進軍！'
                : curLang === 'ko'
                  ? '5인 집결 완료! 성호마을을 떠나 제1장 사감평원으로 출진합니다.'
                  : '飛信隊五人集結完成！立即出村直赴 Ch.1 蛇甘平原！')
          : (curLang === 'en'
              ? 'Veteran shortcut: skip Ch.0 muster & remaining starter EXP to jump straight into Ch.1 with 5 heroes.'
              : curLang === 'ja'
                ? '経験者向け：Ch.0 の集結戦と残りの起步軍功をスキップし、5人編成で Ch.1 へ直行します。'
                : curLang === 'ko'
                  ? '숙련자용: Ch.0 집결전과 남은 시작 EXP를 건너뛰고 5인 편대로 Ch.1에 바로 진입합니다.'
                  : '老手專用捷徑：略過新手村（Ch.0）集結與剩餘起步軍功，直接以 5 人滿編進入 Ch.1 蛇甘平原。');
      } else if (chCleared) {
        DOM.btnMapNextCh.classList.remove('is-prologue-skip');
        DOM.btnMapNextCh.textContent = hasNextCh
          ? (mpUi.btnNextChFmt || '🚀 前進 Ch.{n}').replace('{n}', String(nextCh.order))
          : (mpUi.btnAtlas || '🗺 天下輿圖');
        DOM.btnMapNextCh.title = curLang === 'en'
          ? 'Chapter cleared! Advance to the next chapter or open the World Atlas.'
          : curLang === 'ja'
            ? '本章制覇済み！次の章へ進軍、または天下輿図を開きます。'
            : curLang === 'ko'
              ? '본 장 제패 완료! 다음 장으로 진군하거나 천하여도를 엽니다.'
              : '本章已破！立即前進下一章或開啟天下輿圖';
      } else {
        DOM.btnMapNextCh.classList.remove('is-prologue-skip');
        DOM.btnMapNextCh.title = '';
      }
    }
    if (DOM.mapObjectiveChip) {
      DOM.mapObjectiveChip.classList.toggle('is-autonav', isAutoNav);
    }
    if (DOM.mapHintText) {
      DOM.mapHintText.classList.toggle('is-fallen-warn', fallenCount > 0);
      if (fallenCount > 0) {
        const fallenTpl = zone === 'camp' ? frT.hintFallenInCamp : frT.hintFallen;
        DOM.mapHintText.textContent = fallenTpl.replace('{n}', String(fallenCount));
      } else if (chCleared) {
        if (hasNextCh) {
          DOM.mapHintText.textContent = unopenedCount > 0
            ? (mpUi.hintClearedChestsFmt || '★ 本章已破！尚餘 {n} 箱暗寶可尋，或走進終點旗門／點「🚀 前進 Ch.{next}」出關')
                .replace('{n}', String(unopenedCount))
                .replace('{next}', String(nextCh.order))
            : (mpUi.hintClearedReadyFmt || '★ 本章全清！走進終點旗門或點「🚀 前進 Ch.{next}」進軍（按 M 開輿圖 / Esc 撤出）')
                .replace('{next}', String(nextCh.order));
        } else {
          DOM.mapHintText.textContent = mpUi.hintGrandClearedFmt || '★ 天下制霸！走進終點旗門或按 M／Esc 開啟「天下輿圖」自由轉戰各章';
        }
      } else if (isNodeCh) {
        DOM.mapHintText.textContent = nextNode
          ? (pT.mapHintNodeFmt || '隘口條件：依序破 1→{t} 節點（下關：{node}・建議 Lv.{lv}）')
              .replace('{t}', String(totalNodes))
              .replace('{node}', nextNodeLabel)
              .replace('{lv}', String(Math.max(1, Number(activeCh.order) || 1)))
          : (pT.mapHintNodeClrFmt || '★ {ch}已制霸・點左上標題可開「天下輿圖」切章')
              .replace('{ch}', locCh.shortTitle);
      } else {
        DOM.mapHintText.textContent = (pT.mapHintCh1Fmt || '隘口條件：擊敗東北縛虎申開啟後方金箱（寶箱 {c}/{t}）')
          .replace('{c}', String(chestCount))
          .replace('{t}', String(totalChests));
      }
    }

    // v39/v46/v51：桌機右欄充實情報卡（軍階 EXP 進度條＋章節節點進度＋暗寶雷達＋通關進軍下一章／輿圖／編隊快捷）
    const intelEl = DOM.mapIntelCard || document.getElementById('map-intel-card');
    if (intelEl && activeCh) {
      const chFoundIds = isNodeCh
        ? (chProg ? chProg.foundItems : [])
        : syncCh1ChestsToMapState();
      const totalAllRelics = (typeof getAllRelicStats === 'function')
        ? getAllRelicStats().foundCount
        : (v2Progress.foundItems ? v2Progress.foundItems.length : chFoundIds.length);
      const curXpVal = xpInfo ? xpInfo.xp : (v2Progress.xp || 0);
      const intelSig = `${curLang}|${activeCh.id}|${zone}|${encModeCfg.id}|${mapState.bossCleared}|${chCleared}|${hasNextCh ? nextCh.id : ''}|${chFoundIds.join(',')}|${chProg ? chProg.clearedNodes.join(',') : ''}|${totalAllRelics}|${curXpVal}`;
      if (intelEl.dataset.sig !== intelSig) {
        intelEl.dataset.sig = intelSig;
        const headTitle = curLang === 'en' ? '📜 Field Intel & Relics' : curLang === 'ja' ? '📜 戦役情報・暗宝レーダー' : curLang === 'ko' ? '📜 전역 정보 · 비보 레이더' : '📜 戰役情報・暗寶雷達';
        const totalBadge = activeCh.id === 'ch0'
          ? (curLang === 'en' ? `Squad ${state.allies.length}/5` : curLang === 'ja' ? `集結 ${state.allies.length}/5` : curLang === 'ko' ? `집결 ${state.allies.length}/5` : `集結 ${state.allies.length}/5`)
          : (curLang === 'en' ? `Relics ${chFoundIds.length}/${totalItems}` : curLang === 'ja' ? `暗宝 ${chFoundIds.length}/${totalItems}` : curLang === 'ko' ? `비보 ${chFoundIds.length}/${totalItems}` : `暗寶 ${chFoundIds.length}/${totalItems}`);
        const intelXpHtml = (xpInfo && typeof renderXpProgressBarHtml === 'function')
          ? `<div class="map-intel-xp" id="map-intel-xp">${renderXpProgressBarHtml(xpInfo, curLang)}</div>`
          : '';
        let nodesHtml = '';
        if (isNodeCh && Array.isArray(activeCh.nodes)) {
          nodesHtml = activeCh.nodes.map((n, idx) => {
            const done = chProg && chProg.clearedNodes.includes(n.id);
            const isNow = nextNode && nextNode.id === n.id;
            const nLbl = locCh.nodeLabel(n.id, n.label);
            return `<span class="map-intel-node ${done ? 'is-done' : isNow ? 'is-now' : ''}">${done ? '✓' : isNow ? '▸' : `${idx + 1}.`} ${nLbl}</span>`;
          }).join('');
        } else {
          const ch1Step1 = curLang === 'en' ? 'Base Camp' : curLang === 'ja' ? '起点陣地' : curLang === 'ko' ? '기점 영지' : '起點營地';
          const ch1Step2 = curLang === 'en' ? `Chests ${chestCount}/${totalChests}` : curLang === 'ja' ? `金箱 ${chestCount}/${totalChests}` : curLang === 'ko' ? `보물상자 ${chestCount}/${totalChests}` : `金寶箱 ${chestCount}/${totalChests}`;
          const ch1Step3 = curLang === 'en' ? 'NE Gate · Bakukoshin' : curLang === 'ja' ? '東北関所・縛虎申' : curLang === 'ko' ? '동북 관문 · 박호신' : '東北隘口・縛虎申';
          nodesHtml = `
            <span class="map-intel-node is-done">✓ ${ch1Step1}</span>
            <span class="map-intel-node ${chestCount >= totalChests ? 'is-done' : 'is-now'}">${chestCount >= totalChests ? '✓' : '▸'} ${ch1Step2}</span>
            <span class="map-intel-node ${mapState.bossCleared ? 'is-done' : 'is-now'}">${mapState.bossCleared ? '✓' : '⚔'} ${ch1Step3}</span>
          `;
        }
        const relicsHtml = (activeCh.hiddenItems || []).map((it) => {
          const found = chFoundIds.includes(it.id);
          const locR = typeof getLocRelic === 'function' ? getLocRelic(it, curLang) : { name: it.name, effect: it.effect || '' };
          return `
            <div class="map-intel-relic ${found ? 'is-found' : ''}">
              <span class="map-intel-relic-name">${found ? '◆' : '◇'} ${locR.name}</span>
              <span class="map-intel-relic-eff">${locR.effect}</span>
            </div>
          `;
        }).join('');
        const atlasBtnTxt = curLang === 'en' ? '🗺 World Atlas' : curLang === 'ja' ? '🗺 天下輿図' : curLang === 'ko' ? '🗺 천하여도' : '🗺 天下輿圖';
        const partyBtnTxt = curLang === 'en' ? '⚔ Squad & Gear' : curLang === 'ja' ? '⚔ 編隊・装備' : curLang === 'ko' ? '⚔ 편대·장비' : '⚔ 編隊與暗寶';
        const nextBtnHtml = hasNextCh
          ? `<button type="button" class="map-intel-btn is-next-ch" data-intel-action="next-ch">${(mpUi.intelNextChFmt || '🚀 前進 {ch}').replace('{ch}', getLocChapter(nextCh.id, curLang).shortTitle)}</button>`
          : '';
        intelEl.innerHTML = `
          <div class="map-intel-head">
            <span>${headTitle}</span>
            <span class="map-intel-badge">${totalBadge}</span>
          </div>
          ${intelXpHtml}
          <div class="map-intel-nodes">${nodesHtml}</div>
          <div class="map-intel-relics">${relicsHtml}</div>
          <div class="map-intel-actions">
            ${nextBtnHtml}
            <button type="button" class="map-intel-btn" data-intel-hub="campaign">${atlasBtnTxt}</button>
            <button type="button" class="map-intel-btn" data-intel-hub="squad">${partyBtnTxt}</button>
          </div>
        `;
        if (!intelEl.dataset.bound) {
          intelEl.dataset.bound = '1';
          intelEl.addEventListener('click', (e) => {
            const nextBtn = e.target.closest('button[data-intel-action="next-ch"]');
            if (nextBtn) {
              triggerQuickNextChapter();
              return;
            }
            const btn = e.target.closest('button[data-intel-hub]');
            if (!btn) return;
            RetroSFX.click();
            if (typeof CampHub !== 'undefined') CampHub.open(btn.dataset.intelHub);
          });
        }
      }
    }
  }

  function loop(nowMs) {
    mapRuntime.rafId = null;
    if (state.gamePhase !== 'map') return;
    const dt = mapRuntime.lastFrameMs ? Math.min(0.05, (nowMs - mapRuntime.lastFrameMs) / 1000) : 0.016;
    mapRuntime.lastFrameMs = nowMs;
    if (!document.hidden) {
      update(dt, nowMs);
      render(nowMs);
    }
    mapRuntime.rafId = requestAnimationFrame(loop);
  }

  function activate(announceText = '') {
    clearTimeout(mapRuntime.encounterTimer);
    mapRuntime.encounterTimer = null;
    mapRuntime.encounterLocked = false;
    mapRuntime.stepAccumPx = 0;
    portalCooldownUntilMs = Date.now() + 1200;
    if (DOM.mapPortalDialog && DOM.mapPortalDialog.open) {
      DOM.mapPortalDialog.close('');
    }
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    clearAutoNav(false);
    mapRuntime.pointerDown = false;
    mapRuntime.lastFrameMs = 0;
    mapRuntime.staticLayerDirty = true;
    mapState.zone = getZoneAt(mapState.x, mapState.y);

    initAmbientMotes();
    ensureSpritePool();
    resize();
    updateFollowers(0.016);
    syncMapUi(true);
    render(performance.now());
    if (announceText) showBanner(announceText, 2200);

    if (mapRuntime.rafId === null) {
      mapRuntime.rafId = requestAnimationFrame(loop);
    }
  }

  function deactivate() {
    if (mapRuntime.rafId !== null) {
      cancelAnimationFrame(mapRuntime.rafId);
      mapRuntime.rafId = null;
    }
    clearTimeout(mapRuntime.encounterTimer);
    mapRuntime.encounterTimer = null;
    mapRuntime.encounterLocked = false;
    if (DOM.mapEncounterFlash) DOM.mapEncounterFlash.classList.remove('active');
    if (typeof MapTutorial !== 'undefined') MapTutorial.hide();
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    clearAutoNav(false);
    mapRuntime.pointerDown = false;
    mapRuntime.isMoving = false;
    destroyBossDialogSprite();
    destroyTravelerDialogSprite();
    destroySpritePool();
    if (DOM.bossConfirmDialog && DOM.bossConfirmDialog.open) {
      DOM.bossConfirmDialog.close('');
    }
    if (DOM.travelerDialog && DOM.travelerDialog.open) {
      DOM.travelerDialog.close('');
    }
    if (DOM.mapPortalDialog && DOM.mapPortalDialog.open) {
      DOM.mapPortalDialog.close('');
    }
    if (DOM.puzzleDialog && DOM.puzzleDialog.open) {
      DOM.puzzleDialog.close('cancel');
    }
  }

  // 地圖 Pointer 點擊／拖曳移動、精簡方向鍵與 ResizeObserver 綁定
  function bindControls() {
    if (DOM.mapStage && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (state.gamePhase !== 'map') return;
        if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = null;
          if (state.gamePhase === 'map') resize();
        });
      });
      ro.observe(DOM.mapStage);
    }

    if (DOM.mapCanvas) {
      DOM.mapCanvas.addEventListener('pointerdown', (e) => {
        if (state.gamePhase !== 'map' || mapRuntime.encounterLocked) return;
        e.preventDefault();
        const worldPt = screenToWorld(e.clientX, e.clientY);
        // v62 P2-1：主動直接點擊地圖上已突破的戰役事件節點可隨時重演（路過／導航則不攔截）
        if (CampaignEngine.isNodeChapter() && !(DOM.bossConfirmDialog && DOM.bossConfirmDialog.open)) {
          const activeChTap = CampaignEngine.getActiveChapter();
          const tappedEvent = (activeChTap && activeChTap.nodes || []).find((nd) =>
            nd && nd.type === 'puzzle' && nd.puzzleMode === 'tactical_event' && nd.eventConfig
            && CampaignEngine.isNodeCleared(activeChTap.id, nd.id)
            && Math.hypot(worldPt.x - nd.x, worldPt.y - nd.y) <= 30
          );
          if (tappedEvent) {
            clearAutoNav(false);
            RetroSFX.target();
            openEventReplayConfirm(activeChTap, tappedEvent);
            return;
          }
        }
        clearAutoNav(true);
        mapRuntime.pointerDown = true;
        mapRuntime.moveTarget = worldPt;
        if (DOM.mapCanvas.setPointerCapture) {
          try { DOM.mapCanvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
      DOM.mapCanvas.addEventListener('pointermove', (e) => {
        if (!mapRuntime.pointerDown || state.gamePhase !== 'map') return;
        mapRuntime.moveTarget = screenToWorld(e.clientX, e.clientY);
      });
      const endPointer = () => { mapRuntime.pointerDown = false; };
      DOM.mapCanvas.addEventListener('pointerup', endPointer);
      DOM.mapCanvas.addEventListener('pointercancel', endPointer);
    }

    if (DOM.mapPartyPips) {
      DOM.mapPartyPips.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-field-ally]');
        if (!btn) return;
        e.stopPropagation();
        useFieldItemOnAlly(btn.dataset.fieldAlly);
      });
    }

    if (DOM.btnMapAutoNav) {
      DOM.btnMapAutoNav.addEventListener('click', (e) => {
        e.stopPropagation();
        autoNavigateToObjective('auto');
      });
    }

    if (DOM.btnMapNextCh) {
      DOM.btnMapNextCh.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerQuickNextChapter();
      });
    }

    if (DOM.mapObjectiveChip) {
      DOM.mapObjectiveChip.addEventListener('click', (e) => {
        e.stopPropagation();
        autoNavigateToObjective('main');
      });
    }

    if (DOM.btnMapEncMode) {
      DOM.btnMapEncMode.addEventListener('click', (e) => {
        e.stopPropagation();
        const order = ['normal', 'lure', 'avoid'];
        const idx = order.indexOf(v2Prefs.encounterMode);
        const next = order[(idx + 1) % order.length];
        RetroSFX.click();
        setEncounterMode(next, true);
      });
    }

    if (DOM.mapDpad) {
      const releaseBtn = (btn) => {
        if (!btn) return;
        mapRuntime.dpadDirs.delete(btn.dataset.dir);
        btn.classList.remove('is-pressed');
      };
      DOM.mapDpad.querySelectorAll('.dpad-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          if (state.gamePhase !== 'map') return;
          e.preventDefault();
          mapRuntime.dpadDirs.add(btn.dataset.dir);
          btn.classList.add('is-pressed');
          if (btn.setPointerCapture) {
            try { btn.setPointerCapture(e.pointerId); } catch (_) {}
          }
        });
        btn.addEventListener('pointerup', () => releaseBtn(btn));
        btn.addEventListener('pointercancel', () => releaseBtn(btn));
        btn.addEventListener('lostpointercapture', () => releaseBtn(btn));
      });
    }

    if (DOM.bossConfirmDialog) {
      DOM.bossConfirmDialog.addEventListener('close', () => {
        const choice = DOM.bossConfirmDialog.returnValue;
        DOM.bossConfirmDialog.returnValue = '';
        const nodeTarget = pendingChapterNode;
        pendingChapterNode = null;
        destroyBossDialogSprite();
        if (choice === 'fight') {
          RetroSFX.click();
          if (bossDialogMode === 'event_replay') {
            const activeChNow = CampaignEngine.getActiveChapter();
            if (nodeTarget && activeChNow && typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.launchEventReplay === 'function') {
              TacticalEventSystem.launchEventReplay(activeChNow.id, nodeTarget.id, 'map', 'map');
            }
          } else if (bossDialogMode === 'chapter_node') {
            if (nodeTarget) launchChapterNodeBattle(nodeTarget, 0);
          } else {
            launchBossGateBattle(bossDialogMode === 'elite');
          }
        } else if (state.gamePhase === 'map' && bossDialogMode === 'event_replay' && nodeTarget) {
          RetroSFX.click();
          eventReplayCooldownUntilMs = Date.now() + 3500;
          if (Math.hypot(mapState.x - nodeTarget.x, mapState.y - nodeTarget.y) <= 56) {
            stepBackFromNode(nodeTarget);
          }
          syncMapUi(true);
          const lCancel = MuseCopy.getLang();
          showBanner(
            lCancel === 'en' ? 'Event Replay postponed — revisit this monument or Camp -> Campaign anytime!'
              : lCancel === 'ja' ? 'イベント再演を見合わせました。いつでもこの拠点または陣営から再演できます！'
                : lCancel === 'ko' ? '이벤트 재연을 보류했습니다. 언제든 이 거점이나 진영에서 재연할 수 있습니다!'
                  : '暫緩事件重演，隨時可重踏此處或至軍營「🗺 戰役」再次演練！',
            1900
          );
        } else if (state.gamePhase === 'map' && bossDialogMode === 'chapter_node' && nodeTarget) {
          RetroSFX.click();
          if (Math.hypot(mapState.x - nodeTarget.x, mapState.y - nodeTarget.y) <= 56) {
            stepBackFromNode(nodeTarget);
          }
          syncMapUi(true);
          saveProgress(false);
          showBanner('暫緩攻關，可回營地休整或先查看戰役提示！', 1800);
        } else if (state.gamePhase === 'map' && bossDialogMode === 'boss') {
          RetroSFX.click();
          const nearGate = Math.hypot(mapState.x - MAP_CONFIG.bossGate.bossX, mapState.y - MAP_CONFIG.bossGate.bossY) <= MAP_CONFIG.bossGate.triggerRadius + 24;
          if (nearGate) {
            mapState.x = MAP_CONFIG.bossGate.retreatX;
            mapState.y = MAP_CONFIG.bossGate.retreatY;
            mapState.facing = -1;
            mapState.zone = getZoneAt(mapState.x, mapState.y);
            mapState.trail.unshift({ x: mapState.x, y: mapState.y, facing: -1 });
            if (mapState.trail.length > MAP_CONFIG.maxTrailPoints) mapState.trail.length = MAP_CONFIG.maxTrailPoints;
          }
          syncMapUi(true);
          saveProgress(false);
          showBanner('暫緩攻關，可繼續探索寶箱或回營地休整後再戰！', 1800);
        }
      });
    }

    if (DOM.travelerDialog) {
      DOM.travelerDialog.addEventListener('close', () => {
        const choice = DOM.travelerDialog.returnValue;
        DOM.travelerDialog.returnValue = '';
        const trav = pendingTraveler;
        pendingTraveler = null;
        destroyTravelerDialogSprite();
        if (choice === 'spar' && trav) {
          RetroSFX.click();
          launchTravelerSpar(trav);
        } else if (choice === 'study' && trav) {
          RetroSFX.click();
          applyTravelerStudy(trav);
        } else if (state.gamePhase === 'map' && trav) {
          RetroSFX.click();
          travelerCooldownUntilMs = Date.now() + 3500;
          if (Math.hypot(mapState.x - trav.x, mapState.y - trav.y) <= 44) {
            stepBackFromNode(trav);
          }
          showBanner(`與【${trav.name}】拱手暫別，隨時可再回來切磋或請益！`, 1800);
        }
      });
    }

    if (DOM.mapPortalDialog) {
      DOM.mapPortalDialog.addEventListener('close', () => {
        const rawChoice = DOM.mapPortalDialog.returnValue;
        DOM.mapPortalDialog.returnValue = '';
        const mode = activePortalMode;
        const nextChId = pendingPortalNextChId;
        const action = rawChoice === 'primary'
          ? portalPrimaryAction
          : rawChoice === 'secondary'
            ? portalSecondaryAction
            : rawChoice === 'tertiary'
              ? portalTertiaryAction
              : 'stay';
        activePortalMode = null;
        pendingPortalNextChId = null;

        if (state.gamePhase !== 'map') return;
        const ui = getMapPortalUiText();
        const activeCh = CampaignEngine.getActiveChapter();
        const sp = CampaignEngine.getMapSpawn(activeCh ? activeCh.id : undefined);

        const nudgeAwayIfOnPortal = () => {
          if (mode === 'camp_exit') {
            const ce = getCampExitPortal();
            if (ce && Math.hypot(mapState.x - ce.x, mapState.y - ce.y) <= ce.radius + 10) {
              nudgeAwayFromPoint(ce.x, ce.y, sp.x, sp.y, 40);
            }
            portalCooldownUntilMs = Date.now() + 2600;
          } else if (mode === 'advance') {
            const ap = getAdvancePortal();
            if (ap && Math.hypot(mapState.x - ap.x, mapState.y - ap.y) <= ap.radius + 10) {
              nudgeAwayFromPoint(ap.x, ap.y, sp.x, sp.y, 42);
            }
            portalCooldownUntilMs = Date.now() + 2600;
          } else {
            portalCooldownUntilMs = Date.now() + 600;
          }
        };

        if (action === 'depart_prologue') {
          RetroSFX.victory();
          const departNode = CampaignEngine.getNode('ch0', 'ch0_depart');
          completePrologue(false, { enterCh1Map: true, grantRallyXp: (departNode && departNode.prologueXp) || 15 });
        } else if (action === 'skip_prologue') {
          RetroSFX.click();
          completePrologue(true, { enterCh1Map: true, persistPref: true });
        } else if (action === 'advance' && nextChId) {
          RetroSFX.click();
          CampaignEngine.switchChapter(nextChId, { enterMap: true });
        } else if (action === 'hunt') {
          nudgeAwayIfOnPortal();
          RetroSFX.click();
          autoNavigateToObjective('auto');
        } else if (action === 'atlas') {
          nudgeAwayIfOnPortal();
          RetroSFX.click();
          if (typeof CampHub !== 'undefined') CampHub.open('campaign');
        } else if (action === 'squad') {
          nudgeAwayIfOnPortal();
          RetroSFX.click();
          if (typeof CampHub !== 'undefined') CampHub.open('squad');
        } else if (action === 'title') {
          RetroSFX.click();
          saveProgress(false, 'map');
          returnToTitle();
        } else {
          nudgeAwayIfOnPortal();
          RetroSFX.click();
          syncMapUi(true);
          if (mode === 'camp_exit') showBanner(ui.bannerCampStay, 2000);
          else if (mode === 'advance') showBanner(ui.bannerAdvanceStay, 2000);
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (state.gamePhase !== 'map') return;
      if (DOM.bossConfirmDialog && DOM.bossConfirmDialog.open) return;
      if (DOM.travelerDialog && DOM.travelerDialog.open) return;
      if (DOM.mapPortalDialog && DOM.mapPortalDialog.open) return;
      if (DOM.puzzleDialog && DOM.puzzleDialog.open) return;
      if (DOM.hubDialog && DOM.hubDialog.open) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        mapRuntime.keysDown.add(e.code);
      }
    });

    window.addEventListener('keyup', (e) => {
      mapRuntime.keysDown.delete(e.code);
    });

    window.addEventListener('blur', () => {
      mapRuntime.keysDown.clear();
      mapRuntime.dpadDirs.clear();
      mapRuntime.pointerDown = false;
    });
  }

  bindControls();

  return {
    activate,
    deactivate,
    resize,
    syncMapUi,
    needsCampRest,
    campRest,
    marchBackToCamp,
    useFieldItemOnAlly,
    getDistanceToTargetGate,
    getNextObjectivePoint,
    autoNavigateToObjective,
    clearAutoNav,
    openBossConfirm,
    openEliteConfirm,
    openChapterNodeConfirm,
    openEventReplayConfirm,
    setEventReplayCooldown,
    launchChapterNodeBattle,
    openCh8NodeConfirm: openChapterNodeConfirm,
    launchCh8NodeBattle: launchChapterNodeBattle,
    getActiveTraveler,
    openTravelerConfirm,
    launchTravelerSpar,
    getCampExitPortal,
    getAdvancePortal,
    openPortalDialog,
    triggerQuickNextChapter,
    stepBackFromNode,
    launchBossGateBattle,
    triggerRandomEncounter,
    getZoneAt,
    isInSafeBuffer,
    showBanner,
    bakeStaticLayer,
    getClimate: getChapterClimate
  };
})();

window[GAME_CONFIG.namespace].MapExplorer = MapExplorer;

// 通用章節兵符機關彈窗控制器（Ch.2–Ch.8 方位口訣推理解謎；沿用 4 層音效與 <=92dvh 原生 <dialog>）
const WuzhangPuzzle = (() => {
  const DIR_LABELS = { up: '▲', down: '▼', left: '◂', right: '▸' };
  const DIR_WORDS = { up: '北（上）', down: '南（下）', left: '西（左）', right: '東（右）' };
  let activeChapter = null;
  let activeNode = null;
  let inputs = [];
  let wrongCount = 0;
  let hintLevel = 0; // 0 = 僅顯示石碑殘文/謎題線索（不爆雷）, 1 = 顯示軍師推演線索, 2 = 顯示當前單步方位提示
  let solvedNow = false;
  let closeTimer = null;

  function getSequence() {
    return (activeNode && Array.isArray(activeNode.sequence) && activeNode.sequence.length > 0)
      ? activeNode.sequence
      : ['up', 'up', 'down', 'right'];
  }

  function render() {
    const seq = getSequence();
    const ch = activeChapter || CampaignEngine.getActiveChapter();
    const isKid = v2Prefs.difficulty === 'kid';
    const nextExpected = !solvedNow ? seq[inputs.length] : null;
    if (DOM.puzzleDialogTitle) {
      DOM.puzzleDialogTitle.textContent = (activeNode && activeNode.puzzleTitle)
        || `⚡ ${ch.shortTitle}・${activeNode ? activeNode.label : '破陣機關'}`;
    }
    if (DOM.puzzleStepTag) DOM.puzzleStepTag.textContent = `${inputs.length} / ${seq.length}`;
    if (DOM.puzzleHintText) {
      const riddle = ch.puzzleHint.riddleHint
        || ch.puzzleHint.clueHint
        || `石碑刻著四道古陣銘文（上北・下南・左西・右東），請推敲並輸入 ${seq.length} 步方位。`;
      if (solvedNow) {
        DOM.puzzleHintText.textContent = `✓ 已破解：${ch.puzzleHint.shortHint || riddle}`;
      } else if (hintLevel === 0) {
        DOM.puzzleHintText.textContent = `${riddle}（需要提示可按右上方「💡 軍師線索」）`;
      } else if (hintLevel === 1) {
        const firstTwo = seq.slice(0, Math.min(2, seq.length)).map((d) => DIR_WORDS[d] || d).join(' → ');
        DOM.puzzleHintText.textContent = `💡 軍師線索：起手兩步為「${firstTwo}」，其餘 ${Math.max(0, seq.length - 2)} 步請依石碑方向順勢推敲（再按一次可逐格揭示）。`;
      } else {
        const stepWord = nextExpected ? DIR_WORDS[nextExpected] : '—';
        DOM.puzzleHintText.textContent = `🔓 單步提示：第 ${inputs.length + 1} 步朝「${stepWord}」方向（上北・下南・左西・右東）！`;
      }
    }
    if (DOM.btnPuzzleReveal) {
      DOM.btnPuzzleReveal.disabled = solvedNow;
      DOM.btnPuzzleReveal.textContent = hintLevel === 0
        ? '💡 軍師線索'
        : hintLevel === 1
          ? '🔓 揭示下一步'
          : `🔓 第${Math.min(seq.length, inputs.length + 1)}步提示`;
    }
    if (DOM.puzzleSlots) {
      DOM.puzzleSlots.innerHTML = seq.map((_, idx) => {
        const val = inputs[idx];
        return `<div class="puzzle-slot ${val ? 'is-filled' : ''}">${val ? DIR_LABELS[val] : (idx + 1)}</div>`;
      }).join('');
    }
    if (DOM.puzzlePad) {
      const allowGlow = Boolean(!solvedNow && nextExpected && (hintLevel >= 2 || (isKid && wrongCount >= 1)));
      DOM.puzzlePad.querySelectorAll('.puzzle-dir-btn').forEach((btn) => {
        btn.classList.toggle('is-hint-glow', Boolean(allowGlow && btn.dataset.pdir === nextExpected));
        btn.disabled = solvedNow;
      });
    }
  }

  function revealNextHint() {
    if (solvedNow || !activeNode) return hintLevel;
    RetroSFX.click();
    hintLevel = Math.min(2, hintLevel + 1);
    render();
    return hintLevel;
  }

  if (DOM.btnPuzzleReveal) {
    DOM.btnPuzzleReveal.addEventListener('click', revealNextHint);
  }

  function open(node = null) {
    if (!DOM.puzzleDialog) return;
    if (node && node.puzzleMode === 'tactical_event') {
      if (typeof MapExplorer !== 'undefined' && typeof MapExplorer.openChapterNodeConfirm === 'function') {
        MapExplorer.openChapterNodeConfirm(node);
      }
      return;
    }
    const ch = CampaignEngine.getActiveChapter();
    const defaultPuzzle = (ch.nodes || []).find((n) => n.type === 'puzzle' && n.puzzleMode !== 'tactical_event') || CampaignEngine.getNode('ch2', 'mayang_beacon');
    activeNode = node || defaultPuzzle;
    activeChapter = (activeNode && (ch.nodes || []).some((n) => n.id === activeNode.id))
      ? ch
      : (CAMPAIGN_CHAPTERS.find((c) => (c.nodes || []).some((n) => activeNode && n.id === activeNode.id)) || ch);
    inputs = [];
    wrongCount = 0;
    hintLevel = 0;
    solvedNow = false;
    clearTimeout(closeTimer);
    mapRuntime.moveTarget = null;
    mapRuntime.keysDown.clear();
    mapRuntime.dpadDirs.clear();
    mapRuntime.isMoving = false;
    if (DOM.puzzleStatus) {
      DOM.puzzleStatus.textContent = `請查勘石碑銘文（上北・下南・左西・右東），推敲 ${getSequence().length} 步啟動【${activeNode ? activeNode.label : '機關'}】！`;
      DOM.puzzleStatus.style.color = 'var(--accent-green)';
    }
    render();
    if (!DOM.puzzleDialog.open) {
      DOM.puzzleDialog.returnValue = '';
      DOM.puzzleDialog.showModal();
    }
  }

  function pressDir(dir) {
    if (!activeNode || solvedNow || !DIR_LABELS[dir]) return false;
    const seq = getSequence();
    const expected = seq[inputs.length];
    const ch = activeChapter || CampaignEngine.getActiveChapter();
    const isKid = v2Prefs.difficulty === 'kid' || v2Prefs.kidHelper;
    if (dir === expected) {
      inputs.push(dir);
      if (inputs.length >= seq.length) {
        solvedNow = true;
        triggerHaptic([20, 35, 50]);
        const alreadySolved = CampaignEngine.isNodeCleared(ch.id, activeNode.id);
        const linkedChest = (ch.mapChests || []).find((mc) => mc.id === activeNode.rewardItemId);
        CampaignEngine.markNodeCleared(ch.id, activeNode.id, {
          solvedPuzzle: true,
          rewardItemId: linkedChest ? null : (activeNode.rewardItemId || null)
        });
        if (!alreadySolved) {
          if (!linkedChest) {
            CampaignEngine.applyNodeReward(activeNode);
          } else {
            state.sp = state.maxSp;
            state.allies.forEach((u) => { if (u.hp > 0) adjustMorale(u, 10); });
            RetroSFX.letter();
          }
          grantPartyXp(activeNode.rewardAmount || 75);
        } else {
          RetroSFX.letter();
        }
        saveV2Meta();
        saveProgress(false, 'map');
        const alreadyPicked = Boolean(linkedChest && CampaignEngine.getProgress(ch.id).foundItems.includes(linkedChest.id));
        const rewardText = linkedChest && !alreadyPicked
          ? `✨ 破關信物點【${linkedChest.name}】已於地圖顯現，快去踩點開啟！（SP 全滿・軍功 +${activeNode.rewardAmount || 75}）`
          : (activeNode.rewardDesc || `【${activeNode.label}】已解開！`);
        if (DOM.puzzleStatus) {
          DOM.puzzleStatus.textContent = `✅ 機關啟動！${rewardText}`;
          DOM.puzzleStatus.style.color = 'var(--accent-gold)';
        }
        render();
        MapExplorer.syncMapUi(true);
        const nextNd = CampaignEngine.getNextNode(ch.id);
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
          if (DOM.puzzleDialog && DOM.puzzleDialog.open) DOM.puzzleDialog.close('solved');
          const bannerMsg = linkedChest && !alreadyPicked
            ? `✨ 機關破解！破關信物點【${linkedChest.name}】已在【${ch.mapTitle}】發光顯現！`
            : `⚡ 【${activeNode.label}】破解成功！${nextNd ? `下一目標：${nextNd.label}` : ''}`;
          MapExplorer.showBanner(bannerMsg, 3200);
        }, 380);
        return true;
      }
      RetroSFX.click();
      if (DOM.puzzleStatus) {
        DOM.puzzleStatus.textContent = `機關共鳴（${inputs.length}/${seq.length}）…繼續推敲下一步方位！`;
        DOM.puzzleStatus.style.color = 'var(--accent-cyan)';
      }
      render();
      return true;
    }
    // 錯誤輸入：重設進度但不直接爆雷全解，連錯 2 次後由軍師給單步方位提示
    const failedStepNum = inputs.length + 1;
    wrongCount += 1;
    inputs = [];
    RetroSFX.debuff();
    triggerHaptic(35);
    if (DOM.puzzleStatus) {
      DOM.puzzleStatus.textContent = (wrongCount >= 2 || isKid)
        ? `💡 軍師提示：第 ${failedStepNum} 步要朝「${DIR_WORDS[expected]}」方向！請從第 1 步重新輸入！`
        : `⚠ 第 ${failedStepNum} 步方位不符！請對照「上北・下南・左西・右東」重讀口訣再試！`;
      DOM.puzzleStatus.style.color = '#ff9898';
    }
    render();
    return false;
  }

  if (DOM.puzzlePad) {
    DOM.puzzlePad.addEventListener('click', (e) => {
      const btn = e.target.closest('.puzzle-dir-btn');
      if (!btn || btn.disabled) return;
      pressDir(btn.dataset.pdir);
    });
  }

  if (DOM.puzzleDialog) {
    DOM.puzzleDialog.addEventListener('close', () => {
      clearTimeout(closeTimer);
      const wasSolved = solvedNow || DOM.puzzleDialog.returnValue === 'solved';
      const nd = activeNode;
      DOM.puzzleDialog.returnValue = '';
      if (!wasSolved && state.gamePhase === 'map' && nd) {
        MapExplorer.stepBackFromNode(nd);
        MapExplorer.syncMapUi(true);
        saveProgress(false, 'map');
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!DOM.puzzleDialog || !DOM.puzzleDialog.open || solvedNow) return;
    const mapKey = {
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right'
    };
    if (mapKey[e.code]) {
      e.preventDefault();
      pressDir(mapKey[e.code]);
    }
  });

  return {
    open,
    pressDir,
    getState: () => ({
      open: Boolean(DOM.puzzleDialog && DOM.puzzleDialog.open),
      chapterId: activeChapter ? activeChapter.id : null,
      nodeId: activeNode ? activeNode.id : null,
      inputs: inputs.slice(),
      solvedNow
    })
  };
})();
window[GAME_CONFIG.namespace].WuzhangPuzzle = WuzhangPuzzle;
window[GAME_CONFIG.namespace].ChapterPuzzle = WuzhangPuzzle;

/* =======================================================================
   十之三、FC 紅白機逐字對話框（附武將頭像、音色嗶聲、兒童注音白話輔助）
   ======================================================================= */
const FCDialogue = (() => {
  let queue = [];
  let current = null;
  let charIdx = 0;
  let timer = null;
  let portraitSprite = null;
  let onFinishCallback = null;

  function destroyPortrait() {
    if (portraitSprite) { portraitSprite.destroy(); portraitSprite = null; }
  }

  function computeFurigana(text) {
    if (MuseCopy.getLang() !== 'zh') return '';
    if (!v2Prefs.kidHelper && v2Prefs.difficulty !== 'kid') return '';
    const notes = [];
    V2_CONFIG.furiganaHints.forEach(([term, hint]) => {
      if (text.includes(term)) notes.push(hint);
    });
    return notes.length > 0 ? `📖 小提示：${notes.join('・')}` : '';
  }

  function showCurrent() {
    if (!current || !DOM.fcDialogueBar) { close(false); return; }
    const preset = allyRosterPresets[current.speaker] || enemyRosterPresets[current.speaker] || allyRosterPresets.shin;
    const pT = getPText();
    const curLang = MuseCopy.getLang();
    const locSpk = getLocCodex(current.speaker || preset.id);
    const spkName = locSpk.name || preset.name;
    const spkRole = curLang === 'zh' ? preset.title : (locSpk.role || preset.title);
    DOM.fcDlgSpeaker.textContent = curLang === 'en' ? `${spkName} (${spkRole})` : `${spkName}（${spkRole}）`;
    if (DOM.btnFcDlgSkip) DOM.btnFcDlgSkip.textContent = pT.dlgSkip || '跳過 ⏭';
    const hint = computeFurigana(current.text);
    if (hint) {
      DOM.fcDlgFurigana.textContent = hint;
      DOM.fcDlgFurigana.classList.remove('hidden');
    } else {
      DOM.fcDlgFurigana.classList.add('hidden');
    }

    destroyPortrait();
    if (DOM.fcDlgPortrait) {
      portraitSprite = new ShinVoxelSprite(DOM.fcDlgPortrait, {
        characterId: preset.id,
        preset,
        size: 58,
        autoSize: false,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 2.2,
        maxBackingPx: 140,
        fpsLimit: 20
      });
    }

    DOM.fcDialogueBar.classList.remove('hidden');
    charIdx = 0;
    DOM.fcDlgText.textContent = '';
    DOM.fcDlgNext.textContent = '…';
    clearInterval(timer);

    const nextLabel = pT.dlgNext || '▼ 下一句';
    const closeLabel = pT.dlgClose || '▼ 關閉';

    if (prefersReducedMotion()) {
      charIdx = current.text.length;
      DOM.fcDlgText.textContent = current.text;
      DOM.fcDlgNext.textContent = queue.length > 0 ? nextLabel : closeLabel;
      return;
    }

    timer = setInterval(() => {
      if (!current) { clearInterval(timer); return; }
      charIdx += 1;
      DOM.fcDlgText.textContent = current.text.slice(0, charIdx);
      if (charIdx % 2 === 1 && !/[，。！？…（）、\s]/.test(current.text[charIdx - 1] || '')) {
        RetroSFX.voiceBlip(current.speaker);
      }
      if (charIdx >= current.text.length) {
        clearInterval(timer);
        timer = null;
        DOM.fcDlgNext.textContent = queue.length > 0 ? nextLabel : closeLabel;
      }
    }, 32);
  }

  function enqueue(lines, options = {}) {
    if (!Array.isArray(lines) || lines.length === 0) return;
    if (options && typeof options.onFinish === 'function') {
      onFinishCallback = options.onFinish;
    }
    queue = queue.concat(lines);
    if (!current) {
      current = queue.shift();
      showCurrent();
    }
  }

  function advance() {
    if (!current) return;
    const pT = getPText();
    if (charIdx < current.text.length) {
      clearInterval(timer);
      timer = null;
      charIdx = current.text.length;
      DOM.fcDlgText.textContent = current.text;
      DOM.fcDlgNext.textContent = queue.length > 0 ? (pT.dlgNext || '▼ 下一句') : (pT.dlgClose || '▼ 關閉');
      return;
    }
    RetroSFX.click();
    if (queue.length > 0) {
      current = queue.shift();
      showCurrent();
    } else {
      close(true);
    }
  }

  function close(runCallback = false) {
    clearInterval(timer);
    timer = null;
    queue = [];
    current = null;
    destroyPortrait();
    if (DOM.fcDialogueBar) DOM.fcDialogueBar.classList.add('hidden');
    const cb = onFinishCallback;
    onFinishCallback = null;
    if (runCallback && typeof cb === 'function') cb();
  }

  if (DOM.fcDialogueBar) {
    DOM.fcDialogueBar.addEventListener('click', (e) => {
      if (e.target.closest('#btn-fc-dlg-skip')) return;
      advance();
    });
  }
  if (DOM.btnFcDlgSkip) {
    DOM.btnFcDlgSkip.addEventListener('click', (e) => {
      e.stopPropagation();
      RetroSFX.click();
      close(true);
    });
  }

  return { enqueue, advance, close, isOpen: () => Boolean(current) };
})();

/* =======================================================================
   十之四、懷舊密碼編解碼、秘技解鎖王騎、軍營圖鑑／貼紙／設定／說明書彈窗
   ======================================================================= */
const FX2_RECRUIT_IDS = ['sosui', 'gakurai', 'naki'];
const FX2_ALLY_IDS = ['shin', 'kyokai', 'en', 'bihei', 'suugen', 'sosui', 'gakurai', 'naki'];
const FX2_STRAT_IDS = ['karyoten', 'kyokai', 'sosui', 'ouki'];
const FX2_SEAL_IDS = ['breaker', 'tactician', 'ironwall'];
const FX2_PROMO_IDS = ['vanguard', 'iron_shield', 'tactician'];
const FX2_RELIC_IDS = [
  'chest_rations', 'chest_steed', 'chest_bronze_blade', 'chest_ouki_scroll',
  'ch2_bracer', 'ch2_tally', 'ch2_steed_charm',
  'ch3_spear', 'ch3_scroll', 'ch3_ration_pack',
  'ch4_shield', 'ch4_drum', 'ch4_powder',
  'ch5_quiver', 'ch5_tally', 'ch5_elixir',
  'ch6_banner', 'ch6_charm', 'ch6_blade',
  'ch7_jade', 'ch7_tome', 'ch7_sword',
  'ch8_jinxian', 'ch8_thunder', 'ch8_fulong'
];
const FX2_SIX_GENERALS_IDS = ['trial_zhao_heavens', 'trial_coalition_wall', 'trial_supreme_duo'];

function fx2Checksum4(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 1679616).toString(36).padStart(4, '0').toUpperCase();
}

function fx2ToBase64Url(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fx2FromBase64Url(b64u) {
  const std = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = std.length % 4 === 0 ? '' : '='.repeat(4 - (std.length % 4));
  return atob(std + pad);
}

function fx2ChapterMask(ids) {
  const set = new Set(Array.isArray(ids) ? ids : []);
  return CAMPAIGN_CHAPTERS.reduce((acc, ch, i) => (set.has(ch.id) ? acc | (1 << i) : acc), 0);
}

function fx2ChaptersFromMask(mask) {
  const m = Number(mask) || 0;
  return CAMPAIGN_CHAPTERS.filter((_, i) => Boolean(m & (1 << i))).map((ch) => ch.id);
}

function encodeRetroShortTag() {
  const mask = V2_CONFIG.stickers.reduce((acc, s, i) => (v2Progress.stickers.includes(s.id) ? acc | (1 << i) : acc), 0);
  const flags = (v2Progress.oukiUnlocked ? 1 : 0) | (v2Progress.speedBoots ? 2 : 0) | (mapState.bossCleared ? 4 : 0) | (v2Progress.eliteCleared ? 8 : 0);
  const raw = [
    (v2Progress.xp || 0).toString(36),
    (v2Progress.totalWins || 0).toString(36),
    (v2Progress.duelWinsTotal || 0).toString(36),
    mask.toString(36),
    flags.toString(36),
    (v2Progress.strBonusChest || 0).toString(36)
  ].join('-');
  let sum = 0;
  for (let i = 0; i < raw.length; i += 1) sum = (sum * 31 + raw.charCodeAt(i)) % 1296;
  return `FX-${raw}-${sum.toString(36).padStart(2, '0')}`.toUpperCase();
}

function encodeRetroPassword() {
  reconcileLegacyRelicsAndUnlocks();
  const std = v2Progress.standardStats || { wins: 0, duelWins: 0, chaptersCleared: [] };
  const bon = v2Progress.bonusStats || { wins: 0, duelWins: 0, chaptersCleared: [] };
  const stickerMask = V2_CONFIG.stickers.reduce((acc, s, i) => (v2Progress.stickers.includes(s.id) ? acc | (1 << i) : acc), 0);
  const proInProgress = isPrologueIncomplete(v2Progress);
  const proUnlocked = (v2Progress.prologue && Array.isArray(v2Progress.prologue.unlockedIds)) ? v2Progress.prologue.unlockedIds : [];
  const flags = (v2Progress.oukiUnlocked ? 1 : 0)
    | (v2Progress.speedBoots ? 2 : 0)
    | (mapState.bossCleared ? 4 : 0)
    | (v2Progress.eliteCleared ? 8 : 0)
    | (v2Progress.pvpPlayed ? 16 : 0)
    | (v2Progress.usedEasterEgg ? 32 : 0)
    | (proInProgress ? 64 : 0)
    | (proInProgress && proUnlocked.includes('en') ? 128 : 0)
    | (proInProgress && proUnlocked.includes('suugen') ? 256 : 0)
    | (proInProgress && proUnlocked.includes('kyokai') ? 512 : 0);
  const activeChIdx = Math.max(0, CAMPAIGN_CHAPTERS.findIndex((c) => c.id === campaignState.activeChapterId));
  const chaptersPacked = CAMPAIGN_CHAPTERS.map((ch) => {
    const p = CampaignEngine.getProgress(ch.id);
    const d = normalizeClearsByDiff(p.clearsByDiff, p.cleared);
    const diffMask = (d.kid ? 1 : 0) | (d.normal ? 2 : 0) | (d.hard ? 4 : 0) | (p.cleared ? 8 : 0);
    const nodes = ch.nodes || [];
    const nodeMask = nodes.reduce((acc, nd, i) => ((p.clearedNodes || []).includes(nd.id) ? acc | (1 << i) : acc), 0);
    const puzNodes = nodes.filter((nd) => nd.type === 'puzzle');
    const puzMask = puzNodes.reduce((acc, nd, i) => ((p.solvedPuzzles || []).includes(nd.id) ? acc | (1 << i) : acc), 0);
    const items = ch.hiddenItems || [];
    const itemMask = items.reduce((acc, it, i) => ((p.foundItems || []).includes(it.id) ? acc | (1 << i) : acc), 0);
    return diffMask | (nodeMask << 4) | (puzMask << 9) | (itemMask << 11);
  });
  const recruitMask = FX2_RECRUIT_IDS.reduce((acc, id, i) => ((v2Progress.recruitedAllies || []).includes(id) ? acc | (1 << i) : acc), 0);
  const squadIdxList = (v2Progress.activeSquadIds || ['shin', 'kyokai', 'en', 'bihei', 'suugen'])
    .map((id) => FX2_ALLY_IDS.indexOf(id))
    .filter((idx) => idx >= 0);
  const stratIdx = Math.max(0, FX2_STRAT_IDS.indexOf(v2Progress.strategistId || 'karyoten'));
  const sealIdx = Math.max(0, FX2_SEAL_IDS.indexOf(v2Progress.warSealId || 'breaker'));
  const promoIdx = FX2_PROMO_IDS.indexOf(v2Progress.promotionBranch || '');
  const bonds = normalizeBondRelations(v2Progress.bondRelations);
  const hs = normalizeHardSeals(v2Progress.hardSeals);
  const titleDefs = V2_CONFIG.titles || [];
  const unlockedTitles = (v2Progress.titles && Array.isArray(v2Progress.titles.unlocked)) ? v2Progress.titles.unlocked : [];
  const titleMask = titleDefs.reduce((acc, t, i) => (unlockedTitles.includes(t.id) ? acc | (1 << i) : acc), 0);
  const eqTitleIdx = (v2Progress.titles && v2Progress.titles.equipped)
    ? titleDefs.findIndex((t) => t.id === v2Progress.titles.equipped)
    : -1;

  const payload = [
    2,
    Math.max(0, Math.floor(Number(v2Progress.xp) || 0)),
    Math.max(0, Math.floor(Number(v2Progress.totalWins) || 0)),
    Math.max(0, Math.floor(Number(v2Progress.duelWinsTotal) || 0)),
    Math.max(0, Math.floor(Number(v2Progress.winStreak) || 0)),
    Math.max(0, Math.floor(Number(std.wins) || 0)),
    Math.max(0, Math.floor(Number(std.duelWins) || 0)),
    fx2ChapterMask(std.chaptersCleared),
    Math.max(0, Math.floor(Number(bon.wins) || 0)),
    Math.max(0, Math.floor(Number(bon.duelWins) || 0)),
    fx2ChapterMask(bon.chaptersCleared),
    stickerMask,
    flags,
    Math.max(0, Math.floor(Number(v2Progress.strBonusChest) || 0)),
    activeChIdx,
    chaptersPacked,
    recruitMask,
    squadIdxList,
    stratIdx,
    sealIdx,
    promoIdx,
    [bonds.shin_kyokai, bonds.shin_ten, bonds.en_suugen],
    [fx2ChapterMask(hs.manual), fx2ChapterMask(hs.flawless)],
    [titleMask, eqTitleIdx],
    [
      Math.max(0, Math.floor(Number(v2Progress.flawlessWins) || 0)),
      Math.max(0, Math.floor(Number(v2Progress.bondComboUses) || 0)),
      Math.max(0, Math.floor(Number(v2Progress.interruptCount) || 0)),
      Math.max(0, Math.floor(Number(v2Progress.mvpCount) || 0))
    ],
    (Array.isArray(v2Progress.masterRelicIds) ? v2Progress.masterRelicIds : [])
      .map((rid) => FX2_RELIC_IDS.indexOf(rid))
      .filter((idx) => idx >= 0)
      .slice(0, GAME_CONFIG.relicMasterMaxSlots || 2),
    FX2_SIX_GENERALS_IDS.reduce((acc, id, i) => ((v2Progress.sixGeneralsCleared || []).includes(id) ? acc | (1 << i) : acc), 0)
  ];
  const encoded = fx2ToBase64Url(JSON.stringify(payload));
  const chk = fx2Checksum4(encoded);
  return `FX2-${encoded}-${chk}`;
}

function fx2RankForXp(xpVal) {
  const xpNum = Math.max(0, Math.floor(Number(xpVal) || 0));
  let cur = (V2_CONFIG.ranks && V2_CONFIG.ranks[0]) || { lv: 1, title: '伍長' };
  const ranks = V2_CONFIG.ranks || [];
  for (let i = 0; i < ranks.length; i += 1) {
    if (xpNum >= ranks[i].xp) cur = ranks[i];
  }
  return cur;
}

function previewRetroPassword(inputStr) {
  const rawTrim = String(inputStr || '').trim();
  if (!rawTrim) return { ok: false, msg: '請先貼上完整的 FX2- 或 FX- 軍令密碼。' };

  if (/^FX2-/i.test(rawTrim)) {
    const rest = rawTrim.slice(4);
    const lastDash = rest.lastIndexOf('-');
    if (lastDash <= 0) return { ok: false, msg: 'FX2 密碼格式不完整，請確認包含結尾校驗碼。' };
    const encoded = rest.slice(0, lastDash);
    const givenChk = rest.slice(lastDash + 1).toUpperCase();
    if (!/^[A-Za-z0-9\-_]+$/.test(encoded) || givenChk.length !== 4) {
      return { ok: false, msg: 'FX2 密碼字元或長度異常，請確認完整複製。' };
    }
    if (fx2Checksum4(encoded) !== givenChk) {
      return { ok: false, msg: '校驗碼錯誤，請檢查是否漏字、斷行或被改動大小寫。' };
    }
    let arr = null;
    try {
      arr = JSON.parse(fx2FromBase64Url(encoded));
    } catch (_) {
      return { ok: false, msg: 'FX2 密文解碼失敗，請確認密碼未截斷。' };
    }
    if (!Array.isArray(arr) || arr[0] !== 2 || !Array.isArray(arr[15])) {
      return { ok: false, msg: 'FX2 密文版本不符或資料損毀。' };
    }
    const xp = Math.max(0, Math.floor(Number(arr[1]) || 0));
    const rankObj = fx2RankForXp(xp);
    const chaptersPacked = arr[15];
    let clearedCount = 0;
    let relicsFound = 0;
    CAMPAIGN_CHAPTERS.forEach((ch, idx) => {
      const packed = Number(chaptersPacked[idx]) || 0;
      const diffMask = packed & 15;
      const itemMask = (packed >>> 11) & 31;
      if (diffMask & 15) clearedCount += 1;
      (ch.hiddenItems || []).forEach((_, i) => {
        if (itemMask & (1 << i)) relicsFound += 1;
      });
    });
    const stickerMask = Number(arr[11]) || 0;
    const stickersCount = V2_CONFIG.stickers.filter((_, i) => Boolean(stickerMask & (1 << i))).length;
    const stdWins = Math.max(0, Math.floor(Number(arr[5]) || 0));
    const bonWins = Math.max(0, Math.floor(Number(arr[8]) || 0));
    const activeCh = CAMPAIGN_CHAPTERS[clamp(Number(arr[14]) || 0, 0, CAMPAIGN_CHAPTERS.length - 1)] || CAMPAIGN_CHAPTERS[0];
    return {
      ok: true,
      format: 'fx2',
      payload: arr,
      summary: {
        lv: rankObj ? rankObj.lv : 1,
        clearedChapters: clearedCount,
        totalChapters: CAMPAIGN_CHAPTERS.length,
        stdWins,
        bonWins,
        relicsFound,
        relicsTotal: getRelicCatalog().length,
        stickersCount,
        stickersTotal: V2_CONFIG.stickers.length,
        activeChapterId: activeCh.id,
        activeChapterLabel: activeCh.shortTitle,
        isLegacyPartial: false
      }
    };
  }

  const cleaned = rawTrim.toUpperCase();
  if (!cleaned.startsWith('FX-')) return { ok: false, msg: '密碼格式需以 FX2-（完整存檔）或 FX- 開頭。' };
  const parts = cleaned.slice(3).split('-');
  if (parts.length !== 7) return { ok: false, msg: '密碼長度不符，請確認完整貼上。' };
  const body = parts.slice(0, 6).join('-').toLowerCase();
  const expectedCheck = parts[6].toLowerCase();
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) sum = (sum * 31 + body.charCodeAt(i)) % 1296;
  if (sum.toString(36).padStart(2, '0') !== expectedCheck) {
    return { ok: false, msg: '校驗碼錯誤，請檢查是否少字或誤打。' };
  }
  const xp = parseInt(parts[0], 36) || 0;
  const totalWins = parseInt(parts[1], 36) || 0;
  const duelWinsTotal = parseInt(parts[2], 36) || 0;
  const mask = parseInt(parts[3], 36) || 0;
  const flags = parseInt(parts[4], 36) || 0;
  const strBonus = clamp(parseInt(parts[5], 36) || 0, 0, 50);
  const rankObj = fx2RankForXp(xp);
  const stickersCount = V2_CONFIG.stickers.filter((_, i) => Boolean(mask & (1 << i))).length;
  return {
    ok: true,
    format: 'fx1_legacy',
    legacy: { xp, totalWins, duelWinsTotal, mask, flags, strBonus },
    summary: {
      lv: rankObj ? rankObj.lv : 1,
      clearedChapters: (flags & 4) ? 1 : 0,
      totalChapters: CAMPAIGN_CHAPTERS.length,
      stdWins: totalWins,
      bonWins: 0,
      relicsFound: ((flags & 2) ? 1 : 0) + (strBonus >= 6 ? 1 : 0),
      relicsTotal: getRelicCatalog().length,
      stickersCount,
      stickersTotal: V2_CONFIG.stickers.length,
      activeChapterId: 'ch1',
      activeChapterLabel: 'Ch.1 蛇甘平原',
      isLegacyPartial: true
    }
  };
}

function decodeRetroPassword(inputStr) {
  const preview = previewRetroPassword(inputStr);
  if (!preview.ok) return { ok: false, msg: preview.msg };

  if (preview.format === 'fx2') {
    const arr = preview.payload;
    const flags = Number(arr[12]) || 0;
    const stickerMask = Number(arr[11]) || 0;
    const chaptersPacked = arr[15];
    const nextChapters = {};
    CAMPAIGN_CHAPTERS.forEach((ch, idx) => {
      const packed = Number(chaptersPacked[idx]) || 0;
      const diffMask = packed & 15;
      const nodeMask = (packed >>> 4) & 31;
      const puzMask = (packed >>> 9) & 3;
      const itemMask = (packed >>> 11) & 31;
      const nodes = ch.nodes || [];
      const puzNodes = nodes.filter((nd) => nd.type === 'puzzle');
      const items = ch.hiddenItems || [];
      const clearsByDiff = {
        kid: Boolean(diffMask & 1),
        normal: Boolean(diffMask & 2),
        hard: Boolean(diffMask & 4)
      };
      const cleared = Boolean((diffMask & 8) || clearsByDiff.kid || clearsByDiff.normal || clearsByDiff.hard);
      nextChapters[ch.id] = {
        cleared,
        clearsByDiff: normalizeClearsByDiff(clearsByDiff, cleared),
        clearedNodes: nodes.filter((_, i) => Boolean(nodeMask & (1 << i))).map((nd) => nd.id),
        solvedPuzzles: puzNodes.filter((_, i) => Boolean(puzMask & (1 << i))).map((nd) => nd.id),
        foundItems: items.filter((_, i) => Boolean(itemMask & (1 << i))).map((it) => it.id)
      };
    });

    const activeCh = CAMPAIGN_CHAPTERS[clamp(Number(arr[14]) || 0, 0, CAMPAIGN_CHAPTERS.length - 1)] || CAMPAIGN_CHAPTERS[0];
    campaignState.chapters = nextChapters;
    campaignState.unlockedChapters = computeSequentialUnlockedChapters(campaignState.chapters);
    campaignState.activeChapterId = campaignState.unlockedChapters.includes(activeCh.id) ? activeCh.id : 'ch1';

    v2Progress.xp = Math.max(0, Math.floor(Number(arr[1]) || 0));
    v2Progress.totalWins = Math.max(0, Math.floor(Number(arr[2]) || 0));
    v2Progress.duelWinsTotal = Math.max(0, Math.floor(Number(arr[3]) || 0));
    v2Progress.winStreak = Math.max(0, Math.floor(Number(arr[4]) || 0));
    v2Progress.standardStats = {
      wins: Math.max(0, Math.floor(Number(arr[5]) || 0)),
      duelWins: Math.max(0, Math.floor(Number(arr[6]) || 0)),
      chaptersCleared: fx2ChaptersFromMask(arr[7])
    };
    v2Progress.bonusStats = {
      wins: Math.max(0, Math.floor(Number(arr[8]) || 0)),
      duelWins: Math.max(0, Math.floor(Number(arr[9]) || 0)),
      chaptersCleared: fx2ChaptersFromMask(arr[10])
    };
    v2Progress.totalWins = Math.max(v2Progress.totalWins, v2Progress.standardStats.wins + v2Progress.bonusStats.wins);
    v2Progress.duelWinsTotal = Math.max(v2Progress.duelWinsTotal, v2Progress.standardStats.duelWins + v2Progress.bonusStats.duelWins);
    v2Progress.stickers = V2_CONFIG.stickers.filter((_, i) => Boolean(stickerMask & (1 << i))).map((s) => s.id);
    v2Progress.oukiUnlocked = Boolean(flags & 1);
    v2Progress.speedBoots = Boolean(flags & 2);
    v2Progress.eliteCleared = Boolean(flags & 8);
    v2Progress.pvpPlayed = Boolean(flags & 16);
    v2Progress.usedEasterEgg = Boolean(flags & 32);
    if (flags & 64) {
      const restoredProUnlocked = ['shin', 'bihei'];
      const restoredProNodes = [];
      if (flags & 128) { restoredProUnlocked.push('en'); restoredProNodes.push('ch0_en'); }
      if (flags & 256) { restoredProUnlocked.push('suugen'); restoredProNodes.push('ch0_suugen'); }
      if (flags & 512) { restoredProUnlocked.push('kyokai'); restoredProNodes.push('ch0_kyokai'); }
      v2Progress.prologue = normalizePrologueState({
        completed: false,
        skipped: false,
        unlockedIds: restoredProUnlocked,
        clearedNodes: restoredProNodes
      }, false);
      if (isPrologueIncomplete(v2Progress)) {
        campaignState.activeChapterId = 'ch0';
      }
    } else {
      // v49 無旗標 FX2-（bit 6 = 0）與已出村存檔一律自動跳過新手村並維持滿編 5 人
      v2Progress.prologue = normalizePrologueState({ completed: true, skipped: false }, true);
      if (campaignState.activeChapterId === 'ch0') campaignState.activeChapterId = 'ch1';
    }
    v2Progress.strBonusChest = clamp(Math.floor(Number(arr[13]) || 0), 0, 50);

    const recruitMask = Number(arr[16]) || 0;
    v2Progress.recruitedAllies = FX2_RECRUIT_IDS.filter((_, i) => Boolean(recruitMask & (1 << i)));
    const sqRaw = Array.isArray(arr[17]) ? arr[17].map((idx) => FX2_ALLY_IDS[idx]).filter(Boolean) : [];
    v2Progress.activeSquadIds = sqRaw.length > 0 ? [...new Set(['shin', ...sqRaw])].slice(0, 5) : ['shin', 'kyokai', 'en', 'bihei', 'suugen'];
    v2Progress.strategistId = FX2_STRAT_IDS[Number(arr[18]) || 0] || 'karyoten';
    v2Progress.warSealId = FX2_SEAL_IDS[Number(arr[19]) || 0] || 'breaker';
    const promoIdx = Number(arr[20]);
    v2Progress.promotionBranch = (Number.isInteger(promoIdx) && promoIdx >= 0 && FX2_PROMO_IDS[promoIdx]) ? FX2_PROMO_IDS[promoIdx] : null;

    const bd = Array.isArray(arr[21]) ? arr[21] : [0, 0, 0];
    v2Progress.bondRelations = normalizeBondRelations({ shin_kyokai: bd[0], shin_ten: bd[1], en_suugen: bd[2] });
    const hs = Array.isArray(arr[22]) ? arr[22] : [0, 0];
    v2Progress.hardSeals = normalizeHardSeals({ manual: fx2ChaptersFromMask(hs[0]), flawless: fx2ChaptersFromMask(hs[1]) });

    const ti = Array.isArray(arr[23]) ? arr[23] : [0, -1];
    const titleDefs = V2_CONFIG.titles || [];
    const unlockedTitles = titleDefs.filter((_, i) => Boolean((Number(ti[0]) || 0) & (1 << i))).map((t) => t.id);
    const eqIdx = Number(ti[1]);
    v2Progress.titles = {
      unlocked: unlockedTitles,
      equipped: (Number.isInteger(eqIdx) && eqIdx >= 0 && titleDefs[eqIdx] && unlockedTitles.includes(titleDefs[eqIdx].id))
        ? titleDefs[eqIdx].id
        : (unlockedTitles[0] || null)
    };
    const ic = Array.isArray(arr[24]) ? arr[24] : [0, 0, 0, 0];
    v2Progress.flawlessWins = Math.max(0, Math.floor(Number(ic[0]) || 0));
    v2Progress.bondComboUses = Math.max(0, Math.floor(Number(ic[1]) || 0));
    v2Progress.interruptCount = Math.max(0, Math.floor(Number(ic[2]) || 0));
    v2Progress.mvpCount = Math.max(0, Math.floor(Number(ic[3]) || 0));
    const mrRaw = Array.isArray(arr[25]) ? arr[25] : [];
    v2Progress.masterRelicIds = [...new Set(mrRaw.map((idx) => FX2_RELIC_IDS[Number(idx)]).filter(Boolean))]
      .slice(0, GAME_CONFIG.relicMasterMaxSlots || 2);
    const sgMask = Number(arr[26]) || 0;
    v2Progress.sixGeneralsCleared = FX2_SIX_GENERALS_IDS.filter((_, i) => Boolean(sgMask & (1 << i)));

    mapState.bossCleared = Boolean((flags & 4) || (campaignState.chapters.ch1 && campaignState.chapters.ch1.cleared));
    syncRecruitedAlliesFromCampaign();
    reconcileLegacyRelicsAndUnlocks();
    getCurrentRank();

    // 重建小隊數值與安全地圖存檔點，確保重整／繼續進度與還原狀態完全一致
    state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
    if (v2Progress.oukiUnlocked && v2Prefs.oukiEnabled) ensureOukiInParty(true);
    applyProgressionBonusesToRoster(state.allies);
    state.allies.forEach((u) => { if (u) u.hp = u.maxHp; });
    state.maxSp = getMaxSpLimit();
    state.sp = state.maxSp;
    state.hasActiveBattle = false;
    state.activeNodeId = null;
    state.dualWaveIndex = 0;
    const defMap = createDefaultMapState();
    defMap.bossCleared = mapState.bossCleared;
    defMap.randomWins = Math.max(mapState.randomWins || 0, v2Progress.standardStats.wins || 0);
    applyMapState(defMap);
    saveV2Meta();
    saveProgress(false, 'map');
    if (state.gamePhase === 'battle') renderAll();
    if (state.gamePhase === 'map') MapExplorer.syncMapUi(true);
    refreshTitleSaveState();

    const relAfter = getRelicBonuses();
    const clearedNow = getClearedChapterIds().length;
    const summary = {
      lv: v2Progress.level,
      clearedChapters: clearedNow,
      totalChapters: CAMPAIGN_CHAPTERS.length,
      stdWins: v2Progress.standardStats.wins,
      bonWins: v2Progress.bonusStats.wins,
      relicsFound: relAfter.foundCount,
      relicsTotal: relAfter.totalCount,
      stickersCount: v2Progress.stickers.length,
      stickersTotal: V2_CONFIG.stickers.length,
      activeChapterId: campaignState.activeChapterId,
      isLegacyPartial: false
    };
    return {
      ok: true,
      format: 'fx2',
      summary,
      msg: `✅ 完整存檔已還原！Lv.${summary.lv}・制霸 ${summary.clearedChapters}/${summary.totalChapters} 章・標準勝 ${summary.stdWins}・暗寶 ${summary.relicsFound}/${summary.relicsTotal}・貼紙 ${summary.stickersCount}/${summary.stickersTotal}（重整自動保留）`
    };
  }

  // 舊版 FX- 短密碼向下相容（明確提醒不含章節明細與暗寶清單；一律自動跳過新手村並補齊 5 人）
  const { xp, totalWins, duelWinsTotal, mask, flags, strBonus } = preview.legacy;
  v2Progress.prologue = normalizePrologueState({ completed: true, skipped: false }, true);
  if (campaignState.activeChapterId === 'ch0') campaignState.activeChapterId = 'ch1';
  v2Progress.xp = Math.max(v2Progress.xp, xp);
  v2Progress.totalWins = Math.max(v2Progress.totalWins, totalWins);
  v2Progress.duelWinsTotal = Math.max(v2Progress.duelWinsTotal, duelWinsTotal);
  if (!v2Progress.standardStats) v2Progress.standardStats = { wins: 0, duelWins: 0, chaptersCleared: [] };
  v2Progress.standardStats.wins = Math.max(v2Progress.standardStats.wins, totalWins);
  v2Progress.standardStats.duelWins = Math.max(v2Progress.standardStats.duelWins, duelWinsTotal);
  V2_CONFIG.stickers.forEach((s, i) => {
    if ((mask & (1 << i)) && !v2Progress.stickers.includes(s.id)) v2Progress.stickers.push(s.id);
  });
  if (flags & 1) v2Progress.oukiUnlocked = true;
  if (flags & 2) v2Progress.speedBoots = true;
  if (flags & 4) {
    mapState.bossCleared = true;
    const ch1 = CampaignEngine.getProgress('ch1');
    ch1.cleared = true;
    ch1.clearsByDiff = normalizeClearsByDiff(ch1.clearsByDiff, true);
  }
  if (flags & 8) v2Progress.eliteCleared = true;
  v2Progress.strBonusChest = Math.max(v2Progress.strBonusChest, strBonus);
  reconcileLegacyRelicsAndUnlocks();
  getCurrentRank();
  state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
  if (v2Progress.oukiUnlocked && state.allies.length > 0) ensureOukiInParty(true);
  applyProgressionBonusesToRoster(state.allies);
  saveV2Meta();
  saveProgress(false, 'map');
  if (state.gamePhase === 'battle') renderAll();
  if (state.gamePhase === 'map') MapExplorer.syncMapUi(true);
  refreshTitleSaveState();
  return {
    ok: true,
    format: 'fx1_legacy',
    summary: preview.summary,
    msg: `⚠ 舊版短密碼已部分還原（Lv.${v2Progress.level}・勝場 ${v2Progress.standardStats.wins}・貼紙 ${v2Progress.stickers.length}/${V2_CONFIG.stickers.length}；舊版 FX- 不含 Ch.2–8 章節與暗寶明細，請改複製新版 FX2- 完整備份）。`
  };
}

function activateSecretCheat(source = 'konami') {
  const already = v2Progress.oukiUnlocked;
  v2Progress.oukiUnlocked = true;
  v2Prefs.oukiEnabled = true;
  saveV2Prefs();
  unlockSticker('secret_code', false);
  if (state.allies.length > 0) {
    ensureOukiInParty(true);
    state.allies.forEach((u) => { u.hp = u.maxHp; u.morale = Math.max(u.morale, 92); });
    state.sp = state.maxSp;
    state.items.rations = Math.max(state.items.rations || 0, getBaseRationsLimit() + 3);
  }
  saveV2Meta();
  if (state.gamePhase === 'map' || (state.gamePhase === 'battle' && state.phase !== 'defeat')) {
    saveProgress(false, state.phase === 'victory' ? 'map' : null);
  }
  RetroSFX.secret();
  triggerHaptic([30, 30, 60]);
  if (state.gamePhase === 'battle') {
    buildUnitRowsOnce();
    renderAll();
    addLog('🎮【懷舊秘技發動】天下大將軍【王騎】參戰，全軍滿血滿士氣！', 'crit');
  } else if (state.gamePhase === 'map') {
    MapExplorer.syncMapUi(true);
    MapExplorer.showBanner('🎮 秘技發動！天下大將軍【王騎】加入飛信隊！', 2800);
  } else {
    refreshTitleSaveState();
  }
  FCDialogue.enqueue([
    {
      speaker: 'ouki',
      text: already
        ? 'ンフフ…又想測試老夫的秘技嗎？飛信隊全員已補滿兵力與士氣！'
        : 'ンフフ…竟然解開了傳說秘技！老夫「王騎」就親自加入飛信隊，讓你們看看天下大將軍的風景！'
    }
  ]);
}

const CampHub = (() => {
  let activeTab = 'codex';
  let selectedCharId = 'shin';
  let manualPage = 0;
  let codexSprite = null;
  let relicFilter = 'all';
  let squadRelicFilter = 'all';
  let squadStatusMsg = '';
  let pwLastFeedback = { text: '', isErr: false };

  function destroyCodexSprite() {
    if (codexSprite) { codexSprite.destroy(); codexSprite = null; }
  }

  const MANUAL_PAGES = [
    {
      title: '📖 壹、新手 3 步上手與操作（復古說明書）',
      html: `
        <div class="manual-quickstart">
          <div class="manual-qs-title">🚩 第一步做什麼？（3 步立即開打）</div>
          <ol style="margin:4px 0 0;padding-left:18px;line-height:1.55;">
            <li><strong>點「開始戰役」進地圖</strong>：跟隨腳邊發光箭頭或按 <strong>🧭 導航</strong>，先撿沿途閃光金寶箱永久加戰力；殘血回起點營地免費補滿。</li>
            <li><strong>看敵軍預告打關口守將</strong>：敵列右側（如 <code>R1·⚔襲信</code>）即本回合攻擊對象；點我方切【前/後】排、按【🛡固守】吸火，用火計／一騎討快破 BOSS 護盾。</li>
            <li><strong>破關解鎖下章與換隊</strong>：打倒守將即解鎖下一章與新戰友，隨時開軍營「⚔ 編隊」換隊友、裝配名器戰印與軍師。</li>
          </ol>
        </div>
        <ul style="margin:6px 0 0;padding-left:18px;">
          <li><strong>地圖探索</strong>：支援 WASD／方向鍵、點擊拖曳、手機方向鍵與 <strong>Switch/Xbox 手把</strong>！</li>
          <li><strong>全 25 件暗寶（實地金箱＋破關信物點）</strong>：Ch.1 草叢藏有 4 座金箱，Ch.2–Ch.8 側道金箱與破關信物點踩點開啟即可永久強化（詳見「⚔ 編隊」裝備欄）！</li>
          <li><strong>章節入隊與編隊</strong>：通關 Ch.2（楚水）、Ch.4（岳雷）、Ch.6（那貴）將迎來新戰友，可於「⚔ 編隊」自由調度先發！</li>
          <li><strong>起點營地</strong>：回營地可休整回復兵力、士氣、SP 與軍糧上限。</li>
        </ul>`
    },
    {
      title: '⚔ 貳、戰鬥公式、陣型倍率、護盾與等級曲線',
      html: `
        <ul style="margin:0;padding-left:18px;line-height:1.58;">
          <li><strong>傷害與突擊公式</strong>：普攻依「武力 × 剩餘兵力比」計算；士氣 ≥ 80（士80★）觸發 <strong>1.4× 突擊</strong>（基礎率 28%，濃霧 +12%）。前排攻／受擊 +10%、後排受擊 -18%；前＋後排同回合合擊發動<strong>側翼夾擊</strong>（+22% 傷・破盾 +1）。</li>
          <li><strong>總攻擊與 🛡 固守</strong>：總攻擊由<strong>本回合尚未行動的存活武將依序聯手 80% 齊攻</strong>（若只剩最後 1 人施放則僅該員出擊），全體士氣 -5、冷卻 1 回合、每人計 1 層破盾。固守受擊 <strong>減傷 55%</strong>、士氣 +10，並以 <strong>78% 機率攔截敵襲</strong>（戰報標示 <code>🛡固守吸火</code>）。</li>
          <li><strong>BOSS 護盾、一騎討（限 2 次）與斷招回氣</strong>：護盾（減傷 60%）＝童子兵 Ch.1–3 3 擊／Ch.4–8 4 擊、伍長 5 擊、千人將 6 擊；半血觸發二階再盾。<strong>一騎討</strong>單場上限 <strong>2 次</strong>（按鈕顯示剩餘次數，三戰兩勝直接碎盾＋軍氣 +30%）；成功打斷敵軍蓄力再回饋 <strong>+6～8 SP</strong>！</li>
          <li><strong>🐎 我方四陣倍率＆剋制（無兵種剪刀石頭布）</strong>：本作採<strong>陣型剋制</strong>與前後排／地形加成，<strong>槍／騎／弓無額外兵種相剋倍率</strong>。<strong>散開陣</strong>（攻100%／受100%）・<strong>魚鱗陣</strong>（攻-10%／受-28%，怕火計）・<strong>鶴翼陣</strong>（攻+25%／受+15%）・<strong>白馬陣</strong>（攻+5%／受+8%，平時 22% 追擊、剋敵沖方陣必二連破陣）。</li>
          <li><strong>EXP 曲線與越級／高打低衰減（上限 Lv.20）</strong>：門檻 <code>Lv.2(120) / Lv.5(840) / Lv.8(2100) / Lv.10(3250) / Lv.15(7750) / Lv.20(14800)</code>。野怪超過章節建議等級時自動衰減（<code>+1級=70% / +2級=45% / +3級+=25%</code>；越級 2 級以上 <code>115%</code>）；Lv.9–20 供千人將動態精銳、名將連戰與終盤光環使用！</li>
        </ul>`
    },
    {
      title: '🎮 參、親子雙人與懷舊秘技彩蛋',
      html: `
        <ul style="margin:0;padding-left:18px;">
          <li><strong>雙人熱座單挑</strong>：標題點「⚔ 雙人單挑」，可選用飛信隊與各章名將（輪虎、汗明、龐煖、李牧）同機對決！</li>
          <li><strong>CRT 映像管濾鏡</strong>：設定頁可在「經典 CRT / 濃彩 CRT / 純淨」三種畫面間切換。</li>
          <li><strong>傳說秘技</strong>：鍵盤輸入 <code>上 上 下 下 左 右 左 右 B A（▲▲▼▼◂▸◂▸BA）</code>，或連點標題上方徽章 <strong>7 下</strong>，或在設定輸入 <code>OUKI</code>，即可召喚【王騎】（彩蛋戰績與標準進度分開計算）！</li>
        </ul>`
    }
  ];

  function resolveCodexEntry(charId) {
    if (allyRosterPresets[charId]) {
      return { id: charId, name: allyRosterPresets[charId].name, preset: allyRosterPresets[charId] };
    }
    const pvpNamed = (typeof PVP_NAMED_GENERALS !== 'undefined' ? PVP_NAMED_GENERALS : []).find((g) => g.id === charId);
    const bossSig = BOSS_VISUAL_SIGNATURES[charId];
    if (charId === 'bakukoshin') {
      return { id: 'bakukoshin', name: enemyRosterPresets.bakukoshin.name, preset: enemyRosterPresets.bakukoshin };
    }
    if (bossSig || pvpNamed) {
      const bossPreset = typeof getBossVoxelPreset === 'function'
        ? getBossVoxelPreset(charId)
        : (enemyRosterPresets[bossSig?.basePreset] || enemyRosterPresets.bakukoshin);
      const displayName = pvpNamed
        ? pvpNamed.name
        : (charId === 'ch2_zhaozhuang' ? '趙莊' : (bossSig?.cornerTag || bossPreset.name));
      return {
        id: charId,
        name: displayName,
        preset: { ...bossPreset, id: charId, name: displayName }
      };
    }
    const fallback = enemyRosterPresets[charId] || allyRosterPresets.shin;
    return { id: fallback.id, name: fallback.name, preset: fallback };
  }

  function getCodexLockMeta(charId, oukiStatus, curLang) {
    const baseAllies = new Set(['shin', 'kyokai', 'en', 'bihei', 'suugen']);
    if (baseAllies.has(charId)) return { locked: false, hint: '' };
    const pT = getPText(curLang);
    if (charId === 'ouki') {
      return {
        locked: !oukiStatus.unlocked,
        hint: pT.codexOukiLocked || '「開啟 Ch.1 王騎令旗金箱或輸入懷舊秘技 OUKI 解鎖…」'
      };
    }
    const recruitGate = { sosui: 'ch2', gakurai: 'ch4', naki: 'ch6' };
    if (recruitGate[charId]) {
      const chId = recruitGate[charId];
      const unlocked = Boolean(
        (v2Progress.recruitedAllies || []).includes(charId) ||
        CampaignEngine.getProgress(chId).cleared
      );
      const chNum = chId.replace('ch', '');
      const hint = curLang === 'en' ? `Clear Ch.${chNum} to recruit this ally and unlock their entry.`
        : curLang === 'ja' ? `第${chNum}章を制覇して合流すると図鑑が解放されます。`
          : curLang === 'ko' ? `Ch.${chNum} 클리어 후 합류하면 도감이 해금됩니다.`
            : `通關 Ch.${chNum} 迎來入隊後解鎖此夥伴圖鑑。`;
      return { locked: !unlocked, hint };
    }
    const bossGate = {
      bakukoshin: 'ch1',
      ch2_zhaozhuang: 'ch2',
      ch3_rinko: 'ch3',
      ch4_kanmei: 'ch4',
      ch7_houken: 'ch7',
      ch8_riboku: 'ch8'
    };
    if (bossGate[charId]) {
      const chId = bossGate[charId];
      const unlocked = Boolean(
        CampaignEngine.getProgress(chId).cleared ||
        (chId === 'ch1' && mapState.bossCleared)
      );
      const chNum = chId.replace('ch', '');
      const hint = curLang === 'en' ? `Defeat the Ch.${chNum} Boss to record this enemy general in the Codex.`
        : curLang === 'ja' ? `第${chNum}章の守将を撃破すると敵将図鑑が解放されます。`
          : curLang === 'ko' ? `Ch.${chNum} 수장을 격파하면 적장 도감이 해금됩니다.`
            : `擊破 Ch.${chNum} 守將後解鎖此敵將圖鑑（防劇透遮蔽中）。`;
      return { locked: !unlocked, hint };
    }
    return { locked: false, hint: '' };
  }

  function renderCodex() {
    // 統一圖鑑陣容與章節名將／雙人單挑一致，並依進度防劇透遮蔽未解鎖敵將與未入隊夥伴
    const codexIds = [
      ...Object.keys(allyRosterPresets),
      'bakukoshin',
      'ch2_zhaozhuang',
      'ch3_rinko',
      'ch4_kanmei',
      'ch7_houken',
      'ch8_riboku'
    ];
    if (!codexIds.includes(selectedCharId)) selectedCharId = 'shin';
    const curLang = MuseCopy.getLang();
    const pT = getPText(curLang);
    const oukiStatus = getOukiUnlockStatus();
    const lockMap = new Map(codexIds.map((id) => [id, getCodexLockMeta(id, oukiStatus, curLang)]));
    const unlockedCount = codexIds.filter((id) => !lockMap.get(id).locked).length;
    const entry = resolveCodexEntry(selectedCharId);
    const preset = entry.preset;
    const selLock = lockMap.get(selectedCharId) || { locked: false, hint: '' };
    const locked = selLock.locked;
    const locBio = getLocCodex(selectedCharId);
    const displayName = locBio.name || entry.name;
    const lockedRole = curLang === 'en' ? 'Undiscovered' : curLang === 'ja' ? '未解放' : curLang === 'ko' ? '미해금' : '未收錄';
    const lockedBio = curLang === 'en' ? 'Advance the campaign to encounter and unlock this character\'s full dossier.'
      : curLang === 'ja' ? '戦役を進めて撃破または合流すると詳細プロフィールが解放されます。'
        : curLang === 'ko' ? '전역을 진행해 격파하거나 합류하면 상세 기록이 해금됩니다.'
          : '推進戰役擊破或迎來入隊後，將自動解鎖完整生平與語音試聽。';
    const codexProgressLbl = curLang === 'en' ? `📜 Hero & Boss Codex · Unlocked ${unlockedCount}/${codexIds.length}`
      : curLang === 'ja' ? `📜 武将図鑑・解放済 ${unlockedCount}/${codexIds.length}`
        : curLang === 'ko' ? `📜 무장 도감 · 해금 ${unlockedCount}/${codexIds.length}`
          : `📜 武將圖鑑・已收錄 ${unlockedCount}/${codexIds.length}`;

    DOM.hubBody.innerHTML = `
      <div class="codex-head-bar">
        <span>${codexProgressLbl}</span>
        <span class="hud-tag">${curLang === 'en' ? 'Spoiler-Safe' : curLang === 'ja' ? 'ネタバレ保護' : curLang === 'ko' ? '스포일러 방지' : '防劇透遮蔽'}</span>
      </div>
      <div class="codex-showcase">
        <div class="codex-bust-slot" id="codex-bust-slot" title="${pT.codexBustHint || '點擊觸發武將揮擊與語音！'}"></div>
        <div style="display:flex;flex-direction:column;gap:5px;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="codex-hero-name">${locked ? '???' : displayName}</span>
            <span class="hud-tag">${locked ? lockedRole : (locBio.role || preset.title)}</span>
          </div>
          <div class="codex-hero-quote">${locked ? selLock.hint : locBio.quote}</div>
          <div class="codex-hero-bio">${locked ? lockedBio : locBio.bio}</div>
          <div class="codex-hero-tip">${pT.codexTip || '💡 點擊左側體素頭像可試看揮擊動作與音色！'}</div>
        </div>
      </div>
      <div class="codex-grid" id="codex-grid">
        ${codexIds.map((id) => {
          const item = resolveCodexEntry(id);
          const locItem = getLocCodex(id);
          const isLocked = Boolean(lockMap.get(id) && lockMap.get(id).locked);
          return `<button type="button" class="codex-chip ${id === selectedCharId ? 'is-active' : ''} ${isLocked ? 'is-locked' : ''}" data-char-id="${id}">${isLocked ? '🔒 ???' : (locItem.name || item.name)}</button>`;
        }).join('')}
      </div>
    `;

    destroyCodexSprite();
    const slot = document.getElementById('codex-bust-slot');
    if (slot && !locked) {
      codexSprite = new ShinVoxelSprite(slot, {
        characterId: preset.id,
        preset,
        size: 96,
        autoSize: true,
        variant: 'bust',
        supersample: 1.5,
        maxScale: 2.5,
        maxBackingPx: 240
      });
      slot.addEventListener('click', () => {
        if (codexSprite && !codexSprite.destroyed) codexSprite.setAnimState('attack');
        RetroSFX.voiceBlip(preset.id);
        triggerHaptic(14);
      });
    } else if (slot) {
      slot.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:var(--accent-gold);">?</div>';
    }

    const grid = document.getElementById('codex-grid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('.codex-chip');
        if (!btn) return;
        RetroSFX.click();
        selectedCharId = btn.dataset.charId;
        renderCodex();
      });
    }
  }

  function renderSquad() {
    destroyCodexSprite();
    syncCh1ChestsToMapState();
    syncRecruitedAlliesFromCampaign();
    const curLang = MuseCopy.getLang();
    const pT = getPText(curLang);
    const v23T = getV23Text(curLang);
    const rank = getCurrentRank();
    const locRankTitle = getLocRankTitle(rank.lv, rank.title, curLang);
    const catalog = getRelicCatalog();
    const relics = getRelicBonuses();
    const setInfo = getChapterSetBonuses();
    const promo = getPromotionBonus();
    const activeIds = getActiveSquadDefs().map((a) => a.id);
    const allAllies = getAllStandardAllyDefs();
    const oukiStatus = getOukiUnlockStatus();
    const oukiActive = isOukiActiveInParty();
    const clearedAll = getClearedChapterIds();
    const stdStats = v2Progress.standardStats || { wins: v2Progress.totalWins, duelWins: v2Progress.duelWinsTotal, chaptersCleared: clearedAll };
    const bonusStats = v2Progress.bonusStats || { wins: 0, duelWins: 0, chaptersCleared: [] };
    const eggMarked = Boolean(v2Progress.usedEasterEgg || bonusStats.wins > 0 || bonusStats.duelWins > 0);
    const recruitedCount = (v2Progress.recruitedAllies || []).length;
    const totalRecruitable = (V2_CONFIG.chapterRecruits || []).length;

    const shinBase = GAME_CONFIG.allies[0];
    const shinStrNow = shinBase.str + rank.strBonus + relics.str + (promo.str || 0);
    const shinHpNow = shinBase.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0);
    const maxSpBase = GAME_CONFIG.strategist.maxSp;
    const maxSpNow = getMaxSpLimit();
    const rationsBase = GAME_CONFIG.items[0] ? GAME_CONFIG.items[0].initialCount : 5;
    const rationsNow = getBaseRationsLimit();
    const speedNow = 100 + relics.speedPct;
    const promoBranchesList = Object.values(V2_CONFIG.promotionBranches || {});
    if (typeof BattleMvpAndTitles !== 'undefined') BattleMvpAndTitles.evaluateAndUnlockTitles();
    const allTitles = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getAllTitlesWithState() : [];
    const unlockedTitleCount = allTitles.filter((t) => t.unlocked).length;
    const equippedTitleObj = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
    const bondPairs = (typeof AllyBondRelations !== 'undefined') ? AllyBondRelations.getAllPairs() : [];
    const bondMaxCount = bondPairs.filter((b) => b.isMax).length;
    const bondUi = ({
      zh: {
        head: `💞 飛信隊羈絆牆（滿絆 ${bondMaxCount}/${bondPairs.length}）`,
        sub: '同隊獲勝 +1、發動雙人必殺 +2、完美一閃/見切 +1！Lv.1 解鎖連攜台詞、Lv.2 常駐被動、Lv.3 解鎖軍營小劇場。',
        activeTag: '✦ 被動生效中',
        lockPassive: '🔒 Lv.2 解鎖常駐被動',
        skitOpen: '📖 展開軍營小劇場',
        skitClose: '📖 收合小劇場',
        skitLock: '🔒 Lv.3 滿絆解鎖小劇場'
      },
      ja: {
        head: `💞 飛信隊の絆ウォール（MAX ${bondMaxCount}/${bondPairs.length}）`,
        sub: '共闘勝利+1・絆必殺+2・一閃/見切+1！Lv.1連攜台詞・Lv.2常時バフ・Lv.3軍営ミニ劇場を解放。',
        activeTag: '✦ パッシブ発動中',
        lockPassive: '🔒 Lv.2 で常時解放',
        skitOpen: '📖 軍営ミニ劇場を読む',
        skitClose: '📖 劇場を閉じる',
        skitLock: '🔒 Lv.3 MAX で劇場解放'
      },
      en: {
        head: `💞 Hi Shin Bond Wall (MAX ${bondMaxCount}/${bondPairs.length})`,
        sub: 'Win together +1, Bond Combo +2, Perfect Timing +1! Lv.1 Banter, Lv.2 Passive Buff, Lv.3 Campfire Skit.',
        activeTag: '✦ Passive Active',
        lockPassive: '🔒 Unlocks at Lv.2',
        skitOpen: '📖 Read Camp Skit',
        skitClose: '📖 Hide Skit',
        skitLock: '🔒 Lv.3 MAX unlocks Skit'
      },
      ko: {
        head: `💞 비신대 유대 벽 (MAX ${bondMaxCount}/${bondPairs.length})`,
        sub: '함께 승리+1・유대 필살+2・일섬/간파+1! Lv.1 대사・Lv.2 상시 버프・Lv.3 야영 소극 해금.',
        activeTag: '✦ 패시브 발동 중',
        lockPassive: '🔒 Lv.2에서 해금',
        skitOpen: '📖 야영 소극 보기',
        skitClose: '📖 소극 닫기',
        skitLock: '🔒 Lv.3 MAX 소극 해금'
      }
    })[curLang] || null;
    const bUi = bondUi || {
      head: `💞 飛信隊羈絆牆（滿絆 ${bondMaxCount}/${bondPairs.length}）`,
      sub: '同隊獲勝 +1、發動雙人必殺 +2、完美一閃/見切 +1！Lv.1 解鎖連攜台詞、Lv.2 常駐被動、Lv.3 解鎖軍營小劇場。',
      activeTag: '✦ 被動生效中',
      lockPassive: '🔒 Lv.2 解鎖常駐被動',
      skitOpen: '📖 展開軍營小劇場',
      skitClose: '📖 收合小劇場',
      skitLock: '🔒 Lv.3 滿絆解鎖小劇場'
    };
    const locPromoTitle = (() => {
      if (!promo.branchId) return '';
      const pbOv = pT.promoBranches && pT.promoBranches[promo.branchId];
      if (pbOv) return promo.tier >= 2 ? pbOv.t2Title : pbOv.t1Title;
      return promo.title;
    })();
    const eqTitleLocName = equippedTitleObj
      ? ((v23T.titles && v23T.titles[equippedTitleObj.id] && v23T.titles[equippedTitleObj.id].name) || equippedTitleObj.name)
      : '';
    const recruitChTagMap = { sosui: 'Ch.2', gakurai: 'Ch.4', naki: 'Ch.6' };

    const squadRelicsFiltered = squadRelicFilter === 'owned'
      ? catalog.filter((it) => it.found)
      : squadRelicFilter === 'missing'
        ? catalog.filter((it) => !it.found)
        : catalog;
    const deepTNow = getDeepText(curLang);
    const stratUi = (deepTNow && deepTNow.stratUi) || {};
    const stratRoster = GAME_CONFIG.strategistRoster || [GAME_CONFIG.strategist];
    const activeStrat = getActiveStrategist();
    const locActiveStrat = getLocStrategist(activeStrat, curLang);
    const sealUi = (deepTNow && deepTNow.warSealUi) || {};
    const activeSeal = getActiveWarSeal();
    const sealList = GAME_CONFIG.warSeals || [];
    const formatSealDesc = (s) => {
      const st = (s.tiers && s.tiers[activeSeal.tierIdx]) || (s.tiers && s.tiers[0]) || {};
      const locS = (sealUi.seals && sealUi.seals[s.id]) || {};
      const tpl = locS.descFmt || '';
      if (s.id === 'breaker') {
        const bondPart = st.hitBondBonus > 0
          ? (curLang === 'en' ? `, +${st.hitBondBonus} Gauge/hit` : curLang === 'ja' ? `・攻撃時軍気+${st.hitBondBonus}` : curLang === 'ko' ? `, 타격당 군기+${st.hitBondBonus}` : `・攻擊額外軍氣+${st.hitBondBonus}`)
          : '';
        return tpl
          .replace('{atk}', String(Math.round((st.singleAtkBonus || 0) * 100)))
          .replace('{brk}', String(Math.round((st.brokenAtkBonus || 0) * 100)))
          .replace('{bond}', bondPart);
      }
      if (s.id === 'tactician') {
        return tpl
          .replace('{tac}', String(Math.round((st.tacticDmgBonus || 0) * 100)))
          .replace('{disc}', String(Math.round((st.spDiscount || 0) * 100)))
          .replace('{reg}', String(st.spRegenBonus || 0));
      }
      const extraParts = [];
      if (st.hitHeal > 0) extraParts.push(curLang === 'en' ? `Heal +${st.hitHeal}` : curLang === 'ja' ? `回復+${st.hitHeal}` : curLang === 'ko' ? `회복+${st.hitHeal}` : `受擊回血+${st.hitHeal}`);
      if (st.counterBreak > 0) extraParts.push(curLang === 'en' ? `Counter Break +${st.counterBreak}` : curLang === 'ja' ? `反震盾破壊+${st.counterBreak}` : curLang === 'ko' ? `반사 방패파괴+${st.counterBreak}` : `反震破盾+${st.counterBreak}`);
      const extraStr = extraParts.length ? (curLang === 'en' ? ` · ${extraParts.join(' · ')}` : `・${extraParts.join('・')}`) : '';
      return tpl
        .replace('{def}', String(Math.round((st.defCut || 0) * 100)))
        .replace('{thorn}', String(Math.round((st.thornPct || 0) * 100)))
        .replace('{extra}', extraStr);
    };

    DOM.hubBody.innerHTML = `
      <div class="stats-split-grid" id="hub-stats-split">
        <div class="stats-split-card">
          <div class="stats-split-head">
            <span>${pT.stdProgressTitle || '🏅 標準進度（純飛信隊）'}</span>
            <span class="hud-tag">${oukiActive ? (pT.standbyBadge || '待切換') : (pT.activeBadge || '進行中')}</span>
          </div>
          <div class="stats-split-nums">${(pT.stdStatsFmt || '勝場 <strong>{w}</strong>・單挑 <strong>{d}</strong>・破章 <strong>{c}/{t}</strong>')
            .replace('{w}', String(stdStats.wins))
            .replace('{d}', String(stdStats.duelWins))
            .replace('{c}', String(clearedAll.length))
            .replace('{t}', String(CAMPAIGN_CHAPTERS.length))}</div>
        </div>
        <div class="stats-split-card is-egg">
          <div class="stats-split-head">
            <span>${pT.eggProgressTitle || '👑 彩蛋戰績（王騎模式）'}</span>
            <span class="hud-tag">${eggMarked ? (pT.eggRecorded || '已留紀錄') : (pT.eggClean || '純淨零彩蛋')}</span>
          </div>
          <div class="stats-split-nums">${(pT.eggStatsFmt || '彩蛋勝 <strong>{w}</strong>・單挑 <strong>{d}</strong>・彩蛋破章 <strong>{c}/{t}</strong>')
            .replace('{w}', String(bonusStats.wins))
            .replace('{d}', String(bonusStats.duelWins))
            .replace('{c}', String((bonusStats.chaptersCleared || []).length))
            .replace('{t}', String(CAMPAIGN_CHAPTERS.length))}</div>
        </div>
      </div>
      ${(() => {
        if (state.gamePhase === 'battle' || typeof MapExplorer === 'undefined' || !MapExplorer.needsCampRest()) return '';
        const inCampNow = mapState.zone === 'camp';
        const fallenAllies = (state.allies || []).filter((u) => u && u.hp <= 0);
        const hurtAllies = (state.allies || []).filter((u) => u && u.hp > 0 && u.hp < u.maxHp);
        const hurtCount = hurtAllies.length;
        const pillCnt = state.items.revive_pill || 0;
        const ratCnt = state.items.rations || 0;
        const isUrgent = fallenAllies.length > 0;
        const headTxt = isUrgent
          ? (curLang === 'en' ? `🚑 ${fallenAllies.length} Fallen Hero(es) — Field Recovery`
              : curLang === 'ja' ? `🚑 戦闘不能 ${fallenAllies.length}名 — 傷兵整補`
                : curLang === 'ko' ? `🚑 전투불능 ${fallenAllies.length}명 — 야전 정비`
                  : `🚑 有 ${fallenAllies.length} 名隊友陣亡 — 非戰鬥整補`)
          : (curLang === 'en' ? `⛺ Squad Recovery (${hurtCount} injured · SP/Supplies)`
              : curLang === 'ja' ? `⛺ 隊伍整補（負傷 ${hurtCount}名・SP/携行品）`
                : curLang === 'ko' ? `⛺ 부대 정비 (부상 ${hurtCount}명 · SP/행낭)`
                  : `⛺ 隊伍整補（${hurtCount > 0 ? `傷員 ${hurtCount} 名・` : ''}SP／行囊待補滿）`);
        const bagBadge = curLang === 'en'
          ? `✨ Pill ×${pillCnt} · 🍙 Rations ×${ratCnt}`
          : curLang === 'ja'
            ? `✨ 招魂丹 ×${pillCnt}・🍙 兵糧 ×${ratCnt}`
            : curLang === 'ko'
              ? `✨ 초혼단 ×${pillCnt} · 🍙 군량 ×${ratCnt}`
              : `✨ 招魂丹 ×${pillCnt}・🍙 軍糧 ×${ratCnt}`;
        const subNote = inCampNow
          ? (curLang === 'en' ? 'Inside Base Camp (Safe Zone): free full revive, HP, SP & supply refill available.'
              : curLang === 'ja' ? '陣営安全区域内：無料全員蘇生・兵力・SP・携行品全快が可能です。'
                : curLang === 'ko' ? '캠프 안전 구역 내: 무료 전원 부활 · 병력 · SP · 행낭 완전 보급이 가능합니다.'
                  : '已身處營地安全區：可直接免費復活全員，並補滿兵力、SP 與行囊。')
          : (curLang === 'en' ? 'Out in the field (no teleport): use Revive Pills / Rations from your bag, or march back on foot to Base Camp.'
              : curLang === 'ja' ? '野外行軍中（瞬間移動不可）：手持ちの招魂丹・兵糧で応急処置するか、陣営まで徒歩帰還してください。'
                : curLang === 'ko' ? '야외 행군 중(순간이동 불가): 행낭의 초혼단·군량으로 응급처치하거나 캠프로 도보 귀환하세요.'
                  : '野外行軍中（不瞬移）：可消耗行囊招魂丹／軍糧應急，或點「尋路返回營地」步行返營（踏入營地自動免費復活補滿）。');
        const primaryBtn = inCampNow
          ? `<button type="button" class="seg-btn is-active" id="btn-squad-camp-rest">${isUrgent
              ? (curLang === 'en' ? '✨ Free Camp Revive & Refill'
                  : curLang === 'ja' ? '✨ 陣営で無料復活＆全快'
                    : curLang === 'ko' ? '✨ 캠프 무료 부활 & 보급'
                      : '✨ 營地免費復活＆補滿')
              : (curLang === 'en' ? '⛺ Free Camp Rest & Refill'
                  : curLang === 'ja' ? '⛺ 陣営で無料休養＆全快'
                    : curLang === 'ko' ? '⛺ 캠프 무료 휴식 & 보급'
                      : '⛺ 營地免費休整＆補滿')}</button>`
          : `<button type="button" class="seg-btn is-active" id="btn-squad-march-camp">${curLang === 'en' ? '🧭 Walk Back to Camp'
              : curLang === 'ja' ? '🧭 陣営へ徒歩帰還'
                : curLang === 'ko' ? '🧭 캠프로 도보 귀환'
                  : '🧭 尋路返回營地'}</button>`;
        const reviveBtns = (!inCampNow && fallenAllies.length > 0 && pillCnt > 0)
          ? fallenAllies.map((u) => {
              const nm = getLocCodex(u.id).name || u.name;
              const lbl = curLang === 'en' ? `✨ Revive ${nm}`
                : curLang === 'ja' ? `✨ ${nm}を蘇生`
                  : curLang === 'ko' ? `✨ ${nm} 부활`
                    : `✨ 招魂復活 ${nm}`;
              return `<button type="button" class="seg-btn" data-squad-field-item="${u.id}">${lbl}</button>`;
            }).join('')
          : '';
        const healBtns = (!inCampNow && hurtAllies.length > 0 && ratCnt > 0)
          ? hurtAllies.map((u) => {
              const nm = getLocCodex(u.id).name || u.name;
              const pct = Math.round((u.hp / u.maxHp) * 100);
              const lbl = curLang === 'en' ? `🍙 Heal ${nm} (${pct}%)`
                : curLang === 'ja' ? `🍙 ${nm}回復 (${pct}%)`
                  : curLang === 'ko' ? `🍙 ${nm} 회복 (${pct}%)`
                    : `🍙 軍糧補血 ${nm} (${pct}%)`;
              return `<button type="button" class="seg-btn" data-squad-field-item="${u.id}">${lbl}</button>`;
            }).join('')
          : '';
        return `
      <div class="setting-row squad-camp-rest-bar ${isUrgent ? 'is-urgent' : ''}" id="squad-camp-rest-bar" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:${isUrgent ? '#ff9f8e' : '#a4ffbb'};">${headTxt}</span>
          <span class="hud-tag">${bagBadge}</span>
        </div>
        <div class="setting-sub">${subNote}</div>
        <div class="squad-rest-actions">
          ${primaryBtn}
          ${reviveBtns}
          ${healBtns}
        </div>
      </div>`;
      })()}
      <div class="setting-row" id="squad-preset-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${curLang === 'en' ? '⚡ 1-Tap Build Presets (Formation · Seal · Strategist · 2 Master Slots)' : curLang === 'ja' ? '⚡ ワンタップ流派切替（陣形・戦印・軍師・暗宝主枠）' : curLang === 'ko' ? '⚡ 원탭 유파 프리셋 (진형·전인·군사·비보 주슬롯)' : '⚡ 一鍵 3 套流派快換（陣型・名器戰印・軍師・2 格暗寶主槽）'}</span>
          <span class="hud-tag">${curLang === 'en' ? 'Auto-Saved' : curLang === 'ja' ? '自動保存' : curLang === 'ko' ? '자동 저장' : '切換即存檔'}</span>
        </div>
        <div class="preset-quick-grid" id="squad-preset-grid">
          ${(() => {
            const curPresetId = (typeof getActiveBuildPresetId === 'function') ? getActiveBuildPresetId() : '';
            return (GAME_CONFIG.buildPresets || []).map((p) => {
              const locP = (typeof getLocBuildPreset === 'function') ? getLocBuildPreset(p, curLang) : p;
              const isAct = curPresetId === p.id;
              return `
                <button type="button" class="preset-quick-btn ${isAct ? 'is-active' : ''}" data-apply-preset="${p.id}">
                  <strong>${p.icon} ${locP.name}</strong>
                  <span>${locP.desc}</span>
                </button>`;
            }).join('');
          })()}
        </div>
      </div>
      <div class="setting-row" id="squad-strategist-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-cyan);">${stratUi.head || '🪶 軍師任命（《吞食天地》核心軍制）'}</span>
          <span class="hud-tag" style="color:#a4ffbb;">${activeStrat.icon || '🪶'} ${locActiveStrat.name} · INT ${activeStrat.int} · SP ${maxSpNow}</span>
        </div>
        <div class="setting-sub">${stratUi.sub || '自由指派本陣軍師！即時切換戰場軍師頭像與專屬戰術光環（楚水另加 SP 上限 +16、王騎 +8；免費切換、自動保存）。'}</div>
        <div class="strategist-grid" id="squad-strategist-grid">
          ${(() => {
            const baseSpNoStrat = maxSpNow - (activeStrat.maxSpBonus || 0);
            return stratRoster.map((s) => {
              const locS = getLocStrategist(s, curLang);
              const locSg = (typeof getLocStratagem === 'function') ? getLocStratagem(s, curLang) : null;
              const isSel = activeStrat.id === s.id;
              const isLocked = typeof isStrategistUnlocked === 'function'
                ? !isStrategistUnlocked(s)
                : Boolean(s.requiresOukiUnlock && !oukiStatus.unlocked);
              const lockBtnLabel = s.requiresOukiUnlock
                ? (stratUi.locked || '🔒 需王騎令旗')
                : (stratUi.lockedRecruit || `🔒 ${s.unlockHint || '推章解鎖'}`);
              const spBonus = Number(s.maxSpBonus) || 0;
              const targetSp = baseSpNoStrat + spBonus;
              const spPreviewTxt = spBonus > 0
                ? (curLang === 'en' ? `SP Cap: ${baseSpNoStrat} → ${targetSp} (+${spBonus})` : curLang === 'ja' ? `最大SP：${baseSpNoStrat} → ${targetSp}（+${spBonus}）` : curLang === 'ko' ? `최대 SP: ${baseSpNoStrat} → ${targetSp} (+${spBonus})` : `SP 上限：${baseSpNoStrat} → ${targetSp}（+${spBonus}）`)
                : (curLang === 'en' ? `SP Cap: ${targetSp} (Base)` : curLang === 'ja' ? `最大SP：${targetSp}（基準維持）` : curLang === 'ko' ? `최대 SP: ${targetSp} (기본 유지)` : `SP 上限：${targetSp}（基準維持）`);
              const dualBadgeHtml = s.dualRoleFrontline
                ? `<div class="strategist-dual-note">${stratUi.dualRoleBadge || '⚔ 副長兼任・僅套用軍師光環（不重複加武力）'}</div>`
                : '';
              const sgLabel = curLang === 'en' ? 'Stratagem (Free 1×): ' : curLang === 'ja' ? '錦嚢（無料1回）：' : curLang === 'ko' ? '금낭 (무료 1회): ' : '錦囊（免費1次）：';
              const sgHtml = locSg
                ? `<div class="strategist-stratagem-note">📜 <strong>${sgLabel}${locSg.icon}${locSg.name}</strong> — ${locSg.shortDesc}</div>`
                : '';
              return `
              <div class="strategist-card ${isSel ? 'is-selected' : ''} ${isLocked ? 'is-locked' : ''}" data-strat-card="${s.id}">
                <div class="strategist-card-head">
                  <span>${s.icon || '🪶'} ${locS.name}</span>
                  <span class="hud-tag">INT ${s.int}</span>
                </div>
                <div class="strategist-card-role">${locS.role}</div>
                <div class="strat-sp-preview ${spBonus > 0 ? 'is-boosted' : ''}">${spPreviewTxt}</div>
                <div class="strategist-card-desc">${locS.passive}</div>
                ${sgHtml}
                ${dualBadgeHtml}
                <div style="display:flex;justify-content:flex-end;margin-top:3px;">
                  <button type="button" class="seg-btn ${isSel ? 'is-active' : ''}" data-appoint-strat="${s.id}" ${isLocked ? 'disabled' : ''}>${isSel ? (stratUi.current || '✓ 現任軍師') : (isLocked ? lockBtnLabel : (stratUi.appoint || '▸ 任命軍師'))}</button>
                </div>
              </div>`;
            }).join('');
          })()}
        </div>
      </div>
      <div class="setting-row" id="squad-warseal-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${sealUi.head || '🔱 名器戰印配裝（3 流派暗寶共鳴）'}</span>
          <span class="hud-tag" style="color:#ffe88f;">${(sealUi.tierFmt || '暗寶共鳴 {tier} 階（{found}/25）').replace('{tier}', activeSeal.tierRoman).replace('{found}', String(activeSeal.foundRelics))}</span>
        </div>
        <div class="setting-sub">${sealUi.sub || '依已尋獲暗寶數（0–4＝I 階｜5–12＝II 階｜13+＝III 階）動態升階！進場前自由切換主印流派（自動保存）。'}</div>
        <div class="warseal-grid" id="squad-warseal-grid">
          ${sealList.map((s) => {
            const locS = (sealUi.seals && sealUi.seals[s.id]) || {};
            const isSel = activeSeal.id === s.id;
            return `
              <div class="warseal-card ${isSel ? 'is-selected' : ''}" data-warseal-card="${s.id}">
                <div class="warseal-card-head">
                  <span>${s.icon} ${locS.name || s.name}</span>
                  <span class="hud-tag">T.${activeSeal.tierRoman}</span>
                </div>
                <div class="strategist-card-role">${locS.role || s.archetype}</div>
                <div class="strategist-card-desc">${formatSealDesc(s)}</div>
                <div style="display:flex;justify-content:flex-end;margin-top:3px;">
                  <button type="button" class="seg-btn ${isSel ? 'is-active' : ''}" data-equip-seal="${s.id}">${isSel ? (sealUi.active || '✓ 配裝中') : (sealUi.equip || '▸ 切換此戰印')}</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
      <div class="setting-row" id="squad-promotion-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${pT.promoHead || '⭐ 飛信隊轉職分岐（Lv.5 一轉・Lv.10 二轉覺醒）'}</span>
          <span class="hud-tag" style="color:${promo.branchId ? '#a4ffbb' : 'var(--accent-gold)'};">${promo.branchId ? `${promo.icon} ${locPromoTitle}` : (promo.unlocked ? (pT.promoReady || '可點選轉職！') : (pT.promoLvReqFmt || 'Lv.{lv}/5 解鎖').replace('{lv}', String(rank.lv)))}</span>
        </div>
        <div class="setting-sub">${promo.unlocked
          ? (pT.promoUnlockedSubFmt || '已達 Lv.{lv}（{tier}），可隨時免費切換流派，主動覺醒技即時生效！')
              .replace('{lv}', String(rank.lv))
              .replace('{tier}', promo.tier >= 2 ? (pT.promoTier2 || '二轉覺醒階') : (pT.promoTier1 || '一轉進階'))
          : (pT.promoLockedSubFmt || '目前 Lv.{lv} {rank}，升至 Lv.5 即可轉職並解鎖主動覺醒絕技，Lv.10 自動二轉！')
              .replace('{lv}', String(rank.lv))
              .replace('{rank}', locRankTitle)}</div>
        <div class="promo-branch-grid" id="squad-promo-grid">
          ${promoBranchesList.map((b) => {
            const isSel = promo.branchId === b.id;
            const pbOv = (curLang !== 'zh' && pT.promoBranches && pT.promoBranches[b.id]) || null;
            const bName = (pbOv && pbOv.name) || b.name;
            const activeTitle = promo.tier >= 2 ? ((pbOv && pbOv.t2Title) || b.t2Title) : ((pbOv && pbOv.t1Title) || b.t1Title);
            const activeDesc = promo.tier >= 2 ? ((pbOv && pbOv.t2Desc) || b.t2Desc) : ((pbOv && pbOv.t1Desc) || b.t1Desc);
            const awCfg = V2_CONFIG.awakeningSkills && V2_CONFIG.awakeningSkills[b.id];
            const awName = awCfg ? ((awCfg.names && (awCfg.names[curLang] || awCfg.names.zh)) || '') : '';
            return `
              <div class="promo-card ${isSel ? 'is-selected' : ''}" data-promo-card="${b.id}">
                <div class="promo-card-head">
                  <span>${b.icon} ${bName}</span>
                  <span class="hud-tag">${activeTitle}</span>
                </div>
                <div class="promo-card-desc">${activeDesc}</div>
                ${awName ? `<div class="promo-card-desc" style="color:var(--accent-gold);margin-top:2px;">${pT.promoActiveTag || '主動技：'}${awName}</div>` : ''}
                <div style="display:flex;justify-content:flex-end;margin-top:3px;">
                  <button type="button" class="seg-btn ${isSel ? 'is-active' : ''}" data-promo-branch="${b.id}" ${promo.unlocked ? '' : 'disabled'}>${isSel ? (pT.promoCurrent || '✓ 目前流派') : (promo.unlocked ? (pT.promoPick || '▸ 轉職此路線') : (pT.promoLockedBtn || '🔒 Lv.5 解鎖'))}</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
      <div class="setting-row" id="squad-titles-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${(pT.titlesHeadFmt || '🎖 大將軍稱號印章（{u}/{t}）').replace('{u}', String(unlockedTitleCount)).replace('{t}', String(allTitles.length))}</span>
          <span class="hud-tag" style="color:${equippedTitleObj ? '#ffe885' : 'var(--text-dim)'};">${equippedTitleObj ? (pT.titleEquippedFmt || '配戴中：{icon}{name}').replace('{icon}', equippedTitleObj.icon).replace('{name}', eqTitleLocName) : (pT.titleNone || '尚未配戴')}</span>
        </div>
        <div class="setting-sub">${pT.titlesSub || '點擊已解鎖稱號即可配戴！印章將烙印於標題看板、PNG 戰報證書與約戰分享文！'}</div>
        <div class="title-seal-grid" id="squad-title-seal-grid">
          ${allTitles.map((t) => {
            const locT = (v23T.titles && v23T.titles[t.id]) || t;
            return `
            <button type="button" class="title-seal-btn ${t.unlocked ? 'is-unlocked' : ''} ${t.equipped ? 'is-equipped' : ''}" data-title-id="${t.id}" ${t.unlocked ? '' : 'disabled'}>
              <span class="title-seal-head">
                <span>${t.unlocked ? t.icon : '🔒'} ${locT.name || t.name}</span>
                <span class="hud-tag">${t.equipped ? (pT.titleEquippedBtn || '✓ 配戴中') : (t.unlocked ? (pT.titleEquipBtn || '▸ 配戴') : (pT.titleLockedBtn || '未解鎖'))}</span>
              </span>
              <span class="title-seal-desc">${locT.desc || t.desc}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
      ${bondPairs.length > 0 ? `
      <div class="setting-row" id="squad-bond-wall-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-cyan);">${bUi.head}</span>
          <span class="hud-tag" style="color:#ffd86b;">Lv.1 / Lv.2 / Lv.3 MAX</span>
        </div>
        <div class="setting-sub">${bUi.sub}</div>
        <div class="bond-wall-grid" id="squad-bond-wall-grid">
          ${bondPairs.map((bp) => `
            <div class="bond-pair-card ${bp.isMax ? 'is-max' : ''}" data-bond-pair="${bp.id}">
              <div class="bond-pair-head">
                <span>${bp.icon} ${bp.name}</span>
                <span class="hud-tag" style="color:${bp.isMax ? '#ffe885' : '#9eefff'};">${bp.isMax ? '★ Lv.3 MAX' : `Lv.${bp.lv} (${bp.pts}/${bp.nextReq})`}</span>
              </div>
              <div class="bond-bar-track"><div class="bond-bar-fill" style="width:${bp.pct}%;"></div></div>
              <div class="bond-pair-passive" style="color:${bp.lv >= 2 ? '#8affc1' : 'var(--text-dim)'};">
                ${bp.lv >= 2 ? bUi.activeTag : bUi.lockPassive}：${bp.passiveDesc}
              </div>
              ${bp.lv >= 1 ? `<div class="bond-quote">${bp.banter}</div>` : ''}
              ${bp.isMax
                ? `<button type="button" class="seg-btn" data-bond-skit="${bp.id}" aria-expanded="false">${bUi.skitOpen}</button>
                   <div class="bond-skit-box hidden" id="bond-skit-${bp.id}">${bp.skit}</div>`
                : `<div class="setting-sub" style="font-size:9px;opacity:0.78;">${bUi.skitLock}</div>`}
            </div>`).join('')}
        </div>
      </div>` : ''}
      <div class="setting-row">
        <div>
          <div class="setting-label" style="color:var(--accent-gold);">${pT.oukiPanelTitle || '👑 王騎彩蛋助陣（第 6 席）'}</div>
          <div class="setting-sub">${oukiStatus.unlocked
            ? `${curLang === 'zh' ? `${oukiStatus.reason}｜` : ''}${oukiActive ? (pT.oukiActiveSub || '目前【彩蛋 6 人】計入彩蛋戰績') : (pT.oukiStdSub || '目前【標準 5 人】計入標準進度')}`
            : `🔒 ${curLang === 'zh' ? oukiStatus.reason : (pT.codexOukiLocked || 'Ch.1 Chest / OUKI')}`}</div>
        </div>
        <div class="seg-group" id="seg-squad-ouki">
          <button type="button" class="seg-btn ${oukiActive ? 'is-active' : ''}" data-ouki="true" ${oukiStatus.unlocked ? '' : 'disabled'}>${pT.oukiOnBtn || '開（彩蛋）'}</button>
          <button type="button" class="seg-btn ${!oukiActive ? 'is-active' : ''}" data-ouki="false" ${oukiStatus.unlocked ? '' : 'disabled'}>${pT.oukiOffBtn || '關（標準）'}</button>
        </div>
      </div>
      <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-cyan);">${(pT.rosterHeadFmt || '⚔ 飛信隊先發編隊（{a}/5 席・章節入隊 {r}/{tr}）')
            .replace('{a}', String(activeIds.length))
            .replace('{r}', String(recruitedCount))
            .replace('{tr}', String(totalRecruitable))}</span>
          <span class="hud-tag">Lv.${rank.lv} ${locRankTitle}</span>
        </div>
        ${typeof renderXpProgressBarHtml === 'function' ? renderXpProgressBarHtml(null, curLang, 'squad-xp-progress') : ''}
        ${squadStatusMsg ? `<div id="squad-status-msg" class="setting-sub" style="color:var(--accent-gold);">${squadStatusMsg}</div>` : `<div id="squad-status-msg" class="setting-sub">${pT.rosterSub || '通關 Ch.2（楚水）、Ch.4（岳雷）、Ch.6（那貴）自動入隊，可隨時與先發輪換！'}</div>`}
        <div class="squad-grid" id="hub-squad-grid">
          ${allAllies.map((ally) => {
            const isBase = GAME_CONFIG.allies.some((a) => a.id === ally.id);
            const inCh0Muster = isPrologueIncomplete(v2Progress) && campaignState.activeChapterId === 'ch0';
            const proUnlockedSet = new Set((v2Progress.prologue && v2Progress.prologue.unlockedIds) || PROLOGUE_START_SQUAD_IDS);
            const isUnlocked = isBase
              ? (!inCh0Muster || proUnlockedSet.has(ally.id))
              : (v2Progress.recruitedAllies || []).includes(ally.id);
            const isActive = activeIds.includes(ally.id);
            const isCaptain = ally.id === 'shin';
            const locA = getLocCodex(ally.id, curLang);
            const effStr = ally.str + rank.strBonus + relics.str + (promo.str || 0);
            const effHp = ally.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0);
            const ch0OriginTag = ally.id === 'en'
              ? (curLang === 'en' ? 'Ch.0 Vanguard Ally' : curLang === 'ja' ? 'Ch.0 先遣同行' : curLang === 'ko' ? 'Ch.0 선발대 동행' : 'Ch.0 官道先遣同行')
              : ally.id === 'suugen'
                ? (curLang === 'en' ? 'Ch.0 Volunteer Ally' : curLang === 'ja' ? 'Ch.0 義勇同行' : curLang === 'ko' ? 'Ch.0 의용군 동행' : 'Ch.0 校場義勇同行')
                : ally.id === 'kyokai'
                  ? (curLang === 'en' ? 'Ch.0 Temp. Companion' : curLang === 'ja' ? 'Ch.0 暫定同行' : curLang === 'ko' ? 'Ch.0 임시 동행' : 'Ch.0 循戰火暫列同行')
                  : (curLang === 'en' ? 'Ch.0 Road Muster' : curLang === 'ja' ? 'Ch.0 官道集結' : curLang === 'ko' ? 'Ch.0 관도 집결' : 'Ch.0 官道集結');
            const unlockTxt = isBase && inCh0Muster
              ? ch0OriginTag
              : (curLang === 'zh'
                  ? (ally.unlockHint || pT.recruitFallback || '推章入隊')
                  : (recruitChTagMap[ally.id] ? `${recruitChTagMap[ally.id]} ${pT.shortCleared || 'Clear'}` : (pT.recruitFallback || 'Recruit')));
            const previewTag = curLang === 'en' ? 'Recruit Preview' : curLang === 'ja' ? '合流プレビュー' : curLang === 'ko' ? '합류 미리보기' : '入隊預覽';
            const locTrait = (typeof getLocHeroTrait === 'function') ? getLocHeroTrait(ally.id, curLang) : null;
            const traitHtml = locTrait
              ? `<div class="squad-card-trait" title="${locTrait.icon} ${locTrait.name}：${locTrait.shortDesc}"><strong>${locTrait.icon} ${locTrait.name}</strong><span>${locTrait.shortDesc}</span></div>`
              : '';
            const actionBtn = isCaptain
              ? `<span class="hud-tag" style="color:var(--accent-gold);">${pT.captainFixed || '隊長固定'}</span>`
              : !isUnlocked
                ? `<span class="hud-tag">🔒 ${unlockTxt}</span>`
                : `<button type="button" class="seg-btn ${isActive ? 'is-active' : ''}" data-squad-toggle="${ally.id}">${isActive ? (pT.activeBenchBtn || '先發中・換下') : (pT.deployBtn || '▸ 上陣先發')}</button>`;
            return `
              <div class="squad-card ${isActive ? 'is-active' : ''} ${!isUnlocked ? 'is-locked' : ''}" data-ally-id="${ally.id}">
                <div class="squad-card-top">
                  <span class="squad-card-name">${isActive ? '★ ' : ''}${locA.name || ally.name}</span>
                  <span class="squad-card-role">${!isUnlocked ? `<span class="squad-preview-tag">${previewTag}</span>` : (locA.role || ally.roleTag || pT.squadName || '飛信隊')}</span>
                </div>
                <div class="squad-card-stats">${!isUnlocked ? `${previewTag}：` : ''}${pT.statStr || '武'} ${ally.str}→${effStr}｜${pT.statHp || '兵'} ${ally.maxHp}→${effHp}｜${pT.statMorale || '士'} ${ally.morale}</div>
                ${traitHtml}
                <div style="display:flex;justify-content:flex-end;margin-top:2px;">${actionBtn}</div>
              </div>`;
          }).join('')}
        </div>
      </div>
      <div class="setting-row" id="squad-gear-panel" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${(pT.gearHeadFmt || '🎒 全 {t} 件暗寶裝備欄（已裝備 {f}/{t}・套裝共鳴 {sa}/{st}）')
            .replace(/\{t\}/g, String(relics.totalCount))
            .replace('{f}', String(relics.foundCount))
            .replace('{sa}', String(setInfo.activeCount))
            .replace('{st}', String(setInfo.totalCount))}</span>
          <button type="button" class="seg-btn" id="btn-squad-goto-relics">${pT.gearSettingsBtn || '📋 設定詳表'}</button>
        </div>
        <div class="setting-sub">${pT.gearSub || '全軍加成拆解：基礎值 → 暗寶＋已啟動套裝＋階級轉職實值（永久生效、重載不疊加）：'}</div>
        <div class="gear-stat-grid" id="squad-gear-compare">
          <div class="gear-stat-chip" title="${curLang === 'en' ? `Rank +${rank.strBonus} · Relics +${relics.str} · Promo +${promo.str || 0}` : `階級 +${rank.strBonus}・暗寶 +${relics.str}・轉職 +${promo.str || 0}`}"><span>${curLang === 'en' ? 'Party STR Bonus' : curLang === 'ja' ? '全軍武力補正' : curLang === 'ko' ? '전군 무력 보정' : '全軍武力總加'}</span><strong>+${rank.strBonus + relics.str + (promo.str || 0)}</strong></div>
          <div class="gear-stat-chip" title="${curLang === 'en' ? `Rank +${rank.hpBonus} · Relics +${relics.hp} · Promo +${promo.hp || 0}` : `階級 +${rank.hpBonus}・暗寶 +${relics.hp}・轉職 +${promo.hp || 0}`}"><span>${curLang === 'en' ? 'Party HP Bonus' : curLang === 'ja' ? '全軍兵力補正' : curLang === 'ko' ? '전군 병력 보정' : '全軍兵力總加'}</span><strong>+${rank.hpBonus + relics.hp + (promo.hp || 0)}</strong></div>
          <div class="gear-stat-chip"><span>${pT.gearMaxSp || 'SP 上限'} (+${maxSpNow - maxSpBase})</span><strong>${maxSpBase}→${maxSpNow}</strong></div>
          <div class="gear-stat-chip"><span>${pT.gearRations || '軍糧上限'} (+${rationsNow - rationsBase})</span><strong>${rationsBase}→${rationsNow}</strong></div>
          <div class="gear-stat-chip"><span>${pT.gearFire || '火計威力'}</span><strong>0→+${relics.fire}</strong></div>
          <div class="gear-stat-chip"><span>${pT.gearSpeed || '行軍移速'}</span><strong>100%→${speedNow}%</strong></div>
        </div>
        <div class="gear-party-strip" id="squad-party-breakdown">
          ${getActiveSquadDefs().map((ally) => {
            const locA = getLocCodex(ally.id, curLang);
            const effStr = ally.str + rank.strBonus + relics.str + (promo.str || 0);
            const effHp = ally.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0);
            const tip = curLang === 'en'
              ? `Rank +${rank.strBonus}/${rank.hpBonus} · Relics +${relics.str}/${relics.hp} · Promo +${promo.str || 0}/${promo.hp || 0}`
              : `階級 +${rank.strBonus}/+${rank.hpBonus}・暗寶 +${relics.str}/+${relics.hp}・轉職 +${promo.str || 0}/+${promo.hp || 0}`;
            return `<div class="gear-party-chip" title="${tip}"><strong>${locA.name || ally.name}</strong><span>${pT.statStr || '武'} ${ally.str}→${effStr} · ${pT.statHp || '兵'} ${ally.maxHp}→${effHp}</span></div>`;
          }).join('')}
        </div>
        ${(() => {
          const mUi = (deepTNow && deepTNow.masterRelicUi) || {};
          const mBuild = (typeof getMasterRelicBuild === 'function') ? getMasterRelicBuild(true) : { maxSlots: 2, slotIds: [], slots: [] };
          const maxS = mBuild.maxSlots || 2;
          const slotCards = Array.from({ length: maxS }, (_, idx) => {
            const entry = mBuild.slots[idx] || null;
            if (!entry) {
              return `
                <div class="master-relic-slot is-empty" data-master-slot-idx="${idx}">
                  <div class="master-slot-head"><span>◇ ${(mUi.slotLabelFmt || '戰術主槽 {n}').replace('{n}', String(idx + 1))}</span><span class="hud-tag">${mUi.emptyTag || '空槽'}</span></div>
                  <div class="master-slot-sub">${mUi.emptyHint || '點選下方已尋獲暗寶「💠 裝入主槽」啟動進階流派詞條'}</div>
                </div>`;
            }
            const locMR = getLocRelic(entry.relic, curLang);
            const locMA = (typeof getLocMasterArchetype === 'function') ? getLocMasterArchetype(entry.archetype, curLang) : entry.archetype;
            const dimNote = entry.weight < 1 ? (mUi.stackNote || '（同流派 70%）') : '';
            return `
              <div class="master-relic-slot is-filled" data-master-slot-idx="${idx}" data-master-relic-id="${entry.relic.id}">
                <div class="master-slot-head">
                  <span>${entry.archetype.icon} <strong>${locMR.name}</strong></span>
                  <button type="button" class="seg-btn master-slot-remove" data-toggle-master-relic="${entry.relic.id}">${mUi.removeBtn || '✕ 卸下'}</button>
                </div>
                <div class="master-slot-arch">${locMA.name}${dimNote}</div>
                <div class="master-slot-sub">${locMA.shortEffect}</div>
              </div>`;
          }).join('');
          return `
            <div class="master-relic-panel" id="squad-master-relic-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="setting-label" style="color:var(--accent-cyan);">${(mUi.headFmt || '💠 暗寶戰術主槽構築（{c}/{m} 槽）').replace('{c}', String(mBuild.slotIds.length)).replace('{m}', String(maxS))}</span>
                <span class="hud-tag" style="color:#a4ffbb;">${mUi.keepBaseBadge || '25件基礎加成照常保留'}</span>
              </div>
              <div class="setting-sub">${mUi.sub || '已尋獲暗寶除永久疊加面板外，另可挑選 2 件裝入「戰術主槽」啟動進階流派詞條（自由搭配破陣／奇策／續航／連攜／破盾；FX2- 完整備份）。'}</div>
              <div class="master-relic-slot-grid" id="squad-master-relic-slots">${slotCards}</div>
            </div>`;
        })()}
        <div class="set-resonance-grid" id="squad-set-bonuses">
          ${setInfo.sets.map((s) => {
            const locS = getLocSet(s, curLang);
            const missingCnt = Math.max(0, s.total - s.found);
            const statusTag = s.active
              ? (curLang === 'en' ? '✦ Active' : curLang === 'ja' ? '✦ 発動中' : curLang === 'ko' ? '✦ 발동 중' : '✦ 生效中')
              : (curLang === 'en' ? `Inactive · Need ${missingCnt}` : curLang === 'ja' ? `未発動・あと${missingCnt}` : curLang === 'ko' ? `미발동 · ${missingCnt}개 필요` : `未啟動・差${missingCnt}件`);
            return `
            <div class="set-resonance-pill ${s.active ? 'is-active' : 'is-inactive'}" data-set-ch="${s.chapterId}">
              <strong>${s.active ? '✦' : '◇'} ${locS.name} (${s.found}/${s.total})</strong>
              <span>${locS.effect}</span>
              <em class="${s.active ? 'set-active-tag' : 'set-inactive-tag'}">${statusTag}</em>
            </div>`;
          }).join('')}
        </div>
        <div class="relic-ch-strip" id="squad-relic-filters">
          <button type="button" class="relic-ch-pill ${squadRelicFilter === 'all' ? 'is-active' : ''}" data-sq-filter="all">${pT.filterAll || '全部'} ${relics.totalCount}</button>
          <button type="button" class="relic-ch-pill is-done ${squadRelicFilter === 'owned' ? 'is-active' : ''}" data-sq-filter="owned">${pT.filterOwned || '已裝備'} ${relics.foundCount}</button>
          <button type="button" class="relic-ch-pill ${squadRelicFilter === 'missing' ? 'is-active' : ''}" data-sq-filter="missing">${pT.filterMissing || '未取得'} ${relics.totalCount - relics.foundCount}</button>
        </div>
        <div class="relic-list" id="squad-relic-list">
          ${(() => {
            const mUiList = (deepTNow && deepTNow.masterRelicUi) || {};
            const equippedSet = new Set((typeof getMasterRelicBuild === 'function') ? getMasterRelicBuild(true).slotIds : []);
            return squadRelicsFiltered.length > 0 ? squadRelicsFiltered.map((it) => {
              const locR = getLocRelic(it, curLang);
              const locRCh = getLocChapter(it.chapterId, curLang);
              const srcLabel = it.sourceType === 'chest' ? (pT.relicSourceChest || it.sourceLabel) : (pT.relicSourceNode || it.sourceLabel);
              const arch = (typeof getRelicMasterArchetype === 'function') ? getRelicMasterArchetype(it.id) : null;
              const locArch = (arch && typeof getLocMasterArchetype === 'function') ? getLocMasterArchetype(arch, curLang) : arch;
              const isSocketed = equippedSet.has(it.id);
              const subLine = curLang === 'zh'
                ? `${it.effect}｜來源：${it.hint}`
                : `${locR.effect} | ${locRCh.shortTitle} (${srcLabel})`;
              const masterLine = locArch
                ? `<div class="relic-master-perk">${mUiList.perkPrefix || '💠 主槽詞條：'}${locArch.icon} ${locArch.name}（${locArch.shortEffect}）</div>`
                : '';
              const socketBtn = it.found && arch
                ? `<button type="button" class="seg-btn relic-socket-btn ${isSocketed ? 'is-active' : ''}" data-toggle-master-relic="${it.id}">${isSocketed ? (mUiList.equippedBtn || '✓ 主槽生效中') : (mUiList.equipBtn || '💠 裝入主槽')}</button>`
                : '';
              return `
              <div class="relic-item ${it.found ? 'is-owned' : ''} ${isSocketed ? 'is-master-socketed' : ''}" data-relic-id="${it.id}">
                <div class="relic-item-head">
                  <span class="relic-item-name">${it.found ? '◆' : '◇'} [${locRCh.shortTitle}] ${locR.name}</span>
                  <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end;">
                    <span class="relic-source-tag ${it.sourceType === 'chest' ? 'is-chest' : ''}">${srcLabel}</span>
                    <span class="relic-item-tag">${it.found ? (pT.relicActiveTag || '裝備生效') : (pT.relicMissingTag || '未取得')}</span>
                    ${socketBtn}
                  </div>
                </div>
                <div class="relic-item-sub">${subLine}</div>
                ${masterLine}
              </div>`;
            }).join('') : `<div class="setting-sub" style="padding:6px;text-align:center;color:var(--accent-green);">${pT.relicAllDone || '🎉 此分類已全數收齊！'}</div>`;
          })()}
        </div>
      </div>
    `;

    const stratGrid = document.getElementById('squad-strategist-grid');
    if (stratGrid) {
      stratGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-appoint-strat]');
        if (!btn || btn.disabled) return;
        const res = setActiveStrategist(btn.dataset.appointStrat);
        if (res.ok) RetroSFX.formation();
        else RetroSFX.debuff();
        squadStatusMsg = res.msg;
        renderSquad();
      });
    }

    const squadRestBar = document.getElementById('squad-camp-rest-bar');
    if (squadRestBar && typeof MapExplorer !== 'undefined') {
      squadRestBar.addEventListener('click', (e) => {
        const restBtn = e.target.closest('#btn-squad-camp-rest');
        if (restBtn) {
          const res = MapExplorer.campRest({ force: true, auto: false });
          if (res && res.ok) {
            squadStatusMsg = res.msg;
            renderSquad();
          }
          return;
        }
        const marchBtn = e.target.closest('#btn-squad-march-camp');
        if (marchBtn) {
          if (DOM.hubDialog && DOM.hubDialog.open) DOM.hubDialog.close();
          MapExplorer.marchBackToCamp();
          return;
        }
        const itemBtn = e.target.closest('button[data-squad-field-item]');
        if (itemBtn) {
          const res = MapExplorer.useFieldItemOnAlly(itemBtn.dataset.squadFieldItem);
          if (res && res.msg) {
            squadStatusMsg = res.msg;
            renderSquad();
          }
        }
      });
    }

    const presetGrid = document.getElementById('squad-preset-grid');
    if (presetGrid) {
      presetGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-apply-preset]');
        if (!btn || typeof applyQuickBuildPreset !== 'function') return;
        const res = applyQuickBuildPreset(btn.dataset.applyPreset);
        if (res && res.ok) {
          RetroSFX.formation();
          squadStatusMsg = res.msg;
          renderSquad();
        }
      });
    }

    const warSealGrid = document.getElementById('squad-warseal-grid');
    if (warSealGrid) {
      warSealGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-equip-seal]');
        if (!btn || btn.disabled) return;
        const res = setActiveWarSeal(btn.dataset.equipSeal);
        if (res.ok) RetroSFX.formation();
        else RetroSFX.debuff();
        squadStatusMsg = res.msg;
        renderSquad();
      });
    }

    const promoGrid = document.getElementById('squad-promo-grid');
    if (promoGrid) {
      promoGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-promo-branch]');
        if (!btn || btn.disabled) return;
        const res = setPromotionBranch(btn.dataset.promoBranch);
        if (res.ok) RetroSFX.levelUp();
        else RetroSFX.debuff();
        squadStatusMsg = res.msg;
        renderSquad();
      });
    }

    const titleSealGrid = document.getElementById('squad-title-seal-grid');
    if (titleSealGrid && typeof BattleMvpAndTitles !== 'undefined') {
      titleSealGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-title-id]');
        if (!btn || btn.disabled) return;
        const ok = BattleMvpAndTitles.equipTitle(btn.dataset.titleId);
        if (ok) {
          const def = BattleMvpAndTitles.getTitleDef(btn.dataset.titleId);
          RetroSFX.formation();
          squadStatusMsg = def ? `🎖 已配戴稱號印章【${def.icon}${def.name}】！已同步至標題與戰報證書！` : '🎖 稱號印章已更新！';
          renderSquad();
        }
      });
    }

    const bondWallGrid = document.getElementById('squad-bond-wall-grid');
    if (bondWallGrid) {
      bondWallGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-bond-skit]');
        if (!btn) return;
        const pairId = btn.dataset.bondSkit;
        const box = document.getElementById(`bond-skit-${pairId}`);
        if (!box) return;
        const willOpen = box.classList.contains('hidden');
        box.classList.toggle('hidden', !willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        btn.textContent = willOpen ? bUi.skitClose : bUi.skitOpen;
        RetroSFX.click();
      });
    }

    const segOuki = document.getElementById('seg-squad-ouki');
    if (segOuki) {
      segOuki.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn || btn.disabled) return;
        RetroSFX.click();
        const enable = btn.dataset.ouki === 'true';
        const res = syncOukiPartyToggle(enable);
        squadStatusMsg = res && res.ok
          ? (enable
              ? '👑 已開啟王騎彩蛋編制（6人），之後勝場將計入「彩蛋戰績」。'
              : '🏅 已關閉王騎回到標準 5 人飛信隊，之後勝場計入「標準進度」。')
          : `🔒 ${(res && res.msg) || oukiStatus.reason}`;
        renderSquad();
      });
    }

    const gotoRelics = document.getElementById('btn-squad-goto-relics');
    if (gotoRelics) {
      gotoRelics.addEventListener('click', () => {
        RetroSFX.click();
        activeTab = 'settings';
        renderTab();
        const auditEl = document.getElementById('hub-relic-audit');
        if (auditEl) auditEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const sqFilters = document.getElementById('squad-relic-filters');
    if (sqFilters) {
      sqFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-sq-filter]');
        if (!btn) return;
        RetroSFX.click();
        squadRelicFilter = btn.dataset.sqFilter;
        renderSquad();
      });
    }

    const gearPanel = document.getElementById('squad-gear-panel');
    if (gearPanel && typeof toggleMasterRelicSlot === 'function') {
      gearPanel.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-toggle-master-relic]');
        if (!btn || btn.disabled) return;
        const res = toggleMasterRelicSlot(btn.dataset.toggleMasterRelic);
        if (res.ok) RetroSFX.formation();
        else RetroSFX.debuff();
        squadStatusMsg = res.msg;
        renderSquad();
      });
    }

    const grid = document.getElementById('hub-squad-grid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-squad-toggle]');
        if (!btn) return;
        const res = toggleSquadMember(btn.dataset.squadToggle);
        if (res.ok) RetroSFX.formation();
        else RetroSFX.debuff();
        squadStatusMsg = res.msg;
        renderSquad();
      });
    }
  }

  function renderStickers() {
    destroyCodexSprite();
    const curLang = MuseCopy.getLang();
    const v34T = getV34Text(curLang);
    const rank = getCurrentRank();
    const maxLv = getMaxLevel();
    const locRank = getLocRankTitle(rank.lv, rank.title, curLang);
    const nextRank = V2_CONFIG.ranks.find((r) => r.lv === rank.lv + 1);
    const locNext = nextRank ? getLocRankTitle(nextRank.lv, nextRank.title, curLang) : '';
    const xpLine = nextRank
      ? (curLang === 'en'
          ? `EXP ${v2Progress.xp} / ${nextRank.xp} (Next: ${locNext} · Max Lv.${maxLv})`
          : curLang === 'ja'
            ? `EXP ${v2Progress.xp} / ${nextRank.xp}（次：${locNext}・上限 Lv.${maxLv}）`
            : curLang === 'ko'
              ? `EXP ${v2Progress.xp} / ${nextRank.xp} (다음: ${locNext} · 최대 Lv.${maxLv})`
              : `EXP ${v2Progress.xp} / ${nextRank.xp}（距 ${locNext}・上限 Lv.${maxLv}）`)
      : (curLang === 'en'
          ? `EXP ${v2Progress.xp} (MAX Lv.${maxLv} Reached!)`
          : curLang === 'ja'
            ? `EXP ${v2Progress.xp}（最高階級 Lv.${maxLv} 到達！）`
            : curLang === 'ko'
              ? `EXP ${v2Progress.xp} (최고 계급 Lv.${maxLv} 달성!)`
              : `EXP ${v2Progress.xp}（已達最高等級 Lv.${maxLv}！）`);
    const stdStats = v2Progress.standardStats || { wins: v2Progress.totalWins, duelWins: v2Progress.duelWinsTotal };
    const bonusStats = v2Progress.bonusStats || { wins: 0, duelWins: 0 };
    const relics = getRelicBonuses();
    const rankHead = curLang === 'en'
      ? `Hi Shin Rank: Lv.${rank.lv}/${maxLv} ${locRank}`
      : curLang === 'ja'
        ? `飛信隊階級：Lv.${rank.lv}/${maxLv} ${locRank}`
        : curLang === 'ko'
          ? `비신대 계급: Lv.${rank.lv}/${maxLv} ${locRank}`
          : `飛信隊階級：Lv.${rank.lv}/${maxLv} ${locRank}`;

    const aura = getEndgameHiShinAura(rank.lv);
    const seals = normalizeHardSeals(v2Progress.hardSeals);
    const totalCh = CAMPAIGN_CHAPTERS.length;
    const auraTitle = aura
      ? (aura.tier >= 2
          ? (curLang === 'en'
              ? '👑 Peerless Great General Aura (Lv.20 Active)'
              : curLang === 'ja'
                ? '👑 天下無双の大将軍オーラ（Lv.20 発動中）'
                : curLang === 'ko'
                  ? '👑 천하무쌍 대장군 오라 (Lv.20 발동 중)'
                  : '👑 天下無雙大將軍光環（Lv.20 生效中）')
          : (curLang === 'en'
              ? '⚡ Hi Shin War God Aura (Lv.15 Active)'
              : curLang === 'ja'
                ? '⚡ 飛信軍神オーラ（Lv.15 発動中）'
                : curLang === 'ko'
                  ? '⚡ 비신 군신 오라 (Lv.15 발동 중)'
                  : '⚡ 飛信軍神光環（Lv.15 生效中）'))
      : (curLang === 'en'
          ? '🔒 Endgame Hi Shin Auras (Lv.15 / Lv.20)'
          : curLang === 'ja'
            ? '🔒 終盤・飛信軍神オーラ（Lv.15／Lv.20 解放）'
            : curLang === 'ko'
              ? '🔒 종반 비신대 오라 (Lv.15 / Lv.20 해금)'
              : '🔒 終盤飛信軍神光環（Lv.15／Lv.20 解鎖）');
    const auraDesc = aura
      ? (aura.tier >= 2
          ? (curLang === 'en'
              ? '+45% Start Gauge · +12 Morale · +6 SP/Turn · +18% Charge DMG · +1 Shield Break'
              : curLang === 'ja'
                ? '開幕軍気+45%・全軍士気+12・毎T SP+6・突撃+18%・突撃/金閃破盾+1'
                : curLang === 'ko'
                  ? '개막 군기+45% · 전군 사기+12 · 매턴 SP+6 · 돌격+18% · 돌격/금섬 파방+1'
                  : '開局軍氣+45%・全軍士氣+12・每回合 SP+6・高士氣突擊+18%・突擊/金閃破盾+1')
          : (curLang === 'en'
              ? '+25% Start Gauge · +6 Morale · +3 SP/Turn · +10% Charge DMG (Lv.20 upgrades to Peerless)'
              : curLang === 'ja'
                ? '開幕軍気+25%・全軍士気+6・毎T SP+3・突撃+10%（Lv.20で天下無双へ進化）'
                : curLang === 'ko'
                  ? '개막 군기+25% · 전군 사기+6 · 매턴 SP+3 · 돌격+10% (Lv.20 천하무쌍 진화)'
                  : '開局軍氣+25%・全軍士氣+6・每回合 SP+3・高士氣突擊+10%（Lv.20 晉升天下無雙）'))
      : (curLang === 'en'
          ? 'Lv.15 War God (+25% Gauge, +3 SP/T, +10% Charge) · Lv.20 Peerless (+45% Gauge, +6 SP/T, +1 Break)'
          : curLang === 'ja'
            ? 'Lv.15 飛信軍神（軍気+25%・SP+3・突撃+10%）｜Lv.20 天下無双（軍気+45%・SP+6・破盾+1）'
            : curLang === 'ko'
              ? 'Lv.15 비신 군신(군기+25%·SP+3·돌격+10%) | Lv.20 천하무쌍(군기+45%·SP+6·파방+1)'
              : 'Lv.15 飛信軍神（軍氣+25%・SP+3・突擊+10%）｜Lv.20 天下無雙（軍氣+45%・SP+6・破盾+1）');
    const sealsLine = curLang === 'en'
      ? `🏅 Grand General Gold Seals · 🎖 Manual (No-AUTO) ${seals.manual.length}/${totalCh} · 👑 Flawless ${seals.flawless.length}/${totalCh}`
      : curLang === 'ja'
        ? `🏅 千人将金印 · 🎖 手動制覇（AUTOなし）${seals.manual.length}/${totalCh} · 👑 無傷制覇 ${seals.flawless.length}/${totalCh}`
        : curLang === 'ko'
          ? `🏅 천인장 금인 · 🎖 수동 제패(No-AUTO) ${seals.manual.length}/${totalCh} · 👑 무손실 제패 ${seals.flawless.length}/${totalCh}`
          : `🏅 千人將金印｜🎖 手操制霸（無AUTO）${seals.manual.length}/${totalCh}・👑 無傷制霸 ${seals.flawless.length}/${totalCh}`;

    DOM.hubBody.innerHTML = `
      <div class="setting-row">
        <div>
          <div class="setting-label" style="color:var(--accent-gold);">${rankHead}</div>
          <div class="setting-sub">${xpLine} · ${v34T.stdWins} ${stdStats.wins}${bonusStats.wins > 0 || v2Progress.usedEasterEgg ? ` · ${v34T.bonusWins} ${bonusStats.wins}` : ''} · ${v34T.relics} ${relics.foundCount}/${relics.totalCount}</div>
        </div>
        <button type="button" class="seg-btn is-active" id="btn-hub-share-card">${v34T.shareBtn}</button>
      </div>
      <div class="setting-row" id="hub-endgame-honors" style="border-color:${aura ? 'rgba(255,216,77,0.72)' : 'rgba(77,227,255,0.32)'};background:${aura ? 'linear-gradient(90deg,rgba(118,28,18,0.38),rgba(136,96,18,0.28))' : 'rgba(10,18,36,0.65)'};">
        <div style="min-width:0;">
          <div class="setting-label" style="color:${aura ? '#ffe885' : 'var(--accent-cyan)'};">${auraTitle}</div>
          <div class="setting-sub">${auraDesc}</div>
          <div class="setting-sub" style="color:#ffd84d;margin-top:3px;">${sealsLine}</div>
        </div>
      </div>
      <div class="sticker-grid">
        ${V2_CONFIG.stickers.map((s) => {
          const unlocked = v2Progress.stickers.includes(s.id);
          const locS = getLocSticker(s, curLang);
          return `
            <div class="sticker-card ${unlocked ? 'is-unlocked' : ''}">
              <div class="sticker-icon">${s.icon}</div>
              <div style="min-width:0;">
                <div class="sticker-name">${unlocked ? locS.name : v34T.lockedSticker}</div>
                <div class="sticker-desc">${locS.desc}</div>
              </div>
            </div>`;
        }).join('')}
      </div>
    `;
    const btnShare = document.getElementById('btn-hub-share-card');
    if (btnShare) {
      btnShare.addEventListener('click', () => {
        RetroSFX.click();
        DOM.hubDialog.close();
        ShareCard.open();
      });
    }
  }

  function renderSettings() {
    destroyCodexSprite();
    syncCh1ChestsToMapState();
    reconcileLegacyRelicsAndUnlocks(campaignState, v2Progress);
    const curLang = MuseCopy.getLang();
    const uiT = getUiText(curLang);
    const v34T = getV34Text(curLang);
    const pwCode = encodeRetroPassword();
    const rank = getCurrentRank();
    const maxLv = getMaxLevel();
    const locRank = getLocRankTitle(rank.lv, rank.title, curLang);
    const oukiStatus = getOukiUnlockStatus();
    const oukiActive = isOukiActiveInParty();
    const relics = getRelicBonuses();
    const promo = getPromotionBonus();
    const stdStats = v2Progress.standardStats || { wins: v2Progress.totalWins, duelWins: v2Progress.duelWinsTotal };
    const bonusStats = v2Progress.bonusStats || { wins: 0, duelWins: 0 };
    const shinBase = GAME_CONFIG.allies[0];
    const shinStrNow = shinBase.str + rank.strBonus + relics.str + (promo.str || 0);
    const shinHpNow = shinBase.maxHp + rank.hpBonus + relics.hp + (promo.hp || 0);
    const maxSpBase = GAME_CONFIG.strategist.maxSp;
    const maxSpNow = getMaxSpLimit();
    const rationsBase = GAME_CONFIG.items[0] ? GAME_CONFIG.items[0].initialCount : 5;
    const rationsNow = getBaseRationsLimit();
    const speedNow = 100 + relics.speedPct;
    const oukiSubText = oukiStatus.unlocked
      ? (curLang === 'zh'
          ? `${oukiStatus.reason}｜${v34T.stdWins} ${stdStats.wins}・${v34T.bonusWins} ${bonusStats.wins}`
          : v34T.oukiUnlockedFmt.replace('{sw}', String(stdStats.wins)).replace('{bw}', String(bonusStats.wins)))
      : `🔒 ${curLang === 'zh' ? oukiStatus.reason : v34T.oukiLockedHint}`;
    const oukiToggleHtml = `
      <div class="setting-row">
        <div>
          <div class="setting-label" style="color:var(--accent-gold);">${v34T.oukiTitle}</div>
          <div class="setting-sub">${oukiSubText}</div>
        </div>
        <div class="seg-group" id="seg-ouki-toggle">
          <button type="button" class="seg-btn ${oukiActive ? 'is-active' : ''}" data-ouki="true" ${oukiStatus.unlocked ? '' : 'disabled'}>${v34T.oukiOn}</button>
          <button type="button" class="seg-btn ${!oukiActive ? 'is-active' : ''}" data-ouki="false" ${oukiStatus.unlocked ? '' : 'disabled'}>${v34T.oukiOff}</button>
        </div>
      </div>`;

    const encModeNow = getEncounterModeCfg();
    const encDescNow = (v34T.encDescs && v34T.encDescs[encModeNow.id]) || encModeNow.desc;
    const defBadge = (val) => `<span class="setting-default-tag">${v34T.defPrefix || '預設'}：${val}</span>`;

    DOM.hubBody.innerHTML = `
      <div class="setting-legend-bar">${v34T.settingsLegend || '✨ 金框亮起＝目前啟用中｜藍框「預設：…」為原廠建議值（重新整理自動保留）'}</div>
      <div class="setting-section-head">${v34T.secBasic || '🎮 基本與戰鬥操控'}</div>
      <div class="setting-row">
        <div><div class="setting-label">🌐 ${uiT.langLabel}${defBadge('繁中')}</div><div class="setting-sub">${v34T.langSub}</div></div>
        <div class="seg-group" data-pref="lang" id="seg-ui-lang">
          <button type="button" class="seg-btn ${curLang === 'zh' ? 'is-active' : ''}" data-val="zh">繁中</button>
          <button type="button" class="seg-btn ${curLang === 'ja' ? 'is-active' : ''}" data-val="ja">日本語</button>
          <button type="button" class="seg-btn ${curLang === 'en' ? 'is-active' : ''}" data-val="en">EN</button>
          <button type="button" class="seg-btn ${curLang === 'ko' ? 'is-active' : ''}" data-val="ko">한국어</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.diffLabel}${defBadge(v34T.diffNormal)}</div><div class="setting-sub">${v34T.diffSub}</div></div>
        <div class="seg-group" data-pref="difficulty">
          <button type="button" class="seg-btn ${v2Prefs.difficulty === 'kid' ? 'is-active' : ''}" data-val="kid">${v34T.diffKid}</button>
          <button type="button" class="seg-btn ${v2Prefs.difficulty === 'normal' ? 'is-active' : ''}" data-val="normal">${v34T.diffNormal}</button>
          <button type="button" class="seg-btn ${v2Prefs.difficulty === 'hard' ? 'is-active' : ''}" data-val="hard">${v34T.diffHard}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.skipPrologueLabel || '🌱 新手村序章（Ch.0）'}${defBadge(v34T.skipProloguePlay || '體驗集結')}</div><div class="setting-sub">${v34T.skipPrologueSub || '新開局從 2 人集結至 5 人再赴 Ch.1；切換「略過」可立即滿編 5 人直進 Ch.1'}</div></div>
        <div class="seg-group" data-pref="skipPrologue" id="seg-skip-prologue">
          <button type="button" class="seg-btn ${!v2Prefs.skipPrologue ? 'is-active' : ''}" data-val="false">${v34T.skipProloguePlay || '體驗集結'}</button>
          <button type="button" class="seg-btn ${v2Prefs.skipPrologue ? 'is-active' : ''}" data-val="true">${v34T.skipPrologueSkip || '⏩ 略過→Ch.1'}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.encLabel}${defBadge(v34T.encNormal)}</div><div class="setting-sub" id="setting-enc-mode-desc">${encDescNow}</div></div>
        <div class="seg-group" data-pref="encounterMode" id="seg-encounter-mode">
          <button type="button" class="seg-btn ${v2Prefs.encounterMode === 'normal' ? 'is-active' : ''}" data-val="normal">${v34T.encNormal}</button>
          <button type="button" class="seg-btn ${v2Prefs.encounterMode === 'lure' ? 'is-active' : ''}" data-val="lure">${v34T.encLure}</button>
          <button type="button" class="seg-btn ${v2Prefs.encounterMode === 'avoid' ? 'is-active' : ''}" data-val="avoid">${v34T.encAvoid}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.qteLabel}${defBadge(v34T.on)}</div><div class="setting-sub">${v34T.qteSub}</div></div>
        <div class="seg-group" data-pref="activeTiming">
          <button type="button" class="seg-btn ${v2Prefs.activeTiming !== false ? 'is-active' : ''}" data-val="true">${v34T.on}</button>
          <button type="button" class="seg-btn ${v2Prefs.activeTiming === false ? 'is-active' : ''}" data-val="false">${v34T.off}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.wildAutoLabel || '🤖 野戰續開 AUTO'}${defBadge(v34T.off)}</div><div class="setting-sub">${v34T.wildAutoSub || '開啟後連續野戰自動保留 AUTO 省手操；遇 BOSS／章節戰仍自動暫停防翻車'}</div></div>
        <div class="seg-group" data-pref="persistWildAuto" id="seg-persist-wild-auto">
          <button type="button" class="seg-btn ${v2Prefs.persistWildAuto ? 'is-active' : ''}" data-val="true">${v34T.on}</button>
          <button type="button" class="seg-btn ${!v2Prefs.persistWildAuto ? 'is-active' : ''}" data-val="false">${v34T.off}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.crtLabel}${defBadge(v34T.crtClassic)}</div><div class="setting-sub">${v34T.crtSub}</div></div>
        <div class="seg-group" data-pref="crtMode">
          <button type="button" class="seg-btn ${v2Prefs.crtMode === 'classic' ? 'is-active' : ''}" data-val="classic">${v34T.crtClassic}</button>
          <button type="button" class="seg-btn ${v2Prefs.crtMode === 'arcade' ? 'is-active' : ''}" data-val="arcade">${v34T.crtArcade}</button>
          <button type="button" class="seg-btn ${v2Prefs.crtMode === 'off' ? 'is-active' : ''}" data-val="off">${v34T.crtOff}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.kidHelpLabel}${defBadge(v34T.off)}</div><div class="setting-sub">${v34T.kidHelpSub}</div></div>
        <div class="seg-group" data-pref="kidHelper">
          <button type="button" class="seg-btn ${v2Prefs.kidHelper ? 'is-active' : ''}" data-val="true">${v34T.on}</button>
          <button type="button" class="seg-btn ${!v2Prefs.kidHelper ? 'is-active' : ''}" data-val="false">${v34T.off}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.bigBtnLabel}${defBadge(v34T.off)}</div><div class="setting-sub">${v34T.bigBtnSub}</div></div>
        <div class="seg-group" data-pref="bigButtons">
          <button type="button" class="seg-btn ${v2Prefs.bigButtons ? 'is-active' : ''}" data-val="true">${v34T.on}</button>
          <button type="button" class="seg-btn ${!v2Prefs.bigButtons ? 'is-active' : ''}" data-val="false">${v34T.off}</button>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.miscLabel}</div><div class="setting-sub">${v34T.miscSub}</div></div>
        <div class="seg-group">
          <button type="button" class="seg-btn ${v2Prefs.haptics ? 'is-active' : ''}" id="btn-tog-haptics">${v34T.haptics} ${v2Prefs.haptics ? v34T.on : v34T.off}</button>
          <button type="button" class="seg-btn ${v2Prefs.showFps ? 'is-active' : ''}" id="btn-tog-fps">FPS ${v2Prefs.showFps ? v34T.on : v34T.off}</button>
          <button type="button" class="seg-btn ${(!v2Prefs.battleTutorialDone || !v2Prefs.mapTutorialDone) ? 'is-active' : ''}" id="btn-reset-tut">${(v2Prefs.battleTutorialDone && v2Prefs.mapTutorialDone) ? v34T.tutReplay : v34T.tutOn}</button>
        </div>
      </div>

      <div class="setting-section-head">${v34T.secAudio || '🔊 音樂、音效與語音'}</div>
      <div class="setting-row" id="hub-audio-controls" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <div class="setting-label">${curLang === 'en' ? '🔊 Sound & Volume' : curLang === 'ja' ? '🔊 サウンド＆音量' : curLang === 'ko' ? '🔊 사운드 및 음량' : '🔊 遊戲音樂與音效'}${defBadge(v34T.off)}</div>
            <div class="setting-sub">${curLang === 'en' ? 'Default MUTED · Unmute or adjust BGM/SFX anytime (persists across reloads)' : curLang === 'ja' ? '初期ミュート・いつでもオンやBGM/SFX音量を調整可能（再読込保持）' : curLang === 'ko' ? '기본 음소거 · 언제든 켜기 및 BGM/SFX 조절 가능 (새로고침 유지)' : '新局預設靜音（零背景耗電），可隨時開音或調整 BGM／SFX（重整自動保留）'}</div>
          </div>
          <div class="seg-group" id="seg-audio-enabled">
            <button type="button" class="seg-btn ${RetroSFX.isEnabled() ? 'is-active' : ''}" data-audio-on="true">${v34T.on}</button>
            <button type="button" class="seg-btn ${!RetroSFX.isEnabled() ? 'is-active' : ''}" data-audio-on="false">${v34T.off}</button>
          </div>
        </div>
        <div class="hub-audio-sliders">
          <label class="audio-slider-row" for="hub-slider-bgm">
            <span class="audio-slider-label">BGM</span>
            <input type="range" class="audio-slider-input" id="hub-slider-bgm" min="0" max="100" step="1" value="${Math.round(RetroSFX.getVolumes().bgmVolume * 100)}" aria-label="BGM Volume">
            <span class="audio-slider-val" id="hub-val-bgm">${Math.round(RetroSFX.getVolumes().bgmVolume * 100)}%</span>
          </label>
          <label class="audio-slider-row" for="hub-slider-sfx">
            <span class="audio-slider-label">SFX</span>
            <input type="range" class="audio-slider-input is-sfx" id="hub-slider-sfx" min="0" max="100" step="1" value="${Math.round(RetroSFX.getVolumes().sfxVolume * 100)}" aria-label="SFX Volume">
            <span class="audio-slider-val" id="hub-val-sfx">${Math.round(RetroSFX.getVolumes().sfxVolume * 100)}%</span>
          </label>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:4px;border-top:1px dashed rgba(255,255,255,0.12);flex-wrap:wrap;">
          <div>
            <div class="setting-label" style="font-size:11px;color:var(--accent-cyan);">${curLang === 'en' ? '🎼 Mix Era (3-Tier)' : curLang === 'ja' ? '🎼 音源モード（3段階）' : curLang === 'ko' ? '🎼 음원 모드 (3단계)' : '🎼 音源世代三段切換'}${defBadge(curLang === 'en' ? 'Hybrid' : curLang === 'ja' ? '8+16混合' : curLang === 'ko' ? '혼합' : '8+16混合')}</div>
            <div class="setting-sub">${curLang === 'en' ? 'Loudness aligned: Pure 8-bit / 8+16 Hybrid / Pure 16-bit (on-demand slots)' : curLang === 'ja' ? '音量均一化：純8-bit／8+16混合／純16-bit（オンデマンド切替）' : curLang === 'ko' ? '음량 정렬: 8-bit / 8+16 혼합 / 16-bit (슬롯별 즉시 전환)' : '響度對齊：純 8-bit 紅白機晶片／8+16 混合分層／純 16-bit 史詩合奏'}</div>
          </div>
          <div class="seg-group" id="seg-audio-era">
            <button type="button" class="seg-btn ${(typeof RetroSFX.getAudioEra === 'function' ? RetroSFX.getAudioEra() : 'hybrid') === '8bit' ? 'is-active' : ''}" data-audio-era="8bit">${curLang === 'en' ? '8-bit' : curLang === 'ja' ? '純8-bit' : curLang === 'ko' ? '8-bit' : '純8-bit'}</button>
            <button type="button" class="seg-btn ${(typeof RetroSFX.getAudioEra === 'function' ? RetroSFX.getAudioEra() : 'hybrid') === 'hybrid' ? 'is-active' : ''}" data-audio-era="hybrid">${curLang === 'en' ? 'Hybrid' : curLang === 'ja' ? '8+16混合' : curLang === 'ko' ? '혼합' : '8+16混合'}</button>
            <button type="button" class="seg-btn ${(typeof RetroSFX.getAudioEra === 'function' ? RetroSFX.getAudioEra() : 'hybrid') === '16bit' ? 'is-active' : ''}" data-audio-era="16bit">${curLang === 'en' ? '16-bit' : curLang === 'ja' ? '純16-bit' : curLang === 'ko' ? '16-bit' : '純16-bit'}</button>
          </div>
        </div>
      </div>
      <div class="setting-row">
        <div><div class="setting-label">${v34T.audioLabel}${defBadge(v34T.audioStd)}</div><div class="setting-sub">${v34T.audioSub}</div></div>
        <div class="seg-group" id="seg-audio-profile">
          <button type="button" class="seg-btn ${RetroSFX.getAudioProfile() === 'standard' ? 'is-active' : ''}" data-profile="standard">${v34T.audioStd}</button>
          <button type="button" class="seg-btn ${RetroSFX.getAudioProfile() === 'night' ? 'is-active' : ''}" data-profile="night">${v34T.audioNight}</button>
        </div>
      </div>
      <div class="setting-row">
        <div>
          <div class="setting-label">${v34T.voiceLabel}${defBadge(v34T.off)}</div>
          <div class="setting-sub">${v34T.voiceSub}</div>
          <div class="setting-sub voice-diag-line" id="voice-diag-line" role="status" aria-live="polite"></div>
        </div>
        <div class="voice-ctl-wrap">
          <div class="seg-group" data-pref="voiceAnnounce">
            <button type="button" class="seg-btn ${v2Prefs.voiceAnnounce ? 'is-active' : ''}" data-val="true">${v34T.on}</button>
            <button type="button" class="seg-btn ${!v2Prefs.voiceAnnounce ? 'is-active' : ''}" data-val="false">${v34T.off}</button>
          </div>
          <button type="button" class="seg-btn is-voice-test" id="btn-voice-test">${curLang === 'en' ? '🔊 Test' : curLang === 'ja' ? '🔊 試聴' : curLang === 'ko' ? '🔊 테스트' : '🔊 試聽'}</button>
          <button type="button" class="seg-btn is-voice-cycle" id="btn-voice-cycle">${curLang === 'en' ? '🔄 Switch' : curLang === 'ja' ? '🔄 声切替' : curLang === 'ko' ? '🔄 음성 변경' : '🔄 換聲線'}</button>
        </div>
      </div>

      <div class="setting-section-head">${v34T.secSave || '💾 彩蛋、戰力與存檔管理'}</div>
      ${oukiToggleHtml}
      <div class="setting-row" id="hub-relic-audit" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-cyan);">${v34T.relicAuditFmt.replace('{f}', String(relics.foundCount)).replace('{t}', String(relics.totalCount))}</span>
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="hud-tag">Lv.${rank.lv}/${maxLv} ${locRank}</span>
            <button type="button" class="seg-btn is-active" id="btn-settings-goto-squad">${v34T.relicJumpBtn || '⚔ 前往編隊詳表'}</button>
          </div>
        </div>
        <div class="gear-stat-grid" id="hub-gear-summary">
          <div class="gear-stat-chip"><span>${v34T.statShinStr}</span><strong>${shinBase.str}→${shinStrNow}</strong></div>
          <div class="gear-stat-chip"><span>${v34T.statShinHp}</span><strong>${shinBase.maxHp}→${shinHpNow}</strong></div>
          <div class="gear-stat-chip"><span>${v34T.statSp}</span><strong>${maxSpBase}→${maxSpNow}</strong></div>
          <div class="gear-stat-chip"><span>${v34T.statRations}</span><strong>${rationsBase}→${rationsNow}</strong></div>
          <div class="gear-stat-chip"><span>${v34T.statFire}</span><strong>0→+${relics.fire}</strong></div>
          <div class="gear-stat-chip"><span>${v34T.statSpeed}</span><strong>100%→${speedNow}%</strong></div>
        </div>
      </div>
      <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="setting-label" style="color:var(--accent-gold);">${v34T.pwLabel}</span>
          <button type="button" class="seg-btn is-active" id="btn-copy-pw">${v34T.pwCopy}</button>
        </div>
        <div class="setting-sub">${curLang === 'en'
          ? 'FX2- full backup includes all 8 chapters, 25 relics, wins, squad, strategist, seals & stickers (backward-compatible with legacy FX-).'
          : curLang === 'ja'
            ? 'FX2- 完全バックアップは全8章制覇・25暗宝・勝数・編隊・軍師・戦印・シールを完全保存（旧 FX- 互換）。'
            : curLang === 'ko'
              ? 'FX2- 전체 백업은 8장 제패·25 암보·승수·편성·군사·전인·스티커를 완전 보존(구 FX- 호환).'
              : 'FX2- 完整備份包含全 8 章制霸、25 暗寶、勝場、編隊、軍師、戰印與貼紙（相容舊版 FX-）。'}</div>
        <input type="text" class="pw-input" id="input-pw-code" value="${pwCode}" aria-label="Password or Cheat Code">
        <div style="display:flex;gap:6px;">
          <button type="button" class="seg-btn" id="btn-load-pw" style="flex:1;">${v34T.pwApply}</button>
        </div>
        <div class="reset-confirm-box hidden" id="pw-confirm-box">
          <div id="pw-confirm-preview" style="font-size:11.5px;color:#ffe9a8;line-height:1.45;"></div>
          <div style="display:flex;gap:6px;justify-content:flex-end;margin-top:4px;">
            <button type="button" class="seg-btn" id="btn-pw-confirm-cancel">${curLang === 'en' ? 'Cancel' : curLang === 'ja' ? 'キャンセル' : curLang === 'ko' ? '취소' : '取消'}</button>
            <button type="button" class="seg-btn is-active" id="btn-pw-confirm-apply">${curLang === 'en' ? '✓ Overwrite & Restore' : curLang === 'ja' ? '✓ 上書きして復元' : curLang === 'ko' ? '✓ 덮어쓰고 복원' : '✓ 確認覆寫並還原'}</button>
          </div>
        </div>
        <div id="pw-status-msg" class="setting-sub" role="status" aria-live="polite" style="color:${pwLastFeedback.isErr ? '#ff8f8f' : 'var(--accent-green)'};">${pwLastFeedback.text || ''}</div>
      </div>
      <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <div class="setting-label" style="color:#ff9b9b;">${v34T.resetLabel}</div>
            <div class="setting-sub">${v34T.resetSub}</div>
          </div>
          <button type="button" class="seg-btn is-danger" id="btn-clear-save-arm">${v34T.resetArm}</button>
        </div>
        <div class="reset-confirm-box hidden" id="reset-confirm-box">
          <div style="font-size:11px;color:#ffd0d0;line-height:1.4;">${v34T.resetWarn}</div>
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button type="button" class="seg-btn" id="btn-clear-save-cancel">${v34T.resetCancel}</button>
            <button type="button" class="seg-btn is-danger" id="btn-clear-save-confirm">${v34T.resetConfirm}</button>
          </div>
        </div>
      </div>
      <div class="setting-version-foot" id="settings-version-foot">Feixin Tactics · Build v62</div>
    `;

    // v56＋v57：語音引擎即時診斷＋桌機 Chrome 試聽／換聲線按鈕（被動讀取語音表，靜音時零排程）
    const updateVoiceDiagUi = (customWarn = '') => {
      const el = document.getElementById('voice-diag-line');
      const cycleBtn = document.getElementById('btn-voice-cycle');
      if (!el || typeof VoiceAnnouncer === 'undefined' || typeof VoiceAnnouncer.getDiagnostics !== 'function') return;
      const d = VoiceAnnouncer.getDiagnostics(curLang);
      if (cycleBtn) {
        const canCycle = d.supported && d.matchingCount > 1;
        cycleBtn.disabled = !canCycle;
        cycleBtn.title = canCycle
          ? (curLang === 'en' ? `Cycle between ${d.matchingCount} voices (Chrome Cloud / OS Local)`
              : curLang === 'ja' ? `${d.matchingCount} 種の音声を切替（Chrome クラウド／OS ローカル）`
                : curLang === 'ko' ? `${d.matchingCount}개 음성 전환 (Chrome 클라우드 / OS 로컬)`
                  : `輪流切換 ${d.matchingCount} 組可用聲線（Chrome 雲端同音軌／Windows 本機）`)
          : (curLang === 'en' ? 'Only 1 matching voice on this device'
              : curLang === 'ja' ? 'この言語の音声は 1 件のみです'
                : curLang === 'ko' ? '현재 언어에 일치하는 음성이 1개뿐입니다'
                  : '目前此語系僅偵測到 1 組聲線');
      }
      let msg = customWarn;
      let isWarn = Boolean(customWarn);
      if (!msg) {
        if (!d.supported) {
          isWarn = true;
          msg = curLang === 'en' ? '⚠ Web Speech synthesis is unsupported in this browser.'
            : curLang === 'ja' ? '⚠ このブラウザは Web Speech 音声合成に非対応です。'
              : curLang === 'ko' ? '⚠ 이 브라우저는 Web Speech 음성 합성을 지원하지 않습니다.'
                : '⚠ 此瀏覽器不支援 Web Speech 語音合成。';
        } else if (!d.sfxEnabled) {
          isWarn = true;
          msg = curLang === 'en' ? '🔇 Master audio is muted — unmute above to hear voice callouts.'
            : curLang === 'ja' ? '🔇 メイン音声が消音中です。先に音量をオンにして試聴してください。'
              : curLang === 'ko' ? '🔇 메인 오디오가 음소거 중입니다. 먼저 소리를 켜고 테스트하세요.'
                : '🔇 主音效目前靜音中，請先開啟上方主音效再啟用／試聽語音。';
        } else if (d.lastErrorCode) {
          isWarn = true;
          msg = curLang === 'en' ? `⚠ Speech engine error (${d.lastErrorCode}) — try clicking "🔄 Switch".`
            : curLang === 'ja' ? `⚠ 音声エンジン異常（${d.lastErrorCode}）—「🔄 声切替」をお試しください。`
              : curLang === 'ko' ? `⚠ 음성 엔진 오류 (${d.lastErrorCode}) — "🔄 음성 변경"을 눌러보세요.`
                : `⚠ 語音引擎回報異常（${d.lastErrorCode}）— 請點「🔄 換聲線」切換聲線！`;
        } else if (d.matchedVoice) {
          const locKind = d.matchedVoice.localService
            ? (curLang === 'en' ? 'OS Local' : curLang === 'ja' ? 'OSローカル' : curLang === 'ko' ? 'OS 로컬' : '系統本機')
            : (curLang === 'en' ? 'Chrome Cloud' : curLang === 'ja' ? 'Chromeクラウド' : curLang === 'ko' ? 'Chrome 클라우드' : 'Chrome 雲端');
          const idxTag = d.matchingCount > 1 && d.matchedIndex >= 0 ? ` · ${d.matchedIndex + 1}/${d.matchingCount}` : '';
          const okPrefix = d.lastStartedOk
            ? (curLang === 'en' ? '✅ Active · ' : curLang === 'ja' ? '✅ 再生OK・' : curLang === 'ko' ? '✅ 재생 정상 · ' : '✅ 已播報・')
            : (d.spokenCount > 0
                ? (curLang === 'en' ? '📣 Sent · ' : curLang === 'ja' ? '📣 送信済・' : curLang === 'ko' ? '📣 전송됨 · ' : '📣 已送出・')
                : '');
          msg = curLang === 'en' ? `${okPrefix}🎙 Engine: ${d.matchedVoice.name} (${d.matchedVoice.lang} · ${locKind}${idxTag})`
            : curLang === 'ja' ? `${okPrefix}🎙 音声エンジン：${d.matchedVoice.name}（${d.matchedVoice.lang}・${locKind}${idxTag}）`
              : curLang === 'ko' ? `${okPrefix}🎙 음성 엔진: ${d.matchedVoice.name} (${d.matchedVoice.lang} · ${locKind}${idxTag})`
                : `${okPrefix}🎙 語音引擎：${d.matchedVoice.name}（${d.matchedVoice.lang}・${locKind}${idxTag}）`;
        } else if (d.totalVoices > 0) {
          isWarn = true;
          msg = curLang === 'en' ? `⚠ ${d.totalVoices} voices found, none matching English — check OS speech settings.`
            : curLang === 'ja' ? `⚠ ${d.totalVoices} 件の音声を検出しましたが日本語音声がありません。OS設定を確認してください。`
              : curLang === 'ko' ? `⚠ ${d.totalVoices}개 음성 감지, 한국어 음성 팩 없음 — OS 음성 설정을 확인하세요.`
                : `⚠ 偵測到 ${d.totalVoices} 組系統語音但缺少中文語音包，請於系統「語音設定」安裝繁中語音。`;
        } else {
          msg = curLang === 'en' ? 'ℹ Click "🔊 Test" to wake browser speech voices.'
            : curLang === 'ja' ? 'ℹ 「🔊 試聴」でブラウザの音声エンジンを起動・確認できます。'
              : curLang === 'ko' ? 'ℹ "🔊 테스트"를 눌러 브라우저 음성 엔진을 확인하세요.'
                : 'ℹ 點擊「🔊 試聽」即可喚醒並確認電腦語音引擎。';
        }
      }
      el.textContent = msg;
      el.classList.toggle('is-warn', isWarn);
    };
    if (typeof VoiceAnnouncer !== 'undefined') {
      VoiceAnnouncer.primeVoices();
      VoiceAnnouncer.setOnStateChange(() => {
        if (activeTab === 'settings' && DOM.hubDialog && DOM.hubDialog.open) {
          updateVoiceDiagUi();
        }
      });
    }
    updateVoiceDiagUi();

    const voiceTestBtn = document.getElementById('btn-voice-test');
    if (voiceTestBtn) {
      voiceTestBtn.addEventListener('click', () => {
        if (!RetroSFX.isEnabled()) {
          updateVoiceDiagUi(curLang === 'en'
            ? '🔇 Unmute Game Audio above first, then click Test.'
            : curLang === 'ja'
              ? '🔇 先に上のゲーム音声をオンにしてから試聴してください。'
              : curLang === 'ko'
                ? '🔇 먼저 위의 게임 오디오를 켠 뒤 테스트하세요.'
                : '🔇 主音效目前為靜音，請先開啟上方「遊戲音樂與音效」再點試聽！');
          return;
        }
        RetroSFX.click();
        if (typeof VoiceAnnouncer !== 'undefined' && typeof VoiceAnnouncer.speakTest === 'function') {
          VoiceAnnouncer.speakTest({ bypassPref: true });
          updateVoiceDiagUi();
        }
      });
    }

    const voiceCycleBtn = document.getElementById('btn-voice-cycle');
    if (voiceCycleBtn) {
      voiceCycleBtn.addEventListener('click', () => {
        if (typeof VoiceAnnouncer === 'undefined' || typeof VoiceAnnouncer.cycleVoice !== 'function') return;
        const res = VoiceAnnouncer.cycleVoice(curLang);
        if (!res) return;
        if (RetroSFX.isEnabled()) {
          RetroSFX.click();
          updateVoiceDiagUi();
        } else {
          updateVoiceDiagUi(curLang === 'en'
            ? `🔄 Switched to ${res.voice.name} (${res.index + 1}/${res.total}) — unmute above to hear.`
            : curLang === 'ja'
              ? `🔄 ${res.voice.name}（${res.index + 1}/${res.total}）に切替済 — 音量をオンにして試聴。`
              : curLang === 'ko'
                ? `🔄 ${res.voice.name} (${res.index + 1}/${res.total})로 변경됨 — 음소거를 해제하세요.`
                : `🔄 已切換至 ${res.voice.name}（${res.index + 1}/${res.total}）— 請先開啟上方主音效再試聽！`);
        }
      });
    }

    const gotoSquadBtn = document.getElementById('btn-settings-goto-squad');
    if (gotoSquadBtn) {
      gotoSquadBtn.addEventListener('click', () => {
        RetroSFX.click();
        activeTab = 'squad';
        renderTab();
        const gearEl = document.getElementById('squad-gear-panel');
        if (gearEl) gearEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    DOM.hubBody.querySelectorAll('.seg-group[data-pref]').forEach((grp) => {
      grp.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        RetroSFX.click();
        const key = grp.dataset.pref;
        const raw = btn.dataset.val;
        v2Prefs[key] = raw === 'true' ? true : raw === 'false' ? false : raw;
        if (key === 'difficulty' && v2Prefs.difficulty === 'kid') {
          v2Prefs.kidHelper = true;
        }
        if (key === 'voiceAnnounce' && typeof VoiceAnnouncer !== 'undefined') {
          if (!v2Prefs.voiceAnnounce) {
            VoiceAnnouncer.cancel();
          } else if (RetroSFX.isEnabled() && typeof VoiceAnnouncer.speakTest === 'function') {
            VoiceAnnouncer.speakTest();
          }
        }
        if (key === 'activeTiming' && !v2Prefs.activeTiming && typeof ActiveTimingQTE !== 'undefined') {
          ActiveTimingQTE.cancel();
        }
        saveV2Prefs();
        if (key === 'skipPrologue' && v2Prefs.skipPrologue) {
          const inCh0Map = state.gamePhase === 'map' && campaignState.activeChapterId === 'ch0';
          completePrologue(true, { enterCh1Map: inCh0Map, persistPref: false });
          if (inCh0Map && DOM.hubDialog && DOM.hubDialog.open) {
            DOM.hubDialog.close();
            return;
          }
        }
        applyV2VisualPrefs();
        syncSfxButtonUi();
        if (key === 'difficulty' && state.gamePhase === 'map' && typeof MapExplorer !== 'undefined') {
          MapExplorer.syncMapUi(true);
        }
        renderSettings();
      });
    });

    const segOuki = document.getElementById('seg-ouki-toggle');
    if (segOuki) {
      segOuki.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn || btn.disabled) return;
        RetroSFX.click();
        syncOukiPartyToggle(btn.dataset.ouki === 'true');
        renderSettings();
      });
    }

    const segAudioOn = document.getElementById('seg-audio-enabled');
    if (segAudioOn) {
      segAudioOn.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        const nextOn = btn.dataset.audioOn === 'true';
        RetroSFX.setEnabled(nextOn);
        if (!nextOn && typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.cancel();
        syncSfxButtonUi();
        if (nextOn) RetroSFX.click();
        renderSettings();
      });
    }
    const hubBgmSlider = document.getElementById('hub-slider-bgm');
    if (hubBgmSlider) {
      hubBgmSlider.addEventListener('input', (e) => {
        RetroSFX.setBgmVolume(Number(e.target.value) / 100);
        syncSfxButtonUi();
      });
    }
    const hubSfxSlider = document.getElementById('hub-slider-sfx');
    if (hubSfxSlider) {
      hubSfxSlider.addEventListener('input', (e) => {
        RetroSFX.setSfxVolume(Number(e.target.value) / 100);
        syncSfxButtonUi();
      });
      hubSfxSlider.addEventListener('change', () => {
        if (RetroSFX.isEnabled()) RetroSFX.click();
      });
    }
    const segAudioEra = document.getElementById('seg-audio-era');
    if (segAudioEra) {
      segAudioEra.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn || !btn.dataset.audioEra) return;
        if (typeof RetroSFX.setAudioEra === 'function') RetroSFX.setAudioEra(btn.dataset.audioEra);
        syncSfxButtonUi();
        if (RetroSFX.isEnabled()) RetroSFX.click();
        renderSettings();
      });
    }
    const segAudioProf = document.getElementById('seg-audio-profile');
    if (segAudioProf) {
      segAudioProf.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        RetroSFX.setAudioProfile(btn.dataset.profile);
        syncSfxButtonUi();
        if (RetroSFX.isEnabled()) RetroSFX.click();
        renderSettings();
      });
    }
    const btnH = document.getElementById('btn-tog-haptics');
    if (btnH) btnH.addEventListener('click', () => { RetroSFX.click(); v2Prefs.haptics = !v2Prefs.haptics; saveV2Prefs(); renderSettings(); });
    const btnF = document.getElementById('btn-tog-fps');
    if (btnF) btnF.addEventListener('click', () => { RetroSFX.click(); v2Prefs.showFps = !v2Prefs.showFps; saveV2Prefs(); applyV2VisualPrefs(); renderSettings(); });
    const btnTut = document.getElementById('btn-reset-tut');
    if (btnTut) btnTut.addEventListener('click', () => { RetroSFX.click(); BattleTutorial.reset(); renderSettings(); });

    const inputPw = document.getElementById('input-pw-code');
    const msgEl = document.getElementById('pw-status-msg');
    const pwConfirmBox = document.getElementById('pw-confirm-box');
    const pwConfirmPreview = document.getElementById('pw-confirm-preview');
    const btnPwCancel = document.getElementById('btn-pw-confirm-cancel');
    const btnPwConfirm = document.getElementById('btn-pw-confirm-apply');
    let pendingPwRaw = '';
    const btnCopy = document.getElementById('btn-copy-pw');
    if (btnCopy && inputPw) {
      btnCopy.addEventListener('click', () => {
        RetroSFX.click();
        inputPw.select();
        try { navigator.clipboard && navigator.clipboard.writeText(inputPw.value); } catch (_) {}
        pwLastFeedback = { text: v34T.pwCopied, isErr: false };
        if (msgEl) {
          msgEl.style.color = 'var(--accent-green)';
          msgEl.textContent = v34T.pwCopied;
        }
      });
    }
    const btnLoad = document.getElementById('btn-load-pw');
    if (btnLoad && inputPw) {
      btnLoad.addEventListener('click', () => {
        const rawVal = inputPw.value.trim();
        const upperVal = rawVal.toUpperCase();
        if (upperVal === 'OUKI' || upperVal === 'FEIXIN' || upperVal === 'KONAMI') {
          DOM.hubDialog.close();
          activateSecretCheat('manual_code');
          return;
        }
        const prev = previewRetroPassword(rawVal);
        if (!prev.ok) {
          RetroSFX.debuff();
          pendingPwRaw = '';
          if (pwConfirmBox) pwConfirmBox.classList.add('hidden');
          const errTxt = `❌ ${typeof localizeGameLine === 'function' ? localizeGameLine(prev.msg, curLang) : prev.msg}`;
          pwLastFeedback = { text: errTxt, isErr: true };
          if (msgEl) {
            msgEl.style.color = '#ff8f8f';
            msgEl.textContent = errTxt;
          }
          return;
        }
        RetroSFX.click();
        pendingPwRaw = rawVal;
        const s = prev.summary;
        const legacyWarn = s.isLegacyPartial
          ? (curLang === 'en'
              ? '<br><span style="color:#ff9b9b;">⚠ Legacy short FX- code only restores Lv & stickers (no Ch.2–8 chapters or full relics).</span>'
              : curLang === 'ja'
                ? '<br><span style="color:#ff9b9b;">⚠ 旧版 FX- 短縮コードは Lv・シールのみ復元（第2〜8章・暗宝明細は非対応）。</span>'
                : curLang === 'ko'
                  ? '<br><span style="color:#ff9b9b;">⚠ 구버전 FX- 단축 암호는 Lv·스티커만 복원(Ch.2~8·암보 상세 미포함).</span>'
                  : '<br><span style="color:#ff9b9b;">⚠ 偵測為舊版 FX- 短密碼：僅含等級與貼紙，不含 Ch.2–8 章節與完整暗寶明細！</span>')
          : '';
        const previewHtml = curLang === 'en'
          ? `<strong>Overwrite current save with this backup?</strong><br>Lv.${s.lv} · Cleared ${s.clearedChapters}/${s.totalChapters} Ch · Wins ${s.stdWins} · Relics ${s.relicsFound}/${s.relicsTotal} · Stickers ${s.stickersCount}/${s.stickersTotal}${legacyWarn}`
          : curLang === 'ja'
            ? `<strong>現在のセーブを上書きして復元しますか？</strong><br>Lv.${s.lv}・制覇 ${s.clearedChapters}/${s.totalChapters} 章・標準勝 ${s.stdWins}・暗宝 ${s.relicsFound}/${s.relicsTotal}・シール ${s.stickersCount}/${s.stickersTotal}${legacyWarn}`
            : curLang === 'ko'
              ? `<strong>현재 세이브를 덮어쓰고 복원할까요?</strong><br>Lv.${s.lv} · 제패 ${s.clearedChapters}/${s.totalChapters}장 · 표준 승 ${s.stdWins} · 암보 ${s.relicsFound}/${s.relicsTotal} · 스티커 ${s.stickersCount}/${s.stickersTotal}${legacyWarn}`
              : `<strong>確定以這組密文覆寫目前存檔並還原嗎？</strong><br>預計還原：Lv.${s.lv}・制霸 ${s.clearedChapters}/${s.totalChapters} 章・標準勝 ${s.stdWins}・暗寶 ${s.relicsFound}/${s.relicsTotal}・貼紙 ${s.stickersCount}/${s.stickersTotal}（目前進度將被覆蓋）${legacyWarn}`;
        if (pwConfirmPreview) pwConfirmPreview.innerHTML = previewHtml;
        if (pwConfirmBox) {
          pwConfirmBox.classList.remove('hidden');
          pwConfirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        if (msgEl) {
          msgEl.style.color = 'var(--accent-gold)';
          msgEl.textContent = curLang === 'en' ? 'Please confirm restore above.' : curLang === 'ja' ? '上の内容を確認して「上書きして復元」を押してください。' : curLang === 'ko' ? '위 내용을 확인하고 복원 버튼을 눌러 주세요.' : '請核對上方預計還原明細，再按「✓ 確認覆寫並還原」。';
        }
      });
    }
    if (btnPwCancel && pwConfirmBox) {
      btnPwCancel.addEventListener('click', () => {
        RetroSFX.click();
        pendingPwRaw = '';
        pwConfirmBox.classList.add('hidden');
        const cancelTxt = curLang === 'en' ? 'Import cancelled — current save untouched.' : curLang === 'ja' ? '復元をキャンセルしました（現在のセーブは維持）。' : curLang === 'ko' ? '복원을 취소했습니다 (현재 세이브 유지).' : '已取消匯入，目前存檔維持不變。';
        pwLastFeedback = { text: cancelTxt, isErr: false };
        if (msgEl) {
          msgEl.style.color = 'var(--text-dim)';
          msgEl.textContent = cancelTxt;
        }
      });
    }
    if (btnPwConfirm) {
      btnPwConfirm.addEventListener('click', () => {
        if (!pendingPwRaw) return;
        const res = decodeRetroPassword(pendingPwRaw);
        pendingPwRaw = '';
        if (res.ok) RetroSFX.levelUp();
        else RetroSFX.debuff();
        const finalMsg = typeof localizeGameLine === 'function' ? localizeGameLine(res.msg, curLang) : res.msg;
        pwLastFeedback = { text: finalMsg, isErr: !res.ok };
        renderSettings();
      });
    }

    const btnClearArm = document.getElementById('btn-clear-save-arm');
    const resetBox = document.getElementById('reset-confirm-box');
    const btnClearCancel = document.getElementById('btn-clear-save-cancel');
    const btnClearConfirm = document.getElementById('btn-clear-save-confirm');
    if (btnClearArm && resetBox) {
      btnClearArm.addEventListener('click', () => {
        RetroSFX.debuff();
        resetBox.classList.remove('hidden');
        resetBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
    if (btnClearCancel && resetBox) {
      btnClearCancel.addEventListener('click', () => {
        RetroSFX.click();
        resetBox.classList.add('hidden');
      });
    }
    if (btnClearConfirm) {
      btnClearConfirm.addEventListener('click', () => {
        hardResetAllSaves();
      });
    }
  }

  function renderManual() {
    destroyCodexSprite();
    const curLang = MuseCopy.getLang();
    const manPack = (typeof V34_I18N !== 'undefined' && V34_I18N.manual && V34_I18N.manual[curLang]) || V34_I18N.manual.zh;
    const pages = (manPack && Array.isArray(manPack.pages) && manPack.pages.length) ? manPack.pages : MANUAL_PAGES;
    const pg = pages[manualPage] || pages[0];
    DOM.hubBody.innerHTML = `
      <div class="manual-page">
        <h3>${pg.title}</h3>
        ${pg.html}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <button type="button" class="seg-btn" id="btn-man-prev" ${manualPage === 0 ? 'disabled' : ''}>${manPack.prev}</button>
        <span style="font-size:11px;font-family:var(--font-mono);color:var(--accent-gold);">${manPack.pageFmt.replace('{p}', String(manualPage + 1)).replace('{t}', String(pages.length))}</span>
        <button type="button" class="seg-btn" id="btn-man-next" ${manualPage === pages.length - 1 ? 'disabled' : ''}>${manPack.next}</button>
      </div>
    `;
    const prev = document.getElementById('btn-man-prev');
    const next = document.getElementById('btn-man-next');
    if (prev) prev.addEventListener('click', () => { RetroSFX.click(); manualPage = Math.max(0, manualPage - 1); renderManual(); });
    if (next) next.addEventListener('click', () => { RetroSFX.click(); manualPage = Math.min(pages.length - 1, manualPage + 1); renderManual(); });
  }

  let selectedAtlasChId = null;

  function renderWorldAtlasCanvas(canvas, selectedChId) {
    if (!canvas) return;
    const actx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    actx.clearRect(0, 0, W, H);

    // 1. 東海／南海深藍波紋底色（仿古輿圖海域）
    const seaGrad = actx.createLinearGradient(0, 0, W, H);
    seaGrad.addColorStop(0, '#193b52');
    seaGrad.addColorStop(1, '#265c78');
    actx.fillStyle = seaGrad;
    actx.fillRect(0, 0, W, H);

    // 海面像素波紋
    actx.strokeStyle = 'rgba(175, 228, 255, 0.14)';
    actx.lineWidth = 1;
    for (let wy = 24; wy < H - 12; wy += 24) {
      for (let wx = 30; wx < W - 20; wx += 54) {
        actx.beginPath();
        actx.moveTo(wx, wy);
        actx.quadraticCurveTo(wx + 8, wy - 3, wx + 16, wy);
        actx.stroke();
      }
    }

    // 2. 戰國中原羊皮紙大陸板塊（融合經典彩繪羊皮圖與 FC 吞食像素大陸感）
    actx.save();
    actx.beginPath();
    actx.moveTo(14, 18);
    actx.lineTo(W * 0.88, 16);
    actx.lineTo(W * 0.94, H * 0.24);
    actx.lineTo(W * 0.89, H * 0.42);
    actx.lineTo(W * 0.95, H * 0.56);
    actx.lineTo(W * 0.85, H * 0.74);
    actx.lineTo(W * 0.78, H * 0.90);
    actx.lineTo(W * 0.52, H * 0.92);
    actx.lineTo(W * 0.30, H * 0.88);
    actx.lineTo(14, H * 0.86);
    actx.closePath();

    // 海岸淺灘暈邊
    actx.strokeStyle = 'rgba(232, 198, 134, 0.48)';
    actx.lineWidth = 8;
    actx.stroke();

    const landGrad = actx.createLinearGradient(0, 0, W, H);
    landGrad.addColorStop(0, '#d8b474');
    landGrad.addColorStop(0.5, '#e7c98f');
    landGrad.addColorStop(1, '#cca362');
    actx.fillStyle = landGrad;
    actx.fill();
    actx.strokeStyle = '#5c3c1b';
    actx.lineWidth = 2;
    actx.stroke();

    // 限制內部繪圖於大陸輪廓內
    actx.clip();

    // 區域地貌色塊（北境草場、西秦高地、中原綠谷）
    const blobs = [
      [W * 0.72, H * 0.32, 84, 48, 'rgba(138, 168, 86, 0.28)'],
      [W * 0.58, H * 0.64, 96, 52, 'rgba(110, 156, 76, 0.26)'],
      [W * 0.22, H * 0.56, 76, 54, 'rgba(156, 118, 68, 0.24)'],
      [W * 0.44, H * 0.26, 70, 42, 'rgba(124, 146, 78, 0.24)']
    ];
    blobs.forEach(([bx, by, rx, ry, col]) => {
      actx.fillStyle = col;
      actx.beginPath(); actx.ellipse(bx, by, rx, ry, -0.15, 0, Math.PI * 2); actx.fill();
    });

    // 3. 黃河／渭水／漳水河川脈絡
    const atlasRivers = [
      { w: 6, pts: [[24, H * 0.56], [W * 0.22, H * 0.53], [W * 0.37, H * 0.48], [W * 0.47, H * 0.38], [W * 0.65, H * 0.36], [W * 0.88, H * 0.28]] },
      { w: 4.5, pts: [[W * 0.36, H * 0.49], [W * 0.50, H * 0.62], [W * 0.68, H * 0.66], [W * 0.88, H * 0.60]] },
      { w: 3.5, pts: [[W * 0.46, 20], [W * 0.52, H * 0.22], [W * 0.64, H * 0.35]] }
    ];
    atlasRivers.forEach((rv) => {
      actx.lineCap = 'round';
      actx.lineJoin = 'round';
      actx.strokeStyle = '#387699';
      actx.lineWidth = rv.w + 2;
      actx.beginPath();
      rv.pts.forEach(([px, py], i) => (i === 0 ? actx.moveTo(px, py) : actx.lineTo(px, py)));
      actx.stroke();
      actx.strokeStyle = '#6ec2e8';
      actx.lineWidth = rv.w * 0.55;
      actx.stroke();
    });

    // 4. 經典像素層疊山巒（秦嶺、太行、函谷山脈）
    const atlasPeaks = [
      [W * 0.14, H * 0.32], [W * 0.20, H * 0.26], [W * 0.29, H * 0.22],
      [W * 0.31, H * 0.46], [W * 0.39, H * 0.41], [W * 0.49, H * 0.19],
      [W * 0.55, H * 0.16], [W * 0.45, H * 0.56], [W * 0.28, H * 0.77],
      [W * 0.42, H * 0.78], [W * 0.68, H * 0.77], [W * 0.78, H * 0.56]
    ];
    atlasPeaks.forEach(([mx, my]) => {
      actx.fillStyle = '#73502c';
      actx.beginPath();
      actx.moveTo(mx, my - 10); actx.lineTo(mx + 12, my + 5); actx.lineTo(mx - 12, my + 5);
      actx.closePath(); actx.fill();
      actx.fillStyle = '#b5884a';
      actx.beginPath();
      actx.moveTo(mx, my - 10); actx.lineTo(mx + 2, my + 5); actx.lineTo(mx - 12, my + 5);
      actx.closePath(); actx.fill();
      actx.fillStyle = '#f8e6bd';
      actx.beginPath();
      actx.moveTo(mx, my - 10); actx.lineTo(mx + 4, my - 4); actx.lineTo(mx - 4, my - 4);
      actx.closePath(); actx.fill();
      actx.strokeStyle = '#33200f';
      actx.lineWidth = 1;
      actx.beginPath();
      actx.moveTo(mx, my - 10); actx.lineTo(mx + 12, my + 5); actx.lineTo(mx - 12, my + 5);
      actx.closePath(); actx.stroke();
    });
    actx.restore();

    // 5. 古典羊皮畫框與北向羅盤標誌
    actx.strokeStyle = '#6b4922';
    actx.lineWidth = 3;
    actx.strokeRect(2, 2, W - 4, H - 4);
    actx.fillStyle = 'rgba(20, 14, 10, 0.75)';
    actx.fillRect(8, 8, 22, 22);
    actx.strokeStyle = '#ffd87a';
    actx.lineWidth = 1;
    actx.strokeRect(8, 8, 22, 22);
    actx.fillStyle = '#ffd87a';
    actx.font = 'bold 10px monospace';
    actx.textAlign = 'center';
    actx.fillText('N', 19, 18);
    actx.fillText('▲', 19, 27);

    // 6. 飛信隊八章遠征虛線軌跡
    actx.save();
    actx.strokeStyle = 'rgba(138, 36, 24, 0.65)';
    actx.lineWidth = 2;
    actx.setLineDash([5, 4]);
    actx.beginPath();
    CAMPAIGN_CHAPTERS.forEach((ch, idx) => {
      const ap = ch.atlasPos || { x: 0.15 + idx * 0.1, y: 0.5 };
      const px = ap.x * W;
      const py = ap.y * H;
      if (idx === 0) actx.moveTo(px, py);
      else actx.lineTo(px, py);
    });
    actx.stroke();
    actx.setLineDash([]);
    actx.restore();

    // 7. 八章據點圖釘＋區域標籤（v47 放大字體＋上下錯位防遮擋）
    const atlasAboveIds = new Set(['ch2', 'ch5', 'ch7']);
    CAMPAIGN_CHAPTERS.forEach((ch) => {
      const ap = ch.atlasPos || { x: 0.5, y: 0.5, lvTag: `Lv.${ch.order}` };
      const px = ap.x * W;
      const py = ap.y * H;
      const prog = CampaignEngine.getProgress(ch.id);
      const isActive = ch.id === campaignState.activeChapterId;
      const isSelected = ch.id === selectedChId;
      const bossSig = CampaignEngine.getChapterFlagshipVisual(ch.id);

      // 選中或當前章節發光外圈
      if (isSelected || isActive) {
        actx.strokeStyle = isSelected ? '#ffffff' : '#ffd84d';
        actx.lineWidth = isSelected ? 3 : 2.2;
        actx.beginPath();
        actx.arc(px, py, isSelected ? 17 : 14.5, 0, Math.PI * 2);
        actx.stroke();
      }

      const chUnlocked = CampaignEngine.isChapterUnlocked(ch.id);
      const chClears = normalizeClearsByDiff(prog.clearsByDiff, prog.cleared);
      const pinTier = chClears.hard ? 'hard' : (chClears.normal ? 'normal' : (chClears.kid || prog.cleared ? 'kid' : 'none'));
      // 據點底座
      actx.fillStyle = !chUnlocked
        ? '#2a2d38'
        : pinTier === 'hard'
          ? '#7c2b12'
          : pinTier === 'normal'
            ? '#1f4e73'
            : pinTier === 'kid'
              ? '#1f5a38'
              : '#1b1d2e';
      actx.beginPath();
      actx.arc(px, py, 11.5, 0, Math.PI * 2);
      actx.fill();
      actx.strokeStyle = !chUnlocked
        ? '#646c80'
        : pinTier === 'hard'
          ? '#ffd84d'
          : pinTier === 'normal'
            ? '#78d4ff'
            : pinTier === 'kid'
              ? '#7be3a0'
              : bossSig.frameColor;
      actx.lineWidth = 2.4;
      actx.stroke();

      // 據點核心符號
      actx.fillStyle = !chUnlocked ? '#9aa2b6' : (pinTier === 'hard' ? '#ffe885' : '#ffffff');
      actx.font = 'bold 12px "Noto Sans TC", monospace';
      actx.textAlign = 'center';
      const pinGlyph = !chUnlocked ? '×' : (pinTier === 'hard' ? '♛' : pinTier === 'normal' ? '★' : pinTier === 'kid' ? '✓' : String(ch.order));
      actx.fillText(pinGlyph, px, py + 4.2);

      // 放大清晰羊皮標牌（上下錯位確保八章零重疊）
      const locChPin = getLocChapter(ch.id);
      const shortLbl = (locChPin.shortTitle || ch.shortTitle).replace(/^Ch\.\d+\s*/, '');
      const tagText = `${!chUnlocked ? '🔒' : ''}${ch.order}.${shortLbl}`;
      actx.font = 'bold 13px "Noto Sans TC", monospace';
      const tw = Math.ceil(actx.measureText(tagText).width + 12);
      const th = 20;
      const tx = clamp(px - tw * 0.5, 8, W - tw - 8);
      const placeAbove = atlasAboveIds.has(ch.id) || py > H * 0.74;
      const ty = placeAbove ? Math.max(8, py - 35) : Math.min(H - th - 8, py + 15);
      actx.fillStyle = isSelected ? 'rgba(18, 28, 52, 0.96)' : (!chUnlocked ? 'rgba(222, 218, 212, 0.88)' : 'rgba(255, 248, 232, 0.96)');
      actx.fillRect(tx, ty, tw, th);
      actx.strokeStyle = isSelected ? '#ffd84d' : (!chUnlocked ? '#666c7a' : (prog.cleared ? '#2a7a48' : '#5e401d'));
      actx.lineWidth = isSelected ? 2 : 1.2;
      actx.strokeRect(tx, ty, tw, th);
      actx.fillStyle = isSelected ? '#ffd84d' : (!chUnlocked ? '#3a404c' : '#1b140d');
      actx.textAlign = 'center';
      actx.fillText(tagText, tx + tw * 0.5, ty + 14.5);
    });
  }

  function renderCampaign() {
    destroyCodexSprite();
    syncCh1ChestsToMapState();
    const curLang = MuseCopy.getLang();
    const pT = getPText(curLang);
    const activeCh = CampaignEngine.getActiveChapter();
    selectedAtlasChId = activeCh.id;
    const totalClearedCh = CAMPAIGN_CHAPTERS.filter((c) => CampaignEngine.getProgress(c.id).cleared).length;
    const relicsSummary = getRelicBonuses();
    const totalItemsFound = relicsSummary.foundCount;
    const totalItemsAll = relicsSummary.totalCount;

    const isKid = v2Prefs.difficulty === 'kid' || v2Prefs.kidHelper;
    const badgeText = MuseCopy.getHeaderBadge();
    const ch8Cleared = CampaignEngine.getProgress('ch8').cleared;
    const effectiveOutcome = (v2Progress.lastBattleOutcome === 'unify_realm' && !ch8Cleared)
      ? (v2Progress.totalWins > 1 ? 'win_streak' : 'first_win')
      : v2Progress.lastBattleOutcome;
    const outcomeLine = effectiveOutcome
      ? MuseCopy.getBattleResult(effectiveOutcome)
      : '';
    const bossCornerLocMap = {
      en: { ch1: 'Bakukoshin', ch2: 'Zhao Zhuang', ch3: 'Rinko', ch4: 'Kanmei', ch5: 'Gyouun', ch6: 'Bananji', ch7: 'Houken', ch8: 'Riboku' },
      ja: { ch1: '縛虎申', ch2: '趙荘', ch3: '輪虎', ch4: '汗明', ch5: '尭雲', ch6: '馬南慈', ch7: '龐煖', ch8: '李牧' },
      ko: { ch1: '박호신', ch2: '조장', ch3: '윤호', ch4: '한명', ch5: '요운', ch6: '마남자', ch7: '방난', ch8: '이목' }
    };
    const getLocBossTag = (chId, bossSig) => {
      if (curLang === 'zh') return bossSig.cornerTag;
      return (bossCornerLocMap[curLang] && bossCornerLocMap[curLang][chId]) || bossSig.cornerTag;
    };

    DOM.hubBody.innerHTML = `
      <div class="world-atlas-box">
        <div class="world-atlas-head">
          <span>${pT.atlasHead || '🗺 天下輿圖・戰國八章總覽（點據點預覽／出陣）'}</span>
          <span class="world-atlas-stats">${(pT.atlasStatsFmt || '制霸 {c}/{t}｜暗寶 {f}/{a}')
            .replace('{c}', String(totalClearedCh))
            .replace('{t}', String(CAMPAIGN_CHAPTERS.length))
            .replace('{f}', String(totalItemsFound))
            .replace('{a}', String(totalItemsAll))}</span>
        </div>
        <div class="world-atlas-canvas-wrap">
          <canvas id="world-atlas-canvas" width="640" height="400" aria-label="${pT.atlasHead || 'World Atlas'}"></canvas>
        </div>
        <div class="world-atlas-callout" id="world-atlas-callout"></div>
      </div>
      <div class="campaign-hint-card" id="campaign-hint-card"></div>
      ${(() => {
        const ch8Done = CampaignEngine.getProgress('ch8').cleared;
        const sgCleared = Array.isArray(v2Progress.sixGeneralsCleared) ? v2Progress.sixGeneralsCleared.length : 0;
        const sgTotal = (GAME_CONFIG.sixGeneralsTrials || []).length || 3;
        const sgHead = curLang === 'en'
          ? `👑 Six Generals Endgame Trials (${sgCleared}/${sgTotal})`
          : curLang === 'ja'
            ? `👑 六将終局討伐（${sgCleared}/${sgTotal}）`
            : curLang === 'ko'
              ? `👑 육장 종국 토벌 (${sgCleared}/${sgTotal})`
              : `👑 六將終局討伐（${sgCleared}/${sgTotal}・Lv.10→20 真本隊試煉）`;
        const sgSub = ch8Done
          ? (curLang === 'en'
              ? 'Bring your full Lv.10–20 roster, 25 Relics & 2 Master Slots to conquer Lv.12 / Lv.16 / Lv.20 endgame bosses!'
              : curLang === 'ja'
                ? '真の本隊 Lv.10〜20・25暗宝・主枠2槽で終局三試練（Lv.12/16/20）を制覇せよ！'
                : curLang === 'ko'
                  ? '진 본대 Lv.10~20·비보 25개·주슬롯으로 Lv.12/16/20 종국 보스 3연전에 도전하세요!'
                  : '帶上自己完整 Lv.10–20 本隊、25 暗寶與雙主槽直闖 Lv.12／16／20 三大終局王，衝頂 Lv.20 天下無雙！')
          : (curLang === 'en'
              ? `Clear Ch.8 Luoyang Finale to unlock Lv.12–20 True-Roster Endgame Trials (${totalClearedCh}/8 chapters).`
              : curLang === 'ja'
                ? `Ch.8 洛陽決戦をクリアすると Lv.12〜20 真本隊終局討伐が解放（現在 ${totalClearedCh}/8 章）。`
                : curLang === 'ko'
                  ? `Ch.8 낙양 결전 클리어 시 Lv.12~20 진 본대 종국 토벌 해금 (현재 ${totalClearedCh}/8장).`
                  : `通關 Ch.8 決戰洛陽後解鎖 Lv.12–20 真本隊終局試煉（目前制霸 ${totalClearedCh}/8 章）。`);
        const sgBtn = ch8Done
          ? (curLang === 'en' ? '👑 Enter Trials' : curLang === 'ja' ? '👑 討伐へ出陣' : curLang === 'ko' ? '👑 토벌 입장' : '👑 進入六將討伐')
          : (curLang === 'en' ? '🔒 Preview' : curLang === 'ja' ? '🔒 プレビュー' : curLang === 'ko' ? '🔒 미리보기' : '🔒 預覽試煉');
        return `
          <div class="sixgen-camp-banner ${ch8Done ? 'is-unlocked' : 'is-locked'}" id="camp-six-generals-banner">
            <div style="min-width:0;flex:1;">
              <div class="sixgen-camp-head">${sgHead}</div>
              <div class="sixgen-camp-sub">${sgSub}</div>
            </div>
            <button type="button" class="seg-btn ${ch8Done ? 'is-active' : ''}" id="btn-camp-open-six-generals">${sgBtn}</button>
          </div>`;
      })()}
      <div class="campaign-list" id="campaign-list">
        ${CAMPAIGN_CHAPTERS.map((ch) => {
          const locCh = getLocChapter(ch.id, curLang);
          const prog = CampaignEngine.getProgress(ch.id);
          const isActive = ch.id === campaignState.activeChapterId;
          const isPlayable = ch.status === 'playable';
          const totalNodes = (ch.nodes || []).length;
          const clearedCount = prog.clearedNodes.length;
          const bossSig = CampaignEngine.getChapterFlagshipVisual(ch.id);
          const bossCornerTxt = getLocBossTag(ch.id, bossSig);
          const meta = CampaignEngine.getChapterMetaBadge(ch.id);
          const curLv = getCurrentRank().lv;
          const lvWarn = meta.unlocked && !prog.cleared && curLv < meta.recLevel;
          const btnLabel = !meta.unlocked
            ? (pT.statusLocked || '🔒 未解鎖')
            : isActive
              ? (pT.atlasEnterMap || '▸ 進地圖')
              : (pT.atlasSwitchCh || '▸ 切換章節');
          const diffBadgesHtml = CampaignEngine.formatDiffBadgesHtml(meta.clearsByDiff, curLang);
          return `
            <div class="campaign-card ${isActive ? 'is-active' : ''} ${meta.unlocked ? '' : 'is-locked-ch'} ${isPlayable ? '' : 'is-roadmap'}" style="border-left:3px solid ${meta.unlocked ? bossSig.frameColor : '#5e6678'};">
              <div class="campaign-card-head">
                <span class="campaign-card-title">${MuseCopy.truncate(locCh.title, curLang === 'en' ? 30 : 16, 'truncate_ellipsis')}</span>
                <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
                  <span class="ch-lv-pill ${lvWarn ? 'is-warn' : ''}">${meta.levelTag}</span>
                  <span class="boss-corner-pill" style="--boss-frame:${bossSig.frameColor};">${bossSig.classIcon}${bossCornerTxt}</span>
                  <span class="hud-tag ${meta.statusCls || ''}">${meta.statusTag}</span>
                  ${isPlayable
                    ? `<button type="button" class="seg-btn ${isActive ? 'is-active' : ''}" data-switch-ch="${ch.id}" ${meta.unlocked ? '' : 'disabled'}>${btnLabel}</button>`
                    : ''}
                </div>
              </div>
              <div class="campaign-card-meta">${meta.unlocked
                ? `${pT.bossLabel || 'BOSS：'}${MuseCopy.truncate(locCh.bossSummary, curLang === 'en' ? 46 : 32, 'truncate_ellipsis')}｜${pT.relics || '暗寶'} ${prog.foundItems.length}/${(ch.hiddenItems || []).length}｜${pT.nodesTag || '節點'} ${clearedCount}/${totalNodes}`
                : `🔒 ${meta.lockReason || (pT.statusLocked || '未解鎖')}`}</div>
              ${diffBadgesHtml}
              ${isPlayable && meta.unlocked && ch.id !== 'ch1' && (ch.nodes || []).length > 0 ? `
                <div class="campaign-node-pills">
                  ${ch.nodes.map((nd) => {
                    const ndCleared = prog.clearedNodes.includes(nd.id);
                    const ndUnlocked = CampaignEngine.isNodeUnlocked(ch.id, nd.id);
                    const isEvReplayable = Boolean(
                      nd.puzzleMode === 'tactical_event' &&
                      nd.eventConfig &&
                      (ndCleared || prog.cleared || prog.solvedPuzzles.includes(nd.id))
                    );
                    const cls = ndCleared || isEvReplayable ? 'is-done' : ndUnlocked ? 'is-next' : '';
                    const prefix = ndCleared ? '✓' : ndUnlocked ? (nd.puzzleMode === 'tactical_event' ? '🔥' : nd.type === 'puzzle' ? '⚡' : '⚔') : '🔒';
                    const ndLabel = locCh.nodeLabel(nd.id, nd.label);
                    if (isEvReplayable) {
                      const repTip = curLang === 'en'
                        ? `Replay Campaign Event [${ndLabel}] (Simulated · Main save untouched)`
                        : curLang === 'ja'
                          ? `戦役イベント【${ndLabel}】を再演（演武模擬・本編無傷）`
                          : curLang === 'ko'
                            ? `전역 이벤트 【${ndLabel}】 재연 (연무 시뮬레이션 · 본편 무손실)`
                            : `點擊重演戰役事件關【${ndLabel}】（演武模擬・0刷等・主線無損）`;
                      return `<button type="button" class="campaign-node-pill is-done is-event-replay-pill" data-replay-ch="${ch.id}" data-replay-node="${nd.id}" title="${repTip}">🔁 ${ndLabel}</button>`;
                    }
                    return `<span class="campaign-node-pill ${cls}">${prefix} ${ndLabel}</span>`;
                  }).join('')}
                </div>` : ''}
            </div>`;
        }).join('')}
      </div>
    `;

    const atlasCanvas = document.getElementById('world-atlas-canvas');
    const calloutEl = document.getElementById('world-atlas-callout');
    const hintCardEl = document.getElementById('campaign-hint-card');

    const btnCampSixGen = document.getElementById('btn-camp-open-six-generals');
    if (btnCampSixGen) {
      btnCampSixGen.addEventListener('click', () => {
        RetroSFX.click();
        if (DOM.hubDialog && DOM.hubDialog.open) DOM.hubDialog.close();
        if (typeof BossRushEngine !== 'undefined' && typeof BossRushEngine.open === 'function') {
          BossRushEngine.open(null, 'six_generals');
        }
      });
    }

    let atlasLockNotice = '';
    let atlasWarnTimer = null;
    function formatAtlasLockedWarn(locCh, meta) {
      const reason = meta.lockReason || (pT.statusLocked || '未解鎖');
      if (curLang === 'en') return `🔒 ${locCh.shortTitle} is locked — ${reason}.`;
      if (curLang === 'ja') return `🔒 ${locCh.shortTitle}は未解放 — ${reason}。`;
      if (curLang === 'ko') return `🔒 ${locCh.shortTitle} 미해금 — ${reason}.`;
      return `🔒 ${locCh.shortTitle}尚未解鎖 — ${reason}！`;
    }
    function flashAtlasLockedWarn(locCh, meta) {
      atlasLockNotice = formatAtlasLockedWarn(locCh, meta);
      RetroSFX.debuff();
      syncAtlasCallout();
      if (calloutEl) {
        calloutEl.classList.remove('is-locked-warn');
        void calloutEl.offsetWidth;
        calloutEl.classList.add('is-locked-warn');
        clearTimeout(atlasWarnTimer);
        atlasWarnTimer = setTimeout(() => {
          if (calloutEl) calloutEl.classList.remove('is-locked-warn');
        }, 1200);
      }
    }

    function syncAtlasCallout() {
      const ch = CampaignEngine.getChapter(selectedAtlasChId);
      const locCh = getLocChapter(ch.id, curLang);
      const prog = CampaignEngine.getProgress(ch.id);
      const bossSig = CampaignEngine.getChapterFlagshipVisual(ch.id);
      const bossCornerTxt = getLocBossTag(ch.id, bossSig);
      const meta = CampaignEngine.getChapterMetaBadge(ch.id);
      const isCur = ch.id === campaignState.activeChapterId;
      const curLv = getCurrentRank().lv;
      if (meta.unlocked) atlasLockNotice = '';
      if (calloutEl) {
        calloutEl.style.setProperty('--atlas-accent', meta.unlocked ? bossSig.frameColor : '#e56868');
        const bossLine = curLang === 'zh'
          ? `${bossSig.classIcon} ${bossSig.unitClass}【${bossSig.cornerTag}】`
          : `${bossSig.classIcon} ${bossCornerTxt} (${locCh.faction || ''})`;
        const diffBadges = CampaignEngine.formatDiffBadgesHtml(meta.clearsByDiff, curLang);
        const launchTxt = !meta.unlocked
          ? (pT.statusLocked || '🔒 未解鎖')
          : isCur
            ? (pT.atlasEnterMap || '▸ 進地圖')
            : (pT.atlasLaunch || '▸ 出陣');
        calloutEl.innerHTML = `
          <div class="world-atlas-callout-info">
            <div class="world-atlas-callout-title">📍 ${locCh.shortTitle}・${locCh.region} (${meta.levelTag}・${meta.shortStatus})</div>
            <div class="world-atlas-callout-sub">${meta.unlocked
              ? `${bossLine}｜${(pT.curLvFmt || '目前 Lv.{lv}').replace('{lv}', `${curLv}/${getMaxLevel()}`)}｜${pT.nodesTag || '節點'} ${prog.clearedNodes.length}/${(ch.nodes || []).length}｜${pT.relics || '暗寶'} ${prog.foundItems.length}/${(ch.hiddenItems || []).length}`
              : `🔒 ${meta.lockReason || (pT.statusLocked || '未解鎖')}`}</div>
            ${!meta.unlocked && atlasLockNotice ? `<div class="world-atlas-lock-alert" id="world-atlas-lock-alert" role="status">${atlasLockNotice}</div>` : ''}
            ${diffBadges}
          </div>
          <button type="button" class="seg-btn ${meta.unlocked ? 'is-active' : 'is-locked-btn'}" id="btn-atlas-launch" data-atlas-ch="${ch.id}" ${meta.unlocked ? '' : 'aria-disabled="true"'}>${launchTxt}</button>
        `;
        const launchBtn = document.getElementById('btn-atlas-launch');
        if (launchBtn) {
          launchBtn.addEventListener('click', () => {
            if (!meta.unlocked) {
              flashAtlasLockedWarn(locCh, meta);
              return;
            }
            DOM.hubDialog.close();
            CampaignEngine.switchChapter(ch.id, { enterMap: true });
          });
        }
      }
      if (hintCardEl) {
        const puzzleNode = (ch.nodes || []).find((n) => n.type === 'puzzle');
        const isEventPuzzle = Boolean(puzzleNode && puzzleNode.puzzleMode === 'tactical_event' && puzzleNode.eventConfig);
        const evHintLoc = (isEventPuzzle && typeof TacticalEventSystem !== 'undefined')
          ? TacticalEventSystem.getLocEvent(puzzleNode.eventConfig.id, curLang)
          : null;
        const puzzleLabel = puzzleNode ? locCh.nodeLabel(puzzleNode.id, puzzleNode.label) : '';
        const puzzleSolved = Boolean(puzzleNode && (prog.solvedPuzzles.includes(puzzleNode.id) || prog.clearedNodes.includes(puzzleNode.id) || (isEventPuzzle && prog.cleared)));
        const rawHint = isEventPuzzle && evHintLoc
          ? (puzzleSolved ? `✓ ${evHintLoc.pill}` : evHintLoc.ruleLog)
          : puzzleNode
            ? (puzzleSolved
                ? (pT.puzzleSolvedFmt || '✓ 已破解【{node}】：{hint}')
                    .replace('{node}', puzzleLabel)
                    .replace('{hint}', locCh.shortHint)
                : (locCh.clueHint || (pT.puzzleClueFallbackFmt || '機關【{node}】藏於【{map}】，實地抵達即可互動推敲（防爆雷：答案預設隱藏）。')
                    .replace('{node}', puzzleLabel)
                    .replace('{map}', locCh.mapTitle)))
            : (curLang === 'zh' && isKid ? ch.puzzleHint.kidHint : locCh.shortHint);
        const hintLine = MuseCopy.truncate(rawHint, curLang === 'en' ? 96 : 62, 'truncate_ellipsis');
        const puzzleTag = isEventPuzzle
          ? (puzzleSolved
              ? (curLang === 'en' ? '✓ Event Cleared' : curLang === 'ja' ? '✓ 事件戦制覇' : curLang === 'ko' ? '✓ 이벤트 완료' : '✓ 事件戰已破')
              : (curLang === 'en' ? '🔥 Campaign Event' : curLang === 'ja' ? '🔥 戦役イベント戦' : curLang === 'ko' ? '🔥 전역 이벤트전' : '🔥 戰役事件關'))
          : puzzleNode
            ? (puzzleSolved ? (pT.puzzleSolvedTag || '✓ 機關已破') : (pT.puzzleLockedTag || '🔒 實地解謎'))
            : badgeText;
        const hiddenSummary = (ch.hiddenItems || []).map((it) => {
          const found = prog.foundItems.includes(it.id);
          const locR = getLocRelic(it, curLang);
          return `${found ? '✓' : '◇'}${locR.name}`;
        }).join('・');
        const relicHead = (pT.chapterRelicsFmt || '本章暗寶 {f}/{t}：')
          .replace('{f}', String(prog.foundItems.length))
          .replace('{t}', String((ch.hiddenItems || []).length));
        const showReplayRow = Boolean(isEventPuzzle && meta.unlocked && puzzleSolved);
        const replayBtnLbl = curLang === 'en'
          ? '🔁 Replay Event (Sim · Safe)'
          : curLang === 'ja'
            ? '🔁 イベント再演（演武・無傷）'
            : curLang === 'ko'
              ? '🔁 이벤트 재연 (연무 · 무손실)'
              : '🔁 事件重演（演武模擬・無損）';
        const replayNoteLbl = curLang === 'en'
          ? '0 EXP · 0 farm · Main HP & save untouched'
          : curLang === 'ja'
            ? '0稼ぎ・本編の兵力とセーブは完全無傷'
            : curLang === 'ko'
              ? '경험치/보상 없음 · 메인 세이브 완전 보존'
              : '0刷等・0溢位・主線兵力與存檔完全無損';
        hintCardEl.innerHTML = `
          <div class="campaign-hint-head">
            <span>📜 ${locCh.puzzleTitle} (${locCh.shortTitle})</span>
            <span class="hud-tag">${puzzleTag}</span>
          </div>
          <div class="campaign-hint-line">${hintLine}</div>
          <div class="campaign-hint-line" style="color:var(--text-dim);">${relicHead}${MuseCopy.truncate(hiddenSummary, curLang === 'en' ? 84 : 52, 'truncate_ellipsis')}</div>
          ${outcomeLine ? `<div class="campaign-hint-line" style="color:var(--accent-gold);">★ ${outcomeLine}</div>` : ''}
          ${showReplayRow ? `
            <div class="campaign-event-replay-row" id="campaign-event-replay-row">
              <span class="campaign-event-replay-note">🎭 ${replayNoteLbl}</span>
              <button type="button" class="seg-btn is-event-replay-btn" id="btn-campaign-event-replay" data-replay-ch="${ch.id}" data-replay-node="${puzzleNode.id}">${replayBtnLbl}</button>
            </div>` : ''}
        `;
        const hintReplayBtn = document.getElementById('btn-campaign-event-replay');
        if (hintReplayBtn) {
          hintReplayBtn.addEventListener('click', () => {
            RetroSFX.click();
            const rChId = hintReplayBtn.dataset.replayCh;
            const rNdId = hintReplayBtn.dataset.replayNode;
            const retScr = state.screen === 'title' ? 'title' : 'map';
            DOM.hubDialog.close();
            if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.launchEventReplay === 'function') {
              TacticalEventSystem.launchEventReplay(rChId, rNdId, 'camp', retScr);
            }
          });
        }
      }
      renderWorldAtlasCanvas(atlasCanvas, selectedAtlasChId);
    }

    syncAtlasCallout();

    if (atlasCanvas) {
      let lastTapCh = null;
      let lastTapMs = 0;
      atlasCanvas.addEventListener('click', (e) => {
        const rect = atlasCanvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        let bestCh = null;
        let bestDist = 0.14;
        CAMPAIGN_CHAPTERS.forEach((ch) => {
          const ap = ch.atlasPos || { x: 0.5, y: 0.5 };
          const d = Math.hypot(nx - ap.x, ny - ap.y);
          if (d < bestDist) { bestDist = d; bestCh = ch; }
        });
        if (!bestCh) return;
        const now = Date.now();
        const bestUnlocked = CampaignEngine.isChapterUnlocked(bestCh.id);
        if (!bestUnlocked) {
          selectedAtlasChId = bestCh.id;
          lastTapCh = bestCh.id;
          lastTapMs = now;
          flashAtlasLockedWarn(getLocChapter(bestCh.id, curLang), CampaignEngine.getChapterMetaBadge(bestCh.id));
          return;
        }
        RetroSFX.click();
        if (lastTapCh === bestCh.id && now - lastTapMs < 450) {
          DOM.hubDialog.close();
          CampaignEngine.switchChapter(bestCh.id, { enterMap: true });
          return;
        }
        lastTapCh = bestCh.id;
        lastTapMs = now;
        selectedAtlasChId = bestCh.id;
        atlasLockNotice = '';
        syncAtlasCallout();
      });
    }

    const listEl = document.getElementById('campaign-list');
    if (listEl) {
      listEl.addEventListener('click', (e) => {
        const replayBtn = e.target.closest('button[data-replay-ch]');
        if (replayBtn) {
          RetroSFX.click();
          const rChId = replayBtn.dataset.replayCh;
          const rNdId = replayBtn.dataset.replayNode;
          const retScr = state.screen === 'title' ? 'title' : 'map';
          DOM.hubDialog.close();
          if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.launchEventReplay === 'function') {
            TacticalEventSystem.launchEventReplay(rChId, rNdId, 'camp', retScr);
          }
          return;
        }
        const btn = e.target.closest('button[data-switch-ch]');
        if (!btn || btn.disabled) return;
        const chId = btn.dataset.switchCh;
        if (!CampaignEngine.isChapterUnlocked(chId)) {
          RetroSFX.debuff();
          return;
        }
        DOM.hubDialog.close();
        CampaignEngine.switchChapter(chId, { enterMap: true });
      });
    }
  }

  function renderTab() {
    if (typeof CampDrillMinigame !== 'undefined' && activeTab !== 'drill') {
      CampDrillMinigame.stop(true);
    }
    if (DOM.hubTabs) {
      DOM.hubTabs.querySelectorAll('.v2-tab-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.tab === activeTab);
      });
    }
    if (activeTab === 'campaign') renderCampaign();
    else if (activeTab === 'squad') renderSquad();
    else if (activeTab === 'drill') {
      destroyCodexSprite();
      if (typeof CampDrillMinigame !== 'undefined') CampDrillMinigame.render(DOM.hubBody);
    }
    else if (activeTab === 'codex') renderCodex();
    else if (activeTab === 'stickers') renderStickers();
    else if (activeTab === 'settings') renderSettings();
    else renderManual();
  }

  let prevBgmBeforeCamp = null;

  function open(tab = 'campaign') {
    activeTab = tab;
    renderTab();
    if (DOM.hubDialog && !DOM.hubDialog.open) {
      if (state.gamePhase !== 'battle') {
        const curBgm = RetroSFX.getState ? RetroSFX.getState().bgmMode : 'none';
        if (curBgm !== 'camp') prevBgmBeforeCamp = curBgm;
        RetroSFX.setBgmMode('camp');
      }
      DOM.hubDialog.returnValue = '';
      DOM.hubDialog.showModal();
    }
  }

  if (DOM.hubTabs) {
    DOM.hubTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.v2-tab-btn');
      if (!btn) return;
      RetroSFX.click();
      activeTab = btn.dataset.tab;
      renderTab();
    });
  }
  if (DOM.hubDialog) {
    DOM.hubDialog.addEventListener('close', () => {
      DOM.hubDialog.returnValue = '';
      destroyCodexSprite();
      if (typeof CampDrillMinigame !== 'undefined') CampDrillMinigame.stop(true);
      const curBgm = RetroSFX.getState ? RetroSFX.getState().bgmMode : 'none';
      if (curBgm === 'camp') {
        if (state.gamePhase === 'map') {
          const ch = CampaignEngine.getActiveChapter();
          RetroSFX.setBgmMode(ch && ch.order >= 4 ? 'map_march' : 'map');
        } else if (state.gamePhase === 'title') {
          RetroSFX.setBgmMode('title');
        } else if (prevBgmBeforeCamp && prevBgmBeforeCamp !== 'camp') {
          RetroSFX.setBgmMode(prevBgmBeforeCamp);
        }
      }
      prevBgmBeforeCamp = null;
    });
  }

  return { open, refresh: renderTab, getActiveTab: () => activeTab };
})();
window[GAME_CONFIG.namespace].CampHub = CampHub;

/* =======================================================================
   十之四B、軍營 15 秒演武小遊戲（提案 N1：百步穿楊／疾風戰鼓）
   ======================================================================= */
const CampDrillMinigame = (() => {
  let containerEl = null;
  let mode = 'archery'; // 'archery' | 'drum'
  let running = false;
  let rafId = null;
  let lastFrameMs = 0;
  let timeLeft = 15.0;
  let score = 0;
  let combo = 0;
  let arrowsLeft = 5;
  let cursorPos = 18;
  let cursorDir = 1;
  let drumNotes = [];
  let drumSpawnAcc = 0;
  let drumBeatIdx = 0;
  let feedbackMsg = '';
  let sessionXpGrants = 0;
  let keyHandlerBound = false;

  const DRUM_PATTERN = [0, 1, 2, 1, 0, 2, 1, 0, 2, 2, 1, 0, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 0, 1];
  const LANE_COLORS = ['#4de3ff', '#ffd84d', '#ff6b4a'];

  function ensureDrillMeta() {
    if (!v2Progress.drill || typeof v2Progress.drill !== 'object') {
      v2Progress.drill = normalizeDrill(null);
    }
    return v2Progress.drill;
  }

  function onKeyDown(e) {
    if (!running || !DOM.hubDialog || !DOM.hubDialog.open) return;
    if (mode === 'archery') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        shoot();
      }
    } else {
      if (e.code === 'KeyA' || e.code === 'Digit1' || e.code === 'ArrowLeft') { e.preventDefault(); hitLane(0); }
      else if (e.code === 'KeyS' || e.code === 'Digit2' || e.code === 'ArrowDown' || e.code === 'Space') { e.preventDefault(); hitLane(1); }
      else if (e.code === 'KeyD' || e.code === 'Digit3' || e.code === 'ArrowRight') { e.preventDefault(); hitLane(2); }
    }
  }

  function bindKeys() {
    if (keyHandlerBound) return;
    window.addEventListener('keydown', onKeyDown);
    keyHandlerBound = true;
  }

  function unbindKeys() {
    if (!keyHandlerBound) return;
    window.removeEventListener('keydown', onKeyDown);
    keyHandlerBound = false;
  }

  function stop(resetState = false) {
    const wasRunning = running;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    unbindKeys();
    // v62 P3：按 Esc 或切換分頁中斷演武時重置狀態，避免重開演武頁顯示殘留凍結分數／箭數
    if (resetState && (wasRunning || timeLeft < 15.0 || arrowsLeft < 5 || drumNotes.length > 0)) {
      timeLeft = 15.0;
      score = 0;
      combo = 0;
      arrowsLeft = 5;
      cursorPos = 18;
      cursorDir = 1;
      drumNotes = [];
      drumSpawnAcc = 0;
      drumBeatIdx = 0;
      feedbackMsg = '';
    }
  }

  const DRUM_HIT_RATIO = 0.78;

  function updateHudDom() {
    if (!containerEl) return;
    const v23T = getV23Text();
    const scoreEl = containerEl.querySelector('#drill-score-val');
    const timeEl = containerEl.querySelector('#drill-time-val');
    const bestEl = containerEl.querySelector('#drill-best-val');
    const fbEl = containerEl.querySelector('#drill-feedback-line');
    const curEl = containerEl.querySelector('#drill-cursor-el');
    const drillMeta = ensureDrillMeta();
    if (scoreEl) scoreEl.textContent = `${score}`;
    if (timeEl) {
      const arrowUnit = v23T.drillArrowUnit || '箭';
      timeEl.textContent = mode === 'archery'
        ? `${Math.max(0, timeLeft).toFixed(1)}s·${arrowsLeft}${arrowUnit}`
        : `${Math.max(0, timeLeft).toFixed(1)}s`;
    }
    if (bestEl) {
      bestEl.textContent = `${mode === 'archery' ? drillMeta.bestArchery : drillMeta.bestDrum}`;
    }
    if (fbEl) fbEl.textContent = feedbackMsg;
    if (curEl) curEl.style.left = `${clamp(cursorPos, 2, 98).toFixed(2)}%`;
  }

  function drawDrumCanvas() {
    if (!containerEl || mode !== 'drum') return;
    const cv = containerEl.querySelector('#drill-drum-canvas');
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const cw = Math.max(240, Math.round(rect.width || cv.clientWidth || 320));
    const ch = Math.max(70, Math.round(rect.height || cv.clientHeight || 112));
    if (cv.width !== cw || cv.height !== ch) {
      cv.width = cw;
      cv.height = ch;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const W = cv.width;
    const H = cv.height;
    const laneW = W / 3;
    const hitY = Math.round(H * DRUM_HIT_RATIO);
    const ringR = Math.max(9, Math.round(Math.min(laneW * 0.14, H * 0.155)));
    const noteR = Math.max(7, ringR - 2);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#070c18';
    ctx.fillRect(0, 0, W, H);

    // 三道鼓軌與擊打線（依實機寬高同步像素，確保鼓點 100% 真圓不拉扁）
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(77,227,255,0.03)';
      ctx.fillRect(i * laneW, 0, laneW, H);
      if (i > 0) {
        ctx.strokeStyle = 'rgba(240, 244, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(i * laneW, 0);
        ctx.lineTo(i * laneW, H);
        ctx.stroke();
      }
      const cx = i * laneW + laneW / 2;
      ctx.strokeStyle = LANE_COLORS[i];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, hitY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 216, 77, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, hitY);
    ctx.lineTo(W, hitY);
    ctx.stroke();

    // 下落鼓點（標準化進度 progress 映射至實際高度）
    drumNotes.forEach((n) => {
      if (n.hit) return;
      const cx = n.lane * laneW + laneW / 2;
      const cy = n.progress * H;
      ctx.fillStyle = LANE_COLORS[n.lane] || '#ffd84d';
      ctx.beginPath();
      ctx.arc(cx, cy, noteR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }

  function finish() {
    stop();
    const v23T = getV23Text();
    const drillMeta = ensureDrillMeta();
    const passed = score >= 70;
    let isNewBest = false;
    if (mode === 'archery') {
      if (score > drillMeta.bestArchery) {
        drillMeta.bestArchery = score;
        isNewBest = true;
      }
    } else if (score > drillMeta.bestDrum) {
      drillMeta.bestDrum = score;
      isNewBest = true;
    }
    if (passed) {
      drillMeta.totalClears = (drillMeta.totalClears || 0) + 1;
      state.drillWarmupBuff = {
        active: true,
        moraleBonus: 10,
        bondBonus: 20,
        spFull: false,
        label: mode === 'archery' ? (v23T.drillArchery || '百步穿楊') : (v23T.drillDrum || '疾風戰鼓')
      };
      let xpNote = '';
      if (sessionXpGrants < 3) {
        sessionXpGrants += 1;
        const xpRes = grantPartyXp(35);
        xpNote = ` | +${xpRes.gained} EXP`;
      }
      RetroSFX.victory();
      const nbTag = isNewBest ? (v23T.drillNewBest || ' · NEW!') : '';
      feedbackMsg = `🏆 ${v23T.drillPass} (${score}${nbTag}${xpNote})`;
    } else {
      RetroSFX.debuff();
      feedbackMsg = `✦ ${v23T.drillFail} (${score}/70)`;
    }
    saveV2Meta();
    if (containerEl) render(containerEl);
  }

  function tick(now) {
    if (!running) return;
    if (document.hidden || !DOM.hubDialog || !DOM.hubDialog.open) {
      stop();
      return;
    }
    const dt = Math.min(0.06, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    timeLeft -= dt;

    if (mode === 'archery') {
      const reduced = prefersReducedMotion();
      const speed = (reduced ? 46 : 86) + Math.max(0, 5 - arrowsLeft) * (reduced ? 6 : 12);
      cursorPos += cursorDir * speed * dt;
      if (cursorPos >= 96) { cursorPos = 96; cursorDir = -1; }
      if (cursorPos <= 4) { cursorPos = 4; cursorDir = 1; }
    } else {
      const reduced = prefersReducedMotion();
      const spawnInterval = reduced ? 0.72 : 0.56;
      const fallSpeedRatio = reduced ? 0.62 : 0.88; // 歸一化每秒下落高度比
      drumSpawnAcc += dt;
      if (drumSpawnAcc >= spawnInterval && timeLeft > 1.2) {
        drumSpawnAcc -= spawnInterval;
        const lane = DRUM_PATTERN[drumBeatIdx % DRUM_PATTERN.length];
        drumBeatIdx += 1;
        drumNotes.push({ id: drumBeatIdx, lane, progress: -0.06, hit: false });
      }
      for (let i = drumNotes.length - 1; i >= 0; i -= 1) {
        const n = drumNotes[i];
        n.progress += fallSpeedRatio * dt;
        if (n.progress > 1.12) {
          if (!n.hit) combo = 0;
          drumNotes.splice(i, 1);
        }
      }
      drawDrumCanvas();
    }

    updateHudDom();
    if (timeLeft <= 0 || (mode === 'archery' && arrowsLeft <= 0)) {
      finish();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function start(nextMode = mode) {
    stop();
    const v23T = getV23Text();
    mode = nextMode === 'drum' ? 'drum' : 'archery';
    running = true;
    timeLeft = 15.0;
    score = 0;
    combo = 0;
    arrowsLeft = 5;
    cursorPos = 15;
    cursorDir = 1;
    drumNotes = [];
    drumSpawnAcc = 0.42;
    drumBeatIdx = 0;
    feedbackMsg = mode === 'archery'
      ? (v23T.drillHintArchery || '🎯 瞄準中央紅心放箭！（空白鍵／點擊）')
      : (v23T.drillHintDrum || '🥁 鼓點落至金線時擊鼓！（A/S/D 或 1/2/3）');
    RetroSFX.formation();
    if (containerEl) render(containerEl);
    bindKeys();
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function shoot(overridePos = null) {
    if (!running || mode !== 'archery' || arrowsLeft <= 0) return { hit: false, pts: 0 };
    const v23T = getV23Text();
    const pos = Number.isFinite(overridePos) ? clamp(overridePos, 0, 100) : cursorPos;
    const dist = Math.abs(pos - 50);
    arrowsLeft -= 1;
    let pts = 0;
    if (dist <= 3.6) {
      combo += 1;
      pts = 30 + (combo >= 2 ? 5 : 0);
      RetroSFX.crit();
      feedbackMsg = `🎯 ${v23T.drillBull || 'BULLSEYE!'} +${pts} (×${combo})`;
    } else if (dist <= 9.6) {
      combo += 1;
      pts = 18;
      RetroSFX.hit();
      feedbackMsg = `✨ ${v23T.drillInner || 'INNER!'} +${pts}`;
    } else if (dist <= 22.6) {
      combo = 0;
      pts = 8;
      RetroSFX.click();
      feedbackMsg = `🏹 ${v23T.drillOuter || 'OUTER'} +${pts}`;
    } else {
      combo = 0;
      pts = 0;
      RetroSFX.debuff();
      feedbackMsg = `💨 ${v23T.drillMiss || 'MISS'} +0`;
    }
    score += pts;
    updateHudDom();
    if (arrowsLeft <= 0) {
      finish();
    }
    return { hit: pts > 0, pts, score, arrowsLeft };
  }

  function hitLane(laneIdx) {
    if (!running || mode !== 'drum') return { hit: false, pts: 0 };
    const v23T = getV23Text();
    let bestNote = null;
    let bestDist = 999;
    for (let i = 0; i < drumNotes.length; i += 1) {
      const n = drumNotes[i];
      if (n.hit || n.lane !== laneIdx) continue;
      const d = Math.abs(n.progress - DRUM_HIT_RATIO);
      if (d < bestDist) {
        bestDist = d;
        bestNote = n;
      }
    }
    const padBtn = containerEl && containerEl.querySelector(`.drill-drum-pad[data-lane="${laneIdx}"]`);
    if (padBtn) {
      padBtn.classList.add('is-hit');
      setTimeout(() => padBtn.classList.remove('is-hit'), 110);
    }
    let pts = 0;
    if (bestNote && bestDist <= 0.135) {
      bestNote.hit = true;
      combo += 1;
      pts = 25 + (combo >= 3 ? 3 : 0);
      RetroSFX.crit();
      feedbackMsg = `🔥 PERFECT! +${pts} (×${combo})`;
    } else if (bestNote && bestDist <= 0.26) {
      bestNote.hit = true;
      combo += 1;
      pts = 14;
      RetroSFX.hit();
      feedbackMsg = `🥁 GOOD! +${pts} (×${combo})`;
    } else {
      combo = 0;
      RetroSFX.debuff();
      feedbackMsg = `× ${v23T.drillMiss || 'MISS'}`;
    }
    score += pts;
    drawDrumCanvas();
    updateHudDom();
    return { hit: pts > 0, pts, score, combo };
  }

  function render(targetEl) {
    containerEl = targetEl;
    if (!containerEl) return;
    const v23T = getV23Text();
    const drillMeta = ensureDrillMeta();
    const travelersCount = Array.isArray(drillMeta.travelersMet) ? drillMeta.travelersMet.length : 0;
    const warmupActive = Boolean(state.drillWarmupBuff && state.drillWarmupBuff.active);
    const bestVal = mode === 'archery' ? drillMeta.bestArchery : drillMeta.bestDrum;
    const pads = Array.isArray(v23T.drillPads) && v23T.drillPads.length === 3
      ? v23T.drillPads
      : ['🥁 左鼓 (A/1)', '🥁 中鼓 (S/2)', '🥁 右鼓 (D/3)'];
    const arrowUnit = v23T.drillArrowUnit || '箭';
    const statsText = (v23T.drillStatsFmt || '累計演武達標：{clears} 次 ｜ 🗺 Ch.2–8 旅將奇遇已結識：{trav}/7 位')
      .replace('{clears}', String(drillMeta.totalClears || 0))
      .replace('{trav}', String(travelersCount));

    containerEl.innerHTML = `
      <div class="drill-shell" id="camp-drill-shell">
        <div class="drill-mode-row" id="drill-mode-row">
          <button type="button" class="drill-mode-btn ${mode === 'archery' ? 'is-active' : ''}" data-drill-mode="archery">
            <span>${v23T.drillArchery}</span>
            <span class="drill-mode-sub">${v23T.drillArcherySub}</span>
          </button>
          <button type="button" class="drill-mode-btn ${mode === 'drum' ? 'is-active' : ''}" data-drill-mode="drum">
            <span>${v23T.drillDrum}</span>
            <span class="drill-mode-sub">${v23T.drillDrumSub}</span>
          </button>
        </div>
        <div class="drill-hud-strip">
          <div class="drill-stat-pill">${v23T.drillScore || '分數'} <strong id="drill-score-val">${score}</strong></div>
          <div class="drill-stat-pill">${v23T.drillTime || '剩餘'} <strong id="drill-time-val">${mode === 'archery' ? `${Math.max(0, timeLeft).toFixed(1)}s·${arrowsLeft}${arrowUnit}` : `${Math.max(0, timeLeft).toFixed(1)}s`}</strong></div>
          <div class="drill-stat-pill">${v23T.drillBest || '最高'} <strong id="drill-best-val">${bestVal}</strong></div>
        </div>
        <div class="drill-stage-box">
          ${mode === 'archery' ? `
            <div class="drill-track" aria-label="${v23T.drillArchery || '百步穿楊'}">
              <div class="drill-zone-outer"></div>
              <div class="drill-zone-inner"></div>
              <div class="drill-zone-bull"></div>
              <div class="drill-cursor" id="drill-cursor-el" style="left:${clamp(cursorPos, 2, 98).toFixed(2)}%;"></div>
            </div>
            <button type="button" class="v2-action-btn primary" id="btn-drill-shoot" ${running ? '' : 'disabled'}>${v23T.drillShootBtn || '🏹 放箭射擊！（Space / 點擊）'}</button>
          ` : `
            <canvas id="drill-drum-canvas" class="drill-drum-canvas" width="320" height="112" aria-label="${v23T.drillDrum || '疾風戰鼓'}"></canvas>
            <div class="drill-drum-pads" id="drill-drum-pads">
              <button type="button" class="drill-drum-pad" data-lane="0" ${running ? '' : 'disabled'}>${pads[0]}</button>
              <button type="button" class="drill-drum-pad" data-lane="1" ${running ? '' : 'disabled'}>${pads[1]}</button>
              <button type="button" class="drill-drum-pad" data-lane="2" ${running ? '' : 'disabled'}>${pads[2]}</button>
            </div>
          `}
          <div class="drill-feedback" id="drill-feedback-line">${feedbackMsg || (v23T.drillGoalHint || '70 分達標：下戰享士氣 +10、開局軍氣 +20%！')}</div>
          <button type="button" class="v2-action-btn ${running ? '' : 'primary'}" id="btn-drill-start">${running ? (v23T.drillRestart || '↻ 重新開始 15 秒演武') : v23T.drillStart}</button>
        </div>
        ${warmupActive ? `<div class="drill-buff-banner" id="drill-buff-banner">🔥 ${v23T.drillBuffActive}${MuseCopy.getLang() === 'zh' && state.drillWarmupBuff.label ? `（${state.drillWarmupBuff.label}）` : ''}</div>` : ''}
        <div class="v2-subnote" style="text-align:center;">${statsText}</div>
      </div>
    `;

    const modeRow = containerEl.querySelector('#drill-mode-row');
    if (modeRow) {
      modeRow.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-drill-mode]');
        if (!btn) return;
        RetroSFX.click();
        stop();
        mode = btn.dataset.drillMode === 'drum' ? 'drum' : 'archery';
        score = 0;
        timeLeft = 15.0;
        arrowsLeft = 5;
        feedbackMsg = '';
        render(containerEl);
      });
    }
    const startBtn = containerEl.querySelector('#btn-drill-start');
    if (startBtn) {
      startBtn.addEventListener('click', () => start(mode));
    }
    const shootBtn = containerEl.querySelector('#btn-drill-shoot');
    if (shootBtn) {
      shootBtn.addEventListener('click', () => shoot());
    }
    const drumPads = containerEl.querySelector('#drill-drum-pads');
    if (drumPads) {
      drumPads.addEventListener('click', (e) => {
        const pad = e.target.closest('.drill-drum-pad');
        if (!pad) return;
        hitLane(Number(pad.dataset.lane));
      });
    }
    if (mode === 'drum') {
      drawDrumCanvas();
      requestAnimationFrame(() => drawDrumCanvas());
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stop();
  });

  window.addEventListener('resize', () => {
    if (mode === 'drum' && DOM.hubDialog && DOM.hubDialog.open) drawDrumCanvas();
  });

  return {
    render,
    start,
    stop,
    shoot,
    hitLane,
    finish,
    getStatus: () => {
      const drillMeta = ensureDrillMeta();
      return {
        mode,
        running,
        rafActive: rafId !== null,
        score,
        timeLeft: Number(timeLeft.toFixed(2)),
        arrowsLeft,
        bestArchery: drillMeta.bestArchery,
        bestDrum: drillMeta.bestDrum,
        totalClears: drillMeta.totalClears,
        travelersMet: [...(drillMeta.travelersMet || [])],
        travelersStudied: [...(drillMeta.travelersStudied || [])],
        warmupActive: Boolean(state.drillWarmupBuff && state.drillWarmupBuff.active)
      };
    }
  };
})();
window[GAME_CONFIG.namespace].CampDrillMinigame = CampDrillMinigame;

/* =======================================================================
   十之五、雙人熱座一騎討選角器（親子／好友同機對決）
   ======================================================================= */
const PvpSetup = (() => {
  let p1Id = 'shin';
  let p2Id = 'bakukoshin';
  let format = '1v1'; // '1v1' | '3v3'
  let p1Team = ['shin', 'kyokai', 'en'];
  let p2Team = ['bakukoshin', 'ch3_rinko', 'ch4_kanmei'];
  let activeTab = 'hotseat'; // 'hotseat' | 'squad_code'

  function getPool() {
    syncRecruitedAlliesFromCampaign();
    const recruits = (v2Progress.recruitedAllies || []).filter((id) => Boolean(allyRosterPresets[id]));
    const list = ['shin', 'kyokai', 'en', 'bihei', 'suugen', ...recruits, 'bakukoshin', 'ch3_rinko', 'ch4_kanmei', 'ch7_houken', 'ch8_riboku'];
    if (v2Progress.oukiUnlocked) list.splice(2, 0, 'ouki');
    return [...new Set(list)];
  }

  function syncLocale() {
    const v23T = getV23Text();
    const is3v3 = format === '3v3';
    if (DOM.pvpSetupTitle && v23T.pvpSetupTitle) DOM.pvpSetupTitle.textContent = v23T.pvpSetupTitle;
    if (DOM.btnPvpClose && v23T.btnClose) DOM.btnPvpClose.textContent = v23T.btnClose;
    if (DOM.pvpModeTabs) {
      const hotBtn = DOM.pvpModeTabs.querySelector('[data-pvp-tab="hotseat"]');
      const codeBtn = DOM.pvpModeTabs.querySelector('[data-pvp-tab="squad_code"]');
      if (hotBtn && v23T.pvpTabHotseat) hotBtn.textContent = v23T.pvpTabHotseat;
      if (codeBtn && v23T.pvpTabCode) codeBtn.textContent = v23T.pvpTabCode;
    }
    if (DOM.pvpFormatPills) {
      DOM.pvpFormatPills.querySelectorAll('.pvp-format-btn').forEach((btn) => {
        const fm = btn.dataset.pvpFormat;
        btn.classList.toggle('is-active', fm === format);
        btn.setAttribute('aria-pressed', String(fm === format));
        if (fm === '1v1' && v23T.pvpFormat1v1) btn.textContent = v23T.pvpFormat1v1;
        if (fm === '3v3' && v23T.pvpFormat3v3) btn.textContent = v23T.pvpFormat3v3;
      });
    }
    if (DOM.pvpHotseatDesc) {
      DOM.pvpHotseatDesc.textContent = is3v3
        ? (v23T.pvpDesc3v3 || '各選 3 位武將依序出戰（先鋒→副將→大將）！勝者帶殘血＋喘息回復續戰下一將！')
        : (v23T.pvpDesc1v1 || '同一支手機／平板輪流密選招式！1P 選完後自動遮罩交給 2P，三戰兩勝定天下！');
    }
    if (DOM.pvpP1Title) {
      DOM.pvpP1Title.textContent = is3v3
        ? (v23T.pvpP1Pick3v3 || '1P 挑選 3 將（出場序）')
        : (v23T.pvpP1Pick1v1 || '1P 選擇武將');
    }
    if (DOM.pvpP2Title) {
      DOM.pvpP2Title.textContent = is3v3
        ? (v23T.pvpP2Pick3v3 || '2P 挑選 3 將（出場序）')
        : (v23T.pvpP2Pick1v1 || '2P 選擇武將');
    }
    if (DOM.pvpP1Count) DOM.pvpP1Count.textContent = is3v3 ? `${p1Team.length}/3` : '1/1';
    if (DOM.pvpP2Count) DOM.pvpP2Count.textContent = is3v3 ? `${p2Team.length}/3` : '1/1';
    if (DOM.btnPvpLaunch) {
      const ready = !is3v3 || (p1Team.length === 3 && p2Team.length === 3);
      DOM.btnPvpLaunch.disabled = !ready;
      const lbl = !ready
        ? (v23T.pvpNeed3 || '請雙方各選滿 3 位武將')
        : is3v3
          ? (v23T.pvpLaunch3v3 || '🏆 開始 3v3 車輪對決！')
          : (v23T.pvpLaunch1v1 || '⚔ 開始 1v1 雙人一騎討！');
      setTextWithSword(DOM.btnPvpLaunch, lbl);
    }
    if (DOM.pvpSetupDialog && DOM.pvpSetupDialog.open) {
      renderLists(true);
      if (activeTab === 'squad_code') renderSquadCodeTab();
    }
  }

  function getLocPvpName(id) {
    const curLang = MuseCopy.getLang();
    const p = allyRosterPresets[id] || enemyRosterPresets[id] || PVP_NAMED_GENERALS.find((g) => g.id === id);
    const raw = p ? p.name : id;
    if (curLang === 'zh') return raw;
    const codexHit = typeof getLocCodex === 'function' ? getLocCodex(id) : null;
    if (codexHit && codexHit.name && (curLang !== 'en' || !/[\u4e00-\u9fff]/.test(codexHit.name))) {
      return codexHit.name;
    }
    return typeof replaceV34Entities === 'function' ? replaceV34Entities(raw, curLang) : raw;
  }

  function renderLists(skipSync = false) {
    const pool = getPool();
    const is3v3 = format === '3v3';
    const toggleTeamPick = (team, id) => {
      const idx = team.indexOf(id);
      if (idx >= 0) {
        team.splice(idx, 1);
      } else if (team.length < 3) {
        team.push(id);
      } else {
        team.shift();
        team.push(id);
      }
    };
    const renderSide = (container, singleSelected, teamArr, onPickSingle) => {
      if (!container) return;
      container.innerHTML = pool.map((id) => {
        const name = getLocPvpName(id);
        if (is3v3) {
          const order = teamArr.indexOf(id);
          const isActive = order >= 0;
          return `<button type="button" class="codex-chip ${isActive ? 'is-active' : ''}" data-id="${id}">${isActive ? `${order + 1}.` : ''}${name}</button>`;
        }
        return `<button type="button" class="codex-chip ${id === singleSelected ? 'is-active' : ''}" data-id="${id}">${name}</button>`;
      }).join('');
      container.onclick = (e) => {
        const btn = e.target.closest('.codex-chip');
        if (!btn) return;
        RetroSFX.click();
        if (is3v3) toggleTeamPick(teamArr, btn.dataset.id);
        else onPickSingle(btn.dataset.id);
        renderLists();
      };
    };
    renderSide(DOM.pvpP1List, p1Id, p1Team, (v) => { p1Id = v; });
    renderSide(DOM.pvpP2List, p2Id, p2Team, (v) => { p2Id = v; });
    if (!skipSync) syncLocale();
  }

  function setFormat(nextFmt = '1v1') {
    format = nextFmt === '3v3' ? '3v3' : '1v1';
    renderLists();
  }

  function renderSquadCodeTab(prefillCode = '', opts = {}) {
    if (typeof SquadChallengeArena === 'undefined') return;
    const curLang = MuseCopy.getLang();
    const myCode = SquadChallengeArena.encodeMySquadCode();
    const myMeta = SquadChallengeArena.decodeSquadCode(myCode);
    const pane = DOM.pvpPaneSquadCode;
    if (pane) {
      const boxes = pane.querySelectorAll('.squad-code-box');
      if (boxes[0] && boxes[0].firstElementChild) {
        boxes[0].firstElementChild.textContent = curLang === 'en'
          ? 'Your 6-char Hi Shin Squad Code (encodes Rank, Class, Formation, Relics & Squad — zero impact on main save):'
          : curLang === 'ja'
            ? 'あなたの6文字飛信軍団対戦コード（階級・転職・陣形・暗宝・編隊を格納／本編セーブ影響なし）：'
            : curLang === 'ko'
              ? '내 6자리 비신 군단 대전 코드 (계급·전직·진형·비보·편대 포함, 메인 세이브 무영향):'
              : '你的 6 字飛信軍團約戰碼（編碼軍階、轉職、陣型、暗寶與編隊，不影響雙方主線存檔）：';
      }
      const lblIn = pane.querySelector('label[for="input-squad-code"]');
      if (lblIn) {
        lblIn.textContent = curLang === 'en'
          ? 'Enter a friend\'s 6-char Squad Code (async 5v5 AI friendly spar):'
          : curLang === 'ja'
            ? 'フレンドの6文字対戦コードを入力（非同期5v5 AI模擬戦）：'
            : curLang === 'ko'
              ? '친구의 6자리 대전 코드 입력 (비동기 5v5 AI 대련):'
              : '輸入好友 6 字約戰碼（與好友編隊展開非同步 5v5 AI 切磋）：';
      }
      const btnCopyCode = DOM.btnSquadCopyCode || document.getElementById('btn-squad-copy-code');
      const btnCopyLink = DOM.btnSquadCopyLink || document.getElementById('btn-squad-copy-link');
      const btnShareInv = DOM.btnSquadShareInvite || document.getElementById('btn-squad-share-invite');
      const btnChall = DOM.btnSquadChallenge || document.getElementById('btn-squad-challenge');
      if (btnCopyCode) btnCopyCode.textContent = curLang === 'en' ? '📋 Copy Code' : curLang === 'ja' ? '📋 コード複製' : curLang === 'ko' ? '📋 코드 복사' : '📋 複製約戰碼';
      if (btnCopyLink) btnCopyLink.textContent = curLang === 'en' ? '🔗 Copy Link' : curLang === 'ja' ? '🔗 リンク複製' : curLang === 'ko' ? '🔗 링크 복사' : '🔗 複製連結';
      if (btnShareInv) btnShareInv.textContent = curLang === 'en' ? '📤 Invite Friend' : curLang === 'ja' ? '📤 招待を送る' : curLang === 'ko' ? '📤 바로 초대' : '📤 一鍵邀戰';
      if (btnChall) btnChall.textContent = curLang === 'en' ? 'Start Spar' : curLang === 'ja' ? '模擬戦開始' : curLang === 'ko' ? '대련 시작' : '開打切磋';
      if (DOM.inputSquadCode) {
        DOM.inputSquadCode.placeholder = curLang === 'en' ? 'Enter 6-char code (e.g. A3K9Q2)' : curLang === 'ja' ? '6文字コード（例：A3K9Q2）' : curLang === 'ko' ? '6자리 코드 (예: A3K9Q2)' : '輸入 6 字碼（例：A3K9Q2）';
      }
    }
    if (DOM.squadMyCode) DOM.squadMyCode.textContent = myCode;
    if (DOM.squadMySummary && myMeta) {
      DOM.squadMySummary.textContent = SquadChallengeArena.formatSquadSummary(myMeta);
    }
    if (DOM.inputSquadCode && prefillCode) {
      DOM.inputSquadCode.value = String(prefillCode).trim().toUpperCase();
    }
    const parsedPrefill = prefillCode ? SquadChallengeArena.decodeSquadCode(prefillCode) : null;
    if (DOM.squadInviteBanner) {
      if (parsedPrefill) {
        const invTitle = curLang === 'en'
          ? `⚔ Incoming Squad Challenge [${parsedPrefill.code}]`
          : curLang === 'ja'
            ? `⚔ フレンド軍団からの挑戦状【${parsedPrefill.code}】`
            : curLang === 'ko'
              ? `⚔ 친구 군단 도전장 도착 【${parsedPrefill.code}】`
              : `⚔ 收到好友飛信軍團戰帖【${parsedPrefill.code}】`;
        const invBadge = curLang === 'en'
          ? '5v5 Async Spar · Zero Save Loss'
          : curLang === 'ja'
            ? '5v5模擬戦・本編無傷'
            : curLang === 'ko'
              ? '5v5 대련 · 본편 무손실'
              : '5v5 非同步切磋・零損耗';
        const rosterLbl = curLang === 'en' ? 'Rival Squad: ' : curLang === 'ja' ? '相手編隊：' : curLang === 'ko' ? '상대 편대: ' : '對手陣容：';
        const rosterPreview = typeof SquadChallengeArena.getRosterPreview === 'function'
          ? SquadChallengeArena.getRosterPreview(parsedPrefill, curLang)
          : '';
        const acceptLbl = curLang === 'en'
          ? '⚔ Accept Challenge Now (Zero Save Impact)'
          : curLang === 'ja'
            ? '⚔ 今すぐ応戦する（本編セーブ無傷）'
            : curLang === 'ko'
              ? '⚔ 지금 바로 응전 (메인 세이브 무영향)'
              : '⚔ 立刻應戰（零損耗・不動主線存檔）';
        DOM.squadInviteBanner.innerHTML = `
          <div class="squad-invite-head">
            <span>${invTitle}</span>
            <span class="hud-tag">${invBadge}</span>
          </div>
          <div class="squad-invite-meta">${SquadChallengeArena.formatSquadSummary(parsedPrefill)}</div>
          ${rosterPreview ? `<div class="squad-invite-roster">${rosterLbl}${rosterPreview}</div>` : ''}
          <button type="button" class="title-btn is-primary" id="btn-squad-accept-invite" style="width:100%;min-height:36px;">${acceptLbl}</button>
        `;
        DOM.squadInviteBanner.classList.remove('hidden');
        const btnAccept = document.getElementById('btn-squad-accept-invite');
        if (btnAccept) {
          btnAccept.addEventListener('click', () => {
            RetroSFX.click();
            if (typeof SquadChallengeArena.clearInviteUrlParams === 'function') SquadChallengeArena.clearInviteUrlParams();
            if (DOM.pvpSetupDialog && DOM.pvpSetupDialog.open) DOM.pvpSetupDialog.close('squad_launch');
            SquadChallengeArena.launchCodeChallenge(parsedPrefill.code);
          });
        }
      } else {
        DOM.squadInviteBanner.innerHTML = '';
        DOM.squadInviteBanner.classList.add('hidden');
      }
    }
    if (DOM.squadCodeStatus) {
      if (prefillCode) {
        DOM.squadCodeStatus.style.color = parsedPrefill ? 'var(--accent-green)' : '#ff9b9b';
        DOM.squadCodeStatus.textContent = parsedPrefill
          ? (curLang === 'en'
              ? `✅ Loaded Squad Code [${parsedPrefill.code}]: ${SquadChallengeArena.formatSquadSummary(parsedPrefill)}`
              : curLang === 'ja'
                ? `✅ 対戦コード【${parsedPrefill.code}】読込済：${SquadChallengeArena.formatSquadSummary(parsedPrefill)}`
                : curLang === 'ko'
                  ? `✅ 대전 코드 【${parsedPrefill.code}】 불러옴: ${SquadChallengeArena.formatSquadSummary(parsedPrefill)}`
                  : `✅ 已載入約戰碼【${parsedPrefill.code}】：${SquadChallengeArena.formatSquadSummary(parsedPrefill)}`)
          : (curLang === 'en'
              ? '⚠ Invalid 6-char Squad Code format or checksum.'
              : curLang === 'ja'
                ? '⚠ 対戦コード形式またはチェックサムが不正です（6文字英数）。'
                : curLang === 'ko'
                  ? '⚠ 6자리 영숫자 대전 코드 형식 또는 체크섬이 올바르지 않습니다.'
                  : '⚠ 約戰碼格式或校驗碼有誤，請確認 6 字英數碼。');
      } else {
        DOM.squadCodeStatus.style.color = 'var(--text-dim)';
        DOM.squadCodeStatus.textContent = curLang === 'en'
          ? 'Paste a friend\'s Squad Code or tap "Invite Friend" to send a 1-click ?vs= link—zero impact on main save!'
          : curLang === 'ja'
            ? '対戦コードを貼るか「招待を送る」で ?vs= 対戦リンクを共有—本編セーブ影響なし！'
            : curLang === 'ko'
              ? '친구 코드를 붙여넣거나 「바로 초대」로 ?vs= 링크를 공유하세요 (메인 세이브 무영향)!'
              : '貼上好友約戰碼或點「一鍵邀戰」送出 ?vs= 連結，勝敗不影響主線存檔！';
      }
    }
  }

  function switchTab(tab = 'hotseat', prefillCode = '', opts = {}) {
    activeTab = tab === 'squad_code' ? 'squad_code' : 'hotseat';
    if (DOM.pvpModeTabs) {
      DOM.pvpModeTabs.querySelectorAll('.pvp-mode-tab').forEach((btn) => {
        const isSel = btn.dataset.pvpTab === activeTab;
        btn.classList.toggle('is-active', isSel);
        btn.setAttribute('aria-selected', String(isSel));
      });
    }
    if (DOM.pvpPaneHotseat) DOM.pvpPaneHotseat.classList.toggle('hidden', activeTab !== 'hotseat');
    if (DOM.pvpPaneSquadCode) DOM.pvpPaneSquadCode.classList.toggle('hidden', activeTab !== 'squad_code');
    if (activeTab === 'squad_code') renderSquadCodeTab(prefillCode, opts);
  }

  function open(tab = 'hotseat', prefillCode = '', opts = {}) {
    renderLists();
    switchTab(tab, prefillCode, opts);
    if (DOM.pvpSetupDialog && !DOM.pvpSetupDialog.open) {
      DOM.pvpSetupDialog.returnValue = '';
      DOM.pvpSetupDialog.showModal();
    }
  }

  if (DOM.pvpModeTabs) {
    DOM.pvpModeTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.pvp-mode-tab');
      if (!btn || !btn.dataset.pvpTab) return;
      RetroSFX.click();
      switchTab(btn.dataset.pvpTab);
    });
  }

  if (DOM.pvpFormatPills) {
    DOM.pvpFormatPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pvp-format-btn');
      if (!btn || !btn.dataset.pvpFormat) return;
      RetroSFX.click();
      setFormat(btn.dataset.pvpFormat);
    });
  }

  if (DOM.btnPvpLaunch) {
    DOM.btnPvpLaunch.addEventListener('click', () => {
      if (format === '3v3' && (p1Team.length < 3 || p2Team.length < 3)) return;
      RetroSFX.click();
      if (DOM.pvpSetupDialog && DOM.pvpSetupDialog.open) DOM.pvpSetupDialog.close('launch');
      if (format === '3v3') openPvpDuelModal(p1Team.slice(0, 3), p2Team.slice(0, 3), '3v3');
      else openPvpDuelModal(p1Id, p2Id, '1v1');
    });
  }

  if (DOM.btnSquadCopyCode) {
    DOM.btnSquadCopyCode.addEventListener('click', async () => {
      RetroSFX.click();
      if (typeof SquadChallengeArena === 'undefined') return;
      const curLang = MuseCopy.getLang();
      const code = SquadChallengeArena.encodeMySquadCode();
      const ok = await ShareCard.copyTextSafe(code);
      if (DOM.squadCodeStatus) {
        DOM.squadCodeStatus.style.color = ok ? 'var(--accent-green)' : 'var(--accent-gold)';
        DOM.squadCodeStatus.textContent = ok
          ? (curLang === 'en' ? `✅ Copied your 6-char Squad Code [${code}] — share it with a friend!`
              : curLang === 'ja' ? `✅ 対戦コード【${code}】をコピーしました！フレンドに送ろう！`
                : curLang === 'ko' ? `✅ 6자리 대전 코드 【${code}】 복사 완료! 친구에게 공유하세요!`
                  : `✅ 已複製你的 6 字約戰碼【${code}】，快傳給好友來挑戰！`)
          : (curLang === 'en' ? `ℹ Your Squad Code: ${code} (copy manually)`
              : curLang === 'ja' ? `ℹ 対戦コード：【${code}】（手動コピーしてください）`
                : curLang === 'ko' ? `ℹ 내 대전 코드: ${code} (직접 복사해 주세요)`
                  : `ℹ 你的約戰碼為【${code}】，請手動複製分享！`);
      }
    });
  }

  if (DOM.btnSquadCopyLink) {
    DOM.btnSquadCopyLink.addEventListener('click', async () => {
      RetroSFX.click();
      if (typeof SquadChallengeArena === 'undefined') return;
      const curLang = MuseCopy.getLang();
      const code = SquadChallengeArena.encodeMySquadCode();
      const url = SquadChallengeArena.buildChallengeUrl(code);
      const ok = await ShareCard.copyTextSafe(url);
      if (DOM.squadCodeStatus) {
        DOM.squadCodeStatus.style.color = ok ? 'var(--accent-green)' : 'var(--accent-gold)';
        DOM.squadCodeStatus.textContent = ok
          ? (curLang === 'en' ? `✅ Copied 1-click challenge link (?vs=${code}) — friends open it straight into your squad!`
              : curLang === 'ja' ? `✅ 対戦リンク（?vs=${code}）をコピー！開くだけで即模擬戦！`
                : curLang === 'ko' ? `✅ 원클릭 대전 링크 (?vs=${code}) 복사 완료! 열기만 하면 바로 응전!`
                  : `✅ 已複製一鍵約戰連結（?vs=${code}），好友點開即可直接應戰！`)
          : (curLang === 'en' ? `ℹ Challenge link: ${url}`
              : curLang === 'ja' ? `ℹ 対戦リンク：${url}`
                : curLang === 'ko' ? `ℹ 대전 링크: ${url}`
                  : `ℹ 約戰連結：${url}`);
      }
    });
  }

  if (DOM.btnSquadShareInvite) {
    DOM.btnSquadShareInvite.addEventListener('click', async () => {
      RetroSFX.click();
      if (typeof SquadChallengeArena === 'undefined') return;
      const curLang = MuseCopy.getLang();
      const code = SquadChallengeArena.encodeMySquadCode();
      const url = SquadChallengeArena.buildChallengeUrl(code);
      const inviteText = typeof SquadChallengeArena.buildInviteShareText === 'function'
        ? SquadChallengeArena.buildInviteShareText(code)
        : url;
      const shareTitle = curLang === 'en'
        ? `Hi Shin Tactics · Squad Challenge [${code}]`
        : curLang === 'ja'
          ? `吞食戦国：飛信伝｜軍団対戦【${code}】`
          : curLang === 'ko'
            ? `비신전 · 군단 대련 초대 【${code}】`
            : `吞食戰國：飛信傳｜軍團約戰【${code}】`;
      if (navigator.share) {
        try {
          await navigator.share({ title: shareTitle, text: inviteText, url });
          if (DOM.squadCodeStatus) {
            DOM.squadCodeStatus.style.color = 'var(--accent-green)';
            DOM.squadCodeStatus.textContent = curLang === 'en'
              ? `✅ Shared challenge invite (?vs=${code})!`
              : curLang === 'ja'
                ? `✅ 対戦招待（?vs=${code}）を共有しました！`
                : curLang === 'ko'
                  ? `✅ 대전 초대 (?vs=${code}) 공유 완료!`
                  : `✅ 已送出一鍵約戰邀請（?vs=${code}）！`;
          }
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      const ok = await ShareCard.copyTextSafe(inviteText);
      if (DOM.squadCodeStatus) {
        DOM.squadCodeStatus.style.color = ok ? 'var(--accent-green)' : 'var(--accent-gold)';
        DOM.squadCodeStatus.textContent = ok
          ? (curLang === 'en' ? `✅ Copied full invite message + ?vs=${code} link — paste into LINE / Discord!`
              : curLang === 'ja' ? `✅ 招待文＋?vs=${code} リンクをコピー！LINEやSNSに貼って対戦！`
                : curLang === 'ko' ? `✅ 초대 메시지 + ?vs=${code} 링크 복사 완료! 메신저에 붙여넣어 초대하세요!`
                  : `✅ 已複製完整約戰邀請＋ ?vs=${code} 連結，直接貼到 LINE 群就能開打！`)
          : `ℹ ${url}`;
      }
    });
  }

  if (DOM.btnSquadChallenge) {
    DOM.btnSquadChallenge.addEventListener('click', () => {
      RetroSFX.click();
      if (typeof SquadChallengeArena === 'undefined') return;
      const curLang = MuseCopy.getLang();
      const raw = DOM.inputSquadCode ? DOM.inputSquadCode.value : '';
      const parsed = SquadChallengeArena.decodeSquadCode(raw);
      if (!parsed) {
        if (DOM.squadCodeStatus) {
          DOM.squadCodeStatus.style.color = '#ff9b9b';
          DOM.squadCodeStatus.textContent = curLang === 'en'
            ? '⚠ Invalid Squad Code (must be a valid 6-char code). Try copying your own code above to spar!'
            : curLang === 'ja'
              ? '⚠ 無効な対戦コードです（有効な6文字英数コード）。上の自分のコードで試すこともできます！'
              : curLang === 'ko'
                ? '⚠ 올바르지 않은 6자리 대전 코드입니다. 위 내 코드를 복사해 시험 대련도 가능합니다!'
                : '⚠ 找不到此約戰碼（須為有效 6 字英數碼），可先點上方複製自己的碼試打！';
        }
        return;
      }
      if (typeof SquadChallengeArena.clearInviteUrlParams === 'function') SquadChallengeArena.clearInviteUrlParams();
      if (DOM.pvpSetupDialog && DOM.pvpSetupDialog.open) DOM.pvpSetupDialog.close('squad_launch');
      SquadChallengeArena.launchCodeChallenge(parsed.code);
    });
  }

  function resetDefaults() {
    p1Id = 'shin';
    p2Id = 'bakukoshin';
    format = '1v1';
    p1Team = ['shin', 'kyokai', 'en'];
    p2Team = ['bakukoshin', 'ch3_rinko', 'ch4_kanmei'];
    activeTab = 'hotseat';
  }

  if (DOM.pvpSetupDialog) {
    DOM.pvpSetupDialog.addEventListener('close', () => {
      const rv = DOM.pvpSetupDialog.returnValue || '';
      if (typeof SquadChallengeArena !== 'undefined' && typeof SquadChallengeArena.clearInviteUrlParams === 'function') {
        SquadChallengeArena.clearInviteUrlParams();
      }
      if (rv !== 'launch' && rv !== 'squad_launch') {
        resetDefaults();
      }
      DOM.pvpSetupDialog.returnValue = '';
    });
  }

  return {
    open,
    switchTab,
    setFormat,
    syncLocale,
    resetDefaults,
    getActiveTab: () => activeTab,
    getState: () => ({ activeTab, format, p1Id, p2Id, p1Team: [...p1Team], p2Team: [...p2Team] })
  };
})();

/* =======================================================================
   十之六、16-BIT 戰績分享卡 PNG 生成器（Canvas → 下載／Web Share API）
   ======================================================================= */
const ShareCard = (() => {
  let activeMode = 'campaign'; // 'campaign' | 'daily' | 'boss_rush' | 'highlight'
  let baseCertMode = 'campaign';
  let activeDailyKey = null;

  function fitCanvasText(ctx2d, raw, maxPx) {
    if (ctx2d.measureText(raw).width <= maxPx) return raw;
    const chars = [...String(raw || '')];
    let out = '';
    for (let i = 0; i < chars.length; i += 1) {
      const next = out + chars[i];
      if (ctx2d.measureText(`${next}…`).width > maxPx) break;
      out = next;
    }
    return `${out}…`;
  }

  function drawCanvasMiniSword(c, cx, cy, size = 10) {
    c.save();
    c.translate(cx, cy);
    const h = size * 0.45;
    c.lineCap = 'round';
    c.strokeStyle = '#f4faff';
    c.lineWidth = 1.9;
    c.beginPath();
    c.moveTo(-h, -h); c.lineTo(h * 0.55, h * 0.55);
    c.moveTo(h, -h);  c.lineTo(-h * 0.55, h * 0.55);
    c.stroke();
    c.strokeStyle = '#ffd84d';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(-h * 0.85, h * 0.35); c.lineTo(-h * 0.2, h * 0.9);
    c.moveTo(h * 0.85, h * 0.35);  c.lineTo(h * 0.2, h * 0.9);
    c.stroke();
    c.restore();
  }

  function drawTitleSealStamp(c, x, y, eqTitle) {
    if (!eqTitle) return;
    const isSwordIco = eqTitle.icon === '⚔';
    const label = isSwordIco ? `${eqTitle.name}` : `【${eqTitle.icon}${eqTitle.name}】`;
    c.save();
    c.font = 'bold 12px "Noto Sans TC", sans-serif';
    const textW = Math.ceil(c.measureText(label).width);
    const w = Math.min(144, Math.max(82, textW + (isSwordIco ? 26 : 14)));
    c.fillStyle = 'rgba(138, 22, 22, 0.92)';
    c.fillRect(x, y, w, 22);
    c.strokeStyle = '#ffd84d';
    c.lineWidth = 1.6;
    c.strokeRect(x, y, w, 22);
    c.strokeStyle = 'rgba(255, 216, 77, 0.45)';
    c.lineWidth = 0.8;
    c.strokeRect(x + 2.5, y + 2.5, w - 5, 17);
    c.fillStyle = '#ffe994';
    if (isSwordIco) {
      drawCanvasMiniSword(c, x + 13, y + 11, 10);
      c.textAlign = 'left';
      c.fillText(fitCanvasText(c, label, w - 26), x + 22, y + 15);
    } else {
      c.textAlign = 'center';
      c.fillText(fitCanvasText(c, label, w - 8), x + w / 2, y + 15);
    }
    c.restore();
    c.textAlign = 'left';
  }

  function resolveCardMode(opts = {}) {
    if (opts && opts.mode === 'highlight') {
      activeMode = 'highlight';
      if (state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined') baseCertMode = 'boss_rush';
      else if (state.battleContext === 'daily' && typeof DailyTrialEngine !== 'undefined') {
        baseCertMode = 'daily';
        activeDailyKey = state.dailyTrialDateKey || DailyTrialEngine.getTodayKey();
      } else {
        baseCertMode = 'campaign';
      }
      return 'highlight';
    }
    if (opts && opts.mode === 'boss_rush') {
      activeMode = 'boss_rush';
      baseCertMode = 'boss_rush';
      activeDailyKey = null;
      return 'boss_rush';
    }
    if (opts && opts.mode === 'daily') {
      activeMode = 'daily';
      baseCertMode = 'daily';
      activeDailyKey = opts.dateKey || (typeof DailyTrialEngine !== 'undefined' ? DailyTrialEngine.getTodayKey() : null);
      return 'daily';
    }
    if (opts && opts.mode === 'campaign') {
      activeMode = 'campaign';
      baseCertMode = 'campaign';
      activeDailyKey = null;
      return 'campaign';
    }
    if (state.battleContext === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
      activeMode = 'boss_rush';
      baseCertMode = 'boss_rush';
      activeDailyKey = null;
      return 'boss_rush';
    }
    if (state.battleContext === 'daily' && typeof DailyTrialEngine !== 'undefined') {
      activeMode = 'daily';
      baseCertMode = 'daily';
      activeDailyKey = state.dailyTrialDateKey || DailyTrialEngine.getTodayKey();
      return 'daily';
    }
    activeMode = 'campaign';
    baseCertMode = 'campaign';
    activeDailyKey = null;
    return 'campaign';
  }

  function getClearedTacticalEventCount() {
    let total = 0;
    let cleared = 0;
    (CAMPAIGN_CHAPTERS || []).forEach((ch) => {
      const pr = (typeof CampaignEngine !== 'undefined' && CampaignEngine.getProgress) ? CampaignEngine.getProgress(ch.id) : null;
      const doneList = (pr && Array.isArray(pr.clearedNodes)) ? pr.clearedNodes : [];
      (ch.nodes || []).forEach((nd) => {
        if (nd && nd.puzzleMode === 'tactical_event' && nd.eventConfig) {
          total += 1;
          if (doneList.includes(nd.id)) cleared += 1;
        }
      });
    });
    return { cleared, total: total || 5 };
  }

  function buildFallbackBattleSummary() {
    const rank = getCurrentRank();
    const mvp = state.lastBattleMvp || { id: 'shin', name: '信', summaryLine: `Lv.${rank.lv} ${rank.title}`, dmg: 0, kills: 0 };
    return {
      isWin: state.phase !== 'defeat',
      battleTitle: state.currentBattleTitle || GAME_CONFIG.stage.stageName,
      rounds: state.round || 1,
      survivors: Math.max(1, getLiving(state.allies || []).length),
      totalAllies: Math.max(1, (state.allies || []).length || 5),
      flawless: false,
      sparkIgnitedCount: (typeof InstinctSparkSystem !== 'undefined' && InstinctSparkSystem.getTriggerCount) ? InstinctSparkSystem.getTriggerCount() : (state.battleSparkIgnites || 0),
      traitTriggersCount: state.battleTraitTriggers || 0,
      tacticalEventId: (state.tacticalEvent && state.tacticalEvent.id) || null,
      mvp,
      totalDmgDealt: mvp.dmg || 0,
      interruptsTotal: 0,
      combosTotal: 0,
      breaksTotal: 0,
      highlights: Array.isArray(state.battleHighlights) ? state.battleHighlights.slice(0, 4) : []
    };
  }

  function drawHighlightCard(c, W, H) {
    const lang = MuseCopy.getLang();
    const v23T = getV23Text(lang);
    const summary = state.lastBattleSummary || buildFallbackBattleSummary();
    const mvp = summary.mvp || { id: 'shin', name: '信', summaryLine: '' };
    const eqTitle = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
    const locMvpName = (lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(mvp.name || '信', lang) : (mvp.name || '信');
    const locBattleTitle = (lang !== 'zh' && typeof localizeGameLine === 'function')
      ? localizeGameLine(summary.battleTitle || '', lang)
      : (summary.battleTitle || '');
    const locTitleName = eqTitle
      ? ((lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(eqTitle.name, lang) : eqTitle.name)
      : '';
    const sparkCnt = Number(summary.sparkIgnitedCount) || 0;
    const traitCnt = Number(summary.traitTriggersCount) || 0;
    const vsCode = (typeof SquadChallengeArena !== 'undefined' && SquadChallengeArena.encodeMySquadCode)
      ? SquadChallengeArena.encodeMySquadCode()
      : '';

    // 本戰高光卡：紫金電光戰場漸層＋掃描線＋雙框
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#100a24');
    bg.addColorStop(0.5, '#1d1438');
    bg.addColorStop(1, '#260d19');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    c.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);

    c.strokeStyle = '#ffd84d';
    c.lineWidth = 4;
    c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = '#4de3ff';
    c.lineWidth = 1.5;
    c.strokeRect(18, 18, W - 36, H - 36);

    // 左側：本戰 MVP 體素胸像＋配戴稱號印章＋MVP 緞帶
    const heroPreset = allyRosterPresets[mvp.id] || allyRosterPresets.shin;
    const tempSprite = new ShinVoxelSprite(null, {
      characterId: heroPreset.id,
      preset: heroPreset,
      size: 168,
      autoSize: false,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.0,
      maxBackingPx: 260
    });
    c.fillStyle = '#070a14';
    c.fillRect(34, 46, 174, 174);
    c.strokeStyle = '#ffd84d';
    c.lineWidth = 2.5;
    c.strokeRect(34, 46, 174, 174);
    c.drawImage(tempSprite.canvas, 37, 49, 168, 168);
    tempSprite.destroy();
    drawTitleSealStamp(c, 40, 52, eqTitle);

    c.fillStyle = 'rgba(18, 12, 28, 0.94)';
    c.fillRect(36, 194, 170, 24);
    c.fillStyle = '#ffd84d';
    c.font = 'bold 13px "Noto Sans TC", sans-serif';
    c.textAlign = 'center';
    c.fillText(fitCanvasText(c, `🏆 MVP · ${locMvpName}`, 162), 121, 211);
    c.textAlign = 'left';

    // 標題與戰場副標
    c.fillStyle = '#ffd84d';
    c.font = 'bold 24px "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, v23T.highlightTitle || '本戰高光戰報', 298), 228, 68);

    c.fillStyle = '#4de3ff';
    c.font = 'bold 13.5px Consolas, "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, `${locBattleTitle}｜R.${summary.rounds}｜${MuseCopy.getHeaderBadge()}`, 298), 228, 94);

    // 右上角勝利／回合大印
    const sealColor = summary.isWin ? (summary.flawless ? '#ffd84d' : '#54f078') : '#ff6b4a';
    c.save();
    c.translate(W - 64, 68);
    c.fillStyle = 'rgba(12, 10, 24, 0.92)';
    c.beginPath();
    c.arc(0, 0, 32, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = sealColor;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 26, 0, Math.PI * 2);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = sealColor;
    c.font = 'bold 20px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(summary.isWin ? `R.${summary.rounds}` : 'TRY', 0, -4);
    c.font = 'bold 10px Consolas, "Noto Sans TC", sans-serif';
    c.fillText(summary.isWin ? (summary.flawless ? 'PERFECT' : 'VICTORY') : 'REMATCH', 0, 14);
    c.restore();
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';

    // 4 格戰場高光數據（含本能點火 × 武將絕活）
    const lbls = Array.isArray(v23T.highlightMetrics) && v23T.highlightMetrics.length === 4
      ? v23T.highlightMetrics
      : ['本戰總傷害', '斷招 / 破盾', '點火 / 絕活', '存活將士'];
    const sparkTraitLbl = lang === 'en' ? 'Sparks / Traits' : lang === 'ja' ? '本能点火 / 固有' : lang === 'ko' ? '본능점화 / 고유' : '本能點火 / 絕活';
    const stats = [
      [lbls[0], `${summary.totalDmgDealt || 0}`],
      [lbls[1], `${summary.interruptsTotal || 0} / ${summary.breaksTotal ?? summary.shieldBreaksTotal ?? 0}`],
      [sparkTraitLbl, `🔥${sparkCnt} · ⚡${traitCnt} (💥${summary.combosTotal || 0})`],
      [lbls[3], `${summary.survivors}/${summary.totalAllies}${summary.flawless ? ' 💎' : ''}`]
    ];
    const statColors = ['#ffd84d', '#4de3ff', '#ff9b54', '#54f078'];
    stats.forEach(([lbl, val], i) => {
      const sx = 228 + (i % 2) * 190;
      const sy = 114 + Math.floor(i / 2) * 54;
      c.fillStyle = 'rgba(10, 12, 26, 0.9)';
      c.fillRect(sx, sy, 180, 46);
      c.strokeStyle = i === 0 ? '#ffd84d' : 'rgba(154, 198, 255, 0.36)';
      c.lineWidth = i === 0 ? 1.5 : 1;
      c.strokeRect(sx, sy, 180, 46);
      c.fillStyle = '#9aa7c2';
      c.font = '11px "Noto Sans TC", monospace';
      c.fillText(fitCanvasText(c, lbl, 162), sx + 9, sy + 16);
      c.fillStyle = statColors[i];
      c.font = 'bold 15px Consolas, "Noto Sans TC", monospace';
      c.fillText(fitCanvasText(c, val, 162), sx + 9, sy + 37);
    });

    // 底部戰場高光時刻列＋四語短評
    c.fillStyle = 'rgba(8, 10, 20, 0.92)';
    c.fillRect(34, 236, W - 68, 70);
    c.strokeStyle = 'rgba(77, 227, 255, 0.55)';
    c.lineWidth = 1;
    c.strokeRect(34, 236, W - 68, 70);

    const hlList = Array.isArray(summary.highlights) ? summary.highlights : [];
    const fmtHl = (h) => {
      const raw = typeof h === 'string' ? h : `${h?.icon || ''}${h?.text || ''}`;
      return (lang !== 'zh' && typeof localizeGameLine === 'function') ? localizeGameLine(raw, lang) : raw;
    };
    const row1 = hlList.length > 0
      ? hlList.slice(0, 2).map(fmtHl).join('  ｜  ')
      : `🏆 ${v23T.mvpLabel}${locMvpName} — ${v23T.highlightEmpty || ''}`;
    const row2 = `★ ${MuseCopy.getShareCopy()}`;
    c.fillStyle = '#ffe588';
    c.font = 'bold 14.5px "Noto Sans TC", "Segoe UI Emoji", monospace';
    c.fillText(fitCanvasText(c, row1, W - 96), 48, 264);
    c.fillStyle = '#c8f0ff';
    c.font = '13px "Noto Sans TC", "Segoe UI Emoji", sans-serif';
    c.fillText(fitCanvasText(c, row2, W - 96), 48, 292);

    const rank = getCurrentRank();
    const locRank = typeof getLocRankTitle === 'function' ? getLocRankTitle(rank.lv, rank.title, lang) : rank.title;
    c.fillStyle = '#ffd84d';
    c.font = 'bold 12px Consolas, "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, `${eqTitle ? `${eqTitle.icon}${locTitleName}｜` : ''}Lv.${rank.lv} ${locRank}`, 235), 34, 332);
    c.fillStyle = 'rgba(77, 227, 255, 0.9)';
    c.font = 'bold 11.5px Consolas, monospace';
    c.fillText(fitCanvasText(c, vsCode ? `kaienchao.github.io/feixin-tactics/?vs=${vsCode}` : 'kaienchao.github.io/feixin-tactics/', 316), 278, 332);
  }

  function drawBossRushCertificate(c, W, H) {
    const deepT = getDeepText();
    const lang = MuseCopy.getLang();
    const rec = v2Progress.bossRush || normalizeBossRush(null);
    const run = (typeof BossRushEngine !== 'undefined') ? BossRushEngine.getRunState() : { clearedWaves: 0, wave: 1, peakBossName: '', blessings: [] };
    const showStreak = Math.max(run.clearedWaves || 0, rec.bestStreak || 0);
    const peakBoss = run.peakBossName || rec.bestWaveBoss || '縛虎申';
    const blessingIds = (run.blessings && run.blessings.length > 0) ? run.blessings : (rec.bestBlessings || []);
    const blessingMap = Object.fromEntries((V2_CONFIG.rushBlessings || []).map((b) => [b.id, b]));
    const blessingDefs = blessingIds.map((id) => blessingMap[id]).filter(Boolean);
    const weeklyMod = (typeof BossRushEngine !== 'undefined' && BossRushEngine.getWeeklyModifier)
      ? BossRushEngine.getWeeklyModifier()
      : null;
    const weekKey = (typeof BossRushEngine !== 'undefined' && BossRushEngine.getCurrentWeekKey)
      ? BossRushEngine.getCurrentWeekKey()
      : (rec.weeklyKey || '');
    const activeSyns = (typeof BossRushEngine !== 'undefined' && BossRushEngine.getActiveSynergies)
      ? BossRushEngine.getActiveSynergies(blessingIds)
      : [];
    const synUnlockedCount = Array.isArray(rec.unlockedSynergies) ? rec.unlockedSynergies.length : 0;
    const synTotalCount = (V2_CONFIG.rushSynergies || []).length || 4;
    const eqTitle = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;

    // 無盡名將連戰專屬：赤紅熔金戰場漸層＋掃描線＋雙框
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1e080d');
    bg.addColorStop(0.5, '#2b1018');
    bg.addColorStop(1, '#0d1428');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    c.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);

    c.strokeStyle = '#ff6b4a';
    c.lineWidth = 4;
    c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = '#ffd84d';
    c.lineWidth = 1.5;
    c.strokeRect(18, 18, W - 36, H - 36);

    // 左側：飛信隊主角體素胸像
    const heroPreset = allyRosterPresets.shin;
    const tempSprite = new ShinVoxelSprite(null, {
      characterId: heroPreset.id,
      preset: heroPreset,
      size: 168,
      autoSize: false,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.0,
      maxBackingPx: 260
    });
    c.fillStyle = '#070a12';
    c.fillRect(34, 46, 174, 174);
    c.strokeStyle = '#ff6b4a';
    c.lineWidth = 2.5;
    c.strokeRect(34, 46, 174, 174);
    c.drawImage(tempSprite.canvas, 37, 49, 168, 168);
    tempSprite.destroy();
    drawTitleSealStamp(c, 40, 52, eqTitle);

    c.fillStyle = 'rgba(18, 10, 16, 0.92)';
    c.fillRect(36, 194, 170, 24);
    c.fillStyle = '#ffd84d';
    c.font = 'bold 13px "Noto Sans TC", sans-serif';
    c.textAlign = 'center';
    c.fillText(weeklyMod ? `${weeklyMod.icon} ${weeklyMod.name}・${weekKey}` : `飛信隊・無盡車輪戰`, 121, 211);
    c.textAlign = 'left';

    // 標題與副標
    c.fillStyle = '#ffd84d';
    c.font = 'bold 23px "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, deepT.rushCertTitle || '無盡名將連戰證書', 298), 228, 68);

    c.fillStyle = '#ff9d76';
    c.font = 'bold 13.5px Consolas, "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, `${weekKey ? `${weekKey} ` : ''}${weeklyMod ? `${weeklyMod.icon}${weeklyMod.name}` : 'ENDLESS GAUNTLET'}｜${MuseCopy.getHeaderBadge()}`, 298), 228, 94);

    // 右上角 W.X 赤金波數大印
    const sealColor = showStreak >= 8 ? '#ffd84d' : showStreak >= 4 ? '#ff6b4a' : '#4de3ff';
    c.save();
    c.translate(W - 64, 68);
    c.fillStyle = 'rgba(14, 10, 18, 0.92)';
    c.beginPath();
    c.arc(0, 0, 32, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = sealColor;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 26, 0, Math.PI * 2);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = sealColor;
    c.font = showStreak >= 10 ? 'bold 20px Consolas, monospace' : 'bold 24px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`W.${showStreak}`, 0, 2);
    c.restore();
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';

    const statLabels = lang === 'en'
      ? ['BEST / WEEKLY', 'THIS RUN / RUNS', 'PEAK GENERAL', 'BUILD / SYNERGY']
      : lang === 'ja'
        ? ['最高 / 今週記録', '本輪 / 挑戦数', '最高討伐名将', '祝福 / 共鳴図鑑']
        : lang === 'ko'
          ? ['최고 / 주간최고', '이번 / 누적도전', '최고 토벌명장', '축복 / 공명도감']
          : ['歷史 / 本週最高', '本輪 / 累計挑戰', '最高討伐名將', '祝福 / 神裝共鳴'];

    const weeklyBestShown = rec.weeklyKey === weekKey ? (rec.weeklyBest || 0) : 0;
    const stats = [
      [statLabels[0], `W.${rec.bestStreak || showStreak} / 本週 W.${weeklyBestShown}`],
      [statLabels[1], `W.${run.clearedWaves || 0} / ${Math.max(1, rec.totalRuns || 0)} 輪`],
      [statLabels[2], peakBoss],
      [statLabels[3], `${blessingDefs.length} 祝福・共鳴 ${synUnlockedCount}/${synTotalCount}`]
    ];
    stats.forEach(([lbl, val], i) => {
      const sx = 228 + (i % 2) * 190;
      const sy = 114 + Math.floor(i / 2) * 54;
      c.fillStyle = 'rgba(14, 10, 20, 0.88)';
      c.fillRect(sx, sy, 180, 46);
      c.strokeStyle = i === 0 ? sealColor : 'rgba(255, 190, 140, 0.36)';
      c.lineWidth = i === 0 ? 1.5 : 1;
      c.strokeRect(sx, sy, 180, 46);
      c.fillStyle = '#c9a6a6';
      c.font = '11px "Noto Sans TC", monospace';
      c.fillText(lbl, sx + 9, sy + 16);
      c.fillStyle = i === 0 ? sealColor : (i === 2 ? '#ffd84d' : '#ffab85');
      c.font = 'bold 14px Consolas, "Noto Sans TC", monospace';
      c.fillText(fitCanvasText(c, val, 162), sx + 9, sy + 36);
    });

    // 底部祝福構築牆（優先展示觸發共鳴）
    c.fillStyle = 'rgba(10, 8, 16, 0.9)';
    c.fillRect(34, 236, W - 68, 70);
    c.strokeStyle = 'rgba(255, 107, 74, 0.55)';
    c.lineWidth = 1;
    c.strokeRect(34, 236, W - 68, 70);

    const synPrefix = activeSyns.length > 0
      ? `✨${activeSyns.map((s) => `${s.icon}${s.name}`).join(' ')}｜`
      : '';
    const row1 = blessingDefs.length > 0
      ? `${synPrefix}${blessingDefs.slice(0, 5).map((b) => `${b.icon}${b.name}`).join('  ')}`
      : '🔥 尚無祝福紀錄 — 立即進入無盡名將車輪戰構築你的神裝流派！';
    const row2 = blessingDefs.length > 5
      ? blessingDefs.slice(5, 10).map((b) => `${b.icon}${b.name}`).join('  ')
      : `★ ${MuseCopy.getShareCopy()}`;
    c.fillStyle = '#ffe588';
    c.font = 'bold 15px "Noto Sans TC", "Segoe UI Emoji", monospace';
    c.fillText(fitCanvasText(c, row1, W - 96), 48, 264);
    c.fillStyle = '#ffc7b0';
    c.font = '13px "Noto Sans TC", "Segoe UI Emoji", sans-serif';
    c.fillText(fitCanvasText(c, row2, W - 96), 48, 292);

    c.fillStyle = '#ffd84d';
    c.font = 'bold 12px Consolas, monospace';
    c.fillText(`BOSS RUSH BEST: W.${showStreak}｜SYNERGY ${synUnlockedCount}/${synTotalCount}`, 34, 332);
    c.fillStyle = 'rgba(77, 227, 255, 0.85)';
    c.font = '12px Consolas, monospace';
    c.fillText('kaienchao.github.io/feixin-tactics/', 290, 332);
  }

  function drawDailyCertificate(c, W, H) {
    const uiT = getUiText();
    const lang = MuseCopy.getLang();
    const dateKey = activeDailyKey || (typeof DailyTrialEngine !== 'undefined' ? DailyTrialEngine.getTodayKey() : '20261227');
    const trial = DailyTrialEngine.buildTrial(dateKey);
    const dc = v2Progress.dailyChallenge || { bestByDate: {}, streak: 0, totalClears: 0 };
    const lastRun = DailyTrialEngine.getLastRun();
    const rec = (lastRun && lastRun.dateKey === dateKey)
      ? lastRun
      : (dc.bestByDate && dc.bestByDate[dateKey]) || null;
    const eqTitle = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;

    // 每日試煉專屬：赤金錦標賽背景＋掃描線＋雙金框
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#160b14');
    bg.addColorStop(0.5, '#1e1530');
    bg.addColorStop(1, '#091426');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    c.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);

    c.strokeStyle = '#ffd84d';
    c.lineWidth = 4;
    c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = trial.bossSig.frameColor || '#ff6b4a';
    c.lineWidth = 1.5;
    c.strokeRect(18, 18, W - 36, H - 36);

    // 左側：今日守關名將體素胸像
    const bossPreset = getBossVoxelPreset(trial.bossSig);
    const tempSprite = new ShinVoxelSprite(null, {
      characterId: bossPreset.id,
      preset: bossPreset,
      size: 168,
      autoSize: false,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.0,
      maxBackingPx: 260
    });
    c.fillStyle = '#070a12';
    c.fillRect(34, 46, 174, 174);
    c.strokeStyle = trial.bossSig.frameColor || '#ffd84d';
    c.lineWidth = 2.5;
    c.strokeRect(34, 46, 174, 174);
    c.drawImage(tempSprite.canvas, 37, 49, 168, 168);
    tempSprite.destroy();
    drawTitleSealStamp(c, 40, 52, eqTitle);

    const locBossVis = (typeof getLocBossVisual === 'function') ? getLocBossVisual(trial.bossSig, lang) : trial.bossSig;
    const locBossName = (typeof replaceV34Entities === 'function') ? replaceV34Entities(trial.bossDef.name, lang) : trial.bossDef.name;
    const locTitle = (typeof getLocDailyBossTitle === 'function') ? getLocDailyBossTitle(trial.bossDef, lang) : trial.title;
    const locMod = (typeof getLocDailyModifier === 'function') ? getLocDailyModifier(trial.modifier, lang) : trial.modifier;
    const hasShura = Boolean(rec && (rec.shuraCleared || rec.tier === 'shura'));

    // 名將底標籤
    c.fillStyle = 'rgba(12, 16, 28, 0.9)';
    c.fillRect(36, 194, 170, 24);
    c.fillStyle = '#ffe588';
    c.font = 'bold 13px "Noto Sans TC", sans-serif';
    c.textAlign = 'center';
    c.fillText(fitCanvasText(c, `${locBossName}・${locBossVis.cornerTag}`, 162), 121, 211);
    c.textAlign = 'left';

    // 標題與日期編號
    c.fillStyle = '#ffd84d';
    c.font = 'bold 24px "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, `${uiT.dailyCertTitle}`, 300), 228, 68);

    c.fillStyle = '#4de3ff';
    c.font = 'bold 14px Consolas, "Noto Sans TC", monospace';
    c.fillText(fitCanvasText(c, `#${dateKey}${hasShura ? ' 🔥' : ''}｜${locTitle}`, 300), 228, 94);

    // 右上角 S / A / B 巨大評級金印
    const grade = rec ? rec.grade : 'VS';
    const sealColor = grade === 'S' ? '#ffd84d' : grade === 'A' ? '#4de3ff' : grade === 'B' ? '#54f078' : '#ff8c42';
    c.save();
    c.translate(W - 64, 68);
    c.fillStyle = 'rgba(10, 14, 26, 0.9)';
    c.beginPath();
    c.arc(0, 0, 32, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = sealColor;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 26, 0, Math.PI * 2);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = sealColor;
    c.font = grade === 'VS' ? 'bold 20px Consolas, monospace' : 'bold 34px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(grade, 0, 2);
    c.restore();
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';

    // 4 格試煉數據卡
    const statLabels = lang === 'en'
      ? ['RANK / STREAK', 'CLEAR TURNS', 'SURVIVORS', 'DAILY MODIFIER']
      : lang === 'ja'
        ? ['評価 / 連続記録', 'クリアターン', '生存将兵', '本日の双刃ルール']
        : lang === 'ko'
          ? ['등급 / 연승', '클리어 턴', '생존 장수', '오늘의 규칙']
          : ['試煉評級 / 連勝', '通關回合數', '存活將士', '今日雙刃詞條'];

    const statVals = lang === 'en'
      ? [
          rec ? `${hasShura ? '🔥 ' : ''}Rank ${rec.grade} · ${dc.streak || 1}d` : `Open · ${dc.totalClears || 0} Wins`,
          rec ? `R.${rec.rounds} (Lv.5 Fair)` : 'Goal ≤ R.5 for S-Rank',
          rec ? `${rec.survivors} / ${rec.totalAllies || 5} Alive` : 'Lv.5 Fixed 5-Unit Squad',
          `${locMod.icon} ${locMod.name}`
        ]
      : lang === 'ja'
        ? [
            rec ? `${hasShura ? '🔥 ' : ''}${rec.grade}級・連続 ${dc.streak || 1}日` : `未挑戦・累計 ${dc.totalClears || 0}勝`,
            rec ? `R.${rec.rounds}（公平 Lv.5）` : '目標 ≤ R.5 で S級',
            rec ? `${rec.survivors} / ${rec.totalAllies || 5} 生存` : '統一 Lv.5 五将編制',
            `${locMod.icon} ${locMod.name}`
          ]
        : lang === 'ko'
          ? [
              rec ? `${hasShura ? '🔥 ' : ''}${rec.grade}등급 · ${dc.streak || 1}일 연속` : `도전 대기 · 누적 ${dc.totalClears || 0}승`,
              rec ? `R.${rec.rounds} (공정 Lv.5)` : '목표 ≤ R.5 S등급',
              rec ? `${rec.survivors} / ${rec.totalAllies || 5} 생존` : '공정 Lv.5 5장 편성',
              `${locMod.icon} ${locMod.name}`
            ]
          : [
              rec ? `${hasShura ? '🔥 ' : ''}${rec.grade} 級・連勝 ${dc.streak || 1} 天` : `待挑戰・累計 ${dc.totalClears || 0} 勝`,
              rec ? `R.${rec.rounds}（公平 Lv.5）` : '目標 ≤ R.5 拚 S 級',
              rec ? `${rec.survivors} / ${rec.totalAllies || 5} 生存` : '統一 5 人標準編制',
              `${locMod.icon} ${locMod.name}`
            ];

    const stats = statLabels.map((lbl, i) => [lbl, statVals[i]]);
    stats.forEach(([lbl, val], i) => {
      const sx = 228 + (i % 2) * 190;
      const sy = 114 + Math.floor(i / 2) * 54;
      c.fillStyle = 'rgba(8, 14, 28, 0.88)';
      c.fillRect(sx, sy, 180, 46);
      c.strokeStyle = i === 0 ? sealColor : 'rgba(240, 244, 255, 0.34)';
      c.lineWidth = i === 0 ? 1.5 : 1;
      c.strokeRect(sx, sy, 180, 46);
      c.fillStyle = '#9aa7c2';
      c.font = '11px "Noto Sans TC", monospace';
      c.fillText(lbl, sx + 9, sy + 16);
      c.fillStyle = i === 0 ? sealColor : (i === 3 ? '#ffb870' : '#4de3ff');
      c.font = 'bold 14px Consolas, "Noto Sans TC", monospace';
      c.fillText(fitCanvasText(c, val, 162), sx + 9, sy + 36);
    });

    // 底部不劇透 Wordle Emoji 方格區＋約戰網址
    c.fillStyle = 'rgba(7, 11, 20, 0.9)';
    c.fillRect(34, 236, W - 68, 70);
    c.strokeStyle = 'rgba(255, 216, 77, 0.5)';
    c.lineWidth = 1;
    c.strokeRect(34, 236, W - 68, 70);

    const gridLines = rec && rec.gridEmoji
      ? rec.gridEmoji.split('\n')
      : [`⚔ ${MuseCopy.getHeaderBadge()}｜${locMod.icon} ${locMod.name}`, `Lv.5 Fair Seed #${dateKey} — Can you beat R.5?`];
    c.fillStyle = '#f4f7ff';
    c.font = 'bold 18px "Noto Sans TC", "Segoe UI Emoji", monospace';
    c.fillText(fitCanvasText(c, gridLines[0] || '', W - 96), 50, 265);
    c.fillStyle = '#c8f0ff';
    c.font = 'bold 16px "Noto Sans TC", "Segoe UI Emoji", monospace';
    c.fillText(fitCanvasText(c, gridLines[1] || '', W - 96), 50, 293);

    c.fillStyle = '#ffe588';
    c.font = 'bold 12px Consolas, monospace';
    c.fillText(`?daily=${dateKey}`, 34, 332);
    c.fillStyle = 'rgba(77, 227, 255, 0.85)';
    c.font = '12px Consolas, monospace';
    c.fillText(`kaienchao.github.io/feixin-tactics/?daily=${dateKey}`, 195, 332);
  }

  function getCampaignDiffTally() {
    let kid = 0;
    let normal = 0;
    let hard = 0;
    const total = CAMPAIGN_CHAPTERS.length;
    CAMPAIGN_CHAPTERS.forEach((ch) => {
      const prog = CampaignEngine.getProgress(ch.id);
      const c = normalizeClearsByDiff(prog && prog.clearsByDiff, Boolean(prog && prog.cleared));
      if (c.kid) kid += 1;
      if (c.normal) normal += 1;
      if (c.hard) hard += 1;
    });
    return { kid, normal, hard, total, hasGrand: hard > 0, allGrand: hard >= total };
  }

  function getTopHeroBond() {
    if (typeof AllyBondRelations === 'undefined' || !AllyBondRelations.getAllPairs) return null;
    const list = AllyBondRelations.getAllPairs().slice().sort((a, b) => (b.pts - a.pts) || (b.lv - a.lv));
    return list[0] || null;
  }

  function drawCard() {
    const canvas = DOM.shareCardCanvas;
    if (!canvas) return;
    const c = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    if (activeMode === 'highlight') {
      drawHighlightCard(c, W, H);
      return;
    }
    if (activeMode === 'boss_rush') {
      drawBossRushCertificate(c, W, H);
      return;
    }
    if (activeMode === 'daily' && typeof DailyTrialEngine !== 'undefined') {
      drawDailyCertificate(c, W, H);
      return;
    }

    const curLang = MuseCopy.getLang();
    const rank = getCurrentRank();
    const maxLv = getMaxLevel();
    const locRank = getLocRankTitle(rank.lv, rank.title, curLang);
    const diff = getDifficultyCfg();
    const relics = getRelicBonuses();
    const stdStats = v2Progress.standardStats || { wins: v2Progress.totalWins, duelWins: v2Progress.duelWinsTotal };
    const bonusStats = v2Progress.bonusStats || { wins: 0, duelWins: 0 };
    const eqTitle = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
    const tally = getCampaignDiffTally();
    const topBond = getTopHeroBond();
    const seals = normalizeHardSeals(v2Progress.hardSeals);
    const endgameAura = getEndgameHiShinAura(rank.lv);
    const hasHardSeals = seals.manual.length > 0 || seals.flawless.length > 0;
    const isPrestige = tally.hasGrand || hasHardSeals;

    // 背景漸層與復古雙框（千人將制霸自動升級為流金赤焰榮耀框！）
    const bg = c.createLinearGradient(0, 0, W, H);
    if (isPrestige) {
      bg.addColorStop(0, '#1a0a10');
      bg.addColorStop(0.5, '#2b1218');
      bg.addColorStop(1, '#36220c');
    } else {
      bg.addColorStop(0, '#091022');
      bg.addColorStop(0.55, '#13203d');
      bg.addColorStop(1, '#26111c');
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // 掃描線質感
    c.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);

    c.strokeStyle = isPrestige ? '#ffdf6b' : '#ffd84d';
    c.lineWidth = isPrestige ? 5 : 4;
    c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = isPrestige ? 'rgba(255, 86, 86, 0.85)' : 'rgba(77, 227, 255, 0.55)';
    c.lineWidth = isPrestige ? 2 : 1.5;
    c.strokeRect(18, 18, W - 36, H - 36);
    if (isPrestige) {
      // 千人將榮耀四角金紋
      c.fillStyle = '#ffd84d';
      [[10, 10], [W - 22, 10], [10, H - 22], [W - 22, H - 22]].forEach(([cx, cy]) => {
        c.fillRect(cx, cy, 12, 12);
      });
    }

    // 左側繪製主角（王騎開啟時繪王騎，否則繪信）體素胸像
    const heroPreset = isOukiActiveInParty() ? allyRosterPresets.ouki : allyRosterPresets.shin;
    const tempSprite = new ShinVoxelSprite(null, {
      characterId: heroPreset.id,
      preset: heroPreset,
      size: 168,
      autoSize: false,
      variant: 'bust',
      supersample: 1.5,
      maxScale: 2.0,
      maxBackingPx: 260
    });
    c.fillStyle = '#070b14';
    c.fillRect(36, 46, 174, 174);
    c.strokeStyle = isPrestige ? '#ff8b4d' : '#ffd84d';
    c.lineWidth = 2.5;
    c.strokeRect(36, 46, 174, 174);
    c.drawImage(tempSprite.canvas, 39, 49, 168, 168);
    tempSprite.destroy();
    drawTitleSealStamp(c, 42, 52, eqTitle);

    if (isPrestige) {
      c.fillStyle = 'rgba(130, 26, 18, 0.92)';
      c.fillRect(36, 198, 174, 22);
      c.strokeStyle = '#ffd84d';
      c.lineWidth = 1.2;
      c.strokeRect(36, 198, 174, 22);
      c.fillStyle = '#ffe885';
      c.font = 'bold 11px "Noto Sans TC", monospace';
      c.textAlign = 'center';
      const prestigeTag = tally.allGrand
        ? (curLang === 'en' ? '👑 8/8 GRAND MASTER' : curLang === 'ja' ? '👑 全八章・千人将制覇' : curLang === 'ko' ? '👑 8/8 천인장 제패' : '👑 全八章・千人將制霸')
        : (curLang === 'en' ? `👑 GRAND CLEAR ${tally.hard}/${tally.total}` : curLang === 'ja' ? `👑 千人将制覇 ${tally.hard}/${tally.total}` : curLang === 'ko' ? `👑 천인장 제패 ${tally.hard}/${tally.total}` : `👑 千人將制霸 ${tally.hard}/${tally.total}`);
      c.fillText(prestigeTag, 123, 213);
      c.textAlign = 'left';
    }

    // 標題與軍階（明確呈現 Lv.X/20 上限＋Lv.15/20 終盤光環角標）
    const cardTitleText = curLang === 'en' ? 'FEIXIN TACTICS' : curLang === 'ja' ? '吞食戦国：飛信伝' : curLang === 'ko' ? '삼국전기: 비신전' : '吞食戰國：飛信傳';
    c.fillStyle = '#ffd84d';
    c.font = 'bold 28px "Noto Sans TC", monospace';
    c.fillText(cardTitleText, 232, 74);

    c.fillStyle = isPrestige ? '#ffdf88' : '#4de3ff';
    c.font = 'bold 12.5px "Noto Sans TC", monospace';
    const subPrefix = eqTitle
      ? (curLang === 'en' ? `[${eqTitle.name}] ` : `【${eqTitle.name}】`)
      : (curLang === 'en' ? 'War Record · ' : curLang === 'ja' ? '飛信隊戦功証書・' : curLang === 'ko' ? '비신대 전공 증서 · ' : '飛信隊戰功證書・');
    const auraShort = endgameAura
      ? (endgameAura.tier >= 2
          ? (curLang === 'en' ? ' · 👑MAX' : curLang === 'ja' ? '・👑無双' : curLang === 'ko' ? ' · 👑무쌍' : '・👑無雙')
          : (curLang === 'en' ? ' · ⚡AURA' : curLang === 'ja' ? '・⚡軍神' : curLang === 'ko' ? ' · ⚡군신' : '・⚡軍神'))
      : '';
    const diffLabelCard = curLang === 'en'
      ? (v2Prefs.difficulty === 'hard' ? 'Grand' : v2Prefs.difficulty === 'kid' ? 'Novice' : 'Std')
      : diff.label;
    c.fillText(fitCanvasText(c, `${subPrefix}Lv.${rank.lv}/${maxLv} ${locRank} (${diffLabelCard})${auraShort}`, W - 252), 232, 104);

    // v35 戰績數據格子（三軌制霸＋千人將金印＋最深羈絆搭檔＋暗寶／勝場＋貼紙／軍功）
    const lblTrack = hasHardSeals
      ? (curLang === 'en' ? '3-Track · Gold Seals' : curLang === 'ja' ? '三軌制覇・金印' : curLang === 'ko' ? '3트랙 · 금인' : '三軌制霸・千人將金印')
      : (curLang === 'en' ? '3-Track Clears' : curLang === 'ja' ? '三軌制覇進捗' : curLang === 'ko' ? '3트랙 제패' : '三軌制霸進度');
    const lblBond = curLang === 'en' ? 'Top Hero Bond' : curLang === 'ja' ? '最深の武将絆' : curLang === 'ko' ? '최고 무장 유대' : '飛信最深羈絆';
    const lblRelic = curLang === 'en' ? 'Relics & Wins' : curLang === 'ja' ? '秘宝 / 勝利数' : curLang === 'ko' ? '비보 / 승수' : '暗寶 / 標準勝';
    const lblXp = curLang === 'en' ? 'Badges / EXP' : curLang === 'ja' ? '勲章 / 軍功' : curLang === 'ko' ? '훈장 / 군공' : '貼紙 / 軍功';
    const bondVal = topBond
      ? `${topBond.icon}${topBond.name.split('（')[0].split('(')[0].trim()} ${topBond.isMax ? 'MAX' : `Lv.${topBond.lv}`}`
      : (curLang === 'en' ? '⚔ Hi Shin Twin Lv.0' : '⚔ 飛信雙璧 Lv.0');
    const eggMark = (bonusStats.wins > 0 || v2Progress.usedEasterEgg) ? ` (+${bonusStats.wins}★)` : '';
    const sealBadge = hasHardSeals
      ? (curLang === 'en' ? ` 🏅M${seals.manual.length}F${seals.flawless.length}` : curLang === 'ja' ? ` 🏅手${seals.manual.length}無${seals.flawless.length}` : curLang === 'ko' ? ` 🏅수${seals.manual.length}무${seals.flawless.length}` : ` 🏅手${seals.manual.length}無${seals.flawless.length}`)
      : '';
    const winUnit = curLang === 'en' ? 'W' : curLang === 'ko' ? '승' : '勝';
    const stats = [
      [lblTrack, hasHardSeals ? `🌱${tally.kid}★${tally.normal}👑${tally.hard}/${tally.total}${sealBadge}` : `🌱${tally.kid} ★${tally.normal} 👑${tally.hard}/${tally.total}`],
      [lblBond, bondVal],
      [lblRelic, `${relics.foundCount}/${relics.totalCount}・${stdStats.wins}${winUnit}${eggMark}`],
      [lblXp, `${v2Progress.stickers.length}/${V2_CONFIG.stickers.length}・${v2Progress.xp}XP`]
    ];
    stats.forEach(([lbl, val], i) => {
      const sx = 232 + (i % 2) * 185;
      const sy = 124 + Math.floor(i / 2) * 56;
      c.fillStyle = 'rgba(8, 14, 28, 0.86)';
      c.fillRect(sx, sy, 172, 46);
      c.strokeStyle = (i === 0 && isPrestige) || (i === 1 && topBond && topBond.isMax)
        ? 'rgba(255, 216, 77, 0.85)'
        : 'rgba(240, 244, 255, 0.35)';
      c.lineWidth = 1.2;
      c.strokeRect(sx, sy, 172, 46);
      c.fillStyle = '#9aa7c2';
      c.font = '11px "Noto Sans TC", monospace';
      c.fillText(lbl, sx + 10, sy + 16);
      c.fillStyle = i === 0 ? (isPrestige ? '#ffe066' : '#4de3ff') : i === 1 ? '#8affc1' : '#ffd84d';
      c.font = (i === 0 && hasHardSeals) ? 'bold 12.5px Consolas, "Noto Sans TC", monospace' : 'bold 14px Consolas, "Noto Sans TC", monospace';
      c.fillText(fitCanvasText(c, val, 154), sx + 9, sy + 36);
    });

    // 右上角 Muse-2 多語短標語膠囊（超長自動截斷）
    const badgeText = MuseCopy.getHeaderBadge();
    c.font = 'bold 12px "Noto Sans TC", sans-serif';
    const badgeDisplay = fitCanvasText(c, badgeText, 128);
    const badgeW = Math.min(144, Math.max(76, Math.ceil(c.measureText(badgeDisplay).width) + 18));
    const badgeX = W - 26 - badgeW;
    c.fillStyle = isPrestige ? 'rgba(255, 110, 64, 0.25)' : 'rgba(255, 216, 77, 0.16)';
    c.fillRect(badgeX, 34, badgeW, 24);
    c.strokeStyle = '#ffd84d';
    c.lineWidth = 1.5;
    c.strokeRect(badgeX, 34, badgeW, 24);
    c.fillStyle = '#ffe885';
    c.textAlign = 'center';
    c.fillText(badgeDisplay, badgeX + badgeW / 2, 50);
    c.textAlign = 'left';

    // 底部貼紙列＋五大名戰役事件進度＋本戰 MVP／Muse-2 情境戰報文案（雙重字數＋像素寬度截斷防溢出）
    c.fillStyle = '#f4f7ff';
    c.font = 'bold 14.5px "Noto Sans TC", monospace';
    const icons = V2_CONFIG.stickers.map((s) => (v2Progress.stickers.includes(s.id) ? s.icon : '▫')).join('  ');
    const evTally = getClearedTacticalEventCount();
    const sgClearedCnt = Array.isArray(v2Progress.sixGeneralsCleared) ? v2Progress.sixGeneralsCleared.length : 0;
    const sgTotalCnt = (GAME_CONFIG.sixGeneralsTrials || []).length || 3;
    const evTagStr = curLang === 'en'
      ? ` ｜ 🔥Events ${evTally.cleared}/${evTally.total}`
      : curLang === 'ja'
        ? ` ｜ 🔥五大戦役 ${evTally.cleared}/${evTally.total}`
        : curLang === 'ko'
          ? ` ｜ 🔥5대이벤트 ${evTally.cleared}/${evTally.total}`
          : ` ｜ 🔥五大事件 ${evTally.cleared}/${evTally.total}`;
    const sgTagStr = sgClearedCnt > 0
      ? (curLang === 'en'
          ? ` ｜ 👑6-Gen ${sgClearedCnt}/${sgTotalCnt}`
          : curLang === 'ja'
            ? ` ｜ 👑六将 ${sgClearedCnt}/${sgTotalCnt}`
            : curLang === 'ko'
              ? ` ｜ 👑육장 ${sgClearedCnt}/${sgTotalCnt}`
              : ` ｜ 👑六將 ${sgClearedCnt}/${sgTotalCnt}`)
      : '';
    const locMvpCert = (state.lastBattleMvp && state.lastBattleMvp.name)
      ? ((curLang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(state.lastBattleMvp.name, curLang) : state.lastBattleMvp.name)
      : '';
    const mvpBadgeStr = locMvpCert ? ` ｜ 🏆MVP:${locMvpCert}` : '';
    const badgePrefix = curLang === 'en' ? 'Badges: ' : curLang === 'ja' ? '勲章：' : curLang === 'ko' ? '훈장: ' : '勳章：';
    c.fillText(fitCanvasText(c, `${badgePrefix}${icons}${evTagStr}${sgTagStr}${mvpBadgeStr}`, W - 72), 36, 266);

    const ch8Cleared = CampaignEngine.getProgress('ch8').cleared;
    const safeOutcome = (v2Progress.lastBattleOutcome === 'unify_realm' && !ch8Cleared)
      ? (v2Progress.totalWins > 1 ? 'win_streak' : 'first_win')
      : v2Progress.lastBattleOutcome;
    const activeScenario = safeOutcome || (ch8Cleared ? 'unify_realm' : 'first_win');
    const museLine = safeOutcome || ch8Cleared
      ? MuseCopy.getBattleResult(activeScenario)
      : MuseCopy.getShareCopy();
    c.fillStyle = ch8Cleared ? '#54f078' : '#ffb870';
    c.font = 'bold 14px "Noto Sans TC", sans-serif';
    c.fillText(fitCanvasText(c, `★ ${museLine}`, W - 72), 36, 302);

    const myVsCode = (typeof SquadChallengeArena !== 'undefined' && SquadChallengeArena.encodeMySquadCode)
      ? SquadChallengeArena.encodeMySquadCode()
      : '';
    c.fillStyle = '#8b99b5';
    c.font = '12px Consolas, monospace';
    const pwPrefix = curLang === 'en' ? 'FC Code: ' : curLang === 'ja' ? 'FCパス：' : curLang === 'ko' ? 'FC 코드: ' : 'FC 密碼：';
    c.fillText(fitCanvasText(c, `${pwPrefix}${encodeRetroShortTag()}`, 246), 36, 330);
    c.fillStyle = 'rgba(77, 227, 255, 0.88)';
    c.font = 'bold 11px Consolas, monospace';
    c.fillText(fitCanvasText(c, myVsCode ? `kaienchao.github.io/feixin-tactics/?vs=${myVsCode}` : 'kaienchao.github.io/feixin-tactics', 300), 290, 330);
  }

  function getDefaultStatusText() {
    const v23T = getV23Text(MuseCopy.getLang());
    if (activeMode === 'highlight') return v23T.shareStatusHighlight || '⚡ 本戰高光戰報卡已生成！';
    if (activeMode === 'boss_rush') return v23T.shareStatusRush || '🔥 無盡名將連戰專屬證書已生成！';
    if (activeMode === 'daily') return v23T.shareStatusDaily || '每日試煉專屬證書已生成！';
    return v23T.shareStatusCert || '可切換四語／主副文案，一鍵下載戰報圖或複製貼給好友！';
  }

  function syncCopyUi() {
    const lang = MuseCopy.getLang();
    const v23T = getV23Text(lang);
    if (DOM.shareCardTitle && v23T.shareTitle) DOM.shareCardTitle.textContent = v23T.shareTitle;
    if (DOM.btnShareClose && v23T.btnClose) DOM.btnShareClose.textContent = v23T.btnClose;
    if (DOM.btnShareDownload && v23T.shareDownload) DOM.btnShareDownload.textContent = v23T.shareDownload;
    if (DOM.btnShareCopy && v23T.shareCopy) DOM.btnShareCopy.textContent = v23T.shareCopy;
    if (DOM.btnShareNative && v23T.shareNative) DOM.btnShareNative.textContent = v23T.shareNative;
    if (DOM.shareModePills) {
      const isHighlight = activeMode === 'highlight';
      DOM.shareModePills.querySelectorAll('.share-mode-btn').forEach((btn) => {
        const m = btn.dataset.shareMode;
        if (m === 'cert' && v23T.shareModeCert) btn.textContent = v23T.shareModeCert;
        if (m === 'highlight' && v23T.shareModeHighlight) btn.textContent = v23T.shareModeHighlight;
        const active = (m === 'highlight' && isHighlight) || (m === 'cert' && !isHighlight);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
    if (DOM.shareLangPills) {
      DOM.shareLangPills.querySelectorAll('.share-lang-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.lang === lang);
      });
    }
    if (DOM.btnShareVariant) {
      DOM.btnShareVariant.textContent = v2Prefs.shareVariant === 'alt'
        ? (v23T.shareVariantAlt || '↻ 副文案')
        : (v23T.shareVariantMain || '↻ 主文案');
    }
    if (DOM.shareCardTagline) {
      if (activeMode === 'highlight') {
        const s = state.lastBattleSummary || buildFallbackBattleSummary();
        const mvpNameDisp = (lang !== 'zh' && typeof replaceV34Entities === 'function')
          ? replaceV34Entities(s.mvp ? s.mvp.name : '信', lang)
          : (s.mvp ? s.mvp.name : '信');
        DOM.shareCardTagline.textContent = `${v23T.highlightTitle}｜${v23T.mvpLabel}${mvpNameDisp} (R.${s.rounds})`;
      } else if (activeMode === 'boss_rush') {
        const bestW = (v2Progress.bossRush && v2Progress.bossRush.bestStreak) || 0;
        DOM.shareCardTagline.textContent = `${getDeepText().rushCertTitle}｜BEST W.${bestW}`;
      } else if (activeMode === 'daily' && typeof DailyTrialEngine !== 'undefined') {
        DOM.shareCardTagline.textContent = `${getUiText().dailyCertTitle} #${activeDailyKey || DailyTrialEngine.getTodayKey()}`;
      } else {
        DOM.shareCardTagline.textContent = MuseCopy.getShareCopy();
      }
    }
  }

  function setStatus(msg, isWarm = true) {
    if (!DOM.shareCardStatus) return;
    DOM.shareCardStatus.style.color = isWarm ? 'var(--accent-green)' : 'var(--accent-gold)';
    DOM.shareCardStatus.textContent = msg;
  }

  function buildShareText() {
    const myVsCode = (typeof SquadChallengeArena !== 'undefined' && SquadChallengeArena.encodeMySquadCode)
      ? SquadChallengeArena.encodeMySquadCode()
      : '';
    const vsUrl = myVsCode
      ? `https://kaienchao.github.io/feixin-tactics/?vs=${myVsCode}`
      : 'https://kaienchao.github.io/feixin-tactics/';
    if (activeMode === 'highlight') {
      const lang = MuseCopy.getLang();
      const v23T = getV23Text(lang);
      const s = state.lastBattleSummary || buildFallbackBattleSummary();
      const eqT = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
      const locTitle = eqT
        ? ((lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(eqT.name, lang) : eqT.name)
        : '';
      const sealStr = eqT ? (lang === 'en' ? `[${eqT.icon}${locTitle}] ` : `【${eqT.icon}${locTitle}】`) : '';
      const locBattle = (lang !== 'zh' && typeof localizeGameLine === 'function') ? localizeGameLine(s.battleTitle || '', lang) : (s.battleTitle || '');
      const locMvp = (lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(s.mvp ? s.mvp.name : '信', lang) : (s.mvp ? s.mvp.name : '信');
      const fmtHl = (h) => {
        const raw = typeof h === 'string' ? h : `${h?.icon || ''}${h?.text || ''}`;
        return (lang !== 'zh' && typeof localizeGameLine === 'function') ? localizeGameLine(raw, lang) : raw;
      };
      const hlLine = (s.highlights && s.highlights.length > 0)
        ? `\n${s.highlights.slice(0, 2).map(fmtHl).join(lang === 'en' ? ' | ' : '｜')}`
        : '';
      const sparkCnt = Number(s.sparkIgnitedCount) || 0;
      const traitCnt = Number(s.traitTriggersCount) || 0;
      const sparkTraitStr = lang === 'en'
        ? `🔥Spark ${sparkCnt} | ⚡Traits ${traitCnt}`
        : lang === 'ja'
          ? `🔥点火 ${sparkCnt}｜⚡固有 ${traitCnt}`
          : lang === 'ko'
            ? `🔥점화 ${sparkCnt}｜⚡고유 ${traitCnt}`
            : `🔥點火 ${sparkCnt}｜⚡絕活 ${traitCnt}`;
      const vsCta = lang === 'en' ? '⚔ Challenge my squad: ' : lang === 'ja' ? '⚔ 俺の飛信隊に挑め：' : lang === 'ko' ? '⚔ 내 비신대에 도전: ' : '⚔ 挑戰我的飛信隊：';
      return `⚡${sealStr}${v23T.highlightTitle}${lang === 'en' ? ' | ' : '｜'}${locBattle} (R.${s.rounds})\n` +
        `🏆 ${v23T.mvpLabel}${locMvp}｜DMG ${s.totalDmgDealt}｜${sparkTraitStr}｜💥${s.combosTotal}×｜${s.survivors}/${s.totalAllies}${hlLine}\n` +
        `${MuseCopy.getShareCopy()}\n${vsCta}${vsUrl}`;
    }
    if (activeMode === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
      return BossRushEngine.buildShareText();
    }
    if (activeMode === 'daily' && typeof DailyTrialEngine !== 'undefined') {
      const dailyLast = DailyTrialEngine.getLastRun();
      const key = activeDailyKey || state.dailyTrialDateKey || DailyTrialEngine.getTodayKey();
      return DailyTrialEngine.buildWordleShareText(
        dailyLast && dailyLast.dateKey === key ? dailyLast : key
      );
    }
    if (state.battleContext === 'daily' && typeof DailyTrialEngine !== 'undefined') {
      const dailyLast = DailyTrialEngine.getLastRun();
      if (dailyLast && dailyLast.dateKey === state.dailyTrialDateKey) {
        return DailyTrialEngine.buildWordleShareText(dailyLast);
      }
    }
    const lang = MuseCopy.getLang();
    const rank = getCurrentRank();
    const maxLv = getMaxLevel();
    const locRank = getLocRankTitle(rank.lv, rank.title, lang);
    const badge = MuseCopy.getHeaderBadge();
    const mainCopy = MuseCopy.getShareCopy();
    const relics = getRelicBonuses();
    const tally = getCampaignDiffTally();
    const evTally = getClearedTacticalEventCount();
    const topBond = getTopHeroBond();
    const seals = normalizeHardSeals(v2Progress.hardSeals);
    const endgameAura = getEndgameHiShinAura(rank.lv);
    const stdStats = v2Progress.standardStats || { wins: v2Progress.totalWins };
    const bonusStats = v2Progress.bonusStats || { wins: 0 };
    const hasHardSeals = seals.manual.length > 0 || seals.flawless.length > 0;
    const sealPart = hasHardSeals
      ? (lang === 'en'
          ? ` | 🏅No-AUTO ${seals.manual.length} · Flawless ${seals.flawless.length}`
          : lang === 'ja'
            ? `｜🏅手動${seals.manual.length}・無傷${seals.flawless.length}`
            : lang === 'ko'
              ? ` | 🏅수동${seals.manual.length}·무손실${seals.flawless.length}`
              : `｜🏅手操${seals.manual.length}・無傷${seals.flawless.length}`)
      : '';
    const auraPart = endgameAura
      ? (endgameAura.tier >= 2
          ? (lang === 'en' ? ' | 👑Lv.20 Peerless' : lang === 'ja' ? '｜👑Lv.20天下無双' : lang === 'ko' ? ' | 👑Lv.20천하무쌍' : '｜👑Lv.20天下無雙')
          : (lang === 'en' ? ' | ⚡Lv.15 War God' : lang === 'ja' ? '｜⚡Lv.15飛信軍神' : lang === 'ko' ? ' | ⚡Lv.15군신' : '｜⚡Lv.15飛信軍神'))
      : '';
    const eggPart = (bonusStats.wins > 0 || v2Progress.usedEasterEgg)
      ? (lang === 'en' ? ` | Bonus ${bonusStats.wins}` : lang === 'ko' ? ` | 보너스 ${bonusStats.wins}` : `｜彩蛋勝 ${bonusStats.wins}`)
      : '';
    const rawBondName = topBond && topBond.pts > 0 ? topBond.name.split('（')[0].split('(')[0].trim() : '';
    const locBondName = rawBondName
      ? ((lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(rawBondName, lang) : rawBondName)
      : '';
    const bondPart = topBond && topBond.pts > 0 ? `｜💞${topBond.icon}${locBondName} ${topBond.isMax ? 'MAX' : `Lv.${topBond.lv}`}` : '';
    const sgClearedCnt = Array.isArray(v2Progress.sixGeneralsCleared) ? v2Progress.sixGeneralsCleared.length : 0;
    const sgTotalCnt = (GAME_CONFIG.sixGeneralsTrials || []).length || 3;
    const sgSharePart = sgClearedCnt > 0
      ? (lang === 'en'
          ? ` | 👑6-Gen ${sgClearedCnt}/${sgTotalCnt}`
          : lang === 'ja'
            ? `｜👑六将討伐 ${sgClearedCnt}/${sgTotalCnt}`
            : lang === 'ko'
              ? ` | 👑육장 토벌 ${sgClearedCnt}/${sgTotalCnt}`
              : `｜👑六將討伐 ${sgClearedCnt}/${sgTotalCnt}`)
      : '';
    const resultLine = v2Progress.lastBattleOutcome
      ? `\n${MuseCopy.getBattleResult(v2Progress.lastBattleOutcome)}`
      : '';
    if (lang === 'en') {
      return `⚔ [${badge}] ${mainCopy}${resultLine}\n` +
        `Lv.${rank.lv}/${maxLv} ${locRank}${auraPart} | 🌱${tally.kid} ★${tally.normal} 👑${tally.hard}/${tally.total}${sealPart} | 🔥Events ${evTally.cleared}/${evTally.total}${sgSharePart} | Wins ${stdStats.wins}${eggPart} | Relics ${relics.foundCount}/${relics.totalCount} | FC:${encodeRetroShortTag()}\n` +
        `⚔ Challenge my squad: ${vsUrl}`;
    }
    if (lang === 'ja') {
      return `⚔【${badge}】${mainCopy}${resultLine}\n` +
        `Lv.${rank.lv}/${maxLv} ${locRank}${auraPart}｜🌱${tally.kid} ★${tally.normal} 👑${tally.hard}/${tally.total}${sealPart}｜🔥五大戦役 ${evTally.cleared}/${evTally.total}${sgSharePart}｜勝利 ${stdStats.wins}${eggPart}${bondPart}｜暗宝 ${relics.foundCount}/${relics.totalCount}｜FC：${encodeRetroShortTag()}\n` +
        `⚔ 俺の飛信隊に挑め：${vsUrl}`;
    }
    if (lang === 'ko') {
      return `⚔ [${badge}] ${mainCopy}${resultLine}\n` +
        `Lv.${rank.lv}/${maxLv} ${locRank}${auraPart} | 🌱${tally.kid} ★${tally.normal} 👑${tally.hard}/${tally.total}${sealPart} | 🔥5대 이벤트 ${evTally.cleared}/${evTally.total}${sgSharePart} | 승 ${stdStats.wins}${eggPart}${bondPart} | 비보 ${relics.foundCount}/${relics.totalCount} | FC:${encodeRetroShortTag()}\n` +
        `⚔ 내 비신대에 도전: ${vsUrl}`;
    }
    return `⚔【${badge}】${mainCopy}${resultLine}\n` +
      `Lv.${rank.lv}/${maxLv} ${locRank}${auraPart}｜🌱${tally.kid} ★${tally.normal} 👑${tally.hard}/${tally.total}${sealPart}｜🔥五大事件 ${evTally.cleared}/${evTally.total}${sgSharePart}｜標準勝 ${stdStats.wins}${eggPart}${bondPart}｜暗寶 ${relics.foundCount}/${relics.totalCount}｜FC：${encodeRetroShortTag()}\n` +
      `⚔ 挑戰我的飛信隊：${vsUrl}`;
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function triggerPngDownload() {
    const link = document.createElement('a');
    const lang = MuseCopy.getLang();
    const bestW = (v2Progress.bossRush && v2Progress.bossRush.bestStreak) || 0;
    link.download = activeMode === 'highlight'
      ? `feixin-highlight-${lang}.png`
      : activeMode === 'boss_rush'
        ? `feixin-bossrush-w${bestW}-${lang}.png`
        : activeMode === 'daily'
          ? `feixin-daily-${activeDailyKey || 'trial'}-${lang}.png`
          : `feixin-report-lv${v2Progress.level}-${lang}.png`;
    link.href = DOM.shareCardCanvas.toDataURL('image/png');
    link.click();
  }

  function open(opts = {}) {
    resolveCardMode(opts);
    syncCopyUi();
    drawCard();
    setStatus(getDefaultStatusText(), false);
    if (DOM.shareCardDialog && !DOM.shareCardDialog.open) {
      DOM.shareCardDialog.returnValue = '';
      DOM.shareCardDialog.showModal();
    }
  }

  if (DOM.shareModePills) {
    DOM.shareModePills.addEventListener('click', (e) => {
      const btn = e.target.closest('.share-mode-btn');
      if (!btn || !btn.dataset.shareMode) return;
      RetroSFX.click();
      activeMode = btn.dataset.shareMode === 'highlight' ? 'highlight' : (baseCertMode || 'campaign');
      syncCopyUi();
      drawCard();
      setStatus(getDefaultStatusText(), false);
    });
  }

  if (DOM.shareLangPills) {
    DOM.shareLangPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.share-lang-btn');
      if (!btn || !btn.dataset.lang) return;
      RetroSFX.click();
      MuseCopy.setLang(btn.dataset.lang);
      syncCopyUi();
      drawCard();
      setStatus(getDefaultStatusText(), false);
    });
  }

  if (DOM.btnShareVariant) {
    DOM.btnShareVariant.addEventListener('click', () => {
      RetroSFX.click();
      v2Prefs.shareVariant = v2Prefs.shareVariant === 'alt' ? 'main' : 'alt';
      saveV2Prefs();
      syncCopyUi();
      drawCard();
    });
  }

  if (DOM.btnShareDownload) {
    DOM.btnShareDownload.addEventListener('click', () => {
      const v23T = getV23Text(MuseCopy.getLang());
      RetroSFX.click();
      triggerPngDownload();
      setStatus(v23T.shareDownloaded || '✅ 已下載 16-bit 戰報圖！');
    });
  }

  if (DOM.btnShareCopy) {
    DOM.btnShareCopy.addEventListener('click', async () => {
      const v23T = getV23Text(MuseCopy.getLang());
      RetroSFX.click();
      const ok = await copyTextSafe(buildShareText());
      setStatus(ok
        ? (v23T.shareCopied || '✅ 已複製多語戰報文與約戰連結！')
        : (v23T.shareCopiedFallback || 'ℹ 已準備戰報卡！'), ok);
    });
  }

  if (DOM.btnShareNative) {
    DOM.btnShareNative.addEventListener('click', async () => {
      const v23T = getV23Text(MuseCopy.getLang());
      RetroSFX.click();
      const shareText = buildShareText();
      try {
        const blob = await new Promise((res) => DOM.shareCardCanvas.toBlob(res, 'image/png'));
        const fname = activeMode === 'highlight'
          ? `feixin-highlight-${MuseCopy.getLang()}.png`
          : activeMode === 'boss_rush'
            ? 'feixin-bossrush.png'
            : activeMode === 'daily'
              ? `feixin-daily-${activeDailyKey || 'trial'}.png`
              : 'feixin-report.png';
        const file = blob ? new File([blob], fname, { type: 'image/png' }) : null;
        if (navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: v23T.shareTitle || '吞食戰國：飛信傳 戰報卡', text: shareText, files: [file] });
          setStatus(v23T.shareNativeOk || '✅ 已開啟系統分享！');
          return;
        }
        if (navigator.share) {
          await navigator.share({ title: v23T.shareTitle || '吞食戰國：飛信傳 戰報卡', text: shareText });
          setStatus(v23T.shareNativeOk || '✅ 已開啟系統分享！');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      // 桌面或未支援原生分享時：自動同時下載圖檔＋複製戰報文字，零門檻分享
      triggerPngDownload();
      const copied = await copyTextSafe(shareText);
      setStatus(copied
        ? (v23T.shareNativeCombo || '✅ 已下載戰報圖並複製戰報文！')
        : (v23T.shareDownloaded || '✅ 已下載 16-bit 戰報圖！'));
    });
  }

  return {
    open,
    drawCard,
    buildShareText,
    syncCopyUi,
    copyTextSafe,
    getMode: () => activeMode,
    getCertSummary: () => ({
      tally: getCampaignDiffTally(),
      topBond: getTopHeroBond(),
      maxLv: getMaxLevel(),
      hardSeals: normalizeHardSeals(v2Progress.hardSeals),
      endgameAura: getEndgameHiShinAura()
    })
  };
})();
window[GAME_CONFIG.namespace].ShareCard = ShareCard;

/* =======================================================================
   十之七、每日戰國試煉（Daily Seed Trial ＋ 不劇透 Emoji 約戰分享）
   ======================================================================= */
const DailyTrialEngine = (() => {
  const BOSS_POOL = [
    {
      id: 'daily_bakukoshin', bossKey: 'bakukoshin', name: '縛虎申',
      title: '蛇甘鐵戟・縛虎申試煉', terrain: '丘陵', hp: 1640, str: 99, morale: 86,
      guardLabel: '魏精銳步兵', archLabel: '魏連弩弓手', ltName: '魏軍突騎長', ltPreset: 'wei_inf_b', ltTag: '突騎'
    },
    {
      id: 'daily_zhaozhuang', bossKey: 'ch2_zhaozhuang', name: '趙莊',
      title: '馬陽伏陣・趙莊試煉', terrain: '山道', hp: 1680, str: 100, morale: 86,
      guardLabel: '趙重盾步兵', archLabel: '趙山林弓手', ltName: '先鋒馮忌', ltPreset: 'wei_inf_a', ltTag: '先鋒'
    },
    {
      id: 'daily_rinko', bossKey: 'ch3_rinko', name: '輪虎',
      title: '山陽雙刃・輪虎試煉', terrain: '密林', hp: 1740, str: 103, morale: 88,
      guardLabel: '廉頗親衛步', archLabel: '姜燕神弓手', ltName: '輪動精銳隊', ltPreset: 'rinko_dual', ltTag: '親衛'
    },
    {
      id: 'daily_kanmei', bossKey: 'ch4_kanmei', name: '汗明',
      title: '函谷巨錘・汗明試煉', terrain: '城垛', hp: 1820, str: 105, morale: 90,
      guardLabel: '楚軍重步兵', archLabel: '合縱連弩手', ltName: '臨武君先鋒', ltPreset: 'kanmei_mace', ltTag: '巨將'
    },
    {
      id: 'daily_gyoun', bossKey: 'ch5_gyoun', name: '堯雲',
      title: '鄴城剛槍・堯雲試煉', terrain: '原野', hp: 1760, str: 103, morale: 88,
      guardLabel: '雷雲重步隊', archLabel: '趙軍強弓隊', ltName: '馬呈重騎長', ltPreset: 'wei_inf_b', ltTag: '重騎'
    },
    {
      id: 'daily_bananji', bossKey: 'ch6_bananji', name: '馬南慈',
      title: '朱海鬼神・馬南慈試煉', terrain: '平原', hp: 1800, str: 104, morale: 90,
      guardLabel: '雁門鐵壁步', archLabel: '趙北境弓隊', ltName: '岳嬰突騎將', ltPreset: 'kanmei_mace', ltTag: '鬼神'
    },
    {
      id: 'daily_houken', bossKey: 'ch7_houken', name: '龐煖',
      title: '三大天武神・龐煖試煉', terrain: '荒谷', hp: 1860, str: 107, morale: 94,
      guardLabel: '趙本陣重衛', archLabel: '趙精銳箭隊', ltName: '紀慧離眼將', ltPreset: 'rinko_dual', ltTag: '離眼'
    },
    {
      id: 'daily_riboku', bossKey: 'ch8_riboku', name: '李牧',
      title: '天下棋局・李牧試煉', terrain: '關隘', hp: 1780, str: 102, morale: 92,
      guardLabel: '洛陽御林衛', archLabel: '八卦強弓隊', ltName: '司馬尚親衛', ltPreset: 'riboku_strat', ltTag: '青歌'
    }
  ];

  const FORM_KEYS = ['chongfang', 'yulin_e', 'bagua'];
  const GRADE_ORDER = { S: 3, A: 2, B: 1 };
  const GRADE_XP = { B: 60, A: 95, S: 140 };
  const SHURA_BONUS_XP = 50;
  let activeDateKey = null;
  let selectedTier = 'standard';
  let dialogSprite = null;
  let lastRun = null;
  let campaignBackup = null;
  let activeRival = null;

  function normalizeTier(raw) {
    return raw === 'shura' ? 'shura' : 'standard';
  }

  function getSelectedTier() {
    return selectedTier;
  }

  function setSelectedTier(tier) {
    selectedTier = normalizeTier(tier);
    return selectedTier;
  }

  function getGradeXpTable() {
    return { ...GRADE_XP, shuraBonus: SHURA_BONUS_XP };
  }

  function escapeRivalHtml(raw) {
    return String(raw || '').replace(/[&<>"']/g, (ch) => (
      ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
    ));
  }

  function sanitizeRivalName(raw) {
    const cleaned = String(raw || '').replace(/[\r\n\t<>~"'&]/g, '').trim();
    return cleaned ? cleaned.slice(0, 16) : '飛信戰友';
  }

  function parseRivalToken(raw, dateKeyHint = null) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const parts = raw.trim().split('~');
    if (parts.length < 3) return null;
    const name = sanitizeRivalName(parts[0]);
    const rounds = clamp(Math.floor(Number(parts[1]) || 0), 1, 30);
    const gradeRaw = String(parts[2] || '').trim().toUpperCase();
    const grade = GRADE_ORDER[gradeRaw] ? gradeRaw : 'B';
    const totalAllies = clamp(Math.floor(Number(parts[4]) || 5), 1, 6);
    const survivors = clamp(Math.floor(Number(parts[3]) || totalAllies), 1, totalAllies);
    if (!Number.isFinite(Number(parts[1])) || Number(parts[1]) < 1) return null;
    return {
      name,
      rounds,
      grade,
      survivors,
      totalAllies,
      dateKey: dateKeyHint ? normalizeDateKey(dateKeyHint) : null
    };
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }

  function normalizeDateKey(raw) {
    if (typeof raw === 'string') {
      const cleaned = raw.trim().replace(/-/g, '');
      if (/^\d{8}$/.test(cleaned)) return cleaned;
    }
    return getTodayKey();
  }

  function getUrlDailyKey() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('daily');
      if (!raw) return null;
      const trimmed = raw.trim().toLowerCase();
      if (trimmed === 'today') return getTodayKey();
      const cleaned = trimmed.replace(/-/g, '');
      if (/^\d{8}$/.test(cleaned)) return cleaned;
    } catch (_) {}
    return null;
  }

  function getUrlDailyTier() {
    try {
      const raw = (new URLSearchParams(window.location.search).get('tier') || '').trim().toLowerCase();
      if (raw === 'shura' || raw === 'standard') return raw;
    } catch (_) {}
    return null;
  }

  function getUrlRival() {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('rush') && !sp.get('daily')) return null;
      const raw = sp.get('rival');
      if (!raw) return null;
      const dateKeyHint = getUrlDailyKey() || getTodayKey();
      return parseRivalToken(raw, dateKeyHint);
    } catch (_) {}
    return null;
  }

  function setActiveRival(rivalObj, dateKeyHint = null) {
    if (!rivalObj) {
      activeRival = null;
      return null;
    }
    if (typeof rivalObj === 'string') {
      activeRival = parseRivalToken(rivalObj, dateKeyHint);
    } else if (typeof rivalObj === 'object' && rivalObj.rounds) {
      const totalAllies = clamp(Math.floor(Number(rivalObj.totalAllies) || 5), 1, 6);
      activeRival = {
        name: sanitizeRivalName(rivalObj.name),
        rounds: clamp(Math.floor(Number(rivalObj.rounds) || 4), 1, 30),
        grade: GRADE_ORDER[rivalObj.grade] ? rivalObj.grade : 'B',
        survivors: clamp(Math.floor(Number(rivalObj.survivors) || totalAllies), 1, totalAllies),
        totalAllies,
        dateKey: dateKeyHint ? normalizeDateKey(dateKeyHint) : (rivalObj.dateKey ? normalizeDateKey(rivalObj.dateKey) : null)
      };
    }
    return activeRival;
  }

  function getRivalForDate(dateKey) {
    if (!activeRival) return null;
    if (activeRival.dateKey && activeRival.dateKey !== normalizeDateKey(dateKey)) return null;
    return activeRival;
  }

  function compareAgainstRival(run, rival) {
    if (!run || !rival) return null;
    const myG = GRADE_ORDER[run.grade] || 0;
    const rvG = GRADE_ORDER[rival.grade] || 0;
    let beat = false;
    let tied = false;
    if (myG !== rvG) {
      beat = myG > rvG;
    } else if (run.rounds !== rival.rounds) {
      beat = run.rounds < rival.rounds;
    } else if (run.survivors !== rival.survivors) {
      beat = run.survivors > rival.survivors;
    } else {
      tied = true;
    }
    return { rival: { ...rival }, beat, tied };
  }

  function formatRivalBannerHtml(rival, myBest) {
    if (!rival) return '';
    const lang = MuseCopy.getLang();
    const safeName = escapeRivalHtml(rival.name);
    const titleLine = lang === 'en'
      ? `⚔ Rival Challenge from [${safeName}]`
      : lang === 'ja'
        ? `⚔ 【${safeName}】からの試練挑戦状`
        : lang === 'ko'
          ? `⚔ [${safeName}]의 일일 시련 도전장`
          : `⚔ 好友踢館戰書：來自【${safeName}】`;
    const targetLine = lang === 'en'
      ? `Target to beat: ★${rival.grade} · R.${rival.rounds} Clear · ${rival.survivors}/${rival.totalAllies} Alive`
      : lang === 'ja'
        ? `目標記録：★${rival.grade}・R.${rival.rounds} 撃破・生存 ${rival.survivors}/${rival.totalAllies}`
        : lang === 'ko'
          ? `목표 기록: ★${rival.grade} · R.${rival.rounds} 돌파 · 생존 ${rival.survivors}/${rival.totalAllies}`
          : `踢館門檻：★${rival.grade} 評級・R.${rival.rounds} 破陣・存活 ${rival.survivors}/${rival.totalAllies}（敢不敢更快破關？）`;
    let statusSub = '';
    if (myBest && myBest.grade) {
      const cmp = compareAgainstRival(myBest, rival);
      if (cmp) {
        statusSub = cmp.beat
          ? (lang === 'en' ? `✅ You already beat [${safeName}] (★${myBest.grade} R.${myBest.rounds})!` : lang === 'ja' ? `✅ 撃破済み（あなた：★${myBest.grade} R.${myBest.rounds}）！` : lang === 'ko' ? `✅ 이미 돌파 성공 (내 기록: ★${myBest.grade} R.${myBest.rounds})!` : `✅ 你已刷新戰績（★${myBest.grade}・R.${myBest.rounds}）壓過對手！`)
          : cmp.tied
            ? (lang === 'en' ? `🤝 Tied at ★${myBest.grade} R.${myBest.rounds} — 1 faster turn wins!` : lang === 'ja' ? `🤝 互角（★${myBest.grade} R.${myBest.rounds}）— あと1ターン縮めよう！` : lang === 'ko' ? `🤝 동률 (★${myBest.grade} R.${myBest.rounds}) — 1턴만 더 단축해 보세요!` : `🤝 目前平手（★${myBest.grade}・R.${myBest.rounds}），快 1 回合就踢館成功！`)
            : (lang === 'en' ? `🔥 Your best: ★${myBest.grade} R.${myBest.rounds} — push harder to beat [${safeName}]!` : lang === 'ja' ? `🔥 自己最高：★${myBest.grade} R.${myBest.rounds} — 記録更新を狙え！` : lang === 'ko' ? `🔥 내 최고 기록: ★${myBest.grade} R.${myBest.rounds} — 반격해 보세요!` : `🔥 目前紀錄 ★${myBest.grade}・R.${myBest.rounds}，換陣拚一波翻盤！`);
      }
    }
    return `
      <div class="daily-rival-banner" id="daily-rival-banner">
        <strong>${titleLine}</strong>
        <div style="color:#ffd8d8;">${targetLine}</div>
        ${statusSub ? `<div style="font-size:10px;color:#b8f0d8;">${statusSub}</div>` : ''}
      </div>
    `;
  }

  function formatRivalVerdictHtml(verdict) {
    if (!verdict || !verdict.rival) return '';
    const lang = MuseCopy.getLang();
    const r = verdict.rival;
    const safeName = escapeRivalHtml(r.name);
    let msg = '';
    if (verdict.beat) {
      msg = lang === 'en'
        ? `🏆 RIVAL DEFEATED! You beat [${safeName}]'s ★${r.grade} R.${r.rounds} record!`
        : lang === 'ja'
          ? `🏆 挑戦状撃破！【${safeName}】の ★${r.grade}・R.${r.rounds} を上回った！`
          : lang === 'ko'
            ? `🏆 도전 성공! [${safeName}]의 ★${r.grade} R.${r.rounds} 기록을 격파했습니다!`
            : `🏆 踢館成功！你擊敗【${safeName}】的 ★${r.grade}・R.${r.rounds} 紀錄！`;
    } else if (verdict.tied) {
      msg = lang === 'en'
        ? `🤝 DEAD HEAT! Tied with [${safeName}] at ★${r.grade} R.${r.rounds}!`
        : lang === 'ja'
          ? `🤝 互角の決着！【${safeName}】と同率 ★${r.grade}・R.${r.rounds}！`
          : lang === 'ko'
            ? `🤝 호각지세! [${safeName}]와 ★${r.grade} R.${r.rounds} 동률!`
            : `🤝 旗鼓相當！與【${safeName}】同為 ★${r.grade}・R.${r.rounds}，再快一回合就能超車！`;
    } else {
      msg = lang === 'en'
        ? `⚔ So close! [${safeName}] holds ★${r.grade} R.${r.rounds} — rematch to overtake!`
        : lang === 'ja'
          ? `⚔ あと一歩！【${safeName}】は ★${r.grade}・R.${r.rounds} — 再戦で超えよう！`
          : lang === 'ko'
            ? `⚔ 아쉽습니다! [${safeName}] 기록은 ★${r.grade} R.${r.rounds} — 재도전으로 역전!`
            : `⚔ 差一點點！【${safeName}】的紀錄為 ★${r.grade}・R.${r.rounds}，換陣再戰翻盤！`;
    }
    const cls = (verdict.beat || verdict.tied) ? 'result-rival-banner' : 'result-rival-banner is-lose';
    return `<div class="${cls}" id="result-rival-banner">${msg}</div>`;
  }

  function hashDateSeed(dateKey) {
    const str = `FEIXIN_DAILY_${dateKey}`;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function nextRand() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isConsecutiveDay(prevKey, nextKey) {
    if (!/^\d{8}$/.test(prevKey || '') || !/^\d{8}$/.test(nextKey || '')) return false;
    const pDate = new Date(Number(prevKey.slice(0, 4)), Number(prevKey.slice(4, 6)) - 1, Number(prevKey.slice(6, 8)));
    const nDate = new Date(Number(nextKey.slice(0, 4)), Number(nextKey.slice(4, 6)) - 1, Number(nextKey.slice(6, 8)));
    const diffDays = Math.round((nDate.getTime() - pDate.getTime()) / 86400000);
    return diffDays === 1;
  }

  function buildTrial(dateKeyInput, tierInput = null) {
    const dateKey = normalizeDateKey(dateKeyInput);
    const tier = (tierInput === 'shura' || tierInput === 'standard') ? tierInput : selectedTier;
    const isShura = tier === 'shura';
    const seed = hashDateSeed(dateKey);
    const rng = mulberry32(seed);
    const bossDef = BOSS_POOL[Math.floor(rng() * BOSS_POOL.length)];
    const mods = V2_CONFIG.dailyModifiers || [];
    const modifier = mods[Math.floor(rng() * mods.length)] || mods[0];
    const enemyFormationId = FORM_KEYS[Math.floor(rng() * FORM_KEYS.length)];
    const enemyFormation = ENEMY_FORMATIONS[enemyFormationId] || null;
    const bossSig = BOSS_VISUAL_SIGNATURES[bossDef.bossKey] || BOSS_VISUAL_SIGNATURES.bakukoshin;
    const hpJitter = Math.round((rng() - 0.5) * 50);
    const tierHpMult = isShura ? 1.15 : 1.0;
    const tierSubMult = isShura ? 1.16 : 1.0;
    const tierStrBonus = isShura ? 4 : 0;
    const modStrBonus = (modifier && modifier.enemyStrBonus) ? modifier.enemyStrBonus : 0;
    const bossHp = isShura
      ? Math.round(Math.max(1540, bossDef.hp + hpJitter) * tierHpMult)
      : Math.round(Math.max(1180, (bossDef.hp - 360) + hpJitter));
    const guardHp = isShura
      ? Math.round((495 + rng() * 50) * tierSubMult)
      : Math.round(350 + rng() * 35);
    const archHp = isShura
      ? Math.round((410 + rng() * 45) * tierSubMult)
      : Math.round(290 + rng() * 30);
    const ltHp = isShura
      ? Math.round((675 + rng() * 60) * tierSubMult)
      : Math.round(455 + rng() * 45);
    const bossStr = isShura
      ? (bossDef.str + tierStrBonus + modStrBonus)
      : (Math.max(88, bossDef.str - 10) + Math.round(modStrBonus * 0.6));
    const ltStr = isShura
      ? (Math.max(86, bossDef.str - 6) + tierStrBonus + Math.round(modStrBonus * 0.5))
      : (Math.max(76, bossDef.str - 17) + Math.round(modStrBonus * 0.4));
    const guardStr = isShura ? (84 + tierStrBonus) : 74;
    const archAStr = isShura ? (80 + tierStrBonus) : 71;
    const archBStr = isShura ? (79 + tierStrBonus) : 70;

    const enemies = [
      {
        id: bossDef.id,
        name: bossDef.name,
        title: bossDef.title,
        side: 'enemy',
        icon: 'boss',
        bossKey: bossDef.bossKey,
        isGeneral: true,
        hp: bossHp,
        maxHp: bossHp,
        str: bossStr,
        morale: clamp(bossDef.morale + (isShura ? 6 : -4), 0, 100),
        isRouting: false,
        isGuarding: false
      },
      {
        id: `daily_lt_${dateKey}`,
        name: bossDef.ltName,
        title: '試煉副將',
        side: 'enemy',
        icon: 'spear',
        isLieutenant: true,
        lieutenantPreset: bossDef.ltPreset,
        lieutenantTag: bossDef.ltTag,
        hp: ltHp,
        maxHp: ltHp,
        str: ltStr,
        morale: isShura ? 86 : 76,
        isRouting: false,
        isGuarding: false
      },
      {
        id: `daily_inf_a_${dateKey}`,
        name: `${bossDef.guardLabel}甲`,
        title: '前陣步兵',
        side: 'enemy',
        icon: 'spear',
        lieutenantPreset: 'wei_inf_a',
        hp: guardHp,
        maxHp: guardHp,
        str: guardStr,
        morale: isShura ? 82 : 74,
        isRouting: false,
        isGuarding: false
      },
      {
        id: `daily_arc_a_${dateKey}`,
        name: `${bossDef.archLabel}甲`,
        title: '後陣弓手',
        side: 'enemy',
        icon: 'bow',
        lieutenantPreset: 'wei_arc_a',
        hp: archHp,
        maxHp: archHp,
        str: archAStr,
        morale: isShura ? 80 : 72,
        isRouting: false,
        isGuarding: false
      },
      {
        id: `daily_arc_b_${dateKey}`,
        name: `${bossDef.archLabel}乙`,
        title: '側翼弓手',
        side: 'enemy',
        icon: 'bow',
        lieutenantPreset: 'wei_arc_b',
        hp: archHp,
        maxHp: archHp,
        str: archBStr,
        morale: isShura ? 78 : 70,
        isRouting: false,
        isGuarding: false
      }
    ];

    return {
      dateKey,
      seed,
      tier,
      isShura,
      title: bossDef.title,
      locTitle: (typeof getLocDailyBossTitle === 'function') ? getLocDailyBossTitle(bossDef) : bossDef.title,
      terrain: bossDef.terrain,
      bossDef,
      bossSig,
      modifier,
      locMod: (typeof getLocDailyModifier === 'function') ? getLocDailyModifier(modifier) : modifier,
      enemyFormationId,
      enemyFormation,
      enemies
    };
  }

  function buildStandardSquad(modifier) {
    const moraleBonus = (modifier && modifier.startMorale) ? modifier.startMorale : 0;
    const specs = [
      { id: 'shin',   hp: 560, str: 104, morale: 80 },
      { id: 'kyokai', hp: 520, str: 106, morale: 84 },
      { id: 'en',     hp: 540, str: 90,  morale: 78 },
      { id: 'bihei',  hp: 510, str: 86,  morale: 76 },
      { id: 'suugen', hp: 520, str: 96,  morale: 80 }
    ];
    return specs.map((sp) => {
      const base = GAME_CONFIG.allies.find((a) => a.id === sp.id) || GAME_CONFIG.allies[0];
      return {
        ...base,
        side: 'ally',
        hp: sp.hp,
        maxHp: sp.hp,
        str: sp.str,
        baseMaxHp: sp.hp,
        baseStr: sp.str,
        morale: clamp(sp.morale + moraleBonus, 0, 100),
        isGuarding: false
      };
    });
  }

  function calcGrade(rounds, survivors, totalAllies, usedAuto = false) {
    if (usedAuto) return 'B';
    if (rounds <= 6 && survivors >= totalAllies) return 'S';
    if (rounds <= 8 && survivors >= Math.max(3, totalAllies - 1)) return 'A';
    return 'B';
  }

  function buildEmojiGrid(grade, rounds, survivors, totalAllies, modIcon) {
    const cappedR = clamp(rounds, 1, 10);
    let row1 = '';
    for (let i = 1; i <= cappedR; i += 1) {
      row1 += i <= 6 ? '🟩' : i <= 8 ? '🟨' : '🟧';
    }
    row1 += grade === 'S' ? '🏆' : grade === 'A' ? '🎖️' : '⚔️';
    let row2 = '';
    for (let i = 0; i < totalAllies; i += 1) {
      row2 += i < survivors ? '🟦' : '⬛';
    }
    row2 += modIcon || '🔥';
    return `${row1}\n${row2}`;
  }

  function getChallengeUrl(dateKey, rec = null, tierOverride = null) {
    const key = normalizeDateKey(dateKey);
    const useTier = (tierOverride === 'shura' || tierOverride === 'standard')
      ? tierOverride
      : ((rec && (rec.tier === 'shura' || rec.shuraCleared)) ? 'shura' : selectedTier);
    const tierSuffix = useTier === 'shura' ? '&tier=shura' : '';
    const base = `https://kaienchao.github.io/feixin-tactics/?daily=${key}${tierSuffix}`;
    if (rec && rec.grade && rec.rounds) {
      const equipped = (typeof BattleMvpAndTitles !== 'undefined' && typeof BattleMvpAndTitles.getEquippedTitle === 'function')
        ? BattleMvpAndTitles.getEquippedTitle()
        : null;
      const lang = MuseCopy.getLang();
      const fallbackName = lang === 'en' ? 'HiShinCmdr' : lang === 'ko' ? '비신대장' : '飛信隊長';
      const rawLabel = (equipped && equipped.name) ? equipped.name : fallbackName;
      const safeName = sanitizeRivalName(rawLabel).slice(0, 12);
      const safeRounds = clamp(Math.floor(Number(rec.rounds) || 5), 1, 30);
      const safeGrade = GRADE_ORDER[rec.grade] ? rec.grade : 'B';
      const safeTotal = clamp(Math.floor(Number(rec.totalAllies) || 5), 1, 6);
      const safeSurv = clamp(Math.floor(Number(rec.survivors) || safeTotal), 1, safeTotal);
      const token = `${encodeURIComponent(safeName)}~${safeRounds}~${safeGrade}~${safeSurv}~${safeTotal}`;
      return `${base}&rival=${token}`;
    }
    return base;
  }

  function buildWordleShareText(recordOrKey) {
    const dateKey = (recordOrKey && typeof recordOrKey === 'object')
      ? normalizeDateKey(recordOrKey.dateKey)
      : normalizeDateKey(recordOrKey || activeDateKey || getTodayKey());
    const trial = buildTrial(dateKey);
    const dc = v2Progress.dailyChallenge || { bestByDate: {}, streak: 0 };
    const rec = (recordOrKey && typeof recordOrKey === 'object' && recordOrKey.grade)
      ? recordOrKey
      : (dc.bestByDate && dc.bestByDate[dateKey]) || null;
    const isShuraShare = Boolean((rec && (rec.shuraCleared || rec.tier === 'shura')) || selectedTier === 'shura');
    const url = getChallengeUrl(dateKey, rec, isShuraShare ? 'shura' : 'standard');
    const lang = MuseCopy.getLang();
    const locMod = (typeof getLocDailyModifier === 'function') ? getLocDailyModifier(trial.modifier, lang) : trial.modifier;
    const locTitle = (typeof getLocDailyBossTitle === 'function') ? getLocDailyBossTitle(trial.bossDef, lang) : trial.title;
    const hasShura = isShuraShare;
    const shuraTag = hasShura ? (lang === 'en' ? ' 🔥SHURA' : lang === 'ko' ? ' 🔥수라' : ' 🔥修羅') : '';
    const hdr = lang === 'en'
      ? `⚔ Hi Shin Tactics · Daily Trial #${dateKey}${shuraTag}`
      : lang === 'ja'
        ? `⚔ 吞食戦国：飛信伝 日替試練 #${dateKey}${shuraTag}`
        : lang === 'ko'
          ? `⚔ 비신전 일일 전국 시련 #${dateKey}${shuraTag}`
          : `⚔ 吞食戰國：飛信傳 每日試煉 #${dateKey}${shuraTag}`;
    const cta = lang === 'en' ? '👉 Same Seed Challenge: ' : lang === 'ja' ? '👉 同題挑戦: ' : lang === 'ko' ? '👉 동일 시드 도전: ' : '👉 同題約戰：';
    if (rec) {
      const grid = rec.gridEmoji || buildEmojiGrid(rec.grade, rec.rounds, rec.survivors, rec.totalAllies || 5, locMod.icon);
      const statLine = lang === 'en'
        ? `🏆 Rank ${rec.grade} | R.${rec.rounds} Clear | ${rec.survivors}/${rec.totalAllies || 5} Alive | ${locMod.icon} ${locMod.name}`
        : lang === 'ja'
          ? `🏆 評価 ${rec.grade}｜R.${rec.rounds} 撃破｜生存 ${rec.survivors}/${rec.totalAllies || 5}｜${locMod.icon} ${locMod.name}`
          : lang === 'ko'
            ? `🏆 등급 ${rec.grade}｜R.${rec.rounds} 클리어｜생존 ${rec.survivors}/${rec.totalAllies || 5}｜${locMod.icon} ${locMod.name}`
            : `🏆 評級 ${rec.grade}｜R.${rec.rounds} 破陣｜存活 ${rec.survivors}/${rec.totalAllies || 5}｜${locMod.icon} ${locMod.name}`;
      return `${hdr}\n${statLine}\n${grid}\n${cta}${url}`;
    }
    const inviteLine = lang === 'en'
      ? `Fair Lv.5 Seed + Shura Mode — Can you score S-Rank in ≤5 turns?`
      : lang === 'ja'
        ? `公平 Lv.5 統編＆修羅モード、5ターン以内 S 級に挑もう！`
        : lang === 'ko'
          ? `공정 Lv.5 편성 & 수라 모드 — 5턴 이내 S등급 도전!`
          : `公平 Lv.5 統編＋修羅試煉，敢來拚 5 回合全員存活 S 級嗎？`;
    return `${hdr}\n📅 ${locTitle}｜${locMod.icon} ${locMod.name}\n${inviteLine}\n${cta}${url}`;
  }

  function snapshotCampaignState() {
    if (campaignBackup) return;
    if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
    if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
    campaignBackup = {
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
      enemyFormationId: state.enemyFormationId
    };
  }

  function restoreCampaignIfNeeded() {
    if (!campaignBackup) return;
    const b = campaignBackup;
    campaignBackup = null;
    state.allies = b.allies;
    state.enemies = b.enemies;
    state.items = b.items;
    state.sp = b.sp;
    state.maxSp = b.maxSp;
    state.formationId = b.formationId;
    state.battleContext = b.battleContext === 'daily' ? 'direct' : b.battleContext;
    state.hasActiveBattle = b.hasActiveBattle;
    state.round = b.round;
    state.activeNodeId = b.activeNodeId;
    state.dualWaveIndex = b.dualWaveIndex;
    state.currentBattleTitle = b.currentBattleTitle;
    state.currentBattleTerrain = b.currentBattleTerrain;
    state.enemyFormationId = b.enemyFormationId;
  }

  function discardCampaignBackup() {
    campaignBackup = null;
  }

  function syncTitleBadge() {
    if (!DOM.titleDailyBadge) return;
    const today = getTodayKey();
    const dc = v2Progress.dailyChallenge || { bestByDate: {} };
    const rec = dc.bestByDate && dc.bestByDate[today];
    if (rec && rec.grade) {
      DOM.titleDailyBadge.textContent = rec.shuraCleared ? `🔥★${rec.grade}` : `★${rec.grade}`;
      DOM.titleDailyBadge.classList.add('is-done');
    } else {
      DOM.titleDailyBadge.textContent = getUiText().dailyTodo;
      DOM.titleDailyBadge.classList.remove('is-done');
    }
  }

  function recordVictory({ dateKey: rawKey, rounds, survivors, totalAllies, tier: rawTier, usedAuto = false, skipTitleEval = false }) {
    const dateKey = normalizeDateKey(rawKey || activeDateKey);
    const tier = normalizeTier(rawTier || state.dailyTrialTier || selectedTier);
    const isShura = tier === 'shura';
    const trial = buildTrial(dateKey, tier);
    const safeRounds = Math.max(1, Math.floor(Number(rounds) || 1));
    const safeTotal = Math.max(1, Math.floor(Number(totalAllies) || 5));
    const safeSurv = clamp(Math.floor(Number(survivors) || 1), 1, safeTotal);
    const manualGrade = calcGrade(safeRounds, safeSurv, safeTotal, false);
    const grade = calcGrade(safeRounds, safeSurv, safeTotal, Boolean(usedAuto));
    const autoCapped = Boolean(usedAuto && manualGrade !== 'B');
    const gridEmoji = buildEmojiGrid(grade, safeRounds, safeSurv, safeTotal, trial.modifier.icon);

    if (!v2Progress.dailyChallenge || typeof v2Progress.dailyChallenge !== 'object') {
      v2Progress.dailyChallenge = normalizeDailyChallenge(null);
    }
    const dc = v2Progress.dailyChallenge;
    const prevBest = dc.bestByDate[dateKey] || null;
    const isFirstClearToday = !prevBest;

    const prevGradeOrder = prevBest ? (GRADE_ORDER[prevBest.grade] || 0) : 0;
    const curGradeOrder = GRADE_ORDER[grade] || 1;
    const bestGrade = curGradeOrder >= prevGradeOrder ? grade : prevBest.grade;
    const shuraCleared = Boolean((prevBest && prevBest.shuraCleared) || isShura);
    const prevClaimedXp = prevBest
      ? (Number.isFinite(Number(prevBest.claimedXp)) ? Math.max(0, Math.floor(Number(prevBest.claimedXp))) : (GRADE_XP[prevBest.grade] || 80))
      : 0;
    const targetXp = (GRADE_XP[bestGrade] || 60) + (shuraCleared ? SHURA_BONUS_XP : 0);
    const xpDelta = Math.max(0, targetXp - prevClaimedXp);
    const newClaimedXp = Math.max(prevClaimedXp, targetXp);

    const prevClaimedSupply = Boolean(prevBest && prevBest.claimedSupply);
    const supplyBonusGranted = Boolean(grade === 'S' && !prevClaimedSupply);
    if (supplyBonusGranted) {
      const targetBag = (campaignBackup && campaignBackup.items) ? campaignBackup.items : (state.items || (state.items = {}));
      targetBag.rations = Math.min(9, (targetBag.rations || 0) + 1);
      targetBag.siege_oil = Math.min(9, (targetBag.siege_oil || 0) + 1);
    }

    const shouldReplace = !prevBest
      || curGradeOrder > prevGradeOrder
      || (grade === prevBest.grade && safeRounds < prevBest.rounds)
      || (grade === prevBest.grade && safeRounds === prevBest.rounds && safeSurv > prevBest.survivors);

    const baseStats = shouldReplace
      ? {
          grade,
          rounds: safeRounds,
          survivors: safeSurv,
          totalAllies: safeTotal,
          title: trial.title,
          modId: trial.modifier.id,
          gridEmoji
        }
      : { ...prevBest };

    dc.bestByDate[dateKey] = {
      ...baseStats,
      shuraCleared,
      claimedXp: newClaimedXp,
      claimedSupply: prevClaimedSupply || supplyBonusGranted
    };

    if (isFirstClearToday) {
      dc.totalClears = Math.max(Object.keys(dc.bestByDate).length, (dc.totalClears || 0) + 1);
      if (dc.lastDate === dateKey) {
        dc.streak = Math.max(1, dc.streak || 1);
      } else if (isConsecutiveDay(dc.lastDate, dateKey)) {
        dc.streak = (dc.streak || 0) + 1;
      } else {
        dc.streak = 1;
      }
      dc.lastDate = dateKey;
    }

    // 保留近 30 天紀錄以控管 localStorage 容量
    const allKeys = Object.keys(dc.bestByDate).sort();
    while (allKeys.length > 30) {
      const oldest = allKeys.shift();
      delete dc.bestByDate[oldest];
    }

    let xpResult = { leveledUp: false, rank: getCurrentRank(), gained: 0 };
    if (xpDelta > 0) {
      xpResult = grantPartyXp(xpDelta, { flat: true });
    } else {
      saveV2Meta();
    }

    let newlyUnlockedTitles = [];
    if (!skipTitleEval && typeof BattleMvpAndTitles !== 'undefined' && typeof BattleMvpAndTitles.evaluateAndUnlockTitles === 'function') {
      newlyUnlockedTitles = BattleMvpAndTitles.evaluateAndUnlockTitles({
        dailyStreak: dc.streak,
        dailyShuraCleared: shuraCleared
      });
    }

    syncTitleBadge();

    const rivalForDate = getRivalForDate(dateKey);
    const rivalVerdict = rivalForDate
      ? compareAgainstRival({ grade, rounds: safeRounds, survivors: safeSurv }, rivalForDate)
      : null;

    lastRun = {
      dateKey,
      tier,
      isShura,
      shuraCleared,
      usedAuto: Boolean(usedAuto),
      autoCapped,
      grade,
      rounds: safeRounds,
      survivors: safeSurv,
      totalAllies: safeTotal,
      title: trial.title,
      modId: trial.modifier.id,
      gridEmoji,
      isFirstClearToday,
      xpGained: xpResult.gained,
      claimedXp: newClaimedXp,
      supplyBonusGranted,
      xpResult,
      newlyUnlockedTitles,
      rivalVerdict
    };
    return lastRun;
  }

  function destroyDialogSprite() {
    if (dialogSprite) {
      dialogSprite.destroy();
      dialogSprite = null;
    }
  }

  function renderDialog(dateKeyInput) {
    if (!DOM.dailyDialogBody) return;
    destroyDialogSprite();
    const dateKey = normalizeDateKey(dateKeyInput || activeDateKey);
    activeDateKey = dateKey;
    const todayKey = getTodayKey();
    const lang = MuseCopy.getLang();
    const uiT = getUiText();
    const dUi = getDailyUiText(lang);
    const trial = buildTrial(dateKey, selectedTier);
    const isShura = trial.tier === 'shura';
    const locMod = getLocDailyModifier(trial.modifier, lang);
    const locTitle = getLocDailyBossTitle(trial.bossDef, lang);
    const locBossVis = (typeof getLocBossVisual === 'function') ? getLocBossVisual(trial.bossSig, lang) : trial.bossSig;
    const locBossName = (typeof replaceV34Entities === 'function') ? replaceV34Entities(trial.bossDef.name, lang) : trial.bossDef.name;
    const locTerrain = (typeof replaceV34Entities === 'function') ? replaceV34Entities(trial.terrain, lang) : trial.terrain;
    const locFormName = trial.enemyFormation
      ? ((typeof replaceV34Entities === 'function') ? replaceV34Entities(trial.enemyFormation.name, lang) : trial.enemyFormation.name)
      : dUi.formNone;
    const dc = v2Progress.dailyChallenge || normalizeDailyChallenge(null);
    const bestRec = dc.bestByDate && dc.bestByDate[dateKey];
    const rival = getRivalForDate(dateKey);
    const rivalBannerHtml = formatRivalBannerHtml(rival, bestRec);
    const sharePreview = buildWordleShareText(bestRec ? { ...bestRec, dateKey } : dateKey);
    const claimedToday = bestRec
      ? (Number.isFinite(Number(bestRec.claimedXp)) ? Number(bestRec.claimedXp) : (GRADE_XP[bestRec.grade] || 80))
      : 0;
    const supplyTag = (bestRec && bestRec.claimedSupply) ? dUi.supplyClaimedTag : dUi.supplyBonusTag;

    if (DOM.dailyDialogTitle) {
      DOM.dailyDialogTitle.textContent = `${uiT.dailyDialogPrefix} #${dateKey}`;
    }

    const bossMetaLine = dUi.bossMetaFmt
      .replace('{boss}', locBossName)
      .replace('{hp}', String(trial.enemies[0].maxHp))
      .replace('{str}', String(trial.enemies[0].str))
      .replace('{terrain}', locTerrain)
      .replace('{form}', locFormName);
    const modHeaderLine = dUi.modHeaderFmt
      .replace('{icon}', locMod.icon)
      .replace('{name}', locMod.name);
    const streakLine = dUi.streakFmt
      .replace('{streak}', String(dc.streak || 0))
      .replace('{total}', String(dc.totalClears || 0));
    const rewardStripLine = dUi.rewardStripFmt
      .replace('{claimed}', String(claimedToday))
      .replace('{supplyTag}', supplyTag);
    const launchLabel = isShura
      ? ((bestRec && bestRec.shuraCleared) ? dUi.launchShuraRetry : dUi.launchShuraNew)
      : (bestRec ? dUi.launchStdRetry : dUi.launchStdNew);

    DOM.dailyDialogBody.innerHTML = `
      ${rivalBannerHtml}
      <div class="daily-tier-bar" id="daily-tier-bar" role="group">
        <button type="button" class="daily-tier-btn${!isShura ? ' is-active' : ''}" data-daily-tier="standard">
          <strong>${dUi.tierStd}</strong>
          <span>${dUi.tierStdSub}</span>
        </button>
        <button type="button" class="daily-tier-btn is-shura${isShura ? ' is-active' : ''}" data-daily-tier="shura">
          <strong>${dUi.tierShura}</strong>
          <span>${dUi.tierShuraSub}</span>
        </button>
      </div>

      <div class="daily-hero-banner">
        <div class="daily-boss-slot" id="daily-boss-slot"></div>
        <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <strong style="font-size:13px;color:var(--accent-gold);">${locTitle}</strong>
            <span class="hud-tag">${locBossVis.cornerTag}</span>
            ${bestRec ? `<span class="daily-grade-pill is-${bestRec.grade}">${bestRec.shuraCleared ? '🔥' : ''}★ ${bestRec.grade}（R.${bestRec.rounds}）</span>` : `<span class="hud-tag">${uiT.dailyTodo}</span>`}
          </div>
          <div style="font-size:10.5px;color:var(--text-dim);">${bossMetaLine}</div>
          <div style="font-size:10px;color:${isShura ? '#ffb8a0' : '#b8f0d8'};">${isShura ? dUi.fairRuleShura : dUi.fairRuleStd}</div>
        </div>
      </div>

      <div class="daily-mod-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="font-size:11.5px;color:var(--accent-cyan);">${modHeaderLine}</strong>
          <span style="font-size:10px;color:var(--accent-gold);">${streakLine}</span>
        </div>
        <div style="font-size:10.5px;color:#e6f2ff;">${locMod.desc}</div>
        <div style="font-size:9.5px;color:var(--text-dim);">${dUi.gradeRule}</div>
      </div>

      <div class="daily-reward-strip" id="daily-reward-strip">
        <div><strong>${rewardStripLine}</strong></div>
        <div style="color:var(--text-dim);">${dUi.streakMileFmt}</div>
      </div>

      <div class="daily-emoji-preview" id="daily-emoji-preview">${sharePreview}</div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button type="button" class="title-btn ${isShura ? 'is-pvp' : 'is-start'}" id="btn-daily-launch" style="flex:1.35;min-height:36px;">
          ${launchLabel}
        </button>
        <button type="button" class="title-btn is-pvp" id="btn-daily-copy-link" style="flex:1;min-height:36px;">
          ${bestRec ? uiT.dailyCopyDone : uiT.dailyCopyInvite}
        </button>
        <button type="button" class="title-mini-btn is-codex" id="btn-daily-cert" style="min-height:36px;padding:0 9px;" title="${dUi.btnCertTitle}">${uiT.dailyCertBtn}</button>
        ${dateKey !== todayKey ? `<button type="button" class="title-mini-btn" id="btn-daily-today" style="min-height:36px;padding:0 9px;">${dUi.btnToday}</button>` : ''}
      </div>
      <div id="daily-dialog-status" style="font-size:10px;color:var(--text-dim);text-align:center;">
        ${dUi.lobbyFoot}
      </div>
    `;

    const slot = document.getElementById('daily-boss-slot');
    if (slot) {
      slot.style.borderColor = trial.bossSig.frameColor || '#ffd84d';
      slot.style.background = trial.bossSig.slotBg || 'rgba(8, 12, 22, 0.85)';
      const preset = getBossVoxelPreset(trial.bossSig);
      dialogSprite = new ShinVoxelSprite(slot, {
        characterId: preset.id,
        preset,
        size: 64,
        autoSize: false,
        variant: 'bust',
        supersample: 1.25,
        maxScale: 1.75,
        maxBackingPx: 112,
        fpsLimit: 12
      });
    }

    const tierBar = document.getElementById('daily-tier-bar');
    if (tierBar) {
      tierBar.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-daily-tier]');
        if (!btn) return;
        const nextTier = normalizeTier(btn.dataset.dailyTier);
        if (nextTier === selectedTier) return;
        RetroSFX.click();
        selectedTier = nextTier;
        renderDialog(dateKey);
      });
    }

    const btnLaunch = document.getElementById('btn-daily-launch');
    if (btnLaunch) {
      btnLaunch.addEventListener('click', () => {
        RetroSFX.click();
        launch(dateKey, selectedTier);
      });
    }

    const btnCopy = document.getElementById('btn-daily-copy-link');
    const statusEl = document.getElementById('daily-dialog-status');
    if (btnCopy) {
      btnCopy.addEventListener('click', async () => {
        RetroSFX.click();
        const text = buildWordleShareText(bestRec ? { ...bestRec, dateKey } : dateKey);
        const ok = await ShareCard.copyTextSafe(text);
        if (statusEl) {
          statusEl.style.color = ok ? 'var(--accent-green)' : 'var(--accent-gold)';
          statusEl.textContent = ok ? dUi.copiedOk : dUi.copiedFallback;
        }
      });
    }

    const btnCert = document.getElementById('btn-daily-cert');
    if (btnCert) {
      btnCert.addEventListener('click', () => {
        RetroSFX.click();
        close();
        ShareCard.open({ mode: 'daily', dateKey });
      });
    }

    const btnToday = document.getElementById('btn-daily-today');
    if (btnToday) {
      btnToday.addEventListener('click', () => {
        RetroSFX.click();
        renderDialog(todayKey);
      });
    }
  }

  function open(dateKeyInput, tierInput = null) {
    const targetKey = normalizeDateKey(dateKeyInput || activeDateKey || getTodayKey());
    if (tierInput === 'shura' || tierInput === 'standard') {
      selectedTier = tierInput;
    }
    renderDialog(targetKey);
    if (DOM.dailyDialog && !DOM.dailyDialog.open) {
      DOM.dailyDialog.returnValue = '';
      DOM.dailyDialog.showModal();
    }
  }

  function close() {
    destroyDialogSprite();
    if (typeof SquadChallengeArena !== 'undefined' && typeof SquadChallengeArena.clearInviteUrlParams === 'function') {
      SquadChallengeArena.clearInviteUrlParams();
    }
    if (DOM.dailyDialog && DOM.dailyDialog.open) {
      DOM.dailyDialog.close();
    }
  }

  function launch(dateKeyInput, tierInput = null) {
    const dateKey = normalizeDateKey(dateKeyInput || activeDateKey || getTodayKey());
    const useTier = (tierInput === 'shura' || tierInput === 'standard') ? tierInput : selectedTier;
    selectedTier = useTier;
    activeDateKey = dateKey;
    const trial = buildTrial(dateKey, useTier);
    close();
    snapshotCampaignState();
    const squad = buildStandardSquad(trial.modifier);
    const customItems = {
      rations: trial.modifier.banRations ? 0 : 2,
      sp_tonic: 1,
      revive_pill: 1,
      siege_oil: 1 + (trial.modifier.bonusOil || 0)
    };
    const introLog = useTier === 'shura'
      ? `🔥 修羅每日試煉 #${dateKey}【${trial.title}】開戰！禁 AUTO・重盾雙階強敵，親手指揮破陣奪「👹 修羅破軍者」！`
      : `📅 每日戰國試煉 #${dateKey}【${trial.title}】開戰！統一 Lv.5 公平編制・手操力拚 6 回合全員存活 S 級！`;
    startEncounterBattle({
      context: 'daily',
      title: trial.title,
      terrain: trial.terrain,
      enemies: trial.enemies,
      enemyFormationId: trial.enemyFormationId,
      customAllies: squad,
      customMaxSp: 80,
      customSp: 80,
      customItems,
      dailyDateKey: dateKey,
      dailyModId: trial.modifier.id,
      dailyTier: useTier,
      introLog
    });
  }

  if (DOM.dailyDialog) {
    DOM.dailyDialog.addEventListener('close', () => {
      destroyDialogSprite();
      if (typeof SquadChallengeArena !== 'undefined' && typeof SquadChallengeArena.clearInviteUrlParams === 'function') {
        SquadChallengeArena.clearInviteUrlParams();
      }
    });
  }

  return {
    getTodayKey,
    getUrlDailyKey,
    getUrlDailyTier,
    getUrlRival,
    setActiveRival,
    getActiveRival: () => activeRival,
    formatRivalVerdictHtml,
    getSelectedTier,
    setSelectedTier,
    getGradeXpTable,
    buildTrial,
    open,
    close,
    launch,
    recordVictory,
    getLastRun: () => lastRun,
    buildWordleShareText,
    getChallengeUrl,
    syncTitleBadge,
    restoreCampaignIfNeeded,
    discardCampaignBackup
  };
})();
window[GAME_CONFIG.namespace].DailyTrialEngine = DailyTrialEngine;

/* =======================================================================
   十之八、無盡名將車輪戰（Boss Rush ＋ 3 選 1 Roguelite 祝福構築）
   ======================================================================= */
const BossRushEngine = (() => {
  const GAUNTLET_BOSSES = [
    {
      id: 'rush_bakukoshin', bossKey: 'bakukoshin', name: '縛虎申',
      title: '蛇甘鐵戟・縛虎申', terrain: '丘陵', hp: 780, str: 88, morale: 78,
      guardLabel: '魏重步兵', archLabel: '魏軍弓手', ltName: '魏軍突騎長', ltPreset: 'wei_inf_b', ltTag: '突騎'
    },
    {
      id: 'rush_zhaozhuang', bossKey: 'ch2_zhaozhuang', name: '趙莊',
      title: '馬陽伏陣・趙莊', terrain: '山道', hp: 850, str: 91, morale: 80,
      guardLabel: '趙重盾步', archLabel: '趙山林弓', ltName: '先鋒馮忌', ltPreset: 'wei_inf_a', ltTag: '先鋒'
    },
    {
      id: 'rush_rinko', bossKey: 'ch3_rinko', name: '輪虎',
      title: '山陽雙刃・輪虎', terrain: '密林', hp: 910, str: 95, morale: 84,
      guardLabel: '廉頗親衛', archLabel: '姜燕神弓', ltName: '輪動精銳隊', ltPreset: 'rinko_dual', ltTag: '親衛'
    },
    {
      id: 'rush_kanmei', bossKey: 'ch4_kanmei', name: '汗明',
      title: '函谷巨錘・汗明', terrain: '城垛', hp: 980, str: 98, morale: 86,
      guardLabel: '楚軍重步', archLabel: '合縱連弩', ltName: '臨武君先鋒', ltPreset: 'kanmei_mace', ltTag: '巨將'
    },
    {
      id: 'rush_gyoun', bossKey: 'ch5_gyoun', name: '堯雲',
      title: '鄴城剛槍・堯雲', terrain: '原野', hp: 1020, str: 99, morale: 86,
      guardLabel: '雷雲重步', archLabel: '趙軍強弓', ltName: '馬呈重騎長', ltPreset: 'wei_inf_b', ltTag: '重騎'
    },
    {
      id: 'rush_bananji', bossKey: 'ch6_bananji', name: '馬南慈',
      title: '朱海鬼神・馬南慈', terrain: '平原', hp: 1060, str: 101, morale: 88,
      guardLabel: '雁門鐵壁', archLabel: '趙北境弓', ltName: '岳嬰突騎將', ltPreset: 'kanmei_mace', ltTag: '鬼神'
    },
    {
      id: 'rush_houken', bossKey: 'ch7_houken', name: '龐煖',
      title: '三大天武神・龐煖', terrain: '荒谷', hp: 1120, str: 104, morale: 90,
      guardLabel: '趙本陣衛', archLabel: '趙精銳箭', ltName: '紀慧離眼將', ltPreset: 'rinko_dual', ltTag: '離眼'
    },
    {
      id: 'rush_riboku', bossKey: 'ch8_riboku', name: '李牧',
      title: '天下棋局・李牧', terrain: '關隘', hp: 1160, str: 102, morale: 92,
      guardLabel: '洛陽御衛', archLabel: '八卦強弓', ltName: '司馬尚親衛', ltPreset: 'riboku_strat', ltTag: '青歌'
    }
  ];

  const WAVE_FORMS = [null, 'chongfang', 'yulin_e', 'bagua'];
  let dialogSprite = null;
  let campaignBackup = null;
  let closingForTransition = false;
  let activeWeekKey = null;
  let activeRushRival = null;
  const runState = {
    active: false,
    draftMode: false,
    weekKey: '',
    wave: 1,
    clearedWaves: 0,
    lastBossName: '',
    peakBossName: '',
    blessings: [],
    draftChoices: [],
    dilemmaMods: [],
    dilemmaTags: [],
    dilemmaHistory: [],
    pendingDilemma: null,
    resolvedDilemmaSummary: '',
    lastDilemmaId: '',
    nextWaveBondBonus: 0,
    nextWaveShieldBreak: 0,
    rivalVerdict: null,
    endedReason: ''
  };

  function escapeRushHtml(raw) {
    return String(raw || '').replace(/[&<>"']/g, (ch) => (
      ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
    ));
  }

  function sanitizeRushRivalName(raw) {
    const cleaned = String(raw || '').replace(/[\r\n\t<>~"'&]/g, '').trim();
    return cleaned ? cleaned.slice(0, 16) : '飛信戰友';
  }

  function hashWeekSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32Rush(seed) {
    let a = seed >>> 0;
    return function nextRand() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getBossMetaForWave(waveNum) {
    const w = Math.max(1, Math.floor(Number(waveNum) || 1));
    const idx = (w - 1) % GAUNTLET_BOSSES.length;
    const loop = Math.floor((w - 1) / GAUNTLET_BOSSES.length);
    const base = GAUNTLET_BOSSES[idx];
    const hpScale = 1 + (w - 1) * 0.14;
    const strScale = 1 + (w - 1) * 0.05;
    const sig = BOSS_VISUAL_SIGNATURES[base.bossKey] || BOSS_VISUAL_SIGNATURES.bakukoshin;
    const formId = w <= 1 ? null : WAVE_FORMS[1 + ((w - 2) % (WAVE_FORMS.length - 1))];
    return {
      wave: w,
      loop,
      base,
      sig,
      hpScale,
      strScale,
      formId,
      enemyFormation: formId ? ENEMY_FORMATIONS[formId] : null,
      title: loop > 0 ? `無盡 W.${w}（周目 ${loop + 1}）・${base.name}` : `名將連戰 W.${w}・${base.title}`
    };
  }

  function getCurrentWeekKey(dateObj = new Date()) {
    const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}W${String(weekNo).padStart(2, '0')}`;
  }

  function normalizeWeekKey(raw) {
    if (typeof raw === 'string') {
      const t = raw.trim().toUpperCase();
      if (t === 'WEEKLY' || t === 'CURRENT') return getCurrentWeekKey();
      if (/^\d{4}W\d{2}$/.test(t)) return t;
    }
    return getCurrentWeekKey();
  }

  function getUrlRushKey() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('rush');
      if (!raw) return null;
      const t = raw.trim().toUpperCase();
      if (t === 'WEEKLY' || t === 'CURRENT') return getCurrentWeekKey();
      if (/^\d{4}W\d{2}$/.test(t)) return t;
    } catch (_) {}
    return null;
  }

  function parseRushRivalToken(raw, weekKeyHint = null) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const parts = raw.trim().split('~');
    if (parts.length < 2) return null;
    const name = sanitizeRushRivalName(parts[0]);
    const rawWaves = Number(parts[1]);
    if (!Number.isFinite(rawWaves) || rawWaves < 1) return null;
    const waves = clamp(Math.floor(rawWaves), 1, 99);
    const synCount = clamp(Math.floor(Number(parts[2]) || 0), 0, 8);
    return {
      name,
      waves,
      synCount,
      weekKey: weekKeyHint ? normalizeWeekKey(weekKeyHint) : null
    };
  }

  function getUrlRushRival() {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (!sp.get('rush')) return null;
      const raw = sp.get('rival');
      if (!raw) return null;
      return parseRushRivalToken(raw, getUrlRushKey() || getCurrentWeekKey());
    } catch (_) {}
    return null;
  }

  function setActiveRushRival(rivalObj, weekKeyHint = null) {
    if (!rivalObj) {
      activeRushRival = null;
      return null;
    }
    if (typeof rivalObj === 'string') {
      activeRushRival = parseRushRivalToken(rivalObj, weekKeyHint);
    } else if (typeof rivalObj === 'object' && rivalObj.waves) {
      activeRushRival = {
        name: sanitizeRushRivalName(rivalObj.name),
        waves: clamp(Math.floor(Number(rivalObj.waves) || 1), 1, 99),
        synCount: clamp(Math.floor(Number(rivalObj.synCount) || 0), 0, 8),
        weekKey: weekKeyHint ? normalizeWeekKey(weekKeyHint) : (rivalObj.weekKey ? normalizeWeekKey(rivalObj.weekKey) : null)
      };
    }
    return activeRushRival;
  }

  function getRushRivalForWeek(weekKey) {
    if (!activeRushRival) return null;
    if (activeRushRival.weekKey && activeRushRival.weekKey !== normalizeWeekKey(weekKey)) return null;
    return activeRushRival;
  }

  function compareAgainstRushRival(clearedWaves, synCount, rival) {
    if (!rival) return null;
    let beat = false;
    let tied = false;
    if (clearedWaves !== rival.waves) {
      beat = clearedWaves > rival.waves;
    } else if (synCount !== rival.synCount) {
      beat = synCount > rival.synCount;
    } else {
      tied = true;
    }
    return { rival: { ...rival }, beat, tied };
  }

  function getRushChallengeUrl(weekKeyInput, stats = null) {
    const wk = normalizeWeekKey(weekKeyInput || activeWeekKey || getCurrentWeekKey());
    const base = `https://kaienchao.github.io/feixin-tactics/?rush=${wk}`;
    if (stats && stats.waves >= 1) {
      const equipped = (typeof BattleMvpAndTitles !== 'undefined' && typeof BattleMvpAndTitles.getEquippedTitle === 'function')
        ? BattleMvpAndTitles.getEquippedTitle()
        : null;
      const lang = MuseCopy.getLang();
      const fallbackName = lang === 'en' ? 'HiShinCmdr' : lang === 'ko' ? '비신대장' : '飛信隊長';
      const safeName = sanitizeRushRivalName((equipped && equipped.name) ? equipped.name : fallbackName).slice(0, 12);
      const safeWaves = clamp(Math.floor(Number(stats.waves) || 1), 1, 99);
      const safeSyn = clamp(Math.floor(Number(stats.synCount) || 0), 0, 8);
      return `${base}&rival=${encodeURIComponent(safeName)}~${safeWaves}~${safeSyn}`;
    }
    return base;
  }

  function formatRushRivalBannerHtml(rival, myBestWaves) {
    if (!rival) return '';
    const lang = MuseCopy.getLang();
    const safeName = escapeRushHtml(rival.name);
    const titleLine = lang === 'en'
      ? `⚔ Weekly Rush Challenge from [${safeName}]`
      : lang === 'ja'
        ? `⚔ 【${safeName}】からの週間連戦挑戦状`
        : lang === 'ko'
          ? `⚔ [${safeName}]의 주간 보스러시 도전장`
          : `⚔ 週賽連戰踢館書：來自【${safeName}】`;
    const targetLine = lang === 'en'
      ? `Target: W.${rival.waves} Cleared · ${rival.synCount} Synergies (Same Weekly Seed!)`
      : lang === 'ja'
        ? `目標記録：W.${rival.waves} 突破・共鳴 ${rival.synCount} 組（同一シード対決！）`
        : lang === 'ko'
          ? `목표 기록: W.${rival.waves} 돌파 · 공명 ${rival.synCount}개 (동일 주간 시드!)`
          : `踢館門檻：連破 W.${rival.waves} 波・神裝共鳴 ${rival.synCount} 組（同週完全相同祝福與抉擇！）`;
    let statusSub = '';
    if (myBestWaves > 0) {
      if (myBestWaves > rival.waves) {
        statusSub = lang === 'en' ? `✅ Your weekly best (W.${myBestWaves}) already beats [${safeName}]!` : lang === 'ja' ? `✅ 今週最高 W.${myBestWaves} で撃破済み！` : lang === 'ko' ? `✅ 주간 최고 W.${myBestWaves}로 이미 돌파했습니다!` : `✅ 你本週最高 W.${myBestWaves} 已壓過對手紀錄！`;
      } else if (myBestWaves === rival.waves) {
        statusSub = lang === 'en' ? `🤝 Tied at W.${myBestWaves} — clear 1 more wave to win!` : lang === 'ja' ? `🤝 W.${myBestWaves} で互角 — あと1波超えよう！` : lang === 'ko' ? `🤝 W.${myBestWaves} 동률 — 1웨이브만 더 넘기세요!` : `🤝 目前同為 W.${myBestWaves} 平手，多破 1 波即勝！`;
      } else {
        statusSub = lang === 'en' ? `🔥 Your weekly best: W.${myBestWaves} — push past W.${rival.waves}!` : lang === 'ja' ? `🔥 今週最高 W.${myBestWaves} — W.${rival.waves} 超えを狙え！` : lang === 'ko' ? `🔥 주간 최고 W.${myBestWaves} — W.${rival.waves} 돌파 도전!` : `🔥 目前本週最高 W.${myBestWaves}，衝破 W.${rival.waves} 翻盤！`;
      }
    }
    return `
      <div class="daily-rival-banner" id="rush-rival-banner">
        <strong>${titleLine}</strong>
        <div style="color:#ffd8d8;">${targetLine}</div>
        ${statusSub ? `<div style="font-size:10px;color:#b8f0d8;">${statusSub}</div>` : ''}
      </div>
    `;
  }

  function formatRivalVerdictHtml(verdict) {
    if (!verdict || !verdict.rival) return '';
    const lang = MuseCopy.getLang();
    const r = verdict.rival;
    const safeName = escapeRushHtml(r.name);
    let msg = '';
    if (verdict.beat) {
      msg = lang === 'en'
        ? `🏆 RUSH RIVAL DEFEATED! You beat [${safeName}]'s W.${r.waves} streak!`
        : lang === 'ja'
          ? `🏆 連戦挑戦状撃破！【${safeName}】の W.${r.waves} を上回った！`
          : lang === 'ko'
            ? `🏆 연전 도전 성공! [${safeName}]의 W.${r.waves} 기록을 돌파했습니다!`
            : `🏆 連戰踢館成功！你擊敗【${safeName}】的 W.${r.waves} 連破紀錄！`;
    } else if (verdict.tied) {
      msg = lang === 'en'
        ? `🤝 TIED AT W.${r.waves} with [${safeName}] — push 1 wave deeper!`
        : lang === 'ja'
          ? `🤝 【${safeName}】と W.${r.waves} 同率！あと1波で勝ち越し！`
          : lang === 'ko'
            ? `🤝 [${safeName}]와 W.${r.waves} 동률! 1웨이브만 더 돌파해 보세요!`
            : `🤝 旗鼓相當！與【${safeName}】同為 W.${r.waves}，再多破 1 波就能奪魁！`;
    } else {
      msg = lang === 'en'
        ? `⚔ Close run! [${safeName}] reached W.${r.waves} — rematch same seed!`
        : lang === 'ja'
          ? `⚔ あと一歩！【${safeName}】は W.${r.waves} — 同シード再戦だ！`
          : lang === 'ko'
            ? `⚔ 아쉽습니다! [${safeName}] 기록은 W.${r.waves} — 동일 시드 재도전!`
            : `⚔ 差一點！【${safeName}】連破紀錄為 W.${r.waves}，同週種子再拚翻盤！`;
    }
    const cls = (verdict.beat || verdict.tied) ? 'result-rival-banner' : 'result-rival-banner is-lose';
    return `<div class="${cls}" id="rush-result-rival-banner">${msg}</div>`;
  }

  function getWeeklyModifier(weekKey = activeWeekKey || getCurrentWeekKey()) {
    const mods = V2_CONFIG.rushWeeklyMods || [];
    if (mods.length === 0) return null;
    const wk = normalizeWeekKey(weekKey);
    const m = /^(\d{4})W(\d{2})$/.exec(wk);
    const seed = m ? (Number(m[1]) * 53 + Number(m[2])) : 0;
    const picked = mods[Math.abs(seed) % mods.length];
    return locRushWeekly({ ...picked, weekKey: wk });
  }

  function getActiveSynergies(ids = runState.blessings) {
    const set = new Set(Array.isArray(ids) ? ids : []);
    return (V2_CONFIG.rushSynergies || [])
      .filter((syn) => Array.isArray(syn.requires) && syn.requires.every((req) => set.has(req)))
      .map((syn) => locRushSynergy(syn));
  }

  function buildWaveEnemies(waveNum) {
    const meta = getBossMetaForWave(waveNum);
    const weekly = getWeeklyModifier();
    const weeklyHpMult = (weekly && weekly.enemyHpMult) ? weekly.enemyHpMult : 1;
    const b = meta.base;
    const bossHp = Math.round(b.hp * meta.hpScale * weeklyHpMult);
    const bossStr = Math.round(b.str * meta.strScale);
    const ltHp = Math.round(410 * meta.hpScale * weeklyHpMult);
    const guardHp = Math.round(320 * meta.hpScale * weeklyHpMult);
    const archHp = Math.round(270 * meta.hpScale * weeklyHpMult);
    const list = [
      {
        id: `${b.id}_w${meta.wave}`,
        name: b.name,
        title: b.title,
        side: 'enemy',
        icon: 'boss',
        bossKey: b.bossKey,
        isGeneral: true,
        hp: bossHp,
        maxHp: bossHp,
        str: bossStr,
        int: 78 + Math.min(20, meta.wave * 2),
        morale: clamp(b.morale + meta.loop * 4, 70, 98),
        isRouting: false,
        isGuarding: false
      },
      {
        id: `rush_lt_w${meta.wave}`,
        name: b.ltName,
        title: '連戰副將',
        side: 'enemy',
        icon: 'spear',
        isLieutenant: true,
        lieutenantPreset: b.ltPreset,
        lieutenantTag: b.ltTag,
        hp: ltHp,
        maxHp: ltHp,
        str: Math.round(Math.max(72, b.str - 12) * meta.strScale),
        int: 64,
        morale: 76,
        isRouting: false,
        isGuarding: false
      },
      {
        id: `rush_inf_w${meta.wave}`,
        name: `${b.guardLabel}甲`,
        title: '前陣重步',
        side: 'enemy',
        icon: 'spear',
        lieutenantPreset: 'wei_inf_a',
        hp: guardHp,
        maxHp: guardHp,
        str: Math.round(70 * meta.strScale),
        int: 55,
        morale: 72,
        isRouting: false,
        isGuarding: false
      },
      {
        id: `rush_arc_w${meta.wave}`,
        name: `${b.archLabel}甲`,
        title: '後陣弓手',
        side: 'enemy',
        icon: 'bow',
        lieutenantPreset: 'wei_arc_a',
        hp: archHp,
        maxHp: archHp,
        str: Math.round(67 * meta.strScale),
        int: 58,
        morale: 70,
        isRouting: false,
        isGuarding: false
      }
    ];
    if (meta.wave >= 4) {
      list.push({
        id: `rush_arc2_w${meta.wave}`,
        name: `${b.archLabel}乙`,
        title: '側翼援弓',
        side: 'enemy',
        icon: 'bow',
        lieutenantPreset: 'wei_arc_b',
        hp: archHp,
        maxHp: archHp,
        str: Math.round(66 * meta.strScale),
        int: 56,
        morale: 68,
        isRouting: false,
        isGuarding: false
      });
    }
    return { meta, enemies: list };
  }

  function buildRushStartSquad() {
    const specs = [
      { id: 'shin',   hp: 580, str: 118, morale: 80 },
      { id: 'kyokai', hp: 530, str: 120, morale: 84 },
      { id: 'en',     hp: 550, str: 98,  morale: 78 },
      { id: 'bihei',  hp: 510, str: 94,  morale: 76 },
      { id: 'suugen', hp: 530, str: 106, morale: 80 }
    ];
    return specs.map((sp, idx) => {
      const base = GAME_CONFIG.allies.find((a) => a.id === sp.id) || GAME_CONFIG.allies[0];
      return {
        ...base,
        side: 'ally',
        hp: sp.hp,
        maxHp: sp.hp,
        str: sp.str,
        baseMaxHp: sp.hp,
        baseStr: sp.str,
        morale: sp.morale,
        linePos: idx < 2 ? 'front' : 'back',
        isGuarding: false
      };
    });
  }

  function snapshotCampaignState() {
    if (campaignBackup) return;
    if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
    if (typeof SquadChallengeArena !== 'undefined') SquadChallengeArena.restoreCampaignIfNeeded();
    campaignBackup = {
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
      enemyFormationId: state.enemyFormationId
    };
  }

  function restoreCampaignIfNeeded() {
    if (!campaignBackup) return;
    const b = campaignBackup;
    campaignBackup = null;
    state.allies = b.allies;
    state.enemies = b.enemies;
    state.items = b.items;
    state.sp = b.sp;
    state.maxSp = b.maxSp;
    state.formationId = b.formationId;
    state.battleContext = (b.battleContext === 'boss_rush' || b.battleContext === 'daily' || b.battleContext === 'squad_vs') ? 'direct' : b.battleContext;
    state.hasActiveBattle = b.hasActiveBattle;
    state.round = b.round;
    state.activeNodeId = b.activeNodeId;
    state.dualWaveIndex = b.dualWaveIndex;
    state.currentBattleTitle = b.currentBattleTitle;
    state.currentBattleTerrain = b.currentBattleTerrain;
    state.enemyFormationId = b.enemyFormationId;
  }

  function discardCampaignBackup() {
    campaignBackup = null;
  }

  function getBlessingById(id) {
    const raw = (V2_CONFIG.rushBlessings || []).find((b) => b.id === id) || null;
    return raw ? locRushBlessing(raw) : null;
  }

  function getActiveBlessingDefs() {
    return runState.blessings.map(getBlessingById).filter(Boolean);
  }

  function rollDraftChoices(waveNum = runState.wave) {
    const pool = (V2_CONFIG.rushBlessings || []).slice();
    const wk = normalizeWeekKey(runState.weekKey || activeWeekKey || getCurrentWeekKey());
    const rng = mulberry32Rush(hashWeekSeed(`FEIXIN_RUSH_DRAFT_${wk}_W${Math.max(1, waveNum)}`));
    const picked = [];
    while (picked.length < 3 && pool.length > 0) {
      const i = Math.floor(rng() * pool.length);
      picked.push(pool.splice(i, 1)[0].id);
    }
    return picked;
  }

  function persistBestRecord(incRun = false) {
    if (!v2Progress.bossRush || typeof v2Progress.bossRush !== 'object') {
      v2Progress.bossRush = normalizeBossRush(null);
    }
    const rec = v2Progress.bossRush;
    const curWeek = getCurrentWeekKey();
    if (rec.weeklyKey !== curWeek) {
      rec.weeklyKey = curWeek;
      rec.weeklyBest = 0;
    }
    if (runState.clearedWaves > (rec.weeklyBest || 0)) {
      rec.weeklyBest = runState.clearedWaves;
    }
    if (!Array.isArray(rec.unlockedSynergies)) rec.unlockedSynergies = [];
    getActiveSynergies(runState.blessings).forEach((syn) => {
      if (!rec.unlockedSynergies.includes(syn.id)) rec.unlockedSynergies.push(syn.id);
    });
    if (incRun) rec.totalRuns = (rec.totalRuns || 0) + 1;
    if (runState.clearedWaves > (rec.bestStreak || 0)) {
      rec.bestStreak = runState.clearedWaves;
      rec.bestWaveBoss = runState.peakBossName || rec.bestWaveBoss || '';
      rec.bestBlessings = runState.blessings.slice(0, 16);
    } else if (runState.clearedWaves > 0 && runState.clearedWaves === rec.bestStreak && runState.blessings.length > (rec.bestBlessings || []).length) {
      rec.bestBlessings = runState.blessings.slice(0, 16);
    }
    saveV2Meta();
  }

  function destroyDialogSprite() {
    if (dialogSprite) {
      dialogSprite.destroy();
      dialogSprite = null;
    }
  }

  function close() {
    destroyDialogSprite();
    if (DOM.rushDialog && DOM.rushDialog.open) {
      DOM.rushDialog.close();
    }
  }

  function launchWave(waveNum, squad, sp, maxSp, items, extraNotice = '') {
    const { meta, enemies } = buildWaveEnemies(waveNum);
    const weekly = getWeeklyModifier();
    runState.wave = meta.wave;
    runState.lastBossName = meta.base.name;
    runState.draftMode = false;
    const rushMod = getActiveRushModifiers();
    if (rushMod.waveMorale > 0 && Array.isArray(squad)) {
      squad.forEach((u) => { if (u && u.hp > 0) u.morale = clamp(u.morale + rushMod.waveMorale, 0, 100); });
    }
    const weeklyTag = weekly ? `【本週詞條：${weekly.icon}${weekly.name}】` : '';
    startEncounterBattle({
      context: 'boss_rush',
      title: meta.title,
      terrain: meta.base.terrain,
      enemies,
      enemyFormationId: meta.formId,
      customAllies: squad,
      customMaxSp: maxSp,
      customSp: sp,
      customItems: items,
      introLog: `🔥 無盡名將連戰第 ${meta.wave} 波【${meta.base.title}】開戰！${weeklyTag}${extraNotice || '（兵力延續・連破享祝福構築與共鳴！）'}`
    });
  }

  function rollDilemmaEvent(waveNum = runState.wave) {
    const pool = (V2_CONFIG.rushDilemmas || []).filter((d) => d.id !== runState.lastDilemmaId);
    const src = pool.length > 0 ? pool : (V2_CONFIG.rushDilemmas || []);
    if (src.length === 0) return null;
    const wk = normalizeWeekKey(runState.weekKey || activeWeekKey || getCurrentWeekKey());
    const rng = mulberry32Rush(hashWeekSeed(`FEIXIN_RUSH_DILEMMA_${wk}_W${Math.max(1, waveNum)}`));
    const picked = src[Math.floor(rng() * src.length)];
    runState.lastDilemmaId = picked.id;
    return picked;
  }

  function getDilemmaModifiers() {
    return Array.isArray(runState.dilemmaMods) ? runState.dilemmaMods.slice() : [];
  }

  function getResolvedDilemmaTags() {
    if (Array.isArray(runState.dilemmaHistory) && runState.dilemmaHistory.length > 0) {
      return runState.dilemmaHistory.map((h) => {
        const raw = (V2_CONFIG.rushDilemmas || []).find((d) => d.id === h.id);
        const loc = raw ? locRushDilemma(raw) : null;
        if (!loc) return h.fallbackTag || '';
        return h.side === 'B' ? loc.optionB.tag : loc.optionA.tag;
      }).filter(Boolean);
    }
    return Array.isArray(runState.dilemmaTags) ? runState.dilemmaTags.slice() : [];
  }

  function consumeWaveStartPerks() {
    const perks = {
      bondBonus: Number(runState.nextWaveBondBonus) || 0,
      shieldBreak: Number(runState.nextWaveShieldBreak) || 0
    };
    runState.nextWaveBondBonus = 0;
    runState.nextWaveShieldBreak = 0;
    return perks;
  }

  function resolveDilemma(choiceKey) {
    if (!runState.active || !runState.draftMode || !runState.pendingDilemma) return null;
    const ev = locRushDilemma(runState.pendingDilemma);
    const side = (choiceKey === 'B' || choiceKey === 'safe') ? 'B' : 'A';
    const opt = side === 'B' ? ev.optionB : ev.optionA;
    if (!opt) return null;

    runState.pendingDilemma = null;
    if (opt.tag) runState.dilemmaTags.push(opt.tag);
    runState.dilemmaHistory.push({ id: ev.id, side, fallbackTag: opt.tag || '' });
    if (opt.mod && typeof opt.mod === 'object') {
      runState.dilemmaMods.push({ ...opt.mod });
    }
    if (opt.costHpPct) {
      state.allies.forEach((u) => {
        if (u && u.hp > 1) {
          u.hp = Math.max(1, u.hp - Math.round(u.hp * opt.costHpPct));
        }
      });
    }
    if (opt.costSp) {
      state.sp = Math.max(0, state.sp - opt.costSp);
    }
    if (opt.costRationOrSp) {
      if ((state.items.rations || 0) >= (opt.costRationOrSp.rations || 1)) {
        state.items.rations = Math.max(0, (state.items.rations || 0) - (opt.costRationOrSp.rations || 1));
      } else {
        state.sp = Math.max(0, state.sp - (opt.costRationOrSp.sp || 15));
      }
    }
    if (opt.costRationIfAny && (state.items.rations || 0) > 0) {
      state.items.rations = Math.max(0, state.items.rations - opt.costRationIfAny);
    }
    if (opt.maxHpBonus) {
      state.allies.forEach((u) => {
        if (!u) return;
        u.maxHp += opt.maxHpBonus;
        if (u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + opt.maxHpBonus);
      });
    }
    if (opt.revivePct) {
      state.allies.forEach((u) => {
        if (u && u.hp <= 0) u.hp = Math.max(1, Math.round(u.maxHp * opt.revivePct));
      });
    }
    if (opt.healPct) {
      state.allies.forEach((u) => {
        if (u && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * opt.healPct));
      });
    }
    if (opt.moraleGain || opt.moraleDelta) {
      const delta = (opt.moraleGain || 0) + (opt.moraleDelta || 0);
      state.allies.forEach((u) => {
        if (u && u.hp > 0) u.morale = clamp(u.morale + delta, 0, 100);
      });
    }
    if (opt.rationsBonus) {
      state.items.rations = Math.min(12, (state.items.rations || 0) + opt.rationsBonus);
    }
    if (opt.maxSpBonus) {
      state.maxSp += opt.maxSpBonus;
    }
    if (opt.fullSp) {
      state.sp = state.maxSp;
    }
    if (opt.nextWaveBondBonus) {
      runState.nextWaveBondBonus = Math.min(75, (runState.nextWaveBondBonus || 0) + opt.nextWaveBondBonus);
    }
    if (opt.nextWaveShieldBreak) {
      runState.nextWaveShieldBreak = Math.min(2, (runState.nextWaveShieldBreak || 0) + opt.nextWaveShieldBreak);
    }

    const rUi = getRushUiText();
    runState.resolvedDilemmaSummary = `${rUi.dilemmaDone || '✅ 已決斷'}【${opt.label}】：${opt.desc}`;
    if (RetroSFX.isEnabled()) {
      if (opt.key === 'risk') RetroSFX.formation();
      else RetroSFX.heal();
    }
    openBlessingDraft();
    return { eventId: ev.id, choice: opt.key, tag: opt.tag, summary: runState.resolvedDilemmaSummary };
  }

  function startRun(weekKeyInput) {
    closingForTransition = true;
    close();
    closingForTransition = false;
    snapshotCampaignState();
    const wk = normalizeWeekKey(weekKeyInput || activeWeekKey || getCurrentWeekKey());
    activeWeekKey = wk;
    runState.active = true;
    runState.draftMode = false;
    runState.weekKey = wk;
    runState.wave = 1;
    runState.clearedWaves = 0;
    runState.lastBossName = GAUNTLET_BOSSES[0].name;
    runState.peakBossName = '';
    runState.blessings = [];
    runState.draftChoices = [];
    runState.dilemmaMods = [];
    runState.dilemmaTags = [];
    runState.dilemmaHistory = [];
    runState.pendingDilemma = null;
    runState.resolvedDilemmaSummary = '';
    runState.lastDilemmaId = '';
    runState.nextWaveBondBonus = 0;
    runState.nextWaveShieldBreak = 0;
    runState.rivalVerdict = null;
    runState.endedReason = '';
    persistBestRecord(true);
    const squad = buildRushStartSquad();
    launchWave(1, squad, 90, 90, { rations: 4 });
  }

  function onWaveCleared() {
    const clearedWave = runState.wave;
    const meta = getBossMetaForWave(clearedWave);
    runState.clearedWaves = Math.max(runState.clearedWaves, clearedWave);
    runState.peakBossName = meta.base.name;
    runState.draftMode = true;
    runState.draftChoices = rollDraftChoices(clearedWave);
    runState.pendingDilemma = rollDilemmaEvent(clearedWave);
    runState.resolvedDilemmaSummary = '';
    persistBestRecord(false);
    const xpResult = grantPartyXp(30);
    return {
      clearedWave,
      nextWave: clearedWave + 1,
      bossName: meta.base.name,
      xpGained: xpResult.gained,
      xpResult
    };
  }

  function pickBlessing(blessingId) {
    if (!runState.active || !runState.draftMode) return false;
    const def = getBlessingById(blessingId);
    if (!def) return false;

    const beforeSyns = new Set(getActiveSynergies(runState.blessings).map((s) => s.id));
    runState.blessings.push(def.id);
    runState.draftMode = false;
    runState.draftChoices = [];
    runState.pendingDilemma = null;
    const newSyns = getActiveSynergies(runState.blessings).filter((s) => !beforeSyns.has(s.id));

    // 套用即時祝福效果至延續中的飛信隊
    if (def.maxHpBonus) {
      state.allies.forEach((u) => {
        if (!u) return;
        u.maxHp += def.maxHpBonus;
        if (u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + def.maxHpBonus);
      });
    }
    if (def.revivePct) {
      state.allies.forEach((u) => {
        if (u && u.hp <= 0) u.hp = Math.max(1, Math.round(u.maxHp * def.revivePct));
      });
    }
    if (def.healPct) {
      state.allies.forEach((u) => {
        if (u && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * def.healPct));
      });
    }
    if (def.rationsBonus) {
      state.items.rations = Math.min(12, (state.items.rations || 0) + def.rationsBonus);
    }
    if (def.maxSpBonus) {
      state.maxSp += def.maxSpBonus;
    }
    if (def.fullSp) {
      state.sp = state.maxSp;
    }

    // 波間整補：存活將士小幅休整 +18% HP 與 +25 SP
    state.allies.forEach((u) => {
      if (u && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.18));
    });
    const nextSp = Math.min(state.maxSp, state.sp + 25);
    persistBestRecord(false);

    const synNotice = newSyns.length > 0
      ? `✨ 覺醒神裝共鳴【${newSyns.map((s) => `${s.icon}${s.name}`).join('・')}】！`
      : '';
    closingForTransition = true;
    close();
    closingForTransition = false;
    RetroSFX.formation();
    launchWave(runState.wave + 1, state.allies, nextSp, state.maxSp, { ...(state.items || {}) }, synNotice);
    return true;
  }

  function onRunEnded(reason = 'defeat') {
    runState.active = false;
    runState.draftMode = false;
    runState.endedReason = reason;
    const wk = normalizeWeekKey(runState.weekKey || activeWeekKey || getCurrentWeekKey());
    const rival = getRushRivalForWeek(wk);
    const synCount = getActiveSynergies(runState.blessings).length;
    runState.rivalVerdict = rival ? compareAgainstRushRival(runState.clearedWaves || 0, synCount, rival) : null;
    persistBestRecord(false);
  }

  function buildShareText() {
    const rec = v2Progress.bossRush || normalizeBossRush(null);
    const wk = normalizeWeekKey(runState.weekKey || activeWeekKey || getCurrentWeekKey());
    const streak = Math.max(runState.clearedWaves || 0, rec.bestStreak || 0);
    const peak = runState.peakBossName || rec.bestWaveBoss || '縛虎申';
    const weekly = getWeeklyModifier(wk);
    const bIds = runState.blessings.length > 0 ? runState.blessings : (rec.bestBlessings || []);
    const activeSyns = getActiveSynergies(bIds);
    const synStr = activeSyns.length > 0 ? ` [${activeSyns.map((s) => `${s.icon}${s.name}`).join('/')}]` : '';
    const rUi = getRushUiText();
    const bIcons = bIds.map((id) => {
      const d = getBlessingById(id);
      return d ? `${d.icon}${d.name}` : '';
    }).filter(Boolean).slice(0, 6).join('・') || (rUi.resPillNone || '純粹武藝');
    const pkUrl = getRushChallengeUrl(wk, streak > 0 ? { waves: streak, synCount: activeSyns.length } : null);
    const lang = MuseCopy.getLang();
    if (lang === 'en') {
      return `🔥 Hi Shin Tactics · Boss Rush (${wk} ${weekly ? weekly.name : ''})\n🏆 Best Streak: W.${streak} | Peak Boss: ${peak}\n✨ Build: ${bIcons}${synStr}\n👉 Beat my seed: ${pkUrl}`;
    }
    if (lang === 'ja') {
      return `🔥 吞食戦国：飛信伝｜週間名将連戦（${wk} ${weekly ? weekly.name : ''}）\n🏆 最高連破：W.${streak}｜討伐：${peak}\n✨ 祝福構築：${bIcons}${synStr}\n👉 同シード挑戦：${pkUrl}`;
    }
    if (lang === 'ko') {
      return `🔥 비신전｜주간 명장 보스러시 (${wk} ${weekly ? weekly.name : ''})\n🏆 최고 연파: W.${streak} | 최고 토벌: ${peak}\n✨ 축복 구축: ${bIcons}${synStr}\n👉 동일 시드 도전: ${pkUrl}`;
    }
    return `🔥 吞食戰國：飛信傳｜週賽名將連戰（${wk} ${weekly ? `${weekly.icon}${weekly.name}` : ''}）\n🏆 最高連破：W.${streak} 波｜最高討伐：${peak}\n✨ 祝福構築：${bIcons}${synStr}\n👉 同週種子踢館：${pkUrl}`;
  }

  let lobbyTab = 'rush'; // 'rush' | 'six_generals'

  const SIX_GEN_I18N = {
    zh: {
      tabRush: '🔥 週賽連戰 (Lv.5)',
      tabSixGen: '👑 六將討伐 (Lv.10→20)',
      title: '👑 六將終局討伐（真本隊無雙試煉）',
      subUnlocked: '帶上自己真實 Lv.10–20 主力、25 暗寶、雙主槽、轉職技與軍師錦囊直破終局三關！主線兵力零損耗、過關直衝 Lv.20！',
      subLocked: '🔒 通關主線 Ch.8「決戰洛陽」後解鎖！以下可預覽 Lv.12 / Lv.16 / Lv.20 終局三試煉與豐厚軍功。',
      presetLbl: '⚡ 戰前流派：',
      clearedTag: '✓ 已制霸',
      lockedCh8: '🔒 需通關 Ch.8',
      lockedPrev: '🔒 需先破上一試煉',
      fightBtn: '⚔ 出陣討伐',
      rematchBtn: '↻ 再戰刷功',
      xpFirst: '首通',
      xpRepeat: '再戰',
      trials: {
        trial_zhao_heavens: {
          name: '試煉壹・趙三大天聯軍',
          subtitle: '武神龐煖 × 鬼神馬南慈聯手鎮關',
          desc: '沖方陣＋5 層武神護盾硬仗！本隊原等級實戰，首通直送 +1600 EXP 直衝 Lv.12+！'
        },
        trial_coalition_wall: {
          name: '試煉貳・合縱六國重陣',
          subtitle: '楚巨將汗明 × 輪虎 × 吳鳳明聯軍',
          desc: '魚鱗重陣＋6 層巨盾硬仗！善用火攻、軍師錦囊與雙主槽，首通 +2800 EXP 衝刺 Lv.15 飛信軍神光環！'
        },
        trial_supreme_duo: {
          name: '試煉參・天下無雙雙主將',
          subtitle: '天下總帥李牧 × 武神龐煖終極對決',
          desc: '八卦秘陣下李牧（6 盾）× 龐煖（4 盾）雙主將終局考驗！首通 +4600 EXP 登頂 Lv.20 並奪「👑 六將無雙」金印！'
        }
      }
    },
    ja: {
      tabRush: '🔥 週間連戦 (Lv.5)',
      tabSixGen: '👑 六将討伐 (Lv.10→20)',
      title: '👑 六将終局討伐（真・本隊無双試練）',
      subUnlocked: '自分の本隊 Lv.10〜20・25暗宝・主枠2槽・軍師錦嚢で挑む終局三試練！本編無傷で Lv.20 天下無双へ！',
      subLocked: '🔒 本編 Ch.8 洛陽決戦クリアで解放！Lv.12 / Lv.16 / Lv.20 終局三試練のプレビュー。',
      presetLbl: '⚡ 戦前流派：',
      clearedTag: '✓ 制覇済',
      lockedCh8: '🔒 Ch.8 クリア必要',
      lockedPrev: '🔒 前試練クリア必要',
      fightBtn: '⚔ 出陣討伐',
      rematchBtn: '↻ 再戦稼ぎ',
      xpFirst: '初回',
      xpRepeat: '再戦',
      trials: {
        trial_zhao_heavens: {
          name: '試練壱・趙三大天連合',
          subtitle: '武神龐煖 × 鬼神馬南慈',
          desc: '沖方陣＋5層盾の激戦！真の本隊で挑み、初回 +1600 EXP で Lv.12 突破！'
        },
        trial_coalition_wall: {
          name: '試練弐・合従六国重陣',
          subtitle: '楚巨将汗明 × 輪虎 × 呉鳳明',
          desc: '魚鱗重陣＋6層盾！火計と軍師錦嚢で突破し、初回 +2800 EXP で Lv.15 軍神オーラ解放！'
        },
        trial_supreme_duo: {
          name: '試練参・天下無双双主将',
          subtitle: '天下総帥李牧 × 武神龐煖',
          desc: '八卦陣下の李牧(6盾)×龐煖(4盾)終局決戦！初回 +4600 EXP で Lv.20 到達＆称号「👑六将無双」獲得！'
        }
      }
    },
    en: {
      tabRush: '🔥 Weekly Rush (Lv.5)',
      tabSixGen: '👑 Six Generals (Lv.10→20)',
      title: '👑 Six Generals Endgame Trials (True Roster)',
      subUnlocked: 'Deploy your real Lv.10–20 squad, 25 Relics, 2 Master Slots & Stratagems! Zero campaign penalty — climb straight to Lv.20!',
      subLocked: '🔒 Clear Ch.8 Luoyang Finale to unlock these Lv.12 / Lv.16 / Lv.20 true-roster endgame trials.',
      presetLbl: '⚡ Preset:',
      clearedTag: '✓ Cleared',
      lockedCh8: '🔒 Clear Ch.8 First',
      lockedPrev: '🔒 Clear Prev. Trial',
      fightBtn: '⚔ Launch Trial',
      rematchBtn: '↻ Rematch EXP',
      xpFirst: '1st',
      xpRepeat: 'Repeat',
      trials: {
        trial_zhao_heavens: {
          name: 'Trial I · Zhao Three Great Heavens',
          subtitle: 'Bushin Houken × Demon Bananji',
          desc: 'Chongfang wall + 5-layer Bushin shield! True-roster clash awarding +1600 EXP on 1st clear toward Lv.12+.'
        },
        trial_coalition_wall: {
          name: 'Trial II · Coalition Six-State Fortress',
          subtitle: 'Giant Kanmei × Rinko × Gohoumei',
          desc: 'Fish-Scale phalanx + 6-layer shield! Combine Tactics & Stratagems for +2800 EXP toward Lv.15 War God Aura!'
        },
        trial_supreme_duo: {
          name: 'Trial III · Unmatched Dual Commanders',
          subtitle: 'Grand General Riboku × Bushin Houken',
          desc: 'Bagua Array dual-boss climax: Riboku (6 Shields) + Houken (4 Shields)! +4600 EXP to reach Lv.20 & unlock [Six Generals Lord]!'
        }
      }
    },
    ko: {
      tabRush: '🔥 주간 보스러시 (Lv.5)',
      tabSixGen: '👑 육장 토벌 (Lv.10→20)',
      title: '👑 육장 종국 토벌 (진 본대 무쌍 시련)',
      subUnlocked: '실제 Lv.10~20 주력·비보 25개·주슬롯 2개·군사 금낭 총동원! 메인 무손실로 Lv.20 천하무쌍 달성!',
      subLocked: '🔒 메인 Ch.8 낙양 결전 클리어 시 해금! Lv.12 / Lv.16 / Lv.20 종국 3시련 미리보기.',
      presetLbl: '⚡ 전투전 유파:',
      clearedTag: '✓ 제패 완료',
      lockedCh8: '🔒 Ch.8 클리어 필요',
      lockedPrev: '🔒 이전 시련 클리어 필요',
      fightBtn: '⚔ 출진 토벌',
      rematchBtn: '↻ 재전 파밍',
      xpFirst: '최초',
      xpRepeat: '재전',
      trials: {
        trial_zhao_heavens: {
          name: '시련 1 · 조 삼대천 연합',
          subtitle: '무신 방난 × 귀신 마남자',
          desc: '충방진 + 5층 방패 격전! 진 본대 실전, 최초 클리어 +1600 EXP로 Lv.12 돌파!'
        },
        trial_coalition_wall: {
          name: '시련 2 · 합종 육국 중진',
          subtitle: '초 거장 한명 × 윤호 × 오봉명',
          desc: '어린 중진 + 6층 방패! 화공과 군사 금낭으로 돌파해 최초 +2800 EXP, Lv.15 군신 오라 각성!'
        },
        trial_supreme_duo: {
          name: '시련 3 · 천하무쌍 쌍주장',
          subtitle: '천하 총수 이목 × 무신 방난',
          desc: '팔괘진 속 이목(6방패) × 방난(4방패) 종국 결전! 최초 +4600 EXP로 Lv.20 도달 & [육장 무쌍] 칭호 획득!'
        }
      }
    }
  };

  function getSixGeneralsProgress() {
    const trials = GAME_CONFIG.sixGeneralsTrials || [];
    const cleared = Array.isArray(v2Progress.sixGeneralsCleared) ? v2Progress.sixGeneralsCleared.slice() : [];
    const ch8Cleared = CampaignEngine.getProgress('ch8').cleared;
    return {
      ch8Cleared,
      cleared,
      clearedCount: cleared.length,
      totalCount: trials.length
    };
  }

  function startSixGeneralsTrial(trialId) {
    const trials = GAME_CONFIG.sixGeneralsTrials || [];
    const trial = trials.find((t) => t.id === trialId) || trials[0];
    if (!trial) return false;
    const prog = getSixGeneralsProgress();
    if (!prog.ch8Cleared) return false;
    if (trial.requiresTrialId && !prog.cleared.includes(trial.requiresTrialId)) return false;

    closingForTransition = true;
    close();
    closingForTransition = false;
    const enemies = (trial.enemies || []).map((e) => ({
      ...e,
      side: 'enemy',
      hp: e.maxHp,
      isRouting: false,
      isGuarding: false
    }));
    const rankNow = getCurrentRank();
    const formDef = trial.enemyFormationId && ENEMY_FORMATIONS[trial.enemyFormationId] ? ENEMY_FORMATIONS[trial.enemyFormationId] : null;
    startEncounterBattle({
      context: 'six_generals',
      sixGeneralsTrialId: trial.id,
      title: trial.name,
      terrain: trial.terrain || '關隘',
      enemies,
      enemyFormationId: trial.enemyFormationId || null,
      introLog: `👑 六將終局討伐【${trial.name}】開戰！本隊真・Lv.${rankNow.lv} 全暗寶＋雙主槽出擊${formDef ? `（敵布【${formDef.name}】）` : ''}——善用軍師錦囊與本能點火破局！`
    });
    return true;
  }

  function buildModeTabsHtml() {
    const lang = MuseCopy.getLang();
    const sgT = SIX_GEN_I18N[lang] || SIX_GEN_I18N.zh;
    const sgProg = getSixGeneralsProgress();
    return `
      <div class="rush-mode-tabs" id="rush-mode-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${lobbyTab === 'rush'}" class="seg-btn ${lobbyTab === 'rush' ? 'is-active' : ''}" data-rush-tab="rush">${sgT.tabRush}</button>
        <button type="button" role="tab" aria-selected="${lobbyTab === 'six_generals'}" class="seg-btn ${lobbyTab === 'six_generals' ? 'is-active' : ''}" data-rush-tab="six_generals">${sgT.tabSixGen} (${sgProg.clearedCount}/${sgProg.totalCount})</button>
      </div>
    `;
  }

  function bindModeTabs() {
    const tabs = document.getElementById('rush-mode-tabs');
    if (!tabs) return;
    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-rush-tab]');
      if (!btn) return;
      const next = btn.dataset.rushTab === 'six_generals' ? 'six_generals' : 'rush';
      if (next === lobbyTab) return;
      RetroSFX.click();
      lobbyTab = next;
      if (lobbyTab === 'six_generals') renderSixGeneralsLobby();
      else renderLobbyDialog(activeWeekKey);
    });
  }

  function renderSixGeneralsLobby(presetToast = '') {
    if (!DOM.rushDialogBody) return;
    destroyDialogSprite();
    const lang = MuseCopy.getLang();
    const sgT = SIX_GEN_I18N[lang] || SIX_GEN_I18N.zh;
    const prog = getSixGeneralsProgress();
    const rank = getCurrentRank();
    const locRank = getLocRankTitle(rank.lv, rank.title, lang);
    const aura = getEndgameHiShinAura(rank.lv);
    const auraBadge = aura
      ? (aura.tier >= 2
          ? (lang === 'en' ? '👑 Lv.20 Unmatched Aura' : lang === 'ja' ? '👑 Lv.20 天下無双オーラ' : lang === 'ko' ? '👑 Lv.20 천하무쌍 오라' : '👑 Lv.20 天下無雙光環')
          : (lang === 'en' ? '⚡ Lv.15 War God Aura' : lang === 'ja' ? '⚡ Lv.15 飛信軍神オーラ' : lang === 'ko' ? '⚡ Lv.15 비신 군신 오라' : '⚡ Lv.15 飛信軍神光環'))
      : (lang === 'en' ? 'Next Aura: Lv.15' : lang === 'ja' ? '次期オーラ：Lv.15' : lang === 'ko' ? '다음 오라: Lv.15' : '下個光環：Lv.15 飛信軍神');
    const activeStrat = getActiveStrategist();
    const locStrat = getLocStrategist(activeStrat, lang);
    const locSg = (typeof getLocStratagem === 'function') ? getLocStratagem(activeStrat, lang) : null;
    const curPresetId = (typeof getActiveBuildPresetId === 'function') ? getActiveBuildPresetId() : '';
    const trials = GAME_CONFIG.sixGeneralsTrials || [];

    if (DOM.rushDialogTitle) {
      DOM.rushDialogTitle.textContent = sgT.title;
    }

    DOM.rushDialogBody.innerHTML = `
      ${buildModeTabsHtml()}
      <div class="sixgen-hero-banner">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="color:var(--accent-gold);font-size:12px;">Lv.${rank.lv}/${getMaxLevel()} ${locRank} · ${activeStrat.icon}${locStrat.name}${locSg ? ` (${locSg.icon}${locSg.name})` : ''}</strong>
          <span class="hud-tag" style="color:${aura ? '#ffe885' : '#9eefff'};">${auraBadge}</span>
        </div>
        <div style="font-size:10.5px;color:${prog.ch8Cleared ? '#d6f0ff' : '#ffd0be'};margin-top:3px;">${prog.ch8Cleared ? sgT.subUnlocked : sgT.subLocked}</div>
        <div class="boss-preset-strip" id="sixgen-preset-strip" style="margin-top:6px;">
          <span class="boss-preset-lbl">${sgT.presetLbl}</span>
          <div class="boss-preset-btns">
            ${(GAME_CONFIG.buildPresets || []).map((p) => {
              const locP = (typeof getLocBuildPreset === 'function') ? getLocBuildPreset(p, lang) : p;
              return `<button type="button" class="seg-btn boss-preset-btn ${curPresetId === p.id ? 'is-active' : ''}" data-sg-preset="${p.id}" title="${locP.desc}">${locP.shortLabel}</button>`;
            }).join('')}
          </div>
          ${presetToast ? `<div class="boss-preset-toast">${presetToast}</div>` : ''}
        </div>
      </div>

      <div class="sixgen-trial-list" id="sixgen-trial-list">
        ${trials.map((t) => {
          const lt = (sgT.trials && sgT.trials[t.id]) || t;
          const isCleared = prog.cleared.includes(t.id);
          const prevOk = !t.requiresTrialId || prog.cleared.includes(t.requiresTrialId);
          const canLaunch = prog.ch8Cleared && prevOk;
          const btnText = !prog.ch8Cleared
            ? sgT.lockedCh8
            : !prevOk
              ? sgT.lockedPrev
              : isCleared
                ? sgT.rematchBtn
                : sgT.fightBtn;
          const xpTag = isCleared ? `${sgT.xpRepeat} +${t.repeatXp} EXP` : `${sgT.xpFirst} +${t.firstXp} EXP`;
          return `
            <div class="sixgen-trial-card ${isCleared ? 'is-cleared' : ''} ${canLaunch ? '' : 'is-locked'}" data-sixgen-trial="${t.id}">
              <div class="sixgen-trial-head">
                <strong>${t.icon} ${lt.name}</strong>
                <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                  <span class="ch-lv-pill ${rank.lv < t.recLv ? 'is-warn' : ''}">Lv.${t.recLv}</span>
                  <span class="hud-tag" style="color:#a4ffbb;">${xpTag}</span>
                  ${isCleared ? `<span class="hud-tag" style="color:var(--accent-gold);">${sgT.clearedTag}</span>` : ''}
                </div>
              </div>
              <div class="sixgen-trial-sub">${lt.subtitle}</div>
              <div class="sixgen-trial-desc">${lt.desc}</div>
              <div style="display:flex;justify-content:flex-end;margin-top:4px;">
                <button type="button" class="seg-btn ${canLaunch ? 'is-active' : ''}" data-launch-sixgen="${t.id}" ${canLaunch ? '' : 'disabled'}>${btnText}</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    `;

    bindModeTabs();
    const presetBar = document.getElementById('sixgen-preset-strip');
    if (presetBar) {
      presetBar.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-sg-preset]');
        if (!btn || typeof applyQuickBuildPreset !== 'function') return;
        const res = applyQuickBuildPreset(btn.dataset.sgPreset);
        if (res && res.ok) {
          RetroSFX.formation();
          renderSixGeneralsLobby(res.msg);
        }
      });
    }
    const trialList = document.getElementById('sixgen-trial-list');
    if (trialList) {
      trialList.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-launch-sixgen]');
        if (!btn || btn.disabled) return;
        RetroSFX.click();
        startSixGeneralsTrial(btn.dataset.launchSixgen);
      });
    }
  }

  function renderLobbyDialog(weekKeyInput) {
    if (!DOM.rushDialogBody) return;
    destroyDialogSprite();
    const deepT = getDeepText();
    const rUi = getRushUiText();
    const rec = v2Progress.bossRush || normalizeBossRush(null);
    const w1 = getBossMetaForWave(1);
    const weekKey = normalizeWeekKey(weekKeyInput || activeWeekKey || getCurrentWeekKey());
    activeWeekKey = weekKey;
    const weekly = getWeeklyModifier(weekKey);
    const weeklyBest = rec.weeklyKey === weekKey ? (rec.weeklyBest || 0) : 0;
    const bestDefs = (rec.bestBlessings || []).map(getBlessingById).filter(Boolean);
    const unlockedSynSet = new Set(Array.isArray(rec.unlockedSynergies) ? rec.unlockedSynergies : []);
    const allSyns = (V2_CONFIG.rushSynergies || []).map((s) => locRushSynergy(s));
    const rival = getRushRivalForWeek(weekKey);
    const rivalBannerHtml = formatRushRivalBannerHtml(rival, weeklyBest);

    if (DOM.rushDialogTitle) {
      DOM.rushDialogTitle.textContent = deepT.rushTitle || '🔥 無盡名將車輪戰';
    }

    DOM.rushDialogBody.innerHTML = `
      ${buildModeTabsHtml()}
      ${rivalBannerHtml}
      ${weekly ? `
      <div class="rush-weekly-banner" id="rush-weekly-banner">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="color:var(--accent-cyan);">📅 ${rUi.seasonLabel || '賽季'} ${weekKey}｜${weekly.icon} ${weekly.name}</strong>
          <span class="hud-tag">${rUi.weekBest || '本週最高'} W.${weeklyBest}</span>
        </div>
        <div style="color:#d6f0ff;">${rUi.modLabel || '詞條'}：${weekly.desc}</div>
      </div>` : ''}

      <div class="rush-wave-banner">
        <div class="daily-boss-slot" id="rush-boss-slot"></div>
        <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <strong style="font-size:12.5px;color:var(--accent-gold);">${rUi.lobbySub || '八大名將無盡車輪戰（Roguelite 週賽同種子）'}</strong>
            <span class="hud-tag">BEST W.${rec.bestStreak || 0}</span>
          </div>
          <div style="font-size:10px;color:#ffd0be;">
            縛虎申 → 趙莊 → 輪虎 → 汗明 → 堯雲 → 馬南慈 → 龐煖 → 李牧 → ∞
          </div>
          <div style="font-size:9.5px;color:#b8f0d8;">
            ${rUi.lobbyRules || '⚖ 統一 Lv.5 精銳武裝起跑・週賽同種子祝福＆抉擇・雙祝福湊對即觸發「神裝共鳴」・主線存檔零污染！'}
          </div>
        </div>
      </div>

      <div class="daily-mod-box" style="padding:7px 9px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="font-size:11px;color:#ffab85;">${rUi.codexHead || '🏆 歷史戰績＆神裝共鳴圖鑑'} (${unlockedSynSet.size}/${allSyns.length})</strong>
          <span style="font-size:10px;color:var(--accent-gold);">${rUi.runsLabel || '累計'} ${rec.totalRuns || 0}${rUi.runsUnit || ''}｜${rUi.peakLabel || '討伐'} ${rec.bestWaveBoss || (rUi.noneYet || '尚無')}</span>
        </div>
        <div class="rush-codex-grid" id="rush-synergy-codex">
          ${allSyns.map((syn) => {
            const isOpen = unlockedSynSet.has(syn.id);
            return `
              <div class="rush-codex-item ${isOpen ? 'is-unlocked' : ''}" data-synergy-id="${syn.id}">
                <div class="rush-codex-head">
                  <span>${syn.icon} ${syn.name}</span>
                  <span>${isOpen ? (rUi.unlocked || '✓ 已解鎖') : (rUi.locked || '◇ 未解鎖')}</span>
                </div>
                <div class="rush-codex-desc">${syn.reqLabel}：${syn.desc}</div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="rush-active-tags" style="margin-top:4px;">
          ${bestDefs.length > 0
            ? bestDefs.slice(0, 6).map((b) => `<span class="rush-tag-pill">${b.icon}${b.name}</span>`).join('')
            : `<span style="font-size:9.5px;color:var(--text-dim);">${rUi.noBuildYet || '尚未留下祝福構築紀錄，立即挑戰第 1 波解鎖神裝共鳴！'}</span>`}
        </div>
      </div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button type="button" class="title-btn is-rush-cta" id="btn-rush-start" style="flex:1.35;min-height:36px;">
          ${rUi.btnStart || '🔥 開始週賽連戰 (W.1)'}
        </button>
        <button type="button" class="title-mini-btn is-codex" id="btn-rush-cert" style="flex:0.85;min-height:36px;">
          ${rUi.btnCert || '📸 連戰證書'}
        </button>
        <button type="button" class="title-mini-btn" id="btn-rush-copy" style="flex:0.8;min-height:36px;">
          ${rUi.btnCopy || '📋 複製約戰碼'}
        </button>
      </div>
      <div id="rush-dialog-status" style="font-size:10px;color:var(--text-dim);text-align:center;">
        ${rUi.lobbyTip || '全球同週抽到相同祝福與波間抉擇，複製連結即可發起週賽踢館！'}
      </div>
    `;

    const slot = document.getElementById('rush-boss-slot');
    if (slot) {
      slot.style.borderColor = '#ff6b4a';
      slot.style.background = w1.sig.slotBg || 'rgba(18, 8, 12, 0.85)';
      const preset = getBossVoxelPreset(w1.sig);
      dialogSprite = new ShinVoxelSprite(slot, {
        characterId: preset.id,
        preset,
        size: 64,
        autoSize: false,
        variant: 'bust',
        supersample: 1.25,
        maxScale: 1.75,
        maxBackingPx: 112,
        fpsLimit: 12
      });
    }

    bindModeTabs();
    const btnStart = document.getElementById('btn-rush-start');
    if (btnStart) btnStart.addEventListener('click', () => { RetroSFX.click(); startRun(weekKey); });

    const btnCert = document.getElementById('btn-rush-cert');
    if (btnCert) {
      btnCert.addEventListener('click', () => {
        RetroSFX.click();
        close();
        ShareCard.open({ mode: 'boss_rush' });
      });
    }

    const btnCopy = document.getElementById('btn-rush-copy');
    const statusEl = document.getElementById('rush-dialog-status');
    if (btnCopy) {
      btnCopy.addEventListener('click', async () => {
        RetroSFX.click();
        const ok = await ShareCard.copyTextSafe(buildShareText());
        if (statusEl) {
          statusEl.style.color = ok ? 'var(--accent-green)' : 'var(--accent-gold)';
          statusEl.textContent = ok
            ? (rUi.copyOk || '✅ 已複製週賽連戰戰報與 ?rush= 踢館連結，快貼給好友 PK！')
            : (rUi.copyFallback || 'ℹ 可按「📸 連戰證書」下載圖片分享！');
        }
      });
    }
  }

  function openBlessingDraft() {
    if (!DOM.rushDialogBody) return;
    destroyDialogSprite();
    const rUi = getRushUiText();
    const nextMeta = getBossMetaForWave(runState.wave + 1);
    const choices = runState.draftChoices.map(getBlessingById).filter(Boolean);
    const activeDefs = getActiveBlessingDefs();
    const activeSyns = getActiveSynergies(runState.blessings);
    const activeSynIds = new Set(activeSyns.map((s) => s.id));
    const aliveCnt = getLiving(state.allies).length;

    if (DOM.rushDialogTitle) {
      DOM.rushDialogTitle.textContent = (rUi.draftTitle || '🔥 第 {w} 波突破！擇 1 項戰場祝福').replace('{w}', String(runState.clearedWaves));
    }

    const pendingEv = runState.pendingDilemma ? locRushDilemma(runState.pendingDilemma) : null;
    const dilemmaHtml = pendingEv
      ? `
        <div class="rush-dilemma-box" id="rush-dilemma-box" data-dilemma-id="${pendingEv.id}">
          <div class="rush-dilemma-head">
            <span>${pendingEv.icon} ${rUi.dilemmaHead || '波間軍情抉擇：'}${pendingEv.title}</span>
            <span class="hud-tag">${rUi.dilemmaBadge || '2 選 1 戰術事件'}</span>
          </div>
          <div class="rush-dilemma-desc">${pendingEv.desc}</div>
          <div class="rush-dilemma-actions">
            <button type="button" class="rush-dilemma-btn is-risk" data-dilemma-choice="A">
              <strong>${pendingEv.optionA.label}</strong>
              <span>${pendingEv.optionA.desc}</span>
            </button>
            <button type="button" class="rush-dilemma-btn is-safe" data-dilemma-choice="B">
              <strong>${pendingEv.optionB.label}</strong>
              <span>${pendingEv.optionB.desc}</span>
            </button>
          </div>
        </div>
      `
      : (runState.resolvedDilemmaSummary
          ? `<div class="rush-dilemma-done" id="rush-dilemma-done">${runState.resolvedDilemmaSummary}</div>`
          : '');

    DOM.rushDialogBody.innerHTML = `
      <div class="rush-wave-banner">
        <div class="daily-boss-slot" id="rush-next-boss-slot"></div>
        <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <strong style="font-size:12.5px;color:var(--accent-gold);">${rUi.nextWave || '下一波'} W.${nextMeta.wave}：${nextMeta.base.title}</strong>
            <span class="hud-tag">${nextMeta.sig.cornerTag}</span>
          </div>
          <div style="font-size:10.5px;color:#ffd0be;">
            ${nextMeta.base.terrain}｜${nextMeta.enemyFormation ? nextMeta.enemyFormation.name : '—'}｜${aliveCnt}/${state.allies.length}・SP ${state.sp}/${state.maxSp}・🍙×${state.items.rations || 0}
          </div>
          <div class="rush-active-tags">
            ${activeSyns.map((s) => `<span class="rush-synergy-pill">✨${s.icon}${s.name}</span>`).join('')}
            ${activeDefs.length > 0
              ? activeDefs.map((b) => `<span class="rush-tag-pill">${b.icon}${b.name}</span>`).join('')
              : '<span style="font-size:9.5px;color:#b8f0d8;">+18% HP · +25 SP</span>'}
          </div>
        </div>
      </div>

      ${dilemmaHtml}

      <div class="rush-blessing-grid" id="rush-blessing-grid">
        ${choices.map((b, idx) => {
          const unlockedByPick = getActiveSynergies([...runState.blessings, b.id]).filter((s) => !activeSynIds.has(s.id));
          return `
          <button type="button" class="rush-blessing-card" data-blessing-id="${b.id}">
            <span class="rush-blessing-head">
              <span>${b.icon} ${b.name}<span class="kbd-hint">${idx + 1}</span></span>
              <span class="hud-tag">${unlockedByPick.length > 0 ? `${rUi.synergyTrigger || '✨觸發'}【${unlockedByPick[0].name}】` : (rUi.pickBtn || '擇此出擊')}</span>
            </span>
            <span class="rush-blessing-desc">${b.desc}${unlockedByPick.length > 0 ? `｜${rUi.synergyDescPrefix || '✨共鳴：'}${unlockedByPick[0].desc}` : ''}</span>
          </button>
        `;
        }).join('')}
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="title-mini-btn" id="btn-rush-cashout" style="flex:1;min-height:34px;">
          ${rUi.cashoutBtn || '🚪 見好就收・結算撤離'} (W.${runState.clearedWaves})
        </button>
      </div>
    `;

    const slot = document.getElementById('rush-next-boss-slot');
    if (slot) {
      slot.style.borderColor = nextMeta.sig.frameColor || '#ff6b4a';
      slot.style.background = nextMeta.sig.slotBg || 'rgba(18, 8, 12, 0.85)';
      const preset = getBossVoxelPreset(nextMeta.sig);
      dialogSprite = new ShinVoxelSprite(slot, {
        characterId: preset.id,
        preset,
        size: 64,
        autoSize: false,
        variant: 'bust',
        supersample: 1.25,
        maxScale: 1.75,
        maxBackingPx: 112,
        fpsLimit: 12
      });
    }

    const dilemmaBox = document.getElementById('rush-dilemma-box');
    if (dilemmaBox) {
      dilemmaBox.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-dilemma-choice]');
        if (!btn) return;
        RetroSFX.click();
        resolveDilemma(btn.dataset.dilemmaChoice);
      });
    }

    const grid = document.getElementById('rush-blessing-grid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.rush-blessing-card');
        if (!card || !card.dataset.blessingId) return;
        RetroSFX.click();
        pickBlessing(card.dataset.blessingId);
      });
    }

    const btnCashout = document.getElementById('btn-rush-cashout');
    if (btnCashout) {
      btnCashout.addEventListener('click', () => {
        RetroSFX.click();
        onRunEnded('retreat');
        closingForTransition = true;
        close();
        closingForTransition = false;
        showResultOverlay(true);
      });
    }

    if (DOM.rushDialog && !DOM.rushDialog.open) {
      DOM.rushDialog.returnValue = '';
      DOM.rushDialog.showModal();
    }
  }

  function open(weekKeyInput, tabMode = null) {
    if (tabMode === 'six_generals' || tabMode === 'rush') {
      lobbyTab = tabMode;
    } else if (weekKeyInput) {
      lobbyTab = 'rush';
    }
    if (lobbyTab === 'six_generals') renderSixGeneralsLobby();
    else renderLobbyDialog(weekKeyInput);
    if (DOM.rushDialog && !DOM.rushDialog.open) {
      DOM.rushDialog.returnValue = '';
      DOM.rushDialog.showModal();
    }
  }

  if (DOM.rushDialog) {
    DOM.rushDialog.addEventListener('close', () => {
      destroyDialogSprite();
      if (!closingForTransition && runState.active && runState.draftMode) {
        onRunEnded('retreat');
        showResultOverlay(true);
      }
    });
  }

  return {
    open,
    close,
    startRun,
    startSixGeneralsTrial,
    getSixGeneralsProgress,
    pickBlessing,
    resolveDilemma,
    getDilemmaModifiers,
    getResolvedDilemmaTags,
    consumeWaveStartPerks,
    onWaveCleared,
    openBlessingDraft,
    onRunEnded,
    getActiveBlessingDefs,
    getActiveSynergies,
    getCurrentWeekKey,
    getUrlRushKey,
    getUrlRushRival,
    setActiveRushRival,
    getActiveRushRival: () => activeRushRival,
    getRushChallengeUrl,
    formatRivalVerdictHtml,
    getWeeklyModifier,
    getBossMetaForWave,
    getRunState: () => ({
      ...runState,
      blessings: runState.blessings.slice(),
      draftChoices: runState.draftChoices.slice(),
      dilemmaTags: getResolvedDilemmaTags()
    }),
    buildShareText,
    restoreCampaignIfNeeded,
    discardCampaignBackup
  };
})();

/* =======================================================================
   十之九、提案 F：桌機目標循環＋事件驅動 GamepadHub（無連線零輪詢）
   ======================================================================= */
function cycleLockedTarget(dir = 1) {
  if (state.gamePhase !== 'battle' || state.phase !== 'player' || state.isResolving || duelState.active) return null;
  const living = getLiving(state.enemies);
  if (living.length === 0) return null;
  const curIdx = living.findIndex((e) => e.id === state.lockedTargetId);
  const step = dir < 0 ? -1 : 1;
  const nextIdx = curIdx === -1 ? 0 : (curIdx + step + living.length) % living.length;
  const next = living[nextIdx];
  state.lockedTargetId = next.id;
  RetroSFX.target();
  BattleTutorial.onTargetSelected();
  renderUnitsStateOnly();
  updateHeaderAndHints();
  updateCommandButtons();
  return next;
}

const GamepadHub = (() => {
  let rafId = null;
  let connectedCount = 0;
  let lastButton = -1;
  const prevPressed = new Map();
  const heldMapDirs = new Set();

  function syncConnectedCount() {
    if (!navigator.getGamepads) { connectedCount = 0; return 0; }
    const pads = navigator.getGamepads() || [];
    let cnt = 0;
    for (let i = 0; i < pads.length; i += 1) {
      if (pads[i] && pads[i].connected) cnt += 1;
    }
    connectedCount = cnt;
    return cnt;
  }

  function clearMapPadDirs() {
    heldMapDirs.forEach((d) => mapRuntime.dpadDirs.delete(d));
    heldMapDirs.clear();
  }

  function handleButtonPress(btnIdx) {
    lastButton = btnIdx;
    if (FCDialogue.isOpen()) {
      if (btnIdx === 0 || btnIdx === 9) FCDialogue.advance();
      return;
    }
    if (duelState.active && DOM.duelDialog && DOM.duelDialog.open) {
      if (duelState.finished && (btnIdx === 0 || btnIdx === 9)) {
        RetroSFX.click();
        settleAndCloseDuel();
        return;
      }
      if (duelState.mode === 'pvp' && duelState.pvpStage === 'pass' && btnIdx === 0 && DOM.btnDuelPassReady) {
        DOM.btnDuelPassReady.click();
        return;
      }
      if (btnIdx === 2) handleDuelMove('heavy');
      else if (btnIdx === 1 || btnIdx === 6) handleDuelMove('guard');
      else if (btnIdx === 3) handleDuelMove('thrust');
      return;
    }
    if (document.querySelector('dialog[open]')) {
      if (btnIdx === 1) {
        const dlg = document.querySelector('dialog[open]');
        if (dlg && dlg !== DOM.duelDialog) dlg.close();
      }
      return;
    }
    if (state.gamePhase !== 'battle' || !DOM.resultOverlay.classList.contains('hidden')) return;

    if (state.openDrawer) {
      if (btnIdx === 1) {
        closeDrawer(true);
        return;
      }
      if (btnIdx === 0) {
        const firstOpt = DOM.drawerBody && DOM.drawerBody.querySelector('.drawer-option:not([disabled])');
        if (firstOpt) firstOpt.click();
      }
      return;
    }

    if (state.phase !== 'player' || state.isResolving) return;
    if (btnIdx === 0) handleSingleAttack();
    else if (btnIdx === 1) handleAllyGuard();
    else if (btnIdx === 2) openDrawer('tactics');
    else if (btnIdx === 3 && state.allOutCooldown === 0) handleAllOutAttack();
    else if (btnIdx === 4) cycleLockedTarget(-1);
    else if (btnIdx === 5) cycleLockedTarget(1);
    else if (btnIdx === 6) {
      const a = getActiveAlly();
      if (a) toggleAllyLinePos(a.id);
    } else if (btnIdx === 7) openDrawer('formation');
    else if (btnIdx === 8 && DOM.btnSpeedToggle) DOM.btnSpeedToggle.click();
    else if (btnIdx === 9 && DOM.btnAutoToggle) DOM.btnAutoToggle.click();
  }

  function pollFrame() {
    if (document.hidden || syncConnectedCount() <= 0) {
      stopPolling();
      return;
    }
    const pads = navigator.getGamepads() || [];
    const nextMapDirs = new Set();

    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      if (!p || !p.connected || !Array.isArray(p.buttons)) continue;
      const prev = prevPressed.get(p.index) || [];
      const curr = p.buttons.map((b) => Boolean(b && b.pressed));
      for (let b = 0; b < curr.length; b += 1) {
        if (curr[b] && !prev[b]) {
          if (b >= 12 && b <= 15 && state.gamePhase === 'battle' && !state.openDrawer && !duelState.active) {
            if (b === 12 || b === 14) cycleLockedTarget(-1);
            else cycleLockedTarget(1);
          } else if (b < 12) {
            handleButtonPress(b);
          }
        }
      }
      prevPressed.set(p.index, curr);

      if (state.gamePhase === 'map') {
        if (curr[12] || (p.axes && p.axes[1] < -0.5)) nextMapDirs.add('up');
        if (curr[13] || (p.axes && p.axes[1] > 0.5)) nextMapDirs.add('down');
        if (curr[14] || (p.axes && p.axes[0] < -0.5)) nextMapDirs.add('left');
        if (curr[15] || (p.axes && p.axes[0] > 0.5)) nextMapDirs.add('right');
      }
    }

    if (state.gamePhase === 'map') {
      heldMapDirs.forEach((d) => { if (!nextMapDirs.has(d)) mapRuntime.dpadDirs.delete(d); });
      nextMapDirs.forEach((d) => { mapRuntime.dpadDirs.add(d); });
      heldMapDirs.clear();
      nextMapDirs.forEach((d) => heldMapDirs.add(d));
    } else if (heldMapDirs.size > 0) {
      clearMapPadDirs();
    }

    rafId = requestAnimationFrame(pollFrame);
  }

  function startPolling() {
    if (rafId !== null || document.hidden || syncConnectedCount() <= 0) return;
    rafId = requestAnimationFrame(pollFrame);
  }

  function stopPolling() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearMapPadDirs();
  }

  function triggerRumble(durationMs = 80, strongMagnitude = 0.35, weakMagnitude = 0.2) {
    if (!v2Prefs.haptics || prefersReducedMotion() || document.hidden || connectedCount <= 0 || !navigator.getGamepads) return;
    try {
      const pads = navigator.getGamepads() || [];
      for (let i = 0; i < pads.length; i += 1) {
        const p = pads[i];
        if (p && p.connected && p.vibrationActuator && typeof p.vibrationActuator.playEffect === 'function') {
          p.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: durationMs,
            weakMagnitude,
            strongMagnitude
          }).catch(() => {});
        }
      }
    } catch (_) {}
  }

  window.addEventListener('gamepadconnected', () => {
    syncConnectedCount();
    startPolling();
  });
  window.addEventListener('gamepaddisconnected', (e) => {
    if (e && e.gamepad) prevPressed.delete(e.gamepad.index);
    if (syncConnectedCount() <= 0) stopPolling();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPolling();
    else if (syncConnectedCount() > 0) startPolling();
  });

  if (syncConnectedCount() > 0 && !document.hidden) {
    startPolling();
  }

  return {
    simulateButton: (btnIdx) => handleButtonPress(Number(btnIdx)),
    triggerRumble,
    getStatus: () => ({ connectedCount, polling: rafId !== null, lastButton })
  };
})();

/* =======================================================================
   十之十、輕量戰場天氣與突發軍情系統 MVP（僅記憶體，零存檔鍵膨脹）
   ======================================================================= */
const WeatherAndEvents = (() => {
  const WEATHER_IDS = ['clear', 'rain', 'fog', 'gale'];
  let lastBattleEventId = '';
  let lastMapEventId = '';

  function getWeather(id = state.weatherId) {
    const map = V2_CONFIG.weathers || {};
    return map[id] || map.clear || {
      id: 'clear', icon: '☀', labels: { zh: '晴', ja: '晴', en: 'Clear', ko: '맑음' },
      desc: '天清氣朗', fireMult: 1, healMult: 1, tacticMult: 1, chargeChanceBonus: 0, critDmgBonus: 0, extraFireBreak: 0, extraDispelBreak: 0
    };
  }

  function getDefaultWeatherForBattle(context) {
    if (context === 'boss_rush' && typeof BossRushEngine !== 'undefined') {
      const w = BossRushEngine.getRunState().wave || 1;
      return ['clear', 'fog', 'rain', 'gale'][(w - 1) % 4];
    }
    if (context === 'daily' && state.dailyTrialDateKey) {
      let h = 0;
      const s = String(state.dailyTrialDateKey);
      for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return WEATHER_IDS[h % WEATHER_IDS.length];
    }
    if (context === 'squad_vs' && state.squadChallengeCode) {
      let h = 0;
      const s = String(state.squadChallengeCode);
      for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return WEATHER_IDS[h % WEATHER_IDS.length];
    }
    const ch = CampaignEngine.getActiveChapter();
    const presets = V2_CONFIG.chapterDefaultWeather || {};
    return (ch && presets[ch.id]) ? presets[ch.id] : 'clear';
  }

  function setWeather(weatherId, announce = true) {
    const w = getWeather(weatherId);
    state.weatherId = w.id;
    if (DOM.battleWeatherFx) DOM.battleWeatherFx.dataset.weather = w.id;
    if (DOM.hudTerrain) DOM.hudTerrain.dataset.weather = w.id;
    if (announce && state.gamePhase === 'battle') {
      const labelZh = (w.labels && w.labels.zh) || w.id;
      addLog(`🌦 戰場天象變化：【${w.icon} ${labelZh}】— ${w.desc}`, 'sys');
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakWeather(w);
      updateHeaderAndHints();
    }
    return w;
  }

  function maybeShiftWeatherOnNewRound() {
    if (state.gamePhase !== 'battle' || state.round < 2) return null;
    if (Math.random() >= 0.22) return null;
    const candidates = WEATHER_IDS.filter((id) => id !== state.weatherId);
    const nextId = candidates[Math.floor(Math.random() * candidates.length)] || 'clear';
    return setWeather(nextId, true);
  }

  function triggerBattleEvent(eventId) {
    if (state.gamePhase !== 'battle') return null;
    if (eventId === 'morale_surge') {
      state.battleEventTriggered = true;
      lastBattleEventId = 'morale_surge';
      getLiving(state.allies).forEach((u) => adjustMorale(u, 12));
      addLog('⚡ 突發軍情【士氣爆發】：前線戰鼓大作，全軍士氣 +12！', 'crit');
      RetroSFX.formation();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('morale_surge', '飛信隊');
      renderAll();
      return { id: 'morale_surge', label: '士氣爆發' };
    }
    if (eventId === 'supply_disrupted') {
      state.battleEventTriggered = true;
      lastBattleEventId = 'supply_disrupted';
      state.rationsBlockedRound = state.round;
      addLog('⚠ 突發軍情【糧道受阻】：敵游騎襲擾輜重，本回合暫停使用軍糧（下回合自動恢復）！', 'enemy');
      RetroSFX.debuff();
      if (typeof VoiceAnnouncer !== 'undefined') VoiceAnnouncer.speakAction('supply_disrupted', '');
      renderAll();
      return { id: 'supply_disrupted', label: '糧道受阻' };
    }
    return null;
  }

  function maybeTriggerBattleEvent() {
    if (state.gamePhase !== 'battle' || state.round < 2 || state.battleEventTriggered) return null;
    if (Math.random() >= 0.24) return null;
    return triggerBattleEvent(Math.random() < 0.5 ? 'morale_surge' : 'supply_disrupted');
  }

  function triggerMapEvent(eventId) {
    if (state.gamePhase !== 'map') return null;
    const ch = CampaignEngine.getActiveChapter();
    if (eventId === 'intercept_courier') {
      lastMapEventId = 'intercept_courier';
      const missingRelics = getRelicCatalog().filter((r) => ch && r.chapterId === ch.id && !r.found);
      let bannerText = '';
      if (missingRelics.length > 0) {
        const pick = missingRelics[0];
        bannerText = `📜 截獲敵信使！情報顯示【${pick.name}】線索：${pick.hint}`;
      } else {
        const nextNode = ch ? CampaignEngine.getNextNode(ch.id) : null;
        const ef = nextNode && nextNode.enemyFormationId ? ENEMY_FORMATIONS[nextNode.enemyFormationId] : null;
        bannerText = ef
          ? `📜 截獲敵信使！前方【${nextNode.label}】正布【${ef.name}】— ${ef.counterHint}`
          : `📜 截獲敵信使！探得【${ch ? ch.mapTitle : '戰區'}】敵軍防務動向，我軍士氣 +4！`;
        if (!ef) getLiving(state.allies).forEach((u) => adjustMorale(u, 4));
      }
      RetroSFX.letter();
      MapExplorer.showBanner(bannerText, 2700);
      return { id: 'intercept_courier', label: '截獲信使', text: bannerText };
    }
    if (eventId === 'refugee_rations') {
      lastMapEventId = 'refugee_rations';
      let healedCount = 0;
      getLiving(state.allies).forEach((u) => {
        const add = Math.max(15, Math.round(u.maxHp * 0.12));
        if (u.hp < u.maxHp) {
          u.hp = Math.min(u.maxHp, u.hp + add);
          healedCount += 1;
        }
      });
      const cap = getBaseRationsLimit();
      const curR = Math.max(0, Math.floor(Number(state.items.rations) || 0));
      const gotRation = curR < cap;
      if (gotRation) {
        state.items.rations = Math.min(cap, curR + 1);
      } else {
        getLiving(state.allies).forEach((u) => adjustMorale(u, 4));
      }
      const nowR = state.items.rations || 0;
      const bannerText = healedCount > 0
        ? `🌾 流民贈糧！存活將士回復 12% 兵力${gotRation ? `，獲贈軍糧 +1（${nowR}/${cap}）` : `（軍糧已滿 ${nowR}/${cap}，改振全軍士氣 +4）`}`
        : `🌾 流民贈糧！百姓夾道相迎${gotRation ? `，獲贈軍糧 +1（${nowR}/${cap}）` : `（軍糧已滿 ${nowR}/${cap}，全軍士氣 +4）`}！`;
      RetroSFX.heal();
      MapExplorer.syncMapUi(true);
      MapExplorer.showBanner(bannerText, 3600);
      return { id: 'refugee_rations', label: '流民贈糧', text: bannerText };
    }
    return null;
  }

  function maybeTriggerMapEvent(nowMs = performance.now()) {
    if (state.gamePhase !== 'map') return null;
    mapRuntime.fieldEventSteps = (mapRuntime.fieldEventSteps || 0) + 1;
    const lastMs = mapRuntime.lastFieldEventMs || 0;
    if (mapRuntime.fieldEventSteps < 16 || nowMs - lastMs < 14000) return null;
    if (Math.random() >= 0.14) return null;
    mapRuntime.fieldEventSteps = 0;
    mapRuntime.lastFieldEventMs = nowMs;
    const anyHurt = getLiving(state.allies).some((u) => u.hp < u.maxHp * 0.92);
    const pick = anyHurt ? 'refugee_rations' : (Math.random() < 0.5 ? 'intercept_courier' : 'refugee_rations');
    return triggerMapEvent(pick);
  }

  return {
    WEATHER_IDS,
    getWeather,
    getDefaultWeatherForBattle,
    setWeather,
    maybeShiftWeatherOnNewRound,
    triggerBattleEvent,
    maybeTriggerBattleEvent,
    triggerMapEvent,
    maybeTriggerMapEvent,
    getState: () => ({
      weatherId: state.weatherId,
      battleEventTriggered: state.battleEventTriggered,
      rationsBlockedRound: state.rationsBlockedRound,
      lastBattleEventId,
      lastMapEventId
    })
  };
})();

/* =======================================================================
   十之十一、提案 H＋v56：四語親子語音播報（Web Speech API，桌機 Chrome 強化＋靜音／切背景零排程）
   ======================================================================= */
const VoiceAnnouncer = (() => {
  const LANG_BCP47 = { zh: 'zh-TW', ja: 'ja-JP', en: 'en-US', ko: 'ko-KR' };
  const VOICE_PREFIX_PREF = {
    zh: ['zh-tw', 'zh-hant', 'zh-hk', 'zh-cn', 'zh'],
    ja: ['ja-jp', 'ja'],
    en: ['en-us', 'en-gb', 'en'],
    ko: ['ko-kr', 'ko']
  };
  let lastSpokenAt = 0;
  let lastSpokenText = '';
  let lastBlockedReason = '';
  let lastErrorCode = '';
  let lastVoiceName = '';
  let lastStartedOk = false;
  let lastUsedRemoteVoice = false; // v57：Chrome 135+ 雲端語音常不觸發 onend，下一句前固定先 cancel 防卡死
  let spokenCount = 0;
  let mutedBlockedCount = 0;
  let activeUtter = null;          // v56：保留模組層強參考，防止桌機 Chrome V8 GC 提前回收 utterance 吞音
  let pendingSpeakTimer = null;    // v56：cancel() 後短延遲再 speak()，避免桌機 Chrome 同期清掉新語音
  let cachedVoices = [];
  let voicesListenerBound = false;
  let remoteFallbackUnpinned = false;
  let onStateChangeCb = null;

  function isDesktopChrome() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    return /Chrome\//i.test(ua) && !/Edg\//i.test(ua) && !/OPR\//i.test(ua) && !/Android/i.test(ua);
  }

  function getSynth() {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      return null;
    }
    return window.speechSynthesis;
  }

  function notifyUiChange() {
    if (typeof onStateChangeCb === 'function') {
      try { onStateChangeCb(); } catch (_) {}
    }
  }

  function normTag(tag) {
    return String(tag || '').trim().toLowerCase().replace(/_/g, '-');
  }

  function refreshVoices(bindListener = false) {
    const synth = getSynth();
    if (!synth) return [];
    if (bindListener && !voicesListenerBound) {
      voicesListenerBound = true;
      const handleChanged = () => {
        try {
          const list = synth.getVoices();
          if (Array.isArray(list)) cachedVoices = list;
        } catch (_) {}
        notifyUiChange();
      };
      try {
        if (typeof synth.addEventListener === 'function') {
          synth.addEventListener('voiceschanged', handleChanged);
        } else if ('onvoiceschanged' in synth) {
          synth.onvoiceschanged = handleChanged;
        }
      } catch (_) {}
    }
    try {
      const list = synth.getVoices();
      if (Array.isArray(list) && list.length > 0) cachedVoices = list;
    } catch (_) {}
    return cachedVoices;
  }

  function primeVoices() {
    return refreshVoices(true);
  }

  function getMatchingVoices(langCode) {
    const voices = refreshVoices(true);
    if (!voices.length) return [];
    const prefs = VOICE_PREFIX_PREF[langCode] || VOICE_PREFIX_PREF.zh;
    const online = typeof navigator === 'undefined' || navigator.onLine !== false;
    const preferChromeCloud = isDesktopChrome() && online && !remoteFallbackUnpinned;
    const scored = [];
    const seen = new Set();
    for (let i = 0; i < voices.length; i += 1) {
      const v = voices[i];
      if (!v || !v.lang || !v.name || seen.has(v.name)) continue;
      const vl = normTag(v.lang);
      let score = -1;
      for (let p = 0; p < prefs.length; p += 1) {
        const pref = prefs[p];
        if (vl === pref) {
          score = 120 - p * 22;
          break;
        }
        if (vl.startsWith(`${pref}-`) || (pref.length === 2 && vl.startsWith(pref))) {
          score = Math.max(score, 95 - p * 20);
        }
      }
      if (score < 0) continue;
      seen.add(v.name);
      const isGoogleCloud = !v.localService && /google/i.test(v.name);
      if (preferChromeCloud) {
        // v57：桌機 Chrome 線上優先內建 Google 雲端語音（直接走 Chrome 分頁音軌，避開 Windows SAPI 輸出異常）
        if (isGoogleCloud) score += 30;
        else if (v.localService) score += 14;
      } else {
        // 行動端／Edge／Safari／離線優先本機系統語音
        if (v.localService) score += 24;
        else if (isGoogleCloud && !remoteFallbackUnpinned) score += 8;
      }
      if (v.default) score += 3;
      if (remoteFallbackUnpinned && !v.localService) score -= 50;
      scored.push({ voice: v, score, idx: i });
    }
    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return scored.map((item) => item.voice);
  }

  function pickBestVoice(langCode, skipVoiceName = '') {
    const list = getMatchingVoices(langCode).filter((v) => !skipVoiceName || v.name !== skipVoiceName);
    if (!list.length) return null;
    const pinnedName = (!skipVoiceName && typeof v2Prefs.voiceName === 'string') ? v2Prefs.voiceName.trim() : '';
    if (pinnedName) {
      const exact = list.find((v) => v.name === pinnedName);
      if (exact) return exact;
    }
    return list[0];
  }

  function clearTimers() {
    if (pendingSpeakTimer) {
      clearTimeout(pendingSpeakTimer);
      pendingSpeakTimer = null;
    }
  }

  function cancel() {
    clearTimers();
    activeUtter = null;
    lastUsedRemoteVoice = false;
    try {
      const synth = getSynth();
      if (synth && typeof synth.cancel === 'function' && (synth.speaking || synth.pending || synth.paused)) {
        synth.cancel();
      }
    } catch (_) {}
  }

  function locActor(name, lang) {
    const clean = String(name || '').trim();
    if (!clean || lang === 'zh') return clean;
    if (typeof replaceV34Entities === 'function') return replaceV34Entities(clean, lang);
    return clean;
  }

  function speak(text, forceLang, opts = {}) {
    const clean = String(text || '').trim();
    if (!clean) return false;
    const fromUserGesture = Boolean(opts && opts.fromUserGesture);
    const bypassPref = Boolean(opts && opts.bypassPref);
    const isRetry = Boolean(opts && opts.isRetry);
    if (!bypassPref && !v2Prefs.voiceAnnounce) {
      lastBlockedReason = 'disabled';
      return false;
    }
    if (!RetroSFX.isEnabled()) {
      lastBlockedReason = 'muted';
      mutedBlockedCount += 1;
      cancel();
      return false;
    }
    if (document.hidden) {
      lastBlockedReason = 'hidden';
      cancel();
      return false;
    }
    const synth = getSynth();
    if (!synth) {
      lastBlockedReason = 'unsupported';
      return false;
    }
    const now = performance.now();
    if (!fromUserGesture && !isRetry && now - lastSpokenAt < 650) {
      lastBlockedReason = 'cooldown';
      return false;
    }
    try {
      const langCode = MuseCopy.getLang(forceLang);
      const skipName = (opts && opts.skipVoiceName) || '';
      const pickedVoice = pickBestVoice(langCode, skipName);
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = (pickedVoice && pickedVoice.lang) || LANG_BCP47[langCode] || 'zh-TW';
      if (pickedVoice && !(isRetry && remoteFallbackUnpinned && !pickedVoice.localService)) {
        try { utter.voice = pickedVoice; } catch (_) {}
      }
      utter.rate = 1.05;
      utter.pitch = 1.0;
      utter.volume = clamp(RetroSFX.getVolumes().sfxVolume, 0.35, 1.0);
      const usingRemote = Boolean(utter.voice && !utter.voice.localService);
      lastVoiceName = (utter.voice && utter.voice.name) || '';
      lastErrorCode = '';
      lastStartedOk = false;

      utter.onstart = () => {
        lastStartedOk = true;
        notifyUiChange();
      };
      utter.onend = () => {
        if (activeUtter === utter) activeUtter = null;
        lastUsedRemoteVoice = false;
        notifyUiChange();
      };
      utter.onerror = (ev) => {
        const err = (ev && ev.error) ? String(ev.error) : 'error';
        if (activeUtter === utter) activeUtter = null;
        if (err !== 'canceled' && err !== 'interrupted') {
          lastErrorCode = err;
          lastUsedRemoteVoice = false;
          const isAutoVoice = !(typeof v2Prefs.voiceName === 'string' && v2Prefs.voiceName.trim());
          if (!isRetry && isAutoVoice && utter.voice && !utter.voice.localService && (err === 'network' || err === 'synthesis-failed' || err === 'voice-unavailable')) {
            remoteFallbackUnpinned = true;
            speak(clean, forceLang, { fromUserGesture, bypassPref, isRetry: true, skipVoiceName: utter.voice.name });
            return;
          }
          notifyUiChange();
        }
      };

      const dispatchSpeak = () => {
        if (!RetroSFX.isEnabled() || document.hidden || (!bypassPref && !v2Prefs.voiceAnnounce)) {
          if (activeUtter === utter) activeUtter = null;
          return;
        }
        try {
          activeUtter = utter;
          lastUsedRemoteVoice = usingRemote;
          if (typeof synth.resume === 'function') synth.resume();
          synth.speak(utter);
          if (synth.paused && typeof synth.resume === 'function') synth.resume();
        } catch (_) {
          lastErrorCode = 'exception';
          lastUsedRemoteVoice = false;
          if (activeUtter === utter) activeUtter = null;
          notifyUiChange();
        }
      };

      clearTimers();
      // v57：播報中／佇列中／上一句為 Chrome 雲端語音時（防 Chrome 135+ 不觸發 onend 卡佇列），先 cancel 再延遲 60ms 播下一句
      const needCancel = Boolean(synth.speaking || synth.pending || lastUsedRemoteVoice);
      if (needCancel) {
        try { synth.cancel(); } catch (_) {}
        lastUsedRemoteVoice = false;
        pendingSpeakTimer = setTimeout(() => {
          pendingSpeakTimer = null;
          dispatchSpeak();
        }, 60);
      } else {
        dispatchSpeak();
      }

      lastSpokenAt = now;
      lastSpokenText = clean;
      lastBlockedReason = '';
      spokenCount += 1;
      notifyUiChange();
      return true;
    } catch (_) {
      lastBlockedReason = 'error';
      lastErrorCode = 'exception';
      notifyUiChange();
      return false;
    }
  }

  function speakTest(opts = {}) {
    const lang = MuseCopy.getLang(opts.forceLang);
    const phrase = lang === 'en'
      ? 'Hi Shin voice narration is ready!'
      : lang === 'ja'
        ? '飛信隊、音声案内をオンにしました！'
        : lang === 'ko'
          ? '비신대 음성 안내가 켜졌습니다!'
          : '飛信隊語音播報已開啟！';
    return speak(phrase, lang, {
      fromUserGesture: true,
      bypassPref: Boolean(opts.bypassPref)
    });
  }

  function cycleVoice(forceLang) {
    const lang = MuseCopy.getLang(forceLang);
    const list = getMatchingVoices(lang);
    if (!list.length) return null;
    remoteFallbackUnpinned = false;
    lastErrorCode = '';
    const cur = pickBestVoice(lang);
    const curIdx = cur ? list.findIndex((v) => v.name === cur.name) : -1;
    const nextIdx = (curIdx + 1) % list.length;
    const next = list[nextIdx];
    v2Prefs.voiceName = next.name;
    saveV2Prefs();
    if (RetroSFX.isEnabled()) {
      speakTest({ forceLang: lang, bypassPref: true });
    } else {
      notifyUiChange();
    }
    return { voice: next, index: nextIdx, total: list.length };
  }

  function getDiagnostics(forceLang) {
    const lang = MuseCopy.getLang(forceLang);
    const synth = getSynth();
    if (!synth) {
      return {
        supported: false,
        sfxEnabled: RetroSFX.isEnabled(),
        enabled: Boolean(v2Prefs.voiceAnnounce),
        lang,
        totalVoices: 0,
        matchingCount: 0,
        matchedIndex: -1,
        matchedVoice: null,
        isManualVoice: false,
        lastErrorCode,
        lastVoiceName,
        lastStartedOk,
        spokenCount
      };
    }
    const voices = refreshVoices(true);
    const matching = getMatchingVoices(lang);
    const matched = pickBestVoice(lang);
    const matchedIndex = matched ? matching.findIndex((v) => v.name === matched.name) : -1;
    return {
      supported: true,
      sfxEnabled: RetroSFX.isEnabled(),
      enabled: Boolean(v2Prefs.voiceAnnounce),
      lang,
      totalVoices: voices.length,
      matchingCount: matching.length,
      matchedIndex,
      matchedVoice: matched ? { name: matched.name, lang: matched.lang, localService: Boolean(matched.localService) } : null,
      isManualVoice: Boolean(v2Prefs.voiceName && matched && matched.name === v2Prefs.voiceName),
      lastErrorCode,
      lastVoiceName,
      lastStartedOk,
      spokenCount
    };
  }

  function speakBattleStart(title, bossName) {
    const lang = MuseCopy.getLang();
    const locBoss = locActor(bossName, lang);
    if (lang === 'en') return speak(locBoss ? `Battle start! Facing ${locBoss}.` : 'Battle start!');
    if (lang === 'ja') return speak(locBoss ? `開戦！${locBoss}に挑む！` : '開戦！');
    if (lang === 'ko') return speak(locBoss ? `개전! ${locBoss}과 맞선다!` : '개전!');
    return speak(locBoss ? `開戰！迎戰${locBoss}！` : `飛信隊出陣！`);
  }

  function speakAction(kind, actorName = '') {
    const lang = MuseCopy.getLang();
    const locName = locActor(actorName, lang);
    if (kind === 'bond') {
      if (lang === 'en') return speak(`Bond Dual Tech! ${locName}!`);
      if (lang === 'ja') return speak(`絆連撃！${locName}！`);
      if (lang === 'ko') return speak(`인연 합체기! ${locName}!`);
      return speak(`羈絆連攜必殺！${locName}！`);
    }
    if (kind === 'pincer') {
      if (lang === 'en') return speak(`${locName} pincer strike!`);
      if (lang === 'ja') return speak(`${locName}、挟撃突撃！`);
      if (lang === 'ko') return speak(`${locName} 협공 돌격!`);
      return speak(`${locName}發動夾擊突襲！`);
    }
    if (kind === 'charge') {
      if (lang === 'en') return speak(`${locName} charges!`);
      if (lang === 'ja') return speak(`${locName}、突撃！`);
      if (lang === 'ko') return speak(`${locName} 돌격!`);
      return speak(`${locName}高士氣突擊！`);
    }
    if (kind === 'fire') {
      if (lang === 'en') return speak('Fire tactic unleashed!');
      if (lang === 'ja') return speak('火計発動！');
      if (lang === 'ko') return speak('화공 발동!');
      return speak('火計發動！');
    }
    if (kind === 'morale_surge') {
      if (lang === 'en') return speak('Morale surge!');
      if (lang === 'ja') return speak('士気高揚！');
      if (lang === 'ko') return speak('사기 폭발!');
      return speak('突發軍情，全軍士氣爆發！');
    }
    if (kind === 'supply_disrupted') {
      if (lang === 'en') return speak('Supply line disrupted!');
      if (lang === 'ja') return speak('兵糧遮断！');
      if (lang === 'ko') return speak('군량 차단!');
      return speak('糧道受阻，本回合暫停用糧！');
    }
    return false;
  }

  function speakWeather(w) {
    if (!w) return false;
    const lang = MuseCopy.getLang();
    const label = (w.labels && (w.labels[lang] || w.labels.zh)) || '';
    if (lang === 'en') return speak(`Weather changed to ${label}.`);
    if (lang === 'ja') return speak(`天候が${label}に変化！`);
    if (lang === 'ko') return speak(`날씨가 ${label}으로 변경!`);
    return speak(`天象轉為${label}！`);
  }

  function speakVictory() {
    const lang = MuseCopy.getLang();
    if (lang === 'en') return speak('Victory for the Hi Shin Unit!');
    if (lang === 'ja') return speak('飛信隊、勝利！');
    if (lang === 'ko') return speak('비신대 승리!');
    return speak('飛信隊大獲全勝！');
  }

  function speakDuel(moveId, outcome = 'draw', winnerName = '') {
    const lang = MuseCopy.getLang();
    const v23T = getV23Text(lang);
    const mvName = (v23T.duelMoves && v23T.duelMoves[moveId] && v23T.duelMoves[moveId].name) || '';
    const locWin = locActor(winnerName, lang);
    if (moveId === 'finish') {
      if (outcome === 'draw') {
        if (lang === 'en') return speak('Duel draw!');
        if (lang === 'ja') return speak('引き分け！');
        if (lang === 'ko') return speak('무승부!');
        return speak('單挑平手！');
      }
      if (lang === 'en') return speak(locWin ? `${locWin} wins the duel!` : 'Duel finished!');
      if (lang === 'ja') return speak(locWin ? `${locWin}、一騎討ち勝利！` : '勝負あり！');
      if (lang === 'ko') return speak(locWin ? `${locWin} 일기토 승리!` : '승부 결정!');
      return speak(locWin ? `${locWin}一騎討勝出！` : '一騎討決勝！');
    }
    if (outcome === 'draw') {
      if (lang === 'en') return speak(`${mvName || 'Steel'} clash!`);
      if (lang === 'ja') return speak(`${mvName || '刃'}、鍔迫り合い！`);
      if (lang === 'ko') return speak(`${mvName || '격돌'} 충돌!`);
      return speak(`${mvName || '兵刃'}硬碰！`);
    }
    if (lang === 'en') return speak(`${mvName || 'Strike'} lands!`);
    if (lang === 'ja') return speak(`${mvName || '一撃'}決まった！`);
    if (lang === 'ko') return speak(`${mvName || '일격'} 적중!`);
    return speak(`${mvName || '強擊'}命中！`);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });

  return {
    speak,
    speakTest,
    speakBattleStart,
    speakAction,
    speakWeather,
    speakVictory,
    speakDuel,
    primeVoices,
    getMatchingVoices,
    pickBestVoice,
    cycleVoice,
    getDiagnostics,
    setOnStateChange: (cb) => { onStateChangeCb = typeof cb === 'function' ? cb : null; },
    cancel,
    getStatus: () => ({
      enabled: Boolean(v2Prefs.voiceAnnounce),
      voiceName: v2Prefs.voiceName || '',
      sfxEnabled: RetroSFX.isEnabled(),
      spokenCount,
      mutedBlockedCount,
      lastSpokenText,
      lastBlockedReason,
      lastErrorCode,
      lastVoiceName,
      lastStartedOk,
      cachedVoiceCount: cachedVoices.length
    })
  };
})();

/* =======================================================================
   十之十二、提案 H：6 字好友軍團約戰碼（Base32 校驗＋非同步 5v5 AI 切磋）
   ======================================================================= */
const SquadChallengeArena = (() => {
  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const BRANCH_LIST = ['none', 'vanguard', 'tactician'];
  const FORM_LIST = ['dispersed', 'fish_scale', 'crane_wing', 'white_horse'];
  const FORM_TO_ENEMY = {
    dispersed: null,
    fish_scale: 'chongfang',
    crane_wing: 'yulin_e',
    white_horse: 'bagua'
  };
  const RECRUIT_POOL = ['sosui', 'denyuu', 'kanto', 'ouki'];
  let campaignBackup = null;

  function computeChecksum(payload25) {
    const p = payload25 >>> 0;
    return (((Math.imul(p, 19) + 11) >>> 0) ^ (p >>> 7) ^ (p >>> 14)) & 31;
  }

  function encodeMySquadCode() {
    const rank = getCurrentRank();
    const lvIdx = clamp((rank.lv || 1) - 1, 0, 15);
    const branchIdx = Math.max(0, BRANCH_LIST.indexOf(v2Progress.promotionBranch || 'none'));
    const formIdx = Math.max(0, FORM_LIST.indexOf(state.formationId || 'dispersed'));
    const relicCnt = clamp(getRelicBonuses().foundCount || 0, 0, 31);
    const rushBest = clamp((v2Progress.bossRush && v2Progress.bossRush.bestStreak) || 0, 0, 15);

    const activeIds = new Set(getActiveSquadDefs().map((u) => u.id));
    if (isOukiActiveInParty()) activeIds.add('ouki');
    let squadMask = 0;
    RECRUIT_POOL.forEach((id, bit) => {
      if (activeIds.has(id)) squadMask |= (1 << bit);
    });
    const sigNibble = ((lvIdx * 3 + relicCnt + formIdx * 5 + branchIdx * 7) ^ (rushBest * 2)) & 15;
    const squadBits = (sigNibble << 4) | (squadMask & 15);

    const payload = (
      ((lvIdx & 15) << 21) |
      ((branchIdx & 3) << 19) |
      ((formIdx & 3) << 17) |
      ((relicCnt & 31) << 12) |
      ((rushBest & 15) << 8) |
      (squadBits & 255)
    ) >>> 0;
    const cksum = computeChecksum(payload);
    const packed = ((payload << 5) | cksum) >>> 0;

    let out = '';
    for (let shift = 25; shift >= 0; shift -= 5) {
      out += ALPHABET[(packed >>> shift) & 31];
    }
    return out;
  }

  function decodeSquadCode(raw) {
    const clean = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (clean.length !== 6) return null;
    let packed = 0;
    for (let i = 0; i < 6; i += 1) {
      const idx = ALPHABET.indexOf(clean[i]);
      if (idx === -1) return null;
      packed = ((packed << 5) | idx) >>> 0;
    }
    const payload = packed >>> 5;
    const cksum = packed & 31;
    if (computeChecksum(payload) !== cksum) return null;

    const lv = clamp(((payload >>> 21) & 15) + 1, 1, 10);
    const branchIdx = (payload >>> 19) & 3;
    const formIdx = (payload >>> 17) & 3;
    const relicCount = clamp((payload >>> 12) & 31, 0, 25);
    const rushBest = (payload >>> 8) & 15;
    const squadBits = payload & 255;
    const branchId = BRANCH_LIST[branchIdx] || 'none';
    const formationId = FORM_LIST[formIdx] || 'dispersed';
    const recruitFlags = RECRUIT_POOL.filter((_, bit) => Boolean(squadBits & (1 << bit)));

    return {
      code: clean,
      lv,
      branchId,
      formationId,
      enemyFormationId: FORM_TO_ENEMY[formationId] || null,
      relicCount,
      rushBest,
      squadBits,
      recruitFlags
    };
  }

  function formatSquadSummary(meta) {
    if (!meta) return '';
    const curLang = MuseCopy.getLang();
    const rankDef = (V2_CONFIG.ranks || []).find((r) => r.lv === meta.lv) || { title: '伍長' };
    const locRank = typeof getLocRankTitle === 'function' ? getLocRankTitle(meta.lv, rankDef.title) : rankDef.title;
    const branchDef = meta.branchId !== 'none' && V2_CONFIG.promotionBranches ? V2_CONFIG.promotionBranches[meta.branchId] : null;
    const formDef = GAME_CONFIG.formations.find((f) => f.id === meta.formationId) || GAME_CONFIG.formations[0];
    const locForm = (curLang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(formDef.name, curLang) : formDef.name;
    const rawBranch = branchDef ? `${branchDef.icon}${branchDef.name}` : (curLang === 'en' ? 'Base Class' : curLang === 'ja' ? '未転職' : curLang === 'ko' ? '미전직' : '未轉職');
    const branchLabel = (curLang !== 'zh' && branchDef && typeof replaceV34Entities === 'function') ? replaceV34Entities(rawBranch, curLang) : rawBranch;
    const relicLbl = curLang === 'en' ? 'Relics' : curLang === 'ja' ? '暗宝' : curLang === 'ko' ? '비보' : '暗寶';
    const rushLbl = curLang === 'en' ? 'Rush' : curLang === 'ja' ? '連戦' : curLang === 'ko' ? '연전' : '連戰';
    return `Lv.${meta.lv} ${locRank}｜${branchLabel}｜${locForm}｜${relicLbl} ${Math.min(25, meta.relicCount || 0)}/25｜${rushLbl} W.${meta.rushBest}`;
  }

  function getRosterIdsFromMeta(meta) {
    const rosterIds = ['shin', 'kyokai'];
    if (meta && Array.isArray(meta.recruitFlags)) {
      meta.recruitFlags.forEach((id) => {
        if (rosterIds.length < 5 && !rosterIds.includes(id)) rosterIds.push(id);
      });
    }
    ['suugen', 'en', 'bihei'].forEach((id) => {
      if (rosterIds.length < 5 && !rosterIds.includes(id)) rosterIds.push(id);
    });
    return rosterIds;
  }

  function getRosterPreview(meta, langOverride = null) {
    if (!meta) return '';
    const lang = langOverride || MuseCopy.getLang();
    const ids = getRosterIdsFromMeta(meta);
    const names = ids.map((allyId) => {
      const base = allyRosterPresets[allyId] || allyRosterPresets.shin;
      const raw = base ? base.name : allyId;
      return (lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(raw, lang) : raw;
    });
    return names.join(lang === 'en' ? ' · ' : '・');
  }

  function buildChallengeUrl(code = encodeMySquadCode()) {
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete('daily');
      u.searchParams.delete('tier');
      u.searchParams.delete('rush');
      u.searchParams.delete('rival');
      u.searchParams.delete('duel');
      u.searchParams.set('vs', code);
      return u.toString();
    } catch (_) {
      return `https://kaienchao.github.io/feixin-tactics/?vs=${code}`;
    }
  }

  function getUrlDuelCode() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('vs') || sp.get('duel');
      const parsed = raw ? decodeSquadCode(raw) : null;
      return parsed ? parsed.code : null;
    } catch (_) {
      return null;
    }
  }

  function clearInviteUrlParams() {
    try {
      if (typeof window === 'undefined' || !window.history || typeof window.history.replaceState !== 'function') return false;
      const u = new URL(window.location.href);
      const keys = ['vs', 'duel', 'daily', 'tier', 'rival', 'rush'];
      let changed = false;
      keys.forEach((k) => {
        if (u.searchParams.has(k)) {
          u.searchParams.delete(k);
          changed = true;
        }
      });
      if (!changed) return false;
      const clean = `${u.pathname}${u.search ? u.search : ''}${u.hash || ''}`;
      window.history.replaceState(null, '', clean);
      return true;
    } catch (_) {
      return false;
    }
  }

  function buildInviteShareText(code = encodeMySquadCode()) {
    const lang = MuseCopy.getLang();
    const meta = decodeSquadCode(code);
    const url = buildChallengeUrl(code);
    const summary = meta ? formatSquadSummary(meta) : '';
    const eqT = (typeof BattleMvpAndTitles !== 'undefined') ? BattleMvpAndTitles.getEquippedTitle() : null;
    const locTitle = eqT
      ? ((lang !== 'zh' && typeof replaceV34Entities === 'function') ? replaceV34Entities(eqT.name, lang) : eqT.name)
      : '';
    const sealPrefix = eqT ? (lang === 'en' ? `[${eqT.icon}${locTitle}] ` : `【${eqT.icon}${locTitle}】`) : '';
    if (lang === 'en') {
      return `⚔ ${sealPrefix}Hi Shin Tactics · Squad Challenge [${code}]\n${summary}\nTap to fight my 5v5 squad (zero save impact)!\n👉 ${url}`;
    }
    if (lang === 'ja') {
      return `⚔ ${sealPrefix}吞食戦国：飛信伝｜軍団対戦コード【${code}】\n${summary}\nワンタップで俺の5人飛信隊と模擬戦しよう（本編セーブ無傷）！\n👉 ${url}`;
    }
    if (lang === 'ko') {
      return `⚔ ${sealPrefix}비신전 · 군단 대련 초대 【${code}】\n${summary}\n원클릭으로 내 5인 비신대와 대련해 보세요 (메인 세이브 무영향)!\n👉 ${url}`;
    }
    return `⚔ ${sealPrefix}吞食戰國：飛信傳｜好友軍團約戰【${code}】\n${summary}\n點開連結直接跟我的 5 人飛信隊開打切磋（免登入・不動存檔）！\n👉 ${url}`;
  }

  function snapshotCampaignState() {
    if (campaignBackup) return;
    if (typeof DailyTrialEngine !== 'undefined') DailyTrialEngine.restoreCampaignIfNeeded();
    if (typeof BossRushEngine !== 'undefined') BossRushEngine.restoreCampaignIfNeeded();
    campaignBackup = {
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
      enemyFormationId: state.enemyFormationId
    };
  }

  function restoreCampaignIfNeeded() {
    if (!campaignBackup) return;
    const b = campaignBackup;
    campaignBackup = null;
    state.allies = b.allies;
    state.enemies = b.enemies;
    state.items = b.items;
    state.sp = b.sp;
    state.maxSp = b.maxSp;
    state.formationId = b.formationId;
    state.battleContext = (b.battleContext === 'squad_vs' || b.battleContext === 'daily' || b.battleContext === 'boss_rush') ? 'direct' : b.battleContext;
    state.hasActiveBattle = b.hasActiveBattle;
    state.round = b.round;
    state.activeNodeId = b.activeNodeId;
    state.dualWaveIndex = b.dualWaveIndex;
    state.currentBattleTitle = b.currentBattleTitle;
    state.currentBattleTerrain = b.currentBattleTerrain;
    state.enemyFormationId = b.enemyFormationId;
    state.squadChallengeCode = null;
  }

  function discardCampaignBackup() {
    campaignBackup = null;
  }

  function buildEnemySquadFromMeta(meta) {
    const rosterIds = getRosterIdsFromMeta(meta);
    const powerScale = 0.92 + (meta.lv - 1) * 0.055 + meta.relicCount * 0.008 + meta.rushBest * 0.015;
    const strBonus = Math.round((meta.lv - 1) * 2.2 + (meta.branchId === 'vanguard' ? 8 : 2) + Math.floor(meta.relicCount / 4));
    const hpBonus = Math.round((meta.lv - 1) * 26 + (meta.branchId === 'tactician' ? 60 : 20) + meta.relicCount * 4);

    return rosterIds.map((allyId, idx) => {
      const base = allyRosterPresets[allyId] || allyRosterPresets.shin;
      const cfg = GAME_CONFIG.allies.find((a) => a.id === allyId) || GAME_CONFIG.allies[0];
      const maxHp = Math.round(((idx === 0 ? 720 : 410) + hpBonus) * powerScale);
      const strVal = Math.round(((cfg ? cfg.str : 86) + strBonus) * (idx === 0 ? 1.02 : 0.94));
      return {
        id: `sqv_${meta.code}_${allyId}_${idx}`,
        name: `${base.name}（友）`,
        title: idx === 0 ? `好友主將・Lv.${meta.lv}` : '好友軍團',
        side: 'enemy',
        icon: idx === 0 ? 'boss' : 'spear',
        isGeneral: idx === 0,
        isLieutenant: idx > 0,
        lieutenantPreset: allyId,
        lieutenantTag: idx === 0 ? `Lv.${meta.lv}` : '約戰',
        hp: maxHp,
        maxHp,
        str: clamp(strVal, 68, 128),
        int: 72 + meta.lv * 2,
        morale: clamp(76 + meta.rushBest, 72, 95),
        isRouting: false,
        isGuarding: false
      };
    });
  }

  function launchCodeChallenge(rawCode) {
    const meta = decodeSquadCode(rawCode);
    if (!meta) return false;
    snapshotCampaignState();
    state.squadChallengeCode = meta.code;
    const mySquad = cloneRoster(getActiveSquadDefs(), 'ally');
    if (isOukiActiveInParty()) {
      const oukiBase = V2_CONFIG.oukiUnit;
      if (oukiBase && !mySquad.some((u) => u.id === 'ouki')) {
        mySquad.push({ ...oukiBase, side: 'ally', hp: oukiBase.maxHp, baseMaxHp: oukiBase.maxHp, baseStr: oukiBase.str, linePos: 'front', isGuarding: false });
      }
    }
    applyProgressionBonusesToRoster(mySquad);
    mySquad.forEach((u) => { u.hp = u.maxHp; u.isGuarding = false; });

    const enemySquad = buildEnemySquadFromMeta(meta);
    const maxSp = getMaxSpLimit();
    startEncounterBattle({
      context: 'squad_vs',
      squadChallengeCode: meta.code,
      title: `好友軍團約戰【${meta.code}】`,
      terrain: '平原',
      enemies: enemySquad,
      enemyFormationId: meta.enemyFormationId,
      customAllies: mySquad,
      customMaxSp: maxSp,
      customSp: maxSp,
      customItems: { rations: getBaseRationsLimit() },
      introLog: `🤝 好友軍團非同步切磋開戰！對手碼【${meta.code}】（${formatSquadSummary(meta)}）— 勝敗完全不影響主線存檔！`
    });
    return true;
  }

  return {
    encodeMySquadCode,
    decodeSquadCode,
    formatSquadSummary,
    getRosterPreview,
    buildChallengeUrl,
    buildInviteShareText,
    getUrlDuelCode,
    clearInviteUrlParams,
    launchCodeChallenge,
    restoreCampaignIfNeeded,
    discardCampaignBackup
  };
})();

window[GAME_CONFIG.namespace].MuseCopy = MuseCopy;
window[GAME_CONFIG.namespace].FCDialogue = FCDialogue;
window[GAME_CONFIG.namespace].CampHub = CampHub;
window[GAME_CONFIG.namespace].PvpSetup = PvpSetup;
window[GAME_CONFIG.namespace].ShareCard = ShareCard;
window[GAME_CONFIG.namespace].DailyTrialEngine = DailyTrialEngine;
window[GAME_CONFIG.namespace].BossRushEngine = BossRushEngine;
window[GAME_CONFIG.namespace].GamepadHub = GamepadHub;
window[GAME_CONFIG.namespace].WeatherAndEvents = WeatherAndEvents;
window[GAME_CONFIG.namespace].VoiceAnnouncer = VoiceAnnouncer;
window[GAME_CONFIG.namespace].SquadChallengeArena = SquadChallengeArena;
window[GAME_CONFIG.namespace].cycleLockedTarget = cycleLockedTarget;
window[GAME_CONFIG.namespace].getActiveRushModifiers = getActiveRushModifiers;
window[GAME_CONFIG.namespace].getDeepText = getDeepText;
window[GAME_CONFIG.namespace].setPromotionBranch = setPromotionBranch;
window[GAME_CONFIG.namespace].getPromotionBonus = getPromotionBonus;
window[GAME_CONFIG.namespace].getChapterSetBonuses = getChapterSetBonuses;
window[GAME_CONFIG.namespace].getActiveTerrainAura = getActiveTerrainAura;
window[GAME_CONFIG.namespace].toggleAllyLinePos = toggleAllyLinePos;
window[GAME_CONFIG.namespace].getUnitLinePos = getUnitLinePos;
window[GAME_CONFIG.namespace].getUiText = getUiText;
window[GAME_CONFIG.namespace].activateSecretCheat = activateSecretCheat;
window[GAME_CONFIG.namespace].encodeRetroPassword = encodeRetroPassword;
window[GAME_CONFIG.namespace].encodeRetroShortTag = encodeRetroShortTag;
window[GAME_CONFIG.namespace].previewRetroPassword = previewRetroPassword;
window[GAME_CONFIG.namespace].decodeRetroPassword = decodeRetroPassword;
window[GAME_CONFIG.namespace].toggleSquadMember = toggleSquadMember;
window[GAME_CONFIG.namespace].getActiveSquadDefs = getActiveSquadDefs;
window[GAME_CONFIG.namespace].syncRecruitedAlliesFromCampaign = syncRecruitedAlliesFromCampaign;
window[GAME_CONFIG.namespace].syncOukiPartyToggle = syncOukiPartyToggle;
window[GAME_CONFIG.namespace].getOukiUnlockStatus = getOukiUnlockStatus;
window[GAME_CONFIG.namespace].getClearedChapterIds = getClearedChapterIds;
window[GAME_CONFIG.namespace].reconcileLegacyRelicsAndUnlocks = reconcileLegacyRelicsAndUnlocks;
window[GAME_CONFIG.namespace].openPvpDuelModal = openPvpDuelModal;
window[GAME_CONFIG.namespace].handleDuelMove = handleDuelMove;
window[GAME_CONFIG.namespace].applyDamageToEnemy = applyDamageToEnemy;
window[GAME_CONFIG.namespace].executeAwakeningSkill = executeAwakeningSkill;
window[GAME_CONFIG.namespace].executeStrategistStratagem = executeStrategistStratagem;
window[GAME_CONFIG.namespace].getActiveAwakeningSkill = getActiveAwakeningSkill;
window[GAME_CONFIG.namespace].getActiveStrategist = getActiveStrategist;
window[GAME_CONFIG.namespace].setActiveStrategist = setActiveStrategist;
window[GAME_CONFIG.namespace].isStrategistUnlocked = isStrategistUnlocked;
window[GAME_CONFIG.namespace].getLocStrategist = getLocStrategist;
window[GAME_CONFIG.namespace].getLocStratagem = getLocStratagem;
window[GAME_CONFIG.namespace].getLocBuildPreset = getLocBuildPreset;
window[GAME_CONFIG.namespace].getActiveBuildPresetId = getActiveBuildPresetId;
window[GAME_CONFIG.namespace].applyQuickBuildPreset = applyQuickBuildPreset;
window[GAME_CONFIG.namespace].getLocItem = getLocItem;
window[GAME_CONFIG.namespace].useItem = useItem;
window[GAME_CONFIG.namespace].executeTactic = executeTactic;
window[GAME_CONFIG.namespace].getActiveWarSeal = getActiveWarSeal;
window[GAME_CONFIG.namespace].setActiveWarSeal = setActiveWarSeal;
window[GAME_CONFIG.namespace].resolveBattleBgmMode = resolveBattleBgmMode;
window[GAME_CONFIG.namespace].triggerShieldBreakFlash = triggerShieldBreakFlash;
window[GAME_CONFIG.namespace].triggerDuelClashFx = triggerDuelClashFx;
window[GAME_CONFIG.namespace].getLocBossVisual = getLocBossVisual;
window[GAME_CONFIG.namespace].getLocDuelQuote = getLocDuelQuote;
window[GAME_CONFIG.namespace].getDailyUiText = getDailyUiText;
window[GAME_CONFIG.namespace].getMapPortalUiText = getMapPortalUiText;
window[GAME_CONFIG.namespace].getLocDailyModifier = getLocDailyModifier;
window[GAME_CONFIG.namespace].getLocDailyBossTitle = getLocDailyBossTitle;
window[GAME_CONFIG.namespace].getPText = getPText;
window[GAME_CONFIG.namespace].getLocChapter = getLocChapter;
window[GAME_CONFIG.namespace].getLocCodex = getLocCodex;
window[GAME_CONFIG.namespace].getProgression = () => v2Progress;

/* =======================================================================
   十一、事件綁定與啟動初始化
   ======================================================================= */
// 1. 標題難度三段選擇、四語快速切換列與 7 連點徽章彩蛋
if (DOM.titleLangBar) {
  DOM.titleLangBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.title-lang-btn');
    if (!btn || !btn.dataset.lang) return;
    RetroSFX.click();
    MuseCopy.setLang(btn.dataset.lang);
    syncSfxButtonUi();
  });
}
if (DOM.titleDiffRow) {
  DOM.titleDiffRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.diff-pill');
    if (!btn || !V2_CONFIG.difficulties[btn.dataset.diff]) return;
    RetroSFX.click();
    v2Prefs.difficulty = btn.dataset.diff;
    v2Prefs.kidHelper = v2Prefs.difficulty === 'kid';
    saveV2Prefs();
    applyV2VisualPrefs();
  });
}

let crestTapCount = 0;
let crestTapTimer = null;
if (DOM.titleCrest) {
  DOM.titleCrest.addEventListener('click', () => {
    crestTapCount += 1;
    clearTimeout(crestTapTimer);
    crestTapTimer = setTimeout(() => { crestTapCount = 0; }, 1800);
    if (crestTapCount >= 7) {
      crestTapCount = 0;
      activateSecretCheat('crest_tap');
    } else {
      RetroSFX.click();
    }
  });
}

// 2. 經典 Konami Code 鍵盤秘技監聽（↑↑↓↓←→←→BA）＋ 提案 F 桌機戰鬥快捷鍵 ＋ v46 地圖 M/Esc 快捷鍵
const KONAMI_SEQ = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
let konamiIdx = 0;
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
  if (e.code === KONAMI_SEQ[konamiIdx]) {
    konamiIdx += 1;
    if (konamiIdx === KONAMI_SEQ.length) {
      konamiIdx = 0;
      activateSecretCheat('konami');
    }
  } else {
    konamiIdx = e.code === KONAMI_SEQ[0] ? 1 : 0;
  }
  // FC 對話框鍵盤推進
  if (FCDialogue.isOpen() && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    FCDialogue.advance();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  // 祝福 3 選 1 快捷鍵（1–3）
  if (DOM.rushDialog && DOM.rushDialog.open && BossRushEngine.getRunState().draftMode) {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
      const idx = Number(e.code.slice(-1)) - 1;
      const cards = DOM.rushDialogBody && DOM.rushDialogBody.querySelectorAll('.rush-blessing-card');
      if (cards && cards[idx]) {
        e.preventDefault();
        cards[idx].click();
      }
    }
    return;
  }

  // 一騎討快捷鍵（1 猛攻 / 2 守勢 / 3 穿刺 / Enter 結算）
  if (duelState.active && DOM.duelDialog && DOM.duelDialog.open) {
    if (duelState.finished && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      RetroSFX.click();
      settleAndCloseDuel();
      return;
    }
    if (duelState.mode === 'pvp' && duelState.pvpStage === 'pass' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      if (DOM.btnDuelPassReady) DOM.btnDuelPassReady.click();
      return;
    }
    if (e.code === 'Digit1') { e.preventDefault(); handleDuelMove('heavy'); }
    else if (e.code === 'Digit2') { e.preventDefault(); handleDuelMove('guard'); }
    else if (e.code === 'Digit3') { e.preventDefault(); handleDuelMove('thrust'); }
    return;
  }

  // 其他 <dialog> 開啟時交由原生 <dialog> 處理 Esc，不攔截
  if (document.querySelector('dialog[open]')) return;

  // v46：地圖探索快捷鍵（M 直開天下輿圖／Esc 開啟撤出與切章選單）
  if (state.gamePhase === 'map') {
    if (FCDialogue.isOpen() || mapRuntime.encounterLocked) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      RetroSFX.click();
      if (typeof CampHub !== 'undefined') CampHub.open('campaign');
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      RetroSFX.click();
      if (typeof MapExplorer !== 'undefined' && MapExplorer.openPortalDialog) {
        MapExplorer.openPortalDialog('esc_menu');
      }
      return;
    }
    return;
  }

  if (state.gamePhase !== 'battle' || !DOM.resultOverlay.classList.contains('hidden')) return;

  // 戰鬥抽屜開啟時：1–5 快速選項目，Esc 關閉
  if (state.openDrawer) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer(true);
      return;
    }
    if (/^Digit[1-5]$/.test(e.code)) {
      const idx = Number(e.code.slice(-1)) - 1;
      const opts = DOM.drawerBody && DOM.drawerBody.querySelectorAll('.drawer-option');
      if (opts && opts[idx] && !opts[idx].disabled) {
        e.preventDefault();
        opts[idx].click();
      }
    }
    return;
  }

  // 戰鬥主畫面快捷鍵：Esc 戰場選單／1–6 指令 / Tab,Q,E 切目標 / F 前後排 / G 固守 / D 單挑 / V AUTO / X 加速
  if (e.key === 'Escape') {
    e.preventDefault();
    if (v2Prefs.autoBattle) {
      v2Prefs.autoBattle = false;
      saveV2Prefs();
      applyV2VisualPrefs();
    }
    if (!state.isResolving) {
      openDrawer('retreat');
    } else {
      addLog('⏸ 已暫停 AUTO；待目前動畫結束後可按 Esc 開啟戰場選單。', 'sys');
    }
    return;
  }
  if (e.code === 'KeyV' && DOM.btnAutoToggle) { e.preventDefault(); DOM.btnAutoToggle.click(); return; }
  if (e.code === 'KeyX' && DOM.btnSpeedToggle) { e.preventDefault(); DOM.btnSpeedToggle.click(); return; }
  if (state.phase !== 'player' || state.isResolving) return;

  if (e.code === 'Tab') { e.preventDefault(); cycleLockedTarget(e.shiftKey ? -1 : 1); }
  else if (e.code === 'KeyQ') { e.preventDefault(); cycleLockedTarget(-1); }
  else if (e.code === 'KeyE') { e.preventDefault(); cycleLockedTarget(1); }
  else if (e.code === 'Digit1') { e.preventDefault(); handleSingleAttack(); }
  else if (e.code === 'Digit2') { e.preventDefault(); if (state.allOutCooldown === 0) handleAllOutAttack(); }
  else if (e.code === 'Digit3') { e.preventDefault(); openDrawer('tactics'); }
  else if (e.code === 'Digit4') { e.preventDefault(); openDrawer('formation'); }
  else if (e.code === 'Digit5') { e.preventDefault(); openDrawer('items'); }
  else if (e.code === 'Digit6') { e.preventDefault(); openDrawer('retreat'); }
  else if (e.code === 'KeyF') {
    e.preventDefault();
    const act = getActiveAlly();
    if (act) toggleAllyLinePos(act.id);
  }
  else if (e.code === 'KeyG') { e.preventDefault(); handleAllyGuard(); }
  else if (e.code === 'KeyB') { e.preventDefault(); if (typeof BondComboSystem !== 'undefined' && BondComboSystem.canCast()) openDrawer('bond'); }
  else if (e.code === 'KeyD') { e.preventDefault(); if (getDuelEntryStatus().canStart) openDuelModal(); }
});

if (DOM.titleStageName) {
  DOM.titleStageName.addEventListener('click', () => { RetroSFX.click(); CampHub.open('campaign'); });
  DOM.titleStageName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      RetroSFX.click();
      CampHub.open('campaign');
    }
  });
}
if (DOM.btnTitleDaily) DOM.btnTitleDaily.addEventListener('click', () => { RetroSFX.click(); DailyTrialEngine.open(); });
if (DOM.btnDailyClose) DOM.btnDailyClose.addEventListener('click', () => { RetroSFX.click(); DailyTrialEngine.close(); });
if (DOM.btnTitleRush) DOM.btnTitleRush.addEventListener('click', () => { RetroSFX.click(); BossRushEngine.open(); });
if (DOM.btnRushClose) DOM.btnRushClose.addEventListener('click', () => { RetroSFX.click(); BossRushEngine.close(); });
if (DOM.btnTitleGuide) DOM.btnTitleGuide.addEventListener('click', () => { RetroSFX.click(); CampHub.open('manual'); });
if (DOM.btnTitleCodex) DOM.btnTitleCodex.addEventListener('click', () => { RetroSFX.click(); CampHub.open('codex'); });
if (DOM.btnTitlePvp) DOM.btnTitlePvp.addEventListener('click', () => { RetroSFX.click(); PvpSetup.open(); });
if (DOM.btnTitleSettings) DOM.btnTitleSettings.addEventListener('click', () => { RetroSFX.click(); CampHub.open('settings'); });
if (DOM.btnMapHub) DOM.btnMapHub.addEventListener('click', () => { RetroSFX.click(); CampHub.open('campaign'); });
if (DOM.btnBattleHub) DOM.btnBattleHub.addEventListener('click', () => { RetroSFX.click(); CampHub.open('settings'); });

// 3. 戰鬥 AUTO 與 1×/2× 加速切換
if (DOM.btnAutoToggle) {
  DOM.btnAutoToggle.addEventListener('click', () => {
    if (state.gamePhase === 'battle' && state.battleContext === 'daily' && state.dailyTrialTier === 'shura') {
      RetroSFX.debuff();
      addLog('🔥 修羅試煉禁止使用 AUTO，請親手指揮破盾剋陣！', 'sys');
      applyV2VisualPrefs();
      return;
    }
    RetroSFX.click();
    v2Prefs.autoBattle = !v2Prefs.autoBattle;
    if (v2Prefs.autoBattle && state.gamePhase === 'battle') state.battleUsedAuto = true;
    saveV2Prefs();
    applyV2VisualPrefs();
    if (v2Prefs.autoBattle) scheduleAutoTurn();
  });
}
if (DOM.btnSpeedToggle) {
  DOM.btnSpeedToggle.addEventListener('click', () => {
    RetroSFX.click();
    v2Prefs.battleSpeed = v2Prefs.battleSpeed === 2 ? 1 : 2;
    saveV2Prefs();
    applyV2VisualPrefs();
  });
}

if (DOM.btnDuelPassReady) {
  DOM.btnDuelPassReady.addEventListener('click', () => {
    RetroSFX.click();
    duelState.pvpStage = 'p2';
    renderDuelModal();
  });
}

if (DOM.btnStartMap) {
  const launchFreshCampaign = (forceCh1 = false) => {
    const startInPrologue = Boolean(
      !forceCh1 &&
      typeof PROLOGUE_CHAPTER !== 'undefined' &&
      typeof isPrologueIncomplete === 'function' &&
      isPrologueIncomplete(v2Progress)
    );
    if (startInPrologue) {
      if (typeof campaignState !== 'undefined') {
        campaignState.activeChapterId = 'ch0';
        saveV2Meta();
      }
      initNewMapAdventure(true);
      return;
    }
    if (typeof isPrologueIncomplete === 'function' && isPrologueIncomplete(v2Progress) && typeof completePrologue === 'function') {
      completePrologue(true, { enterCh1Map: false });
    }
    if (typeof campaignState !== 'undefined') {
      campaignState.activeChapterId = 'ch1';
      saveV2Meta();
    }
    initNewMapAdventure(true);
  };
  if (DOM.newCampaignDialog) {
    DOM.newCampaignDialog.addEventListener('close', () => {
      const rv = DOM.newCampaignDialog.returnValue || '';
      DOM.newCampaignDialog.returnValue = '';
      if (rv === 'start_ch1') {
        RetroSFX.click();
        launchFreshCampaign(true);
      }
    });
  }
  DOM.btnStartMap.addEventListener('click', () => {
    RetroSFX.click();
    const saveSummary = typeof getTitleSaveSummary === 'function' ? getTitleSaveSummary() : null;
    if (saveSummary && saveSummary.canContinue && DOM.newCampaignDialog && !DOM.newCampaignDialog.open) {
      const curLang = MuseCopy.getLang();
      const saveChId = saveSummary.savedChapterId || saveSummary.activeChapterId || (campaignState && campaignState.activeChapterId) || 'ch1';
      const locCh = getLocChapter(saveChId, curLang);
      const copy = ({
        zh: {
          badge: `目前存檔：${locCh.shortTitle || locCh.title}`,
          title: '⚔ 確定要新開戰役嗎？',
          desc: `偵測到已有進行中的存檔（${locCh.title}）。確認後將從「第 1 章・蛇甘平原」全新出陣，並覆蓋目前地圖／戰局存檔（歷史等級、暗寶、貼紙與已解鎖章節均完整保留）。`,
          cancel: '取消（保留進度）',
          confirm: '⚔ 從 Ch.1 新開局'
        },
        ja: {
          badge: `現在の記録：${locCh.shortTitle || locCh.title}`,
          title: '⚔ 新規出陣しますか？',
          desc: `進行中のセーブ（${locCh.title}）があります。確定すると「第1章・蛇甘平原」から新しく出陣し、現在のマップ／戦闘セーブを上書きします（Lv・暗宝・貼紙・解放章は保持）。`,
          cancel: 'キャンセル',
          confirm: '⚔ Ch.1から新規開始'
        },
        en: {
          badge: `Current Save: ${locCh.shortTitle || locCh.title}`,
          title: '⚔ Start a New Campaign?',
          desc: `An active save was found (${locCh.title}). Starting fresh launches Ch.1 Dakan Plains and overwrites the current map/battle save (your Rank, Relics, Stickers & unlocked chapters stay intact).`,
          cancel: 'Cancel (Keep Save)',
          confirm: '⚔ Start Fresh (Ch.1)'
        },
        ko: {
          badge: `현재 저장: ${locCh.shortTitle || locCh.title}`,
          title: '⚔ 새 전역을 시작할까요?',
          desc: `진행 중인 저장(${locCh.title})이 있습니다. 확인 시 「제1장 사감평원」부터 새로 출발하며 현재 맵/전투 저장을 덮어씁니다 (레벨·비보·스티커·해금 장은 유지).`,
          cancel: '취소 (유지)',
          confirm: '⚔ Ch.1부터 새로 시작'
        }
      })[curLang] || null;
      if (copy) {
        if (DOM.newCampaignBadges) DOM.newCampaignBadges.innerHTML = `<span class="boss-badge is-gold">${copy.badge}</span>`;
        if (DOM.newCampaignTitle) DOM.newCampaignTitle.textContent = copy.title;
        if (DOM.newCampaignDesc) DOM.newCampaignDesc.textContent = copy.desc;
        if (DOM.btnNewCampaignCancel) DOM.btnNewCampaignCancel.textContent = copy.cancel;
        if (DOM.btnNewCampaignConfirm) DOM.btnNewCampaignConfirm.textContent = copy.confirm;
      }
      DOM.newCampaignDialog.returnValue = '';
      DOM.newCampaignDialog.showModal();
      return;
    }
    launchFreshCampaign(false);
  });
}
DOM.btnStartNew.addEventListener('click', () => {
  RetroSFX.click();
  if (typeof initQuickSkirmish === 'function') initQuickSkirmish();
  else initNewBattle(false);
});
DOM.btnContinue.addEventListener('click', () => { RetroSFX.click(); loadSavedBattle(); });
if (DOM.btnToMap) {
  DOM.btnToMap.addEventListener('click', () => {
    if (state.isResolving || duelState.active) return;
    RetroSFX.click();
    if (state.battleContext === 'quick_skirmish') {
      returnToTitle();
      return;
    }
    if (state.battleContext === 'event_replay') {
      if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.exitEventReplay === 'function') {
        TacticalEventSystem.exitEventReplay();
      } else {
        enterMapPhase({ grantSafe: true, saveNow: false });
      }
      return;
    }
    if (state.battleContext === 'traveler_spar') {
      const trav = (typeof TravelerSparBackup !== 'undefined') ? TravelerSparBackup.getActiveTraveler() : null;
      if (trav && typeof MapExplorer !== 'undefined' && typeof MapExplorer.stepBackFromNode === 'function') {
        MapExplorer.stepBackFromNode(trav);
      }
      enterMapPhase({
        grantSafe: true,
        saveNow: false,
        announce: `已結束與【${trav ? trav.name : '神祕旅將'}】的切磋，主線兵力完整保留！`
      });
      return;
    }
    if (state.battleContext === 'squad_vs') {
      const curCode = state.squadChallengeCode;
      returnToTitle();
      PvpSetup.open('squad_code', curCode);
      return;
    }
    if (state.battleContext === 'six_generals') {
      TravelerSparBackup.restoreIfNeeded();
      returnToTitle();
      BossRushEngine.open(null, 'six_generals');
      return;
    }
    if (state.battleContext === 'boss_rush') {
      BossRushEngine.onRunEnded('retreat');
      returnToTitle();
      BossRushEngine.open();
      return;
    }
    if (state.battleContext === 'daily') {
      const curDateKey = state.dailyTrialDateKey;
      returnToTitle();
      DailyTrialEngine.open(curDateKey);
      return;
    }
    const activeCh = CampaignEngine.getActiveChapter();
    if (CampaignEngine.isNodeChapter() && state.activeNodeId) {
      const nd = CampaignEngine.getNode(activeCh.id, state.activeNodeId);
      if (nd && Math.hypot(mapState.x - nd.x, mapState.y - nd.y) <= 44) {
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
      announce: state.hasActiveBattle
        ? `暫返【${activeCh.mapTitle}】（1.8 秒／6 步安全緩衝，點「續戰」可回原戰局）`
        : `返回【${activeCh.mapTitle}】地圖（1.8 秒／6 步安全緩衝）`
    });
  });
}
if (DOM.btnMapToBattle) {
  DOM.btnMapToBattle.addEventListener('click', () => {
    RetroSFX.click();
    resumeActiveBattleFromMap();
  });
}
if (DOM.btnMapSfx) {
  DOM.btnMapSfx.addEventListener('click', () => {
    RetroSFX.toggle();
    if (!RetroSFX.isEnabled()) VoiceAnnouncer.cancel();
    syncSfxButtonUi();
    if (RetroSFX.isEnabled()) RetroSFX.click();
  });
}
if (DOM.btnMapTitle) {
  DOM.btnMapTitle.addEventListener('click', () => {
    RetroSFX.click();
    saveProgress(false, 'map');
    returnToTitle();
  });
}
if (DOM.mapHudTitle) {
  const openAtlasFromMap = () => {
    if (state.gamePhase !== 'map') return;
    RetroSFX.click();
    CampHub.open('campaign');
  };
  DOM.mapHudTitle.addEventListener('click', openAtlasFromMap);
  DOM.mapHudTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAtlasFromMap(); }
  });
}
if (DOM.btnMapCampHeal) {
  DOM.btnMapCampHeal.addEventListener('click', () => {
    if (mapState.zone === 'camp') MapExplorer.campRest();
    else MapExplorer.marchBackToCamp();
  });
}
const handleQuickSfxToggle = () => {
  RetroSFX.toggle();
  if (!RetroSFX.isEnabled()) VoiceAnnouncer.cancel();
  syncSfxButtonUi();
  if (RetroSFX.isEnabled()) RetroSFX.click();
};
if (DOM.btnSfxToggle) DOM.btnSfxToggle.addEventListener('click', handleQuickSfxToggle);
if (DOM.btnTitleSfx) DOM.btnTitleSfx.addEventListener('click', handleQuickSfxToggle);
if (DOM.audioMixerState) DOM.audioMixerState.addEventListener('click', handleQuickSfxToggle);
if (DOM.sliderBgmVol) {
  DOM.sliderBgmVol.addEventListener('input', (e) => {
    RetroSFX.setBgmVolume(Number(e.target.value) / 100);
    syncSfxButtonUi();
  });
}
if (DOM.sliderSfxVol) {
  DOM.sliderSfxVol.addEventListener('input', (e) => {
    RetroSFX.setSfxVolume(Number(e.target.value) / 100);
    syncSfxButtonUi();
  });
  DOM.sliderSfxVol.addEventListener('change', () => {
    if (RetroSFX.isEnabled()) RetroSFX.click();
  });
}
[DOM.btnAudioProfileStd, DOM.btnAudioProfileNight].forEach((btn) => {
  if (!btn) return;
  btn.addEventListener('click', () => {
    RetroSFX.setAudioProfile(btn.dataset.audioProfile);
    syncSfxButtonUi();
    if (RetroSFX.isEnabled()) RetroSFX.click();
  });
});
if (DOM.popoverAudioEra) {
  DOM.popoverAudioEra.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-audio-era]');
    if (!btn) return;
    if (typeof RetroSFX.setAudioEra === 'function') RetroSFX.setAudioEra(btn.dataset.audioEra);
    syncSfxButtonUi();
    if (RetroSFX.isEnabled()) RetroSFX.click();
  });
}
if (DOM.btnAudioVoice) {
  DOM.btnAudioVoice.addEventListener('click', () => {
    v2Prefs.voiceAnnounce = !v2Prefs.voiceAnnounce;
    if (!v2Prefs.voiceAnnounce) {
      VoiceAnnouncer.cancel();
    } else if (RetroSFX.isEnabled() && typeof VoiceAnnouncer.speakTest === 'function') {
      VoiceAnnouncer.speakTest();
    }
    saveV2Prefs();
    syncSfxButtonUi();
    if (RetroSFX.isEnabled()) RetroSFX.click();
  });
}
const mixerTriggers = [DOM.btnAudioMixer, DOM.btnTitleMixer, DOM.btnMapMixer].filter(Boolean);
if (DOM.audioMixerPopover && mixerTriggers.length > 0) {
  if (Object.hasOwn(HTMLElement.prototype, 'popover')) {
    DOM.audioMixerPopover.addEventListener('toggle', (e) => {
      const isOpen = e.newState === 'open';
      mixerTriggers.forEach((btn) => btn.setAttribute('aria-expanded', String(isOpen)));
      if (isOpen) {
        syncSfxButtonUi();
        if (typeof VoiceAnnouncer !== 'undefined' && typeof VoiceAnnouncer.primeVoices === 'function') {
          VoiceAnnouncer.primeVoices();
        }
      }
    });
  } else {
    // 舊版瀏覽器無原生 Popover API 時的輕量降級開關
    mixerTriggers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = DOM.audioMixerPopover.classList.toggle('is-fallback-open');
        mixerTriggers.forEach((b) => b.setAttribute('aria-expanded', String(isOpen)));
        if (isOpen) {
          syncSfxButtonUi();
          if (typeof VoiceAnnouncer !== 'undefined' && typeof VoiceAnnouncer.primeVoices === 'function') {
            VoiceAnnouncer.primeVoices();
          }
        }
      });
    });
    document.addEventListener('click', (e) => {
      if (!DOM.audioMixerPopover.classList.contains('is-fallback-open')) return;
      if (!DOM.audioMixerPopover.contains(e.target) && !mixerTriggers.includes(e.target)) {
        DOM.audioMixerPopover.classList.remove('is-fallback-open');
        mixerTriggers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
      }
    });
  }
}
DOM.btnQuickRestart.addEventListener('click', () => openDrawer('restart'));
DOM.btnDrawerClose.addEventListener('click', () => closeDrawer(true));
DOM.drawerBackdrop.addEventListener('click', (e) => { if (e.target === DOM.drawerBackdrop) closeDrawer(true); });

DOM.btnDuelEntry.addEventListener('click', () => openDuelModal());
if (DOM.btnAllyGuard) {
  DOM.btnAllyGuard.addEventListener('click', () => handleAllyGuard());
}
if (DOM.btnBondCombo) {
  DOM.btnBondCombo.addEventListener('click', () => {
    if (typeof BondComboSystem !== 'undefined' && BondComboSystem.canCast()) {
      openDrawer('bond');
    }
  });
}
DOM.duelActions.addEventListener('click', (e) => {
  const btn = e.target.closest('.duel-move-btn');
  if (!btn || btn.disabled) return;
  handleDuelMove(btn.dataset.move);
});
if (DOM.btnDuelCancel) {
  DOM.btnDuelCancel.addEventListener('click', () => cancelDuelModal());
}
DOM.btnDuelFinish.addEventListener('click', () => {
  RetroSFX.click();
  settleAndCloseDuel();
});
if (DOM.btnDuelRematch) {
  DOM.btnDuelRematch.addEventListener('click', () => {
    if (duelState.mode !== 'pvp' || !duelState.finished || duelState.locked) return;
    RetroSFX.click();
    const fmt = duelState.pvpFormat === '3v3' ? '3v3' : '1v1';
    const p1Ids = Array.isArray(duelState.pvpP1Queue) && duelState.pvpP1Queue.length > 0
      ? duelState.pvpP1Queue.map((u) => u.id)
      : [duelState.challengerId || 'shin'];
    const p2Ids = Array.isArray(duelState.pvpP2Queue) && duelState.pvpP2Queue.length > 0
      ? duelState.pvpP2Queue.map((u) => u.id)
      : [duelState.targetId || 'bakukoshin'];
    openPvpDuelModal(p1Ids, p2Ids, fmt);
  });
}
DOM.duelDialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (!duelState.active) return;
  if (duelState.finished) {
    settleAndCloseDuel();
  } else if (canCancelDuel()) {
    cancelDuelModal();
  } else {
    DOM.duelClashBadge.textContent = '交鋒已開，請分出勝負！';
    DOM.duelClashBadge.className = 'duel-clash-badge';
  }
});

DOM.cmdGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.cmd-btn');
  if (!btn || btn.disabled) return;
  const cmd = btn.dataset.cmd;
  if (cmd === 'attack') handleSingleAttack();
  else if (cmd === 'allout') handleAllOutAttack();
  else if (cmd === 'tactics') openDrawer('tactics');
  else if (cmd === 'formation') openDrawer('formation');
  else if (cmd === 'items') openDrawer('items');
  else if (cmd === 'retreat') openDrawer('retreat');
});

if (DOM.btnResultShare) {
  DOM.btnResultShare.addEventListener('click', () => {
    RetroSFX.click();
    ShareCard.open({ mode: state.lastBattleSummary ? 'highlight' : undefined });
  });
}
if (DOM.btnResultDailyCopy) {
  DOM.btnResultDailyCopy.addEventListener('click', async () => {
    RetroSFX.click();
    const curL = MuseCopy.getLang();
    const isRush = state.battleContext === 'boss_rush';
    const isSquadVs = state.battleContext === 'squad_vs';
    const myCode = isSquadVs ? SquadChallengeArena.encodeMySquadCode() : '';
    const text = isSquadVs
      ? (typeof SquadChallengeArena.buildInviteShareText === 'function'
          ? SquadChallengeArena.buildInviteShareText(myCode)
          : SquadChallengeArena.buildChallengeUrl(myCode))
      : isRush
        ? BossRushEngine.buildShareText()
        : DailyTrialEngine.buildWordleShareText(DailyTrialEngine.getLastRun() || state.dailyTrialDateKey);
    const ok = await ShareCard.copyTextSafe(text);
    const dUiCopy = (typeof getDailyUiText === 'function') ? getDailyUiText() : null;
    const sqOk = curL === 'en' ? `✅ Copied ?vs=${myCode} Invite!` : curL === 'ja' ? `✅ 対戦招待(${myCode})複製済！` : curL === 'ko' ? `✅ 대전 초대(${myCode}) 복사!` : `✅ 已複製約戰邀請（?vs=${myCode}）！`;
    const sqFb = curL === 'en' ? `📋 My Code: ${myCode}` : curL === 'ja' ? `📋 対戦コード：${myCode}` : curL === 'ko' ? `📋 내 코드: ${myCode}` : `📋 我的約戰碼：${myCode}`;
    const rushOk = curL === 'en' ? '✅ Copied Rush Report!' : curL === 'ja' ? '✅ 連戦戦報を複製済！' : curL === 'ko' ? '✅ 연전 전보 복사!' : '✅ 已複製連戰戰報！';
    const rushFb = curL === 'en' ? '📋 Open Share Card' : curL === 'ja' ? '📋 戦報カードを開く' : curL === 'ko' ? '📋 전보 카드 열기' : '📋 請點「分享戰報卡」';
    DOM.btnResultDailyCopy.textContent = ok
      ? (isSquadVs ? sqOk : isRush ? rushOk : ((dUiCopy && dUiCopy.copiedOk) || '✅ 已複製戰報與約戰連結！'))
      : (isSquadVs ? sqFb : isRush ? rushFb : ((dUiCopy && dUiCopy.copiedFallback) || '📋 請點「檢視今日試煉」複製'));
    setTimeout(() => {
      if (DOM.btnResultDailyCopy) {
        const lReset = MuseCopy.getLang();
        const dUiReset = (typeof getDailyUiText === 'function') ? getDailyUiText() : null;
        DOM.btnResultDailyCopy.textContent = state.battleContext === 'squad_vs'
          ? (lReset === 'en' ? '📤 Share My Squad Link' : lReset === 'ja' ? '📤 対戦リンク複製' : lReset === 'ko' ? '📤 내 대전 링크 복사' : '📤 複製我的約戰連結')
          : (state.battleContext === 'boss_rush'
              ? (lReset === 'en' ? '📋 Copy Rush Report' : lReset === 'ja' ? '📋 連戦戦報複製' : lReset === 'ko' ? '📋 연전 전보 복사' : '📋 複製連戰戰報')
              : ((dUiReset && dUiReset.resBtnCopy) || '📋 複製試煉戰報'));
      }
    }, 2200);
  });
}
if (DOM.btnResultNextCh) {
  DOM.btnResultNextCh.addEventListener('click', () => {
    const nextId = DOM.btnResultNextCh.dataset.nextChId;
    if (!nextId) return;
    RetroSFX.click();
    DOM.resultOverlay.classList.add('hidden');
    CampaignEngine.switchChapter(nextId, { enterMap: true });
  });
}
if (DOM.btnResultMap) {
  DOM.btnResultMap.addEventListener('click', () => {
    RetroSFX.click();
    if (state.battleContext === 'quick_skirmish') {
      returnToTitle();
      return;
    }
    if (state.battleContext === 'event_replay') {
      if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.exitEventReplay === 'function') {
        TacticalEventSystem.exitEventReplay();
      } else {
        enterMapPhase({ grantSafe: true, saveNow: false });
      }
      return;
    }
    if (state.battleContext === 'traveler_spar') {
      const trav = TravelerSparBackup.getActiveTraveler();
      enterMapPhase({
        grantSafe: true,
        saveNow: false,
        announce: `結束與【${trav ? trav.name : '神祕旅將'}】的切磋！主線隊伍兵力完整還原。`
      });
      return;
    }
    if (state.battleContext === 'squad_vs') {
      const curCode = state.squadChallengeCode;
      returnToTitle();
      PvpSetup.open('squad_code', curCode);
      return;
    }
    if (state.battleContext === 'six_generals') {
      TravelerSparBackup.restoreIfNeeded();
      returnToTitle();
      BossRushEngine.open(null, 'six_generals');
      return;
    }
    if (state.battleContext === 'boss_rush') {
      returnToTitle();
      BossRushEngine.open();
      return;
    }
    if (state.battleContext === 'daily') {
      const curDateKey = state.dailyTrialDateKey;
      returnToTitle();
      DailyTrialEngine.open(curDateKey);
      return;
    }
    const activeCh = CampaignEngine.getActiveChapter();
    if (getLiving(state.allies).length === 0) {
      // 戰敗後回起點營地重整，滿血恢復並保留探索進度與編隊
      state.allies = cloneRoster(getActiveSquadDefs(), 'ally');
      if (v2Progress.oukiUnlocked) ensureOukiInParty(true);
      state.maxSp = getMaxSpLimit();
      state.sp = state.maxSp;
      state.items.rations = Math.max(state.items.rations || 0, getBaseRationsLimit());
      const sp = CampaignEngine.getMapSpawn(activeCh.id);
      mapState.x = sp.x;
      mapState.y = sp.y;
      mapState.facing = sp.facing;
      mapState.zone = 'camp';
      mapState.trail = createDefaultTrail(mapState.x, mapState.y, mapState.facing);
      enterMapPhase({
        grantSafe: true,
        saveNow: true,
        announce: '撤回前進營地完成重整！全軍兵力已恢復。'
      });
    } else {
      const isNodeCh = CampaignEngine.isNodeChapter();
      const nextNode = isNodeCh ? CampaignEngine.getNextNode(activeCh.id) : null;
      const theme = CampaignEngine.getMapTheme(activeCh.id);
      const announce = isNodeCh
        ? (nextNode ? `返回【${activeCh.mapTitle}】！下一節點：【${nextNode.label}】` : `🏆 ${theme.clearTag}！`)
        : (mapState.bossCleared ? '凱旋重返蛇甘平原！東北隘口已正式攻克！' : `重返【${activeCh.mapTitle}】！獲得 1.8 秒／6 步安全緩衝。`);
      enterMapPhase({
        grantSafe: true,
        saveNow: true,
        announce
      });
    }
  });
}
DOM.btnResultRestart.addEventListener('click', () => {
  RetroSFX.click();
  if (state.battleContext === 'quick_skirmish') {
    if (typeof initQuickSkirmish === 'function') initQuickSkirmish();
    else returnToTitle();
  } else if (state.battleContext === 'event_replay') {
    const rep = (typeof TravelerSparBackup !== 'undefined' && TravelerSparBackup.getActiveEventReplay)
      ? TravelerSparBackup.getActiveEventReplay()
      : null;
    if (rep && typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.launchEventReplay === 'function') {
      DOM.resultOverlay.classList.add('hidden');
      TacticalEventSystem.launchEventReplay(rep.chId, rep.nodeId, rep.source || 'camp', rep.returnScreen || 'map');
    } else if (typeof TacticalEventSystem !== 'undefined' && typeof TacticalEventSystem.exitEventReplay === 'function') {
      TacticalEventSystem.exitEventReplay();
    }
  } else if (state.battleContext === 'traveler_spar') {
    const trav = TravelerSparBackup.getActiveTraveler();
    if (trav && typeof MapExplorer !== 'undefined' && MapExplorer.launchTravelerSpar) {
      MapExplorer.launchTravelerSpar(trav);
    }
  } else if (state.battleContext === 'squad_vs') {
    SquadChallengeArena.launchCodeChallenge(state.squadChallengeCode);
  } else if (state.battleContext === 'six_generals') {
    const curTrialId = state.activeSixGeneralsId;
    DOM.resultOverlay.classList.add('hidden');
    BossRushEngine.startSixGeneralsTrial(curTrialId);
  } else if (state.battleContext === 'boss_rush') {
    BossRushEngine.startRun();
  } else if (state.battleContext === 'daily') {
    DailyTrialEngine.launch(state.dailyTrialDateKey, state.dailyTrialTier || 'standard');
  } else {
    initNewBattle(true);
  }
});
DOM.btnResultTitle.addEventListener('click', () => { RetroSFX.click(); returnToTitle(); });

// Modern Web Guidance: closedby="any" 降級支援（Safari 等尚未支援 closedBy 屬性之瀏覽器）
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
  });
}

// 切背景與離開頁面立即落盤防遺失
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushPendingSave();
});
window.addEventListener('pagehide', () => flushPendingSave());

let resizeTimer = null;
window.addEventListener('resize', () => {
  if (resizeTimer) cancelAnimationFrame(resizeTimer);
  resizeTimer = requestAnimationFrame(() => {
    resizeTimer = null;
    if (state.gamePhase === 'battle') {
      DOM.logList.scrollTop = DOM.logList.scrollHeight;
      if (typeof BattleVfxEngine !== 'undefined') BattleVfxEngine.resize();
      if (typeof BattleClashStage !== 'undefined') BattleClashStage.syncStandby();
    }
    if (state.gamePhase === 'map') MapExplorer.resize();
    ShinVoxelSprite.resizeAll();
  });
});

// PWA 離線快取 Service Worker 註冊與新版頂列精簡提示（不撐爆 56px 頂列）
const SwUpdater = (() => {
  let waitingWorker = null;
  let updateReady = false;
  let refreshing = false;
  const buttons = [DOM.btnTitleSwUpdate, DOM.btnMapSwUpdate, DOM.btnBattleSwUpdate].filter(Boolean);

  function syncButtons() {
    buttons.forEach((btn) => btn.classList.toggle('hidden', !updateReady));
  }

  const APP_BUILD_VERSION = 'feixin-tactics-v62';
  let silentTakeover = false;

  function queryWorkerVersion(worker) {
    return new Promise((resolve) => {
      if (!worker || typeof MessageChannel === 'undefined') {
        resolve(null);
        return;
      }
      let settled = false;
      const done = (v) => {
        if (settled) return;
        settled = true;
        resolve(v);
      };
      const timer = setTimeout(() => done(null), 1200);
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (ev) => {
          clearTimeout(timer);
          done(ev && ev.data && typeof ev.data.version === 'string' ? ev.data.version : null);
        };
        worker.postMessage({ type: 'GET_VERSION' }, [ch.port2]);
      } catch (_) {
        clearTimeout(timer);
        done(null);
      }
    });
  }

  function evaluateCandidateWorker(worker) {
    if (!worker) return;
    queryWorkerVersion(worker).then((ver) => {
      // v51：若瀏覽器已透過 NetworkFirst 載入最新同版頁面，waiting SW 僅做靜默接管而不誤彈「↻ 新版」
      if (ver && ver === APP_BUILD_VERSION) {
        silentTakeover = true;
        waitingWorker = null;
        updateReady = false;
        syncButtons();
        try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (_) {}
        return;
      }
      markReady(worker);
    });
  }

  function markReady(worker) {
    waitingWorker = worker || null;
    updateReady = true;
    syncButtons();
  }

  function hideNotice() {
    updateReady = false;
    syncButtons();
  }

  function applyUpdate() {
    if (!updateReady) return;
    silentTakeover = false;
    if (RetroSFX.isEnabled()) RetroSFX.click();
    // 更新重載前強制落盤，避免地圖或戰局進度遺失（獨立模式／事件重演不覆寫主線存檔）
    const isIsolated = state.battleContext === 'daily' || state.battleContext === 'boss_rush' || state.battleContext === 'squad_vs' || state.battleContext === 'traveler_spar' || state.battleContext === 'quick_skirmish' || state.battleContext === 'event_replay' || state.battleContext === 'six_generals';
    if (!isIsolated && (state.gamePhase === 'map' || (state.gamePhase === 'battle' && state.phase !== 'defeat'))) {
      saveProgress(false, state.phase === 'victory' ? 'map' : state.gamePhase);
    } else {
      flushPendingSave();
      saveV2Meta();
    }
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }

  buttons.forEach((btn) => btn.addEventListener('click', applyUpdate));

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    let hadControllerAtBoot = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadControllerAtBoot) {
        hadControllerAtBoot = true;
        return;
      }
      if (silentTakeover) {
        silentTakeover = false;
        return;
      }
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) {
          evaluateCandidateWorker(reg.waiting);
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              evaluateCandidateWorker(reg.waiting || installing);
            }
          });
        });
      }).catch(() => {});
    });
  }

  return {
    showNotice: (worker = null) => markReady(worker),
    hideNotice,
    applyUpdate,
    buildVersion: APP_BUILD_VERSION,
    getState: () => ({ updateReady, hasWaitingWorker: Boolean(waitingWorker), buildVersion: APP_BUILD_VERSION })
  };
})();
window[GAME_CONFIG.namespace].SwUpdater = SwUpdater;

document.getElementById('title-game-name').textContent = GAME_CONFIG.stage.gameTitle;
applyV2VisualPrefs();
syncSfxButtonUi();
refreshTitleSaveState();
RetroSFX.setBgmMode('title', { fromStartup: true });

// 若連結附帶 ?daily=YYYY-MM-DD|YYYYMMDD|today（可選 &tier=shura&rival=...）、?rush=YYYYWww|weekly 或 ?vs=XXXXXX（向下相容 ?duel=XXXXXX），啟動後自動開啟對應挑戰大廳
const urlDailyKey = DailyTrialEngine.getUrlDailyKey();
const urlDailyTier = typeof DailyTrialEngine.getUrlDailyTier === 'function' ? DailyTrialEngine.getUrlDailyTier() : null;
const urlRival = DailyTrialEngine.getUrlRival();
const urlRushKey = BossRushEngine.getUrlRushKey();
const urlRushRival = BossRushEngine.getUrlRushRival();
const urlDuelCode = (!urlDailyKey && !urlRival && !urlRushKey && !urlRushRival) ? SquadChallengeArena.getUrlDuelCode() : null;
if (urlRushKey || urlRushRival) {
  const targetWeekKey = urlRushKey || BossRushEngine.getCurrentWeekKey();
  if (urlRushRival) BossRushEngine.setActiveRushRival(urlRushRival, targetWeekKey);
  requestAnimationFrame(() => BossRushEngine.open(targetWeekKey));
} else if (urlDailyKey || urlRival) {
  const targetDailyKey = urlDailyKey || DailyTrialEngine.getTodayKey();
  if (urlRival) DailyTrialEngine.setActiveRival(urlRival, targetDailyKey);
  requestAnimationFrame(() => DailyTrialEngine.open(targetDailyKey, urlDailyTier));
} else if (urlDuelCode) {
  requestAnimationFrame(() => PvpSetup.open('squad_code', urlDuelCode, { fromUrlInvite: true }));
}

// 閒置預烘焙全角色待機精靈快取，進戰場／地圖零首幀卡頓
const schedulePrebake = window.requestIdleCallback || ((cb) => setTimeout(cb, 260));
schedulePrebake(() => {
  ShinVoxelSprite.prebakeAll(56);
});

// v62 P3：瀏覽器返回鍵站內導航保護（零背景排程；開啟彈窗優先關窗 → 戰鬥開撤退選單 → 地圖回標題 → 標題放行離站）
(() => {
  if (typeof window === 'undefined' || !window.history || typeof window.history.pushState !== 'function') return;
  const armHistoryGuard = (tag) => {
    try {
      if (!window.history.state || window.history.state.feixinGuard !== tag) {
        window.history.pushState({ feixinGuard: tag }, '', window.location.href);
      }
    } catch (_) {}
  };
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest && e.target.closest('#btn-start-map, #btn-continue, #btn-start-new, #btn-title-daily, #btn-title-rush, #btn-title-codex, #btn-title-settings, #btn-title-guide');
    if (btn) armHistoryGuard('active');
  }, true);
  window.addEventListener('popstate', () => {
    const openDialogs = [...document.querySelectorAll('dialog[open]')];
    if (openDialogs.length > 0) {
      openDialogs[openDialogs.length - 1].close();
      if (state.gamePhase !== 'title') armHistoryGuard('active');
      return;
    }
    if (state.gamePhase === 'battle') {
      if (v2Prefs.autoBattle) {
        v2Prefs.autoBattle = false;
        saveV2Prefs();
        applyV2VisualPrefs();
      }
      if (!state.isResolving && !duelState.active && typeof openDrawer === 'function') {
        openDrawer('retreat');
      }
      armHistoryGuard('active');
      return;
    }
    if (state.gamePhase === 'map') {
      if (typeof returnToTitle === 'function') returnToTitle();
    }
  });
})();
