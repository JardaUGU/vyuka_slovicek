/**
 * MODUL PRO DOMÁCÍ MAZLÍČKY (Chov, více zvířat, lidské časy krmení, vrácení, roztomilé hlasové bubliny)
 */

const PET_MAX_COUNT = 6;
const PET_FOOD_PRICE_1 = 2;
const PET_FOOD_PRICE_5 = 8;

const PET_CATALOG = [
  {
    type: 'mouse',
    icon: '🐭',
    name: 'Myška',
    cost: 20,
    xpBonusPct: 2,
    feedDays: 5,
    maxDays: 10,
    voice: { pitch: 2.0, rate: 1.04 },
    ruleText: 'Stačí 1 porce na 5 dní.',
    desc: 'Nenáročná kamarádka pro začátek (+2 % XP).'
  },
  {
    type: 'seahorse',
    icon: '🐠',
    name: 'Mořský koník',
    cost: 35,
    xpBonusPct: 3,
    feedDays: 4,
    maxDays: 8,
    voice: { pitch: 1.95, rate: 1.02 },
    ruleText: 'Stačí 1 porce na 4 dny.',
    desc: 'Kouzelný mořský kamarád (+3 % XP).'
  },
  {
    type: 'cat',
    icon: '🐱',
    name: 'Kočka',
    cost: 50,
    xpBonusPct: 5,
    feedDays: 3,
    maxDays: 6,
    voice: { pitch: 1.85, rate: 1.0 },
    ruleText: 'Stačí 1 porce na 3 dny.',
    desc: 'Ráda přede při dobrých odpovědích (+5 % XP).'
  },
  {
    type: 'parrot',
    icon: '🦜',
    name: 'Papoušek',
    cost: 70,
    xpBonusPct: 8,
    feedDays: 2,
    maxDays: 4,
    voice: { pitch: 1.92, rate: 1.04 },
    ruleText: 'Stačí 1 porce na 2 dny.',
    desc: 'Učenlivý mluvka, co miluje slovíčka (+8 % XP).'
  },
  {
    type: 'dog',
    icon: '🐶',
    name: 'Pes',
    cost: 90,
    xpBonusPct: 10,
    feedDays: 2,
    maxDays: 4,
    voice: { pitch: 1.72, rate: 1.0 },
    ruleText: 'Stačí 1 porce na 2 dny.',
    desc: 'Věrný parťák k učení (+10 % XP).'
  },
  {
    type: 'tiger',
    icon: '🐯',
    name: 'Tygr',
    cost: 150,
    xpBonusPct: 15,
    feedDays: 1,
    maxDays: 2,
    voice: { pitch: 1.55, rate: 0.96 },
    ruleText: 'Potřebuje 1 porci každý den.',
    desc: 'Silný šampion s velkou chutí (+15 % XP).'
  },
  {
    type: 'elephant',
    icon: '🐘',
    name: 'Slon',
    cost: 250,
    xpBonusPct: 25,
    feedDays: 0.5,
    maxDays: 1.5,
    voice: { pitch: 1.45, rate: 0.92 },
    ruleText: 'Potřebuje 2 porce každý den.',
    desc: 'Královský jedlík s největším bonusem (+25 % XP).'
  }
];

function renderPetIcon(type, size = 30) {
  if (type === 'seahorse') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:inline-block;vertical-align:middle;flex-shrink:0;" aria-label="Mořský koník">` +
      `<path d="M26 25 C17 22, 14 33, 21 37 C23 38, 26 36, 27 35 Z" fill="#fde047" stroke="#c2410c" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M27 14 L25 8 L30 12 L33 6 L36 11" fill="#fde047" stroke="#c2410c" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M31 12 C36 10, 40 13, 41 17 L49 17.5 C51.5 18, 51.5 21.5, 49 22 L40 22 C43 27, 43 35, 37 42 C34 45, 34 50, 38 51 C41 51.5, 42 48.5, 40 47 C38.5 46, 40 43.5, 42 44.5 C46.5 46.5, 46 55, 38 56 C30 57, 25 51, 27 42 C28.5 36, 24 33, 24 26 C24 19, 26.5 14, 31 12 Z" fill="#fb923c" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M38 25 C40 29, 40 34, 36 39" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="36" cy="17" r="2.8" fill="#0f172a"/><circle cx="37" cy="16" r="1" fill="#fff"/>` +
      `<ellipse cx="38" cy="20.5" rx="2.2" ry="1.3" fill="#fb7185" opacity="0.7"/>` +
      `<circle cx="54" cy="13" r="2.2" fill="#7dd3fc" opacity="0.85"/><circle cx="57" cy="7.5" r="1.4" fill="#bae6fd" opacity="0.85"/>` +
      `</svg>`;
  }
  const spec = PET_CATALOG.find(c => c.type === type);
  const icon = spec ? spec.icon : '🐾';
  return `<span style="font-size:${size}px;line-height:1;display:inline-block;vertical-align:middle;">${icon}</span>`;
}

