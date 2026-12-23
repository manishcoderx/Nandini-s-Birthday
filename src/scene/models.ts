import * as THREE from 'three';
import {
  createContactShadowTexture,
  createEnvelopeStampTexture,
  createLetterCardTexture,
  createLinenPaperTextures,
  createMemoryNoteTexture,
  createWalnutTextures,
  createWaxSealMonogramTexture,
} from './textures';

export interface CandleHandle {
  flame: THREE.Mesh;
  baseScaleY: number;
  phase: number;
  tipPosition: THREE.Vector3;
}

export interface SharedMaterials {
  brass: THREE.MeshStandardMaterial;
  roseGold: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  burgundyWax: THREE.MeshStandardMaterial;
  creamPaper: THREE.MeshStandardMaterial;
  ivoryFrosting: THREE.MeshStandardMaterial;
  sageRibbon: THREE.MeshStandardMaterial;
  roseRibbon: THREE.MeshStandardMaterial;
  flame: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createContactShadow(
  width: number,
  depth: number,
  material: THREE.MeshBasicMaterial,
  y = 0.012,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 1;
  return mesh;
}

function makeHeartShape(scale = 1): THREE.Shape {
  const s = scale;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.35 * s);
  shape.bezierCurveTo(0.05 * s, -0.25 * s, 0.48 * s, 0.08 * s, 0.42 * s, 0.34 * s);
  shape.bezierCurveTo(0.36 * s, 0.56 * s, 0.09 * s, 0.56 * s, 0, 0.32 * s);
  shape.bezierCurveTo(-0.09 * s, 0.56 * s, -0.36 * s, 0.56 * s, -0.42 * s, 0.34 * s);
  shape.bezierCurveTo(-0.48 * s, 0.08 * s, -0.05 * s, -0.25 * s, 0, -0.35 * s);
  return shape;
}

function makeRosebudGroup(
  petalColor: number,
  stemColor: number,
  scale = 1,
): THREE.Group {
  const group = new THREE.Group();
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02 * scale, 0.2 * scale, 0.01 * scale),
    new THREE.Vector3(-0.01 * scale, 0.42 * scale, -0.01 * scale),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 12, 0.014 * scale, 6, false);
  const stemMat = new THREE.MeshStandardMaterial({ color: stemColor, roughness: 0.78, metalness: 0.02 });
  group.add(new THREE.Mesh(stemGeo, stemMat));

  const budPoints = [
    new THREE.Vector2(0.004 * scale, 0),
    new THREE.Vector2(0.075 * scale, 0.04 * scale),
    new THREE.Vector2(0.11 * scale, 0.1 * scale),
    new THREE.Vector2(0.08 * scale, 0.17 * scale),
    new THREE.Vector2(0.02 * scale, 0.2 * scale),
  ];
  const budGeo = new THREE.LatheGeometry(budPoints, 16);
  const petalMat = new THREE.MeshStandardMaterial({
    color: petalColor,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const core = new THREE.Mesh(budGeo, petalMat);
  core.position.set(-0.01 * scale, 0.38 * scale, -0.01 * scale);
  core.castShadow = true;
  group.add(core);

  // Outer curled petals
  const outerGeo = new THREE.SphereGeometry(0.1 * scale, 10, 8, 0, Math.PI * 1.15, 0.25, 1.5);
  for (let i = 0; i < 4; i += 1) {
    const p = new THREE.Mesh(outerGeo, petalMat);
    p.position.set(-0.01 * scale, 0.45 * scale, -0.01 * scale);
    p.rotation.y = (i / 4) * Math.PI * 2;
    p.rotation.z = 0.35;
    p.scale.set(1.05, 1.1, 0.7);
    group.add(p);
  }

  return group;
}

function makeCandlestick(
  height: number,
  mats: SharedMaterials,
  phase: number,
): { group: THREE.Group; handle: CandleHandle } {
  const group = new THREE.Group();

  // Turned brass holder base
  const baseProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.18, 0.035),
    new THREE.Vector2(0.12, 0.07),
    new THREE.Vector2(0.055, 0.14),
    new THREE.Vector2(0.042, height * 0.42),
    new THREE.Vector2(0.078, height * 0.48),
    new THREE.Vector2(0.05, height * 0.52),
    new THREE.Vector2(0.095, height * 0.56),
    new THREE.Vector2(0.085, height * 0.62),
    new THREE.Vector2(0.048, height * 0.62),
  ];
  const holderGeo = new THREE.LatheGeometry(baseProfile, 24);
  const holder = new THREE.Mesh(holderGeo, mats.brass);
  holder.castShadow = true;
  holder.receiveShadow = true;
  group.add(holder);

  // Wax taper candle
  const candleH = height * 0.7;
  const candleGeo = new THREE.CylinderGeometry(0.034, 0.042, candleH, 16);
  const candleMat = new THREE.MeshStandardMaterial({ color: 0xfaf2e4, roughness: 0.68, metalness: 0.02 });
  const candle = new THREE.Mesh(candleGeo, candleMat);
  candle.position.y = height * 0.6 + candleH / 2;
  candle.castShadow = true;
  group.add(candle);

  // Wick
  const wickY = height * 0.6 + candleH;
  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.045, 6),
    new THREE.MeshStandardMaterial({ color: 0x261d1b, roughness: 0.9 }),
  );
  wick.position.y = wickY + 0.02;
  group.add(wick);

  // Teardrop emissive flame
  const flamePoints = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.028, 0.03),
    new THREE.Vector2(0.022, 0.075),
    new THREE.Vector2(0.001, 0.145),
  ];
  const flameGeo = new THREE.LatheGeometry(flamePoints, 12);
  const flame = new THREE.Mesh(flameGeo, mats.flame);
  flame.position.y = wickY + 0.03;
  group.add(flame);

  return {
    group,
    handle: {
      flame,
      baseScaleY: 1,
      phase,
      tipPosition: new THREE.Vector3(0, wickY + 0.08, 0),
    },
  };
}

