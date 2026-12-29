<?php
/**
 * Server-side dynamic renderer for Elementary Language Switcher (elementary/language-switcher).
 * Runs 100% standalone using configured language URLs with boundary-safe automatic URL slug detection.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Default block content.
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_lang_resolve_shadow' ) ) {
	/**
	 * Maps a shadow preset key to a safe CSS box-shadow value.
	 *
	 * @param mixed  $preset  Shadow preset key.
	 * @param string $context 'button' or 'dropdown'.
	 * @return string
	 */
	function elementary_blocks_lang_resolve_shadow( $preset, string $context = 'dropdown' ): string {
		if ( ! is_string( $preset ) ) {
			return 'none';
		}

		$key = trim( $preset );
		if ( 'button' === $context ) {
			$map = array(
				'none' => 'none',
				'sm'   => '0 1px 3px rgba(15, 23, 42, 0.08)',
				'md'   => '0 4px 12px rgba(15, 23, 42, 0.12)',
				'lg'   => '0 10px 24px rgba(15, 23, 42, 0.16)',
			);
			return $map[ $key ] ?? 'none';
		}

		$map = array(
			'none' => 'none',
			'sm'   => '0 4px 12px rgba(15, 23, 42, 0.08)',
			'md'   => '0 10px 28px -4px rgba(15, 23, 42, 0.14)',
			'lg'   => '0 18px 40px -6px rgba(15, 23, 42, 0.20)',
			'xl'   => '0 24px 54px -10px rgba(15, 23, 42, 0.26)',
		);
		return $map[ $key ] ?? $map['md'];
	}
}

if ( ! function_exists( 'elementary_blocks_lang_normalize_manual_items' ) ) {
	/**
	 * Validates and normalizes manual language items stored in block attributes.
	 *
	 * @param mixed $raw_items Raw items array from attributes.
	 * @return array<int, array<string, mixed>>
	 */
	function elementary_blocks_lang_normalize_manual_items( $raw_items ): array {
		if ( ! is_array( $raw_items ) ) {
			return array();
		}

		$clean = array();
		foreach ( $raw_items as $idx => $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}

			$raw_code  = isset( $item['code'] ) && is_string( $item['code'] ) ? trim( $item['code'] ) : '';
			$raw_label = isset( $item['label'] ) && is_string( $item['label'] ) ? trim( $item['label'] ) : '';

			if ( '' === $raw_code && '' === $raw_label ) {
				continue;
			}

			$code  = '' !== $raw_code ? sanitize_text_field( $raw_code ) : strtoupper( mb_substr( $raw_label, 0, 2 ) );
			$label = '' !== $raw_label ? sanitize_text_field( $raw_label ) : $code;
			$slug  = sanitize_key( strtolower( $code ) );
			if ( '' === $slug ) {
				$slug = 'lang-' . ( $idx + 1 );
			}

			$raw_url = isset( $item['url'] ) && is_string( $item['url'] ) ? trim( $item['url'] ) : '#';
			if (
				'' !== $raw_url &&
				0 !== strpos( $raw_url, '/' ) &&
				0 !== strpos( $raw_url, '#' ) &&
				0 !== strpos( $raw_url, '?' ) &&
				false === strpos( $raw_url, ':' ) &&
				false === strpos( $raw_url, '.' )
			) {
				$raw_url = '/' . $raw_url;
			}

			$clean_url = '' !== $raw_url ? esc_url_raw( $raw_url ) : '#';

			$clean[] = array(
				'slug'         => $slug,
				'code'         => $code,
				'label'        => $label,
				'url'          => '' !== $clean_url ? $clean_url : '#',
				'hreflang'     => $slug,
				'flagCode'     => elementary_blocks_lang_sanitize_flag_code( $item['flagCode'] ?? '' ),
				'customFlagId' => isset( $item['customFlagId'] ) ? absint( $item['customFlagId'] ) : 0,
				'isCurrent'    => ! empty( $item['isCurrent'] ),
				'openInNewTab' => ! empty( $item['openInNewTab'] ),
			);
		}

		return $clean;
	}
}

