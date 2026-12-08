/**
 * HERNÍ KŘIŽOVATKA (Spouštění her, odměny a tlačítko Zpět)
 */

function addReward(count = 1, section = "Lekce") {
  if (typeof checkDateRollover === "function") checkDateRollover();
  if (!currentUser) return;
  currentUser.stars = (currentUser.stars || 0) + count;
  const xpInfo = (typeof getStreakXpInfo === "function") ? getStreakXpInfo(currentUser.name) : { multiplier: 1 };
  const potionMult = (typeof getActiveXpBoostMultiplier === "function") ? getActiveXpBoostMultiplier(currentUser.name) : 1;
  const petMult = (typeof getActivePetsXpInfo === "function") ? getActivePetsXpInfo(currentUser.name).multiplier : 1;
  const xpGain = Math.max(1, Math.round(count * 10 * xpInfo.multiplier * potionMult * petMult));

  if (typeof addLocalXp === "function") addLocalXp(currentUser.name, xpGain);
  if (window.lessonSession && window.lessonSession.active) {
  window.lessonSession.xpEarned += xpGain;
  }
  
  if (typeof showFloatingPoint === "function") showFloatingPoint(`+${xpGain} XP ⚡`);
  

  const hidePetBubbleGames = ["SNAKE", "ARCADE", "TARGET", "PEXESO", "SEQ", "PROCEDURAL_MATH"];
  if (typeof onPetGoodAnswer === "function" && !hidePetBubbleGames.includes(selectedGame)) {
    onPetGoodAnswer();
  }

  localStorage.setItem("cur_user", JSON.stringify(currentUser));
  if (typeof updateFooter === 'function') updateFooter();

  if (typeof API_URL !== 'undefined') {
    try {
      const fd = new URLSearchParams();
      fd.append("action", "log_activity");
      fd.append("user", currentUser.name);
      fd.append("subject", selectedSubject);
      fd.append("section", section);
      fd.append("stars", count);
      fd.append("xp", xpGain);
      fd.append("clientDate", getTodayDateStr());
      if (typeof getUserXp === "function") fd.append("totalXp", getUserXp(currentUser.name));
      if (typeof getUserWeeklyXp === "function") fd.append("weeklyXp", getUserWeeklyXp(currentUser.name));
      if (typeof getMondayDateStrClient === "function") fd.append("weeklyStart", getMondayDateStrClient());
      fd.append("minutes", (todaySecondsStudied / 60).toFixed(2));
      fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
    } catch(e) {}
  }
}

function getSavedMastery(itemQuestion, direction) {
  if (!currentUser || !appData.progress) return 0;
  const uKey = currentUser.name.toLowerCase().trim();
  const userMap = appData.progress[uKey];
  if (!userMap) return 0;
  const compKey = `${selectedSubject}:::${itemQuestion}:::${direction}`;
  if (userMap[compKey] !== undefined) return Number(userMap[compKey]);
  return Number(userMap[itemQuestion] || 0);
}

function getGroupMasteryPercent(groupItems, subjName) {
  if (!currentUser || !groupItems || groupItems.length === 0) return 0;
  const vList = groupItems.filter(it => it.type === "SLOVO");
  const qList = groupItems.filter(it => it.type === "KVIZ");
  if (vList.length === 0 && qList.length === 0) return 0;

  let points = 0;
  let maxPoints = (vList.length * 4) + (qList.length * 2);
  vList.forEach(it => { points += getSavedMastery(it.question, "DIR_OUT") + getSavedMastery(it.question, "DIR_IN"); });
  qList.forEach(it => { points += getSavedMastery(it.question, "DIR_OUT"); });

  return Math.min(100, Math.round((points / maxPoints) * 100));
}

function goBack() {
  if (typeof seqTimerInterval !== "undefined" && seqTimerInterval) { clearInterval(seqTimerInterval); seqTimerInterval = null; }
  if (typeof seqInactivityTimer !== "undefined" && seqInactivityTimer) { clearTimeout(seqInactivityTimer); seqInactivityTimer = null; }
  if (typeof stopChestLiveTimer === "function") stopChestLiveTimer();
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  if (typeof stopSnakeLoop === "function") stopSnakeLoop();
  if (typeof cashOutSnakeLessonHearts === "function") cashOutSnakeLessonHearts();
  if (typeof stopPexesoTimeout === "function") stopPexesoTimeout();
  if (typeof flushPendingMasteryToGoogle === "function") flushPendingMasteryToGoogle();
  if (typeof sendTimeHeartbeatToGoogle === "function") sendTimeHeartbeatToGoogle();
  if (typeof stopTargetTimer === "function") stopTargetTimer();

  const isMinigame = (typeof isCampaignMinigame !== "undefined" && isCampaignMinigame && selectedGame !== "PROCEDURAL_MATH");
  const sLow = (typeof selectedSubject !== 'undefined' ? selectedSubject || "" : "").toLowerCase();
  const isCampaignSubj = sLow.includes("cesta") || sLow.includes("postupn") || sLow.includes("inteligentn");

  if (currentScreen === "PLAYING" && selectedGame === "STORY") {
    setScreen(isCampaignSubj ? "CAMPAIGN_HUB" : "SELECT_GAME");
  }
  else if (currentScreen === "PLAYING" && (selectedGame === "CAMPAIGN" || isMinigame)) {
    setScreen(isCampaignSubj ? "CAMPAIGN_HUB" : "SELECT_GAME");
  }
  else if (currentScreen === "PLAYING" && selectedGame === "PEXESO") {
    setScreen("SELECT_PEXESO_SIZE");
  }
  else if (currentScreen === "PLAYING" && selectedGame === "SEQ" && typeof getSeqItems === 'function' && getSeqItems().length > 1) {
    setScreen("SELECT_SEQ_ITEM");
  }
  else if (currentScreen === "SELECT_PEXESO_SIZE" || currentScreen === "SELECT_SEQ_ITEM") {
    setScreen("SELECT_GAME");
  }
  else if (currentScreen === "PLAYING") {
    if (selectedSubject === "Matematika") setScreen("SELECT_MATH_OP");
    else setScreen("SELECT_GAME");
  }
  else if (currentScreen === "SHOP" || currentScreen === "ADVENT" || currentScreen === "REQUESTS") {
    if (typeof cancelPreview === "function") cancelPreview();
    setScreen("SELECT_SUBJECT");
  }
  else if (currentScreen === "AVATAR_SHOP" || currentScreen === "CHEST" || currentScreen === "PETS") {
    if (typeof cancelAvatarPreview === "function") cancelAvatarPreview();
    setScreen("SHOP");
  }
  else if (currentScreen === "CAMPAIGN_HUB" || currentScreen === "SELECT_MATH_OP") {
    setScreen("SELECT_SUBJECT");
  }
  else if (currentScreen === "SELECT_GAME") {
    if (isCampaignSubj) {
      setScreen("CAMPAIGN_HUB");
    } else {
      setScreen("SELECT_GROUP");
    }
  }
  else if (currentScreen === "SELECT_GROUP") setScreen("SELECT_SUBJECT");
  else if (currentScreen === "SELECT_SUBJECT") setScreen("SELECT_USER");
}

function startGame(game) {
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  if (typeof stopSnakeLoop === "function") stopSnakeLoop();
  if (typeof stopPexesoTimeout === "function") stopPexesoTimeout();
  selectedGame = game;
  if (typeof isCampaignMinigame !== "undefined") isCampaignMinigame = false;
  if (typeof initGameState === "function") initGameState();
  setScreen("PLAYING");
}