export interface OpeningStationHandles {
  group: THREE.Group;
  flapPivot: THREE.Group;
  heartsGroup: THREE.Group;
}

/** Chapter 1 hero: wax-sealed linen keepsake envelope, brass pedestal, sculpted hearts, and glass bud vase. */
export function createOpeningStation(
  mats: SharedMaterials,
  anisotropy: number,
): OpeningStationHandles {
  const group = new THREE.Group();
  group.add(createContactShadow(4.2, 3.1, mats.contactShadow, 0.014));

  // Beveled walnut display plinth (flush at y = 0)
  const plinthGeo = new THREE.BoxGeometry(3.2, 0.12, 2.2);
  const plinth = new THREE.Mesh(plinthGeo, mats.walnut);
  plinth.position.y = 0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.025, 2.26), mats.brass);
  trim.position.y = 0.115;
  group.add(trim);

  // Envelope body (composite beveled paper card + front pocket + hinged flap)
  const envGroup = new THREE.Group();
  envGroup.position.set(-0.08, 0.14, 0.08);
  envGroup.rotation.y = 0.14;
  group.add(envGroup);

  const stampTex = createEnvelopeStampTexture(anisotropy);
  const envFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stampTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const envBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.075, 1.44), [
    mats.creamPaper,
    mats.creamPaper,
    envFrontMat,
    mats.creamPaper,
    mats.creamPaper,
    mats.creamPaper,
  ]);
  envBody.position.y = 0.038;
  envBody.castShadow = true;
  envBody.receiveShadow = true;
  envGroup.add(envBody);

  // Inner cream letter sheet peeking out inside envelope
  const innerCard = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.025, 1.24), mats.creamPaper);
  innerCard.position.set(0, 0.08, -0.06);
  envGroup.add(innerCard);

  // Hinged triangular flap pivoted along back edge (-Z)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.084, -0.71);
  envGroup.add(flapPivot);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-1.07, 0);
  flapShape.lineTo(1.07, 0);
  flapShape.lineTo(0, 0.82);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const flapMesh = new THREE.Mesh(flapGeo, mats.creamPaper);
  flapMesh.rotation.x = Math.PI / 2;
  flapMesh.castShadow = true;
  flapPivot.add(flapMesh);

  // Embossed burgundy wax seal with raised N monogram ring mounted on flap tip
  const sealTex = createWaxSealMonogramTexture(anisotropy);
  const sealProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.24, 0.022),
    new THREE.Vector2(0.2, 0.048),
    new THREE.Vector2(0.16, 0.042),
    new THREE.Vector2(0.001, 0.036),
  ];
  const sealGeo = new THREE.LatheGeometry(sealProfile, 28);
  const sealMesh = new THREE.Mesh(sealGeo, mats.burgundyWax);
  sealMesh.position.set(0, 0.015, 0.66);
  sealMesh.castShadow = true;
  flapPivot.add(sealMesh);

  const medallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.016, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sealTex,
      roughness: 0.36,
      metalness: 0.18,
    }),
  );
  medallion.position.set(0, 0.056, 0.66);
  flapPivot.add(medallion);

  // Sculpted floating hearts on slender brass pins rising behind the envelope
  const heartsGroup = new THREE.Group();
  heartsGroup.position.set(0.32, 0.13, -0.78);
  group.add(heartsGroup);

  const heartSpecs = [
    { x: 0, y: 1.05, z: 0, scale: 0.72, rotY: -0.22, mat: mats.burgundyWax },
    { x: -0.58, y: 0.72, z: 0.16, scale: 0.36, rotY: 0.25, mat: mats.roseGold },
    { x: 0.56, y: 0.84, z: -0.1, scale: 0.32, rotY: -0.35, mat: mats.brass },
  ];

  for (const h of heartSpecs) {
    // Slender vertical brass stem from plinth to heart bottom
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.014, h.y - 0.1, 8),
      mats.brass,
    );
    stem.position.set(h.x, (h.y - 0.1) / 2, h.z);
    heartsGroup.add(stem);

    const heartGeo = new THREE.ExtrudeGeometry(makeHeartShape(h.scale), {
      depth: 0.12 * h.scale,
      bevelEnabled: true,
      bevelThickness: 0.03 * h.scale,
      bevelSize: 0.028 * h.scale,
      bevelSegments: 4,
    });
    heartGeo.center();
    const heartMesh = new THREE.Mesh(heartGeo, h.mat);
    heartMesh.position.set(h.x, h.y, h.z);
    heartMesh.rotation.y = h.rotY;
    heartMesh.castShadow = true;
    heartsGroup.add(heartMesh);
  }

  // Brass collar base holding heart stems
  const stemBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 24), mats.brass);
  stemBase.position.set(0, 0.04, 0);
  heartsGroup.add(stemBase);

  // Small turned ceramic bud vase with two blush roses on the right edge
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(1.18, 0.13, -0.32);
  const vaseProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.2, 0.34),
    new THREE.Vector2(0.1, 0.48),
    new THREE.Vector2(0.13, 0.56),
    new THREE.Vector2(0.11, 0.56),
  ];
  const vaseMesh = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 24),
    new THREE.MeshStandardMaterial({ color: 0xede4d8, roughness: 0.28, metalness: 0.05 }),
  );
  vaseMesh.castShadow = true;
  vaseGroup.add(vaseMesh);

  const rose1 = makeRosebudGroup(0xd18a96, 0x4b634b, 0.95);
  rose1.position.set(-0.04, 0.42, 0.02);
  rose1.rotation.z = 0.24;
  vaseGroup.add(rose1);

  const rose2 = makeRosebudGroup(0xe4b8bc, 0x4b634b, 0.78);
  rose2.position.set(0.05, 0.44, -0.02);
  rose2.rotation.z = -0.26;
  rose2.rotation.x = 0.15;
  vaseGroup.add(rose2);

  group.add(vaseGroup);

  return { group, flapPivot, heartsGroup };
}

