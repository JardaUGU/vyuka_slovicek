// ==========================================
// KAMPAŇ (SPIRÁLA), CHYTRÝ TRÉNINK A MINIHRY
// ==========================================
let cmpQueue = [];
let cmpIdx = 0;
let cmpHearts = 5;
let cmpState = 'PLAYING';
let cmpChosenOpt = null;

let cmpMistakes = [];
let cmpSummaryShown = false;

let isCampaignMinigame = false;
let campaignMinigameCoins = 0;
let campaignMinigamePool = [];

let cmpCapOneLevelPerSession = false;
let cmpSessionAdvanced = new Set();

window.lessonSession = { active: false };

function initLessonSession(modeLabel, totalTasks) {
  window.lessonSession = {
    active: true,
    title: selectedGroupKey || selectedSubject || "Lekce",
    mode: modeLabel,
    startTimeMs: Date.now(),
    xpEarned: 0,
    coinsEarned: 0,
    coinsSpent: 0,
    lessonTotalTasks: totalTasks || 0,
    lessonAttempts: 0,
    lessonCorrect: 0,
    lessonMistakes: 0,
    heartsLeft: 5
  };
}

function advanceCmpMastery(question, dir, step = 1) {
  const advKey = `${question}:::${dir}`;
  if (cmpCapOneLevelPerSession) {
    if (cmpSessionAdvanced.has(advKey)) return;
    cmpSessionAdvanced.add(advKey);
    step = 1;
  }
  const cur = getSavedMastery(question, dir);
  if (cur < 2) {
    saveWordMasteryToGoogle(question, Math.min(2, cur + step), dir);
  }
}

function isLongSentenceItem(questionStr) {
  const cleanQ = String(questionStr || '').replace(/\s*\([^)]*\)/g, '').trim();
  const wordCount = cleanQ.split(/\s+/).filter(Boolean).length;
  return wordCount > 3 || cleanQ.length > 22 || (/[.?!]$/.test(cleanQ) && wordCount >= 3);
}

function generateMathDistractors(correctStr, fallbackPool) {
  const s = String(correctStr).trim();
  const distractors = new Set();

  const fracMatch = s.match(/(\[?)(\d+)\s*\/\s*(\d+)(\]?)/);
  if (fracMatch) {
    let n = parseInt(fracMatch[2], 10);
    let d = parseInt(fracMatch[3], 10);
    const deltas = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [1, 1], [-1, 1]];
    for (let [dn, dd] of deltas) {
      let nn = Math.max(1, n + dn);
      let nd = Math.max(2, d + dd);
      if (nn === n && nd === d) continue;
      let fake = s.replace(fracMatch[0], `${fracMatch[1]}${nn}/${nd}${fracMatch[4]}`);
      if (fake !== s) distractors.add(fake);
      if (distractors.size >= 3) break;
    }
  }

  const numMatch = s.match(/-?\d+([.,]\d+)?/);
  if (distractors.size < 3 && numMatch) {
    const rawNum = numMatch[0];
    const hasComma = rawNum.includes(',');
    const isFloat = rawNum.includes('.') || hasComma;
    const val = parseFloat(rawNum.replace(',', '.'));

    let tries = 0;
    while (distractors.size < 3 && tries < 30) {
      tries++;
      let step = isFloat ? (Math.floor(Math.random() * 5) + 1) * 0.5 : (Math.floor(Math.random() * 5) + 1);
      if (Math.abs(val) >= 50 && !isFloat) step *= (Math.random() > 0.5 ? 10 : 2);
      let fakeVal = val + (Math.random() > 0.5 ? step : -step);
      if (val >= 0 && fakeVal < 0) fakeVal = val + step + tries;

      let fakeNumStr = isFloat ? fakeVal.toFixed(rawNum.split(/[.,]/)[1].length) : String(Math.round(fakeVal));
      if (hasComma) fakeNumStr = fakeNumStr.replace('.', ',');

      let fakeFull = s.replace(rawNum, fakeNumStr);
      if (fakeFull !== s) distractors.add(fakeFull);
    }
  }

  for (let item of fallbackPool) {
    if (distractors.size >= 3) break;
    if (item !== s) distractors.add(item);
  }
  while (distractors.size < 3) distractors.add(s + " ?");

  return Array.from(distractors).slice(0, 3);
}

