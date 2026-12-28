<?php
/**
 * Shared server-side sanitization, validation, dynamic meta helpers, motion attributes, image LCP priority and responsive width helpers.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Checks whether Contact Form 7 is installed and active.
 *
 * @return bool
 */
function elementary_blocks_is_cf7_active(): bool {
	return class_exists( 'WPCF7_ContactForm' ) || shortcode_exists( 'contact-form-7' );
}

/**
 * Checks whether Polylang (Free or Pro) is installed and active.
 *
 * @return bool
 */
function elementary_blocks_is_polylang_active(): bool {
	return function_exists( 'pll_the_languages' ) || function_exists( 'PLL' ) || defined( 'POLYLANG_VERSION' );
}

/**
 * Sanitizes an integer attribute using absint() while preserving zero and clamping bounds.
 *
 * @param mixed $value   Raw attribute value.
 * @param int   $default Default fallback integer.
 * @param int   $min     Minimum allowed integer (0 or greater).
 * @param int   $max     Maximum allowed integer.
 * @return int
 */
function elementary_blocks_clamp_int( $value, int $default, int $min, int $max ): int {
	if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
		return $default;
	}

	$int_value = intval( $value );
	if ( $int_value < 0 ) {
		return max( 0, $min );
	}

	return max( $min, min( $max, absint( $int_value ) ) );
}

/**
 * Validates an optional non-negative integer attribute (-1, null or empty means unset).
 *
 * @param mixed $value Raw attribute value.
 * @param int   $min   Minimum allowed integer (0 or greater).
 * @param int   $max   Maximum allowed integer.
 * @return int|null
 */
function elementary_blocks_clamp_optional_int( $value, int $min, int $max ): ?int {
	if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
		return null;
	}

	$int_value = intval( $value );
	if ( $int_value < 0 ) {
		return null;
	}

	return max( $min, min( $max, absint( $int_value ) ) );
}

/**
 * Clamps a float and formats it with a locale-safe dot decimal separator.
 *
 * @param mixed $value    Raw numeric input.
 * @param float $default  Default fallback float.
 * @param float $min      Minimum allowed float.
 * @param float $max      Maximum allowed float.
 * @param int   $decimals Maximum decimal precision.
 * @return string
 */
function elementary_blocks_format_float( $value, float $default, float $min, float $max, int $decimals = 2 ): string {
	$float_value = is_numeric( $value ) ? floatval( $value ) : $default;
	$clamped     = max( $min, min( $max, $float_value ) );
	$formatted   = number_format( $clamped, $decimals, '.', '' );

	if ( false !== strpos( $formatted, '.' ) ) {
		$formatted = rtrim( rtrim( $formatted, '0' ), '.' );
	}

	return '' !== $formatted ? $formatted : '0';
}

/**
 * Validates a string against a strict whitelist.
 *
 * @param mixed    $value   Raw value.
 * @param string[] $allowed Allowed string values.
 * @param string   $default Fallback value.
 * @return string
 */
function elementary_blocks_sanitize_enum( $value, array $allowed, string $default = '' ): string {
	if ( ! is_string( $value ) ) {
		return $default;
	}

	$trimmed = trim( $value );
	return in_array( $trimmed, $allowed, true ) ? $trimmed : $default;
}

/**
 * Strictly validates CSS color values for inline custom properties and scoped CSS.
 *
 * Supports safe keywords, 3/6/4/8-digit hex, rgb/rgba, hsl/hsla and recursive var(--token, fallback).
 *
 * @param mixed  $color    Raw color input.
 * @param string $fallback Fallback value when invalid or empty.
 * @return string
 */
