/**
 * MODUL PRO TRUHLU POKLADŮ, DIAMANTY, SPOŘENÍ A PRAKTICKÉ BOOSTY
 */

const CHEST_DAILY_RATE = 0.05; // 5 % za 24 hodin
const CHEST_MAX_ACCRUAL_DAYS = 14;

const CHEST_ITEMS = [
  // Poklady & Diamanty (zvyšují hodnotu Truhly pro spoření, 100 % vratné)
  { id: 'diamond', name: '💎 Diamant', cost: 25, kind: 'treasure', desc: 'Základní drahokam do Truhly (směna 1:1 tam i zpět).' },
  { id: 'compass', name: '🧭 Zlatý kompas', cost: 50, kind: 'treasure', desc: 'Vzácný poklad, který ti vydělává zlaťáky.' },
  { id: 'crystal', name: '🔮 Kouzelný krystal', cost: 100, kind: 'treasure', desc: 'Silný zdroj úroků v tvé Truhle.' },
  { id: 'trophy',  name: '🏆 Pohár šampiona', cost: 150, kind: 'treasure', desc: 'Trofej pro opravdové přeborníky.' },
  { id: 'crown',   name: '👑 Královská koruna', cost: 250, kind: 'treasure', desc: 'Nejvyšší poklad do sbírky.' },
  // Praktické věci (jdou aktivovat z Truhly nebo vrátit za plnou cenu)
  { id: 'boost_xp2',   name: '⚡ Lektvar 2× XP (30 min)', cost: 20, kind: 'consumable', desc: 'Zdvojnásobí všechna získaná XP na 30 minut.' },
  { id: 'pass_snake',  name: '🐍 Vstupenka: Vždy Had', cost: 10, kind: 'consumable', desc: 'Po příští lekci Kampaně dostaneš určitě Hada.' },
  { id: 'pass_pexeso', name: '🃏 Vstupenka: Vždy Pexeso', cost: 10, kind: 'consumable', desc: 'Po příští lekci Kampaně dostaneš určitě Pexeso.' },
  { id: 'pet_feast',   name: '🍖 Královská hostina', cost: 8, kind: 'consumable', desc: 'Nakrmí všechna tvá zvířátka najednou na maximum.' }
];

let chestLiveTimer = null;

function stopChestLiveTimer() {
  if (chestLiveTimer) { clearInterval(chestLiveTimer); chestLiveTimer = null; }
}

function parseChestInvStr(str) {
  const map = {};
  if (!str) return map;
  String(str).split(',').forEach(part => {
    const idx = part.indexOf(':');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = Number(part.slice(idx + 1).trim()) || 0;
      if (k && v > 0) map[k] = v;
    }
  });
  return map;
}

function serializeChestInv(map) {
  return Object.keys(map || {})
    .filter(k => Number(map[k]) > 0)
    .map(k => `${k}:${Math.floor(Number(map[k]))}`)
    .join(',');
}

function parseChestBoostsStr(str) {
  const res = { xp2Until: 0, nextMinigame: '' };
  if (!str) return res;
  String(str).split(';').forEach(pair => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      if (k === 'xp2Until') res.xp2Until = Number(v) || 0;
      else if (k === 'nextMinigame') res.nextMinigame = v;
    }
  });
  return res;
}

function serializeChestBoosts(obj) {
  const parts = [];
  if (obj && obj.xp2Until > 0) parts.push(`xp2Until=${Math.floor(obj.xp2Until)}`);
  if (obj && obj.nextMinigame) parts.push(`nextMinigame=${obj.nextMinigame}`);
  return parts.join(';');
}

function getChestInvestedValue(invMap) {
  let total = 0;
  for (const it of CHEST_ITEMS) {
    const cnt = Number((invMap && invMap[it.id]) || 0);
    if (cnt > 0) total += cnt * it.cost;
  }
  return total;
}