/** Chapter 2 station: heirloom writing folio, printed letter card, fountain pen, and wax stamp. */
export function createLetterStation(
  mats: SharedMaterials,
  anisotropy: number,
): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(3.7, 3.0, mats.contactShadow, 0.014));

  // Walnut writing desk tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 2.3), mats.walnut);
  tray.position.y = 0.04;
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  const rimGeo = new THREE.BoxGeometry(3.06, 0.12, 0.055);
  const rimFront = new THREE.Mesh(rimGeo, mats.brass);
  rimFront.position.set(0, 0.06, 1.15);
  group.add(rimFront);
  const rimBack = new THREE.Mesh(rimGeo, mats.brass);
  rimBack.position.set(0, 0.06, -1.15);
  group.add(rimBack);

  // Stacked background letter sheets (fanned softly)
  const underSheet = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.018, 1.9), mats.creamPaper);
  underSheet.position.set(-0.22, 0.095, -0.06);
  underSheet.rotation.y = -0.14;
  underSheet.castShadow = true;
  group.add(underSheet);

  // Main printed letter card
  const letterTex = createLetterCardTexture(anisotropy);
  const letterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: letterTex,
    roughness: 0.88,
    metalness: 0.01,
  });
  const topCard = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.024, 1.96), [
    mats.creamPaper,
    mats.creamPaper,
    letterMat,
    mats.creamPaper,
    mats.creamPaper,
    mats.creamPaper,
  ]);
  topCard.position.set(-0.08, 0.12, 0.03);
  topCard.rotation.y = 0.05;
  topCard.castShadow = true;
  topCard.receiveShadow = true;
  group.add(topCard);

  // Burgundy silk ribbon resting across the corner
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.98, 0.135, -0.82),
    new THREE.Vector3(-0.55, 0.138, -0.78),
    new THREE.Vector3(-0.22, 0.14, -0.5),
    new THREE.Vector3(0.1, 0.138, -0.2),
  ]);
  const ribbon = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurve, 18, 0.028, 6, false),
    mats.roseRibbon,
  );
  ribbon.scale.y = 0.25;
  group.add(ribbon);

  // Composite fountain pen (lathed barrel, gold band, tapered nib section, clip)
  const penGroup = new THREE.Group();
  penGroup.position.set(1.06, 0.135, 0.12);
  penGroup.rotation.y = -0.28;
  penGroup.rotation.z = Math.PI / 2;

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.044, 1.15, 20),
    mats.burgundyWax,
  );
  barrel.castShadow = true;
  penGroup.add(barrel);

  const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.059, 0.09, 20), mats.brass);
  goldBand.position.y = -0.34;
  penGroup.add(goldBand);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.032, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: 0x221b1b, roughness: 0.42, metalness: 0.1 }),
  );
  grip.position.y = -0.68;
  penGroup.add(grip);

  const nib = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 4), mats.brass);
  nib.rotation.x = Math.PI;
  nib.scale.set(1.1, 1, 0.28);
  nib.position.y = -0.87;
  penGroup.add(nib);

  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.42, 0.016), mats.brass);
  clip.position.set(0.06, 0.22, 0);
  penGroup.add(clip);

  group.add(penGroup);

  // Turned brass wax seal stamp standing beside the letter
  const stampProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.16, 0.06),
    new THREE.Vector2(0.075, 0.16),
    new THREE.Vector2(0.06, 0.28),
    new THREE.Vector2(0.11, 0.46),
    new THREE.Vector2(0.085, 0.6),
    new THREE.Vector2(0.001, 0.63),
  ];
  const stamp = new THREE.Mesh(new THREE.LatheGeometry(stampProfile, 24), mats.walnut);
  stamp.position.set(1.02, 0.08, -0.72);
  stamp.castShadow = true;
  group.add(stamp);

  const stampRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 12, 24), mats.brass);
  stampRing.rotation.x = Math.PI / 2;
  stampRing.position.set(1.02, 0.135, -0.72);
  group.add(stampRing);

  return group;
}

