/* TRAVEL ARCADE｜互動儀表板邏輯、關卡算錢分帳、實拍相片時間戳、分享用 PDF 匯出與雙人同步 */
(function () {
  'use strict';

  const STORAGE_KEY = 'travel_arcade_state_v2';
  const CATEGORY_LABELS = {
    spot: '📍 景點',
    food: '🍽️ 餐食',
    cafe: '☕ 咖啡',
    shop: '🛍️ 採買',
    hotel: '🏨 住宿',
    transit: '🚄 交通'
  };
  const GUIDE_CAT_LABELS = {
    cvs: '🏪 便利超商',
    oliveyoung: '💚 Olive Young',
    mart: '🛒 樂天＆Emart超市',
    market: '🍓 草莓＆傳統市場',
    cafe: '☕ 連鎖咖啡＆ISAAC'
  };

  let state = null;
  let activeTab = 'stage';
  let activeDayId = 'day-1';
  let showBackupsOnMap = true;
  let pickOnMapMode = false;
  let focusedStopId = null;
  let matrixFilter = 'all';
  let polaroidDayFilter = 'all';
  let guideCatFilter = 'all';
  let guideSearchQuery = '';
  let pdfScope = 'all';
  let sfxEnabled = false;
  let audioCtx = null;
  let syncTimer = null;
  let quickSyncTimer = null;
  let isSyncing = false;
  let pendingSync = false;
  let hasLocalDirty = false;
  let syncStampSeed = 0;

  let map = null;
  let markerLayer = null;
  let lineLayer = null;
  let markerRefs = {};
  let toastTimer = null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function formatNowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /* =========================================================
     IndexedDB 本機實拍相片儲存引擎（突破 localStorage 5MB 上限）
     ========================================================= */
  const MediaStore = (function () {
    const DB_NAME = 'travel_arcade_media_v1';
    const STORE = 'photos';
    const cache = new Map();
    let dbPromise = null;

    function openDb() {
      if (dbPromise) return dbPromise;
      if (!window.indexedDB) return Promise.resolve(null);
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE)) {
              db.createObjectStore(STORE);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return dbPromise;
    }

    async function put(id, dataUrl) {
      cache.set(id, dataUrl);
      const db = await openDb();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(dataUrl, id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) {
          resolve();
        }
      });
    }

    async function get(id) {
      if (!id) return '';
      if (cache.has(id)) return cache.get(id);
      const db = await openDb();
      if (!db) return '';
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).get(id);
          req.onsuccess = () => {
            const val = req.result || '';
            if (val) cache.set(id, val);
            resolve(val);
          };
          req.onerror = () => resolve('');
        } catch (_) {
          resolve('');
        }
      });
    }

    async function remove(id) {
      cache.delete(id);
      const db = await openDb();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) {
          resolve();
        }
      });
    }

    async function getMany(ids) {
      const result = {};
      await Promise.all((ids || []).map(async (id) => {
        result[id] = await get(id);
      }));
      return result;
    }

    function getCached(id) {
      return cache.get(id) || '';
    }

    return { put, get, remove, getMany, getCached };
  })();

  function compressImageToDataUrl(file, maxEdge, quality) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const limit = maxEdge || 1100;
          const maxSide = Math.max(img.width, img.height);
          const scale = maxSide > limit ? limit / maxSide : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.8));
        };
        img.onerror = () => resolve(e.target.result || '');
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* =========================================================
     8-bit Web Audio 音效合成
     ========================================================= */
  function playSfx(type) {
    if (!sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const beep = (freq, start, dur, wave, vol) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave || 'square';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(vol || 0.045, now + start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur);
      };

      if (type === 'blip') {
        beep(660, 0, 0.06, 'square', 0.035);
      } else if (type === 'coin') {
        beep(987.77, 0, 0.07, 'square', 0.045);
        beep(1318.51, 0.07, 0.16, 'square', 0.045);
      } else if (type === 'clear') {
        beep(523.25, 0, 0.08, 'square', 0.045);
        beep(659.25, 0.08, 0.08, 'square', 0.045);
        beep(783.99, 0.16, 0.08, 'square', 0.045);
        beep(1046.5, 0.24, 0.22, 'square', 0.05);
      } else if (type === 'save') {
        beep(587.33, 0, 0.06, 'triangle', 0.05);
        beep(880, 0.06, 0.11, 'triangle', 0.05);
      }
    } catch (_) {}
  }

  function showToast(msg) {
    const el = $('#arcade-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  /* =========================================================
     狀態讀取、結構補齊與儲存
     ========================================================= */
  const DELETED_BUCKETS = [
    'stops', 'photos', 'expenses', 'polaroids',
    'guides', 'koreanCards', 'flights', 'budgetCategories', 'days'
  ];

  function nowTs() {
    const t = Date.now();
    syncStampSeed = t > syncStampSeed ? t : syncStampSeed + 1;
    return syncStampSeed;
  }

  function sanitizeFirebaseKey(key) {
    return String(key || '').replace(/[.#$\[\]\/]/g, '__');
  }

  function touchField(key) {
    if (!state) return;
    if (!state.fieldUpdatedAt || typeof state.fieldUpdatedAt !== 'object') state.fieldUpdatedAt = {};
    const safeKey = sanitizeFirebaseKey(key);
    if (safeKey) state.fieldUpdatedAt[safeKey] = nowTs();
  }

  function markDeleted(bucket, id) {
    if (!state || !id) return;
    if (!state.deletedIds || typeof state.deletedIds !== 'object') state.deletedIds = {};
    if (!state.deletedIds[bucket] || typeof state.deletedIds[bucket] !== 'object') state.deletedIds[bucket] = {};
    const safeId = sanitizeFirebaseKey(id);
    if (safeId) state.deletedIds[bucket][safeId] = nowTs();
  }

  function markDirtyAndSync(notify = false) {
    hasLocalDirty = true;
    saveState(notify);
    scheduleQuickSync();
  }

  function isUserEditing() {
    const active = document.activeElement;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return true;
    return Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
  }

  function normalizeLoadedState(s) {
    if (!s.meta) s.meta = clone(window.TRAVEL_ARCADE_DEFAULT.meta);
    if (!s.meta.boyName) s.meta.boyName = '男方';
    if (!s.meta.girlName) s.meta.girlName = '女方';
    if (!s.hotel || typeof s.hotel !== 'object') s.hotel = clone(window.TRAVEL_ARCADE_DEFAULT.hotel || {});
    if (!s.syncConfig) s.syncConfig = clone(window.TRAVEL_ARCADE_DEFAULT.syncConfig);
    if (!s.fieldUpdatedAt || typeof s.fieldUpdatedAt !== 'object') s.fieldUpdatedAt = {};
    const sanitizedFields = {};
    Object.keys(s.fieldUpdatedAt).forEach((k) => {
      const safeKey = sanitizeFirebaseKey(k);
      if (safeKey) sanitizedFields[safeKey] = Math.max(Number(sanitizedFields[safeKey]) || 0, Number(s.fieldUpdatedAt[k]) || 0);
    });
    s.fieldUpdatedAt = sanitizedFields;
    if (!s.deletedIds || typeof s.deletedIds !== 'object') s.deletedIds = {};
    DELETED_BUCKETS.forEach((b) => {
      if (!s.deletedIds[b] || typeof s.deletedIds[b] !== 'object') {
        s.deletedIds[b] = {};
      } else {
        const sanitizedDel = {};
        Object.keys(s.deletedIds[b]).forEach((k) => {
          const safeKey = sanitizeFirebaseKey(k);
          if (safeKey) sanitizedDel[safeKey] = Math.max(Number(sanitizedDel[safeKey]) || 0, Number(s.deletedIds[b][k]) || 0);
        });
        s.deletedIds[b] = sanitizedDel;
      }
    });

    const ensureUpdated = (arr) => {
      (arr || []).forEach((item) => {
        if (item && item.updatedAt == null) item.updatedAt = 0;
      });
    };

    if (!Array.isArray(s.guides)) s.guides = clone(window.TRAVEL_ARCADE_DEFAULT.guides);
    s.guides.forEach((g) => {
      if (g.checkedUpdatedAt == null) g.checkedUpdatedAt = 0;
      if (g.updatedAt == null) g.updatedAt = 0;
    });
    if (!Array.isArray(s.expenses)) s.expenses = [];
    s.expenses.forEach((ex) => {
      if (!ex.payer) ex.payer = 'boy';
      if (!ex.split) ex.split = 'even';
      if (!ex.method) ex.method = '刷卡';
      if (ex.stopId == null) ex.stopId = '';
      if (ex.updatedAt == null) ex.updatedAt = 0;
    });
    if (!Array.isArray(s.polaroids)) s.polaroids = [];
    ensureUpdated(s.polaroids);
    if (!Array.isArray(s.koreanCards)) s.koreanCards = [];
    ensureUpdated(s.koreanCards);
    if (!Array.isArray(s.flights)) s.flights = [];
    ensureUpdated(s.flights);
    if (!Array.isArray(s.budgetCategories)) s.budgetCategories = [];
    ensureUpdated(s.budgetCategories);

    (s.days || []).forEach((d) => {
      if (d.updatedAt == null) d.updatedAt = 0;
      if (d.orderUpdatedAt == null) d.orderUpdatedAt = 0;
      if (!Array.isArray(d.stops)) d.stops = [];
      if (!Array.isArray(d.backups)) d.backups = [];
      ['stops', 'backups'].forEach((listName) => {
        d[listName].forEach((st) => {
          if (!Array.isArray(st.photos)) st.photos = [];
          st.photos.forEach((p) => {
            if (p && p.updatedAt == null) p.updatedAt = 0;
          });
          if (st.diaryNote == null) st.diaryNote = '';
          if (st.completedAt == null) st.completedAt = '';
          if (st.clearedUpdatedAt == null) st.clearedUpdatedAt = 0;
          if (st.diaryUpdatedAt == null) st.diaryUpdatedAt = 0;
          if (st.contentUpdatedAt == null) st.contentUpdatedAt = 0;
        });
      });
    });
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.meta && Array.isArray(parsed.days)) {
          state = normalizeLoadedState(parsed);
          return;
        }
      }
    } catch (_) {}
    state = normalizeLoadedState(clone(window.TRAVEL_ARCADE_DEFAULT));
    saveState(false);
  }

  function saveState(notify = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (notify) showToast('💾 已自動儲存進度');
    } catch (_) {
      showToast('⚠️ 本地文字空間已滿，請刪除過多文字或匯出存檔');
    }
  }

  function resetToDefault() {
    state = normalizeLoadedState(clone(window.TRAVEL_ARCADE_DEFAULT));
    activeDayId = state.days[0] ? state.days[0].id : 'all';
    focusedStopId = null;
    saveState(false);
    playSfx('clear');
    setupSyncTimer();
    renderAll();
    showToast('🎮 已重置為 12/16 兩人同行 PDF 預設值');
  }

  /* =========================================================
     兩人算錢與分帳精算引擎
     ========================================================= */
  function toTwd(amount, currency) {
    const rate = Number(state.meta.exchangeRate) || 0.02719;
    const val = Number(amount) || 0;
    return currency === 'KRW' ? Math.round(val * rate) : Math.round(val);
  }

  function getExpensesForStop(stopId) {
    return (state.expenses || []).filter((ex) => ex.stopId === stopId);
  }

  function computeSettlement() {
    const rate = Number(state.meta.exchangeRate) || 0.02719;
    let totalTwd = 0;
    let boyPaid = 0;
    let girlPaid = 0;
    let sharedPaid = 0;
    let boyOwed = 0;
    let girlOwed = 0;

    (state.expenses || []).forEach((ex) => {
      const twd = toTwd(ex.amount, ex.currency);
      totalTwd += twd;
      if (ex.payer === 'boy') boyPaid += twd;
      else if (ex.payer === 'girl') girlPaid += twd;
      else sharedPaid += twd;

      if (ex.split === 'boy') {
        boyOwed += twd;
      } else if (ex.split === 'girl') {
        girlOwed += twd;
      } else {
        const half = Math.round(twd / 2);
        boyOwed += half;
        girlOwed += (twd - half);
      }
    });

    // 若是用公費/共同錢包付款則不納入互相代墊轉帳差額
    const boyNet = (boyPaid - (exSumSplitFromPayer('boy') ? 0 : 0));
    // 精確計算法：只計入 boy/girl 個人代墊對各自應付比例（公費部分視作已共同支付）
    let adjBoyOwed = 0;
    let adjGirlOwed = 0;
    (state.expenses || []).forEach((ex) => {
      if (ex.payer === 'shared') return;
      const twd = toTwd(ex.amount, ex.currency);
      if (ex.split === 'boy') adjBoyOwed += twd;
      else if (ex.split === 'girl') adjGirlOwed += twd;
      else {
        const half = Math.round(twd / 2);
        adjBoyOwed += half;
        adjGirlOwed += (twd - half);
      }
    });
    const transferDiff = boyPaid - adjBoyOwed; // >0: 女方給男方; <0: 男方給女方
    const krwEquiv = Math.round(Math.abs(transferDiff) / rate);

    return {
      totalTwd,
      boyPaid,
      girlPaid,
      sharedPaid,
      boyOwed,
      girlOwed,
      transferDiff,
      krwEquiv
    };
  }

  function exSumSplitFromPayer() {
    return false;
  }

  /* =========================================================
     NAVER Map 座標換算、縮放、雙導航與小紅書連結
     ========================================================= */
  function toWebMercator(lat, lng) {
    const R = 6378137.0;
    const x = (lng * Math.PI / 180) * R;
    const clampedLat = Math.max(Math.min(lat, 85.05112878), -85.05112878);
    const y = Math.log(Math.tan(Math.PI / 4 + (clampedLat * Math.PI / 180) / 2)) * R;
    return { x: x.toFixed(2), y: y.toFixed(2) };
  }

  function buildNaverSearchUrl(query) {
    return 'https://map.naver.com/p/search/' + encodeURIComponent(String(query || 'Busan').trim());
  }

  function buildXhsSearchUrl(query) {
    return 'xhsdiscover://search/result?keyword=' + encodeURIComponent(String(query || '釜山').trim());
  }

  function buildXhsAppUrl(rawUrl, fallbackKeyword) {
    const raw = String(rawUrl || '').trim();
    if (!raw) return buildXhsSearchUrl(fallbackKeyword);
    if (raw.startsWith('xhsdiscover://')) return raw;

    const itemMatch = raw.match(/(?:discovery\/item|explore)\/([a-zA-Z0-9]+)/);
    if (itemMatch) {
      return `xhsdiscover://item/${itemMatch[1]}`;
    }

    try {
      const parsed = new URL(raw);
      const kw = parsed.searchParams.get('keyword');
      if (kw) {
        return 'xhsdiscover://search/result?keyword=' + encodeURIComponent(kw);
      }
    } catch (_) {}

    return buildXhsSearchUrl(fallbackKeyword || raw);
  }

  function buildNaverZoomUrl(stopOrRef, fallbackTitle) {
    let rawUrl = (stopOrRef && stopOrRef.naverUrl) || '';
    if (!rawUrl || !rawUrl.startsWith('https://map.naver.com/')) {
      const q = (stopOrRef && (stopOrRef.koreanName || stopOrRef.title || stopOrRef.label)) || fallbackTitle || '부산';
      rawUrl = buildNaverSearchUrl(q);
    }

    // 清除既有的 c= 參數，改套用 Naver Map v5 實測可正確縮放並開左側資訊欄的 5 參數格式
    rawUrl = rawUrl.replace(/([?&])c=[^&]*&?/g, '$1').replace(/[?&]$/, '');
    const isPlaceEntry = rawUrl.includes('/p/entry/place/');
    const zoomParam = isPlaceEntry ? 'c=17.00,0,0,0,dh' : 'c=16.00,0,0,0,dh';
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}${zoomParam}`;
  }

  function buildNaverPrevDirectionsUrl(fromStop, toStop) {
    if (!fromStop || !toStop || fromStop.lat == null || toStop.lat == null) return '';
    const f = toWebMercator(Number(fromStop.lat), Number(fromStop.lng));
    const t = toWebMercator(Number(toStop.lat), Number(toStop.lng));
    const cleanName = (s) => encodeURIComponent(String(s || '點位').replace(/[\/,]/g, ' '));
    return `https://map.naver.com/p/directions/${f.x},${f.y},${cleanName(fromStop.koreanName || fromStop.title)}/${t.x},${t.y},${cleanName(toStop.koreanName || toStop.title)}/-/transit`;
  }

  function buildNaverGpsFallbackUrl(toStop) {
    if (!toStop || toStop.lat == null || toStop.lng == null) return buildNaverZoomUrl(toStop);
    const t = toWebMercator(Number(toStop.lat), Number(toStop.lng));
    const tName = encodeURIComponent(String(toStop.koreanName || toStop.title || '目的地').replace(/[\/,]/g, ' '));
    return `https://map.naver.com/p/directions/-/${t.x},${t.y},${tName}/-/transit`;
  }

  function openNaverFromCurrentLocation(stop) {
    if (!stop || stop.lat == null || stop.lng == null) {
      window.open(buildNaverZoomUrl(stop), '_blank', 'noopener');
      return;
    }
    const t = toWebMercator(Number(stop.lat), Number(stop.lng));
    const tName = encodeURIComponent(String(stop.koreanName || stop.title || '目的地').replace(/[\/,]/g, ' '));
    const fallbackUrl = buildNaverGpsFallbackUrl(stop);
    const win = window.open('about:blank', '_blank');

    if (!navigator.geolocation) {
      if (win) win.location.href = fallbackUrl;
      else window.open(fallbackUrl, '_blank', 'noopener');
      showToast('📡 已開啟 NAVER 導航（請於頁面點選目前位置）');
      return;
    }

    showToast('📡 偵測目前 GPS 位置中…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const m = toWebMercator(pos.coords.latitude, pos.coords.longitude);
        const url = `https://map.naver.com/p/directions/${m.x},${m.y},${encodeURIComponent('현재위치')}/${t.x},${t.y},${tName}/-/transit`;
        if (win) win.location.href = url;
        else window.open(url, '_blank', 'noopener');
        showToast('🧭 已帶入目前位置 → ' + stop.title);
      },
      () => {
        if (win) win.location.href = fallbackUrl;
        else window.open(fallbackUrl, '_blank', 'noopener');
        showToast('📡 未取得 GPS，已開啟終點預填的 NAVER 導航');
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 60000 }
    );
  }

  /* =========================================================
     查詢工具
     ========================================================= */
  function getDayById(dayId) {
    return state.days.find((d) => d.id === dayId) || state.days[0] || null;
  }

  function getVisibleStopsForDay(day) {
    if (!day) return [];
    const variant = day.activeVariant || 'all';
    return (day.stops || []).filter((s) => !s.variantTag || s.variantTag === 'all' || variant === 'all' || s.variantTag === variant);
  }

  function getVisibleBackupsForDay(day) {
    if (!day) return [];
    const variant = day.activeVariant || 'all';
    return (day.backups || []).filter((s) => !s.variantTag || s.variantTag === 'all' || variant === 'all' || s.variantTag === variant);
  }

  function findStopContextById(id) {
    for (const day of state.days) {
      const s = (day.stops || []).find((x) => x.id === id);
      if (s) return { day, stop: s, listType: 'stops' };
      const b = (day.backups || []).find((x) => x.id === id);
      if (b) return { day, stop: b, listType: 'backups' };
    }
    return null;
  }

  function findStopOrBackupById(id) {
    const ctx = findStopContextById(id);
    return ctx ? ctx.stop : null;
  }

  function getAllStopOptions() {
    const out = [];
    state.days.forEach((d, dIdx) => {
      (d.stops || []).forEach((s) => out.push({ id: s.id, label: `D${dIdx + 1} · ${s.title}` }));
      (d.backups || []).forEach((b) => out.push({ id: b.id, label: `D${dIdx + 1}[備] · ${b.title}` }));
    });
    return out;
  }

  function getHotelStopStub() {
    if (!state.hotel || state.hotel.lat == null) return null;
    return {
      title: state.hotel.name || 'Browndot 飯店',
      koreanName: state.hotel.koreanName || state.hotel.name,
      lat: state.hotel.lat,
      lng: state.hotel.lng
    };
  }

  function getActiveMapPoints() {
    const pts = [];
    if (activeDayId === 'all') {
      state.days.forEach((day, dIdx) => {
        getVisibleStopsForDay(day).forEach((s, idx) => {
          if (s.lat != null && s.lng != null) {
            pts.push({ stop: s, day, isBackup: false, label: `${dIdx + 1}.${idx + 1}`, prevStop: null });
          }
        });
      });
      return pts;
    }

    const day = getDayById(activeDayId);
    if (!day) return pts;
    const mainStops = getVisibleStopsForDay(day);
    let prevWithCoords = getHotelStopStub();
    mainStops.forEach((s, idx) => {
      if (s.lat != null && s.lng != null) {
        const fromStop = (idx === 0 && s.category === 'hotel') ? null : prevWithCoords;
        pts.push({ stop: s, day, isBackup: false, label: String(idx + 1), prevStop: fromStop });
        prevWithCoords = s;
      }
    });

    if (showBackupsOnMap) {
      getVisibleBackupsForDay(day).forEach((b, idx) => {
        if (b.lat != null && b.lng != null) {
          pts.push({ stop: b, day, isBackup: true, label: 'B' + (idx + 1), prevStop: prevWithCoords });
        }
      });
    }
    return pts;
  }

  /* =========================================================
     HUD 狀態欄
     ========================================================= */
  function renderHud() {
    $('#header-trip-title').textContent = state.meta.tripTitle || 'TRAVEL ARCADE';
    $('#header-trip-sub').textContent = `${state.meta.countryCity} · ${state.meta.startDate} ~ ${state.meta.endDate} · ${state.meta.travelersCount || 2} PLAYERS`;

    let totalStops = 0;
    let clearedStops = 0;
    state.days.forEach((day) => {
      const stops = getVisibleStopsForDay(day);
      totalStops += stops.length;
      clearedStops += stops.filter((s) => s.cleared).length;
    });
    const pct = totalStops > 0 ? Math.round((clearedStops / totalStops) * 100) : 0;

    $('#hud-clear-text').textContent = `${clearedStops} / ${totalStops} CLEAR (${pct}%)`;
    $('#hud-xp-fill').style.width = `${pct}%`;

    const heartsBox = $('#hud-hearts');
    const maxHearts = 5;
    const filled = Math.max(1, Math.min(maxHearts, 3 + Math.round((pct / 100) * 2)));
    let heartsHtml = '';
    for (let i = 0; i < maxHearts; i++) {
      const color = i < filled ? '#FF5C77' : '#D4D4D8';
      heartsHtml += `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 5h2V3h3v2h2V3h3v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V5z" fill="${color}" stroke="#18181B" stroke-width="1"/></svg>`;
    }
    heartsBox.innerHTML = heartsHtml;
    $('#hud-players-text').textContent = `${state.meta.travelersCount || 2}P 同時出發`;

    const budget = Number(state.meta.totalBudgetTwd) || 0;
    const spentTwd = (state.expenses || []).reduce((acc, ex) => acc + toTwd(ex.amount, ex.currency), 0);
    const remain = budget - spentTwd;

    $('#hud-budget-text').textContent = `NT$ ${remain.toLocaleString()}`;
    $('#hud-budget-sub').textContent = `已登錄 NT$ ${spentTwd.toLocaleString()} / 目標 NT$ ${budget.toLocaleString()}`;

    const start = state.meta.startDate ? new Date(state.meta.startDate + 'T00:00:00') : null;
    const now = new Date();
    let cdText = 'READY!';
    if (start && !isNaN(start.getTime())) {
      const diffDays = Math.ceil((start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 0) cdText = `D-${diffDays} 出發`;
      else if (diffDays >= -(Number(state.meta.daysCount) || 4)) cdText = `DAY ${Math.abs(diffDays) + 1} ON AIR`;
      else cdText = 'MISSION LOG';
    }
    $('#hud-countdown').textContent = cdText;
    $('#hud-date-range').textContent = `${state.meta.startDate || ''} ~ ${state.meta.endDate || ''}`;
  }

  /* =========================================================
     Leaflet 地圖與離線像素 SVG 備援
     ========================================================= */
  function initMap() {
    const mapEl = $('#arcade-map');
    if (!mapEl || typeof window.L === 'undefined') {
      renderOfflineMapFallback();
      return;
    }

    map = L.map('arcade-map', { zoomControl: true }).setView([35.1566, 129.0518], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    lineLayer = L.layerGroup().addTo(map);
    markerLayer = L.layerGroup().addTo(map);

    map.on('click', (ev) => {
      if (!pickOnMapMode) return;
      const lat = Number(ev.latlng.lat.toFixed(5));
      const lng = Number(ev.latlng.lng.toFixed(5));
      setPickMode(false);
      openStopModal(null, 'stops', { lat, lng });
      showToast(`📍 已選取座標 (${lat}, ${lng})`);
    });
  }

  function setPickMode(on) {
    pickOnMapMode = on;
    const banner = $('#pick-banner');
    const mapEl = $('#arcade-map');
    if (banner) banner.classList.toggle('hidden', !on);
    if (mapEl) mapEl.classList.toggle('picking-mode', on);
  }

  function renderOfflineMapFallback(points) {
    const box = $('#offline-map-fallback');
    if (!box) return;
    if (typeof window.L !== 'undefined' && map) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    const pts = points || getActiveMapPoints();
    if (!pts.length) {
      box.innerHTML = '<div style="padding:20px;font-weight:900;">此範圍尚無座標點位。</div>';
      return;
    }
    const lats = pts.map((p) => Number(p.stop.lat));
    const lngs = pts.map((p) => Number(p.stop.lng));
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const spanLat = Math.max(maxLat - minLat, 0.01);
    const spanLng = Math.max(maxLng - minLng, 0.01);

    const coords = pts.map((p) => {
      const x = 40 + ((Number(p.stop.lng) - minLng) / spanLng) * 520;
      const y = 340 - ((Number(p.stop.lat) - minLat) / spanLat) * 290;
      return { ...p, x, y };
    });

    const mainLine = coords.filter((c) => !c.isBackup).map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const nodesSvg = coords.map((c) => `
      <g>
        <rect x="${c.x - 14}" y="${c.y - 14}" width="28" height="24" fill="${c.isBackup ? '#D8B4FE' : (c.stop.cleared ? '#4ADE80' : '#FFD84D')}" stroke="#18181B" stroke-width="2.5"/>
        <text x="${c.x}" y="${c.y + 3}" text-anchor="middle" font-size="11" font-weight="900" fill="#18181B">${escHtml(c.label)}</text>
        <text x="${c.x}" y="${c.y + 24}" text-anchor="middle" font-size="10" font-weight="800" fill="#18181B">${escHtml(c.stop.title.slice(0, 12))}</text>
      </g>
    `).join('');

    box.innerHTML = `
      <div style="font-size:0.8rem;font-weight:900;margin-bottom:6px;">🗺️ 離線像素範圍示意圖（可直接點任務卡開 NAVER Map 與雙路線）</div>
      <svg viewBox="0 0 600 380" style="width:100%;height:calc(100% - 28px);background:#FFFDF2;border:2px solid #18181B;">
        <polyline points="${mainLine}" fill="none" stroke="#18181B" stroke-width="3" stroke-dasharray="6 6"/>
        ${nodesSvg}
      </svg>
    `;
  }

  function renderMapAndFit(fitBounds = true) {
    const pts = getActiveMapPoints();
    $('#map-pin-count').textContent = `${pts.length} PINS`;

    if (!map || typeof window.L === 'undefined') {
      renderOfflineMapFallback(pts);
      return;
    }

    markerLayer.clearLayers();
    lineLayer.clearLayers();
    markerRefs = {};

    const mainLatLngs = [];
    const focusBounds = [];

    pts.forEach((item) => {
      const { stop, isBackup, label, prevStop } = item;
      const lat = Number(stop.lat);
      const lng = Number(stop.lng);
      if (isNaN(lat) || isNaN(lng)) return;

      if (!isBackup && stop.focusOnMap !== false) mainLatLngs.push([lat, lng]);
      if (activeDayId === 'all' || stop.focusOnMap !== false) focusBounds.push([lat, lng]);

      const pinClass = [
        'pixel-pin',
        stop.cleared ? 'cleared' : '',
        isBackup ? 'backup' : '',
        focusedStopId === stop.id ? 'active' : ''
      ].filter(Boolean).join(' ');

      const icon = L.divIcon({
        className: 'pixel-pin-wrap',
        html: `<div class="${pinClass}">${escHtml(label)}</div>`,
        iconSize: [34, 30],
        iconAnchor: [17, 15]
      });

      const naverZoomUrl = buildNaverZoomUrl(stop);
      const prevDirUrl = prevStop ? buildNaverPrevDirectionsUrl(prevStop, stop) : '';
      const xhsUrl = buildXhsAppUrl(stop.xhsUrl, stop.title);
      const menuBtn = stop.menuUrl ? `<a class="arcade-btn btn-yellow btn-xs" href="${escHtml(stop.menuUrl)}" target="_blank" rel="noopener">🍜 菜單</a>` : '';
      const prevBtn = prevDirUrl ? `<a class="arcade-btn btn-sky btn-xs" href="${escHtml(prevDirUrl)}" target="_blank" rel="noopener">🚶 上一站→此站</a>` : '';

      const popupHtml = `
        <div class="map-popup">
          <h4>${escHtml(label)}. ${escHtml(stop.title)}</h4>
          <p>${escHtml(stop.time || '')}${stop.koreanName ? ' · ' + escHtml(stop.koreanName) : ''}</p>
          <p>${escHtml((stop.notes || '').slice(0, 110))}${(stop.notes || '').length > 110 ? '…' : ''}</p>
          <div class="map-popup-actions">
            <a class="arcade-btn btn-naver btn-xs" href="${escHtml(naverZoomUrl)}" target="_blank" rel="noopener">📍 NAVER 附近</a>
            ${prevBtn}
            <button class="arcade-btn btn-gps btn-xs" data-action="nav-from-gps" data-id="${escHtml(stop.id)}" type="button">📡 目前位置→此站</button>
            <a class="arcade-btn btn-xhs btn-xs" href="${escHtml(xhsUrl)}" data-xhs-app="1">${escHtml(stop.xhsLabel || '📕 小紅書')}</a>
            ${menuBtn}
          </div>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon }).bindPopup(popupHtml);
      marker.on('click', () => {
        focusedStopId = stop.id;
        highlightStopCard(stop.id);
      });
      marker.addTo(markerLayer);
      markerRefs[stop.id] = marker;
    });

    if (mainLatLngs.length >= 2 && activeDayId !== 'all') {
      L.polyline(mainLatLngs, {
        color: '#18181B',
        weight: 4,
        dashArray: '8, 7',
        opacity: 0.85
      }).addTo(lineLayer);
    }

    if (fitBounds && focusBounds.length > 0) {
      map.fitBounds(L.latLngBounds(focusBounds), { padding: [44, 44], maxZoom: 16 });
    }
  }

  function focusStopOnMap(stopId) {
    focusedStopId = stopId;
    highlightStopCard(stopId);
    const marker = markerRefs[stopId];
    if (marker && map) {
      map.setView(marker.getLatLng(), 16, { animate: true });
      marker.openPopup();
    } else {
      showToast('ℹ️ 此站未設定當地座標或尚未顯示於地圖');
    }
  }

  function highlightStopCard(stopId) {
    $$('.stop-card').forEach((c) => {
      c.classList.toggle('is-focused', c.dataset.stopId === stopId);
    });
  }

  /* =========================================================
     載入卡片中出現的 IndexedDB 實拍相片縮圖
     ========================================================= */
  async function hydrateVisibleStopPhotos() {
    const imgs = $$('img[data-media-id]');
    const ids = [...new Set(imgs.map((el) => el.dataset.mediaId).filter(Boolean))];
    if (!ids.length) return;
    const mapUrls = await MediaStore.getMany(ids);
    imgs.forEach((img) => {
      const dataUrl = mapUrls[img.dataset.mediaId];
      if (dataUrl) img.src = dataUrl;
    });
  }

  /* =========================================================
     TAB 1: 關卡與每日任務渲染
     ========================================================= */
  function renderStageTab() {
    const pillsBox = $('#stage-tabs-container');
    let pillsHtml = state.days.map((d, idx) => {
      const stops = getVisibleStopsForDay(d);
      const done = stops.filter((s) => s.cleared).length;
      const isActive = activeDayId === d.id;
      return `<button class="stage-pill ${isActive ? 'active' : ''}" data-day-id="${escHtml(d.id)}" type="button">
        <span>DAY ${idx + 1} · ${escHtml((d.date || '').slice(5))}</span>
        <small>${done}/${stops.length}</small>
      </button>`;
    }).join('');

    pillsHtml += `<button class="stage-pill ${activeDayId === 'all' ? 'active' : ''}" data-day-id="all" type="button">
      <span>ALL 全覽</span><small>MAP</small>
    </button>`;
    pillsBox.innerHTML = pillsHtml;

    if (activeDayId === 'all') {
      $('#stage-window-title').textContent = 'WORLD TOUR // ALL STAGES OVERVIEW';
      $('#stage-area-label').textContent = state.meta.countryCity || 'ALL CITIES';
      $('#stage-day-title').textContent = '四天三夜全點位總覽地圖';
      $('#stage-day-summary').textContent = '目前顯示所有天數的主線行程座標。點選上方單日 DAY 按鈕可切換當日範圍縮放與單日 PDF 匯出。';
      $('#variant-switcher').classList.add('hidden');
      $('#btn-edit-day-info').classList.add('hidden');
      $('#btn-export-day-pdf').textContent = '📄 匯出整趟 PDF';
      renderAllDaysQuestSummary();
      renderMapAndFit(true);
      return;
    }

    const day = getDayById(activeDayId);
    if (!day) return;
    $('#btn-edit-day-info').classList.remove('hidden');
    $('#btn-export-day-pdf').textContent = `📄 匯出本日 (${(day.date || '').slice(5)}) PDF`;
    $('#stage-window-title').textContent = `${day.stageLabel || 'STAGE'} // ${day.date || ''} ${day.weekday || ''}`;
    $('#stage-area-label').textContent = day.areaLabel || '';
    $('#stage-day-title').textContent = day.title || '';
    $('#stage-day-summary').textContent = day.summary || '';

    const varBox = $('#variant-switcher');
    if (Array.isArray(day.variants) && day.variants.length) {
      varBox.classList.remove('hidden');
      varBox.innerHTML = day.variants.map((v) => `
        <button class="arcade-btn btn-xs variant-btn ${day.activeVariant === v.id ? 'active' : 'btn-cream'}" data-variant="${escHtml(v.id)}" type="button">
          🔀 ${escHtml(v.label)}
        </button>
      `).join('');
    } else {
      varBox.classList.add('hidden');
      varBox.innerHTML = '';
    }

    renderDayStopLists(day);
    renderMapAndFit(true);
    hydrateVisibleStopPhotos();
  }

  function renderAllDaysQuestSummary() {
    const stopsBox = $('#stops-list');
    const backupsBox = $('#backups-list');
    let html = '';
    state.days.forEach((d, dIdx) => {
      const list = getVisibleStopsForDay(d);
      html += `<div class="stop-card"><div class="stop-top"><strong>DAY ${dIdx + 1}｜${escHtml(d.title)}</strong><button class="arcade-btn btn-sky btn-xs jump-day-btn" data-day-id="${escHtml(d.id)}" type="button">進入此關卡 →</button></div><div class="stop-notes">${list.map((s) => `${s.cleared ? '★' : '□'} ${escHtml(s.time)} ${escHtml(s.title)}`).join('<br>')}</div></div>`;
    });
    stopsBox.innerHTML = html;
    backupsBox.innerHTML = '<div class="stop-notes">切換到單一天數可檢視與管理該日的備案、算錢與實拍相片。</div>';
  }

  function renderDayStopLists(day) {
    const stops = getVisibleStopsForDay(day);
    const backups = getVisibleBackupsForDay(day);
    let prevWithCoords = getHotelStopStub();

    const renderCard = (s, idx, isBackup) => {
      const numLabel = isBackup ? `B${idx + 1}` : `#${idx + 1}`;
      const navZoomUrl = buildNaverZoomUrl(s);
      const fromStop = !isBackup && idx === 0 && s.category === 'hotel' ? null : prevWithCoords;
      const prevDirUrl = !isBackup && fromStop && s.lat != null ? buildNaverPrevDirectionsUrl(fromStop, s) : '';
      const xhsUrl = buildXhsAppUrl(s.xhsUrl, s.title);
      if (!isBackup && s.lat != null && s.lng != null) prevWithCoords = s;

      const stopExps = getExpensesForStop(s.id);
      const recordedTwd = stopExps.reduce((sum, ex) => sum + toTwd(ex.amount, ex.currency), 0);
      const costText = Number(s.costKrw) > 0 ? `預估 ₩${Number(s.costKrw).toLocaleString()}` : '';

      const photoCount = (s.photos || []).length;
      const photoStripHtml = photoCount
        ? `<div class="stop-photo-strip">
             ${s.photos.map((ph) => {
               const cached = MediaStore.getCached(ph.mediaId);
               return `<div class="mini-photo-thumb" data-action="open-checkin" data-id="${escHtml(s.id)}" title="點擊檢視或新增相片">
                 <img data-media-id="${escHtml(ph.mediaId)}" src="${escHtml(cached)}" alt="${escHtml(ph.caption || '打卡相片')}" />
                 <span>${escHtml(ph.caption || ph.takenAt || '實拍')}</span>
               </div>`;
             }).join('')}
           </div>`
        : '';

      const diaryHtml = s.diaryNote
        ? `<div class="stop-diary-preview">📝 回憶筆記：${escHtml(s.diaryNote)}</div>`
        : '';

      const backupRefsHtml = (!isBackup && Array.isArray(s.backupRefs) && s.backupRefs.length)
        ? `<div class="inline-backups">
             <div class="inline-backups-title">🔄 對應備案／順路連結：</div>
             <div class="inline-backups-list">
               ${s.backupRefs.map((ref) => {
                 const refZoom = buildNaverZoomUrl(ref, ref.label);
                 const canLoc = ref.backupId || (ref.lat != null && ref.lng != null);
                 return `<span class="backup-chip">
                   ${canLoc && ref.backupId
                     ? `<button class="backup-chip-loc" data-action="focus-map" data-id="${escHtml(ref.backupId)}" type="button" title="定位備案到地圖">🎯 ${escHtml(ref.label)}</button>`
                     : `<span>${escHtml(ref.label)}</span>`}
                   <a class="backup-chip-naver" href="${escHtml(refZoom)}" target="_blank" rel="noopener">NAVER</a>
                 </span>`;
               }).join('')}
             </div>
           </div>`
        : '';

      return `
        <article class="stop-card ${s.cleared ? 'is-cleared' : ''} ${isBackup ? 'is-backup' : ''} ${focusedStopId === s.id ? 'is-focused' : ''}" data-stop-id="${escHtml(s.id)}">
          <div class="stop-top">
            <div class="stop-badges">
              <span class="badge-px">${numLabel}</span>
              <span class="badge-px">${escHtml(s.time || '彈性')}</span>
              <span class="badge-px">${CATEGORY_LABELS[s.category] || '📍 景點'}</span>
              ${s.isKey ? '<span class="badge-px badge-key">★ 主線</span>' : ''}
              ${s.isReserved ? '<span class="badge-px badge-res">🎫 預約/候位</span>' : ''}
              ${s.cleared && s.completedAt ? `<button class="badge-px badge-time" data-action="stamp-now" data-id="${escHtml(s.id)}" type="button" style="cursor:pointer;" title="點擊直接更新為現在時間">⏰ ${escHtml(s.completedAt)}</button>` : ''}
              ${recordedTwd > 0 ? `<span class="badge-px badge-coin">🪙 已記 NT$ ${recordedTwd.toLocaleString()} (${stopExps.length}筆)</span>` : (costText ? `<span class="badge-px">${costText}</span>` : '')}
            </div>
          </div>
          <div class="stop-title-row">
            ${!isBackup ? `<button class="clear-toggle ${s.cleared ? 'done' : ''}" data-action="toggle-clear" data-id="${escHtml(s.id)}" type="button" title="標記通關並自動寫入時間戳">${s.cleared ? '★' : ''}</button>` : ''}
            <div>
              <h3 class="stop-title">${escHtml(s.title)}</h3>
              ${s.koreanName ? `<div class="stop-kr">${escHtml(s.koreanName)}</div>` : ''}
            </div>
          </div>
          ${s.notes ? `<p class="stop-notes">${escHtml(s.notes)}</p>` : ''}
          ${diaryHtml}
          ${photoStripHtml}
          <div class="stop-actions">
            ${s.lat != null ? `<button class="arcade-btn btn-sky btn-xs" data-action="focus-map" data-id="${escHtml(s.id)}" type="button">🎯 定位地圖</button>` : ''}
            <a class="arcade-btn btn-naver btn-xs" href="${escHtml(navZoomUrl)}" target="_blank" rel="noopener">📍 NAVER 附近</a>
            ${prevDirUrl ? `<a class="arcade-btn btn-cream btn-xs" href="${escHtml(prevDirUrl)}" target="_blank" rel="noopener">🚶 上一站→此站</a>` : ''}
            ${s.lat != null ? `<button class="arcade-btn btn-gps btn-xs" data-action="nav-from-gps" data-id="${escHtml(s.id)}" type="button">📡 目前位置→此站</button>` : ''}
            <a class="arcade-btn btn-xhs btn-xs" href="${escHtml(xhsUrl)}" data-xhs-app="1">${escHtml(s.xhsLabel || '📕 小紅書')}</a>
            ${s.menuUrl ? `<a class="arcade-btn btn-yellow btn-xs" href="${escHtml(s.menuUrl)}" target="_blank" rel="noopener">🍜 菜單</a>` : ''}
            <button class="arcade-btn btn-yellow btn-xs" data-action="open-expense" data-id="${escHtml(s.id)}" type="button">🪙 記帳${stopExps.length ? ` (${stopExps.length})` : ''}</button>
            <button class="arcade-btn btn-sky btn-xs" data-action="open-checkin" data-id="${escHtml(s.id)}" type="button">📸 打卡/相片${photoCount ? ` (${photoCount})` : ''}</button>
            ${isBackup ? `<button class="arcade-btn btn-yellow btn-xs" data-action="promote-backup" data-id="${escHtml(s.id)}" type="button">⬆️ 升為主行程</button>` : ''}
            ${!isBackup ? `<button class="arcade-btn btn-cream btn-xs" data-action="move-up" data-id="${escHtml(s.id)}" type="button" title="上移">↑</button>` : ''}
            ${!isBackup ? `<button class="arcade-btn btn-cream btn-xs" data-action="move-down" data-id="${escHtml(s.id)}" type="button" title="下移">↓</button>` : ''}
            <button class="arcade-btn btn-cream btn-xs" data-action="edit-stop" data-list="${isBackup ? 'backups' : 'stops'}" data-id="${escHtml(s.id)}" type="button">✏️ 編輯</button>
            <button class="arcade-btn btn-pink btn-xs" data-action="delete-stop" data-list="${isBackup ? 'backups' : 'stops'}" data-id="${escHtml(s.id)}" type="button">🗑️</button>
          </div>
          ${backupRefsHtml}
        </article>
      `;
    };

    $('#stops-list').innerHTML = stops.length
      ? stops.map((s, i) => renderCard(s, i, false)).join('')
      : '<div class="stop-notes">本日尚無主行程，點右上方「＋ 新增關卡/餐食」建立！</div>';

    $('#backups-list').innerHTML = backups.length
      ? backups.map((b, i) => renderCard(b, i, true)).join('')
      : '<div class="stop-notes">本日尚無備案，可點「＋ 新增備案」預存雨天或餐廳替換方案。</div>';
  }

  /* =========================================================
     TAB 2: 01｜旅行基本設定渲染
     ========================================================= */
  function renderConfigTab() {
    $('#active-preset-label').textContent = state.presetLabel || '12/16 兩人同時出發定案版 (PDF)';
    const metaFields = ['tripTitle', 'countryCity', 'startDate', 'endDate', 'daysCount', 'nightsCount', 'travelersCount', 'boyName', 'girlName', 'totalBudgetTwd', 'exchangeRate', 'returnArrivalNote', 'companions', 'preferenceNotes'];
    metaFields.forEach((f) => {
      const el = $(`#cfg-${f}`);
      if (el) el.value = state.meta[f] != null ? state.meta[f] : '';
    });

    const hotelFields = ['name', 'koreanName', 'checkIn', 'checkOut', 'roomType', 'bookingId', 'address', 'stationTip', 'phone', 'naverUrl', 'notes', 'taxiCardText'];
    hotelFields.forEach((f) => {
      const el = $(`#hotel-${f}`);
      if (el) el.value = state.hotel[f] != null ? state.hotel[f] : '';
    });
    const hOpen = $('#hotel-naver-open');
    if (hOpen) hOpen.href = buildNaverZoomUrl(state.hotel);

    $('#flights-container').innerHTML = (state.flights || []).map((fl) => `
      <div class="sub-card" data-flight-id="${escHtml(fl.id)}">
        <div class="form-grid">
          <label class="field-box"><span>航段 / 標籤</span><input type="text" data-fl-field="legLabel" value="${escHtml(fl.legLabel)}" /></label>
          <label class="field-box"><span>航班 / 車次</span><input type="text" data-fl-field="carrier" value="${escHtml(fl.carrier)}" /></label>
          <label class="field-box full"><span>起訖時間與機場車站</span><input type="text" data-fl-field="route" value="${escHtml(fl.route)}" /></label>
          <label class="field-box"><span>訂位代號 PNR</span><input type="text" data-fl-field="pnr" value="${escHtml(fl.pnr)}" /></label>
          <label class="field-box"><span>行李 / 票務備註</span><input type="text" data-fl-field="baggage" value="${escHtml(fl.baggage)}" /></label>
          <label class="field-box full"><span>詳細說明</span><input type="text" data-fl-field="notes" value="${escHtml(fl.notes)}" /></label>
        </div>
        <div class="btn-row-right"><button class="arcade-btn btn-pink btn-xs del-flight-btn" data-id="${escHtml(fl.id)}" type="button">🗑️ 刪除航段</button></div>
      </div>
    `).join('');

    $('#preferences-chips').innerHTML = (state.meta.preferences || []).map((pref, idx) => `
      <span class="pref-chip">${escHtml(pref)} <button type="button" data-del-pref="${idx}" title="移除">×</button></span>
    `).join('');

    renderConfirmedMatrix();
  }

  function renderConfirmedMatrix() {
    const rows = [];
    state.days.forEach((d, dIdx) => {
      getVisibleStopsForDay(d).forEach((s) => rows.push({ dayIdx: dIdx + 1, dayId: d.id, date: d.date, isBackup: false, s }));
      getVisibleBackupsForDay(d).forEach((s) => rows.push({ dayIdx: dIdx + 1, dayId: d.id, date: d.date, isBackup: true, s }));
    });

    const filtered = rows.filter(({ isBackup, s }) => {
      if (matrixFilter === 'reserved') return s.isReserved || s.isKey;
      if (matrixFilter === 'food') return s.category === 'food' || s.category === 'cafe';
      if (matrixFilter === 'backup') return isBackup;
      return true;
    });

    $('#matrix-count-chip').textContent = `${filtered.length} ITEMS`;
    $('#confirmed-matrix').innerHTML = `
      <table class="arcade-table">
        <thead>
          <tr><th>天數</th><th>類型</th><th>時段</th><th>名稱</th><th>狀態 / 費用</th><th>連結與編輯</th></tr>
        </thead>
        <tbody>
          ${filtered.map(({ dayIdx, dayId, isBackup, s }) => `
            <tr>
              <td><strong>D${dayIdx}</strong></td>
              <td>${isBackup ? '<span class="badge-px">備案</span>' : '<span class="badge-px badge-day">主線</span>'} ${CATEGORY_LABELS[s.category] || ''}</td>
              <td>${escHtml(s.time)}</td>
              <td><strong>${escHtml(s.title)}</strong><br><small>${escHtml(s.koreanName || '')}</small></td>
              <td>${s.isReserved ? '🎫 已預約/候位 ' : ''}${s.isKey ? '★ 重點 ' : ''}${Number(s.costKrw) > 0 ? `₩${Number(s.costKrw).toLocaleString()}` : ''}</td>
              <td>
                <div class="stop-actions">
                  <a class="arcade-btn btn-naver btn-xs" href="${escHtml(buildNaverZoomUrl(s))}" target="_blank" rel="noopener">NAVER</a>
                  <a class="arcade-btn btn-xhs btn-xs" href="${escHtml(buildXhsAppUrl(s.xhsUrl, s.title))}" data-xhs-app="1">小紅書</a>
                  <button class="arcade-btn btn-sky btn-xs jump-edit-matrix" data-day-id="${escHtml(dayId)}" data-list="${isBackup ? 'backups' : 'stops'}" data-id="${escHtml(s.id)}" type="button">編輯</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  /* =========================================================
     TAB 3: 便利超商 / Olive Young / 超市 / 市場草莓 / 咖啡攻略
     ========================================================= */
  function renderGuidesTab() {
    const list = state.guides || [];
    const checkedCnt = list.filter((g) => g.checked).length;
    $('#guides-progress-chip').textContent = `${checkedCnt} / ${list.length} LOOT`;

    const q = guideSearchQuery.trim().toLowerCase();
    const filtered = list.filter((g) => {
      if (guideCatFilter !== 'all' && g.category !== guideCatFilter) return false;
      if (!q) return true;
      const hay = [g.title, g.koreanName, g.store, g.tip, g.price].join(' ').toLowerCase();
      return hay.includes(q);
    });

    $('#guides-grid').innerHTML = filtered.length
      ? filtered.map((g) => {
          const navUrl = buildNaverZoomUrl(g, g.store || g.title);
          const xhsUrl = buildXhsAppUrl(g.xhsUrl, g.title);
          return `
            <article class="guide-card ${g.checked ? 'checked' : ''}" data-guide-id="${escHtml(g.id)}">
              <div>
                <div class="guide-card-head">
                  <div class="stop-badges">
                    <span class="badge-px badge-day">${GUIDE_CAT_LABELS[g.category] || '攻略'}</span>
                    ${g.price ? `<span class="badge-px badge-key">${escHtml(g.price)}</span>` : ''}
                  </div>
                  <button class="clear-toggle ${g.checked ? 'done' : ''}" data-guide-action="toggle" data-id="${escHtml(g.id)}" type="button" title="標記已買/已逛">${g.checked ? '★' : ''}</button>
                </div>
                <h3 class="guide-card-title" style="margin-top:6px;">${escHtml(g.title)}</h3>
                ${g.koreanName ? `<div class="stop-kr">${escHtml(g.koreanName)}</div>` : ''}
                ${g.store ? `<div class="stop-kr" style="margin-top:2px;">📍 ${escHtml(g.store)}</div>` : ''}
                <p class="guide-card-tip">${escHtml(g.tip)}</p>
              </div>
              <div class="stop-actions" style="margin-top:4px;">
                <a class="arcade-btn btn-naver btn-xs" href="${escHtml(navUrl)}" target="_blank" rel="noopener">📍 NAVER 附近</a>
                <a class="arcade-btn btn-xhs btn-xs" href="${escHtml(xhsUrl)}" data-xhs-app="1">📕 小紅書</a>
                <button class="arcade-btn btn-cream btn-xs" data-guide-action="edit" data-id="${escHtml(g.id)}" type="button">✏️ 編輯</button>
                <button class="arcade-btn btn-pink btn-xs" data-guide-action="delete" data-id="${escHtml(g.id)}" type="button">🗑️</button>
              </div>
            </article>
          `;
        }).join('')
      : '<div style="padding:18px;font-weight:900;">找不到符合的攻略項目，可清除搜尋字或點右上方「＋ 新增攻略項目」。</div>';
  }

  /* =========================================================
     TAB 4: 韓系拍立得拼貼牆
     ========================================================= */
  function renderPolaroidTab() {
    const filterBox = $('#polaroid-filters');
    let fHtml = `<button class="stage-pill ${polaroidDayFilter === 'all' ? 'active' : ''}" data-pol-day="all" type="button">全部拍立得 (${(state.polaroids || []).length})</button>`;
    state.days.forEach((d, idx) => {
      const cnt = (state.polaroids || []).filter((p) => p.dayId === d.id).length;
      fHtml += `<button class="stage-pill ${polaroidDayFilter === d.id ? 'active' : ''}" data-pol-day="${escHtml(d.id)}" type="button">DAY ${idx + 1} (${cnt})</button>`;
    });
    filterBox.innerHTML = fHtml;

    const list = (state.polaroids || []).filter((p) => polaroidDayFilter === 'all' || p.dayId === polaroidDayFilter);
    $('#polaroid-wall').innerHTML = list.map((p) => {
      const fallback = window.createArcadeArtSvg(p.fallbackTheme || 'bridge', p.title, p.dateTag);
      const imgSrc = p.imageSrc || fallback;
      const navUrl = p.naverUrl || buildNaverSearchUrl(p.title);
      return `
        <article class="polaroid-card" style="--tilt:${Number(p.tilt || 0)}deg" data-pol-id="${escHtml(p.id)}">
          <div class="washi-tape tape-${escHtml(p.tapeColor || 'sky')}"></div>
          <div class="polaroid-photo-wrap" data-action="edit-polaroid" data-id="${escHtml(p.id)}" title="點擊編輯拍立得或更換照片">
            <img src="${escHtml(imgSrc)}" alt="${escHtml(p.title)}" onerror="this.onerror=null;this.src='${fallback.replace(/'/g, '%27')}';" />
            <span class="polaroid-sticker">${escHtml(p.sticker || '⭐')}</span>
          </div>
          <div class="polaroid-date">${escHtml(p.dateTag || '')}</div>
          <h3 class="polaroid-title">${escHtml(p.title)}</h3>
          <p class="polaroid-caption">${escHtml(p.caption)}</p>
          <div class="polaroid-actions">
            <a class="arcade-btn btn-naver btn-xs" href="${escHtml(navUrl)}" target="_blank" rel="noopener">📍 NAVER</a>
            <button class="arcade-btn btn-cream btn-xs" data-action="edit-polaroid" data-id="${escHtml(p.id)}" type="button">✏️ 編輯/換圖</button>
            <button class="arcade-btn btn-pink btn-xs" data-action="delete-polaroid" data-id="${escHtml(p.id)}" type="button">🗑️</button>
          </div>
        </article>
      `;
    }).join('');
  }

  /* =========================================================
     TAB 5: 金幣帳本與雙人分帳結算
     ========================================================= */
  function renderBudgetTab() {
    const rate = Number(state.meta.exchangeRate) || 0.02719;
    const goal = Number(state.meta.totalBudgetTwd) || 0;
    const players = Math.max(1, Number(state.meta.travelersCount) || 2);
    const estSum = (state.budgetCategories || []).reduce((acc, c) => acc + (Number(c.estimateTwd) || 0), 0);
    const settle = computeSettlement();
    const boyLabel = state.meta.boyName || '男方';
    const girlLabel = state.meta.girlName || '女方';

    let settleMsg = '✅ 目前兩人代墊與分攤完全兩清！';
    if (settle.transferDiff > 0) {
      settleMsg = `👉 結算建議：${girlLabel} 轉帳給 ${boyLabel} <strong>NT$ ${settle.transferDiff.toLocaleString()}</strong>（約 ₩${settle.krwEquiv.toLocaleString()}）`;
    } else if (settle.transferDiff < 0) {
      settleMsg = `👉 結算建議：${boyLabel} 轉帳給 ${girlLabel} <strong>NT$ ${Math.abs(settle.transferDiff).toLocaleString()}</strong>（約 ₩${settle.krwEquiv.toLocaleString()}）`;
    }

    $('#settlement-panel').innerHTML = `
      <div class="settlement-grid">
        <div class="kpi-box"><small>👦 ${escHtml(boyLabel)} 已付</small><strong>NT$ ${settle.boyPaid.toLocaleString()}</strong></div>
        <div class="kpi-box"><small>👧 ${escHtml(girlLabel)} 已付</small><strong>NT$ ${settle.girlPaid.toLocaleString()}</strong></div>
        <div class="kpi-box"><small>🪙 公費 / 共同錢包</small><strong>NT$ ${settle.sharedPaid.toLocaleString()}</strong></div>
        <div class="kpi-box"><small>🧾 兩人累計實際支出</small><strong>NT$ ${settle.totalTwd.toLocaleString()}</strong></div>
      </div>
      <div class="settlement-banner">
        <span>${settleMsg}</span>
        <span style="font-size:0.8rem;">應分攤：${escHtml(boyLabel)} NT$ ${settle.boyOwed.toLocaleString()} ／ ${escHtml(girlLabel)} NT$ ${settle.girlOwed.toLocaleString()}</span>
      </div>
    `;

    $('#budget-summary-cards').innerHTML = `
      <div class="kpi-box"><small>🎯 設定總預算 (${players}人)</small><strong>NT$ ${goal.toLocaleString()}</strong></div>
      <div class="kpi-box"><small>📊 分類預估總和</small><strong>NT$ ${estSum.toLocaleString()}</strong></div>
      <div class="kpi-box"><small>💰 剩餘可用預算</small><strong>NT$ ${(goal - settle.totalTwd).toLocaleString()}</strong></div>
      <div class="kpi-box"><small>👤 平均每人已花</small><strong>NT$ ${Math.round(settle.totalTwd / players).toLocaleString()}</strong></div>
    `;

    const krwIn = $('#conv-krw');
    const twdIn = $('#conv-twd');
    if (krwIn && twdIn && document.activeElement !== twdIn) {
      twdIn.value = Math.round((Number(krwIn.value) || 0) * rate);
    }

    $('#budget-categories-list').innerHTML = (state.budgetCategories || []).map((cat) => `
      <div class="sub-card" data-cat-id="${escHtml(cat.id)}">
        <div class="form-grid">
          <label class="field-box"><span>分類名稱</span><input type="text" data-cat-field="name" value="${escHtml(cat.name)}" /></label>
          <label class="field-box"><span>預估金額 (TWD)</span><input type="number" step="50" data-cat-field="estimateTwd" value="${Number(cat.estimateTwd) || 0}" /></label>
          <label class="field-box full"><span>說明備註</span><input type="text" data-cat-field="note" value="${escHtml(cat.note || '')}" /></label>
        </div>
        <div class="btn-row-right"><button class="arcade-btn btn-pink btn-xs del-cat-btn" data-id="${escHtml(cat.id)}" type="button">🗑️ 刪除分類</button></div>
      </div>
    `).join('');

    const stopOpts = getAllStopOptions();
    $('#expenses-list').innerHTML = `
      <div class="matrix-table-wrap">
        <table class="arcade-table">
          <thead><tr><th>項目</th><th>對應關卡</th><th>金額</th><th>幣別</th><th>誰付錢</th><th>分攤方式</th><th>台幣</th><th>操作</th></tr></thead>
          <tbody>
            ${(state.expenses || []).map((ex) => {
              const twdVal = toTwd(ex.amount, ex.currency);
              return `
                <tr data-exp-id="${escHtml(ex.id)}">
                  <td><input type="text" data-exp-field="title" value="${escHtml(ex.title)}" style="min-width:140px" /></td>
                  <td>
                    <select data-exp-field="stopId" style="max-width:155px">
                      <option value="">一般/整趟</option>
                      ${stopOpts.map((o) => `<option value="${escHtml(o.id)}" ${ex.stopId === o.id ? 'selected' : ''}>${escHtml(o.label)}</option>`).join('')}
                    </select>
                  </td>
                  <td><input type="number" data-exp-field="amount" value="${Number(ex.amount) || 0}" style="max-width:100px" /></td>
                  <td>
                    <select data-exp-field="currency" style="max-width:82px">
                      <option value="KRW" ${ex.currency === 'KRW' ? 'selected' : ''}>KRW</option>
                      <option value="TWD" ${ex.currency === 'TWD' ? 'selected' : ''}>TWD</option>
                    </select>
                  </td>
                  <td>
                    <select data-exp-field="payer" style="max-width:95px">
                      <option value="boy" ${ex.payer === 'boy' ? 'selected' : ''}>👦 男方</option>
                      <option value="girl" ${ex.payer === 'girl' ? 'selected' : ''}>👧 女方</option>
                      <option value="shared" ${ex.payer === 'shared' ? 'selected' : ''}>🪙 公費</option>
                    </select>
                  </td>
                  <td>
                    <select data-exp-field="split" style="max-width:95px">
                      <option value="even" ${ex.split === 'even' ? 'selected' : ''}>兩人平分</option>
                      <option value="boy" ${ex.split === 'boy' ? 'selected' : ''}>男方全出</option>
                      <option value="girl" ${ex.split === 'girl' ? 'selected' : ''}>女方全出</option>
                    </select>
                  </td>
                  <td><strong>NT$ ${twdVal.toLocaleString()}</strong></td>
                  <td><button class="arcade-btn btn-pink btn-xs del-exp-btn" data-id="${escHtml(ex.id)}" type="button">🗑️</button></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  /* =========================================================
     TAB 6: 韓文技能卡
     ========================================================= */
  function renderKoreanTab() {
    $('#korean-cards-list').innerHTML = (state.koreanCards || []).map((k) => `
      <div class="sub-card" data-kr-id="${escHtml(k.id)}">
        <div class="stop-top">
          <span class="badge-px badge-day">${escHtml(k.tag || '韓文')}</span>
          <div class="stop-actions">
            <button class="arcade-btn btn-sky btn-xs show-kr-btn" data-id="${escHtml(k.id)}" type="button">🔍 放大給店員看</button>
            <button class="arcade-btn btn-yellow btn-xs copy-kr-btn" data-id="${escHtml(k.id)}" type="button">📋 複製</button>
            <button class="arcade-btn btn-pink btn-xs del-kr-btn" data-id="${escHtml(k.id)}" type="button">🗑️</button>
          </div>
        </div>
        <div class="form-grid">
          <label class="field-box full"><span>情境標題</span><input type="text" data-kr-field="title" value="${escHtml(k.title)}" /></label>
          <label class="field-box full"><span>韓文內容</span><textarea rows="2" data-kr-field="korean">${escHtml(k.korean)}</textarea></label>
          <label class="field-box full"><span>中文意思</span><input type="text" data-kr-field="meaning" value="${escHtml(k.meaning)}" /></label>
        </div>
      </div>
    `).join('');
  }

  function renderAll() {
    renderHud();
    renderStageTab();
    renderConfigTab();
    renderGuidesTab();
    renderPolaroidTab();
    renderBudgetTab();
    renderKoreanTab();
  }

  /* =========================================================
     關卡算錢視窗 (#stop-expense-modal)
     ========================================================= */
  function openStopExpenseModal(stopId) {
    const ctx = findStopContextById(stopId);
    if (!ctx) return;
    const { day, stop } = ctx;
    const exps = getExpensesForStop(stopId);
    const sumTwd = exps.reduce((s, e) => s + toTwd(e.amount, e.currency), 0);

    $('#se-stopId').value = stopId;
    $('#se-dayId').value = day.id;
    $('#se-stop-banner').innerHTML = `
      <strong>${escHtml(day.stageLabel)}｜${escHtml(stop.title)}</strong>
      <div style="font-size:0.82rem;color:var(--ink-soft);margin-top:3px;">
        此關卡累計已記 <strong>${exps.length} 筆</strong>，合計 <strong>NT$ ${sumTwd.toLocaleString()}</strong>
      </div>
    `;

    $('#se-existing-list').innerHTML = exps.length
      ? exps.map((ex) => {
          const payerTxt = ex.payer === 'boy' ? '👦 男方付' : (ex.payer === 'girl' ? '👧 女方付' : '🪙 公費');
          const splitTxt = ex.split === 'even' ? '兩人平分' : (ex.split === 'boy' ? '男方全出' : '女方全出');
          return `<div class="sub-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong>${escHtml(ex.title)}</strong>
              <div style="font-size:0.78rem;color:var(--ink-soft);">${ex.currency} ${Number(ex.amount).toLocaleString()} (≈ NT$ ${toTwd(ex.amount, ex.currency).toLocaleString()}) · ${payerTxt} · ${splitTxt} · ${escHtml(ex.method || '')}</div>
            </div>
            <button class="arcade-btn btn-pink btn-xs se-del-btn" data-exp-id="${escHtml(ex.id)}" type="button">🗑️</button>
          </div>`;
        }).join('')
      : '<div style="font-size:0.82rem;color:var(--ink-soft);">此關卡尚未記帳，請於下方新增第一筆消費！</div>';

    $('#se-title').value = stop.title;
    $('#se-amount').value = Number(stop.costKrw) > 0 ? stop.costKrw : '';
    $('#se-currency').value = 'KRW';
    $('#stop-expense-modal').classList.remove('hidden');
  }

  /* =========================================================
     關卡打卡時間戳與實拍相片上傳視窗 (#checkin-modal)
     ========================================================= */
  async function renderCheckinPhotosGrid(stop) {
    const box = $('#ck-photos-preview');
    const photos = stop.photos || [];
    if (!photos.length) {
      box.innerHTML = '<div style="font-size:0.82rem;color:var(--ink-soft);">尚未上傳相片，上方選擇照片後會自動縮小壓縮並附帶時間戳！</div>';
      return;
    }
    const urls = await MediaStore.getMany(photos.map((p) => p.mediaId));
    box.innerHTML = photos.map((p) => `
      <div class="ck-photo-item" data-photo-id="${escHtml(p.id)}">
        <img src="${escHtml(urls[p.mediaId] || '')}" alt="upload" />
        <input type="text" class="ck-photo-cap" data-photo-id="${escHtml(p.id)}" value="${escHtml(p.caption || '')}" placeholder="寫句拍立得圖說…" />
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:700;">
          <span>${escHtml(p.takenAt || '')}</span>
          <button class="arcade-btn btn-pink btn-xs ck-del-photo" data-photo-id="${escHtml(p.id)}" type="button">刪除</button>
        </div>
      </div>
    `).join('');
  }

  async function openCheckinModal(stopId) {
    const ctx = findStopContextById(stopId);
    if (!ctx) return;
    const { stop } = ctx;
    $('#ck-stopId').value = stopId;
    $('#ck-stop-name').textContent = `🎯 ${stop.title}`;
    $('#ck-cleared').checked = stop.cleared !== false;
    $('#ck-completedAt').value = stop.completedAt || formatNowStamp();
    $('#ck-diaryNote').value = stop.diaryNote || '';
    $('#ck-photo-files').value = '';
    $('#checkin-modal').classList.remove('hidden');
    await renderCheckinPhotosGrid(stop);
  }

  /* =========================================================
     分享用 PDF 產生器（嚴格排除所有算錢、分帳、預算、訂位代號）
     ========================================================= */
  async function buildShareableReportHtml(scope) {
    const onlyCleared = $('#pdf-opt-only-cleared').checked;
    const includePolaroids = $('#pdf-opt-include-polaroids').checked;
    const targetDays = scope === 'all' ? state.days : state.days.filter((d) => d.id === scope);

    // 蒐集所有關卡圖片 mediaId 並從 IndexedDB 取出
    const mediaIds = [];
    targetDays.forEach((d) => {
      getVisibleStopsForDay(d).forEach((s) => {
        (s.photos || []).forEach((p) => mediaIds.push(p.mediaId));
      });
    });
    const mediaMap = await MediaStore.getMany([...new Set(mediaIds)]);

    const totalCompleted = targetDays.reduce((acc, d) => acc + getVisibleStopsForDay(d).filter((s) => s.cleared).length, 0);
    const totalCount = targetDays.reduce((acc, d) => acc + getVisibleStopsForDay(d).length, 0);
    const scopeLabel = scope === 'all'
      ? `整趟完整旅行紀錄（${state.meta.startDate} ~ ${state.meta.endDate}）`
      : `單日紀錄｜${targetDays[0] ? targetDays[0].stageLabel + ' · ' + targetDays[0].date : ''}`;

    $('#pdf-preview-status').textContent = `預覽：${scopeLabel}（已完成 ${totalCompleted} / ${totalCount} 關）`;

    let daysHtml = '';
    targetDays.forEach((d, dIdx) => {
      const visibleStops = getVisibleStopsForDay(d);
      const stopsToShow = onlyCleared ? visibleStops.filter((s) => s.cleared) : visibleStops;
      const dayPolaroids = includePolaroids
        ? (state.polaroids || []).filter((p) => p.dayId === d.id && p.imageSrc && !String(p.imageSrc).startsWith('data:image/svg+xml'))
        : [];

      const stopsHtml = stopsToShow.length
        ? stopsToShow.map((s) => {
            const stampText = s.cleared
              ? `★ 已完成${s.completedAt ? ' · ' + escHtml(s.completedAt) : ''}`
              : `□ 計畫時段 ${escHtml(s.time || '')}`;
            const photosHtml = (s.photos && s.photos.length)
              ? `<div class="pdf-photo-grid">
                   ${s.photos.map((ph) => {
                     const src = mediaMap[ph.mediaId] || '';
                     if (!src) return '';
                     return `<div class="pdf-polaroid">
                       <img src="${escHtml(src)}" alt="${escHtml(ph.caption || s.title)}" />
                       <div class="pdf-polaroid-cap">${escHtml(ph.caption || s.title)}${ph.takenAt ? `<br><small>${escHtml(ph.takenAt)}</small>` : ''}</div>
                     </div>`;
                   }).join('')}
                 </div>`
              : '';

            return `<article class="pdf-stop-card">
              <div class="pdf-stop-head">
                <h3 class="pdf-stop-title">${escHtml(s.time || '')}｜${escHtml(s.title)}</h3>
                <span class="pdf-stamp">${stampText}</span>
              </div>
              ${s.koreanName ? `<div style="font-size:0.78rem;color:#52525B;font-weight:700;">${escHtml(s.koreanName)}</div>` : ''}
              ${s.diaryNote ? `<div class="pdf-diary">💬 ${escHtml(s.diaryNote)}</div>` : ''}
              ${photosHtml}
            </article>`;
          }).join('')
        : '<div class="pdf-stop-card"><em>此天尚未標記已通關關卡（可取消勾選「僅顯示已完成」預覽整日行程）。</em></div>';

      const polHtml = dayPolaroids.length
        ? `<div class="pdf-stop-card">
             <div style="font-weight:900;font-size:0.85rem;margin-bottom:6px;">📸 本日精選相片牆</div>
             <div class="pdf-photo-grid">
               ${dayPolaroids.map((p) => `<div class="pdf-polaroid">
                 <img src="${escHtml(p.imageSrc)}" alt="${escHtml(p.title)}" />
                 <div class="pdf-polaroid-cap">${escHtml(p.title)}<br><small>${escHtml(p.caption || p.dateTag || '')}</small></div>
               </div>`).join('')}
             </div>
           </div>`
        : '';

      daysHtml += `<section class="pdf-day-section">
        <div class="pdf-day-header">
          <h2>${escHtml(d.stageLabel || `DAY ${dIdx + 1}`)} · ${escHtml(d.date)} (${escHtml(d.weekday)})｜${escHtml(d.title)}</h2>
          <div style="font-size:0.8rem;font-weight:700;margin-top:2px;">${escHtml(d.areaLabel || '')}</div>
        </div>
        ${stopsHtml}
        ${polHtml}
      </section>`;
    });

    const docHtml = `
      <div class="share-pdf-doc">
        <header class="pdf-cover-head">
          <span class="pdf-cover-badge">TRAVEL ARCADE // SHAREABLE MEMORY LOG</span>
          <h1>${escHtml(state.meta.tripTitle || '釜山 × 大邱旅行紀錄')}</h1>
          <div class="pdf-cover-meta">
            <span>📍 ${escHtml(state.meta.countryCity)}</span>
            <span>📅 ${escHtml(scopeLabel)}</span>
            <span>👫 ${escHtml(state.meta.boyName)} ＆ ${escHtml(state.meta.girlName)}</span>
            <span>★ 通關紀錄：${totalCompleted} / ${totalCount} 站</span>
          </div>
        </header>
        ${daysHtml}
        <footer style="text-align:center;font-size:0.75rem;color:#52525B;font-weight:700;border-top:2px dashed #18181B;padding-top:8px;">
          TRAVEL ARCADE 旅行遊戲儀表板匯出 · 旅行回憶分享版
        </footer>
      </div>
    `;

    $('#pdf-preview-box').innerHTML = docHtml;
    return docHtml;
  }

  function openPdfExportModal(initialScope) {
    pdfScope = initialScope || 'all';
    renderPdfScopeButtons();
    $('#pdf-export-modal').classList.remove('hidden');
    buildShareableReportHtml(pdfScope);
  }

  function renderPdfScopeButtons() {
    let html = `<button class="arcade-btn btn-xs ${pdfScope === 'all' ? 'btn-yellow' : 'btn-cream'}" data-pdf-scope="all" type="button">📘 整趟完整 PDF</button>`;
    state.days.forEach((d, idx) => {
      html += `<button class="arcade-btn btn-xs ${pdfScope === d.id ? 'btn-yellow' : 'btn-cream'}" data-pdf-scope="${escHtml(d.id)}" type="button">📅 DAY ${idx + 1} (${escHtml((d.date || '').slice(5))}) PDF</button>`;
    });
    $('#pdf-scope-buttons').innerHTML = html;
  }

  async function triggerPrintPdf() {
    const html = await buildShareableReportHtml(pdfScope);
    const sheet = $('#pdf-print-sheet');
    sheet.innerHTML = html;
    const imgs = Array.from(sheet.querySelectorAll('img'));
    await Promise.all(imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((res) => {
        img.onload = res;
        img.onerror = res;
      });
    }));
    window.print();
  }

  /* =========================================================
     雙人智慧合併同步引擎（LINE 傳檔合併 + 選配 Firebase REST）
     ========================================================= */
  const META_SYNC_FIELDS = [
    'tripTitle', 'countryCity', 'startDate', 'endDate', 'daysCount',
    'nightsCount', 'travelersCount', 'boyName', 'girlName', 'totalBudgetTwd',
    'exchangeRate', 'returnArrivalNote', 'companions', 'preferenceNotes'
  ];
  const HOTEL_SYNC_FIELDS = [
    'name', 'koreanName', 'checkIn', 'checkOut', 'roomType', 'bookingId',
    'address', 'stationTip', 'phone', 'naverUrl', 'notes', 'taxiCardText'
  ];
  const DAY_SYNC_FIELDS = ['stageLabel', 'date', 'weekday', 'title', 'areaLabel', 'summary', 'activeVariant'];
  const STOP_CONTENT_FIELDS = [
    'time', 'title', 'koreanName', 'category', 'isKey', 'isReserved',
    'costKrw', 'variantTag', 'naverUrl', 'xhsUrl', 'xhsLabel', 'menuUrl',
    'backupRefs', 'lat', 'lng', 'focusOnMap', 'notes'
  ];

  function mergeListsById(localList, remoteList, deletedMap, extraResolver) {
    const localMap = new Map();
    const remoteMap = new Map();
    (localList || []).forEach((item) => { if (item && item.id) localMap.set(item.id, item); });
    (remoteList || []).forEach((item) => { if (item && item.id) remoteMap.set(item.id, item); });

    const seen = new Set();
    const out = [];
    const considerId = (id) => {
      if (seen.has(id)) return;
      seen.add(id);
      const lItem = localMap.get(id);
      const rItem = remoteMap.get(id);
      const delTs = Number(deletedMap && deletedMap[id]) || 0;
      let chosen;
      if (lItem && rItem) {
        const lTs = Number(lItem.updatedAt) || 0;
        const rTs = Number(rItem.updatedAt) || 0;
        chosen = rTs > lTs ? { ...clone(lItem), ...clone(rItem) } : { ...clone(rItem), ...clone(lItem) };
        chosen.updatedAt = Math.max(lTs, rTs);
        if (extraResolver) chosen = extraResolver(lItem, rItem, chosen);
      } else {
        chosen = clone(lItem || rItem);
      }
      const itemTs = Math.max(Number(chosen.updatedAt) || 0, Number(chosen.checkedUpdatedAt) || 0);
      if (delTs && delTs >= itemTs) return;
      out.push(chosen);
    };

    (localList || []).forEach((item) => { if (item && item.id) considerId(item.id); });
    (remoteList || []).forEach((item) => { if (item && item.id) considerId(item.id); });
    return out;
  }

  function mergePhotosById(localPhotos, remotePhotos, deletedPhotoMap) {
    const map = new Map();
    const putPhoto = (p) => {
      if (!p || !p.id) return;
      const delTs = Number(deletedPhotoMap && deletedPhotoMap[p.id]) || 0;
      const pTs = Number(p.updatedAt) || 0;
      if (delTs && delTs >= pTs) return;
      if (!map.has(p.id)) {
        map.set(p.id, clone(p));
      } else {
        const cur = map.get(p.id);
        const curTs = Number(cur.updatedAt) || 0;
        if (pTs > curTs) {
          map.set(p.id, { ...cur, ...clone(p), updatedAt: pTs });
        }
      }
    };
    (localPhotos || []).forEach(putPhoto);
    (remotePhotos || []).forEach(putPhoto);
    return Array.from(map.values());
  }

  function mergeStates(localState, remoteState) {
    if (!remoteState || !Array.isArray(remoteState.days)) return localState;
    const merged = normalizeLoadedState(clone(localState));
    const remote = normalizeLoadedState(clone(remoteState));

    // 1. 合併所有類別的墓碑紀錄 (deletedIds)
    const deletedIds = {};
    DELETED_BUCKETS.forEach((b) => {
      const bucket = { ...(merged.deletedIds[b] || {}) };
      const rBucket = (remote.deletedIds && remote.deletedIds[b]) || {};
      Object.keys(rBucket).forEach((id) => {
        bucket[id] = Math.max(Number(bucket[id]) || 0, Number(rBucket[id]) || 0);
      });
      deletedIds[b] = bucket;
    });
    merged.deletedIds = deletedIds;

    // 2. 合併單一欄位 LWW (meta__*, hotel__*, day__*)
    const localFields = { ...(merged.fieldUpdatedAt || {}) };
    const remoteFields = remote.fieldUpdatedAt || {};
    const applyLwwField = (key, targetObj, prop, remoteObj) => {
      const safeKey = sanitizeFirebaseKey(key);
      const lTs = Number(localFields[safeKey]) || 0;
      const rTs = Number(remoteFields[safeKey]) || 0;
      if (rTs > lTs && remoteObj && prop in remoteObj) {
        targetObj[prop] = clone(remoteObj[prop]);
        localFields[safeKey] = rTs;
      }
    };
    META_SYNC_FIELDS.forEach((f) => applyLwwField(`meta__${f}`, merged.meta, f, remote.meta));
    applyLwwField('meta__preferences', merged.meta, 'preferences', remote.meta);
    HOTEL_SYNC_FIELDS.forEach((f) => applyLwwField(`hotel__${f}`, merged.hotel, f, remote.hotel));

    // 3. 合併每日與關卡（四條獨立 LWW 通道 + 刪除墓碑 + 升格去重 + 順序）
    const deletedDays = deletedIds.days;
    const deletedStops = deletedIds.stops;
    const deletedPhotos = deletedIds.photos;

    // 補入對方新增且未被刪除的日期
    (remote.days || []).forEach((rDay) => {
      if (!rDay || !rDay.id) return;
      const dDelTs = Number(deletedDays[rDay.id]) || 0;
      if (dDelTs && dDelTs >= (Number(rDay.updatedAt) || 0)) return;
      if (!merged.days.some((d) => d.id === rDay.id)) {
        const clonedDay = clone(rDay);
        ['stops', 'backups'].forEach((ln) => {
          clonedDay[ln] = (clonedDay[ln] || []).filter((st) => {
            const sDel = Number(deletedStops[st.id]) || 0;
            return !(sDel && sDel >= (Number(st.contentUpdatedAt) || 0));
          });
          clonedDay[ln].forEach((st) => {
            st.photos = mergePhotosById(st.photos, [], deletedPhotos);
          });
        });
        merged.days.push(clonedDay);
      }
    });

    // 移除已刪除的日期
    merged.days = merged.days.filter((d) => {
      const dDelTs = Number(deletedDays[d.id]) || 0;
      return !(dDelTs && dDelTs >= (Number(d.updatedAt) || 0));
    });

    merged.days.forEach((d) => {
      const rDay = remote.days.find((x) => x.id === d.id);
      if (rDay) {
        DAY_SYNC_FIELDS.forEach((f) => {
          const key = sanitizeFirebaseKey(`day__${d.id}__${f}`);
          const lTs = Number(localFields[key]) || 0;
          const rTs = Number(remoteFields[key]) || 0;
          if (rTs > lTs && f in rDay) {
            d[f] = clone(rDay[f]);
            localFields[key] = rTs;
          } else if (lTs === 0 && rTs === 0 && (Number(rDay.updatedAt) || 0) > (Number(d.updatedAt) || 0) && f in rDay) {
            d[f] = clone(rDay[f]);
          }
        });
        if ((Number(rDay.updatedAt) || 0) > (Number(d.updatedAt) || 0)) {
          d.updatedAt = Number(rDay.updatedAt);
        }

        ['stops', 'backups'].forEach((listName) => {
          const rArr = rDay[listName] || [];
          (d[listName] || []).forEach((s) => {
            const rStop = rArr.find((x) => x.id === s.id);
            if (!rStop) return;

            // Channel 1: cleared + completedAt
            const lClearTs = Number(s.clearedUpdatedAt) || 0;
            const rClearTs = Number(rStop.clearedUpdatedAt) || 0;
            if (rClearTs > lClearTs) {
              s.cleared = Boolean(rStop.cleared);
              s.completedAt = rStop.completedAt || '';
              s.clearedUpdatedAt = rClearTs;
            } else if (lClearTs === 0 && rClearTs === 0) {
              if (rStop.cleared && !s.cleared) s.cleared = true;
              if (rStop.completedAt && (!s.completedAt || rStop.completedAt > s.completedAt)) {
                s.completedAt = rStop.completedAt;
              }
            }

            // Channel 2: diaryNote
            const lDiaryTs = Number(s.diaryUpdatedAt) || 0;
            const rDiaryTs = Number(rStop.diaryUpdatedAt) || 0;
            if (rDiaryTs > lDiaryTs) {
              s.diaryNote = rStop.diaryNote || '';
              s.diaryUpdatedAt = rDiaryTs;
            } else if (lDiaryTs === 0 && rDiaryTs === 0) {
              if (rStop.diaryNote && !s.diaryNote) s.diaryNote = rStop.diaryNote;
              else if (rStop.diaryNote && s.diaryNote && rStop.diaryNote !== s.diaryNote && !s.diaryNote.includes(rStop.diaryNote)) {
                s.diaryNote = s.diaryNote + ' / ' + rStop.diaryNote;
              }
            }

            // Channel 3: photos (union + caption LWW + photo tombstones)
            s.photos = mergePhotosById(s.photos, rStop.photos, deletedPhotos);

            // Channel 4: stop content fields (time, title, notes, coordinates, links, backups...)
            const lContentTs = Number(s.contentUpdatedAt) || 0;
            const rContentTs = Number(rStop.contentUpdatedAt) || 0;
            if (rContentTs > lContentTs) {
              STOP_CONTENT_FIELDS.forEach((f) => {
                if (f in rStop) s[f] = clone(rStop[f]);
              });
              s.contentUpdatedAt = rContentTs;
            }
          });

          // 補進對方新增的自訂關卡（需未在刪除墓碑內）
          rArr.forEach((rStop) => {
            if (!rStop || !rStop.id) return;
            const sDel = Number(deletedStops[rStop.id]) || 0;
            if (sDel && sDel >= (Number(rStop.contentUpdatedAt) || 0)) return;
            if (!(d[listName] || []).some((x) => x.id === rStop.id)) {
              const clonedStop = clone(rStop);
              clonedStop.photos = mergePhotosById(clonedStop.photos, [], deletedPhotos);
              d[listName].push(clonedStop);
            }
          });
        });

        // 關卡排序 LWW
        const lOrderTs = Number(d.orderUpdatedAt) || 0;
        const rOrderTs = Number(rDay.orderUpdatedAt) || 0;
        if (rOrderTs > lOrderTs && Array.isArray(rDay.stops)) {
          const orderIdx = new Map(rDay.stops.map((x, idx) => [x.id, idx]));
          d.stops.sort((a, b) => {
            const ia = orderIdx.has(a.id) ? orderIdx.get(a.id) : 99999;
            const ib = orderIdx.has(b.id) ? orderIdx.get(b.id) : 99999;
            return ia - ib;
          });
          d.orderUpdatedAt = rOrderTs;
        }
      }

      // 濾除已刪除的關卡 / 備案，並避免「備案升格主行程」在兩邊重複
      ['stops', 'backups'].forEach((ln) => {
        d[ln] = (d[ln] || []).filter((st) => {
          const sDel = Number(deletedStops[st.id]) || 0;
          return !(sDel && sDel >= (Number(st.contentUpdatedAt) || 0));
        });
      });
      const stopMap = new Map(d.stops.map((st) => [st.id, st]));
      d.backups = d.backups.filter((bk) => {
        const inMain = stopMap.get(bk.id);
        if (!inMain) return true;
        return (Number(bk.contentUpdatedAt) || 0) > (Number(inMain.contentUpdatedAt) || 0);
      });
      const backupIdsWinner = new Set(d.backups.map((bk) => bk.id));
      d.stops = d.stops.filter((st) => !backupIdsWinner.has(st.id));
    });

    merged.fieldUpdatedAt = localFields;
    if (merged.meta && Array.isArray(merged.days)) {
      merged.meta.daysCount = merged.days.length;
    }

    // 4. 合併各項獨立 ID 清單（LWW updatedAt + 刪除墓碑）
    merged.expenses = mergeListsById(merged.expenses, remote.expenses, deletedIds.expenses);
    merged.polaroids = mergeListsById(merged.polaroids, remote.polaroids, deletedIds.polaroids);
    merged.koreanCards = mergeListsById(merged.koreanCards, remote.koreanCards, deletedIds.koreanCards);
    merged.flights = mergeListsById(merged.flights, remote.flights, deletedIds.flights);
    merged.budgetCategories = mergeListsById(merged.budgetCategories, remote.budgetCategories, deletedIds.budgetCategories);
    merged.guides = mergeListsById(merged.guides, remote.guides, deletedIds.guides, (lg, rg, chosen) => {
      const lTs = Number(lg.checkedUpdatedAt) || 0;
      const rTs = Number(rg.checkedUpdatedAt) || 0;
      if (rTs > lTs) {
        chosen.checked = Boolean(rg.checked);
        chosen.checkedUpdatedAt = rTs;
      } else if (lTs > rTs) {
        chosen.checked = Boolean(lg.checked);
        chosen.checkedUpdatedAt = lTs;
      } else if (lTs === 0 && rTs === 0) {
        chosen.checked = Boolean(lg.checked || rg.checked);
      }
      return chosen;
    });

    return normalizeLoadedState(merged);
  }

  async function collectMediaBundleFromState(st) {
    const ids = [];
    (st.days || []).forEach((d) => {
      ['stops', 'backups'].forEach((ln) => {
        (d[ln] || []).forEach((s) => (s.photos || []).forEach((p) => ids.push(p.mediaId)));
      });
    });
    return MediaStore.getMany([...new Set(ids)]);
  }

  async function restoreMediaBundle(bundle) {
    if (!bundle || typeof bundle !== 'object') return;
    await Promise.all(Object.entries(bundle).map(([id, dataUrl]) => {
      return dataUrl ? MediaStore.put(id, dataUrl) : Promise.resolve();
    }));
  }

  const PUBLIC_DEPLOY_URL = 'https://joe05520.github.io/busan-daegu-arcade/';
  const syncedMediaIds = new Set();

  function encodeSyncPayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSyncPayload(str) {
    const b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function updateSyncBadge(statusOverride) {
    const pill = $('#sync-badge-pill');
    if (!pill) return;
    const cfg = (state && state.syncConfig) || {};
    if (statusOverride) {
      pill.textContent = statusOverride;
      return;
    }
    if (cfg.enabled && cfg.firebaseDbUrl) {
      pill.textContent = '☁️ ON';
      pill.classList.add('is-online');
    } else {
      pill.textContent = '本機';
      pill.classList.remove('is-online');
    }
  }

  function buildPartnerShareUrl() {
    const db = ($('#sync-fb-url')?.value || state.syncConfig.firebaseDbUrl || '').trim().replace(/\/+$/, '');
    const room = ($('#sync-room-code')?.value || state.syncConfig.roomCode || 'busan-daegu-2026').trim();
    if (!db) return '';
    const base = window.location.protocol === 'file:'
      ? PUBLIC_DEPLOY_URL
      : (window.location.origin + window.location.pathname);
    return `${base}#sync=${encodeSyncPayload({ db, room })}`;
  }

  function applySyncFromUrlHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sync=')) return false;
    try {
      const payload = decodeSyncPayload(hash.slice(6));
      if (payload && payload.db && /^https:\/\//.test(payload.db)) {
        state.syncConfig = {
          enabled: true,
          firebaseDbUrl: payload.db.trim().replace(/\/+$/, ''),
          roomCode: (payload.room || 'busan-daegu-2026').trim(),
          lastSyncedAt: ''
        };
        saveState(false);
        history.replaceState(null, '', window.location.pathname + window.location.search);
        showToast(`☁️ 已自動連上雙人同步房間：${state.syncConfig.roomCode}`);
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function syncPhotosWithFirebase(base, room) {
    const allIds = [];
    (state.days || []).forEach((d) => {
      ['stops', 'backups'].forEach((ln) => {
        (d[ln] || []).forEach((s) => (s.photos || []).forEach((p) => {
          if (p.mediaId) allIds.push(p.mediaId);
        }));
      });
    });
    const uniqueIds = [...new Set(allIds)];
    if (!uniqueIds.length) return;
    let downloaded = false;

    for (const mediaId of uniqueIds) {
      const url = `${base}/travel_arcade_media/${room}/${encodeURIComponent(mediaId)}.json`;
      const localData = await MediaStore.get(mediaId);
      if (localData) {
        if (!syncedMediaIds.has(mediaId)) {
          try {
            const putRes = await fetch(url, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(localData)
            });
            if (putRes.ok) syncedMediaIds.add(mediaId);
          } catch (_) {}
        }
      } else {
        try {
          const getRes = await fetch(url);
          if (getRes.ok) {
            const remoteData = await getRes.json();
            if (typeof remoteData === 'string' && remoteData.startsWith('data:image/')) {
              await MediaStore.put(mediaId, remoteData);
              syncedMediaIds.add(mediaId);
              downloaded = true;
            }
          }
        } catch (_) {}
      }
    }
    if (downloaded) hydrateVisibleStopPhotos();
  }

  function buildComparableSnapshot(st) {
    if (!st) return '';
    const copy = clone(st);
    delete copy.syncConfig;
    return JSON.stringify(copy);
  }

  function scheduleQuickSync() {
    if (!state || !state.syncConfig || !state.syncConfig.enabled || !state.syncConfig.firebaseDbUrl) return;
    if (quickSyncTimer) clearTimeout(quickSyncTimer);
    quickSyncTimer = setTimeout(() => {
      quickSyncTimer = null;
      runFirebaseSync({ manual: false });
    }, 800);
  }

  async function runFirebaseSync(options = {}) {
    const manual = Boolean(options && options.manual);
    const isPoll = Boolean(options && options.isPoll);
    if (isPoll && isUserEditing()) return;

    if (isSyncing) {
      pendingSync = true;
      return;
    }
    const cfg = state.syncConfig || {};
    const base = (cfg.firebaseDbUrl || '').trim().replace(/\/+$/, '');
    const room = (cfg.roomCode || 'busan-daegu-2026').trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'busan-daegu-2026';
    if (!base) {
      if ($('#sync-status-text')) $('#sync-status-text').textContent = '⚠️ 請先填入 Firebase Realtime DB URL';
      updateSyncBadge();
      return;
    }
    isSyncing = true;
    const endpoint = `${base}/travel_arcade_rooms/${room}.json`;
    if (manual && $('#sync-status-text')) $('#sync-status-text').textContent = '🔄 同步合併中…';
    if (manual) updateSyncBadge('🔄');

    const MAX_ATTEMPTS = 4;
    let remoteChanged = false;
    let syncedOk = false;

    try {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const getRes = await fetch(endpoint, { headers: { 'X-Firebase-ETag': 'true' } });
        if (!getRes.ok) throw new Error(`GET ${getRes.status}`);
        const etag = getRes.headers.get('ETag');
        const remote = await getRes.json();

        const beforeLocalSnap = buildComparableSnapshot(state);
        if (remote && remote.days) {
          state = mergeStates(state, remote);
        }
        const afterLocalSnap = buildComparableSnapshot(state);
        if (afterLocalSnap !== beforeLocalSnap) {
          remoteChanged = true;
          if (activeDayId !== 'all' && !getDayById(activeDayId) && state.days[0]) {
            activeDayId = state.days[0].id;
          }
        }

        const remoteSnap = remote && remote.days ? buildComparableSnapshot(normalizeLoadedState(clone(remote))) : '';
        if (remote && remote.days && !hasLocalDirty && afterLocalSnap === remoteSnap) {
          syncedOk = true;
          break;
        }

        state.syncConfig.lastSyncedAt = formatNowStamp();
        const payload = clone(state);
        const putHeaders = { 'Content-Type': 'application/json' };
        if (etag) putHeaders['If-Match'] = etag;
        const putRes = await fetch(endpoint, {
          method: 'PUT',
          headers: putHeaders,
          body: JSON.stringify(payload)
        });
        if (putRes.status === 412) {
          continue;
        }
        if (!putRes.ok) throw new Error(`PUT ${putRes.status}`);
        hasLocalDirty = false;
        syncedOk = true;
        break;
      }

      if (!syncedOk) throw new Error('ETag retry limit');
      state.syncConfig.lastSyncedAt = formatNowStamp();
      saveState(false);
      if (manual || (remoteChanged && !isUserEditing())) {
        renderAll();
      } else if (remoteChanged) {
        renderHud();
      }
      await syncPhotosWithFirebase(base, room);
      updateSyncBadge();
      if ($('#sync-status-text')) $('#sync-status-text').textContent = `✅ 上次同步：${state.syncConfig.lastSyncedAt}`;
      if (manual) {
        playSfx('save');
        showToast('☁️ 雙人雲端合併同步完成！');
      } else if (remoteChanged) {
        showToast('☁️ 已同步旅伴的最新變更！');
      }
    } catch (_) {
      updateSyncBadge('⚠️');
      if ($('#sync-status-text')) $('#sync-status-text').textContent = '❌ 雲端連線失敗（請檢查 DB 網址或測試模式權限）';
    } finally {
      isSyncing = false;
      if (pendingSync) {
        pendingSync = false;
        runFirebaseSync({ manual: false });
      }
    }
  }

  function setupSyncTimer() {
    if (syncTimer) clearInterval(syncTimer);
    updateSyncBadge();
    if (state.syncConfig && state.syncConfig.enabled && state.syncConfig.firebaseDbUrl) {
      syncTimer = setInterval(() => runFirebaseSync({ manual: false, isPoll: true }), 15000);
    }
  }

  /* =========================================================
     其他共用 Modals: 編輯關卡 / 攻略 / 本日資訊 / 拍立得
     ========================================================= */
  function openStopModal(stopObj, listType, prefillCoords) {
    const isNew = !stopObj;
    const s = stopObj || {
      id: '',
      time: '12:00',
      title: '',
      koreanName: '',
      category: 'spot',
      isKey: false,
      isReserved: false,
      costKrw: 0,
      variantTag: 'all',
      naverUrl: '',
      xhsUrl: '',
      menuUrl: '',
      backupRefs: [],
      lat: prefillCoords ? prefillCoords.lat : '',
      lng: prefillCoords ? prefillCoords.lng : '',
      focusOnMap: true,
      notes: ''
    };
    $('#stop-modal-title').textContent = isNew ? 'NEW QUEST // 新增景點 / 餐食 / 備案' : 'EDIT QUEST // 編輯關卡內容';
    $('#sf-id').value = s.id || '';
    $('#sf-listType').value = listType || 'stops';
    $('#sf-time').value = s.time || '';
    $('#sf-category').value = s.category || 'spot';
    $('#sf-title').value = s.title || '';
    $('#sf-koreanName').value = s.koreanName || '';
    $('#sf-costKrw').value = s.costKrw || 0;
    $('#sf-variantTag').value = s.variantTag || 'all';
    $('#sf-naverUrl').value = s.naverUrl || '';
    $('#sf-xhsUrl').value = s.xhsUrl || '';
    $('#sf-menuUrl').value = s.menuUrl || '';
    $('#sf-lat').value = s.lat != null ? s.lat : '';
    $('#sf-lng').value = s.lng != null ? s.lng : '';
    $('#sf-focusOnMap').checked = s.focusOnMap !== false;
    $('#sf-isKey').checked = Boolean(s.isKey);
    $('#sf-isReserved').checked = Boolean(s.isReserved);
    $('#sf-notes').value = s.notes || '';
    $('#sf-backupsText').value = (s.backupRefs || []).map((b) => `${b.label} | ${b.naverUrl || ''}`).join('\n');
    $('#stop-modal').classList.remove('hidden');
  }

  function openGuideModal(guideObj) {
    const g = guideObj || {
      id: '',
      category: guideCatFilter !== 'all' ? guideCatFilter : 'cvs',
      price: '',
      title: '',
      koreanName: '',
      store: '',
      tip: '',
      naverUrl: '',
      xhsUrl: ''
    };
    $('#gf-id').value = g.id || '';
    $('#gf-category').value = g.category || 'cvs';
    $('#gf-price').value = g.price || '';
    $('#gf-title').value = g.title || '';
    $('#gf-koreanName').value = g.koreanName || '';
    $('#gf-store').value = g.store || '';
    $('#gf-tip').value = g.tip || '';
    $('#gf-naverUrl').value = g.naverUrl || '';
    $('#gf-xhsUrl').value = g.xhsUrl || '';
    $('#guide-modal').classList.remove('hidden');
  }

  function openDayModal() {
    const day = getDayById(activeDayId);
    if (!day) return;
    $('#df-date').value = day.date || '';
    $('#df-weekday').value = day.weekday || '';
    $('#df-title').value = day.title || '';
    $('#df-areaLabel').value = day.areaLabel || '';
    $('#df-summary').value = day.summary || '';
    $('#day-modal').classList.remove('hidden');
  }

  function openPolaroidModal(pol) {
    const sel = $('#pf-dayId');
    sel.innerHTML = state.days.map((d, i) => `<option value="${escHtml(d.id)}">DAY ${i + 1} (${escHtml(d.date)})</option>`).join('');
    const p = pol || {
      id: '',
      dayId: activeDayId !== 'all' ? activeDayId : (state.days[0] ? state.days[0].id : 'day-1'),
      dateTag: '2026.12',
      title: '',
      sticker: '⭐',
      tapeColor: 'sky',
      caption: '',
      imageSrc: '',
      naverUrl: ''
    };
    $('#pf-id').value = p.id || '';
    $('#pf-dayId').value = p.dayId;
    $('#pf-dateTag').value = p.dateTag || '';
    $('#pf-title').value = p.title || '';
    $('#pf-sticker').value = p.sticker || '⭐';
    $('#pf-tapeColor').value = p.tapeColor || 'sky';
    $('#pf-caption').value = p.caption || '';
    $('#pf-imageSrc').value = p.imageSrc || '';
    $('#pf-naverUrl').value = p.naverUrl || '';
    $('#pf-file').value = '';
    $('#polaroid-modal').classList.remove('hidden');
  }

  /* =========================================================
     事件綁定
     ========================================================= */
  function switchTab(tabName) {
    activeTab = tabName;
    $$('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === tabName;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    playSfx('blip');
    if (tabName === 'stage' && map) {
      setTimeout(() => {
        map.invalidateSize();
        renderMapAndFit(true);
      }, 70);
    }
  }

  function bindEvents() {
    // 全域：目前位置導航 & 小紅書 App 喚起提示
    document.addEventListener('click', (ev) => {
      const xhsBtn = ev.target.closest('[data-xhs-app]');
      if (xhsBtn) {
        showToast('📕 正在開啟小紅書 App…（請在手機瀏覽器確認開啟）');
        return;
      }
      const gpsBtn = ev.target.closest('[data-action="nav-from-gps"]');
      if (!gpsBtn) return;
      const stop = findStopOrBackupById(gpsBtn.dataset.id);
      if (stop) {
        playSfx('blip');
        openNaverFromCurrentLocation(stop);
      }
    });

    // 頂部功能鍵
    $('#btn-open-pdf-export').addEventListener('click', () => {
      playSfx('blip');
      openPdfExportModal('all');
    });
    $('#btn-export-day-pdf').addEventListener('click', () => {
      playSfx('blip');
      openPdfExportModal(activeDayId);
    });
    $('#btn-open-sync').addEventListener('click', () => {
      const cfg = state.syncConfig || {};
      $('#sync-fb-url').value = cfg.firebaseDbUrl || '';
      $('#sync-room-code').value = cfg.roomCode || 'busan-daegu-2026';
      $('#sync-enabled').checked = Boolean(cfg.enabled);
      $('#sync-share-url-output').value = buildPartnerShareUrl();
      $('#sync-status-text').textContent = cfg.lastSyncedAt ? `上次同步：${cfg.lastSyncedAt}` : (cfg.firebaseDbUrl ? '已填寫雲端網址，可點立即同步' : '尚未設定雲端網址');
      $('#sync-modal').classList.remove('hidden');
    });
    $('#close-sync-modal').addEventListener('click', () => $('#sync-modal').classList.add('hidden'));

    $('#btn-sfx').addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      $('#btn-sfx').innerHTML = `<span id="sfx-icon">${sfxEnabled ? '🔊' : '🔇'}</span> 音效 ${sfxEnabled ? 'ON' : 'OFF'}`;
      if (sfxEnabled) playSfx('coin');
    });

    const downloadSyncPackage = async (withPhotos) => {
      const pkg = { state: clone(state), exportedAt: formatNowStamp() };
      if (withPhotos) pkg.media = await collectMediaBundleFromState(state);
      const blob = new Blob([JSON.stringify(pkg)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `travel-arcade-${withPhotos ? 'sync-with-photos' : 'backup'}-${state.meta.startDate || 'trip'}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      playSfx('save');
      showToast(withPhotos ? '📦 已匯出含實拍相片同步包！可傳 LINE 給另一半' : '💾 已下載文字存檔 JSON');
    };

    $('#btn-export-json').addEventListener('click', () => downloadSyncPackage(true));
    $('#btn-sync-export-pkg').addEventListener('click', () => downloadSyncPackage(true));

    const handleImportFile = (file, forceMerge) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          const incomingState = parsed.state ? parsed.state : parsed;
          if (!incomingState.meta || !Array.isArray(incomingState.days)) throw new Error('Invalid format');
          if (parsed.media) await restoreMediaBundle(parsed.media);
          const doMerge = forceMerge || confirm('是否與目前裝置進度「智慧合併」？（按「確定」合併兩人紀錄；按「取消」完全覆蓋）');
          state = doMerge ? mergeStates(state, incomingState) : normalizeLoadedState(incomingState);
          activeDayId = state.days[0] ? state.days[0].id : 'all';
          saveState(false);
          playSfx('clear');
          renderAll();
          showToast(doMerge ? '🔄 已智慧合併兩人的通關、相片與帳本！' : '📂 已覆蓋匯入存檔！');
        } catch (_) {
          showToast('❌ JSON 格式不正確，匯入失敗');
        }
      };
      reader.readAsText(file);
    };

    $('#input-import-json').addEventListener('change', (ev) => {
      handleImportFile(ev.target.files[0], false);
      ev.target.value = '';
    });
    $('#input-sync-merge').addEventListener('change', (ev) => {
      handleImportFile(ev.target.files[0], true);
      ev.target.value = '';
    });

    // Firebase 雲端同步控制
    $('#sync-fb-url').addEventListener('input', (ev) => {
      state.syncConfig.firebaseDbUrl = ev.target.value.trim();
      $('#sync-share-url-output').value = buildPartnerShareUrl();
      saveState(false);
    });
    $('#sync-room-code').addEventListener('input', (ev) => {
      state.syncConfig.roomCode = ev.target.value.trim();
      $('#sync-share-url-output').value = buildPartnerShareUrl();
      saveState(false);
    });
    $('#sync-enabled').addEventListener('change', (ev) => {
      state.syncConfig.enabled = ev.target.checked;
      saveState(false);
      setupSyncTimer();
      if (state.syncConfig.enabled) runFirebaseSync({ manual: true });
    });
    $('#btn-copy-sync-link').addEventListener('click', () => {
      const url = buildPartnerShareUrl();
      if (!url) {
        showToast('⚠️ 請先填入上方的 Firebase Realtime DB URL！');
        return;
      }
      state.syncConfig.enabled = true;
      saveState(false);
      $('#sync-enabled').checked = true;
      $('#sync-share-url-output').value = url;
      setupSyncTimer();
      navigator.clipboard?.writeText(url);
      playSfx('coin');
      showToast('🔗 已複製專屬同步網址！傳給旅伴點開即可自動連線');
    });
    $('#btn-sync-now').addEventListener('click', () => runFirebaseSync({ manual: true }));

    // 主分頁
    $$('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('#stage-tabs-container').addEventListener('click', (ev) => {
      const pill = ev.target.closest('.stage-pill');
      if (!pill) return;
      activeDayId = pill.dataset.dayId;
      focusedStopId = null;
      playSfx('blip');
      renderStageTab();
    });

    $('#btn-add-day').addEventListener('click', () => {
      const nextNum = state.days.length + 1;
      const newDay = {
        id: uid('day'),
        stageLabel: `STAGE 0${nextNum}`,
        date: state.meta.endDate || '2026-12-20',
        weekday: '自訂日',
        title: `第 ${nextNum} 天自訂冒險`,
        areaLabel: state.meta.countryCity || 'NEW AREA',
        summary: '點擊「＋ 新增關卡/餐食」開始規劃這一天！',
        activeVariant: 'all',
        variants: null,
        updatedAt: nowTs(),
        orderUpdatedAt: 0,
        stops: [],
        backups: []
      };
      state.days.push(newDay);
      state.meta.daysCount = state.days.length;
      touchField('meta__daysCount');
      activeDayId = newDay.id;
      markDirtyAndSync(true);
      playSfx('coin');
      renderAll();
    });

    $('#variant-switcher').addEventListener('click', (ev) => {
      const btn = ev.target.closest('.variant-btn');
      if (!btn) return;
      const day = getDayById(activeDayId);
      if (!day) return;
      day.activeVariant = btn.dataset.variant;
      touchField(`day__${day.id}__activeVariant`);
      markDirtyAndSync(false);
      playSfx('blip');
      renderAll();
    });

    $('#btn-fit-map').addEventListener('click', () => {
      playSfx('blip');
      renderMapAndFit(true);
      showToast('🎯 已對焦今日範圍');
    });

    $('#btn-toggle-backups-map').addEventListener('click', () => {
      showBackupsOnMap = !showBackupsOnMap;
      $('#btn-toggle-backups-map').textContent = `❓ 顯示備案點位：${showBackupsOnMap ? '開' : '關'}`;
      playSfx('blip');
      renderMapAndFit(false);
    });

    $('#btn-pick-on-map').addEventListener('click', () => {
      if (activeDayId === 'all') activeDayId = state.days[0].id;
      setPickMode(!pickOnMapMode);
      playSfx('blip');
    });
    $('#btn-cancel-pick').addEventListener('click', () => setPickMode(false));

    $('#btn-add-stop').addEventListener('click', () => {
      if (activeDayId === 'all') activeDayId = state.days[0].id;
      openStopModal(null, 'stops');
    });
    $('#btn-add-backup').addEventListener('click', () => {
      if (activeDayId === 'all') activeDayId = state.days[0].id;
      openStopModal(null, 'backups');
    });
    $('#btn-edit-day-info').addEventListener('click', openDayModal);

    // 任務卡操作
    $('#tab-stage').addEventListener('click', (ev) => {
      const jumpBtn = ev.target.closest('.jump-day-btn');
      if (jumpBtn) {
        activeDayId = jumpBtn.dataset.dayId;
        playSfx('blip');
        renderStageTab();
        return;
      }

      const btn = ev.target.closest('[data-action]');
      if (!btn) {
        const card = ev.target.closest('.stop-card[data-stop-id]');
        if (card && !ev.target.closest('button, a, input, select, textarea, label')) {
          focusStopOnMap(card.dataset.stopId);
        }
        return;
      }
      const action = btn.dataset.action;
      if (action === 'nav-from-gps') return;
      const id = btn.dataset.id;
      const listType = btn.dataset.list || 'stops';
      const day = getDayById(activeDayId);
      if (!day) return;

      if (action === 'toggle-clear') {
        const target = day.stops.find((s) => s.id === id);
        if (!target) return;
        target.cleared = !target.cleared;
        target.clearedUpdatedAt = nowTs();
        if (target.cleared) {
          target.completedAt = formatNowStamp();
        } else {
          target.completedAt = '';
        }
        const allDone = getVisibleStopsForDay(day).every((s) => s.cleared);
        playSfx(target.cleared ? (allDone ? 'clear' : 'coin') : 'blip');
        markDirtyAndSync(false);
        renderHud();
        renderStageTab();
        if (target.cleared) showToast(allDone ? `🎉 ${day.stageLabel} 全關卡 CLEAR！` : `★ 已完成並記錄最後時間戳 ${target.completedAt}`);
      } else if (action === 'stamp-now') {
        const target = findStopOrBackupById(id);
        if (!target) return;
        target.cleared = true;
        target.completedAt = formatNowStamp();
        target.clearedUpdatedAt = nowTs();
        playSfx('coin');
        markDirtyAndSync(false);
        renderHud();
        renderStageTab();
        showToast(`⏰ 已更新最後時間戳：${target.completedAt}`);
      } else if (action === 'open-expense') {
        playSfx('blip');
        openStopExpenseModal(id);
      } else if (action === 'open-checkin') {
        playSfx('blip');
        openCheckinModal(id);
      } else if (action === 'focus-map') {
        playSfx('blip');
        focusStopOnMap(id);
      } else if (action === 'edit-stop') {
        const arr = day[listType] || [];
        const obj = arr.find((x) => x.id === id);
        if (obj) openStopModal(obj, listType);
      } else if (action === 'delete-stop') {
        markDeleted('stops', id);
        day[listType] = (day[listType] || []).filter((x) => x.id !== id);
        markDirtyAndSync(true);
        playSfx('blip');
        renderAll();
      } else if (action === 'promote-backup') {
        const idx = day.backups.findIndex((b) => b.id === id);
        if (idx >= 0) {
          const [moved] = day.backups.splice(idx, 1);
          moved.contentUpdatedAt = nowTs();
          day.stops.push(moved);
          day.orderUpdatedAt = nowTs();
          markDirtyAndSync(true);
          playSfx('coin');
          renderAll();
          showToast('⬆️ 已將備案升格為主行程！');
        }
      } else if (action === 'move-up' || action === 'move-down') {
        const idx = day.stops.findIndex((s) => s.id === id);
        const swapIdx = action === 'move-up' ? idx - 1 : idx + 1;
        if (idx >= 0 && swapIdx >= 0 && swapIdx < day.stops.length) {
          const tmp = day.stops[idx];
          day.stops[idx] = day.stops[swapIdx];
          day.stops[swapIdx] = tmp;
          day.orderUpdatedAt = nowTs();
          markDirtyAndSync(false);
          playSfx('blip');
          renderStageTab();
        }
      }
    });

    // 關卡專屬算錢視窗事件
    $('#close-stop-expense').addEventListener('click', () => $('#stop-expense-modal').classList.add('hidden'));
    $('#se-existing-list').addEventListener('click', (ev) => {
      const del = ev.target.closest('.se-del-btn');
      if (!del) return;
      const expId = del.dataset.expId;
      markDeleted('expenses', expId);
      state.expenses = state.expenses.filter((x) => x.id !== expId);
      markDirtyAndSync(true);
      renderHud();
      renderBudgetTab();
      renderStageTab();
      openStopExpenseModal($('#se-stopId').value);
    });
    $('#stop-expense-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const stopId = $('#se-stopId').value;
      const dayId = $('#se-dayId').value;
      state.expenses.unshift({
        id: uid('exp'),
        dayId,
        stopId,
        title: $('#se-title').value.trim(),
        amount: Number($('#se-amount').value) || 0,
        currency: $('#se-currency').value,
        category: '',
        payer: $('#se-payer').value,
        split: $('#se-split').value,
        method: $('#se-method').value,
        paid: true,
        createdAt: formatNowStamp(),
        updatedAt: nowTs()
      });
      markDirtyAndSync(true);
      playSfx('coin');
      renderHud();
      renderBudgetTab();
      renderStageTab();
      openStopExpenseModal(stopId);
      showToast('🪙 已記錄關卡花費並更新兩人分帳！');
    });

    // 關卡打卡時間戳與相片上傳視窗事件
    $('#close-checkin-modal').addEventListener('click', () => $('#checkin-modal').classList.add('hidden'));
    $('#btn-cancel-checkin').addEventListener('click', () => $('#checkin-modal').classList.add('hidden'));
    $('#btn-ck-now').addEventListener('click', () => {
      $('#ck-completedAt').value = formatNowStamp();
      playSfx('blip');
    });
    $('#ck-photo-files').addEventListener('change', async (ev) => {
      const stopId = $('#ck-stopId').value;
      const ctx = findStopContextById(stopId);
      const files = Array.from(ev.target.files || []);
      if (!ctx || !files.length) return;
      const { stop } = ctx;
      if (!Array.isArray(stop.photos)) stop.photos = [];
      showToast(`📸 正在壓縮與儲存 ${files.length} 張相片…`);
      for (const f of files) {
        const dataUrl = await compressImageToDataUrl(f, 1100, 0.82);
        const mediaId = uid('med');
        await MediaStore.put(mediaId, dataUrl);
        stop.photos.push({
          id: uid('ph'),
          mediaId,
          caption: '',
          takenAt: formatNowStamp(),
          updatedAt: nowTs()
        });
      }
      if (!stop.cleared) stop.cleared = true;
      stop.completedAt = formatNowStamp();
      stop.clearedUpdatedAt = nowTs();
      $('#ck-cleared').checked = true;
      $('#ck-completedAt').value = stop.completedAt;
      markDirtyAndSync(false);
      playSfx('coin');
      await renderCheckinPhotosGrid(stop);
      renderHud();
      renderStageTab();
      ev.target.value = '';
      showToast('✅ 相片已安全儲存，將會收錄於分享 PDF！');
    });

    $('#ck-photos-preview').addEventListener('input', (ev) => {
      const inp = ev.target.closest('.ck-photo-cap');
      if (!inp) return;
      const ctx = findStopContextById($('#ck-stopId').value);
      const ph = ctx && (ctx.stop.photos || []).find((p) => p.id === inp.dataset.photoId);
      if (ph) {
        ph.caption = inp.value;
        ph.updatedAt = nowTs();
        markDirtyAndSync(false);
      }
    });
    $('#ck-photos-preview').addEventListener('click', async (ev) => {
      const del = ev.target.closest('.ck-del-photo');
      if (!del) return;
      const ctx = findStopContextById($('#ck-stopId').value);
      if (!ctx) return;
      const target = (ctx.stop.photos || []).find((p) => p.id === del.dataset.photoId);
      if (target) await MediaStore.remove(target.mediaId);
      markDeleted('photos', del.dataset.photoId);
      ctx.stop.photos = (ctx.stop.photos || []).filter((p) => p.id !== del.dataset.photoId);
      markDirtyAndSync(false);
      await renderCheckinPhotosGrid(ctx.stop);
      renderStageTab();
    });
    $('#checkin-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const ctx = findStopContextById($('#ck-stopId').value);
      if (!ctx) return;
      ctx.stop.cleared = $('#ck-cleared').checked;
      ctx.stop.clearedUpdatedAt = nowTs();
      ctx.stop.completedAt = ctx.stop.cleared ? ($('#ck-completedAt').value.trim() || formatNowStamp()) : '';
      ctx.stop.diaryNote = $('#ck-diaryNote').value.trim();
      ctx.stop.diaryUpdatedAt = nowTs();
      $('#checkin-modal').classList.add('hidden');
      markDirtyAndSync(true);
      playSfx('clear');
      renderHud();
      renderStageTab();
    });

    // PDF 匯出中心事件
    $('#close-pdf-modal').addEventListener('click', () => $('#pdf-export-modal').classList.add('hidden'));
    $('#pdf-scope-buttons').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-pdf-scope]');
      if (!btn) return;
      pdfScope = btn.dataset.pdfScope;
      playSfx('blip');
      renderPdfScopeButtons();
      buildShareableReportHtml(pdfScope);
    });
    $('#pdf-opt-only-cleared').addEventListener('change', () => buildShareableReportHtml(pdfScope));
    $('#pdf-opt-include-polaroids').addEventListener('change', () => buildShareableReportHtml(pdfScope));
    $('#btn-print-pdf-now').addEventListener('click', triggerPrintPdf);

    // Modal: 景點編輯表單
    $('#close-stop-modal').addEventListener('click', () => $('#stop-modal').classList.add('hidden'));
    $('#btn-cancel-stop').addEventListener('click', () => $('#stop-modal').classList.add('hidden'));
    $('#btn-gen-naver').addEventListener('click', () => {
      const q = $('#sf-koreanName').value.trim() || $('#sf-title').value.trim();
      $('#sf-naverUrl').value = buildNaverSearchUrl(q);
      playSfx('blip');
    });
    $('#btn-gen-xhs').addEventListener('click', () => {
      const q = $('#sf-title').value.trim();
      $('#sf-xhsUrl').value = buildXhsSearchUrl(q);
      playSfx('blip');
    });
    $('#btn-pick-coord-modal').addEventListener('click', () => {
      $('#stop-modal').classList.add('hidden');
      switchTab('stage');
      setPickMode(true);
    });
    $('#btn-geocode-osm').addEventListener('click', async () => {
      const q = ($('#sf-koreanName').value.trim() || $('#sf-title').value.trim()) + ' South Korea';
      showToast('🔍 搜尋座標中…');
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (Array.isArray(data) && data[0]) {
          $('#sf-lat').value = Number(data[0].lat).toFixed(5);
          $('#sf-lng').value = Number(data[0].lon).toFixed(5);
          playSfx('coin');
          showToast(`📍 已帶入座標：${$('#sf-lat').value}, ${$('#sf-lng').value}`);
        } else {
          showToast('⚠️ 找不到精確座標，可點「回到地圖點選位置」');
        }
      } catch (_) {
        showToast('⚠️ 無法連線地理搜尋，請手動輸入或點地圖選點');
      }
    });

    $('#stop-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const day = getDayById(activeDayId);
      if (!day) return;
      const listType = $('#sf-listType').value || 'stops';
      const id = $('#sf-id').value;
      const latRaw = $('#sf-lat').value.trim();
      const lngRaw = $('#sf-lng').value.trim();
      const title = $('#sf-title').value.trim();

      const arr = day[listType] || (day[listType] = []);
      const idx = id ? arr.findIndex((x) => x.id === id) : -1;
      const prevExisting = idx >= 0 ? arr[idx] : null;

      const parsedBackups = $('#sf-backupsText').value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split('|').map((p) => p.trim());
          const label = parts[0] || '備案';
          const naverUrl = parts[1] || buildNaverSearchUrl(label);
          const matchedOld = prevExisting && (prevExisting.backupRefs || []).find((o) => o.label === label);
          return matchedOld ? { ...matchedOld, label, naverUrl } : { label, naverUrl };
        });

      const obj = {
        id: id || uid('st'),
        time: $('#sf-time').value.trim(),
        title,
        koreanName: $('#sf-koreanName').value.trim(),
        category: $('#sf-category').value,
        isKey: $('#sf-isKey').checked,
        isReserved: $('#sf-isReserved').checked,
        cleared: prevExisting ? prevExisting.cleared : false,
        completedAt: prevExisting ? (prevExisting.completedAt || '') : '',
        clearedUpdatedAt: prevExisting ? (prevExisting.clearedUpdatedAt || 0) : 0,
        diaryNote: prevExisting ? (prevExisting.diaryNote || '') : '',
        diaryUpdatedAt: prevExisting ? (prevExisting.diaryUpdatedAt || 0) : 0,
        photos: prevExisting ? (prevExisting.photos || []) : [],
        contentUpdatedAt: nowTs(),
        costKrw: Number($('#sf-costKrw').value) || 0,
        variantTag: $('#sf-variantTag').value || 'all',
        naverUrl: $('#sf-naverUrl').value.trim() || buildNaverSearchUrl($('#sf-koreanName').value.trim() || title),
        xhsUrl: $('#sf-xhsUrl').value.trim() || buildXhsSearchUrl(title),
        xhsLabel: prevExisting && prevExisting.xhsLabel ? prevExisting.xhsLabel : '📕 小紅書攻略',
        menuUrl: $('#sf-menuUrl').value.trim(),
        backupRefs: parsedBackups,
        lat: latRaw !== '' ? Number(latRaw) : null,
        lng: lngRaw !== '' ? Number(lngRaw) : null,
        focusOnMap: $('#sf-focusOnMap').checked,
        notes: $('#sf-notes').value.trim()
      };

      if (idx >= 0) arr[idx] = obj;
      else arr.push(obj);

      $('#stop-modal').classList.add('hidden');
      markDirtyAndSync(true);
      playSfx('save');
      renderAll();
    });

    // Modal: 本日設定
    $('#close-day-modal').addEventListener('click', () => $('#day-modal').classList.add('hidden'));
    $('#day-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const day = getDayById(activeDayId);
      if (!day) return;
      day.date = $('#df-date').value;
      day.weekday = $('#df-weekday').value;
      day.title = $('#df-title').value;
      day.areaLabel = $('#df-areaLabel').value;
      day.summary = $('#df-summary').value;
      day.updatedAt = nowTs();
      ['date', 'weekday', 'title', 'areaLabel', 'summary'].forEach((f) => touchField(`day__${day.id}__${f}`));
      $('#day-modal').classList.add('hidden');
      markDirtyAndSync(true);
      playSfx('save');
      renderAll();
    });
    $('#btn-delete-day').addEventListener('click', () => {
      if (state.days.length <= 1) {
        showToast('⚠️ 至少需要保留一天行程');
        return;
      }
      markDeleted('days', activeDayId);
      state.days = state.days.filter((d) => d.id !== activeDayId);
      state.meta.daysCount = state.days.length;
      touchField('meta__daysCount');
      activeDayId = state.days[0].id;
      $('#day-modal').classList.add('hidden');
      markDirtyAndSync(true);
      renderAll();
    });

    // TAB 2: 基本設定
    $('#btn-reset-default').addEventListener('click', resetToDefault);

    ['tripTitle', 'countryCity', 'startDate', 'endDate', 'daysCount', 'nightsCount', 'travelersCount', 'boyName', 'girlName', 'totalBudgetTwd', 'exchangeRate', 'returnArrivalNote', 'companions', 'preferenceNotes'].forEach((f) => {
      const el = $(`#cfg-${f}`);
      if (!el) return;
      el.addEventListener('input', () => {
        state.meta[f] = el.type === 'number' ? Number(el.value) : el.value;
        touchField(`meta__${f}`);
        markDirtyAndSync(false);
        renderHud();
        if (['exchangeRate', 'totalBudgetTwd', 'travelersCount', 'boyName', 'girlName'].includes(f)) renderBudgetTab();
      });
    });

    ['name', 'koreanName', 'checkIn', 'checkOut', 'roomType', 'bookingId', 'address', 'stationTip', 'phone', 'naverUrl', 'notes', 'taxiCardText'].forEach((f) => {
      const el = $(`#hotel-${f}`);
      if (!el) return;
      el.addEventListener('input', () => {
        state.hotel[f] = el.value;
        touchField(`hotel__${f}`);
        if (f === 'naverUrl') $('#hotel-naver-open').href = buildNaverZoomUrl(state.hotel);
        markDirtyAndSync(false);
      });
    });

    $('#btn-copy-taxi').addEventListener('click', () => {
      navigator.clipboard?.writeText(state.hotel.taxiCardText || '');
      playSfx('coin');
      showToast('📋 已複製飯店韓文地址卡');
    });

    $('#btn-add-flight').addEventListener('click', () => {
      state.flights.push({ id: uid('flt'), legLabel: '新航段', carrier: '', route: '', pnr: '', bookingRef: '', baggage: '', notes: '', updatedAt: nowTs() });
      markDirtyAndSync(true);
      renderConfigTab();
    });

    $('#flights-container').addEventListener('input', (ev) => {
      const card = ev.target.closest('[data-flight-id]');
      const field = ev.target.dataset.flField;
      if (!card || !field) return;
      const fl = state.flights.find((x) => x.id === card.dataset.flightId);
      if (fl) {
        fl[field] = ev.target.value;
        fl.updatedAt = nowTs();
        markDirtyAndSync(false);
      }
    });
    $('#flights-container').addEventListener('click', (ev) => {
      const del = ev.target.closest('.del-flight-btn');
      if (!del) return;
      markDeleted('flights', del.dataset.id);
      state.flights = state.flights.filter((f) => f.id !== del.dataset.id);
      markDirtyAndSync(true);
      renderConfigTab();
    });

    $('#btn-add-pref').addEventListener('click', () => {
      const inp = $('#input-new-pref');
      const val = inp.value.trim();
      if (!val) return;
      state.meta.preferences = state.meta.preferences || [];
      state.meta.preferences.push(val);
      touchField('meta__preferences');
      inp.value = '';
      markDirtyAndSync(true);
      playSfx('coin');
      renderConfigTab();
    });
    $('#preferences-chips').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-del-pref]');
      if (!btn) return;
      state.meta.preferences.splice(Number(btn.dataset.delPref), 1);
      touchField('meta__preferences');
      markDirtyAndSync(false);
      renderConfigTab();
    });

    $$('.filter-matrix').forEach((btn) => {
      btn.addEventListener('click', () => {
        matrixFilter = btn.dataset.filter;
        $$('.filter-matrix').forEach((b) => {
          const active = b.dataset.filter === matrixFilter;
          b.classList.toggle('active', active);
          b.classList.toggle('btn-yellow', active);
          b.classList.toggle('btn-cream', !active);
        });
        renderConfirmedMatrix();
      });
    });
    $('#confirmed-matrix').addEventListener('click', (ev) => {
      const btn = ev.target.closest('.jump-edit-matrix');
      if (!btn) return;
      activeDayId = btn.dataset.dayId;
      switchTab('stage');
      const day = getDayById(activeDayId);
      const obj = day && day[btn.dataset.list]?.find((x) => x.id === btn.dataset.id);
      if (obj) openStopModal(obj, btn.dataset.list);
    });

    // TAB 3: 攻略＆採買
    $('#guide-cat-filters').addEventListener('click', (ev) => {
      const pill = ev.target.closest('[data-guide-cat]');
      if (!pill) return;
      guideCatFilter = pill.dataset.guideCat;
      $$('#guide-cat-filters .stage-pill').forEach((p) => p.classList.toggle('active', p.dataset.guideCat === guideCatFilter));
      playSfx('blip');
      renderGuidesTab();
    });
    $('#guide-search-input').addEventListener('input', (ev) => {
      guideSearchQuery = ev.target.value || '';
      renderGuidesTab();
    });
    $('#btn-add-guide').addEventListener('click', () => openGuideModal(null));
    $('#guides-grid').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-guide-action]');
      if (!btn) return;
      const act = btn.dataset.guideAction;
      const id = btn.dataset.id;
      const item = (state.guides || []).find((x) => x.id === id);
      if (!item) return;

      if (act === 'toggle') {
        item.checked = !item.checked;
        item.checkedUpdatedAt = nowTs();
        markDirtyAndSync(false);
        playSfx(item.checked ? 'coin' : 'blip');
        renderGuidesTab();
      } else if (act === 'edit') {
        openGuideModal(item);
      } else if (act === 'delete') {
        markDeleted('guides', id);
        state.guides = state.guides.filter((x) => x.id !== id);
        markDirtyAndSync(true);
        renderGuidesTab();
      }
    });
    $('#close-guide-modal').addEventListener('click', () => $('#guide-modal').classList.add('hidden'));
    $('#btn-cancel-guide').addEventListener('click', () => $('#guide-modal').classList.add('hidden'));
    $('#guide-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const id = $('#gf-id').value;
      const title = $('#gf-title').value.trim();
      const store = $('#gf-store').value.trim();
      const old = id ? (state.guides || []).find((x) => x.id === id) : null;
      const obj = {
        id: id || uid('gd'),
        category: $('#gf-category').value,
        price: $('#gf-price').value.trim(),
        title,
        koreanName: $('#gf-koreanName').value.trim(),
        store,
        tip: $('#gf-tip').value.trim(),
        naverUrl: $('#gf-naverUrl').value.trim() || buildNaverSearchUrl(store || title),
        xhsUrl: $('#gf-xhsUrl').value.trim() || buildXhsSearchUrl(title),
        lat: old ? old.lat : null,
        lng: old ? old.lng : null,
        checked: old ? old.checked : false,
        checkedUpdatedAt: old ? (old.checkedUpdatedAt || 0) : 0,
        updatedAt: nowTs()
      };
      if (!Array.isArray(state.guides)) state.guides = [];
      const idx = id ? state.guides.findIndex((x) => x.id === id) : -1;
      if (idx >= 0) state.guides[idx] = obj;
      else state.guides.unshift(obj);
      $('#guide-modal').classList.add('hidden');
      markDirtyAndSync(true);
      playSfx('coin');
      renderGuidesTab();
    });

    // TAB 4: 拍立得
    $('#polaroid-filters').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-pol-day]');
      if (!btn) return;
      polaroidDayFilter = btn.dataset.polDay;
      playSfx('blip');
      renderPolaroidTab();
    });
    $('#btn-add-polaroid').addEventListener('click', () => openPolaroidModal(null));
    $('#polaroid-wall').addEventListener('click', (ev) => {
      const act = ev.target.closest('[data-action]');
      if (!act) return;
      const id = act.dataset.id;
      if (act.dataset.action === 'edit-polaroid') {
        const p = state.polaroids.find((x) => x.id === id);
        if (p) openPolaroidModal(p);
      } else if (act.dataset.action === 'delete-polaroid') {
        markDeleted('polaroids', id);
        state.polaroids = state.polaroids.filter((x) => x.id !== id);
        markDirtyAndSync(true);
        renderPolaroidTab();
      }
    });

    $('#close-polaroid-modal').addEventListener('click', () => $('#polaroid-modal').classList.add('hidden'));
    $('#btn-cancel-polaroid').addEventListener('click', () => $('#polaroid-modal').classList.add('hidden'));
    $('#pf-file').addEventListener('change', async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      const dataUrl = await compressImageToDataUrl(f, 720, 0.78);
      $('#pf-imageSrc').value = dataUrl;
      showToast('📸 照片已壓縮載入，請按「貼上拼貼牆」儲存');
    });
    $('#polaroid-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const id = $('#pf-id').value;
      const title = $('#pf-title').value.trim();
      const obj = {
        id: id || uid('pol'),
        dayId: $('#pf-dayId').value,
        dateTag: $('#pf-dateTag').value.trim(),
        title,
        sticker: $('#pf-sticker').value,
        tapeColor: $('#pf-tapeColor').value,
        caption: $('#pf-caption').value.trim(),
        imageSrc: $('#pf-imageSrc').value.trim() || window.createArcadeArtSvg('bridge', title, $('#pf-dateTag').value),
        fallbackTheme: 'bridge',
        tilt: ((Math.random() * 4) - 2).toFixed(1),
        naverUrl: $('#pf-naverUrl').value.trim(),
        updatedAt: nowTs()
      };
      const idx = id ? state.polaroids.findIndex((x) => x.id === id) : -1;
      if (idx >= 0) {
        obj.tilt = state.polaroids[idx].tilt;
        state.polaroids[idx] = obj;
      } else {
        state.polaroids.unshift(obj);
      }
      $('#polaroid-modal').classList.add('hidden');
      markDirtyAndSync(true);
      playSfx('coin');
      renderPolaroidTab();
    });

    // TAB 5: 金幣帳本與結算
    $('#conv-krw').addEventListener('input', () => {
      const rate = Number(state.meta.exchangeRate) || 0.02719;
      $('#conv-twd').value = Math.round((Number($('#conv-krw').value) || 0) * rate);
    });
    $('#conv-twd').addEventListener('input', () => {
      const rate = Number(state.meta.exchangeRate) || 0.02719;
      $('#conv-krw').value = Math.round((Number($('#conv-twd').value) || 0) / rate);
    });

    $('#btn-add-budget-cat').addEventListener('click', () => {
      state.budgetCategories.push({ id: uid('cat'), name: '新預算項目', estimateTwd: 1000, note: '', updatedAt: nowTs() });
      markDirtyAndSync(true);
      renderBudgetTab();
    });
    $('#budget-categories-list').addEventListener('input', (ev) => {
      const card = ev.target.closest('[data-cat-id]');
      const f = ev.target.dataset.catField;
      if (!card || !f) return;
      const cat = state.budgetCategories.find((c) => c.id === card.dataset.catId);
      if (cat) {
        cat[f] = f === 'estimateTwd' ? Number(ev.target.value) : ev.target.value;
        cat.updatedAt = nowTs();
        markDirtyAndSync(false);
        renderHud();
      }
    });
    $('#budget-categories-list').addEventListener('click', (ev) => {
      const del = ev.target.closest('.del-cat-btn');
      if (!del) return;
      markDeleted('budgetCategories', del.dataset.id);
      state.budgetCategories = state.budgetCategories.filter((c) => c.id !== del.dataset.id);
      markDirtyAndSync(true);
      renderBudgetTab();
    });

    $('#btn-add-expense').addEventListener('click', () => {
      state.expenses.unshift({
        id: uid('exp'),
        dayId: activeDayId,
        stopId: '',
        title: '新增花費項目',
        amount: 10000,
        currency: 'KRW',
        category: '',
        payer: 'boy',
        split: 'even',
        method: '刷卡',
        paid: true,
        createdAt: formatNowStamp(),
        updatedAt: nowTs()
      });
      markDirtyAndSync(true);
      playSfx('coin');
      renderAll();
    });
    $('#expenses-list').addEventListener('input', (ev) => {
      const row = ev.target.closest('[data-exp-id]');
      const f = ev.target.dataset.expField;
      if (!row || !f) return;
      const ex = state.expenses.find((x) => x.id === row.dataset.expId);
      if (!ex) return;
      if (f === 'amount') ex.amount = Number(ev.target.value);
      else ex[f] = ev.target.value;
      ex.updatedAt = nowTs();
      markDirtyAndSync(false);
      renderHud();
      if (['currency', 'amount', 'payer', 'split', 'stopId'].includes(f)) {
        renderBudgetTab();
        renderStageTab();
      }
    });
    $('#expenses-list').addEventListener('click', (ev) => {
      const del = ev.target.closest('.del-exp-btn');
      if (!del) return;
      const expId = del.dataset.id;
      markDeleted('expenses', expId);
      state.expenses = state.expenses.filter((x) => x.id !== expId);
      markDirtyAndSync(true);
      renderAll();
    });

    // TAB 6: 韓文技能卡
    $('#btn-add-korean').addEventListener('click', () => {
      state.koreanCards.unshift({ id: uid('kr'), tag: '自訂', title: '自訂情境對話', korean: '이거 하나 주세요.', meaning: '請給我這個一份。', updatedAt: nowTs() });
      markDirtyAndSync(true);
      renderKoreanTab();
    });
    $('#korean-cards-list').addEventListener('input', (ev) => {
      const card = ev.target.closest('[data-kr-id]');
      const f = ev.target.dataset.krField;
      if (!card || !f) return;
      const item = state.koreanCards.find((k) => k.id === card.dataset.krId);
      if (item) {
        item[f] = ev.target.value;
        item.updatedAt = nowTs();
        markDirtyAndSync(false);
      }
    });
    $('#korean-cards-list').addEventListener('click', (ev) => {
      const showBtn = ev.target.closest('.show-kr-btn');
      const copyBtn = ev.target.closest('.copy-kr-btn');
      const delBtn = ev.target.closest('.del-kr-btn');
      if (showBtn) {
        const k = state.koreanCards.find((x) => x.id === showBtn.dataset.id);
        if (k) {
          $('#kr-show-title').textContent = k.title;
          $('#kr-show-korean').textContent = k.korean;
          $('#kr-show-meaning').textContent = k.meaning;
          $('#korean-show-modal').classList.remove('hidden');
        }
      } else if (copyBtn) {
        const k = state.koreanCards.find((x) => x.id === copyBtn.dataset.id);
        if (k) {
          navigator.clipboard?.writeText(k.korean);
          playSfx('coin');
          showToast('📋 已複製韓文句子');
        }
      } else if (delBtn) {
        markDeleted('koreanCards', delBtn.dataset.id);
        state.koreanCards = state.koreanCards.filter((x) => x.id !== delBtn.dataset.id);
        markDirtyAndSync(true);
        renderKoreanTab();
      }
    });
    $('#close-korean-show').addEventListener('click', () => $('#korean-show-modal').classList.add('hidden'));
    $('#btn-copy-kr-big').addEventListener('click', () => {
      navigator.clipboard?.writeText($('#kr-show-korean').textContent || '');
      playSfx('coin');
      showToast('📋 已複製韓文');
    });

    // 底部復古遊戲機手把按鈕
    const stepDay = (delta) => {
      const idx = state.days.findIndex((d) => d.id === activeDayId);
      const next = idx < 0 ? 0 : (idx + delta + state.days.length) % state.days.length;
      activeDayId = state.days[next].id;
      focusedStopId = null;
      switchTab('stage');
      renderStageTab();
    };

    const stepStop = (delta) => {
      if (activeTab !== 'stage') switchTab('stage');
      if (activeDayId === 'all') activeDayId = state.days[0].id;
      const pts = getActiveMapPoints();
      if (!pts.length) return;
      const curIdx = pts.findIndex((p) => p.stop.id === focusedStopId);
      const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + pts.length) % pts.length;
      focusStopOnMap(pts[nextIdx].stop.id);
    };

    $('#dpad-left').addEventListener('click', () => stepDay(-1));
    $('#dpad-right').addEventListener('click', () => stepDay(1));
    $('#dpad-up').addEventListener('click', () => stepStop(-1));
    $('#dpad-down').addEventListener('click', () => stepStop(1));
    $('#btn-console-select').addEventListener('click', () => $('#btn-toggle-backups-map').click());
    $('#btn-console-start').addEventListener('click', () => {
      switchTab('stage');
      renderMapAndFit(true);
    });
    $('#btn-console-a').addEventListener('click', () => {
      switchTab('stage');
      if (activeDayId === 'all') activeDayId = state.days[0].id;
      openStopModal(null, 'stops');
    });
    $('#btn-console-b').addEventListener('click', () => switchTab('guides'));

    document.addEventListener('keydown', (ev) => {
      const tag = (ev.target && ev.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepDay(-1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); stepDay(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); stepStop(-1); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); stepStop(1); }
    });
  }

  function bootstrap() {
    loadState();
    const autoSyncedFromHash = applySyncFromUrlHash();
    activeDayId = state.days[0] ? state.days[0].id : 'all';
    initMap();
    bindEvents();
    renderAll();
    setupSyncTimer();
    if (autoSyncedFromHash) {
      runFirebaseSync({ manual: true });
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