function buildSmartQuizOptions(task, allSubjectItems, currentGroupItems, isOut) {
  const correctAns = isOut ? task.data.question : cleanCzechTranslation(task.data.answer);

  if (Array.isArray(task.data.options) && task.data.options.length > 0) {
    const manual = [...new Set(task.data.options.map(s => String(s).trim()).filter(Boolean))];
    if (!manual.includes(correctAns)) manual.unshift(correctAns);
    return manual.slice(0, 4).sort(() => Math.random() - 0.5);
  }

  const vAll = (allSubjectItems || []).filter(i => i.type === "SLOVO");
  const vLocal = (currentGroupItems || []).filter(i => i.type === "SLOVO");

  if (selectedSubject === "Matematika") {
    let fallbackPool = [...new Set(vLocal.map(i => isOut ? i.question : cleanCzechTranslation(i.answer)))].filter(a => a !== correctAns);
    if (fallbackPool.length < 3) {
      const extra = [...new Set(vAll.map(i => isOut ? i.question : cleanCzechTranslation(i.answer)))].filter(a => a !== correctAns);
      fallbackPool = [...new Set([...fallbackPool, ...extra])];
    }
    const falsePool = generateMathDistractors(correctAns, fallbackPool);
    return [correctAns, ...falsePool.slice(0, 3)].sort(() => Math.random() - 0.5);
  }

  const stripParens = s => String(s || '').replace(/\s*\([^)]*\)/g, '').trim();
  const isSentenceItem = (it) => {
    const q = stripParens(it.question);
    const a = stripParens(it.answer);
    return /[.?!]$/.test(q) || /[.?!]$/.test(a) || q.split(/\s+/).length >= 4 || a.split(/\s+/).length >= 4;
  };

  const targetIsSentence = isSentenceItem(task.data);
  const targetLesson = task.data.lesson || "";
  const targetTopic = (task.data.topic || "").toLowerCase().trim();
  const targetQClean = stripParens(task.data.question).toLowerCase();
  const targetAClean = stripParens(task.data.answer).toLowerCase();
  const hasArticle = /^(der|die|das|ein|eine|a|an|the)\s+/i.test(targetQClean);

  const tokenize = s => s.toLowerCase().replace(/[.?!,;:"„“]/g, '').split(/\s+/).filter(Boolean);
  const targetWordsQ = new Set(tokenize(targetQClean));
  const targetWordsA = new Set(tokenize(targetAClean));

  let sameTypePool = vLocal.filter(i => isSentenceItem(i) === targetIsSentence);
  if (sameTypePool.length < 6) {
    sameTypePool = [...sameTypePool, ...vAll.filter(i => isSentenceItem(i) === targetIsSentence)];
  }
  if (sameTypePool.length < 4) {
    sameTypePool = vAll.length >= 4 ? vAll : vLocal;
  }

  const seenAns = new Set([correctAns]);
  const scored = [];

  for (const cand of sameTypePool) {
    const ansText = isOut ? cand.question : cleanCzechTranslation(cand.answer);
    if (!ansText || seenAns.has(ansText)) continue;
    seenAns.add(ansText);

    let score = 0;
    const candTopic = (cand.topic || "").toLowerCase().trim();
    const candQClean = stripParens(cand.question).toLowerCase();
    const candAClean = stripParens(cand.answer).toLowerCase();

    if (cand.lesson === targetLesson) score += 25;
    if (targetTopic && candTopic === targetTopic) score += 100;
    else if (targetTopic && candTopic) {
      const tBase = targetTopic.split(':')[0].trim();
      const cBase = candTopic.split(':')[0].trim();
      if (tBase && cBase && (candTopic.includes(tBase) || targetTopic.includes(cBase))) score += 45;
    }

    if (targetIsSentence) {
      const candWordsQ = tokenize(candQClean);
      const candWordsA = tokenize(candAClean);
      let overlap = 0;
      candWordsQ.forEach(w => { if (targetWordsQ.has(w)) overlap += 18; });
      candWordsA.forEach(w => { if (targetWordsA.has(w)) overlap += 15; });
      score += Math.min(90, overlap);

      const lenDiff = Math.abs(candWordsQ.length - targetWordsQ.length);
      score -= lenDiff * 6;
      if (/\?$/.test(targetQClean) === /\?$/.test(candQClean)) score += 12;
    } else {
      const candHasArt = /^(der|die|das|ein|eine|a|an|the)\s+/i.test(candQClean);
      if (hasArticle === candHasArt) score += 40;
      const lenDiff = Math.abs(candQClean.length - targetQClean.length);
      score -= lenDiff;
    }

    score += Math.random() * 14;
    scored.push({ ans: ansText, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const falsePool = scored.slice(0, 3).map(x => x.ans);
  while (falsePool.length < 3) falsePool.push("...");

  return [correctAns, ...falsePool].sort(() => Math.random() - 0.5);
}

// ==========================================
// CHYTRÝ TRÉNINK PRO BĚŽNÉ LEKCE (MIX)
// ==========================================
function assignHardScrambles(queue) {
  const scrambleTasks = queue.filter(t => t.type === 'SCRAMBLE' && t.data && t.data.question);
  const eligible = scrambleTasks.filter(t => {
    const raw = t.data.question.replace(/\s*\([^)]*\)/g, '').trim();
    const isWM = (raw.split(/\s+/).length >= 3 || raw.length > 15);
    const letterRaw = raw.replace(/[.?!]+$/g, '').trim();
    const toks = isWM ? (raw.includes('-') ? raw.split('-').map(s => s.trim()) : raw.split(/\s+/)) : getGraphemes(letterRaw);
    return toks.length >= 2;
  });
  if (eligible.length === 0) return;

  const hardCount = eligible.length === 1
    ? 1
    : Math.max(Math.floor(eligible.length / 2) + 1, Math.ceil(eligible.length * 0.7));

  const sorted = [...eligible].sort((a, b) => {
    const sa = getSavedMastery(a.data.question, 'DIR_IN') + getSavedMastery(a.data.question, 'DIR_OUT');
    const sb = getSavedMastery(b.data.question, 'DIR_IN') + getSavedMastery(b.data.question, 'DIR_OUT');
    if ((sa > 0) !== (sb > 0)) return sb - sa;
    return Math.random() - 0.5;
  });
  sorted.slice(0, hardCount).forEach(t => { t.isHard = true; });
}

function removeCmpScramblePlaced(pIdx) {
  if (cmpState !== 'PLAYING') return;
  const task = cmpQueue[cmpIdx];
  if (!task || !task.isHard) return;
  const origIdx = task.hardPlacedIds[pIdx];
  if (origIdx !== undefined && task.tiles[origIdx]) task.tiles[origIdx].used = false;
  task.placed.splice(pIdx, 1);
  task.hardPlacedIds.splice(pIdx, 1);
  renderActiveGame();
}

function clearCmpScramblePlaced() {
  if (cmpState !== 'PLAYING') return;
  const task = cmpQueue[cmpIdx];
  if (!task || !task.isHard) return;
  task.placed = [];
  task.hardPlacedIds = [];
  task.tiles.forEach(t => { t.used = false; });
  renderActiveGame();
}

function checkCmpHardScramble() {
  if (cmpState !== 'PLAYING') return;
  const task = cmpQueue[cmpIdx];
  if (!task || !task.isHard || task.placed.length === 0) return;

  const isCorrect = (task.placed.length === task.tokens.length) && task.placed.every((t, i) => t === task.tokens[i]);
  cmpState = 'EVAL';

  if (window.lessonSession && window.lessonSession.active) {
    window.lessonSession.lessonAttempts++;
    if (isCorrect) window.lessonSession.lessonCorrect++;
    else window.lessonSession.lessonMistakes++;
  }

  if (isCorrect) {
    sndOk(false);
    if (typeof addReward === "function") addReward(1, "Trénink: " + selectedGroupKey);
    const isLong = isLongSentenceItem(task.data.question);
    const step = isLong ? 2 : 1;
    advanceCmpMastery(task.data.question, 'DIR_IN', step);
    advanceCmpMastery(task.data.question, 'DIR_OUT', step);
  } else {
    sndErr();
    task.hadMistake = true;
    cmpHearts = Math.max(0, cmpHearts - 1);
    if (task.data && !cmpMistakes.some(m => m.question === task.data.question)) {
      cmpMistakes.push(task.data);
    }
    let newTask = {
      type: 'SCRAMBLE', data: task.data, tokens: task.tokens, isWordMode: task.isWordMode,
      hadMistake: false, wave: task.wave, isHard: false, hardPlacedIds: []
    };
    newTask.tiles = task.tokens.map((t, i) => ({ text: t, used: false, id: i })).sort(() => Math.random() - 0.5);
    newTask.placed = [];
    requeueFailedTask(newTask);
  }

  if (typeof isAutoTTS !== "undefined" && isAutoTTS) {
    speakWord(task.data.question, selectedSubject);
  }
  renderActiveGame();
}

function startSmartMix() {
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  if (typeof stopSnakeLoop === "function") stopSnakeLoop();
  if (typeof stopTargetTimer === "function") stopTargetTimer();

  cmpCapOneLevelPerSession = false;
  cmpSessionAdvanced = new Set();

  const allItems = [...(activeItems || [])];
  if (allItems.length === 0) return;

  const userG = currentUser ? (parseInt(currentUser.grade) || 2) : 2;
  const allSubjectItems = (typeof appData !== 'undefined' && Array.isArray(appData.items))
    ? appData.items.filter(it => it.subject === selectedSubject && isItemAllowedForGrade(it, userG))
    : allItems;

  const trainableItems = allItems.filter(it => it.type === "SLOVO" || it.type === "KVIZ");
  if (trainableItems.length === 0) return;

  const getItemScore = (it) => {
    if (it.type === "SLOVO") {
      return getSavedMastery(it.question, 'DIR_IN') + getSavedMastery(it.question, 'DIR_OUT');
    }
    return getSavedMastery(it.question, 'DIR_OUT') * 2;
  };

  let unmastered = trainableItems.filter(it => getItemScore(it) < 4);
  let mastered = trainableItems.filter(it => getItemScore(it) >= 4);

  const poolLimit = (selectedGroupKey && selectedGroupKey.startsWith("Mix (")) ? 12 : 10;
  let wavePool = [];
  if (unmastered.length > 0) {
    unmastered.sort((a, b) => {
      const sa = getItemScore(a), sb = getItemScore(b);
      if (sa !== sb) return sa - sb;
      return Math.random() - 0.5;
    });
    const fillers = [...mastered].sort(() => Math.random() - 0.5);
    wavePool = [...unmastered, ...fillers].slice(0, poolLimit);
  } else {
    wavePool = [...trainableItems].sort(() => Math.random() - 0.5).slice(0, poolLimit);
    wavePool.forEach(it => {
      saveWordMasteryToGoogle(it.question, 0, 'DIR_OUT');
      if (it.type === "SLOVO") saveWordMasteryToGoogle(it.question, 0, 'DIR_IN');
    });
  }

  let wave1 = [];
  let wave2 = [];
  let wave3 = [];

  wavePool.forEach(it => {
    if (it.type === "KVIZ") {
      wave1.push({ type: 'KVIZ', data: it, wave: 1 });
    } else if (it.type === "SLOVO") {
      if (selectedSubject === "Matematika") {
        wave1.push({ type: 'QUIZ_IN', data: it, wave: 1 });
      } else {
        const mIn = getSavedMastery(it.question, 'DIR_IN');
        const mOut = getSavedMastery(it.question, 'DIR_OUT');
        const isLong = isLongSentenceItem(it.question);

        if (mIn === 0 || mIn < 2 || mOut >= 2) {
          wave1.push({ type: 'QUIZ_IN', data: it, wave: 1 });
        }
        if (!isLong && (mOut < 2 || mIn >= 2)) {
          wave2.push({ type: 'QUIZ_OUT', data: it, wave: 2 });
        }

        // Skládání přeskočíme u jednopísmenných karet (např. „Д“ nebo „Д д“ v azbuce),
        // aby se skládala jen skutečná slova a věty alespoň od 2 znaků
        const cleanQ = it.question.replace(/\s*\([^)]*\)/g, '').trim();
        const isSingleCharExercise = cleanQ.split(/\s+/).every(part => getGraphemes(part).length <= 1);
        if (cleanQ.replace(/[.?!,\s]+/g, '').length >= 2 && !isSingleCharExercise) {
          wave3.push({ type: 'SCRAMBLE', data: it, wave: 3 });
        }
      }
    }
  });

  wave1.sort(() => Math.random() - 0.5);
  wave2.sort(() => Math.random() - 0.5);
  wave3.sort(() => Math.random() - 0.5);

  const secureWaveTransition = (prevWave, nextWave) => {
    if (prevWave.length > 0 && nextWave.length > 1) {
      const lastQuestion = prevWave[prevWave.length - 1].data.question;
      if (nextWave[0].data.question === lastQuestion) {
        for (let i = 1; i < nextWave.length; i++) {
          if (nextWave[i].data.question !== lastQuestion) {
            let temp = nextWave[0];
            nextWave[0] = nextWave[i];
            nextWave[i] = temp;
            break;
          }
        }
      }
    }
  };

  secureWaveTransition(wave1, wave2);
  const activePrevWave = wave2.length > 0 ? wave2 : wave1;
  secureWaveTransition(activePrevWave, wave3);

  let q = [...wave1, ...wave2, ...wave3];
  if (q.length > 35) q = q.slice(0, 35);

  const vItemsOnly = allItems.filter(i => i.type === "SLOVO");
  assignHardScrambles(q);
  q.forEach(task => {
    if (task.type === 'QUIZ_OUT' || task.type === 'QUIZ_IN') {
      const isOut = task.type === 'QUIZ_OUT';
      const correctAns = isOut ? task.data.question : cleanCzechTranslation(task.data.answer);

      task.opts = buildSmartQuizOptions(task, allSubjectItems, allItems, isOut);
      task.correctAns = correctAns;

      let rawPrompt = isOut ? cleanCzechTranslation(task.data.answer) : task.data.question;
      task.prompt = typeof formatPromptText === 'function' ? formatPromptText(rawPrompt) : rawPrompt;

      if (task.type === 'QUIZ_IN' && selectedSubject !== "Matematika" && typeof isAutoTTS !== "undefined" && isAutoTTS && getTargetLang(selectedSubject) !== 'cs-CZ') {
        if (Math.random() < 0.35) task.isAudioOnly = true;
      }

    } else if (task.type === 'SCRAMBLE') {
      const raw = task.data.question.replace(/\s*\([^)]*\)/g, '').trim();
      const isWordMode = (raw.split(/\s+/).length >= 3 || raw.length > 15);
      const letterRaw = raw.replace(/[.?!]+$/g, '').trim();
      const tokens = isWordMode ? (raw.includes('-') ? raw.split('-').map(s => s.trim()) : raw.split(/\s+/)) : getGraphemes(letterRaw);
      const distractors = (task.isHard && typeof buildScrambleDistractors === "function")
        ? buildScrambleDistractors(tokens, isWordMode, task.data.question, vItemsOnly, selectedSubject)
        : [];
      task.tokens = tokens;
      task.tiles = [...tokens, ...distractors].map((t, i) => ({ text: t, used: false, id: i })).sort(() => Math.random() - 0.5);
      task.placed = []; task.hardPlacedIds = []; task.isWordMode = isWordMode; task.hadMistake = false;
    } else if (task.type === 'KVIZ') {
      task.opts = task.data.options; task.correctAns = task.data.answer; task.prompt = formatPromptText(task.data.question);
    }
  });

  cmpQueue = q; cmpIdx = 0; cmpHearts = 5; cmpState = 'PLAYING'; cmpChosenOpt = null; isCampaignMinigame = false;
  cmpMistakes = []; cmpSummaryShown = false;
  initLessonSession("Chytrý trénink", q.length);
  selectedGame = 'CAMPAIGN';
  setScreen('PLAYING');
  if (typeof isAutoTTS !== "undefined" && isAutoTTS && cmpQueue[0] && cmpQueue[0].type === 'QUIZ_IN') {
    speakWord(cmpQueue[0].data.question, selectedSubject);
  }
}

function startCampaign() {
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  if (typeof stopSnakeLoop === "function") stopSnakeLoop();
  if (typeof stopTargetTimer === "function") stopTargetTimer();

  cmpCapOneLevelPerSession = true;
  cmpSessionAdvanced = new Set();

  let q = [];
  let allVItems = getVocabItems();
  let allQItems = getQuizItems();

  const subjNorm = selectedSubject.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
  let userMinLvl = 1;
  if (currentUser && currentUser.startLevels) {
    for (let k in currentUser.startLevels) {
      if (subjNorm.includes(k) || k.includes(subjNorm)) {
        userMinLvl = Number(currentUser.startLevels[k]) || 1;
        break;
      }
    }
  }

  const allLessonsSorted = [...new Set(allVItems.map(it => it.lesson))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );
  let startLessonIdx = 0;
  for (let i = 0; i < allLessonsSorted.length; i++) {
    let num = parseInt(allLessonsSorted[i].replace(/\D/g, '')) || 1;
    if (num <= userMinLvl) startLessonIdx = i;
  }
  const curLessonIdx = allLessonsSorted.indexOf(selectedGroupKey);
  const olderLessonNames = (curLessonIdx > startLessonIdx)
    ? allLessonsSorted.slice(startLessonIdx, curLessonIdx)
    : [];

  let currentVItems = allVItems.filter(it => it.lesson === selectedGroupKey);
  let olderVItems = allVItems.filter(it => olderLessonNames.includes(it.lesson));
  let currentQItems = allQItems.filter(it => it.lesson === selectedGroupKey);
  let olderQItems = allQItems.filter(it => olderLessonNames.includes(it.lesson));

  let qRevision = []; let qNewPassive = []; let qNewActive = []; let qGrammar = []; let qSentences = [];

  let unmasteredOlderTasks = [];
  for (let lName of olderLessonNames) {
    if (unmasteredOlderTasks.length >= 10) break;

    const lWords = olderVItems.filter(it => it.lesson === lName);
    const lQuizzes = olderQItems.filter(it => it.lesson === lName);

    for (let it of lWords) {
      if (unmasteredOlderTasks.length >= 10) break;
      const mIn = getSavedMastery(it.question, 'DIR_IN');
      const mOut = getSavedMastery(it.question, 'DIR_OUT');
      if (mIn < 2 || mOut < 2) {
        const isLong = isLongSentenceItem(it.question);
        let taskType = 'QUIZ_IN';
        if (mIn === 0) {
          taskType = 'QUIZ_IN';
        } else if (mOut < 2 && mIn >= 2) {
          taskType = isLong ? 'SCRAMBLE' : (Math.random() < 0.5 ? 'QUIZ_OUT' : 'SCRAMBLE');
        } else if (mIn < 2 && mOut >= 2) {
          taskType = 'QUIZ_IN';
        } else {
          taskType = Math.random() < 0.5 ? 'QUIZ_IN' : 'QUIZ_OUT';
        }
        unmasteredOlderTasks.push({ type: taskType, data: it, wave: 1 });
      }
    }

    for (let qIt of lQuizzes) {
      if (unmasteredOlderTasks.length >= 10) break;
      if (getSavedMastery(qIt.question, 'DIR_OUT') < 2) {
        unmasteredOlderTasks.push({ type: 'KVIZ', data: qIt, wave: 1 });
      }
    }
  }

  if (unmasteredOlderTasks.length > 0) {
    qRevision = unmasteredOlderTasks;
  } else if (olderVItems.length > 0) {
    let shuffledOlder = [...olderVItems].sort(() => Math.random() - 0.5).slice(0, 4);
    shuffledOlder.forEach(it => {
      if (isLongSentenceItem(it.question)) {
        qRevision.push({ type: 'SCRAMBLE', data: it, wave: 1 });
      } else {
        qRevision.push({ type: 'QUIZ_IN', data: it, wave: 1 });
      }
    });
  }

  let unmasteredVItems = currentVItems.filter(it =>
    getSavedMastery(it.question, 'DIR_IN') < 2 || getSavedMastery(it.question, 'DIR_OUT') < 2
  );

  unmasteredVItems.sort((a, b) => {
    const scoreA = getSavedMastery(a.question, 'DIR_IN') + getSavedMastery(a.question, 'DIR_OUT');
    const scoreB = getSavedMastery(b.question, 'DIR_IN') + getSavedMastery(b.question, 'DIR_OUT');
    if (scoreA !== scoreB) return scoreA - scoreB;
    return Math.random() - 0.5;
  });

  let targetVItems = [...unmasteredVItems];
  if (targetVItems.length < 11) {
    let masteredVItems = currentVItems.filter(it => !unmasteredVItems.includes(it)).sort(() => Math.random() - 0.5);
    targetVItems = [...targetVItems, ...masteredVItems];
  }
  targetVItems = targetVItems.slice(0, 11);

  targetVItems.forEach(it => {
    const mIn = getSavedMastery(it.question, 'DIR_IN');
    const mOut = getSavedMastery(it.question, 'DIR_OUT');
    const forceTest = (mIn === 2 && mOut === 2);
    const isLong = isLongSentenceItem(it.question);

    if (mIn < 2 || forceTest) qNewPassive.push({ type: 'QUIZ_IN', data: it, wave: 1 });
    if (!isLong && (mOut < 2 || forceTest)) qNewActive.push({ type: 'QUIZ_OUT', data: it, wave: 2 });
    qSentences.push({ type: 'SCRAMBLE', data: it, wave: 3 });
  });

  const sortedQuizzes = [...currentQItems].sort((a, b) => {
    const ma = getSavedMastery(a.question, 'DIR_OUT');
    const mb = getSavedMastery(b.question, 'DIR_OUT');
    if (ma !== mb) return ma - mb;
    return Math.random() - 0.5;
  }).slice(0, 8);
  sortedQuizzes.forEach(it => qGrammar.push({ type: 'KVIZ', data: it, wave: 2 }));

  qRevision.sort(() => Math.random() - 0.5); qNewPassive.sort(() => Math.random() - 0.5);
  qNewActive.sort(() => Math.random() - 0.5); qGrammar.sort(() => Math.random() - 0.5); qSentences.sort(() => Math.random() - 0.5);

  q = [...qRevision, ...qNewPassive, ...qNewActive, ...qGrammar, ...qSentences];
  if (q.length > 55) q = q.slice(0, 55);
  assignHardScrambles(q);

  const localItemsForCmp = [...currentVItems, ...olderVItems];
  q.forEach(task => {
    if (task.type === 'QUIZ_OUT' || task.type === 'QUIZ_IN') {
      const isOut = task.type === 'QUIZ_OUT';
      const correctAns = isOut ? task.data.question : cleanCzechTranslation(task.data.answer);

      task.opts = buildSmartQuizOptions(task, allVItems, localItemsForCmp, isOut);
      task.correctAns = correctAns;
      task.prompt = isOut ? cleanCzechTranslation(task.data.answer) : task.data.question;

      if (task.type === 'QUIZ_IN' && selectedSubject !== "Matematika" && typeof isAutoTTS !== "undefined" && isAutoTTS && getTargetLang(selectedSubject) !== 'cs-CZ') {
        if (Math.random() < 0.35) task.isAudioOnly = true;
      }

    } else if (task.type === 'SCRAMBLE') {
      const raw = task.data.question.replace(/\s*\([^)]*\)/g, '').trim();
      const isWordMode = (raw.split(/\s+/).length >= 3 || raw.length > 15);
      const letterRaw = raw.replace(/[.?!]+$/g, '').trim();
      const tokens = isWordMode ? (raw.includes('-') ? raw.split('-').map(s => s.trim()) : raw.split(/\s+/)) : getGraphemes(letterRaw);
      const distractors = (task.isHard && typeof buildScrambleDistractors === "function")
        ? buildScrambleDistractors(tokens, isWordMode, task.data.question, allVItems, selectedSubject)
        : [];
      task.tokens = tokens;
      task.tiles = [...tokens, ...distractors].map((t, i) => ({ text: t, used: false, id: i })).sort(() => Math.random() - 0.5);
      task.placed = []; task.hardPlacedIds = []; task.isWordMode = isWordMode; task.hadMistake = false;
    } else if (task.type === 'KVIZ') {
      task.opts = task.data.options; task.correctAns = task.data.answer; task.prompt = formatPromptText(task.data.question);
    }
  });

  cmpQueue = q; cmpIdx = 0; cmpHearts = 5; cmpState = 'PLAYING'; cmpChosenOpt = null; isCampaignMinigame = false;
  cmpMistakes = []; cmpSummaryShown = false;
  initLessonSession("Chytrý trénink", q.length);
  selectedGame = 'CAMPAIGN'; setScreen('PLAYING');
  if (typeof isAutoTTS !== "undefined" && isAutoTTS && cmpQueue[0] && cmpQueue[0].type === 'QUIZ_IN') {
    speakWord(cmpQueue[0].data.question, selectedSubject);
  }
}

