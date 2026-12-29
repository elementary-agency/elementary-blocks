<?php
/**
 * Server-side dynamic renderer for Elementary Dynamic Image (elementary/dynamic-image).
 * Supports Media Library and custom post meta sources with per-device height modes,
 * container-aware alignment, focal point positioning, Safari-safe rounded hover zoom,
 * captions, lightbox and entrance motion.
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

if ( ! function_exists( 'elementary_blocks_resolve_dynamic_image_id' ) ) {
	/**
	 * Resolves a raw post meta value into a Media Library attachment ID when possible.
	 *
	 * @param mixed $raw_value Value stored in post meta.
	 * @return int Attachment ID or 0.
	 */
	function elementary_blocks_resolve_dynamic_image_id( $raw_value ): int {
		if ( empty( $raw_value ) ) {
			return 0;
		}

		if ( is_numeric( $raw_value ) ) {
			return absint( $raw_value );
		}

		if ( is_array( $raw_value ) ) {
			if ( isset( $raw_value['ID'] ) && is_numeric( $raw_value['ID'] ) ) {
				return absint( $raw_value['ID'] );
			}
			if ( isset( $raw_value['id'] ) && is_numeric( $raw_value['id'] ) ) {
				return absint( $raw_value['id'] );
			}
			if ( isset( $raw_value['url'] ) && is_string( $raw_value['url'] ) ) {
				$clean_url = esc_url_raw( trim( $raw_value['url'] ) );
				return '' !== $clean_url ? absint( attachment_url_to_postid( $clean_url ) ) : 0;
			}
			if ( isset( $raw_value[0] ) ) {
				return elementary_blocks_resolve_dynamic_image_id( $raw_value[0] );
			}
		}

		if ( is_string( $raw_value ) ) {
			$trimmed = trim( $raw_value );
			if ( 0 === strpos( $trimmed, 'http://' ) || 0 === strpos( $trimmed, 'https://' ) ) {
				$clean_url = esc_url_raw( $trimmed );
				return '' !== $clean_url ? absint( attachment_url_to_postid( $clean_url ) ) : 0;
			}
		}

		return 0;
	}
}

if ( ! function_exists( 'elementary_blocks_resolve_dynamic_image_direct_url' ) ) {
	/**
	 * Extracts a validated HTTP or HTTPS image URL from a custom field value when no local attachment ID exists.
	 *
	 * @param mixed $raw_value Value stored in post meta.
	 * @return string Sanitized URL or empty string.
	 */
	function elementary_blocks_resolve_dynamic_image_direct_url( $raw_value ): string {
		$candidate = '';

		if ( is_string( $raw_value ) ) {
			$candidate = trim( $raw_value );
		} elseif ( is_array( $raw_value ) ) {
			if ( isset( $raw_value['url'] ) && is_string( $raw_value['url'] ) ) {
				$candidate = trim( $raw_value['url'] );
			} elseif ( isset( $raw_value[0] ) ) {
				return elementary_blocks_resolve_dynamic_image_direct_url( $raw_value[0] );
			}
		}

		if ( '' === $candidate ) {
			return '';
		}

		if ( 0 !== strpos( $candidate, 'http://' ) && 0 !== strpos( $candidate, 'https://' ) ) {
			return '';
		}

		return esc_url_raw( $candidate, array( 'http', 'https' ) );
	}
}

if ( ! function_exists( 'elementary_blocks_validate_image_attachment' ) ) {
	/**
	 * Confirms an attachment ID belongs to a published or inherited Media Library image.
	 *
	 * @param int $attachment_id Candidate attachment ID.
	 * @return int Validated attachment ID or 0.
	 */
	function elementary_blocks_validate_image_attachment( int $attachment_id ): int {
		if ( $attachment_id <= 0 ) {
			return 0;
		}

		$attachment_post = get_post( $attachment_id );
		if (
			! ( $attachment_post instanceof WP_Post ) ||
			'attachment' !== $attachment_post->post_type ||
			! in_array( $attachment_post->post_status, array( 'inherit', 'publish' ), true ) ||
			! wp_attachment_is_image( $attachment_post )
		) {
			return 0;
		}

		return $attachment_id;
	}
}

