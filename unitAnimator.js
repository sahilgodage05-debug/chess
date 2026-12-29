import * as THREE from 'three';
import { warzoneAudio } from './audioEngine.js?v=26';

const UNIT_PRESETS = {
  pawn:   { sound: 'pistol',   preSound: null,    spark: true,  explosive: false, shotTime: 0.04, useTimer: false, impactDelay: 0.08 },
  king:   { sound: 'pistol',   preSound: null,    spark: true,  explosive: false, shotTime: 0.04, useTimer: false, impactDelay: 0.08 },
  queen:  { sound: 'ak47',     preSound: null,    spark: true,  explosive: false, shotTime: 0.04, useTimer: false, impactDelay: 0.12 },
  bishop: { sound: 'sniper',   preSound: 'laser', spark: true,  explosive: false, shotTime: 0.28, useTimer: true,  impactDelay: 0.06 },
  knight: { sound: null,       preSound: null,    spark: false, explosive: true,  shotTime: 0.20, useTimer: true,  impactDelay: 0.55 },
  rook:   { sound: 'launcher', preSound: null,    spark: true,  explosive: true,  shotTime: 0.06, useTimer: false, impactDelay: 0.55 },
};

/**
 * Self-contained SkeletonUtils.clone() equivalent.
 * Avoids 404s if vendor/three/addons/utils/SkeletonUtils.js is absent,
 * and works for both hierarchical meshes (pawn.glb) and SkinnedMesh rigs.
 */
function cloneWithSkeleton(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();
  const clone = source.clone(true);

  const parallelTraverse = (a, b) => {
    sourceLookup.set(b, a);
    cloneLookup.set(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i]);
    }
  };
  parallelTraverse(source, clone);

  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const sourceMesh = sourceLookup.get(node);
    const sourceSkeleton = sourceMesh.skeleton;
    const clonedBones = sourceSkeleton.bones.map((bone) => cloneLookup.get(bone) || bone);
    const clonedInverses = sourceSkeleton.boneInverses.map((m) => m.clone());
    node.bind(new THREE.Skeleton(clonedBones, clonedInverses), node.bindMatrix.clone());
  });

  return clone;
}

function createFlashTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(
    size / 2, size / 2, 2,
    size / 2, size / 2, size / 2
  );
  grad.addColorStop(0.0, 'rgba(255, 255, 235, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 200, 70, 0.95)');
  grad.addColorStop(0.55, 'rgba(255, 95, 10, 0.45)');
  grad.addColorStop(1.0, 'rgba(255, 40, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

const SHARED_FLASH_TEX = createFlashTexture();

// One shared flash PointLight per scene timed via performance.now()
// so multiple units calling update() in the same frame don't double-decay it.
const SCENE_FLASH_LIGHTS = new WeakMap();
function triggerSharedFlashLight(scene, pos, intensity = 6.0, durationMs = 80) {
  let state = SCENE_FLASH_LIGHTS.get(scene);
  if (!state) {
    const light = new THREE.PointLight(0xffaa33, 0, 6);
    scene.add(light);
    state = { light, endAt: 0, durationMs, peakIntensity: intensity };
    SCENE_FLASH_LIGHTS.set(scene, state);
  }
  state.light.position.copy(pos);
  state.light.intensity = intensity;
  state.peakIntensity = intensity;
  state.durationMs = durationMs;
  state.endAt = performance.now() + durationMs;
}

function updateSharedFlashLight(scene) {
  const state = SCENE_FLASH_LIGHTS.get(scene);
  if (!state || state.endAt <= 0) return;
  const remaining = state.endAt - performance.now();
  if (remaining <= 0) {
    state.light.intensity = 0;
    state.endAt = 0;
  } else {
    state.light.intensity = state.peakIntensity * (remaining / state.durationMs);
  }
}

export function startBattleAmbience() {
  warzoneAudio.startAmbienceAndMusic();
}

export function playVictorySound() {
  warzoneAudio.play('win');
}

/**
 * Wraps one animated tactical chess piece (.glb) and pairs Idle / Walk / Shoot / Death
 * with WarzoneAudioEngine SFX + gun-tip muzzle spark & tracer.
 */
export class TacticalUnitController {
  constructor(gltf, scene, options = {}) {
    this.scene = scene;
    this.audio = options.audio || warzoneAudio;
    this.unitType = (options.unitType || 'pawn').toLowerCase();
    this.preset = UNIT_PRESETS[this.unitType] || UNIT_PRESETS.pawn;

    this.root = cloneWithSkeleton(gltf.scene);
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = {};
    this.currentAction = null;

    // Auto-detects MuzzlePoint exported inside pawn.glb
    this.muzzleNode = this.root.getObjectByName('MuzzlePoint') || null;
    this.fallbackMuzzleOffset =
      options.muzzleOffset || new THREE.Vector3(-0.24, 1.42, 0.80);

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

    this.mixer.addEventListener('finished', (e) => {
      if (
        e.action === this.actions.shoot &&
        this.currentAction === this.actions.shoot &&
        this.actions.idle
      ) {
        this.play('idle', 0.16);
      }
    });

    if (this.actions.idle) this.play('idle', 0);
  }

  playSound(kind) {
    if (!kind) return;
    this.audio.play(kind);
  }

  play(name, fadeDuration = 0.18, restart = false) {
    const next = this.actions[name];
    if (!next || (!restart && next === this.currentAction)) return;

    if (this.currentAction && this.currentAction !== next) {
      this.currentAction.fadeOut(fadeDuration);
    }
    next.reset().fadeIn(fadeDuration).play();
    this.currentAction = next;

    if (name === 'walk') {
      this.lastWalkPhase = 0;
    }
  }

  /**
   * Plays Shoot animation + muzzle spark + matched warzoneAudio sound.
   * Options: { shotTime, impactDelay, burstCount, burstInterval, onImpact }
   */
  fireAt(targetWorldPos = null, opts = {}) {
    const p = this.preset;
    const shotTime = opts.shotTime ?? p.shotTime;
    const target = targetWorldPos ? targetWorldPos.clone() : null;

    if (p.preSound) {
      this.playSound(p.preSound); // Bishop 'laser' lock-on plays immediately
    }

    if (this.actions.shoot) {
      this.play('shoot', 0.06, true);
    }

    const shot = {
      triggerTime: shotTime,
      target,
      sound: opts.sound ?? p.sound,
      spark: opts.spark ?? p.spark,
      explosive: opts.explosive ?? p.explosive,
      impactDelay: opts.impactDelay ?? p.impactDelay,
      burstCount: opts.burstCount ?? 1,
      burstInterval: opts.burstInterval ?? 0.11,
      onImpact: opts.onImpact || null,
    };

    if (p.useTimer || !this.actions.shoot) {
      this.pendingTimers.push({
        isShot: true,
        remaining: shotTime,
        fn: () => this._executeShot(shot),
      });
    } else {
      this.pendingShot = shot;
    }
  }

  _executeShot(shot) {
    if (this.currentAction === this.actions.death) return;

    if (shot.spark) this.spawnMuzzleSpark(shot.target);
    this.playSound(shot.sound);

    for (let i = 1; i < shot.burstCount; i++) {
      this.pendingTimers.push({
        isShot: true,
        remaining: i * shot.burstInterval,
        fn: () => {
          if (this.currentAction === this.actions.death) return;
          if (shot.spark) this.spawnMuzzleSpark(shot.target);
          this.playSound(shot.sound);
        },
      });
    }

    this.pendingTimers.push({
      isShot: false,
      remaining: shot.impactDelay,
      fn: () => {
        if (shot.explosive) this.playSound('boom');
        shot.onImpact?.();
      },
    });
  }

  die(opts = {}) {
    this.pendingShot = null;
    this.pendingTimers = this.pendingTimers.filter((t) => !t.isShot);
    this.play('death', 0.12, true);
    if (opts.onDone) {
      const dur = this.actions.death?.getClip().duration ?? 1.15;
      this.pendingTimers.push({
        isShot: false,
        remaining: dur + 0.15,
        fn: opts.onDone,
      });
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

    this.flashSprite.position.copy(origin);
    this.flashSprite.scale.setScalar(0.32 + Math.random() * 0.14);
    this.flashSprite.material.rotation = Math.random() * Math.PI * 2;
    this.flashSprite.material.opacity = 1.0;
    this.flashSprite.visible = true;
    this.flashTimer = 0.08;

    triggerSharedFlashLight(this.scene, origin, 6.0, 80);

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

  update(delta) {
    this.mixer.update(delta);

    // Footstep SFX synced to Walk boot strikes (0.0 wrap and 0.5 phase)
    if (this.currentAction === this.actions.walk) {
      const dur = this.currentAction.getClip().duration || 1.0;
      const phase = (this.currentAction.time % dur) / dur;
      if (phase < this.lastWalkPhase || (this.lastWalkPhase < 0.5 && phase >= 0.5)) {
        this.playSound('step');
      }
      this.lastWalkPhase = phase;
    }

    // Recoil-frame Shoot trigger
    if (this.pendingShot && this.currentAction === this.actions.shoot) {
      if (this.currentAction.time >= this.pendingShot.triggerTime) {
        const shot = this.pendingShot;
        this.pendingShot = null;
        this._executeShot(shot);
      }
    }

    // Delayed shots, explosions, impact & cleanup callbacks
    for (let i = this.pendingTimers.length - 1; i >= 0; i--) {
      const t = this.pendingTimers[i];
      t.remaining -= delta;
      if (t.remaining <= 0) {
        this.pendingTimers.splice(i, 1);
        t.fn();
      }
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= delta;
      this.flashSprite.material.opacity = Math.max(0, this.flashTimer / 0.08);
      if (this.flashTimer <= 0) this.flashSprite.visible = false;
    }

    updateSharedFlashLight(this.scene);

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
    // Stop and clear animation mixer + actions so no animations keep running.
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer._actions = {};
    }
    this.actions = {};
    this.currentAction = null;
    this.pendingShot = null;
    this.pendingTimers.length = 0;
    this.root.parent?.remove(this.root);
    this.scene.remove(this.flashSprite);
    this.flashSprite.material.dispose();
    this.flashSprite = null;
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
