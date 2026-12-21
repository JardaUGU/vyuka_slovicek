// ==========================================
// HRA PADAJÍCÍ SLOVA (ARKÁDA)
// ==========================================
let arcadeMode = "";
let arcadeCurrentOptions = [];
let arcadeDeck = [], arcadeCurrent = null, arcadeLives = 3, arcadeCoinsEarned = 0, arcadeScore = 0, arcadeLevel = 1, arcadeY = 0, arcadeX = 50, arcadeSpeed = 0.8, arcadeAnimId = null, arcadeState = "PLAYING";
let lastArcadeCorrectIdx = -1, arcadeSameSlotCount = 0;
let lastArcadeAnsKey = "", arcadeSameAnsCount = 0;

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stopArcadeLoop() {
  if (arcadeAnimId) { cancelAnimationFrame(arcadeAnimId); arcadeAnimId = null; }
}

function getFilteredArcadeDeck(mode, isCampaign) {
  let filterFn = null;
  if (mode === "TRANSLATE") {
    filterFn = it => it.question.split(' ').length <= 2 && !it.question.includes('.');
  } else if (mode === "ARTICLES" || mode === "CLASSIC_DER_DIE_DAS") {
    filterFn = it => {
      const clean = it.question.replace(/\s*\([^)]*\)/g, '').trim();
      return /^(der|die|das)\s+\S+$/i.test(clean) && !/[.?!,]/.test(clean);
    };
  } else if (mode === "CLASSIC_A_AN") {
    filterFn = it => {
      const clean = it.question.replace(/\s*\([^)]*\)/g, '').trim();
      return /^(a|an)\s+\S+$/i.test(clean) && !/[.?!,]/.test(clean);
    };
  } else if (mode === "CLASSIC_I_Y") {
    filterFn = it => it.question.includes('_');
  }

  if (isCampaign) {
    const src = campaignMinigamePool || [];
    return shuffleArr(filterFn ? src.filter(filterFn) : src);
  }
  const list = (typeof getGameVocabItems === "function")
    ? getGameVocabItems(40, filterFn)
    : (filterFn ? getVocabItems().filter(filterFn) : getVocabItems());
  return shuffleArr(list);
}

function startArcadeGame(overrideMode) {
  stopArcadeLoop();
  isCampaignMinigame = false;
  lastArcadeCorrectIdx = -1; arcadeSameSlotCount = 0;
  lastArcadeAnsKey = ""; arcadeSameAnsCount = 0;
  rcadeCoinsEarned = 0;

  let mode = overrideMode;
  if (!mode) mode = getQuickChoiceMode();
  arcadeMode = (mode === "TRANSLATE") ? "TRANSLATE" : ("CLASSIC_" + mode);
  arcadeDeck = getFilteredArcadeDeck(arcadeMode, false);

  if (arcadeDeck.length < 3) { alert("Málo vhodných slov pro tento režim."); return; }

  arcadeLives = 3; arcadeScore = 0; arcadeLevel = 1; arcadeSpeed = 0.8; arcadeState = "PLAYING";
  selectedGame = "ARCADE";
  setScreen("PLAYING");
  spawnArcadeWord();
}

function startCampaignArcade(mode) {
  stopArcadeLoop();
  lastArcadeCorrectIdx = -1; arcadeSameSlotCount = 0;
  lastArcadeAnsKey = ""; arcadeSameAnsCount = 0;
  rcadeCoinsEarned = 0;

  arcadeMode = mode;
  arcadeDeck = getFilteredArcadeDeck(mode, true);

  arcadeLives = 3; arcadeScore = 0; arcadeLevel = 1; arcadeSpeed = 0.8; arcadeState = "PLAYING";
  selectedGame = "ARCADE";
  setScreen("PLAYING");
  spawnArcadeWord();
}

function getArcadeItemAnswerKey(item) {
  if (!item) return "";
  if (arcadeMode === "ARTICLES" || arcadeMode.includes("DER_DIE_DAS") || arcadeMode.includes("A_AN")) {
    return item.question.trim().split(/\s+/)[0].toLowerCase();
  }
  if (arcadeMode.includes("I_Y")) {
    return item.answer.trim().toLowerCase();
  }
  return "";
}

