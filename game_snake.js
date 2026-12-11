// ==========================================
// HRA HAD (LOGIKA)
// ==========================================

let snakeInterval = null;
let snakeGridSize = 17;
let snakeCellSize = 20;
let snakeBody = [];
let snakeDir = { x: 1, y: 0 };
let snakeNextDir = { x: 1, y: 0 };
let snakeLives = 3;
let snakeScore = 0;
let snakeLevel = 1;
let snakeSpeed = 220;
let snakeDeck = [];
let snakeCurrentWord = null;
let snakeTargetLetters = [];
let snakeCurrentIdx = 0;
let snakeFoods = [];
let snakeState = "PLAYING";
let snakeStatusMsg = "";
let snakeShieldLetters = 0;
let snakeTouchStartX = 0, snakeTouchStartY = 0;
let isSnakeWaitingForInput = true;
let snakeUsedBoosts = false;
let snakeLessonHearts = 0;

window.cashOutSnakeLessonHearts = function() {
  if (snakeLessonHearts > 0) {
    if (typeof currentUser !== "undefined" && currentUser && typeof addCoins === "function") {
      addCoins(currentUser.name, snakeLessonHearts);
    }
    snakeLessonHearts = 0;
  }
};

window.buySnakeLifeWithCoins = function(livesToAdd, cost, e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (typeof currentUser === "undefined" || !currentUser) return;
  const coins = getUserCoins(currentUser.name);
  if (coins < cost) { alert(`Potřebuješ ${cost} mincí!`); return; }
  addCoins(currentUser.name, -cost);
  snakeLives += livesToAdd;
  snakeUsedBoosts = true;
  if (snakeState === "GAMEOVER") snakeState = "EQUIP_PAUSE";
  if (typeof sndFanfare === "function") sndFanfare();
  if (typeof renderActiveGame === "function") renderActiveGame();
};

window.buySnakeLifeWithHearts = function(livesToAdd, cost, e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (snakeLessonHearts < cost) { alert(`Potřebuješ ${cost} ❤️ z lekce!`); return; }
  snakeLessonHearts -= cost;
  snakeLives += livesToAdd;
  snakeUsedBoosts = true;
  if (snakeState === "GAMEOVER") snakeState = "EQUIP_PAUSE";
  if (typeof sndFanfare === "function") sndFanfare();
  if (typeof renderActiveGame === "function") renderActiveGame();
};

window.buySnakeShieldWithCoins = function(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (typeof currentUser === "undefined" || !currentUser) return;
  const coins = getUserCoins(currentUser.name);
  if (coins < 1) { alert("Potřebuješ alespoň 1 minci!"); return; }
  if (snakeShieldLetters > 0) return;
  addCoins(currentUser.name, -1);
  snakeShieldLetters = 20;
  snakeUsedBoosts = true;
  if (typeof sndFanfare === "function") sndFanfare();
  if (typeof renderActiveGame === "function") renderActiveGame();
};

window.buySnakeShieldWithHearts = function(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (snakeLessonHearts < 1) { alert("Nemáš žádné ❤️ z lekce!"); return; }
  if (snakeShieldLetters > 0) return;
  snakeLessonHearts -= 1;
  snakeShieldLetters = 20;
  snakeUsedBoosts = true;
  if (typeof sndFanfare === "function") sndFanfare();
  if (typeof renderActiveGame === "function") renderActiveGame();
};

window.openSnakeEquipPause = function(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (snakeState === "GAMEOVER") return;
  isSnakeWaitingForInput = true;
  snakeState = "EQUIP_PAUSE";
  stopSnakeLoop();
  if (typeof renderActiveGame === "function") renderActiveGame();
};

window.resumeSnakeFromEquip = function(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (snakeLives <= 0) return;
  isSnakeWaitingForInput = true;
  snakeState = "WAITING";
  snakeStatusMsg = "Potáhni prstem nebo stiskni šipku pro START!";
  if (typeof renderActiveGame === "function") renderActiveGame();
  setTimeout(resizeSnakeCanvas, 10);
  runSnakeLoop();
};

function stopSnakeLoop() {
  if (snakeInterval) { clearInterval(snakeInterval); snakeInterval = null; }
}

function resizeSnakeCanvas() {
  const wrap = document.querySelector(".snake-canvas-wrap");
  const cvs = document.getElementById("snake-canvas");
  if (wrap && cvs) {
    const size = Math.max(260, wrap.clientWidth || 320);
    cvs.width = size;
    cvs.height = size;
    snakeCellSize = size / snakeGridSize;
    drawSnake();
  }
}