const PET_PHRASES = {
  en: [
    { text: "Good job!", cz: "Dobrá práce!" },
    { text: "Awesome!", cz: "Úžasné!" },
    { text: "Well done!", cz: "Výborně!" },
    { text: "Keep going!", cz: "Jen tak dál!" },
    { text: "You are a star!", cz: "Jsi hvězda!" }
  ],
  de: [
    { text: "Super gemacht!", cz: "Skvěle udělané!" },
    { text: "Toll!", cz: "Prima / Skvělé!" },
    { text: "Weiter so!", cz: "Jen tak dál!" },
    { text: "Sehr gut!", cz: "Velmi dobře!" }
  ],
  ru: [
    { text: "Молодец!", cz: "Šikulka!" },
    { text: "Отлично!", cz: "Výborně!" },
    { text: "Так держать!", cz: "Jen tak dál!" },
    { text: "Супер!", cz: "Super!" }
  ],
  es: [
    { text: "¡Muy bien!", cz: "Velmi dobře!" },
    { text: "¡Excelente!", cz: "Vynikající!" },
    { text: "¡Genial!", cz: "Geniální!" }
  ],
  he: [
    { text: "כל הכבוד!", cz: "Výborně!" },
    { text: "מצוין!", cz: "Skvělé!" },
    { text: "יופי!", cz: "Paráda!" }
  ],
  cs: [
    { text: "Skvělá práce!", cz: "Jedeš jako drak!" },
    { text: "Výborně!", cz: "Trefa do černého!" },
    { text: "Jen tak dál!", cz: "Děláš mi radost!" },
    { text: "Super výkon!", cz: "Takhle se to dělá!" }
  ]
};

let petGoodStreak = 0;
let petToastHideTimer = null;
let petToastRemoveTimer = null;
let petVoicePollTimer = null;

function parsePetsStr(str) {
  const list = [];
  if (!str) return list;
  String(str).split(';').forEach(entry => {
    const parts = entry.split('~');
    if (parts.length >= 4) {
      const id = parts[0].trim();
      const type = parts[1].trim();
      const name = parts[2].trim();
      const fedUntil = Number(parts[3].trim()) || 0;
      if (id && type) list.push({ id, type, name: name || 'Mazlíček', fedUntil });
    }
  });
  return list;
}

function serializePets(list) {
  return (list || [])
    .map(p => `${p.id}~${p.type}~${String(p.name || '').replace(/[~;|]/g, '').trim() || 'Mazlíček'}~${Math.floor(p.fedUntil || 0)}`)
    .join(';');
}

function getUserPets(userName) {
  if (!userName) return [];
  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const writeTs = Number(localStorage.getItem(`pets_write_ts_${uKey}`) || 0);
  const localStr = localStorage.getItem(`pets_str_${uKey}`);
  const cloudStr = (u && u.petsStr !== undefined) ? u.petsStr : null;

  if (Date.now() - writeTs < 15000 && localStr !== null) {
    return parsePetsStr(localStr);
  }
  if (cloudStr !== null) return parsePetsStr(cloudStr);
  return parsePetsStr(localStr || '');
}

function saveLocalPets(userName, list) {
  const uKey = userName.toLowerCase().trim();
  const str = serializePets(list);
  localStorage.setItem(`pets_str_${uKey}`, str);
  localStorage.setItem(`pets_write_ts_${uKey}`, String(Date.now()));
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  if (u) u.petsStr = str;
}

function getPetFoodCount(userName) {
  return typeof getUserItemCount === 'function' ? getUserItemCount(userName, 'Krmivo') : 0;
}