function getUserChestState(userName) {
  if (!userName) return { inv: {}, savings: 0, liveSavings: 0, lastTs: 0, boosts: { xp2Until: 0, nextMinigame: '' }, value: 0 };
  const uKey = userName.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const localTs = Number(localStorage.getItem(`chest_write_ts_${uKey}`) || 0);
let hasPendingChest = false;
try { hasPendingChest = (JSON.parse(localStorage.getItem(`pending_chest_${uKey}`) || '[]')).length > 0; } catch(e) {}
const useLocal = hasPendingChest || (Date.now() - localTs < 30000);

  const invRaw = useLocal
    ? (localStorage.getItem(`chest_inv_${uKey}`) ?? (u ? u.chestStr : ''))
    : (localStorage.getItem(`chest_inv_${uKey}`) !== null && u && !u.chestStr ? localStorage.getItem(`chest_inv_${uKey}`) : (u && u.chestStr !== undefined ? u.chestStr : (localStorage.getItem(`chest_inv_${uKey}`) || '')));

  const inv = parseChestInvStr(invRaw);
  const value = getChestInvestedValue(inv);

  const localSav = localStorage.getItem(`chest_sav_${uKey}`);
  const sav = useLocal && localSav !== null
    ? Number(localSav) || 0
    : (u && u.chestSavings !== undefined ? Number(u.chestSavings) || 0 : Number(localSav || 0));

  const localLastTs = Number(localStorage.getItem(`chest_last_ts_${uKey}`) || 0);
  const lastTs = useLocal && localLastTs > 0
    ? localLastTs
    : (u && u.chestLastTs ? Number(u.chestLastTs) : localLastTs);

  const boostsRaw = useLocal
    ? (localStorage.getItem(`chest_boosts_${uKey}`) ?? (u ? u.chestBoostsStr : ''))
    : (u && u.chestBoostsStr !== undefined ? u.chestBoostsStr : (localStorage.getItem(`chest_boosts_${uKey}`) || ''));
  const boosts = parseChestBoostsStr(boostsRaw);

  let pending = 0;
  if (value > 0 && lastTs > 0) {
    const elapsedMs = Math.max(0, Date.now() - lastTs);
    const maxMs = CHEST_MAX_ACCRUAL_DAYS * 86400000;
    const cappedMs = Math.min(elapsedMs, maxMs);
    pending = value * CHEST_DAILY_RATE * (cappedMs / 86400000);
  }

  return {
    inv,
    savings: sav,
    liveSavings: sav + pending,
    lastTs,
    boosts,
    value
  };
}

function saveLocalChestState(userName, inv, savings, lastTs, boosts) {
  const uKey = userName.toLowerCase().trim();
  const invStr = serializeChestInv(inv);
  const boostsStr = serializeChestBoosts(boosts);
  const savFixed = Number(Math.max(0, savings).toFixed(4));

  localStorage.setItem(`chest_inv_${uKey}`, invStr);
  localStorage.setItem(`chest_sav_${uKey}`, String(savFixed));
  localStorage.setItem(`chest_last_ts_${uKey}`, String(lastTs));
  localStorage.setItem(`chest_boosts_${uKey}`, boostsStr);
  localStorage.setItem(`chest_write_ts_${uKey}`, String(Date.now()));

  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  if (u) {
    u.chestStr = invStr;
    u.chestSavings = savFixed;
    u.chestLastTs = lastTs;
    u.chestBoostsStr = boostsStr;
  }
}

function getPendingChestQueue(userName) {
  if (!userName) return [];
  try { return JSON.parse(localStorage.getItem(`pending_chest_${userName.toLowerCase().trim()}`) || '[]') || []; } catch(e) { return []; }
}

function savePendingChestQueue(userName, arr) {
  if (!userName) return;
  const uKey = userName.toLowerCase().trim();
  if (!arr || arr.length === 0) localStorage.removeItem(`pending_chest_${uKey}`);
  else localStorage.setItem(`pending_chest_${uKey}`, JSON.stringify(arr));
}

function sendChestAction(subAction, itemId = "") {
  if (!currentUser) return;
  const uName = currentUser.name;
  const fd = new URLSearchParams();
  fd.append("action", "chest_action");
  fd.append("subAction", subAction);
  fd.append("user", uName);
  if (itemId) fd.append("itemId", itemId);

  const onFail = () => {
    const q = getPendingChestQueue(uName);
    q.push({ subAction, itemId });
    savePendingChestQueue(uName, q);
  };

  try {
    if (typeof enqueueApiPost === "function") {
      enqueueApiPost(fd, onFail);
    } else {
      fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true }).catch(onFail);
    }
  } catch (e) {
    onFail();
  }
}