if ( ! function_exists( 'elementary_blocks_lang_normalize_match_path' ) ) {
	/**
	 * Normalizes a URL path into a lowercased, slash-bounded path relative to the unfiltered WP install root.
	 *
	 * @param string $raw_path  Raw URL path.
	 * @param string $base_path Unfiltered site subdirectory base path (e.g. '/blog' or '').
	 * @return string Normalized boundary-safe path ('/' or '/en/' or '/en/about/').
	 */
	function elementary_blocks_lang_normalize_match_path( string $raw_path, string $base_path = '' ): string {
		$decoded    = rawurldecode( trim( $raw_path ) );
		$normalized = '/' . ltrim( $decoded, '/' );
		$normalized = (string) preg_replace( '#/+#', '/', $normalized );
		$normalized = strtolower( $normalized );

		if ( '' !== $base_path ) {
			if ( $normalized === $base_path ) {
				$normalized = '/';
			} elseif ( 0 === strpos( $normalized, $base_path . '/' ) ) {
				$normalized = substr( $normalized, strlen( $base_path ) );
				$normalized = '/' . ltrim( (string) $normalized, '/' );
			}
		}

		return '/' === $normalized ? '/' : trailingslashit( $normalized );
	}
}

if ( ! function_exists( 'elementary_blocks_lang_detect_active_index' ) ) {
	/**
	 * Determines the active language item index by matching the current request host,
	 * query parameters and longest boundary-safe path prefix against configured item URLs.
	 *
	 * @param array<int, array<string, mixed>> $items Normalized language items.
	 * @return int Matched item index or -1 when no URL matches.
	 */
	function elementary_blocks_lang_detect_active_index( array $items ): int {
		if ( empty( $items ) ) {
			return -1;
		}

		// Read unfiltered 'home' option so language plugins filtering home_url() do not strip language slugs.
		$raw_home  = (string) get_option( 'home', '' );
		$site_host = strtolower( (string) wp_parse_url( $raw_home, PHP_URL_HOST ) );
		$home_path = (string) wp_parse_url( $raw_home, PHP_URL_PATH );
		$base_path = strtolower( untrailingslashit( '/' . ltrim( $home_path, '/' ) ) );
		if ( '/' === $base_path ) {
			$base_path = '';
		}

		$raw_http_host = isset( $_SERVER['HTTP_HOST'] ) && is_string( $_SERVER['HTTP_HOST'] )
			? sanitize_text_field( wp_unslash( $_SERVER['HTTP_HOST'] ) )
			: $site_host;
		$req_host      = strtolower( (string) preg_replace( '/:\d+$/', '', $raw_http_host ) );
		if ( '' === $req_host ) {
			$req_host = $site_host;
		}

		$raw_req_uri   = isset( $_SERVER['REQUEST_URI'] ) && is_string( $_SERVER['REQUEST_URI'] )
			? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) )
			: '/';
		$req_path_raw  = (string) wp_parse_url( $raw_req_uri, PHP_URL_PATH );
		$req_query_raw = (string) wp_parse_url( $raw_req_uri, PHP_URL_QUERY );
		$req_query_map = array();
		if ( '' !== $req_query_raw ) {
			wp_parse_str( $req_query_raw, $req_query_map );
		}

		$strip_req_sub = ( '' === $req_host || '' === $site_host || $req_host === $site_host );
		$norm_req_path = elementary_blocks_lang_normalize_match_path(
			$req_path_raw,
			$strip_req_sub ? $base_path : ''
		);

		$best_idx   = -1;
		$best_score = -1;

		foreach ( $items as $idx => $item ) {
			$raw_item_url = isset( $item['url'] ) && is_string( $item['url'] ) ? trim( $item['url'] ) : '';
			if ( '' === $raw_item_url || 0 === strpos( $raw_item_url, '#' ) ) {
				continue;
			}

			$lower_url = strtolower( $raw_item_url );
			if ( 0 === strpos( $lower_url, 'mailto:' ) || 0 === strpos( $lower_url, 'tel:' ) ) {
				continue;
			}

			$item_host  = strtolower( (string) wp_parse_url( $raw_item_url, PHP_URL_HOST ) );
			$host_bonus = 0;

			if ( '' !== $item_host ) {
				if ( '' !== $req_host && $item_host !== $req_host ) {
					continue;
				}
				if ( '' !== $site_host && $item_host !== $site_host ) {
					$host_bonus = 1000;
				}
			}

			$item_query_raw = (string) wp_parse_url( $raw_item_url, PHP_URL_QUERY );
			$query_bonus    = 0;
			if ( '' !== $item_query_raw ) {
				$item_query_map = array();
				wp_parse_str( $item_query_raw, $item_query_map );
				if ( ! empty( $item_query_map ) ) {
					$all_params_match = true;
					foreach ( $item_query_map as $q_key => $q_val ) {
						if ( ! isset( $req_query_map[ $q_key ] ) || (string) $req_query_map[ $q_key ] !== (string) $q_val ) {
							$all_params_match = false;
							break;
						}
					}
					if ( ! $all_params_match ) {
						continue;
					}
					$query_bonus = 50;
				}
			}

			$item_path_raw  = (string) wp_parse_url( $raw_item_url, PHP_URL_PATH );
			$strip_item_sub = ( '' === $item_host || $item_host === $site_host );
			$norm_item_path = elementary_blocks_lang_normalize_match_path(
				$item_path_raw,
				$strip_item_sub ? $base_path : ''
			);

			$matched = ( '/' === $norm_item_path ) || ( 0 === strpos( $norm_req_path, $norm_item_path ) );
			if ( $matched ) {
				$score = strlen( $norm_item_path ) + $host_bonus + $query_bonus;
				if ( $score > $best_score ) {
					$best_score = $score;
					$best_idx   = $idx;
				}
			}
		}

		return $best_idx;
	}
}

