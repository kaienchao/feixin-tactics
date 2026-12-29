#!/usr/bin/env node
/**
 * 《吞食戰國：飛信傳》20 秒短影片分鏡自動化錄製＆門禁測試腳本（零外部依賴，Node 22 + Chrome CDP + ffmpeg）
 *
 * 原則：
 * - 不修改任何遊戲邏輯、不新增 localStorage 鍵（嚴守 tstd_feixin_v1_{save,prefs,meta}）、不破壞新局預設靜音與零排程
 * - 自動驗證：新局預設靜音、0 Console Error / PageError、0 HTTP 404、0 橫向溢位、4 段分鏡準時到位
 *
 * 用法：
 *   node scripts/record_promo_20s.mjs
 *   node scripts/record_promo_20s.mjs --aspect 9x16 --out /tmp/feixin-promo
 *   node scripts/record_promo_20s.mjs --url https://kaienchao.github.io/feixin-tactics/ --aspect 16x9
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

// -------------------- CLI 參數解析 --------------------
const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}
const hasFlag = (flag) => args.includes(flag);

const ASPECT = getArg('--aspect', '9x16'); // '9x16' (LINE/Reels/Shorts 豎屏) | '16x9' (桌機橫屏)
const TARGET_URL = getArg('--url', '');
const OUT_DIR = path.resolve(getArg('--out', path.join(os.tmpdir(), `feixin-promo-20s-${ASPECT}`)));
const KEEP_FRAMES = hasFlag('--keep-frames');
const NO_CAPTIONS = hasFlag('--no-captions');
const SILENT_MODE = hasFlag('--silent');
const TOTAL_DURATION_SEC = 20.0;

// 6 段繁中短影音大字壓字分鏡（與 20 秒操作節拍 1:1 對齊）
const CAPTION_BEATS = [
  {
    id: 'cap_1a',
    start: 0.08,
    end: 2.05,
    kicker: '⚔ 免下載・網頁直玩',
    headline: '打開重溫 FC 吞食天地！',
    sub: '',
    pos9x16: 'bottom',
    pos16x9: 'bottom'
  },
  {
    id: 'cap_1b',
    start: 2.15,
    end: 4.95,
    kicker: '🗺 五將列隊探索',
    headline: '草叢藏 25 件暗寶金箱！',
    sub: '',
    pos9x16: 'upper',
    pos16x9: 'bottom'
  },
  {
    id: 'cap_2',
    start: 5.08,
    end: 9.92,
    kicker: '⚡ 2× 加速＋AUTO 爽刷',
    headline: '火燒連營直接炸場！',
    sub: '',
    pos9x16: 'bottom',
    pos16x9: 'bottom'
  },
  {
    id: 'cap_3a',
    start: 10.08,
    end: 13.02,
    kicker: '🔥 BOSS 鐵壁護盾',
    headline: '抓弱點破防逆轉戰局！',
    sub: '',
    pos9x16: 'bottom',
    pos16x9: 'bottom'
  },
  {
    id: 'cap_3b',
    start: 13.12,
    end: 15.92,
    kicker: '⚔ 熱血一騎討',
    headline: '三招博弈一決勝負！',
    sub: '',
    pos9x16: 'lower_edge',
    pos16x9: 'bottom'
  },
  {
    id: 'cap_4',
    start: 16.05,
    end: 19.98,
    kicker: '♪ 8-bit／16-bit 音源任你切',
    headline: '手機電腦免費開戰！',
    sub: '👉 kaienchao.github.io/feixin-tactics',
    pos9x16: 'bottom',
    pos16x9: 'bottom'
  }
];

const VIEWPORTS = {
  '9x16': { width: 375, height: 667, dpr: 2, outW: 720, outH: 1280 },
  '16x9': { width: 1280, height: 720, dpr: 1, outW: 1280, outH: 720 }
};
const VP = VIEWPORTS[ASPECT];
if (!VP) {
  console.error(`Unsupported --aspect "${ASPECT}". Use "9x16" or "16x9".`);
  process.exit(1);
}

const CHROME_BIN = process.env.CHROME_BIN
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .find((p) => fs.existsSync(p));
if (!CHROME_BIN) {
  console.error('Could not find Chrome/Chromium binary. Set CHROME_BIN=/path/to/chrome.');
  process.exit(1);
}

function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// -------------------- 內建零依賴靜態伺服器 --------------------
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let rel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
      if (!rel || rel.endsWith('/')) rel += 'index.html';
      const filePath = path.resolve(rootDir, rel);
      if (!filePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

// -------------------- 精簡零依賴 Chrome DevTools Protocol 客戶端 --------------------
class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.seq = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', (err) => reject(err));
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
        if (msg.id) {
          const p = this.pending.get(msg.id);
          if (p) {
            this.pending.delete(msg.id);
            if (msg.error) p.reject(new Error(`CDP ${p.method}: ${msg.error.message}`));
            else p.resolve(msg.result);
          }
        } else if (msg.method) {
          const set = this.listeners.get(msg.method);
          if (set) {
            for (const fn of set) fn(msg.params);
          }
        }
      });
    });
  }

  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
  }

  off(method, fn) {
    this.listeners.get(method)?.delete(fn);
  }

  async eval(fnBody) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(${fnBody})()`,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  close() {
    try { this.ws?.close(); } catch {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForChromeDebugUrl(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(120);
  }
  throw new Error('Timed out waiting for Chrome DevTools debugging endpoint');
}

// -------------------- 20 秒 4 鏡分鏡腳本主程序 --------------------
async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const framesDir = path.join(OUT_DIR, 'frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  let staticSrv = null;
  let chromeProc = null;
  let cdp = null;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feixin-promo-chrome-'));

  const consoleErrors = [];
  const pageErrors = [];
  const http404s = [];
  const shotLog = [];

  try {
    let url = TARGET_URL;
    if (!url) {
      staticSrv = await startStaticServer(ROOT);
      url = staticSrv.url;
    }

    const debugPort = 9222 + Math.floor(Math.random() * 600);
    chromeProc = spawn(CHROME_BIN, [
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--disable-dev-shm-usage',
      '--autoplay-policy=no-user-gesture-required',
      '--hide-scrollbars',
      `--window-size=${VP.width},${VP.height}`,
      'about:blank'
    ], { stdio: 'ignore' });

    const wsUrl = await waitForChromeDebugUrl(debugPort);
    cdp = new CdpClient(wsUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: VP.width,
      height: VP.height,
      deviceScaleFactor: VP.dpr,
      mobile: ASPECT === '9x16'
    });

    // 零侵入 Web Audio 主輸出側錄掛載（僅於錄製階段旁路擷取 ctx.destination 立體聲 PCM，不改任何遊戲原始檔）
    if (!SILENT_MODE) {
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          const OrigAC = window.AudioContext || window.webkitAudioContext;
          if (!OrigAC) return;
          const origConnect = AudioNode.prototype.connect;
          const rec = {
            ctx: null,
            proc: null,
            chunksL: [],
            chunksR: [],
            recording: false,
            sampleRate: 48000,
            totalSamples: 0,
            tappedCount: 0
          };
          function ensureTap(ctx) {
            if (rec.proc && rec.ctx === ctx) return rec.proc;
            rec.ctx = ctx;
            rec.sampleRate = ctx.sampleRate || 48000;
            const proc = ctx.createScriptProcessor(2048, 2, 2);
            const silentSink = ctx.createGain();
            silentSink.gain.value = 0;
            silentSink.__promoSilentSink = true;
            proc.onaudioprocess = (ev) => {
              if (!rec.recording) return;
              const inL = ev.inputBuffer.getChannelData(0);
              const inR = ev.inputBuffer.numberOfChannels > 1 ? ev.inputBuffer.getChannelData(1) : inL;
              rec.chunksL.push(new Float32Array(inL));
              rec.chunksR.push(new Float32Array(inR));
              rec.totalSamples += inL.length;
            };
            origConnect.call(proc, silentSink);
            origConnect.call(silentSink, ctx.destination);
            rec.proc = proc;
            return proc;
          }
          AudioNode.prototype.connect = function patchedConnect(dest, ...rest) {
            const res = origConnect.call(this, dest, ...rest);
            try {
              if (dest && this.context && dest === this.context.destination && this !== rec.proc && !this.__promoSilentSink) {
                const tap = ensureTap(this.context);
                origConnect.call(this, tap);
                rec.tappedCount += 1;
              }
            } catch (_) {}
            return res;
          };
          window.__promoAudio = {
            start() {
              rec.chunksL = [];
              rec.chunksR = [];
              rec.totalSamples = 0;
              rec.recording = true;
              if (rec.ctx && rec.ctx.state === 'suspended') {
                try { rec.ctx.resume(); } catch (_) {}
              }
              return { sampleRate: rec.sampleRate, tappedCount: rec.tappedCount, ctxState: rec.ctx ? rec.ctx.state : 'uninitialized' };
            },
            stopAndExportWavBase64() {
              rec.recording = false;
              const sr = rec.sampleRate || 48000;
              const total = rec.totalSamples;
              if (total <= 0) return { sampleRate: sr, totalSamples: 0, durationSec: 0, peak: 0, tappedCount: rec.tappedCount, wavB64: '' };
              const numCh = 2;
              const dataBytes = total * numCh * 2;
              const buf = new ArrayBuffer(44 + dataBytes);
              const view = new DataView(buf);
              const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
              writeStr(0, 'RIFF');
              view.setUint32(4, 36 + dataBytes, true);
              writeStr(8, 'WAVE');
              writeStr(12, 'fmt ');
              view.setUint32(16, 16, true);
              view.setUint16(20, 1, true);
              view.setUint16(22, numCh, true);
              view.setUint32(24, sr, true);
              view.setUint32(28, sr * numCh * 2, true);
              view.setUint16(32, numCh * 2, true);
              view.setUint16(34, 16, true);
              writeStr(36, 'data');
              view.setUint32(40, dataBytes, true);
              let off = 44;
              let peak = 0;
              for (let c = 0; c < rec.chunksL.length; c++) {
                const L = rec.chunksL[c];
                const R = rec.chunksR[c];
                for (let i = 0; i < L.length; i++) {
                  const vl = Math.max(-1, Math.min(1, L[i]));
                  const vr = Math.max(-1, Math.min(1, R[i]));
                  const ap = Math.max(Math.abs(vl), Math.abs(vr));
                  if (ap > peak) peak = ap;
                  view.setInt16(off, vl < 0 ? Math.round(vl * 32768) : Math.round(vl * 32767), true);
                  view.setInt16(off + 2, vr < 0 ? Math.round(vr * 32768) : Math.round(vr * 32767), true);
                  off += 4;
                }
              }
              const bytes = new Uint8Array(buf);
              let bin = '';
              const step = 0x8000;
              for (let i = 0; i < bytes.length; i += step) {
                bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
              }
              return {
                sampleRate: sr,
                totalSamples: total,
                durationSec: +(total / sr).toFixed(3),
                peak: +peak.toFixed(4),
                tappedCount: rec.tappedCount,
                wavB64: btoa(bin)
              };
            }
          };
        })();`
      });
    }

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.text || 'Uncaught exception');
    });
    cdp.on('Network.responseReceived', (p) => {
      if (p.response && p.response.status >= 400) {
        http404s.push(`${p.response.status} ${p.response.url}`);
      }
    });

    // 1. 載入並做「新局預設靜音＋零鍵＋零溢位」門禁檢查
    console.log(`[1/5] Loading ${url} (${ASPECT}: ${VP.width}x${VP.height} @${VP.dpr}x)...`);
    await cdp.send('Page.navigate', { url });
    await sleep(1100);

    const freshGate = await cdp.eval(() => ({
      title: document.title,
      mutedDefault: typeof RetroSFX !== 'undefined' && RetroSFX.isEnabled() === false,
      initKeys: Object.keys(localStorage),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }));
    if (!freshGate.mutedDefault) throw new Error('Gate failed: fresh boot must default to muted!');
    if (freshGate.overflowX > 0) throw new Error(`Gate failed: title overflowX=${freshGate.overflowX}`);
    console.log(`      Fresh gate PASS: muted=${freshGate.mutedDefault}, keys=${freshGate.initKeys.length}, overflowX=${freshGate.overflowX}`);

    // 2. 預熱乾淨存檔（走真實 UI 跳過初次教學與開場對話，避免 20 秒錄影途中跳教學干擾）
    console.log('[2/5] Pre-warming clean post-tutorial save state (strictly 3 storage keys)...');
    await cdp.eval(async () => {
      document.getElementById('btn-start-map')?.click();
      await new Promise((r) => setTimeout(r, 250));
      const tutClose = document.getElementById('btn-map-tut-close');
      if (tutClose && !document.getElementById('map-tutorial-overlay')?.classList.contains('hidden')) {
        tutClose.click();
      }
      if (typeof FCDialogue !== 'undefined' && FCDialogue.isOpen()) {
        document.getElementById('btn-fc-dlg-skip')?.click();
      }
      // 標記戰鬥教學已完成並以標準「伍長」難度落盤，不新增任何 localStorage 鍵
      if (typeof v2Prefs !== 'undefined') {
        v2Prefs.battleTutorialDone = true;
        v2Prefs.mapTutorialDone = true;
        v2Prefs.difficulty = 'normal';
        v2Prefs.battleSpeed = 1;
        v2Prefs.autoBattle = false;
        if (typeof saveV2Prefs === 'function') saveV2Prefs();
      }
      await new Promise((r) => setTimeout(r, 120));
      // 切回標題畫面待命（留有「繼續進度」按鈕且體素精靈已預熱，首幀零停頓）
      document.getElementById('btn-map-title')?.click();
      await new Promise((r) => setTimeout(r, 200));
      // 確認沒有殘留的 #save-toast 干擾首幀（僅錄製期間在記憶體內避開自動存檔浮標，不改任何遊戲檔案）
      document.getElementById('save-toast')?.classList.remove('show');
      if (!document.getElementById('promo-rec-clean-style')) {
        const st = document.createElement('style');
        st.id = 'promo-rec-clean-style';
        st.textContent = '#save-toast { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }';
        document.head.appendChild(st);
      }
    });
    await sleep(600);

    // 3. 啟動實機遊戲原音（預設開音錄製，新局靜音門禁已於步驟 1 驗畢）＋ CDP Screencast 同步錄製 20.0 秒
    console.log(`[3/5] Recording 20.0s 4-beat storyboard${SILENT_MODE ? ' (silent)' : ' + live Web Audio BGM/SFX'}...`);
    if (!SILENT_MODE) {
      const audioBoot = await cdp.eval(() => {
        const sfxBtn = document.getElementById('btn-title-sfx');
        if (sfxBtn && typeof RetroSFX !== 'undefined' && !RetroSFX.isEnabled()) {
          sfxBtn.click();
        }
        if (typeof RetroSFX !== 'undefined' && typeof RetroSFX.setBgmMode === 'function') {
          RetroSFX.setBgmMode('title');
        }
        return window.__promoAudio ? window.__promoAudio.start() : null;
      });
      console.log(`      Live Web Audio tap active:`, JSON.stringify(audioBoot));
    }

    const frames = [];
    let recording = true;
    const recStartMs = Date.now();

    const onFrame = async (p) => {
      try {
        await cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId });
      } catch {}
      if (!recording) return;
      const elapsedSec = (Date.now() - recStartMs) / 1000;
      const idx = frames.length;
      const framePath = path.join(framesDir, `frame_${String(idx).padStart(5, '0')}.jpg`);
      fs.writeFileSync(framePath, Buffer.from(p.data, 'base64'));
      frames.push({ idx, t: elapsedSec, file: framePath });
    };
    cdp.on('Page.screencastFrame', onFrame);

    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 92,
      maxWidth: VP.width * VP.dpr,
      maxHeight: VP.height * VP.dpr,
      everyNthFrame: 1
    });

    const elapsed = () => +((Date.now() - recStartMs) / 1000).toFixed(2);
    const waitUntilSec = async (targetSec) => {
      const rem = Math.round((targetSec - (Date.now() - recStartMs) / 1000) * 1000);
      if (rem > 0) await sleep(rem);
    };
    const saveKeyframe = async (name) => {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(OUT_DIR, `${name}.png`);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      shotLog.push({ beat: name, tSec: elapsed(), file: outPath });
    };

    // ---- 鏡 1 (0.0s -> 5.0s)：主畫面五將行軍 -> 蛇甘平原五將列隊行軍 ----
    await waitUntilSec(1.1);
    await saveKeyframe('beat1a_title_march');

    await waitUntilSec(2.1);
    await cdp.eval(() => {
      document.getElementById('btn-continue')?.click();
    });
    await waitUntilSec(2.45);
    await cdp.eval(() => {
      if (typeof FCDialogue !== 'undefined' && FCDialogue.isOpen()) {
        document.getElementById('btn-fc-dlg-skip')?.click();
      }
      // 鏡 1 行軍段暫切「避敵」確保 2.5s-5.0s 順暢展示 5 人跟隨隊列與金箱，不被提早隨機遇敵打斷
      const encBtn = document.getElementById('btn-map-enc-mode');
      if (encBtn && typeof v2Prefs !== 'undefined') {
        for (let i = 0; i < 3 && v2Prefs.encounterMode !== 'avoid'; i += 1) encBtn.click();
      }
      document.getElementById('btn-map-autonav')?.click();
    });
    await waitUntilSec(4.0);
    await saveKeyframe('beat1b_map_march');

    // ---- 鏡 2 (5.0s -> 10.0s)：一般伏兵戰 + 2× 加速 + AUTO 連斬計策 ----
    await waitUntilSec(5.0);
    await cdp.eval(() => {
      const ns = window.tstd_feixin_v1;
      if (typeof FCDialogue !== 'undefined' && FCDialogue.isOpen()) {
        document.getElementById('btn-fc-dlg-skip')?.click();
      }
      const encBtn = document.getElementById('btn-map-enc-mode');
      if (encBtn && typeof v2Prefs !== 'undefined') {
        for (let i = 0; i < 3 && v2Prefs.encounterMode !== 'normal'; i += 1) encBtn.click();
      }
      if (typeof state !== 'undefined' && state.gamePhase === 'map') {
        ns.MapExplorer.triggerRandomEncounter('tallgrass', false);
      }
    });
    await waitUntilSec(5.65);
    await cdp.eval(() => {
      const spdBtn = document.getElementById('btn-speed-toggle');
      if (spdBtn && typeof v2Prefs !== 'undefined' && v2Prefs.battleSpeed !== 2) spdBtn.click();
      const autoBtn = document.getElementById('btn-auto-toggle');
      if (autoBtn && typeof v2Prefs !== 'undefined' && !v2Prefs.autoBattle) autoBtn.click();
    });
    await waitUntilSec(7.9);
    await saveKeyframe('beat2_auto_battle');

    // ---- 鏡 3 (10.0s -> 16.0s)：BOSS 縛虎申激戰 -> 火計破盾高光 -> 一騎討單挑 ----
    await waitUntilSec(10.0);
    await cdp.eval(() => {
      const ns = window.tstd_feixin_v1;
      if (typeof v2Prefs !== 'undefined' && v2Prefs.autoBattle) {
        document.getElementById('btn-auto-toggle')?.click();
      }
      document.getElementById('result-overlay')?.classList.add('hidden');
      ns.MapExplorer.launchBossGateBattle(false);
    });
    await waitUntilSec(10.9);
    await cdp.eval(() => {
      const ns = window.tstd_feixin_v1;
      if (typeof FCDialogue !== 'undefined' && FCDialogue.isOpen()) {
        document.getElementById('btn-fc-dlg-skip')?.click();
      }
      // 展示 BOSS 戰計策破盾高光（保留我方回合不觸發見切 QTE 遮畫面）
      if (typeof state !== 'undefined' && state.enemies && state.enemies[0]) {
        state.lockedEnemyId = state.enemies[0].id;
        state.enemies[0].shieldHits = 1;
      }
      if (typeof ns.executeTactic === 'function') {
        ns.executeTactic('fire_attack');
      } else if (typeof ns.triggerShieldBreakFlash === 'function') {
        ns.triggerShieldBreakFlash('縛虎申');
      }
    });
    await waitUntilSec(11.65);
    await saveKeyframe('beat3a_boss_clash');

    await waitUntilSec(13.1);
    await cdp.eval(() => {
      // 若有 QTE 立即點掉以免干擾轉場，隨即進入經典一騎討（信 vs 縛虎申）
      const qteOverlay = document.getElementById('qte-timing-overlay');
      if (qteOverlay && !qteOverlay.classList.contains('hidden')) {
        document.getElementById('btn-qte-tap')?.click();
      }
      if (typeof state !== 'undefined') {
        state.isResolving = false;
        state.phase = 'player';
      }
      const duelBtn = document.getElementById('btn-duel-entry');
      if (duelBtn) {
        duelBtn.disabled = false;
        duelBtn.click();
      }
    });
    await waitUntilSec(13.9);
    await cdp.eval(() => {
      document.querySelector('.duel-move-btn[data-move="heavy"]')?.click();
    });
    await waitUntilSec(14.85);
    await saveKeyframe('beat3b_boss_duel');

    // ---- 鏡 4 (16.0s -> 20.0s)：設定／音源世代三段切換（boss_epic 現場從 純8-bit -> 8+16混合 -> 純16-bit） ----
    await waitUntilSec(16.0);
    await cdp.eval(() => {
      const duelDlg = document.getElementById('duel-dialog');
      if (duelDlg && duelDlg.open) duelDlg.close();
      if (typeof duelState !== 'undefined') duelState.active = false;
      // 切回 BOSS 史詩曲槽位，讓 8-bit 方波 -> 16-bit 銅管弦樂的世代升級對比一目了然、一聽就懂
      if (typeof RetroSFX !== 'undefined' && typeof RetroSFX.setBgmMode === 'function') {
        RetroSFX.setBgmMode('boss_epic');
      }
      const mixerBtn = document.getElementById('btn-audio-mixer');
      if (mixerBtn) mixerBtn.click();
    });
    await waitUntilSec(16.45);
    await cdp.eval(() => {
      const stateBtn = document.getElementById('audio-mixer-state');
      if (stateBtn && typeof RetroSFX !== 'undefined' && !RetroSFX.isEnabled()) {
        stateBtn.click();
      }
      document.querySelector('#popover-audio-era button[data-audio-era="8bit"]')?.click();
    });
    await waitUntilSec(17.7);
    await cdp.eval(() => {
      document.querySelector('#popover-audio-era button[data-audio-era="hybrid"]')?.click();
    });
    await waitUntilSec(18.85);
    await cdp.eval(() => {
      document.querySelector('#popover-audio-era button[data-audio-era="16bit"]')?.click();
    });
    await waitUntilSec(19.35);
    await saveKeyframe('beat4_audio_era');

    await waitUntilSec(TOTAL_DURATION_SEC);
    recording = false;
    cdp.off('Page.screencastFrame', onFrame);
    await cdp.send('Page.stopScreencast');

    // 3b. 匯出 20 秒實機 Web Audio 立體聲 WAV
    const wavPath = path.join(OUT_DIR, `promo_audio_${ASPECT}.wav`);
    let audioMeta = { enabled: !SILENT_MODE, captured: false, durationSec: 0, sampleRate: 0, peak: 0, meanVolumeDb: null, maxVolumeDb: null };
    if (!SILENT_MODE) {
      const exported = await cdp.eval(() => (window.__promoAudio ? window.__promoAudio.stopAndExportWavBase64() : null));
      if (exported && exported.wavB64 && exported.totalSamples > 0) {
        fs.writeFileSync(wavPath, Buffer.from(exported.wavB64, 'base64'));
        audioMeta = {
          enabled: true,
          captured: true,
          durationSec: exported.durationSec,
          sampleRate: exported.sampleRate,
          peak: exported.peak,
          tappedCount: exported.tappedCount,
          meanVolumeDb: null,
          maxVolumeDb: null
        };
        console.log(`      Captured live Web Audio WAV: ${exported.durationSec}s @ ${exported.sampleRate}Hz (peak=${exported.peak}, taps=${exported.tappedCount})`);
      } else {
        throw new Error(`Live Web Audio capture returned empty PCM: ${JSON.stringify(exported)}`);
      }
      if (audioMeta.peak < 0.01) {
        throw new Error(`Live Web Audio capture looks silent (peak=${audioMeta.peak})`);
      }
    }

    // 4. 錄後門禁總檢查（嚴守 3 存檔鍵、0 溢位、0 錯誤、0 404）
    const postGate = await cdp.eval(() => ({
      storageKeys: Object.keys(localStorage).sort(),
      audioEra: (typeof RetroSFX !== 'undefined' && typeof RetroSFX.getAudioEra === 'function')
        ? RetroSFX.getAudioEra()
        : (document.querySelector('#popover-audio-era .is-active')?.dataset.audioEra || null),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      hudHeight: Math.round((document.querySelector('.hud-bar') || document.querySelector('.map-hud'))?.getBoundingClientRect().height || 0)
    }));
    const allowedKeys = new Set(['tstd_feixin_v1_save', 'tstd_feixin_v1_prefs', 'tstd_feixin_v1_meta']);
    const illegalKeys = postGate.storageKeys.filter((k) => !allowedKeys.has(k));
    if (illegalKeys.length > 0) throw new Error(`Disallowed storage keys: ${illegalKeys.join(', ')}`);
    if (consoleErrors.length > 0) throw new Error(`Console errors: ${consoleErrors.join('; ')}`);
    if (pageErrors.length > 0) throw new Error(`Page errors: ${pageErrors.join('; ')}`);
    if (http404s.length > 0) throw new Error(`HTTP 4xx/5xx: ${http404s.join('; ')}`);
    if (postGate.overflowX > 0) throw new Error(`Post overflowX=${postGate.overflowX}`);
    if (postGate.hudHeight > 56) throw new Error(`Post hudHeight=${postGate.hudHeight} > 56`);

    console.log(`[4/5] Captured ${frames.length} screencast frames & ${shotLog.length} keyframes. Post gates PASS!`);

    // 4b. 若啟用繁中大字壓字版（預設開啟），於瀏覽器離屏 Canvas 繪製 6 張透明高畫質繁中字幕卡（零外部字型相依、支援 Emoji 與金框描邊）
    const capsDir = path.join(OUT_DIR, 'captions');
    const captionOverlays = [];
    if (!NO_CAPTIONS && frames.length > 0 && hasFfmpeg()) {
      fs.rmSync(capsDir, { recursive: true, force: true });
      fs.mkdirSync(capsDir, { recursive: true });
      const renderedCaps = await cdp.eval(`() => {
        const beats = ${JSON.stringify(CAPTION_BEATS)};
        const W = ${VP.outW};
        const H = ${VP.outH};
        const isVert = ${JSON.stringify(ASPECT === '9x16')};
        const fontStack = '"Noto Sans CJK TC", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
        return beats.map((b) => {
          const cv = document.createElement('canvas');
          cv.width = W;
          cv.height = H;
          const c = cv.getContext('2d');
          c.clearRect(0, 0, W, H);

          const hasSub = Boolean(b.sub);
          const boxW = isVert ? Math.round(W * 0.90) : Math.round(W * 0.68);
          const boxH = isVert ? (hasSub ? 176 : 138) : (hasSub ? 132 : 104);
          const boxX = Math.round((W - boxW) / 2);
          const pos = isVert ? b.pos9x16 : b.pos16x9;
          let boxY = H - boxH - (isVert ? 62 : 28);
          if (isVert && pos === 'upper') boxY = 188;
          else if (isVert && pos === 'lower_edge') boxY = H - boxH - 22;

          // 深藍黑半透明底卡 + 雙層復古金框與投影
          c.save();
          c.shadowColor = 'rgba(0, 0, 0, 0.72)';
          c.shadowBlur = 18;
          c.shadowOffsetY = 6;
          const grad = c.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
          grad.addColorStop(0, 'rgba(10, 17, 34, 0.92)');
          grad.addColorStop(1, 'rgba(6, 10, 22, 0.94)');
          c.fillStyle = grad;
          c.beginPath();
          c.roundRect(boxX, boxY, boxW, boxH, 12);
          c.fill();
          c.restore();

          c.strokeStyle = '#ffd84d';
          c.lineWidth = 3;
          c.beginPath();
          c.roundRect(boxX + 1.5, boxY + 1.5, boxW - 3, boxH - 3, 11);
          c.stroke();

          c.strokeStyle = 'rgba(77, 227, 255, 0.35)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.roundRect(boxX + 6, boxY + 6, boxW - 12, boxH - 12, 8);
          c.stroke();

          const cx = W / 2;
          // 頂行金青標籤
          const kickerSize = isVert ? 25 : 21;
          c.font = '800 ' + kickerSize + 'px ' + fontStack;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const kickerY = boxY + (isVert ? 36 : 29);
          c.lineWidth = 5;
          c.strokeStyle = 'rgba(4, 8, 16, 0.95)';
          c.strokeText(b.kicker, cx, kickerY);
          c.fillStyle = '#ffd84d';
          c.fillText(b.kicker, cx, kickerY);

          // 主標題大字（粗白亮金描邊，手機小窗一眼看清）
          const headSize = isVert ? 42 : 36;
          c.font = '900 ' + headSize + 'px ' + fontStack;
          const headY = boxY + (isVert ? (hasSub ? 90 : 94) : (hasSub ? 69 : 70));
          c.lineWidth = 8;
          c.strokeStyle = 'rgba(4, 8, 16, 0.98)';
          c.lineJoin = 'round';
          c.strokeText(b.headline, cx, headY);
          const textGrad = c.createLinearGradient(cx, headY - headSize * 0.5, cx, headY + headSize * 0.5);
          textGrad.addColorStop(0, '#ffffff');
          textGrad.addColorStop(0.65, '#fff6cc');
          textGrad.addColorStop(1, '#ffd84d');
          c.fillStyle = textGrad;
          c.fillText(b.headline, cx, headY);

          // 結尾網址 CTA
          if (hasSub) {
            const subSize = isVert ? 22 : 19;
            c.font = '800 ' + subSize + 'px ' + fontStack;
            const subY = boxY + boxH - (isVert ? 28 : 22);
            c.lineWidth = 4;
            c.strokeStyle = 'rgba(4, 8, 16, 0.95)';
            c.strokeText(b.sub, cx, subY);
            c.fillStyle = '#6cf0ff';
            c.fillText(b.sub, cx, subY);
          }

          return { id: b.id, start: b.start, end: b.end, pngB64: cv.toDataURL('image/png').split(',')[1] };
        });
      }`);
      for (const cap of renderedCaps) {
        const capFile = path.join(capsDir, `${cap.id}.png`);
        fs.writeFileSync(capFile, Buffer.from(cap.pngB64, 'base64'));
        captionOverlays.push({ id: cap.id, start: cap.start, end: cap.end, file: capFile });
      }
    }

    // 5. 使用 ffmpeg 輸出精準 20.00 秒 LINE / Reels / Shorts 相容有聲 H.264 + AAC MP4（純淨版 + 繁中大字壓字版）
    const mp4Path = path.join(OUT_DIR, `feixin_promo_20s_${ASPECT}.mp4`);
    const mp4SubPath = path.join(OUT_DIR, `feixin_promo_20s_${ASPECT}_sub.mp4`);
    let encodedMp4 = null;
    let encodedSubMp4 = null;
    const subPreviews = [];

    if (frames.length > 0 && hasFfmpeg()) {
      const concatPath = path.join(OUT_DIR, 'frames_concat.txt');
      // 保留精準真實時間戳（不強行拉長 60fps 幀間隔），並自動濾除過密重複幀確保總時長嚴格鎖定 20.00s 零漂移
      const sampled = [];
      let lastKeptT = -1;
      for (let i = 0; i < frames.length; i += 1) {
        const cur = frames[i];
        if (sampled.length === 0 || cur.t - lastKeptT >= 0.015 || i === frames.length - 1) {
          sampled.push(cur);
          lastKeptT = cur.t;
        }
      }
      const lines = [];
      for (let i = 0; i < sampled.length; i += 1) {
        const cur = sampled[i];
        const startT = i === 0 ? 0 : cur.t;
        const nextT = i + 1 < sampled.length ? sampled[i + 1].t : TOTAL_DURATION_SEC;
        const dur = Math.max(0.008, nextT - startT);
        lines.push(`file '${cur.file.replace(/'/g, "'\\''")}'`);
        lines.push(`duration ${dur.toFixed(4)}`);
      }
      lines.push(`file '${sampled[sampled.length - 1].file.replace(/'/g, "'\\''")}'`);
      fs.writeFileSync(concatPath, lines.join('\n') + '\n', 'utf8');

      // 5a. 純淨原畫版（合流實機立體聲 AAC -16 LUFS 標準化＋尾段順暢淡出）
      const hasAudioTrack = audioMeta.captured && fs.existsSync(wavPath);
      const cleanFfArgs = [
        '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', concatPath
      ];
      if (hasAudioTrack) cleanFfArgs.push('-i', wavPath);
      cleanFfArgs.push(
        '-vf', `scale=${VP.outW}:${VP.outH}:flags=lanczos:force_original_aspect_ratio=decrease,pad=${VP.outW}:${VP.outH}:(ow-iw)/2:(oh-ih)/2:color=#070b14,fps=30`
      );
      if (hasAudioTrack) {
        cleanFfArgs.push(
          '-af', `atrim=0:${TOTAL_DURATION_SEC},apad=whole_dur=${TOTAL_DURATION_SEC},loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.12,afade=t=out:st=${(TOTAL_DURATION_SEC - 0.45).toFixed(2)}:d=0.45`,
          '-map', '0:v:0',
          '-map', '1:a:0',
          '-c:a', 'aac',
          '-b:a', '192k',
          '-ar', '48000',
          '-ac', '2'
        );
      }
      cleanFfArgs.push(
        '-t', String(TOTAL_DURATION_SEC),
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '20',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        mp4Path
      );
      execFileSync('ffmpeg', cleanFfArgs, { stdio: 'pipe' });
      encodedMp4 = mp4Path;

      // 驗證最終 MP4 音軌響度（確認非靜音、無削波）
      if (hasAudioTrack) {
        const vdRes = execFileSync(
          'sh',
          ['-c', `ffmpeg -hide_banner -i "${mp4Path.replace(/"/g, '\\"')}" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" || true`],
          { encoding: 'utf8' }
        );
        const meanM = vdRes.match(/mean_volume:\s*([-0-9.]+)\s*dB/);
        const maxM = vdRes.match(/max_volume:\s*([-0-9.]+)\s*dB/);
        if (meanM) audioMeta.meanVolumeDb = Number(meanM[1]);
        if (maxM) audioMeta.maxVolumeDb = Number(maxM[1]);
      }

      // 5b. 繁中大字壓字直發版（直接無損複製 5a 已標準化的實機 AAC 音軌）
      if (captionOverlays.length > 0) {
        const ffArgs = ['-y', '-i', mp4Path];
        for (const cap of captionOverlays) {
          ffArgs.push('-i', cap.file);
        }
        const filterSteps = [];
        let prevLabel = '[0:v]';
        captionOverlays.forEach((cap, i) => {
          const outLabel = i === captionOverlays.length - 1 ? '[vout]' : `[v${i + 1}]`;
          filterSteps.push(`${prevLabel}[${i + 1}:v]overlay=0:0:enable='between(t,${cap.start.toFixed(2)},${cap.end.toFixed(2)})'${outLabel}`);
          prevLabel = outLabel;
        });
        ffArgs.push(
          '-filter_complex', filterSteps.join(';'),
          '-map', '[vout]'
        );
        if (hasAudioTrack) {
          ffArgs.push('-map', '0:a:0', '-c:a', 'copy');
        }
        ffArgs.push(
          '-t', String(TOTAL_DURATION_SEC),
          '-c:v', 'libx264',
          '-preset', 'medium',
          '-crf', '20',
          '-pix_fmt', 'yuv420p',
          '-movflags', '+faststart',
          mp4SubPath
        );
        execFileSync('ffmpeg', ffArgs, { stdio: 'pipe' });
        encodedSubMp4 = mp4SubPath;

        // 抽出 2 張壓字成片預覽圖供快速視覺驗收
        for (const [tag, ts] of [['sub_preview_beat2', '7.9'], ['sub_preview_beat4', '19.2']]) {
          const pFile = path.join(OUT_DIR, `${tag}_${ASPECT}.png`);
          execFileSync('ffmpeg', ['-y', '-ss', ts, '-i', mp4SubPath, '-frames:v', '1', pFile], { stdio: 'pipe' });
          subPreviews.push({ tag, tSec: Number(ts), file: pFile });
        }
      }

      if (!KEEP_FRAMES) {
        fs.rmSync(framesDir, { recursive: true, force: true });
        fs.rmSync(concatPath, { force: true });
        fs.rmSync(capsDir, { recursive: true, force: true });
        fs.rmSync(wavPath, { force: true });
      }
    }

    const report = {
      aspect: ASPECT,
      viewport: VP,
      sourceUrl: TARGET_URL || 'local-ephemeral-server',
      framesCaptured: frames.length,
      durationTargetSec: TOTAL_DURATION_SEC,
      mp4Path: encodedMp4,
      mp4Bytes: encodedMp4 ? fs.statSync(encodedMp4).size : 0,
      mp4SubPath: encodedSubMp4,
      mp4SubBytes: encodedSubMp4 ? fs.statSync(encodedSubMp4).size : 0,
      audio: audioMeta,
      keyframes: shotLog,
      subPreviews,
      gates: {
        freshMutedDefault: freshGate.mutedDefault,
        storageKeys: postGate.storageKeys,
        finalAudioEra: postGate.audioEra,
        hudHeightPx: postGate.hudHeight,
        overflowX: postGate.overflowX,
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
        http404s: http404s.length
      }
    };
    const reportPath = path.join(OUT_DIR, `promo_report_${ASPECT}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

    console.log(`[5/5] DONE! Report: ${reportPath}`);
    if (encodedMp4) {
      console.log(`      Clean MP4: ${encodedMp4} (${(report.mp4Bytes / 1024).toFixed(1)} KB)`);
    }
    if (encodedSubMp4) {
      console.log(`      Subtitled MP4: ${encodedSubMp4} (${(report.mp4SubBytes / 1024).toFixed(1)} KB)`);
    }
    if (audioMeta.captured) {
      console.log(`      Audio: AAC 192k 48kHz stereo | mean=${audioMeta.meanVolumeDb} dB, max=${audioMeta.maxVolumeDb} dB`);
    }
    if (!encodedMp4) {
      console.log(`      ffmpeg not found; raw frames preserved at ${framesDir}`);
    }
  } finally {
    cdp?.close();
    if (chromeProc) {
      try { chromeProc.kill('SIGKILL'); } catch {}
      await sleep(180);
    }
    if (staticSrv) {
      try { staticSrv.server.close(); } catch {}
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 });
    } catch {}
  }
}

main().catch((err) => {
  console.error('PROMO RECORDER FAILED:', err);
  process.exit(1);
});