function setLocalPetFoodCount(userName, newCount) {
  const uKey = userName.toLowerCase().trim();
  const val = Math.max(0, Math.floor(newCount));
  localStorage.setItem(`item_Krmivo_${uKey}`, String(val));
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  if (u) {
    if (!u.inventory) u.inventory = {};
    u.inventory['Krmivo'] = val;
    u.inventory['krmivo'] = val;
  }
}

function sendPetAction(subAction, payload = {}) {
  if (!currentUser) return;
  try {
    const fd = new URLSearchParams();
    fd.append("action", "pet_action");
    fd.append("subAction", subAction);
    fd.append("user", currentUser.name);
    Object.keys(payload).forEach(k => {
      if (payload[k] !== undefined && payload[k] !== null) fd.append(k, String(payload[k]));
    });
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
  } catch (e) {}
}

function formatPetHumanTime(fedUntil) {
  const remMs = fedUntil - Date.now();
  if (remMs <= 0) return { isHungry: true, label: "😴 Hladový! (potřebuje nakrmit)" };

  const totalMin = Math.ceil(remMs / 60000);
  const totalHrs = Math.floor(remMs / 3600000);
  const days = Math.floor(totalHrs / 24);
  const remHrs = totalHrs % 24;

  if (days >= 1) {
    const dWord = days === 1 ? "den" : (days < 5 ? "dny" : "dní");
    const hPart = remHrs > 0 ? ` ${remHrs} hod` : "";
    return { isHungry: false, label: `😋 Sytý ještě ${days} ${dWord}${hPart}` };
  }
  if (totalHrs >= 1) {
    return { isHungry: false, label: `😋 Sytý ještě ${totalHrs} hod` };
  }
  return { isHungry: false, label: `⚠️ Brzy dostane hlad (${totalMin} min)` };
}

function getActivePetsXpInfo(userName) {
  if (!userName) return { bonusPct: 0, multiplier: 1, fedCount: 0, totalCount: 0 };
  const list = getUserPets(userName);
  const now = Date.now();
  let bonusPct = 0;
  let fedCount = 0;

  list.forEach(p => {
    if (p.fedUntil > now) {
      fedCount++;
      const spec = PET_CATALOG.find(c => c.type === p.type);
      if (spec) bonusPct += spec.xpBonusPct;
    }
  });

  bonusPct = Math.min(50, bonusPct);
  return { bonusPct, multiplier: 1 + (bonusPct / 100), fedCount, totalCount: list.length };
}

function grantDailyFreePetFood(userName) {
  if (!userName) return;
  const uKey = userName.toLowerCase().trim();
  const todayStr = getTodayDateStr();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const cloudDate = u ? String(u.petFreeFoodDate || '').slice(0, 10) : '';
  const localDate = localStorage.getItem(`pet_free_food_${uKey}`) || '';
  if (cloudDate === todayStr || localDate === todayStr) return;

  localStorage.setItem(`pet_free_food_${uKey}`, todayStr);
  if (u) u.petFreeFoodDate = todayStr;
  setLocalPetFoodCount(userName, getPetFoodCount(userName) + 1);
  sendPetAction("claim_daily_food", { clientDate: todayStr });

  const list = getUserPets(userName);
  const fedPets = list.filter(p => p.fedUntil > Date.now());
  if (fedPets.length > 0) {
  const chosen = fedPets[Math.floor(Math.random() * fedPets.length)];
  if (isPetToastBlockedNow()) {
    window._pendingPetDailyFoodToast = chosen;
  } else {
    showPetBubble(chosen, { text: "Denní cíl splněn!", cz: "Dostal jsi +1 porci krmiva zdarma!" }, true, "PetCZ", true);
  }
}
}

function buyPet(type) {
  if (!currentUser) return;
  const spec = PET_CATALOG.find(c => c.type === type);
  if (!spec) return;

  const list = getUserPets(currentUser.name);
  if (list.length >= PET_MAX_COUNT) { alert(`Můžeš mít maximálně ${PET_MAX_COUNT} zvířátek!`); return; }

  const coins = getUserCoins(currentUser.name);
  if (coins < spec.cost) { alert(`Potřebuješ ${spec.cost} mincí!`); return; }

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const newCoins = coins - spec.cost;
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  const petId = 'p' + Date.now().toString(36).slice(-5) + Math.floor(Math.random() * 90 + 10);
  const fedUntil = Date.now() + spec.feedDays * 86400000;
  list.push({ id: petId, type: spec.type, name: spec.name, fedUntil });
  saveLocalPets(currentUser.name, list);

  if (typeof sndFanfare === "function") sndFanfare();
  sendPetAction("buy_pet", { type: spec.type, petId, name: spec.name, fedUntil });
  if (typeof renderScreen === "function") renderScreen();
}

