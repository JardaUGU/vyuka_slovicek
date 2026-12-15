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

function parseAdventBankStr(str, targetYear) {
  const s = String(str || '').trim();
  if (!s) return { year: targetYear, bank: 0, lastDate: "", lastDayExtra: 0, initialized: false };
  const parts = s.split(':');
  if (parts.length >= 2 && Number(parts[0]) === targetYear) {
    return {
      year: targetYear,
      bank: Math.max(0, Number(parts[1]) || 0),
      lastDate: String(parts[2] || '').trim().slice(0, 10),
      lastDayExtra: Math.max(0, Number(parts[3]) || 0),
      initialized: true
    };
  }
  return { year: targetYear, bank: 0, lastDate: "", lastDayExtra: 0, initialized: false };
}

function getUserAdventState(userName) {
  const ctx = getAdventContext();
  if (!userName) return { year: ctx.year, days: [], lastDate: "", earned: 0, bankMin: 0, targetMin: 15 };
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
  const cloudTodayMin = (u && appData.syncDate === ctx.todayStr) ? Number(u.todayMinutes || 0) : 0;
  const todayMin = Math.max(localTodayMin, cloudTodayMin);

  let histDays = 0;
  if (ctx.isDecember && u && u.dailyHistory) {
    const prefix = `${ctx.year}-12-`;
    const seenDates = new Set();
    Object.keys(u.dailyHistory).forEach(dStr => {
      if (dStr.startsWith(prefix)) {
        seenDates.add(dStr);
        const mins = (dStr === ctx.todayStr) ? Math.max(Number(u.dailyHistory[dStr] || 0), todayMin) : Number(u.dailyHistory[dStr] || 0);
        if (mins >= targetMin) histDays++;
      }
    });
    if (!seenDates.has(ctx.todayStr) && todayMin >= targetMin) histDays++;
  } else if (ctx.isDecember && todayMin >= targetMin) {
    histDays = 1;
  }

  const writeTs = Number(localStorage.getItem(`advent_write_ts_${uKey}`) || 0);
  const preferLocal = (Date.now() - writeTs < 25000);
  const cloudEarned = (u && u.adventYear === ctx.year && u.adventEarned !== undefined) ? Number(u.adventEarned) || 0 : 0;

  let earned;
  if (preferLocal && localEarnedObj.count > 0) {
    earned = Math.min(24, Math.max(localEarnedObj.count, mergedDays.length));
  } else {
    earned = Math.min(24, Math.max(localEarnedObj.count || 0, cloudEarned, histDays, mergedDays.length));
  }

  // Banka minut navíc (sbírá přebytek nad denní limit)
  const localBankStr = localStorage.getItem(`advent_bank_${uKey}`) || "";
  const cloudBankStr = (u && u.adventBankStr) ? u.adventBankStr : "";
  const chosenBankStr = (preferLocal && localBankStr) ? localBankStr : (cloudBankStr || localBankStr);
  let bankObj = parseAdventBankStr(chosenBankStr, ctx.year);

  const todayExtra = Math.floor(Math.max(0, todayMin - targetMin));
  if (!bankObj.initialized && ctx.isDecember) {
    let seed = 0;
    if (u && u.dailyHistory) {
      const prefix = `${ctx.year}-12-`;
      const seen = new Set();
      Object.keys(u.dailyHistory).forEach(dStr => {
        if (dStr.startsWith(prefix)) {
          seen.add(dStr);
          const m = (dStr === ctx.todayStr) ? Math.max(Number(u.dailyHistory[dStr] || 0), todayMin) : Number(u.dailyHistory[dStr] || 0);
          seed += Math.floor(Math.max(0, m - targetMin));
        }
      });
      if (!seen.has(ctx.todayStr)) seed += todayExtra;
    } else {
      seed = todayExtra;
    }
    bankObj = { year: ctx.year, bank: seed, lastDate: ctx.todayStr, lastDayExtra: todayExtra, initialized: true };
  } else if (ctx.isDecember) {
    const prevTodayEx = (bankObj.lastDate === ctx.todayStr) ? bankObj.lastDayExtra : 0;
    if (todayExtra > prevTodayEx) {
      bankObj.bank += (todayExtra - prevTodayEx);
    }
  }

  return { year: ctx.year, days: mergedDays, lastDate, earned, bankMin: Math.max(0, bankObj.bank), targetMin };
}

