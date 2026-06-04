<?php
/**
 * Plugin Name:       ScanoraAI Audit
 * Plugin URI:        https://scanoraai.com
 * Description:       Embed an "Audit this site free" button on your WordPress
 *                    site, run on-demand SEO/Performance audits, and display
 *                    your latest score in a widget or shortcode.
 * Version:           1.0.0
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            ScanoraAI
 * Author URI:        https://scanoraai.com
 * License:           GPL v2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       scanoraai
 *
 * @package ScanoraAI
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // No direct access.
}

define( 'SCANORAAI_VERSION', '1.0.0' );
define( 'SCANORAAI_API_BASE', 'https://scanoraai.com' );

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Settings page (Settings → ScanoraAI)
 * ─────────────────────────────────────────────────────────────────────────────
 */
add_action( 'admin_menu', function () {
	add_options_page(
		'ScanoraAI',
		'ScanoraAI',
		'manage_options',
		'scanoraai',
		'scanoraai_render_settings'
	);
} );

add_action( 'admin_init', function () {
	register_setting( 'scanoraai_settings', 'scanoraai_button_label', [
		'type'              => 'string',
		'sanitize_callback' => 'sanitize_text_field',
		'default'           => '⚡ Audit this site free',
	] );
	register_setting( 'scanoraai_settings', 'scanoraai_button_color', [
		'type'              => 'string',
		'sanitize_callback' => 'sanitize_hex_color',
		'default'           => '#6366F1',
	] );
	register_setting( 'scanoraai_settings', 'scanoraai_target_url', [
		'type'              => 'string',
		'sanitize_callback' => 'esc_url_raw',
		'default'           => home_url(),
	] );
} );

function scanoraai_render_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	?>
	<div class="wrap">
		<h1>ScanoraAI — Site Audit</h1>
		<p>Embed an audit button anywhere on your site, or use shortcodes to display your latest score.</p>

		<form method="post" action="options.php">
			<?php settings_fields( 'scanoraai_settings' ); ?>

			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="scanoraai_button_label">Button label</label></th>
					<td>
						<input type="text" id="scanoraai_button_label" name="scanoraai_button_label"
						       value="<?php echo esc_attr( get_option( 'scanoraai_button_label' ) ); ?>"
						       class="regular-text" />
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="scanoraai_button_color">Button color</label></th>
					<td>
						<input type="text" id="scanoraai_button_color" name="scanoraai_button_color"
						       value="<?php echo esc_attr( get_option( 'scanoraai_button_color' ) ); ?>" />
						<p class="description">Hex value, e.g. <code>#6366F1</code></p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="scanoraai_target_url">URL to audit</label></th>
					<td>
						<input type="url" id="scanoraai_target_url" name="scanoraai_target_url"
						       value="<?php echo esc_attr( get_option( 'scanoraai_target_url' ) ); ?>"
						       class="regular-text" />
						<p class="description">Defaults to your homepage. Audits run against this URL.</p>
					</td>
				</tr>
			</table>

			<?php submit_button(); ?>
		</form>

		<hr/>

		<h2>Shortcodes</h2>
		<table class="widefat striped" style="max-width: 720px;">
			<thead>
				<tr><th>Shortcode</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>[scanoraai_button]</code></td>
					<td>Renders the audit button (uses settings above).</td>
				</tr>
				<tr>
					<td><code>[scanoraai_score]</code></td>
					<td>Runs an audit and renders a live performance/SEO score badge.</td>
				</tr>
			</tbody>
		</table>

		<h2 style="margin-top:24px;">Live preview</h2>
		<div style="padding:24px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
			<?php echo scanoraai_render_button(); ?>
		</div>
	</div>
	<?php
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * [scanoraai_button] shortcode
 * ─────────────────────────────────────────────────────────────────────────────
 */
