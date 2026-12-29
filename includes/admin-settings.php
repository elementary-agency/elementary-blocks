<?php
/**
 * Top-level Admin Menu Page (Elementary Blocks) for toggling individual blocks on or off.
 * Automatically positions right below Spectra Blocks when active.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sanitizes the submitted active block modules array.
 *
 * @param mixed $raw_input Submitted option payload.
 * @return array<string, bool>
 */
function elementary_blocks_sanitize_active_modules( $raw_input ): array {
	$modules = elementary_blocks_get_modules();
	$clean   = array();
	$input   = is_array( $raw_input ) ? $raw_input : array();

	foreach ( array_keys( $modules ) as $key ) {
		$clean[ $key ] = ! empty( $input[ $key ] );
	}

	return $clean;
}

/**
 * Registers the active modules setting via the WordPress Settings API.
 */
function elementary_blocks_register_settings(): void {
	$defaults = array();
	foreach ( array_keys( elementary_blocks_get_modules() ) as $key ) {
		$defaults[ $key ] = true;
	}

	register_setting(
		'elementary_blocks_settings_group',
		ELEMENTARY_BLOCKS_OPTION_KEY,
		array(
			'type'              => 'array',
			'sanitize_callback' => 'elementary_blocks_sanitize_active_modules',
			'default'           => $defaults,
		)
	);
}
add_action( 'admin_init', 'elementary_blocks_register_settings' );

/**
 * Resolves a collision-free admin menu position right below Spectra Blocks if present,
 * or directly above Appearance (position ~58.91) as a clean fallback.
 *
 * @return string
 */
function elementary_blocks_resolve_admin_menu_position(): string {
	global $menu;

	if ( is_array( $menu ) ) {
		$spectra_slugs = array( 'spectra', 'spectra-blocks', 'uag', 'uag_settings' );
		$spectra_key   = null;

		foreach ( $menu as $pos_key => $menu_item ) {
			if ( ! is_array( $menu_item ) || empty( $menu_item[2] ) || ! is_string( $menu_item[2] ) ) {
				continue;
			}
			$slug = $menu_item[2];
			if ( in_array( $slug, $spectra_slugs, true ) || 0 === strpos( $slug, 'spectra-' ) ) {
				$spectra_key = (string) $pos_key;
				break;
			}
		}

		// Spectra aktifse hemen ustune yerles (separator2 boslugundan uzak).
		if ( null !== $spectra_key && is_numeric( $spectra_key ) ) {
			$candidates = array();
			if ( false !== strpos( $spectra_key, '.' ) ) {
				$parts   = explode( '.', $spectra_key, 2 );
				$dec_int = intval( $parts[1] );
				for ( $d = $dec_int - 1; $d >= 1; $d-- ) {
					$candidates[] = $parts[0] . '.' . $d;
				}
				$candidates[] = $parts[0];
			}
			$prev_int = intval( $spectra_key ) - 1;
			if ( $prev_int >= 25 ) {
				for ( $i = 99; $i >= 11; $i-- ) {
					$candidates[] = $prev_int . '.' . $i;
				}
			}

			foreach ( $candidates as $cand ) {
				if ( isset( $menu[ $cand ] ) || strnatcasecmp( $cand, $spectra_key ) >= 0 ) {
					continue;
				}
				$has_between = false;
				foreach ( array_keys( $menu ) as $existing_key ) {
					$ek = (string) $existing_key;
					if ( strnatcasecmp( $cand, $ek ) < 0 && strnatcasecmp( $ek, $spectra_key ) < 0 ) {
						$has_between = true;
						break;
					}
				}
				if ( ! $has_between ) {
					return $cand;
				}
			}
		}

		// Spectra yoksa Appearance (60) hemen altina, Plugins (65) ustune yerles.
		for ( $i = 11; $i <= 89; $i++ ) {
			$cand = '60.' . $i;
			if ( ! isset( $menu[ $cand ] ) ) {
				return $cand;
			}
		}
	}

	return '60.11';
}

/**
 * Returns the monochrome Elementary Blocks mark as a static Base64 SVG data URI
 * compatible with WordPress admin's native svg-painter.js color scheme tinting.
 *
 * @return string
 */
