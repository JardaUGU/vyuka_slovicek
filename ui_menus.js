/**
 * MODUL PRO VYKRESLOVÁNÍ MENU A OBRAZOVEK (UI MENUS)
 */

function renderScreen() {
  try {
    if (typeof updateFooter === 'function') updateFooter();
    if (typeof updateStudyTimerUI === 'function') updateStudyTimerUI();
    if (typeof updateTTSBtnUI === "function") updateTTSBtnUI();
    if (currentScreen !== "CHEST" && typeof stopChestLiveTimer === "function") stopChestLiveTimer();

    const main = document.getElementById("main-content");
    const bUser = document.getElementById("badge-user");
    const bSubj = document.getElementById("badge-subj");
    const bGroup = document.getElementById("badge-group");

    if (bUser) {
      bUser.innerText = currentUser ? currentUser.name : "Uživatel";
      bUser.onclick = () => {
        if (currentUser) setScreen('SELECT_SUBJECT');
        else setScreen('SELECT_USER');
      };
    }

    if (bSubj) {
      bSubj.onclick = () => {
        if (["SHOP", "ADVENT", "REQUESTS"].includes(currentScreen)) return;
        if (["AVATAR_SHOP", "CHEST", "PETS"].includes(currentScreen)) { setScreen("SHOP"); return; }
        const sLow = (selectedSubject || "").toLowerCase();
        if (sLow.includes("cesta") || sLow.includes("postupn") || sLow.includes("inteligentn")) setScreen("CAMPAIGN_HUB");
        else setScreen("SELECT_GROUP");
      };
    }
    if (bGroup) {
      bGroup.onclick = () => {
        const sLow = (selectedSubject || "").toLowerCase();
        if (sLow.includes("cesta") || sLow.includes("postupn") || sLow.includes("inteligentn")) setScreen("CAMPAIGN_HUB");
        else setScreen("SELECT_GAME");
      };
    }

    if (currentScreen === "SELECT_USER" || !currentUser) {
      document.body.setAttribute('data-theme', 'default');
    } else if (!(currentScreen === "SHOP" && typeof previewingSkin !== 'undefined' && previewingSkin)) {
      document.body.setAttribute('data-theme', currentUser.activeTheme || 'default');
    }

    if (currentScreen === "SELECT_USER" || !currentUser) {
      _renderSelectUser(main, bSubj, bGroup);
    }
    else if (currentScreen === "SELECT_SUBJECT") {
      _renderSelectSubject(main, bSubj, bGroup);
    }
    else if (currentScreen === "ADVENT") {
      if (typeof renderAdventScreen === "function") renderAdventScreen(main, bSubj, bGroup);
    }
    else if (currentScreen === "REQUESTS") {
      _renderRequestsScreen(main, bSubj, bGroup);
    }
    else if (currentScreen === "CHEST") {
      if (typeof renderChestScreen === "function") renderChestScreen(main, bSubj, bGroup);
    }
    else if (currentScreen === "PETS") {
      if (typeof renderPetsScreen === "function") renderPetsScreen(main, bSubj, bGroup);
    }
    else if (currentScreen === "SHOP") {
      _renderShop(main, bSubj, bGroup);
    }
    else if (currentScreen === "AVATAR_SHOP") {
      _renderAvatarShop(main, bSubj, bGroup);
    }
    else if (currentScreen === "SELECT_GROUP" || currentScreen === "SELECT_MATH_OP") {
      _renderSelectGroup(main, bSubj, bGroup);
    }
    else if (currentScreen === "CAMPAIGN_HUB") {
      _renderCampaignHub(main, bSubj, bGroup);
    }
    else if (currentScreen === "SELECT_GAME") {
      _renderSelectGame(main, bSubj, bGroup);
    }
    else if (currentScreen === "SELECT_SEQ_ITEM") {
      _renderSelectSeqItem(main, bSubj, bGroup);
    }
    else if (currentScreen === "SELECT_PEXESO_SIZE") {
      _renderSelectPexesoSize(main, bSubj, bGroup);
    }
    else if (currentScreen === "PLAYING") {
      if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = selectedSubject; }
      if (bGroup) { bGroup.style.display = "flex"; bGroup.innerText = selectedGroupKey; }
      if (typeof renderActiveGame === "function") renderActiveGame(main);
    }

  } catch (err) {
    console.error("Kritická chyba v renderScreen:", err);
    document.getElementById("main-content").innerHTML = `<div style="text-align:center;padding:30px;color:red;">Kritická chyba zobrazení.<br><br>${err.message}</div>`;
  }
}

function _buildUserCardHtml(u, rankIdx) {
  const g = parseInt(u.grade) || 2;
  const localSec = typeof loadUserStudyTime === 'function' ? loadUserStudyTime(u.name) : 0;
  const cloudSec = (typeof appData !== 'undefined' && appData.syncDate === getTodayDateStr()) ? Math.round(Number(u.todayMinutes || 0) * 60) : 0;
  const uSec = Math.max(localSec, cloudSec);

  const uMin = Math.floor(uSec / 60);
  const targetM = u.targetMinutes || 15;
  const isDone = uMin >= targetM;
  const st = (typeof getUserStreakStatus === 'function') ? getUserStreakStatus(u.name) : { effectiveStreak: (u.streak || 0), state: 'NONE', rawStreak: (u.streak || 0) };
  let streakLabel = `🔥 Série: ${st.effectiveStreak} dní`;
  if (st.state === 'FREEZABLE') streakLabel = `🧊 Série: ${st.effectiveStreak} dní (zachraň!)`;
  else if (st.state === 'BROKEN') streakLabel = `💔 Série: 0 (bylo ${st.rawStreak})`;

  const chSt = typeof getUserChallengeStatus === 'function' ? getUserChallengeStatus(u.name) : null;
  const chalLine = chSt && (chSt.effectiveStreak > 0 || chSt.claimableMilestones.length > 0)
    ? `<span style="font-size:11px;color:${chSt.claimableMilestones.length > 0 ? 'var(--col-yellow)' : 'var(--col-green)'};font-weight:bold;">🛡️ Výzva: ${chSt.effectiveStreak}/30 ${chSt.claimableMilestones.length > 0 ? '🎁' : ''}</span>`
    : '';

  const coins = Number(u.coins || 0);
  const freezes = typeof getUserItemCount === 'function' ? getUserItemCount(u.name, "Zmrazeni") : 0;
  const cSt = typeof getUserChestState === 'function' ? getUserChestState(u.name) : null;
  const diamonds = (cSt && cSt.inv && cSt.inv.diamond) ? cSt.inv.diamond : 0;

  const uPets = typeof getUserPets === 'function' ? getUserPets(u.name) : [];
  const petsIcons = uPets.map(p => (typeof renderPetIcon === 'function') ? renderPetIcon(p.type, 16) : '🐾').join(' ');

  const hasPin = !!(u.pin !== undefined ? u.pin : localStorage.getItem(`user_pin_${u.name.toLowerCase().trim()}`));
  const themesArr = typeof getUserUnlockedThemes === 'function' ? getUserUnlockedThemes(u.name) : [];
  const unlockedSkins = themesArr.filter(t => t !== 'default').map(t => {
    const s = typeof APP_SKINS !== 'undefined' ? APP_SKINS.find(x => x.id === t) : null;
    return s ? s.name.split(' ')[0] : t;
  }).join(' ');

  const uLvl = (typeof getLevelInfo === 'function' && typeof getUserXp === 'function')
    ? getLevelInfo(getUserXp(u.name))
    : { level: 1, totalXp: 0, pct: 0 };
  const uWeekXp = (typeof getUserWeeklyXp === 'function') ? getUserWeeklyXp(u.name) : 0;

  let podiumCls = "";
  let rankBadge = `<span class="podium-rank-badge">#${rankIdx + 1}</span>`;
  let avSize = 58;
  if (rankIdx === 0) { podiumCls = "podium-1"; rankBadge = `<span class="podium-rank-badge gold">🥇 1. místo</span>`; avSize = 72; }
  else if (rankIdx === 1) { podiumCls = "podium-2"; rankBadge = `<span class="podium-rank-badge silver">🥈 2. místo</span>`; avSize = 62; }
  else if (rankIdx === 2) { podiumCls = "podium-3"; rankBadge = `<span class="podium-rank-badge bronze">🥉 3. místo</span>`; avSize = 62; }

  const coinSvg = typeof coinIcon === 'function' ? coinIcon(14) : '🪙';

  return `
    <div class="tile ${podiumCls}" style="${isDone && rankIdx > 2 ? 'border-color:var(--col-yellow);' : ''} position:relative;" onclick="if(typeof selectUser === 'function') selectUser('${u.name.replace(/'/g, "\\'")}', ${g}, ${targetM})">
      <div style="position:absolute; top:7px; left:7px;">${rankBadge}</div>
      ${hasPin ? `<div style="position:absolute; top:7px; right:8px; font-size:15px;">🔒</div>` : ''}
      <div style="margin-top:14px; margin-bottom:4px;">${typeof renderAvatarSVG === 'function' ? renderAvatarSVG(u.name, avSize) : ''}</div>
      <h2>${u.name}</h2>
      <p>${g >= 10 && g < 90 ? `${g - 9}. ročník SŠ` : (g <= 9 ? `${g}. tř.` : 'Dospělý')}</p>
      <p style="color:var(--col-orange);margin-top:4px;cursor:pointer;text-decoration:underline dotted;" onclick="openStreakModal('${u.name.replace(/'/g, "\\'")}', event)">${streakLabel} 📅</p>
      ${chalLine ? `<div>${chalLine}</div>` : ''}
      <p style="color:${isDone ? 'var(--col-yellow)' : 'var(--col-text-muted)'};margin-top:2px;font-weight:bold;">⏱️ Dnes: ${uMin}/${targetM} min ${isDone ? '★' : ''}</p>
      <div class="user-xp-box">
        <div>🏆 Týden: <b style="color:var(--col-yellow);">${uWeekXp} XP</b></div>
        <div style="color:var(--col-active-tab);">⚡ Lv.${uLvl.level} · Celkem: <b>${uLvl.totalXp} XP</b></div>
        <div class="bargraph-track" style="height:4px;margin-top:3px;"><div class="bargraph-fill" style="width:${uLvl.pct}%;background:linear-gradient(90deg,#3b82f6,#a855f7);"></div></div>
      </div>
      <p style="color:var(--col-text-muted);margin-top:5px;font-size:12px;background:rgba(0,0,0,0.2);padding:3px 7px;border-radius:6px;min-height:22px;">
        ${coinSvg} ${coins} ${diamonds > 0 ? `| 💎 ${diamonds}` : ''} | 🧊 ${freezes}x | 🐍 ${u.maxSnake || 0}
        ${petsIcons ? `<br>${petsIcons}` : ''}
        ${unlockedSkins ? `<br>🎨 ${unlockedSkins}` : ''}
      </p>
    </div>
  `;
}

