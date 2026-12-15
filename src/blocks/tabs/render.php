<?php
/**
 * Server-side dynamic renderer for Elementary Tabs (elementary/tabs).
 * Outputs dual-trigger (Tabs nav + Accordion headers) with single-render InnerBlocks panels.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Default block content (skipped via skip_inner_blocks).
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'elementary_blocks_tabs_build_scoped_color_css' ) ) {
	/**
	 * Builds high-specificity scoped CSS rules for an individual Tabs block instance's
	 * already-sanitized tab and accordion text/icon colors.
	 *
	 * @param string               $instance_uid Sanitized unique block instance identifier.
	 * @param array<string,string> $colors       Map of validated CSS color values.
	 * @return string
	 */
	function elementary_blocks_tabs_build_scoped_color_css( string $instance_uid, array $colors ): string {
		$safe_uid = sanitize_html_class( $instance_uid );
		if ( '' === $safe_uid ) {
			return '';
		}

		$scope           = ':is(html,#eb-tabs-s1):is(html,#eb-tabs-s2) .wp-block-elementary-tabs[data-eb-tabs-uid="' . $safe_uid . '"]';
		$tab_text        = $colors['tab_text'];
		$tab_hover       = $colors['tab_hover'];
		$tab_active      = $colors['tab_active'];
		$acc_text        = $colors['acc_text'];
		$acc_hover       = $colors['acc_hover'];
		$acc_active      = $colors['acc_active'];
		$acc_icon        = $colors['acc_icon'];
		$acc_icon_active = $colors['acc_icon_active'];

		$css  = $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active),';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active) .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active) .eb-tabs-subtitle,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus .eb-tabs-subtitle{color:' . $tab_text . ' !important;-webkit-text-fill-color:' . $tab_text . ' !important;}';

		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover .eb-tabs-subtitle{color:' . $tab_hover . ' !important;-webkit-text-fill-color:' . $tab_hover . ' !important;}';

		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus .eb-tabs-label,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active .eb-tabs-subtitle,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover .eb-tabs-subtitle,';
		$css .= $scope . ' .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus .eb-tabs-subtitle{color:' . $tab_active . ' !important;-webkit-text-fill-color:' . $tab_active . ' !important;}';

		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"],';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:focus,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-subtitle,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-subtitle{color:' . $acc_text . ' !important;-webkit-text-fill-color:' . $acc_text . ' !important;}';

		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:hover,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-subtitle{color:' . $acc_hover . ' !important;-webkit-text-fill-color:' . $acc_hover . ' !important;}';

		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"],';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:hover,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:focus,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-heading,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-title,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-subtitle,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:hover .eb-tabs-acc-subtitle,';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"]:focus .eb-tabs-acc-subtitle{color:' . $acc_active . ' !important;-webkit-text-fill-color:' . $acc_active . ' !important;}';

		$css .= $scope . ' .eb-tabs-item:not(.is-acc-open) > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-icon{color:' . $acc_icon . ' !important;}';
		$css .= $scope . ' .eb-tabs-item.is-acc-open > button.eb-tabs-acc-btn[type="button"] .eb-tabs-acc-icon{color:' . $acc_icon_active . ' !important;}';

		return $css;
	}
}

if ( ! function_exists( 'elementary_blocks_tabs_sanitize_slug' ) ) {
	/**
	 * Normalizes and deduplicates a URL hash slug for deep-linking.
	 *
	 * @param string              $raw_slug Explicit slug attribute.
	 * @param string              $fallback Fallback title text.
	 * @param int                 $index    Zero-based item index.
	 * @param array<string, bool> $used_map Reference map of slugs already used in this block.
	 * @return string
	 */
	function elementary_blocks_tabs_sanitize_slug( string $raw_slug, string $fallback, int $index, array &$used_map ): string {
		$source = '' !== trim( $raw_slug ) ? trim( ltrim( trim( $raw_slug ), '#' ) ) : trim( $fallback );
		$slug   = sanitize_title( $source );

		if ( '' === $slug ) {
			$slug = 'tab-' . ( $index + 1 );
		}

		$candidate = $slug;
		$counter   = 2;
		while ( isset( $used_map[ $candidate ] ) ) {
			$candidate = $slug . '-' . $counter;
			$counter++;
		}

		$used_map[ $candidate ] = true;
		return $candidate;
	}
}

