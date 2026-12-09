/**
 * MODUL PRO ADVENTNÍ KALENDÁŘ (1.–24. prosince)
 * Pravidlo: 1 splněný prosincový denní limit = +1 okénko k otevření (platí i zpětně za nesplněné dny).
 * Vizuálně jsou označená POUZE již otevřená okénka, aby dítě hledalo dnešní den samo.
 */

const ADVENT_ORDER = [
  14, 3, 21, 8, 1, 19,
  11, 24, 6, 16, 2, 12,
  22, 9, 4, 17, 7, 20,
  13, 5, 23, 10, 15, 18
];

const ADVENT_REWARDS = {
  1:  { coins: 5,  label: "5 zlaťáků", icon: "🪙" },
  2:  { coins: 8,  label: "8 zlaťáků", icon: "🪙" },
  3:  { xp: 50,    label: "50 XP", icon: "⚡" },
  4:  { coins: 10, label: "10 zlaťáků", icon: "🪙" },
  5:  { coins: 15, xp: 50, label: "Mikuláš: 15 zlaťáků + 50 XP", icon: "🎅" },
  6:  { freeze: 1, label: "1× Zmrazení série", icon: "🧊" },
  7:  { coins: 8,  label: "8 zlaťáků", icon: "🪙" },
  8:  { xp: 75,    label: "75 XP", icon: "⚡" },
  9:  { coins: 10, label: "10 zlaťáků", icon: "🪙" },
  10: { coins: 12, label: "12 zlaťáků", icon: "🪙" },
  11: { xp: 100,   label: "100 XP", icon: "⚡" },
  12: { freeze: 1, coins: 5, label: "1× Zmrazení + 5 zlaťáků", icon: "🧊" },
  13: { coins: 12, label: "12 zlaťáků", icon: "🪙" },
  14: { xp: 100,   label: "100 XP", icon: "⚡" },
  15: { coins: 15, label: "15 zlaťáků", icon: "🪙" },
  16: { coins: 12, label: "12 zlaťáků", icon: "🪙" },
  17: { xp: 120,   label: "120 XP", icon: "⚡" },
  18: { freeze: 1, coins: 10, label: "1× Zmrazení + 10 zlaťáků", icon: "🧊" },
  19: { coins: 15, label: "15 zlaťáků", icon: "🪙" },
  20: { xp: 150,   label: "150 XP", icon: "⚡" },
  21: { coins: 18, label: "18 zlaťáků", icon: "🪙" },
  22: { coins: 20, label: "20 zlaťáků", icon: "🪙" },
  23: { xp: 200, coins: 10, label: "200 XP + 10 zlaťáků", icon: "🌟" },
  24: { coins: 35, freeze: 1, xp: 250, label: "Štědrý den: 35 zlaťáků + 1× Zmrazení + 250 XP!", icon: "🎄" }
};

function getAdventContext() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const todayStr = getTodayDateStr();
  const isDecember = (month === 12);
  const isCountdown = (month === 11 && day >= 24);
  const maxDayAllowed = isDecember ? Math.min(24, day) : 0;
  return { year, month, day, todayStr, isDecember, isCountdown, maxDayAllowed };
}

function getUserAdventState(userName) {
  const ctx = getAdventContext();
  if (!userName) return { year: ctx.year, days: [], lastDate: "", earned: 0 };
  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  let localObj = { year: ctx.year, days: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(`advent_days_${uKey}`) || 'null');
    if (raw && raw.year === ctx.year && Array.isArray(raw.days)) localObj = raw;
  } catch (e) {}

  const cloudDays = (u && u.adventYear === ctx.year && Array.isArray(u.adventDays)) ? u.adventDays : [];
  const mergedDays = [...new Set([...localObj.days, ...cloudDays])].map(Number).filter(n => n >= 1 && n <= 24).sort((a, b) => a - b);

  const localLast = localStorage.getItem(`advent_last_${uKey}`) || "";
  const cloudLast = (u && u.adventLastDate) ? String(u.adventLastDate).slice(0, 10) : "";
  const lastDate = (localLast > cloudLast) ? localLast : cloudLast;

  let localEarnedObj = { year: ctx.year, count: 0 };
  try {
    const rawE = JSON.parse(localStorage.getItem(`advent_earned_${uKey}`) || 'null');
    if (rawE && rawE.year === ctx.year) localEarnedObj = rawE;
  } catch (e) {}

  const targetMin = (u && u.targetMinutes) ? Number(u.targetMinutes) : ((currentUser && currentUser.targetMinutes) ? Number(currentUser.targetMinutes) : 15);
  const localTodayMin = (typeof loadUserStudyTime === "function" ? loadUserStudyTime(userName) : 0) / 60;
  let histEarned = 0;

  if (ctx.isDecember && u && u.dailyHistory) {
    const prefix = `${ctx.year}-12-`;
    const seenDates = new Set();
    Object.keys(u.dailyHistory).forEach(dStr => {
      if (dStr.startsWith(prefix)) {
        seenDates.add(dStr);
        const mins = (dStr === ctx.todayStr) ? Math.max(Number(u.dailyHistory[dStr] || 0), localTodayMin) : Number(u.dailyHistory[dStr] || 0);
        histEarned += Math.floor(mins / targetMin);
      }
    });
    if (!seenDates.has(ctx.todayStr)) {
      histEarned += Math.floor(localTodayMin / targetMin);
    }
  } else if (ctx.isDecember) {
    histEarned = Math.floor(localTodayMin / targetMin);
  }

  const cloudEarned = (u && u.adventYear === ctx.year && u.adventEarned !== undefined) ? Number(u.adventEarned) || 0 : 0;
  const earned = Math.min(24, Math.max(localEarnedObj.count || 0, cloudEarned, histEarned, mergedDays.length));

  return { year: ctx.year, days: mergedDays, lastDate, earned };
}

