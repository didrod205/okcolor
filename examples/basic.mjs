// Run with: node examples/basic.mjs
// (after `npm run build`, this imports the built bundle)
import { color, contrast, readableTextColor } from "../dist/index.js";

const brand = color("#3498db");

console.log("hex:   ", brand.toHex());
console.log("rgb:   ", brand.toRgbString());
console.log("hsl:   ", brand.toHslString());
console.log("oklch: ", brand.toOklchString());

console.log("\nlighten 0.1:", brand.lighten(0.1).toHex());
console.log("darken 0.1: ", brand.darken(0.1).toHex());
console.log("rotate 180: ", brand.rotate(180).toHex());
console.log("mix w/ white:", brand.mix("white", 0.3).toHex());

console.log("\nWCAG contrast vs white:", contrast(brand, "#ffffff"));
console.log("readable on brand:    ", readableTextColor(brand).toHex());
console.log("is #767676 AA on white:", color("#767676").isReadable("#ffffff"));