function _renderSelectUser(main, bSubj, bGroup) {
  if (bSubj) bSubj.style.display = "none";
  if (bGroup) bGroup.style.display = "none";

  const uList = typeof appData !== 'undefined' && appData.users ? appData.users : [];
  if (uList.length === 0) {
    main.innerHTML = `<div style="text-align:center;padding:30px;"><p style="margin-bottom:15px;">Načítám profily z tabulky...</p></div>`;
    return;
  }

  const rankedUsers = [...uList].sort((a, b) => {
    const wa = typeof getUserWeeklyXp === 'function' ? getUserWeeklyXp(a.name) : 0;
    const wb = typeof getUserWeeklyXp === 'function' ? getUserWeeklyXp(b.name) : 0;
    if (wb !== wa) return wb - wa;
    const xa = typeof getUserXp === 'function' ? getUserXp(a.name) : 0;
    const xb = typeof getUserXp === 'function' ? getUserXp(b.name) : 0;
    if (xb !== xa) return xb - xa;
    return a.name.localeCompare(b.name, 'cs');
  });

  let html = `<h2 style="font-size:18px;margin-bottom:12px;text-align:center;color:var(--col-yellow);">🏆 Kdo se jde učit?</h2>`;

  html += `<div class="podium-first-wrap">${_buildUserCardHtml(rankedUsers[0], 0)}</div>`;

  if (rankedUsers.length >= 2) {
    html += `<div class="grid-2" style="margin-top:10px;">`;
    html += _buildUserCardHtml(rankedUsers[1], 1);
    if (rankedUsers.length >= 3) {
      html += _buildUserCardHtml(rankedUsers[2], 2);
    }
    html += `</div>`;
  }

  if (rankedUsers.length > 3) {
    html += `<div class="podium-rest-divider">Další soutěžící</div>`;
    html += `<div class="grid-2">`;
    html += rankedUsers.slice(3).map((u, i) => _buildUserCardHtml(u, i + 3)).join('');
    html += `</div>`;
  }

  html += (typeof renderWeeklyLeaderboardBox === 'function' ? renderWeeklyLeaderboardBox() : '');
  main.innerHTML = html;
}

function _renderSelectSubject(main, bSubj, bGroup) {
  if (bSubj) bSubj.style.display = "none";
  if (bGroup) bGroup.style.display = "none";

  const userG = parseInt(currentUser.grade) || 2;
  const subjs = {};
  (appData.items || []).forEach(it => { if (typeof isItemAllowedForGrade === 'function' && isItemAllowedForGrade(it, userG)) subjs[it.subject] = (subjs[it.subject] || 0) + 1; });

  const coins = typeof getUserCoins === 'function' ? getUserCoins(currentUser.name) : 0;
  const freezes = typeof getUserItemCount === 'function' ? getUserItemCount(currentUser.name, "Zmrazeni") : 0;
  const unlocked = typeof getUserUnlockedThemes === 'function' ? getUserUnlockedThemes(currentUser.name) : [];
  const skinCount = unlocked.length;

  const chestSt = typeof getUserChestState === 'function' ? getUserChestState(currentUser.name) : null;
  const diamonds = (chestSt && chestSt.inv && chestSt.inv.diamond) ? chestSt.inv.diamond : 0;
  const xp2Active = (chestSt && chestSt.boosts && chestSt.boosts.xp2Until > Date.now());

  const petsInfo = typeof getActivePetsXpInfo === 'function' ? getActivePetsXpInfo(currentUser.name) : { totalCount: 0, fedCount: 0, bonusPct: 0 };
  const chSt = typeof getUserChallengeStatus === 'function' ? getUserChallengeStatus(currentUser.name) : null;
  const hasChalReward = !!(chSt && chSt.claimableMilestones && chSt.claimableMilestones.length > 0);

  const xpTotal = typeof getUserXp === 'function' ? getUserXp(currentUser.name) : 0;
  const xpWeek = typeof getUserWeeklyXp === 'function' ? getUserWeeklyXp(currentUser.name) : 0;
  const lvlInfo = typeof getLevelInfo === 'function' ? getLevelInfo(xpTotal) : { level: 1, currentLevelXp: 0, nextLevelXp: 250, pct: 0, totalXp: 0 };
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(16) : '🪙';

  let adventTileHtml = "";
  if (typeof getAdventContext === "function") {
    const advCtx = getAdventContext();
    if (advCtx.isDecember || advCtx.isCountdown) {
      const advSt = getUserAdventState(currentUser.name);
      const availCount = typeof getAdventAvailableCount === "function" ? getAdventAvailableCount(currentUser.name) : 0;
      const canOpen = availCount > 0;
      let advSub = "";
      if (!advCtx.isDecember) {
        const dLeft = Math.max(1, 31 - advCtx.day);
        advSub = `Začíná 1. 12. (za ${dLeft} ${dLeft === 1 ? 'den' : (dLeft < 5 ? 'dny' : 'dní')})`;
      } else if (advSt.days.length >= 24) {
        advSub = `🎉 Všech 24 okének otevřeno!`;
      } else if (canOpen) {
        const w = availCount === 1 ? '1 okénko' : (availCount < 5 ? `${availCount} okénka` : `${availCount} okének`);
        advSub = `<span style="color:var(--col-yellow);font-weight:bold;">🎁 Máš k otevření ${w}!</span>`;
      } else {
        advSub = `Splň denní limit a otevři 1 okénko (${advSt.days.length}/24)`;
      }

      adventTileHtml = `
        <div class="tile" style="background:linear-gradient(135deg, #14532d, #7f1d1d); border:2px solid ${canOpen ? 'var(--col-yellow)' : '#ef4444'}; margin-bottom:10px; padding:11px 14px; cursor:pointer;" onclick="setScreen('ADVENT')">
          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="font-size:30px;">🎄</span>
              <div style="text-align:left;">
                <h2 style="color:var(--col-yellow);margin-bottom:2px;font-size:17px;">Adventní kalendář</h2>
                <p style="color:#fef9c3;font-size:12px;">${advSub}</p>
              </div>
            </div>
            <span style="font-size:20px;color:var(--col-yellow);font-weight:bold;">${canOpen ? '🎁' : '➔'}</span>
          </div>
        </div>
      `;
    }
  }

  let html = `
    ${userG >= 90 ? `
      <div class="filter-bar">
        <span>👑 Režim Dospělý: Vidíš úlohy ze všech ročníků</span>
      </div>
    ` : ''}

    <div class="tile" style="border-color:var(--col-yellow);margin-bottom:10px;padding:12px 14px;cursor:pointer;align-items:stretch;" onclick="if(typeof setScreen==='function') setScreen('SHOP')">
      <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
        <div style="display:flex;align-items:center;gap:12px;">
          ${typeof renderAvatarSVG === 'function' ? renderAvatarSVG(currentUser.name, 46) : '<span style="font-size:32px;">🛒</span>'}
          <div style="text-align:left;">
            <h2 style="color:var(--col-yellow);margin-bottom:2px;font-size:17px;">Obchod, Výzva, Mazlíčci ${hasChalReward ? '🎁' : ''}</h2>
            <p style="color:var(--col-text-muted);font-size:12px;">⚡ Lv.${lvlInfo.level} ${xp2Active ? '<b style="color:var(--col-green);">(2× XP!)</b>' : ''} · Celkem: <b style="color:var(--col-text);">${lvlInfo.totalXp} XP</b> · 🏆 Týden: <b style="color:var(--col-yellow);">${xpWeek} XP</b></p>
            ${chSt ? `<p style="color:${hasChalReward ? 'var(--col-yellow)' : 'var(--col-green)'};font-size:11px;font-weight:bold;margin-top:1px;">🛡️ Čistá výzva: ${chSt.effectiveStreak}/30 d. ${hasChalReward ? '· 🎁 Odměna připravena!' : ''}</p>` : ''}
          </div>
        </div>
        <div style="text-align:right;">
          <div style="color:var(--col-yellow);font-size:17px;font-weight:bold;">${coins} ${coinSvg} ${diamonds > 0 ? `· ${diamonds}💎` : ''}</div>
          <div style="color:var(--col-active-tab);font-size:12px;margin-top:2px;">🧊 ${freezes}x | 🎨 ${skinCount}${petsInfo.totalCount > 0 ? ` | 🐾 ${petsInfo.fedCount}/${petsInfo.totalCount}` : ''}</div>
        </div>
      </div>
      <div style="margin-top:8px;">
        <div class="bargraph-track" style="height:6px;">
          <div class="bargraph-fill" style="width:${lvlInfo.pct}%;background:linear-gradient(90deg,#3b82f6,#a855f7);"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--col-text-muted);margin-top:3px;">
          <span>Postup do Lv.${lvlInfo.level + 1}: ${lvlInfo.currentLevelXp} / ${lvlInfo.nextLevelXp} XP</span>
          <span>${lvlInfo.pct} %</span>
        </div>
      </div>
    </div>

    ${adventTileHtml}

    <div class="grid-2">
      ${!subjs["Matematika"] ? `
        <div class="tile" style="border-color:var(--col-active-tab);" onclick="if(typeof chooseSubject === 'function') chooseSubject('Matematika')">
          <h2 style="color:var(--col-active-tab);">🔢 Matematika</h2><p>Výběr operací a dril</p>
        </div>
      ` : ''}
  `;

  Object.keys(subjs).forEach(s => {
    const sLow = s.toLowerCase();
    const isCesta = sLow.includes("cesta") || sLow.includes("postupn") || sLow.includes("inteligentn");
    const isMat = (s === "Matematika");
    const stl = isCesta ? 'border-color:var(--col-green);' : (isMat ? 'border-color:var(--col-active-tab);' : '');
    const ikn = isCesta ? '🚀 ' : (isMat ? '🔢 ' : '');
    html += `<div class="tile" style="${stl}" onclick="if(typeof chooseSubject==='function') chooseSubject('${s.replace(/'/g, "\\'")}')"><h2>${ikn}${s}</h2><p>${isMat ? 'Dril + ' + subjs[s] + ' úloh' : subjs[s] + ' úloh'}</p></div>`;
  });

  html += `</div>`;

  const reqCount = (typeof appData !== 'undefined' && Array.isArray(appData.requests)) ? appData.requests.length : 0;
  html += `
    <div class="tile" style="margin-top:12px; border-color:var(--col-active-tab); flex-direction:row; justify-content:space-between; padding:12px 14px;" onclick="setScreen('REQUESTS')">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:24px;">💡</span>
        <div style="text-align:left;">
          <h2 style="font-size:15px; color:var(--col-active-tab); margin-bottom:2px;">Požadavky na vylepšení</h2>
          <p style="font-size:12px;">Napiš nápad nebo chybu (${reqCount} v seznamu)</p>
        </div>
      </div>
      <span style="font-size:18px; color:var(--col-active-tab); font-weight:bold;">➔</span>
    </div>
  `;

  main.innerHTML = html;
}