function clickCmpQuizOpt(optOrIdx) {
  if (cmpState !== 'PLAYING') return;
  const task = cmpQueue[cmpIdx];
  if (!task) return;
  const opt = (typeof optOrIdx === 'number' && Array.isArray(task.opts)) ? task.opts[optOrIdx] : optOrIdx;
  cmpChosenOpt = opt; cmpState = 'EVAL';

  if (window.lessonSession && window.lessonSession.active) {
    window.lessonSession.lessonAttempts++;
    if (opt === task.correctAns) window.lessonSession.lessonCorrect++;
    else window.lessonSession.lessonMistakes++;
  }

  if (opt === task.correctAns) {
    sndOk(false);
    if (typeof addReward === "function") addReward(1, "Trénink: " + selectedGroupKey);
    if (task.type === 'QUIZ_OUT' || task.type === 'QUIZ_IN' || task.type === 'KVIZ') {
      const dir = (task.type === 'QUIZ_OUT' || task.type === 'KVIZ') ? 'DIR_OUT' : 'DIR_IN';
      advanceCmpMastery(task.data.question, dir, 1);
    }
  } else {
    sndErr(); cmpHearts = Math.max(0, cmpHearts - 1);
    if (task.data && !cmpMistakes.some(m => m.question === task.data.question)) {
      cmpMistakes.push(task.data);
    }
    let newTask = JSON.parse(JSON.stringify(task));
    newTask.isAudioOnly = false;
    if (newTask.opts) newTask.opts.sort(() => Math.random() - 0.5);
    requeueFailedTask(newTask);

    if (task.type === 'QUIZ_OUT' || task.type === 'QUIZ_IN' || task.type === 'KVIZ') {
      const dir = (task.type === 'QUIZ_OUT' || task.type === 'KVIZ') ? 'DIR_OUT' : 'DIR_IN';
      const curM = getSavedMastery(task.data.question, dir);
      const newM = Math.max(0, curM - 1); // Sníží jen o 1 ★, neshodí zvládnuté slovo z 2 ★ na 0 ★
      saveWordMasteryToGoogle(task.data.question, newM, dir);
      cmpSessionAdvanced.delete(`${task.data.question}:::${dir}`);
    }
  }

  if (typeof isAutoTTS !== "undefined" && isAutoTTS && (task.type !== 'QUIZ_IN' || task.isAudioOnly)) {
    let toRead = task.type === 'KVIZ' ? task.data.question.replace(/___+/g, task.data.answer) : task.data.question;
    speakWord(toRead.replace(/[*_]/g, ''), selectedSubject);
  }
  renderActiveGame();
}

