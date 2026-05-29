/**
 * okcolor — a tiny, zero-dependency color toolkit with modern OKLab/OKLCH
 * color science and WCAG accessibility built in.
 *
 * Parse hex / rgb / hsl / oklch / named colors, convert between spaces,
 * manipulate perceptually (lighten/mix in OKLab, not naive sRGB), and check
 * contrast for accessibility — all in ~3 KB.
 */

import { NAMED_COLORS } from "./named.js";

export interface RGBA {
  r: number; // 0–255
  g: number; // 0–255
  b: number; // 0–255
  a: number; // 0–1
}

export interface OKLCH {
  l: number; // 0–1 (perceptual lightness)
  c: number; // chroma, ≥ 0
  h: number; // hue, 0–360
  a: number; // alpha 0–1
}

export type ColorInput = string | RGBA | Color;

const clamp = (n: number, lo: number, hi: number): number => (n < lo ? lo : n > hi ? hi : n);
const round = (n: number, p = 0): number => {
  const f = 10 ** p;
  return Math.round(n * f) / f;
};

// ---------------------------------------------------------------------------
// sRGB ↔ linear, HSL, OKLab/OKLCH
// ---------------------------------------------------------------------------

function srgbToLinear(c: number): number {
  // c in 0–1
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function rgbToOklab(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r / 255);
  const lg = srgbToLinear(g / 255);
  const lb = srgbToLinear(b / 255);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return [
    0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  ];
}