function startSnakeGame() {
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  stopSnakeLoop();
  if (typeof isCampaignMinigame !== "undefined") isCampaignMinigame = false;

  const snakeFilter = it => {
  let clean = it.question.replace(/\s*\([^)]*\)/g, '').replace(/\u0301/g, '').replace(/^(der|die|das|ein|eine|el|la|los|las|un|una)\s+/i, '').trim();
  return clean.split(/\s+/).length === 1 && clean.length >= 2 && clean.length <= 10 && !clean.includes('.');
};
  
snakeDeck = ((typeof getGameVocabItems === "function") ? getGameVocabItems(18, snakeFilter) : getVocabItems().filter(snakeFilter))
  .sort(() => Math.random() - 0.5);
  if (snakeDeck.length === 0) {
    alert("V této lekci nejsou žádná vhodná jednoslovná slovíčka pro hada.");
    return;
  }

  snakeLives = 3;
  snakeLessonHearts = 0;
  snakeScore = 0;
  snakeUsedBoosts = false;
  snakeLevel = 1;
  snakeSpeed = 220;
  snakeShieldLetters = 0;
  snakeState = "PRE_START";
  isSnakeWaitingForInput = true;
  selectedGame = "SNAKE";

  snakeBody = [
    { x: Math.floor(snakeGridSize / 2), y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 1, y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 2, y: Math.floor(snakeGridSize / 2) }
  ];
  snakeDir = { x: 1, y: 0 };
  snakeNextDir = { x: 1, y: 0 };
  snakeStatusMsg = "Potáhni prstem nebo stiskni šipku pro START!";

  setupNextSnakeWord();
  setScreen("PLAYING");
  runSnakeLoop();

  window.addEventListener('resize', resizeSnakeCanvas);
  setTimeout(() => {
    resizeSnakeCanvas();
    attachSnakeTouchHandlers();
  }, 50);
}
function snakeRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function startCampaignSnake(heartsFromLesson = 0) {
  if (typeof stopArcadeLoop === "function") stopArcadeLoop();
  stopSnakeLoop();
  isCampaignMinigame = true;

  snakeDeck = campaignMinigamePool.filter(it => {
    let clean = it.question.replace(/\s*\([^)]*\)/g, '').replace(/\u0301/g, '').replace(/^(der|die|das|ein|eine|el|la|los|las|un|una)\s+/i, '').trim();
    return clean.split(/\s+/).length === 1 && clean.length >= 2 && clean.length <= 10 && !clean.includes('.');
  }).sort(() => Math.random() - 0.5);

  if (snakeDeck.length === 0) {
    if (heartsFromLesson > 0 && typeof currentUser !== "undefined" && currentUser && typeof addCoins === "function") {
      addCoins(currentUser.name, heartsFromLesson);
    }
    if (typeof startCampaignPexeso === "function") startCampaignPexeso();
    return;
  }

  snakeLessonHearts = Number(heartsFromLesson) || 0;

  snakeLives = 3;
  snakeScore = 0;
  snakeUsedBoosts = false;
  snakeLevel = 1;
  snakeSpeed = 220;
  snakeShieldLetters = 0;
  snakeState = "PRE_START";
  isSnakeWaitingForInput = true;
  selectedGame = "SNAKE";

  snakeBody = [
    { x: Math.floor(snakeGridSize / 2), y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 1, y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 2, y: Math.floor(snakeGridSize / 2) }
  ];
  snakeDir = { x: 1, y: 0 };
  snakeNextDir = { x: 1, y: 0 };
  snakeStatusMsg = "Potáhni prstem nebo stiskni šipku pro START!";

  setupNextSnakeWord();
  setScreen("PLAYING");
  runSnakeLoop();

  window.addEventListener('resize', resizeSnakeCanvas);
  setTimeout(() => {
    resizeSnakeCanvas();
    attachSnakeTouchHandlers();
  }, 50);
}

function resetSnakeToCenter(msg) {
  snakeBody = [
    { x: Math.floor(snakeGridSize / 2), y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 1, y: Math.floor(snakeGridSize / 2) },
    { x: Math.floor(snakeGridSize / 2) - 2, y: Math.floor(snakeGridSize / 2) }
  ];
  snakeDir = { x: 1, y: 0 };
  snakeNextDir = { x: 1, y: 0 };
  isSnakeWaitingForInput = true;
  snakeState = "WAITING";
  snakeStatusMsg = msg;

  if (typeof renderActiveGame === "function") renderActiveGame();
  setTimeout(resizeSnakeCanvas, 10);
  runSnakeLoop();
}

