/**
 * MODUL PRO KOMUNIKACI S GOOGLE SHEETS API A LOKÁLNÍ CACHE (IndexedDB + localStorage)
 */

let masteryFlushTimer = null;
let hasCloudDataLoaded = false;

function idbOpenAppCache() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("No IDB"));
    const req = indexedDB.open("vyuka_cache_db", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveAppDataToCache(dataObj) {
  try { localStorage.removeItem("app_data"); } catch (e) {}
  try {
    const db = await idbOpenAppCache();
    await new Promise((res, rej) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(dataObj, "app_data");
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) {
    try { localStorage.setItem("app_data", JSON.stringify(dataObj)); } catch (e2) {}
  }
}

async function loadAppDataFromCache() {
  try {
    const db = await idbOpenAppCache();
    const fromIdb = await new Promise((res, rej) => {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").get("app_data");
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => rej(req.error);
    });
    if (fromIdb) return fromIdb;
  } catch (e) {}
  try {
    const ls = localStorage.getItem("app_data");
    return ls ? JSON.parse(ls) : null;
  } catch (e) { return null; }
}

function getPendingMasteryMap(uKey) {
  try {
    return JSON.parse(localStorage.getItem(`pending_mastery_${uKey}`) || '{}') || {};
  } catch (e) { return {}; }
}

function savePendingMasteryMap(uKey, map) {
  try {
    localStorage.setItem(`pending_mastery_${uKey}`, JSON.stringify(map || {}));
  } catch (e) {}
}

function applyPendingMasteryToAppData(userName) {
  if (!userName || !appData) return;
  const uKey = userName.toLowerCase().trim();
  const pending = getPendingMasteryMap(uKey);
  const keys = Object.keys(pending);
  if (keys.length === 0) return;

  if (!appData.progress) appData.progress = {};
  if (!appData.progress[uKey]) appData.progress[uKey] = {};
  keys.forEach(k => {
    appData.progress[uKey][k] = pending[k];
  });
}

function flushPendingMasteryToGoogle() {
  if (masteryFlushTimer) { clearTimeout(masteryFlushTimer); masteryFlushTimer = null; }
  if (!currentUser || typeof API_URL === 'undefined') return;
  const uKey = currentUser.name.toLowerCase().trim();
  const pending = getPendingMasteryMap(uKey);
  const keys = Object.keys(pending);
  if (keys.length === 0) return;

  const entries = [];
  const sentSnapshot = {};
  keys.forEach(compKey => {
    const parts = compKey.split(':::');
    if (parts.length >= 3) {
      const subj = parts[0];
      const dir = parts[parts.length - 1];
      const itemQ = parts.slice(1, parts.length - 1).join(':::');
      const level = Number(pending[compKey]);
      entries.push({ subject: subj, foreign: itemQ, mastery: level, direction: dir });
      sentSnapshot[compKey] = level;
    }
  });
  if (entries.length === 0) return;

  try {
    const fd = new URLSearchParams();
    fd.append("action", "batch_mastery");
    fd.append("user", currentUser.name);
    fd.append("entries", JSON.stringify(entries));
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true })
      .then(() => {
        const curPending = getPendingMasteryMap(uKey);
        Object.keys(sentSnapshot).forEach(k => {
          if (curPending[k] === sentSnapshot[k]) delete curPending[k];
        });
        savePendingMasteryMap(uKey, curPending);
      })
      .catch(() => {});
  } catch (e) {}
}

function syncAllUsersCoinsFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    const coinsWriteTs = Number(localStorage.getItem(`coins_write_ts_${uKey}`) || 0);
    const pendingC = Number(localStorage.getItem(`pending_coins_${uKey}`) || 0) || 0;
    const localCoinsSaved = localStorage.getItem(`coins_${uKey}`);
    if ((Date.now() - coinsWriteTs < 30000 || pendingC !== 0) && localCoinsSaved !== null) {
      u.coins = Math.max(0, Number(localCoinsSaved) || 0);
    } else {
      u.coins = Math.max(0, Number(u.coins || 0));
      localStorage.setItem(`coins_${uKey}`, String(u.coins));
    }
  });
}

function syncAllUsersTimeFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (u && u.name && u.todayMinutes !== undefined) {
      const cloudSec = Math.round(Number(u.todayMinutes) * 60);
      const localSec = loadUserStudyTime(u.name);
      if (cloudSec > localSec) {
        localStorage.setItem(getStudyTimeKey(u.name), String(cloudSec));
      }
    }
  });
  if (currentUser) {
    todaySecondsStudied = loadUserStudyTime(currentUser.name);
    lastCloudSyncSec = todaySecondsStudied;
    if (typeof updateStudyTimerUI === "function") updateStudyTimerUI();
  }
}

function syncAllUsersStreakFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    if (u.pin !== undefined) localStorage.setItem(`user_pin_${uKey}`, String(u.pin || ''));
    const cloudLast = typeof parseDateOnlyStr === "function" ? parseDateOnlyStr(u.streakLastDate) : String(u.streakLastDate || '').slice(0, 10);
    const localLast = typeof parseDateOnlyStr === "function" ? parseDateOnlyStr(localStorage.getItem(`streak_last_date_${uKey}`) || "") : "";

    if (cloudLast && (!localLast || cloudLast >= localLast)) {
      localStorage.setItem(`streak_${uKey}`, String(Number(u.streak || 0)));
      localStorage.setItem(`streak_last_date_${uKey}`, cloudLast);
      const cloudFreeze = (u.inventory && u.inventory["Zmrazeni"] !== undefined)
        ? u.inventory["Zmrazeni"]
        : (u.inventory && u.inventory["zmrazeni"] !== undefined ? u.inventory["zmrazeni"] : undefined);
      if (cloudFreeze !== undefined) {
        localStorage.setItem(`item_Zmrazeni_${uKey}`, String(Number(cloudFreeze)));
      }
      if (Array.isArray(u.streakFreezeDates)) {
        localStorage.setItem(`freeze_dates_${uKey}`, JSON.stringify(u.streakFreezeDates));
      }
    } else if (localLast > cloudLast) {
      u.streak = Number(localStorage.getItem(`streak_${uKey}`) || u.streak || 0);
      u.streakLastDate = localLast;
      const localFreeze = localStorage.getItem(`item_Zmrazeni_${uKey}`);
      if (localFreeze !== null && u.inventory) {
        u.inventory["Zmrazeni"] = Number(localFreeze);
        u.inventory["zmrazeni"] = Number(localFreeze);
      }
    }
  });
}

function syncAllUsersChallengeFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    const writeTs = Number(localStorage.getItem(`chal_write_ts_${uKey}`) || 0);
    const cloudRaw = String(u.challengeLastDate || '').trim();
    const localRaw = String(localStorage.getItem(`chal_last_${uKey}`) || '').trim();
    const cloudIsReset = cloudRaw.indexOf('RESET:') === 0;
    const localIsReset = localRaw.indexOf('RESET:') === 0;

    const cloudLast = cloudIsReset ? '' : (typeof parseDateOnlyStr === "function" ? parseDateOnlyStr(cloudRaw) : cloudRaw.slice(0, 10));
    const localLast = localIsReset ? '' : (typeof parseDateOnlyStr === "function" ? parseDateOnlyStr(localRaw) : localRaw.slice(0, 10));

    if (Date.now() - writeTs < 15000 && (localIsReset || localLast >= cloudLast)) {
      u.challengeStreak = localIsReset ? 0 : Number(localStorage.getItem(`chal_streak_${uKey}`) || 0);
      u.challengeLastDate = localRaw;
      try { u.challengeClaimed = JSON.parse(localStorage.getItem(`chal_claimed_${uKey}`) || '[]'); } catch (e) {}
      u.challengeBest = Math.max(Number(u.challengeBest || 0), Number(localStorage.getItem(`chal_best_${uKey}`) || 0));
      u.challengeWins = Math.max(Number(u.challengeWins || 0), Number(localStorage.getItem(`chal_wins_${uKey}`) || 0));
    } else if (cloudIsReset) {
      const resetDate = cloudRaw.slice(6, 16);
      if (!localLast || resetDate >= localLast) {
        localStorage.setItem(`chal_streak_${uKey}`, "0");
        localStorage.setItem(`chal_last_${uKey}`, cloudRaw);
        localStorage.setItem(`chal_claimed_${uKey}`, "[]");
        u.challengeStreak = 0;
        u.challengeClaimed = [];
      }
      const bestC = Math.max(Number(u.challengeBest || 0), Number(localStorage.getItem(`chal_best_${uKey}`) || 0));
      const winsC = Math.max(Number(u.challengeWins || 0), Number(localStorage.getItem(`chal_wins_${uKey}`) || 0));
      localStorage.setItem(`chal_best_${uKey}`, String(bestC));
      localStorage.setItem(`chal_wins_${uKey}`, String(winsC));
      u.challengeBest = bestC;
      u.challengeWins = winsC;
    } else if (cloudLast && (!localLast || cloudLast >= localLast)) {
      localStorage.setItem(`chal_streak_${uKey}`, String(Number(u.challengeStreak || 0)));
      localStorage.setItem(`chal_last_${uKey}`, cloudLast);
      localStorage.setItem(`chal_claimed_${uKey}`, JSON.stringify(Array.isArray(u.challengeClaimed) ? u.challengeClaimed : []));
      const bestC = Math.max(Number(u.challengeBest || 0), Number(localStorage.getItem(`chal_best_${uKey}`) || 0));
      const winsC = Math.max(Number(u.challengeWins || 0), Number(localStorage.getItem(`chal_wins_${uKey}`) || 0));
      localStorage.setItem(`chal_best_${uKey}`, String(bestC));
      localStorage.setItem(`chal_wins_${uKey}`, String(winsC));
      u.challengeBest = bestC;
      u.challengeWins = winsC;
    } else {
      const bestC = Math.max(Number(u.challengeBest || 0), Number(localStorage.getItem(`chal_best_${uKey}`) || 0));
      const winsC = Math.max(Number(u.challengeWins || 0), Number(localStorage.getItem(`chal_wins_${uKey}`) || 0));
      localStorage.setItem(`chal_best_${uKey}`, String(bestC));
      localStorage.setItem(`chal_wins_${uKey}`, String(winsC));
    }
  });
}

