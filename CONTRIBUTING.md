# Contributing to okcolor

Thanks for taking the time to contribute! 🎉 This project is about color math
being **correct** — perceptual and WCAG results should match the reference
formulas.

## Getting started

```bash
git clone https://github.com/didrod205/okcolor.git
cd okcolor
npm install
```

Common scripts:

| Command              | What it does                          |
| -------------------- | ------------------------------------- |
| `npm test`           | Run the test suite once (Vitest).     |
| `npm run test:watch` | Re-run tests on change.               |
| `npm run typecheck`  | Type-check without emitting.          |
| `npm run coverage`   | Run tests with coverage.              |
| `npm run build`      | Build the `dist/` bundle (tsup).      |

## Pull requests

1. Fork the repo and create a topic branch (`fix/oklch-gamut`).
2. **Add tests.** For color-science changes, cite the reference (e.g. Ottosson's
   OKLab matrices, WCAG 2.1 relative-luminance formula) and assert known values.
3. Make sure `npm run typecheck` and `npm test` pass.
4. Keep the public API small and the bundle zero-dependency.
5. Open the PR with a clear example (input → expected output).

## Reporting bugs

Open an issue with the **input color(s)**, the operation, the result you got,
and the result you expected (with a reference if you have one).

## Code style

The project uses TypeScript in `strict` mode. There's no separate linter — the
compiler is the source of truth. Prefer clarity over cleverness.

By contributing you agree that your contributions are licensed under the
project's [MIT License](./LICENSE).
