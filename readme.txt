=== Elementary Blocks – Lightweight FSE Block Suite ===
Contributors: elementaryagency
Tags: gutenberg, fse, gallery, tabs, timeline
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.3.2
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

100% free modular FSE block suite: Gallery, Info Box, Tabs, Timeline, Marquee, Form Styler, Language Switcher, Dynamic Image and Dynamic Text.

== Description ==

**Elementary Blocks** is a lightweight, modular Gutenberg block suite built natively for WordPress Full Site Editing (FSE) and modern block themes.

**100% Free & Unlocked:** Every block, responsive mode and dynamic source is included out of the box—no Pro tier, locked inspector controls or admin upsell banners.

= Included Blocks (Elementary Blocks Category) =

1. **Gallery (`elementary/gallery`)** — Hybrid per-device **Mosaic / CSS Grid Gallery** and **Swiper Carousel** with optional **Asymmetric Alternating Carousel Ratios** (independent Primary odd-slide and Secondary even-slide aspect ratios per device with vertical alignment), dynamic **From Page** (+ HTML Anchor) sourcing, Hybrid Random shuffling, smart Auto / Lazy / Eager LCP priority, hover zoom, card titles, custom per-card links and zero-dependency Lightbox.
2. **Info Box (`elementary/info-box` + `elementary/info-box-item`)** — Flexible InnerBlocks card container with independent Desktop, Tablet and Mobile switching between static **CSS Grid** and interactive **Swiper Carousel**, equal-height alignment, hover lift and accessible whole-card overlay links.
3. **Tabs (`elementary/tabs` + `elementary/tab-item`)** — Single-render unrestricted InnerBlocks content transforming independently per breakpoint between **Horizontal Tabs**, **Vertical Tabs** and **Accordion** with full keyboard navigation, ARIA synchronization and URL `#hash` deep-linking.
4. **Timeline (`elementary/timeline` + `elementary/timeline-item`)** — Zero-JS responsive InnerBlocks milestone and schedule timeline transforming per device between **Horizontal Alternating (Zigzag)**, **Horizontal Zigzag Swipe (Scroll Snap + Peek)**, **Horizontal Single-Side (Above or Below Line)**, **Horizontal CSS Scroll-Snap Swipe** with mandatory next-stop peek, **Vertical Left Line** and **Vertical Center Alternating** layouts with framed or editorial unframed surfaces and custom step badges.
5. **Marquee (`elementary/marquee`)** — Zero-JS GPU-accelerated CSS infinite horizontal container for typographic slogans, announcement bars and grayscale client logo tickers featuring accessible `aria-hidden` track cloning, optional auto-separators, soft edge fade masks, pause on hover/focus, `prefers-reduced-motion` protection and whole-strip overlay links.
6. **Form (`elementary/form`)** — Visual FSE styler for **Contact Form 7** featuring four-layer **WordPress Font Library** typography, responsive multi-column layout helpers, Cloudflare Turnstile spacing cleanup and editor preview, Outlined / Underline / Soft Filled style variations and a live validation state simulator.
7. **Dynamic Image (`elementary/dynamic-image`)** — Adjustable responsive picture frame supporting both **Media Library** and **Dynamic Post Meta** sources inside FSE templates and Query Loops with container-aware alignment, percentage container widths, per-device height modes (Original, Aspect Ratio, Custom `px` / `vh` / `svh` and Fill Container), focal point control, Safari-safe rounded hover zoom, color overlays, captions, Lightbox and entrance motion.
8. **Dynamic Text (`elementary/dynamic-text`)** — Theme-native FSE heading (`h1`–`h6`), paragraph, inline badge and `.wp-element-button` block supporting static rich copy, public **Post Meta**, **Term Meta** and contextual **Query Loop Shortcodes** with prefix/suffix formatting, boolean labels, empty-field hiding and entrance motion.
9. **Language Switcher (`elementary/language-switcher`)** — Standalone FSE header and direct `core/navigation` switcher with boundary-safe **Auto-Detect Active Language from URL** slug matching (compatible with Polylang, WPML, TranslatePress, Multisite or custom language directories), per-device **Dropdown / Single Button / Inline List** modes, adaptive navigation and mobile overlay drawer color inheritance, WordPress Font Library typography and 62 bundled local SVG flags.

= Architecture Highlights =