function elementary_blocks_get_admin_menu_icon(): string {
	return 'data:image/svg+xml;base64,'
		. 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgdmlld0JveD0iNDMgMzMgMTgwIDE4MCI+PHBhdGggZmlsbD0iI2E3YWFhZCIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJN'
		. 'NzEgNThoMzlhMTMgMTMgMCAwIDEgMTMgMTN2MzlhMTMgMTMgMCAwIDEtMTMgMTNINzFhMTMgMTMgMCAwIDEtMTMtMTNWNzFhMTMgMTMgMCAwIDEgMTMtMTNa'
		. 'TTcxIDY4aDM5YTMgMyAwIDAgMSAzIDN2MzlhMyAzIDAgMCAxLTMgM0g3MWEzIDMgMCAwIDEtMy0zVjcxYTMgMyAwIDAgMSAzLTNa'
		. 'TTcxIDEzMyBoMzlhMTMgMTMgMCAwIDEgMTMgMTN2MzlhMTMgMTMgMCAwIDEtMTMgMTNINzFhMTMgMTMgMCAwIDEtMTMtMTMgdi0zOSBhMTMgMTMgMCAwIDEgMTMtMTNa'
		. 'TTcxIDE0MyAgaDM5YTMgMyAwIDAgMSAzIDN2MzlhMyAzIDAgMCAxLTMgM0g3MWEzIDMgMCAwIDEtMy0zVjE0NiAgYTMgMyAwIDAgMSAzLTNa'
		. 'TTE0NiAxMzNoMzlhMTMgMTMgMCAwIDEgMTMgMTN2MzlhMTMgMTMgMCAwIDEtMTMgMTNIMTQ2ICBhMTMgMTMgMCAwIDEtMTMtMTMgdi0zOSBhMTMgMTMgMCAwIDEgMTMtMTNa'
		. 'TTE0NiAxNDMgaDM5YTMgMyAwIDAgMSAzIDN2MzlhMyAzIDAgMCAxLTMgMyBoLTM5IGEzIDMgMCAwIDEtMy0zVjE0NiAgYTMgMyAwIDAgMSAzLTNa'
		. 'TTE1MyA0OGg0MWExNCAxNCAwIDAgMSAxNCAxNHY0MWExNCAxNCAwIDAgMS0xNCAxNGgtNDFhMTQgMTQgMCAwIDEtMTQtMTRWNjJhMTQgMTQgMCAwIDEgMTQtMTRaIi8+PC9zdmc+';
}

/**
 * Registers "Elementary Blocks" in the top-level WordPress admin sidebar.
 */
function elementary_blocks_add_settings_page(): void {
	add_menu_page(
		__( 'Elementary Blocks', 'elementary-blocks' ),
		__( 'Blocks', 'elementary-blocks' ),
		'manage_options',
		'elementary-blocks',
		'elementary_blocks_render_settings_page',
		elementary_blocks_get_admin_menu_icon(),
		elementary_blocks_resolve_admin_menu_position()
	);
}
add_action( 'admin_menu', 'elementary_blocks_add_settings_page', 999 );

/**
 * Adds a quick "Settings" link on the WordPress Plugins list screen.
 *
 * @param string[] $links Existing action links.
 * @return string[]
 */
function elementary_blocks_plugin_action_links( array $links ): array {
	$settings_url  = admin_url( 'admin.php?page=elementary-blocks' );
	$settings_link = sprintf(
		'<a href="%1$s">%2$s</a>',
		esc_url( $settings_url ),
		esc_html__( 'Settings', 'elementary-blocks' )
	);

	array_unshift( $links, $settings_link );
	return $links;
}
add_filter( 'plugin_action_links_' . plugin_basename( ELEMENTARY_BLOCKS_FILE ), 'elementary_blocks_plugin_action_links' );

/**
 * Enqueues lightweight scoped styles strictly on the Elementary Blocks settings screen.
 *
 * @param string $hook_suffix Current admin page hook.
 */