if ( ! function_exists( 'elementary_blocks_lang_render_item_inner_html' ) ) {
	/**
	 * Builds inner HTML (flag/globe + label) for a language button, trigger, or menu item.
	 *
	 * @param array<string, mixed> $item         Normalized language item.
	 * @param array<string, mixed> $display_opts Display configuration.
	 * @param bool                 $use_globe    Whether to render globe icon instead of flag.
	 * @return string
	 */
	function elementary_blocks_lang_render_item_inner_html( array $item, array $display_opts, bool $use_globe = false ): string {
		$label_format = $display_opts['labelFormat'];
		$show_flag    = $display_opts['showFlag'];
		$flag_pos     = $display_opts['flagPosition'];
		$flag_shape   = $display_opts['flagShape'];
		$flag_size    = $display_opts['flagSize'];

		$icon_html = '';
		if ( $use_globe ) {
			$icon_html = '<span class="eb-lang__globe" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" style="fill:none" xmlns="http://www.w3.org/2000/svg" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.75 12H20.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="12" cy="12" rx="3.6" ry="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>';
		} elseif ( $show_flag ) {
			$icon_html = elementary_blocks_lang_render_flag_html( $item, $flag_shape, $flag_size );
		}

		$text_val = '';
		if ( 'full' === $label_format ) {
			$text_val = (string) $item['label'];
		} elseif ( 'code' === $label_format ) {
			$text_val = (string) $item['code'];
		}

		if ( '' === $text_val && '' === $icon_html ) {
			$text_val = (string) $item['code'];
		}

		$text_html = '' !== $text_val
			? '<span class="eb-lang__text">' . esc_html( $text_val ) . '</span>'
			: '';

		if ( 'right' === $flag_pos ) {
			return $text_html . $icon_html;
		}

		return $icon_html . $text_html;
	}
}

