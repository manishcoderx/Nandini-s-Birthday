import {
  useEffect,
  useRef,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  getActiveCutIndex,
  isCuttingFlowStage,
  type CakeStage,
} from '../keepsake/cakeLogic';
import { dampValue } from '../keepsake/sceneMath';
import {
  createFrostingBumpTexture,
  createLowerTierTexture,
  createNamePlaqueTexture,
  createSpongeTexture,
  createUpperTierTexture,
} from './cakeTextures';
import { makeNumeralFiveShape, makeNumeralOneShape } from './models';
import { createContactShadowTexture, createSoftGlowTexture } from './textures';

export interface CakeStage3DProps {
  stage: CakeStage;
  cutProgressRef: MutableRefObject<number>;
  popWavePulse: number;
  resetPulse: number;
  onCandleTap: () => void;
  onBalloonPop: (id: number) => void;
  onSwipeCutStart: (clientY: number, height: number) => void;
  onSwipeCutMove: (clientY: number) => void;
  onSwipeCutEnd: () => void;
}

const _scratchMat = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchEuler = new THREE.Euler();
const _scratchScale = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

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

interface BalloonItem {
  id: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  colorHex: number;
  poppedAt: number;
}

interface ConfettiItem {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
  rotSpeed: number;
}

interface SmokeWisp {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
}

const BALLOON_CONFIGS: ReadonlyArray<{ x: number; y: number; z: number; c: number; s: number }> = [
  { x: -2.2, y: 1.95, z: -2.1, c: 0xd87b88, s: 0.92 },
  { x: -1.65, y: 0.45, z: -2.6, c: 0xe3b882, s: 0.84 },
  { x: 1.68, y: 0.42, z: -2.55, c: 0xc58faa, s: 0.86 },
  { x: 2.25, y: 1.92, z: -2.05, c: 0x93bdb6, s: 0.94 },
  { x: -2.65, y: 0.95, z: -1.9, c: 0xf0ddd0, s: 0.82 },
  { x: 2.68, y: 0.92, z: -1.9, c: 0xa94f5f, s: 0.84 },
  { x: -1.95, y: -0.05, z: -1.6, c: 0xc58faa, s: 0.78 },
  { x: 1.98, y: -0.08, z: -1.6, c: 0xe3b882, s: 0.8 },
  { x: -1.95, y: 2.65, z: -3.2, c: 0x93bdb6, s: 0.72 },
  { x: 1.95, y: 2.62, z: -3.15, c: 0xd87b88, s: 0.72 },
];

const CONFETTI_HEX = [0xe7b887, 0xdf8391, 0xf8ede0, 0xc895ad, 0x9abeb6, 0xd25b6f];

/**
 * Interactive 3D Three.js Birthday Cake Stage:
 * - Sculpted 3D "15" numeral birthday candles with flickering flames & rising smoke
 * - Whipped buttercream bump texture, piped frosting shells, glossy berries & brushed gold pedestal
 * - Realistic 2-cut slicing: drag the golden knife down twice (left edge, then right edge)
 *   leaving a visible frosting seam after cut 1 before releasing a layered velvet wedge slice!
 * - Touch-drag to spin the 3D cake & tap silk balloons to burst them with confetti
 */