async function flushPendingChestActions(userName) {
  const targetName = userName || (currentUser ? currentUser.name : "");
  if (!targetName) return;
  const q = getPendingChestQueue(targetName);
  if (q.length === 0) return;

  savePendingChestQueue(targetName, []);
  for (let i = 0; i < q.length; i++) {
    const act = q[i];
    try {
      const fd = new URLSearchParams();
      fd.append("action", "chest_action");
      fd.append("subAction", act.subAction);
      fd.append("user", targetName);
      if (act.itemId) fd.append("itemId", act.itemId);
      await fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
      if (i < q.length - 1) await new Promise(r => setTimeout(r, 250));
    } catch (e) {
      savePendingChestQueue(targetName, q.slice(i));
      break;
    }
  }
}

function buyChestItem(itemId) {
  if (!currentUser) return;
  const item = CHEST_ITEMS.find(x => x.id === itemId);
  if (!item) return;

  const coins = getUserCoins(currentUser.name);
  if (coins < item.cost) { alert(`Potřebuješ ${item.cost} mincí!`); return; }

  const st = getUserChestState(currentUser.name);
  const now = Date.now();
  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newCoins = Math.max(0, coins - item.cost);
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  if (typeof markCoinsWrittenLocal === "function") markCoinsWrittenLocal(currentUser.name);
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  st.inv[item.id] = (st.inv[item.id] || 0) + 1;
  saveLocalChestState(currentUser.name, st.inv, st.liveSavings, now, st.boosts);

  if (typeof sndOk === "function") sndOk();
  sendChestAction("buy", item.id);
  if (typeof renderScreen === "function") renderScreen();
}

function sellChestItem(itemId) {
  if (!currentUser) return;
  const item = CHEST_ITEMS.find(x => x.id === itemId);
  if (!item) return;

  const st = getUserChestState(currentUser.name);
  if (!st.inv[item.id] || st.inv[item.id] <= 0) return;

  const now = Date.now();
  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newCoins = getUserCoins(currentUser.name) + item.cost;
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  if (typeof markCoinsWrittenLocal === "function") markCoinsWrittenLocal(currentUser.name);
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  st.inv[item.id] = st.inv[item.id] - 1;
  if (st.inv[item.id] <= 0) delete st.inv[item.id];
  saveLocalChestState(currentUser.name, st.inv, st.liveSavings, now, st.boosts);

  if (typeof sndOk === "function") sndOk();
  sendChestAction("sell", item.id);
  if (typeof renderScreen === "function") renderScreen();
}

function withdrawChestSavings() {
  if (!currentUser) return;
  const st = getUserChestState(currentUser.name);
  const wholeCoins = Math.floor(st.liveSavings);
  if (wholeCoins < 1) return;

  const now = Date.now();
  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);

  const newCoins = getUserCoins(currentUser.name) + wholeCoins;
  if (u) u.coins = newCoins;
  currentUser.coins = newCoins;
  localStorage.setItem(`coins_${uKey}`, String(newCoins));
  if (typeof markCoinsWrittenLocal === "function") markCoinsWrittenLocal(currentUser.name);
  localStorage.setItem("cur_user", JSON.stringify(currentUser));

  const remainingSavings = Math.max(0, st.liveSavings - wholeCoins);
  saveLocalChestState(currentUser.name, st.inv, remainingSavings, now, st.boosts);

  if (typeof sndFanfare === "function") sndFanfare();
  sendChestAction("withdraw");
  if (typeof renderScreen === "function") renderScreen();
}

function convertChestSavingsToDiamond() {
  if (!currentUser) return;
  const st = getUserChestState(currentUser.name);
  if (st.liveSavings < 25) return;

  const now = Date.now();
  st.inv.diamond = (st.inv.diamond || 0) + 1;
  const remainingSavings = Math.max(0, st.liveSavings - 25);
  saveLocalChestState(currentUser.name, st.inv, remainingSavings, now, st.boosts);

  if (typeof sndFanfare === "function") sndFanfare();
  sendChestAction("convert_diamond");
  alert("💎 Skvělé! Proměnil(a) jsi 25 naspořených mincí na nový Diamant do Truhly!");
  if (typeof renderScreen === "function") renderScreen();
}