* **100% Free With Zero Upsells:** No locked settings, Pro add-ons, nag notices or promotional dashboard banners.
* **Top-Level Modular Block Manager:** Enable or disable individual blocks from the **Blocks** (`Elementary Blocks`) admin sidebar menu. Disabled blocks are unregistered on initialization and load zero editor or frontend assets.
* **Conditional Frontend Assets:** Static blocks—including **Timeline** and **Marquee**—enqueue 0 KB of frontend JavaScript. Shared **Swiper**, **Lightbox** and **Entrance Motion** engines are loaded strictly on pages where those interactive features are active.
* **Theme-First FSE Inheritance:** Override-only CSS custom properties preserve your active `theme.json` typography, color palettes and button styles until explicitly customized.
* **Core & Spectra Container Compatibility:** Responsive container width controls (D / T / M), container-aware alignment and flex/grid overflow guards work cleanly inside WordPress core Group, Row, Stack and Grid blocks as well as Spectra Blocks Containers.
* **Server-Side Dynamic PHP Rendering:** Clean `render.php` output keeps post content free of fragile static markup and avoids block validation errors across updates.

Elementary Blocks is an independent plugin and is not affiliated with or endorsed by Contact Form 7, Polylang, Advanced Custom Fields, Meta Box or Spectra.

= Third-Party Libraries & Assets =