/** Museum-grade gilt walnut easel framing a real portrait photo with exact native aspect ratio. */
export function createPortraitEaselStation(
  photoTexture: THREE.Texture | null,
  aspect: number,
  mats: SharedMaterials,
  withCandlesticks: boolean,
  withRoseVase: boolean,
): { group: THREE.Group; candles: CandleHandle[]; photoMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const candles: CandleHandle[] = [];

  const innerH = 2.02;
  const innerW = innerH * aspect;
  const matBorder = 0.16;
  const frameThick = 0.12;
  const frameDepth = 0.095;
  const outerW = innerW + matBorder * 2 + frameThick * 2;
  const outerH = innerH + matBorder * 2 + frameThick * 2;

  group.add(createContactShadow(outerW + 1.2, 2.2, mats.contactShadow, 0.014));

  // Brass display base plate sitting flush at y = 0
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(outerW + 0.55, 0.07, 1.45),
    mats.walnut,
  );
  basePlate.position.set(0, 0.035, -0.2);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  group.add(basePlate);

  // Tilted easel frame assembly
  const frameAssembly = new THREE.Group();
  frameAssembly.position.set(0, outerH / 2 + 0.16, 0.08);
  frameAssembly.rotation.x = -0.11;
  group.add(frameAssembly);

  // Backing board
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(outerW - 0.06, outerH - 0.06, 0.035),
    mats.walnut,
  );
  backing.position.z = -0.025;
  backing.castShadow = true;
  frameAssembly.add(backing);

  // Cream archival mat board
  const matBoard = new THREE.Mesh(
    new THREE.BoxGeometry(innerW + matBorder * 2, innerH + matBorder * 2, 0.022),
    mats.creamPaper,
  );
  matBoard.position.z = 0.002;
  matBoard.receiveShadow = true;
  frameAssembly.add(matBoard);

  // Inner brushed-brass fillet border
  const filletT = 0.028;
  const filletMat = mats.brass;
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(innerW + filletT * 2, filletT, 0.025), filletMat);
  fTop.position.set(0, innerH / 2 + filletT / 2, 0.012);
  const fBot = fTop.clone();
  fBot.position.y = -innerH / 2 - filletT / 2;
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(filletT, innerH, 0.025), filletMat);
  fLeft.position.set(-innerW / 2 - filletT / 2, 0, 0.012);
  const fRight = fLeft.clone();
  fRight.position.x = innerW / 2 + filletT / 2;
  frameAssembly.add(fTop, fBot, fLeft, fRight);

  // Real portrait photo surface (warm ivory placeholder until texture finishes decoding)
  const photoMat = new THREE.MeshStandardMaterial({
    color: photoTexture ? 0xffffff : 0xebe0d0,
    map: photoTexture,
    roughness: 0.5,
    metalness: 0.02,
  });
  const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), photoMat);
  photoMesh.position.z = 0.02;
  frameAssembly.add(photoMesh);

  // Outer mitered walnut & brass rails
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(outerW, frameThick, frameDepth), mats.walnut);
  topBar.position.set(0, outerH / 2 - frameThick / 2, 0.028);
  topBar.castShadow = true;
  const botBar = topBar.clone();
  botBar.position.y = -outerH / 2 + frameThick / 2;
  const leftBar = new THREE.Mesh(
    new THREE.BoxGeometry(frameThick, outerH - frameThick * 2, frameDepth),
    mats.walnut,
  );
  leftBar.position.set(-outerW / 2 + frameThick / 2, 0, 0.028);
  leftBar.castShadow = true;
  const rightBar = leftBar.clone();
  rightBar.position.x = outerW / 2 - frameThick / 2;
  frameAssembly.add(topBar, botBar, leftBar, rightBar);

  // Outer brass pinstripe highlight
  const brassTop = new THREE.Mesh(new THREE.BoxGeometry(outerW + 0.02, 0.022, 0.025), mats.brass);
  brassTop.position.set(0, outerH / 2 + 0.004, 0.068);
  const brassBot = brassTop.clone();
  brassBot.position.y = -outerH / 2 - 0.004;
  frameAssembly.add(brassTop, brassBot);

  // Rear easel kickstand anchored cleanly BEHIND the backing board (never pierces front photo!)
  const legGeo = new THREE.CylinderGeometry(0.024, 0.028, 1.35, 10);
  const backLeg = new THREE.Mesh(legGeo, mats.brass);
  backLeg.position.set(0, 0.62, -0.56);
  backLeg.rotation.x = -0.36;
  backLeg.castShadow = true;
  group.add(backLeg);

  const frontCradle = new THREE.Mesh(new THREE.BoxGeometry(outerW * 0.72, 0.055, 0.14), mats.brass);
  frontCradle.position.set(0, 0.115, 0.25);
  group.add(frontCradle);

  if (withCandlesticks) {
    const leftC = makeCandlestick(0.95, mats, 0.3);
    leftC.group.position.set(-outerW / 2 - 0.48, 0, 0.18);
    group.add(leftC.group);
    leftC.handle.tipPosition.add(leftC.group.position);
    candles.push(leftC.handle);

    const rightC = makeCandlestick(0.72, mats, 2.1);
    rightC.group.position.set(outerW / 2 + 0.46, 0, 0.24);
    group.add(rightC.group);
    rightC.handle.tipPosition.add(rightC.group.position);
    candles.push(rightC.handle);
  }

  if (withRoseVase) {
    const vase = new THREE.Group();
    vase.position.set(outerW / 2 + 0.42, 0, 0.24);
    const vProfile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.24, 0.56),
      new THREE.Vector2(0.12, 0.74),
      new THREE.Vector2(0.16, 0.85),
    ];
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(vProfile, 24),
      new THREE.MeshStandardMaterial({ color: 0xf1e7db, roughness: 0.26, metalness: 0.04 }),
    );
    body.castShadow = true;
    vase.add(body);

    const roseA = makeRosebudGroup(0xd98f9e, 0x4b634b, 1.15);
    roseA.position.set(-0.06, 0.68, 0.02);
    roseA.rotation.z = 0.28;
    const roseB = makeRosebudGroup(0xead2d4, 0x4b634b, 0.95);
    roseB.position.set(0.07, 0.72, -0.04);
    roseB.rotation.z = -0.32;
    const roseC = makeRosebudGroup(0xaf5868, 0x4b634b, 0.85);
    roseC.position.set(0, 0.74, 0.06);
    roseC.rotation.x = 0.24;
    vase.add(roseA, roseB, roseC);

    group.add(vase);
  }

  return { group, candles, photoMat };
}