function elementary_blocks_sanitize_css_color( $color, string $fallback = '' ): string {
	if ( ! is_string( $color ) ) {
		return $fallback;
	}

	$color = trim( $color );
	if ( '' === $color || preg_match( '/[;{}<>"\'\\\\]/', $color ) ) {
		return $fallback;
	}

	$keyword_map = array(
		'transparent'  => 'transparent',
		'currentcolor' => 'currentColor',
		'inherit'      => 'inherit',
	);
	$lower_color = strtolower( $color );
	if ( isset( $keyword_map[ $lower_color ] ) ) {
		return $keyword_map[ $lower_color ];
	}

	$valid_hex = sanitize_hex_color( $color );
	if ( is_string( $valid_hex ) && '' !== $valid_hex ) {
		return $valid_hex;
	}

	if ( preg_match( '/^#(?:[0-9a-fA-F]{4}|[0-9a-fA-F]{8})$/', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^rgba?\(\s*\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^hsla?\(\s*-?\d+(?:\.\d+)?(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*(.+))?\s*\)$/', $color, $matches ) ) {
		$property_name = $matches[1];
		if ( isset( $matches[2] ) && '' !== trim( $matches[2] ) ) {
			$validated_fallback = elementary_blocks_sanitize_css_color( trim( $matches[2] ), '' );
			if ( '' === $validated_fallback ) {
				return $fallback;
			}
			return 'var(' . $property_name . ', ' . $validated_fallback . ')';
		}
		return 'var(' . $property_name . ')';
	}

	return $fallback;
}

/**
 * Resolves a WordPress preset color slug or custom color string from block context
 * into a strictly validated CSS color or preset custom property.
 *
 * @param mixed $preset_slug  Preset color slug (e.g. 'contrast', 'base').
 * @param mixed $custom_color Raw custom color value (hex/rgb/hsl).
 * @return string
 */
function elementary_blocks_resolve_context_color( $preset_slug, $custom_color ): string {
	if ( is_string( $preset_slug ) && '' !== trim( $preset_slug ) ) {
		$clean_slug = sanitize_key( trim( $preset_slug ) );
		if ( '' !== $clean_slug ) {
			return 'var(--wp--preset--color--' . $clean_slug . ')';
		}
	}

	return elementary_blocks_sanitize_css_color( $custom_color, '' );
}

/**
 * Validates FSE font-family presets and safe unquoted system font stacks.
 *
 * @param mixed $value Raw font-family value.
 * @return string
 */
function elementary_blocks_sanitize_font_family( $value ): string {
	if ( ! is_string( $value ) ) {
		return '';
	}

	$trimmed = trim( $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'inherit' === strtolower( $trimmed ) ) {
		return 'inherit';
	}

	if ( preg_match( '/^var\(\s*(--wp--preset--font-family--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
		return 'var(' . $matches[1] . ')';
	}

	$unquoted = str_replace( array( '"', "'" ), '', $trimmed );
	$unquoted = preg_replace( '/\s+/', ' ', trim( (string) $unquoted ) );

	if ( is_string( $unquoted ) && '' !== $unquoted && preg_match( '/^[a-zA-Z0-9\s,\-_]+$/', $unquoted ) ) {
		return $unquoted;
	}

	return '';
}

/**
 * Validates FSE font-size presets or positive CSS font sizes (px, rem, em, %).
 *
 * @param mixed $value Raw font-size value.
 * @return string
 */
function elementary_blocks_sanitize_font_size( $value ): string {
	if ( is_int( $value ) || is_float( $value ) ) {
		return $value > 0 ? elementary_blocks_format_float( $value, 16, 1, 200, 2 ) . 'px' : '';
	}

	if ( ! is_string( $value ) ) {
		return '';
	}

	$trimmed = trim( $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( preg_match( '/^var\(\s*(--wp--preset--font-size--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
		return 'var(' . $matches[1] . ')';
	}

	if ( preg_match( '/^\d+(?:\.\d+)?$/', $trimmed ) ) {
		return floatval( $trimmed ) > 0 ? $trimmed . 'px' : '';
	}

	if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)$/', $trimmed, $matches ) ) {
		return floatval( $matches[1] ) > 0 ? $matches[1] . $matches[2] : '';
	}

	return '';
}

/**
 * Validates CSS line-height values.
 *
 * @param mixed $value Raw line-height value.
 * @return string
 */
function elementary_blocks_sanitize_line_height( $value ): string {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}

	$trimmed = trim( (string) $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'normal' === strtolower( $trimmed ) ) {
		return 'normal';
	}

	if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)?$/', $trimmed, $matches ) ) {
		return floatval( $matches[1] ) > 0 ? $trimmed : '';
	}

	return '';
}

/**
 * Validates CSS letter-spacing values (normal, 0, px, rem, em).
 *
 * @param mixed $value Raw letter-spacing value.
 * @return string
 */