function oklabToRgb(L: number, A: number, B: number): [number, number, number] {
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.291485548 * B;

  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;

  const lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return [
    clamp(linearToSrgb(lr), 0, 1) * 255,
    clamp(linearToSrgb(lg), 0, 1) * 255,
    clamp(linearToSrgb(lb), 0, 1) * 255,
  ];
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

function parseHex(hex: string): RGBA | null {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) {
    h = h
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (h.length !== 6 && h.length !== 8) return null;
  if (!/^[0-9a-fA-F]+$/.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

function numbers(str: string): number[] {
  return (str.match(/-?[\d.]+%?/g) ?? []).map((tok) =>
    tok.endsWith("%") ? parseFloat(tok) : parseFloat(tok),
  );
}

function rawTokens(str: string): { value: number; pct: boolean }[] {
  return (str.match(/-?[\d.]+%?/g) ?? []).map((tok) => ({
    value: parseFloat(tok),
    pct: tok.endsWith("%"),
  }));
}

function parseString(input: string): RGBA {
  const str = input.trim();
  const lower = str.toLowerCase();

  if (NAMED_COLORS[lower]) return parseHex(NAMED_COLORS[lower] as string) as RGBA;

  if (str.startsWith("#")) {
    const rgba = parseHex(str);
    if (!rgba) throw new TypeError(`okcolor: invalid hex color "${input}"`);
    return rgba;
  }

  if (lower.startsWith("rgb")) {
    const t = rawTokens(str);
    if (t.length < 3) throw new TypeError(`okcolor: invalid rgb color "${input}"`);
    const conv = (x: { value: number; pct: boolean }) => (x.pct ? (x.value / 100) * 255 : x.value);
    const r = conv(t[0] as { value: number; pct: boolean });
    const g = conv(t[1] as { value: number; pct: boolean });
    const b = conv(t[2] as { value: number; pct: boolean });
    const at = t[3];
    const a = at ? (at.pct ? at.value / 100 : at.value) : 1;
    return { r, g, b, a };
  }

  if (lower.startsWith("hsl")) {
    const n = numbers(str);
    if (n.length < 3) throw new TypeError(`okcolor: invalid hsl color "${input}"`);
    const [r, g, b] = hslToRgb(n[0] as number, n[1] as number, n[2] as number);
    const raw = rawTokens(str)[3];
    const a = raw ? (raw.pct ? raw.value / 100 : raw.value) : 1;
    return { r, g, b, a };
  }

  if (lower.startsWith("oklch")) {
    const t = rawTokens(str);
    if (t.length < 3) throw new TypeError(`okcolor: invalid oklch color "${input}"`);
    const lTok = t[0] as { value: number; pct: boolean };
    const L = lTok.pct ? lTok.value / 100 : lTok.value;
    const C = (t[1] as { value: number; pct: boolean }).value;
    const H = (t[2] as { value: number; pct: boolean }).value;
    const at = t[3];
    const a = at ? (at.pct ? at.value / 100 : at.value) : 1;
    return oklchToRgba({ l: L, c: C, h: H, a });
  }

  throw new TypeError(`okcolor: could not parse color "${input}"`);
}

function oklchToRgba(o: OKLCH): RGBA {
  const hr = (o.h * Math.PI) / 180;
  const A = o.c * Math.cos(hr);
  const B = o.c * Math.sin(hr);
  const [r, g, b] = oklabToRgb(o.l, A, B);
  return { r, g, b, a: o.a };
}

// ---------------------------------------------------------------------------
// Color class
// ---------------------------------------------------------------------------

/** An immutable color. Create with {@link color}. Every method returns a new `Color`. */
export class Color {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;

  constructor(rgba: RGBA) {
    this.r = clamp(rgba.r, 0, 255);
    this.g = clamp(rgba.g, 0, 255);
    this.b = clamp(rgba.b, 0, 255);
    this.a = clamp(rgba.a, 0, 1);
    Object.freeze(this);
  }

  // --- output ---
  get rgba(): RGBA {
    return { r: round(this.r), g: round(this.g), b: round(this.b), a: round(this.a, 3) };
  }

  toHex(): string {
    const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
    return `#${h(this.r)}${h(this.g)}${h(this.b)}`;
  }

  toHexa(): string {
    const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
    return `${this.toHex()}${h(this.a * 255)}`;
  }

  toRgbString(): string {
    const { r, g, b, a } = this.rgba;
    return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
  }

  toHsl(): { h: number; s: number; l: number; a: number } {
    const [h, s, l] = rgbToHsl(this.r, this.g, this.b);
    return { h: round(h), s: round(s), l: round(l), a: round(this.a, 3) };
  }

  toHslString(): string {
    const { h, s, l, a } = this.toHsl();
    return a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`;
  }

  toOklch(): OKLCH {
    const [L, A, B] = rgbToOklab(this.r, this.g, this.b);
    let h = (Math.atan2(B, A) * 180) / Math.PI;
    if (h < 0) h += 360;
    const c = Math.sqrt(A * A + B * B);
    return { l: round(L, 4), c: round(c, 4), h: round(h, 2), a: round(this.a, 3) };
  }

  toOklchString(): string {
    const { l, c, h, a } = this.toOklch();
    const base = `oklch(${l} ${c} ${h}`;
    return a < 1 ? `${base} / ${a})` : `${base})`;
  }

  toString(): string {
    return this.a < 1 ? this.toRgbString() : this.toHex();
  }

  // --- manipulation (perceptual, via OKLCH) ---
  private mapOklch(fn: (o: OKLCH) => OKLCH): Color {
    return new Color(oklchToRgba(fn(this.toOklch())));
  }

  /** Increase OKLCH lightness by `amount` (0–1, absolute). */
  lighten(amount = 0.1): Color {
    return this.mapOklch((o) => ({ ...o, l: clamp(o.l + amount, 0, 1) }));
  }
  /** Decrease OKLCH lightness by `amount` (0–1, absolute). */
  darken(amount = 0.1): Color {
    return this.lighten(-amount);
  }
  /** Scale chroma up by `amount` (fraction, e.g. 0.2 = +20%). */
  saturate(amount = 0.1): Color {
    return this.mapOklch((o) => ({ ...o, c: Math.max(0, o.c * (1 + amount)) }));
  }
  desaturate(amount = 0.1): Color {
    return this.saturate(-amount);
  }
  /** Rotate the hue by `degrees`. */
  rotate(degrees: number): Color {
    return this.mapOklch((o) => ({ ...o, h: o.h + degrees }));
  }
  /** Remove all chroma, preserving perceptual lightness. */
  grayscale(): Color {
    return this.mapOklch((o) => ({ ...o, c: 0 }));
  }
  /** Invert in sRGB space. */
  invert(): Color {
    return new Color({ r: 255 - this.r, g: 255 - this.g, b: 255 - this.b, a: this.a });
  }
  /** Set the alpha channel (0–1). */
  alpha(a: number): Color {
    return new Color({ r: this.r, g: this.g, b: this.b, a });
  }

  /**
   * Mix with another color. Default interpolation is in OKLab (perceptually
   * uniform — no muddy midpoints); pass `"srgb"` for naive channel mixing.
   *
   * @param weight fraction of `other` to blend in (0–1). Default `0.5`.
   */
  mix(other: ColorInput, weight = 0.5, mode: "oklab" | "srgb" = "oklab"): Color {
    const o = color(other);
    const t = clamp(weight, 0, 1);
    const a = this.a + (o.a - this.a) * t;
    if (mode === "srgb") {
      return new Color({
        r: this.r + (o.r - this.r) * t,
        g: this.g + (o.g - this.g) * t,
        b: this.b + (o.b - this.b) * t,
        a,
      });
    }
    const [l1, a1, b1] = rgbToOklab(this.r, this.g, this.b);
    const [l2, a2, b2] = rgbToOklab(o.r, o.g, o.b);
    const [r, g, b] = oklabToRgb(l1 + (l2 - l1) * t, a1 + (a2 - a1) * t, b1 + (b2 - b1) * t);
    return new Color({ r, g, b, a });
  }

  // --- accessibility (WCAG 2.1) ---
  /** WCAG relative luminance (0–1). */
  luminance(): number {
    const lr = srgbToLinear(this.r / 255);
    const lg = srgbToLinear(this.g / 255);
    const lb = srgbToLinear(this.b / 255);
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  }

  /** WCAG contrast ratio between this color and another (1–21). */
  contrast(other: ColorInput): number {
    const l1 = this.luminance();
    const l2 = color(other).luminance();
    const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
    return round((hi + 0.05) / (lo + 0.05), 2);
  }

  /**
   * Does this color meet a WCAG contrast level against `background`?
   * @param level `"AA"` (default) or `"AAA"`.
   * @param size `"normal"` (default) or `"large"` (≥18pt / 14pt bold).
   */
  isReadable(
    background: ColorInput,
    { level = "AA", size = "normal" }: { level?: "AA" | "AAA"; size?: "normal" | "large" } = {},
  ): boolean {
    const ratio = this.contrast(background);
    const threshold = level === "AAA" ? (size === "large" ? 4.5 : 7) : size === "large" ? 3 : 4.5;
    return ratio >= threshold;
  }

  /** `true` if the color is light enough to want dark text on top. */
  isLight(): boolean {
    return this.luminance() >= 0.179;
  }
  isDark(): boolean {
    return !this.isLight();
  }
}

/**
 * Create a {@link Color} from a hex / rgb / hsl / oklch / named string, an
 * `{ r, g, b, a }` object, or another `Color`.
 *
 * ```ts
 * color("#3498db");
 * color("rebeccapurple").toOklchString();
 * color("hsl(210, 50%, 50%)").lighten(0.1).toHex();
 * ```
 */
export function color(input: ColorInput): Color {
  if (input instanceof Color) return input;
  if (typeof input === "string") return new Color(parseString(input));
  return new Color({ r: input.r, g: input.g, b: input.b, a: input.a ?? 1 });
}

/** Build a Color from OKLCH coordinates. */
export function oklch(l: number, c: number, h: number, a = 1): Color {
  return new Color(oklchToRgba({ l, c, h, a }));
}

/** WCAG contrast ratio between two colors (1–21). */
export function contrast(a: ColorInput, b: ColorInput): number {
  return color(a).contrast(b);
}

/** Pick black or white — whichever is more readable on `background`. */
export function readableTextColor(background: ColorInput, dark = "#000000", light = "#ffffff"): Color {
  return color(background).isLight() ? color(dark) : color(light);
}

/** Returns `true` if the string parses as a color. */
export function isValid(input: string): boolean {
  try {
    color(input);
    return true;
  } catch {
    return false;
  }
}
