<?php
/**
 * Server-side dynamic renderer for Elementary Form (elementary/form).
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

if ( ! function_exists( 'elementary_blocks_form_resolve_shadow' ) ) {
	/**
	 * Maps a strict shadow preset key to a safe CSS box-shadow declaration.
	 *
	 * @param mixed  $preset Preset slug.
	 * @param string $target Target context ('box', 'input', 'button').
	 * @return string
	 */
	function elementary_blocks_form_resolve_shadow( $preset, string $target ): string {
		if ( ! is_string( $preset ) ) {
			return '';
		}

		$key = trim( $preset );
		if ( '' === $key || 'none' === $key ) {
			return '';
		}

		if ( 'box' === $target ) {
			$map = array(
				'sm'   => '0 2px 10px -1px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.07))',
				'md'   => '0 10px 28px -4px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.11))',
				'lg'   => '0 20px 42px -8px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.16))',
				'xl'   => '0 28px 60px -12px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.22))',
				'glow' => '0 0 28px 0 var(--eb-form-box-shadow-color, rgba(99, 102, 241, 0.24))',
			);
			return $map[ $key ] ?? '';
		}

		if ( 'input' === $target ) {
			$map = array(
				'inset' => 'inset 0 1px 3px rgba(15, 23, 42, 0.08)',
				'sm'    => '0 1px 4px rgba(15, 23, 42, 0.06)',
				'md'    => '0 4px 12px rgba(15, 23, 42, 0.09)',
			);
			return $map[ $key ] ?? '';
		}

		if ( 'button' === $target ) {
			$map = array(
				'sm'   => '0 2px 8px -1px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.16))',
				'md'   => '0 8px 20px -3px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.22))',
				'lg'   => '0 14px 30px -4px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.28))',
				'glow' => '0 6px 24px -2px var(--eb-form-btn-shadow-color, rgba(99, 102, 241, 0.42))',
			);
			return $map[ $key ] ?? '';
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_blocks_render_form' ) ) {
	/**
	 * Renders the Elementary Form block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	function elementary_blocks_render_form( array $attributes ): void {
		$form_id   = isset( $attributes['formId'] ) ? absint( $attributes['formId'] ) : 0;
		$form_html = elementary_blocks_render_cf7_markup( $form_id );

		if ( '' === $form_html ) {
			return;
		}

		$width_ctx    = elementary_blocks_build_width_context( $attributes, 10 );
		$classes      = array( 'eb-form' );
		$declarations = $width_ctx['has_custom'] ? $width_ctx['vars'] : array();

		if ( '' !== $width_ctx['class'] ) {
			$classes[] = $width_ctx['class'];
		}

		$site_font = elementary_blocks_get_site_font_family();
		if ( '' !== $site_font ) {
			$declarations['--eb-form-site-ff'] = $site_font;
		}

		// Per-device Multi-Column Grid.
		$cols_d = elementary_blocks_sanitize_enum( $attributes['columnsDesktop'] ?? '1', array( '1', '2' ), '1' );
		$cols_t = elementary_blocks_sanitize_enum( $attributes['columnsTablet'] ?? '1', array( '1', '2' ), '1' );
		$cols_m = elementary_blocks_sanitize_enum( $attributes['columnsMobile'] ?? '1', array( '1', '2' ), '1' );

		if ( '2' === $cols_d ) {
			$classes[] = 'eb-form--cols-d-2';
		}
		if ( '2' === $cols_t ) {
			$classes[] = 'eb-form--cols-t-2';
		}
		if ( '2' === $cols_m ) {
			$classes[] = 'eb-form--cols-m-2';
		}

		// Container Outer Hover Border & Box Shadows.
		if ( isset( $attributes['boxHoverBorderColor'] ) ) {
			$box_hover_border = elementary_blocks_sanitize_css_color( $attributes['boxHoverBorderColor'], '' );
			if ( '' !== $box_hover_border ) {
				$classes[]                                 = 'eb-form--has-box-hover-border';
				$declarations['--eb-form-box-hover-border'] = $box_hover_border;
			}
		}

		if ( isset( $attributes['boxShadowColor'] ) ) {
			$box_shadow_color = elementary_blocks_sanitize_css_color( $attributes['boxShadowColor'], '' );
			if ( '' !== $box_shadow_color ) {
				$declarations['--eb-form-box-shadow-color'] = $box_shadow_color;
			}
		}

		$box_shadow_val = elementary_blocks_form_resolve_shadow( $attributes['boxShadow'] ?? 'none', 'box' );
		if ( '' !== $box_shadow_val ) {
			$classes[]                            = 'eb-form--has-box-shadow';
			$declarations['--eb-form-box-shadow'] = $box_shadow_val;
		}

		$box_hover_shadow_val = elementary_blocks_form_resolve_shadow( $attributes['boxHoverShadow'] ?? 'none', 'box' );
		if ( '' !== $box_hover_shadow_val ) {
			$classes[]                                  = 'eb-form--has-box-hover-shadow';
			$declarations['--eb-form-box-hover-shadow'] = $box_hover_shadow_val;
		}

		// Input Shadow.
		$input_shadow_val = elementary_blocks_form_resolve_shadow( $attributes['inputShadow'] ?? 'none', 'input' );
		if ( '' !== $input_shadow_val ) {
			$declarations['--eb-form-input-shadow'] = $input_shadow_val;
		}

		// Submit Button Width, Alignment, Shadows & Hover Lift.
		$btn_width_mode = elementary_blocks_sanitize_enum(
			$attributes['buttonWidthMode'] ?? 'auto',
			array( 'auto', 'full', 'custom' ),
			'auto'
		);

		if ( 'full' === $btn_width_mode ) {
			$classes[] = 'eb-form--btn-width-full';
		} elseif ( 'custom' === $btn_width_mode ) {
			$classes[] = 'eb-form--btn-width-custom';
			$min_width = elementary_blocks_clamp_optional_int( $attributes['buttonMinWidth'] ?? -1, 80, 600 );
			if ( null !== $min_width ) {
				$declarations['--eb-form-btn-min-w'] = $min_width . 'px';
			}
		}

		$btn_align = elementary_blocks_sanitize_enum(
			$attributes['buttonAlign'] ?? 'left',
			array( 'left', 'center', 'right' ),
			'left'
		);
		$classes[] = 'eb-form--btn-align-' . $btn_align;

		if ( isset( $attributes['buttonShadowColor'] ) ) {
			$btn_shadow_color = elementary_blocks_sanitize_css_color( $attributes['buttonShadowColor'], '' );
			if ( '' !== $btn_shadow_color ) {
				$declarations['--eb-form-btn-shadow-color'] = $btn_shadow_color;
			}
		}

		$btn_shadow_val = elementary_blocks_form_resolve_shadow( $attributes['buttonShadow'] ?? 'none', 'button' );
		if ( '' !== $btn_shadow_val ) {
			$declarations['--eb-form-btn-shadow'] = $btn_shadow_val;
		}

		$btn_hover_shadow_val = elementary_blocks_form_resolve_shadow( $attributes['buttonHoverShadow'] ?? 'none', 'button' );
		if ( '' !== $btn_hover_shadow_val ) {
			$declarations['--eb-form-btn-hover-shadow'] = $btn_hover_shadow_val;
		}

		if ( ! empty( $attributes['buttonHoverLift'] ) ) {
			$classes[] = 'eb-form--btn-hover-lift';
		}

		// Captcha & Submit Button Dedicated Top Spacing.
		$captcha_mt = elementary_blocks_clamp_optional_int( $attributes['captchaTopSpacing'] ?? -1, 0, 64 );
		if ( null !== $captcha_mt ) {
			$classes[]                            = 'eb-form--has-captcha-mt';
			$declarations['--eb-form-captcha-mt'] = $captcha_mt . 'px';
		}

		$btn_mt = elementary_blocks_clamp_optional_int( $attributes['buttonTopSpacing'] ?? -1, 0, 64 );
		if ( null !== $btn_mt ) {
			$classes[]                        = 'eb-form--has-btn-mt';
			$declarations['--eb-form-btn-mt'] = $btn_mt . 'px';
		}

		// Typography: Font Families.
		$font_family_map = array(
			'labelFontFamily'  => '--eb-form-label-ff',
			'inputFontFamily'  => '--eb-form-input-ff',
			'buttonFontFamily' => '--eb-form-btn-ff',
			'noticeFontFamily' => '--eb-form-notice-ff',
		);
		foreach ( $font_family_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_ff = elementary_blocks_sanitize_font_family( $attributes[ $attr_key ] );
				if ( '' !== $clean_ff ) {
					$declarations[ $css_var ] = $clean_ff;
				}
			}
		}

		// Typography: Font Sizes.
		$font_size_map = array(
			'labelFontSize'      => '--eb-form-label-fs',
			'inputFontSize'      => '--eb-form-input-fs',
			'buttonFontSize'     => '--eb-form-btn-fs',
			'fieldErrorFontSize' => '--eb-form-tip-fs',
			'noticeFontSize'     => '--eb-form-notice-fs',
		);
		foreach ( $font_size_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fs = elementary_blocks_sanitize_font_size( $attributes[ $attr_key ] );
				if ( '' !== $clean_fs ) {
					$declarations[ $css_var ] = $clean_fs;
				}
			}
		}

		// Typography: Weights, Styles, Line Heights, Letter Spacings, Transforms.
		$allowed_weights = array( '100', '200', '300', '400', '500', '600', '700', '800', '900' );
		$font_weight_map = array(
			'labelFontWeight'  => '--eb-form-label-fw',
			'inputFontWeight'  => '--eb-form-input-fw',
			'buttonFontWeight' => '--eb-form-btn-fw',
		);
		foreach ( $font_weight_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fw = elementary_blocks_sanitize_enum( $attributes[ $attr_key ], $allowed_weights, '' );
				if ( '' !== $clean_fw ) {
					$declarations[ $css_var ] = $clean_fw;
				}
			}
		}

		$allowed_styles = array( 'normal', 'italic' );
		$font_style_map = array(
			'labelFontStyle'  => '--eb-form-label-fst',
			'inputFontStyle'  => '--eb-form-input-fst',
			'buttonFontStyle' => '--eb-form-btn-fst',
		);
		foreach ( $font_style_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fst = elementary_blocks_sanitize_enum( $attributes[ $attr_key ], $allowed_styles, '' );
				if ( '' !== $clean_fst ) {
					$declarations[ $css_var ] = $clean_fst;
				}
			}
		}

		$line_height_map = array(
			'labelLineHeight'  => '--eb-form-label-lh',
			'inputLineHeight'  => '--eb-form-input-lh',
			'buttonLineHeight' => '--eb-form-btn-lh',
		);
		foreach ( $line_height_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_lh = elementary_blocks_sanitize_line_height( $attributes[ $attr_key ] );
				if ( '' !== $clean_lh ) {
					$declarations[ $css_var ] = $clean_lh;
				}
			}
		}

		$letter_spacing_map = array(
			'labelLetterSpacing'  => '--eb-form-label-ls',
			'inputLetterSpacing'  => '--eb-form-input-ls',
			'buttonLetterSpacing' => '--eb-form-btn-ls',
		);
		foreach ( $letter_spacing_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_ls = elementary_blocks_sanitize_letter_spacing( $attributes[ $attr_key ] );
				if ( '' !== $clean_ls ) {
					$declarations[ $css_var ] = $clean_ls;
				}
			}
		}

		$allowed_transforms = array( 'none', 'uppercase', 'lowercase', 'capitalize' );
		$transform_map      = array(
			'labelTransform'  => '--eb-form-label-tt',
			'inputTransform'  => '--eb-form-input-tt',
			'buttonTransform' => '--eb-form-btn-tt',
		);
		foreach ( $transform_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_tt = elementary_blocks_sanitize_enum( $attributes[ $attr_key ], $allowed_transforms, '' );
				if ( '' !== $clean_tt ) {
					$declarations[ $css_var ] = $clean_tt;
				}
			}
		}

		// Colors.
		$color_map = array(
			'labelColor'             => '--eb-form-label-color',
			'inputTextColor'         => '--eb-form-input-color',
			'inputPlaceholderColor'  => '--eb-form-placeholder-color',
			'inputBgColor'           => '--eb-form-input-bg',
			'inputBorderColor'       => '--eb-form-input-border-color',
			'inputHoverBgColor'      => '--eb-form-input-hover-bg',
			'inputHoverBorderColor'  => '--eb-form-input-hover-border',
			'inputFocusTextColor'    => '--eb-form-focus-color',
			'inputFocusBgColor'      => '--eb-form-focus-bg',
			'inputFocusBorderColor'  => '--eb-form-focus-border-color',
			'inputFocusRingColor'    => '--eb-form-focus-ring-color',
			'accentColor'            => '--eb-form-accent-color',
			'optionTextColor'        => '--eb-form-option-color',
			'buttonTextColor'        => '--eb-form-btn-color',
			'buttonBgColor'          => '--eb-form-btn-bg',
			'buttonBorderColor'      => '--eb-form-btn-border-color',
			'buttonHoverTextColor'   => '--eb-form-btn-hover-color',
			'buttonHoverBgColor'     => '--eb-form-btn-hover-bg',
			'buttonHoverBorderColor' => '--eb-form-btn-hover-border-color',
			'fieldErrorColor'        => '--eb-form-tip-color',
			'fieldErrorBorderColor'  => '--eb-form-invalid-border',
			'successTextColor'       => '--eb-form-success-color',
			'successBgColor'         => '--eb-form-success-bg',
			'successBorderColor'     => '--eb-form-success-border',
			'errorTextColor'         => '--eb-form-error-color',
			'errorBgColor'           => '--eb-form-error-bg',
			'errorBorderColor'       => '--eb-form-error-border',
		);
		foreach ( $color_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_color = elementary_blocks_sanitize_css_color( $attributes[ $attr_key ], '' );
				if ( '' !== $clean_color ) {
					$declarations[ $css_var ] = $clean_color;
				}
			}
		}

		// Pixel Dimensions.
		$px_map = array(
			'fieldGap'            => array( '--eb-form-field-gap', 0, 80 ),
			'columnGap'           => array( '--eb-form-col-gap', 0, 80 ),
			'labelSpacing'        => array( '--eb-form-label-gap', 0, 32 ),
			'inputBorderWidth'    => array( '--eb-form-input-bw', 0, 8 ),
			'inputBorderRadius'   => array( '--eb-form-input-radius', 0, 50 ),
			'inputPaddingY'       => array( '--eb-form-input-py', 0, 40 ),
			'inputPaddingX'       => array( '--eb-form-input-px', 0, 48 ),
			'inputFocusRingWidth' => array( '--eb-form-focus-ring-w', 0, 10 ),
			'textareaMinHeight'   => array( '--eb-form-textarea-min-h', 60, 500 ),
			'buttonBorderWidth'   => array( '--eb-form-btn-bw', 0, 8 ),
			'buttonBorderRadius'  => array( '--eb-form-btn-radius', 0, 60 ),
			'buttonPaddingY'      => array( '--eb-form-btn-py', 0, 40 ),
			'buttonPaddingX'      => array( '--eb-form-btn-px', 0, 80 ),
			'noticeRadius'        => array( '--eb-form-notice-radius', 0, 40 ),
			'noticePaddingY'      => array( '--eb-form-notice-py', 0, 40 ),
			'noticePaddingX'      => array( '--eb-form-notice-px', 0, 48 ),
		);
		foreach ( $px_map as $attr_key => $config ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clamped = elementary_blocks_clamp_optional_int( $attributes[ $attr_key ], $config[1], $config[2] );
				if ( null !== $clamped ) {
					$declarations[ $config[0] ] = $clamped . 'px';
				}
			}
		}

		$style_chunks = array();
		foreach ( $declarations as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$extra_args = array(
			'class' => implode( ' ', $classes ),
		);
		if ( ! empty( $style_chunks ) ) {
			$extra_args['style'] = implode( ';', $style_chunks );
		}

		$wrapper_attributes = get_block_wrapper_attributes( $extra_args );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<?php echo $form_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered via Contact Form 7 shortcode. ?>
		</div>
		<?php
	}
}

elementary_blocks_render_form(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array()
);