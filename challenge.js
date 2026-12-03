/**
 * MODUL PRO 30DENNÍ ČISTOU VÝZVU (BEZ ZMRAZENÍ) S MILNÍKY 7 / 14 / 21 / 30 DNÍ
 */

const CHALLENGE_MILESTONES = [
  { day: 7,  coins: 15, diamond: 0, chestItem: '',          xp: 50,  badge: '🌱', title: 'První týden',  rewardText: '+15 mincí & +50 XP' },
  { day: 14, coins: 0,  diamond: 1, chestItem: '',          xp: 100, badge: '🔥', title: 'Dva týdny',    rewardText: '+1 💎 & +100 XP' },
  { day: 21, coins: 0,  diamond: 0, chestItem: 'boost_xp2', xp: 150, badge: '⚡', title: 'Tři týdny',    rewardText: '+1 ⚡ 2× XP & +150 XP' },
  { day: 30, coins: 50, diamond: 3, chestItem: '',          xp: 300, badge: '🏆', title: 'Železná výdrž', rewardText: '+3 💎, +50 mincí & +300 XP' }
];

function getUserChallengeStatus(userName) {
  const todayStr = getTodayDateStr();
  if (!userName) {
    return { rawStreak: 0, effectiveStreak: 0, state: 'NONE', lastDate: '', claimed: [], best: 0, wins: 0, claimableMilestones: [], message: '' };
  }

  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const writeTs = Number(localStorage.getItem(`chal_write_ts_${uKey}`) || 0);
  const preferLocal = (Date.now() - writeTs < 15000);

  const cloudRawLast = (u && u.challengeLastDate) ? String(u.challengeLastDate).trim() : '';
  const localRawLast = String(localStorage.getItem(`chal_last_${uKey}`) || '').trim();

  const cloudIsReset = cloudRawLast.indexOf('RESET:') === 0;
  const localIsReset = localRawLast.indexOf('RESET:') === 0;

  const cloudStreak = cloudIsReset ? 0 : ((u && u.challengeStreak !== undefined) ? Number(u.challengeStreak) : 0);
  const cloudLast = cloudIsReset ? '' : parseDateOnlyStr(cloudRawLast);
  const localStreak = localIsReset ? 0 : Number(localStorage.getItem(`chal_streak_${uKey}`) || 0);
  const localLast = localIsReset ? '' : parseDateOnlyStr(localRawLast);

  let rawStreak = 0;
  let lastDate = '';
  if (preferLocal && localIsReset) {
    rawStreak = 0;
    lastDate = '';
  } else if (localLast && (!cloudLast || localLast > cloudLast || (preferLocal && localLast === cloudLast))) {
    rawStreak = localStreak;
    lastDate = localLast;
  } else if (cloudLast) {
    rawStreak = cloudStreak;
    lastDate = cloudLast;
  } else if (!cloudIsReset) {
    rawStreak = Math.max(cloudStreak, localStreak);
  }

  const cloudBest = (u && u.challengeBest !== undefined) ? Number(u.challengeBest) : 0;
  const localBest = Number(localStorage.getItem(`chal_best_${uKey}`) || 0);
  const best = Math.max(cloudBest, localBest, rawStreak);

  const cloudWins = (u && u.challengeWins !== undefined) ? Number(u.challengeWins) : 0;
  const localWins = Number(localStorage.getItem(`chal_wins_${uKey}`) || 0);
  const wins = Math.max(cloudWins, localWins);

  let cloudClaimed = [];
  if (u && Array.isArray(u.challengeClaimed)) cloudClaimed = u.challengeClaimed.map(Number);
  let localClaimed = [];
  try { localClaimed = JSON.parse(localStorage.getItem(`chal_claimed_${uKey}`) || '[]').map(Number); } catch (e) {}

  let claimed = [];
  if (preferLocal && localIsReset) claimed = [];
  else if (preferLocal && localLast >= cloudLast) claimed = localClaimed;
  else if (localLast > cloudLast) claimed = localClaimed;
  else claimed = [...new Set([...cloudClaimed, ...localClaimed])].sort((a, b) => a - b);

  const targetMin = (u && u.targetMinutes) ? Number(u.targetMinutes) : ((currentUser && currentUser.targetMinutes) ? Number(currentUser.targetMinutes) : 15);
  let effectiveStreak = 0;
  let state = 'NONE';
  let message = '';

  if (lastDate && rawStreak > 0) {
    const lastD = new Date(lastDate + "T12:00:00Z");
    const todayD = new Date(todayStr + "T12:00:00Z");
    const diffDays = Math.round((todayD - lastD) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      state = 'DONE_TODAY';
      effectiveStreak = rawStreak;
      message = rawStreak >= 30
        ? `🎉 Dokázal(a) jsi celou 30denní čistou výzvu bez jediného zmrazení!`
        : `Skvělé! Dnešní den započítán (${rawStreak}/30 dní bez zmrazení).`;
    } else if (diffDays === 1) {
      state = 'ACTIVE_PENDING';
      effectiveStreak = rawStreak;
      message = `Držíš čistou výzvu ${rawStreak}/30 dní! Splň dnes ${targetMin} min bez vynechání.`;
    } else {
      state = 'BROKEN';
      effectiveStreak = 0;
      claimed = [];
      message = `💔 Čistá výzva se přerušila (tvůj rekord: ${best} dní). Splň dnes ${targetMin} min a začni novou!`;
    }
  } else {
    state = 'NONE';
    effectiveStreak = 0;
    message = `Splň dnes ${targetMin} min a odstartuj 30denní čistou výzvu bez zmrazení!`;
  }

  const claimableMilestones = CHALLENGE_MILESTONES.filter(m => effectiveStreak >= m.day && !claimed.includes(m.day));

  return { rawStreak, effectiveStreak, state, lastDate, claimed, best, wins, claimableMilestones, message };
}