function setupNextSnakeWord(isWordCompleted = false) {
  if (snakeDeck.length === 0) {
    const vItems = getVocabItems();
    snakeDeck = vItems.filter(it => {
      let clean = it.question.replace(/\s*\([^)]*\)/g, '').replace(/\u0301/g, '').replace(/^(der|die|das|ein|eine|el|la|los|las|un|una)\s+/i, '').trim();
      return clean.split(/\s+/).length === 1 && clean.length >= 2 && clean.length <= 10 && !clean.includes('.');
    }).sort(() => Math.random() - 0.5);
  }

  const rawItem = snakeDeck.pop();
  if (!rawItem) return;
  let cleanForeign = rawItem.question.replace(/\s*\([^)]*\)/g, '').replace(/\u0301/g, '').replace(/^(der|die|das|ein|eine|el|la|los|las|un|una)\s+/i, '').trim().toUpperCase();

  snakeCurrentWord = {
    raw: rawItem,
    czech: cleanCzechTranslation(rawItem.answer),
    foreign: rawItem.question,
    cleanForeign: cleanForeign
  };

  snakeTargetLetters = getGraphemes(cleanForeign);
  snakeCurrentIdx = 0;
  spawnSnakeFood();
  updateSnakeSlotsDisplay();

  const delay = isWordCompleted ? 800 : 50;
  setTimeout(() => {
    if (typeof isAutoTTS !== "undefined" && isAutoTTS && typeof speakWord === "function") {
      speakWord(snakeCurrentWord.foreign, typeof selectedSubject !== 'undefined' ? selectedSubject : '');
    }
  }, delay);
}

function spawnSnakeFood() {
  snakeFoods = [];
  const occupied = new Set();
  snakeBody.forEach(seg => occupied.add(`${seg.x},${seg.y}`));

  for (let i = snakeCurrentIdx; i < snakeTargetLetters.length; i++) {
    const ch = snakeTargetLetters[i];
    let pos = getRandomFreeGridPos(occupied);
    if (pos) {
      occupied.add(`${pos.x},${pos.y}`);
      snakeFoods.push({ x: pos.x, y: pos.y, char: ch, isTarget: (i === snakeCurrentIdx) });
    }
  }

  if (snakeLevel >= 2) {
    const distractorsCount = Math.min(3, snakeLevel - 1);
    const wordText = snakeCurrentWord ? snakeCurrentWord.cleanForeign : "";
    const subjLang = typeof getTargetLang === "function" ? getTargetLang(typeof selectedSubject !== "undefined" ? selectedSubject : "") : "";
    let alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (subjLang.startsWith("ru") || /[\u0400-\u04FF]/.test(wordText)) {
      alphabet = "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ";
    } else if (subjLang.startsWith("he") || /[\u0590-\u05FF]/.test(wordText)) {
      alphabet = "אבגדהוזחטיכלמנסעפצקרשת";
    }

    for (let d = 0; d < distractorsCount; d++) {
      let randChar = alphabet[Math.floor(Math.random() * alphabet.length)];
      let pos = getRandomFreeGridPos(occupied);
      if (pos) {
        occupied.add(`${pos.x},${pos.y}`);
        snakeFoods.push({ x: pos.x, y: pos.y, char: randChar, isTarget: false });
      }
    }
  }

  ensureTargetFoodsExist();
}

function ensureTargetFoodsExist() {
  if (!snakeTargetLetters || snakeCurrentIdx >= snakeTargetLetters.length) return;

  const neededCount = {};
  for (let i = snakeCurrentIdx; i < snakeTargetLetters.length; i++) {
    const ch = snakeTargetLetters[i];
    neededCount[ch] = (neededCount[ch] || 0) + 1;
  }

  const presentCount = {};
  snakeFoods.forEach(f => {
    presentCount[f.char] = (presentCount[f.char] || 0) + 1;
  });

  const occupied = new Set();
  snakeBody.forEach(seg => occupied.add(`${seg.x},${seg.y}`));
  snakeFoods.forEach(f => occupied.add(`${f.x},${f.y}`));

  for (let ch in neededCount) {
    const missing = neededCount[ch] - (presentCount[ch] || 0);
    for (let m = 0; m < missing; m++) {
      const distractorIdx = snakeFoods.findIndex(f => !neededCount[f.char]);
      if (distractorIdx !== -1) {
        const removed = snakeFoods.splice(distractorIdx, 1)[0];
        occupied.delete(`${removed.x},${removed.y}`);
      }

      let pos = getRandomFreeGridPos(occupied);
      if (pos) {
        occupied.add(`${pos.x},${pos.y}`);
        snakeFoods.push({
          x: pos.x,
          y: pos.y,
          char: ch,
          isTarget: (ch === snakeTargetLetters[snakeCurrentIdx])
        });
      }
    }
  }

  const currentTargetChar = snakeTargetLetters[snakeCurrentIdx];
  let firstTargetMarked = false;
  snakeFoods.forEach(f => {
    if (f.char === currentTargetChar && !firstTargetMarked) {
      f.isTarget = true;
      firstTargetMarked = true;
    } else {
      f.isTarget = false;
    }
  });
}

