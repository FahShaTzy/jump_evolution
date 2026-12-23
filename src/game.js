/**
 * Pure platformer simulation: hero physics, platforms, coins, version progression.
 * Every jump increments visual version from 1 -> 20, ending on a wide scenic lookout meadow.
 */

const GRAVITY = -31.5;
const JUMP_VY = 13.4;
const MOVE_SPEED = 7.4;
const AUTO_JUMP_VX = 7.8; // friendly forward jump speed when tapping Space/Click without A/D
const MAX_VERSION = 20;
export const LOOKOUT_INDEX = 19; // platform #19 (the 20th platform!) is the wide scenic meadow vista

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class PlatformerGame {
  constructor(initialVersion = 1) {
    this.initialVersion = Math.max(1, Math.min(MAX_VERSION, initialVersion));
    this.onVersionChange = null;
    this.onJump = null;
    this.onLand = null;
    this.onCoin = null;
    this.onGameOver = null;
    this.onReset = null;
    this.onPlatformAdded = null;
    this.onFinale = null;
    this.onFinaleEnd = null;
    this.lookoutIndex = LOOKOUT_INDEX;

    this.keys = { left: false, right: false };
    this.autoPlay = false;
    this.autoCooldown = 0;
    this.finale = false;
    this.finaleSpotX = 0;

    this.reset(this.initialVersion);
  }

  reset(startVersion = 1) {
    const wasFinale = this.finale;
    this.version = Math.max(1, Math.min(MAX_VERSION, startVersion));
    this.state = 'playing'; // 'playing' | 'gameover'
    this.jumps = 0;
    this.coins = 0;
    this.elapsed = 0;
    this.finale = false;
    this.finaleSpotX = 0;

    this.rng = seededRand(202607);
    this.platforms = [];
    this.coinItems = [];

    // Generate platforms 0..LOOKOUT_INDEX (platform 19 is the final wide scenic V20 vista meadow!)
    let cursorX = 0;
    let cursorY = 0;
    for (let i = 0; i <= LOOKOUT_INDEX; i++) {
      this._spawnPlatform(i, cursorX, cursorY);
      const p = this.platforms[i];
      if (i < LOOKOUT_INDEX) {
        const gap = 2.4 + this.rng() * 1.1;
        const nextW = 4.6 + this.rng() * 1.2;
        cursorX += p.width * 0.5 + gap + nextW * 0.5;
        cursorY = Math.max(-0.8, Math.min(1.8, cursorY + (this.rng() - 0.44) * 1.15));
      }
    }

    const startPlat = this.platforms[0];
    // Start dog cleanly on platform 0
    this.player = {
      x: startPlat.x + 0.4,
      y: startPlat.topY,
      vx: 0,
      vy: 0,
      onGround: true,
      facing: 1,
      coyoteTimer: 0.14,
      jumpBuffer: 0,
      runPhase: 0,
      squash: 1,
      sitting: false,
      autoHopBoost: false,
      currentPlatformIdx: 0,
    };

    // If starting at V20 directly via ?v=20, place the dog on the scenic vista meadow!
    if (this.version === 20) {
      const vp = this.platforms[LOOKOUT_INDEX];
      this.player.x = vp.x - 1.2;
      this.player.y = vp.topY;
      this.player.currentPlatformIdx = LOOKOUT_INDEX;
      for (const c of this.coinItems) {
        if (c.id <= LOOKOUT_INDEX) c.collected = true;
      }
    }

    if (wasFinale) this.onFinaleEnd?.(this);
    this.onReset?.(this);
  }

  _spawnPlatform(idx, x, topY) {
    const isLookout = idx === LOOKOUT_INDEX;
    const width = idx === 0 ? 5.8 : isLookout ? 13.5 : 4.2 + this.rng() * 1.5;
    const depth = isLookout ? 9.5 : 4.4 + this.rng() * 1.1;
    const hasTree = !isLookout && idx >= 1 && (idx % 2 === 1 || this.rng() < 0.45);
    const treeSide = this.rng() < 0.5 ? -1 : 1;
    const p = {
      idx,
      x,
      topY,
      width,
      depth,
      isLookout,
      hasTree,
      treeOffsetX: isLookout ? 3.2 : (width * 0.28) * treeSide,
      treeOffsetZ: isLookout ? -2.2 : -1.1 - this.rng() * 0.5,
      treeScale: isLookout ? 1.25 : 0.78 + this.rng() * 0.32,
      seed: idx * 73 + 19,
      flowerColor: this.rng() < 0.5 ? '#ffdf38' : '#ffffff',
    };
    this.platforms.push(p);

    // Floating coin in the arc over the gap before this platform
    if (idx > 0 && idx <= LOOKOUT_INDEX) {
      const prev = this.platforms[idx - 1];
      const cx = (prev.x + prev.width * 0.5 + x - width * 0.5) * 0.5;
      const cy = Math.max(prev.topY, topY) + 2.35;
      this.coinItems.push({
        id: idx,
        x: cx,
        y: cy,
        baseY: cy,
        collected: false,
      });
    }
    this.onPlatformAdded?.(p);
  }

  _ensurePlatformsAhead() {
    const last = this.platforms[this.platforms.length - 1];
    if (!last || last.isLookout) return;
    if (this.player.x > last.x - 32) {
      const nextIdx = last.idx + 1;
      const gap = 2.5 + this.rng() * 1.05;
      const nextW = 4.6 + this.rng() * 1.4;
      const nextX = last.x + last.width * 0.5 + gap + nextW * 0.5;
      const nextY = Math.max(-0.8, Math.min(1.8, last.topY + (this.rng() - 0.45) * 1.1));
      this._spawnPlatform(nextIdx, nextX, nextY);
    }
  }

  triggerJump() {
    if (this.state !== 'playing' || this.finale) return false;
    this.player.jumpBuffer = 0.14;
    return true;
  }

  setVersion(v) {
    const clamped = Math.max(1, Math.min(MAX_VERSION, Math.round(v)));
    if (clamped !== this.version) {
      this.version = clamped;
      if (this.version < MAX_VERSION && this.finale) {
        this.finale = false;
        this.player.sitting = false;
        this.onFinaleEnd?.(this);
      }
      this.onVersionChange?.(this.version);
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (this.state !== 'playing') return;

    const p = this.player;
    const lookout = this.platforms[LOOKOUT_INDEX];
    let moveDir = 0;

    // Finale walk-to-spot choreography (ignores player keys & autoplay)
    if (this.finale) {
      this.keys.left = false;
      this.keys.right = false;
      const dx = this.finaleSpotX - p.x;
      if (Math.abs(dx) > 0.08) {
        p.vx = Math.sign(dx) * 3.0;
        p.facing = Math.sign(dx);
        p.sitting = false;
        p.autoHopBoost = false;
      } else {
        p.vx = 0;
        p.x = this.finaleSpotX;
        p.facing = 1;
        p.sitting = true;
      }
    } else {
      // Optional autoplay bot: walks across platforms, jumps gaps cleanly, stops at V20 meadow!
      if (this.autoPlay) {
        this.autoCooldown = Math.max(0, this.autoCooldown - dt);
        if (this.version >= 20 && p.onGround && lookout && p.currentPlatformIdx === LOOKOUT_INDEX) {
          this.keys.left = false;
          this.keys.right = false;
        } else {
          this.keys.left = false;
          this.keys.right = true;
          const currPlat = this.platforms[p.currentPlatformIdx];
          if (currPlat && p.onGround && this.autoCooldown <= 0) {
            const distToEdge = (currPlat.x + currPlat.width * 0.5) - p.x;
            if (distToEdge < 0.95) {
              this.triggerJump();
              this.autoCooldown = 0.25;
            }
          }
        }
      }

      // Horizontal input
      moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      if (moveDir !== 0) {
        p.vx = moveDir * MOVE_SPEED;
        p.facing = moveDir;
        p.autoHopBoost = false;
      } else if (p.onGround) {
        p.vx *= Math.pow(0.0005, dt);
        if (Math.abs(p.vx) < 0.05) p.vx = 0;
        p.autoHopBoost = false;
      } else if (!p.autoHopBoost) {
        p.vx *= Math.pow(0.35, dt);
      }
    }

    // Coyote time & jump buffer
    if (p.onGround) {
      p.coyoteTimer = 0.14;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    // Execute jump
    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.jumpBuffer = 0;
      p.coyoteTimer = 0;
      p.onGround = false;
      p.vy = JUMP_VY;
      p.squash = 1.28;
      this.jumps += 1;

      // Friendly tap-to-jump behavior: if player isn't holding A/D, arc gracefully toward next platform!
      if (moveDir === 0) {
        const nextPlat = this.platforms.find((pl) => pl.x > p.x + 1.2);
        if (nextPlat) {
          const targetX = nextPlat.x - Math.min(nextPlat.width * 0.18, 0.85);
          const dx = Math.max(2.2, targetX - p.x);
          // Flight time to reach next platform topY
          const dy = nextPlat.topY - p.y;
          const disc = Math.max(0.1, JUMP_VY * JUMP_VY + 2 * GRAVITY * dy);
          const flightT = Math.max(0.42, (JUMP_VY + Math.sqrt(disc)) / -GRAVITY);
          p.vx = Math.min(11.5, Math.max(AUTO_JUMP_VX * 0.55, dx / flightT));
        } else {
          p.vx = AUTO_JUMP_VX;
        }
        p.facing = 1;
        p.autoHopBoost = true;
      }

      // Every jump upgrades the visual version!
      if (this.version < MAX_VERSION) {
        this.version += 1;
        this.onVersionChange?.(this.version);
      }
      this.onJump?.(this);
    }

    // Integrate motion
    const prevY = p.y;
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Platform collision (top surface landing)
    let landed = false;
    const footHalfW = 0.55;
    for (let i = 0; i < this.platforms.length; i++) {
      const pl = this.platforms[i];
      if (p.x + footHalfW >= pl.x - pl.width * 0.5 && p.x - footHalfW <= pl.x + pl.width * 0.5) {
        if (p.vy <= 0 && prevY >= pl.topY - 0.35 && p.y <= pl.topY) {
          const wasAirborne = !p.onGround;
          p.y = pl.topY;
          p.vy = 0;
          p.onGround = true;
          p.currentPlatformIdx = i;
          landed = true;
          if (wasAirborne) {
            p.squash = 0.72;
            p.autoHopBoost = false;
            this.onLand?.(this);
          }
          break;
        }
      }
    }

    // Check if walked off edge
    if (!landed && p.onGround) {
      const pl = this.platforms[p.currentPlatformIdx];
      if (!pl || p.x + footHalfW < pl.x - pl.width * 0.5 || p.x - footHalfW > pl.x + pl.width * 0.5) {
        p.onGround = false;
      }
    }

    // Trigger finale cinematic once standing on the final lookout platform at V20
    if (!this.finale && this.version >= MAX_VERSION && p.onGround && lookout && p.currentPlatformIdx === LOOKOUT_INDEX) {
      this.finale = true;
      this.finaleSpotX = lookout.x + 1.5;
      this.keys.left = false;
      this.keys.right = false;
      this.onFinale?.(this);
    }

    // Softly relax squash & stretch back to 1
    p.squash += (1 - p.squash) * Math.min(1, dt * 14);

    // Run cycle animation
    if (p.onGround && Math.abs(p.vx) > 0.3) {
      p.runPhase += dt * Math.abs(p.vx) * 2.1;
    } else if (p.onGround) {
      p.runPhase += dt * 1.4;
    }

    // Prevent going left off the very first platform, or right off the final lookout cliff
    const minX = this.platforms[0].x - this.platforms[0].width * 0.45;
    if (p.x < minX) {
      p.x = minX;
      p.vx = Math.max(0, p.vx);
    }
    if (lookout) {
      const maxX = lookout.x + lookout.width * 0.5 - 0.7;
      if (p.x > maxX) {
        p.x = maxX;
        p.vx = Math.min(0, p.vx);
      }
    }

    // Coin collection
    for (const c of this.coinItems) {
      if (c.collected) continue;
      const dx = p.x - c.x;
      const dy = (p.y + 0.75) - c.y;
      if (dx * dx + dy * dy < 1.35 * 1.35) {
        c.collected = true;
        this.coins += 1;
        this.onCoin?.(c);
      }
    }

    // Keep spawning platforms ahead
    this._ensurePlatformsAhead();

    // Fall into canyon -> game over
    if (p.y < -8.5) {
      this.state = 'gameover';
      this.onGameOver?.(this);
    }
  }
}