/** Chapter 5 station: four fanned keepsake memory cards on an heirloom brass-rimmed walnut tray. */
export function createMemoriesStation(
  notes: readonly string[],
  mats: SharedMaterials,
  anisotropy: number,
): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(4.2, 3.2, mats.contactShadow, 0.014));

  const tray = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.09, 2.55), mats.walnut);
  tray.position.y = 0.045;
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  const border = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.03, 2.62), mats.brass);
  border.position.y = 0.088;
  group.add(border);

  const offsets = [
    { x: -0.78, y: 0.14, z: -0.52, rotY: -0.11 },
    { x: 0.78, y: 0.16, z: -0.46, rotY: 0.09 },
    { x: -0.74, y: 0.15, z: 0.52, rotY: 0.08 },
    { x: 0.76, y: 0.18, z: 0.54, rotY: -0.07 },
  ];

  notes.slice(0, 4).forEach((note, idx) => {
    const tex = createMemoryNoteTexture(note, idx, anisotropy);
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      roughness: 0.85,
      metalness: 0.02,
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.03, 0.92), [
      mats.creamPaper,
      mats.creamPaper,
      cardMat,
      mats.creamPaper,
      mats.creamPaper,
      mats.creamPaper,
    ]);
    const o = offsets[idx];
    card.position.set(o.x, o.y, o.z);
    card.rotation.y = o.rotY;
    card.castShadow = true;
    card.receiveShadow = true;
    group.add(card);

    // Tiny brass paperclip weight on top corner
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.042, 16), mats.brass);
    pin.position.set(o.x + (idx % 2 === 0 ? -0.46 : 0.46), o.y + 0.025, o.z - 0.3);
    group.add(pin);
  });

  // Small sage ribbon tie resting in center
  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 10, 18), mats.sageRibbon);
  bowLeft.position.set(-0.08, 0.145, 0);
  bowLeft.rotation.x = Math.PI / 2 - 0.18;
  bowLeft.rotation.y = 0.4;
  const bowRight = bowLeft.clone();
  bowRight.position.x = 0.08;
  bowRight.rotation.y = -0.4;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), mats.sageRibbon);
  knot.position.set(0, 0.15, 0);
  group.add(bowLeft, bowRight, knot);

  return group;
}

