=== Elementary Blocks ===
Contributors: elementaryagency
Tags: gutenberg, fse, gallery, tabs, language-switcher
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Lightweight, FSE-native Gutenberg block suite featuring Gallery, Info Box, Tabs, Form Styler, Dynamic Image, and Language Switcher.

== Description ==

**Elementary Blocks** is a lightweight, control-first Gutenberg block suite built natively for WordPress Full Site Editing (FSE) and modern block themes. It consolidates six essential layout, media, interactive, dynamic content, and navigation blocks under one consistent design system—with zero jQuery, shared conditional assets, and full `theme.json` integration.

= Included Blocks =

* **Elementary Gallery (`elementary/gallery`):** Per-device hybrid **Mosaic / CSS Grid Gallery** and **Swiper Carousel** (`Gallery / Gallery / Carousel` default) with per-device aspect ratios, dynamic **From Page** (+ HTML Anchor) image sourcing, Hybrid Random shuffling, smart LCP loading priority, card titles/links, and a zero-dependency fullscreen lightbox.
* **Elementary Info Box (`elementary/info-box` & `elementary/info-box-item`):** Unrestricted `InnerBlocks` card container with per-device **CSS Grid** and **Swiper Carousel** hybrid switching, equal-height stretching, hover lift, shadows, and accessible whole-card overlay links.
* **Elementary Tabs (`elementary/tabs` & `elementary/tab-item`):** Unrestricted `InnerBlocks` panels that transform seamlessly between **Horizontal Tabs**, **Vertical Tabs**, and **Collapsible Accordion** independently across Desktop, Tablet, and Mobile with zero DOM content duplication.
* **Elementary Form (`elementary/form`):** Visual FSE styler for **Contact Form 7** isolating Field Labels, Inputs/Select/Textarea, Submit Button, and Validation Notices into independent **WP Font Library** typography and color layers, complete with Cloudflare Turnstile spacing cleanup and a live `Normal / Error / Success` editor simulator.
* **Elementary Dynamic Image (`elementary/dynamic-image`):** Renders responsive images (`srcset`, `sizes`, `alt`, smart `Auto / Lazy / Eager` LCP priority) directly from native custom post meta fields inside FSE templates and Query Loops, outputting nothing when a field is empty.
* **Elementary Language Switcher (`elementary/language-switcher`):** FSE header and direct `core/navigation` language switcher supporting standalone **Manual Links** or automatic **Polylang** sync, per-device **Dropdown / Single Button / Inline List** switching, adaptive navigation & mobile drawer colors, WP Font Library typography, and 62 bundled local SVG flags.

= Unified Architecture Standards =

* **Synced Responsive Engine (`D / T / M`):** Fixed breakpoints across Desktop (`1025px+`), Tablet (`768px–1024px`), and Mobile (`0–767px`) two-way synced with Gutenberg's device preview switcher.
* **Smart LCP Image Loading Standard (`Auto / Lazy / Eager`):** Dynamic Image and Gallery default to `Auto`, cooperating with WordPress core's LCP engine and protecting initial viewport bandwidth via Above-the-Fold Visible Slice prioritization.
* **Universal Container Width (`10%–100%` + Header `Auto Fit`):** Layout blocks feature per-device percentage container width scaling with automatic centering, while Language Switcher defaults to shrink-wrapped `Auto Fit` for tight FSE header rows.
* **Conditional & Deduplicated Frontend Assets:** Enqueues `0 KB` of frontend JavaScript for static grids, static galleries without lightbox, single-button/inline language switchers, forms, and dynamic images. Shares a single modular Swiper bundle across Gallery and Info Box strictly when Carousel mode is active.
* **Modular Block Manager:** Enable or disable individual blocks anytime under **Settings > Elementary Blocks**. Disabled blocks are completely unregistered and load zero editor or frontend assets.

Elementary Blocks is an independent plugin and is not affiliated with or endorsed by Contact Form 7 or Polylang.

= Third-Party Libraries & Assets =

* **Swiper** (https://swiperjs.com) — Licensed under the MIT License. Bundled locally and enqueued conditionally only when Carousel mode is active in Elementary Gallery or Elementary Info Box.
* **flag-icons** (https://github.com/lipis/flag-icons) — Bundled local SVG flag graphics licensed under the MIT License (GPL-compatible).

= Source Code & Development =

Full uncompiled ESNext/JSX and SCSS source files (`src/`), PHP includes (`includes/`), flag asset sync script (`bin/sync-flags.js`), and `@wordpress/scripts` build configuration (`package.json` and `webpack.config.js`) are publicly available on GitHub:
https://github.com/elementary-agency/elementary-blocks

To build the production assets from source:

1. Clone the repository and run `npm install` (automatically syncs local SVG flags into `assets/flags/`).
2. Run `npm start` for local development in watch mode.
3. Run `npm run build` to compile production JavaScript, CSS, and asset manifest files into the `build/` directory.
4. Run `npm run package` to sync flags, build production assets, and generate a clean, installable `elementary-blocks.zip` distribution archive.

== Installation ==

1. Upload `elementary-blocks.zip` via **Plugins > Add New Plugin > Upload Plugin** in WordPress, or extract the `elementary-blocks` folder to `/wp-content/plugins/`.
2. Activate **Elementary Blocks** through the **Plugins** menu.
3. Optional: Visit **Settings > Elementary Blocks** to toggle specific block modules on or off.
4. Open the Block Editor or Site Editor (`Appearance > Editor`) and insert any block from the **Elementary** category (or insert **Elementary Language Switcher** directly inside a **Navigation** block).

== Changelog ==

= 1.1.0 =
* Added **Elementary Language Switcher (`elementary/language-switcher`)** with standalone Manual Links & automatic Polylang data sources, per-device Dropdown / Single Button / Inline List modes, direct `core/navigation` & mobile overlay drawer adaptive color sync, WP Font Library typography, and 62 bundled local SVG flags.
* Upgraded **Elementary Gallery (`elementary/gallery`)** with independent per-device hybrid **Gallery (Mosaic / CSS Grid)** and **Swiper Carousel** mode switching across Desktop, Tablet, and Mobile (`Gallery / Gallery / Carousel` default).
* Standardized smart **`Auto / Lazy / Eager` Loading Priority** across **Elementary Dynamic Image** and **Elementary Gallery** with Above-the-Fold Visible Slice LCP protection.

= 1.0.0 =
* Initial unified release combining Elementary Gallery, Elementary Info Box, Elementary Tabs, Elementary Form, and Elementary Dynamic Image under a shared FSE architecture, unified `D / T / M` responsive container width system, deduplicated conditional Swiper/Lightbox engines, and modular admin block toggles.