function elementary_blocks_enqueue_admin_styles( string $hook_suffix ): void {
	if ( 'toplevel_page_elementary-blocks' !== $hook_suffix && 'settings_page_elementary-blocks' !== $hook_suffix ) {
		return;
	}

	$css = '
		.eb-admin-wrap { max-width: 820px; margin-top: 24px; }
		.eb-admin-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
		.eb-admin-header h1 { margin: 0; font-size: 23px; font-weight: 600; color: #0f172a; }
		.eb-admin-version { font-size: 12px; font-weight: 600; color: #475569; background: #e2e8f0; padding: 3px 9px; border-radius: 999px; }
		.eb-admin-lead { margin: 0 0 20px; font-size: 13.5px; color: #475569; line-height: 1.55; }
		.eb-admin-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 22px; }
		.eb-admin-card { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 16px 20px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; transition: border-color 0.15s ease; }
		.eb-admin-card:hover { border-color: #94a3b8; }
		.eb-admin-card__info { flex: 1; min-width: 0; }
		.eb-admin-card__top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px; }
		.eb-admin-card__title { font-size: 15px; font-weight: 600; color: #0f172a; }
		.eb-admin-card__slug { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11.5px; color: #475569; background: #f1f5f9; padding: 2px 7px; border-radius: 4px; }
		.eb-admin-badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
		.eb-admin-badge--ok { background: #dcfce7; color: #166534; }
		.eb-admin-badge--warn { background: #fef3c7; color: #92400e; }
		.eb-admin-card__desc { margin: 0; font-size: 13px; color: #64748b; line-height: 1.45; }
		.eb-switch { position: relative; display: inline-block; width: 44px; height: 24px; flex-shrink: 0; }
		.eb-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
		.eb-switch__track { position: absolute; cursor: pointer; inset: 0; background-color: #cbd5e1; border-radius: 999px; transition: background-color 0.18s ease; }
		.eb-switch__track::before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: #ffffff; border-radius: 50%; transition: transform 0.18s ease; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.2); }
		.eb-switch input:checked + .eb-switch__track { background-color: #111827; }
		.eb-switch input:checked + .eb-switch__track::before { transform: translateX(20px); }
		.eb-switch input:focus-visible + .eb-switch__track { outline: 2px solid #2563eb; outline-offset: 2px; }
	';

	wp_register_style( 'elementary-blocks-admin', false, array(), ELEMENTARY_BLOCKS_VERSION );
	wp_enqueue_style( 'elementary-blocks-admin' );
	wp_add_inline_style( 'elementary-blocks-admin', $css );
}
add_action( 'admin_enqueue_scripts', 'elementary_blocks_enqueue_admin_styles' );

/**
 * Renders the Elementary Blocks module management screen.
 */
function elementary_blocks_render_settings_page(): void {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}

	$modules    = elementary_blocks_get_modules();
	$active     = elementary_blocks_get_active_modules();
	$cf7_active = elementary_blocks_is_cf7_active();
	?>
	<div class="wrap eb-admin-wrap">
		<?php settings_errors(); ?>

		<div class="eb-admin-header">
			<h1><?php echo esc_html__( 'Elementary Blocks', 'elementary-blocks' ); ?></h1>
			<span class="eb-admin-version">v<?php echo esc_html( ELEMENTARY_BLOCKS_VERSION ); ?></span>
		</div>

		<p class="eb-admin-lead">
			<?php echo esc_html__( 'Enable or disable individual Gutenberg blocks below. Disabled blocks are completely unregistered and load zero editor or frontend assets.', 'elementary-blocks' ); ?>
		</p>

		<form method="post" action="options.php">
			<?php settings_fields( 'elementary_blocks_settings_group' ); ?>
			<input type="hidden" name="<?php echo esc_attr( ELEMENTARY_BLOCKS_OPTION_KEY ); ?>[_submitted]" value="1" />

			<div class="eb-admin-list">
				<?php foreach ( $modules as $key => $meta ) : ?>
					<?php
					$is_checked = ! empty( $active[ $key ] );
					$input_id   = 'eb-toggle-' . $key;
					$field_name = ELEMENTARY_BLOCKS_OPTION_KEY . '[' . $key . ']';
					?>
					<div class="eb-admin-card">
						<div class="eb-admin-card__info">
							<div class="eb-admin-card__top">
								<label for="<?php echo esc_attr( $input_id ); ?>" class="eb-admin-card__title">
									<?php echo esc_html( $meta['title'] ); ?>
								</label>
								<code class="eb-admin-card__slug"><?php echo esc_html( $meta['slug'] ); ?></code>

								<?php if ( ! empty( $meta['requires_cf7'] ) ) : ?>
									<?php if ( $cf7_active ) : ?>
										<span class="eb-admin-badge eb-admin-badge--ok">
											<?php echo esc_html__( 'CF7 Active', 'elementary-blocks' ); ?>
										</span>
									<?php else : ?>
										<span class="eb-admin-badge eb-admin-badge--warn">
											<?php echo esc_html__( 'CF7 Inactive', 'elementary-blocks' ); ?>
										</span>
									<?php endif; ?>
								<?php endif; ?>
							</div>
							<p class="eb-admin-card__desc"><?php echo esc_html( $meta['description'] ); ?></p>
						</div>

						<label class="eb-switch" for="<?php echo esc_attr( $input_id ); ?>">
							<input
								type="checkbox"
								id="<?php echo esc_attr( $input_id ); ?>"
								name="<?php echo esc_attr( $field_name ); ?>"
								value="1"
								<?php checked( $is_checked ); ?>
							/>
							<span class="eb-switch__track" aria-hidden="true"></span>
							<span class="screen-reader-text">
								<?php
								printf(
									/* translators: %s: Block title. */
									esc_html__( 'Toggle %s', 'elementary-blocks' ),
									esc_html( $meta['title'] )
								);
								?>
							</span>
						</label>
					</div>
				<?php endforeach; ?>
			</div>

			<?php submit_button( __( 'Save Block Settings', 'elementary-blocks' ) ); ?>
		</form>
	</div>
	<?php
}