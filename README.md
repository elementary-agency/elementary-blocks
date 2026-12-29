# Elementary Blocks – Lightweight FSE Block Suite

Lightweight, modular FSE Gutenberg block suite for WordPress featuring Gallery, Info Box, Tabs, Timeline, Marquee, Form Styler, Language Switcher, Dynamic Image and Dynamic Text.

**100% Free & Unlocked:** Every block, responsive mode and dynamic source is included out of the box—no Pro tier, locked inspector controls or admin upsell banners.

* **WordPress.org:** https://wordpress.org/plugins/elementary-blocks/
* **Repository:** https://github.com/elementary-agency/elementary-blocks
* **Author:** [Elementary Agency](https://elementary.com.tr)
* **Version:** 1.3.1
* **License:** GPL-2.0-or-later
* **Requires WordPress:** 6.5+ (Tested up to 7.2) | **Requires PHP:** 7.4+

## Included Blocks (Elementary Category)

| Block Title | Block Name | Highlights |
| :--- | :--- | :--- |
| **Elementary Gallery** | `elementary/gallery` | Hybrid per-device **Mosaic / CSS Grid Gallery** and **Swiper Carousel**, optional **Asymmetric Alternating Carousel Ratios**, dynamic **From Page** (+ HTML Anchor) sourcing, Hybrid Random shuffling, smart Auto / Lazy / Eager LCP priority and zero-dependency Lightbox. |
| **Elementary Info Box** | `elementary/info-box` + `elementary/info-box-item` | Unrestricted InnerBlocks cards with per-device **CSS Grid** and **Swiper Carousel** switching, equal heights, hover lift and whole-card overlay links. |
| **Elementary Tabs** | `elementary/tabs` + `elementary/tab-item` | Single-render InnerBlocks transforming independently per breakpoint between **Horizontal Tabs**, **Vertical Tabs** and **Accordion** with URL `#hash` deep-linking. |
| **Elementary Timeline** | `elementary/timeline` + `elementary/timeline-item` | Zero-JS InnerBlocks milestone and schedule timeline switching per device across **Horizontal Zigzag**, **Horizontal Single-Side**, **CSS Scroll-Snap Swipe** with mandatory next-stop peek and **Vertical** modes with framed or editorial unframed surfaces. |
| **Elementary Marquee** | `elementary/marquee` | Zero-JS GPU-accelerated CSS infinite horizontal container for typographic slogans, announcement bars and grayscale client logo tickers with accessible `aria-hidden` track cloning, auto-separators, soft edge fade masks and whole-strip links. |
| **Elementary Form** | `elementary/form` | Visual FSE styler for **Contact Form 7** with four-layer **WordPress Font Library** typography, Cloudflare Turnstile cleanup and preview, Outlined / Underline / Soft Filled variations and live state simulator. |
| **Elementary Dynamic Image** | `elementary/dynamic-image` | Container-aware responsive picture frame supporting **Media Library** and **Dynamic Post Meta** sources, percentage container widths, per-device alignment and height modes (Original, Aspect Ratio, Custom `px` / `vh` / `svh` and Fill Container), focal point, Safari-safe rounded hover zoom, overlays, captions, Lightbox and entrance motion. |
| **Elementary Dynamic Text** | `elementary/dynamic-text` | Theme-native FSE heading (`h1`–`h6`), paragraph, inline badge and `.wp-element-button` block supporting static rich copy, inline highlights, public **Post Meta**, **Term Meta** and contextual **Query Loop Shortcodes** with prefix/suffix formatting, boolean labels, empty-field hiding and entrance motion. |
| **Elementary Language Switcher** | `elementary/language-switcher` | Standalone FSE header and direct `core/navigation` switcher with automatic **URL / slug prefix detection**, per-device **Dropdown / Single Button / Inline List** modes, adaptive navigation and mobile drawer colors, WordPress Font Library typography and 62 local SVG flags. |

## Core Engineering Principles

* **100% Free With Zero Upsells:** Every block and inspector control is unlocked out of the box with no Pro add-ons or dashboard promotional banners.
* **Top-Level Modular Manager:** Toggle individual blocks on or off from the **Elementary Blocks** sidebar menu (positioned right below Spectra Blocks when active). Disabled blocks are unregistered and load zero editor or frontend assets.
* **Conditional Asset Engine:** Static blocks—including **Elementary Timeline** and **Elementary Marquee**—output 0 KB of frontend JavaScript. Shared **Swiper**, **Lightbox** and **Entrance Motion** bundles are enqueued strictly when enabled on a rendered block.
* **Theme-First FSE Styling:** Override-only CSS custom properties preserve active `theme.json` typography, color tokens and button styles out of the box, paired with native WordPress-style popover color pickers.
* **Core & Spectra Layout Guards:** Unified D / T / M responsive container width system, container-aware alignment and flex/grid overflow protection for WordPress core containers and `.wp-block-spectra-container` layouts.
* **Dynamic Server-Side Rendering:** PHP `render.php` templates keep database content clean and avoid static block validation errors across updates.

## Development & Packaging

~~~bash
npm install
npm start
npm run build
npm run package
~~~

## License & Third-Party Credits

* Released under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html) license.
* Conditional frontend carousels powered by [Swiper](https://swiperjs.com) (MIT License).
* Bundled local SVG flag icons sourced from [flag-icons](https://github.com/lipis/flag-icons) (MIT License).
* Elementary Blocks is an independent project and is not affiliated with or endorsed by Contact Form 7, Polylang, Advanced Custom Fields, Meta Box or Spectra.