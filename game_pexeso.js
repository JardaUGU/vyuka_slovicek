// ==========================================
// HERNÍ MÓD: PEXESO
// ==========================================

let pexesoPairCount = 4;
let pexesoCards = [];
let pexesoFlipped = [];
let pexesoMatched = [];
let pexesoLocked = false;
let pexesoAttempts = 0;
let pexesoTimeoutId = null; // NOVÉ: Proměnná pro uchování časovače
let pexesoLastCoins = 0;

// NOVÁ FUNKCE: Spolehlivě zastaví odpočet přetáčení karet
function stopPexesoTimeout() {
  if (pexesoTimeoutId) { 
    clearTimeout(pexesoTimeoutId); 
    pexesoTimeoutId = null; 
  }
}

function startPexesoGame(pairCount) {
  stopPexesoTimeout(); // Zastavení případného běžícího časovače
  isCampaignMinigame = false;
  pexesoPairCount = pairCount; 
  selectedGame = "PEXESO";
  const vItems = (typeof getGameVocabItems === "function") ? getGameVocabItems(Math.max(12, pairCount * 2)) : getVocabItems();
  const count = Math.min(pexesoPairCount, vItems.length);
  const shuffled = [...vItems].sort(() => Math.random() - 0.5).slice(0, count);
  initPexesoBoard(shuffled);
}

function startPexesoFromAdaptiveBatch() {
  stopPexesoTimeout();
  isCampaignMinigame = false;
  pexesoPairCount = 6;
  selectedGame = "PEXESO";
  const vItems = getVocabItems();
  const batchWords = (typeof isAdaptiveBatchMode !== 'undefined' && isAdaptiveBatchMode && adaptiveBatchIndices.length > 0)
    ? adaptiveBatchIndices.map(i => vItems[i]).filter(Boolean)
    : vItems;
  const shuffled = [...batchWords].sort(() => Math.random() - 0.5).slice(0, pexesoPairCount);
  initPexesoBoard(shuffled);
}

function startCampaignPexeso() {
  isCampaignMinigame = true;
  pexesoPairCount = 8;
  selectedGame = "PEXESO";
  let uniquePool = [];
  let seen = new Set();
  for (let w of campaignMinigamePool) {
    if (!seen.has(w.question)) {
      seen.add(w.question);
      uniquePool.push(w);
    }
  }
  let shuffled = uniquePool.sort(() => Math.random() - 0.5).slice(0, pexesoPairCount);
  initPexesoBoard(shuffled);
}

function initPexesoBoard(words) {
  pexesoCards = [];
  pexesoLastCoins = 0;
  words.forEach((w, idx) => {
    pexesoCards.push({ wordIdx: idx, text: w.question, isForeign: true });
    pexesoCards.push({ wordIdx: idx, text: cleanCzechTranslation(w.answer), isForeign: false });
  });
  pexesoCards.sort(() => Math.random() - 0.5);
  pexesoFlipped = []; 
  pexesoMatched = []; 
  pexesoLocked = false; 
  pexesoAttempts = 0;
  setScreen("PLAYING");
}

function clickPexesoCard(idx) {
  if (pexesoLocked || pexesoFlipped.includes(idx) || pexesoMatched.includes(pexesoCards[idx].wordIdx)) return;
  pexesoFlipped.push(idx);
  if (isAutoTTS && pexesoCards[idx].isForeign) speakWord(pexesoCards[idx].text, selectedSubject);
  renderActiveGame();
  
  if (pexesoFlipped.length === 2) {
    pexesoAttempts++;
    const [c1, c2] = [pexesoCards[pexesoFlipped[0]], pexesoCards[pexesoFlipped[1]]];
    if (c1.wordIdx === c2.wordIdx) {
      sndOk(); 
      pexesoMatched.push(c1.wordIdx); 
      pexesoFlipped = [];
      if (pexesoMatched.length === (pexesoCards.length / 2)) {
     sndFanfare();
     if (!isCampaignMinigame) {
       addReward(2, selectedGroupKey);
       const pairs = pexesoCards.length / 2;
       pexesoLastCoins = pairs >= 6 ? (pexesoAttempts <= pairs * 2 ? 3 : 2) : (pexesoAttempts <= pairs * 2 ? 2 : 1);
       if (typeof currentUser !== "undefined" && currentUser && typeof addCoins === "function") {
         addCoins(currentUser.name, pexesoLastCoins);
       }
     }
   }
      renderActiveGame();
     } else {
      sndErr(); 
      pexesoLocked = true;
      // ZDE JE ZMĚNA: Přidáno "pexesoTimeoutId = "
      pexesoTimeoutId = setTimeout(() => { 
        pexesoFlipped = []; 
        pexesoLocked = false; 
        renderActiveGame(); 
      }, 900);
    }
  }
}
