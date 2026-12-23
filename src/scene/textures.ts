import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface WoodTextureSet {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

export function createWalnutTextures(anisotropy: number): WoodTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);
  const [rCanvas, rCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#47342b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const wave =
      Math.sin((y / size) * Math.PI * 16) * 0.45 +
      Math.sin((y / size) * Math.PI * 42 + 1.3) * 0.28 +
      Math.cos((y / size) * Math.PI * 8 + 0.4) * 0.27;
    const tone = Math.round(wave * 14);
    const rr = Math.min(255, Math.max(0, 74 + tone));
    const gg = Math.min(255, Math.max(0, 53 + Math.round(tone * 0.72)));
    const bb = Math.min(255, Math.max(0, 44 + Math.round(tone * 0.58)));
    cCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
    cCtx.fillRect(0, y, size, 1);

    const bVal = Math.min(255, Math.max(0, 128 + tone * 2));
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 1);

    const rVal = Math.min(255, Math.max(0, 165 - tone * 2));
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, size, 1);
  }

  // Subtle horizontal pore flecks
  for (let i = 0; i < 650; i += 1) {
    const x = (i * 197) % size;
    const y = (i * 313) % size;
    const len = 18 + (i % 48);
    cCtx.fillStyle = i % 3 === 0 ? 'rgba(32,20,16,0.22)' : 'rgba(110,82,66,0.16)';
    cCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = 'rgba(60,60,60,0.32)';
    bCtx.fillRect(x, y, len, 1);
  }

  return {
    color: configureTexture(cCanvas, anisotropy, true, 4, 4),
    bump: configureTexture(bCanvas, anisotropy, false, 4, 4),
    roughness: configureTexture(rCanvas, anisotropy, false, 4, 4),
  };
}

export interface PaperTextureSet {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}

export function createLinenPaperTextures(anisotropy: number, baseHex = '#f2e9da'): PaperTextureSet {
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine woven cotton-rag cross-hatch
  for (let i = 0; i < size; i += 3) {
    cCtx.fillStyle = i % 6 === 0 ? 'rgba(128,104,84,0.045)' : 'rgba(255,250,242,0.06)';
    cCtx.fillRect(0, i, size, 1);
    cCtx.fillRect(i, 0, 1, size);

    bCtx.fillStyle = i % 6 === 0 ? '#747474' : '#8c8c8c';
    bCtx.fillRect(0, i, size, 1);
    bCtx.fillRect(i, 0, 1, size);
  }

  // Organic cotton speckles
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 151) % size;
    const y = (i * 227) % size;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(108,85,68,0.07)' : 'rgba(255,255,255,0.08)';
    cCtx.fillRect(x, y, 2, 1);
  }

  return {
    color: configureTexture(cCanvas, anisotropy, true, 1, 1),
    bump: configureTexture(bCanvas, anisotropy, false, 1, 1),
  };
}

export function createWaxSealMonogramTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#7c2e3b';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Radial shaded wax pool
  const grad = ctx.createRadialGradient(cx - 18, cy - 22, 12, cx, cy, 118);
  grad.addColorStop(0, '#9e4351');
  grad.addColorStop(0.65, '#7c2e3b');
  grad.addColorStop(1, '#4f1b24');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Inner embossed gold-dusted ring
  ctx.strokeStyle = 'rgba(232, 200, 145, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 200, 145, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();

  // Embossed serif N
  ctx.fillStyle = 'rgba(246, 224, 182, 0.9)';
  ctx.font = '600 94px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy + 5);

  return configureTexture(canvas, anisotropy, true);
}

export function createLetterCardTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#f5efe2';
  ctx.fillRect(0, 0, w, h);

  // Subtle gilt hairline border
  ctx.strokeStyle = '#c4a873';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = 'rgba(130, 82, 92, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  // Header
  ctx.fillStyle = '#8b4250';
  ctx.font = '500 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('24 DECEMBER  ·  FOR NANDINI', w / 2, 78);

  // Title
  ctx.fillStyle = '#2d2526';
  ctx.font = 'italic 54px Georgia, serif';
  ctx.fillText('mi amor,', w / 2, 152);

  // Hairline rule
  ctx.strokeStyle = 'rgba(139, 66, 80, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(156, 180);
  ctx.lineTo(w - 156, 180);
  ctx.stroke();

  // Gentle handwritten-style prose blocks (readable at close-up angle)
  ctx.fillStyle = '#473d3d';
  ctx.font = '400 21px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = [
    'I am not always the best at',
    'saying everything I feel out',
    'loud. So I wanted to put it',
    'all down here instead.',
    '',
    'A quiet place to remind you',
    'exactly how much you mean',
    'to me — on your fifteenth',
    'birthday, and long after.',
  ];
  let y = 238;
  for (const line of lines) {
    ctx.fillText(line, 66, y);
    y += 32;
  }

  // Monogram footer
  ctx.fillStyle = '#8b4250';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('always, Manish', w - 68, h - 66);

  return configureTexture(canvas, anisotropy, true);
}

export function createEnvelopeStampTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#f2e8d7';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(160, 128, 86, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.fillStyle = '#7e3a46';
  ctx.font = 'italic 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('For Nandini', w / 2, h - 78);

  ctx.fillStyle = '#7c6b60';
  ctx.font = '500 16px monospace';
  ctx.fillText('24 · 12', w / 2, h - 46);

  return configureTexture(canvas, anisotropy, true);
}

export function createMemoryNoteTexture(
  note: string,
  index: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const w = 384;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  const tints = ['#f6f0e4', '#f1e7dd', '#ede5db', '#f5ede0'];
  ctx.fillStyle = tints[index % tints.length];
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 114, 78, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // Subtle top index numeral
  ctx.fillStyle = '#8b4250';
  ctx.font = '500 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`0${index + 1}`, 34, 52);

  // Wrap note text cleanly
  ctx.fillStyle = '#2d2424';
  ctx.font = 'italic 26px Georgia, serif';
  const words = note.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > w - 68) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  let y = 104;
  for (const line of lines.slice(0, 4)) {
    ctx.fillText(line, 34, y);
    y += 36;
  }

  return configureTexture(canvas, anisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 11, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 12, 11, 0.22)');
  grad.addColorStop(1, 'rgba(18, 12, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 200, 1)');
  grad.addColorStop(0.4, 'rgba(255, 210, 150, 0.45)');
  grad.addColorStop(1, 'rgba(255, 190, 130, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