function requeueFailedTask(newTask) {
  if (!newTask.wave) {
    cmpQueue.push(newTask);
    return;
  }
  let insertIdx = cmpQueue.length;
  for (let i = cmpIdx + 1; i < cmpQueue.length; i++) {
    if ((cmpQueue[i].wave || 99) > newTask.wave) {
      insertIdx = i;
      break;
    }
  }
  cmpQueue.splice(insertIdx, 0, newTask);
}

function clickCmpScrambleTile(idx) {
  if (cmpState !== 'PLAYING') return;
  const task = cmpQueue[cmpIdx]; const tile = task.tiles[idx];

  if (tile.used || tile.isWrong) return;
  if (task.isHard) {
    sndOk(false);
    tile.used = true;
    task.placed.push(tile.text);
    task.hardPlacedIds.push(idx);
    renderActiveGame();
    return;
  }
  if (tile.text === task.tokens[task.placed.length]) {
    sndOk(false);
    tile.used = true;
    task.placed.push(tile.text);

    if (task.placed.length === task.tokens.length) {
      cmpState = 'EVAL';
      if (window.lessonSession && window.lessonSession.active) {
        window.lessonSession.lessonAttempts++;
        if (!task.hadMistake) window.lessonSession.lessonCorrect++;
        else window.lessonSession.lessonMistakes++;
      }
      if (isAutoTTS) speakWord(task.data.question, selectedSubject);
      if (!task.hadMistake) {
        if (typeof addReward === "function") addReward(1, "Trénink: " + selectedGroupKey);
        const isLong = isLongSentenceItem(task.data.question);
        const step = isLong ? 2 : 1;
        advanceCmpMastery(task.data.question, 'DIR_IN', step);
        advanceCmpMastery(task.data.question, 'DIR_OUT', step);
      }
    } else {
      const nextExpected = task.tokens[task.placed.length];
      task.tiles.forEach(t => {
        if (t.text === nextExpected) t.isWrong = false;
      });
    }
  } else {
    sndErr();
    tile.isWrong = true;

    if (!task.hadMistake) {
      cmpHearts = Math.max(0, cmpHearts - 1);
      task.hadMistake = true;
      if (task.data && !cmpMistakes.some(m => m.question === task.data.question)) {
        cmpMistakes.push(task.data);
      }
      let newTask = { type: 'SCRAMBLE', data: task.data, tokens: task.tokens, isWordMode: task.isWordMode, hadMistake: false, wave: task.wave };
      newTask.tiles = task.tokens.map((t, i) => ({ text: t, used: false, id: i })).sort(() => Math.random() - 0.5);
      newTask.placed = [];
      requeueFailedTask(newTask);
    }
  }
  renderActiveGame();
}