function scanoraai_render_button( $atts = [] ) {
	$atts = shortcode_atts( [
		'label' => get_option( 'scanoraai_button_label', '⚡ Audit this site free' ),
		'color' => get_option( 'scanoraai_button_color', '#6366F1' ),
		'url'   => get_option( 'scanoraai_target_url', home_url() ),
	], $atts, 'scanoraai_button' );

	$href = SCANORAAI_API_BASE . '/?site=' . rawurlencode( $atts['url'] );

	return sprintf(
		'<a href="%1$s" target="_blank" rel="noopener nofollow"
		    style="display:inline-flex;align-items:center;gap:8px;padding:10px 18px;
		           border-radius:10px;font-size:14px;font-weight:700;
		           background:%2$s;color:#fff;text-decoration:none;
		           box-shadow:0 4px 14px rgba(99,102,241,0.3);">
			%3$s
		</a>',
		esc_url( $href ),
		esc_attr( $atts['color'] ),
		esc_html( $atts['label'] )
	);
}
add_shortcode( 'scanoraai_button', 'scanoraai_render_button' );

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * [scanoraai_score] shortcode — fetches a fresh audit on render.
 * Cached for 24h via WP transients to avoid hammering the API.
 * ─────────────────────────────────────────────────────────────────────────────
 */
function scanoraai_render_score( $atts = [] ) {
	$atts = shortcode_atts( [
		'url' => get_option( 'scanoraai_target_url', home_url() ),
	], $atts, 'scanoraai_score' );

	$cache_key = 'scanoraai_score_' . md5( $atts['url'] );
	$cached    = get_transient( $cache_key );
	if ( $cached ) {
		return $cached;
	}

	// Start audit job
	$start = wp_remote_post( SCANORAAI_API_BASE . '/api/audit', [
		'headers' => [ 'Content-Type' => 'application/json' ],
		'body'    => wp_json_encode( [ 'url' => $atts['url'] ] ),
		'timeout' => 15,
	] );

	if ( is_wp_error( $start ) ) {
		return '<div style="padding:8px 12px;border:1px solid #fca5a5;background:#fee2e2;color:#991b1b;border-radius:6px;font-size:12px;">ScanoraAI: ' . esc_html( $start->get_error_message() ) . '</div>';
	}

	$body = json_decode( wp_remote_retrieve_body( $start ), true );
	if ( empty( $body['jobId'] ) ) {
		return '<div style="padding:8px 12px;border:1px solid #fca5a5;background:#fee2e2;color:#991b1b;border-radius:6px;font-size:12px;">ScanoraAI: could not start audit.</div>';
	}

	// Poll for completion (max 90s — long audits exceed this and skip caching)
	$job_id   = $body['jobId'];
	$deadline = time() + 90;
	$result   = null;
	while ( time() < $deadline ) {
		sleep( 4 );
		$poll = wp_remote_get( SCANORAAI_API_BASE . '/api/audit/' . rawurlencode( $job_id ), [ 'timeout' => 10 ] );
		if ( is_wp_error( $poll ) ) {
			break;
		}
		$pb = json_decode( wp_remote_retrieve_body( $poll ), true );
		if ( ! empty( $pb['status'] ) && $pb['status'] === 'done' ) {
			$result = $pb['result'];
			break;
		}
		if ( ! empty( $pb['status'] ) && $pb['status'] === 'error' ) {
			break;
		}
	}

	if ( ! $result ) {
		return '<div style="padding:8px 12px;border:1px solid #fde68a;background:#fef3c7;color:#92400e;border-radius:6px;font-size:12px;">ScanoraAI: audit still running. Refresh in a minute.</div>';
	}

	$perf = isset( $result['scores']['performance'] )   ? intval( $result['scores']['performance'] )   : null;
	$seo  = isset( $result['scores']['seo'] )           ? intval( $result['scores']['seo'] )           : null;

	$html = sprintf(
		'<div style="display:inline-flex;gap:12px;padding:12px 18px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;font-family:-apple-system,sans-serif;">
			<div><div style="font-size:11px;color:#64748b;">Performance</div><div style="font-size:22px;font-weight:800;color:#10b981;">%d</div></div>
			<div><div style="font-size:11px;color:#64748b;">SEO</div><div style="font-size:22px;font-weight:800;color:#6366F1;">%d</div></div>
			<a href="%s" target="_blank" rel="noopener" style="align-self:center;font-size:11px;color:#6366F1;text-decoration:underline;margin-left:8px;">Audit by ScanoraAI</a>
		</div>',
		$perf ?? 0,
		$seo ?? 0,
		esc_url( SCANORAAI_API_BASE . '/?site=' . rawurlencode( $atts['url'] ) )
	);

	set_transient( $cache_key, $html, DAY_IN_SECONDS );
	return $html;
}
add_shortcode( 'scanoraai_score', 'scanoraai_render_score' );