function saveLocalChallengeState(userName, streak, lastDate, claimedArr, best, wins) {
  const uKey = userName.toLowerCase().trim();
  localStorage.setItem(`chal_streak_${uKey}`, String(streak));
  localStorage.setItem(`chal_last_${uKey}`, lastDate || '');
  localStorage.setItem(`chal_claimed_${uKey}`, JSON.stringify(claimedArr || []));
  localStorage.setItem(`chal_best_${uKey}`, String(best));
  localStorage.setItem(`chal_wins_${uKey}`, String(wins));
  localStorage.setItem(`chal_write_ts_${uKey}`, String(Date.now()));

  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  if (u) {
    u.challengeStreak = streak;
    u.challengeLastDate = lastDate || '';
    u.challengeClaimed = claimedArr || [];
    u.challengeBest = best;
    u.challengeWins = wins;
  }
}

function updateUserChallenge(userName) {
  if (!userName) return;
  const uKey = userName.toLowerCase().trim();
  const todayStr = getTodayDateStr();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const rawLocalLast = String(localStorage.getItem(`chal_last_${uKey}`) || '').trim();
  const rawCloudLast = String((u && u.challengeLastDate) || '').trim();
  if (rawLocalLast === ("RESET:" + todayStr) || rawCloudLast === ("RESET:" + todayStr)) return;

  const st = getUserChallengeStatus(userName);
  if (st.lastDate === todayStr) return;

  let newStreak = 1;
  let newClaimed = [];

  if (st.lastDate && st.rawStreak > 0) {
    const lastD = new Date(st.lastDate + "T12:00:00Z");
    const todayD = new Date(todayStr + "T12:00:00Z");
    const diffDays = Math.round((todayD - lastD) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      newStreak = st.rawStreak + 1;
      newClaimed = [...st.claimed];
    }
  }

  const newBest = Math.max(st.best, newStreak);
  saveLocalChallengeState(userName, newStreak, todayStr, newClaimed, newBest, st.wins);
}

function claimChallengeMilestone(dayNum) {
  if (!currentUser) return;
  const st = getUserChallengeStatus(currentUser.name);
  const ms = CHALLENGE_MILESTONES.find(m => m.day === dayNum);
  if (!ms || st.effectiveStreak < dayNum || st.claimed.includes(dayNum)) return;

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newClaimed = [...st.claimed, dayNum].sort((a, b) => a - b);
  let newWins = st.wins;
  if (dayNum === 30) newWins += 1;

  saveLocalChallengeState(currentUser.name, st.rawStreak, st.lastDate, newClaimed, st.best, newWins);

  if (ms.coins > 0) {
    const newCoins = (typeof getUserCoins === "function" ? getUserCoins(currentUser.name) : 0) + ms.coins;
    if (u) u.coins = newCoins;
    currentUser.coins = newCoins;
    localStorage.setItem(`coins_${uKey}`, String(newCoins));
    localStorage.setItem("cur_user", JSON.stringify(currentUser));
  }

  if ((ms.diamond > 0 || ms.chestItem) && typeof getUserChestState === "function" && typeof saveLocalChestState === "function") {
    const cSt = getUserChestState(currentUser.name);
    if (ms.diamond > 0) cSt.inv.diamond = (cSt.inv.diamond || 0) + ms.diamond;
    if (ms.chestItem) cSt.inv[ms.chestItem] = (cSt.inv[ms.chestItem] || 0) + 1;
    saveLocalChestState(currentUser.name, cSt.inv, cSt.liveSavings, Date.now(), cSt.boosts);
  }

  if (ms.xp > 0 && typeof addLocalXp === "function") {
    addLocalXp(currentUser.name, ms.xp);
  }

  if (typeof sndFanfare === "function") sndFanfare();

  try {
    const fd = new URLSearchParams();
    fd.append("action", "claim_challenge");
    fd.append("subAction", "claim_milestone");
    fd.append("user", currentUser.name);
    fd.append("day", String(dayNum));
    fd.append("clientDate", getTodayDateStr());
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}

  alert(`🎉 Milník ${dayNum} dní čisté výzvy splněn!\nZískáváš: ${ms.rewardText}`);
  if (typeof renderScreen === "function") renderScreen();
}