function nextCmpTask() {
  cmpIdx++; cmpState = 'PLAYING'; cmpChosenOpt = null; renderActiveGame();
  if (cmpIdx < cmpQueue.length && isAutoTTS && cmpQueue[cmpIdx].type === 'QUIZ_IN') {
    speakWord(cmpQueue[cmpIdx].data.question, selectedSubject);
  }
}

function launchCampaignMinigame() {
  let allVItems = getVocabItems();
  let singleWords = allVItems.filter(it => it.question.split(' ').length <= 2 && !it.question.includes('.'));
  let currentLvlNum = parseInt(selectedGroupKey.replace(/\D/g, '')) || 1;
  let currentSingle = singleWords.filter(it => it.lesson === selectedGroupKey);
  let olderSingle = singleWords.filter(it => {
    let itNum = parseInt(it.lesson.replace(/\D/g, '')) || 1;
    return it.lesson !== selectedGroupKey && itNum < currentLvlNum;
  }).sort(() => Math.random() - 0.5);

  campaignMinigamePool = [...currentSingle, ...olderSingle].slice(0, 30);
  const heartsFromLesson = cmpHearts;
  if (window.lessonSession && window.lessonSession.active) {
    window.lessonSession.heartsLeft = heartsFromLesson;
  }
  addReward(1, "Trénink: " + selectedGroupKey);
  isCampaignMinigame = true;
  campaignMinigameCoins = 0;

  if (campaignMinigamePool.length > 0 && campaignMinigamePool.length < 10) {
    let tempPool = [...campaignMinigamePool];
    while (campaignMinigamePool.length < 20) campaignMinigamePool.push(tempPool[Math.floor(Math.random() * tempPool.length)]);
  } else if (campaignMinigamePool.length === 0) {
    if (heartsFromLesson > 0) addCoins(currentUser.name, heartsFromLesson);
    finishCampaign(campaignMinigameCoins); return;
  }

  const cashOutNow = () => { if (heartsFromLesson > 0) addCoins(currentUser.name, heartsFromLesson); };

  const forcedPass = (typeof consumeCampaignMinigamePass === "function" && currentUser)
    ? consumeCampaignMinigamePass(currentUser.name)
    : "";
  if (forcedPass === "SNAKE" && typeof startCampaignSnake === "function") {
    startCampaignSnake(heartsFromLesson);
    return;
  }
  if (forcedPass === "PEXESO") {
    cashOutNow();
    startCampaignPexeso();
    return;
  }

  let r = Math.random();
  let isGerman = getTargetLang(selectedSubject).startsWith('de');
  let articlesCount = campaignMinigamePool.filter(it => /^(der|die|das)\s/i.test(it.question)).length;

  if (isGerman && articlesCount >= 8) {
    if (r < 0.20) { cashOutNow(); startCampaignArcade("ARTICLES"); }
    else if (r < 0.40) { cashOutNow(); startCampaignArcade("TRANSLATE"); }
    else if (r < 0.60) { cashOutNow(); startCampaignPexeso(); }
    else if (r < 0.80 && typeof startCampaignSnake === "function") startCampaignSnake(heartsFromLesson);
    else if (typeof startCampaignTarget === "function") { cashOutNow(); startCampaignTarget(); }
  } else {
    if (r < 0.25) { cashOutNow(); startCampaignArcade("TRANSLATE"); }
    else if (r < 0.50) { cashOutNow(); startCampaignPexeso(); }
    else if (r < 0.75 && typeof startCampaignSnake === "function") startCampaignSnake(heartsFromLesson);
    else if (typeof startCampaignTarget === "function") { cashOutNow(); startCampaignTarget(); }
  }
}

