# YGO Combo Sandbox

[![Build](https://github.com/ChenOrcust/YGO_Sandbox/actions/workflows/ci.yml/badge.svg)](https://github.com/ChenOrcust/YGO_Sandbox/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ChenOrcust/YGO_Sandbox)](https://github.com/ChenOrcust/YGO_Sandbox/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/ChenOrcust/YGO_Sandbox/total)](https://github.com/ChenOrcust/YGO_Sandbox/releases)
[![License: MIT](https://img.shields.io/badge/code%20license-MIT-blue.svg)](LICENSE)

**[中文](README.md)** · **[Download](https://github.com/ChenOrcust/YGO_Sandbox/releases/latest)** · [Discussions](https://github.com/ChenOrcust/YGO_Sandbox/discussions) · [Report an issue](https://github.com/ChenOrcust/YGO_Sandbox/issues)

A local Yu-Gi-Oh! combo practice sandbox. Import a YDK deck, move cards freely, capture board states and explore different lines in a branching tree. It is designed for manual practice and review; it does not enforce game rules or provide online duels.

![Sandbox screenshot with the Dark Iron theme and combo steps](docs/screenshot.png)

## Install

Download the Windows x64 installer from [GitHub Releases](https://github.com/ChenOrcust/YGO_Sandbox/releases/latest) and run it. The installer includes Electron; Node.js is not required for installed users. The installer is not code-signed, so Windows may show a SmartScreen warning.

## Quick start

1. Use **File → Import YDK file** or **Paste YDK text** to load a deck. Importing replaces the current deck.
2. Click a card to pick it up and click a zone to place it; right-click while holding a card to cancel. Right-click a card for actions and quick moves.
3. Use the deck controls to shuffle, draw and restore the order of cards currently in the main deck.
4. Record a snapshot after a step. Revisit a node to continue from it and create another branch; use the previous/next controls or open the combo tree to review a line.
5. Save the sandbox as JSON. When sharing a file with custom card images, include its accompanying `.assets` directory.

The interface is currently in Chinese. Card lookup and images can use remote sources or a local YGOPro / YGOPro2 directory. Appearance settings offer Dark Iron, Fantasy and Kenney Sci-Fi themes, plus a custom playmat background.

## Development

Install Node.js and npm, then run:

```bash
npm ci
npm start
```

Run checks with `npm test` and `npm run build`. For a browser-only development server use `npm run dev`. Desktop integrations such as local card lookup are available in Electron. Build the Windows installer with `npm run dist`; output is placed in `release/`. See [development](docs/DEVELOPMENT.md) and [release](docs/RELEASE.md) documentation for details.

## License and credits

Project code is available under the [MIT License](LICENSE). Third-party assets have separate licenses; see the [asset credits](README.md#第三方素材) and files in `public/licenses/`. Yu-Gi-Oh! names, artwork and other third-party content are not covered by the project's MIT license.