function getRandomFreeGridPos(occupied) {
  const head = snakeBody.length > 0 ? snakeBody[0] : null;

  const dangerZone = new Set();
  if (head && (snakeDir.x !== 0 || snakeDir.y !== 0)) {
    for (let step = 1; step <= 6; step++) {
      let fx = (head.x + snakeDir.x * step + snakeGridSize) % snakeGridSize;
      let fy = (head.y + snakeDir.y * step + snakeGridSize) % snakeGridSize;
      dangerZone.add(`${fx},${fy}`);
    }
  }

  let tries = 0;
  while (tries < 200) {
    let x = Math.floor(Math.random() * (snakeGridSize - 2)) + 1;
    let y = Math.floor(Math.random() * (snakeGridSize - 2)) + 1;
    let key = `${x},${y}`;
    if (!occupied.has(key) && !dangerZone.has(key)) return { x, y };
    tries++;
  }

  for (let x = 1; x < snakeGridSize - 1; x++) {
    for (let y = 1; y < snakeGridSize - 1; y++) {
      let key = `${x},${y}`;
      if (!occupied.has(key) && !dangerZone.has(key)) return { x, y };
    }
  }
  return null;
}

function runSnakeLoop() {
  stopSnakeLoop();
  snakeInterval = setInterval(() => {
    if (typeof currentScreen !== 'undefined' && currentScreen !== "PLAYING") return;
    if (typeof selectedGame !== 'undefined' && selectedGame !== "SNAKE") return;

    if (!isSnakeWaitingForInput && snakeState === "PLAYING") {
      updateSnake();
    }
    drawSnake();
  }, snakeSpeed);
}

function setSnakeDirection(dx, dy) {
  if (snakeState === "PRE_START" || snakeState === "EQUIP_PAUSE" || snakeState === "SHIELD_EXPIRED_PAUSE" || snakeState === "GAMEOVER") return;
  if (typeof registerUserAction === "function") registerUserAction();

  if ((snakeDir.x !== 0 && snakeDir.x === -dx) || (snakeDir.y !== 0 && snakeDir.y === -dy)) {
    if (isSnakeWaitingForInput) {
      snakeBody.reverse();
      snakeDir = { x: dx, y: dy };
    } else {
      snakeStatusMsg = "⚠️ Nemůžeš jet dozadu!";
      if (typeof renderActiveGame === "function") renderActiveGame();
      return;
    }
  }

  snakeNextDir = { x: dx, y: dy };

  if (isSnakeWaitingForInput && (dx !== 0 || dy !== 0)) {
    isSnakeWaitingForInput = false;
    snakeState = "PLAYING";
    snakeStatusMsg = "";
    if (typeof renderActiveGame === "function") renderActiveGame();
    resizeSnakeCanvas();
  }
}

function updateSnakeSlotsDisplay() {
  const container = document.getElementById("snake-slots-wrap");
  if (!container || !snakeTargetLetters) return;
  container.innerHTML = snakeTargetLetters.map((ch, idx) => `
    <div class="snake-slot ${idx < snakeCurrentIdx ? 'done' : (idx === snakeCurrentIdx ? 'active' : '')}">
      ${idx < snakeCurrentIdx ? ch : (idx === snakeCurrentIdx ? ch : '_')}
    </div>
  `).join('');
}

