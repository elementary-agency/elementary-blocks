<?php
/**
 * Server-side dynamic renderer for Elementary Dynamic Text (elementary/dynamic-text).
 * Preserves native theme.json heading, paragraph and wp-element-button inheritance
 * while supporting static copy, public post meta, public term meta and Query Loop shortcodes.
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

if ( ! function_exists( 'elementary_blocks_get_viewable_term' ) ) {
	/**
	 * Resolves a public taxonomy term record safely from an explicit ID or archive context.
	 *
	 * @param int           $explicit_term_id Explicit term ID (0 for current archive or block context).
	 * @param WP_Block|null $block            Active block instance.
	 * @return WP_Term|null
	 */
	function elementary_blocks_get_viewable_term( int $explicit_term_id, ?WP_Block $block ): ?WP_Term {
		$term = null;

		if ( $explicit_term_id > 0 ) {
			$candidate = get_term( $explicit_term_id );
			if ( $candidate instanceof WP_Term && ! is_wp_error( $candidate ) ) {
				$term = $candidate;
			}
		} else {
			if ( $block instanceof WP_Block && isset( $block->context['termId'] ) && absint( $block->context['termId'] ) > 0 ) {
				$ctx_tax   = isset( $block->context['taxonomy'] ) && is_string( $block->context['taxonomy'] )
					? sanitize_key( $block->context['taxonomy'] )
					: '';
				$candidate = '' !== $ctx_tax
					? get_term( absint( $block->context['termId'] ), $ctx_tax )
					: get_term( absint( $block->context['termId'] ) );

				if ( $candidate instanceof WP_Term && ! is_wp_error( $candidate ) ) {
					$term = $candidate;
				}
			}

			if ( null === $term && ( is_category() || is_tag() || is_tax() ) ) {
				$queried = get_queried_object();
				if ( $queried instanceof WP_Term ) {
					$term = $queried;
				}
			}
		}

		if ( ! ( $term instanceof WP_Term ) ) {
			return null;
		}

		if ( ! is_taxonomy_viewable( $term->taxonomy ) ) {
			return null;
		}

		return $term;
	}
}

if ( ! function_exists( 'elementary_blocks_extract_meta_link_url' ) ) {
	/**
	 * Extracts and sanitizes a destination URL, attachment URL, mailto link or tel link from a custom field value.
	 *
	 * @param mixed  $raw_value Raw custom field value.
	 * @param string $scheme    Scheme mode ('auto', 'mailto', 'tel').
	 * @return string Sanitized URL or empty string.
	 */
	function elementary_blocks_extract_meta_link_url( $raw_value, string $scheme = 'auto' ): string {
		if ( null === $raw_value || false === $raw_value || '' === $raw_value ) {
			return '';
		}

		$candidate = '';

		if ( is_numeric( $raw_value ) && 'auto' === $scheme ) {
			$att_id   = absint( $raw_value );
			$att_post = $att_id > 0 ? get_post( $att_id ) : null;
			if (
				$att_post instanceof WP_Post &&
				'attachment' === $att_post->post_type &&
				in_array( $att_post->post_status, array( 'inherit', 'publish' ), true )
			) {
				$att_url   = wp_get_attachment_url( $att_id );
				$candidate = is_string( $att_url ) ? trim( $att_url ) : '';
			}
		} elseif ( is_scalar( $raw_value ) ) {
			$candidate = trim( (string) $raw_value );
		} elseif ( is_array( $raw_value ) ) {
			if ( isset( $raw_value['url'] ) && is_string( $raw_value['url'] ) ) {
				$candidate = trim( $raw_value['url'] );
			} elseif ( isset( $raw_value['ID'] ) && is_numeric( $raw_value['ID'] ) ) {
				return elementary_blocks_extract_meta_link_url( absint( $raw_value['ID'] ), $scheme );
			} elseif ( isset( $raw_value['id'] ) && is_numeric( $raw_value['id'] ) ) {
				return elementary_blocks_extract_meta_link_url( absint( $raw_value['id'] ), $scheme );
			} elseif ( isset( $raw_value['value'] ) && is_scalar( $raw_value['value'] ) ) {
				$candidate = trim( (string) $raw_value['value'] );
			} elseif ( isset( $raw_value[0] ) ) {
				return elementary_blocks_extract_meta_link_url( $raw_value[0], $scheme );
			}
		}

		if ( '' === $candidate ) {
			return '';
		}

		if ( 'mailto' === $scheme ) {
			$raw_email   = preg_replace( '/^mailto:/i', '', $candidate );
			$clean_email = sanitize_email( trim( (string) $raw_email ) );
			return '' !== $clean_email ? 'mailto:' . $clean_email : '';
		}

		if ( 'tel' === $scheme ) {
			$raw_phone   = preg_replace( '/^tel:/i', '', $candidate );
			$clean_phone = preg_replace( '/[^0-9+]/', '', (string) $raw_phone );
			return is_string( $clean_phone ) && '' !== $clean_phone ? 'tel:' . $clean_phone : '';
		}

		if ( is_email( $candidate ) ) {
			return 'mailto:' . sanitize_email( $candidate );
		}

		return elementary_blocks_sanitize_link_url( $candidate );
	}
}