function elementary_blocks_sanitize_letter_spacing( $value ): string {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}

	$trimmed = trim( (string) $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'normal' === strtolower( $trimmed ) ) {
		return 'normal';
	}

	if ( '0' === $trimmed || '0px' === $trimmed ) {
		return '0px';
	}

	if ( preg_match( '/^-?\d+(?:\.\d+)?(?:px|rem|em)$/', $trimmed ) ) {
		return $trimmed;
	}

	return '';
}

/**
 * Retrieves the active FSE site body font-family from Global Styles if defined.
 *
 * @return string
 */
function elementary_blocks_get_site_font_family(): string {
	if ( ! function_exists( 'wp_get_global_styles' ) ) {
		return '';
	}

	$global_font = wp_get_global_styles( array( 'typography', 'fontFamily' ) );
	if ( ! is_string( $global_font ) || '' === trim( $global_font ) ) {
		return '';
	}

	return elementary_blocks_sanitize_font_family( $global_font );
}

/**
 * Builds standardized responsive container width (D / T / M, 10%–100%) classes and CSS custom properties.
 *
 * @param array<string, mixed> $attributes Block attributes.
 * @param int                  $min        Minimum percentage allowed.
 * @return array{has_custom: bool, class: string, vars: array<string, string>}
 */
function elementary_blocks_build_width_context( array $attributes, int $min = 10 ): array {
	$w_desktop  = elementary_blocks_clamp_int( $attributes['widthDesktop'] ?? 100, 100, $min, 100 );
	$w_tablet   = elementary_blocks_clamp_int( $attributes['widthTablet'] ?? 100, 100, $min, 100 );
	$w_mobile   = elementary_blocks_clamp_int( $attributes['widthMobile'] ?? 100, 100, $min, 100 );
	$has_custom = ( $w_desktop < 100 || $w_tablet < 100 || $w_mobile < 100 );

	$vars = array(
		'--eb-width-d' => $w_desktop . '%',
		'--eb-width-t' => $w_tablet . '%',
		'--eb-width-m' => $w_mobile . '%',
	);

	if ( $has_custom ) {
		$vars['--eb-w-scale-d'] = elementary_blocks_format_float( $w_desktop / 100, 1.0, 0.1, 1.0, 2 );
		$vars['--eb-w-scale-t'] = elementary_blocks_format_float( $w_tablet / 100, 1.0, 0.1, 1.0, 2 );
		$vars['--eb-w-scale-m'] = elementary_blocks_format_float( $w_mobile / 100, 1.0, 0.1, 1.0, 2 );
	}

	return array(
		'has_custom' => $has_custom,
		'class'      => $has_custom ? 'eb-has-custom-width' : '',
		'vars'       => $vars,
	);
}

/**
 * Builds responsive width context supporting 'auto' shrink-wrap alongside 'full' and 'custom' D/T/M %.
 *
 * @param array<string, mixed> $attributes Block attributes.
 * @param int                  $min        Minimum percentage allowed.
 * @return array{mode: string, has_custom: bool, class: string, vars: array<string, string>}
 */
function elementary_blocks_build_auto_width_context( array $attributes, int $min = 10 ): array {
	$mode = elementary_blocks_sanitize_enum(
		$attributes['widthMode'] ?? 'auto',
		array( 'auto', 'full', 'custom' ),
		'auto'
	);

	if ( 'auto' === $mode ) {
		return array(
			'mode'       => 'auto',
			'has_custom' => false,
			'class'      => 'eb-width-auto',
			'vars'       => array(),
		);
	}

	if ( 'full' === $mode ) {
		return array(
			'mode'       => 'full',
			'has_custom' => false,
			'class'      => 'eb-width-full',
			'vars'       => array(),
		);
	}

	$w_desktop = elementary_blocks_clamp_int( $attributes['widthDesktop'] ?? 100, 100, $min, 100 );
	$w_tablet  = elementary_blocks_clamp_int( $attributes['widthTablet'] ?? 100, 100, $min, 100 );
	$w_mobile  = elementary_blocks_clamp_int( $attributes['widthMobile'] ?? 100, 100, $min, 100 );

	return array(
		'mode'       => 'custom',
		'has_custom' => true,
		'class'      => 'eb-has-custom-width',
		'vars'       => array(
			'--eb-width-d' => $w_desktop . '%',
			'--eb-width-t' => $w_tablet . '%',
			'--eb-width-m' => $w_mobile . '%',
		),
	);
}

