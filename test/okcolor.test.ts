import { describe, expect, it } from "vitest";
import { color, contrast, isValid, oklch, readableTextColor } from "../src/okcolor.js";

describe("parse", () => {
  it("parses hex (3/4/6/8 digit)", () => {
    expect(color("#ff0000").toHex()).toBe("#ff0000");
    expect(color("#f00").toHex()).toBe("#ff0000");
    expect(color("#ff000080").rgba.a).toBeCloseTo(0.5, 1);
  });

  it("parses rgb/rgba and hsl", () => {
    expect(color("rgb(255, 0, 0)").toHex()).toBe("#ff0000");
    expect(color("rgba(255, 0, 0, 0.5)").rgba.a).toBe(0.5);
    expect(color("hsl(210, 50%, 50%)").toHex()).toBe("#4080bf");
  });

  it("parses named colors", () => {
    expect(color("red").toHex()).toBe("#ff0000");
    expect(color("rebeccapurple").toHex()).toBe("#663399");
  });

  it("parses oklch", () => {
    expect(color("oklch(1 0 0)").toHex()).toBe("#ffffff");
  });

  it("validates input", () => {
    expect(isValid("#fff")).toBe(true);
    expect(isValid("oklch(0.7 0.1 200)")).toBe(true);
    expect(isValid("not-a-color")).toBe(false);
  });

  it("throws on garbage", () => {
    expect(() => color("#xyz")).toThrow(TypeError);
  });
});

describe("conversions", () => {
  it("converts rgb → hsl", () => {
    expect(color("#ff0000").toHsl()).toMatchObject({ h: 0, s: 100, l: 50 });
  });

  it("computes OKLCH (white is L≈1, C≈0)", () => {
    const w = color("#ffffff").toOklch();
    expect(w.l).toBeCloseTo(1, 2);
    expect(w.c).toBeCloseTo(0, 2);
  });

  it("round-trips hex → oklch string → hex (within rounding)", () => {
    const original = color("#3498db");
    const back = color(original.toOklchString());
    expect(Math.abs(back.r - original.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.g - original.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.b - original.b)).toBeLessThanOrEqual(2);
  });

  it("builds from OKLCH coordinates", () => {
    expect(oklch(1, 0, 0).toHex()).toBe("#ffffff");
  });
});

describe("accessibility (WCAG)", () => {
  it("computes luminance at the extremes", () => {
    expect(color("#ffffff").luminance()).toBeCloseTo(1, 5);
    expect(color("#000000").luminance()).toBeCloseTo(0, 5);
  });

  it("computes the contrast ratio", () => {
    expect(contrast("#000000", "#ffffff")).toBe(21);
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
  });

  it("checks readability against thresholds", () => {
    expect(color("#000000").isReadable("#ffffff")).toBe(true);
    expect(color("#777777").isReadable("#888888")).toBe(false);
    expect(color("#767676").isReadable("#ffffff", { level: "AA" })).toBe(true);
    expect(color("#767676").isReadable("#ffffff", { level: "AAA" })).toBe(false);
  });

  it("picks a readable text color", () => {
    expect(readableTextColor("#ffffff").toHex()).toBe("#000000");
    expect(readableTextColor("#000000").toHex()).toBe("#ffffff");
    expect(readableTextColor("#3498db").toHex()).toBe("#000000");
  });
});

describe("manipulation", () => {
  it("lighten/darken move luminance the right way", () => {
    const base = color("#3498db");
    expect(base.lighten(0.15).luminance()).toBeGreaterThan(base.luminance());
    expect(base.darken(0.15).luminance()).toBeLessThan(base.luminance());
  });

  it("grayscale equalizes channels", () => {
    const g = color("#ff0000").grayscale().rgba;
    expect(Math.abs(g.r - g.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(g.g - g.b)).toBeLessThanOrEqual(2);
  });

  it("invert flips channels", () => {
    expect(color("#ffffff").invert().toHex()).toBe("#000000");
    expect(color("#000000").invert().toHex()).toBe("#ffffff");
  });

  it("alpha + rgba string", () => {
    expect(color("#ff0000").alpha(0.5).toRgbString()).toBe("rgba(255, 0, 0, 0.5)");
  });

  it("mixes perceptually and in sRGB", () => {
    expect(color("#000000").mix("#ffffff", 0.5, "srgb").toHex()).toBe("#808080");
    expect(color("#ff0000").mix("#0000ff").toHex()).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("rotate changes hue", () => {
    const rotated = color("#ff0000").rotate(120).toOklch().h;
    expect(rotated).not.toBeCloseTo(color("#ff0000").toOklch().h, 0);
  });
});