function useChestItem(itemId) {
  if (!currentUser) return;
  const st = getUserChestState(currentUser.name);
  if (!st.inv[itemId] || st.inv[itemId] <= 0) return;

  const now = Date.now();
  if (itemId === 'boost_xp2') {
    const baseTime = Math.max(now, st.boosts.xp2Until || 0);
    st.boosts.xp2Until = baseTime + 30 * 60 * 1000;
  } else if (itemId === 'pass_snake') {
    st.boosts.nextMinigame = 'SNAKE';
  } else if (itemId === 'pass_pexeso') {
    st.boosts.nextMinigame = 'PEXESO';
  } else if (itemId === 'pet_feast') {
    if (typeof feedAllPetsRoyalFeast !== 'function' || !feedAllPetsRoyalFeast(currentUser.name)) {
      alert("Zatím nemáš žádná zvířátka, která by šlo nakrmit!");
      return;
    }
  } else {
    return;
  }

  st.inv[itemId] = st.inv[itemId] - 1;
  if (st.inv[itemId] <= 0) delete st.inv[itemId];
  saveLocalChestState(currentUser.name, st.inv, st.liveSavings, now, st.boosts);

  if (typeof sndFanfare === "function") sndFanfare();
  sendChestAction("use_boost", itemId);
  if (typeof renderScreen === "function") renderScreen();
if (itemId === 'pet_feast') {
  if (typeof showRoyalFeastAnimation === "function") showRoyalFeastAnimation(currentUser.name);
  else alert("🍖 Všechna tvá zvířátka byla královsky nakrmena na maximum!");
}
}

function getActiveXpBoostMultiplier(userName) {
  if (!userName) return 1;
  const st = getUserChestState(userName);
  return (st.boosts.xp2Until > Date.now()) ? 2 : 1;
}

function consumeCampaignMinigamePass(userName) {
  if (!userName) return '';
  const st = getUserChestState(userName);
  const pass = st.boosts.nextMinigame || '';
  if (pass === 'SNAKE' || pass === 'PEXESO') {
    st.boosts.nextMinigame = '';
    saveLocalChestState(userName, st.inv, st.liveSavings, Date.now(), st.boosts);
    sendChestAction("consume_pass");
    return pass;
  }
  return '';
}