/**
 * Resolves smart image loading, fetchpriority and decoding attributes
 * with Above-the-Fold Visible Slice protection to prevent LCP lazy-load penalties and bandwidth contention.
 *
 * @param mixed $raw_mode      Loading mode ('auto', 'lazy', 'eager').
 * @param int   $item_index    Zero-based image index within the block.
 * @param int   $visible_slice Number of items visible in the initial viewport slice (clamped 1..4).
 * @return array<string, string>
 */
function elementary_blocks_resolve_image_loading_attrs( $raw_mode, int $item_index = 0, int $visible_slice = 1 ): array {
	$mode  = elementary_blocks_sanitize_enum( $raw_mode, array( 'auto', 'lazy', 'eager' ), 'auto' );
	$index = max( 0, $item_index );
	$slice = max( 1, min( 4, $visible_slice ) );

	if ( 'lazy' === $mode || $index >= $slice ) {
		return array(
			'loading'  => 'lazy',
			'decoding' => 'async',
		);
	}

	if ( 'eager' === $mode ) {
		if ( 0 === $index ) {
			return array(
				'loading'       => 'eager',
				'fetchpriority' => 'high',
				'decoding'      => 'auto',
			);
		}

		return array(
			'loading'  => 'eager',
			'decoding' => 'async',
		);
	}

	// 'auto' within the initial visible slice: omit 'loading' so WordPress core's
	// native LCP optimization engine assigns fetchpriority="high" or lazy-loading based on page position.
	return array(
		'decoding' => 'async',
	);
}

/**
 * Maps a standardized Elementary shadow preset key ('none', 'sm', 'md', 'lg') to a safe CSS box-shadow value.
 *
 * @param mixed $preset Raw preset key.
 * @return string
 */
function elementary_blocks_resolve_shadow_preset( $preset ): string {
	$clean = elementary_blocks_sanitize_enum( $preset, array( 'none', 'sm', 'md', 'lg' ), 'none' );

	switch ( $clean ) {
		case 'sm':
			return '0 2px 6px rgba(15, 23, 42, 0.07)';
		case 'md':
			return '0 10px 24px -4px rgba(15, 23, 42, 0.12)';
		case 'lg':
			return '0 20px 38px -8px rgba(15, 23, 42, 0.18)';
		default:
			return 'none';
	}
}

/**
 * Builds shared Entrance Motion attributes and CSS custom properties.
 * Returns inactive context with zero frontend overhead when animation is 'none'.
 *
 * @param array<string, mixed> $attributes Block attributes.
 * @return array{active: bool, animation: string, vars: array<string, string>, attrs: array<string, string>}
 */
function elementary_blocks_build_motion_context( array $attributes ): array {
	$animation = elementary_blocks_sanitize_enum(
		$attributes['motionAnimation'] ?? 'none',
		array( 'none', 'fade-in', 'fade-up', 'fade-down', 'zoom-in', 'zoom-out' ),
		'none'
	);

	if ( 'none' === $animation ) {
		return array(
			'active'    => false,
			'animation' => 'none',
			'vars'      => array(),
			'attrs'     => array(),
		);
	}

	$duration = elementary_blocks_clamp_int( $attributes['motionDuration'] ?? 600, 600, 150, 2000 );
	$delay    = elementary_blocks_clamp_int( $attributes['motionDelay'] ?? 0, 0, 0, 3000 );

	return array(
		'active'    => true,
		'animation' => $animation,
		'vars'      => array(
			'--eb-motion-duration' => $duration . 'ms',
			'--eb-motion-delay'    => $delay . 'ms',
		),
		'attrs'     => array(
			'data-eb-motion' => $animation,
		),
	);
}

/**
 * Enqueues shared conditional Entrance Motion CSS and JS assets strictly when an animation is active.
 */