function pushLocalXpToCloud(userName, totalXp, weeklyXp, mondayStr) {
  if (!userName || totalXp <= 0) return;
  try {
    const fd = new URLSearchParams();
    fd.append("action", "sync_xp");
    fd.append("user", userName);
    fd.append("totalXp", String(totalXp));
    fd.append("weeklyXp", String(weeklyXp));
    fd.append("weeklyStart", mondayStr || "");
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}
}

function syncAllUsersXpFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  const monStr = typeof getMondayDateStrClient === "function" ? getMondayDateStrClient() : "";
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();

    const cloudXp = Number(u.xp || 0);
    const localXp = Number(localStorage.getItem(`xp_${uKey}`) || 0);
    const bestXp = Math.max(cloudXp, localXp);
    localStorage.setItem(`xp_${uKey}`, String(bestXp));
    u.xp = bestXp;

    const cloudW = Number(u.weeklyXp || 0);
    const localStart = localStorage.getItem(`weekly_xp_start_${uKey}`) || "";
    const localW = (localStart === monStr) ? Number(localStorage.getItem(`weekly_xp_${uKey}`) || 0) : 0;
    const bestW = Math.max(cloudW, localW);
    localStorage.setItem(`weekly_xp_${uKey}`, String(bestW));
    if (monStr) localStorage.setItem(`weekly_xp_start_${uKey}`, monStr);
    u.weeklyXp = bestW;

    if (localXp > cloudXp || (localStart === monStr && localW > cloudW)) {
      pushLocalXpToCloud(u.name, bestXp, bestW, monStr);
    }
  });
}

function syncAllUsersAvatarFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    if (Array.isArray(u.avatarItems)) {
      let local = [];
      try { local = JSON.parse(localStorage.getItem(`av_items_${uKey}`) || '[]'); } catch(e) {}
      const merged = [...new Set([...u.avatarItems, ...local])];
      localStorage.setItem(`av_items_${uKey}`, JSON.stringify(merged));
      u.avatarItems = merged;
    }
    const lastLocalTs = Number(localStorage.getItem(`av_ts_${uKey}`) || 0);
    if (u.avatarEquipStr && (Date.now() - lastLocalTs > 30000)) {
      localStorage.setItem(`av_equip_${uKey}`, u.avatarEquipStr);
    }
  });
}

function syncAllUsersAdventFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  const curYear = new Date().getFullYear();
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    const writeTs = Number(localStorage.getItem(`advent_write_ts_${uKey}`) || 0);
    const preferLocal = (Date.now() - writeTs < 25000);

    let localObj = { year: curYear, days: [] };
    try {
      const raw = JSON.parse(localStorage.getItem(`advent_days_${uKey}`) || 'null');
      if (raw && raw.year === curYear && Array.isArray(raw.days)) localObj = raw;
    } catch (e) {}

    const cloudDays = (u.adventYear === curYear && Array.isArray(u.adventDays)) ? u.adventDays : [];
    const mergedDays = [...new Set([...localObj.days, ...cloudDays])].map(Number).filter(n => n >= 1 && n <= 24).sort((a, b) => a - b);
    localStorage.setItem(`advent_days_${uKey}`, JSON.stringify({ year: curYear, days: mergedDays }));
    u.adventYear = curYear;
    u.adventDays = mergedDays;

    const localLast = localStorage.getItem(`advent_last_${uKey}`) || "";
    const cloudLast = String(u.adventLastDate || '').slice(0, 10);
    const bestLast = (cloudLast >= localLast) ? cloudLast : localLast;
    if (bestLast) {
      localStorage.setItem(`advent_last_${uKey}`, bestLast);
      u.adventLastDate = bestLast;
    }

    let localEarned = { year: curYear, count: 0 };
    try {
      const rawE = JSON.parse(localStorage.getItem(`advent_earned_${uKey}`) || 'null');
      if (rawE && rawE.year === curYear) localEarned = rawE;
    } catch (e) {}
    const cloudEarned = (u.adventYear === curYear && u.adventEarned !== undefined) ? Number(u.adventEarned) || 0 : 0;
    const bestEarned = preferLocal
      ? Math.min(24, Math.max(localEarned.count || 0, mergedDays.length))
      : Math.min(24, Math.max(localEarned.count || 0, cloudEarned, mergedDays.length));
    localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: curYear, count: bestEarned }));
    u.adventEarned = bestEarned;

    if (preferLocal) {
      const lBank = localStorage.getItem(`advent_bank_${uKey}`);
      if (lBank !== null) u.adventBankStr = lBank;
    } else if (u.adventBankStr !== undefined) {
      localStorage.setItem(`advent_bank_${uKey}`, String(u.adventBankStr || ''));
    }
  });
}

function syncAllUsersChestFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    const lastWrite = Number(localStorage.getItem(`chest_write_ts_${uKey}`) || 0);
let hasPendingChest = false;
try { hasPendingChest = (JSON.parse(localStorage.getItem(`pending_chest_${uKey}`) || '[]')).length > 0; } catch(e) {}
if (hasPendingChest || Date.now() - lastWrite < 30000) {
      const lInv = localStorage.getItem(`chest_inv_${uKey}`);
      const lSav = localStorage.getItem(`chest_sav_${uKey}`);
      const lTs = localStorage.getItem(`chest_last_ts_${uKey}`);
      const lBoosts = localStorage.getItem(`chest_boosts_${uKey}`);
      if (lInv !== null) u.chestStr = lInv;
      if (lSav !== null) u.chestSavings = Number(lSav) || 0;
      if (lTs !== null) u.chestLastTs = Number(lTs) || 0;
      if (lBoosts !== null) u.chestBoostsStr = lBoosts;
    } else {
      if (u.chestStr !== undefined) localStorage.setItem(`chest_inv_${uKey}`, String(u.chestStr || ''));
      if (u.chestSavings !== undefined) localStorage.setItem(`chest_sav_${uKey}`, String(Number(u.chestSavings) || 0));
      if (u.chestLastTs !== undefined) localStorage.setItem(`chest_last_ts_${uKey}`, String(Number(u.chestLastTs) || 0));
      if (u.chestBoostsStr !== undefined) localStorage.setItem(`chest_boosts_${uKey}`, String(u.chestBoostsStr || ''));
    }
  });
}

function syncAllUsersPetsFromCloud(usersArr) {
  if (!Array.isArray(usersArr)) return;
  usersArr.forEach(u => {
    if (!u || !u.name) return;
    const uKey = u.name.toLowerCase().trim();
    const writeTs = Number(localStorage.getItem(`pets_write_ts_${uKey}`) || 0);
    if (Date.now() - writeTs < 15000) {
      const lPets = localStorage.getItem(`pets_str_${uKey}`);
      const lFood = localStorage.getItem(`item_Krmivo_${uKey}`);
      if (lPets !== null) u.petsStr = lPets;
      if (lFood !== null && u.inventory) {
        u.inventory["Krmivo"] = Number(lFood);
        u.inventory["krmivo"] = Number(lFood);
      }
    } else {
      if (u.petsStr !== undefined) localStorage.setItem(`pets_str_${uKey}`, String(u.petsStr || ''));
      if (u.petFreeFoodDate) localStorage.setItem(`pet_free_food_${uKey}`, String(u.petFreeFoodDate).slice(0, 10));
      const cloudFood = (u.inventory && u.inventory["Krmivo"] !== undefined)
        ? u.inventory["Krmivo"]
        : (u.inventory && u.inventory["krmivo"] !== undefined ? u.inventory["krmivo"] : undefined);
      if (cloudFood !== undefined) {
        localStorage.setItem(`item_Krmivo_${uKey}`, String(Number(cloudFood)));
      }
    }
  });
}