function renderChestScreen(main, bSubj, bGroup) {
  stopChestLiveTimer();
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "🧰 Truhla"; }
  if (bGroup) bGroup.style.display = "none";

  const coins = getUserCoins(currentUser.name);
  const st = getUserChestState(currentUser.name);
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(15) : '🪙';
  const wholeCoins = Math.floor(st.liveSavings);
  const dailyYield = (st.value * CHEST_DAILY_RATE).toFixed(2);
  const xpLeftMin = Math.max(0, Math.ceil((st.boosts.xp2Until - Date.now()) / 60000));

  const ownedItems = CHEST_ITEMS.filter(it => (st.inv[it.id] || 0) > 0);

  main.innerHTML = `
    <div style="padding:4px;">
      <div style="background:linear-gradient(135deg, #1e1b4b, #0f172a); border:2px solid var(--col-yellow); border-radius:12px; padding:13px; margin-bottom:12px; color:#f8fafc;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <h2 style="color:#facc15; font-size:19px;">🧰 Moje Truhla & Spoření</h2>
          <span style="font-size:15px; font-weight:bold; color:#facc15;">${coins} ${coinSvg}</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
          <div style="background:rgba(0,0,0,0.35); border:1px solid #475569; border-radius:8px; padding:8px; text-align:center;">
            <div style="font-size:11px; color:#cbd5e1;">Hodnota pokladů</div>
            <div style="font-size:18px; font-weight:bold; color:#38bdf8;">${st.value} ${coinSvg}</div>
            <div style="font-size:10px; color:#4ade80;">+${dailyYield} / den (5 %)</div>
          </div>
          <div style="background:rgba(0,0,0,0.35); border:1px solid #facc15; border-radius:8px; padding:8px; text-align:center;">
            <div style="font-size:11px; color:#cbd5e1;">Naspořený úrok</div>
            <div id="chest-live-savings" style="font-size:18px; font-weight:bold; color:#facc15; font-family:monospace;">${st.liveSavings.toFixed(3)} ${coinSvg}</div>
            <div style="font-size:10px; color:#cbd5e1;">Při 25+ lze směnit za 💎</div>
          </div>
        </div>

        <div class="grid-2" style="gap:8px;">
          <button class="action-btn green" style="margin-top:0; padding:9px 6px; font-size:13px; ${wholeCoins < 1 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="withdrawChestSavings()">
            Vybrat celé (+${wholeCoins} ${coinSvg})
          </button>
          <button class="action-btn" style="margin-top:0; padding:9px 6px; font-size:13px; background:#0284c7; color:#fff; ${st.liveSavings < 25 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="convertChestSavingsToDiamond()">
            25 úroku ➔ +1 💎
          </button>
        </div>

        ${(xpLeftMin > 0 || st.boosts.nextMinigame) ? `
          <div style="margin-top:9px; padding-top:8px; border-top:1px dashed #475569; font-size:12px; display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
            ${xpLeftMin > 0 ? `<span style="color:#4ade80; font-weight:bold;">⚡ Aktivní 2× XP: zbývá ${xpLeftMin} min</span>` : ''}
            ${st.boosts.nextMinigame ? `<span style="color:#facc15; font-weight:bold;">🎟️ Příští minihra: ${st.boosts.nextMinigame === 'SNAKE' ? '🐍 Had' : '🃏 Pexeso'}</span>` : ''}
          </div>
        ` : ''}
      </div>

      <h3 style="color:var(--col-active-tab); font-size:15px; margin:8px 0;">📦 Obsah mé Truhly (${ownedItems.reduce((a, it) => a + (st.inv[it.id] || 0), 0)} ks)</h3>
      ${ownedItems.length === 0 ? `
        <div style="background:var(--col-card); border:1px dashed var(--col-card-border); border-radius:10px; padding:14px; text-align:center; font-size:13px; color:var(--col-text-muted); margin-bottom:14px;">
          Truhla je zatím prázdná. Kup si první 💎 Diamant nebo poklad níže a začni spořit!
        </div>
      ` : `
        <div style="display:flex; flex-direction:column; gap:7px; margin-bottom:14px;">
          ${ownedItems.map(it => {
            const cnt = st.inv[it.id] || 0;
            return `
              <div style="background:var(--col-card); border:1px solid var(--col-green); border-radius:9px; padding:9px 11px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div>
                  <b style="font-size:15px; color:var(--col-yellow);">${it.name} ×${cnt}</b>
                  <div style="font-size:11px; color:var(--col-text-muted);">${it.desc}</div>
                </div>
                <div style="display:flex; gap:6px;">
                  ${it.kind === 'consumable' ? `<button class="toggle-btn on" style="font-size:12px; padding:5px 10px;" onclick="useChestItem('${it.id}')">Použít</button>` : ''}
                  <button class="toggle-btn" style="font-size:12px; padding:5px 9px;" onclick="sellChestItem('${it.id}')">Prodat (+${it.cost} ${coinSvg})</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}

      <h3 style="color:var(--col-yellow); font-size:15px; margin:8px 0;">🛒 Koupit do Truhly (100% vratné bez poplatku)</h3>
      <div style="display:flex; flex-direction:column; gap:7px; margin-bottom:14px;">
        ${CHEST_ITEMS.map(it => `
          <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:9px; padding:9px 11px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <b style="font-size:15px; color:var(--col-text);">${it.name}</b>
              <div style="font-size:11px; color:var(--col-text-muted);">${it.desc}</div>
            </div>
            <button class="toggle-btn on" style="font-size:12px; padding:6px 10px; white-space:nowrap; ${coins < it.cost ? 'opacity:0.4;' : ''}" onclick="buyChestItem('${it.id}')">
              Koupit (${it.cost} ${coinSvg})
            </button>
          </div>
        `).join('')}
      </div>

      <div class="action-btn" onclick="stopChestLiveTimer(); setScreen('SHOP');">◀️ Zpět do Obchodu a Profilu</div>
    </div>
  `;

  chestLiveTimer = setInterval(() => {
    if (currentScreen !== "CHEST" || !currentUser) { stopChestLiveTimer(); return; }
    const el = document.getElementById("chest-live-savings");
    if (el) {
      const liveSt = getUserChestState(currentUser.name);
      el.innerHTML = `${liveSt.liveSavings.toFixed(3)} ${coinSvg}`;
    }
  }, 1000);
}