function grantDailyAdventCredit(userName) {
  const ctx = getAdventContext();
  if (!ctx.isDecember || !userName) return;
  const uKey = userName.toLowerCase().trim();
  const localCreditDate = (localStorage.getItem(`advent_credit_date_${uKey}`) || "").slice(0, 10);
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const cloudCreditDate = (u && u.adventLastEarnedDate) ? String(u.adventLastEarnedDate).slice(0, 10) : "";
  if (localCreditDate === ctx.todayStr || cloudCreditDate === ctx.todayStr) return;

  const st = getUserAdventState(userName);
  const newEarned = Math.min(24, st.earned + 1);
  localStorage.setItem(`advent_credit_date_${uKey}`, ctx.todayStr);
  localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: ctx.year, count: newEarned }));
  localStorage.setItem(`advent_write_ts_${uKey}`, String(Date.now()));
  if (u) {
    u.adventEarned = newEarned;
    u.adventLastEarnedDate = ctx.todayStr;
  }
}

function redeemAdventBank(silent = false) {
  if (!currentUser) return false;
  const ctx = getAdventContext();
  if (!ctx.isDecember) return false;

  const st = getUserAdventState(currentUser.name);
  if (st.earned >= ctx.maxDayAllowed) {
    if (!silent) alert("Všechna okénka až do dnešního dne už máš odemčená! Zítra přibude další.");
    return false;
  }
  if (st.bankMin < st.targetMin) {
    if (!silent) alert(`Potřebuješ alespoň ${st.targetMin} minut navíc v bance (máš ${st.bankMin} min).`);
    return false;
  }

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const newBank = st.bankMin - st.targetMin;
  const newEarned = Math.min(ctx.maxDayAllowed, st.earned + 1);
  const localTodayMin = (typeof loadUserStudyTime === "function" ? loadUserStudyTime(currentUser.name) : 0) / 60;
  const todayExtra = Math.floor(Math.max(0, localTodayMin - st.targetMin));
  const newBankStr = `${ctx.year}:${newBank}:${ctx.todayStr}:${todayExtra}`;

  localStorage.setItem(`advent_bank_${uKey}`, newBankStr);
  localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: ctx.year, count: newEarned }));
  localStorage.setItem(`advent_write_ts_${uKey}`, String(Date.now()));
  if (u) {
    u.adventBankStr = newBankStr;
    u.adventEarned = newEarned;
  }

  if (!silent && typeof sndOk === "function") sndOk();

  try {
    const fd = new URLSearchParams();
    fd.append("action", "redeem_advent_bank");
    fd.append("user", currentUser.name);
    fd.append("minutes", (todaySecondsStudied / 60).toFixed(2));
    fd.append("clientDate", ctx.todayStr);
    if (typeof enqueueApiPost === "function") enqueueApiPost(fd);
    else fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}

  if (!silent && typeof renderScreen === "function") renderScreen();
  return true;
}

