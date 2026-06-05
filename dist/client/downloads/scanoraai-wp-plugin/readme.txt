=== ScanoraAI Audit ===
Contributors: scanoraai
Tags: seo, performance, audit, lighthouse, page speed
Requires at least: 5.8
Tested up to: 6.5
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Embed an audit button on your WordPress site, run on-demand SEO/performance audits, and display live scores via shortcode.

== Description ==

ScanoraAI Audit lets you embed a one-click "Audit this site free" button anywhere on your WordPress site. Visitors are taken to ScanoraAI where a real Google Lighthouse audit runs against your URL — Performance, SEO, Accessibility and Best Practices.

The plugin also exposes two shortcodes:

* `[scanoraai_button]` — the audit CTA button (configurable label/color/URL)
* `[scanoraai_score]` — a live score badge that fetches a fresh audit and caches the result for 24 hours

== Installation ==

1. Upload the `scanoraai-wp-plugin` folder to `/wp-content/plugins/`
2. Activate the plugin through the **Plugins** menu in WordPress
3. Go to **Settings → ScanoraAI** to configure the button label, color and target URL
4. Use the shortcodes anywhere — posts, pages, widgets, templates

== Frequently Asked Questions ==

= Does this require an API key? =

No. The free audit endpoint is rate-limited per IP but does not require authentication.

= Will it slow down my site? =

`[scanoraai_button]` is a static link — zero impact. `[scanoraai_score]` makes one HTTP call per 24 hours per URL (cached via WP transients).

= Where is the data stored? =

Nowhere. ScanoraAI does not retain your audit data. The score is cached locally on your server only.

== Changelog ==

= 1.0.0 =
* Initial release
* Settings page
* `[scanoraai_button]` shortcode
* `[scanoraai_score]` shortcode with 24h transient cache
