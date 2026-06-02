#!/usr/bin/env node
/**
 * okcolor CLI — convert, inspect and check colors in your terminal.
 * Zero-dependency.
 *
 *   okcolor "#3b82f6"                       # all formats + a colored swatch
 *   okcolor convert rebeccapurple --to oklch
 *   okcolor contrast "#fff" "#777"          # ratio + WCAG pass/fail
 *   okcolor mix red blue                    # perceptual OKLab midpoint
 *   okcolor shades "#3b82f6"                # lighten/darken ramp
 */

import { color, contrast, type ColorInput } from "./index.js";
import pkg from "../package.json";

const HELP = `okcolor — OKLab/OKLCH color toolkit with WCAG checks.

Usage:
  okcolor <color>                 Show every format + a swatch
  okcolor convert <color> --to <hex|rgb|hsl|oklch>
  okcolor contrast <a> <b>        Contrast ratio + WCAG AA/AAA verdict
  okcolor mix <a> <b> [weight]    Perceptual (OKLab) mix; weight 0–1 (default .5)
  okcolor shades <color>          A lighten→darken ramp
  okcolor readable <bg>           A readable text color (#000 or #fff) for bg

Options:
      --to <format>    Output format for \`convert\`
      --no-color       Disable the ANSI swatch
  -h, --help           Show this help
  -v, --version        Show version

Colors accept hex, rgb()/hsl()/oklch() strings, or CSS names. All local.`;

function swatch(c: ReturnType<typeof color>, useColor: boolean): string {
  const { r, g, b } = c.rgba;
  return useColor ? `\x1b[48;2;${r};${g};${b}m    \x1b[0m` : "████";
}

const useColor = (): boolean => process.stdout.isTTY === true && !process.env.NO_COLOR;

function show(input: ColorInput, noColor: boolean): number {
  const c = color(input);
  const sw = swatch(c, !noColor && useColor());
  const lines = [
    `${sw}  ${c.toHex()}`,
    `      rgb   ${c.toRgbString()}`,
    `      hsl   ${c.toHslString()}`,
    `      oklch ${c.toOklchString()}`,
  ];
  process.stdout.write(lines.join("\n") + "\n");
  return 0;
}

function main(): number {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    process.stdout.write(HELP + "\n");
    return argv.length === 0 ? 2 : 0;
  }
  if (argv[0] === "-v" || argv[0] === "--version") {
    process.stdout.write(`okcolor ${pkg.version}\n`);
    return 0;
  }

  const noColor = argv.includes("--no-color");
  // Pull --to value.
  let to: string | undefined;
  const toIdx = argv.indexOf("--to");
  if (toIdx !== -1) to = argv[toIdx + 1];
  const pos = argv.filter((a, i) => !a.startsWith("-") && argv[i - 1] !== "--to");

  const known = new Set(["convert", "contrast", "mix", "shades", "readable"]);
  const cmd = known.has(pos[0] ?? "") ? pos[0]! : "show";
  const args = cmd === "show" ? pos : pos.slice(1);

  try {
    switch (cmd) {
      case "show":
        return show(args[0]!, noColor);
      case "convert": {
        const c = color(args[0]!);
        const fmt = (to ?? "hex").toLowerCase();
        const map: Record<string, () => string> = {
          hex: () => c.toHex(),
          rgb: () => c.toRgbString(),
          hsl: () => c.toHslString(),
          oklch: () => c.toOklchString(),
        };
        if (!map[fmt]) throw new Error(`unknown format "${fmt}" (hex|rgb|hsl|oklch)`);
        process.stdout.write(map[fmt]!() + "\n");
        return 0;
      }
      case "contrast": {
        if (args.length < 2) throw new Error("contrast needs two colors");
        const ratio = contrast(args[0]!, args[1]!);
        const fg = color(args[0]!);
        const aa = fg.isReadable(args[1]!, { level: "AA" });
        const aaa = fg.isReadable(args[1]!, { level: "AAA" });
        const mark = (ok: boolean) => (ok ? "pass" : "fail");
        process.stdout.write(
          `${args[0]} on ${args[1]}: ${ratio.toFixed(2)}:1\n` +
            `  AA  (normal): ${mark(aa)}\n` +
            `  AAA (normal): ${mark(aaa)}\n`,
        );
        return aa ? 0 : 1; // exit 1 if it fails AA — usable as a CI gate
      }
      case "mix": {
        if (args.length < 2) throw new Error("mix needs two colors");
        const weight = args[2] !== undefined ? Number(args[2]) : 0.5;
        return show(color(args[0]!).mix(args[1]!, weight).toHex(), noColor);
      }
      case "shades": {
        const c = color(args[0]!);
        for (const amt of [0.3, 0.2, 0.1, 0, -0.1, -0.2, -0.3]) {
          const shade = amt === 0 ? c : c.lighten(amt);
          const sw = swatch(shade, !noColor && useColor());
          const tag = amt > 0 ? `+${amt}` : amt < 0 ? `${amt}` : "base";
          process.stdout.write(`${sw}  ${shade.toHex()}  ${tag}\n`);
        }
        return 0;
      }
      case "readable": {
        const bg = color(args[0]!);
        const text = bg.luminance() > 0.5 ? "#000000" : "#ffffff";
        process.stdout.write(`${text}  (contrast ${contrast(text, args[0]!).toFixed(2)}:1)\n`);
        return 0;
      }
      default:
        return 2;
    }
  } catch (e) {
    process.stderr.write(`okcolor: ${(e as Error).message}\n`);
    return 1;
  }
}

process.exit(main());