if ( ! function_exists( 'elementary_blocks_render_language_switcher' ) ) {
	/**
	 * Renders the Elementary Language Switcher block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Block instance (for core/navigation context sync).
	 */
	function elementary_blocks_render_language_switcher( array $attributes, ?WP_Block $block ): void {
		$all_items = elementary_blocks_lang_normalize_manual_items( $attributes['items'] ?? array() );

		if ( empty( $all_items ) ) {
			return;
		}

		$auto_detect  = ! isset( $attributes['autoDetectUrl'] ) || ! empty( $attributes['autoDetectUrl'] );
		$hide_current = ! isset( $attributes['hideCurrent'] ) || ! empty( $attributes['hideCurrent'] );

		if ( $auto_detect ) {
			$detected_idx = elementary_blocks_lang_detect_active_index( $all_items );
			if ( $detected_idx >= 0 ) {
				foreach ( $all_items as $idx => $item ) {
					$all_items[ $idx ]['isCurrent'] = ( $idx === $detected_idx );
				}
			}
		}

		$current_item = null;
		$other_items  = array();
		foreach ( $all_items as $item ) {
			if ( null === $current_item && ! empty( $item['isCurrent'] ) ) {
				$current_item = $item;
			} else {
				$other_items[] = $item;
			}
		}

		if ( null === $current_item ) {
			$current_item              = $all_items[0];
			$current_item['isCurrent'] = true;
			$all_items[0]['isCurrent'] = true;
			$other_items               = array_slice( $all_items, 1 );
		}

		$valid_modes  = array( 'dropdown', 'button', 'inline' );
		$mode_desktop = elementary_blocks_sanitize_enum( $attributes['modeDesktop'] ?? 'dropdown', $valid_modes, 'dropdown' );
		$mode_tablet  = elementary_blocks_sanitize_enum( $attributes['modeTablet'] ?? 'dropdown', $valid_modes, 'dropdown' );
		$mode_mobile  = elementary_blocks_sanitize_enum( $attributes['modeMobile'] ?? 'button', $valid_modes, 'button' );

		$valid_aligns  = array( 'left', 'center', 'right' );
		$align_desktop = elementary_blocks_sanitize_enum( $attributes['alignDesktop'] ?? 'right', $valid_aligns, 'right' );
		$align_tablet  = elementary_blocks_sanitize_enum( $attributes['alignTablet'] ?? 'right', $valid_aligns, 'right' );
		$align_mobile  = elementary_blocks_sanitize_enum( $attributes['alignMobile'] ?? 'left', $valid_aligns, 'left' );

		$display_opts = array(
			'labelFormat'  => elementary_blocks_sanitize_enum( $attributes['labelFormat'] ?? 'full', array( 'full', 'code', 'none' ), 'full' ),
			'showFlag'     => ! isset( $attributes['showFlag'] ) || ! empty( $attributes['showFlag'] ),
			'flagPosition' => elementary_blocks_sanitize_enum( $attributes['flagPosition'] ?? 'left', array( 'left', 'right' ), 'left' ),
			'flagShape'    => elementary_blocks_sanitize_enum( $attributes['flagShape'] ?? 'rounded', array( 'rect', 'rounded', 'circle', 'square' ), 'rounded' ),
			'flagSize'     => elementary_blocks_clamp_int( $attributes['flagSize'] ?? 20, 20, 12, 40 ),
		);

		$show_globe          = ! empty( $attributes['showGlobeFallback'] );
		$open_on_hover       = ! empty( $attributes['dropdownOpenOnHover'] );
		$show_chevron        = ! isset( $attributes['showChevron'] ) || ! empty( $attributes['showChevron'] );
		$chevron_size        = elementary_blocks_clamp_int( $attributes['chevronSize'] ?? 14, 14, 10, 24 );
		$chevron_stroke      = elementary_blocks_format_float( $attributes['chevronStrokeWidth'] ?? 2.0, 2.0, 1.0, 3.5, 2 );
		$dropdown_align      = elementary_blocks_sanitize_enum( $attributes['dropdownAlign'] ?? 'right', array( 'left', 'center', 'right' ), 'right' );
		$adapt_mobile_drawer = ! isset( $attributes['adaptMobileDrawer'] ) || ! empty( $attributes['adaptMobileDrawer'] );

		$inline_sep_key = elementary_blocks_sanitize_enum( $attributes['inlineSeparator'] ?? 'none', array( 'none', 'pipe', 'slash', 'dot' ), 'none' );
		$sep_map        = array(
			'none'  => '',
			'pipe'  => '|',
			'slash' => '/',
			'dot'   => '·',
		);
		$sep_char       = $sep_map[ $inline_sep_key ];

		$dropdown_items = $hide_current ? $other_items : $all_items;
		$inline_items   = $hide_current ? $other_items : $all_items;

		$button_target = null;
		if ( ! empty( $other_items ) ) {
			$button_target = $other_items[0];
		} elseif ( 1 === count( $all_items ) && ( empty( $all_items[0]['isCurrent'] ) || ! $hide_current ) ) {
			$button_target = $all_items[0];
		}

		$used_modes     = array_unique( array( $mode_desktop, $mode_tablet, $mode_mobile ) );
		$needs_dropdown = in_array( 'dropdown', $used_modes, true ) && ! empty( $dropdown_items );

		if ( $needs_dropdown ) {
			wp_enqueue_script( 'elementary-blocks-language-switcher-view' );
		}

		$width_ctx    = elementary_blocks_build_auto_width_context( $attributes, 10 );
		$declarations = $width_ctx['vars'];

		// Sync core/navigation overlay colors from block context when placed inside a Navigation block.
		$ctx              = ( $block instanceof WP_Block && is_array( $block->context ) ) ? $block->context : array();
		$nav_overlay_bg   = elementary_blocks_resolve_context_color(
			$ctx['overlayBackgroundColor'] ?? '',
			$ctx['customOverlayBackgroundColor'] ?? ''
		);
		$nav_overlay_text = elementary_blocks_resolve_context_color(
			$ctx['overlayTextColor'] ?? '',
			$ctx['customOverlayTextColor'] ?? ''
		);

		if ( '' !== $nav_overlay_bg ) {
			$declarations['--eb-lang-nav-overlay-bg'] = $nav_overlay_bg;
		}
		if ( '' !== $nav_overlay_text ) {
			$declarations['--eb-lang-nav-overlay-color'] = $nav_overlay_text;
		}

		$declarations['--eb-lang-flag-w']     = $display_opts['flagSize'] . 'px';
		$declarations['--eb-lang-flag-h']     = in_array( $display_opts['flagShape'], array( 'circle', 'square' ), true )
			? $display_opts['flagSize'] . 'px'
			: ( (int) round( $display_opts['flagSize'] * 0.75 ) ) . 'px';
		$declarations['--eb-lang-item-gap']   = elementary_blocks_clamp_int( $attributes['itemGap'] ?? 8, 8, 2, 24 ) . 'px';
		$declarations['--eb-lang-chev-size']  = $chevron_size . 'px';
		$declarations['--eb-lang-inline-gap'] = elementary_blocks_clamp_int( $attributes['inlineGap'] ?? 10, 10, 0, 32 ) . 'px';

		$px_map = array(
			'btnPaddingY'          => array( '--eb-lang-btn-py', 0, 32 ),
			'btnPaddingX'          => array( '--eb-lang-btn-px', 0, 40 ),
			'btnBorderWidth'       => array( '--eb-lang-btn-bw', 0, 6 ),
			'btnBorderRadius'      => array( '--eb-lang-btn-radius', 0, 50 ),
			'dropdownOffset'       => array( '--eb-lang-dd-offset', 0, 32 ),
			'dropdownMinWidth'     => array( '--eb-lang-dd-min-w', 80, 360 ),
			'dropdownPadding'      => array( '--eb-lang-dd-pad', 0, 24 ),
			'dropdownItemPaddingY' => array( '--eb-lang-dd-item-py', 2, 24 ),
			'dropdownItemPaddingX' => array( '--eb-lang-dd-item-px', 4, 32 ),
			'dropdownItemGap'      => array( '--eb-lang-dd-item-gap', 0, 16 ),
			'dropdownBorderWidth'  => array( '--eb-lang-dd-bw', 0, 6 ),
			'dropdownBorderRadius' => array( '--eb-lang-dd-radius', 0, 32 ),
			'dropdownItemRadius'   => array( '--eb-lang-dd-item-radius', 0, 24 ),
		);
		foreach ( $px_map as $attr_key => $cfg ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clamped = elementary_blocks_clamp_optional_int( $attributes[ $attr_key ], $cfg[1], $cfg[2] );
				if ( null !== $clamped ) {
					$declarations[ $cfg[0] ] = $clamped . 'px';
				}
			}
		}

		$btn_shadow = elementary_blocks_lang_resolve_shadow( $attributes['btnShadow'] ?? 'none', 'button' );
		if ( 'none' !== $btn_shadow ) {
			$declarations['--eb-lang-btn-shadow'] = $btn_shadow;
		}
		$declarations['--eb-lang-dd-shadow'] = elementary_blocks_lang_resolve_shadow( $attributes['dropdownShadow'] ?? 'md', 'dropdown' );

		$ff = elementary_blocks_sanitize_font_family( $attributes['fontFamily'] ?? '' );
		if ( '' !== $ff ) {
			$declarations['--eb-lang-ff'] = $ff;
		}

		$fs = elementary_blocks_sanitize_font_size( $attributes['fontSize'] ?? '' );
		if ( '' !== $fs ) {
			$declarations['--eb-lang-fs'] = $fs;
		}

		$dd_fs = elementary_blocks_sanitize_font_size( $attributes['dropdownFontSize'] ?? '' );
		if ( '' !== $dd_fs ) {
			$declarations['--eb-lang-dd-fs'] = $dd_fs;
		}

		$allowed_weights = array( '100', '200', '300', '400', '500', '600', '700', '800', '900' );
		$fw              = elementary_blocks_sanitize_enum( $attributes['fontWeight'] ?? '', $allowed_weights, '' );
		if ( '' !== $fw ) {
			$declarations['--eb-lang-fw'] = $fw;
		}

		$dd_fw = elementary_blocks_sanitize_enum( $attributes['dropdownFontWeight'] ?? '', $allowed_weights, '' );
		if ( '' !== $dd_fw ) {
			$declarations['--eb-lang-dd-fw'] = $dd_fw;
		}

		$fst = elementary_blocks_sanitize_enum( $attributes['fontStyle'] ?? '', array( 'normal', 'italic' ), '' );
		if ( '' !== $fst ) {
			$declarations['--eb-lang-fst'] = $fst;
		}

		$lh = elementary_blocks_sanitize_line_height( $attributes['lineHeight'] ?? '' );
		if ( '' !== $lh ) {
			$declarations['--eb-lang-lh'] = $lh;
		}

		$ls = elementary_blocks_sanitize_letter_spacing( $attributes['letterSpacing'] ?? '' );
		if ( '' !== $ls ) {
			$declarations['--eb-lang-ls'] = $ls;
		}

		$tt = elementary_blocks_sanitize_enum( $attributes['textTransform'] ?? '', array( 'none', 'uppercase', 'lowercase', 'capitalize' ), '' );
		if ( '' !== $tt ) {
			$declarations['--eb-lang-tt'] = $tt;
		}

		$color_map = array(
			'btnTextColor'            => '--eb-lang-btn-color',
			'btnBgColor'              => '--eb-lang-btn-bg',
			'btnBorderColor'          => '--eb-lang-btn-border',
			'btnHoverTextColor'       => '--eb-lang-btn-hover-color',
			'btnHoverBgColor'         => '--eb-lang-btn-hover-bg',
			'btnHoverBorderColor'     => '--eb-lang-btn-hover-border',
			'inlineActiveTextColor'   => '--eb-lang-inline-active-color',
			'inlineActiveBgColor'     => '--eb-lang-inline-active-bg',
			'inlineActiveBorderColor' => '--eb-lang-inline-active-border',
			'inlineSeparatorColor'    => '--eb-lang-sep-color',
			'drawerTextColor'         => '--eb-lang-drawer-color',
			'drawerBgColor'           => '--eb-lang-drawer-bg',
			'drawerBorderColor'       => '--eb-lang-drawer-border',
			'dropdownBgColor'         => '--eb-lang-dd-bg',
			'dropdownBorderColor'     => '--eb-lang-dd-border',
			'dropdownTextColor'       => '--eb-lang-dd-color',
			'dropdownHoverTextColor'  => '--eb-lang-dd-hover-color',
			'dropdownHoverBgColor'    => '--eb-lang-dd-hover-bg',
			'dropdownActiveTextColor' => '--eb-lang-dd-active-color',
			'dropdownActiveBgColor'   => '--eb-lang-dd-active-bg',
		);
		foreach ( $color_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_color = elementary_blocks_sanitize_css_color( $attributes[ $attr_key ], '' );
				if ( '' !== $clean_color ) {
					$declarations[ $css_var ] = $clean_color;
				}
			}
		}

		$classes = array(
			'eb-lang',
			$width_ctx['class'],
			'eb-lang--d-' . $mode_desktop,
			'eb-lang--t-' . $mode_tablet,
			'eb-lang--m-' . $mode_mobile,
			'eb-lang--align-d-' . $align_desktop,
			'eb-lang--align-t-' . $align_tablet,
			'eb-lang--align-m-' . $align_mobile,
			'eb-lang--flag-' . $display_opts['flagShape'],
			'eb-lang--dd-' . $dropdown_align,
		);

		if ( $adapt_mobile_drawer ) {
			$classes[] = 'eb-lang--adapt-drawer';
		}

		if ( $open_on_hover ) {
			$classes[] = 'eb-lang--hover-open';
		}

		$style_chunks = array();
		foreach ( $declarations as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$extra_attrs = array(
			'class' => implode( ' ', array_filter( $classes ) ),
			'style' => implode( ';', $style_chunks ),
		);

		if ( $needs_dropdown ) {
			$extra_attrs['data-eb-lang-dropdown'] = $open_on_hover ? 'hover' : 'click';
		}

		$aria_group_label = isset( $attributes['ariaLabel'] ) && is_string( $attributes['ariaLabel'] ) && '' !== trim( $attributes['ariaLabel'] )
			? sanitize_text_field( trim( $attributes['ariaLabel'] ) )
			: __( 'Language switcher', 'elementary-blocks' );

		$wrapper_attributes = get_block_wrapper_attributes( $extra_attrs );
		$menu_id            = sanitize_html_class( wp_unique_id( 'eb-lang-menu-' ) );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<?php if ( in_array( 'dropdown', $used_modes, true ) && ! empty( $dropdown_items ) ) : ?>
				<div class="eb-lang__view eb-lang__view--dropdown">
					<div class="eb-lang__dropdown">
						<button
							type="button"
							class="eb-lang__btn eb-lang__trigger"
							aria-expanded="false"
							aria-haspopup="true"
							aria-controls="<?php echo esc_attr( $menu_id ); ?>"
							aria-label="<?php echo esc_attr( sprintf( '%s: %s', $aria_group_label, $current_item['label'] ) ); ?>"
						>
							<?php
							echo elementary_blocks_lang_render_item_inner_html( $current_item, $display_opts, $show_globe ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
							?>
							<?php if ( $show_chevron ) : ?>
								<span class="eb-lang__chevron" aria-hidden="true">
									<svg viewBox="0 0 24 24" fill="none" style="fill:none" xmlns="http://www.w3.org/2000/svg" focusable="false">
										<path d="M6 9L12 15L18 9" fill="none" stroke="currentColor" stroke-width="<?php echo esc_attr( $chevron_stroke ); ?>" stroke-linecap="round" stroke-linejoin="round" />
									</svg>
								</span>
							<?php endif; ?>
						</button>

						<ul id="<?php echo esc_attr( $menu_id ); ?>" class="eb-lang__menu" role="list" hidden>
							<?php foreach ( $dropdown_items as $dd_item ) : ?>
								<?php
								$is_curr  = ! empty( $dd_item['isCurrent'] );
								$item_cls = 'eb-lang__menu-link' . ( $is_curr ? ' is-active' : '' );
								$new_tab  = ! empty( $dd_item['openInNewTab'] );
								?>
								<li class="eb-lang__menu-item">
									<a
										href="<?php echo esc_url( $dd_item['url'] ); ?>"
										class="<?php echo esc_attr( $item_cls ); ?>"
										hreflang="<?php echo esc_attr( $dd_item['hreflang'] ); ?>"
										lang="<?php echo esc_attr( $dd_item['hreflang'] ); ?>"
										aria-label="<?php echo esc_attr( $dd_item['label'] ); ?>"
										<?php if ( $is_curr ) : ?>
											aria-current="page"
										<?php endif; ?>
										<?php if ( $new_tab ) : ?>
											target="_blank" rel="noopener noreferrer"
										<?php endif; ?>
									>
										<?php
										echo elementary_blocks_lang_render_item_inner_html( $dd_item, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
										?>
									</a>
								</li>
							<?php endforeach; ?>
						</ul>
					</div>
				</div>
			<?php endif; ?>

			<?php if ( in_array( 'button', $used_modes, true ) && null !== $button_target ) : ?>
				<?php $btn_new_tab = ! empty( $button_target['openInNewTab'] ); ?>
				<div class="eb-lang__view eb-lang__view--button">
					<a
						href="<?php echo esc_url( $button_target['url'] ); ?>"
						class="eb-lang__btn eb-lang__single-link"
						hreflang="<?php echo esc_attr( $button_target['hreflang'] ); ?>"
						lang="<?php echo esc_attr( $button_target['hreflang'] ); ?>"
						aria-label="<?php echo esc_attr( $button_target['label'] ); ?>"
						<?php if ( $btn_new_tab ) : ?>
							target="_blank" rel="noopener noreferrer"
						<?php endif; ?>
					>
						<?php
						echo elementary_blocks_lang_render_item_inner_html( $button_target, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
						?>
					</a>
				</div>
			<?php endif; ?>

			<?php if ( in_array( 'inline', $used_modes, true ) && ! empty( $inline_items ) ) : ?>
				<div class="eb-lang__view eb-lang__view--inline">
					<ul class="eb-lang__inline" role="list" aria-label="<?php echo esc_attr( $aria_group_label ); ?>">
						<?php foreach ( $inline_items as $idx => $in_item ) : ?>
							<?php
							$is_curr  = ! empty( $in_item['isCurrent'] );
							$link_cls = 'eb-lang__btn eb-lang__inline-link' . ( $is_curr ? ' is-active' : '' );
							$new_tab  = ! empty( $in_item['openInNewTab'] );
							?>
							<?php if ( $idx > 0 && '' !== $sep_char ) : ?>
								<li class="eb-lang__sep" aria-hidden="true"><?php echo esc_html( $sep_char ); ?></li>
							<?php endif; ?>
							<li class="eb-lang__inline-item">
								<a
									href="<?php echo esc_url( $in_item['url'] ); ?>"
									class="<?php echo esc_attr( $link_cls ); ?>"
									hreflang="<?php echo esc_attr( $in_item['hreflang'] ); ?>"
									lang="<?php echo esc_attr( $in_item['hreflang'] ); ?>"
									aria-label="<?php echo esc_attr( $in_item['label'] ); ?>"
									<?php if ( $is_curr ) : ?>
										aria-current="page"
									<?php endif; ?>
									<?php if ( $new_tab ) : ?>
										target="_blank" rel="noopener noreferrer"
									<?php endif; ?>
								>
									<?php
									echo elementary_blocks_lang_render_item_inner_html( $in_item, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
									?>
								</a>
							</li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endif; ?>
		</div>
		<?php
	}
}

elementary_blocks_render_language_switcher(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);