function returnPet(petId) {
  if (!currentUser) return;
  const list = getUserPets(currentUser.name);
  const idx = list.findIndex(p => p.id === petId);
  if (idx === -1) return;
  const pet = list[idx];
  const spec = PET_CATALOG.find(c => c.type === pet.type);
  const refund = spec ? Math.floor(spec.cost * 0.5) : 0;

  if (!confirm(`Opravdu chceš vrátit zvířátko "${pet.name}" zpět do zverimexu za +${refund} mincí?`)) return;

  list.splice(idx, 1);
  saveLocalPets(currentUser.name, list);

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const newCoins = getUserCoins(currentUser.name) + refund;
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  if (typeof sndOk === "function") sndOk();
  sendPetAction("return_pet", { petId });
  if (typeof renderScreen === "function") renderScreen();
}

function renamePet(petId) {
  if (!currentUser) return;
  const list = getUserPets(currentUser.name);
  const pet = list.find(p => p.id === petId);
  if (!pet) return;

  openPinModal({
    title: "✏️ Přejmenovat mazlíčka",
    subtitle: `Zadej nové jméno pro: ${pet.name}`,
    placeholder: pet.name,
    maskInput: false,
    onSubmit: (newName) => {
      const clean = String(newName || '').replace(/[~;|]/g, '').trim().slice(0, 18);
      if (!clean) return "Zadej jméno!";
      pet.name = clean;
      saveLocalPets(currentUser.name, list);
      sendPetAction("rename_pet", { petId, name: clean });
      if (typeof renderScreen === "function") renderScreen();
      return true;
    }
  });
}

function buyPetFood(packSize) {
  if (!currentUser) return;
  const qty = packSize === 5 ? 5 : 1;
  const cost = packSize === 5 ? PET_FOOD_PRICE_5 : PET_FOOD_PRICE_1;
  const coins = getUserCoins(currentUser.name);
  if (coins < cost) { alert(`Potřebuješ ${cost} mincí!`); return; }

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const newCoins = coins - cost;
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  setLocalPetFoodCount(currentUser.name, getPetFoodCount(currentUser.name) + qty);
  if (typeof sndOk === "function") sndOk();
  sendPetAction("buy_food", { qty, cost });
  if (typeof renderScreen === "function") renderScreen();
}

function feedPet(petId) {
  if (!currentUser) return;
  const food = getPetFoodCount(currentUser.name);
  if (food < 1) { alert("Nemáš žádné krmivo! Kup si porci níže nebo splň denní cíl."); return; }

  const list = getUserPets(currentUser.name);
  const pet = list.find(p => p.id === petId);
  if (!pet) return;
  const spec = PET_CATALOG.find(c => c.type === pet.type);
  if (!spec) return;

  const now = Date.now();
  const maxUntil = now + spec.maxDays * 86400000;
  if (pet.fedUntil >= maxUntil - 3600000) {
    alert(`${pet.name} je teď úplně přejedený! Zkus ho nakrmit později.`);
    return;
  }

  pet.fedUntil = Math.min(maxUntil, Math.max(now, pet.fedUntil) + spec.feedDays * 86400000);
  saveLocalPets(currentUser.name, list);
  setLocalPetFoodCount(currentUser.name, food - 1);

  if (typeof sndOk === "function") sndOk();
  sendPetAction("feed_pet", { petId, fedUntil: pet.fedUntil });
  showPetBubble(pet, { text: "Mňam! Děkuji za jídlo!", cz: "Teď mám spoustu energie na učení!" }, true, "PetCZ", true);
  if (typeof renderScreen === "function") renderScreen();
}

