export type LightingMood = 'linen' | 'candlelight' | 'twilight';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface ChapterDefinition {
  id: string;
  index: number;
  navLabel: string;
  eyebrow: string;
  title: string;
  body: string;
  secondaryBody?: string;
  caption?: string;
  signatureLead?: string;
  signatureName?: string;
  nextLabel: string;
  isDark: boolean;
  defaultMood: LightingMood;
  textSide: 'left' | 'right';
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  mobileCameraPos: Vec3Tuple;
  mobileCameraTarget: Vec3Tuple;
  memoryNotes?: readonly string[];
}

export interface MoodPalette {
  id: LightingMood;
  label: string;
  backgroundHex: number;
  fogHex: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  candleIntensity: number;
  exposure: number;
  isDark: boolean;
}

export const LIGHTING_MOODS: Record<LightingMood, MoodPalette> = {
  linen: {
    id: 'linen',
    label: 'Warm Linen',
    backgroundHex: 0xe6dccd,
    fogHex: 0xe6dccd,
    fogDensity: 0.042,
    keyColor: 0xfff0d6,
    keyIntensity: 2.15,
    hemiSky: 0xdbe6f2,
    hemiGround: 0x7d614a,
    hemiIntensity: 1.0,
    rimColor: 0xf4c9b8,
    rimIntensity: 0.85,
    candleIntensity: 0.9,
    exposure: 1.04,
    isDark: false,
  },
  candlelight: {
    id: 'candlelight',
    label: 'Candlelight',
    backgroundHex: 0x1d1416,
    fogHex: 0x1d1416,
    fogDensity: 0.056,
    keyColor: 0xffc688,
    keyIntensity: 1.45,
    hemiSky: 0x5c4c5d,
    hemiGround: 0x2a1a16,
    hemiIntensity: 0.58,
    rimColor: 0xff9b78,
    rimIntensity: 1.15,
    candleIntensity: 4.5,
    exposure: 1.06,
    isDark: true,
  },
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    backgroundHex: 0x151b26,
    fogHex: 0x151b26,
    fogDensity: 0.058,
    keyColor: 0xe6efff,
    keyIntensity: 1.55,
    hemiSky: 0x546e96,
    hemiGround: 0x1d1a22,
    hemiIntensity: 0.65,
    rimColor: 0xd8a89d,
    rimIntensity: 1.2,
    candleIntensity: 2.5,
    exposure: 1.08,
    isDark: true,
  },
};