async function loadData() {
  checkDateRollover();
  if (currentUser) {
    todaySecondsStudied = loadUserStudyTime(currentUser.name);
    lastCloudSyncSec = todaySecondsStudied;
  }

  syncDataQuietly();

  const cached = await loadAppDataFromCache();
  if (!hasCloudDataLoaded && cached) {
    appData = cached;
    if (!appData.items) appData.items = [];
    if (currentUser) applyPendingMasteryToAppData(currentUser.name);
    if (typeof renderScreen === "function") renderScreen();
  } else if (!hasCloudDataLoaded) {
    if (typeof renderScreen === "function") renderScreen();
  }
}

async function syncDataQuietly() {
  try {
    if (typeof checkDateRollover === "function") checkDateRollover();
    if (currentUser) {
      if (typeof flushPendingCoins === "function") flushPendingCoins(currentUser.name);
      if (typeof flushPendingChestActions === "function") flushPendingChestActions(currentUser.name);
      if (typeof flushPendingRequests === "function") flushPendingRequests();
      if (typeof flushPendingAvatarActions === "function") flushPendingAvatarActions(currentUser.name);
    }

    const res = await fetch(API_URL + '?t=' + Date.now() + '&clientDate=' + getTodayDateStr());
    const json = await res.json();

    if (json && json.status !== "error" && Array.isArray(json.items)) {
      hasCloudDataLoaded = true;
      json.syncDate = getTodayDateStr();
      appData = json;

      if (currentUser) {
        applyPendingMasteryToAppData(currentUser.name);
        flushPendingMasteryToGoogle();
      }

      saveAppDataToCache(appData);

      syncAllUsersTimeFromCloud(appData.users);
      syncAllUsersStreakFromCloud(appData.users);
      syncAllUsersChallengeFromCloud(appData.users);
      syncAllUsersXpFromCloud(appData.users);
      syncAllUsersAvatarFromCloud(appData.users);
      syncAllUsersAdventFromCloud(appData.users);
      syncAllUsersChestFromCloud(appData.users);
      syncAllUsersCoinsFromCloud(appData.users);
      syncAllUsersPetsFromCloud(appData.users);


      if (currentUser && appData.users) {
        const foundU = appData.users.find(u => u.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim());
        if (foundU) {
          currentUser.targetMinutes = foundU.targetMinutes || 15;
          currentUser.grade = parseInt(foundU.grade) || 2;
          currentUser.coins = Number(foundU.coins || 0);
          currentUser.inventory = foundU.inventory || {};
          currentUser.xp = Number(foundU.xp || 0);
          currentUser.weeklyXp = Number(foundU.weeklyXp || 0);
          let cloudThemes = Array.isArray(foundU.unlockedThemes) ? foundU.unlockedThemes : (typeof foundU.unlockedThemes === 'string' ? foundU.unlockedThemes.split(',').map(s => s.trim().toLowerCase()) : []);
          let mergedThemes = [...new Set(['default', ...cloudThemes, ...getUserUnlockedThemes(currentUser.name)])];
          saveUserUnlockedThemes(currentUser.name, mergedThemes);
          currentUser.unlockedThemes = mergedThemes;
          currentUser.activeTheme = getUserActiveTheme(currentUser.name);
          currentUser.startLevels = foundU.startLevels || {};
          localStorage.setItem("cur_user", JSON.stringify(currentUser));
        }
      }
      if (typeof renderScreen === "function") renderScreen();
    } else { if (typeof renderScreen === "function") renderScreen(); }
  } catch(e) { console.warn("Offline mód aktivní:", e); if (typeof renderScreen === "function") renderScreen(); }
}