function grantDailyAdventCredit(userName) {
  const ctx = getAdventContext();
  if (!ctx.isDecember || !userName) return;
  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const targetMin = (u && u.targetMinutes) ? Number(u.targetMinutes) : ((currentUser && currentUser.targetMinutes) ? Number(currentUser.targetMinutes) : 15);
  const localTodayMin = (typeof loadUserStudyTime === "function" ? loadUserStudyTime(userName) : 0) / 60;
  const todayCredits = Math.floor(localTodayMin / targetMin);
  if (todayCredits <= 0) return;

  const localMarker = localStorage.getItem(`advent_credit_date_${uKey}`) || "";
  const prevLocalCredits = localMarker.startsWith(ctx.todayStr) ? (Number(localMarker.split(':')[1]) || 1) : 0;

  const cloudMarker = (u && u.adventLastEarnedDate) ? String(u.adventLastEarnedDate).trim() : "";
  const prevCloudCredits = cloudMarker.startsWith(ctx.todayStr) ? (Number(cloudMarker.split(':')[1]) || 1) : 0;

  const prevTodayCredits = Math.max(prevLocalCredits, prevCloudCredits);
  if (todayCredits <= prevTodayCredits) return;

  const st = getUserAdventState(userName);
  const baseEarned = Math.max(st.earned, (u && u.adventEarned ? Number(u.adventEarned) : 0) + (todayCredits - prevTodayCredits));
  const newEarned = Math.min(24, baseEarned);
  localStorage.setItem(`advent_credit_date_${uKey}`, `${ctx.todayStr}:${todayCredits}`);
  localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: ctx.year, count: newEarned }));
  if (u) {
    u.adventEarned = newEarned;
    u.adventLastEarnedDate = `${ctx.todayStr}:${todayCredits}`;
  }
}

function isUserTodayLimitDone(userName) {
  if (!userName) return false;
  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const targetMin = (u && u.targetMinutes) ? Number(u.targetMinutes) : ((currentUser && currentUser.targetMinutes) ? Number(currentUser.targetMinutes) : 15);
  const localMin = (typeof loadUserStudyTime === "function" ? loadUserStudyTime(userName) : 0) / 60;
  const cloudMin = (u && appData.syncDate === getTodayDateStr()) ? Number(u.todayMinutes || 0) : 0;
  return Math.max(localMin, cloudMin) >= targetMin;
}

function getAdventAvailableCount(userName) {
  const ctx = getAdventContext();
  if (!ctx.isDecember || !userName) return 0;
  const st = getUserAdventState(userName);
  if (st.days.length >= ctx.maxDayAllowed) return 0;
  return Math.max(0, Math.min(ctx.maxDayAllowed, st.earned) - st.days.length);
}

function canClaimAdventWindow(userName) {
  return getAdventAvailableCount(userName) > 0;
}

function claimAdventDay(dayNum) {
  if (!currentUser) return;
  const ctx = getAdventContext();
  if (!ctx.isDecember) { alert("Adventní kalendář se otevírá od 1. prosince!"); return; }
  if (dayNum < 1 || dayNum > ctx.maxDayAllowed) { alert(`Okénko ${dayNum}. 12. se odemkne až ${dayNum}. prosince!`); return; }

  const st = getUserAdventState(currentUser.name);
  if (st.days.includes(dayNum)) return;

  const available = getAdventAvailableCount(currentUser.name);
  if (available <= 0) {
    alert(`Nemáš žádné neotevřené okénko k vybrání!\nSplň dnešní denní limit (${currentUser.targetMinutes || 15} min studia) a odemkne se ti další okénko.`);
    return;
  }

  const reward = ADVENT_REWARDS[dayNum] || { coins: 5, label: "5 zlaťáků" };
  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newDays = [...st.days, dayNum].sort((a, b) => a - b);
  localStorage.setItem(`advent_days_${uKey}`, JSON.stringify({ year: ctx.year, days: newDays }));
  localStorage.setItem(`advent_last_${uKey}`, ctx.todayStr);
  localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: ctx.year, count: st.earned }));
  if (u) {
    u.adventYear = ctx.year;
    u.adventDays = newDays;
    u.adventLastDate = ctx.todayStr;
    u.adventEarned = st.earned;
  }

  if (reward.coins) {
    const newCoins = (typeof getUserCoins === "function" ? getUserCoins(currentUser.name) : 0) + reward.coins;
    if (u) u.coins = newCoins;
    currentUser.coins = newCoins;
    localStorage.setItem(`coins_${uKey}`, String(newCoins));
  }
  if (reward.freeze) {
    const curF = typeof getUserItemCount === "function" ? getUserItemCount(currentUser.name, "Zmrazeni") : 0;
    const newF = curF + reward.freeze;
    localStorage.setItem(`item_Zmrazeni_${uKey}`, String(newF));
    if (u && u.inventory) {
      u.inventory["Zmrazeni"] = newF;
      u.inventory["zmrazeni"] = newF;
    }
  }
  if (reward.xp && typeof addLocalXp === "function") {
    addLocalXp(currentUser.name, reward.xp);
  }
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  if (typeof sndFanfare === "function") sndFanfare();

  try {
    const fd = new URLSearchParams();
    fd.append("action", "claim_advent");
    fd.append("user", currentUser.name);
    fd.append("day", String(dayNum));
    fd.append("minutes", (todaySecondsStudied / 60).toFixed(2));
    fd.append("clientDate", ctx.todayStr);
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}

  alert(`🎁 Okénko ${dayNum}. 12. otevřeno!\nZískal(a) jsi: ${reward.label}`);
  if (typeof renderScreen === "function") renderScreen();
}

