# Elementary Blocks – Lightweight FSE Block Suite

100% free, lightweight and modular Gutenberg block suite built natively for WordPress Full Site Editing (FSE) and modern block themes. Every block, per-device layout mode and dynamic data source is unlocked out of the box—no Pro tier, locked inspector controls or dashboard upsell banners.

- **WordPress.org:** https://wordpress.org/plugins/elementary-blocks/
- **Repository:** https://github.com/elementary-agency/elementary-blocks
- **Author:** [Elementary Agency](https://elementary.com.tr)
- **Version:** 1.3.2
- **Requires WordPress:** 6.5+ (Tested up to 7.2) | **Requires PHP:** 7.4+
- **License:** [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html)

## Included Blocks (`Elementary Blocks` Category)

All blocks appear under the **Elementary Blocks** inserter category with `#6431f6` brand stroke icons and can be individually enabled or disabled from the top-level **Blocks** admin menu:

| Block | Technical Slug | Key Capabilities |
| :--- | :--- | :--- |
| **Gallery** | `elementary/gallery` | Hybrid per-device **Mosaic / CSS Grid Gallery** and **Swiper Carousel** with **Asymmetric Alternating Carousel Ratios**, dynamic **From Page** (+ HTML Anchor) sourcing, Hybrid Random shuffling, smart Auto / Lazy / Eager LCP priority and zero-dependency Lightbox. |
| **Info Box** | `elementary/info-box` | Flexible InnerBlocks card container (`elementary/info-box-item`) with independent Desktop, Tablet and Mobile switching between static **CSS Grid** and **Swiper Carousel**, equal-height cards, hover lift and accessible whole-card overlay links. |
| **Tabs** | `elementary/tabs` | Single-render unrestricted InnerBlocks (`elementary/tab-item`) transforming per device between **Horizontal Tabs**, **Vertical Tabs** and **Accordion** with full ARIA keyboard navigation and URL `#hash` deep-linking. |
| **Timeline** | `elementary/timeline` | Zero-JS responsive InnerBlocks timeline (`elementary/timeline-item`) transforming per device between **Horizontal Alternating (Zigzag)**, **Horizontal Zigzag Swipe (Scroll Snap + Peek)**, **Horizontal Single-Side**, **Horizontal Scroll-Snap Swipe** and **Vertical** layouts with framed or editorial unframed surfaces and custom step badges. |
| **Marquee** | `elementary/marquee` | Zero-JS GPU-accelerated CSS infinite horizontal container for typographic slogans, announcement bars and grayscale client logo tickers with accessible `aria-hidden` track cloning, auto-separators, soft edge fade masks, pause on hover/focus and whole-strip overlay links. |
| **Form** | `elementary/form` | Visual FSE styler for **Contact Form 7** featuring four-layer **WordPress Font Library** typography, multi-column layout helpers, Cloudflare Turnstile cleanup, Outlined / Underline / Soft Filled presets and live validation state simulation. |
| **Dynamic Image** | `elementary/dynamic-image` | Adjustable responsive picture frame supporting **Media Library** and **Dynamic Post Meta** sources, container-aware alignment, D / T / M percentage widths and height modes (`Original`, `Aspect Ratio`, `px` / `vh` / `svh`, `Fill`), focal point, Safari-safe hover zoom, captions, Lightbox and entrance motion. |
| **Dynamic Text** | `elementary/dynamic-text` | Theme-native FSE heading (`h1`–`h6`), paragraph, inline badge and `.wp-element-button` block supporting static rich copy, **Post Meta**, **Term Meta** and contextual **Query Loop Shortcodes** with prefix/suffix formatting, boolean labels and empty-field hiding. |
| **Language Switcher** | `elementary/language-switcher` | Standalone FSE header and direct `core/navigation` switcher with boundary-safe **Auto-Detect Active Language from URL** slug matching (compatible with Polylang, WPML, TranslatePress, Multisite or custom subdirectories), per-device **Dropdown / Single Button / Inline List** modes, adaptive mobile drawer colors, WP Font Library typography and 62 local SVG flags. |

## Core Engineering Principles

- **100% Free With Zero Upsells:** Every block and inspector control is unlocked out of the box with no Pro add-ons or promotional notices.
- **Top-Level Modular Manager:** Toggle individual blocks on or off from the **Blocks** sidebar menu. Disabled blocks are unregistered on `init` and load zero editor or frontend assets.
- **Conditional Asset Engine:** Static blocks—including **Timeline** and **Marquee**—enqueue **0 KB** of frontend JavaScript. Shared **Swiper**, **Lightbox** and **Entrance Motion** bundles are loaded strictly on pages where those interactive features are enabled.
- **Theme-First FSE Styling:** Override-only CSS custom properties preserve active `theme.json` typography, color tokens and button styles until customized.
- **Core & Spectra Layout Guards:** Unified D / T / M responsive container width system (`1025px+`, `768–1024px`, `0–767px`), container-aware alignment and flex/grid overflow guards for WordPress core containers and `.wp-block-spectra-container` layouts.
- **Dynamic Server-Side Rendering:** Clean `render.php` templates keep database post content free of fragile static HTML and prevent block validation errors across updates.

## Development & Packaging

Clone the repository and use `@wordpress/scripts` to develop, compile or generate a clean installable `elementary-blocks.zip` archive:

~~~bash
npm install
npm start
npm run build
npm run package
~~~

## Third-Party Credits & License

- Released under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html) license.
- **Swiper** (https://swiperjs.com) is bundled locally under the MIT License and loaded conditionally only when Carousel mode is active.
- **flag-icons** (https://github.com/lipis/flag-icons) local SVG flag assets are bundled under the MIT License.
- Elementary Blocks is an independent project and is not affiliated with or endorsed by Contact Form 7, Polylang, Advanced Custom Fields, Meta Box or Spectra.