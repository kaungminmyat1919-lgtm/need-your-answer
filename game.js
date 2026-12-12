/**
 * Main game controller for "Vow of Blades & Roses".
 * Orchestrates prologue, the 3 timed typing stages ("I", "LOVE", "YOU"),
 * real-time combat choreography, power upgrades, and the romantic ending.
 */
(() => {
  const STAGE_CONFIGS = [
    {
      stageNum: 1,
      word: 'I',
      title: 'Stage I — Awakening',
      tierAfter: 1,
      powerPercentAfter: 44,
      monsterHpAfter: 72,
      tierLabelBefore: 'Mortal Courage',
      tierLabelAfter: 'Awakened Strength',
      introBanner: 'Stage 1: Type "I" within 20s to grant Prince Anyartar strength!',
      upgradeBanner: '"I" — Strength Awakens! Anyartar surges forward, yet the monster still stands!',
      endingPowerText: 'Stage 1 Complete'
    },
    {
      stageNum: 2,
      word: 'LOVE',
      title: 'Stage II — Sacred Blade',
      tierAfter: 2,
      powerPercentAfter: 74,
      monsterHpAfter: 35,
      tierLabelBefore: 'Awakened Strength',
      tierLabelAfter: 'Blade of Eternal Rose',
      introBanner: 'Stage 2: Type "LOVE" within 20s to summon the Magical Sword!',
      upgradeBanner: '"LOVE" — A Powerful Magical Sword & Noble Cloak appear! Yet the monster endures!',
      endingPowerText: 'Stage 2 Complete'
    },
    {
      stageNum: 3,
      word: 'YOU',
      title: 'Stage III — Celestial Vow',
      tierAfter: 3,
      powerPercentAfter: 100,
      monsterHpAfter: 0,
      tierLabelBefore: 'Blade of Eternal Rose',
      tierLabelAfter: 'Celestial Armored Champion',
      introBanner: 'Final Stage: Type "YOU" within 20s to bestow the Magical Armor!',
      upgradeBanner: '"YOU" — Celestial Armor descends! Prince Anyartar vanquishes the Abyssal Behemoth!',
      endingPowerText: 'Stage 3 Complete'
    }
  ];

  const PROLOGUE_LINES = [
    {
      speaker: 'Narrator',
      text: 'Beneath the twilight towers of the Rose Kingdom, a terrifying Abyssal Behemoth tears through the enchanted forest toward Princess MTY.'
    },
    {
      speaker: 'Prince Anyartar',
      text: '"Stand behind me, MTY! No shadow in this realm shall harm you while I draw breath!"'
    },
    {
      speaker: 'Narrator',
      text: 'Anyartar clashes bravely with the giant monster, yet his steel alone cannot pierce its dark hide. Speak the sacred words within 20 seconds to empower him!'
    }
  ];

  const STAGE_DURATION = 20; // seconds per stage
  const RING_CIRCUMFERENCE = 2 * Math.PI * 44; // r=44 => 276.46

  // DOM References
  const canvas = document.getElementById('game-canvas');
  const hudTop = document.getElementById('hud-top');
  const stageTitleEl = document.getElementById('stage-title');
  const powerTierEl = document.getElementById('power-tier-label');
  const princeFillEl = document.getElementById('prince-power-fill');
  const monsterHpLabelEl = document.getElementById('monster-hp-label');
  const monsterHpFillEl = document.getElementById('monster-hp-fill');
  const btnSound = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');

  const storyBanner = document.getElementById('story-banner');
  const storyBannerText = document.getElementById('story-banner-text');

  const typingHud = document.getElementById('typing-hud');
  const timerProgressEl = document.getElementById('timer-progress');
  const timerSecondsEl = document.getElementById('timer-seconds');
  const timerReadoutEl = document.querySelector('.timer-readout');
  const wordLettersEl = document.getElementById('word-letters');
  const typingFeedbackEl = document.getElementById('typing-feedback');
  const virtualKeysEl = document.getElementById('virtual-keys');

  const screenTitle = document.getElementById('screen-title');
  const screenPrologue = document.getElementById('screen-prologue');
  const screenRetry = document.getElementById('screen-retry');
  const screenEnding = document.getElementById('screen-ending');

  const prologueSpeakerEl = document.getElementById('prologue-speaker');
  const prologueTextEl = document.getElementById('prologue-text');
  const retryMessageEl = document.getElementById('retry-message');
  const endingStatsEl = document.getElementById('ending-stats');

  const btnStart = document.getElementById('btn-start');
  const btnPrologueNext = document.getElementById('btn-prologue-next');
  const btnRetry = document.getElementById('btn-retry');
  const btnReplay = document.getElementById('btn-replay');

  const audio = new window.FantasyAudio();
  const renderer = new window.GameRenderer(canvas);

  const state = {
    scene: 'title', // title | prologue | typing | upgrade | ending | retry
    time: 0,
    stageIndex: 0,
    prologueIndex: 0,

    // Typing challenge state
    targetWord: '',
    typedIndex: 0,
    timeRemaining: STAGE_DURATION,
    totalRemainingTime: 0,
    mistakes: 0,

    // Character animation state
    princeTier: 0,
    princeOffsetX: 0,
    princeOffsetY: 0,
    princeAttackPhase: 0,
    princeHurtTimer: 0,
    princessOffsetX: 0,
    princessCastTimer: 0,
    monsterOffsetX: 0,
    monsterAttackPhase: 0,
    monsterHurtTimer: 0,
    monsterOpacity: 1,

    // Choreography timers
    clashCooldown: 1.4,
    upgradeTimer: 0,
    upgradeDuration: 2.8,
    endingProgress: 0
  };

  function showOverlay(targetOverlay) {
    [screenTitle, screenPrologue, screenRetry, screenEnding].forEach((el) => {
      el.classList.toggle('active', el === targetOverlay);
    });
  }

  function setBanner(text) {
    if (!text) {
      storyBanner.classList.add('hidden');
      return;
    }
    storyBannerText.textContent = text;
    storyBanner.classList.remove('hidden');
  }

  function updatePowerHUD(powerPercent, tierLabel, monsterHp) {
    princeFillEl.style.width = `${powerPercent}%`;
    powerTierEl.textContent = tierLabel;
    monsterHpFillEl.style.width = `${monsterHp}%`;
    monsterHpLabelEl.textContent = `${monsterHp}%`;
  }

  function renderWordTiles() {
    wordLettersEl.innerHTML = '';
    virtualKeysEl.innerHTML = '';
    const letters = state.targetWord.split('');

    letters.forEach((ch, idx) => {
      const tile = document.createElement('div');
      tile.className = 'letter-tile';
      if (idx < state.typedIndex) tile.classList.add('typed');
      else if (idx === state.typedIndex) tile.classList.add('current');
      tile.textContent = ch;
      wordLettersEl.appendChild(tile);

      // Accessible clickable letter button
      const vkey = document.createElement('button');
      vkey.type = 'button';
      vkey.className = 'vkey-btn';
      vkey.textContent = ch;
      vkey.setAttribute('aria-label', `Type letter ${ch}`);
      vkey.addEventListener('click', () => handleLetterInput(ch));
      virtualKeysEl.appendChild(vkey);
    });
  }

  function updateTimerUI() {
    const clamped = Math.max(0, state.timeRemaining);
    const secsDisplay = Math.ceil(clamped);
    timerSecondsEl.textContent = String(secsDisplay);

    const fraction = clamped / STAGE_DURATION;
    const offset = RING_CIRCUMFERENCE * (1 - fraction);
    timerProgressEl.style.strokeDashoffset = offset.toFixed(2);

    const urgent = clamped <= 5;
    timerProgressEl.classList.toggle('urgent', urgent);
    timerReadoutEl.classList.toggle('urgent', urgent);
  }

  function startNewGame() {
    audio.init();
    audio.setMusicMode('battle');

    state.scene = 'prologue';
    state.stageIndex = 0;
    state.prologueIndex = 0;
    state.princeTier = 0;
    state.princeOffsetX = 0;
    state.princeOffsetY = 0;
    state.princeAttackPhase = 0;
    state.princeHurtTimer = 0;
    state.princessOffsetX = 0;
    state.princessCastTimer = 0;
    state.monsterOffsetX = 0;
    state.monsterAttackPhase = 0;
    state.monsterHurtTimer = 0;
    state.monsterOpacity = 1;
    state.totalRemainingTime = 0;
    state.mistakes = 0;
    state.endingProgress = 0;
    renderer.particles.length = 0;
    renderer.energyBolts.length = 0;
    renderer.slashArcs.length = 0;
    renderer.shockwaves.length = 0;

    hudTop.classList.remove('hidden');
    typingHud.classList.add('hidden');
    setBanner('');
    stageTitleEl.textContent = 'Prologue';
    updatePowerHUD(18, 'Mortal Courage', 100);

    showPrologueLine();
    showOverlay(screenPrologue);
  }

  function showPrologueLine() {
    const line = PROLOGUE_LINES[state.prologueIndex];
    prologueSpeakerEl.textContent = line.speaker;
    prologueTextEl.textContent = line.text;
    if (state.prologueIndex === 0) {
      audio.playMonsterRoar();
      renderer.triggerShake(6, 0.35);
    }
  }

  function advancePrologue() {
    state.prologueIndex += 1;
    if (state.prologueIndex >= PROLOGUE_LINES.length) {
      showOverlay(null);
      startStage(0);
    } else {
      showPrologueLine();
    }
  }

  function startStage(index) {
    const cfg = STAGE_CONFIGS[index];
    state.stageIndex = index;
    state.scene = 'typing';
    state.targetWord = cfg.word;
    state.typedIndex = 0;
    state.timeRemaining = STAGE_DURATION;
    state.clashCooldown = 0.8;
    state.monsterOpacity = 1;

    stageTitleEl.textContent = cfg.title;
    setBanner(cfg.introBanner);
    typingFeedbackEl.textContent = `Press "${cfg.word[0]}" on your keyboard...`;

    // Sync HUD power to the start of this stage
    if (index === 0) updatePowerHUD(18, cfg.tierLabelBefore, 100);
    else updatePowerHUD(STAGE_CONFIGS[index - 1].powerPercentAfter, cfg.tierLabelBefore, STAGE_CONFIGS[index - 1].monsterHpAfter);

    renderWordTiles();
    updateTimerUI();
    typingHud.classList.remove('hidden');
    showOverlay(null);
  }

  function handleLetterInput(rawChar) {
    if (state.scene !== 'typing') return;
    if (!/^[a-zA-Z]$/.test(rawChar)) return;

    const char = rawChar.toUpperCase();
    const expected = state.targetWord[state.typedIndex];
    const anchors = renderer.getStageAnchors();

    if (char === expected) {
      audio.playLetterSuccess(state.typedIndex);
      state.princessCastTimer = 0.45;
      state.princeAttackPhase = 0.01;

      // Shoot radiant energy bolt from MTY to Anyartar
      renderer.spawnEnergyBolt(
        anchors.princessX + 26,
        anchors.groundY - 86,
        anchors.princeX,
        anchors.groundY - 76,
        char
      );
      renderer.spawnParticles(anchors.princessX + 24, anchors.groundY - 88, 12, {
        colors: ['#ff8fab', '#ffd166', '#ffffff'],
        speed: 130,
        shape: 'heart'
      });

      state.typedIndex += 1;
      renderWordTiles();

      if (state.typedIndex >= state.targetWord.length) {
        completeCurrentStage();
      } else {
        const nextChar = state.targetWord[state.typedIndex];
        typingFeedbackEl.textContent = `Yes! Now press "${nextChar}"!`;
      }
    } else {
      state.mistakes += 1;
      audio.playError();
      const tiles = wordLettersEl.querySelectorAll('.letter-tile');
      const currentTile = tiles[state.typedIndex];
      if (currentTile) {
        currentTile.classList.remove('shake');
        void currentTile.offsetWidth; // trigger reflow for animation restart
        currentTile.classList.add('shake');
      }
      typingFeedbackEl.textContent = `Almost! Press "${expected}" to empower Anyartar!`;
    }
  }

  function completeCurrentStage() {
    const cfg = STAGE_CONFIGS[state.stageIndex];
    state.totalRemainingTime += state.timeRemaining;
    state.scene = 'upgrade';
    state.upgradeTimer = 0;
    state.upgradeDuration = cfg.stageNum === 3 ? 3.6 : 2.7;

    typingHud.classList.add('hidden');
    setBanner(cfg.upgradeBanner);

    // Apply character upgrade immediately with grand visual burst!
    state.princeTier = cfg.tierAfter;
    updatePowerHUD(cfg.powerPercentAfter, cfg.tierLabelAfter, cfg.monsterHpAfter);

    audio.playWordComplete(cfg.stageNum);
    renderer.triggerFlash(cfg.stageNum === 3 ? '#fff3c4' : '#ffb3c6', 0.65);
    renderer.triggerShake(cfg.stageNum === 3 ? 14 : 9, 0.45);

    const anchors = renderer.getStageAnchors();
    renderer.spawnShockwave(anchors.princeX, anchors.groundY - 70, 260, '#ffd166');
    renderer.spawnShockwave(anchors.princeX, anchors.groundY - 70, 190, '#ff8fab');
    renderer.spawnParticles(anchors.princeX, anchors.groundY - 70, 42, {
      colors: ['#ffd166', '#ff8fab', '#ffffff', '#ffe5a3'],
      speed: 280,
      life: 1.15,
      shape: 'heart'
    });

    // Prince lunges & strikes monster
    state.princeAttackPhase = 0.01;
    state.monsterHurtTimer = 0.7;

    if (cfg.stageNum === 3) {
      // Monster defeated explosion
      setTimeout(() => {
        if (state.scene !== 'upgrade' && state.scene !== 'ending') return;
        audio.playMonsterRoar();
        renderer.triggerShake(16, 0.6);
        renderer.spawnShockwave(anchors.monsterX, anchors.groundY - 110, 320, '#ff8fab');
        renderer.spawnParticles(anchors.monsterX, anchors.groundY - 120, 68, {
          colors: ['#ffd166', '#ff4d6d', '#c77dff', '#fff0f3'],
          speed: 320,
          life: 1.4
        });
      }, 950);
    } else {
      // Monster roars back to show it still survives Stages 1 & 2
      setTimeout(() => {
        if (state.scene !== 'upgrade') return;
        audio.playMonsterRoar();
        state.monsterAttackPhase = 0.01;
        renderer.triggerShake(8, 0.35);
      }, 1150);
    }
  }

  function triggerStageTimeout() {
    state.scene = 'retry';
    typingHud.classList.add('hidden');
    audio.playMonsterRoar();
    renderer.triggerShake(12, 0.45);
    const cfg = STAGE_CONFIGS[state.stageIndex];
    retryMessageEl.textContent = `Time ran out before "${cfg.word}" was spoken! Prince Anyartar holds the line—try Stage ${cfg.stageNum} again within 20 seconds!`;
    showOverlay(screenRetry);
  }

  function enterEndingScene() {
    state.scene = 'ending';
    state.endingProgress = 0;
    state.monsterOpacity = 0;
    setBanner('The Abyssal Behemoth is defeated! Prince Anyartar rushes to Princess MTY...');
    audio.setMusicMode('romance');
    audio.playVictoryFanfare();

    const avgBonus = (state.totalRemainingTime / 3).toFixed(1);
    endingStatsEl.innerHTML = `
      <span>Words Spoken: I &bull; LOVE &bull; YOU</span>
      <span>Avg Time Left: ${avgBonus}s</span>
      <span>Mistyped Keys: ${state.mistakes}</span>
    `;
  }

  function updateCombatAnimations(dt) {
    // Decay cast & hurt timers
    state.princessCastTimer = Math.max(0, state.princessCastTimer - dt);
    state.princeHurtTimer = Math.max(0, state.princeHurtTimer - dt);
    state.monsterHurtTimer = Math.max(0, state.monsterHurtTimer - dt);

    // Prince attack lunge animation
    if (state.princeAttackPhase > 0) {
      state.princeAttackPhase += dt * 2.8;
      const lunge = Math.sin(Math.min(1, state.princeAttackPhase) * Math.PI);
      state.princeOffsetX = lunge * 110;
      if (state.princeAttackPhase >= 0.48 && state.princeAttackPhase - dt * 2.8 < 0.48) {
        const anchors = renderer.getStageAnchors();
        const slashColor = state.princeTier >= 3 ? '#fff3b0' : state.princeTier >= 2 ? '#ff8fab' : '#a8dadc';
        renderer.spawnSlashArc(
          anchors.monsterX - 70,
          anchors.groundY - 105,
          state.princeTier >= 2 ? 105 : 74,
          slashColor,
          -1.1,
          1.0,
          state.princeTier >= 2 ? 11 : 6
        );
        renderer.spawnParticles(anchors.monsterX - 55, anchors.groundY - 105, 18, {
          colors: ['#ffd166', '#ff8fab', '#ffffff'],
          speed: 220,
          life: 0.55
        });
        audio.playSwordClash();
        state.monsterHurtTimer = 0.25;
      }
      if (state.princeAttackPhase >= 1) {
        state.princeAttackPhase = 0;
        state.princeOffsetX = 0;
      }
    } else {
      state.princeOffsetX *= 0.85;
    }

    // Monster attack swing animation
    if (state.monsterAttackPhase > 0) {
      state.monsterAttackPhase += dt * 1.9;
      if (state.monsterAttackPhase >= 0.5 && state.monsterAttackPhase - dt * 1.9 < 0.5) {
        const anchors = renderer.getStageAnchors();
        renderer.spawnSlashArc(
          anchors.princeX + 35,
          anchors.groundY - 82,
          88,
          '#ff2e63',
          2.2,
          4.1,
          9
        );
        renderer.triggerShake(6, 0.22);
        state.princeHurtTimer = 0.25;
      }
      if (state.monsterAttackPhase >= 1) {
        state.monsterAttackPhase = 0;
      }
    }

    // Periodic ambient clash during typing stage so the battle feels alive!
    if (state.scene === 'typing') {
      state.clashCooldown -= dt;
      if (state.clashCooldown <= 0) {
        state.clashCooldown = 1.85;
        if (Math.random() < 0.55) {
          state.princeAttackPhase = 0.01;
        } else {
          state.monsterAttackPhase = 0.01;
        }
      }
    }
  }

  let lastTimestamp = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    state.time += dt;

    if (state.scene === 'typing') {
      state.timeRemaining -= dt;
      updateTimerUI();
      if (state.timeRemaining <= 0) {
        state.timeRemaining = 0;
        updateTimerUI();
        triggerStageTimeout();
      }
    } else if (state.scene === 'upgrade') {
      state.upgradeTimer += dt;
      if (state.stageIndex === 2 && state.upgradeTimer > 0.9) {
        // Fade out defeated monster smoothly
        state.monsterOpacity = Math.max(0, 1 - (state.upgradeTimer - 0.9) / 1.4);
      }
      if (state.upgradeTimer >= state.upgradeDuration) {
        if (state.stageIndex < STAGE_CONFIGS.length - 1) {
          startStage(state.stageIndex + 1);
        } else {
          enterEndingScene();
        }
      }
    } else if (state.scene === 'ending') {
      if (state.endingProgress < 1) {
        state.endingProgress = Math.min(1, state.endingProgress + dt * 0.17);
        // Spawn gentle romantic floating hearts around the couple
        if (Math.random() < 0.28) {
          const anchors = renderer.getStageAnchors();
          renderer.spawnParticles(
            anchors.princessX + 40 + (Math.random() - 0.5) * 90,
            anchors.groundY - 95,
            1,
            {
              colors: ['#ff8fab', '#ffd166', '#ffc2d1'],
              speed: 45,
              gravity: -35,
              life: 1.8,
              size: 6,
              shape: 'heart'
            }
          );
        }
        if (state.endingProgress >= 0.72 && !screenEnding.classList.contains('active')) {
          setBanner('');
          showOverlay(screenEnding);
        }
      }
    }

    updateCombatAnimations(dt);
    renderer.updateEffects(dt);
    renderer.render(state);

    requestAnimationFrame(gameLoop);
  }

  // Event Listeners
  window.addEventListener('resize', () => renderer.resize());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (state.scene === 'prologue') {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advancePrologue();
      }
      return;
    }
    if (state.scene === 'typing') {
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleLetterInput(e.key);
      }
    }
  });

  btnStart.addEventListener('click', startNewGame);
  btnPrologueNext.addEventListener('click', advancePrologue);
  btnRetry.addEventListener('click', () => startStage(state.stageIndex));
  btnReplay.addEventListener('click', startNewGame);

  btnSound.addEventListener('click', () => {
    audio.init();
    const muted = audio.toggleMute();
    soundIcon.innerHTML = muted ? '&#128263;' : '&#128266;';
  });

  // Start rendering loop immediately for live animated title backdrop
  requestAnimationFrame(gameLoop);
})();