if ( ! function_exists( 'elementary_blocks_render_dynamic_image' ) ) {
	/**
	 * Renders the Dynamic Image block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Block instance.
	 */
	function elementary_blocks_render_dynamic_image( array $attributes, ?WP_Block $block ): void {
		static $instance_seq = 0;
		++$instance_seq;

		$post_id = 0;
		if ( $block instanceof WP_Block && isset( $block->context['postId'] ) && absint( $block->context['postId'] ) > 0 ) {
			$post_id = absint( $block->context['postId'] );
		} elseif ( get_the_ID() ) {
			$post_id = absint( get_the_ID() );
		}

		$raw_source = elementary_blocks_sanitize_enum(
			$attributes['sourceMode'] ?? '',
			array( '', 'media', 'meta' ),
			''
		);
		$media_id   = elementary_blocks_clamp_int( $attributes['mediaId'] ?? 0, 0, 0, PHP_INT_MAX );
		$raw_meta_k = isset( $attributes['metaKey'] ) && is_string( $attributes['metaKey'] )
			? trim( $attributes['metaKey'] )
			: '';

		if ( '' !== $raw_source ) {
			$source_mode = $raw_source;
		} elseif ( '' !== $raw_meta_k && 0 === $media_id ) {
			$source_mode = 'meta';
		} else {
			$source_mode = 'media';
		}

		$image_size = elementary_blocks_sanitize_enum(
			$attributes['imageSize'] ?? 'full',
			array( 'full', 'large', 'medium_large', 'medium' ),
			'full'
		);

		$loading_attrs = elementary_blocks_resolve_image_loading_attrs(
			$attributes['loadingMode'] ?? 'auto',
			0,
			1
		);

		$attachment_id  = 0;
		$direct_url     = '';
		$full_image_url = '';
		$resolved_alt   = '';
		$image_html     = '';

		if ( 'meta' === $source_mode ) {
			$meta_key = elementary_blocks_sanitize_public_meta_key( $raw_meta_k, 'post' );
			if ( '' === $meta_key ) {
				return;
			}

			$target_post = elementary_blocks_get_viewable_post( $post_id );
			if ( ! ( $target_post instanceof WP_Post ) ) {
				return;
			}

			$raw_meta      = get_post_meta( $target_post->ID, $meta_key, true );
			$attachment_id = elementary_blocks_validate_image_attachment(
				elementary_blocks_resolve_dynamic_image_id( $raw_meta )
			);

			$alt_fallback = isset( $attributes['altFallback'] ) && is_string( $attributes['altFallback'] )
				? sanitize_text_field( trim( $attributes['altFallback'] ) )
				: '';

			if ( $attachment_id > 0 ) {
				$stored_alt = get_post_meta( $attachment_id, '_wp_attachment_image_alt', true );
				$stored_alt = is_string( $stored_alt ) ? trim( $stored_alt ) : '';

				$img_attr = array_merge(
					array( 'class' => 'eb-dynimg__img' ),
					$loading_attrs
				);

				if ( '' === $stored_alt && '' !== $alt_fallback ) {
					$img_attr['alt'] = $alt_fallback;
					$resolved_alt    = $alt_fallback;
				} else {
					$resolved_alt = $stored_alt;
				}

				$image_html     = wp_get_attachment_image( $attachment_id, $image_size, false, $img_attr );
				$full_image_url = (string) wp_get_attachment_image_url( $attachment_id, 'full' );
			} else {
				$direct_url = elementary_blocks_resolve_dynamic_image_direct_url( $raw_meta );
				if ( '' === $direct_url ) {
					return;
				}

				$resolved_alt   = $alt_fallback;
				$full_image_url = $direct_url;

				$attr_pairs = array(
					'class="eb-dynimg__img"',
					'src="' . esc_url( $direct_url ) . '"',
					'alt="' . esc_attr( $resolved_alt ) . '"',
				);
				foreach ( $loading_attrs as $l_key => $l_val ) {
					$attr_pairs[] = esc_attr( $l_key ) . '="' . esc_attr( $l_val ) . '"';
				}

				// phpcs:ignore PluginCheck.CodeAnalysis.ImageFunctions.NonEnqueuedImage -- Fallback for direct custom field image URLs not stored in the Media Library.
				$image_html = '<img ' . implode( ' ', $attr_pairs ) . ' />';
			}
		} else {
			$attachment_id = elementary_blocks_validate_image_attachment( $media_id );
			if ( 0 === $attachment_id ) {
				return;
			}

			$custom_alt = isset( $attributes['mediaAlt'] ) && is_string( $attributes['mediaAlt'] )
				? sanitize_text_field( trim( $attributes['mediaAlt'] ) )
				: '';

			$img_attr = array_merge(
				array( 'class' => 'eb-dynimg__img' ),
				$loading_attrs
			);

			if ( '' !== $custom_alt ) {
				$img_attr['alt'] = $custom_alt;
				$resolved_alt    = $custom_alt;
			} else {
				$stored_alt   = get_post_meta( $attachment_id, '_wp_attachment_image_alt', true );
				$resolved_alt = is_string( $stored_alt ) ? trim( $stored_alt ) : '';
			}

			$image_html     = wp_get_attachment_image( $attachment_id, $image_size, false, $img_attr );
			$full_image_url = (string) wp_get_attachment_image_url( $attachment_id, 'full' );
		}

		if ( '' === $image_html ) {
			return;
		}

		// Width and optional Max Width lock.
		$width_ctx       = elementary_blocks_build_width_context( $attributes, 10 );
		$wrapper_classes = array( 'eb-dynimg' );
		$style_vars      = $width_ctx['has_custom'] ? $width_ctx['vars'] : array();

		if ( '' !== $width_ctx['class'] ) {
			$wrapper_classes[] = $width_ctx['class'];
		}

		if ( ! empty( $attributes['constrainMaxWidth'] ) ) {
			$max_w_px                      = elementary_blocks_clamp_int( $attributes['maxWidthPx'] ?? 480, 480, 40, 2400 );
			$wrapper_classes[]             = 'eb-dynimg--has-max-w';
			$style_vars['--eb-dynimg-max'] = $max_w_px . 'px';
		}

		// Responsive Alignment (D / T / M) — empty inherits parent container alignment.
		$align_d = elementary_blocks_sanitize_enum( $attributes['alignDesktop'] ?? '', array( '', 'left', 'center', 'right' ), '' );
		$align_t = elementary_blocks_sanitize_enum( $attributes['alignTablet'] ?? '', array( '', 'left', 'center', 'right' ), '' );
		$align_m = elementary_blocks_sanitize_enum( $attributes['alignMobile'] ?? '', array( '', 'left', 'center', 'right' ), '' );

		$eff_align_t = '' !== $align_t ? $align_t : $align_d;
		$eff_align_m = '' !== $align_m ? $align_m : $eff_align_t;

		if ( '' !== $align_d ) {
			$wrapper_classes[] = 'eb-dynimg--align-d-' . $align_d;
		}
		if ( '' !== $eff_align_t ) {
			$wrapper_classes[] = 'eb-dynimg--align-t-' . $eff_align_t;
		}
		if ( '' !== $eff_align_m ) {
			$wrapper_classes[] = 'eb-dynimg--align-m-' . $eff_align_m;
		}

		// Per-device Height Modes (Desktop, Tablet and Mobile) with legacy v1.1.0 aspectRatio fallback.
		$allowed_ratios = array( '1-1', '4-5', '3-4', '2-3', '9-16', '4-3', '3-2', '16-9', '21-9' );
		$legacy_ratio   = elementary_blocks_sanitize_enum(
			$attributes['aspectRatio'] ?? 'auto',
			array_merge( array( 'auto' ), $allowed_ratios ),
			'auto'
		);

		$devices = array(
			'Desktop' => array(
				'short'      => 'd',
				'default_px' => 480,
				'default_mh' => 320,
			),
			'Tablet'  => array(
				'short'      => 't',
				'default_px' => 380,
				'default_mh' => 280,
			),
			'Mobile'  => array(
				'short'      => 'm',
				'default_px' => 280,
				'default_mh' => 240,
			),
		);

		$has_framed_mode = false;

		foreach ( $devices as $device_name => $device_cfg ) {
			$short    = $device_cfg['short'];
			$raw_mode = elementary_blocks_sanitize_enum(
				$attributes[ 'heightMode' . $device_name ] ?? '',
				array( '', 'original', 'ratio', 'custom', 'fill' ),
				''
			);

			if ( '' === $raw_mode ) {
				$mode = ( 'auto' !== $legacy_ratio ) ? 'ratio' : 'original';
			} else {
				$mode = $raw_mode;
			}

			$wrapper_classes[] = 'eb-dynimg--' . $short . '-' . $mode;

			if ( 'original' !== $mode ) {
				$has_framed_mode = true;
			}

			if ( 'ratio' === $mode ) {
				$fallback_ratio = ( 'auto' !== $legacy_ratio ) ? $legacy_ratio : '4-3';
				$ratio_slug     = elementary_blocks_sanitize_enum(
					$attributes[ 'aspectRatio' . $device_name ] ?? '',
					$allowed_ratios,
					$fallback_ratio
				);

				$style_vars[ '--eb-dynimg-ratio-' . $short ] = str_replace( '-', ' / ', $ratio_slug );
			} elseif ( 'custom' === $mode ) {
				$unit = elementary_blocks_sanitize_enum(
					$attributes[ 'customHeightUnit' . $device_name ] ?? 'px',
					array( 'px', 'vh' ),
					'px'
				);

				if ( 'vh' === $unit ) {
					$vh_val                                      = elementary_blocks_clamp_int(
						$attributes[ 'customHeight' . $device_name ] ?? 60,
						60,
						10,
						100
					);
					$style_vars[ '--eb-dynimg-h-' . $short ]     = $vh_val . 'vh';
					$style_vars[ '--eb-dynimg-h-svh-' . $short ] = $vh_val . 'svh';
				} else {
					$px_val                                  = elementary_blocks_clamp_int(
						$attributes[ 'customHeight' . $device_name ] ?? $device_cfg['default_px'],
						$device_cfg['default_px'],
						40,
						1600
					);
					$style_vars[ '--eb-dynimg-h-' . $short ] = $px_val . 'px';
				}
			} elseif ( 'fill' === $mode ) {
				$min_h                                       = elementary_blocks_clamp_int(
					$attributes[ 'fillMinHeight' . $device_name ] ?? $device_cfg['default_mh'],
					$device_cfg['default_mh'],
					0,
					1400
				);
				$style_vars[ '--eb-dynimg-min-h-' . $short ] = $min_h . 'px';
			}
		}

		// Object Fit and Focal Point (active for both Media Library and Dynamic Meta sources).
		if ( $has_framed_mode ) {
			$object_fit                    = elementary_blocks_sanitize_enum(
				$attributes['objectFit'] ?? 'cover',
				array( 'cover', 'contain' ),
				'cover'
			);
			$style_vars['--eb-dynimg-fit'] = $object_fit;

			if ( 'cover' === $object_fit && isset( $attributes['focalPoint'] ) && is_array( $attributes['focalPoint'] ) ) {
				$fp_x  = isset( $attributes['focalPoint']['x'] ) && is_numeric( $attributes['focalPoint']['x'] )
					? floatval( $attributes['focalPoint']['x'] )
					: 0.5;
				$fp_y  = isset( $attributes['focalPoint']['y'] ) && is_numeric( $attributes['focalPoint']['y'] )
					? floatval( $attributes['focalPoint']['y'] )
					: 0.5;
				$pos_x = elementary_blocks_format_float( $fp_x * 100.0, 50.0, 0.0, 100.0, 1 ) . '%';
				$pos_y = elementary_blocks_format_float( $fp_y * 100.0, 50.0, 0.0, 100.0, 1 ) . '%';

				if ( '50%' !== $pos_x || '50%' !== $pos_y ) {
					$style_vars['--eb-dynimg-pos'] = $pos_x . ' ' . $pos_y;
				}
			}
		}

		// Caption resolution.
		$caption_source = elementary_blocks_sanitize_enum(
			$attributes['captionSource'] ?? 'none',
			array( 'none', 'media', 'custom', 'meta' ),
			'none'
		);
		$caption_text   = '';

		if ( 'media' === $caption_source && $attachment_id > 0 ) {
			$attachment_caption = wp_get_attachment_caption( $attachment_id );
			$caption_text       = is_string( $attachment_caption ) ? trim( $attachment_caption ) : '';
		} elseif ( 'custom' === $caption_source ) {
			$caption_text = isset( $attributes['captionCustomText'] ) && is_string( $attributes['captionCustomText'] )
				? trim( $attributes['captionCustomText'] )
				: '';
		} elseif ( 'meta' === $caption_source ) {
			$caption_meta_key = elementary_blocks_sanitize_public_meta_key( $attributes['captionMetaKey'] ?? '', 'post' );
			if ( '' !== $caption_meta_key ) {
				$caption_post = elementary_blocks_get_viewable_post( $post_id );
				if ( $caption_post instanceof WP_Post ) {
					$caption_text = elementary_blocks_stringify_meta_value(
						get_post_meta( $caption_post->ID, $caption_meta_key, true )
					);
				}
			}
		}

		$caption_html      = '';
		$caption_plain     = '';
		$caption_placement = elementary_blocks_sanitize_enum(
			$attributes['captionPlacement'] ?? 'below',
			array( 'below', 'overlay' ),
			'below'
		);

		if ( '' !== $caption_text ) {
			$allowed_caption_tags = array(
				'strong' => array(),
				'em'     => array(),
				'b'      => array(),
				'i'      => array(),
				'code'   => array(),
				'br'     => array(),
				'span'   => array( 'class' => true ),
			);
			$caption_html  = wp_kses( $caption_text, $allowed_caption_tags );
			$caption_plain = trim( wp_strip_all_tags( $caption_html ) );
		}

		if ( '' !== $caption_html ) {
			$wrapper_classes[] = 'eb-dynimg--has-caption';
			$wrapper_classes[] = 'eb-dynimg--cap-' . $caption_placement;

			$cap_align = elementary_blocks_sanitize_enum(
				$attributes['captionAlign'] ?? 'left',
				array( 'left', 'center', 'right' ),
				'left'
			);
			$cap_ff    = elementary_blocks_sanitize_font_family( $attributes['captionFontFamily'] ?? '' );
			$cap_fs    = elementary_blocks_sanitize_font_size( $attributes['captionFontSize'] ?? '' );
			$cap_fw    = elementary_blocks_sanitize_enum(
				$attributes['captionFontWeight'] ?? '',
				array( '', '300', '400', '500', '600', '700', '800' ),
				''
			);
			$cap_py    = elementary_blocks_clamp_int( $attributes['captionPaddingY'] ?? 10, 10, 0, 60 );
			$cap_px    = elementary_blocks_clamp_int( $attributes['captionPaddingX'] ?? 14, 14, 0, 80 );
			$cap_gap   = elementary_blocks_clamp_int( $attributes['captionGap'] ?? 8, 8, 0, 48 );
			$cap_color = elementary_blocks_sanitize_css_color( $attributes['captionTextColor'] ?? '', '' );
			$cap_chov  = elementary_blocks_sanitize_css_color( $attributes['captionTextHoverColor'] ?? '', '' );
			$cap_bg    = elementary_blocks_sanitize_css_color( $attributes['captionBgColor'] ?? '', '' );
			$cap_bghov = elementary_blocks_sanitize_css_color( $attributes['captionBgHoverColor'] ?? '', '' );

			$style_vars['--eb-dynimg-cap-align'] = $cap_align;
			$style_vars['--eb-dynimg-cap-py']    = $cap_py . 'px';
			$style_vars['--eb-dynimg-cap-px']    = $cap_px . 'px';

			if ( 'below' === $caption_placement ) {
				$style_vars['--eb-dynimg-cap-gap'] = $cap_gap . 'px';
			}

			if ( '' !== $cap_ff ) {
				$style_vars['--eb-dynimg-cap-ff'] = $cap_ff;
			}
			if ( '' !== $cap_fs ) {
				$style_vars['--eb-dynimg-cap-fs'] = $cap_fs;
			}
			if ( '' !== $cap_fw ) {
				$style_vars['--eb-dynimg-cap-fw'] = $cap_fw;
			}
			if ( '' !== $cap_color ) {
				$style_vars['--eb-dynimg-cap-color'] = $cap_color;
			}
			if ( '' !== $cap_chov ) {
				$style_vars['--eb-dynimg-cap-color-hover'] = $cap_chov;
			}
			if ( '' !== $cap_bg ) {
				$style_vars['--eb-dynimg-cap-bg'] = $cap_bg;
			}
			if ( '' !== $cap_bghov ) {
				$style_vars['--eb-dynimg-cap-bg-hover'] = $cap_bghov;
			}
		}

		// Frame & Hover styles.
		$border_width  = elementary_blocks_clamp_int( $attributes['borderWidth'] ?? 0, 0, 0, 24 );
		$border_radius = elementary_blocks_clamp_int( $attributes['borderRadius'] ?? 0, 0, 0, 240 );
		$frame_bg      = elementary_blocks_sanitize_css_color( $attributes['frameBgColor'] ?? 'transparent', 'transparent' );
		$border_color  = elementary_blocks_sanitize_css_color( $attributes['borderColor'] ?? 'transparent', 'transparent' );
		$border_hover  = elementary_blocks_sanitize_css_color( $attributes['borderHoverColor'] ?? '', '' );
		$shadow_normal = elementary_blocks_resolve_shadow_preset( $attributes['shadowPreset'] ?? 'none' );
		$shadow_hover  = elementary_blocks_resolve_shadow_preset( $attributes['hoverShadowPreset'] ?? 'none' );
		$hover_dur     = elementary_blocks_clamp_int( $attributes['hoverDuration'] ?? 400, 400, 100, 1500 );

		if ( $border_width > 0 ) {
			$style_vars['--eb-dynimg-bw']     = $border_width . 'px';
			$style_vars['--eb-dynimg-border'] = $border_color;
			if ( '' !== $border_hover ) {
				$style_vars['--eb-dynimg-border-hover'] = $border_hover;
			}
		}

		if ( $border_radius > 0 ) {
			$style_vars['--eb-dynimg-radius'] = $border_radius . 'px';
		}

		if ( 'transparent' !== strtolower( $frame_bg ) ) {
			$style_vars['--eb-dynimg-bg'] = $frame_bg;
		}

		if ( 'none' !== $shadow_normal ) {
			$style_vars['--eb-dynimg-shadow'] = $shadow_normal;
		}

		if ( 'none' !== $shadow_hover ) {
			$wrapper_classes[]                      = 'eb-dynimg--has-hover-shadow';
			$style_vars['--eb-dynimg-shadow-hover'] = $shadow_hover;
		}

		if ( 400 !== $hover_dur ) {
			$style_vars['--eb-dynimg-dur'] = $hover_dur . 'ms';
		}

		if ( ! empty( $attributes['enableHoverZoom'] ) ) {
			$zoom_scale                           = elementary_blocks_format_float(
				$attributes['hoverZoomScale'] ?? 1.06,
				1.06,
				1.01,
				1.35,
				2
			);
			$wrapper_classes[]                    = 'eb-dynimg--hover-zoom';
			$style_vars['--eb-dynimg-zoom-scale'] = $zoom_scale;
		}

		if ( ! empty( $attributes['enableHoverLift'] ) ) {
			$lift_px                        = elementary_blocks_clamp_int( $attributes['hoverLiftOffset'] ?? 4, 4, 1, 24 );
			$wrapper_classes[]              = 'eb-dynimg--hover-lift';
			$style_vars['--eb-dynimg-lift'] = $lift_px . 'px';
		}

		$enable_overlay = ! empty( $attributes['enableOverlay'] );
		if ( $enable_overlay ) {
			$overlay_normal                          = elementary_blocks_sanitize_css_color(
				$attributes['overlayColor'] ?? 'transparent',
				'transparent'
			);
			$overlay_hover                           = elementary_blocks_sanitize_css_color(
				$attributes['overlayHoverColor'] ?? '',
				''
			);
			$style_vars['--eb-dynimg-overlay']       = $overlay_normal;
			$style_vars['--eb-dynimg-overlay-hover'] = '' !== $overlay_hover ? $overlay_hover : $overlay_normal;
		}

		// Click action (None, Custom Link or Shared Lightbox).
		$click_action   = elementary_blocks_sanitize_enum(
			$attributes['clickAction'] ?? 'none',
			array( 'none', 'link', 'lightbox' ),
			'none'
		);
		$media_tag      = 'div';
		$media_attrs    = array(
			'class' => 'eb-dynimg__media',
		);
		$wrapper_extras = array();

		if ( 'link' === $click_action ) {
			$link_url = elementary_blocks_sanitize_link_url( $attributes['linkUrl'] ?? '' );
			if ( '' !== $link_url ) {
				$media_tag            = 'a';
				$media_attrs['class'] = 'eb-dynimg__media eb-dynimg__link';
				$media_attrs['href']  = $link_url;

				$rel_tokens = array();
				if ( isset( $attributes['linkRel'] ) && is_string( $attributes['linkRel'] ) ) {
					$raw_tokens = preg_split( '/\s+/', trim( $attributes['linkRel'] ) );
					if ( is_array( $raw_tokens ) ) {
						foreach ( $raw_tokens as $token ) {
							$clean_token = strtolower( preg_replace( '/[^a-zA-Z0-9_-]/', '', $token ) );
							if ( '' !== $clean_token ) {
								$rel_tokens[] = $clean_token;
							}
						}
					}
				}

				if ( ! empty( $attributes['linkNewTab'] ) ) {
					$media_attrs['target'] = '_blank';
					$rel_tokens[]          = 'noopener';
					$rel_tokens[]          = 'noreferrer';
				}

				$rel_tokens = array_values( array_unique( $rel_tokens ) );
				if ( ! empty( $rel_tokens ) ) {
					$media_attrs['rel'] = implode( ' ', $rel_tokens );
				}

				$aria_label = isset( $attributes['linkAriaLabel'] ) && is_string( $attributes['linkAriaLabel'] )
					? sanitize_text_field( trim( $attributes['linkAriaLabel'] ) )
					: '';
				if ( '' !== $aria_label ) {
					$media_attrs['aria-label'] = $aria_label;
				}
			}
		} elseif ( 'lightbox' === $click_action && '' !== $full_image_url ) {
			if ( wp_style_is( 'elementary-blocks-lightbox', 'registered' ) ) {
				wp_enqueue_style( 'elementary-blocks-lightbox' );
			}
			if ( wp_script_is( 'elementary-blocks-lightbox', 'registered' ) ) {
				wp_enqueue_script( 'elementary-blocks-lightbox' );
			}

			$group_id                              = 'eb-dynimg-' . $instance_seq;
			$wrapper_extras['data-eb-lightbox']    = 'true';
			$wrapper_extras['data-eb-lightbox-id'] = $group_id;

			$media_tag                               = 'a';
			$media_attrs['class']                    = 'eb-dynimg__media eb-dynimg__link eb-dynimg__lightbox-trigger';
			$media_attrs['href']                     = $full_image_url;
			$media_attrs['data-eb-lightbox-item']    = 'true';
			$media_attrs['data-eb-lightbox-src']     = $full_image_url;
			$media_attrs['data-eb-lightbox-alt']     = $resolved_alt;
			$media_attrs['data-eb-lightbox-caption'] = $caption_plain;
			$media_attrs['aria-label']               = '' !== $resolved_alt
				? $resolved_alt
				: __( 'Open image in fullscreen preview', 'elementary-blocks' );
		}

		// Shared Entrance Motion.
		$motion_ctx = elementary_blocks_build_motion_context( $attributes );
		if ( $motion_ctx['active'] ) {
			elementary_blocks_enqueue_motion_assets();
			$style_vars     = array_merge( $style_vars, $motion_ctx['vars'] );
			$wrapper_extras = array_merge( $wrapper_extras, $motion_ctx['attrs'] );
		}

		$wrapper_args = array_merge(
			array(
				'class' => implode( ' ', array_unique( $wrapper_classes ) ),
			),
			$wrapper_extras
		);

		if ( ! empty( $style_vars ) ) {
			$style_chunks = array();
			foreach ( $style_vars as $prop => $val ) {
				$style_chunks[] = $prop . ':' . $val;
			}
			$wrapper_args['style'] = implode( ';', $style_chunks );
		}

		$wrapper_attributes = get_block_wrapper_attributes( $wrapper_args );

		$media_attr_chunks = array();
		foreach ( $media_attrs as $attr_name => $attr_val ) {
			if ( 'href' === $attr_name || 'data-eb-lightbox-src' === $attr_name ) {
				$media_attr_chunks[] = esc_attr( $attr_name ) . '="' . esc_url( (string) $attr_val ) . '"';
			} else {
				$media_attr_chunks[] = esc_attr( $attr_name ) . '="' . esc_attr( (string) $attr_val ) . '"';
			}
		}
		$media_attr_str = implode( ' ', $media_attr_chunks );

		$caption_classes = array(
			'eb-dynimg__caption',
			'eb-dynimg__caption--' . $caption_placement,
		);
		if ( 'overlay' === $caption_placement ) {
			$overlay_vis       = elementary_blocks_sanitize_enum(
				$attributes['captionOverlayVisibility'] ?? 'always',
				array( 'always', 'hover' ),
				'always'
			);
			$caption_classes[] = 'eb-dynimg__caption--vis-' . $overlay_vis;
		}
		?>
		<figure <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-dynimg__frame">
				<<?php echo esc_attr( $media_tag ); ?> <?php echo $media_attr_str; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
					<?php echo $image_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
					<?php if ( $enable_overlay ) : ?>
						<span class="eb-dynimg__overlay" aria-hidden="true"></span>
					<?php endif; ?>
				</<?php echo esc_attr( $media_tag ); ?>>
			</div>
			<?php if ( '' !== $caption_html ) : ?>
				<figcaption class="<?php echo esc_attr( implode( ' ', $caption_classes ) ); ?>">
					<?php echo $caption_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</figcaption>
			<?php endif; ?>
		</figure>
		<?php
	}
}

elementary_blocks_render_dynamic_image(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);