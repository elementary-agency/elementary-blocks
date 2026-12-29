<?php
/**
 * Server-side dynamic renderer for Elementary Marquee (elementary/marquee).
 * Zero-JS pure CSS GPU marquee supporting unrestricted InnerBlocks, accessible aria-hidden cloning,
 * optional auto-separators, grayscale logo tickers, soft edge fade masks, and whole-strip links.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Default InnerBlocks content fallback.
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_marquee_prepare_clone_html' ) ) {
	/**
	 * Strips duplicate id attributes and removes keyboard tab stops from aria-hidden marquee clones
	 * while preserving full pointer clickability on scrolling items.
	 *
	 * @param string $html Rendered primary group inner HTML.
	 * @return string
	 */
	function elementary_blocks_marquee_prepare_clone_html( string $html ): string {
		$clean = preg_replace_callback(
			'/<([a-zA-Z][a-zA-Z0-9:-]*)(\s[^>]*?)?>/',
			static function ( array $matches ): string {
				$tag   = $matches[1];
				$attrs = $matches[2] ?? '';

				if ( '' !== $attrs ) {
					$attrs = (string) preg_replace( '/\s+id\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $attrs );
					$attrs = (string) preg_replace( '/\s+tabindex\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $attrs );
				}

				if ( in_array( strtolower( $tag ), array( 'a', 'button', 'input', 'select', 'textarea' ), true ) ) {
					$attrs .= ' tabindex="-1"';
				}

				return '<' . $tag . $attrs . '>';
			},
			$html
		);

		return is_string( $clean ) ? $clean : $html;
	}
}

if ( ! function_exists( 'elementary_blocks_render_marquee' ) ) {
	/**
	 * Renders the Elementary Marquee block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param string               $content    Fallback inner content.
	 * @param WP_Block|null        $block      Parsed WP_Block instance.
	 */
	function elementary_blocks_render_marquee( array $attributes, string $content, ?WP_Block $block ): void {
		$rendered_items = array();

		if ( $block instanceof WP_Block && ! empty( $block->inner_blocks ) ) {
			foreach ( $block->inner_blocks as $inner_block ) {
				if ( ! ( $inner_block instanceof WP_Block ) ) {
					continue;
				}
				$item_html = trim( $inner_block->render() );
				if ( '' !== $item_html ) {
					$rendered_items[] = '<div class="eb-marquee__item">' . $item_html . '</div>';
				}
			}
		} elseif ( '' !== trim( $content ) ) {
			$rendered_items[] = '<div class="eb-marquee__item">' . $content . '</div>';
		}

		if ( empty( $rendered_items ) ) {
			return;
		}

		$sep_type = elementary_blocks_sanitize_enum(
			$attributes['separatorType'] ?? 'none',
			array( 'none', 'dot', 'star', 'sparkle', 'diamond', 'slash', 'dash', 'custom' ),
			'none'
		);

		$sep_map = array(
			'none'    => '',
			'dot'     => '•',
			'star'    => '✦',
			'sparkle' => '✧',
			'diamond' => '◆',
			'slash'   => '/',
			'dash'    => '—',
		);

		$sep_char = '';
		if ( 'custom' === $sep_type ) {
			$raw_custom = isset( $attributes['separatorCustom'] ) && is_string( $attributes['separatorCustom'] )
				? sanitize_text_field( trim( $attributes['separatorCustom'] ) )
				: '';
			$sep_char   = function_exists( 'mb_substr' ) ? mb_substr( $raw_custom, 0, 12 ) : substr( $raw_custom, 0, 12 );
		} elseif ( isset( $sep_map[ $sep_type ] ) ) {
			$sep_char = $sep_map[ $sep_type ];
		}

		$sep_markup = '';
		if ( '' !== $sep_char ) {
			$sep_markup = '<span class="eb-marquee__sep" aria-hidden="true">' . esc_html( $sep_char ) . '</span>';
		}

		$primary_chunks = array();
		foreach ( $rendered_items as $item_markup ) {
			$primary_chunks[] = $item_markup;
			if ( '' !== $sep_markup ) {
				$primary_chunks[] = $sep_markup;
			}
		}

		$primary_inner_html = implode( '', $primary_chunks );
		$clone_inner_html   = elementary_blocks_marquee_prepare_clone_html( $primary_inner_html );

		$width_ctx    = elementary_blocks_build_width_context( $attributes, 10 );
		$direction    = elementary_blocks_sanitize_enum( $attributes['direction'] ?? 'left', array( 'left', 'right' ), 'left' );
		$repeat_count = elementary_blocks_clamp_int( $attributes['repeatCount'] ?? 5, 5, 2, 10 );

		$dur_desktop = elementary_blocks_clamp_int( $attributes['durationDesktop'] ?? 24, 24, 3, 120 );
		$dur_tablet  = elementary_blocks_clamp_int( $attributes['durationTablet'] ?? 20, 20, 3, 120 );
		$dur_mobile  = elementary_blocks_clamp_int( $attributes['durationMobile'] ?? 16, 16, 3, 120 );

		$gap_desktop = elementary_blocks_clamp_int( $attributes['gapDesktop'] ?? 56, 56, 8, 180 );
		$gap_tablet  = elementary_blocks_clamp_int( $attributes['gapTablet'] ?? 40, 40, 8, 180 );
		$gap_mobile  = elementary_blocks_clamp_int( $attributes['gapMobile'] ?? 28, 28, 8, 180 );

		$pause_on_hover    = ! isset( $attributes['pauseOnHover'] ) || ! empty( $attributes['pauseOnHover'] );
		$prevent_text_wrap = ! isset( $attributes['preventTextWrap'] ) || ! empty( $attributes['preventTextWrap'] );
		$edge_fade         = ! empty( $attributes['edgeFade'] );

		$fade_desktop = elementary_blocks_clamp_int( $attributes['edgeFadeWidthDesktop'] ?? 64, 64, 12, 200 );
		$fade_tablet  = elementary_blocks_clamp_int( $attributes['edgeFadeWidthTablet'] ?? 44, 44, 12, 200 );
		$fade_mobile  = elementary_blocks_clamp_int( $attributes['edgeFadeWidthMobile'] ?? 28, 28, 12, 200 );

		$sep_size  = elementary_blocks_clamp_int( $attributes['separatorSize'] ?? 16, 16, 8, 64 );
		$sep_color = elementary_blocks_sanitize_css_color( $attributes['separatorColor'] ?? '', '' );

		$media_h_desktop = elementary_blocks_clamp_int( $attributes['mediaHeightDesktop'] ?? 0, 0, 0, 220 );
		$media_h_tablet  = elementary_blocks_clamp_int( $attributes['mediaHeightTablet'] ?? 0, 0, 0, 220 );
		$media_h_mobile  = elementary_blocks_clamp_int( $attributes['mediaHeightMobile'] ?? 0, 0, 0, 220 );
		$grayscale_media = ! empty( $attributes['grayscaleMedia'] );
		$media_opacity   = elementary_blocks_clamp_int( $attributes['mediaOpacity'] ?? 100, 100, 20, 100 );

		$py_desktop = elementary_blocks_clamp_int( $attributes['paddingYDesktop'] ?? 14, 14, 0, 120 );
		$py_tablet  = elementary_blocks_clamp_int( $attributes['paddingYTablet'] ?? 12, 12, 0, 120 );
		$py_mobile  = elementary_blocks_clamp_int( $attributes['paddingYMobile'] ?? 10, 10, 0, 120 );

		$px_desktop = elementary_blocks_clamp_int( $attributes['paddingXDesktop'] ?? 0, 0, 0, 120 );
		$px_tablet  = elementary_blocks_clamp_int( $attributes['paddingXTablet'] ?? 0, 0, 0, 120 );
		$px_mobile  = elementary_blocks_clamp_int( $attributes['paddingXMobile'] ?? 0, 0, 0, 120 );

		$bg_color           = elementary_blocks_sanitize_css_color( $attributes['bgColor'] ?? null, 'transparent' );
		$bg_hover_color     = elementary_blocks_sanitize_css_color( $attributes['bgHoverColor'] ?? null, $bg_color );
		$border_mode        = elementary_blocks_sanitize_enum(
			$attributes['borderMode'] ?? 'all',
			array( 'all', 'top-bottom', 'top', 'bottom' ),
			'all'
		);
		$border_width       = elementary_blocks_clamp_int( $attributes['borderWidth'] ?? 0, 0, 0, 8 );
		$border_radius      = elementary_blocks_clamp_int( $attributes['borderRadius'] ?? 0, 0, 0, 999 );
		$border_color       = elementary_blocks_sanitize_css_color( $attributes['borderColor'] ?? null, 'transparent' );
		$border_hover_color = elementary_blocks_sanitize_css_color( $attributes['borderHoverColor'] ?? null, $border_color );

		$shadow_presets = array(
			'none' => 'none',
			'sm'   => '0 2px 8px rgba(15, 23, 42, 0.06)',
			'md'   => '0 8px 24px rgba(15, 23, 42, 0.08)',
			'lg'   => '0 16px 36px rgba(15, 23, 42, 0.12)',
		);
		$shadow_key       = elementary_blocks_sanitize_enum( $attributes['boxShadow'] ?? 'none', array_keys( $shadow_presets ), 'none' );
		$hover_shadow_key = elementary_blocks_sanitize_enum( $attributes['boxHoverShadow'] ?? 'none', array_keys( $shadow_presets ), $shadow_key );

		$font_family    = elementary_blocks_sanitize_font_family( $attributes['fontFamily'] ?? '' );
		$fs_desktop     = elementary_blocks_sanitize_font_size( $attributes['fontSizeDesktop'] ?? '' );
		$fs_tablet      = elementary_blocks_sanitize_font_size( $attributes['fontSizeTablet'] ?? '' );
		$fs_mobile      = elementary_blocks_sanitize_font_size( $attributes['fontSizeMobile'] ?? '' );
		$font_weight    = elementary_blocks_sanitize_enum(
			$attributes['fontWeight'] ?? '',
			array( '', '100', '200', '300', '400', '500', '600', '700', '800', '900' ),
			''
		);
		$letter_spacing = elementary_blocks_sanitize_letter_spacing( $attributes['letterSpacing'] ?? '' );
		$text_transform = elementary_blocks_sanitize_enum(
			$attributes['textTransform'] ?? '',
			array( '', 'none', 'uppercase', 'lowercase', 'capitalize' ),
			''
		);
		$text_color       = elementary_blocks_sanitize_css_color( $attributes['textColor'] ?? '', '' );
		$text_hover_color = elementary_blocks_sanitize_css_color( $attributes['textHoverColor'] ?? '', $text_color );

		$raw_link       = isset( $attributes['linkUrl'] ) && is_string( $attributes['linkUrl'] ) ? trim( $attributes['linkUrl'] ) : '';
		$clean_link     = '' !== $raw_link ? esc_url( $raw_link ) : '';
		$link_new_tab   = ! empty( $attributes['linkNewTab'] );
		$link_aria      = isset( $attributes['linkAriaLabel'] ) && is_string( $attributes['linkAriaLabel'] )
			? sanitize_text_field( trim( $attributes['linkAriaLabel'] ) )
			: '';

		$motion_animation = elementary_blocks_sanitize_enum(
			$attributes['motionAnimation'] ?? 'none',
			array( 'none', 'fade-in', 'fade-up', 'fade-down', 'zoom-in', 'zoom-out' ),
			'none'
		);
		$motion_duration  = elementary_blocks_clamp_int( $attributes['motionDuration'] ?? 600, 600, 150, 2000 );
		$motion_delay     = elementary_blocks_clamp_int( $attributes['motionDelay'] ?? 0, 0, 0, 3000 );

		$classes = array(
			'eb-marquee',
			'eb-marquee--dir-' . $direction,
			'eb-marquee--border-' . $border_mode,
		);

		if ( '' !== $width_ctx['class'] ) {
			$classes[] = $width_ctx['class'];
		}
		if ( $pause_on_hover ) {
			$classes[] = 'eb-marquee--pause-hover';
		}
		if ( $prevent_text_wrap ) {
			$classes[] = 'eb-marquee--nowrap';
		}
		if ( $edge_fade ) {
			$classes[] = 'eb-marquee--edge-fade';
		}
		if ( $grayscale_media ) {
			$classes[] = 'eb-marquee--grayscale';
		}
		if ( $media_h_desktop > 0 ) {
			$classes[] = 'eb-marquee--fixed-media-d';
		}
		if ( $media_h_tablet > 0 ) {
			$classes[] = 'eb-marquee--fixed-media-t';
		}
		if ( $media_h_mobile > 0 ) {
			$classes[] = 'eb-marquee--fixed-media-m';
		}
		if ( '' !== $clean_link ) {
			$classes[] = 'eb-marquee--has-link';
		}

		$style_vars = array_merge(
			$width_ctx['vars'],
			array(
				'--eb-mq-dur-desktop'        => $dur_desktop . 's',
				'--eb-mq-dur-tablet'         => $dur_tablet . 's',
				'--eb-mq-dur-mobile'         => $dur_mobile . 's',
				'--eb-mq-gap-desktop'        => $gap_desktop . 'px',
				'--eb-mq-gap-tablet'         => $gap_tablet . 'px',
				'--eb-mq-gap-mobile'         => $gap_mobile . 'px',
				'--eb-mq-fade-desktop'       => $fade_desktop . 'px',
				'--eb-mq-fade-tablet'        => $fade_tablet . 'px',
				'--eb-mq-fade-mobile'        => $fade_mobile . 'px',
				'--eb-mq-media-h-desktop'    => $media_h_desktop > 0 ? $media_h_desktop . 'px' : 'auto',
				'--eb-mq-media-h-tablet'     => $media_h_tablet > 0 ? $media_h_tablet . 'px' : 'auto',
				'--eb-mq-media-h-mobile'     => $media_h_mobile > 0 ? $media_h_mobile . 'px' : 'auto',
				'--eb-mq-media-opacity'      => elementary_blocks_format_float( $media_opacity / 100, 1.0, 0.2, 1.0, 2 ),
				'--eb-mq-py-desktop'         => $py_desktop . 'px',
				'--eb-mq-py-tablet'          => $py_tablet . 'px',
				'--eb-mq-py-mobile'          => $py_mobile . 'px',
				'--eb-mq-px-desktop'         => $px_desktop . 'px',
				'--eb-mq-px-tablet'          => $px_tablet . 'px',
				'--eb-mq-px-mobile'          => $px_mobile . 'px',
				'--eb-mq-bg'                 => $bg_color,
				'--eb-mq-hover-bg'           => $bg_hover_color,
				'--eb-mq-border-color'       => $border_color,
				'--eb-mq-border-hover-color' => $border_hover_color,
				'--eb-mq-bw'                 => $border_width . 'px',
				'--eb-mq-radius'             => $border_radius . 'px',
				'--eb-mq-shadow'             => $shadow_presets[ $shadow_key ],
				'--eb-mq-hover-shadow'       => $shadow_presets[ $hover_shadow_key ],
				'--eb-mq-sep-size'           => $sep_size . 'px',
			)
		);

		if ( '' !== $sep_color ) {
			$style_vars['--eb-mq-sep-color'] = $sep_color;
		}
		if ( '' !== $font_family ) {
			$style_vars['--eb-mq-ff'] = $font_family;
		}
		$eff_fs_t = '' !== $fs_tablet ? $fs_tablet : $fs_desktop;
		$eff_fs_m = '' !== $fs_mobile ? $fs_mobile : $eff_fs_t;
		if ( '' !== $fs_desktop ) {
			$style_vars['--eb-mq-fs-desktop'] = $fs_desktop;
		}
		if ( '' !== $eff_fs_t ) {
			$style_vars['--eb-mq-fs-tablet'] = $eff_fs_t;
		}
		if ( '' !== $eff_fs_m ) {
			$style_vars['--eb-mq-fs-mobile'] = $eff_fs_m;
		}
		if ( '' !== $font_weight ) {
			$style_vars['--eb-mq-fw'] = $font_weight;
		}
		if ( '' !== $letter_spacing ) {
			$style_vars['--eb-mq-ls'] = $letter_spacing;
		}
		if ( '' !== $text_transform ) {
			$style_vars['--eb-mq-tt'] = $text_transform;
		}
		if ( '' !== $text_color ) {
			$style_vars['--eb-mq-color'] = $text_color;
		}
		if ( '' !== $text_hover_color ) {
			$style_vars['--eb-mq-hover-color'] = $text_hover_color;
		}

		$wrapper_args = array(
			'class' => implode( ' ', $classes ),
		);

		if ( 'none' !== $motion_animation ) {
			wp_enqueue_style( 'elementary-blocks-motion' );
			wp_enqueue_script( 'elementary-blocks-motion' );
			$wrapper_args['data-eb-motion']      = $motion_animation;
			$style_vars['--eb-motion-duration']  = $motion_duration . 'ms';
			$style_vars['--eb-motion-delay']     = $motion_delay . 'ms';
		}

		$style_chunks = array();
		foreach ( $style_vars as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}
		$wrapper_args['style'] = implode( ';', $style_chunks );

		$wrapper_attributes = get_block_wrapper_attributes( $wrapper_args );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-marquee__shell">
				<div class="eb-marquee__viewport">
					<div class="eb-marquee__group eb-marquee__group--primary">
						<?php echo $primary_inner_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered WordPress InnerBlocks markup. ?>
					</div>
					<?php for ( $copy_i = 1; $copy_i < $repeat_count; $copy_i++ ) : ?>
						<div class="eb-marquee__group eb-marquee__group--clone" aria-hidden="true">
							<?php echo $clone_inner_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Sanitized clone of rendered InnerBlocks markup. ?>
						</div>
					<?php endfor; ?>
				</div>
				<?php if ( '' !== $clean_link ) : ?>
					<a
						class="eb-marquee__overlay-link"
						href="<?php echo esc_url( $clean_link ); ?>"
						<?php if ( $link_new_tab ) : ?>
							target="_blank" rel="noopener noreferrer"
						<?php endif; ?>
						<?php if ( '' !== $link_aria ) : ?>
							aria-label="<?php echo esc_attr( $link_aria ); ?>"
						<?php endif; ?>
					></a>
				<?php endif; ?>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_marquee(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $content ) && is_string( $content ) ? $content : '',
	isset( $block ) && $block instanceof WP_Block ? $block : null
);