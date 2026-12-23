import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHAPTERS, LIGHTING_MOODS } from '../keepsake/chapters';
import {
  calculateBalloonBobY,
  dampValue,
  generateBalloonSpecs,
  generatePetalSeeds,
} from '../keepsake/sceneMath';
import { interpolateScrollPose } from '../keepsake/scrollChoreography';
import {
  createBirthdayStation,
  createLetterStation,
  createMemoriesStation,
  createOpeningStation,
  createSharedMaterials,
  createSilkBalloon,
  type CandleHandle,
} from './models';
import { createSoftGlowTexture } from './textures';

export interface HeirloomStageProps {
  scrollProgressRef: MutableRefObject<number>;
  candlesLit: boolean;
  wishPulse: number;
  popPulse: number;
}

// Pre-allocated scratch math objects (zero GC allocations inside render loop)
const _scratchMat = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchEuler = new THREE.Euler();
const _scratchScale = new THREE.Vector3();
const _scratchColor = new THREE.Color();
const _lookTarget = new THREE.Vector3();
const _fromBg = new THREE.Color();
const _toBg = new THREE.Color();
const _targetKey = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetRim = new THREE.Color();
const _floorColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

interface BalloonRuntime {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  spec: ReturnType<typeof generateBalloonSpecs>[number];
  poppedAt: number;
}

interface SparkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

/**
 * Scroll-choreographed 3D background stage optimized for smooth Android Chrome performance.
 * Runs pointer-events-none behind the native scrollable heirloom page so thumb scrolling is effortless.
 */
