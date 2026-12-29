<?php
/**
 * Bundled local SVG flag resolver and accessible flag HTML renderer
 * for Elementary Language Switcher.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Returns the canonical list of bundled local SVG flag codes.
 *
 * @return string[]
 */
function elementary_blocks_lang_get_supported_flag_codes(): array {
	return array(
		'tr', 'us', 'gb', 'de', 'fr', 'es', 'it', 'pt', 'br', 'nl',
		'be', 'at', 'ch', 'ru', 'ua', 'pl', 'cz', 'sk', 'hu', 'ro',
		'bg', 'gr', 'hr', 'rs', 'si', 'ba', 'al', 'mk', 'ee', 'lv',
		'lt', 'se', 'no', 'dk', 'fi', 'is', 'ie', 'ca', 'au', 'mx',
		'ar', 'sa', 'ae', 'eg', 'il', 'ir', 'az', 'ge', 'kz', 'uz',
		'cn', 'tw', 'jp', 'kr', 'in', 'id', 'my', 'th', 'vn', 'ph',
		'za', 'eu',
	);
}

/**
 * Sanitizes a 2-letter flag code and verifies the local SVG asset exists.
 *
 * @param mixed $raw_code Raw flag code.
 * @return string Validated 2-letter code or empty string.
 */
function elementary_blocks_lang_sanitize_flag_code( $raw_code ): string {
	if ( ! is_string( $raw_code ) ) {
		return '';
	}

	$code = strtolower( trim( $raw_code ) );
	if ( '' === $code || 'none' === $code ) {
		return '';
	}

	$aliases = array(
		'uk'      => 'gb',
		'en'      => 'gb',
		'england' => 'gb',
		'usa'     => 'us',
	);
	if ( isset( $aliases[ $code ] ) ) {
		$code = $aliases[ $code ];
	}

	if ( ! in_array( $code, elementary_blocks_lang_get_supported_flag_codes(), true ) ) {
		return '';
	}

	if ( ! file_exists( ELEMENTARY_BLOCKS_PATH . 'assets/flags/4x3/' . $code . '.svg' ) ) {
		return '';
	}

	return $code;
}

/**
 * Returns the local plugin URL for a validated SVG flag code and aspect ratio.
 *
 * @param string $flag_code Validated 2-letter flag code.
 * @param string $shape     Flag shape ('rect', 'rounded', 'circle', 'square').
 * @return string
 */
function elementary_blocks_lang_get_flag_svg_url( string $flag_code, string $shape = 'rect' ): string {
	$clean_code = elementary_blocks_lang_sanitize_flag_code( $flag_code );
	if ( '' === $clean_code ) {
		return '';
	}

	$ratio    = in_array( $shape, array( 'circle', 'square' ), true ) ? '1x1' : '4x3';
	$rel_path = 'assets/flags/' . $ratio . '/' . $clean_code . '.svg';

	if ( ! file_exists( ELEMENTARY_BLOCKS_PATH . $rel_path ) ) {
		$rel_path = 'assets/flags/4x3/' . $clean_code . '.svg';
	}

	return ELEMENTARY_BLOCKS_URL . $rel_path;
}

/**
 * Renders decorative flag HTML (custom Media Library image or bundled local SVG) with aria-hidden="true".
 *
 * @param array<string, mixed> $item       Normalized language item.
 * @param string               $flag_shape Flag shape ('rect', 'rounded', 'circle', 'square').
 * @param int                  $flag_size  Flag width in pixels.
 * @return string
 */
function elementary_blocks_lang_render_flag_html( array $item, string $flag_shape = 'rect', int $flag_size = 20 ): string {
	$is_square = in_array( $flag_shape, array( 'circle', 'square' ), true );
	$width     = max( 12, min( 48, $flag_size ) );
	$height    = $is_square ? $width : (int) round( $width * 0.75 );

	if ( ! empty( $item['customFlagId'] ) ) {
		$att_id = absint( $item['customFlagId'] );
		if ( $att_id > 0 && wp_attachment_is_image( $att_id ) ) {
			$img_html = wp_get_attachment_image(
				$att_id,
				'thumbnail',
				false,
				array(
					'class'         => 'eb-lang__flag-img',
					'alt'           => '',
					'loading'       => false,
					'fetchpriority' => false,
					'decoding'      => 'async',
				)
			);
			if ( '' !== $img_html ) {
				return '<span class="eb-lang__flag" aria-hidden="true">' . $img_html . '</span>';
			}
		}
	}

	$flag_code = isset( $item['flagCode'] ) && is_string( $item['flagCode'] ) ? $item['flagCode'] : '';
	$svg_url   = elementary_blocks_lang_get_flag_svg_url( $flag_code, $flag_shape );

	if ( '' === $svg_url ) {
		return '';
	}

	return sprintf(
		'<span class="eb-lang__flag" aria-hidden="true"><img src="%1$s" alt="" class="eb-lang__flag-img" width="%2$d" height="%3$d" decoding="async" /></span>',
		esc_url( $svg_url ),
		$width,
		$height
	);
}