function updateSnake() {
  snakeDir = { ...snakeNextDir };

  let nextX = snakeBody[0].x + snakeDir.x;
  let nextY = snakeBody[0].y + snakeDir.y;

  if (nextX < 0) nextX = snakeGridSize - 1;
  else if (nextX >= snakeGridSize) nextX = 0;

  if (nextY < 0) nextY = snakeGridSize - 1;
  else if (nextY >= snakeGridSize) nextY = 0;

  const head = { x: nextX, y: nextY };

  if (snakeShieldLetters <= 0) {
    for (let i = 0; i < snakeBody.length - 1; i++) {
      if (snakeBody[i].x === head.x && snakeBody[i].y === head.y) {
        handleSnakeDeath("Kousnutí se do ocasu! 💥");
        return;
      }
    }
  }

  const foodIdx = snakeFoods.findIndex(f => f.x === head.x && f.y === head.y);
  if (foodIdx !== -1) {
    const eaten = snakeFoods[foodIdx];
    const targetChar = snakeTargetLetters[snakeCurrentIdx];

    if (eaten.char === targetChar) {
      if (typeof sndOk === "function") sndOk();
      snakeFoods.splice(foodIdx, 1);
      snakeCurrentIdx++;
      snakeBody.unshift(head);

      const lenEl = document.getElementById("snake-length-ui");
      if (lenEl) lenEl.innerText = snakeBody.length;

      updateSnakeSlotsDisplay();

      let isWordDone = (snakeCurrentIdx >= snakeTargetLetters.length);

      if (snakeShieldLetters > 0) {
        snakeShieldLetters--;
        const shieldEl = document.getElementById("snake-shield-indicator");
        if (shieldEl) shieldEl.innerText = `🛡️ Štít: ${snakeShieldLetters} p.`;

        if (snakeShieldLetters === 0) {
          if (isWordDone) {
            handleSnakeWordComplete();
          } else {
            handleShieldExpired();
          }
          return;
        }
      }

      if (isWordDone) {
        handleSnakeWordComplete();
        return;
      } else {
        ensureTargetFoodsExist();
      }
    } else {
      if (snakeShieldLetters > 0) {
        if (typeof sndErr === "function") sndErr();
        snakeStatusMsg = `🛡️ Štít tě ochránil před [ ${eaten.char} ]! Hledej [ ${targetChar} ]`;
        snakeState = "PAUSED_SHIELD";
        isSnakeWaitingForInput = true;
        if (typeof renderActiveGame === "function") renderActiveGame();
        resizeSnakeCanvas();
        return;
      } else {
        handleSnakeDeath(`Špatné písmeno [ ${eaten.char} ]! Hledáš [ ${targetChar} ]`);
        return;
      }
    }
  } else {
    snakeBody.unshift(head);
    snakeBody.pop();
  }
}

function handleShieldExpired() {
  snakeState = "SHIELD_EXPIRED_PAUSE";
  isSnakeWaitingForInput = true;
  stopSnakeLoop();
  if (typeof sndErr === "function") sndErr();
  if (typeof renderActiveGame === "function") renderActiveGame();
  resizeSnakeCanvas();
}

function handleSnakeWordComplete() {
  if (!snakeUsedBoosts && typeof saveSnakeRecord === "function") {
    saveSnakeRecord(snakeBody.length);
  }
  if (typeof sndFanfare === "function") sndFanfare();
  snakeScore++;
  if (typeof addReward === "function") addReward(1, "Had");

  if (snakeScore % 3 === 0) {
    snakeLevel++;
    snakeSpeed = Math.max(110, snakeSpeed - 15);
    stopSnakeLoop();
    runSnakeLoop();
  }

  setupNextSnakeWord(true);
  snakeStatusMsg = "Další slovo: " + snakeCurrentWord.czech;
  if (typeof renderActiveGame === "function") renderActiveGame();
}

function handleSnakeDeath(reason) {
  if (!snakeUsedBoosts && typeof saveSnakeRecord === "function") {
    saveSnakeRecord(snakeBody.length);
  }
  if (typeof sndErr === "function") sndErr();
  snakeLives--;

  if (snakeLives <= 0) {
    snakeState = "GAMEOVER";
    snakeStatusMsg = reason;
    stopSnakeLoop();
    if (typeof renderActiveGame === "function") renderActiveGame();
  } else {
    isSnakeWaitingForInput = true;
    snakeState = "WAITING";
    snakeStatusMsg = reason + " Potáhni do jiného směru!";
    if (typeof renderActiveGame === "function") renderActiveGame();
    resizeSnakeCanvas();
  }
}