/** Procedural 3D extruded "1" and "5" sculpted brass centerpiece numerals. */
export function makeNumeralOneShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.22, 0);
  s.lineTo(0.22, 0);
  s.lineTo(0.22, 0.1);
  s.lineTo(0.08, 0.12);
  s.lineTo(0.08, 0.96);
  s.lineTo(-0.06, 0.96);
  s.lineTo(-0.22, 0.78);
  s.lineTo(-0.15, 0.69);
  s.lineTo(-0.05, 0.78);
  s.lineTo(-0.05, 0.12);
  s.lineTo(-0.22, 0.1);
  s.closePath();
  return s;
}

export function makeNumeralFiveShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0.14);
  s.bezierCurveTo(-0.22, 0.02, -0.08, -0.02, 0.05, -0.02);
  s.bezierCurveTo(0.25, -0.02, 0.34, 0.12, 0.34, 0.32);
  s.bezierCurveTo(0.34, 0.52, 0.21, 0.63, 0.02, 0.63);
  s.bezierCurveTo(-0.04, 0.63, -0.08, 0.62, -0.11, 0.6);
  s.lineTo(-0.09, 0.83);
  s.lineTo(0.27, 0.83);
  s.lineTo(0.27, 0.96);
  s.lineTo(-0.21, 0.96);
  s.lineTo(-0.25, 0.5);
  s.lineTo(-0.12, 0.45);
  s.bezierCurveTo(-0.09, 0.49, -0.04, 0.51, 0.02, 0.51);
  s.bezierCurveTo(0.14, 0.51, 0.2, 0.43, 0.2, 0.31);
  s.bezierCurveTo(0.2, 0.18, 0.13, 0.1, 0.02, 0.1);
  s.bezierCurveTo(-0.07, 0.1, -0.11, 0.14, -0.13, 0.2);
  s.closePath();
  return s;
}

export interface BirthdayStationHandles {
  group: THREE.Group;
  candles: CandleHandle[];
  cakeGroup: THREE.Group;
}

