import * as THREE from 'three';
import { SkeletonUtils } from 'three/addons/utils/SkeletonUtils.js';

// Shared radial muzzle-flash texture (zero external image files needed)
function createFlashTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(
    size / 2, size / 2, 2,
    size / 2, size / 2, size / 2
  );
  grad.addColorStop(0.0, 'rgba(255, 255, 230, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 200, 70, 0.95)');
  grad.addColorStop(0.55, 'rgba(255, 95, 10, 0.45)');
  grad.addColorStop(1.0, 'rgba(255, 40, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

const SHARED_FLASH_TEX = createFlashTexture();

// One shared dynamic flash light per scene keeps WebGL fast across 32 units
const SCENE_FLASH_LIGHTS = new WeakMap();
function getSharedFlashLight(scene) {
  let state = SCENE_FLASH_LIGHTS.get(scene);
  if (!state) {
    const light = new THREE.PointLight(0xffaa33, 0, 6);
    scene.add(light);
    state = { light, timer: 0, maxTime: 0.08 };
    SCENE_FLASH_LIGHTS.set(scene, state);
  }
  return state;
}

/**
 * Unlocks/starts looping ambience (wind + war drums) safely on the first click.
 * Pass your mapped audioEngine callbacks object.
 */
export function startBattleAmbience(sfx = {}) {
  try {
    sfx.unlock?.();
    sfx.desertWind?.();
    sfx.warDrums?.();
  } catch (err) {
    console.warn('Ambience start skipped:', err);
  }
}

/**
 * Wraps one animated tactical chess piece (.glb or procedural Group) and syncs:
 *   - Idle / Walk / Shoot / Death animations
 *   - Footstep audio synced to Walk boot-plant frames
 *   - Gunshot / sniper crack synced to Shoot recoil + gun-tip muzzle spark
 *   - Delayed explosion callback for Knight grenade / Rook missile impacts
 */
export class TacticalUnitController {
  constructor(gltf, scene, options = {}) {
    this.scene = scene;
    this.unitType = (options.unitType || 'pawn').toLowerCase();
    this.sfx = options.sfx || {};
    this.muzzleNode = null;

    // Works for both skinned Mixamo/AccuRIG .glb and hierarchical export_pawn.glb
    this.root = SkeletonUtils.clone(gltf.scene);
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = {};
    this.currentAction = null;

    // Auto-find MuzzlePoint marker exported inside pawn.glb
    this.muzzleNode = this.root.getObjectByName('MuzzlePoint') || null;
    this.fallbackMuzzleOffset =
      options.muzzleOffset || new THREE.Vector3(-0.23, 1.24, 0.56);

    // Clip registration (case-insensitive)
    for (const clip of gltf.animations || []) {
      const key = clip.name.toLowerCase();
      const action = this.mixer.clipAction(clip);

      if (key.includes('idle')) this.actions.idle = action;
      if (key.includes('walk')) this.actions.walk = action;
      if (key.includes('shoot') || key.includes('fire')) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = false;
        this.actions.shoot = action;
      }
      if (key.includes('death') || key.includes('die')) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        this.actions.death = action;
      }
    }

    // Muzzle flash sprite (light is shared per scene)
    this.flashSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: SHARED_FLASH_TEX,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      })
    );
    this.flashSprite.visible = false;
    this.scene.add(this.flashSprite);

    this.flashTimer = 0;
    this.activeBursts = [];
    this.lastWalkPhase = 0;
    this.pendingShot = null;
    this.pendingTimers = [];

    // Return smoothly from Shoot back to Idle
    this.mixer.addEventListener('finished', (e) => {
      if (e.action === this.actions.shoot && this.actions.idle) {
        this.play('idle', 0.16);
      }
    });

    if (this.actions.idle) this.play('idle', 0);
  }

  playSfx(key, arg) {
    const fn = this.sfx[key];
    if (typeof fn === 'function') {
      try {
        fn(arg);
      } catch (err) {
        console.warn(`SFX "${key}" error:`, err);
      }
    }
  }

  play(name, fadeDuration = 0.18) {
    const next = this.actions[name];
    if (!next || next === this.currentAction) return;

    next.reset();
    next.fadeIn(fadeDuration);
    next.play();

    if (this.currentAction) {
      this.currentAction.fadeOut(fadeDuration);
    }
    this.currentAction = next;

    if (name === 'walk') {
      this.lastWalkPhase = 0;
    }
  }

  /**
   * Plays Shoot animation and triggers muzzle spark + matched audioEngine sound
   * right on the recoil frame (zero setTimeout drift).
   *
   * @param {THREE.Vector3|null} targetWorldPos Target chest position for tracer
   * @param {object} opts
   *   - shotTime: seconds into Shoot clip when flash fires (default 0.04)
   *   - impactDelay: optional seconds after firing to play 'explosion' + callback
   *   - onImpact: optional callback when projectile hits (e.g., trigger defender.die())
   */
  fireAt(targetWorldPos = null, opts = {}) {
    const shotTime = opts.shotTime ?? 0.04;
    const isSniper = this.unitType === 'bishop';
    const isExplosive = this.unitType === 'knight' || this.unitType === 'rook';
    const fireSound = opts.soundKey || (isSniper ? 'sniper' : 'gunshot');

    if (this.actions.shoot) {
      this.play('shoot', 0.06);
    }

    this.pendingShot = {
      triggerTime: shotTime,
      target: targetWorldPos ? targetWorldPos.clone() : null,
      soundKey: fireSound,
      skipSpark: opts.skipSpark ?? this.unitType === 'knight',
      isExplosive,
      impactDelay: opts.impactDelay ?? (isExplosive ? 0.45 : 0.08),
      onImpact: opts.onImpact || null,
    };

    // Fallback if this unit's .glb has no Shoot animation clip
    if (!this.actions.shoot) {
      this._executeShot(this.pendingShot);
      this.pendingShot = null;
    }
  }

  _executeShot(shot) {
    if (this.currentAction === this.actions.death) return;
    if (!shot.skipSpark) {
      this.spawnMuzzleSpark(shot.target);
    }
    this.playSfx(shot.soundKey, { unitType: this.unitType });

    this.pendingTimers.push({
      remaining: shot.impactDelay,
      fn: () => {
        if (shot.isExplosive) {
          this.playSfx('explosion', { unitType: this.unitType });
        }
        shot.onImpact?.();
      },
    });
  }

  die(opts = {}) {
    this.pendingShot = null;
    this.play('death', 0.12);
    this.playSfx('death', { unitType: this.unitType });
    if (opts.onDone) {
      const dur = this.actions.death?.getClip().duration ?? 1.15;
      this.pendingTimers.push({ remaining: dur + 0.15, fn: opts.onDone });
    }
  }

  getMuzzleWorldPosition(out = new THREE.Vector3()) {
    this.root.updateWorldMatrix(true, true);
    if (this.muzzleNode) {
      return this.muzzleNode.getWorldPosition(out);
    }
    return out.copy(this.fallbackMuzzleOffset).applyMatrix4(this.root.matrixWorld);
  }

  spawnMuzzleSpark(targetWorldPos = null) {
    const origin = this.getMuzzleWorldPosition();
    const forward = new THREE.Vector3(0, 0, 1);
    if (targetWorldPos) {
      forward.subVectors(targetWorldPos, origin).normalize();
    } else {
      forward.applyQuaternion(
        this.root.getWorldQuaternion(new THREE.Quaternion())
      ).normalize();
    }

    // 1. Muzzle flash glow sprite
    this.flashSprite.position.copy(origin);
    this.flashSprite.scale.setScalar(0.32 + Math.random() * 0.14);
    this.flashSprite.material.rotation = Math.random() * Math.PI * 2;
    this.flashSprite.material.opacity = 1.0;
    this.flashSprite.visible = true;
    this.flashTimer = 0.08;

    // Shared scene flash light illuminates sand tiles + nearby barricades
    const lightState = getSharedFlashLight(this.scene);
    lightState.light.position.copy(origin);
    lightState.light.intensity = 6.0;
    lightState.timer = lightState.maxTime;

    // 2. Flying directional spark particles
    const count = 16;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      velocities.push(
        forward.clone()
          .multiplyScalar(3.2 + Math.random() * 3.8)
          .add(new THREE.Vector3(
            (Math.random() - 0.5) * 0.85,
            (Math.random() - 0.35) * 0.65,
            (Math.random() - 0.5) * 0.85
          ))
      );
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xffd76e,
      size: 0.06,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    this.scene.add(sparks);

    // 3. Fast glowing tracer streak
    let tracer = null;
    if (targetWorldPos) {
      const tracerGeo = new THREE.BufferGeometry().setFromPoints([
        origin, targetWorldPos,
      ]);
      const tracerMat = new THREE.LineBasicMaterial({
        color: 0xffe484,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      tracer = new THREE.Line(tracerGeo, tracerMat);
      this.scene.add(tracer);
    }

    this.activeBursts.push({
      sparks, velocities, tracer, life: 0.16, maxLife: 0.16,
    });
  }

  /** Call once per frame inside requestAnimationFrame. */
  update(delta) {
    this.mixer.update(delta);

    // Frame-synced footsteps on Walk boot strikes (phase 0.0 and 0.5)
    if (this.currentAction === this.actions.walk) {
      const dur = this.currentAction.getClip().duration || 1.0;
      const phase = (this.currentAction.time % dur) / dur;
      if (phase < this.lastWalkPhase || (this.lastWalkPhase < 0.5 && phase >= 0.5)) {
        this.playSfx('footstep', { unitType: this.unitType });
      }
      this.lastWalkPhase = phase;
    }

    // Frame-synced Shoot trigger (spark + gunshot/sniper sound together)
    if (this.pendingShot && this.currentAction === this.actions.shoot) {
      if (this.currentAction.time >= this.pendingShot.triggerTime) {
        const shot = this.pendingShot;
        this.pendingShot = null;
        this._executeShot(shot);
      }
    }

    // Impact / cleanup timers
    for (let i = this.pendingTimers.length - 1; i >= 0; i--) {
      const t = this.pendingTimers[i];
      t.remaining -= delta;
      if (t.remaining <= 0) {
        this.pendingTimers.splice(i, 1);
        t.fn();
      }
    }

    // Decay muzzle flash sprite
    if (this.flashTimer > 0) {
      this.flashTimer -= delta;
      const alpha = Math.max(0, this.flashTimer / 0.08);
      this.flashSprite.material.opacity = alpha;
      if (this.flashTimer <= 0) this.flashSprite.visible = false;
    }

    // Decay shared scene flash light
    const lightState = SCENE_FLASH_LIGHTS.get(this.scene);
    if (lightState && lightState.timer > 0) {
      lightState.timer -= delta;
      lightState.light.intensity =
        6.0 * Math.max(0, lightState.timer / lightState.maxTime);
    }

    // Update flying sparks and tracer streaks
    for (let i = this.activeBursts.length - 1; i >= 0; i--) {
      const b = this.activeBursts[i];
      b.life -= delta;

      const attr = b.sparks.geometry.attributes.position;
      for (let p = 0; p < b.velocities.length; p++) {
        const v = b.velocities[p];
        v.y -= 6.5 * delta;
        attr.array[p * 3] += v.x * delta;
        attr.array[p * 3 + 1] += v.y * delta;
        attr.array[p * 3 + 2] += v.z * delta;
      }
      attr.needsUpdate = true;

      const alpha = Math.max(0, b.life / b.maxLife);
      b.sparks.material.opacity = alpha;
      if (b.tracer) b.tracer.material.opacity = alpha;

      if (b.life <= 0) {
        this.scene.remove(b.sparks);
        b.sparks.geometry.dispose();
        b.sparks.material.dispose();
        if (b.tracer) {
          this.scene.remove(b.tracer);
          b.tracer.geometry.dispose();
          b.tracer.material.dispose();
        }
        this.activeBursts.splice(i, 1);
      }
    }
  }

  dispose() {
    this.pendingShot = null;
    this.pendingTimers.length = 0;
    this.root.parent?.remove(this.root);
    this.scene.remove(this.flashSprite);
    for (const b of this.activeBursts) {
      this.scene.remove(b.sparks);
      b.sparks.geometry.dispose();
      b.sparks.material.dispose();
      if (b.tracer) {
        this.scene.remove(b.tracer);
        b.tracer.geometry.dispose();
        b.tracer.material.dispose();
      }
    }
    this.activeBursts.length = 0;
  }
}