async function syncData() {
  if (typeof checkDateRollover === "function") checkDateRollover();
  if (currentUser) {
    if (typeof flushPendingCoins === "function") flushPendingCoins(currentUser.name);
    if (typeof flushPendingChestActions === "function") flushPendingChestActions(currentUser.name);
    if (typeof flushPendingRequests === "function") flushPendingRequests();
    if (typeof flushPendingAvatarActions === "function") flushPendingAvatarActions(currentUser.name);
  }

  const statusEl = document.getElementById("footer-status");
  if (statusEl) statusEl.innerText = "Stahuji...";
  try {
    const fetchUrl = API_URL + '?t=' + Date.now() + '&clientDate=' + getTodayDateStr();
    const res = await fetch(fetchUrl);
    const json = await res.json();

    if (json && json.status !== "error" && Array.isArray(json.items)) {
      hasCloudDataLoaded = true;
      json.syncDate = getTodayDateStr();
      appData = json;

      if (currentUser) {
        applyPendingMasteryToAppData(currentUser.name);
        flushPendingMasteryToGoogle();
      }
      saveAppDataToCache(appData);
      if (statusEl) statusEl.innerText = `OK: ${appData.items.length} úloh`;

      syncAllUsersTimeFromCloud(appData.users);
      syncAllUsersStreakFromCloud(appData.users);
      syncAllUsersChallengeFromCloud(appData.users);
      syncAllUsersXpFromCloud(appData.users);
      syncAllUsersAvatarFromCloud(appData.users);
      syncAllUsersAdventFromCloud(appData.users);
      syncAllUsersChestFromCloud(appData.users);
      syncAllUsersCoinsFromCloud(appData.users);
      syncAllUsersPetsFromCloud(appData.users);
      

      if (currentUser && appData.users) {
        const foundU = appData.users.find(u => u.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim());
        if (foundU) {
          currentUser.coins = Number(foundU.coins || 0);
          currentUser.inventory = foundU.inventory || {};
          currentUser.xp = Number(foundU.xp || 0);
          currentUser.weeklyXp = Number(foundU.weeklyXp || 0);
          let mergedThemes = getUserUnlockedThemes(currentUser.name);
          saveUserUnlockedThemes(currentUser.name, mergedThemes);
          currentUser.unlockedThemes = mergedThemes;
          currentUser.activeTheme = getUserActiveTheme(currentUser.name);
          localStorage.setItem("cur_user", JSON.stringify(currentUser));
          if (typeof applyAppSkin === 'function') applyAppSkin(currentUser.activeTheme);
        }
      }
    }
  } catch(e) { if (statusEl) statusEl.innerText = (appData && appData.items && appData.items.length > 0) ? `OK: ${appData.items.length} úloh` : "Offline"; }
  if (typeof renderScreen === "function") renderScreen();
}

function sendTimeHeartbeatToGoogle() {
  if (typeof checkDateRollover === "function") checkDateRollover();
  if (!currentUser || todaySecondsStudied <= 0) return;
  try {
    const fd = new URLSearchParams();
    fd.append("action", "log_activity");
    fd.append("user", currentUser.name);
    fd.append("subject", typeof selectedSubject !== 'undefined' && selectedSubject ? selectedSubject : "Výuka");
    fd.append("section", "Časomíra");
    fd.append("stars", 0);
    if (typeof getUserXp === "function") fd.append("totalXp", getUserXp(currentUser.name));
    if (typeof getUserWeeklyXp === "function") fd.append("weeklyXp", getUserWeeklyXp(currentUser.name));
    if (typeof getMondayDateStrClient === "function") fd.append("weeklyStart", getMondayDateStrClient());
    fd.append("minutes", (todaySecondsStudied / 60).toFixed(2));
    fd.append("clientDate", getTodayDateStr());
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch(e) {}
}

function saveWordMasteryToGoogle(itemQuestion, masteryLevel, direction) {
  if (!currentUser) return;
  try {
    const uKey = currentUser.name.toLowerCase().trim();
    const subj = typeof selectedSubject !== 'undefined' ? selectedSubject : '';
    const compKey = `${subj}:::${itemQuestion}:::${direction}`;
    if (!appData.progress) appData.progress = {};
    if (!appData.progress[uKey]) appData.progress[uKey] = {};
    appData.progress[uKey][compKey] = masteryLevel;

    const pending = getPendingMasteryMap(uKey);
    pending[compKey] = masteryLevel;
    savePendingMasteryMap(uKey, pending);

    if (masteryFlushTimer) clearTimeout(masteryFlushTimer);
    masteryFlushTimer = setTimeout(flushPendingMasteryToGoogle, 1200);

    saveAppDataToCache(appData);
  } catch(e) {}
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    flushPendingMasteryToGoogle();
    sendTimeHeartbeatToGoogle();
  } else if (document.visibilityState === "visible") {
  checkDateRollover();
  if (currentUser) {
    if (typeof flushPendingCoins === "function") flushPendingCoins(currentUser.name);
    if (typeof flushPendingChestActions === "function") flushPendingChestActions(currentUser.name);
  }
  syncDataQuietly();
}
});