/** Chapter 6 hero: sculpted gold-foil "15" plinth centerpiece and two-tier birthday cake with lit candles. */
export function createBirthdayStation(mats: SharedMaterials): BirthdayStationHandles {
  const group = new THREE.Group();
  const candles: CandleHandle[] = [];

  group.add(createContactShadow(4.4, 3.2, mats.contactShadow, 0.014));

  // Rear stepped plinth holding the sculpted "15" numerals (left-back so cake never hides the 5)
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(-0.78, 0, -0.58);

  const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.34, 0.72), mats.walnut);
  plinthBase.position.y = 0.17;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  plinthGroup.add(plinthBase);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.58), mats.brass);
  plinthCap.position.y = 0.37;
  plinthGroup.add(plinthCap);

  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 4,
    curveSegments: 16,
  };

  const oneMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeNumeralOneShape(), extrudeOpts),
    mats.roseGold,
  );
  oneMesh.scale.set(1.42, 1.42, 1);
  oneMesh.position.set(-0.46, 0.4, -0.08);
  oneMesh.castShadow = true;
  plinthGroup.add(oneMesh);

  const fiveMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeNumeralFiveShape(), extrudeOpts),
    mats.brass,
  );
  fiveMesh.scale.set(1.42, 1.42, 1);
  fiveMesh.position.set(0.32, 0.4, -0.08);
  fiveMesh.castShadow = true;
  plinthGroup.add(fiveMesh);

  group.add(plinthGroup);

  // Foreground two-tier heirloom birthday cake placed cleanly right-front
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(1.18, 0, 0.52);
  cakeGroup.scale.setScalar(0.86);

  const standProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.55, 0),
    new THREE.Vector2(0.52, 0.045),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.12, 0.28),
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(0.95, 0.44),
    new THREE.Vector2(0.98, 0.48),
    new THREE.Vector2(0.92, 0.5),
    new THREE.Vector2(0.001, 0.49),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 32), mats.brass);
  stand.castShadow = true;
  stand.receiveShadow = true;
  cakeGroup.add(stand);

  // Lower ivory tier
  const lowerTier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.78, 0.52, 32),
    mats.ivoryFrosting,
  );
  lowerTier.position.y = 0.76;
  lowerTier.castShadow = true;
  lowerTier.receiveShadow = true;
  cakeGroup.add(lowerTier);

  // Scalloped burgundy satin ribbon band + pearl ring
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.785, 0.785, 0.08, 32),
    mats.roseRibbon,
  );
  band.position.y = 0.55;
  cakeGroup.add(band);

  const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.032, 10, 32), mats.ivoryFrosting);
  lowerRim.rotation.x = Math.PI / 2;
  lowerRim.position.y = 1.01;
  cakeGroup.add(lowerRim);

  // Upper tier
  const upperTier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.52, 0.42, 28),
    mats.ivoryFrosting,
  );
  upperTier.position.y = 1.22;
  upperTier.castShadow = true;
  upperTier.receiveShadow = true;
  cakeGroup.add(upperTier);

  const upperBead = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.025, 10, 28), mats.roseGold);
  upperBead.rotation.x = Math.PI / 2;
  upperBead.position.y = 1.02;
  cakeGroup.add(upperBead);

  // Two small rosebuds resting on top cake shoulder
  const cakeRose1 = makeRosebudGroup(0xd18a96, 0x4b634b, 0.58);
  cakeRose1.position.set(-0.34, 1.38, 0.16);
  cakeRose1.scale.y = 0.55;
  cakeGroup.add(cakeRose1);

  const cakeRose2 = makeRosebudGroup(0xe4b8bc, 0x4b634b, 0.48);
  cakeRose2.position.set(0.32, 1.38, 0.18);
  cakeRose2.scale.y = 0.55;
  cakeGroup.add(cakeRose2);

  // 5 slender taper birthday candles in gentle arc
  const candleTopY = 1.43;
  const candleMat = new THREE.MeshStandardMaterial({ color: 0xf4d4d8, roughness: 0.58, metalness: 0.02 });
  for (let i = 0; i < 5; i += 1) {
    const angle = ((i - 2) / 2.2) * 1.15;
    const cx = Math.sin(angle) * 0.25;
    const cz = -Math.cos(angle) * 0.14;
    const ch = 0.34 + (i % 2 === 0 ? 0.05 : 0);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, ch, 12), candleMat);
    stick.position.set(cx, candleTopY + ch / 2, cz);
    stick.castShadow = true;
    cakeGroup.add(stick);

    const flameGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.024, 0.025),
        new THREE.Vector2(0.018, 0.068),
        new THREE.Vector2(0.001, 0.125),
      ],
      10,
    );
    const flame = new THREE.Mesh(flameGeo, mats.flame);
    flame.position.set(cx, candleTopY + ch + 0.02, cz);
    cakeGroup.add(flame);

    candles.push({
      flame,
      baseScaleY: 1,
      phase: i * 1.37,
      tipPosition: new THREE.Vector3(cx + 0.28, candleTopY + ch + 0.08, cz + 0.56),
    });
  }

  group.add(cakeGroup);

  return { group, candles, cakeGroup };
}

