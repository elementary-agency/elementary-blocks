<?php
/**
 * Server-side dynamic renderer for Elementary Gallery (elementary/gallery).
 * Supports per-device hybrid Gallery (Mosaic/Grid) & Carousel modes, Asymmetric Carousel ratios,
 * Smart LCP Visible Slice priority, Conditional Lightbox, Responsive Container Width, Card frames,
 * Titles, Item Links, and From Page sourcing.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block default content.
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_gallery_normalize_anchor' ) ) {
	/**
	 * Normalizes an HTML anchor string by stripping leading '#' and whitespace.
	 *
	 * @param string $raw_anchor Raw anchor input.
	 * @return string
	 */
	function elementary_blocks_gallery_normalize_anchor( string $raw_anchor ): string {
		return trim( ltrim( trim( $raw_anchor ), '#' ) );
	}
}

if ( ! function_exists( 'elementary_blocks_gallery_extract_anchor' ) ) {
	/**
	 * Extracts the HTML anchor from a parsed Gutenberg block.
	 *
	 * @param array<string, mixed> $parsed_block Parsed block array from parse_blocks().
	 * @return string
	 */
	function elementary_blocks_gallery_extract_anchor( array $parsed_block ): string {
		if ( ! empty( $parsed_block['attrs']['anchor'] ) && is_string( $parsed_block['attrs']['anchor'] ) ) {
			return elementary_blocks_gallery_normalize_anchor( $parsed_block['attrs']['anchor'] );
		}

		if ( ! empty( $parsed_block['innerHTML'] ) && is_string( $parsed_block['innerHTML'] ) ) {
			if ( preg_match( '/\bid=(["\'])([^"\']+)\1/i', $parsed_block['innerHTML'], $matches ) ) {
				return elementary_blocks_gallery_normalize_anchor( $matches[2] );
			}
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_blocks_gallery_collect_from_blocks' ) ) {
	/**
	 * Recursively traverses parsed blocks (including nested containers and core/block synced patterns)
	 * to collect manual gallery images from elementary/gallery (and legacy elementary/fse-carousel) blocks.
	 *
	 * @param array<int, mixed>   $blocks           Array of parsed blocks.
	 * @param string              $target_anchor    Optional normalized HTML anchor filter.
	 * @param array<int, bool>    $visited_post_ids Visited post/pattern IDs to prevent infinite recursion.
	 * @param array<int, mixed>   $collected        Reference list of deduplicated image items.
	 * @param array<string, bool> $seen_keys        Reference map of seen attachment IDs / URLs.
	 */
	function elementary_blocks_gallery_collect_from_blocks(
		array $blocks,
		string $target_anchor,
		array &$visited_post_ids,
		array &$collected,
		array &$seen_keys
	): void {
		foreach ( $blocks as $parsed_block ) {
			if ( ! is_array( $parsed_block ) ) {
				continue;
			}

			$block_name = $parsed_block['blockName'] ?? '';

			if ( in_array( $block_name, array( 'elementary/gallery', 'elementary/fse-carousel' ), true ) ) {
				$attrs      = isset( $parsed_block['attrs'] ) && is_array( $parsed_block['attrs'] ) ? $parsed_block['attrs'] : array();
				$img_source = isset( $attrs['imageSource'] ) ? (string) $attrs['imageSource'] : 'manual';

				if ( 'manual' === $img_source ) {
					$anchor_matches = true;
					if ( '' !== $target_anchor ) {
						$block_anchor   = elementary_blocks_gallery_extract_anchor( $parsed_block );
						$anchor_matches = ( '' !== $block_anchor && $block_anchor === $target_anchor );
					}

					if ( $anchor_matches && ! empty( $attrs['images'] ) && is_array( $attrs['images'] ) ) {
						foreach ( $attrs['images'] as $img_item ) {
							if ( ! is_array( $img_item ) ) {
								continue;
							}
							$att_id  = isset( $img_item['id'] ) ? absint( $img_item['id'] ) : 0;
							$att_url = isset( $img_item['url'] ) && is_string( $img_item['url'] ) ? trim( $img_item['url'] ) : '';

							if ( $att_id > 0 ) {
								$dedupe_key = 'id:' . $att_id;
							} elseif ( '' !== $att_url ) {
								$dedupe_key = 'url:' . $att_url;
							} else {
								continue;
							}

							if ( ! isset( $seen_keys[ $dedupe_key ] ) ) {
								$seen_keys[ $dedupe_key ] = true;
								$collected[]              = $img_item;
							}
						}
					}
				}
			}

			if ( 'core/block' === $block_name && ! empty( $parsed_block['attrs']['ref'] ) ) {
				$pattern_id = absint( $parsed_block['attrs']['ref'] );
				if ( $pattern_id > 0 && ! isset( $visited_post_ids[ $pattern_id ] ) ) {
					$visited_post_ids[ $pattern_id ] = true;
					$pattern_post                    = get_post( $pattern_id );
					if (
						$pattern_post instanceof WP_Post &&
						'wp_block' === $pattern_post->post_type &&
						'publish' === $pattern_post->post_status &&
						empty( $pattern_post->post_password )
					) {
						$pattern_blocks = parse_blocks( $pattern_post->post_content );
						elementary_blocks_gallery_collect_from_blocks(
							$pattern_blocks,
							$target_anchor,
							$visited_post_ids,
							$collected,
							$seen_keys
						);
					}
				}
			}

			if ( ! empty( $parsed_block['innerBlocks'] ) && is_array( $parsed_block['innerBlocks'] ) ) {
				elementary_blocks_gallery_collect_from_blocks(
					$parsed_block['innerBlocks'],
					$target_anchor,
					$visited_post_ids,
					$collected,
					$seen_keys
				);
			}
		}
	}
}

if ( ! function_exists( 'elementary_blocks_gallery_resolve_from_page' ) ) {
	/**
	 * Resolves manual gallery images from a target WordPress Page ID and optional HTML anchor.
	 *
	 * @param int    $source_page_id Target page ID.
	 * @param string $source_anchor  Optional HTML anchor.
	 * @return array<int, mixed>
	 */
	function elementary_blocks_gallery_resolve_from_page( int $source_page_id, string $source_anchor ): array {
		if ( $source_page_id <= 0 ) {
			return array();
		}

		$current_post_id  = get_the_ID();
		$visited_post_ids = array();
		if ( is_int( $current_post_id ) && $current_post_id > 0 ) {
			$visited_post_ids[ $current_post_id ] = true;
		}
		$visited_post_ids[ $source_page_id ] = true;

		$target_post = get_post( $source_page_id );
		if (
			! ( $target_post instanceof WP_Post ) ||
			! is_post_type_viewable( $target_post->post_type ) ||
			'publish' !== $target_post->post_status ||
			! empty( $target_post->post_password ) ||
			'' === trim( $target_post->post_content )
		) {
			return array();
		}

		$normalized_anchor = elementary_blocks_gallery_normalize_anchor( $source_anchor );
		$parsed_blocks     = parse_blocks( $target_post->post_content );
		$collected         = array();
		$seen_keys         = array();

		elementary_blocks_gallery_collect_from_blocks(
			$parsed_blocks,
			$normalized_anchor,
			$visited_post_ids,
			$collected,
			$seen_keys
		);

		return $collected;
	}
}

if ( ! function_exists( 'elementary_blocks_render_gallery' ) ) {
	/**
	 * Renders the Elementary Gallery block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	function elementary_blocks_render_gallery( array $attributes ): void {
		$valid_modes  = array( 'gallery', 'carousel' );
		$mode_desktop = elementary_blocks_sanitize_enum( $attributes['modeDesktop'] ?? 'gallery', $valid_modes, 'gallery' );
		$mode_tablet  = elementary_blocks_sanitize_enum( $attributes['modeTablet'] ?? 'gallery', $valid_modes, 'gallery' );
		$mode_mobile  = elementary_blocks_sanitize_enum( $attributes['modeMobile'] ?? 'carousel', $valid_modes, 'carousel' );

		$needs_carousel      = (
			'carousel' === $mode_desktop ||
			'carousel' === $mode_tablet ||
			'carousel' === $mode_mobile
		);
		$asymmetric_carousel = $needs_carousel && ! empty( $attributes['asymmetricCarousel'] );

		$image_source = elementary_blocks_sanitize_enum( $attributes['imageSource'] ?? 'manual', array( 'manual', 'from_page' ), 'manual' );

		$show_title            = ! empty( $attributes['showTitle'] );
		$enable_item_links     = ! empty( $attributes['enableItemLinks'] );
		$open_links_new_tab    = ! empty( $attributes['openLinksInNewTab'] );
		$enable_lightbox       = ! empty( $attributes['enableLightbox'] ) && ! $enable_item_links;
		$show_lightbox_counter = ! isset( $attributes['showLightboxCounter'] ) || ! empty( $attributes['showLightboxCounter'] );

		$shuffle_on_init = false;

		if ( 'from_page' === $image_source ) {
			$source_page_id = isset( $attributes['sourcePageId'] ) ? absint( $attributes['sourcePageId'] ) : 0;
			$source_anchor  = isset( $attributes['sourceAnchor'] ) && is_string( $attributes['sourceAnchor'] ) ? $attributes['sourceAnchor'] : '';
			$item_limit     = elementary_blocks_clamp_int( $attributes['itemLimit'] ?? 20, 20, 0, 200 );
			$item_order     = elementary_blocks_sanitize_enum( $attributes['itemOrder'] ?? 'random', array( 'random', 'original', 'reverse' ), 'random' );

			$raw_images = elementary_blocks_gallery_resolve_from_page( $source_page_id, $source_anchor );

			if ( ! empty( $raw_images ) ) {
				if ( 'reverse' === $item_order ) {
					$raw_images = array_reverse( $raw_images );
				} elseif ( 'random' === $item_order ) {
					shuffle( $raw_images );
					if ( $needs_carousel ) {
						$shuffle_on_init = true;
					}
				}

				if ( $item_limit > 0 && count( $raw_images ) > $item_limit ) {
					$raw_images = array_slice( $raw_images, 0, $item_limit );
				}
			}
		} else {
			$raw_images = isset( $attributes['images'] ) && is_array( $attributes['images'] ) ? $attributes['images'] : array();
		}

		if ( empty( $raw_images ) ) {
			return;
		}

		$cols_desktop = elementary_blocks_clamp_int( $attributes['columnsDesktop'] ?? 4, 4, 1, 8 );
		$cols_tablet  = elementary_blocks_clamp_int( $attributes['columnsTablet'] ?? 2, 2, 1, 8 );
		$cols_mobile  = elementary_blocks_clamp_int( $attributes['columnsMobile'] ?? 1, 1, 1, 8 );

		$spv_desktop = elementary_blocks_clamp_int( $attributes['slidesPerViewDesktop'] ?? 3, 3, 1, 8 );
		$spv_tablet  = elementary_blocks_clamp_int( $attributes['slidesPerViewTablet'] ?? 2, 2, 1, 8 );
		$spv_mobile  = elementary_blocks_clamp_int( $attributes['slidesPerViewMobile'] ?? 1, 1, 1, 8 );

		$image_size   = elementary_blocks_sanitize_enum(
			$attributes['imageSize'] ?? 'large',
			array( 'full', 'large', 'medium_large', 'medium' ),
			'large'
		);
		$loading_mode = elementary_blocks_sanitize_enum(
			$attributes['loadingMode'] ?? 'auto',
			array( 'auto', 'lazy', 'eager' ),
			'auto'
		);
		$object_fit   = elementary_blocks_sanitize_enum( $attributes['objectFit'] ?? 'cover', array( 'cover', 'contain' ), 'cover' );

		// Visible Slice Protection: prioritize only the initial visible row / viewport slice.
		$initial_visible_slice = ( 'carousel' === $mode_desktop ) ? $spv_desktop : $cols_desktop;

		$allowed_ratios      = array( 'original', '2:3', '3:4', '4:5', '1:1', '4:3', '3:2', '16:9' );
		$legacy_aspect_ratio = elementary_blocks_sanitize_enum( $attributes['aspectRatio'] ?? 'original', $allowed_ratios, 'original' );

		$resolve_device_ratio = static function ( $raw_val ) use ( $allowed_ratios, $legacy_aspect_ratio ): string {
			if ( is_string( $raw_val ) && '' !== $raw_val && in_array( $raw_val, $allowed_ratios, true ) ) {
				return $raw_val;
			}
			return $legacy_aspect_ratio;
		};

		$ratio_desktop = $resolve_device_ratio( $attributes['aspectRatioDesktop'] ?? '' );
		$ratio_tablet  = $resolve_device_ratio( $attributes['aspectRatioTablet'] ?? '' );
		$ratio_mobile  = $resolve_device_ratio( $attributes['aspectRatioMobile'] ?? '' );

		$ratio_to_css = static function ( string $ratio ): string {
			return ( 'original' !== $ratio ) ? str_replace( ':', ' / ', $ratio ) : 'auto';
		};

		$item_class_attr = $needs_carousel ? 'eb-gallery-item swiper-slide' : 'eb-gallery-item';
		$item_markups    = array();
		$valid_index     = 0;

		foreach ( $raw_images as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$attachment_id = isset( $item['id'] ) ? absint( $item['id'] ) : 0;
			$img_html      = '';
			$full_url      = '';
			$resolved_alt  = '';

			$loading_attrs = elementary_blocks_resolve_image_loading_attrs(
				$loading_mode,
				$valid_index,
				$initial_visible_slice
			);

			if ( $attachment_id > 0 ) {
				$img_attrs = array(
					'class'     => 'eb-gallery-card__image',
					'draggable' => 'false',
				);
				$img_attrs = array_merge( $img_attrs, $loading_attrs );

				$img_html = wp_get_attachment_image(
					$attachment_id,
					$image_size,
					false,
					$img_attrs
				);

				if ( $enable_lightbox && '' !== $img_html ) {
					$full_url     = (string) wp_get_attachment_image_url( $attachment_id, 'full' );
					$meta_alt     = get_post_meta( $attachment_id, '_wp_attachment_image_alt', true );
					$resolved_alt = is_string( $meta_alt ) ? trim( $meta_alt ) : '';
				}
			}

			if ( '' === $img_html && ! empty( $item['url'] ) ) {
				$fallback_url = esc_url( $item['url'] );
				$fallback_alt = isset( $item['alt'] ) && is_string( $item['alt'] ) ? $item['alt'] : '';
				if ( '' !== $fallback_url ) {
					$fallback_parts = array(
						sprintf( 'src="%s"', $fallback_url ),
						sprintf( 'alt="%s"', esc_attr( $fallback_alt ) ),
						'class="eb-gallery-card__image"',
						'draggable="false"',
					);
					foreach ( $loading_attrs as $attr_name => $attr_val ) {
						$fallback_parts[] = sprintf( '%s="%s"', esc_attr( $attr_name ), esc_attr( $attr_val ) );
					}
					$img_html     = '<img ' . implode( ' ', $fallback_parts ) . ' />';
					$full_url     = $fallback_url;
					$resolved_alt = trim( $fallback_alt );
				}
			}

			if ( '' !== $img_html ) {
				$valid_index++;

				$card_inner = '<div class="eb-gallery-card__media">' . $img_html . '</div>';

				if ( $show_title ) {
					$has_custom_title = array_key_exists( 'title', $item );
					$item_title       = $has_custom_title && is_string( $item['title'] ) ? trim( $item['title'] ) : '';

					if ( ! $has_custom_title && $attachment_id > 0 ) {
						$item_title = trim( (string) get_the_title( $attachment_id ) );
					}

					if ( '' !== $item_title ) {
						$card_inner .= '<div class="eb-gallery-card__title">' . esc_html( $item_title ) . '</div>';
					}
				}

				$item_link = '';
				if ( $enable_item_links && ! empty( $item['linkUrl'] ) && is_string( $item['linkUrl'] ) ) {
					$item_link = esc_url( trim( $item['linkUrl'] ) );
				}

				$link_attrs = '';
				if ( '' !== $item_link && $open_links_new_tab ) {
					$link_attrs = ' target="_blank" rel="noopener noreferrer"';
				}

				if ( '' !== $item_link ) {
					$card_markup = sprintf(
						'<a href="%s" class="eb-gallery-card eb-gallery-card--link"%s>%s</a>',
						$item_link,
						$link_attrs,
						$card_inner
					);
				} elseif ( $enable_lightbox ) {
					if ( '' === $full_url && ! empty( $item['url'] ) ) {
						$full_url = esc_url( $item['url'] );
					}
					if ( '' === $resolved_alt && ! empty( $item['alt'] ) && is_string( $item['alt'] ) ) {
						$resolved_alt = trim( $item['alt'] );
					}
					$aria_label = ( '' !== $resolved_alt )
						? sprintf(
							/* translators: %s: image alt text. */
							__( 'Open image in fullscreen: %s', 'elementary-blocks' ),
							$resolved_alt
						)
						: sprintf(
							/* translators: %d: image position number. */
							__( 'Open image %d in fullscreen', 'elementary-blocks' ),
							$valid_index
						);

					$card_markup = sprintf(
						'<button type="button" class="eb-gallery-card eb-lightbox-trigger" data-eb-full-src="%s" data-eb-alt="%s" aria-label="%s">%s</button>',
						esc_url( $full_url ),
						esc_attr( $resolved_alt ),
						esc_attr( $aria_label ),
						$card_inner
					);
				} else {
					$card_markup = '<div class="eb-gallery-card">' . $card_inner . '</div>';
				}

				$parity_class = '';
				if ( $asymmetric_carousel ) {
					$parity_class = ( 1 === ( $valid_index % 2 ) ) ? ' eb-gallery-item--odd' : ' eb-gallery-item--even';
				}

				$item_markups[] = '<div class="' . esc_attr( $item_class_attr . $parity_class ) . '">' . $card_markup . '</div>';
			}
		}

		$total_items = count( $item_markups );
		if ( 0 === $total_items ) {
			return;
		}

		$width_ctx = elementary_blocks_build_width_context( $attributes, 10 );

		$gap_desktop = elementary_blocks_clamp_int( $attributes['slideGapDesktop'] ?? 24, 24, 0, 80 );
		$gap_tablet  = elementary_blocks_clamp_int( $attributes['slideGapTablet'] ?? 16, 16, 0, 80 );
		$gap_mobile  = elementary_blocks_clamp_int( $attributes['slideGapMobile'] ?? 12, 12, 0, 80 );

		$enable_hover_zoom   = ! empty( $attributes['enableHoverZoom'] );
		$zoom_scale_css      = elementary_blocks_format_float( $attributes['zoomScale'] ?? 1.05, 1.05, 1.01, 1.30, 2 );
		$zoom_duration       = elementary_blocks_clamp_int( $attributes['zoomDuration'] ?? 300, 300, 100, 1000 );
		$image_border_radius = elementary_blocks_clamp_int( $attributes['imageBorderRadius'] ?? 8, 8, 0, 64 );
		$enable_image_shadow = ! empty( $attributes['enableImageShadow'] );

		$card_padding            = elementary_blocks_clamp_int( $attributes['cardPadding'] ?? 0, 0, 0, 48 );
		$card_bg_color           = elementary_blocks_sanitize_css_color( $attributes['cardBgColor'] ?? null, 'transparent' );
		$card_border_color       = elementary_blocks_sanitize_css_color( $attributes['cardBorderColor'] ?? null, 'transparent' );
		$card_border_hover_color = elementary_blocks_sanitize_css_color( $attributes['cardBorderHoverColor'] ?? null, $card_border_color );
		$card_border_width       = elementary_blocks_clamp_int( $attributes['cardBorderWidth'] ?? 0, 0, 0, 8 );
		$card_border_radius      = elementary_blocks_clamp_int( $attributes['cardBorderRadius'] ?? 12, 12, 0, 64 );

		$title_align          = elementary_blocks_sanitize_enum( $attributes['titleAlign'] ?? 'center', array( 'left', 'center', 'right' ), 'center' );
		$title_font_size      = elementary_blocks_clamp_int( $attributes['titleFontSize'] ?? 16, 16, 10, 40 );
		$title_font_weight    = elementary_blocks_sanitize_enum( $attributes['titleFontWeight'] ?? '500', array( '400', '500', '600', '700' ), '500' );
		$title_color          = elementary_blocks_sanitize_css_color( $attributes['titleColor'] ?? null, '#374151' );
		$title_hover_color    = elementary_blocks_sanitize_css_color( $attributes['titleHoverColor'] ?? null, $title_color );
		$title_spacing_top    = elementary_blocks_clamp_int( $attributes['titleSpacingTop'] ?? 16, 16, 0, 48 );
		$title_spacing_bottom = elementary_blocks_clamp_int( $attributes['titleSpacingBottom'] ?? 4, 4, 0, 48 );

		$classes = array(
			'eb-gallery',
			'eb-gallery--d-' . $mode_desktop,
			'eb-gallery--t-' . $mode_tablet,
			'eb-gallery--m-' . $mode_mobile,
			( 'original' === $ratio_desktop ) ? 'eb-gallery--mosaic-d' : 'eb-gallery--fixed-d',
			( 'original' === $ratio_tablet ) ? 'eb-gallery--mosaic-t' : 'eb-gallery--fixed-t',
			( 'original' === $ratio_mobile ) ? 'eb-gallery--mosaic-m' : 'eb-gallery--fixed-m',
		);

		if ( '' !== $width_ctx['class'] ) {
			$classes[] = $width_ctx['class'];
		}
		if ( $enable_hover_zoom ) {
			$classes[] = 'eb-gallery--hover-zoom';
		}
		if ( $enable_lightbox ) {
			$classes[] = 'eb-gallery--has-lightbox';
		}
		if ( $enable_image_shadow ) {
			$classes[] = 'eb-gallery--image-shadow';
		}

		$style_vars = array_merge(
			$width_ctx['vars'],
			array(
				'--eb-gal-cols-desktop'            => (string) $cols_desktop,
				'--eb-gal-cols-tablet'             => (string) $cols_tablet,
				'--eb-gal-cols-mobile'             => (string) $cols_mobile,
				'--eb-gal-gap-desktop'             => $gap_desktop . 'px',
				'--eb-gal-gap-tablet'              => $gap_tablet . 'px',
				'--eb-gal-gap-mobile'              => $gap_mobile . 'px',
				'--eb-gal-ratio-desktop'           => $ratio_to_css( $ratio_desktop ),
				'--eb-gal-ratio-tablet'            => $ratio_to_css( $ratio_tablet ),
				'--eb-gal-ratio-mobile'            => $ratio_to_css( $ratio_mobile ),
				'--eb-gal-image-radius'            => $image_border_radius . 'px',
				'--eb-gal-card-padding'            => $card_padding . 'px',
				'--eb-gal-card-bg'                 => $card_bg_color,
				'--eb-gal-card-border-color'       => $card_border_color,
				'--eb-gal-card-border-hover-color' => $card_border_hover_color,
				'--eb-gal-card-border-width'       => $card_border_width . 'px',
				'--eb-gal-card-radius'             => $card_border_radius . 'px',
				'--eb-gal-title-align'             => $title_align,
				'--eb-gal-title-size'              => $title_font_size . 'px',
				'--eb-gal-title-weight'            => $title_font_weight,
				'--eb-gal-title-color'             => $title_color,
				'--eb-gal-title-hover-color'       => $title_hover_color,
				'--eb-gal-title-top'               => $title_spacing_top . 'px',
				'--eb-gal-title-bottom'            => $title_spacing_bottom . 'px',
				'--eb-gal-object-fit'              => $object_fit,
				'--eb-gal-zoom-scale'              => $zoom_scale_css,
				'--eb-gal-zoom-duration'           => $zoom_duration . 'ms',
			)
		);

		if ( $asymmetric_carousel ) {
			$alt_ratio_desktop = elementary_blocks_sanitize_enum( $attributes['secondaryAspectRatioDesktop'] ?? '1:1', $allowed_ratios, '1:1' );
			$alt_ratio_tablet  = elementary_blocks_sanitize_enum( $attributes['secondaryAspectRatioTablet'] ?? '1:1', $allowed_ratios, '1:1' );
			$alt_ratio_mobile  = elementary_blocks_sanitize_enum( $attributes['secondaryAspectRatioMobile'] ?? '1:1', $allowed_ratios, '1:1' );
			$asym_align_raw    = elementary_blocks_sanitize_enum( $attributes['asymmetricAlign'] ?? 'center', array( 'top', 'center', 'bottom' ), 'center' );
			$asym_align_map    = array(
				'top'    => 'flex-start',
				'center' => 'center',
				'bottom' => 'flex-end',
			);

			$classes[] = 'eb-gallery--asym';
			$classes[] = ( 'original' === $alt_ratio_desktop ) ? 'eb-gallery--alt-mosaic-d' : 'eb-gallery--alt-fixed-d';
			$classes[] = ( 'original' === $alt_ratio_tablet ) ? 'eb-gallery--alt-mosaic-t' : 'eb-gallery--alt-fixed-t';
			$classes[] = ( 'original' === $alt_ratio_mobile ) ? 'eb-gallery--alt-mosaic-m' : 'eb-gallery--alt-fixed-m';

			$style_vars['--eb-gal-ratio-alt-desktop'] = $ratio_to_css( $alt_ratio_desktop );
			$style_vars['--eb-gal-ratio-alt-tablet']  = $ratio_to_css( $alt_ratio_tablet );
			$style_vars['--eb-gal-ratio-alt-mobile']  = $ratio_to_css( $alt_ratio_mobile );
			$style_vars['--eb-gal-asym-align']        = $asym_align_map[ $asym_align_raw ];
		}

		if ( $enable_lightbox ) {
			wp_enqueue_style( 'elementary-blocks-lightbox' );
			wp_enqueue_script( 'elementary-blocks-lightbox' );
		}

		$any_arrows_enabled          = false;
		$any_dots_enabled            = false;
		$arrow_icon_stroke_width_css = '2';
		$frontend_config             = null;

		if ( $needs_carousel ) {
			wp_enqueue_style( 'elementary-blocks-swiper' );
			wp_enqueue_script( 'elementary-blocks-gallery-view' );

			$spg_desktop = elementary_blocks_clamp_int( $attributes['slidesPerGroupDesktop'] ?? 1, 1, 1, 8 );
			$spg_tablet  = elementary_blocks_clamp_int( $attributes['slidesPerGroupTablet'] ?? 1, 1, 1, 8 );
			$spg_mobile  = elementary_blocks_clamp_int( $attributes['slidesPerGroupMobile'] ?? 1, 1, 1, 8 );

			$can_slide_desktop = ( 'carousel' === $mode_desktop ) && ( $total_items > $spv_desktop );
			$can_slide_tablet  = ( 'carousel' === $mode_tablet ) && ( $total_items > $spv_tablet );
			$can_slide_mobile  = ( 'carousel' === $mode_mobile ) && ( $total_items > $spv_mobile );

			$show_arrows_desktop = ! empty( $attributes['showArrowsDesktop'] ) && $can_slide_desktop;
			$show_arrows_tablet  = ! empty( $attributes['showArrowsTablet'] ) && $can_slide_tablet;
			$show_arrows_mobile  = ! empty( $attributes['showArrowsMobile'] ) && $can_slide_mobile;

			$show_dots_desktop = ! empty( $attributes['showDotsDesktop'] ) && $can_slide_desktop;
			$show_dots_tablet  = ! empty( $attributes['showDotsTablet'] ) && $can_slide_tablet;
			$show_dots_mobile  = ! empty( $attributes['showDotsMobile'] ) && $can_slide_mobile;

			$arrow_pos_desktop = elementary_blocks_sanitize_enum( $attributes['arrowPositionDesktop'] ?? 'outside', array( 'inside', 'outside' ), 'outside' );
			$arrow_pos_tablet  = elementary_blocks_sanitize_enum( $attributes['arrowPositionTablet'] ?? 'inside', array( 'inside', 'outside' ), 'inside' );
			$arrow_pos_mobile  = elementary_blocks_sanitize_enum( $attributes['arrowPositionMobile'] ?? 'inside', array( 'inside', 'outside' ), 'inside' );

			$arrow_size_desktop = elementary_blocks_clamp_int( $attributes['arrowButtonSizeDesktop'] ?? 44, 44, 24, 72 );
			$arrow_size_tablet  = elementary_blocks_clamp_int( $attributes['arrowButtonSizeTablet'] ?? 40, 40, 24, 72 );
			$arrow_size_mobile  = elementary_blocks_clamp_int( $attributes['arrowButtonSizeMobile'] ?? 36, 36, 24, 72 );

			$arrow_icon_desktop          = elementary_blocks_clamp_int( $attributes['arrowIconSizeDesktop'] ?? 20, 20, 12, 40 );
			$arrow_icon_tablet           = elementary_blocks_clamp_int( $attributes['arrowIconSizeTablet'] ?? 18, 18, 12, 40 );
			$arrow_icon_mobile           = elementary_blocks_clamp_int( $attributes['arrowIconSizeMobile'] ?? 16, 16, 12, 40 );
			$arrow_icon_stroke_width_css = elementary_blocks_format_float( $attributes['arrowIconStrokeWidth'] ?? 2.0, 2.0, 0.5, 4.0, 2 );

			$arrow_offset_desktop = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetDesktop'] ?? 16, 16, 0, 48 );
			$arrow_offset_tablet  = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetTablet'] ?? 12, 12, 0, 48 );
			$arrow_offset_mobile  = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetMobile'] ?? 8, 8, 0, 48 );

			$stage_pad_desktop = ( $show_arrows_desktop && 'outside' === $arrow_pos_desktop ) ? ( $arrow_size_desktop + $arrow_offset_desktop ) . 'px' : '0px';
			$stage_pad_tablet  = ( $show_arrows_tablet && 'outside' === $arrow_pos_tablet ) ? ( $arrow_size_tablet + $arrow_offset_tablet ) . 'px' : '0px';
			$stage_pad_mobile  = ( $show_arrows_mobile && 'outside' === $arrow_pos_mobile ) ? ( $arrow_size_mobile + $arrow_offset_mobile ) . 'px' : '0px';

			$arrow_css_pos_desktop = ( 'outside' === $arrow_pos_desktop ) ? '0px' : $arrow_offset_desktop . 'px';
			$arrow_css_pos_tablet  = ( 'outside' === $arrow_pos_tablet ) ? '0px' : $arrow_offset_tablet . 'px';
			$arrow_css_pos_mobile  = ( 'outside' === $arrow_pos_mobile ) ? '0px' : $arrow_offset_mobile . 'px';

			$infinite_loop    = ! empty( $attributes['infiniteLoop'] );
			$autoplay         = ! empty( $attributes['autoplay'] );
			$autoplay_delay   = elementary_blocks_clamp_int( $attributes['autoplayDelay'] ?? 3500, 3500, 1000, 15000 );
			$transition_speed = elementary_blocks_clamp_int( $attributes['transitionSpeed'] ?? 500, 500, 100, 2000 );
			$pause_on_hover   = ! empty( $attributes['pauseOnHover'] );

			$arrow_icon_color         = elementary_blocks_sanitize_css_color( $attributes['arrowIconColor'] ?? null, '#111827' );
			$arrow_icon_hover_color   = elementary_blocks_sanitize_css_color( $attributes['arrowIconHoverColor'] ?? null, '#FFFFFF' );
			$arrow_bg_color           = elementary_blocks_sanitize_css_color( $attributes['arrowBgColor'] ?? null, '#FFFFFF' );
			$arrow_bg_hover_color     = elementary_blocks_sanitize_css_color( $attributes['arrowBgHoverColor'] ?? null, '#111827' );
			$arrow_border_color       = elementary_blocks_sanitize_css_color( $attributes['arrowBorderColor'] ?? null, '#E5E7EB' );
			$arrow_border_hover_color = elementary_blocks_sanitize_css_color( $attributes['arrowBorderHoverColor'] ?? null, '#111827' );
			$arrow_border_width       = elementary_blocks_clamp_int( $attributes['arrowBorderWidth'] ?? 1, 1, 0, 6 );
			$arrow_border_radius      = elementary_blocks_clamp_int( $attributes['arrowBorderRadius'] ?? 50, 50, 0, 50 );

			$dot_size           = elementary_blocks_clamp_int( $attributes['dotSize'] ?? 8, 8, 4, 20 );
			$dot_spacing        = elementary_blocks_clamp_int( $attributes['dotSpacing'] ?? 8, 8, 2, 24 );
			$dot_top_spacing    = elementary_blocks_clamp_int( $attributes['dotTopSpacing'] ?? 16, 16, 0, 48 );
			$dot_inactive_color = elementary_blocks_sanitize_css_color( $attributes['dotInactiveColor'] ?? null, '#D1D5DB' );
			$dot_active_color   = elementary_blocks_sanitize_css_color( $attributes['dotActiveColor'] ?? null, '#111827' );

			$style_vars = array_merge(
				$style_vars,
				array(
					'--eb-gal-spv-desktop'              => (string) $spv_desktop,
					'--eb-gal-spv-tablet'               => (string) $spv_tablet,
					'--eb-gal-spv-mobile'               => (string) $spv_mobile,
					'--eb-gal-stage-pad-desktop'        => $stage_pad_desktop,
					'--eb-gal-stage-pad-tablet'         => $stage_pad_tablet,
					'--eb-gal-stage-pad-mobile'         => $stage_pad_mobile,
					'--eb-gal-arrow-pos-desktop'        => $arrow_css_pos_desktop,
					'--eb-gal-arrow-pos-tablet'         => $arrow_css_pos_tablet,
					'--eb-gal-arrow-pos-mobile'         => $arrow_css_pos_mobile,
					'--eb-gal-arrow-size-desktop'       => $arrow_size_desktop . 'px',
					'--eb-gal-arrow-size-tablet'        => $arrow_size_tablet . 'px',
					'--eb-gal-arrow-size-mobile'        => $arrow_size_mobile . 'px',
					'--eb-gal-arrow-icon-desktop'       => $arrow_icon_desktop . 'px',
					'--eb-gal-arrow-icon-tablet'        => $arrow_icon_tablet . 'px',
					'--eb-gal-arrow-icon-mobile'        => $arrow_icon_mobile . 'px',
					'--eb-gal-arrow-stroke-width'       => $arrow_icon_stroke_width_css,
					'--eb-gal-transition-speed'         => $transition_speed . 'ms',
					'--eb-gal-arrow-color'              => $arrow_icon_color,
					'--eb-gal-arrow-hover-color'        => $arrow_icon_hover_color,
					'--eb-gal-arrow-bg'                 => $arrow_bg_color,
					'--eb-gal-arrow-hover-bg'           => $arrow_bg_hover_color,
					'--eb-gal-arrow-border-color'       => $arrow_border_color,
					'--eb-gal-arrow-hover-border-color' => $arrow_border_hover_color,
					'--eb-gal-arrow-border-width'       => $arrow_border_width . 'px',
					'--eb-gal-arrow-radius'             => $arrow_border_radius . '%',
					'--eb-gal-dot-size'                 => $dot_size . 'px',
					'--eb-gal-dot-spacing'              => $dot_spacing . 'px',
					'--eb-gal-dot-top-spacing'          => $dot_top_spacing . 'px',
					'--eb-gal-dot-inactive-color'       => $dot_inactive_color,
					'--eb-gal-dot-active-color'         => $dot_active_color,
				)
			);

			if ( ! $show_arrows_desktop ) {
				$classes[] = 'eb-gallery--hide-arrows-d';
			}
			if ( ! $show_arrows_tablet ) {
				$classes[] = 'eb-gallery--hide-arrows-t';
			}
			if ( ! $show_arrows_mobile ) {
				$classes[] = 'eb-gallery--hide-arrows-m';
			}
			if ( ! $show_dots_desktop ) {
				$classes[] = 'eb-gallery--hide-dots-d';
			}
			if ( ! $show_dots_tablet ) {
				$classes[] = 'eb-gallery--hide-dots-t';
			}
			if ( ! $show_dots_mobile ) {
				$classes[] = 'eb-gallery--hide-dots-m';
			}

			$any_arrows_enabled = $show_arrows_desktop || $show_arrows_tablet || $show_arrows_mobile;
			$any_dots_enabled   = $show_dots_desktop || $show_dots_tablet || $show_dots_mobile;

			$frontend_config = array(
				'totalSlides'     => $total_items,
				'shuffleOnInit'   => $shuffle_on_init,
				'infiniteLoop'    => $infinite_loop,
				'autoplay'        => $autoplay,
				'autoplayDelay'   => $autoplay_delay,
				'transitionSpeed' => $transition_speed,
				'pauseOnHover'    => $pause_on_hover,
				'desktop'         => array(
					'mode'           => $mode_desktop,
					'slidesPerView'  => $spv_desktop,
					'slidesPerGroup' => $spg_desktop,
					'gap'            => $gap_desktop,
					'showArrows'     => $show_arrows_desktop,
					'showDots'       => $show_dots_desktop,
				),
				'tablet'          => array(
					'mode'           => $mode_tablet,
					'slidesPerView'  => $spv_tablet,
					'slidesPerGroup' => $spg_tablet,
					'gap'            => $gap_tablet,
					'showArrows'     => $show_arrows_tablet,
					'showDots'       => $show_dots_tablet,
				),
				'mobile'          => array(
					'mode'           => $mode_mobile,
					'slidesPerView'  => $spv_mobile,
					'slidesPerGroup' => $spg_mobile,
					'gap'            => $gap_mobile,
					'showArrows'     => $show_arrows_mobile,
					'showDots'       => $show_dots_mobile,
				),
			);
		}

		$style_chunks = array();
		foreach ( $style_vars as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$all_carousel = (
			'carousel' === $mode_desktop &&
			'carousel' === $mode_tablet &&
			'carousel' === $mode_mobile
		);

		$wrapper_args = array(
			'class'      => implode( ' ', $classes ),
			'style'      => implode( ';', $style_chunks ),
			'role'       => 'region',
			'aria-label' => $all_carousel
				? __( 'Image carousel gallery', 'elementary-blocks' )
				: __( 'Image gallery', 'elementary-blocks' ),
		);

		if ( $all_carousel ) {
			$wrapper_args['aria-roledescription'] = 'carousel';
		}

		if ( null !== $frontend_config ) {
			$wrapper_args['data-eb-gallery-config'] = wp_json_encode( $frontend_config );
		}

		if ( $enable_lightbox ) {
			$wrapper_args['data-eb-lightbox']         = 'true';
			$wrapper_args['data-eb-lightbox-counter'] = $show_lightbox_counter ? 'true' : 'false';
		}

		$wrapper_attributes = get_block_wrapper_attributes( $wrapper_args );
		$viewport_class     = $needs_carousel ? 'eb-gallery-viewport swiper' : 'eb-gallery-viewport';
		$track_class        = $needs_carousel ? 'eb-gallery-track swiper-wrapper' : 'eb-gallery-track';
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-gallery-shell">
				<div class="eb-gallery-stage">
					<div class="<?php echo esc_attr( $viewport_class ); ?>">
						<div class="<?php echo esc_attr( $track_class ); ?>">
							<?php echo implode( '', $item_markups ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
						</div>
					</div>
					<?php if ( $any_arrows_enabled ) : ?>
						<button type="button" class="eb-gallery-arrow eb-gallery-arrow--prev" aria-label="<?php echo esc_attr__( 'Previous slide', 'elementary-blocks' ); ?>">
							<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
								<path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="<?php echo esc_attr( $arrow_icon_stroke_width_css ); ?>" stroke-linecap="round" stroke-linejoin="round" />
							</svg>
						</button>
						<button type="button" class="eb-gallery-arrow eb-gallery-arrow--next" aria-label="<?php echo esc_attr__( 'Next slide', 'elementary-blocks' ); ?>">
							<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
								<path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="<?php echo esc_attr( $arrow_icon_stroke_width_css ); ?>" stroke-linecap="round" stroke-linejoin="round" />
							</svg>
						</button>
					<?php endif; ?>
				</div>
				<?php if ( $any_dots_enabled ) : ?>
					<div class="eb-gallery-pagination"></div>
				<?php endif; ?>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_gallery(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array()
);