if ( ! function_exists( 'elementary_blocks_tabs_render_icon_svg' ) ) {
	/**
	 * Outputs the accordion toggle SVG icon markup directly with escaped attributes.
	 *
	 * @param string $icon_style       Validated icon style ('plus-x', 'plus-minus', 'chevron', 'none').
	 * @param string $stroke_width_css Formatted float string for SVG stroke-width.
	 */
	function elementary_blocks_tabs_render_icon_svg( string $icon_style, string $stroke_width_css ): void {
		if ( 'none' === $icon_style ) {
			return;
		}
		?>
		<span class="eb-tabs-acc-icon" aria-hidden="true">
			<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
				<?php if ( 'chevron' === $icon_style ) : ?>
					<path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="<?php echo esc_attr( $stroke_width_css ); ?>" stroke-linecap="round" stroke-linejoin="round" />
				<?php else : ?>
					<path class="eb-tabs-icon-line eb-tabs-icon-line--h" d="M5 12H19" stroke="currentColor" stroke-width="<?php echo esc_attr( $stroke_width_css ); ?>" stroke-linecap="round" stroke-linejoin="round" />
					<path class="eb-tabs-icon-line eb-tabs-icon-line--v" d="M12 5V19" stroke="currentColor" stroke-width="<?php echo esc_attr( $stroke_width_css ); ?>" stroke-linecap="round" stroke-linejoin="round" />
				<?php endif; ?>
			</svg>
		</span>
		<?php
	}
}