export function HeirloomStage({
  scrollProgressRef,
  candlesLit,
  wishPulse,
  popPulse,
}: HeirloomStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ candlesLit, wishPulse, popPulse });
  const lastWishRef = useRef(wishPulse);
  const lastPopRef = useRef(popPulse);

  useEffect(() => {
    stateRef.current = { candlesLit, wishPulse, popPulse };
  }, [candlesLit, wishPulse, popPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchPhone = window.innerWidth < 768;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    // Cap DPR at 1.5 on phones for silky-smooth Android frame pacing
    const maxDpr = isTouchPhone ? 1.5 : 2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.shadowMap.enabled = !isSoftwareGl && !isTouchPhone;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    const scene = new THREE.Scene();
    const startMood = LIGHTING_MOODS.linen;
    scene.background = new THREE.Color(startMood.backgroundHex);
    scene.fog = new THREE.FogExp2(startMood.fogHex, startMood.fogDensity);

    // Zero-dependency studio reflections on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(isTouchPhone ? 48 : 42, width / height, 0.1, 75);
    const initialPose = interpolateScrollPose(scrollProgressRef.current, isTouchPhone);
    camera.position.set(initialPose.cameraPos.x, initialPose.cameraPos.y, initialPose.cameraPos.z);
    _lookTarget.set(
      initialPose.cameraTarget.x,
      initialPose.cameraTarget.y,
      initialPose.cameraTarget.z,
    );
    camera.lookAt(_lookTarget);

    // Balanced warm/cool lighting rig
    const keyLight = new THREE.DirectionalLight(startMood.keyColor, startMood.keyIntensity);
    keyLight.position.set(6.5, 11.5, 8.5);
    keyLight.castShadow = !isSoftwareGl && !isTouchPhone;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const sd = 10;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      startMood.hemiSky,
      startMood.hemiGround,
      startMood.hemiIntensity,
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(startMood.rimColor, startMood.rimIntensity);
    rimLight.position.set(-8, 6.5, -9);
    scene.add(rimLight);

    const cakeCandleLight = new THREE.PointLight(0xffc37c, startMood.candleIntensity, 10, 1.7);
    cakeCandleLight.position.set(1.18, 2.15, 9.72);
    scene.add(cakeCandleLight);

    const mats = createSharedMaterials(maxAniso);

    // Seamless matte heirloom floor blending into horizon fog
    const floorGeo = new THREE.CircleGeometry(42, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xd5cab9,
      roughness: 0.9,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const centerRingGeo = new THREE.RingGeometry(4.1, 4.18, 64);
    const centerRingMat = new THREE.MeshStandardMaterial({
      color: 0xc8a974,
      roughness: 0.4,
      metalness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.008;
    scene.add(centerRing);

    const allCandles: CandleHandle[] = [];

    // 1. Opening Wax-Sealed Envelope & Sculpted Hearts (0, 0, 0)
    const opening = createOpeningStation(mats, maxAniso);
    opening.group.position.set(0, 0, 0);
    opening.group.rotation.y = -0.14;
    scene.add(opening.group);

    // 2. Writing Folio & Fountain Pen (-5.9, 0, -0.35)
    const letter = createLetterStation(mats, maxAniso);
    letter.position.set(-5.9, 0, -0.35);
    letter.rotation.y = 0.34;
    scene.add(letter);

    // 3. Keepsake Memory Cards (4.65, 0, 2.4)
    const memories = createMemoriesStation(CHAPTERS[4].memoryNotes ?? [], mats, maxAniso);
    memories.position.set(4.65, 0, 2.4);
    memories.rotation.y = -0.35;
    scene.add(memories);

    // 4. Birthday Finale: Sculpted "15" & Two-Tier Cake (0, 0, 9.2)
    const birthday = createBirthdayStation(mats);
    birthday.group.position.set(0, 0, 9.2);
    birthday.group.rotation.y = -0.12;
    scene.add(birthday.group);
    allCandles.push(...birthday.candles);

    // 8 Floating Silk Balloons anchored softly behind the "15" and cake
    const balloonSpecs = generateBalloonSpecs(8, 2412);
    const balloons: BalloonRuntime[] = [];
    for (const spec of balloonSpecs) {
      const clampedSpec = {
        ...spec,
        baseY: Math.min(3.1, Math.max(1.85, spec.baseY - 0.3)),
      };
      const balloonGroup = createSilkBalloon(
        clampedSpec.colorHex,
        clampedSpec.radius,
        clampedSpec.heightScale,
        1.1,
      );
      const bx = clampedSpec.xOffset * 1.15 - 0.1;
      const bz = 9.2 + clampedSpec.zOffset - 0.5;
      balloonGroup.position.set(bx, clampedSpec.baseY, bz);
      scene.add(balloonGroup);

      balloons.push({
        group: balloonGroup,
        baseX: bx,
        baseZ: bz,
        spec: clampedSpec,
        poppedAt: -1,
      });
    }

    // Instanced drifting rose petals spread softly across the portrait / smile corridor
    const petalSeeds = generatePetalSeeds(38, 5.75, -2.7, 1524);
    const petalGeo = new THREE.PlaneGeometry(0.14, 0.19, 2, 2);
    const posAttr = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i += 1) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      posAttr.setZ(i, px * px * 2.2 - py * py * 1.1);
    }
    petalGeo.computeVertexNormals();
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalSeeds.length);
    petalsMesh.frustumCulled = false;
    const petalPalette = [0xf0d0d4, 0xd89aa4, 0xb85e6c, 0xf6ebe4];
    petalSeeds.forEach((seed, idx) => {
      _scratchColor.setHex(petalPalette[seed.tintIndex]);
      petalsMesh.setColorAt(idx, _scratchColor);
    });
    if (petalsMesh.instanceColor) petalsMesh.instanceColor.needsUpdate = true;
    scene.add(petalsMesh);

    // Instanced golden floating motes spanning the whole keepsake table
    const moteCount = 56;
    const glowTex = createSoftGlowTexture();
    const moteGeo = new THREE.PlaneGeometry(0.085, 0.085);
    const moteMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    motesMesh.frustumCulled = false;
    const moteOffsets = Array.from({ length: moteCount }, (_, i) => ({
      x: (((i * 37) % 100) / 100) * 16 - 8,
      y: 0.5 + (((i * 53) % 100) / 100) * 4.2,
      z: (((i * 71) % 100) / 100) * 19 - 7,
      phase: i * 0.85,
      scale: 0.6 + (i % 5) * 0.18,
    }));
    scene.add(motesMesh);

    // Confetti / wish spark pool
    const maxSparks = 84;
    const sparkGeo = new THREE.OctahedronGeometry(0.036, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sparksMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, maxSparks);
    sparksMesh.frustumCulled = false;
    sparksMesh.count = 0;
    scene.add(sparksMesh);
    const sparks: SparkParticle[] = [];

    const spawnBurst = (origin: THREE.Vector3, count: number, palette: number[]) => {
      for (let i = 0; i < count; i += 1) {
        if (sparks.length >= maxSparks) sparks.shift();
        const theta = Math.random() * Math.PI * 2;
        const up = 0.9 + Math.random() * 2.2;
        const speed = 0.65 + Math.random() * 1.9;
        sparks.push({
          pos: origin.clone(),
          vel: new THREE.Vector3(Math.cos(theta) * speed, up, Math.sin(theta) * speed),
          life: 0,
          maxLife: 1.15 + Math.random() * 0.8,
          color: new THREE.Color(palette[i % palette.length]),
        });
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    let lastW = width;
    let lastH = height;
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      // Skip tiny Android address-bar height churn to keep thumb scrolling silky
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.fov = w < 768 ? 48 : 42;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const sparkPalette = [0xf7dc9c, 0xdfa2ad, 0x9ec0b9, 0xfff5e4];
    const wishOrigin = new THREE.Vector3(1.18, 1.85, 9.72);
    let nextBalloonPopIndex = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.08);
      lastTime = now;
      elapsed += reducedMotion ? dt * 0.15 : dt;

      const { candlesLit: lit, wishPulse: wp, popPulse: pp } = stateRef.current;

      if (wp !== lastWishRef.current) {
        lastWishRef.current = wp;
        spawnBurst(wishOrigin, 38, sparkPalette);
      }

      if (pp !== lastPopRef.current) {
        lastPopRef.current = pp;
        // Pop next intact balloon with colorful confetti sparkles
        let popped = false;
        for (let attempt = 0; attempt < balloons.length; attempt += 1) {
          const candidate = balloons[(nextBalloonPopIndex + attempt) % balloons.length];
          if (candidate.poppedAt < 0) {
            candidate.poppedAt = elapsed;
            spawnBurst(candidate.group.position, 22, [
              candidate.spec.colorHex,
              0xf7e3b6,
              0xffffff,
            ]);
            nextBalloonPopIndex = (candidate.spec.id + 1) % balloons.length;
            popped = true;
            break;
          }
        }
        // Fallback confetti burst if all balloons are currently popped
        if (!popped) {
          spawnBurst(wishOrigin, 18, sparkPalette);
        }
      }

      const isNarrow = container.clientWidth < 768;
      const pose = interpolateScrollPose(scrollProgressRef.current, isNarrow);

      // Smoothly damp camera & look target along scroll journey
      const camLambda = isSoftwareGl ? 18 : 6.0;
      camera.position.x = dampValue(camera.position.x, pose.cameraPos.x, camLambda, dt);
      camera.position.y = dampValue(camera.position.y, pose.cameraPos.y, camLambda, dt);
      camera.position.z = dampValue(camera.position.z, pose.cameraPos.z, camLambda, dt);
      _lookTarget.x = dampValue(_lookTarget.x, pose.cameraTarget.x, camLambda, dt);
      _lookTarget.y = dampValue(_lookTarget.y, pose.cameraTarget.y, camLambda, dt);
      _lookTarget.z = dampValue(_lookTarget.z, pose.cameraTarget.z, camLambda, dt);
      camera.lookAt(_lookTarget);

      // Smoothly interpolate lighting palette & fog horizon
      const mFrom = LIGHTING_MOODS[pose.fromMood];
      const mTo = LIGHTING_MOODS[pose.toMood];
      const mix = pose.moodMix;
      const moodLerp = isSoftwareGl ? 1 : 1 - Math.exp(-5.0 * dt);

      _fromBg.setHex(mFrom.backgroundHex);
      _toBg.setHex(mTo.backgroundHex);
      _fromBg.lerp(_toBg, mix);
      (scene.background as THREE.Color).lerp(_fromBg, moodLerp);

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_fromBg, moodLerp);
        const fogTarget = mFrom.fogDensity + (mTo.fogDensity - mFrom.fogDensity) * mix;
        scene.fog.density = dampValue(scene.fog.density, fogTarget, 5.0, dt);
      }

      _targetKey.setHex(mFrom.keyColor).lerp(_scratchColor.setHex(mTo.keyColor), mix);
      keyLight.color.lerp(_targetKey, moodLerp);
      keyLight.intensity = dampValue(
        keyLight.intensity,
        mFrom.keyIntensity + (mTo.keyIntensity - mFrom.keyIntensity) * mix,
        5.0,
        dt,
      );

      _targetHemiSky.setHex(mFrom.hemiSky).lerp(_scratchColor.setHex(mTo.hemiSky), mix);
      _targetHemiGround.setHex(mFrom.hemiGround).lerp(_scratchColor.setHex(mTo.hemiGround), mix);
      hemiLight.color.lerp(_targetHemiSky, moodLerp);
      hemiLight.groundColor.lerp(_targetHemiGround, moodLerp);
      hemiLight.intensity = dampValue(
        hemiLight.intensity,
        mFrom.hemiIntensity + (mTo.hemiIntensity - mFrom.hemiIntensity) * mix,
        5.0,
        dt,
      );

      _targetRim.setHex(mFrom.rimColor).lerp(_scratchColor.setHex(mTo.rimColor), mix);
      rimLight.color.lerp(_targetRim, moodLerp);
      rimLight.intensity = dampValue(
        rimLight.intensity,
        mFrom.rimIntensity + (mTo.rimIntensity - mFrom.rimIntensity) * mix,
        5.0,
        dt,
      );

      const floorFrom =
        pose.fromMood === 'twilight' ? 0x1a202d : pose.fromMood === 'candlelight' ? 0x24191b : 0xd5cab9;
      const floorTo =
        pose.toMood === 'twilight' ? 0x1a202d : pose.toMood === 'candlelight' ? 0x24191b : 0xd5cab9;
      _floorColor.setHex(floorFrom).lerp(_scratchColor.setHex(floorTo), mix);
      floorMat.color.lerp(_floorColor, moodLerp);

      const targetExposure = mFrom.exposure + (mTo.exposure - mFrom.exposure) * mix;
      renderer.toneMappingExposure = dampValue(renderer.toneMappingExposure, targetExposure, 5.0, dt);

      // Envelope flap smoothly opens as she scrolls down
      const targetFlap = -0.02 + pose.envelopeOpen * (-Math.PI * 0.62 + 0.02);
      opening.flapPivot.rotation.x = dampValue(opening.flapPivot.rotation.x, targetFlap, 5.0, dt);
      opening.heartsGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.06;

      // Candlelight flicker
      const targetCandleI = mFrom.candleIntensity + (mTo.candleIntensity - mFrom.candleIntensity) * mix;
      const flicker = 0.88 + Math.sin(elapsed * 7.5) * 0.08 + Math.sin(elapsed * 13.3) * 0.04;
      cakeCandleLight.intensity = dampValue(
        cakeCandleLight.intensity,
        lit ? targetCandleI * flicker : 0.2,
        6.0,
        dt,
      );
      for (let i = 0; i < allCandles.length; i += 1) {
        const c = allCandles[i];
        const targetScale = lit ? 0.92 + Math.sin(elapsed * 8.2 + c.phase) * 0.14 : 0.001;
        c.flame.scale.y = dampValue(c.flame.scale.y, targetScale, 8.5, dt);
        c.flame.scale.x = dampValue(c.flame.scale.x, lit ? 1 : 0.001, 8.5, dt);
        c.flame.scale.z = c.flame.scale.x;
        c.flame.visible = c.flame.scale.y > 0.02;
      }

      // Bobbing silk balloons
      for (const b of balloons) {
        const bobY = calculateBalloonBobY(b.spec, elapsed);
        if (b.poppedAt >= 0) {
          const sincePop = elapsed - b.poppedAt;
          if (sincePop < 0.18) {
            b.group.scale.setScalar(Math.max(0.01, 1 - sincePop / 0.18));
          } else if (sincePop < 5.5) {
            b.group.visible = false;
          } else {
            b.poppedAt = -1;
            b.group.visible = true;
            b.group.scale.setScalar(0.05);
          }
        } else {
          b.group.visible = true;
          b.group.scale.setScalar(dampValue(b.group.scale.x, 1, 3.8, dt));
        }
        const swayX = Math.sin(elapsed * b.spec.speed * 0.7 + b.spec.phase) * 0.12;
        b.group.position.set(b.baseX + swayX, bobY, b.baseZ);
        b.group.rotation.z = Math.sin(elapsed * b.spec.speed * 0.6 + b.spec.phase) * 0.06;
      }

      // Falling rose petals
      for (let i = 0; i < petalSeeds.length; i += 1) {
        const s = petalSeeds[i];
        const yRange = 4.3;
        const y = ((((s.y - elapsed * s.speedY) % yRange) + yRange) % yRange) + 0.12;
        const x = s.x + Math.sin(elapsed * s.swayFreq + s.rotY) * s.swayAmp;
        const z = s.z + Math.cos(elapsed * s.swayFreq * 0.8 + s.rotX) * s.swayAmp * 0.7;
        _scratchPos.set(x, y, z);
        _scratchEuler.set(s.rotX + elapsed * 0.55, s.rotY + elapsed * s.spinY, s.rotZ + elapsed * 0.35);
        _scratchQuat.setFromEuler(_scratchEuler);
        _scratchScale.setScalar(s.scale);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        petalsMesh.setMatrixAt(i, _scratchMat);
      }
      petalsMesh.instanceMatrix.needsUpdate = true;

      // Floating golden motes
      for (let i = 0; i < moteCount; i += 1) {
        const m = moteOffsets[i];
        _scratchPos.set(
          m.x + Math.sin(elapsed * 0.25 + m.phase) * 0.35,
          m.y + Math.cos(elapsed * 0.32 + m.phase) * 0.22,
          m.z + Math.sin(elapsed * 0.2 + m.phase * 1.4) * 0.35,
        );
        _scratchQuat.copy(camera.quaternion);
        const pulse = m.scale * (0.75 + Math.sin(elapsed * 1.4 + m.phase) * 0.25);
        _scratchScale.setScalar(pulse);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        motesMesh.setMatrixAt(i, _scratchMat);
      }
      motesMesh.instanceMatrix.needsUpdate = true;

      // Confetti / wish sparks (skip GPU buffer uploads when idle)
      if (sparks.length > 0 || sparksMesh.count > 0) {
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          sp.vel.y -= 2.8 * dt;
          sp.pos.addScaledVector(sp.vel, dt);
          const fade = Math.max(0.01, 1 - sp.life / sp.maxLife);
          _scratchPos.copy(sp.pos);
          _scratchEuler.set(elapsed * 4 + i, elapsed * 3, 0);
          _scratchQuat.setFromEuler(_scratchEuler);
          _scratchScale.setScalar(fade * 1.15);
          _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
          sparksMesh.setMatrixAt(i, _scratchMat);
          sparksMesh.setColorAt(i, sp.color);
        }
        sparksMesh.count = sparks.length;
        sparksMesh.instanceMatrix.needsUpdate = true;
        if (sparksMesh.instanceColor) sparksMesh.instanceColor.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      glowTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      centerRingGeo.dispose();
      centerRingMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      envTarget.dispose();
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return (
    <div
      ref={mountRef}
      data-testid="heirloom-canvas-container"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] w-full overflow-hidden"
      aria-hidden="true"
    />
  );
}