* **Swiper** (https://swiperjs.com) — Licensed under the MIT License. Bundled locally and enqueued conditionally only when Carousel mode is active in Gallery or Info Box.
* **flag-icons** (https://github.com/lipis/flag-icons) — Bundled local SVG flag graphics licensed under the MIT License (GPL-compatible).

= Source Code & Development =

Full uncompiled ESNext/JSX and SCSS source files (`src/`), PHP includes (`includes/`), flag asset sync script (`bin/sync-flags.js`) and `@wordpress/scripts` build configuration (`package.json` and `webpack.config.js`) are publicly available on GitHub:
https://github.com/elementary-agency/elementary-blocks

To build production assets from source:

1. Clone the repository and run `npm install` (automatically syncs local SVG flags into `assets/flags/`).
2. Run `npm start` for local development in watch mode.
3. Run `npm run build` to compile production JavaScript, CSS and asset manifest files into `build/`.
4. Run `npm run package` to build and generate a clean installable `elementary-blocks.zip` archive.

== Installation ==

1. Upload `elementary-blocks.zip` via **Plugins > Add New Plugin > Upload Plugin** in WordPress or extract the `elementary-blocks` folder to `/wp-content/plugins/`.
2. Activate **Elementary Blocks – Lightweight FSE Block Suite** through the **Plugins** screen.
3. Open **Blocks** in the WordPress admin sidebar to toggle individual block modules on or off.
4. Open the Site Editor (**Appearance > Editor**) or Block Editor and insert blocks from the **Elementary Blocks** category.

== Frequently Asked Questions ==

= Are all blocks and responsive features completely free? =
Yes. Every block, per-device layout mode and dynamic data source in Elementary Blocks is 100% free and unlocked with no Pro tier, locked inspector controls or admin upsell banners.

= Do disabled blocks load any CSS or JavaScript? =
No. When you turn off a block in the **Blocks** admin menu, it is not registered on `init` and loads zero editor or frontend files.

= Does Elementary Blocks require Contact Form 7, Polylang or custom field plugins? =
No. Every block works independently without hard plugin dependencies. **Form** displays a setup prompt only if Contact Form 7 is inactive, **Language Switcher** runs standalone using target language URLs/slugs with automatic active URL prefix detection and **Dynamic Image** / **Dynamic Text** read native WordPress post or term meta out of the box.

= Do entrance animations affect Largest Contentful Paint (LCP)? =
Entrance animations default to **None** (0 KB frontend JS and CSS). When enabled on below-the-fold elements, animations use GPU-accelerated `opacity` and `transform` properties with `prefers-reduced-motion` support to avoid layout shifts. Keep entrance animations disabled on above-the-fold hero elements for optimal LCP timing.

== Changelog ==

= 1.3.2 =
* Added **Horizontal Zigzag Swipe (Scroll Snap + Peek)** layout mode to **Timeline (`elementary/timeline`)**, combining zero-JS CSS subgrid alternating cards with horizontal scroll-snap, configurable visible stops, mandatory next-stop peek and optional thin track scrollbar.
* Updated the block inserter category label to **Elementary Blocks**, streamlined all block titles by removing the redundant Elementary prefix and applied `#6431f6` brand stroke icons for clear visual distinction in the editor.
* Shortened the top-level admin sidebar label to **Blocks** for single-line menu alignment and refined dynamic menu positioning so it avoids WordPress core menu separator gaps.
* Fixed clipboard paste (`Cmd+V` / `Ctrl+V`) and click-to-focus handling in **Dynamic Text (`elementary/dynamic-text`)** static mode when the outer block wrapper is selected.

= 1.3.1 =
* Improved **Dynamic Image (`elementary/dynamic-image`)** to respect parent Flex, Grid and Spectra Container horizontal alignment (`Inherit` by default) instead of forcing centered auto margins, plus added optional per-device `Left / Center / Right` alignment overrides.
* Fixed **Dynamic Text (`elementary/dynamic-text`)** text and heading color specificity inside Spectra Containers and FSE themes, promoted the **Color** panel to the top of the Styles tab and enabled inline RichText highlight colors (`core/text-color`).
* Standardized **ThemeColorControl** across all Elementary blocks with a native WordPress / Spectra compact color indicator list and `Theme / Default / Custom` popover picker.
* Redesigned all **Elementary Blocks** inserter icons with a minimal `1.5px` stroke system and explicit `fill="none"` SVG guards to prevent solid black fills in the Gutenberg inserter.
* Simplified **Language Switcher (`elementary/language-switcher`)** to a zero-dependency standalone URL/slug architecture with boundary-safe **Auto-Detect Active Language from URL** matching, preventing inverted active/target language states in FSE headers.

= 1.3.0 =
* Added **Elementary Timeline (`elementary/timeline` + `elementary/timeline-item`)** with zero frontend JavaScript, per-device switching across Horizontal Alternating (Zigzag), Horizontal Single-Side, Horizontal CSS Scroll-Snap Swipe with mandatory next-stop peek and Vertical layouts, framed or editorial unframed surfaces, numbered or custom step badges and optional entrance motion.
* Added **Elementary Marquee (`elementary/marquee`)** with zero frontend JavaScript, GPU-accelerated CSS infinite scrolling for typographic slogans, announcement bars and grayscale client logo tickers, accessible `aria-hidden` track cloning, auto-separators, soft edge fade masks and whole-strip overlay links.
* Upgraded **Elementary Gallery (`elementary/gallery`)** with **Asymmetric Alternating Carousel Ratios** (independent Primary odd-slide and Secondary even-slide aspect ratios per device plus Top / Center / Bottom vertical alignment) preserved across Swiper loops and dynamic From Page random shuffles.
* Updated the **Elementary Blocks** top-level admin sidebar menu with a custom monochrome SVG brand icon compatible with WordPress admin color schemes.

= 1.2.0 =
* Added **Elementary Dynamic Text (`elementary/dynamic-text`)** with native `theme.json` heading, paragraph, badge and `.wp-element-button` inheritance, static rich copy, public Post Meta and Term Meta sourcing, contextual Query Loop shortcode execution, prefix/suffix formatting, boolean labels and empty-field hiding.
* Evolved **Elementary Dynamic Image (`elementary/dynamic-image`)** into an adjustable responsive picture frame supporting both Media Library and Dynamic Post Meta sources, per-device height modes (Original, Aspect Ratio, Custom `px` / `vh` / `svh` and Fill Container), focal point control, Safari-safe rounded hover zoom, color overlays, captions and shared fullscreen Lightbox integration while preserving backward compatibility.
* Added a shared conditional **Entrance Motion** engine (`fade-in`, `fade-up`, `fade-down`, `zoom-in` and `zoom-out`) with configurable duration, delay and `prefers-reduced-motion` protection (0 KB when set to None).
* Promoted the **Elementary Blocks** module manager to the top-level WordPress admin sidebar with automatic positioning beneath Spectra Blocks when active.
* Extended responsive container overflow protection in `width.scss` to support modern `.wp-block-spectra-container` flex and grid layouts.

= 1.1.0 =
* Added **Elementary Language Switcher (`elementary/language-switcher`)** with standalone Manual Links and automatic Polylang data sources, per-device Dropdown / Single Button / Inline List modes, direct `core/navigation` and mobile overlay drawer adaptive color sync, WordPress Font Library typography and 62 bundled local SVG flags.
* Upgraded **Elementary Gallery (`elementary/gallery`)** with independent per-device hybrid **Gallery (Mosaic / CSS Grid)** and **Swiper Carousel** mode switching across Desktop, Tablet and Mobile.
* Standardized smart **Auto / Lazy / Eager** loading priority across **Elementary Dynamic Image** and **Elementary Gallery** with Above-the-Fold Visible Slice LCP protection.

= 1.0.0 =
* Initial unified release combining Elementary Gallery, Elementary Info Box, Elementary Tabs, Elementary Form and Elementary Dynamic Image under a shared FSE architecture, unified D / T / M responsive container width system, deduplicated conditional Swiper and Lightbox engines and modular admin block toggles.

== Upgrade Notice ==

= 1.3.2 =
Adds Horizontal Zigzag Swipe mode to Timeline, updates the Elementary Blocks inserter category with #6431f6 brand icons and streamlined block titles, refines the Blocks admin sidebar menu alignment and fixes clipboard pasting in Dynamic Text.