function elementary_blocks_enqueue_motion_assets(): void {
	if ( wp_style_is( 'elementary-blocks-motion', 'registered' ) ) {
		wp_enqueue_style( 'elementary-blocks-motion' );
	}
	if ( wp_script_is( 'elementary-blocks-motion', 'registered' ) ) {
		wp_enqueue_script( 'elementary-blocks-motion' );
	}
}

/**
 * Retrieves a post record only if it is safe to display in the current request context.
 * Blocks unauthorized access to private, draft or password-protected post meta.
 *
 * @param int $post_id Target post ID.
 * @return WP_Post|null
 */
function elementary_blocks_get_viewable_post( int $post_id ): ?WP_Post {
	if ( $post_id <= 0 ) {
		return null;
	}

	$post = get_post( $post_id );
	if ( ! ( $post instanceof WP_Post ) ) {
		return null;
	}

	if ( ! is_post_type_viewable( $post->post_type ) ) {
		return null;
	}

	if ( ! empty( $post->post_password ) && post_password_required( $post ) ) {
		return null;
	}

	if ( 'publish' === $post->post_status ) {
		return $post;
	}

	if ( is_user_logged_in() && current_user_can( 'read_post', $post->ID ) ) {
		return $post;
	}

	return null;
}

/**
 * Validates a public custom meta key and blocks protected internal keys (leading underscore or is_protected_meta).
 *
 * @param mixed  $raw_key   Raw meta key input.
 * @param string $meta_type WordPress meta type ('post' or 'term').
 * @return string Validated public meta key or empty string.
 */
function elementary_blocks_sanitize_public_meta_key( $raw_key, string $meta_type = 'post' ): string {
	if ( ! is_string( $raw_key ) ) {
		return '';
	}

	$key = trim( $raw_key );
	if ( '' === $key || '_' === $key[0] ) {
		return '';
	}

	if ( ! preg_match( '/^[a-zA-Z0-9][a-zA-Z0-9_:\-\.]*$/', $key ) ) {
		return '';
	}

	if ( is_protected_meta( $key, $meta_type ) ) {
		return '';
	}

	return $key;
}

/**
 * Validates a safe frontend link URL supporting http, https, mailto, tel and relative paths.
 *
 * @param mixed $raw_url Raw URL string.
 * @return string Sanitized URL or empty string.
 */
function elementary_blocks_sanitize_link_url( $raw_url ): string {
	if ( ! is_string( $raw_url ) ) {
		return '';
	}

	$trimmed = trim( $raw_url );
	if ( '' === $trimmed ) {
		return '';
	}

	return esc_url_raw( $trimmed, array( 'http', 'https', 'mailto', 'tel' ) );
}

/**
 * Normalizes scalar or simple array custom field values (including common ACF and Meta Box array shapes) into a string.
 *
 * @param mixed $raw_value Raw meta value from get_post_meta() or get_term_meta().
 * @return string
 */
function elementary_blocks_stringify_meta_value( $raw_value ): string {
	if ( null === $raw_value || false === $raw_value ) {
		return '';
	}

	if ( is_bool( $raw_value ) ) {
		return $raw_value ? '1' : '';
	}

	if ( is_scalar( $raw_value ) ) {
		return trim( (string) $raw_value );
	}

	if ( is_array( $raw_value ) ) {
		foreach ( array( 'label', 'title', 'name', 'value', 'url' ) as $preferred_key ) {
			if ( isset( $raw_value[ $preferred_key ] ) && is_scalar( $raw_value[ $preferred_key ] ) ) {
				$candidate = trim( (string) $raw_value[ $preferred_key ] );
				if ( '' !== $candidate ) {
					return $candidate;
				}
			}
		}

		$parts = array();
		foreach ( $raw_value as $item ) {
			if ( is_scalar( $item ) ) {
				$piece = trim( (string) $item );
				if ( '' !== $piece ) {
					$parts[] = $piece;
				}
			} elseif ( is_array( $item ) ) {
				foreach ( array( 'label', 'title', 'name', 'value' ) as $nested_key ) {
					if ( isset( $item[ $nested_key ] ) && is_scalar( $item[ $nested_key ] ) ) {
						$piece = trim( (string) $item[ $nested_key ] );
						if ( '' !== $piece ) {
							$parts[] = $piece;
							break;
						}
					}
				}
			}
		}

		return implode( ', ', $parts );
	}

	return '';
}