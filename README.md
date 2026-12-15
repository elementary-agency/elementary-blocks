# Elementary Blocks – Unified FSE Block Suite for WordPress

Lightweight, FSE-native WordPress Gutenberg block suite consolidating five production blocks under a unified responsive design system, shared conditional asset engine, and modular block manager.

* **Repository:** https://github.com/elementary-agency/elementary-blocks
* **Author:** [Elementary Agency](https://elementary.com.tr)
* **Version:** 1.0.0
* **License:** GPL-2.0-or-later
* **Requires WordPress:** 6.5+ (Tested up to 7.2) | **Requires PHP:** 7.4+

## Included Blocks (`Elementary` Category)

| Block Title | Block Name | Highlights |
| :--- | :--- | :--- |
| **Elementary Gallery** | `elementary/gallery` | Responsive Carousel & static Mosaic/Grid gallery, per-device aspect ratios, dynamic **From Page** (+ HTML Anchor) sourcing, Hybrid Random shuffling, and zero-dependency Lightbox. |
| **Elementary Info Box** | `elementary/info-box` + `elementary/info-box-item` | Unrestricted `InnerBlocks` cards with per-device **CSS Grid** / **Swiper Carousel** hybrid switching, equal heights, hover lift, and whole-card overlay links. |
| **Elementary Tabs** | `elementary/tabs` + `elementary/tab-item` | Single-render `InnerBlocks` transforming independently per breakpoint between **Horizontal Tabs**, **Vertical Tabs**, and **Accordion** with URL `#hash` deep-linking. |
| **Elementary Form** | `elementary/form` | Visual FSE styler for **Contact Form 7** with 4-layer **WP Font Library** typography, Cloudflare Turnstile cleanup & preview, `Outlined / Underline / Soft Filled` variations, and live state simulator. |
| **Elementary Dynamic Image** | `elementary/dynamic-image` | Zero-dependency custom post meta (`get_post_meta`) image renderer for FSE templates and Query Loops with aspect ratio framing, `Lazy`/`Eager` LCP priority, and silent empty fallback. |

## Architectural Highlights

* **Unified `D | T | M` Breakpoint & Container Width System:** Every block features per-device percentage container width (`10%–100%`, centered) across Desktop (`1025px+`), Tablet (`768px–1024px`), and Mobile (`0–767px`), two-way synced with Gutenberg's device preview switcher.
* **100% Dynamic Server-Side Rendering (`render.php`):** Zero fragile HTML stored in `post_content`, eliminating block validation breakage across future updates.
* **Deduplicated Conditional Frontend Assets:** Static grids, galleries without lightbox, forms, and dynamic images enqueue **0 KB** of frontend JavaScript. Gallery and Info Box share a single `elementary-blocks-swiper` bundle loaded strictly when Carousel mode is active.
* **Modular Admin Toggle (`Settings → Elementary Blocks`):** Unused blocks can be disabled with one click so they unregister completely from both the editor and frontend.
* **Centralized Sanitization (`includes/sanitize.php`):** Recursive `var(--wp--preset--..., fallback)` CSS color validation, locale-safe float formatting, Font Library token validation, and viewable post guards.

## CF7 Grid Helper Classes (`Elementary Form`)

In addition to the per-device **1 Column / 2 Columns (Auto)** selector, you can structure rows inside Contact Form 7 templates using built-in grid classes (`.ef-*` legacy aliases are also supported):

```html
<div class="eb-form-row">
  <p><label>Full Name [text* your-name placeholder "Jane Doe"]</label></p>
  <p><label>Email Address [email* your-email placeholder "jane@example.com"]</label></p>
</div>

<p class="eb-form-col-full">
  <label>Message [textarea your-message placeholder "How can we help?"]</label>
</p>

<p>[submit "Send Message"]</p>
```

* `.eb-form-row` / `.eb-form-col-2` — 2-column grid on screens `768px+` (1 column on mobile).
* `.eb-form-col-3` — 3-column grid on screens `768px+`.
* `.eb-form-col-full` — Spans across all columns inside a multi-column form.

## Development & Packaging

```bash
npm install
npm start          # Watch mode for local development
npm run build      # Compile production assets into /build
npm run package    # Build & generate clean elementary-blocks.zip
```

## License

Released under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html) license. Conditional frontend carousels powered by [Swiper](https://swiperjs.com) (MIT License).