if ( ! function_exists( 'elementary_blocks_render_tabs' ) ) {
	/**
	 * Isolated block template renderer for Elementary Tabs.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Block instance containing inner_blocks.
	 */
	function elementary_blocks_render_tabs( array $attributes, ?WP_Block $block ): void {
		if ( ! ( $block instanceof WP_Block ) || empty( $block->inner_blocks ) ) {
			return;
		}

		$items     = array();
		$used_map  = array();
		$raw_index = 0;

		foreach ( $block->inner_blocks as $child_block ) {
			if ( ! ( $child_block instanceof WP_Block ) || 'elementary/tab-item' !== $child_block->name ) {
				continue;
			}

			$child_attrs = is_array( $child_block->attributes ) ? $child_block->attributes : array();
			$raw_title   = isset( $child_attrs['title'] ) && is_string( $child_attrs['title'] ) ? trim( $child_attrs['title'] ) : '';

			if ( '' === $raw_title ) {
				$raw_title = sprintf(
					/* translators: %d: sequential tab number. */
					__( 'Tab %d', 'elementary-blocks' ),
					$raw_index + 1
				);
			}

			$raw_subtitle = isset( $child_attrs['subtitle'] ) && is_string( $child_attrs['subtitle'] ) ? trim( $child_attrs['subtitle'] ) : '';
			$raw_anchor   = isset( $child_attrs['anchorSlug'] ) && is_string( $child_attrs['anchorSlug'] ) ? $child_attrs['anchorSlug'] : '';
			$slug         = elementary_blocks_tabs_sanitize_slug( $raw_anchor, $raw_title, $raw_index, $used_map );

			$extra_classes = array();
			if ( ! empty( $child_attrs['className'] ) && is_string( $child_attrs['className'] ) ) {
				$parts = preg_split( '/\s+/', trim( $child_attrs['className'] ) );
				if ( is_array( $parts ) ) {
					foreach ( $parts as $cls ) {
						$clean_cls = sanitize_html_class( $cls );
						if ( '' !== $clean_cls ) {
							$extra_classes[] = $clean_cls;
						}
					}
				}
			}

			$items[] = array(
				'title'        => $raw_title,
				'subtitle'     => $raw_subtitle,
				'slug'         => $slug,
				'extraClasses' => $extra_classes,
				'panelHtml'    => $child_block->render(),
			);

			$raw_index++;
		}

		$total_items = count( $items );
		if ( 0 === $total_items ) {
			return;
		}

		wp_enqueue_script( 'elementary-blocks-tabs-view' );

		$allowed_layouts = array( 'horizontal', 'vertical', 'accordion' );
		$layout_desktop  = elementary_blocks_sanitize_enum( $attributes['layoutDesktop'] ?? 'horizontal', $allowed_layouts, 'horizontal' );
		$layout_tablet   = elementary_blocks_sanitize_enum( $attributes['layoutTablet'] ?? 'horizontal', $allowed_layouts, 'horizontal' );
		$layout_mobile   = elementary_blocks_sanitize_enum( $attributes['layoutMobile'] ?? 'accordion', $allowed_layouts, 'accordion' );

		$safe_default_tab = elementary_blocks_clamp_int( $attributes['defaultActiveTab'] ?? 0, 0, 0, $total_items - 1 );
		$mobile_initial   = elementary_blocks_sanitize_enum( $attributes['mobileInitialState'] ?? 'closed', array( 'closed', 'first', 'default' ), 'closed' );

		$multiple_open    = ! empty( $attributes['accordionMultipleOpen'] );
		$toggle_close     = ! isset( $attributes['accordionToggleClose'] ) || ! empty( $attributes['accordionToggleClose'] );
		$enable_url_hash  = ! isset( $attributes['enableUrlHash'] ) || ! empty( $attributes['enableUrlHash'] );
		$scroll_to_mobile = ! empty( $attributes['scrollToActiveMobile'] );
		$scroll_offset    = elementary_blocks_clamp_int( $attributes['scrollOffset'] ?? 80, 80, 0, 300 );
		$transition_ms    = elementary_blocks_clamp_int( $attributes['transitionDuration'] ?? 280, 280, 0, 1000 );

		$tab_alignment    = elementary_blocks_sanitize_enum( $attributes['tabAlignment'] ?? 'left', array( 'left', 'center', 'right', 'stretch' ), 'left' );
		$vertical_nav_pos = elementary_blocks_sanitize_enum( $attributes['verticalNavPosition'] ?? 'left', array( 'left', 'right' ), 'left' );
		$vertical_nav_w   = elementary_blocks_clamp_int( $attributes['verticalNavWidth'] ?? 280, 280, 140, 520 );
		$vertical_gap     = elementary_blocks_clamp_int( $attributes['verticalGap'] ?? 28, 28, 0, 80 );

		$allowed_weights = array( '400', '500', '600', '700' );
		$tab_gap         = elementary_blocks_clamp_int( $attributes['tabGap'] ?? 8, 8, 0, 60 );
		$tab_nav_mb      = elementary_blocks_clamp_int( $attributes['tabNavMarginBottom'] ?? 24, 24, 0, 80 );
		$tab_padding_y   = elementary_blocks_clamp_int( $attributes['tabPaddingY'] ?? 12, 12, 2, 48 );
		$tab_padding_x   = elementary_blocks_clamp_int( $attributes['tabPaddingX'] ?? 20, 20, 4, 64 );
		$tab_fs_desktop  = elementary_blocks_clamp_int( $attributes['tabFontSizeDesktop'] ?? 16, 16, 11, 36 );
		$tab_fs_tablet   = elementary_blocks_clamp_int( $attributes['tabFontSizeTablet'] ?? 15, 15, 11, 34 );
		$tab_font_weight = elementary_blocks_sanitize_enum( $attributes['tabFontWeight'] ?? '600', $allowed_weights, '600' );
		$tab_border_w    = elementary_blocks_clamp_int( $attributes['tabBorderWidth'] ?? 1, 1, 0, 8 );
		$tab_radius      = elementary_blocks_clamp_int( $attributes['tabBorderRadius'] ?? 6, 6, 0, 60 );
		$tab_indicator_h = elementary_blocks_clamp_int( $attributes['tabIndicatorHeight'] ?? 0, 0, 0, 8 );
		$show_nav_border = ! empty( $attributes['showNavBorder'] );

		$tab_text_color          = elementary_blocks_sanitize_css_color( $attributes['tabTextColor'] ?? null, '#374151' );
		$tab_text_hover_color    = elementary_blocks_sanitize_css_color( $attributes['tabTextHoverColor'] ?? null, '#111827' );
		$tab_text_active_color   = elementary_blocks_sanitize_css_color( $attributes['tabTextActiveColor'] ?? null, '#FFFFFF' );
		$tab_bg_color            = elementary_blocks_sanitize_css_color( $attributes['tabBgColor'] ?? null, 'transparent' );
		$tab_bg_hover_color      = elementary_blocks_sanitize_css_color( $attributes['tabBgHoverColor'] ?? null, '#F3F4F6' );
		$tab_bg_active_color     = elementary_blocks_sanitize_css_color( $attributes['tabBgActiveColor'] ?? null, '#111827' );
		$tab_border_color        = elementary_blocks_sanitize_css_color( $attributes['tabBorderColor'] ?? null, '#E5E7EB' );
		$tab_border_hover_color  = elementary_blocks_sanitize_css_color( $attributes['tabBorderHoverColor'] ?? null, '#D1D5DB' );
		$tab_border_active_color = elementary_blocks_sanitize_css_color( $attributes['tabBorderActiveColor'] ?? null, '#111827' );
		$tab_indicator_color     = elementary_blocks_sanitize_css_color( $attributes['tabIndicatorColor'] ?? null, '#111827' );
		$nav_border_color        = elementary_blocks_sanitize_css_color( $attributes['navBorderColor'] ?? null, '#E5E7EB' );

		$acc_gap           = elementary_blocks_clamp_int( $attributes['accGap'] ?? 12, 12, 0, 48 );
		$acc_padding_y     = elementary_blocks_clamp_int( $attributes['accPaddingY'] ?? 16, 16, 4, 48 );
		$acc_padding_x     = elementary_blocks_clamp_int( $attributes['accPaddingX'] ?? 18, 18, 6, 56 );
		$acc_font_size     = elementary_blocks_clamp_int( $attributes['accFontSize'] ?? 17, 17, 12, 34 );
		$acc_font_weight   = elementary_blocks_sanitize_enum( $attributes['accFontWeight'] ?? '500', $allowed_weights, '500' );
		$acc_border_w      = elementary_blocks_clamp_int( $attributes['accBorderWidth'] ?? 1, 1, 0, 8 );
		$acc_radius        = elementary_blocks_clamp_int( $attributes['accBorderRadius'] ?? 4, 4, 0, 48 );
		$acc_icon_style    = elementary_blocks_sanitize_enum( $attributes['accIconStyle'] ?? 'plus-x', array( 'plus-x', 'plus-minus', 'chevron', 'none' ), 'plus-x' );
		$acc_icon_pos      = elementary_blocks_sanitize_enum( $attributes['accIconPosition'] ?? 'left', array( 'left', 'right' ), 'left' );
		$acc_icon_size     = elementary_blocks_clamp_int( $attributes['accIconSize'] ?? 24, 24, 12, 44 );
		$acc_stroke_css    = elementary_blocks_format_float( $attributes['accIconStrokeWidth'] ?? 2.5, 2.5, 1.0, 4.0, 2 );
		$acc_icon_gap      = elementary_blocks_clamp_int( $attributes['accIconGap'] ?? 14, 14, 4, 40 );
		$acc_panel_divider = ! empty( $attributes['accPanelDivider'] );

		$acc_text_color          = elementary_blocks_sanitize_css_color( $attributes['accTextColor'] ?? null, '#111827' );
		$acc_text_hover_color    = elementary_blocks_sanitize_css_color( $attributes['accTextHoverColor'] ?? null, '#111827' );
		$acc_text_active_color   = elementary_blocks_sanitize_css_color( $attributes['accTextActiveColor'] ?? null, '#111827' );
		$acc_bg_color            = elementary_blocks_sanitize_css_color( $attributes['accBgColor'] ?? null, 'transparent' );
		$acc_bg_hover_color      = elementary_blocks_sanitize_css_color( $attributes['accBgHoverColor'] ?? null, 'rgba(0, 0, 0, 0.03)' );
		$acc_bg_active_color     = elementary_blocks_sanitize_css_color( $attributes['accBgActiveColor'] ?? null, 'transparent' );
		$acc_border_color        = elementary_blocks_sanitize_css_color( $attributes['accBorderColor'] ?? null, '#D1D5DB' );
		$acc_border_hover_color  = elementary_blocks_sanitize_css_color( $attributes['accBorderHoverColor'] ?? null, '#9CA3AF' );
		$acc_border_active_color = elementary_blocks_sanitize_css_color( $attributes['accBorderActiveColor'] ?? null, '#111827' );
		$acc_icon_color          = elementary_blocks_sanitize_css_color( $attributes['accIconColor'] ?? null, 'currentColor' );
		$acc_icon_active_color   = elementary_blocks_sanitize_css_color( $attributes['accIconActiveColor'] ?? null, 'currentColor' );

		$panel_pad_desktop = elementary_blocks_clamp_int( $attributes['panelPaddingDesktop'] ?? 28, 28, 0, 96 );
		$panel_pad_tablet  = elementary_blocks_clamp_int( $attributes['panelPaddingTablet'] ?? 24, 24, 0, 80 );
		$panel_pad_mobile  = elementary_blocks_clamp_int( $attributes['panelPaddingMobile'] ?? 18, 18, 0, 64 );
		$panel_bg_color    = elementary_blocks_sanitize_css_color( $attributes['panelBgColor'] ?? null, 'transparent' );
		$panel_border_col  = elementary_blocks_sanitize_css_color( $attributes['panelBorderColor'] ?? null, '#E5E7EB' );
		$panel_border_w    = elementary_blocks_clamp_int( $attributes['panelBorderWidth'] ?? 1, 1, 0, 8 );
		$panel_radius      = elementary_blocks_clamp_int( $attributes['panelBorderRadius'] ?? 8, 8, 0, 48 );

		$width_ctx = elementary_blocks_build_width_context( $attributes, 10 );

		$style_vars = array_merge(
			$width_ctx['vars'],
			array(
				'--eb-tabs-vnav-width'        => $vertical_nav_w . 'px',
				'--eb-tabs-vgap'              => $vertical_gap . 'px',
				'--eb-tabs-gap'               => $tab_gap . 'px',
				'--eb-tabs-nav-mb'            => $tab_nav_mb . 'px',
				'--eb-tabs-py'                => $tab_padding_y . 'px',
				'--eb-tabs-px'                => $tab_padding_x . 'px',
				'--eb-tabs-fs-desktop'        => $tab_fs_desktop . 'px',
				'--eb-tabs-fs-tablet'         => $tab_fs_tablet . 'px',
				'--eb-tabs-fw'                => $tab_font_weight,
				'--eb-tabs-bw'                => $tab_border_w . 'px',
				'--eb-tabs-radius'            => $tab_radius . 'px',
				'--eb-tabs-indicator-h'       => $tab_indicator_h . 'px',
				'--eb-tabs-color'             => $tab_text_color,
				'--eb-tabs-hover-color'       => $tab_text_hover_color,
				'--eb-tabs-active-color'      => $tab_text_active_color,
				'--eb-tabs-bg'                => $tab_bg_color,
				'--eb-tabs-hover-bg'          => $tab_bg_hover_color,
				'--eb-tabs-active-bg'         => $tab_bg_active_color,
				'--eb-tabs-border'            => $tab_border_color,
				'--eb-tabs-hover-border'      => $tab_border_hover_color,
				'--eb-tabs-active-border'     => $tab_border_active_color,
				'--eb-tabs-indicator'         => $tab_indicator_color,
				'--eb-tabs-nav-border'        => $nav_border_color,
				'--eb-tabs-acc-gap'           => $acc_gap . 'px',
				'--eb-tabs-acc-py'            => $acc_padding_y . 'px',
				'--eb-tabs-acc-px'            => $acc_padding_x . 'px',
				'--eb-tabs-acc-fs'            => $acc_font_size . 'px',
				'--eb-tabs-acc-fw'            => $acc_font_weight,
				'--eb-tabs-acc-bw'            => $acc_border_w . 'px',
				'--eb-tabs-acc-radius'        => $acc_radius . 'px',
				'--eb-tabs-acc-icon-size'     => $acc_icon_size . 'px',
				'--eb-tabs-acc-icon-gap'      => $acc_icon_gap . 'px',
				'--eb-tabs-acc-color'         => $acc_text_color,
				'--eb-tabs-acc-hover-color'   => $acc_text_hover_color,
				'--eb-tabs-acc-active-color'  => $acc_text_active_color,
				'--eb-tabs-acc-bg'            => $acc_bg_color,
				'--eb-tabs-acc-hover-bg'      => $acc_bg_hover_color,
				'--eb-tabs-acc-active-bg'     => $acc_bg_active_color,
				'--eb-tabs-acc-border'        => $acc_border_color,
				'--eb-tabs-acc-hover-border'  => $acc_border_hover_color,
				'--eb-tabs-acc-active-border' => $acc_border_active_color,
				'--eb-tabs-acc-icon-color'    => $acc_icon_color,
				'--eb-tabs-acc-icon-active'   => $acc_icon_active_color,
				'--eb-tabs-panel-pad-desktop' => $panel_pad_desktop . 'px',
				'--eb-tabs-panel-pad-tablet'  => $panel_pad_tablet . 'px',
				'--eb-tabs-panel-pad-mobile'  => $panel_pad_mobile . 'px',
				'--eb-tabs-panel-bg'          => $panel_bg_color,
				'--eb-tabs-panel-border'      => $panel_border_col,
				'--eb-tabs-panel-bw'          => $panel_border_w . 'px',
				'--eb-tabs-panel-radius'      => $panel_radius . 'px',
				'--eb-tabs-duration'          => $transition_ms . 'ms',
			)
		);

		$style_chunks = array();
		foreach ( $style_vars as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$classes = array(
			'eb-tabs',
			'eb-tabs--d-' . $layout_desktop,
			'eb-tabs--t-' . $layout_tablet,
			'eb-tabs--m-' . $layout_mobile,
			'eb-tabs--align-' . $tab_alignment,
			'eb-tabs--vpos-' . $vertical_nav_pos,
			'eb-tabs--icon-' . $acc_icon_style,
			'eb-tabs--icon-pos-' . $acc_icon_pos,
		);

		if ( '' !== $width_ctx['class'] ) {
			$classes[] = $width_ctx['class'];
		}
		if ( $show_nav_border ) {
			$classes[] = 'eb-tabs--has-nav-border';
		}
		if ( $acc_panel_divider ) {
			$classes[] = 'eb-tabs--has-acc-divider';
		}
		if ( $tab_indicator_h > 0 ) {
			$classes[] = 'eb-tabs--has-indicator';
		}

		$instance_id = sanitize_html_class( wp_unique_id( 'eb-tabs-' ) );

		$scoped_color_css = elementary_blocks_tabs_build_scoped_color_css(
			$instance_id,
			array(
				'tab_text'        => $tab_text_color,
				'tab_hover'       => $tab_text_hover_color,
				'tab_active'      => $tab_text_active_color,
				'acc_text'        => $acc_text_color,
				'acc_hover'       => $acc_text_hover_color,
				'acc_active'      => $acc_text_active_color,
				'acc_icon'        => $acc_icon_color,
				'acc_icon_active' => $acc_icon_active_color,
			)
		);

		if ( '' !== $scoped_color_css ) {
			$inline_handle = 'elementary-blocks-tabs-inline-style';
			if ( ! wp_style_is( $inline_handle, 'registered' ) ) {
				$inline_deps = ( wp_style_is( 'elementary-tabs-style', 'registered' ) && ! wp_style_is( 'elementary-tabs-style', 'done' ) )
					? array( 'elementary-tabs-style' )
					: array();
				wp_register_style( $inline_handle, false, $inline_deps, ELEMENTARY_BLOCKS_VERSION );
			}
			wp_enqueue_style( $inline_handle );
			wp_add_inline_style( $inline_handle, $scoped_color_css );
		}

		$frontend_config = array(
			'instanceId'       => $instance_id,
			'layoutDesktop'    => $layout_desktop,
			'layoutTablet'     => $layout_tablet,
			'layoutMobile'     => $layout_mobile,
			'defaultActiveTab' => $safe_default_tab,
			'mobileInitial'    => $mobile_initial,
			'multipleOpen'     => $multiple_open,
			'toggleClose'      => $toggle_close,
			'enableUrlHash'    => $enable_url_hash,
			'scrollToMobile'   => $scroll_to_mobile,
			'scrollOffset'     => $scroll_offset,
		);

		$wrapper_attributes = get_block_wrapper_attributes(
			array(
				'class'               => implode( ' ', $classes ),
				'style'               => implode( ';', $style_chunks ),
				'data-eb-tabs-uid'    => $instance_id,
				'data-eb-tabs-config' => wp_json_encode( $frontend_config ),
			)
		);

		$default_orientation = ( 'vertical' === $layout_desktop ) ? 'vertical' : 'horizontal';
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-tabs-shell">
				<div class="eb-tabs-nav" role="tablist" aria-label="<?php echo esc_attr__( 'Content tabs', 'elementary-blocks' ); ?>" aria-orientation="<?php echo esc_attr( $default_orientation ); ?>">
					<?php foreach ( $items as $index => $item ) : ?>
						<?php
						$is_tab_active = ( $index === $safe_default_tab );
						$tab_btn_id    = $instance_id . '-tab-' . $index;
						$panel_id      = $instance_id . '-panel-' . $index;
						$tab_btn_class = 'eb-tabs-btn' . ( $is_tab_active ? ' is-active' : '' );
						?>
						<button
							type="button"
							id="<?php echo esc_attr( $tab_btn_id ); ?>"
							class="<?php echo esc_attr( $tab_btn_class ); ?>"
							role="tab"
							aria-selected="<?php echo $is_tab_active ? 'true' : 'false'; ?>"
							aria-controls="<?php echo esc_attr( $panel_id ); ?>"
							tabindex="<?php echo $is_tab_active ? '0' : '-1'; ?>"
							data-eb-tab="<?php echo esc_attr( (string) $index ); ?>"
							data-eb-slug="<?php echo esc_attr( $item['slug'] ); ?>"
						>
							<span class="eb-tabs-label"><?php echo esc_html( $item['title'] ); ?></span>
							<?php if ( '' !== $item['subtitle'] ) : ?>
								<span class="eb-tabs-subtitle"><?php echo esc_html( $item['subtitle'] ); ?></span>
							<?php endif; ?>
						</button>
					<?php endforeach; ?>
				</div>

				<div class="eb-tabs-panels">
					<?php foreach ( $items as $index => $item ) : ?>
						<?php
						$is_tab_active = ( $index === $safe_default_tab );
						$is_acc_open   = ( 'first' === $mobile_initial && 0 === $index ) || ( 'default' === $mobile_initial && $index === $safe_default_tab );

						$item_classes = array( 'eb-tabs-item' );
						if ( $is_tab_active ) {
							$item_classes[] = 'is-tab-active';
						}
						if ( $is_acc_open ) {
							$item_classes[] = 'is-acc-open';
						}
						if ( ! empty( $item['extraClasses'] ) ) {
							$item_classes = array_merge( $item_classes, $item['extraClasses'] );
						}

						$tab_btn_id = $instance_id . '-tab-' . $index;
						$acc_btn_id = $instance_id . '-acc-' . $index;
						$panel_id   = $instance_id . '-panel-' . $index;
						?>
						<div
							class="<?php echo esc_attr( implode( ' ', $item_classes ) ); ?>"
							data-eb-item="<?php echo esc_attr( (string) $index ); ?>"
							data-eb-slug="<?php echo esc_attr( $item['slug'] ); ?>"
						>
							<button
								type="button"
								id="<?php echo esc_attr( $acc_btn_id ); ?>"
								class="eb-tabs-acc-btn"
								aria-expanded="<?php echo $is_acc_open ? 'true' : 'false'; ?>"
								aria-controls="<?php echo esc_attr( $panel_id ); ?>"
								data-eb-acc="<?php echo esc_attr( (string) $index ); ?>"
							>
								<?php if ( 'left' === $acc_icon_pos ) : ?>
									<?php elementary_blocks_tabs_render_icon_svg( $acc_icon_style, $acc_stroke_css ); ?>
								<?php endif; ?>

								<span class="eb-tabs-acc-heading">
									<span class="eb-tabs-acc-title"><?php echo esc_html( $item['title'] ); ?></span>
									<?php if ( '' !== $item['subtitle'] ) : ?>
										<span class="eb-tabs-acc-subtitle"><?php echo esc_html( $item['subtitle'] ); ?></span>
									<?php endif; ?>
								</span>

								<?php if ( 'right' === $acc_icon_pos ) : ?>
									<?php elementary_blocks_tabs_render_icon_svg( $acc_icon_style, $acc_stroke_css ); ?>
								<?php endif; ?>
							</button>

							<div
								id="<?php echo esc_attr( $panel_id ); ?>"
								class="eb-tabs-panel"
								role="tabpanel"
								aria-labelledby="<?php echo esc_attr( $tab_btn_id ); ?>"
								data-eb-panel="<?php echo esc_attr( (string) $index ); ?>"
							>
								<div class="eb-tabs-panel-inner">
									<div class="eb-tabs-panel-content">
										<?php echo $item['panelHtml']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered via WP_Block::render(). ?>
									</div>
								</div>
							</div>
						</div>
					<?php endforeach; ?>
				</div>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_tabs(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);