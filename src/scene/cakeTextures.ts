import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Wraps around the lower blush-velvet tier with glossy rose-strawberry drip icing.
 * Front center sits around u = 0.5 (CylinderGeometry thetaStart = 0 puts u=0.5 facing +Z).
 */
export function createLowerTierTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 384);
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#fae4e2');
  bg.addColorStop(0.55, '#f2cccb');
  bg.addColorStop(1, '#e1b0b2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 384);

  // Subtle frosting spatula texture lines
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  for (let y = 120; y < 350; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(280, y - 6, 720, y + 8, 1024, y);
    ctx.stroke();
  }

  // Glossy scalloped rose-strawberry drip glaze across the top rim
  const dripGrad = ctx.createLinearGradient(0, 0, 0, 128);
  dripGrad.addColorStop(0, '#dc6f80');
  dripGrad.addColorStop(1, '#b64a5d');
  ctx.fillStyle = dripGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, 54);
  const dripCount = 16;
  const step = 1024 / dripCount;
  for (let i = dripCount; i > 0; i -= 1) {
    const xEnd = (i - 1) * step;
    const xMid = xEnd + step * 0.5;
    const depth = 64 + ((i * 29) % 52);
    ctx.quadraticCurveTo(xMid + step * 0.14, depth, xMid, depth + 8);
    ctx.quadraticCurveTo(xMid - step * 0.14, depth, xEnd, 48 + ((i * 11) % 12));
  }
  ctx.closePath();
  ctx.fill();

  // Subtle glossy highlight along drip rim
  ctx.strokeStyle = 'rgba(255, 224, 228, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(1024, 14);
  ctx.stroke();

  return finalizeTexture(canvas, maxAniso);
}

/**
 * Wraps around the upper cream-ivory tier with brushed champagne-gold drip icing
 * and crisp "HAPPY 15TH" lettering centered at the front (+Z).
 */
export function createUpperTierTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 384);
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#fffbf5');
  bg.addColorStop(0.65, '#f6e8da');
  bg.addColorStop(1, '#ebd4c2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 384);

  // Soft gold-caramel drip glaze
  const dripGrad = ctx.createLinearGradient(0, 0, 0, 120);
  dripGrad.addColorStop(0, '#ebd0a6');
  dripGrad.addColorStop(1, '#c89b66');
  ctx.fillStyle = dripGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, 52);
  const dripCount = 12;
  const step = 1024 / dripCount;
  for (let i = dripCount; i > 0; i -= 1) {
    const xEnd = (i - 1) * step;
    const xMid = xEnd + step * 0.5;
    const depth = 62 + ((i * 23) % 44);
    ctx.quadraticCurveTo(xMid + step * 0.14, depth, xMid, depth + 6);
    ctx.quadraticCurveTo(xMid - step * 0.14, depth, xEnd, 46 + ((i * 13) % 10));
  }
  ctx.closePath();
  ctx.fill();

  // Centered front text ("HAPPY 15TH") at u=0.5 (x=512)
  ctx.fillStyle = '#92554e';
  ctx.font = '600 42px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HAPPY 15TH', 512, 244);

  return finalizeTexture(canvas, maxAniso);
}

/**
 * Curved cream icing plaque mounted cleanly across the lower tier front reading "Nandini".
 */
export function createNamePlaqueTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(640, 220);
  ctx.clearRect(0, 0, 640, 220);

  // Rounded pill icing plaque
  const pad = 16;
  const w = 640 - pad * 2;
  const h = 220 - pad * 2;
  const r = h / 2;

  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.arc(pad + w - r, pad + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pad + r, pad + h);
  ctx.arc(pad + r, pad + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();

  const fill = ctx.createLinearGradient(0, pad, 0, pad + h);
  fill.addColorStop(0, '#fffdf9');
  fill.addColorStop(1, '#f4e6d8');
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#cfa36e';
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.9)';
  ctx.stroke();

  // Nandini cursive-serif piping
  ctx.fillStyle = '#923648';
  ctx.font = 'italic 600 108px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Nandini', 320, 118);

  return finalizeTexture(canvas, maxAniso);
}

/**
 * Rich velvet-pink, raspberry jam & vanilla buttercream sponge layer texture for the cake's cut cross-section.
 */
export function createSpongeTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const spongeGrad = ctx.createLinearGradient(0, 0, 0, 256);
  spongeGrad.addColorStop(0, '#a84457');
  spongeGrad.addColorStop(0.5, '#923547');
  spongeGrad.addColorStop(1, '#7f2c3c');
  ctx.fillStyle = spongeGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Authentic airy baked crumb pores & highlights
  for (let i = 0; i < 620; i += 1) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(54, 14, 24, 0.28)'
        : i % 3 === 1
          ? 'rgba(240, 175, 185, 0.18)'
          : 'rgba(130, 38, 56, 0.22)';
    ctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 2));
  }

  // Two generous vanilla buttercream filling bands with thin ruby berry jam lines
  ctx.fillStyle = '#fff5ea';
  ctx.fillRect(0, 72, 256, 28);
  ctx.fillRect(0, 160, 256, 28);
  ctx.fillStyle = 'rgba(232, 210, 188, 0.65)';
  ctx.fillRect(0, 96, 256, 4);
  ctx.fillRect(0, 184, 256, 4);

  // Glossy deep-ruby raspberry jam ribbon right under buttercream
  ctx.fillStyle = '#6d1c30';
  ctx.fillRect(0, 66, 256, 7);
  ctx.fillRect(0, 154, 256, 7);
  ctx.fillStyle = '#c84862';
  ctx.fillRect(0, 68, 256, 2);
  ctx.fillRect(0, 156, 256, 2);

  // Soft ivory buttercream top cap
  ctx.fillStyle = '#fffaf3';
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillStyle = 'rgba(230, 208, 190, 0.55)';
  ctx.fillRect(0, 18, 256, 3);

  return finalizeTexture(canvas, maxAniso);
}

/**
 * Procedural grayscale spatula-swirled buttercream bump map for realistic frosting relief.
 */
export function createFrostingBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);

  // Soft horizontal palette-knife frosting ridges
  for (let y = 0; y < 256; y += 10) {
    const shade = 112 + Math.round(Math.sin(y * 0.24) * 28);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      140,
      y + Math.sin(y * 0.13) * 4,
      360,
      y - Math.cos(y * 0.17) * 4,
      512,
      y,
    );
    ctx.stroke();
  }

  // Fine whipped cream micro-pores
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 256;
    const v = i % 2 === 0 ? 152 : 96;
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Candy-striped birthday candle texture.
 */
export function createCandleTexture(baseHex: string, stripeHex: string, maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 14;
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  return finalizeTexture(canvas, maxAniso);
}