function finishCampaign(bonusCoins) {
  let minigameBonus = Number(bonusCoins) || 0;
  let totalCoins = minigameBonus;
  if (typeof snakeLessonHearts !== "undefined" && snakeLessonHearts > 0) {
    totalCoins += snakeLessonHearts;
    snakeLessonHearts = 0;
  }
  if (totalCoins > 0 && typeof currentUser !== "undefined" && currentUser && typeof addCoins === "function") {
    addCoins(currentUser.name, totalCoins);
  }

  let summary = null;
  if (window.lessonSession && window.lessonSession.active) {
    const s = window.lessonSession;
    const acc = s.lessonAttempts > 0 ? Math.round((s.lessonCorrect / s.lessonAttempts) * 100) : 100;
    const durationSec = Math.max(1, Math.round((Date.now() - s.startTimeMs) / 1000));

    let gameName = "";
    let gameDetail = "";
    let gameAcc = null;

    if (selectedGame === "PEXESO") {
      const pairs = Math.round(((typeof pexesoCards !== "undefined" ? pexesoCards.length : 0)) / 2);
      const att = typeof pexesoAttempts !== "undefined" ? pexesoAttempts : pairs;
      gameName = "🃏 Pexeso";
      gameAcc = att > 0 ? Math.min(100, Math.round((pairs / att) * 100)) : 100;
      gameDetail = `${pairs} dvojic na ${att} pokusů`;
    } else if (selectedGame === "TARGET") {
      const tot = typeof targetTotal !== "undefined" ? targetTotal : 0;
      const pen = typeof targetPenaltySec !== "undefined" ? targetPenaltySec : 0;
      const misses = Math.round(pen / 2);
      const tTime = typeof targetLastFinalTime !== "undefined" ? targetLastFinalTime : 0;
      gameName = "🎯 Střelba na terč";
      gameAcc = (tot + misses) > 0 ? Math.round((tot / (tot + misses)) * 100) : 100;
      gameDetail = `${tot} terčů za ${tTime} s (${misses} chyb)`;
    } else if (selectedGame === "ARCADE") {
      const sc = typeof arcadeScore !== "undefined" ? arcadeScore : 0;
      const lvl = typeof arcadeLevel !== "undefined" ? arcadeLevel : 1;
      const missed = Math.max(0, 3 - (typeof arcadeLives !== "undefined" ? arcadeLives : 0));
      gameName = "☄️ Padající slova";
      gameAcc = (sc + missed) > 0 ? Math.round((sc / (sc + missed)) * 100) : 100;
      gameDetail = `Sestřeleno ${sc} slov (LVL ${lvl})`;
    } else if (selectedGame === "SNAKE") {
      const sc = typeof snakeScore !== "undefined" ? snakeScore : 0;
      const len = (typeof snakeBody !== "undefined" && Array.isArray(snakeBody)) ? snakeBody.length : 3;
      gameName = "🐍 Had";
      gameDetail = `Splněno ${sc} slov · délka hada ${len}`;
    }

    summary = {
      title: s.title,
      mode: s.mode,
      durationSec: durationSec,
      xpEarned: s.xpEarned,
      coinsEarned: s.coinsEarned,
      coinsSpent: s.coinsSpent,
      heartsLeft: s.heartsLeft,
      lessonAttempts: s.lessonAttempts,
      lessonCorrect: s.lessonCorrect,
      lessonMistakes: s.lessonMistakes,
      lessonAccuracy: acc,
      gameName: gameName,
      gameDetail: gameDetail,
      gameAccuracy: gameAcc,
      minigameBonus: minigameBonus
    };
    window.lessonSession.active = false;
  }

  const sLow = (selectedSubject || "").toLowerCase();
  if (sLow.includes("cesta") || sLow.includes("postupn") || sLow.includes("inteligentn")) {
    setScreen("CAMPAIGN_HUB");
  } else {
    setScreen("SELECT_GAME");
  }

  if (summary && typeof showLessonSummaryModal === "function") {
    showLessonSummaryModal(summary);
  }
}