function _renderShop(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "🛒 Obchod a Profil"; }
  if (bGroup) bGroup.style.display = "none";

  const freezes = typeof getUserItemCount === 'function' ? getUserItemCount(currentUser.name, "Zmrazeni") : 0;
  const unlockedThemes = typeof getUserUnlockedThemes === 'function' ? getUserUnlockedThemes(currentUser.name) : [];
  const activeTheme = typeof getUserActiveTheme === 'function' ? getUserActiveTheme(currentUser.name) : 'default';
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(15) : '🪙';

  const chestSt = typeof getUserChestState === 'function' ? getUserChestState(currentUser.name) : null;
  const diamonds = (chestSt && chestSt.inv && chestSt.inv.diamond) ? chestSt.inv.diamond : 0;
  const chestVal = chestSt ? chestSt.value : 0;
  const chestSav = chestSt ? chestSt.liveSavings.toFixed(2) : "0.00";

  const petsInfo = typeof getActivePetsXpInfo === 'function' ? getActivePetsXpInfo(currentUser.name) : { totalCount: 0, fedCount: 0, bonusPct: 0 };
  const petFood = typeof getPetFoodCount === 'function' ? getPetFoodCount(currentUser.name) : 0;

  const uKey = currentUser.name.toLowerCase().trim();
  const u = (appData.users || []).find(x => x.name.toLowerCase().trim() === uKey);
  const hasPin = !!(u && u.pin) || !!localStorage.getItem(`user_pin_${uKey}`);

  let masteredSet = new Set();
  let storiesSet = new Set();
  const prog = (appData.progress && appData.progress[uKey]) ? appData.progress[uKey] : {};

  for (const key in prog) {
    if (key.includes(":::STORY") || key.includes("STORY")) {
      if (Number(prog[key]) >= 1) {
        const parts = key.split(":::");
        const storyTitle = (parts.length >= 2 ? parts[1] : key).trim().toLowerCase();
        storiesSet.add(storyTitle);
      }
    } else {
      if (Number(prog[key]) >= 2) masteredSet.add(key);
    }
  }
  const storyPrefix = `story_done_${uKey}_`;
  for (let i = 0; i < localStorage.length; i++) {
    const lKey = localStorage.key(i);
    if (lKey && lKey.startsWith(storyPrefix) && localStorage.getItem(lKey) === "1") {
      storiesSet.add(lKey.slice(storyPrefix.length).trim().toLowerCase());
    }
  }

  main.innerHTML = `
    <div style="padding:4px;">
      <div class="tile" style="border-color:var(--col-green); flex-direction:row; justify-content:space-between; padding:12px 14px; margin-bottom:10px; background:linear-gradient(135deg, #064e3b, #18263e);" onclick="setScreen('PETS')">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-size:34px;">🐾</span>
          <div style="text-align:left;">
            <h2 style="color:#4ade80; font-size:17px; margin-bottom:2px;">Pokojíček mazlíčků</h2>
            <p style="color:#cbd5e1; font-size:12px;">Zvířátka: ${petsInfo.fedCount}/${petsInfo.totalCount} sytých | 🍖 ${petFood} | +${petsInfo.bonusPct}% XP</p>
          </div>
        </div>
        <span style="font-size:20px; color:#4ade80; font-weight:bold;">➔</span>
      </div>

      <div class="tile" style="border-color:var(--col-yellow); flex-direction:row; justify-content:space-between; padding:12px 14px; margin-bottom:10px; background:linear-gradient(135deg, #1e1b4b, #18263e);" onclick="setScreen('CHEST')">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-size:34px;">🧰</span>
          <div style="text-align:left;">
            <h2 style="color:#facc15; font-size:17px; margin-bottom:2px;">Moje Truhla, 💎 a Spoření</h2>
            <p style="color:#cbd5e1; font-size:12px;">💎 ${diamonds} | Hodnota: ${chestVal} ${coinSvg} | Úrok: +${chestSav}</p>
          </div>
        </div>
        <span style="font-size:20px; color:#facc15; font-weight:bold;">➔</span>
      </div>

      <div class="tile" style="border-color:var(--col-active-tab); flex-direction:row; justify-content:space-between; padding:12px 14px; margin-bottom:15px;" onclick="setScreen('AVATAR_SHOP')">
        <div style="display:flex; align-items:center; gap:12px;">
          ${typeof renderAvatarSVG === 'function' ? renderAvatarSVG(currentUser.name, 64) : ''}
          <div style="text-align:left;">
            <h2 style="color:var(--col-active-tab); font-size:17px; margin-bottom:2px;">👕 Šatník panáčka</h2>
            <p style="font-size:12px;">Postava, čepice, brýle, oblek, mazlíček</p>
          </div>
        </div>
        <span style="font-size:20px; color:var(--col-active-tab); font-weight:bold;">➔</span>
      </div>

      ${typeof renderXpLevelCard === 'function' ? renderXpLevelCard(currentUser.name) : ''}

      <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:12px; padding:15px; margin-bottom:15px; text-align:center;">
         <h2 style="color:var(--col-active-tab); font-size:19px; margin-bottom:12px;">🎓 Průkaz studenta</h2>
         <div style="display:flex; justify-content:space-around; align-items:center;">
            <div>
               <div style="font-size:26px; font-weight:bold; color:var(--col-yellow);">${masteredSet.size}</div>
               <div style="font-size:12px; color:var(--col-text-muted);">Zlatých úloh</div>
            </div>
            <div>
               <div style="font-size:26px; font-weight:bold; color:var(--col-green);">${storiesSet.size}</div>
               <div style="font-size:12px; color:var(--col-text-muted);">Příběhů</div>
            </div>
            <div>
               <div style="font-size:26px; font-weight:bold; color:#10b981;">${currentUser.maxSnake || 0}</div>
               <div style="font-size:12px; color:var(--col-text-muted);">Rekord Hada</div>
            </div>
         </div>
      </div>
      ${typeof renderStreakHistoryBox === 'function' ? renderStreakHistoryBox(currentUser.name) : ''}
      ${typeof renderChallengeCard === 'function' ? renderChallengeCard(currentUser.name) : ''}
      ${typeof renderWeeklyLeaderboardBox === 'function' ? renderWeeklyLeaderboardBox() : ''}

      <div style="background:var(--col-card);border:1px solid var(--col-card-border);border-radius:12px;padding:14px;margin-bottom:15px;display:flex;justify-content:space-between;align-items:center;">
         <div><b style="font-size:16px;">🔐 Ochrana profilu</b><p style="font-size:12px;color:var(--col-text-muted);margin-top:2px;">Zamez ostatním ve vstupu do tvého účtu.</p></div>
         <button class="action-btn" style="margin:0;padding:8px 12px;font-size:14px;" onclick="if(typeof setUserPIN==='function') setUserPIN()">${hasPin ? 'Změnit PIN' : 'Nastavit PIN'}</button>
      </div>

      <div style="background:var(--col-card);border:1px solid var(--col-card-border);border-radius:12px;padding:14px;margin-bottom:15px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div><b style="font-size:16px;">🧊 Zmrazení série</b><p style="font-size:12px;color:var(--col-text-muted);margin-top:2px;">Ochrání tvou sérii, když vynecháš den.</p></div>
          <span style="font-size:15px;color:var(--col-active-tab);font-weight:bold;margin-left:8px;">Máš: ${freezes}x</span>
        </div>
        <button class="action-btn" style="padding:10px;font-size:15px;width:100%;margin-top:6px;" onclick="if(typeof buyFreeze==='function') buyFreeze()">Koupit zmrazení (Cena: 20 ${coinSvg})</button>
      </div>

      <div style="background:var(--col-card);border:1px solid var(--col-card-border);border-radius:12px;padding:14px;margin-bottom:15px;">
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${typeof APP_SKINS !== 'undefined' ? APP_SKINS.map(skin => {
            const isUnlocked = unlockedThemes.includes(skin.id); const isActive = activeTheme === skin.id; const isPreview = typeof previewingSkin !== 'undefined' && previewingSkin === skin.id;
            return `
              <div style="display:flex;flex-direction:column;background:var(--col-bg);padding:10px 12px;border-radius:8px;border:1px solid ${isActive ? 'var(--col-active-tab)' : 'var(--col-card-border)'};">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                  <div><b style="color:var(--col-yellow);font-size:15px;">${skin.name}</b><p style="font-size:12px;color:var(--col-text-muted);margin-top:2px;">${skin.desc}</p></div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${isActive ? `<span style="color:var(--col-green);font-size:12px;font-weight:bold;padding:6px 10px;background:rgba(34,197,94,0.1);border-radius:6px;border:1px solid var(--col-green);">✅ Aktivní</span>`
                      : isUnlocked ? `<button class="toggle-btn on" style="font-size:13px;padding:6px 14px;" onclick="if(typeof equipSkin==='function') equipSkin('${skin.id}')">Nasadit</button>`
                      : (isPreview ? `<button class="toggle-btn" style="font-size:12px;padding:4px 8px;" onclick="if(typeof cancelPreview==='function') cancelPreview()">Zrušit náhled</button>
                                      <button class="toggle-btn on" style="font-size:13px;padding:6px 10px;" onclick="if(typeof buySkin==='function') buySkin('${skin.id}', ${skin.cost})">Koupit (${skin.cost} ${coinSvg})</button>`
                      : `<button class="toggle-btn" style="font-size:12px;padding:6px 10px;border-color:var(--col-active-tab);" onclick="if(typeof previewSkin==='function') previewSkin('${skin.id}')">👁️ Náhled</button>`)}
                  </div>
                </div>
              </div>
            `;
          }).join('') : ''}
        </div>
      </div>
      <div class="action-btn" style="margin-top:15px;" onclick="if(typeof cancelPreview==='function') cancelPreview(); if(typeof setScreen==='function') setScreen('SELECT_SUBJECT')">◀️ Zpět k výběru předmětů</div>
    </div>
  `;
}