if ( ! function_exists( 'elementary_blocks_evaluate_meta_truthy' ) ) {
	/**
	 * Evaluates whether a raw custom field value represents a boolean true state.
	 *
	 * @param mixed $raw_value Raw meta value.
	 * @return bool
	 */
	function elementary_blocks_evaluate_meta_truthy( $raw_value ): bool {
		if ( is_bool( $raw_value ) ) {
			return $raw_value;
		}
		if ( is_numeric( $raw_value ) ) {
			return floatval( $raw_value ) !== 0.0;
		}
		if ( is_string( $raw_value ) ) {
			$lower = strtolower( trim( $raw_value ) );
			return ! in_array( $lower, array( '', '0', 'false', 'no', 'off', 'null' ), true );
		}
		if ( is_array( $raw_value ) ) {
			return ! empty( $raw_value );
		}
		return false;
	}
}

if ( ! function_exists( 'elementary_blocks_run_contextual_shortcode' ) ) {
	/**
	 * Executes a shortcode safely with temporary Query Loop post context restoration and recursion guard.
	 *
	 * @param string       $shortcode_raw Raw shortcode string.
	 * @param WP_Post|null $target_post   Target viewable post context, if any.
	 * @return string Rendered shortcode output.
	 */
	function elementary_blocks_run_contextual_shortcode( string $shortcode_raw, ?WP_Post $target_post ): string {
		static $active_guards = array();

		$trimmed = trim( $shortcode_raw );
		if ( '' === $trimmed ) {
			return '';
		}

		$ctx_id    = $target_post instanceof WP_Post ? $target_post->ID : 0;
		$guard_key = $ctx_id . ':' . md5( $trimmed );

		if ( isset( $active_guards[ $guard_key ] ) ) {
			return '';
		}

		$active_guards[ $guard_key ] = true;
		$previous_post               = isset( $GLOBALS['post'] ) && $GLOBALS['post'] instanceof WP_Post ? $GLOBALS['post'] : null;
		$swapped_post                = false;

		if ( $target_post instanceof WP_Post && ( null === $previous_post || $previous_post->ID !== $target_post->ID ) ) {
			// phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Restored immediately after contextual Query Loop shortcode evaluation.
			$GLOBALS['post'] = $target_post;
			setup_postdata( $target_post );
			$swapped_post = true;
		}

		$output = do_shortcode( $trimmed );

		if ( $swapped_post ) {
			if ( $previous_post instanceof WP_Post ) {
				// phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Restoring original global post reference.
				$GLOBALS['post'] = $previous_post;
				setup_postdata( $previous_post );
			} else {
				wp_reset_postdata();
			}
		}

		unset( $active_guards[ $guard_key ] );

		return is_string( $output ) ? trim( $output ) : '';
	}
}