function feedAllHungryPets() {
  if (!currentUser) return;
  let food = getPetFoodCount(currentUser.name);
  if (food < 1) { alert("Nemáš žádné krmivo!"); return; }

  const list = getUserPets(currentUser.name);
  const now = Date.now();
  let fedCount = 0;

  list.forEach(pet => {
    if (food <= 0 || pet.fedUntil > now) return;
    const spec = PET_CATALOG.find(c => c.type === pet.type);
    if (!spec) return;
    pet.fedUntil = now + spec.feedDays * 86400000;
    food--;
    fedCount++;
  });

  if (fedCount === 0) { alert("Žádné ze zvířátek teď nemá hlad!"); return; }

  saveLocalPets(currentUser.name, list);
  setLocalPetFoodCount(currentUser.name, food);
  if (typeof sndFanfare === "function") sndFanfare();
  sendPetAction("feed_all");
  if (typeof renderScreen === "function") renderScreen();
}

function feedAllPetsRoyalFeast(userName) {
  const list = getUserPets(userName);
  if (list.length === 0) return false;
  const now = Date.now();
  list.forEach(pet => {
    const spec = PET_CATALOG.find(c => c.type === pet.type);
    if (spec) pet.fedUntil = now + spec.maxDays * 86400000;
  });
  saveLocalPets(userName, list);
  return true;
}

function pickPhraseForSubject(subjName) {
  const lang = typeof getTargetLang === "function" ? getTargetLang(subjName) : "cs-CZ";
  const prefix = lang.split("-")[0];
  const pool = PET_PHRASES[prefix] || PET_PHRASES.cs;
  return { phrase: pool[Math.floor(Math.random() * pool.length)], langPrefix: prefix };
}

function speakPetVoiceSafely(text, subjName, immediate = false, petType = '') {
  if (petVoicePollTimer) { clearTimeout(petVoicePollTimer); petVoicePollTimer = null; }
  if (typeof isAutoTTS !== "undefined" && !isAutoTTS) return;
  if (typeof speakWord !== "function") return;

  const spec = PET_CATALOG.find(c => c.type === petType);
  const voiceOpts = spec && spec.voice ? { ...spec.voice, isPet: true } : { pitch: 1.9, rate: 1.0, isPet: true };
  const ttsSubj = (!subjName || subjName === "Matematika") ? "PetCZ" : subjName;

  if (immediate) {
    if (typeof playPetSound === "function") playPetSound(petType);
    speakWord(text, ttsSubj, voiceOpts);
    return;
  }

  let attempts = 0;
  const trySpeak = () => {
    attempts++;
    const synth = window.speechSynthesis;
    const isBusy = synth && (synth.speaking || synth.pending);
    if (!isBusy) {
      if (typeof playPetSound === "function") playPetSound(petType);
      speakWord(text, ttsSubj, voiceOpts);
      return;
    }
    if (attempts < 10) {
      petVoicePollTimer = setTimeout(trySpeak, 300);
    }
  };
  petVoicePollTimer = setTimeout(trySpeak, 450);
}
const PET_BLOCKED_GAMES = ["SNAKE", "ARCADE", "TARGET", "PEXESO", "SEQ", "PROCEDURAL_MATH"];

function isPetToastBlockedNow() {
  return (typeof currentScreen !== "undefined" && currentScreen === "PLAYING" &&
          typeof selectedGame !== "undefined" && PET_BLOCKED_GAMES.includes(selectedGame));
}

function hidePetSpeechToast() {
  if (petToastHideTimer) { clearTimeout(petToastHideTimer); petToastHideTimer = null; }
  if (petToastRemoveTimer) { clearTimeout(petToastRemoveTimer); petToastRemoveTimer = null; }
  const existing = document.getElementById("pet-speech-toast");
  if (existing) existing.remove();
}

function flushPendingPetDailyFoodToast() {
  if (!window._pendingPetDailyFoodToast || isPetToastBlockedNow()) return;
  const chosen = window._pendingPetDailyFoodToast;
  window._pendingPetDailyFoodToast = null;
  showPetBubble(chosen, { text: "Denní cíl splněn!", cz: "Dostal jsi +1 porci krmiva zdarma!" }, true, "PetCZ", true);
}
function showPetBubble(pet, phraseObj, allowVoice = true, subjName = "", immediateVoice = false) {
  if (isPetToastBlockedNow()) return;
  if (petToastHideTimer) { clearTimeout(petToastHideTimer); petToastHideTimer = null; }
  if (petToastRemoveTimer) { clearTimeout(petToastRemoveTimer); petToastRemoveTimer = null; }

  const existing = document.getElementById("pet-speech-toast");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.id = "pet-speech-toast";
  el.className = "pet-speech-toast";
  el.innerHTML = `
    <div class="pet-speech-avatar">${renderPetIcon(pet.type, 76)}</div>
    <div class="pet-speech-content">
      <div class="pet-speech-name">${pet.name}</div>
      <div class="pet-speech-main">${phraseObj.text}</div>
      ${phraseObj.cz && phraseObj.cz !== phraseObj.text ? `<div class="pet-speech-cz">${phraseObj.cz}</div>` : ''}
    </div>
  `;
  document.body.appendChild(el);

  petToastHideTimer = setTimeout(() => {
    if (el.parentNode) el.classList.add("fade-out");
  }, 6000);
  petToastRemoveTimer = setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 6500);

  if (allowVoice) {
    speakPetVoiceSafely(phraseObj.text, subjName, immediateVoice, pet.type);
  }
}

