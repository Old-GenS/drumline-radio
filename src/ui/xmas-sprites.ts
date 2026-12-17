/**
 * The holiday scene's sprites: small pictures drawn once and then stamped every frame, which is
 * much cheaper than drawing gradients and canvas shadows per note (Firefox on Windows was slow with
 * those). The bulb, bauble, bell, star and snowflake are Krea paintings cut out by
 * tools/xmas-sprites.mjs into public/xmas/sprites/; the coloured versions and the soft glows are
 * made here, once, when they are first asked for.
 */
export type SpriteName = 'bulb' | 'bauble' | 'bell' | 'star' | 'snowflake';

const NAMES: SpriteName[] = ['bulb', 'bauble', 'bell', 'star', 'snowflake'];

export type SpriteImage = HTMLCanvasElement | HTMLImageElement;

export interface Sprites {
  /** The plain sprite, or null until it has loaded. */
  get(name: SpriteName): HTMLImageElement | null;
  /** The sprite coloured by multiplying with `colour` (its white glass takes the colour). */
  tinted(name: SpriteName, colour: string): SpriteImage | null;
  /** The sprite in grey, for the silver bells. */
  silver(name: SpriteName): SpriteImage | null;
  /** A soft round glow in `colour`, fading to nothing at the edge; draw it with 'lighter'. */
  glow(colour: string): HTMLCanvasElement;
  /** A soft white dot, for the falling snow. */
  dot(): HTMLCanvasElement;
}

export function loadSprites(base: string): Sprites {
  const images = new Map<SpriteName, HTMLImageElement>();
  const cache = new Map<string, SpriteImage>();
  for (const name of NAMES) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => images.set(name, image);
    image.src = `${base}xmas/sprites/${name}.png`;
  }

  function canvasFor(image: HTMLImageElement): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0);
    return [canvas, ctx];
  }

  /** Recolours a loaded sprite with a blend mode, keeping its own outline. */
  function recolour(name: SpriteName, key: string, mode: GlobalCompositeOperation, colour: string): SpriteImage | null {
    const cached = cache.get(key);
    if (cached) return cached;
    const image = images.get(name);
    if (!image) return null;
    const made = canvasFor(image);
    if (!made) return image;
    const [canvas, ctx] = made;
    ctx.globalCompositeOperation = mode;
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(image, 0, 0);
    cache.set(key, canvas);
    return canvas;
  }

  return {
    get: (name) => images.get(name) ?? null,
    tinted: (name, colour) => recolour(name, `${name}:${colour}`, 'multiply', colour),
    silver: (name) => recolour(name, `${name}:silver`, 'saturation', '#808080'),
    glow(colour) {
      const key = `glow:${colour}`;
      const cached = cache.get(key);
      if (cached instanceof HTMLCanvasElement) return cached;
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, withAlpha(colour, 0.7));
        gradient.addColorStop(0.35, withAlpha(colour, 0.28));
        gradient.addColorStop(1, withAlpha(colour, 0));
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
      }
      cache.set(key, canvas);
      return canvas;
    },
    dot() {
      const cached = cache.get('dot');
      if (cached instanceof HTMLCanvasElement) return cached;
      const size = 16;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.55, 'rgba(255,255,255,0.9)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
      }
      cache.set('dot', canvas);
      return canvas;
    },
  };
}

/** `#rrggbb` as `rgba(r,g,b,alpha)`. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
