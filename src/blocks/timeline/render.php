<?php
/**
 * Server-side dynamic renderer for Elementary Timeline (elementary/timeline).
 * Zero-JS responsive InnerBlocks timeline supporting per-device Horizontal Zigzag (subgrid),
 * Single-Side Horizontal, CSS Scroll-Snap Swipe with mandatory next-item peek, and Vertical layouts.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block fallback content.
 * @var WP_Block $block      Block instance containing elementary/timeline-item inner_blocks.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_render_timeline' ) ) {
	/**
	 * Renders Elementary Timeline inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Parsed WP_Block instance.
	 */
	function elementary_blocks_render_timeline( array $attributes, ?WP_Block $block ): void {
		if ( ! ( $block instanceof WP_Block ) || empty( $block->inner_blocks ) ) {
			return;
		}

		$marker_style = elementary_blocks_sanitize_enum(
			$attributes['markerStyle'] ?? 'dot',
			array( 'dot', 'ring', 'number' ),
			'dot'
		);

		$raw_items = array();
		foreach ( $block->inner_blocks as $child_block ) {
			if ( ! ( $child_block instanceof WP_Block ) || 'elementary/timeline-item' !== $child_block->name ) {
				continue;
			}
			$raw_items[] = $child_block;
		}

		$total_items = count( $raw_items );
		if ( 0 === $total_items ) {
			return;
		}

		$allowed_modes = array(
			'horizontal-zigzag',
			'horizontal-zigzag-swipe',
			'horizontal-top',
			'horizontal-bottom',
			'horizontal-swipe',
			'vertical-left',
			'vertical-zigzag',
		);

		$mode_desktop = elementary_blocks_sanitize_enum( $attributes['modeDesktop'] ?? 'horizontal-zigzag', $allowed_modes, 'horizontal-zigzag' );
		$mode_tablet  = elementary_blocks_sanitize_enum( $attributes['modeTablet'] ?? 'vertical-left', $allowed_modes, 'vertical-left' );
		$mode_mobile  = elementary_blocks_sanitize_enum( $attributes['modeMobile'] ?? 'vertical-left', $allowed_modes, 'vertical-left' );

		$zigzag_span          = elementary_blocks_sanitize_enum( $attributes['zigzagSpan'] ?? 'column', array( 'column', 'expanded' ), 'column' );
		$swipe_card_placement = elementary_blocks_sanitize_enum( $attributes['swipeCardPlacement'] ?? 'bottom', array( 'bottom', 'top', 'zigzag' ), 'bottom' );
		$swipe_snap_align     = elementary_blocks_sanitize_enum( $attributes['swipeSnapAlign'] ?? 'start', array( 'start', 'center' ), 'start' );
		$swipe_show_scrollbar = ! empty( $attributes['swipeShowScrollbar'] );

		$swipe_cols_desktop = elementary_blocks_clamp_int( $attributes['swipeColumnsDesktop'] ?? 3, 3, 1, 5 );
		$swipe_cols_tablet  = elementary_blocks_clamp_int( $attributes['swipeColumnsTablet'] ?? 2, 2, 1, 5 );
		$swipe_cols_mobile  = elementary_blocks_clamp_int( $attributes['swipeColumnsMobile'] ?? 1, 1, 1, 5 );

		// Mandatory peek enforced between 10% and 38% so horizontal scroll is always visually discoverable.
		$swipe_peek_desktop = elementary_blocks_clamp_int( $attributes['swipePeekDesktop'] ?? 14, 14, 10, 38 );
		$swipe_peek_tablet  = elementary_blocks_clamp_int( $attributes['swipePeekTablet'] ?? 16, 16, 10, 38 );
		$swipe_peek_mobile  = elementary_blocks_clamp_int( $attributes['swipePeekMobile'] ?? 18, 18, 10, 38 );

		$gap_desktop = elementary_blocks_clamp_int( $attributes['gapDesktop'] ?? 24, 24, 0, 96 );
		$gap_tablet  = elementary_blocks_clamp_int( $attributes['gapTablet'] ?? 20, 20, 0, 96 );
		$gap_mobile  = elementary_blocks_clamp_int( $attributes['gapMobile'] ?? 16, 16, 0, 96 );

		$stem_desktop = elementary_blocks_clamp_int( $attributes['stemGapDesktop'] ?? 22, 22, 8, 72 );
		$stem_tablet  = elementary_blocks_clamp_int( $attributes['stemGapTablet'] ?? 18, 18, 8, 72 );
		$stem_mobile  = elementary_blocks_clamp_int( $attributes['stemGapMobile'] ?? 16, 16, 8, 72 );

		$line_cap            = elementary_blocks_sanitize_enum( $attributes['lineCap'] ?? 'full', array( 'full', 'between-dots' ), 'full' );
		$line_style          = elementary_blocks_sanitize_enum( $attributes['lineStyle'] ?? 'solid', array( 'solid', 'dashed', 'dotted' ), 'solid' );
		$line_width          = elementary_blocks_clamp_int( $attributes['lineWidth'] ?? 2, 2, 1, 8 );
		$line_color          = elementary_blocks_sanitize_css_color( $attributes['lineColor'] ?? null, '#CBD5E1' );
		$show_connector_stem = ! empty( $attributes['showConnectorStem'] );

		$min_dot_d = ( 'number' === $marker_style ) ? 26 : 8;
		$min_dot_t = ( 'number' === $marker_style ) ? 24 : 8;

		$dot_size_desktop = elementary_blocks_clamp_int( $attributes['dotSizeDesktop'] ?? 18, 18, $min_dot_d, 52 );
		$dot_size_tablet  = elementary_blocks_clamp_int( $attributes['dotSizeTablet'] ?? 16, 16, $min_dot_t, 52 );
		$dot_size_mobile  = elementary_blocks_clamp_int( $attributes['dotSizeMobile'] ?? 16, 16, $min_dot_t, 52 );

		$raw_dot_bg     = elementary_blocks_sanitize_css_color( $attributes['dotBgColor'] ?? null, '#111827' );
		$raw_dot_border = elementary_blocks_sanitize_css_color( $attributes['dotBorderColor'] ?? null, '#FFFFFF' );
		$dot_text_color = elementary_blocks_sanitize_css_color( $attributes['dotTextColor'] ?? null, '#FFFFFF' );
		$raw_dot_bw     = elementary_blocks_clamp_int( $attributes['dotBorderWidth'] ?? 3, 3, 0, 8 );

		$eff_dot_bg     = ( 'ring' === $marker_style ) ? $raw_dot_border : $raw_dot_bg;
		$eff_dot_border = ( 'ring' === $marker_style ) ? $raw_dot_bg : $raw_dot_border;
		$eff_dot_bw     = ( 'ring' === $marker_style ) ? max( 2, $raw_dot_bw ) : $raw_dot_bw;

		$dot_ring_size   = elementary_blocks_clamp_int( $attributes['dotRingSize'] ?? 0, 0, 0, 12 );
		$dot_ring_color  = elementary_blocks_sanitize_css_color( $attributes['dotRingColor'] ?? null, 'rgba(17, 24, 39, 0.12)' );
		$vertical_offset = elementary_blocks_clamp_int( $attributes['verticalDotOffset'] ?? 6, 6, 0, 64 );

		$card_surface     = elementary_blocks_sanitize_enum( $attributes['cardSurface'] ?? 'framed', array( 'framed', 'unframed' ), 'framed' );
		$is_framed        = ( 'framed' === $card_surface );
		$card_text_align  = elementary_blocks_sanitize_enum( $attributes['cardTextAlign'] ?? 'left', array( 'left', 'center', 'right' ), 'left' );
		$card_content_gap = elementary_blocks_clamp_int( $attributes['cardContentGap'] ?? 10, 10, 0, 40 );

		$card_pad_desktop = $is_framed ? elementary_blocks_clamp_int( $attributes['cardPaddingDesktop'] ?? 22, 22, 0, 64 ) : 0;
		$card_pad_tablet  = $is_framed ? elementary_blocks_clamp_int( $attributes['cardPaddingTablet'] ?? 18, 18, 0, 64 ) : 0;
		$card_pad_mobile  = $is_framed ? elementary_blocks_clamp_int( $attributes['cardPaddingMobile'] ?? 16, 16, 0, 64 ) : 0;

		$card_bg_color           = $is_framed ? elementary_blocks_sanitize_css_color( $attributes['cardBgColor'] ?? null, '#FFFFFF' ) : 'transparent';
		$card_bg_hover_color     = $is_framed ? elementary_blocks_sanitize_css_color( $attributes['cardBgHoverColor'] ?? null, $card_bg_color ) : 'transparent';
		$card_border_color       = $is_framed ? elementary_blocks_sanitize_css_color( $attributes['cardBorderColor'] ?? null, '#E5E7EB' ) : 'transparent';
		$card_border_hover_color = $is_framed ? elementary_blocks_sanitize_css_color( $attributes['cardBorderHoverColor'] ?? null, '#111827' ) : 'transparent';
		$card_border_width       = $is_framed ? elementary_blocks_clamp_int( $attributes['cardBorderWidth'] ?? 1, 1, 0, 8 ) : 0;
		$card_border_radius      = $is_framed ? elementary_blocks_clamp_int( $attributes['cardBorderRadius'] ?? 14, 14, 0, 48 ) : 0;

		$shadow_presets = array(
			'none' => 'none',
			'sm'   => '0 2px 8px rgba(15, 23, 42, 0.06)',
			'md'   => '0 8px 24px rgba(15, 23, 42, 0.08)',
			'lg'   => '0 16px 36px rgba(15, 23, 42, 0.12)',
		);
		$shadow_key       = elementary_blocks_sanitize_enum( $attributes['cardShadow'] ?? 'none', array_keys( $shadow_presets ), 'none' );
		$hover_shadow_key = elementary_blocks_sanitize_enum( $attributes['cardHoverShadow'] ?? 'sm', array_keys( $shadow_presets ), $shadow_key );
		$eff_shadow       = $is_framed ? $shadow_presets[ $shadow_key ] : 'none';
		$eff_hover_shadow = $is_framed ? $shadow_presets[ $hover_shadow_key ] : 'none';

		$enable_hover_lift = ! empty( $attributes['enableHoverLift'] );
		$hover_lift_offset = elementary_blocks_clamp_int( $attributes['hoverLiftOffset'] ?? 3, 3, 1, 12 );

		$motion_animation = elementary_blocks_sanitize_enum(
			$attributes['motionAnimation'] ?? 'none',
			array( 'none', 'fade-in', 'fade-up', 'fade-down', 'zoom-in', 'zoom-out' ),
			'none'
		);
		$motion_duration  = elementary_blocks_clamp_int( $attributes['motionDuration'] ?? 600, 600, 150, 2000 );
		$motion_delay     = elementary_blocks_clamp_int( $attributes['motionDelay'] ?? 0, 0, 0, 3000 );

		$item_markups = array();

		foreach ( $raw_items as $idx => $item_block ) {
			$child_attrs = is_array( $item_block->attributes ) ? $item_block->attributes : array();
			$inner_html  = $item_block->render();

			$is_odd   = ( 0 === ( $idx % 2 ) );
			$is_first = ( 0 === $idx );
			$is_last  = ( $idx === $total_items - 1 );

			$raw_marker = isset( $child_attrs['markerText'] ) && is_string( $child_attrs['markerText'] )
				? sanitize_text_field( trim( $child_attrs['markerText'] ) )
				: '';
			if ( '' !== $raw_marker ) {
				$badge_text = function_exists( 'mb_substr' ) ? mb_substr( $raw_marker, 0, 6 ) : substr( $raw_marker, 0, 6 );
			} elseif ( 'number' === $marker_style ) {
				$badge_text = (string) ( $idx + 1 );
			} else {
				$badge_text = '';
			}

			$accent_color = elementary_blocks_sanitize_css_color( $child_attrs['accentColor'] ?? '', '' );
			$item_align   = elementary_blocks_sanitize_enum( $child_attrs['textAlign'] ?? '', array( '', 'left', 'center', 'right' ), '' );

			$raw_url    = isset( $child_attrs['itemLinkUrl'] ) && is_string( $child_attrs['itemLinkUrl'] ) ? trim( $child_attrs['itemLinkUrl'] ) : '';
			$clean_url  = '' !== $raw_url ? esc_url( $raw_url ) : '';
			$new_tab    = ! empty( $child_attrs['itemLinkNewTab'] );
			$aria_label = isset( $child_attrs['itemLinkAriaLabel'] ) && is_string( $child_attrs['itemLinkAriaLabel'] )
				? sanitize_text_field( trim( $child_attrs['itemLinkAriaLabel'] ) )
				: '';

			$item_classes = array(
				'eb-timeline-item',
				$is_odd ? 'eb-timeline-item--odd' : 'eb-timeline-item--even',
			);
			if ( $is_first ) {
				$item_classes[] = 'eb-timeline-item--first';
			}
			if ( $is_last ) {
				$item_classes[] = 'eb-timeline-item--last';
			}
			if ( '' !== $badge_text ) {
				$item_classes[] = 'eb-timeline-item--has-badge';
			}
			if ( '' !== $accent_color ) {
				$item_classes[] = 'eb-timeline-item--has-accent';
			}
			if ( '' !== $clean_url ) {
				$item_classes[] = 'eb-timeline-item--has-link';
			}

			if ( ! empty( $child_attrs['className'] ) && is_string( $child_attrs['className'] ) ) {
				$extra_parts = preg_split( '/\s+/', trim( $child_attrs['className'] ) );
				if ( is_array( $extra_parts ) ) {
					foreach ( $extra_parts as $extra_cls ) {
						$clean_cls = sanitize_html_class( $extra_cls );
						if ( '' !== $clean_cls ) {
							$item_classes[] = $clean_cls;
						}
					}
				}
			}

			$item_styles = array();
			if ( '' !== $accent_color ) {
				$item_styles[] = '--eb-tl-item-accent:' . $accent_color;
			}
			if ( '' !== $item_align ) {
				$item_styles[] = '--eb-tl-item-align:' . $item_align;
			}

			$item_id_attr    = '';
			if ( ! empty( $child_attrs['anchor'] ) && is_string( $child_attrs['anchor'] ) ) {
				$clean_anchor = sanitize_title( $child_attrs['anchor'] );
				if ( '' !== $clean_anchor ) {
					$item_id_attr = ' id="' . esc_attr( $clean_anchor ) . '"';
				}
			}
			$item_style_attr = ! empty( $item_styles ) ? ' style="' . esc_attr( implode( ';', $item_styles ) ) . '"' : '';

			$badge_html = ( '' !== $badge_text )
				? '<span class="eb-timeline-item__num">' . esc_html( $badge_text ) . '</span>'
				: '';

			$overlay_link_html = '';
			if ( '' !== $clean_url ) {
				$target_attr       = $new_tab ? ' target="_blank" rel="noopener noreferrer"' : '';
				$aria_attr         = '' !== $aria_label ? ' aria-label="' . esc_attr( $aria_label ) . '"' : '';
				$overlay_link_html = '<a class="eb-timeline-card__overlay-link" href="' . esc_url( $clean_url ) . '"' . $target_attr . $aria_attr . '></a>';
			}

			$item_markups[] = sprintf(
				'<li%1$s class="%2$s"%3$s><div class="eb-timeline-item__axis" aria-hidden="true"><span class="eb-timeline-item__dot">%4$s</span></div><div class="eb-timeline-item__body"><div class="eb-timeline-card"><div class="eb-timeline-card__inner">%5$s</div>%6$s</div></div></li>',
				$item_id_attr,
				esc_attr( implode( ' ', $item_classes ) ),
				$item_style_attr,
				$badge_html,
				$inner_html,
				$overlay_link_html
			);
		}

		$width_ctx = elementary_blocks_build_width_context( $attributes, 10 );

		$classes = array(
			'eb-timeline',
			'eb-timeline--d-' . $mode_desktop,
			'eb-timeline--t-' . $mode_tablet,
			'eb-timeline--m-' . $mode_mobile,
			'eb-timeline--cap-' . $line_cap,
			'eb-timeline--marker-' . $marker_style,
			'eb-timeline--surface-' . $card_surface,
			'eb-timeline--swipe-cards-' . $swipe_card_placement,
		);

		if ( '' !== $width_ctx['class'] ) {
			$classes[] = $width_ctx['class'];
		}
		if ( 'expanded' === $zigzag_span ) {
			$classes[] = 'eb-timeline--zigzag-expanded';
		}
		if ( $show_connector_stem ) {
			$classes[] = 'eb-timeline--has-stem';
		}
		if ( $swipe_show_scrollbar ) {
			$classes[] = 'eb-timeline--show-scrollbar';
		}
		if ( $enable_hover_lift ) {
			$classes[] = 'eb-timeline--hover-lift';
		}

		$style_vars = array_merge(
			$width_ctx['vars'],
			array(
				'--eb-tl-gap-desktop'        => $gap_desktop . 'px',
				'--eb-tl-gap-tablet'         => $gap_tablet . 'px',
				'--eb-tl-gap-mobile'         => $gap_mobile . 'px',
				'--eb-tl-stem-desktop'       => $stem_desktop . 'px',
				'--eb-tl-stem-tablet'        => $stem_tablet . 'px',
				'--eb-tl-stem-mobile'        => $stem_mobile . 'px',
				'--eb-tl-dot-desktop'        => $dot_size_desktop . 'px',
				'--eb-tl-dot-tablet'         => $dot_size_tablet . 'px',
				'--eb-tl-dot-mobile'         => $dot_size_mobile . 'px',
				'--eb-tl-swipe-cols-desktop' => (string) $swipe_cols_desktop,
				'--eb-tl-swipe-cols-tablet'  => (string) $swipe_cols_tablet,
				'--eb-tl-swipe-cols-mobile'  => (string) $swipe_cols_mobile,
				'--eb-tl-swipe-peek-desktop' => $swipe_peek_desktop . '%',
				'--eb-tl-swipe-peek-tablet'  => $swipe_peek_tablet . '%',
				'--eb-tl-swipe-peek-mobile'  => $swipe_peek_mobile . '%',
				'--eb-tl-snap-align'         => $swipe_snap_align,
				'--eb-tl-line-w'             => $line_width . 'px',
				'--eb-tl-line-style'         => $line_style,
				'--eb-tl-line-color'         => $line_color,
				'--eb-tl-dot-bg'             => $eff_dot_bg,
				'--eb-tl-dot-color'          => $dot_text_color,
				'--eb-tl-dot-bw'             => $eff_dot_bw . 'px',
				'--eb-tl-dot-border'         => $eff_dot_border,
				'--eb-tl-dot-ring'           => $dot_ring_size . 'px',
				'--eb-tl-dot-ring-color'     => $dot_ring_color,
				'--eb-tl-v-offset'           => $vertical_offset . 'px',
				'--eb-tl-card-align'         => $card_text_align,
				'--eb-tl-card-inner-gap'     => $card_content_gap . 'px',
				'--eb-tl-card-pad-desktop'   => $card_pad_desktop . 'px',
				'--eb-tl-card-pad-tablet'    => $card_pad_tablet . 'px',
				'--eb-tl-card-pad-mobile'    => $card_pad_mobile . 'px',
				'--eb-tl-card-bg'            => $card_bg_color,
				'--eb-tl-card-hover-bg'      => $card_bg_hover_color,
				'--eb-tl-card-border'        => $card_border_color,
				'--eb-tl-card-hover-border'  => $card_border_hover_color,
				'--eb-tl-card-bw'            => $card_border_width . 'px',
				'--eb-tl-card-radius'        => $card_border_radius . 'px',
				'--eb-tl-card-shadow'        => $eff_shadow,
				'--eb-tl-card-hover-shadow'  => $eff_hover_shadow,
				'--eb-tl-lift'               => $hover_lift_offset . 'px',
			)
		);

		$wrapper_args = array(
			'class' => implode( ' ', $classes ),
		);

		if ( 'none' !== $motion_animation ) {
			wp_enqueue_style( 'elementary-blocks-motion' );
			wp_enqueue_script( 'elementary-blocks-motion' );
			$wrapper_args['data-eb-motion']     = $motion_animation;
			$style_vars['--eb-motion-duration'] = $motion_duration . 'ms';
			$style_vars['--eb-motion-delay']    = $motion_delay . 'ms';
		}

		$style_chunks = array();
		foreach ( $style_vars as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}
		$wrapper_args['style'] = implode( ';', $style_chunks );

		$wrapper_attributes = get_block_wrapper_attributes( $wrapper_args );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-timeline__shell">
				<div class="eb-timeline__viewport">
					<ol class="eb-timeline__track">
						<?php echo implode( '', $item_markups ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered InnerBlocks HTML items. ?>
					</ol>
				</div>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_timeline(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);