function interactWithPet(petId) {
  if (!currentUser) return;
  const list = getUserPets(currentUser.name);
  const pet = list.find(p => p.id === petId);
  if (!pet) return;

  const now = Date.now();
  const remMs = pet.fedUntil - now;
  const food = getPetFoodCount(currentUser.name);
  const goalDone = typeof isUserTodayLimitDone === "function" && isUserTodayLimitDone(currentUser.name);
  const spec = PET_CATALOG.find(c => c.type === pet.type);

  if (remMs <= 0) {
    if (food <= 0) {
      showPetBubble(pet, { text: "Mám hlad! Kup mi krmení, už došlo!", cz: "Nebo splň denní cíl a dostaneš 1 porci zdarma." }, true, "PetCZ", true);
    } else {
      showPetBubble(pet, { text: "Mám hlad! Dej mi prosím najíst!", cz: "Klikni na tlačítko Nakrmit." }, true, "PetCZ", true);
    }
    return;
  }

  const roomLines = [
    { text: "Ahoj! Jdeš se učit?", cz: `Přináším ti +${spec ? spec.xpBonusPct : 0} % XP navíc!` },
    { text: "Až se naučíš, přijď mě nakrmit!", cz: "Budu tady na tebe čekat." },
    { text: "Díky, že se o mě tak hezky staráš!", cz: "Společně zdoláme každou lekci!" }
  ];

  if (food <= 1) {
    roomLines.push({ text: "Kup mi krmení, už dochází!", cz: `V zásobě zbývá jen ${food === 1 ? '1 porce' : '0 porcí'}.` });
  }
  if (remMs < 12 * 3600000) {
    roomLines.push({ text: "Brzy budu mít hlad!", cz: "Nezapomeň mě pak nakrmit." });
  }
  if (!goalDone) {
    roomLines.push({ text: "Splň dnes denní limit!", cz: "Dostaneš za to +1 porci krmiva zdarma." });
  }

  if (pet.type === 'mouse') roomLines.push({ text: "Písk! Jsem malá, ale šikovná myška!", cz: "Stačí mi jen troška jídla." });
  else if (pet.type === 'seahorse') roomLines.push({ text: "Žbluňk! Plavu si ve vlnách a hlídám tvé XP!", cz: "Mořský koník ti drží palce." });
  else if (pet.type === 'cat') roomLines.push({ text: "Mňau! Jdu se protáhnout a ty se jdi učit!", cz: "Až budeš hotový, přijď mě pohladit." });
  else if (pet.type === 'parrot') roomLines.push({ text: "Kráá! Umím opakovat slovíčka stejně skvěle jako ty!", cz: "Pojďme se naučit novou větu." });
  else if (pet.type === 'dog') roomLines.push({ text: "Haf! Jsem připravený na další lekci!", cz: "Pojďme spolu nasbírat XP!" });
  else if (pet.type === 'tiger') roomLines.push({ text: "Dneska to rozjedeme jako tygři!", cz: "Dávám ti velký bonus k XP!" });
  else if (pet.type === 'elephant') roomLines.push({ text: "Ahoj! Velký slon ti přináší obří bonus!", cz: "Ale nezapomeň na můj velký apetit!" });

  const chosen = roomLines[Math.floor(Math.random() * roomLines.length)];
  showPetBubble(pet, chosen, true, "PetCZ", true);
}

