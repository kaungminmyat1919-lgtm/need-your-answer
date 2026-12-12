/**
 * High-DPI HTML5 Canvas renderer for the medieval fantasy romance action game.
 * Draws the kingdom, castle, magical forest, Princess MTY, Prince Anyartar (with 4 power tiers),
 * the intimidating Abyssal Behemoth, combat VFX, and the romantic bridal-carry ending.
 */
class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.particles = [];
    this.petals = [];
    this.stars = [];
    this.slashArcs = [];
    this.energyBolts = [];
    this.shockwaves = [];

    this.shakeTime = 0;
    this.shakeStrength = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffd166';

    this._initBackdropItems();
    this.resize();
  }

  _initBackdropItems() {
    this.stars = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.55,
      r: 0.7 + Math.random() * 1.8,
      twinkleOffset: Math.random() * Math.PI * 2
    }));

    this.petals = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.015 - Math.random() * 0.025,
      vy: 0.02 + Math.random() * 0.035,
      size: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.2,
      isGold: Math.random() < 0.3
    }));
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  triggerShake(strength = 8, duration = 0.3) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  triggerFlash(color = '#ffe5a3', alpha = 0.55) {
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  spawnParticles(x, y, count, options = {}) {
    const colors = options.colors || ['#ff8fab', '#ffd166', '#fff0f3'];
    const speed = options.speed || 160;
    const life = options.life || 0.9;
    const shape = options.shape || 'circle';
    for (let i = 0; i < count; i++) {
      const angle = options.angle !== undefined
        ? options.angle + (Math.random() - 0.5) * (options.spread || Math.PI)
        : Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + (options.gravityBias || 0),
        size: (options.size || 4) * (0.6 + Math.random() * 0.8),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: life * (0.7 + Math.random() * 0.6),
        maxLife: life,
        gravity: options.gravity ?? 90,
        shape
      });
    }
  }

  spawnSlashArc(x, y, radius, color, startAngle = -0.9, endAngle = 0.9, width = 8) {
    this.slashArcs.push({
      x,
      y,
      radius,
      color,
      startAngle,
      endAngle,
      width,
      life: 0.34,
      maxLife: 0.34
    });
  }

  spawnShockwave(x, y, maxRadius, color = '#ffd166') {
    this.shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius,
      color,
      life: 0.5,
      maxLife: 0.5
    });
  }

  spawnEnergyBolt(startX, startY, targetX, targetY, label = '') {
    this.energyBolts.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX,
      targetY,
      t: 0,
      duration: 0.42,
      label
    });
  }

  updateEffects(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeStrength = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    }

    for (const p of this.petals) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
      if (p.y > 1.05) {
        p.y = -0.05;
        p.x = Math.random() * 1.15;
      }
      if (p.x < -0.08) {
        p.x = 1.05;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        sw.radius = 14 + (sw.maxRadius - 14) * (1 - Math.pow(1 - progress, 2));
      }
    }

    for (let i = this.energyBolts.length - 1; i >= 0; i--) {
      const b = this.energyBolts[i];
      b.t += dt / b.duration;
      if (b.t >= 1) {
        this.spawnParticles(b.targetX, b.targetY, 16, {
          colors: ['#ffd166', '#ff8fab', '#ffffff'],
          speed: 170,
          life: 0.65,
          shape: 'heart'
        });
        this.energyBolts.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - b.t, 2);
        const arcHeight = Math.sin(b.t * Math.PI) * -70;
        b.x = b.startX + (b.targetX - b.startX) * ease;
        b.y = b.startY + (b.targetY - b.startY) * ease + arcHeight;
      }
    }
  }

  getStageAnchors() {
    const w = this.width;
    const h = this.height;
    const groundY = Math.round(h * 0.74);
    return {
      groundY,
      princessX: Math.round(w * 0.16),
      princeX: Math.round(w * 0.39),
      monsterX: Math.round(w * 0.76)
    };
  }

  render(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const time = state.time || 0;

    ctx.save();
    if (this.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * this.shakeStrength * 2;
      const sy = (Math.random() - 0.5) * this.shakeStrength * 2;
      ctx.translate(sx, sy);
    }

    const anchors = this.getStageAnchors();
    const isRomanticEnding = state.scene === 'ending';

    this._drawSkyAndAtmosphere(ctx, w, h, time, isRomanticEnding, state.princeTier);
    this._drawCastle(ctx, w, h, anchors.groundY, time, isRomanticEnding);
    this._drawMagicalForest(ctx, w, h, anchors.groundY, time);
    this._drawBattlefieldGround(ctx, w, h, anchors.groundY, time, state.princeTier, isRomanticEnding);

    // Draw characters
    if (isRomanticEnding) {
      this._drawRomanticEndingCharacters(ctx, state, anchors, time);
    } else {
      // Princess MTY on left
      this._drawPrincessMTY(
        ctx,
        anchors.princessX + (state.princessOffsetX || 0),
        anchors.groundY,
        time,
        state.princessCastTimer || 0,
        state.princeTier
      );

      // Giant Monster on right (unless fully dissolved)
      if (state.monsterOpacity > 0.01) {
        this._drawMonster(
          ctx,
          anchors.monsterX + (state.monsterOffsetX || 0),
          anchors.groundY,
          time,
          state
        );
      }

      // Prince Anyartar in front of MTY
      this._drawPrinceAnyartar(
        ctx,
        anchors.princeX + (state.princeOffsetX || 0),
        anchors.groundY + (state.princeOffsetY || 0),
        time,
        state
      );
    }

    this._drawEffects(ctx, w, h, time, isRomanticEnding);

    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-30, -30, w + 60, h + 60);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawSkyAndAtmosphere(ctx, w, h, time, isEnding, princeTier) {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    if (isEnding) {
      grad.addColorStop(0, '#2a133b');
      grad.addColorStop(0.45, '#7c3262');
      grad.addColorStop(0.8, '#e27d95');
      grad.addColorStop(1, '#ffd49c');
    } else if (princeTier >= 3) {
      grad.addColorStop(0, '#1e0e32');
      grad.addColorStop(0.48, '#5b224f');
      grad.addColorStop(0.85, '#c76484');
      grad.addColorStop(1, '#f7ba83');
    } else {
      grad.addColorStop(0, '#13091f');
      grad.addColorStop(0.45, '#33153c');
      grad.addColorStop(0.8, '#6f294d');
      grad.addColorStop(1, '#c87379');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (const s of this.stars) {
      const alpha = 0.35 + 0.55 * Math.sin(time * 2.1 + s.twinkleOffset);
      ctx.fillStyle = `rgba(255, 240, 225, ${Math.max(0.1, alpha)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Romantic Golden-Pink Moon
    const moonX = w * 0.52;
    const moonY = h * 0.21;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 190);
    moonGlow.addColorStop(0, 'rgba(255, 232, 185, 0.52)');
    moonGlow.addColorStop(0.45, 'rgba(255, 165, 195, 0.2)');
    moonGlow.addColorStop(1, 'rgba(255, 165, 195, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
    ctx.fill();

    // Subtle volumetric sun/moon rays
    ctx.save();
    ctx.globalAlpha = isEnding ? 0.14 : 0.07;
    ctx.fillStyle = '#ffd99e';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(moonX + i * 18, moonY);
      ctx.lineTo(moonX + i * 170 - 90, h * 0.78);
      ctx.lineTo(moonX + i * 170 + 60, h * 0.78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Distant twilight mountains
    ctx.fillStyle = isEnding ? '#4a2146' : '#26112d';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.lineTo(w * 0.14, h * 0.52);
    ctx.lineTo(w * 0.3, h * 0.61);
    ctx.lineTo(w * 0.48, h * 0.49);
    ctx.lineTo(w * 0.68, h * 0.6);
    ctx.lineTo(w * 0.85, h * 0.48);
    ctx.lineTo(w, h * 0.58);
    ctx.lineTo(w, h * 0.75);
    ctx.lineTo(0, h * 0.75);
    ctx.closePath();
    ctx.fill();
  }

  _drawCastle(ctx, w, h, groundY, time, isEnding) {
    const cx = w * 0.25;
    const baseY = groundY;
    const scale = Math.min(w / 1280, 1.15);

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Main castle silhouette
    ctx.fillStyle = isEnding ? '#3d1c3d' : '#21102a';
    ctx.strokeStyle = 'rgba(255, 200, 175, 0.2)';
    ctx.lineWidth = 1.5;

    // Central keep
    ctx.fillRect(-130, -220, 260, 220);
    // Left & right towers
    ctx.fillRect(-195, -270, 68, 270);
    ctx.fillRect(128, -260, 68, 260);
    // High central spire
    ctx.fillRect(-52, -315, 104, 110);

    // Conical roofs
    const drawRoof = (rx, ry, rw, rh) => {
      ctx.fillStyle = '#5f254b';
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx, ry - rh);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.closePath();
      ctx.fill();

      // Golden finial
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(rx, ry - rh - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    };

    drawRoof(-161, -270, 82, 74);
    drawRoof(162, -260, 82, 72);
    drawRoof(0, -315, 120, 95);

    // Fluttering rose-gold banners
    const wave = Math.sin(time * 3.4) * 5;
    const drawBanner = (bx, by) => {
      ctx.fillStyle = '#e05780';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 16, by + 6 + wave, bx + 32, by + 3 - wave * 0.5);
      ctx.lineTo(bx + 26, by + 11);
      ctx.lineTo(bx + 32, by + 19 - wave * 0.5);
      ctx.quadraticCurveTo(bx + 16, by + 20 + wave, bx, by + 14);
      ctx.closePath();
      ctx.fill();
    };
    drawBanner(-161, -340);
    drawBanner(0, -408);
    drawBanner(162, -328);

    // Warm golden lit castle windows
    ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
    const windows = [
      [-161, -220], [-161, -165], [162, -210], [162, -155],
      [-70, -175], [0, -175], [70, -175],
      [-22, -265], [22, -265]
    ];
    for (const [wx, wy] of windows) {
      ctx.beginPath();
      ctx.arc(wx, wy, 7, Math.PI, 0);
      ctx.lineTo(wx + 7, wy + 14);
      ctx.lineTo(wx - 7, wy + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Grand arched castle gate
    ctx.fillStyle = '#150819';
    ctx.beginPath();
    ctx.arc(0, -28, 34, Math.PI, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(-34, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawMagicalForest(ctx, w, h, groundY, time) {
    const drawTree = (tx, scale, flip = 1) => {
      ctx.save();
      ctx.translate(tx, groundY);
      ctx.scale(scale * flip, scale);

      // Trunk
      ctx.fillStyle = '#1d1024';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-12, -90, -24, -180);
      ctx.lineTo(14, -180);
      ctx.quadraticCurveTo(10, -90, 22, 0);
      ctx.closePath();
      ctx.fill();

      // Glowing pink/violet foliage clusters
      const puffs = [
        { x: -35, y: -185, r: 58, c: '#4d1e48' },
        { x: 25, y: -195, r: 64, c: '#5c2352' },
        { x: -5, y: -235, r: 62, c: '#7a2f63' },
        { x: 45, y: -155, r: 44, c: '#9b3d72' }
      ];
      for (const p of puffs) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bioluminescent blossoms
      for (let i = 0; i < 6; i++) {
        const bx = -45 + i * 20;
        const by = -165 - (i % 3) * 26 + Math.sin(time * 2 + i) * 3;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 179, 198, 0.78)' : 'rgba(255, 220, 145, 0.72)';
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    drawTree(w * 0.04, 1.15, 1);
    drawTree(w * 0.11, 0.8, 1);
    drawTree(w * 0.96, 1.2, -1);
    drawTree(w * 0.89, 0.85, -1);
  }

  _drawBattlefieldGround(ctx, w, h, groundY, time, princeTier, isEnding) {
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, h);
    groundGrad.addColorStop(0, isEnding ? '#4a2440' : '#2b162d');
    groundGrad.addColorStop(0.3, '#1e0e22');
    groundGrad.addColorStop(1, '#0e0612');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, w, h - groundY);

    // Horizon romantic mist rim
    const rim = ctx.createLinearGradient(0, groundY - 22, 0, groundY + 18);
    rim.addColorStop(0, 'rgba(255, 168, 195, 0)');
    rim.addColorStop(0.5, isEnding ? 'rgba(255, 212, 148, 0.35)' : 'rgba(255, 143, 171, 0.24)');
    rim.addColorStop(1, 'rgba(255, 168, 195, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, groundY - 22, w, 40);

    // Glowing magical runic circle on the battlefield floor
    const sealX = w * 0.44;
    const sealY = groundY + 18;
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.scale(1, 0.28);
    const sealAlpha = isEnding ? 0.32 : 0.18 + princeTier * 0.12;
    ctx.strokeStyle = `rgba(255, 209, 102, ${sealAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 143, 171, ${sealAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 132, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(time * 0.35);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 132, Math.sin(a) * 132);
      ctx.lineTo(Math.cos(a + 2.09) * 132, Math.sin(a + 2.09) * 132);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPrincessMTY(ctx, x, y, time, castTimer, princeTier) {
    ctx.save();
    ctx.translate(x, y);

    const bob = Math.sin(time * 2.6) * 2.5;
    const casting = castTimer > 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft rose-gold aura behind Princess MTY
    const auraRadius = casting ? 92 : 68;
    const aura = ctx.createRadialGradient(0, -68, 8, 0, -68, auraRadius);
    aura.addColorStop(0, casting ? 'rgba(255, 195, 218, 0.55)' : 'rgba(255, 165, 195, 0.25)');
    aura.addColorStop(1, 'rgba(255, 165, 195, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -68, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    // Flowing dark hair back
    ctx.fillStyle = '#2d1626';
    ctx.beginPath();
    ctx.moveTo(-14, -108);
    ctx.quadraticCurveTo(-28 - Math.sin(time * 3) * 4, -65, -24, -22);
    ctx.lineTo(14, -22);
    ctx.quadraticCurveTo(22, -65, 14, -108);
    ctx.closePath();
    ctx.fill();

    // Royal Gown (rose pink + ivory + gold trim)
    const dressGrad = ctx.createLinearGradient(0, -84, 0, 0);
    dressGrad.addColorStop(0, '#ff8fab');
    dressGrad.addColorStop(0.55, '#fb6f92');
    dressGrad.addColorStop(1, '#ffe5ec');
    ctx.fillStyle = dressGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -82);
    ctx.lineTo(12, -82);
    ctx.quadraticCurveTo(32, -32, 36, 0);
    ctx.lineTo(-36, 0);
    ctx.quadraticCurveTo(-30, -32, -12, -82);
    ctx.closePath();
    ctx.fill();

    // Gold gown filigree
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -68);
    ctx.quadraticCurveTo(0, -60, 11, -68);
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(0, -2, 26, -12);
    ctx.stroke();

    // Ivory corset / bodice
    ctx.fillStyle = '#fff0f3';
    ctx.beginPath();
    ctx.moveTo(-11, -84);
    ctx.lineTo(11, -84);
    ctx.lineTo(8, -62);
    ctx.lineTo(-8, -62);
    ctx.closePath();
    ctx.fill();

    // Arms (clasped or extended toward Anyartar when casting)
    ctx.strokeStyle = '#ffe1d6';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (casting) {
      ctx.moveTo(8, -78);
      ctx.lineTo(30, -88);
    } else {
      ctx.moveTo(-8, -78);
      ctx.lineTo(8, -68);
      ctx.moveTo(8, -78);
      ctx.lineTo(14, -67);
    }
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffe5dc';
    ctx.beginPath();
    ctx.arc(0, -100, 14.5, 0, Math.PI * 2);
    ctx.fill();

    // Soft blush
    ctx.fillStyle = 'rgba(255, 115, 150, 0.45)';
    ctx.beginPath();
    ctx.ellipse(6, -96, 3.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eye facing right toward Anyartar
    ctx.fillStyle = '#3c1632';
    ctx.beginPath();
    ctx.ellipse(6, -100, 2.3, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6.7, -101, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs
    ctx.fillStyle = '#381b2f';
    ctx.beginPath();
    ctx.arc(0, -104, 15, Math.PI * 0.95, Math.PI * 2.08);
    ctx.quadraticCurveTo(6, -95, -4, -96);
    ctx.closePath();
    ctx.fill();

    // Golden Princess Tiara
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-9, -113);
    ctx.lineTo(-5, -122);
    ctx.lineTo(0, -116);
    ctx.lineTo(5, -124);
    ctx.lineTo(9, -113);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(1, -117, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Nameplate
    ctx.font = '700 13px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc2d1';
    ctx.fillText('Princess MTY', 0, 22);

    ctx.restore();
  }

  _drawPrinceAnyartar(ctx, x, y, time, state) {
    const tier = state.princeTier || 0;
    const attackPhase = state.princeAttackPhase || 0;
    const hurtFlash = state.princeHurtTimer > 0;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tier Aura (Tier 1+: Golden/Rose flame aura; Tier 3: Celestial Halo & Wings)
    if (tier >= 1) {
      const pulse = 1 + Math.sin(time * 6) * 0.08;
      const auraR = (tier === 1 ? 76 : tier === 2 ? 95 : 122) * pulse;
      const aura = ctx.createRadialGradient(0, -68, 10, 0, -68, auraR);
      if (tier >= 3) {
        aura.addColorStop(0, 'rgba(255, 240, 175, 0.65)');
        aura.addColorStop(0.5, 'rgba(255, 143, 171, 0.35)');
        aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
      } else if (tier === 2) {
        aura.addColorStop(0, 'rgba(255, 180, 210, 0.52)');
        aura.addColorStop(0.55, 'rgba(255, 209, 102, 0.25)');
        aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
      } else {
        aura.addColorStop(0, 'rgba(255, 214, 120, 0.42)');
        aura.addColorStop(1, 'rgba(255, 214, 120, 0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -68, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tier 3 Celestial Light Wings & Halo
    if (tier >= 3) {
      ctx.save();
      const wingFlap = Math.sin(time * 4.2) * 0.08;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 8, -80);
        ctx.rotate(dir * (0.28 + wingFlap));
        const wingGrad = ctx.createLinearGradient(0, 0, dir * 82, -45);
        wingGrad.addColorStop(0, 'rgba(255, 244, 200, 0.92)');
        wingGrad.addColorStop(1, 'rgba(255, 143, 171, 0.22)');
        ctx.fillStyle = wingGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 52, -55, dir * 88, -32);
        ctx.quadraticCurveTo(dir * 58, -5, dir * 68, 18);
        ctx.quadraticCurveTo(dir * 32, 12, 0, 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Rotating runic halo
      ctx.translate(0, -76);
      ctx.rotate(time * 0.8);
      ctx.strokeStyle = 'rgba(255, 232, 163, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const stanceLean = attackPhase > 0 ? Math.sin(attackPhase * Math.PI) * 0.16 : 0;
    const bob = Math.sin(time * 3.4) * 2.5;
    ctx.translate(0, bob);
    ctx.rotate(stanceLean);

    // Heroic Cape (upgrades dramatically at Tier 2 & Tier 3)
    const capeWave = Math.sin(time * 5.2) * 8;
    ctx.fillStyle = tier >= 3 ? '#fff3d1' : tier === 2 ? '#b5174b' : '#263b7a';
    ctx.beginPath();
    ctx.moveTo(-10, -88);
    ctx.quadraticCurveTo(-48 - capeWave, -48, -56 - capeWave, -4);
    ctx.lineTo(-10, -12);
    ctx.closePath();
    ctx.fill();
    if (tier >= 2) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Legs & Boots
    ctx.strokeStyle = tier >= 3 ? '#fff2cc' : '#222845';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -38);
    ctx.lineTo(-14, -2);
    ctx.moveTo(8, -38);
    ctx.lineTo(16, -2);
    ctx.stroke();

    // Boots trim
    ctx.strokeStyle = tier >= 3 ? '#ffd166' : '#5e4033';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-14, -2);
    ctx.moveTo(13, -16);
    ctx.lineTo(16, -2);
    ctx.stroke();

    // Torso / Armor (Upgrades at Tier 3 to Magical Celestial Armor)
    if (tier >= 3) {
      const armorGrad = ctx.createLinearGradient(-18, -90, 18, -38);
      armorGrad.addColorStop(0, '#fff7dc');
      armorGrad.addColorStop(0.5, '#ffd166');
      armorGrad.addColorStop(1, '#ff9ebb');
      ctx.fillStyle = armorGrad;
    } else if (tier === 2) {
      ctx.fillStyle = '#2d3b75';
    } else {
      ctx.fillStyle = '#364d8f';
    }

    ctx.beginPath();
    ctx.moveTo(-16, -88);
    ctx.lineTo(16, -88);
    ctx.lineTo(12, -38);
    ctx.lineTo(-12, -38);
    ctx.closePath();
    ctx.fill();

    // Armor/Tunic Golden Trim & Chest Crest
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    if (tier >= 3) {
      // Magical Pauldrons (Winged golden shoulder armor)
      ctx.fillStyle = '#ffe599';
      ctx.beginPath();
      ctx.moveTo(-24, -84);
      ctx.lineTo(-8, -94);
      ctx.lineTo(-6, -76);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(24, -84);
      ctx.lineTo(8, -94);
      ctx.lineTo(6, -76);
      ctx.closePath();
      ctx.fill();

      // Radiant Heart Crystal Core on chestplate
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(0, -68, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5f8';
      ctx.beginPath();
      ctx.arc(-1.5, -69.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 2) {
      // Cooler gilded sash & shoulder guard
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-16, -89, 12, 8);
      ctx.fillRect(4, -89, 12, 8);
    }

    // Head
    ctx.fillStyle = hurtFlash ? '#ffb3c1' : '#ffe1d6';
    ctx.beginPath();
    ctx.arc(0, -104, 14, 0, Math.PI * 2);
    ctx.fill();

    // Determined eyes facing right
    ctx.fillStyle = '#1e2240';
    ctx.beginPath();
    ctx.ellipse(6, -104, 2.3, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Prince Anyartar's spiky royal hair (gains radiant sheen at Tier 2+)
    ctx.fillStyle = tier >= 2 ? '#1f2347' : '#2c2f54';
    ctx.beginPath();
    ctx.moveTo(-15, -106);
    ctx.lineTo(-18, -120);
    ctx.lineTo(-7, -116);
    ctx.lineTo(-2, -126);
    ctx.lineTo(7, -117);
    ctx.lineTo(17, -121);
    ctx.lineTo(13, -106);
    ctx.quadraticCurveTo(0, -112, -15, -106);
    ctx.closePath();
    ctx.fill();

    // Royal golden circlet at Tier 2+
    if (tier >= 2) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, -111);
      ctx.lineTo(12, -111);
      ctx.stroke();
    }

    // Sword Arm + Sword (Upgrades to Powerful Magical Sword at Tier 2!)
    const swingAngle = attackPhase > 0
      ? -1.2 + Math.sin(attackPhase * Math.PI) * 2.15
      : -0.35 + Math.sin(time * 3) * 0.06;

    ctx.save();
    ctx.translate(10, -76);
    ctx.rotate(swingAngle);

    // Arm
    ctx.strokeStyle = tier >= 3 ? '#ffe8a3' : '#ffe1d6';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(20, -6);
    ctx.stroke();

    // Sword drawn from hand (20, -6)
    ctx.translate(20, -6);
    if (tier >= 2) {
      // Powerful Magical Greatsword (Rose-Gold Celestial Blade)
      ctx.shadowColor = tier >= 3 ? '#ffe8a3' : '#ff8fab';
      ctx.shadowBlur = tier >= 3 ? 24 : 16;

      // Hilt & Ornate Winged Crossguard
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-3, -14, 6, 28);
      ctx.fillRect(-10, -2, 8, 4);

      const bladeLen = tier >= 3 ? 98 : 84;
      const bladeGrad = ctx.createLinearGradient(0, 0, bladeLen, 0);
      bladeGrad.addColorStop(0, '#fff7d6');
      bladeGrad.addColorStop(0.5, '#ff8fab');
      bladeGrad.addColorStop(1, '#ffd166');
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(2, -7);
      ctx.lineTo(bladeLen - 14, -9);
      ctx.lineTo(bladeLen, 0);
      ctx.lineTo(bladeLen - 14, 9);
      ctx.lineTo(2, 7);
      ctx.closePath();
      ctx.fill();

      // Inner glowing rune vein
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(bladeLen - 16, 0);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else {
      // Standard Steel Broadsword (Tier 0 & Tier 1)
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(-2, -10, 4, 20);
      ctx.fillRect(-8, -2, 7, 4);

      ctx.fillStyle = tier === 1 ? '#ffe8a3' : '#d8dee9';
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(54, -4);
      ctx.lineTo(64, 0);
      ctx.lineTo(54, 4);
      ctx.lineTo(2, 4);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();

    // Nameplate
    ctx.font = '700 13px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = tier >= 2 ? '#ffe8a3' : '#cde4ff';
    ctx.fillText('Prince Anyartar', 0, 22);

    ctx.restore();
  }

  _drawMonster(ctx, x, y, time, state) {
    const hurt = state.monsterHurtTimer > 0;
    const attack = state.monsterAttackPhase || 0;
    const opacity = state.monsterOpacity !== undefined ? state.monsterOpacity : 1;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);

    // Massive dark shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 95, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swirling dark abyssal aura
    const aura = ctx.createRadialGradient(0, -135, 30, 0, -135, 175);
    aura.addColorStop(0, 'rgba(180, 24, 92, 0.35)');
    aura.addColorStop(0.6, 'rgba(72, 12, 92, 0.2)');
    aura.addColorStop(1, 'rgba(30, 0, 40, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -135, 175, 0, Math.PI * 2);
    ctx.fill();

    const breath = Math.sin(time * 2.8) * 5;
    const lunge = attack > 0 ? -Math.sin(attack * Math.PI) * 34 : 0;
    ctx.translate(lunge, breath * 0.4);

    // Heavy monstrous legs
    ctx.fillStyle = hurt ? '#7a2c4a' : '#24142b';
    ctx.beginPath();
    ctx.moveTo(-48, -70);
    ctx.lineTo(-68, 4);
    ctx.lineTo(-32, 4);
    ctx.lineTo(-18, -70);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(22, -70);
    ctx.lineTo(36, 4);
    ctx.lineTo(74, 4);
    ctx.lineTo(54, -70);
    ctx.closePath();
    ctx.fill();

    // Towering spiked torso
    const bodyGrad = ctx.createLinearGradient(0, -230, 0, -55);
    bodyGrad.addColorStop(0, hurt ? '#943056' : '#3a1a42');
    bodyGrad.addColorStop(1, hurt ? '#581934' : '#180a1f');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-78, -195);
    ctx.quadraticCurveTo(0, -255, 82, -190);
    ctx.lineTo(62, -66);
    ctx.lineTo(-60, -66);
    ctx.closePath();
    ctx.fill();

    // Glowing molten/crimson fissures across monster chest
    ctx.strokeStyle = hurt ? '#ffd166' : '#ff2e63';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-28, -165);
    ctx.lineTo(-8, -138);
    ctx.lineTo(-22, -110);
    ctx.moveTo(24, -172);
    ctx.lineTo(6, -142);
    ctx.lineTo(20, -108);
    ctx.moveTo(-8, -138);
    ctx.lineTo(6, -142);
    ctx.stroke();

    // Jagged obsidian shoulder spikes
    ctx.fillStyle = '#140819';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 52, -198);
      ctx.lineTo(dir * 105, -242);
      ctx.lineTo(dir * 86, -178);
      ctx.closePath();
      ctx.fill();
    }

    // Massive clawed arms (left arm swings forward toward Prince Anyartar)
    const armSwing = attack > 0 ? Math.sin(attack * Math.PI) * 0.65 : Math.sin(time * 2.5) * 0.08;
    ctx.save();
    ctx.translate(-68, -176);
    ctx.rotate(armSwing);
    ctx.fillStyle = hurt ? '#8c2d52' : '#2a1233';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-74, 34);
    ctx.lineTo(-56, 62);
    ctx.lineTo(14, 18);
    ctx.closePath();
    ctx.fill();
    // Glowing claws
    ctx.fillStyle = '#ff4d6d';
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.moveTo(-68 + c * 7, 42 + c * 7);
      ctx.lineTo(-94 + c * 6, 56 + c * 9);
      ctx.lineTo(-62 + c * 7, 52 + c * 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Right arm
    ctx.fillStyle = '#230e2b';
    ctx.beginPath();
    ctx.moveTo(64, -175);
    ctx.lineTo(106, -108);
    ctx.lineTo(84, -92);
    ctx.lineTo(50, -148);
    ctx.closePath();
    ctx.fill();

    // Monster Head & Giant Curved Horns
    ctx.save();
    ctx.translate(-12, -225);
    ctx.fillStyle = hurt ? '#8c2d52' : '#240f2d';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    // Giant curved horns
    ctx.fillStyle = '#120618';
    ctx.beginPath();
    ctx.moveTo(-22, -22);
    ctx.quadraticCurveTo(-58, -74, -18, -94);
    ctx.quadraticCurveTo(-36, -60, -8, -28);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(18, -24);
    ctx.quadraticCurveTo(64, -76, 36, -98);
    ctx.quadraticCurveTo(40, -60, 4, -30);
    ctx.closePath();
    ctx.fill();

    // Glowing menacing eyes
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-8, -2);
    ctx.lineTo(-20, 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, -8);
    ctx.lineTo(-2, -2);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Snarling jaw with fangs
    ctx.fillStyle = '#12040d';
    ctx.beginPath();
    ctx.ellipse(-6, 20, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe5ec';
    for (let f = -16; f <= 6; f += 7) {
      ctx.beginPath();
      ctx.moveTo(f, 13);
      ctx.lineTo(f + 3, 21);
      ctx.lineTo(f + 6, 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Nameplate
    ctx.font = '700 13px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff859d';
    ctx.fillText('Abyssal Behemoth', 0, 28);

    ctx.restore();
  }

  _drawRomanticEndingCharacters(ctx, state, anchors, time) {
    const progress = Math.min(1, state.endingProgress || 0);
    // Phase 1 (0 -> 0.25): Anyartar runs eagerly from his combat spot toward MTY
    // Phase 2 (0.25 -> 0.42): Gently lifts MTY into his arms
    // Phase 3 (0.42 -> 1.0): Carries MTY in his arms toward the glowing castle archway
    const y = anchors.groundY;

    if (progress < 0.26) {
      const t = progress / 0.26;
      const princeX = anchors.princeX + (anchors.princessX + 26 - anchors.princeX) * t;
      this._drawPrincessMTY(ctx, anchors.princessX, y, time, 0, 3);
      this._drawPrinceAnyartar(ctx, princeX, y, time, {
        princeTier: 3,
        princeAttackPhase: 0,
        princeHurtTimer: 0
      });
      return;
    }

    const carryT = Math.max(0, (progress - 0.38) / 0.62);
    const startX = anchors.princessX + 18;
    const castleGateX = this.width * 0.26 + 32;
    const walkX = startX + (castleGateX - startX) * carryT;
    const liftBlend = Math.min(1, (progress - 0.26) / 0.14);
    const walkBob = carryT > 0 && carryT < 1 ? Math.abs(Math.sin(time * 5.2)) * 4 : Math.sin(time * 2) * 2;

    ctx.save();
    ctx.translate(walkX, y - walkBob);

    // Warm golden-rose romantic halo around the couple
    const loveGlow = ctx.createRadialGradient(0, -72, 16, 0, -72, 130);
    loveGlow.addColorStop(0, 'rgba(255, 224, 166, 0.55)');
    loveGlow.addColorStop(0.5, 'rgba(255, 143, 171, 0.3)');
    loveGlow.addColorStop(1, 'rgba(255, 143, 171, 0)');
    ctx.fillStyle = loveGlow;
    ctx.beginPath();
    ctx.arc(0, -72, 130, 0, Math.PI * 2);
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 4 + walkBob, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Prince Anyartar in Celestial Armor carrying Princess MTY
    // Celestial wings gently folded/glowing
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 8, -82);
      ctx.rotate(dir * 0.22);
      ctx.fillStyle = 'rgba(255, 244, 205, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 42, -46, dir * 70, -24);
      ctx.quadraticCurveTo(dir * 42, 0, 0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Flowing white-gold cape
    const capeWave = Math.sin(time * 3.8) * 6;
    ctx.fillStyle = '#fff3d1';
    ctx.beginPath();
    ctx.moveTo(-10, -86);
    ctx.quadraticCurveTo(-48 - capeWave, -44, -52 - capeWave, -4);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();

    // Prince legs (walking gently)
    const stride = carryT > 0 && carryT < 1 ? Math.sin(time * 5.2) * 8 : 0;
    ctx.strokeStyle = '#fff2cc';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -38);
    ctx.lineTo(-10 + stride, -2);
    ctx.moveTo(7, -38);
    ctx.lineTo(10 - stride, -2);
    ctx.stroke();

    // Prince armored torso
    const armorGrad = ctx.createLinearGradient(-15, -88, 15, -38);
    armorGrad.addColorStop(0, '#fff7dc');
    armorGrad.addColorStop(0.5, '#ffd166');
    armorGrad.addColorStop(1, '#ff9ebb');
    ctx.fillStyle = armorGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -88);
    ctx.lineTo(15, -88);
    ctx.lineTo(11, -38);
    ctx.lineTo(-11, -38);
    ctx.closePath();
    ctx.fill();

    // Prince Head facing slightly toward MTY
    ctx.fillStyle = '#ffe1d6';
    ctx.beginPath();
    ctx.arc(0, -104, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2347';
    ctx.beginPath();
    ctx.moveTo(-15, -106);
    ctx.lineTo(-16, -120);
    ctx.lineTo(0, -125);
    ctx.lineTo(16, -120);
    ctx.lineTo(14, -106);
    ctx.closePath();
    ctx.fill();

    // Princess MTY gently cradled in his arms (bridal carry!)
    ctx.save();
    const liftY = -66 * liftBlend;
    ctx.translate(10, liftY);
    ctx.rotate(-0.18 * liftBlend);

    // Flowing rose gown draping gracefully from his arms
    const gownGrad = ctx.createLinearGradient(-18, -10, 28, 38);
    gownGrad.addColorStop(0, '#ff8fab');
    gownGrad.addColorStop(0.6, '#fb6f92');
    gownGrad.addColorStop(1, '#ffe5ec');
    ctx.fillStyle = gownGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.quadraticCurveTo(18, -8, 34, 24);
    ctx.quadraticCurveTo(14, 38, -24, 26);
    ctx.quadraticCurveTo(-22, 6, -12, -12);
    ctx.closePath();
    ctx.fill();

    // Flowing hair trailing gently
    ctx.fillStyle = '#2d1626';
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.quadraticCurveTo(12, -16, 26, 4);
    ctx.lineTo(12, 10);
    ctx.quadraticCurveTo(-4, -4, -18, -10);
    ctx.closePath();
    ctx.fill();

    // Princess Head resting near Anyartar's shoulder
    ctx.fillStyle = '#ffe5dc';
    ctx.beginPath();
    ctx.arc(-12, -22, 13, 0, Math.PI * 2);
    ctx.fill();

    // Warm blush & serene smile
    ctx.fillStyle = 'rgba(255, 110, 150, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-15, -19, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c1632';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-15, -22, 2.5, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();

    // Tiara
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-20, -33);
    ctx.lineTo(-14, -41);
    ctx.lineTo(-6, -34);
    ctx.closePath();
    ctx.fill();

    // Princess arm wrapped tenderly around Prince's neck
    ctx.strokeStyle = '#ffe5dc';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.quadraticCurveTo(-24, -28, -10, -34);
    ctx.stroke();

    ctx.restore();

    // Prince's cradling arms holding Princess MTY safely
    ctx.strokeStyle = '#ffe8a3';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -76);
    ctx.quadraticCurveTo(8, -56, 24, -64);
    ctx.moveTo(8, -76);
    ctx.quadraticCurveTo(14, -62, 0, -56);
    ctx.stroke();

    ctx.font = '700 13px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe8a3';
    ctx.fillText('Prince Anyartar & Princess MTY', 0, 24 + walkBob);

    ctx.restore();
  }

  _drawEffects(ctx, w, h, time, isEnding) {
    // Drifting rose petals & golden sparks
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x * w, p.y * h);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.isGold
        ? 'rgba(255, 215, 130, 0.7)'
        : isEnding ? 'rgba(255, 160, 192, 0.85)' : 'rgba(255, 143, 171, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Energy bolts from MTY -> Anyartar
    for (const b of this.energyBolts) {
      ctx.save();
      const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#ffd166');
      grad.addColorStop(1, 'rgba(255, 143, 171, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 22, 0, Math.PI * 2);
      ctx.fill();

      if (b.label) {
        ctx.font = '900 16px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5d6';
        ctx.fillText(b.label, b.x, b.y - 16);
      }
      ctx.restore();
    }

    // Shockwaves
    for (const sw of this.shockwaves) {
      const alpha = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sword slash arcs
    for (const arc of this.slashArcs) {
      const alpha = arc.life / arc.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 16;
      ctx.lineWidth = arc.width * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(arc.x, arc.y, arc.radius, arc.startAngle, arc.endAngle);
      ctx.stroke();
      ctx.restore();
    }

    // Particles (circles & hearts)
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.shape === 'heart') {
        const s = p.size * 0.9;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(s * 0.8, -s * 0.4, s * 1.4, s * 0.5, 0, s * 1.4);
        ctx.bezierCurveTo(-s * 1.4, s * 0.5, -s * 0.8, -s * 0.4, 0, s * 0.35);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

window.GameRenderer = GameRenderer;