function _renderSelectGroup(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = selectedSubject; }
  if (bGroup) bGroup.style.display = "none";

  let html = "";

  if (selectedSubject === "Matematika") {
    let ops = [
      { id: "FRACTIONS_STEP", title: "Zlomky (Krokově)", desc: "Sčítání a odčítání formou řešení na papíře." },
      { id: "EXPR_QUADRATIC", title: "Algebraické výrazy", desc: "Zadávej libovolné mezikroky roznásobení (x+a)²." },
      { id: "EQ_KEYBOARD", title: "Rovnice (Klávesnice)", desc: "Upravuj libovolně obě strany rovnice přes klávesnici." },
      { id: "EQ_FRACTIONS", title: "Rovnice se zlomky", desc: "Nácvik odstranění zlomku z rovnice." },
      { id: "ADD_SUB_20_NO", title: "+ a - do 20", desc: "12 + 5, 17 - 4" },
      { id: "MUL_SMALL", title: "Malá násobilka", desc: "Základy násobení" }
    ];
    html += `
      <h2 style="font-size:18px;margin-bottom:10px;text-align:center;color:var(--col-yellow);">Nekonečný trénink:</h2>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;">
        ${ops.map(o => `
          <div class="tile" style="flex-direction:row;justify-content:space-between;padding:12px;text-align:left; ${o.id.startsWith('EQ_') || o.id === 'EXPR_QUADRATIC' || o.id === 'FRACTIONS_STEP' ? 'border-color:var(--col-green);' : ''}" onclick="if(typeof startMathPractice==='function') startMathPractice('${o.id}', '${o.title}')">
            <div><h2 style="${o.id.startsWith('EQ_') || o.id === 'EXPR_QUADRATIC' || o.id === 'FRACTIONS_STEP' ? 'color:var(--col-green);' : ''}">${o.title}</h2><p>${o.desc}</p></div>
            <span style="color:var(--col-active-tab);font-weight:bold;font-size:20px;">➔</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  const groupsMap = {};
  if (activeItems && activeItems.length > 0) {
    activeItems.forEach(it => {
      const k = (typeof viewMode !== 'undefined' && viewMode === "LESSONS") ? it.lesson : it.topic;
      if (!k) return; if (!groupsMap[k]) groupsMap[k] = { name: k, count: 0, raw: [] };
      groupsMap[k].count++; groupsMap[k].raw.push(it);
    });

    const groupsArr = Object.values(groupsMap);
    window._currentGroupsList = groupsArr;

    let selectedTotalItems = 0;
    if (typeof selectedMultiGroups !== "undefined" && selectedMultiGroups.size > 0) {
      groupsArr.forEach(g => {
        if (selectedMultiGroups.has(g.name)) selectedTotalItems += g.count;
      });
    }

    html += `
      <h2 style="font-size:18px;margin-bottom:10px;text-align:center;color:var(--col-yellow);">${selectedSubject === "Matematika" ? "Úlohy a testy z tabulky:" : "Výběr lekce / tématu:"}</h2>
      <div class="filter-bar">
        <button class="toggle-btn ${typeof viewMode !== 'undefined' && viewMode === 'LESSONS' ? 'on' : ''}" onclick="if(typeof viewMode !== 'undefined') { viewMode='LESSONS'; if(typeof selectedMultiGroups!=='undefined') selectedMultiGroups.clear(); renderScreen(); }">Lekce</button>
        <button class="toggle-btn ${typeof viewMode !== 'undefined' && viewMode === 'TOPICS' ? 'on' : ''}" onclick="if(typeof viewMode !== 'undefined') { viewMode='TOPICS'; if(typeof selectedMultiGroups!=='undefined') selectedMultiGroups.clear(); renderScreen(); }">Témata</button>
      </div>
      ${(typeof selectedMultiGroups !== "undefined" && selectedMultiGroups.size > 0) ? `
        <div style="background:var(--col-card); border:2px solid #8b5cf6; border-radius:12px; padding:10px; margin-bottom:12px;">
          <div class="action-btn" style="margin-top:0; background:linear-gradient(135deg, #8b5cf6, #3b82f6); border-color:#c4b5fd; font-size:16px; padding:12px;" onclick="startMultiGroupSelection(false)">
            🧠 SPUSTIT CHYTROU LEKCI (${selectedMultiGroups.size}× · ${selectedTotalItems} úloh)
          </div>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="toggle-btn on" style="flex:1; padding:7px; font-size:13px;" onclick="startMultiGroupSelection(true)">🎮 Ostatní hry z výběru</button>
            <button class="toggle-btn" style="padding:7px 12px; font-size:13px;" onclick="clearMultiGroups()">✕ Zrušit</button>
          </div>
        </div>
      ` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${groupsArr.map((g, idx) => {
          const mPct = (typeof getGroupMasteryPercent === "function") ? getGroupMasteryPercent(g.raw, selectedSubject) : 0;
          const isChecked = (typeof selectedMultiGroups !== "undefined" && selectedMultiGroups.has(g.name));
          return `
            <div class="tile" style="flex-direction:row;align-items:center;gap:10px;padding:10px 12px;${isChecked ? 'border-color:#8b5cf6;box-shadow:0 0 8px rgba(139,92,246,0.35);' : ''}" onclick="if(typeof chooseGroup==='function') chooseGroup(window._currentGroupsList[${idx}].name)">
              <button type="button" class="toggle-btn ${isChecked ? 'on' : ''}" style="width:32px;height:32px;padding:0;font-size:17px;flex-shrink:0;border-radius:8px;display:flex;align-items:center;justify-content:center;" onclick="toggleMultiGroupByIdx(${idx}, event)" title="Přidat do chytré lekce">
                ${isChecked ? '✓' : ''}
              </button>
              <div style="flex:1;min-width:0;text-align:left;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <h2 style="margin-bottom:0;overflow:hidden;text-overflow:ellipsis;">${g.name}</h2>
                  <span style="color:var(--col-active-tab);font-size:13px;white-space:nowrap;">${g.count} úloh</span>
                </div>
                <div class="bargraph-track" style="height:6px;margin-top:6px;"><div class="bargraph-fill" style="width:${mPct}%;"></div></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (selectedSubject !== "Matematika") {
    html += `<div style="text-align:center;padding:20px;color:var(--col-text-muted);">V tomto předmětu zatím nejsou žádné úlohy.</div>`;
  }

  main.innerHTML = html;
}

function _renderCampaignHub(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = selectedSubject; }
  if (bGroup) bGroup.style.display = "none";

  const vItems = typeof getVocabItems === 'function' ? getVocabItems() : [];
  let lessons = [...new Set(vItems.map(it => it.lesson))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  let userMinLvl = 1;
  const subjNorm = selectedSubject.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
  if (currentUser && currentUser.startLevels) {
    for (let k in currentUser.startLevels) { if (subjNorm.includes(k) || k.includes(subjNorm)) { userMinLvl = Number(currentUser.startLevels[k]) || 1; break; } }
  }

  let currentLessonIndex = 0;
  for (let i = 0; i < lessons.length; i++) {
    let num = parseInt(lessons[i].replace(/\D/g, '')) || 1;
    if (num <= userMinLvl) currentLessonIndex = i;
  }

  const itemsByLesson = {};
  activeItems.forEach(it => {
    if (!it.lesson) return;
    if (!itemsByLesson[it.lesson]) itemsByLesson[it.lesson] = [];
    itemsByLesson[it.lesson].push(it);
  });

  const lessonPcts = lessons.map(l =>
    (typeof getGroupMasteryPercent === "function") ? getGroupMasteryPercent(itemsByLesson[l] || [], selectedSubject) : 0
  );

  for (let i = currentLessonIndex; i < lessons.length; i++) {
    if (lessonPcts[i] < 85) {
      currentLessonIndex = i;
      break;
    }
    currentLessonIndex = i;
  }

  let cefrHtml = "";
  if (/angli|nemc|spanel|franc|ital|rust|rusk/i.test(subjNorm)) {
    const cefrPct = Math.min(100, Math.max(0, Math.round((currentLessonIndex / Math.max(1, lessons.length - 1)) * 100)));
    cefrHtml = `
      <div style="width: 100%; max-width: 320px; margin: 5px auto 14px auto;">
        <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:5px; font-weight:bold;">
           <span style="color:${cefrPct < 25 ? 'var(--col-text)' : 'var(--col-text-muted)'};">A1</span>
           <span style="color:${cefrPct >= 25 && cefrPct < 50 ? 'var(--col-text)' : 'var(--col-text-muted)'};">A2</span>
           <span style="color:${cefrPct >= 50 && cefrPct < 75 ? 'var(--col-text)' : 'var(--col-text-muted)'};">B1</span>
           <span style="color:${cefrPct >= 75 ? 'var(--col-text)' : 'var(--col-text-muted)'};">B2</span>
        </div>
        <div class="bargraph-track" style="height:6px; border-radius:3px;">
          <div class="bargraph-fill" style="width:${cefrPct}%; background:linear-gradient(90deg, #3b82f6, #8b5cf6);"></div>
        </div>
      </div>
    `;
  }

  const activeLessonName = lessons[currentLessonIndex] || "";
  const activeLessonPct = lessonPcts[currentLessonIndex] || 0;
  const activeProgressHtml = activeLessonName ? `
    <div style="width:100%; max-width:320px; margin: 0 auto 18px auto; background:var(--col-card); border:1px solid var(--col-card-border); border-radius:10px; padding:8px 12px; text-align:left;">
      <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:bold; margin-bottom:5px;">
        <span style="color:var(--col-yellow);">📍 ${activeLessonName}</span>
        <span style="color:var(--col-active-tab);">${activeLessonPct} % <span style="color:var(--col-text-muted);font-weight:normal;">(cíl 85 %)</span></span>
      </div>
      <div class="bargraph-track" style="height:8px; position:relative;">
        <div class="bargraph-fill" style="width:${activeLessonPct}%;"></div>
        <div style="position:absolute; left:85%; top:0; bottom:0; width:2px; background:var(--col-yellow); opacity:0.9;" title="Hranice odemčení dalšího levelu: 85 %"></div>
      </div>
    </div>
  ` : '';

  let storiesByLesson = {};
  const userG = parseInt(currentUser.grade) || 2;
  let allSubjectItems = (appData.items || []).filter(it => it.subject === selectedSubject && (typeof isItemAllowedForGrade === 'function' ? isItemAllowedForGrade(it, userG) : true));
  allSubjectItems.forEach(it => {
    if (it.type && it.type.toUpperCase().includes('PRIBEH')) {
      let t = it.topic || 'Příběh';
      if (!storiesByLesson[it.lesson]) storiesByLesson[it.lesson] = [];
      if (!storiesByLesson[it.lesson].some(s => s.title === t)) {
        let sItems = allSubjectItems.filter(x => x.topic === t && x.type.toUpperCase().includes('PRIBEH'));
        storiesByLesson[it.lesson].push({ title: t, items: sItems });
      }
    }
  });

  const offsetsX = [0, -35, -70, -90, -50, 10, 60, 85, 45, -15, -60, -85, -35, 25, 75, 95, 55, 0, -45, -80];
  const offsetsY = [120, 150, 110, 140, 160, 115, 135, 155, 125, 145];
  const MAP_WIDTH = 340; const CENTER_X = MAP_WIDTH / 2; const PADDING_TOP = 40;

  let nodeYPositions = []; let currentY = PADDING_TOP;
  for (let i = 0; i < lessons.length; i++) {
    nodeYPositions.push(currentY);
    currentY += offsetsY[i % offsetsY.length];
  }
  let svgHeight = currentY + 30;
  let pathStringAll = ""; let pathStringDone = ""; let mapNodesHtml = "";

  lessons.forEach((l, i) => {
    let isCompleted = i < currentLessonIndex;
    let isActive = i === currentLessonIndex;
    let isLocked = i > currentLessonIndex;
    let pct = lessonPcts[i] || 0;

    let cx = CENTER_X + offsetsX[i % offsetsX.length]; let cy = nodeYPositions[i];
    let cmd = i === 0 ? "M" : "L";
    pathStringAll += `${cmd} ${cx} ${cy} `;
    if (i <= currentLessonIndex) pathStringDone += `${cmd} ${cx} ${cy} `;

    let nodeClass = isActive ? "active" : (isCompleted ? "completed" : "locked");
    let icon = isActive ? "▶️" : (isCompleted ? "⭐" : "🔒");
    let labelText = (isActive || isCompleted) ? `${l} · ${pct} %` : l;

    let activeRingHtml = "";
    if (isActive) {
      const r = 50;
      const circ = 2 * Math.PI * r;
      const offset = circ * (1 - Math.min(100, Math.max(0, pct)) / 100);
      activeRingHtml = `
        <svg width="110" height="110" viewBox="0 0 110 110" style="position:absolute; left:50%; top:50%; transform:translate(-50%, -50%) rotate(-90deg); pointer-events:none; z-index:1;">
          <circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="5" />
          <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--col-yellow)" stroke-width="5" stroke-linecap="round"
                  stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
        </svg>
      `;
    }

    let storyHtml = "";
    if (storiesByLesson[l]) {
      storiesByLesson[l].forEach((story) => {
        let isDone = (typeof isStoryCompleted === "function") && isStoryCompleted(story.title, story.items);
        let storyClass = isDone ? "done" : ""; let storyIcon = isDone ? "📖" : "🎁";
        let storySide = cx <= CENTER_X ? `left: 100%; margin-left: 14px;` : `right: 100%; margin-right: 14px;`;
        let clickAction = isLocked
          ? `event.stopPropagation(); alert('Tento příběh se odemkne, až se dostaneš do této lekce.');`
          : `event.stopPropagation(); if(typeof startStory==='function') startStory('${story.title.replace(/'/g, "\\'")}');`;
        storyHtml += `<div class="map-story-btn ${storyClass}" style="position: absolute; ${storySide} top: 50%; transform: translateY(-50%); z-index: 10;" onpointerdown="event.stopPropagation();" onclick="${clickAction}" title="${story.title}">${storyIcon}</div>`;
      });
    }

    let gamesBtnHtml = "";
    if (isActive) {
      const hasStoryOnNode = !!(storiesByLesson[l] && storiesByLesson[l].length > 0);
      const offsetPx = hasStoryOnNode ? (14 + storiesByLesson[l].length * 54) : 14;
      const gameSide = cx <= CENTER_X ? `left: 100%; margin-left: ${offsetPx}px;` : `right: 100%; margin-right: ${offsetPx}px;`;
      const gameCls = isCompleted ? "done" : "";
      gamesBtnHtml = `<div class="map-story-btn map-game-btn ${gameCls}" style="position: absolute; ${gameSide} top: 50%; transform: translateY(-50%); z-index: 10;" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation(); if(typeof openCampaignGames==='function') openCampaignGames('${l.replace(/'/g, "\\'")}');" title="Vybrat hru pro ${l}">🎮</div>`;
    }

    let clickAction = "";
    if (isActive || isCompleted) clickAction = `if(typeof selectedGroupKey !== 'undefined') selectedGroupKey = '${l.replace(/'/g, "\\'")}'; if(typeof startCampaign==='function') startCampaign();`;

    mapNodesHtml += `
      <div class="map-node ${nodeClass}" ${isActive ? 'id="active-lesson-node"' : ''} style="position: absolute; left: ${cx}px; top: ${cy}px; transform: translate(-50%, -50%); z-index: 2;" onclick="${clickAction}">
         ${activeRingHtml}<div class="map-label ${isActive ? 'active' : ''}">${labelText}</div>${icon}${storyHtml}${gamesBtnHtml}
      </div>`;
  });

  main.innerHTML = `
    <div style="text-align:center; padding:15px 10px 0 10px;"><h2 style="color:var(--col-active-tab);font-size:26px;margin-bottom:8px;">Cesta k mistrovství</h2>${cefrHtml}${activeProgressHtml}</div>
    <div style="position: relative; width: ${MAP_WIDTH}px; height: ${svgHeight}px; margin: 0 auto; overflow: visible;">
       <svg width="${MAP_WIDTH}" height="${svgHeight}" style="position:absolute; top:0; left:0; z-index:1; pointer-events:none;">
          <path d="${pathStringAll}" stroke="var(--col-card-border)" stroke-width="24" fill="none" stroke-linejoin="round" stroke-linecap="round" />
          <path d="${pathStringAll}" stroke="var(--col-card-alt)" stroke-width="16" fill="none" stroke-linejoin="round" stroke-linecap="round" />
          <path d="${pathStringDone}" stroke="#166534" stroke-width="24" fill="none" stroke-linejoin="round" stroke-linecap="round" />
          <path d="${pathStringDone}" stroke="var(--col-green)" stroke-width="16" fill="none" stroke-linejoin="round" stroke-linecap="round" />
       </svg>
       ${mapNodesHtml}
    </div>
  `;

  setTimeout(() => {
    const activeNode = document.getElementById('active-lesson-node');
    if (activeNode) activeNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 100);
}

function _renderSelectGame(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; }
  if (bGroup) { bGroup.style.display = "flex"; bGroup.innerText = selectedGroupKey; }

  const vItems = typeof getVocabItems === 'function' ? getVocabItems() : [];
  const qItems = typeof getQuizItems === 'function' ? getQuizItems() : [];
  const sItems = typeof getSeqItems === 'function' ? getSeqItems() : [];
  const quickMode = typeof getQuickChoiceMode === 'function' ? getQuickChoiceMode() : null;
  const isCestaSubj = /cesta|postupn|inteligentn/i.test(selectedSubject || '');
  const onlyGames = (typeof gamesOnlyMode !== 'undefined' && gamesOnlyMode === true) || isCestaSubj;
  let html = "";

  if (!onlyGames) {
    if (vItems.length > 0 || qItems.length > 0) {
      html += `
        <div class="action-btn" style="background:linear-gradient(135deg, #8b5cf6, #3b82f6); border-color:#c4b5fd; margin-bottom:5px; padding:16px; font-size:20px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);" onclick="if(typeof startSmartMix==='function') startSmartMix()">
          🧠 SPUSTIT CHYTRÝ TRÉNINK
        </div>
      `;
    }

    html += `
      <div style="margin: 18px 0 10px 0; border-bottom: 2px solid var(--col-card-border); padding-bottom: 5px;">
        <h3 style="color:var(--col-active-tab); font-size:16px; text-transform:uppercase; letter-spacing:1px;">📚 Studium</h3>
      </div>
      <div class="grid-2">
    `;
    if (vItems.length > 0) {
      html += `
        <div class="tile" onclick="if(typeof startGame==='function') startGame('CARDS')"><h2>1. Karty</h2><p>Čtení (${vItems.length})</p></div>
        <div class="tile" style="border-color:var(--col-green);" onclick="if(typeof startGame==='function') startGame('ADAPTIVE')">
          <h2 style="color:var(--col-green);">2. Zkoušení</h2><p>${typeof testingDirection !== 'undefined' && testingDirection === 'DIR_OUT' ? '🇨🇿 ➔ Cizí' : 'Cizí ➔ 🇨🇿'}</p>
        </div>
        <div class="tile" onclick="if(typeof startGame==='function') startGame('SCRAMBLE')"><h2>3. Skládání</h2><p>Pravopis</p></div>
      `;
    }
    if (qItems.length > 0) {
      html += `<div class="tile" style="border-color:var(--col-green);" onclick="if(typeof startGame==='function') startGame('QUIZ')"><h2 style="color:var(--col-green);">📝 Kvíz</h2><p>${qItems.length} otázek</p></div>`;
    }
    if (sItems.length > 0) {
      html += `<div class="tile" style="border-color:var(--col-yellow);" onclick="if(typeof openSequenceMenu==='function') openSequenceMenu()"><h2 style="color:var(--col-yellow);">⏱️ Řada na čas</h2><p>${sItems.length} úloh</p></div>`;
    }
    html += `</div>`;
  }

  html += `
    <div style="margin: ${onlyGames ? '6px' : '22px'} 0 10px 0; border-bottom: 2px solid var(--col-card-border); padding-bottom: 5px;">
      <h3 style="color:var(--col-yellow); font-size:16px; text-transform:uppercase; letter-spacing:1px;">🎮 Hry ${onlyGames ? `(${selectedGroupKey})` : ''}</h3>
    </div>
    <div class="grid-2">
  `;

  const hasGameVocab = vItems.length > 0 || (onlyGames && typeof getGameVocabItems === "function" && getGameVocabItems(3).length > 0);
  if (hasGameVocab) {
    html += `
      <div class="tile" onclick="if(typeof setScreen==='function') setScreen('SELECT_PEXESO_SIZE')"><h2>🃏 Pexeso</h2><p>Hledání dvojic</p></div>
      <div class="tile" style="border-color:var(--col-green);" onclick="if(typeof startSnakeGame === 'function') startSnakeGame()">
        <h2 style="color:var(--col-green);">🐍 Had</h2><p>Pravopis na čas</p>
      </div>
      <div class="tile" style="border-color:var(--col-active-tab);" onclick="if(typeof startTargetGame === 'function') startTargetGame()">
        <h2 style="color:var(--col-active-tab);">🎯 Střelba</h2><p>Přetahování na čas</p>
      </div>
    `;
  }

  const translateCheckPool = (typeof getGameVocabItems === "function")
    ? getGameVocabItems(3, it => it.question.split(' ').length <= 2 && !it.question.includes('.'))
    : vItems.filter(it => it.question.split(' ').length <= 2 && !it.question.includes('.'));
  let translateEligible = translateCheckPool.length >= 3;

  if (translateEligible) {
    html += `
      <div class="tile" style="border-color:var(--col-orange);" onclick="if(typeof startArcadeGame==='function') startArcadeGame('TRANSLATE')">
        <h2 style="color:var(--col-orange);">☄️ Padající slova</h2><p>Rychlý překlad</p>
      </div>
    `;
  }
  if (quickMode) {
    let modeLabel = quickMode;
    if (quickMode === "DER_DIE_DAS") modeLabel = "Členy der/die/das";
    else if (quickMode === "A_AN") modeLabel = "Členy a / an";
    else if (quickMode === "I_Y") modeLabel = "Doplňování i / y";
    html += `
      <div class="tile" style="border-color:var(--col-orange);" onclick="if(typeof startArcadeGame==='function') startArcadeGame('${quickMode}')">
        <h2 style="color:var(--col-orange);">☄️ Padající slova</h2><p>${modeLabel}</p>
      </div>
    `;
  }
  if (!hasGameVocab && !translateEligible && !quickMode && (onlyGames || (qItems.length === 0 && sItems.length === 0))) {
    html += `<div style="grid-column:span 2;text-align:center;padding:20px;color:var(--col-text-muted);">V této lekci nejsou žádná data ke hraní.</div>`;
  }
  html += `</div>`;
  main.innerHTML = html;
}

function _renderSelectSeqItem(main, bSubj, bGroup) {
  if (bGroup) { bGroup.style.display = "flex"; bGroup.innerText = selectedGroupKey; }
  const sItems = typeof getSeqItems === 'function' ? getSeqItems() : [];
  main.innerHTML = `
    <h2 style="font-size:18px;margin-bottom:12px;text-align:center;color:var(--col-yellow);">Vyber, co chceš skládat:</h2>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${sItems.map((it, idx) => `
        <div class="tile" style="border-color:var(--col-yellow);padding:15px;" onclick="if(typeof selectedSeqIndex !== 'undefined') selectedSeqIndex=${idx}; if(typeof startGame==='function') startGame('SEQ');">
          <h2 style="color:var(--col-yellow);">${it.question}</h2>
          <p>${it.answer.split('|').length} položek v řadě</p>
        </div>
      `).join('')}
    </div>
  `;
}

function _renderSelectPexesoSize(main, bSubj, bGroup) {
  if (bGroup) { bGroup.style.display = "flex"; bGroup.innerText = selectedGroupKey; }
  main.innerHTML = `
    <h2 style="font-size:18px;margin-bottom:12px;text-align:center;color:var(--col-yellow);">Vyber velikost pexesa:</h2>
    <div class="grid-2">
      <div class="tile" onclick="if(typeof startPexesoGame === 'function') startPexesoGame(3)"><h2>6 KARET</h2><p>3 dvojice</p></div>
      <div class="tile" onclick="if(typeof startPexesoGame === 'function') startPexesoGame(4)"><h2>8 KARET</h2><p>4 dvojice</p></div>
      <div class="tile" onclick="if(typeof startPexesoGame === 'function') startPexesoGame(6)"><h2>12 KARET</h2><p>6 dvojic</p></div>
      <div class="tile" onclick="if(typeof startPexesoGame === 'function') startPexesoGame(8)"><h2>16 KARET</h2><p>8 dvojic</p></div>
    </div>
  `;
}

function renderStreakHistoryBox(userName) {
  if (typeof getUserStreakStatus !== "function") return "";
  const st = getUserStreakStatus(userName);

  const daysHtml = st.days.map(d => {
    let cls = "empty";
    let icon = "·";
    if (d.state === "DONE") { cls = "done"; icon = "🔥"; }
    else if (d.state === "FREEZE") { cls = "freeze"; icon = "🧊"; }
    else if (d.state === "PENDING_FREEZE") { cls = "freeze pending"; icon = "🧊"; }
    else if (d.state === "MISSED") { cls = "missed"; icon = "💔"; }
    else if (d.state === "TODAY_PENDING") { cls = "today"; icon = "⏳"; }

    return `
      <div class="streak-day ${cls}" title="${d.dateStr}: ${d.minutes}/${d.targetMin} min">
        <div class="streak-day-name">${d.label}</div>
        <div class="streak-day-icon">${icon}</div>
        <div class="streak-day-min">${d.minuteLabel || (d.minutes + 'm')}</div>
      </div>
    `;
  }).join('');

  return `
    <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:12px; padding:12px; margin-bottom:15px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <b style="font-size:15px; color:var(--col-orange);">🔥 Posledních 7 dní série</b>
        <span style="font-size:12px; color:var(--col-active-tab);">🧊 Zmrazení: ${st.freezes}×</span>
      </div>
      <div class="streak-strip">${daysHtml}</div>
      <div style="font-size:12px; color:var(--col-text-muted); text-align:center; margin-top:8px; line-height:1.35;">
        ${st.message}
      </div>
      <div style="display:flex; justify-content:center; gap:10px; font-size:10px; color:var(--col-text-muted); margin-top:6px; opacity:0.85;">
        <span>🔥 Splněno</span><span>🧊 Zmrazeno</span><span>💔 Vynecháno</span><span>⏳ Dnes</span>
      </div>
    </div>
  `;
}

function renderXpLevelCard(userName) {
  if (typeof getUserXp !== "function" || typeof getLevelInfo !== "function") return "";
  const info = getLevelInfo(getUserXp(userName));
  const wXp = getUserWeeklyXp(userName);
  const stXp = getStreakXpInfo(userName);

  const bonusText = stXp.bonusPct > 0
    ? `🔥 Bonus série (${stXp.streak} d.): <b style="color:var(--col-green);">+${stXp.bonusPct} % XP</b>`
    : `🔥 Série 3+ dní = <b>+15 až +50 % XP</b> navíc`;

  const formulaHint = `<div style="font-size:10px; color:var(--col-text-muted); margin-top:4px; text-align:center;">💡 Správná odpověď = 10 XP × série × sytí mazlíčci × lektvar 2× XP</div>`;

  return `
    <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:12px; padding:12px; margin-bottom:15px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
        <b style="font-size:16px; color:var(--col-active-tab);">⚡ Úroveň ${info.level}</b>
        <span style="font-size:12px; color:var(--col-text); font-weight:bold;">
          Celkem XP: <b style="color:var(--col-active-tab);">${info.totalXp}</b> &nbsp;|&nbsp; Týdenní (Po–Ne): <b style="color:var(--col-yellow);">${wXp}</b>
        </span>
      </div>
      <div class="bargraph-track" style="height:10px;">
        <div class="bargraph-fill" style="width:${info.pct}%; background:linear-gradient(90deg, #3b82f6, #a855f7);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--col-text-muted); margin-top:5px;">
        <span>Do úrovně ${info.level + 1}: ${info.currentLevelXp} / ${info.nextLevelXp} XP</span>
        <span>${info.pct} %</span>
      </div>
      <div style="font-size:11px; color:var(--col-text-muted); margin-top:6px; text-align:center;">${bonusText}</div>
      ${formulaHint}
    </div>
  `;
}

function renderWeeklyLeaderboardBox() {
  const uList = (typeof appData !== 'undefined' && Array.isArray(appData.users)) ? appData.users : [];
  if (uList.length === 0 || typeof getUserWeeklyXp !== "function") return "";

  const ranked = uList.map(u => {
    const totalXp = getUserXp(u.name);
    const lvl = getLevelInfo(totalXp).level;
    const wXp = getUserWeeklyXp(u.name);
    return { name: u.name, level: lvl, weeklyXp: wXp, totalXp: totalXp };
  }).sort((a, b) => (b.weeklyXp - a.weeklyXp) || (b.totalXp - a.totalXp));

  const maxW = Math.max(1, ranked[0].weeklyXp);
  const medals = ['🥇', '🥈', '🥉'];
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(12) : '🪙';

  const lastW = (typeof appData !== 'undefined' && appData.lastLeagueWinners && Array.isArray(appData.lastLeagueWinners.winners))
    ? appData.lastLeagueWinners
    : null;
  const lastBanner = (lastW && lastW.winners.length > 0) ? `
    <div style="background:rgba(250,204,21,0.12); border:1px solid var(--col-yellow); border-radius:8px; padding:6px 8px; margin-bottom:8px; font-size:11px; text-align:center;">
      <b style="color:var(--col-yellow);">🎉 Výherci minulého týdne:</b><br>
      ${lastW.winners.map(w => `${medals[w.rank - 1] || ''} <b>${w.name}</b> (+${w.coins} ${coinSvg})`).join(' · ')}
    </div>
  ` : '';

  return `
    <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:12px; padding:12px; margin-top:14px; margin-bottom:15px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:8px;">
        <b style="font-size:15px; color:var(--col-yellow);">🏆 Týdenní rodinná liga</b>
        <span style="font-size:11px; color:var(--col-text-muted);">Po–Ne · 🥇50 🥈35 🥉20 ${coinSvg}</span>
      </div>
      ${lastBanner}
      <div style="display:flex; flex-direction:column; gap:6px;">
        ${ranked.map((r, idx) => {
          const isMe = (typeof currentUser !== 'undefined' && currentUser && currentUser.name.toLowerCase().trim() === r.name.toLowerCase().trim());
          const pct = Math.round((r.weeklyXp / maxW) * 100);
          return `
            <div style="background:var(--col-card-alt); border:1px solid ${isMe ? 'var(--col-active-tab)' : 'var(--col-card-border)'}; border-radius:8px; padding:6px 10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; margin-bottom:3px;">
                <span style="display:inline-flex;align-items:center;gap:6px;">
                  <b>${medals[idx] || (idx + 1) + '.'}</b>
                  ${typeof renderAvatarSVG === 'function' ? renderAvatarSVG(r.name, 26) : ''}
                  <b>${r.name}</b> <span style="font-size:11px; color:var(--col-active-tab);">Lv.${r.level}</span>
                </span>
                <span><b style="color:var(--col-yellow);">${r.weeklyXp} XP</b> <span style="font-size:10px;color:var(--col-text-muted);">(${r.totalXp})</span></span>
              </div>
              <div class="bargraph-track" style="height:5px;">
                <div class="bargraph-fill" style="width:${pct}%; background:${idx === 0 ? 'linear-gradient(90deg, #facc15, #f97316)' : 'linear-gradient(90deg, var(--col-active-tab), var(--col-green))'};"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function _renderAvatarShop(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "👕 Šatník panáčka"; }
  if (bGroup) bGroup.style.display = "none";

  const coins = getUserCoins(currentUser.name);
  const owned = getUserAvatarItems(currentUser.name);
  const realEquip = getUserAvatarEquip(currentUser.name);
  const displayEquip = avatarPreviewEquip || realEquip;
  const activeTab = typeof avatarShopTab !== 'undefined' ? avatarShopTab : 'hat';
  const coinSvg = typeof coinIcon === 'function' ? coinIcon(15) : '🪙';

  const catItems = AVATAR_ITEMS.filter(it => it.slot === activeTab);
  const canRemove = ['hat', 'glasses', 'pet'].includes(activeTab);

  main.innerHTML = `
    <div style="padding:4px;">
      <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:12px; padding:12px; margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
        ${renderAvatarSVG(currentUser.name, 108, displayEquip)}
        <div style="flex:1;">
          <h2 style="color:var(--col-active-tab); font-size:18px; margin-bottom:4px;">${currentUser.name}</h2>
          <p style="font-size:15px; color:var(--col-yellow); font-weight:bold; margin-bottom:6px;">Máš: ${coins} ${coinSvg}</p>
          ${avatarPreviewEquip ? `<p style="font-size:12px; color:var(--col-orange); font-weight:bold;">👁️ Režim náhledu</p>` : `<p style="font-size:12px; color:var(--col-text-muted);">Vyber kategorii a nakombinuj styl!</p>`}
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:12px;">
        ${AVATAR_CATEGORIES.map(c => `
          <button class="toggle-btn ${activeTab === c.id ? 'on' : ''}" style="padding:8px 4px; font-size:12px;" onclick="avatarShopTab='${c.id}'; renderScreen();">${c.label}</button>
        `).join('')}
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        ${canRemove ? `
          <div class="tile" style="${!realEquip[activeTab] ? 'border-color:var(--col-green);' : ''}" onclick="equipAvatarItem('${activeTab}', '')">
            <h2 style="font-size:15px;">🚫 Sundat</h2>
            <p>${!realEquip[activeTab] ? '✅ Sundáno' : 'Nasadit nic'}</p>
          </div>
        ` : ''}
        ${catItems.map(it => {
          const isOwned = owned.includes(it.id);
          const isEquipped = realEquip[it.slot] === it.id;
          const isPreview = avatarPreviewEquip && avatarPreviewEquip[it.slot] === it.id;
          return `
            <div class="tile" style="${isEquipped ? 'border-color:var(--col-green);' : (isPreview ? 'border-color:var(--col-yellow);' : '')}">
              <h2 style="font-size:15px; color:var(--col-yellow);">${it.name}</h2>
              <div style="display:flex; gap:6px; margin-top:6px; flex-wrap:wrap; justify-content:center;">
                ${isEquipped ? `<span style="color:var(--col-green); font-size:12px; font-weight:bold;">✅ Nasazeno</span>`
                  : isOwned ? `<button class="toggle-btn on" style="font-size:12px;" onclick="equipAvatarItem('${it.slot}', '${it.id}')">Nasadit</button>`
                  : `
                    <button class="toggle-btn" style="font-size:12px;" onclick="previewAvatarItem('${it.slot}', '${it.id}')">👁️ Zkusit</button>
                    <button class="toggle-btn on" style="font-size:12px; ${coins < it.cost ? 'opacity:0.4;' : ''}" onclick="buyAvatarItem('${it.id}')">Koupit (${it.cost} ${coinSvg})</button>
                  `}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="action-btn" onclick="cancelAvatarPreview(); setScreen('SHOP');">◀️ Zpět do Obchodu a Profilu</div>
    </div>
  `;
}

function escapeReqHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getPendingRequestsQueue() {
  try { return JSON.parse(localStorage.getItem("pending_requests") || "[]") || []; } catch(e) { return []; }
}

function flushPendingRequests() {
  const q = getPendingRequestsQueue();
  if (q.length === 0) return;
  localStorage.removeItem("pending_requests");
  q.forEach((item, idx) => {
    try {
      const fd = new URLSearchParams();
      fd.append("action", "add_request");
      fd.append("user", item.user || "");
      fd.append("text", item.text || "");
      fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true })
        .catch(() => {
          const cur = getPendingRequestsQueue();
          cur.push(item);
          localStorage.setItem("pending_requests", JSON.stringify(cur));
        });
    } catch(e) {}
  });
}

function submitImprovementRequest() {
  if (!currentUser) return;
  const inp = document.getElementById("req-input-text");
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) { alert("Napiš prosím nejprve svůj nápad nebo popis chyby."); return; }

  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  if (!Array.isArray(appData.requests)) appData.requests = [];
  appData.requests.unshift({
    row: 0,
    date: dateStr,
    author: currentUser.name,
    text: text,
    status: "Nový",
    note: ""
  });
  if (typeof saveAppDataToCache === "function") saveAppDataToCache(appData);

  try {
    const fd = new URLSearchParams();
    fd.append("action", "add_request");
    fd.append("user", currentUser.name);
    fd.append("text", text);
    fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true })
      .catch(() => {
        const cur = getPendingRequestsQueue();
        cur.push({ user: currentUser.name, text: text });
        localStorage.setItem("pending_requests", JSON.stringify(cur));
      });
  } catch(e) {}

  if (typeof sndOk === "function") sndOk();
  if (typeof hideSystemKeyboard === "function") hideSystemKeyboard();
  renderScreen();
}

function changeRequestStatus(idx, newStatus) {
  if (!Array.isArray(appData.requests) || !appData.requests[idx]) return;
  const req = appData.requests[idx];
  req.status = newStatus;
  if (typeof saveAppDataToCache === "function") saveAppDataToCache(appData);

  if (req.row >= 2) {
    try {
      const fd = new URLSearchParams();
      fd.append("action", "update_request_status");
      fd.append("row", String(req.row));
      fd.append("status", newStatus);
      fetch(API_URL, { method: "POST", mode: "no-cors", body: fd, keepalive: true });
    } catch(e) {}
  }
  renderScreen();
}

function _renderRequestsScreen(main, bSubj, bGroup) {
  if (bSubj) { bSubj.style.display = "flex"; bSubj.innerText = "💡 Požadavky"; }
  if (bGroup) bGroup.style.display = "none";

  const list = (typeof appData !== "undefined" && Array.isArray(appData.requests)) ? appData.requests : [];
  const isAdmin = currentUser && (parseInt(currentUser.grade) || 2) >= 90;

  const statusMeta = (st) => {
    const low = String(st || "Nový").toLowerCase();
    if (low.includes("hotov")) return { cls: "done", icon: "✅" };
    if (low.includes("řeš") || low.includes("res") || low.includes("plán")) return { cls: "progress", icon: "🛠️" };
    if (low.includes("zamít") || low.includes("zamit")) return { cls: "rejected", icon: "❌" };
    return { cls: "new", icon: "🆕" };
  };

  main.innerHTML = `
    <div style="padding:4px;">
      <div style="background:var(--col-card); border:1.5px solid var(--col-active-tab); border-radius:12px; padding:12px; margin-bottom:14px;">
        <h2 style="color:var(--col-yellow); font-size:18px; margin-bottom:6px;">💡 Nový požadavek na vylepšení</h2>
        <p style="font-size:12px; color:var(--col-text-muted); margin-bottom:8px;">Chybí ti tu něco, nebo jsi narazil(a) na chybu? Napiš to sem a uloží se to do tabulky.</p>
        <textarea id="req-input-text" rows="3" maxlength="800"
          placeholder="Např. Přidat odměny za..., Opravit slovíčko..."
          style="width:100%; padding:10px; border-radius:8px; border:1.5px solid var(--col-card-border); background:var(--col-card-alt); color:var(--col-text); font-size:14px; resize:vertical; user-select:text; -webkit-user-select:text;"></textarea>
        <button class="action-btn green" style="width:100%; margin-top:8px; padding:10px; font-size:15px;" onclick="submitImprovementRequest()">
          📤 Odeslat požadavek
        </button>
      </div>

      <h3 style="color:var(--col-active-tab); font-size:15px; margin-bottom:8px;">📋 Seznam požadavků (${list.length})</h3>
      ${list.length === 0 ? `
        <div style="background:var(--col-card); border:1px dashed var(--col-card-border); border-radius:10px; padding:16px; text-align:center; font-size:13px; color:var(--col-text-muted); margin-bottom:12px;">
          Zatím tu nejsou žádné požadavky. Buď první!
        </div>
      ` : `
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${list.map((r, idx) => {
            const meta = statusMeta(r.status);
            return `
              <div style="background:var(--col-card); border:1px solid var(--col-card-border); border-radius:10px; padding:10px 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:5px;">
                  <span style="font-size:12px; color:var(--col-text-muted);">
                    <b style="color:var(--col-yellow);">${escapeReqHtml(r.author || 'Neznámý')}</b> · ${escapeReqHtml(r.date)}
                  </span>
                  <span class="req-status-badge ${meta.cls}">${meta.icon} ${escapeReqHtml(r.status || 'Nový')}</span>
                </div>
                <div style="font-size:14px; color:var(--col-text); line-height:1.4; white-space:pre-wrap; user-select:text; -webkit-user-select:text;">${escapeReqHtml(r.text)}</div>
                ${r.note ? `<div style="margin-top:6px; padding:5px 8px; background:var(--col-card-alt); border-left:3px solid var(--col-active-tab); border-radius:4px; font-size:12px; color:var(--col-text-muted);">💬 ${escapeReqHtml(r.note)}</div>` : ''}
                ${isAdmin && r.row >= 2 ? `
                  <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
                    <button class="toggle-btn ${r.status === 'Nový' ? 'on' : ''}" style="font-size:11px; padding:3px 8px;" onclick="changeRequestStatus(${idx}, 'Nový')">🆕 Nový</button>
                    <button class="toggle-btn ${r.status === 'V řešení' ? 'on' : ''}" style="font-size:11px; padding:3px 8px;" onclick="changeRequestStatus(${idx}, 'V řešení')">🛠️ V řešení</button>
                    <button class="toggle-btn ${r.status === 'Hotovo' ? 'on' : ''}" style="font-size:11px; padding:3px 8px;" onclick="changeRequestStatus(${idx}, 'Hotovo')">✅ Hotovo</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}

      <div class="action-btn" onclick="setScreen('SELECT_SUBJECT')">◀️ Zpět k výběru předmětů</div>
    </div>
  `;
}