function claimAdventDay(dayNum) {
  if (!currentUser) return;
  const ctx = getAdventContext();
  if (!ctx.isDecember) { alert("Adventní kalendář se otevírá od 1. prosince!"); return; }
  if (dayNum < 1 || dayNum > ctx.maxDayAllowed) { alert(`Okénko ${dayNum}. 12. se odemkne až ${dayNum}. prosince!`); return; }

  let st = getUserAdventState(currentUser.name);
  if (st.days.includes(dayNum)) return;

  const available = getAdventAvailableCount(currentUser.name);
  if (available <= 0) {
    if (st.earned < ctx.maxDayAllowed && st.bankMin >= st.targetMin) {
      if (!confirm(`Nemáš volné okénko, ale v Bance minut navíc máš ${st.bankMin} min.\nChceš použít ${st.targetMin} min z banky a otevřít okénko ${dayNum}. 12.?`)) {
        return;
      }
      if (!redeemAdventBank(true)) return;
      st = getUserAdventState(currentUser.name);
    } else {
      alert(`Nemáš žádné neotevřené okénko k vybrání!\nSplň dnešní limit (${st.targetMin} min) nebo nasbírej dalších ${st.targetMin} min navíc na zameškané okénko.`);
      return;
    }
  }

  const reward = ADVENT_REWARDS[dayNum] || { coins: 5, label: "5 zlaťáků" };
  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newDays = [...st.days, dayNum].sort((a, b) => a - b);
  localStorage.setItem(`advent_days_${uKey}`, JSON.stringify({ year: ctx.year, days: newDays }));
  localStorage.setItem(`advent_last_${uKey}`, ctx.todayStr);
  localStorage.setItem(`advent_earned_${uKey}`, JSON.stringify({ year: ctx.year, count: st.earned }));
  localStorage.setItem(`advent_write_ts_${uKey}`, String(Date.now()));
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
    if (typeof markCoinsWrittenLocal === "function") markCoinsWrittenLocal(currentUser.name);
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
    if (typeof enqueueApiPost === "function") enqueueApiPost(fd);
    else fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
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
  const targetMin = st.targetMin || 15;
  const spentMin = Math.floor((typeof todaySecondsStudied !== "undefined" ? todaySecondsStudied : 0) / 60);

  let statusBanner = "";
  if (!ctx.isDecember) {
    const daysLeft = Math.max(1, 31 - ctx.day);
    statusBanner = `🎄 Adventní kalendář se odemkne <b>1. prosince</b> (zbývá ${daysLeft} ${daysLeft === 1 ? 'den' : (daysLeft < 5 ? 'dny' : 'dní')}).`;
  } else if (st.days.length >= 24) {
    statusBanner = `🎉 <b>Máš otevřený celý Adventní kalendář (24 / 24)!</b> Veselé Vánoce! 🎄`;
  } else if (available > 0) {
    const word = available === 1 ? '1 okénko' : (available < 5 ? `${available} okénka` : `${available} okének`);
    statusBanner = `🎁 <b>Máš k otevření ${word}!</b> Najdi dnešní (nebo zameškané) číslo 1–${ctx.maxDayAllowed} a klikni na něj.`;
  } else if (st.days.length < ctx.maxDayAllowed) {
    const missing = ctx.maxDayAllowed - st.days.length;
    statusBanner = `⏳ Otevřeno <b>${st.days.length} z ${ctx.maxDayAllowed}</b> dosavadních okének (chybí ${missing}). Použij minuty navíc z banky níže!`;
  } else {
    statusBanner = `✅ Všechna okénka až do dneška máš otevřená (${st.days.length}/24)! Další se odemkne zítra.`;
  }

  let bankBoxHtml = "";
  if (ctx.isDecember && st.days.length < 24) {
    const canRedeem = (st.earned < ctx.maxDayAllowed && st.bankMin >= targetMin);
    const missingFromToday = Math.max(0, ctx.maxDayAllowed - st.earned);
    bankBoxHtml = `
      <div style="background:var(--col-card); border:1.5px solid ${canRedeem ? 'var(--col-green)' : 'var(--col-card-border)'}; border-radius:10px; padding:10px 12px; margin-bottom:12px; text-align:center;">
        <div style="font-size:13px; color:var(--col-text);">
          ⏱️ Banka minut navíc: <b style="color:var(--col-yellow); font-size:15px;">${st.bankMin} min</b>
          ${missingFromToday > 0 ? `<span style="color:var(--col-text-muted); font-size:11px;"> (lze dohnat ještě ${missingFromToday} ok.)</span>` : ''}
        </div>
        ${canRedeem ? `
          <button class="action-btn green" style="width:100%; margin-top:8px; padding:9px; font-size:14px;" onclick="redeemAdventBank()">
            🔓 Proměnit ${targetMin} min navíc ➔ +1 zameškané okénko
          </button>
        ` : (missingFromToday > 0 ? `
          <div style="font-size:11px; color:var(--col-text-muted); margin-top:4px;">
            Studuj ještě <b>${Math.max(1, targetMin - st.bankMin)} min</b> navíc a odemkneš další zameškané okénko!
          </div>
        ` : `
          <div style="font-size:11px; color:var(--col-text-muted); margin-top:4px;">
            Pokud někdy později vynecháš den, můžeš minuty z banky použít na dohnání.
          </div>
        `)}
      </div>
    `;
  }

  const doorsHtml = ADVENT_ORDER.map(dayNum => {
    const rew = ADVENT_REWARDS[dayNum] || { label: "", icon: "🎁" };
    const isOpened = st.days.includes(dayNum);

    if (isOpened) {
      const shortVal = rew.coins ? `+${rew.coins}` : (rew.freeze ? `+${rew.freeze}🧊` : `+${rew.xp}XP`);
      const iconHtml = ((rew.icon === "🪙" || rew.icon === "COIN") && typeof coinIcon === "function") ? coinIcon(13) : rew.icon;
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
      <div style="background:linear-gradient(135deg, #14532d, #7f1d1d); border:2px solid var(--col-yellow); border-radius:12px; padding:12px; margin-bottom:10px; text-align:center;">
        <h2 style="color:var(--col-yellow); font-size:20px; margin-bottom:6px;">🎄 Adventní kalendář (${st.days.length}/24)</h2>
        <p style="font-size:13px; color:#fef9c3; line-height:1.4;">${statusBanner}</p>
      </div>

      ${bankBoxHtml}

      <div class="advent-grid">
        ${doorsHtml}
      </div>

      <div class="action-btn" style="margin-top:14px;" onclick="setScreen('SELECT_SUBJECT')">◀️ Zpět k výběru předmětů</div>
    </div>
  `;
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