function onPetGoodAnswer() {
  if (!currentUser) return;
  petGoodStreak++;
  if (petGoodStreak % 5 !== 0) return;

  const list = getUserPets(currentUser.name);
  const now = Date.now();
  const fedPets = list.filter(p => p.fedUntil > now);
  if (fedPets.length === 0) return;

  const chosen = fedPets[Math.floor(Math.random() * fedPets.length)];
  const subj = typeof selectedSubject !== "undefined" ? selectedSubject : "";
  const { phrase } = pickPhraseForSubject(subj);

  setTimeout(() => {
    showPetBubble(chosen, phrase, true, subj, false);
  }, 700);
}

function renderPetsScreen(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "🐾 Mazlíčci"; }
  if (bGroup) bGroup.style.display = "none";

  const coins = getUserCoins(currentUser.name);
  const food = getPetFoodCount(currentUser.name);
  const list = getUserPets(currentUser.name);
  const xpInfo = getActivePetsXpInfo(currentUser.name);
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(15) : '🪙';
  const hungryCount = list.filter(p => p.fedUntil <= Date.now()).length;

  main.innerHTML = `
    <div style="padding:4px;">
      <div style="background:linear-gradient(135deg, #064e3b, #0f172a); border:2px solid var(--col-green); border-radius:12px; padding:12px; margin-bottom:12px; color:#f8fafc;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <h2 style="color:#facc15; font-size:19px;">🐾 Pokojíček mazlíčků (${list.length}/${PET_MAX_COUNT})</h2>
          <span style="font-size:15px; font-weight:bold; color:#facc15;">${coins} ${coinSvg}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:13px;">
          <span>🍖 Zásoba krmiva: <b style="color:#facc15;">${food} porcí</b></span>
          <span>⚡ Aktivní bonus: <b style="color:#4ade80;">+${xpInfo.bonusPct} % XP</b> (${xpInfo.fedCount}/${xpInfo.totalCount} sytých)</span>
        </div>
        <div style="font-size:11px; color:#cbd5e1; margin-top:6px;">
          💡 Každý den po splnění limitu (15 min) dostaneš <b>+1 porci krmiva zdarma</b>! Kliknutím na zvířátko ho pohladíš a promluví.
        </div>
        <div class="grid-2" style="margin-top:8px; gap:8px;">
          <button class="toggle-btn on" style="padding:7px; font-size:12px; ${coins < PET_FOOD_PRICE_1 ? 'opacity:0.4;' : ''}" onclick="buyPetFood(1)">+1 porce (${PET_FOOD_PRICE_1} ${coinSvg})</button>
          <button class="toggle-btn on" style="padding:7px; font-size:12px; ${coins < PET_FOOD_PRICE_5 ? 'opacity:0.4;' : ''}" onclick="buyPetFood(5)">+5 porcí (${PET_FOOD_PRICE_5} ${coinSvg})</button>
        </div>
        ${hungryCount > 0 ? `
          <button class="action-btn green" style="width:100%; margin-top:8px; padding:9px; font-size:14px;" onclick="feedAllHungryPets()">🍖 Nakrmit všechna hladová (${hungryCount})</button>
        ` : ''}
      </div>

      <h3 style="color:var(--col-active-tab); font-size:15px; margin:8px 0;">🏡 Tvá zvířátka</h3>
      ${list.length === 0 ? `
        <div style="background:var(--col-card); border:1px dashed var(--col-card-border); border-radius:10px; padding:14px; text-align:center; font-size:13px; color:var(--col-text-muted); margin-bottom:14px;">
          Zatím žádné zvířátko nechováš. Vyber si parťáka v nabídce níže!
        </div>
      ` : `
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${list.map(p => {
            const spec = PET_CATALOG.find(c => c.type === p.type) || PET_CATALOG[0];
            const status = formatPetHumanTime(p.fedUntil);
            const refund = Math.floor(spec.cost * 0.5);
            return `
              <div style="background:var(--col-card); border:1.5px solid ${status.isHungry ? 'var(--col-orange)' : 'var(--col-green)'}; border-radius:10px; padding:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                  <div style="display:flex; align-items:center; gap:10px; cursor:pointer;" onclick="interactWithPet('${p.id}')">
                    ${renderPetIcon(p.type, 40)}
                    <div>
                      <b style="font-size:16px; color:var(--col-yellow);">${p.name}</b> <span style="font-size:11px; color:var(--col-active-tab);">(${spec.name} · +${spec.xpBonusPct}% XP)</span>
                      <div style="font-size:12px; color:${status.isHungry ? 'var(--col-orange)' : 'var(--col-green)'}; font-weight:bold; margin-top:2px;">${status.label}</div>
                      <div style="font-size:11px; color:var(--col-text-muted);">${spec.ruleText}</div>
                    </div>
                  </div>
                </div>
                <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
                  <button class="toggle-btn on" style="font-size:12px; padding:5px 10px;" onclick="feedPet('${p.id}')">🍖 Nakrmit</button>
                  <button class="toggle-btn" style="font-size:12px; padding:5px 9px;" onclick="renamePet('${p.id}')">✏️ Jméno</button>
                  <button class="toggle-btn" style="font-size:12px; padding:5px 9px; margin-left:auto;" onclick="returnPet('${p.id}')">↩️ Vrátit (+${refund} ${coinSvg})</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}

      <h3 style="color:var(--col-yellow); font-size:15px; margin:8px 0;">🛒 Zverimex – adopce zvířátek</h3>
      <div style="display:flex; flex-direction:column; gap:7px; margin-bottom:14px;">
        ${PET_CATALOG.map(spec => `
          <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:9px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="display:flex; align-items:center; gap:10px;">
              ${renderPetIcon(spec.type, 34)}
              <div>
                <b style="font-size:15px; color:var(--col-text);">${spec.name}</b> <span style="font-size:11px; color:var(--col-green); font-weight:bold;">+${spec.xpBonusPct} % XP</span>
                <div style="font-size:12px; color:var(--col-yellow); font-weight:bold;">${spec.ruleText}</div>
                <div style="font-size:11px; color:var(--col-text-muted);">${spec.desc}</div>
              </div>
            </div>
            <button class="toggle-btn on" style="font-size:12px; padding:6px 10px; white-space:nowrap; ${(coins < spec.cost || list.length >= PET_MAX_COUNT) ? 'opacity:0.4;' : ''}" onclick="buyPet('${spec.type}')">
              Koupit (${spec.cost} ${coinSvg})
            </button>
          </div>
        `).join('')}
      </div>

      <div class="action-btn" onclick="setScreen('SHOP')">◀️ Zpět do Obchodu a Profilu</div>
    </div>
  `;
}

function showRoyalFeastAnimation(userName) {
  const prev = document.getElementById("royal-feast-overlay");
  if (prev) prev.remove();

  const pets = getUserPets(userName);
  if (pets.length === 0) return;

  const thanksLines = [
    "Mňam! Děkuju!",
    "To byla hostina!",
    "Jsem plný energie!",
    "Nejlepší páníček!",
    "Máme +XP bonus!",
    "Díky, jdeme se učit!"
  ];

  if (typeof sndFanfare === "function") sndFanfare();
  if (typeof playPetSound === "function") {
    pets.slice(0, 3).forEach((p, i) => {
      setTimeout(() => playPetSound(p.type), 260 + i * 220);
    });
  }

  const overlay = document.createElement("div");
  overlay.id = "royal-feast-overlay";
  overlay.className = "feast-modal-backdrop";
  overlay.onclick = () => overlay.remove();

  const petsHtml = pets.map((p, idx) => `
    <div class="feast-pet-item" style="animation-delay:${(idx * 0.14).toFixed(2)}s;">
      <div class="feast-pet-bubble">${thanksLines[idx % thanksLines.length]}</div>
      <div>${renderPetIcon(p.type, 58)}</div>
      <div class="feast-pet-name">${p.name}</div>
    </div>
  `).join('');

  overlay.innerHTML = `
    <div class="feast-card" onclick="event.stopPropagation()">
      <div class="feast-treats-row">🍖 &nbsp; 🐟 &nbsp; 🍎 &nbsp; 🥕 &nbsp; 🧀 &nbsp; ✨</div>
      <h2 style="color:var(--col-yellow); font-size:22px; margin-bottom:4px;">👑 Královská hostina!</h2>
      <p style="font-size:13px; color:#bbf7d0; margin-bottom:14px;">Všechna tvá zvířátka jsou nasycená na 100 % maxima!</p>
      <div class="feast-pets-grid">
        ${petsHtml}
      </div>
      <button class="action-btn green" style="width:100%; margin-top:14px; font-size:16px;" onclick="document.getElementById('royal-feast-overlay').remove()">
        Není zač! 🐾
      </button>
    </div>
  `;
  document.body.appendChild(overlay);
}