export function createSilkBalloon(
  colorHex: number,
  radius: number,
  heightScale: number,
  stringLen: number,
): THREE.Group {
  const group = new THREE.Group();

  const points = [
    new THREE.Vector2(0.001, -radius * 1.05),
    new THREE.Vector2(radius * 0.22, -radius * 0.92),
    new THREE.Vector2(radius * 0.65, -radius * 0.45),
    new THREE.Vector2(radius * 0.96, radius * 0.05),
    new THREE.Vector2(radius, radius * 0.35),
    new THREE.Vector2(radius * 0.72, radius * 0.85),
    new THREE.Vector2(radius * 0.32, radius * 1.06),
    new THREE.Vector2(0.001, radius * 1.12),
  ];
  const bodyGeo = new THREE.LatheGeometry(points, 22);
  bodyGeo.scale(1, heightScale, 1);

  const balloonMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
  const body = new THREE.Mesh(bodyGeo, balloonMat);
  body.castShadow = true;
  group.add(body);

  // Knot
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.058, 10), balloonMat);
  knot.position.y = -radius * heightScale * 1.08;
  knot.rotation.x = Math.PI;
  group.add(knot);

  // Gently curving satin ribbon string
  const stringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -radius * heightScale * 1.1, 0),
    new THREE.Vector3(0.05, -radius * heightScale - stringLen * 0.35, 0.02),
    new THREE.Vector3(-0.04, -radius * heightScale - stringLen * 0.72, -0.02),
    new THREE.Vector3(0.02, -radius * heightScale - stringLen, 0),
  ]);
  const stringMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stringCurve, 14, 0.006, 5, false),
    new THREE.MeshStandardMaterial({ color: 0xc8b28c, roughness: 0.5, metalness: 0.35 }),
  );
  group.add(stringMesh);

  return group;
}

export function createSharedMaterials(anisotropy: number): SharedMaterials {
  const paperTex = createLinenPaperTextures(anisotropy, '#f2e8d7');
  const walnutTex = createWalnutTextures(anisotropy);
  const shadowTex = createContactShadowTexture();

  const brass = new THREE.MeshStandardMaterial({
    color: 0xcda96c,
    roughness: 0.24,
    metalness: 0.9,
  });
  const roseGold = new THREE.MeshStandardMaterial({
    color: 0xd49c92,
    roughness: 0.26,
    metalness: 0.88,
  });
  const walnut = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: walnutTex.color,
    bumpMap: walnutTex.bump,
    bumpScale: 0.015,
    roughnessMap: walnutTex.roughness,
    roughness: 0.65,
    metalness: 0.04,
  });
  const burgundyWax = new THREE.MeshStandardMaterial({
    color: 0x863240,
    roughness: 0.42,
    metalness: 0.08,
  });
  const creamPaper = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: paperTex.color,
    bumpMap: paperTex.bump,
    bumpScale: 0.008,
    roughness: 0.9,
    metalness: 0.01,
  });
  const ivoryFrosting = new THREE.MeshStandardMaterial({
    color: 0xf7eee0,
    roughness: 0.78,
    metalness: 0.01,
  });
  const sageRibbon = new THREE.MeshStandardMaterial({
    color: 0x6f928d,
    roughness: 0.52,
    metalness: 0.08,
  });
  const roseRibbon = new THREE.MeshStandardMaterial({
    color: 0x994a58,
    roughness: 0.48,
    metalness: 0.1,
  });
  const flame = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
  });
  const contactShadow = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: shadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  return {
    brass,
    roseGold,
    walnut,
    burgundyWax,
    creamPaper,
    ivoryFrosting,
    sageRibbon,
    roseRibbon,
    flame,
    contactShadow,
    dispose: () => {
      paperTex.color.dispose();
      paperTex.bump.dispose();
      walnutTex.color.dispose();
      walnutTex.bump.dispose();
      walnutTex.roughness.dispose();
      shadowTex.dispose();
      brass.dispose();
      roseGold.dispose();
      walnut.dispose();
      burgundyWax.dispose();
      creamPaper.dispose();
      ivoryFrosting.dispose();
      sageRibbon.dispose();
      roseRibbon.dispose();
      flame.dispose();
      contactShadow.dispose();
    },
  };
}