function startNewChallengeCycle() {
  if (!currentUser) return;
  const st = getUserChallengeStatus(currentUser.name);
  if (st.effectiveStreak < 30) return;
  if (!confirm("Chceš začít nové 30denní kolo výzvy od 0? (Tvůj rekord i počet dokončených výzev zůstanou uloženy!)")) return;

  const marker = "RESET:" + (st.lastDate || getTodayDateStr());
  saveLocalChallengeState(currentUser.name, 0, marker, [], st.best, st.wins);

  try {
    const fd = new URLSearchParams();
    fd.append("action", "claim_challenge");
    fd.append("subAction", "reset_cycle");
    fd.append("user", currentUser.name);
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}

  if (typeof renderScreen === "function") renderScreen();
}

function renderChallengeCard(userName) {
  const st = getUserChallengeStatus(userName);
  const progressDays = Math.min(30, st.effectiveStreak);
  const pct = Math.round((progressDays / 30) * 100);
  const all30Claimed = st.effectiveStreak >= 30 && CHALLENGE_MILESTONES.every(m => st.claimed.includes(m.day));

  const milestonesHtml = CHALLENGE_MILESTONES.map(ms => {
    const isReached = st.effectiveStreak >= ms.day;
    const isClaimed = st.claimed.includes(ms.day);
    let cls = "chal-ms";
    let statusText = `${ms.day} d.`;
    let onclickAttr = "";

    if (isClaimed) {
      cls += " claimed";
      statusText = `✅ ${ms.day} d.`;
    } else if (isReached) {
      cls += " ready";
      statusText = `🎁 Vzít!`;
      onclickAttr = `onclick="claimChallengeMilestone(${ms.day})"`;
    }

    return `
      <div class="${cls}" ${onclickAttr} title="${ms.title}: ${ms.rewardText}">
        <div style="font-size:16px;">${ms.badge}</div>
        <div style="font-size:12px;font-weight:bold;">${statusText}</div>
        <div style="font-size:10px;color:var(--col-text-muted);line-height:1.15;">${ms.rewardText}</div>
      </div>
    `;
  }).join('');

  return `
    <div style="background:var(--col-card); border:1.5px solid ${st.claimableMilestones.length > 0 ? 'var(--col-yellow)' : 'var(--col-card-border)'}; border-radius:12px; padding:12px; margin-bottom:15px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
        <b style="font-size:15px; color:var(--col-yellow);">🛡️ 30denní čistá výzva (bez 🧊)</b>
        <span style="font-size:11px; color:var(--col-active-tab); font-weight:bold;">
          Rekord: ${st.best} d. ${st.wins > 0 ? `| 🏆 ${st.wins}×` : ''}
        </span>
      </div>

      <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:bold; margin-bottom:4px;">
        <span>Postup: <b style="color:var(--col-green);">${progressDays} / 30 dní</b></span>
        <span>${pct} %</span>
      </div>
      <div class="bargraph-track" style="height:10px; margin-bottom:8px;">
        <div class="bargraph-fill" style="width:${pct}%; background:linear-gradient(90deg, #f97316, #facc15);"></div>
      </div>

      <div class="chal-milestones-grid">${milestonesHtml}</div>

      <div style="font-size:11px; color:var(--col-text-muted); text-align:center; margin-top:8px; line-height:1.35;">
        ${st.message}
      </div>

      ${all30Claimed ? `
        <button class="action-btn green" style="width:100%; margin-top:8px; padding:9px; font-size:14px;" onclick="startNewChallengeCycle()">🔄 Spustit novou 30denní výzvu</button>
      ` : ''}
    </div>
  `;
}