export const CHAPTERS: readonly ChapterDefinition[] = [
  {
    id: 'opening',
    index: 0,
    navLabel: 'Opening',
    eyebrow: 'To my favorite person · 24 December',
    title: 'For You.',
    body: 'A few things I’ve been holding in my heart.',
    caption: 'Drag gently to look around, or step through each chapter at your own pace.',
    nextLabel: 'Open the letter',
    isDark: false,
    defaultMood: 'linen',
    textSide: 'left',
    cameraPos: { x: -1.15, y: 2.38, z: 4.25 },
    cameraTarget: { x: -0.45, y: 0.52, z: -0.15 },
    mobileCameraPos: { x: 0.0, y: 2.85, z: 5.7 },
    mobileCameraTarget: { x: 0.0, y: 0.42, z: -0.15 },
  },
  {
    id: 'letter',
    index: 1,
    navLabel: 'Letter',
    eyebrow: 'The first page',
    title: 'mi amor,',
    body: 'I am not always the best at saying everything I feel out loud. So I wanted to put it all down here instead. Just a quiet place to remind you exactly how much you mean to me.',
    secondaryBody:
      'Some of the best days are made from little things: a laugh that lasts longer than expected, a familiar song, or a quiet moment when everything feels right. I hope this next year brings you plenty of those bright moments, happy surprises, and reasons to celebrate yourself.',
    caption: 'Read this slowly.',
    nextLabel: 'Turn the page',
    isDark: false,
    defaultMood: 'linen',
    textSide: 'right',
    cameraPos: { x: -4.65, y: 2.75, z: 3.35 },
    cameraTarget: { x: -5.35, y: 0.25, z: -0.35 },
    mobileCameraPos: { x: -5.9, y: 3.45, z: 5.1 },
    mobileCameraTarget: { x: -5.9, y: 0.15, z: -0.35 },
  },
  {
    id: 'recognition',
    index: 2,
    navLabel: 'Truth',
    eyebrow: 'A simple truth',
    title: 'Somehow, it was always you.',
    body: '“No matter how many people I cross paths with, my eyes and heart will only ever look for you.”',
    secondaryBody: 'You didn’t just walk into my life — you became the best part of it.',
    nextLabel: 'Keep going',
    isDark: true,
    defaultMood: 'twilight',
    textSide: 'left',
    cameraPos: { x: -1.15, y: 1.98, z: -0.85 },
    cameraTarget: { x: -0.45, y: 1.38, z: -5.8 },
    mobileCameraPos: { x: 0.0, y: 2.15, z: 0.25 },
    mobileCameraTarget: { x: 0.0, y: 1.3, z: -5.8 },
  },
  {
    id: 'portrait',
    index: 3,
    navLabel: 'Smile',
    eyebrow: 'In simple words',
    title: 'One smile from you changes everything.',
    body: 'No matter how chaotic my day gets, just thinking of you brings me instant peace.',
    nextLabel: 'A few details',
    isDark: false,
    defaultMood: 'linen',
    textSide: 'right',
    cameraPos: { x: 6.45, y: 2.02, z: 2.65 },
    cameraTarget: { x: 7.18, y: 1.36, z: -2.7 },
    mobileCameraPos: { x: 5.75, y: 2.25, z: 3.4 },
    mobileCameraTarget: { x: 5.75, y: 1.85, z: -2.7 },
  },
  {
    id: 'memories',
    index: 4,
    navLabel: 'Keepsakes',
    eyebrow: 'A few things to keep',
    title: 'Little things I hope you remember.',
    body: 'Small truths, pressed between the pages for later.',
    memoryNotes: [
      'Your smile makes even an ordinary day feel special.',
      'I love the warmth you bring to the people around you.',
      'You deserve the same kindness you give everyone else.',
      'I’m grateful for every laugh, every conversation, every little moment with you.',
    ],
    nextLabel: 'The last page',
    isDark: false,
    defaultMood: 'linen',
    textSide: 'left',
    cameraPos: { x: 3.05, y: 2.95, z: 6.05 },
    cameraTarget: { x: 3.95, y: 0.28, z: 2.4 },
    mobileCameraPos: { x: 4.65, y: 3.55, z: 7.8 },
    mobileCameraTarget: { x: 4.65, y: 0.85, z: 2.4 },
  },
  {
    id: 'birthday',
    index: 5,
    navLabel: 'Birthday',
    eyebrow: 'To my favorite person · Turning 15',
    title: 'Happy birthday, Nandini.',
    body: 'I wish you the best of health, endless happiness, and all the success you deserve. May every dream you chase turn into reality. May you have lots of reasons to smile, and whatever you are wishing for, I hope it comes true.',
    signatureLead: 'with all my love,',
    signatureName: 'Manish',
    caption: 'Tap any floating balloon to pop it, or blow out the candles to make a wish.',
    nextLabel: 'Re-read',
    isDark: true,
    defaultMood: 'candlelight',
    textSide: 'left',
    cameraPos: { x: -1.75, y: 2.45, z: 14.35 },
    cameraTarget: { x: -0.55, y: 1.28, z: 9.2 },
    mobileCameraPos: { x: 0.15, y: 2.95, z: 19.2 },
    mobileCameraTarget: { x: 0.15, y: 2.15, z: 9.2 },
  },
];

export const TOTAL_CHAPTERS = CHAPTERS.length;

export function clampChapterIndex(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(TOTAL_CHAPTERS - 1, Math.round(index)));
}

export function stepChapterIndex(current: number, delta: number): number {
  return clampChapterIndex(current + delta);
}

export function formatChapterCounter(index: number): string {
  const safe = clampChapterIndex(index) + 1;
  return `${String(safe).padStart(2, '0')} / ${String(TOTAL_CHAPTERS).padStart(2, '0')}`;
}

export function parseInitialChapter(search: string): number {
  const params = new URLSearchParams(search);
  const rawChapter = params.get('chapter');
  if (rawChapter !== null) {
    const parsed = Number(rawChapter);
    if (Number.isFinite(parsed)) {
      return clampChapterIndex(parsed);
    }
  }
  if (params.get('autostart') === '1') {
    return 1;
  }
  return 0;
}

export function isValidLightingMood(value: string | null): value is LightingMood {
  return value === 'linen' || value === 'candlelight' || value === 'twilight';
}