function renderAdventScreen(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "🎄 Advent"; }
  if (bGroup) bGroup.style.display = "none";

  const ctx = getAdventContext();
  const st = getUserAdventState(currentUser.name);
  const available = getAdventAvailableCount(currentUser.name);
  const targetMin = currentUser.targetMinutes || 15;
  const spentMin = Math.floor((typeof todaySecondsStudied !== "undefined" ? todaySecondsStudied : 0) / 60);

  let statusBanner = "";
  if (!ctx.isDecember) {
    const daysLeft = Math.max(1, 31 - ctx.day);
    statusBanner = `🎄 Adventní kalendář se odemkne <b>1. prosince</b> (zbývá ${daysLeft} ${daysLeft === 1 ? 'den' : (daysLeft < 5 ? 'dny' : 'dní')}).`;
  } else if (st.days.length >= 24) {
    statusBanner = `🎉 <b>Máš otevřený celý Adventní kalendář (24 / 24)!</b> Veselé Vánoce! 🎄`;
  } else if (available > 0) {
    const word = available === 1 ? '1 okénko' : (available < 5 ? `${available} okénka` : `${available} okének`);
    statusBanner = `🎁 <b>Máš k otevření ${word}!</b> Najdi dnešní (nebo zameškané) číslo a klikni na něj.`;
  } else if (st.days.length < ctx.maxDayAllowed) {
    const remMin = targetMin - (spentMin % targetMin);
    const missing = ctx.maxDayAllowed - st.days.length;
    statusBanner = `⏳ Dnešní okénko máš vybrané (${st.days.length}/${ctx.maxDayAllowed}). Chybí ti ještě <b>${missing}</b> zpětně – studuj ještě <b>${remMin} min</b> navíc a odemkne se další!`;
  } else {
    statusBanner = `✅ Všechna dosavadní okénka až do dneška máš otevřená (${st.days.length}/24)! Další se odemkne zítra.`;
  }

  // Neotevřená okénka vypadají všechna stejně (bez nápovědy, které číslo je dnes!)
  const doorsHtml = ADVENT_ORDER.map(dayNum => {
    const rew = ADVENT_REWARDS[dayNum] || { label: "", icon: "🎁" };
    const isOpened = st.days.includes(dayNum);

    if (isOpened) {
   const shortVal = rew.coins ? `+${rew.coins}` : (rew.freeze ? `+${rew.freeze}🧊` : `+${rew.xp}XP`);
   const iconHtml = (rew.icon === "🪙" && typeof coinIcon === "function") ? coinIcon(13) : rew.icon;
   return `
     <div class="advent-door opened" title="${rew.label}">
       <div class="advent-num">${dayNum}</div>
       <div class="advent-sub">${iconHtml} ${shortVal}</div>
     </div>
   `;
 }

    return `
      <div class="advent-door closed" onclick="claimAdventDay(${dayNum})" title="${dayNum}. prosince">
        <div class="advent-num">${dayNum}</div>
      </div>
    `;
  }).join('');

  main.innerHTML = `
    <div style="padding:4px;">
      <div style="background:linear-gradient(135deg, #14532d, #7f1d1d); border:2px solid var(--col-yellow); border-radius:12px; padding:12px; margin-bottom:12px; text-align:center;">
        <h2 style="color:var(--col-yellow); font-size:20px; margin-bottom:6px;">🎄 Adventní kalendář (${st.days.length}/24)</h2>
        <p style="font-size:13px; color:#fef9c3; line-height:1.4;">${statusBanner}</p>
      </div>

      <div class="advent-grid">
        ${doorsHtml}
      </div>

      <div class="action-btn" style="margin-top:14px;" onclick="setScreen('SELECT_SUBJECT')">◀️ Zpět k výběru předmětů</div>
    </div>
  `;
}