export function CakeStage3D({
  stage,
  cutProgressRef,
  popWavePulse,
  resetPulse,
  onCandleTap,
  onBalloonPop,
  onSwipeCutStart,
  onSwipeCutMove,
  onSwipeCutEnd,
}: CakeStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<CakeStage>(stage);
  const popWaveRef = useRef(popWavePulse);
  const resetRef = useRef(resetPulse);
  const pulseLatestRef = useRef({ popWavePulse, resetPulse });
  const elapsedRef = useRef(0);
  const callbacksRef = useRef({ onCandleTap, onBalloonPop });

  const orbitTargetYRef = useRef(0);
  const orbitCurrentYRef = useRef(0);
  const pointerDownRef = useRef<{
    id: number;
    x: number;
    y: number;
    lastX: number;
    moved: boolean;
    mode: 'orbit' | 'slice';
  } | null>(null);
  const raycastHitTargetsRef = useRef<{
    camera: THREE.PerspectiveCamera | null;
    balloons: BalloonItem[];
    candleHitGroup: THREE.Object3D | null;
    spawnConfetti: ((origin: THREE.Vector3, count: number, colorHint?: number) => void) | null;
  }>({
    camera: null,
    balloons: [],
    candleHitGroup: null,
    spawnConfetti: null,
  });

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    pulseLatestRef.current = { popWavePulse, resetPulse };
  }, [popWavePulse, resetPulse]);

  useEffect(() => {
    callbacksRef.current = { onCandleTap, onBalloonPop };
  }, [onCandleTap, onBalloonPop]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isPhone = window.innerWidth < 768;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b1115);
    scene.fog = new THREE.FogExp2(0x1b1115, 0.052);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(isPhone ? 45 : 38, width / height, 0.1, 50);
    const updateCameraDistance = (w: number, h: number) => {
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = w < 768 ? 46 : 38;
      // Frame the tall sculpted "15" numeral candles + full cake + cut slice with generous phone margins
      const dist = aspect < 0.65 ? 9.1 : aspect < 0.9 ? 7.5 : 6.05;
      camera.position.set(0, 2.72, dist);
      camera.lookAt(0, 1.12, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraDistance(width, height);

    // Warm candlelit celebration lighting
    const hemi = new THREE.HemisphereLight(0xf8dcc8, 0x3b242c, 0.82);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffeeda, 1.95);
    keyLight.position.set(4.5, 7.6, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe09bb0, 0.98);
    rimLight.position.set(-5.5, 4.6, -4.8);
    scene.add(rimLight);

    const candlePoint = new THREE.PointLight(0xffc275, 2.5, 8.0, 1.45);
    candlePoint.position.set(0, 2.45, 0.45);
    scene.add(candlePoint);

    // Procedural textures (zero external 404s)
    const lowerTex = createLowerTierTexture(maxAniso);
    const upperTex = createUpperTierTexture(maxAniso);
    const plaqueTex = createNamePlaqueTexture(maxAniso);
    const spongeTex = createSpongeTexture(maxAniso);
    const frostingBumpTex = createFrostingBumpTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const glowTex = createSoftGlowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      lowerTex,
      upperTex,
      plaqueTex,
      spongeTex,
      frostingBumpTex,
      shadowTex,
      glowTex,
    ];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // Subtle velvet burgundy tabletop + grounded contact shadow
    const tableMesh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(14, 48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x23151a,
          roughness: 0.92,
          metalness: 0.04,
        }),
      ),
    );
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.position.y = -0.35;
    scene.add(tableMesh);

    const contactShadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.9, 3.9)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      ),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.34;
    scene.add(contactShadow);

    const cakeRoot = new THREE.Group();
    scene.add(cakeRoot);

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdcb47a,
        roughness: 0.22,
        metalness: 0.88,
        envMapIntensity: 1.15,
      }),
    );
    const buttercreamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff8ef,
        roughness: 0.56,
        metalness: 0.02,
        bumpMap: frostingBumpTex,
        bumpScale: 0.014,
      }),
    );
    const blushCreamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4c7cb,
        roughness: 0.54,
        metalness: 0.02,
      }),
    );
    const berryMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9e1f3a,
        roughness: 0.16,
        metalness: 0.06,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
    );
    const leafMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c7c66,
        roughness: 0.48,
        metalness: 0.04,
      }),
    );
    const spongeMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: spongeTex,
        roughness: 0.82,
        metalness: 0.02,
      }),
    );

    // Sculpted brushed-gold pedestal stand
    const standProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.78, 0.0),
      new THREE.Vector2(0.73, 0.08),
      new THREE.Vector2(0.3, 0.16),
      new THREE.Vector2(0.18, 0.36),
      new THREE.Vector2(0.24, 0.48),
      new THREE.Vector2(1.5, 0.56),
      new THREE.Vector2(1.56, 0.61),
      new THREE.Vector2(1.5, 0.64),
      new THREE.Vector2(0.0, 0.62),
    ];
    const standMesh = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(standProfile, 56)),
      goldMat,
    );
    standMesh.position.y = -0.34;
    cakeRoot.add(standMesh);

    const cakeBaseY = 0.29;
    const lowerRadius = 1.24;
    const lowerHeight = 0.72;
    const sliceAngle = Math.PI * 0.26; // ~47° generous wedge slice
    const sliceCenterAngle = 0.88; // front-right clearly beside the "Nandini" plaque
    const a1 = sliceCenterAngle - sliceAngle / 2; // Cut 1 edge (left)
    const a2 = sliceCenterAngle + sliceAngle / 2; // Cut 2 edge (right)

    // Lower tier buttercream material with spatula bump relief
    const lowerSideMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: lowerTex,
        bumpMap: frostingBumpTex,
        bumpScale: 0.02,
        roughness: 0.54,
        metalness: 0.03,
      }),
    );
    const lowerTopMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfdf1ec,
        bumpMap: frostingBumpTex,
        bumpScale: 0.015,
        roughness: 0.56,
        metalness: 0.02,
      }),
    );

    const lowerFullMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(lowerRadius, lowerRadius, lowerHeight, 64)),
      [lowerSideMat, lowerTopMat, lowerTopMat],
    );
    lowerFullMesh.position.y = cakeBaseY + lowerHeight / 2;
    cakeRoot.add(lowerFullMesh);

    // Lower tier with real pie cavity (shown once Cut #2 completes)
    const lowerCutStart = sliceCenterAngle + sliceAngle / 2;
    const lowerCutLen = Math.PI * 2 - sliceAngle;
    const lowerCutMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(lowerRadius, lowerRadius, lowerHeight, 56, 1, false, lowerCutStart, lowerCutLen)),
      [lowerSideMat, lowerTopMat, lowerTopMat],
    );
    lowerCutMesh.position.y = cakeBaseY + lowerHeight / 2;
    lowerCutMesh.visible = false;
    cakeRoot.add(lowerCutMesh);

    // Inner red-velvet + jam sponge walls revealed inside cavity
    const innerWallsGroup = new THREE.Group();
    const wallGeo = trackGeo(new THREE.PlaneGeometry(lowerRadius, lowerHeight));
    const wallA = new THREE.Mesh(wallGeo, trackMat(spongeMat.clone()));
    (wallA.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    wallA.position.set(Math.sin(a1) * (lowerRadius / 2), cakeBaseY + lowerHeight / 2, Math.cos(a1) * (lowerRadius / 2));
    wallA.rotation.y = a1 + Math.PI / 2;

    const wallB = new THREE.Mesh(wallGeo, trackMat(spongeMat.clone()));
    (wallB.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    wallB.position.set(Math.sin(a2) * (lowerRadius / 2), cakeBaseY + lowerHeight / 2, Math.cos(a2) * (lowerRadius / 2));
    wallB.rotation.y = a2 - Math.PI / 2;
    innerWallsGroup.add(wallA, wallB);
    innerWallsGroup.visible = false;
    cakeRoot.add(innerWallsGroup);

    // Visible realistic vertical cut seam/groove after Cut #1 completes (stays visible during Cut #2!)
    const cutSeamGroup = new THREE.Group();
    const seamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x621e2e,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    const seamOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, lowerHeight + 0.014, 0.036)), seamMat);
    seamOuter.position.set(
      Math.sin(a1) * (lowerRadius + 0.004),
      cakeBaseY + lowerHeight / 2,
      Math.cos(a1) * (lowerRadius + 0.004),
    );
    seamOuter.rotation.y = a1;

    const seamTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.018, lowerRadius * 0.38)), seamMat);
    seamTop.position.set(
      Math.sin(a1) * (lowerRadius * 0.82),
      cakeBaseY + lowerHeight + 0.006,
      Math.cos(a1) * (lowerRadius * 0.82),
    );
    seamTop.rotation.y = a1;
    cutSeamGroup.add(seamOuter, seamTop);
    cutSeamGroup.visible = false;
    cakeRoot.add(cutSeamGroup);

    // Subtle pulsing champagne cut-guide line indicating active Cut #1 or Cut #2 position
    const cutGuideMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe4b8,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    );
    const cutGuideGroup = new THREE.Group();
    const guideOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, lowerHeight + 0.03, 0.022)), cutGuideMat);
    guideOuter.position.set(0, cakeBaseY + lowerHeight / 2, lowerRadius + 0.024);
    const guideTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.016, 0.44)), cutGuideMat);
    guideTop.position.set(0, cakeBaseY + lowerHeight + 0.018, lowerRadius - 0.19);
    cutGuideGroup.add(guideOuter, guideTop);
    cutGuideGroup.visible = false;
    cakeRoot.add(cutGuideGroup);

    // Upper cream-ivory tier with spatula frosting texture & "HAPPY 15TH" facing +Z
    const upperRadius = 0.84;
    const upperHeight = 0.62;
    const upperBaseY = cakeBaseY + lowerHeight;
    const upperSideMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: upperTex,
        bumpMap: frostingBumpTex,
        bumpScale: 0.018,
        roughness: 0.52,
        metalness: 0.03,
      }),
    );
    const upperTopMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfffaf2,
        bumpMap: frostingBumpTex,
        bumpScale: 0.014,
        roughness: 0.54,
        metalness: 0.02,
      }),
    );
    const upperMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperRadius, upperRadius, upperHeight, 56)),
      [upperSideMat, upperTopMat, upperTopMat],
    );
    upperMesh.position.y = upperBaseY + upperHeight / 2;
    upperMesh.rotation.y = Math.PI;
    cakeRoot.add(upperMesh);

    // Curved front icing plaque reading "Nandini"
    const plaqueGeo = trackGeo(
      new THREE.CylinderGeometry(lowerRadius + 0.036, lowerRadius + 0.036, 0.34, 24, 1, true, -0.46, 0.92),
    );
    const plaqueMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        transparent: true,
        roughness: 0.4,
        metalness: 0.05,
        side: THREE.FrontSide,
      }),
    );
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueMesh.position.y = cakeBaseY + 0.31;
    cakeRoot.add(plaqueMesh);

    // Instanced sculpted buttercream piping shells around lower base, upper base & upper crown
    const shellGeo = trackGeo(new THREE.SphereGeometry(0.068, 12, 10));
    const lowerShellCount = 34;
    const upperBaseShellCount = 24;
    const upperCrownShellCount = 22;
    const pipedShells = new THREE.InstancedMesh(
      shellGeo,
      buttercreamMat,
      lowerShellCount + upperBaseShellCount + upperCrownShellCount,
    );
    let si = 0;
    for (let i = 0; i < lowerShellCount; i += 1) {
      const a = (i / lowerShellCount) * Math.PI * 2;
      _scratchPos.set(Math.sin(a) * (lowerRadius + 0.015), cakeBaseY + 0.042, Math.cos(a) * (lowerRadius + 0.015));
      _scratchEuler.set(0, a, 0.25);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(1.22, 0.72, 0.92);
      _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
      pipedShells.setMatrixAt(si++, _scratchMat);
    }
    for (let i = 0; i < upperBaseShellCount; i += 1) {
      const a = (i / upperBaseShellCount) * Math.PI * 2;
      _scratchPos.set(Math.sin(a) * (upperRadius + 0.014), upperBaseY + 0.036, Math.cos(a) * (upperRadius + 0.014));
      _scratchEuler.set(0, a, 0.22);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(1.04, 0.65, 0.82);
      _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
      pipedShells.setMatrixAt(si++, _scratchMat);
    }
    for (let i = 0; i < upperCrownShellCount; i += 1) {
      const a = (i / upperCrownShellCount) * Math.PI * 2;
      _scratchPos.set(
        Math.sin(a) * (upperRadius - 0.08),
        upperBaseY + upperHeight + 0.028,
        Math.cos(a) * (upperRadius - 0.08),
      );
      _scratchEuler.set(0.25, a, 0);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(0.88, 0.68, 0.88);
      _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
      pipedShells.setMatrixAt(si++, _scratchMat);
    }
    pipedShells.instanceMatrix.needsUpdate = true;
    cakeRoot.add(pipedShells);

    // Subtle metallic gold sugar pearls alternating around lower tier base
    const pearlGeo = trackGeo(new THREE.SphereGeometry(0.028, 10, 8));
    const goldPearls = new THREE.InstancedMesh(pearlGeo, goldMat, 18);
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2 + 0.09;
      _scratchPos.set(Math.sin(a) * (lowerRadius + 0.048), cakeBaseY + 0.088, Math.cos(a) * (lowerRadius + 0.048));
      _scratchQuat.identity();
      _scratchScale.setScalar(1);
      _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
      goldPearls.setMatrixAt(i, _scratchMat);
    }
    goldPearls.instanceMatrix.needsUpdate = true;
    cakeRoot.add(goldPearls);

    // Glossy 3D deep-ruby berries, rose rosettes & tiny botanical leaves crowning the upper tier
    const candleBaseY = upperBaseY + upperHeight;
    const berryGeo = trackGeo(new THREE.SphereGeometry(0.072, 16, 14));
    const leafGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 8));
    leafGeo.scale(1.5, 0.18, 0.65);

    const berryCoords: ReadonlyArray<[number, number, number]> = [
      [-0.56, 0.068, 0.24],
      [-0.46, 0.06, 0.38],
      [0.48, 0.066, 0.32],
      [0.58, 0.06, 0.18],
      [-0.44, 0.065, -0.34],
      [0.42, 0.064, -0.36],
      [0.02, 0.06, -0.52],
    ];
    berryCoords.forEach(([bx, by, bz], idx) => {
      const berry = new THREE.Mesh(berryGeo, berryMat);
      berry.position.set(bx, candleBaseY + by, bz);
      berry.scale.setScalar(idx % 2 === 0 ? 1.05 : 0.88);
      cakeRoot.add(berry);

      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(bx * 1.08, candleBaseY + 0.022, bz * 1.08);
      leaf.rotation.set(0.18, Math.atan2(bx, bz) + 0.45, 0.14);
      cakeRoot.add(leaf);
    });

    // Small blush buttercream rosettes nestled on the lower tier shoulder
    const rosetteGeo = trackGeo(new THREE.DodecahedronGeometry(0.068, 1));
    [Math.PI * 0.85, Math.PI * 1.15, Math.PI * 1.48, -0.68].forEach((ang) => {
      const rMesh = new THREE.Mesh(rosetteGeo, blushCreamMat);
      rMesh.position.set(Math.sin(ang) * 1.05, upperBaseY + 0.036, Math.cos(ang) * 1.05);
      rMesh.scale.set(1.08, 0.68, 1.08);
      cakeRoot.add(rMesh);
    });

    // Sculpted 3D "1" and "5" Numeral Birthday Candles right on top of the upper tier!
    const candleHitGroup = new THREE.Group();
    const numeralWaxMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4c6b8,
        roughness: 0.24,
        metalness: 0.26,
        clearcoat: 0.78,
        clearcoatRoughness: 0.16,
        emissive: 0x4d1e18,
        emissiveIntensity: 0.2,
      }),
    );
    const numeralRimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdcb374,
        roughness: 0.24,
        metalness: 0.88,
      }),
    );
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.016,
      bevelSegments: 4,
      curveSegments: 16,
    };

    const oneGeo = trackGeo(new THREE.ExtrudeGeometry(makeNumeralOneShape(), extrudeSettings));
    oneGeo.center();
    const fiveGeo = trackGeo(new THREE.ExtrudeGeometry(makeNumeralFiveShape(), extrudeSettings));
    fiveGeo.center();

    const wickGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.085, 8));
    const wickMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x261a16 }));
    const flameOuterGeo = trackGeo(new THREE.SphereGeometry(0.058, 12, 10));
    flameOuterGeo.scale(0.84, 2.0, 0.84);
    const flameInnerGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
    flameInnerGeo.scale(0.75, 1.65, 0.75);
    const flameOuterMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.94 }),
    );
    const flameInnerMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfff5d4, transparent: true, opacity: 0.98 }),
    );
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffc872,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const smokeGeo = trackGeo(new THREE.SphereGeometry(0.06, 8, 8));

    const numeralDefs: ReadonlyArray<{
      geo: THREE.BufferGeometry;
      x: number;
      z: number;
      scale: number;
      wickX: number;
      wickY: number;
    }> = [
      { geo: oneGeo, x: -0.22, z: 0.02, scale: 0.74, wickX: 0.012, wickY: 0.365 },
      { geo: fiveGeo, x: 0.21, z: 0.02, scale: 0.74, wickX: 0.018, wickY: 0.365 },
    ];

    const flameMeshes: Array<{ mesh: THREE.Group; halo: THREE.Mesh; phase: number }> = [];
    const smokeWisps: SmokeWisp[] = [];
    const pinGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.018, 0.14, 10));
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.084, 0.038, 16));

    numeralDefs.forEach((def, idx) => {
      const ng = new THREE.Group();
      ng.position.set(def.x, candleBaseY, def.z);

      // Gold candle base collar & mounting pin
      const collar = new THREE.Mesh(collarGeo, numeralRimMat);
      collar.position.y = 0.018;
      ng.add(collar);

      const pin = new THREE.Mesh(pinGeo, numeralRimMat);
      pin.position.y = 0.085;
      ng.add(pin);

      // Sculpted wax numeral
      const body = new THREE.Mesh(def.geo, numeralWaxMat);
      body.scale.setScalar(def.scale);
      body.position.y = 0.14 + 0.36;
      ng.add(body);

      // Wick & warm two-tone flame
      const wick = new THREE.Mesh(wickGeo, wickMat);
      wick.position.set(def.wickX, body.position.y + def.wickY, 0);
      ng.add(wick);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(def.wickX, wick.position.y + 0.115, 0);
      const outerF = new THREE.Mesh(flameOuterGeo, flameOuterMat);
      const innerF = new THREE.Mesh(flameInnerGeo, flameInnerMat);
      innerF.position.y = -0.02;
      flameGroup.add(outerF, innerF);
      ng.add(flameGroup);

      const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.56)), haloMat);
      halo.position.copy(flameGroup.position);
      ng.add(halo);

      flameMeshes.push({ mesh: flameGroup, halo, phase: idx * 1.45 });
      candleHitGroup.add(ng);

      // Two curling smoke wisps per numeral candle
      for (let w = 0; w < 2; w += 1) {
        const sMat = trackMat(
          new THREE.MeshBasicMaterial({ color: 0xeee4da, transparent: true, opacity: 0, depthWrite: false }),
        );
        const sm = new THREE.Mesh(smokeGeo, sMat);
        const wx = def.x + def.wickX;
        const wy = flameGroup.position.y;
        sm.position.set(wx, wy, def.z);
        cakeRoot.add(sm);
        smokeWisps.push({ mesh: sm, baseX: wx, baseY: wy, baseZ: def.z, phase: idx * 1.2 + w * 0.9 });
      }
    });

    // Generous invisible tap target covering both "1" and "5" candles
    const candleHitProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 1.15, 0.55)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    candleHitProxy.position.set(0, candleBaseY + 0.52, 0.02);
    candleHitGroup.add(candleHitProxy);
    cakeRoot.add(candleHitGroup);

    // Real 3D Separating Wedge Cake Slice + Brushed Gold Dessert Plate
    // Remap slice exterior UVs to match the exact drip curvature of lowerFullMesh!
    const sliceGroup = new THREE.Group();
    const sliceGeo = trackGeo(
      new THREE.CylinderGeometry(lowerRadius, lowerRadius, lowerHeight, 20, 1, false, -sliceAngle / 2, sliceAngle),
    );
    const uvAttr = sliceGeo.attributes.uv as THREE.BufferAttribute;
    const posAttr = sliceGeo.attributes.position as THREE.BufferAttribute;
    const uStart = a1 / (Math.PI * 2);
    const uSpan = sliceAngle / (Math.PI * 2);
    for (let i = 0; i < uvAttr.count; i += 1) {
      const px = posAttr.getX(i);
      const pz = posAttr.getZ(i);
      const rad = Math.hypot(px, pz);
      if (rad > lowerRadius * 0.95) {
        uvAttr.setX(i, uStart + uvAttr.getX(i) * uSpan);
      }
    }
    uvAttr.needsUpdate = true;

    const sliceBody = new THREE.Mesh(sliceGeo, [lowerSideMat, lowerTopMat, lowerTopMat]);
    sliceBody.position.y = cakeBaseY + lowerHeight / 2;
    sliceGroup.add(sliceBody);

    const sWallA = new THREE.Mesh(wallGeo, trackMat(spongeMat.clone()));
    (sWallA.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    sWallA.position.set(Math.sin(-sliceAngle / 2) * (lowerRadius / 2), cakeBaseY + lowerHeight / 2, Math.cos(-sliceAngle / 2) * (lowerRadius / 2));
    sWallA.rotation.y = -sliceAngle / 2 + Math.PI / 2;

    const sWallB = new THREE.Mesh(wallGeo, trackMat(spongeMat.clone()));
    (sWallB.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    sWallB.position.set(Math.sin(sliceAngle / 2) * (lowerRadius / 2), cakeBaseY + lowerHeight / 2, Math.cos(sliceAngle / 2) * (lowerRadius / 2));
    sWallB.rotation.y = sliceAngle / 2 - Math.PI / 2;
    sliceGroup.add(sWallA, sWallB);

    // Glossy ruby berry on top of the separated slice
    const sliceBerry = new THREE.Mesh(berryGeo, berryMat);
    sliceBerry.position.set(0, cakeBaseY + lowerHeight + 0.068, lowerRadius * 0.64);
    sliceGroup.add(sliceBerry);

    const miniPlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.7, 0.58, 0.042, 32)),
      goldMat,
    );
    miniPlate.position.set(0, cakeBaseY - 0.02, lowerRadius * 0.56);
    sliceGroup.add(miniPlate);

    sliceGroup.rotation.y = sliceCenterAngle;
    sliceGroup.visible = false;
    cakeRoot.add(sliceGroup);

    // Sculpted 3D Golden Cake Knife (blade points along -Z toward cake center when rotated by angle)
    const knifeGroup = new THREE.Group();
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.08, 0);
    bladeShape.lineTo(0.08, 0);
    bladeShape.lineTo(0.055, 1.05);
    bladeShape.quadraticCurveTo(0, 1.18, -0.055, 1.05);
    bladeShape.closePath();

    const bladeGeo = trackGeo(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 2 }),
    );
    const bladeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4e4c9,
        roughness: 0.16,
        metalness: 0.94,
        envMapIntensity: 1.25,
      }),
    );
    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.rotation.x = -Math.PI / 2;
    bladeMesh.position.set(0, 0, 0.35);
    knifeGroup.add(bladeMesh);

    const bolster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.11)), goldMat);
    bolster.position.set(0, 0.01, 0.38);
    knifeGroup.add(bolster);

    const handleMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.058, 0.56, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x6b2f3b, roughness: 0.36, metalness: 0.16 })),
    );
    handleMesh.rotation.x = Math.PI / 2;
    handleMesh.position.set(0, 0.01, 0.68);
    knifeGroup.add(handleMesh);

    const pommel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 12, 10)), goldMat);
    pommel.position.set(0, 0.01, 0.97);
    knifeGroup.add(pommel);

    knifeGroup.visible = false;
    cakeRoot.add(knifeGroup);

    // 10 Glossy 3D Silk Balloons floating around the framing perimeter
    const balloonBodyGeo = trackGeo(new THREE.SphereGeometry(0.32, 22, 18));
    const balloonKnotGeo = trackGeo(new THREE.ConeGeometry(0.048, 0.075, 10));
    const stringMat = trackMat(new THREE.LineBasicMaterial({ color: 0xead8c2, transparent: true, opacity: 0.38 }));
    const balloons: BalloonItem[] = [];

    BALLOON_CONFIGS.forEach((cfg, id) => {
      const bg = new THREE.Group();
      bg.position.set(cfg.x, cfg.y, cfg.z);

      const bMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: cfg.c,
          roughness: 0.18,
          metalness: 0.05,
          clearcoat: 0.85,
          clearcoatRoughness: 0.16,
        }),
      );
      const body = new THREE.Mesh(balloonBodyGeo, bMat);
      body.scale.set(cfg.s, cfg.s * 1.18, cfg.s);
      bg.add(body);

      const knot = new THREE.Mesh(balloonKnotGeo, bMat);
      knot.position.y = -0.32 * cfg.s * 1.18 - 0.025;
      bg.add(knot);

      const pts = [
        new THREE.Vector3(0, -0.38 * cfg.s * 1.18, 0),
        new THREE.Vector3(0.04, -0.82, 0),
        new THREE.Vector3(-0.03, -1.28, 0),
      ];
      bg.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(pts)), stringMat));

      scene.add(bg);
      balloons.push({
        id,
        group: bg,
        hitMesh: body,
        baseX: cfg.x,
        baseY: cfg.y,
        baseZ: cfg.z,
        speed: 0.72 + (id % 4) * 0.16,
        phase: id * 1.1,
        colorHex: cfg.c,
        poppedAt: -1,
      });
    });

    // Instanced 3D Confetti & Frosting Crumb Sparkle pool
    const maxConfetti = 160;
    const confGeo = trackGeo(new THREE.PlaneGeometry(0.075, 0.045));
    const confMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
    );
    const confettiMesh = new THREE.InstancedMesh(confGeo, confMat, maxConfetti);
    confettiMesh.frustumCulled = false;
    confettiMesh.count = 0;
    scene.add(confettiMesh);
    const confettiList: ConfettiItem[] = [];

    const spawnConfetti = (origin: THREE.Vector3, count: number, colorHint?: number) => {
      for (let i = 0; i < count; i += 1) {
        if (confettiList.length >= maxConfetti) confettiList.shift();
        const theta = Math.random() * Math.PI * 2;
        const speed = 0.75 + Math.random() * 2.25;
        const up = 0.95 + Math.random() * 2.4;
        const col = colorHint && i % 2 === 0 ? colorHint : CONFETTI_HEX[i % CONFETTI_HEX.length];
        confettiList.push({
          pos: origin.clone(),
          vel: new THREE.Vector3(Math.cos(theta) * speed, up, Math.sin(theta) * speed * 0.7),
          life: 0,
          maxLife: 1.45 + Math.random() * 1.05,
          color: new THREE.Color(col),
          rotSpeed: 3 + Math.random() * 5,
        });
      }
    };

    raycastHitTargetsRef.current = {
      camera,
      balloons,
      candleHitGroup,
      spawnConfetti,
    };

    let lastW = width;
    let lastH = height;
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
      lastW = w;
      lastH = h;
      updateCameraDistance(w, h);
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smokeElapsed = -1;
    let lastStage: CakeStage = stageRef.current;
    let sliceEase = 0;
    let activeKnifeAngle = a1;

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
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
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
      elapsed += dt;
      elapsedRef.current = elapsed;

      const curStage = stageRef.current;
      const activeCut = getActiveCutIndex(curStage);
      const inCuttingFlow = isCuttingFlowStage(curStage);

      // Handle stage transitions for smoke, cut #1 frosting crumbs, and cut #2 celebration
      if (curStage !== lastStage) {
        if (curStage === 'cut-1' && lastStage === 'candles') {
          smokeElapsed = 0;
          activeKnifeAngle = a1;
          spawnConfetti(new THREE.Vector3(0, candleBaseY + 0.9, 0), 22, 0xffe4b8);
        } else if (curStage === 'cut-2' && (lastStage === 'cutting-1' || lastStage === 'cut-1')) {
          // Soft buttercream crumb sparkle along Cut #1 line!
          spawnConfetti(
            new THREE.Vector3(Math.sin(a1) * 1.15, cakeBaseY + lowerHeight, Math.cos(a1) * 1.15),
            16,
            0xfff0e4,
          );
        } else if (curStage === 'celebrating') {
          spawnConfetti(new THREE.Vector3(0, cakeBaseY + 1.0, 0.3), 58);
          spawnConfetti(new THREE.Vector3(-1.3, 1.5, 0.2), 26);
          spawnConfetti(new THREE.Vector3(1.3, 1.5, 0.2), 26);
          [0, 3, 5, 4].forEach((bIdx) => {
            const b = balloons[bIdx];
            if (b && b.poppedAt < 0) {
              b.poppedAt = elapsed;
              spawnConfetti(b.group.position, 22, b.colorHex);
            }
          });
        }
        lastStage = curStage;
      }

      const { popWavePulse: curPopWave, resetPulse: curReset } = pulseLatestRef.current;
      if (curPopWave !== popWaveRef.current) {
        popWaveRef.current = curPopWave;
        const intact = balloons.filter((b) => b.poppedAt < 0);
        const picks = (intact.length > 0 ? intact : balloons).slice(0, 3);
        picks.forEach((b) => {
          b.poppedAt = elapsed;
          spawnConfetti(b.group.position, 24, b.colorHex);
        });
      }

      if (curReset !== resetRef.current) {
        resetRef.current = curReset;
        smokeElapsed = -1;
        sliceEase = 0;
        activeKnifeAngle = a1;
        orbitTargetYRef.current = 0;
        balloons.forEach((b) => {
          b.poppedAt = -1;
          b.group.visible = true;
          b.group.scale.setScalar(1);
        });
      }

      // Smooth damped showcase sway or centered cutting angle
      if (!pointerDownRef.current && curStage === 'candles') {
        orbitTargetYRef.current += dt * 0.12;
      } else if (inCuttingFlow) {
        // Turn gently so active cut line AND the entire golden knife handle sit comfortably on mobile
        const idealRot = activeCut === 2 ? -0.92 : -0.44;
        orbitTargetYRef.current = dampValue(orbitTargetYRef.current, idealRot, 4.8, dt);
      } else if (!pointerDownRef.current && curStage === 'celebrating') {
        // Gently keep the separated wedge slice centered inside portrait phones
        orbitTargetYRef.current = dampValue(orbitTargetYRef.current, -0.58, 1.8, dt);
      }
      orbitCurrentYRef.current = dampValue(orbitCurrentYRef.current, orbitTargetYRef.current, 7.5, dt);
      cakeRoot.rotation.y = orbitCurrentYRef.current;

      // Candlelight flicker & extinguish on the "15" numeral candles
      const isLit = curStage === 'candles';
      const flicker = 0.92 + Math.sin(elapsed * 8.4) * 0.08 + Math.sin(elapsed * 14.2) * 0.04;
      candlePoint.intensity = dampValue(candlePoint.intensity, isLit ? 2.75 * flicker : 0.35, 7.0, dt);

      for (let i = 0; i < flameMeshes.length; i += 1) {
        const f = flameMeshes[i];
        const ts = isLit ? 0.94 + Math.sin(elapsed * 9.0 + f.phase) * 0.14 : 0.001;
        f.mesh.scale.y = dampValue(f.mesh.scale.y, ts, 9.0, dt);
        f.mesh.scale.x = dampValue(f.mesh.scale.x, isLit ? 1 : 0.001, 9.0, dt);
        f.mesh.scale.z = f.mesh.scale.x;
        f.mesh.visible = f.mesh.scale.y > 0.02;
        f.halo.visible = f.mesh.visible;
        f.halo.quaternion.copy(camera.quaternion);
      }

      // Rising soft smoke wisps from the "1" and "5" wicks after blowing out
      if (smokeElapsed >= 0 && smokeElapsed < 2.8) {
        smokeElapsed += dt;
        const p = smokeElapsed / 2.8;
        for (const w of smokeWisps) {
          w.mesh.position.set(
            w.baseX + Math.sin(elapsed * 2.6 + w.phase) * 0.09,
            w.baseY + p * 0.78,
            w.baseZ + Math.cos(elapsed * 2.1 + w.phase) * 0.05,
          );
          w.mesh.scale.setScalar(0.85 + p * 1.4);
          (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.44;
        }
      } else {
        for (const w of smokeWisps) {
          (w.mesh.material as THREE.MeshBasicMaterial).opacity = 0;
        }
      }

      // Cut #1 visible frosting seam & pulsing cut-guide ribbon
      const hasFirstCut = activeCut === 2;
      cutSeamGroup.visible = hasFirstCut;
      cutGuideGroup.visible = inCuttingFlow;
      if (inCuttingFlow) {
        const targetAngle = activeCut === 2 ? a2 : a1;
        cutGuideGroup.rotation.y = targetAngle;
        cutGuideMat.opacity = 0.42 + Math.sin(elapsed * 5.2) * 0.24;

        // Smoothly glide golden knife from Cut #1 edge to Cut #2 edge!
        activeKnifeAngle = dampValue(activeKnifeAngle, targetAngle, 6.2, dt);
      }

      // Golden 3D knife cutting motion aligned right along the active lower-tier cut angle
      knifeGroup.visible = inCuttingFlow;
      if (inCuttingFlow) {
        const cp = cutProgressRef.current;
        const radialOffset = 1.38 - cp * 0.14;
        knifeGroup.position.set(
          Math.sin(activeKnifeAngle) * radialOffset,
          cakeBaseY + lowerHeight + 0.34 - cp * (lowerHeight + 0.16),
          Math.cos(activeKnifeAngle) * radialOffset,
        );
        knifeGroup.rotation.set(0.28 - cp * 0.24, activeKnifeAngle, 0);
      }

      // Real 3D wedge slice glides out ONLY after Cut #2 completes
      const isCelebrating = curStage === 'celebrating';
      lowerFullMesh.visible = !isCelebrating;
      lowerCutMesh.visible = isCelebrating;
      innerWallsGroup.visible = isCelebrating;
      sliceGroup.visible = isCelebrating;

      if (isCelebrating) {
        sliceEase = dampValue(sliceEase, 1, 4.2, dt);
        sliceGroup.position.set(
          Math.sin(sliceCenterAngle) * 0.62 * sliceEase,
          0,
          Math.cos(sliceCenterAngle) * 0.62 * sliceEase,
        );
      }

      // Bobbing & popping 3D balloons
      for (const b of balloons) {
        if (b.poppedAt >= 0) {
          const since = elapsed - b.poppedAt;
          if (since < 0.16) {
            b.group.scale.setScalar(Math.max(0.01, 1 - since / 0.16));
          } else if (since < 4.5) {
            b.group.visible = false;
          } else {
            b.poppedAt = -1;
            b.group.visible = true;
            b.group.scale.setScalar(0.05);
          }
        } else {
          b.group.visible = true;
          b.group.scale.setScalar(dampValue(b.group.scale.x, 1, 4.0, dt));
        }
        b.group.position.set(
          b.baseX + Math.sin(elapsed * b.speed * 0.65 + b.phase) * 0.1,
          b.baseY + Math.sin(elapsed * b.speed + b.phase) * 0.16,
          b.baseZ,
        );
        b.group.rotation.z = Math.sin(elapsed * b.speed * 0.55 + b.phase) * 0.08;
      }

      // 3D Confetti physics (zero GPU uploads when idle)
      if (confettiList.length > 0 || confettiMesh.count > 0) {
        for (let i = confettiList.length - 1; i >= 0; i -= 1) {
          const c = confettiList[i];
          c.life += dt;
          if (c.life >= c.maxLife) {
            confettiList.splice(i, 1);
            continue;
          }
          c.vel.y -= 3.6 * dt;
          c.pos.addScaledVector(c.vel, dt);
          const fade = Math.max(0.05, 1 - c.life / c.maxLife);
          _scratchPos.copy(c.pos);
          _scratchEuler.set(elapsed * c.rotSpeed + i, elapsed * (c.rotSpeed * 0.8), i * 0.5);
          _scratchQuat.setFromEuler(_scratchEuler);
          _scratchScale.setScalar(fade * 1.15);
          _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
          confettiMesh.setMatrixAt(i, _scratchMat);
          confettiMesh.setColorAt(i, c.color);
        }
        confettiMesh.count = confettiList.length;
        confettiMesh.instanceMatrix.needsUpdate = true;
        if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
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
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Intentionally mounted once for smooth zero-flicker 3D celebration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const mode = isCuttingFlowStage(stageRef.current) ? 'slice' : 'orbit';
    pointerDownRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      moved: false,
      mode,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (mode === 'slice') {
      const rect = e.currentTarget.getBoundingClientRect();
      onSwipeCutStart(e.clientY, rect.height * 0.55);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = pointerDownRef.current;
    if (!st) return;
    const dx = e.clientX - st.lastX;
    if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) {
      st.moved = true;
    }
    st.lastX = e.clientX;
    if (st.mode === 'slice') {
      onSwipeCutMove(e.clientY);
    } else {
      orbitTargetYRef.current += dx * 0.0085;
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!st) return;

    if (st.mode === 'slice') {
      onSwipeCutEnd();
    }

    if (!st.moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const { camera, balloons, candleHitGroup, spawnConfetti } = raycastHitTargetsRef.current;
      if (!camera) return;
      _pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      _raycaster.setFromCamera(_pointerNdc, camera);

      const intactBalloons = balloons.filter((b) => b.poppedAt < 0);
      const bHits = _raycaster.intersectObjects(
        intactBalloons.map((b) => b.hitMesh),
        false,
      );
      if (bHits.length > 0) {
        const hitObj = bHits[0].object;
        const found = intactBalloons.find((b) => b.hitMesh === hitObj);
        if (found) {
          found.poppedAt = elapsedRef.current;
          spawnConfetti?.(found.group.position, 24, found.colorHex);
          callbacksRef.current.onBalloonPop(found.id);
          return;
        }
      }

      if (stageRef.current === 'candles' && candleHitGroup) {
        const cHits = _raycaster.intersectObject(candleHitGroup, true);
        if (cHits.length > 0) {
          callbacksRef.current.onCandleTap();
        }
      }
    }
  };

  return (
    <div
      ref={mountRef}
      data-testid="cake-3d-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`fixed inset-x-0 top-0 z-0 h-[100lvh] w-full touch-none select-none overflow-hidden ${
        isCuttingFlowStage(stage) ? 'cursor-ns-resize' : 'cursor-grab active:cursor-grabbing'
      }`}
    />
  );
}