function drawSnake() {
  const canvas = document.getElementById("snake-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#08101e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += snakeCellSize) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += snakeCellSize) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  snakeFoods.forEach(f => {
    let px = f.x * snakeCellSize;
    let py = f.y * snakeCellSize;

    ctx.save();
    if (f.isTarget) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.28)";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
    } else {
      ctx.fillStyle = "rgba(0, 188, 212, 0.15)";
      ctx.strokeStyle = "#00bcd4";
      ctx.lineWidth = 1;
    }
    snakeRoundRect(ctx, px + 2, py + 2, snakeCellSize - 4, snakeCellSize - 4, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = f.isTarget ? "#facc15" : "#ffffff";
    ctx.font = "bold " + Math.floor(snakeCellSize * 0.65) + "px Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(f.char, px + (snakeCellSize / 2), py + (snakeCellSize / 2) + 1);
    ctx.restore();
  });

  snakeBody.forEach((seg, idx) => {
    let px = seg.x * snakeCellSize;
    let py = seg.y * snakeCellSize;

    ctx.save();
    if (idx === 0) {
      ctx.fillStyle = snakeShieldLetters > 0 ? "#38bdf8" : (isSnakeWaitingForInput ? "#86efac" : "#22c55e");
      snakeRoundRect(ctx, px + 1, py + 1, snakeCellSize - 2, snakeCellSize - 2, 6);
      ctx.fill();

      ctx.fillStyle = "#000000";
      let eyeSize = Math.max(2, snakeCellSize * 0.15);
      let offset1 = snakeCellSize * 0.25;
      let offset2 = snakeCellSize * 0.75;

      if (snakeDir.x === 1) {
        ctx.fillRect(px + offset2, py + offset1, eyeSize, eyeSize); ctx.fillRect(px + offset2, py + offset2, eyeSize, eyeSize);
      } else if (snakeDir.x === -1) {
        ctx.fillRect(px + offset1, py + offset1, eyeSize, eyeSize); ctx.fillRect(px + offset1, py + offset2, eyeSize, eyeSize);
      } else if (snakeDir.y === 1) {
        ctx.fillRect(px + offset1, py + offset2, eyeSize, eyeSize); ctx.fillRect(px + offset2, py + offset2, eyeSize, eyeSize);
      } else {
        ctx.fillRect(px + offset1, py + offset1, eyeSize, eyeSize); ctx.fillRect(px + offset2, py + offset1, eyeSize, eyeSize);
      }
    } else {
      if (snakeShieldLetters > 0) {
        ctx.fillStyle = idx % 2 === 0 ? "#0284c7" : "#0369a1";
      } else {
        ctx.fillStyle = idx % 2 === 0 ? "#16a34a" : "#15803d";
      }
      snakeRoundRect(ctx, px + 2, py + 2, snakeCellSize - 4, snakeCellSize - 4, 4);
      ctx.fill();
    }
    ctx.restore();
  });
}

window.addEventListener("keydown", (e) => {
  if (typeof currentScreen !== 'undefined' && currentScreen === "PLAYING" && typeof selectedGame !== 'undefined' && selectedGame === "SNAKE") {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "ArrowUp" || e.key === "w" || e.key === "W") setSnakeDirection(0, -1);
    else if (e.code === "ArrowDown" || e.key === "s" || e.key === "S") setSnakeDirection(0, 1);
    else if (e.code === "ArrowLeft" || e.key === "a" || e.key === "A") setSnakeDirection(-1, 0);
    else if (e.code === "ArrowRight" || e.key === "d" || e.key === "D") setSnakeDirection(1, 0);
  }
});

function attachSnakeTouchHandlers() {
  const container = document.querySelector(".snake-container");
  if (!container) return;

  const isButtonTarget = (el) => el && !!(el.closest && el.closest("button, .action-btn, .snake-shield-btn"));
  container.addEventListener("touchstart", (e) => {
    if (isButtonTarget(e.target)) return;
    if (e.cancelable) e.preventDefault();
    if (typeof registerUserAction === "function") registerUserAction();
    if (e.touches && e.touches[0]) {
      snakeTouchStartX = e.touches[0].clientX;
      snakeTouchStartY = e.touches[0].clientY;
    }
  }, { passive: false });

  container.addEventListener("touchmove", (e) => {
    if (isButtonTarget(e.target)) return;
    if (e.cancelable) e.preventDefault();
    if (!e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - snakeTouchStartX;
    const dy = e.touches[0].clientY - snakeTouchStartY;
    const threshold = 18;

    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        setSnakeDirection(dx > 0 ? 1 : -1, 0);
      } else {
        setSnakeDirection(0, dy > 0 ? 1 : -1);
      }
      snakeTouchStartX = e.touches[0].clientX;
      snakeTouchStartY = e.touches[0].clientY;
    }
  }, { passive: false });
}