function spawnArcadeWord() {
  if (arcadeLives <= 0) { arcadeState = "GAMEOVER"; stopArcadeLoop(); renderActiveGame(); return; }
  if (arcadeDeck.length === 0) {
    arcadeDeck = getFilteredArcadeDeck(arcadeMode, isCampaignMinigame);
  }
  arcadeCurrent = arcadeDeck.pop();
  if (!arcadeCurrent) { arcadeState = "GAMEOVER"; stopArcadeLoop(); renderActiveGame(); return; }

  // Zabrání sérii 3+ stejných členů (der/die/das, a/an) po sobě
  const ansKey = getArcadeItemAnswerKey(arcadeCurrent);
  if (ansKey && ansKey === lastArcadeAnsKey && arcadeSameAnsCount >= 2 && arcadeDeck.length > 0) {
    const diffIdx = arcadeDeck.findIndex(it => getArcadeItemAnswerKey(it) !== lastArcadeAnsKey);
    if (diffIdx !== -1) {
      const alt = arcadeDeck.splice(diffIdx, 1)[0];
      arcadeDeck.unshift(arcadeCurrent);
      arcadeCurrent = alt;
    }
  }
  const finalKey = getArcadeItemAnswerKey(arcadeCurrent);
  if (finalKey && finalKey === lastArcadeAnsKey) arcadeSameAnsCount++;
  else { lastArcadeAnsKey = finalKey; arcadeSameAnsCount = 1; }

  arcadeY = 5;
  arcadeX = Math.floor(Math.random() * 52) + 24;
  arcadeState = "PLAYING";

  if (arcadeMode === "TRANSLATE") {
    let poolToUse = isCampaignMinigame
      ? campaignMinigamePool
      : ((typeof getGameVocabItems === "function")
          ? getGameVocabItems(40, it => it.question.split(' ').length <= 2 && !it.question.includes('.'))
          : getVocabItems().filter(it => it.question.split(' ').length <= 2 && !it.question.includes('.')));
    let uniqueWrong = shuffleArr([...new Set(
      poolToUse
        .filter(it => it.question !== arcadeCurrent.question && cleanCzechTranslation(it.answer) !== cleanCzechTranslation(arcadeCurrent.answer))
        .map(o => o.question)
    )]).slice(0, 2);

    arcadeCurrentOptions = shuffleArr([arcadeCurrent.question, ...uniqueWrong]);

    // Zabrání tomu, aby správná odpověď byla na stejném tlačítku 3× za sebou
    let cIdx = arcadeCurrentOptions.indexOf(arcadeCurrent.question);
    if (cIdx === lastArcadeCorrectIdx && arcadeSameSlotCount >= 2 && arcadeCurrentOptions.length > 1) {
      const otherIdx = (cIdx + 1 + Math.floor(Math.random() * (arcadeCurrentOptions.length - 1))) % arcadeCurrentOptions.length;
      [arcadeCurrentOptions[cIdx], arcadeCurrentOptions[otherIdx]] = [arcadeCurrentOptions[otherIdx], arcadeCurrentOptions[cIdx]];
      cIdx = otherIdx;
    }
    if (cIdx === lastArcadeCorrectIdx) arcadeSameSlotCount++;
    else { lastArcadeCorrectIdx = cIdx; arcadeSameSlotCount = 1; }
  }

  renderActiveGame();
  const el = document.getElementById("arcade-falling-elem");
  const pf = document.getElementById("arcade-field");
  if (el && pf && pf.clientWidth > 0) {
    const halfW = el.offsetWidth / 2;
    const minCenter = Math.min(pf.clientWidth / 2, halfW + 8);
    const maxCenter = Math.max(pf.clientWidth / 2, pf.clientWidth - halfW - 8);
    const targetPx = (arcadeX / 100) * pf.clientWidth;
    el.style.left = Math.max(minCenter, Math.min(maxCenter, targetPx)) + "px";
  }
  runArcadeLoop();
}

function runArcadeLoop() {
  stopArcadeLoop();
  function step() {
    if (typeof currentScreen !== "undefined" && currentScreen !== "PLAYING") return;
    if (typeof selectedGame !== "undefined" && selectedGame !== "ARCADE") return;
    if (arcadeState !== "PLAYING") return;

    arcadeY += arcadeSpeed;
    const el = document.getElementById("arcade-falling-elem");
    const playfield = document.getElementById("arcade-field");
    if (el && playfield && arcadeY >= playfield.clientHeight - el.clientHeight - 2) {
      handleArcadeMiss();
      return;
    }
    if (el) el.style.top = arcadeY + "px";
    arcadeAnimId = requestAnimationFrame(step);
  }
  arcadeAnimId = requestAnimationFrame(step);
}

function clickArcadeChoice(choice) {
  if (arcadeState !== "PLAYING" || !arcadeCurrent) return;

  let isCorrect = false;
  if (arcadeMode === "TRANSLATE") {
    isCorrect = (choice === arcadeCurrent.question);
  } else if (arcadeMode === "ARTICLES" || arcadeMode.includes("DER_DIE_DAS") || arcadeMode.includes("A_AN")) {
    isCorrect = arcadeCurrent.question.toLowerCase().startsWith(choice.toLowerCase() + " ");
  } else if (arcadeMode.includes("I_Y")) {
    isCorrect = arcadeCurrent.answer.trim().toLowerCase() === choice.toLowerCase();
  }

  if (isCorrect) {
    arcadeState = "HIT"; stopArcadeLoop(); sndOk(); arcadeScore++;
    if (!isCampaignMinigame) {
   addReward(1, "Padající slova");
   if (arcadeScore % 5 === 0 && typeof currentUser !== "undefined" && currentUser && typeof addCoins === "function") {
     arcadeCoinsEarned++;
     addCoins(currentUser.name, 1);
   }
 }
    if (arcadeScore % 7 === 0) { arcadeLevel++; arcadeSpeed += 0.35; sndFanfare(); }
    const el = document.getElementById("arcade-falling-elem");
    if (el) el.classList.add("hit");

    if (typeof isAutoTTS !== "undefined" && isAutoTTS && typeof speakWord === "function") {
      speakWord(arcadeCurrent.question, selectedSubject);
    }

    setTimeout(spawnArcadeWord, 650);
  } else {
    handleArcadeMiss();
  }
}

function handleArcadeMiss() {
  arcadeState = "MISS"; stopArcadeLoop(); sndErr(); arcadeLives--;
  const el = document.getElementById("arcade-falling-elem");
  if (el) {
    el.classList.add("miss");
    const m = el.querySelector(".falling-main-word");
    if (m) m.innerText = arcadeCurrent.question;
  }
  if (typeof isAutoTTS !== "undefined" && isAutoTTS && typeof speakWord === "function") {
    speakWord(arcadeCurrent.question, selectedSubject);
  }
  setTimeout(spawnArcadeWord, 1400);
}