if ( ! function_exists( 'elementary_blocks_render_dynamic_text' ) ) {
	/**
	 * Renders the Dynamic Text block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Block instance.
	 */
	function elementary_blocks_render_dynamic_text( array $attributes, ?WP_Block $block ): void {
		$source_mode    = elementary_blocks_sanitize_enum(
			$attributes['sourceMode'] ?? 'static',
			array( 'static', 'dynamic' ),
			'static'
		);
		$dynamic_source = elementary_blocks_sanitize_enum(
			$attributes['dynamicSource'] ?? 'post_meta',
			array( 'post_meta', 'term_meta', 'shortcode' ),
			'post_meta'
		);
		$context_mode   = elementary_blocks_sanitize_enum(
			$attributes['contextMode'] ?? 'current',
			array( 'current', 'specific' ),
			'current'
		);
		$specific_id    = elementary_blocks_clamp_int( $attributes['specificId'] ?? 0, 0, 0, PHP_INT_MAX );

		// Resolve post or term context.
		$current_post_id = 0;
		if ( $block instanceof WP_Block && isset( $block->context['postId'] ) && absint( $block->context['postId'] ) > 0 ) {
			$current_post_id = absint( $block->context['postId'] );
		} elseif ( get_the_ID() ) {
			$current_post_id = absint( get_the_ID() );
		}

		$target_post_id = ( 'specific' === $context_mode && $specific_id > 0 ) ? $specific_id : $current_post_id;
		$viewable_post  = $target_post_id > 0 ? elementary_blocks_get_viewable_post( $target_post_id ) : null;
		$viewable_term  = elementary_blocks_get_viewable_term(
			( 'specific' === $context_mode ) ? $specific_id : 0,
			$block
		);

		// Resolve destination link first so we know whether inner HTML must strip nested <a> tags.
		$link_mode     = elementary_blocks_sanitize_enum(
			$attributes['linkMode'] ?? 'none',
			array( 'none', 'static', 'meta' ),
			'none'
		);
		$link_scheme   = elementary_blocks_sanitize_enum(
			$attributes['linkScheme'] ?? 'auto',
			array( 'auto', 'mailto', 'tel' ),
			'auto'
		);
		$resolved_href = '';

		if ( 'static' === $link_mode ) {
			$resolved_href = elementary_blocks_sanitize_link_url( $attributes['linkUrl'] ?? '' );
		} elseif ( 'meta' === $link_mode ) {
			$raw_link_key = isset( $attributes['linkMetaKey'] ) && is_string( $attributes['linkMetaKey'] )
				? trim( $attributes['linkMetaKey'] )
				: '';

			if ( '' === $raw_link_key && 'dynamic' === $source_mode && in_array( $dynamic_source, array( 'post_meta', 'term_meta' ), true ) ) {
				$raw_link_key = isset( $attributes['metaKey'] ) && is_string( $attributes['metaKey'] )
					? trim( $attributes['metaKey'] )
					: '';
			}

			if ( 'dynamic' === $source_mode && 'term_meta' === $dynamic_source ) {
				$clean_link_key = elementary_blocks_sanitize_public_meta_key( $raw_link_key, 'term' );
				if ( '' !== $clean_link_key && $viewable_term instanceof WP_Term ) {
					$resolved_href = elementary_blocks_extract_meta_link_url(
						get_term_meta( $viewable_term->term_id, $clean_link_key, true ),
						$link_scheme
					);
				}
			} else {
				$clean_link_key = elementary_blocks_sanitize_public_meta_key( $raw_link_key, 'post' );
				if ( '' !== $clean_link_key && $viewable_post instanceof WP_Post ) {
					$resolved_href = elementary_blocks_extract_meta_link_url(
						get_post_meta( $viewable_post->ID, $clean_link_key, true ),
						$link_scheme
					);
				}
			}
		}

		$has_outer_link = ( '' !== $resolved_href );

		$inline_tags_no_anchor = array(
			'strong' => array(),
			'em'     => array(),
			'b'      => array(),
			'i'      => array(),
			'u'      => array(),
			's'      => array(),
			'del'    => array(),
			'mark'   => array(
				'class' => true,
				'style' => true,
			),
			'code'   => array(),
			'sub'    => array(),
			'sup'    => array(),
			'br'     => array(),
			'span'   => array(
				'class' => true,
				'style' => true,
			),
		);

		$value_html = '';

		if ( 'static' === $source_mode ) {
			$raw_static = isset( $attributes['staticText'] ) && is_string( $attributes['staticText'] )
				? trim( $attributes['staticText'] )
				: '';

			if ( '' === $raw_static ) {
				return;
			}

			$value_html = $has_outer_link
				? wp_kses( $raw_static, $inline_tags_no_anchor )
				: wp_kses_post( $raw_static );
		} else {
			$value_format   = elementary_blocks_sanitize_enum(
				$attributes['valueFormat'] ?? 'plain',
				array( 'plain', 'html', 'boolean' ),
				'plain'
			);
			$empty_behavior = elementary_blocks_sanitize_enum(
				$attributes['emptyBehavior'] ?? 'hide',
				array( 'hide', 'fallback' ),
				'hide'
			);
			$raw_value      = null;
			$resolved_str   = '';
			$is_shortcode   = ( 'shortcode' === $dynamic_source );

			if ( 'post_meta' === $dynamic_source ) {
				$meta_key = elementary_blocks_sanitize_public_meta_key( $attributes['metaKey'] ?? '', 'post' );
				if ( '' === $meta_key || ! ( $viewable_post instanceof WP_Post ) ) {
					$raw_value = '';
				} else {
					$raw_value = get_post_meta( $viewable_post->ID, $meta_key, true );
				}
			} elseif ( 'term_meta' === $dynamic_source ) {
				$meta_key = elementary_blocks_sanitize_public_meta_key( $attributes['metaKey'] ?? '', 'term' );
				if ( '' === $meta_key || ! ( $viewable_term instanceof WP_Term ) ) {
					$raw_value = '';
				} else {
					$raw_value = get_term_meta( $viewable_term->term_id, $meta_key, true );
				}
			} else {
				if ( 'specific' === $context_mode && $specific_id > 0 && ! ( $viewable_post instanceof WP_Post ) ) {
					return;
				}
				$shortcode_raw = isset( $attributes['shortcodeText'] ) && is_string( $attributes['shortcodeText'] )
					? $attributes['shortcodeText']
					: '';
				$resolved_str  = elementary_blocks_run_contextual_shortcode( $shortcode_raw, $viewable_post );
			}

			if ( ! $is_shortcode ) {
				if ( 'boolean' === $value_format ) {
					$is_true = elementary_blocks_evaluate_meta_truthy( $raw_value );
					if ( ! $is_true && ! empty( $attributes['hideWhenFalse'] ) ) {
						return;
					}
					$true_label   = isset( $attributes['booleanTrueText'] ) && is_string( $attributes['booleanTrueText'] )
						? trim( $attributes['booleanTrueText'] )
						: __( 'Yes', 'elementary-blocks' );
					$false_label  = isset( $attributes['booleanFalseText'] ) && is_string( $attributes['booleanFalseText'] )
						? trim( $attributes['booleanFalseText'] )
						: __( 'No', 'elementary-blocks' );
					$resolved_str = $is_true ? $true_label : $false_label;
				} else {
					$resolved_str = elementary_blocks_stringify_meta_value( $raw_value );
				}
			}

			$filter_context = array(
				'source'  => $dynamic_source,
				'post_id' => $viewable_post instanceof WP_Post ? $viewable_post->ID : 0,
				'term_id' => $viewable_term instanceof WP_Term ? $viewable_term->term_id : 0,
			);

			/**
			 * Filters the resolved dynamic text string before empty-check and HTML escaping.
			 *
			 * @param string               $resolved_str   Resolved string value.
			 * @param array<string, mixed> $attributes     Block attributes.
			 * @param array<string, mixed> $filter_context Context identifiers (source, post_id, term_id).
			 */
			$filtered_val = apply_filters( 'elementary_blocks_dynamic_text_value', $resolved_str, $attributes, $filter_context );
			$resolved_str = is_scalar( $filtered_val ) ? trim( (string) $filtered_val ) : '';

			if ( '' === $resolved_str ) {
				if ( 'fallback' === $empty_behavior ) {
					$fallback_raw = isset( $attributes['fallbackText'] ) && is_string( $attributes['fallbackText'] )
						? trim( $attributes['fallbackText'] )
						: '';
					if ( '' === $fallback_raw ) {
						return;
					}
					$value_html = esc_html( $fallback_raw );
				} else {
					return;
				}
			} elseif ( $is_shortcode || 'html' === $value_format ) {
				$value_html = $has_outer_link
					? wp_kses( $resolved_str, $inline_tags_no_anchor )
					: wp_kses_post( $resolved_str );
			} else {
				$value_html = esc_html( wp_strip_all_tags( $resolved_str ) );
			}
		}

		if ( '' === trim( $value_html ) ) {
			return;
		}

		// Optional Prefix and Suffix.
		$prefix_html = '';
		$suffix_html = '';
		$has_affix   = false;

		if ( ! empty( $attributes['enablePrefixSuffix'] ) ) {
			$raw_prefix = isset( $attributes['prefixText'] ) && is_string( $attributes['prefixText'] )
				? $attributes['prefixText']
				: '';
			$raw_suffix = isset( $attributes['suffixText'] ) && is_string( $attributes['suffixText'] )
				? $attributes['suffixText']
				: '';

			if ( '' !== $raw_prefix ) {
				$prefix_html = '<span class="eb-dyntext__prefix">' . esc_html( $raw_prefix ) . '</span>';
				$has_affix   = true;
			}
			if ( '' !== $raw_suffix ) {
				$suffix_html = '<span class="eb-dyntext__suffix">' . esc_html( $raw_suffix ) . '</span>';
				$has_affix   = true;
			}
		}

		$composed_inner = $has_affix
			? $prefix_html . '<span class="eb-dyntext__value">' . $value_html . '</span>' . $suffix_html
			: '<span class="eb-dyntext__value">' . $value_html . '</span>';

		// Display Role, Semantic Tag and Width Context.
		$display_role = elementary_blocks_sanitize_enum(
			$attributes['displayRole'] ?? 'text',
			array( 'text', 'button' ),
			'text'
		);
		$tag_name     = elementary_blocks_sanitize_enum(
			$attributes['tagName'] ?? 'p',
			array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div', 'span' ),
			'p'
		);

		$width_attrs = $attributes;
		if ( ! isset( $width_attrs['widthMode'] ) || '' === $width_attrs['widthMode'] ) {
			$width_attrs['widthMode'] = 'full';
		}
		$width_ctx = elementary_blocks_build_auto_width_context( $width_attrs, 10 );

		$wrapper_classes = array(
			'eb-dyntext',
			'eb-dyntext--role-' . $display_role,
			$width_ctx['class'],
		);
		$style_vars      = $width_ctx['vars'];

		if ( $has_affix ) {
			$affix_gap                            = elementary_blocks_clamp_int( $attributes['affixGap'] ?? 4, 4, 0, 32 );
			$wrapper_classes[]                    = 'eb-dyntext--has-affix';
			$style_vars['--eb-dyntext-affix-gap'] = $affix_gap . 'px';
		}

		if ( 'button' === $display_role && ! empty( $attributes['buttonFullWidth'] ) ) {
			$wrapper_classes[] = 'eb-dyntext--btn-stretch';
		}

		// Responsive Text / Button Alignment (D / T / M) with clean cascade.
		$align_d = elementary_blocks_sanitize_enum( $attributes['alignDesktop'] ?? '', array( '', 'left', 'center', 'right' ), '' );
		$align_t = elementary_blocks_sanitize_enum( $attributes['alignTablet'] ?? '', array( '', 'left', 'center', 'right' ), '' );
		$align_m = elementary_blocks_sanitize_enum( $attributes['alignMobile'] ?? '', array( '', 'left', 'center', 'right' ), '' );

		$eff_align_t = '' !== $align_t ? $align_t : $align_d;
		$eff_align_m = '' !== $align_m ? $align_m : $eff_align_t;

		if ( '' !== $align_d ) {
			$wrapper_classes[] = 'eb-dyntext--align-d-' . $align_d;
		}
		if ( '' !== $eff_align_t ) {
			$wrapper_classes[] = 'eb-dyntext--align-t-' . $eff_align_t;
		}
		if ( '' !== $eff_align_m ) {
			$wrapper_classes[] = 'eb-dyntext--align-m-' . $eff_align_m;
		}

		// Override-Only Typography (empty = 100% native theme.json inheritance).
		$font_family    = elementary_blocks_sanitize_font_family( $attributes['fontFamily'] ?? '' );
		$fs_d           = elementary_blocks_sanitize_font_size( $attributes['fontSizeDesktop'] ?? '' );
		$fs_t           = elementary_blocks_sanitize_font_size( $attributes['fontSizeTablet'] ?? '' );
		$fs_m           = elementary_blocks_sanitize_font_size( $attributes['fontSizeMobile'] ?? '' );
		$font_weight    = elementary_blocks_sanitize_enum(
			$attributes['fontWeight'] ?? '',
			array( '', '300', '400', '500', '600', '700', '800' ),
			''
		);
		$line_height    = elementary_blocks_sanitize_line_height( $attributes['lineHeight'] ?? '' );
		$letter_spacing = elementary_blocks_sanitize_letter_spacing( $attributes['letterSpacing'] ?? '' );
		$text_transform = elementary_blocks_sanitize_enum(
			$attributes['textTransform'] ?? '',
			array( '', 'none', 'uppercase', 'lowercase', 'capitalize' ),
			''
		);
		$link_decor     = elementary_blocks_sanitize_enum(
			$attributes['linkDecoration'] ?? '',
			array( '', 'none', 'underline', 'hover-underline' ),
			''
		);

		if ( '' !== $font_family ) {
			$wrapper_classes[]             = 'eb-dyntext--has-ff';
			$style_vars['--eb-dyntext-ff'] = $font_family;
		}

		$eff_fs_t = '' !== $fs_t ? $fs_t : $fs_d;
		$eff_fs_m = '' !== $fs_m ? $fs_m : $eff_fs_t;

		if ( '' !== $fs_d ) {
			$wrapper_classes[]               = 'eb-dyntext--has-fs-d';
			$style_vars['--eb-dyntext-fs-d'] = $fs_d;
		}
		if ( '' !== $eff_fs_t ) {
			$wrapper_classes[]               = 'eb-dyntext--has-fs-t';
			$style_vars['--eb-dyntext-fs-t'] = $eff_fs_t;
		}
		if ( '' !== $eff_fs_m ) {
			$wrapper_classes[]               = 'eb-dyntext--has-fs-m';
			$style_vars['--eb-dyntext-fs-m'] = $eff_fs_m;
		}

		if ( '' !== $font_weight ) {
			$wrapper_classes[]             = 'eb-dyntext--has-fw';
			$style_vars['--eb-dyntext-fw'] = $font_weight;
		}
		if ( '' !== $line_height ) {
			$wrapper_classes[]             = 'eb-dyntext--has-lh';
			$style_vars['--eb-dyntext-lh'] = $line_height;
		}
		if ( '' !== $letter_spacing ) {
			$wrapper_classes[]             = 'eb-dyntext--has-ls';
			$style_vars['--eb-dyntext-ls'] = $letter_spacing;
		}
		if ( '' !== $text_transform ) {
			$wrapper_classes[]             = 'eb-dyntext--has-tt';
			$style_vars['--eb-dyntext-tt'] = $text_transform;
		}
		if ( 'text' === $display_role && $has_outer_link && '' !== $link_decor ) {
			$wrapper_classes[] = 'eb-dyntext--decor-' . $link_decor;
		}

		// Override-Only Colors, Box, Border, Shadow and Hover Lift.
		$text_color       = elementary_blocks_sanitize_css_color( $attributes['textColor'] ?? '', '' );
		$text_hover_color = elementary_blocks_sanitize_css_color( $attributes['textHoverColor'] ?? '', '' );
		$bg_color         = elementary_blocks_sanitize_css_color( $attributes['bgColor'] ?? '', '' );
		$bg_hover_color   = elementary_blocks_sanitize_css_color( $attributes['bgHoverColor'] ?? '', '' );
		$shadow_normal    = elementary_blocks_resolve_shadow_preset( $attributes['shadowPreset'] ?? 'none' );
		$shadow_hover     = elementary_blocks_resolve_shadow_preset( $attributes['hoverShadowPreset'] ?? 'none' );
		$hover_duration   = elementary_blocks_clamp_int( $attributes['hoverDuration'] ?? 280, 280, 100, 1500 );

		if ( '' !== $text_color ) {
			$wrapper_classes[]                = 'eb-dyntext--has-color';
			$style_vars['--eb-dyntext-color'] = $text_color;
		}
		if ( '' !== $text_hover_color ) {
			$wrapper_classes[]                      = 'eb-dyntext--has-hover-color';
			$style_vars['--eb-dyntext-color-hover'] = $text_hover_color;
		}
		if ( '' !== $bg_color ) {
			$wrapper_classes[]             = 'eb-dyntext--has-bg';
			$style_vars['--eb-dyntext-bg'] = $bg_color;
		}
		if ( '' !== $bg_hover_color ) {
			$wrapper_classes[]                   = 'eb-dyntext--has-hover-bg';
			$style_vars['--eb-dyntext-bg-hover'] = $bg_hover_color;
		}

		if ( ! empty( $attributes['enablePadding'] ) ) {
			$pad_y                         = elementary_blocks_clamp_int( $attributes['paddingY'] ?? 10, 10, 0, 80 );
			$pad_x                         = elementary_blocks_clamp_int( $attributes['paddingX'] ?? 18, 18, 0, 120 );
			$wrapper_classes[]             = 'eb-dyntext--has-pad';
			$style_vars['--eb-dyntext-py'] = $pad_y . 'px';
			$style_vars['--eb-dyntext-px'] = $pad_x . 'px';
		}

		if ( ! empty( $attributes['enableBorder'] ) ) {
			$border_w                          = elementary_blocks_clamp_int( $attributes['borderWidth'] ?? 1, 1, 0, 16 );
			$border_r                          = elementary_blocks_clamp_int( $attributes['borderRadius'] ?? 8, 8, 0, 999 );
			$border_c                          = elementary_blocks_sanitize_css_color( $attributes['borderColor'] ?? '', 'currentColor' );
			$border_ch                         = elementary_blocks_sanitize_css_color( $attributes['borderHoverColor'] ?? '', '' );
			$wrapper_classes[]                 = 'eb-dyntext--has-border';
			$style_vars['--eb-dyntext-bw']     = $border_w . 'px';
			$style_vars['--eb-dyntext-radius'] = $border_r . 'px';
			$style_vars['--eb-dyntext-border'] = $border_c;

			if ( '' !== $border_ch ) {
				$wrapper_classes[]                       = 'eb-dyntext--has-hover-border';
				$style_vars['--eb-dyntext-border-hover'] = $border_ch;
			}
		}

		if ( 'none' !== $shadow_normal ) {
			$wrapper_classes[]                 = 'eb-dyntext--has-shadow';
			$style_vars['--eb-dyntext-shadow'] = $shadow_normal;
		}
		if ( 'none' !== $shadow_hover ) {
			$wrapper_classes[]                       = 'eb-dyntext--has-hover-shadow';
			$style_vars['--eb-dyntext-shadow-hover'] = $shadow_hover;
		}
		if ( ! empty( $attributes['enableHoverLift'] ) ) {
			$lift_px                         = elementary_blocks_clamp_int( $attributes['hoverLiftOffset'] ?? 3, 3, 1, 20 );
			$wrapper_classes[]               = 'eb-dyntext--hover-lift';
			$style_vars['--eb-dyntext-lift'] = $lift_px . 'px';
		}
		if ( 280 !== $hover_duration ) {
			$style_vars['--eb-dyntext-dur'] = $hover_duration . 'ms';
		}

		// Shared Entrance Motion.
		$wrapper_extras = array();
		$motion_ctx     = elementary_blocks_build_motion_context( $attributes );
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

		// Build anchor attributes when linked.
		$anchor_attr_str = '';
		if ( $has_outer_link ) {
			$anchor_chunks = array(
				'href="' . esc_url( $resolved_href ) . '"',
			);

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
				$anchor_chunks[] = 'target="_blank"';
				$rel_tokens[]    = 'noopener';
				$rel_tokens[]    = 'noreferrer';
			}

			$rel_tokens = array_values( array_unique( $rel_tokens ) );
			if ( ! empty( $rel_tokens ) ) {
				$anchor_chunks[] = 'rel="' . esc_attr( implode( ' ', $rel_tokens ) ) . '"';
			}

			$aria_label = isset( $attributes['linkAriaLabel'] ) && is_string( $attributes['linkAriaLabel'] )
				? sanitize_text_field( trim( $attributes['linkAriaLabel'] ) )
				: '';
			if ( '' !== $aria_label ) {
				$anchor_chunks[] = 'aria-label="' . esc_attr( $aria_label ) . '"';
			}

			$anchor_attr_str = implode( ' ', $anchor_chunks );
		}

		if ( 'button' === $display_role ) {
			?>
			<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
				<?php if ( $has_outer_link ) : ?>
					<a class="eb-dyntext__btn wp-element-button" <?php echo $anchor_attr_str; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
						<?php echo $composed_inner; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
					</a>
				<?php else : ?>
					<span class="eb-dyntext__btn wp-element-button">
						<?php echo $composed_inner; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
					</span>
				<?php endif; ?>
			</div>
			<?php
			return;
		}

		$outer_tag = $tag_name;
		?>
		<<?php echo esc_attr( $outer_tag ); ?> <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<?php if ( $has_outer_link ) : ?>
				<a class="eb-dyntext__link" <?php echo $anchor_attr_str; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
					<?php echo $composed_inner; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</a>
			<?php else : ?>
				<?php echo $composed_inner; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
			<?php endif; ?>
		</<?php echo esc_attr( $outer_tag ); ?>>
		<?php
	}
}

elementary_blocks_render_dynamic_text(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);