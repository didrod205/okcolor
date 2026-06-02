# Changelog

All notable changes to this project are documented in this file. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0]

### Added

- **Command-line interface** (`okcolor` bin), zero-dependency: show a color in every format with a swatch, `convert --to`, `contrast` (WCAG AA/AAA verdict; exits 1 on AA fail for CI), `mix` (perceptual OKLab), `shades`, and `readable`.

## [0.1.0]

### Added

- Initial release.
- `color()` parser for hex (3/4/6/8), `rgb()`/`rgba()`, `hsl()`/`hsla()`,
  `oklch()`, and all 148 CSS named colors.
- Conversions: `toHex`/`toHexa`/`toRgbString`/`toHslString`/`toOklchString`,
  plus `rgba`/`toHsl`/`toOklch` structured output.
- Perceptual manipulation via OKLCH: `lighten`, `darken`, `saturate`,
  `desaturate`, `rotate`, `grayscale`, `invert`, `alpha`, `mix` (OKLab or sRGB).
- WCAG accessibility: `luminance`, `contrast`, `isReadable` (AA/AAA,
  normal/large), `isLight`/`isDark`, and `readableTextColor`.
- `oklch()` constructor, `contrast()` helper, `isValid()`.
- Ships ESM + CJS with full TypeScript types.

[Unreleased]: https://github.com/didrod205/okcolor/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/didrod205/okcolor/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/didrod205/okcolor/releases/tag/v0.1.0
