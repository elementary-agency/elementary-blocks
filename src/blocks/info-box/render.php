<?php
/**
 * Server-side dynamic renderer for Elementary Info Box (elementary/info-box).
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered InnerBlocks HTML.
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_render_info_box' ) ) {
	/**
	 * Renders the Elementary Info Box Grid / Carousel block inside an isolated scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param string               $content    Rendered InnerBlocks HTML.
	 * @param WP_Block|null        $block      Block instance.
	 */
	function elementary_blocks_render_info_box( array $attributes, string $content, ?WP_Block $block ): void {
		$item_count = ( null !== $block && ! empty( $block->inner_blocks ) )
			? count( $block->inner_blocks )
			: 0;

		if ( 0 === $item_count || '' === trim( $content ) ) {
			return;
		}

		$valid_modes  = array( 'grid', 'carousel' );
		$mode_desktop = elementary_blocks_sanitize_enum( $attributes['modeDesktop'] ?? 'grid', $valid_modes, 'grid' );
		$mode_tablet  = elementary_blocks_sanitize_enum( $attributes['modeTablet'] ?? 'grid', $valid_modes, 'grid' );
		$mode_mobile  = elementary_blocks_sanitize_enum( $attributes['modeMobile'] ?? 'carousel', $valid_modes, 'carousel' );

		$cols_desktop = elementary_blocks_clamp_int( $attributes['columnsDesktop'] ?? null, 3, 1, 6 );
		$cols_tablet  = elementary_blocks_clamp_int( $attributes['columnsTablet'] ?? null, 2, 1, 6 );
		$cols_mobile  = elementary_blocks_clamp_int( $attributes['columnsMobile'] ?? null, 1, 1, 6 );

		$spg_desktop = elementary_blocks_clamp_int( $attributes['slidesPerGroupDesktop'] ?? null, 1, 1, 6 );
		$spg_tablet  = elementary_blocks_clamp_int( $attributes['slidesPerGroupTablet'] ?? null, 1, 1, 6 );
		$spg_mobile  = elementary_blocks_clamp_int( $attributes['slidesPerGroupMobile'] ?? null, 1, 1, 6 );

		$gap_desktop = elementary_blocks_clamp_int( $attributes['gapDesktop'] ?? null, 24, 0, 120 );
		$gap_tablet  = elementary_blocks_clamp_int( $attributes['gapTablet'] ?? null, 20, 0, 120 );
		$gap_mobile  = elementary_blocks_clamp_int( $attributes['gapMobile'] ?? null, 16, 0, 120 );

		$card_pad_desktop = elementary_blocks_clamp_int( $attributes['cardPaddingDesktop'] ?? null, 32, 0, 100 );
		$card_pad_tablet  = elementary_blocks_clamp_int( $attributes['cardPaddingTablet'] ?? null, 24, 0, 100 );
		$card_pad_mobile  = elementary_blocks_clamp_int( $attributes['cardPaddingMobile'] ?? null, 20, 0, 100 );

		$card_min_h_desktop = elementary_blocks_clamp_int( $attributes['cardMinHeightDesktop'] ?? null, 0, 0, 1000 );
		$card_min_h_tablet  = elementary_blocks_clamp_int( $attributes['cardMinHeightTablet'] ?? null, 0, 0, 1000 );
		$card_min_h_mobile  = elementary_blocks_clamp_int( $attributes['cardMinHeightMobile'] ?? null, 0, 0, 1000 );

		$equal_height     = ! isset( $attributes['equalHeight'] ) || (bool) $attributes['equalHeight'];
		$card_justify     = elementary_blocks_sanitize_enum(
			$attributes['cardVerticalAlign'] ?? 'flex-start',
			array( 'flex-start', 'center', 'flex-end', 'space-between' ),
			'flex-start'
		);
		$card_content_gap = elementary_blocks_clamp_int( $attributes['cardContentGap'] ?? null, 12, 0, 64 );

		$card_bg           = elementary_blocks_sanitize_css_color( $attributes['cardBgColor'] ?? '#FFFFFF', '#FFFFFF' );
		$card_bg_hover_raw = isset( $attributes['cardBgHoverColor'] ) && is_string( $attributes['cardBgHoverColor'] )
			? trim( $attributes['cardBgHoverColor'] )
			: '';
		$card_bg_hover     = '' !== $card_bg_hover_raw
			? elementary_blocks_sanitize_css_color( $card_bg_hover_raw, $card_bg )
			: $card_bg;

		$card_border           = elementary_blocks_sanitize_css_color( $attributes['cardBorderColor'] ?? '#E5E7EB', '#E5E7EB' );
		$card_border_hover_raw = isset( $attributes['cardBorderHoverColor'] ) && is_string( $attributes['cardBorderHoverColor'] )
			? trim( $attributes['cardBorderHoverColor'] )
			: '';
		$card_border_hover     = '' !== $card_border_hover_raw
			? elementary_blocks_sanitize_css_color( $card_border_hover_raw, $card_border )
			: $card_border;

		$card_border_width = elementary_blocks_clamp_int( $attributes['cardBorderWidth'] ?? null, 1, 0, 12 );
		$card_radius       = elementary_blocks_clamp_int( $attributes['cardBorderRadius'] ?? null, 16, 0, 80 );

		$shadow_presets   = array(
			'none' => 'none',
			'sm'   => '0 2px 8px rgba(15, 23, 42, 0.06)',
			'md'   => '0 8px 24px rgba(15, 23, 42, 0.08)',
			'lg'   => '0 16px 36px rgba(15, 23, 42, 0.12)',
			'xl'   => '0 24px 48px rgba(15, 23, 42, 0.16)',
		);
		$valid_shadows    = array_keys( $shadow_presets );
		$shadow_key       = elementary_blocks_sanitize_enum( $attributes['cardShadow'] ?? 'none', $valid_shadows, 'none' );
		$hover_shadow_key = elementary_blocks_sanitize_enum( $attributes['cardHoverShadow'] ?? 'md', $valid_shadows, 'md' );
		$card_shadow      = $shadow_presets[ $shadow_key ];
		$card_hover_shd   = $shadow_presets[ $hover_shadow_key ];

		$enable_hover_lift = ! empty( $attributes['enableHoverLift'] );
		$hover_lift_offset = elementary_blocks_clamp_int( $attributes['hoverLiftOffset'] ?? null, 4, 1, 24 );

		$infinite_loop    = ! empty( $attributes['infiniteLoop'] );
		$autoplay         = ! empty( $attributes['autoplay'] );
		$autoplay_delay   = elementary_blocks_clamp_int( $attributes['autoplayDelay'] ?? null, 4000, 1000, 15000 );
		$transition_speed = elementary_blocks_clamp_int( $attributes['transitionSpeed'] ?? null, 500, 100, 2000 );
		$pause_on_hover   = ! isset( $attributes['pauseOnHover'] ) || (bool) $attributes['pauseOnHover'];
		$mobile_peek      = ! empty( $attributes['mobilePeek'] );

		$show_arrows_desktop = ! isset( $attributes['showArrowsDesktop'] ) || (bool) $attributes['showArrowsDesktop'];
		$show_arrows_tablet  = ! isset( $attributes['showArrowsTablet'] ) || (bool) $attributes['showArrowsTablet'];
		$show_arrows_mobile  = ! empty( $attributes['showArrowsMobile'] );

		$valid_arrow_pos   = array( 'inside', 'outside' );
		$arrow_pos_desktop = elementary_blocks_sanitize_enum( $attributes['arrowPositionDesktop'] ?? 'outside', $valid_arrow_pos, 'outside' );
		$arrow_pos_tablet  = elementary_blocks_sanitize_enum( $attributes['arrowPositionTablet'] ?? 'inside', $valid_arrow_pos, 'inside' );
		$arrow_pos_mobile  = elementary_blocks_sanitize_enum( $attributes['arrowPositionMobile'] ?? 'inside', $valid_arrow_pos, 'inside' );

		$show_dots_desktop = ! isset( $attributes['showDotsDesktop'] ) || (bool) $attributes['showDotsDesktop'];
		$show_dots_tablet  = ! isset( $attributes['showDotsTablet'] ) || (bool) $attributes['showDotsTablet'];
		$show_dots_mobile  = ! isset( $attributes['showDotsMobile'] ) || (bool) $attributes['showDotsMobile'];

		$arrow_btn_desktop = elementary_blocks_clamp_int( $attributes['arrowButtonSizeDesktop'] ?? null, 44, 24, 72 );
		$arrow_btn_tablet  = elementary_blocks_clamp_int( $attributes['arrowButtonSizeTablet'] ?? null, 40, 24, 72 );
		$arrow_btn_mobile  = elementary_blocks_clamp_int( $attributes['arrowButtonSizeMobile'] ?? null, 36, 24, 72 );

		$arrow_icon_desktop = elementary_blocks_clamp_int( $attributes['arrowIconSizeDesktop'] ?? null, 20, 12, 40 );
		$arrow_icon_tablet  = elementary_blocks_clamp_int( $attributes['arrowIconSizeTablet'] ?? null, 18, 12, 40 );
		$arrow_icon_mobile  = elementary_blocks_clamp_int( $attributes['arrowIconSizeMobile'] ?? null, 16, 12, 40 );
		$arrow_stroke       = elementary_blocks_format_float( $attributes['arrowIconStrokeWidth'] ?? null, 2.0, 0.5, 4.0, 2 );

		$arrow_offset_desktop = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetDesktop'] ?? null, 16, 0, 64 );
		$arrow_offset_tablet  = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetTablet'] ?? null, 12, 0, 64 );
		$arrow_offset_mobile  = elementary_blocks_clamp_int( $attributes['arrowEdgeOffsetMobile'] ?? null, 8, 0, 64 );

		$arrow_color              = elementary_blocks_sanitize_css_color( $attributes['arrowIconColor'] ?? '#111827', '#111827' );
		$arrow_hover_color        = elementary_blocks_sanitize_css_color( $attributes['arrowIconHoverColor'] ?? '#FFFFFF', '#FFFFFF' );
		$arrow_bg                 = elementary_blocks_sanitize_css_color( $attributes['arrowBgColor'] ?? '#FFFFFF', '#FFFFFF' );
		$arrow_hover_bg           = elementary_blocks_sanitize_css_color( $attributes['arrowBgHoverColor'] ?? '#111827', '#111827' );
		$arrow_border_color       = elementary_blocks_sanitize_css_color( $attributes['arrowBorderColor'] ?? '#E5E7EB', '#E5E7EB' );
		$arrow_hover_border_color = elementary_blocks_sanitize_css_color( $attributes['arrowBorderHoverColor'] ?? '#111827', '#111827' );
		$arrow_border_width       = elementary_blocks_clamp_int( $attributes['arrowBorderWidth'] ?? null, 1, 0, 6 );
		$arrow_radius             = elementary_blocks_clamp_int( $attributes['arrowBorderRadius'] ?? null, 50, 0, 50 );

		$dot_size           = elementary_blocks_clamp_int( $attributes['dotSize'] ?? null, 8, 4, 20 );
		$dot_spacing        = elementary_blocks_clamp_int( $attributes['dotSpacing'] ?? null, 8, 2, 24 );
		$dot_top_spacing    = elementary_blocks_clamp_int( $attributes['dotTopSpacing'] ?? null, 20, 0, 48 );
		$dot_inactive_color = elementary_blocks_sanitize_css_color( $attributes['dotInactiveColor'] ?? '#D1D5DB', '#D1D5DB' );
		$dot_active_color   = elementary_blocks_sanitize_css_color( $attributes['dotActiveColor'] ?? '#111827', '#111827' );

		$needs_carousel = (
			'carousel' === $mode_desktop ||
			'carousel' === $mode_tablet ||
			'carousel' === $mode_mobile
		);

		if ( $needs_carousel ) {
			wp_enqueue_style( 'elementary-blocks-swiper' );
			wp_enqueue_script( 'elementary-blocks-info-box-view' );
		}

		$can_slide_desktop = $item_count > $cols_desktop;
		$can_slide_tablet  = $item_count > $cols_tablet;
		$can_slide_mobile  = $item_count > $cols_mobile;

		$safe_pad_desktop = ( 'carousel' === $mode_desktop && $show_arrows_desktop && $can_slide_desktop && 'outside' === $arrow_pos_desktop )
			? ( $arrow_btn_desktop + $arrow_offset_desktop ) . 'px'
			: '0px';
		$safe_pad_tablet  = ( 'carousel' === $mode_tablet && $show_arrows_tablet && $can_slide_tablet && 'outside' === $arrow_pos_tablet )
			? ( $arrow_btn_tablet + $arrow_offset_tablet ) . 'px'
			: '0px';
		$safe_pad_mobile  = ( 'carousel' === $mode_mobile && $show_arrows_mobile && $can_slide_mobile && 'outside' === $arrow_pos_mobile )
			? ( $arrow_btn_mobile + $arrow_offset_mobile ) . 'px'
			: '0px';

		$width_ctx = elementary_blocks_build_width_context( $attributes, 10 );

		$style_vars = array_merge(
			$width_ctx['vars'],
			array(
				'--eb-ib-cols-desktop'              => (string) $cols_desktop,
				'--eb-ib-cols-tablet'               => (string) $cols_tablet,
				'--eb-ib-cols-mobile'               => (string) $cols_mobile,
				'--eb-ib-gap-desktop'               => $gap_desktop . 'px',
				'--eb-ib-gap-tablet'                => $gap_tablet . 'px',
				'--eb-ib-gap-mobile'                => $gap_mobile . 'px',
				'--eb-ib-card-pad-desktop'          => $card_pad_desktop . 'px',
				'--eb-ib-card-pad-tablet'           => $card_pad_tablet . 'px',
				'--eb-ib-card-pad-mobile'           => $card_pad_mobile . 'px',
				'--eb-ib-card-min-h-desktop'        => $card_min_h_desktop . 'px',
				'--eb-ib-card-min-h-tablet'         => $card_min_h_tablet . 'px',
				'--eb-ib-card-min-h-mobile'         => $card_min_h_mobile . 'px',
				'--eb-ib-card-justify'              => $card_justify,
				'--eb-ib-card-content-gap'          => $card_content_gap . 'px',
				'--eb-ib-card-bg'                   => $card_bg,
				'--eb-ib-card-hover-bg'             => $card_bg_hover,
				'--eb-ib-card-border-color'         => $card_border,
				'--eb-ib-card-border-hover-color'   => $card_border_hover,
				'--eb-ib-card-border-width'         => $card_border_width . 'px',
				'--eb-ib-card-radius'               => $card_radius . 'px',
				'--eb-ib-card-shadow'               => $card_shadow,
				'--eb-ib-card-hover-shadow'         => $card_hover_shd,
				'--eb-ib-hover-lift'                => $enable_hover_lift ? '-' . $hover_lift_offset . 'px' : '0px',
				'--eb-ib-stage-pad-desktop'         => $safe_pad_desktop,
				'--eb-ib-stage-pad-tablet'          => $safe_pad_tablet,
				'--eb-ib-stage-pad-mobile'          => $safe_pad_mobile,
				'--eb-ib-arrow-pos-desktop'         => 'outside' === $arrow_pos_desktop ? '0px' : $arrow_offset_desktop . 'px',
				'--eb-ib-arrow-pos-tablet'          => 'outside' === $arrow_pos_tablet ? '0px' : $arrow_offset_tablet . 'px',
				'--eb-ib-arrow-pos-mobile'          => 'outside' === $arrow_pos_mobile ? '0px' : $arrow_offset_mobile . 'px',
				'--eb-ib-arrow-size-desktop'        => $arrow_btn_desktop . 'px',
				'--eb-ib-arrow-size-tablet'         => $arrow_btn_tablet . 'px',
				'--eb-ib-arrow-size-mobile'         => $arrow_btn_mobile . 'px',
				'--eb-ib-arrow-icon-desktop'        => $arrow_icon_desktop . 'px',
				'--eb-ib-arrow-icon-tablet'         => $arrow_icon_tablet . 'px',
				'--eb-ib-arrow-icon-mobile'         => $arrow_icon_mobile . 'px',
				'--eb-ib-arrow-stroke-width'        => $arrow_stroke,
				'--eb-ib-arrow-color'               => $arrow_color,
				'--eb-ib-arrow-hover-color'         => $arrow_hover_color,
				'--eb-ib-arrow-bg'                  => $arrow_bg,
				'--eb-ib-arrow-hover-bg'            => $arrow_hover_bg,
				'--eb-ib-arrow-border-color'        => $arrow_border_color,
				'--eb-ib-arrow-hover-border-color'  => $arrow_hover_border_color,
				'--eb-ib-arrow-border-width'        => $arrow_border_width . 'px',
				'--eb-ib-arrow-radius'              => $arrow_radius . '%',
				'--eb-ib-dot-size'                  => $dot_size . 'px',
				'--eb-ib-dot-spacing'               => $dot_spacing . 'px',
				'--eb-ib-dot-top-spacing'           => $dot_top_spacing . 'px',
				'--eb-ib-dot-inactive-color'        => $dot_inactive_color,
				'--eb-ib-dot-active-color'          => $dot_active_color,
				'--eb-ib-transition-speed'          => $transition_speed . 'ms',
			)
		);

		$style_chunks = array();
		foreach ( $style_vars as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$root_classes = array(
			'eb-infobox',
			'eb-infobox--d-' . $mode_desktop,
			'eb-infobox--t-' . $mode_tablet,
			'eb-infobox--m-' . $mode_mobile,
		);

		if ( '' !== $width_ctx['class'] ) {
			$root_classes[] = $width_ctx['class'];
		}
		if ( $equal_height ) {
			$root_classes[] = 'eb-infobox--equal-height';
		}
		if ( $enable_hover_lift ) {
			$root_classes[] = 'eb-infobox--hover-lift';
		}
		if ( $mobile_peek && 'carousel' === $mode_mobile && 1 === $cols_mobile ) {
			$root_classes[] = 'eb-infobox--mobile-peek';
		}
		if ( ! $show_arrows_desktop || ! $can_slide_desktop || 'carousel' !== $mode_desktop ) {
			$root_classes[] = 'eb-infobox--hide-arrows-d';
		}
		if ( ! $show_arrows_tablet || ! $can_slide_tablet || 'carousel' !== $mode_tablet ) {
			$root_classes[] = 'eb-infobox--hide-arrows-t';
		}
		if ( ! $show_arrows_mobile || ! $can_slide_mobile || 'carousel' !== $mode_mobile ) {
			$root_classes[] = 'eb-infobox--hide-arrows-m';
		}
		if ( ! $show_dots_desktop || ! $can_slide_desktop || 'carousel' !== $mode_desktop ) {
			$root_classes[] = 'eb-infobox--hide-dots-d';
		}
		if ( ! $show_dots_tablet || ! $can_slide_tablet || 'carousel' !== $mode_tablet ) {
			$root_classes[] = 'eb-infobox--hide-dots-t';
		}
		if ( ! $show_dots_mobile || ! $can_slide_mobile || 'carousel' !== $mode_mobile ) {
			$root_classes[] = 'eb-infobox--hide-dots-m';
		}

		$extra_attrs = array(
			'class' => implode( ' ', $root_classes ),
			'style' => implode( ';', $style_chunks ),
		);

		if ( $needs_carousel ) {
			$carousel_config                       = array(
				'modeDesktop'           => $mode_desktop,
				'modeTablet'            => $mode_tablet,
				'modeMobile'            => $mode_mobile,
				'columnsDesktop'        => $cols_desktop,
				'columnsTablet'         => $cols_tablet,
				'columnsMobile'         => $cols_mobile,
				'slidesPerGroupDesktop' => $spg_desktop,
				'slidesPerGroupTablet'  => $spg_tablet,
				'slidesPerGroupMobile'  => $spg_mobile,
				'gapDesktop'            => $gap_desktop,
				'gapTablet'             => $gap_tablet,
				'gapMobile'             => $gap_mobile,
				'infiniteLoop'          => $infinite_loop,
				'autoplay'              => $autoplay,
				'autoplayDelay'         => $autoplay_delay,
				'transitionSpeed'       => $transition_speed,
				'pauseOnHover'          => $pause_on_hover,
				'mobilePeek'            => $mobile_peek,
				'itemCount'             => $item_count,
				'a11y'                  => array(
					'prevSlideMessage'        => __( 'Previous slide', 'elementary-blocks' ),
					'nextSlideMessage'        => __( 'Next slide', 'elementary-blocks' ),
					'paginationBulletMessage' => sprintf(
						/* translators: %s: Slide index token ({{index}}) replaced by Swiper. */
						__( 'Go to slide %s', 'elementary-blocks' ),
						'{{index}}'
					),
				),
			);
			$extra_attrs['data-eb-infobox-config'] = wp_json_encode( $carousel_config );
		}

		$wrapper_attributes = get_block_wrapper_attributes( $extra_attrs );

		$render_arrows = $needs_carousel && (
			( 'carousel' === $mode_desktop && $show_arrows_desktop && $can_slide_desktop ) ||
			( 'carousel' === $mode_tablet && $show_arrows_tablet && $can_slide_tablet ) ||
			( 'carousel' === $mode_mobile && $show_arrows_mobile && $can_slide_mobile )
		);

		$render_dots = $needs_carousel && (
			( 'carousel' === $mode_desktop && $show_dots_desktop && $can_slide_desktop ) ||
			( 'carousel' === $mode_tablet && $show_dots_tablet && $can_slide_tablet ) ||
			( 'carousel' === $mode_mobile && $show_dots_mobile && $can_slide_mobile )
		);
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-infobox-shell">
				<div class="eb-infobox-stage">
					<div class="<?php echo esc_attr( $needs_carousel ? 'eb-infobox-viewport swiper' : 'eb-infobox-viewport' ); ?>">
						<div class="<?php echo esc_attr( $needs_carousel ? 'eb-infobox-track swiper-wrapper' : 'eb-infobox-track' ); ?>">
							<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered InnerBlocks HTML from WordPress core block parser. ?>
						</div>
					</div>
					<?php if ( $render_arrows ) : ?>
						<button
							type="button"
							class="eb-infobox-arrow eb-infobox-arrow--prev"
							aria-label="<?php echo esc_attr__( 'Previous slide', 'elementary-blocks' ); ?>"
						>
							<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
								<path
									d="M15 18L9 12L15 6"
									stroke="currentColor"
									stroke-width="<?php echo esc_attr( $arrow_stroke ); ?>"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
						<button
							type="button"
							class="eb-infobox-arrow eb-infobox-arrow--next"
							aria-label="<?php echo esc_attr__( 'Next slide', 'elementary-blocks' ); ?>"
						>
							<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
								<path
									d="M9 6L15 12L9 18"
									stroke="currentColor"
									stroke-width="<?php echo esc_attr( $arrow_stroke ); ?>"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
					<?php endif; ?>
				</div>
				<?php if ( $render_dots ) : ?>
					<div class="eb-infobox-pagination"></div>
				<?php endif; ?>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_info_box(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $content ) && is_string( $content ) ? $content : '',
	isset( $block ) && $block instanceof WP_Block ? $block : null
);