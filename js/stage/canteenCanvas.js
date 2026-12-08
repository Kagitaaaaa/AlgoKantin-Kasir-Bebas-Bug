(function initCanteenCanvas(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  const STAGE_W = 1376;
  const STAGE_H = 768;
  const CELL_W = 384;
  const CELL_H = 400;
  const PARTICLE_POOL_SIZE = 56;
  const RECEIPT_FONT = 'Consolas, "Courier New", ui-monospace, monospace';

  const ASSET_MANIFEST = {
    bg: './assets/stage/canteen_stage_bg.png',
    student_01: './assets/stage/student_01.png',
    student_02: './assets/stage/student_02.png',
    student_03: './assets/stage/student_03.png',
    student_04: './assets/stage/student_04.png',
    emote: './assets/items/emote-sheet.png',
  };

  // Fixed cyclic student roster guarantees strict FIFO order: [1,2,3] -> [2,3,4] -> [3,4,1] -> [4,1,2].
  const STUDENT_ROSTER = [
    { spriteId: 'student_01', name: 'Aisyah' },
    { spriteId: 'student_02', name: 'Nadia' },
    { spriteId: 'student_03', name: 'Bima' },
    { spriteId: 'student_04', name: 'Dimas' },
  ];

  // Exact standing coordinates calibrated to canteen_stage_bg.png (1376x768).
  const QUEUE_SLOTS = [
    { x: 774, y: 734, scale: 1.0 },
    { x: 954, y: 730, scale: 0.99 },
    { x: 1134, y: 726, scale: 0.98 },
  ];
  const DOOR_SPAWN = { x: 1324, y: 718, scale: 0.95 };
  const EXIT_TARGET = { x: 1500, y: 786, scale: 1.05 };

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function createActor(rosterEntry, slot, phaseOffset) {
    return {
      spriteId: rosterEntry.spriteId,
      name: rosterEntry.name,
      subtotal: 50000,
      x: slot.x,
      y: slot.y,
      scale: slot.scale,
      startX: slot.x,
      startY: slot.y,
      startScale: slot.scale,
      targetX: slot.x,
      targetY: slot.y,
      targetScale: slot.scale,
      progress: 1,
      walking: false,
      mood: 'idle', // 'idle' | 'ok' | 'bug'
      moodTime: 0,
      phase: phaseOffset !== undefined ? phaseOffset : Math.random() * Math.PI * 2,
      blinkOffset: Math.random() * 3.4,
    };
  }

  class CanteenStage {
    constructor(canvas, onLoadStateChange, hooks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = STAGE_W;
      this.canvas.height = STAGE_H;
      this.onLoadStateChange = onLoadStateChange || function noop() {};
      this.hooks = hooks || {};

      this.images = {};
      this.loadedCount = 0;
      this.totalAssets = Object.keys(ASSET_MANIFEST).length;
      this.failedAssets = [];
      this.ready = false;

      this.paused = false;
      this.reducedMotion =
        global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.time = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.speed = 1;

      this.trauma = 0;
      this.shakeTime = 0;
      this.stepSoundTimer = 0;

      // Preallocated particle pool prevents per-frame GC spikes.
      this.particles = [];
      for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
        this.particles.push({
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 1,
          color: '#7DD3FC',
          size: 10,
          shape: 'square',
        });
      }

      this.queue = [];
      this.nextRosterIdx = 3;
      this.hasServedFront = false;
      this.exitingBuyer = null;
      this.initInitialQueue();

      this.cashierState = 'idle'; // 'idle' | 'work' | 'ok' | 'bug'
      this.emoteIndex = -1;
      this.emoteProgress = 0;

      this.speech = {
        visible: false,
        text: '',
        mood: 'neutral',
      };

      this.receipt = {
        visible: false,
        progress: 0,
        subtotal: 0,
        diskon: 0,
        totalBayar: 0,
        uangBayar: null,
        paymentText: null,
        status: null,
        overwriteFlag: false,
      };

      this.stepBadge = 'SIAP';
      this.transition = {
        active: false,
        progress: 0,
        durationMs: 780,
        startMs: 0,
        fromNumber: 1,
        toNumber: 2,
        toTitle: '',
        swapped: false,
        onMidpoint: null,
        onComplete: null,
        safetyTimer: null,
      };
      this.loadAssets();
    }

    initInitialQueue() {
      this.queue = [
        createActor(STUDENT_ROSTER[0], QUEUE_SLOTS[0], 0.0),
        createActor(STUDENT_ROSTER[1], QUEUE_SLOTS[1], 1.7),
        createActor(STUDENT_ROSTER[2], QUEUE_SLOTS[2], 3.1),
      ];
      this.nextRosterIdx = 3;
      this.hasServedFront = false;
      this.exitingBuyer = null;
    }

    getQueueOrder() {
      return this.queue.map((a) => a.spriteId);
    }

    setSpeed(speed) {
      this.speed = Number(speed) || 1;
    }

    loadAssets() {
      this.onLoadStateChange('loading', 0, this.totalAssets);
      Object.keys(ASSET_MANIFEST).forEach((key) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.images[key] = img;
          this.loadedCount += 1;
          this.checkReady();
        };
        img.onerror = () => {
          this.failedAssets.push(key);
          this.loadedCount += 1;
          this.checkReady();
        };
        img.src = ASSET_MANIFEST[key];
      });
    }

    checkReady() {
      if (this.loadedCount >= this.totalAssets) {
        this.ready = true;
        const status = this.failedAssets.length > 0 ? 'partial' : 'ready';
        this.onLoadStateChange(status, this.loadedCount, this.totalAssets, this.failedAssets);
        this.render();
      } else {
        this.onLoadStateChange('loading', this.loadedCount, this.totalAssets);
      }
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTs = performance.now();
      const loop = (ts) => {
        const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;
        if (!this.paused) {
          this.update(dt);
        }
        this.render();
        this.rafId = global.requestAnimationFrame(loop);
      };
      this.rafId = global.requestAnimationFrame(loop);
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
      this.render();
    }

    setReducedMotion(reduced) {
      this.reducedMotion = Boolean(reduced);
      if (this.reducedMotion) {
        this.trauma = 0;
        this.exitingBuyer = null;
        if (this.transition.active) {
          this.finishMissionTransition();
        }
        this.queue.forEach((actor, i) => {
          const s = QUEUE_SLOTS[i];
          actor.x = s.x;
          actor.y = s.y;
          actor.scale = s.scale;
          actor.progress = 1;
          actor.walking = false;
        });
      }
      this.render();
    }

    cancelMissionTransition() {
      if (this.transition.safetyTimer) {
        global.clearTimeout(this.transition.safetyTimer);
        this.transition.safetyTimer = null;
      }
      this.transition.active = false;
      this.transition.swapped = false;
      this.transition.onMidpoint = null;
      this.transition.onComplete = null;
      this.render();
    }

    finishMissionTransition() {
      const tr = this.transition;
      if (!tr.active) return;
      const onMidpoint = tr.onMidpoint;
      const onComplete = tr.onComplete;
      const needsSwap = !tr.swapped;
      this.cancelMissionTransition();
      if (needsSwap && typeof onMidpoint === 'function') {
        onMidpoint();
      }
      if (typeof onComplete === 'function') {
        onComplete();
      }
    }

    playMissionTransition(options) {
      const opts = options || {};
      const onMidpoint = typeof opts.onMidpoint === 'function' ? opts.onMidpoint : null;
      const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;
      this.cancelMissionTransition();

      if (this.reducedMotion || this.paused) {
        if (onMidpoint) onMidpoint();
        if (onComplete) onComplete();
        return;
      }

      const durationMs = Math.max(520, Math.round(780 / Math.max(0.75, Math.min(1.5, this.speed))));
      this.transition.active = true;
      this.transition.progress = 0;
      this.transition.durationMs = durationMs;
      this.transition.startMs = performance.now();
      this.transition.fromNumber = Number(opts.fromNumber) || 1;
      this.transition.toNumber = Number(opts.toNumber) || 2;
      this.transition.toTitle = String(opts.toTitle || '');
      this.transition.swapped = false;
      this.transition.onMidpoint = onMidpoint;
      this.transition.onComplete = onComplete;

      // Safety fallback prevents stalled transitions if requestAnimationFrame is throttled in a background tab.
      this.transition.safetyTimer = global.setTimeout(() => {
        this.finishMissionTransition();
      }, durationMs + 160);
    }

    moveActorTo(actor, targetSlot) {
      actor.startX = actor.x;
      actor.startY = actor.y;
      actor.startScale = actor.scale;
      actor.targetX = targetSlot.x;
      actor.targetY = targetSlot.y;
      actor.targetScale = targetSlot.scale;
      if (this.reducedMotion) {
        actor.x = targetSlot.x;
        actor.y = targetSlot.y;
        actor.scale = targetSlot.scale;
        actor.progress = 1;
        actor.walking = false;
      } else {
        actor.progress = 0;
        actor.walking = true;
      }
    }

    // Strict FIFO queue progression: Slot 0 exits smoothly, Slot 1 -> Slot 0 AS THEMSELVES, Slot 2 -> Slot 1, next roster -> Slot 2.
    callBuyer(buyerSpec) {
      if (this.hasServedFront) {
        // 1. Previous front student steps into lower foreground aisle and walks out cleanly.
        const leaving = this.queue[0];
        if (!this.reducedMotion) {
          this.exitingBuyer = leaving;
          this.exitingBuyer.mood = 'idle';
          this.exitingBuyer.startX = leaving.x;
          this.exitingBuyer.startY = leaving.y + 24;
          this.exitingBuyer.startScale = 1.02;
          this.exitingBuyer.x = leaving.x;
          this.exitingBuyer.y = leaving.y + 24;
          this.exitingBuyer.targetX = EXIT_TARGET.x;
          this.exitingBuyer.targetY = EXIT_TARGET.y;
          this.exitingBuyer.targetScale = EXIT_TARGET.scale;
          this.exitingBuyer.progress = 0;
          this.exitingBuyer.walking = true;
        } else {
          this.exitingBuyer = null;
        }

        // 2. Slot 1 advances to Slot 0 keeping their EXACT spriteId & identity (no line-cutting!).
        const nextFront = this.queue[1];
        nextFront.subtotal = buyerSpec.subtotal;
        nextFront.mood = 'idle';
        nextFront.moodTime = 0;
        this.moveActorTo(nextFront, QUEUE_SLOTS[0]);

        // 3. Slot 2 advances to Slot 1 keeping their EXACT spriteId & identity.
        const nextMid = this.queue[2];
        nextMid.mood = 'idle';
        nextMid.moodTime = 0;
        this.moveActorTo(nextMid, QUEUE_SLOTS[1]);

        // 4. Next student in cyclic roster walks in from right doorway into Slot 2.
        const incomingMeta = STUDENT_ROSTER[this.nextRosterIdx];
        this.nextRosterIdx = (this.nextRosterIdx + 1) % STUDENT_ROSTER.length;
        const newcomer = createActor(incomingMeta, DOOR_SPAWN);
        this.moveActorTo(newcomer, QUEUE_SLOTS[2]);

        this.queue = [nextFront, nextMid, newcomer];
      } else {
        // Very first buyer in Slot 0 (Aisyah) takes a short lively step up to the counter.
        const front = this.queue[0];
        front.subtotal = buyerSpec.subtotal;
        front.mood = 'idle';
        front.moodTime = 0;
        if (!this.reducedMotion) {
          front.x = QUEUE_SLOTS[0].x + 38;
          front.y = QUEUE_SLOTS[0].y;
          this.moveActorTo(front, QUEUE_SLOTS[0]);
        }
      }

      this.hasServedFront = true;
      this.stepSoundTimer = 0.04;
      this.cashierState = 'work';
      this.emoteIndex = -1;
      this.receipt.visible = false;
      this.receipt.progress = 0;
      this.speech = {
        visible: true,
        text: `${AK.formatRp(buyerSpec.subtotal)}!`,
        mood: 'neutral',
      };
      this.stepBadge = 'SCAN';
    }

    setTracingStep(step) {
      this.cashierState = 'work';
      if (step.flowNodeId === 'fl-b1-cond') this.stepBadge = 'CEK 1';
      else if (step.flowNodeId === 'fl-b2-cond') this.stepBadge = 'CEK 2';
      else if (step.flowNodeId === 'fl-pay-cond') this.stepBadge = 'BAYAR';
      else if (step.overwriteInfo) {
        this.stepBadge = 'TIMPA!';
        if (!this.reducedMotion) this.trauma = Math.min(1, this.trauma + 0.34);
      } else if (step.flowNodeId === 'fl-output') {
        this.stepBadge = 'CETAK';
      } else {
        this.stepBadge = 'HITUNG';
      }
    }

    showOutcome(evalResult, analysis, speechText) {
      const front = this.queue[0];
      front.x = QUEUE_SLOTS[0].x;
      front.y = QUEUE_SLOTS[0].y;
      front.scale = QUEUE_SLOTS[0].scale;
      front.progress = 1;
      front.walking = false;
      front.moodTime = 0;

      this.receipt.visible = true;
      this.receipt.progress = this.reducedMotion ? 1 : 0;
      this.receipt.subtotal = evalResult.subtotal;
      this.receipt.diskon = evalResult.diskon;
      this.receipt.totalBayar = evalResult.totalBayar;
      this.receipt.uangBayar = evalResult.uangBayar;
      this.receipt.paymentText = evalResult.paymentText;
      this.receipt.status = analysis.isOk ? 'OK' : 'BUG';
      this.receipt.overwriteFlag = Boolean(evalResult.overwriteEvent);

      this.speech = {
        visible: true,
        text: speechText || '',
        mood: analysis.isOk ? 'ok' : 'bug',
      };

      if (analysis.isOk) {
        front.mood = 'ok';
        this.cashierState = 'ok';
        if (evalResult.isJalurC && evalResult.paymentStatus === 'KURANG') {
          this.emoteIndex = 4;
        } else if (evalResult.isJalurC && evalResult.paymentStatus === 'KEMBALIAN') {
          this.emoteIndex = 3;
        } else {
          this.emoteIndex = 0;
        }
        this.stepBadge = 'OK!';
        if (!this.reducedMotion) {
          this.spawnParticles(front.x, front.y - 310, '#4ADE80', '#FDE047', 'star', 18);
          this.spawnParticles(284, 326, '#7DD3FC', '#FDE047', 'star', 8);
        }
      } else {
        front.mood = 'bug';
        this.cashierState = 'bug';
        this.emoteIndex = 1;
        this.stepBadge = 'BUG!';
        if (!this.reducedMotion) {
          this.trauma = Math.min(1, this.trauma + 0.34);
          this.spawnParticles(front.x, front.y - 310, '#FCD34D', '#F59E0B', 'square', 14);
        }
      }
      this.emoteProgress = this.reducedMotion ? 1 : 0;
    }

    resetIdle() {
      this.cashierState = 'idle';
      this.initInitialQueue();
      this.emoteIndex = -1;
      this.receipt.visible = false;
      this.speech.visible = false;
      this.stepBadge = 'SIAP';
    }

    spawnParticles(x, y, colA, colB, shape, count) {
      let spawned = 0;
      const limit = count || 12;
      for (let i = 0; i < this.particles.length && spawned < limit; i += 1) {
        const p = this.particles[i];
        if (!p.active) {
          const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
          const speed = shape === 'dust' ? 30 + Math.random() * 42 : 92 + Math.random() * 145;
          p.active = true;
          p.x = x + (Math.random() - 0.5) * 62;
          p.y = y + (Math.random() - 0.5) * 20;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - (shape === 'dust' ? 10 : 52);
          p.life = 0;
          p.maxLife = shape === 'dust' ? 0.32 + Math.random() * 0.14 : 0.68 + Math.random() * 0.42;
          p.color = spawned % 2 === 0 ? colA : colB;
          p.size = shape === 'dust' ? 7 : spawned % 3 === 0 ? 12 : 9;
          p.shape = shape || 'square';
          spawned += 1;
        }
      }
    }

    updateActorWalk(actor, dt, rateMultiplier) {
      if (!actor || actor.progress >= 1) return false;
      const rate = (rateMultiplier || 1.38) * Math.max(0.7, this.speed);
      actor.progress = Math.min(1, actor.progress + dt * rate);
      const e = easeInOutQuad(actor.progress);
      actor.x = actor.startX + (actor.targetX - actor.startX) * e;
      actor.y = actor.startY + (actor.targetY - actor.startY) * e;
      actor.scale = actor.startScale + (actor.targetScale - actor.startScale) * e;
      if (actor.progress >= 1) {
        actor.walking = false;
      }
      return actor.walking;
    }

    update(dt) {
      this.time += dt;
      let anyWalking = false;

      for (let i = 0; i < this.queue.length; i += 1) {
        const actor = this.queue[i];
        actor.moodTime += dt;
        if (this.updateActorWalk(actor, dt, 1.38)) {
          anyWalking = true;
        }
      }

      if (this.exitingBuyer) {
        this.exitingBuyer.moodTime += dt;
        const stillExiting = this.updateActorWalk(this.exitingBuyer, dt, 1.24);
        if (!stillExiting) {
          this.exitingBuyer = null;
        }
      }

      if (anyWalking) {
        this.stepSoundTimer -= dt * Math.max(0.75, this.speed);
        if (this.stepSoundTimer <= 0) {
          this.stepSoundTimer = 0.21;
          if (typeof this.hooks.onFootstep === 'function') {
            this.hooks.onFootstep();
          }
          if (!this.reducedMotion) {
            const front = this.queue[0];
            if (front && front.walking) {
              this.spawnParticles(front.x + 14, front.y - 8, '#E2E8F0', '#BAE6FD', 'dust', 3);
            }
          }
        }
      }

      if (this.receipt.visible && this.receipt.progress < 1) {
        this.receipt.progress = Math.min(1, this.receipt.progress + dt * 4.8);
      }

      if (this.emoteIndex >= 0 && this.emoteProgress < 1) {
        this.emoteProgress = Math.min(1, this.emoteProgress + dt * 5.2);
      }

      if (this.trauma > 0) {
        this.trauma = Math.max(0, this.trauma - dt * 2.1);
        this.shakeTime += dt * 34;
      }

      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.shape === 'dust' ? 80 : 280) * dt;
      }

      this.updateMissionTransition();
    }

    updateMissionTransition() {
      const tr = this.transition;
      if (!tr.active) return;
      const elapsed = Math.max(0, performance.now() - tr.startMs);
      tr.progress = Math.min(1, elapsed / tr.durationMs);

      if (tr.progress >= 0.46 && !tr.swapped) {
        tr.swapped = true;
        if (typeof tr.onMidpoint === 'function') {
          tr.onMidpoint();
        }
      }

      if (tr.progress >= 1) {
        this.finishMissionTransition();
      }
    }

    // Smooth 60fps style-faithful motion pivoted cleanly at the character's shoes (ZERO floating idle!).
    computeActorMotion(actor, isExiting) {
      if (this.reducedMotion) {
        if (actor.mood === 'ok' && !isExiting) {
          return { frame: 2, ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, shadowScale: 1 };
        }
        if (actor.mood === 'bug' && !isExiting) {
          return { frame: 3, ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, shadowScale: 1 };
        }
        return { frame: 0, ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, shadowScale: 1 };
      }

      // 1. Smooth Walking Gait (step bounce + natural side-to-side stride sway + contact squash)
      if (actor.walking) {
        const stride = this.time * 12.4 * Math.max(0.85, this.speed) + actor.phase;
        const s = Math.sin(stride);
        const stepArc = Math.abs(s);
        const oy = -Math.round(Math.pow(stepArc, 0.85) * 10);
        const rot = s * 0.048;
        const sy = 0.985 + stepArc * 0.032;
        const sx = 1.015 - stepArc * 0.022;
        const shadowScale = 1 - stepArc * 0.12;
        return { frame: 0, ox: 0, oy, sx, sy, rot, shadowScale };
      }

      // 2. Smooth Joyful "Girang" Cheering Jump (Frame 2 + elastic takeoff/parabolic arc/landing!)
      if (actor.mood === 'ok' && !isExiting) {
        const cycle = (actor.moodTime * 2.15) % 1;
        let oy = 0;
        let sx = 1;
        let sy = 1;
        let rot = 0;
        if (cycle < 0.14) {
          // Elastic anticipation crouch before jump
          const p = Math.sin((cycle / 0.14) * Math.PI);
          sx = 1 + p * 0.065;
          sy = 1 - p * 0.065;
        } else if (cycle < 0.82) {
          // Smooth gravity-eased parabolic hop
          const u = (cycle - 0.14) / 0.68;
          const arc = 4 * u * (1 - u);
          oy = -Math.round(arc * 24);
          sy = 1 + arc * 0.055;
          sx = 1 - arc * 0.036;
          rot = Math.sin(u * Math.PI * 2) * 0.042;
        } else {
          // Soft cushioned landing squash
          const p = Math.sin(((cycle - 0.82) / 0.18) * Math.PI);
          sx = 1 + p * 0.055;
          sy = 1 - p * 0.055;
        }
        const shadowScale = Math.max(0.72, 1 + oy * 0.011);
        return { frame: 2, ox: 0, oy, sx, sy, rot, shadowScale };
      }

      // 3. Smooth Protest Flustered Wobble (Frame 3 with sweat drop & surprised 'o' mouth)
      if (actor.mood === 'bug' && !isExiting) {
        const w = Math.sin(actor.moodTime * 13.5);
        const ox = Math.round(w * 4.5);
        const rot = w * 0.042;
        const sy = 0.985 + Math.abs(w) * 0.025;
        const sx = 1.015 - Math.abs(w) * 0.018;
        return { frame: 3, ox, oy: 0, sx, sy, rot, shadowScale: 1 };
      }

      // 4. Smooth Grounded Breathing Idle (feet 100% glued to floor: oy = 0 + natural breathing + eye blink!)
      const breath = Math.sin(this.time * 2.45 + actor.phase);
      const sy = 1 + breath * 0.022;
      const sx = 1 - breath * 0.011;
      const blinkCycle = (this.time + actor.blinkOffset) % 3.5;
      const frame = blinkCycle > 3.31 ? 1 : 0;
      return { frame, ox: 0, oy: 0, sx, sy, rot: 0, shadowScale: 1 };
    }

    drawStudentActor(actor, isExiting) {
      const ctx = this.ctx;
      const m = this.computeActorMotion(actor, isExiting);
      const drawW = Math.round(CELL_W * actor.scale);
      const drawH = Math.round(CELL_H * actor.scale);
      const footX = Math.round(actor.x + m.ox);
      const footY = Math.round(actor.y);

      // Soft contact shadow glued right beneath the character's shoes
      ctx.fillStyle = 'rgba(10, 32, 58, 0.30)';
      ctx.beginPath();
      ctx.ellipse(
        footX,
        footY - 6,
        Math.round(58 * actor.scale * m.shadowScale),
        Math.round(11 * actor.scale * m.shadowScale),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const img = this.images[actor.spriteId];
      if (!img) return;

      // Transform strictly around the bottom-center shoe anchor so breathing & gait stay 100% grounded!
      ctx.save();
      ctx.translate(footX, footY + m.oy);
      if (m.rot !== 0) ctx.rotate(m.rot);
      ctx.scale(m.sx, m.sy);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        m.frame * CELL_W,
        0,
        CELL_W,
        CELL_H,
        -Math.round(drawW / 2),
        -drawH,
        drawW,
        drawH
      );
      ctx.restore();
    }

    drawRegisterStatus(ctx) {
      // Subtle live LED pulse on the cash register LCD screen inside canteen_stage_bg.png
      if (!this.reducedMotion) {
        const pulse =
          this.cashierState === 'work'
            ? 0.42 + 0.38 * Math.sin(this.time * 14)
            : 0.22 + 0.14 * Math.sin(this.time * 3.2);
        ctx.fillStyle =
          this.stepBadge === 'BUG!' || this.stepBadge === 'TIMPA!'
            ? `rgba(252, 211, 77, ${pulse.toFixed(2)})`
            : `rgba(125, 211, 252, ${pulse.toFixed(2)})`;
        ctx.fillRect(256, 360, 62, 18);
      }

      const bx = 216;
      const by = 286;
      const bw = 144;
      const bh = 42;
      const badgeBg =
        this.stepBadge === 'OK!'
          ? '#15803D'
          : this.stepBadge === 'BUG!' || this.stepBadge === 'TIMPA!'
            ? '#B45309'
            : '#0B1F42';

      ctx.save();
      ctx.fillStyle = 'rgba(12, 20, 36, 0.44)';
      this.roundRectPath(ctx, bx + 4, by + 4, bw, bh, 10);
      ctx.fill();
      ctx.fillStyle = badgeBg;
      this.roundRectPath(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold 24px ${RECEIPT_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(this.stepBadge, bx + bw / 2, by + 29);
      ctx.restore();
    }

    roundRectPath(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    drawSpeechBubble(ctx) {
      if (!this.speech.visible || !this.speech.text) return;
      const front = this.queue[0];
      const maxW = 520;
      ctx.font = `bold 23px ${RECEIPT_FONT}`;
      const words = this.speech.text.split(/\s+/);
      const lines = [];
      let cur = '';
      words.forEach((w) => {
        const next = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(next).width > maxW - 44 && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = next;
        }
      });
      if (cur) lines.push(cur);

      const lineH = 30;
      const bw = Math.min(maxW, Math.max(196, ...lines.map((l) => Math.ceil(ctx.measureText(l).width) + 42)));
      const bh = lines.length * lineH + 24;
      const rightLimit = this.receipt.visible ? 1004 : STAGE_W - 24;
      const bx = Math.round(Math.min(rightLimit - bw, Math.max(430, front.x - bw / 2)));
      const by = Math.round(Math.max(16, 318 - bh));

      const borderCol =
        this.speech.mood === 'ok'
          ? '#15803D'
          : this.speech.mood === 'bug'
            ? '#B45309'
            : '#141820';

      ctx.save();
      ctx.fillStyle = 'rgba(14, 22, 38, 0.36)';
      this.roundRectPath(ctx, bx + 5, by + 5, bw, bh, 14);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      this.roundRectPath(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 5;
      ctx.stroke();

      const tailX = Math.round(Math.max(bx + 32, Math.min(bx + bw - 32, front.x)));
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(tailX - 14, by + bh - 3);
      ctx.lineTo(tailX + 14, by + bh - 3);
      ctx.lineTo(tailX, by + bh + 18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tailX - 14, by + bh);
      ctx.lineTo(tailX, by + bh + 18);
      ctx.lineTo(tailX + 14, by + bh);
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      lines.forEach((line, idx) => {
        ctx.fillText(line, Math.round(bx + bw / 2), by + 33 + idx * lineH);
      });
      ctx.restore();
    }

    drawReceipt(ctx) {
      const rx = 1020;
      const rw = 338;
      const ry = 14;
      const fullH = this.receipt.paymentText ? 426 : 344;

      if (!this.receipt.visible) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 20, 42, 0.42)';
        this.roundRectPath(ctx, rx + 5, ry + 5, rw, 102, 12);
        ctx.fill();
        ctx.fillStyle = '#0B1F42';
        this.roundRectPath(ctx, rx, ry, rw, 102, 12);
        ctx.fill();
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#7DD3FC';
        ctx.font = `bold 26px ${RECEIPT_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('STRUK KASIR', rx + rw / 2, ry + 42);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `bold 20px ${RECEIPT_FONT}`;
        ctx.fillText('Klik Jalankan / Uji', rx + rw / 2, ry + 78);
        ctx.restore();
        return;
      }

      const t = this.reducedMotion ? 1 : easeOutCubic(this.receipt.progress);
      const visibleH = Math.max(46, Math.round(fullH * t));

      ctx.save();
      ctx.beginPath();
      ctx.rect(rx - 8, ry - 8, rw + 20, visibleH + 22);
      ctx.clip();

      ctx.fillStyle = 'rgba(10, 20, 42, 0.45)';
      ctx.fillRect(rx + 6, ry + 6, rw, fullH);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx, ry, rw, fullH);
      ctx.strokeStyle = '#141820';
      ctx.lineWidth = 5;
      ctx.strokeRect(rx, ry, rw, fullH);

      ctx.fillStyle = '#141820';
      for (let sx = rx + 10; sx < rx + rw - 10; sx += 18) {
        ctx.fillRect(sx, ry - 3, 7, 6);
        ctx.fillRect(sx, ry + fullH - 3, 7, 6);
      }

      const fmt = AK.formatRp;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = `bold 28px ${RECEIPT_FONT}`;
      ctx.fillText('STRUK KASIR', rx + rw / 2, ry + 40);

      ctx.fillStyle = '#334155';
      ctx.font = `bold 16px ${RECEIPT_FONT}`;
      ctx.fillText('ALGOKANTIN SMK N 2 SURAKARTA', rx + rw / 2, ry + 64);

      ctx.fillStyle = '#94A3B8';
      for (let dx = rx + 18; dx < rx + rw - 22; dx += 16) {
        ctx.fillRect(dx, ry + 76, 9, 3);
      }

      ctx.font = `bold 24px ${RECEIPT_FONT}`;
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText('Subtotal', rx + 20, ry + 114);
      ctx.fillText('Diskon', rx + 20, ry + 150);

      ctx.textAlign = 'right';
      ctx.fillText(fmt(this.receipt.subtotal), rx + rw - 20, ry + 114);
      ctx.fillStyle = this.receipt.overwriteFlag ? '#B45309' : '#0F172A';
      ctx.fillText(fmt(this.receipt.diskon), rx + rw - 20, ry + 150);

      ctx.fillStyle = '#94A3B8';
      for (let dx = rx + 18; dx < rx + rw - 22; dx += 16) {
        ctx.fillRect(dx, ry + 168, 9, 3);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      ctx.font = `bold 24px ${RECEIPT_FONT}`;
      ctx.fillText('Total Bayar', rx + 20, ry + 204);
      ctx.textAlign = 'right';
      ctx.font = `bold 31px ${RECEIPT_FONT}`;
      ctx.fillText(fmt(this.receipt.totalBayar), rx + rw - 20, ry + 244);

      let stampY = ry + 266;
      if (this.receipt.paymentText) {
        ctx.fillStyle = '#94A3B8';
        for (let dx = rx + 18; dx < rx + rw - 22; dx += 16) {
          ctx.fillRect(dx, ry + 260, 9, 3);
        }
        ctx.textAlign = 'left';
        ctx.font = `bold 22px ${RECEIPT_FONT}`;
        ctx.fillStyle = '#0F172A';
        ctx.fillText('Uang Bayar', rx + 20, ry + 294);
        ctx.textAlign = 'right';
        ctx.fillText(fmt(this.receipt.uangBayar), rx + rw - 20, ry + 294);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1D4ED8';
        ctx.font = `bold 22px ${RECEIPT_FONT}`;
        ctx.fillText(this.receipt.paymentText, rx + rw / 2, ry + 332);
        stampY = ry + 348;
      }

      const isOk = this.receipt.status === 'OK';
      ctx.fillStyle = isOk ? '#15803D' : '#B45309';
      this.roundRectPath(ctx, rx + 26, stampY, rw - 52, 60, 10);
      ctx.fill();
      ctx.strokeStyle = '#141820';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `bold 28px ${RECEIPT_FONT}`;
      ctx.fillText(isOk ? 'OK! SESUAI' : 'BUG!', rx + rw / 2, stampY + 40);

      ctx.restore();
    }

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        if (!p.active) continue;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        if (p.shape === 'star') {
          const s = Math.round(p.size);
          ctx.fillRect(px - s, py - 2, s * 2, 4);
          ctx.fillRect(px - 2, py - s, 4, s * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        } else {
          ctx.fillRect(px, py, p.size, p.size);
        }
        ctx.restore();
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      ctx.save();
      if (this.trauma > 0 && !this.reducedMotion) {
        const shake = this.trauma * this.trauma;
        const ox = Math.round(Math.sin(this.shakeTime * 1.7) * 9 * shake);
        const oy = Math.round(Math.sin(this.shakeTime * 2.3) * 7 * shake);
        ctx.translate(ox, oy);
      }

      // 1. Exact Sunlit School Canteen Background (includes Bu Kasir, counter, register, food display!)
      if (this.images.bg) {
        ctx.drawImage(this.images.bg, 0, 0, STAGE_W, STAGE_H);
      } else {
        ctx.fillStyle = '#0D264C';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 2. Register LCD Pulse & Floating Status Badge
      this.drawRegisterStatus(ctx);

      // 3. Strict FIFO Queue rendered back-to-front (Slot 2 -> Slot 1 -> Slot 0)
      for (let i = this.queue.length - 1; i >= 0; i -= 1) {
        this.drawStudentActor(this.queue[i], false);
      }

      // 4. Exiting Previous Buyer walking smoothly along lower aisle
      if (this.exitingBuyer) {
        this.drawStudentActor(this.exitingBuyer, true);
      }

      // 5. Reaction Emote Bubble beside front buyer's head
      const front = this.queue[0];
      if (this.emoteIndex >= 0 && this.images.emote && front) {
        const sc = this.reducedMotion ? 1 : easeOutBack(this.emoteProgress);
        const es = Math.round(80 * sc);
        const ex = Math.round(front.x + 76);
        const ey = Math.round(front.y - 392);
        ctx.drawImage(this.images.emote, this.emoteIndex * 64, 0, 64, 64, ex, ey, es, es);
      }

      // 6. Sparkle Stars & Walking Dust Particles
      this.drawParticles(ctx);

      // 7. Crisp High-Res Speech Bubble
      this.drawSpeechBubble(ctx);

      // 8. Razor-Sharp Thermal Receipt
      this.drawReceipt(ctx);

      // 9. 16-bit Pixel Shutter & Chapter Plaque during Mission Auto-Advance
      if (this.transition.active) {
        this.drawMissionTransition(ctx);
      }

      ctx.restore();
    }

    drawMissionTransition(ctx) {
      const tr = this.transition;
      const p = tr.progress;
      let cover = 0;
      if (p < 0.38) {
        cover = easeInOutQuad(p / 0.38);
      } else if (p <= 0.62) {
        cover = 1;
      } else {
        cover = 1 - easeInOutQuad((p - 0.62) / 0.38);
      }

      const bands = 8;
      const bandH = Math.ceil(STAGE_H / bands);
      const bandW = Math.round(STAGE_W * cover);

      ctx.save();
      for (let i = 0; i < bands; i += 1) {
        if (bandW <= 0) continue;
        const y = i * bandH;
        const fromLeft = i % 2 === 0;
        const x = fromLeft ? 0 : STAGE_W - bandW;

        ctx.fillStyle = '#07142C';
        ctx.fillRect(x, y, bandW, bandH + 1);

        ctx.fillStyle = '#0F2958';
        ctx.fillRect(x, y + 6, bandW, 4);

        const edgeW = Math.min(20, bandW);
        const royalX = fromLeft ? x + bandW - edgeW : x;
        ctx.fillStyle = '#1A61D5';
        ctx.fillRect(royalX, y, edgeW, bandH + 1);

        const cyanW = Math.min(6, bandW);
        const cyanX = fromLeft ? x + bandW - cyanW : x;
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(cyanX, y, cyanW, bandH + 1);
      }

      if (p >= 0.22 && p <= 0.80) {
        let plaqueScale = 1;
        let plaqueAlpha = 1;
        if (p < 0.38) {
          const u = (p - 0.22) / 0.16;
          plaqueScale = 0.86 + 0.14 * easeOutBack(u);
          plaqueAlpha = Math.min(1, u * 1.4);
        } else if (p > 0.66) {
          const u = (p - 0.66) / 0.14;
          plaqueScale = 1 - 0.08 * u;
          plaqueAlpha = Math.max(0, 1 - u);
        }

        const pw = 740;
        const ph = 228;
        ctx.save();
        ctx.globalAlpha = plaqueAlpha;
        ctx.translate(STAGE_W / 2, STAGE_H / 2);
        ctx.scale(plaqueScale, plaqueScale);

        const px = -pw / 2;
        const py = -ph / 2;

        ctx.fillStyle = '#020814';
        this.roundRectPath(ctx, px + 8, py + 10, pw, ph, 16);
        ctx.fill();

        ctx.fillStyle = '#0A1D3D';
        this.roundRectPath(ctx, px, py, pw, ph, 16);
        ctx.fill();
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 4;
        this.roundRectPath(ctx, px + 8, py + 8, pw - 16, ph - 16, 12);
        ctx.stroke();

        // Gold corner pixel rivets matching the stage frame
        const rivets = [
          [px + 14, py + 14],
          [px + pw - 26, py + 14],
          [px + 14, py + ph - 26],
          [px + pw - 26, py + ph - 26],
        ];
        rivets.forEach(([rx, ry]) => {
          ctx.fillStyle = '#141820';
          ctx.fillRect(rx - 2, ry - 2, 16, 16);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(rx, ry, 12, 12);
        });

        const chipW = 292;
        const chipH = 40;
        ctx.fillStyle = '#15803D';
        this.roundRectPath(ctx, -chipW / 2, py + 28, chipW, chipH, 999);
        ctx.fill();
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = `bold 23px ${RECEIPT_FONT}`;
        ctx.fillText(`KASUS ${tr.fromNumber} SELESAI!`, 0, py + 55);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold 44px ${RECEIPT_FONT}`;
        ctx.fillText(`LANJUT KE KASUS ${tr.toNumber}`, 0, py + 124);

        if (tr.toTitle) {
          ctx.fillStyle = '#FEF08A';
          ctx.font = `bold 25px ${RECEIPT_FONT}`;
          ctx.fillText(tr.toTitle, 0, py + 174, pw - 72);
        }

        ctx.restore();
      }

      ctx.restore();
    }
  }

  AK.CanteenStage = CanteenStage;
})(window);
