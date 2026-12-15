<?php
/**
 * Server-side dynamic renderer for Info Box Card (elementary/info-box-item).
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

if ( ! function_exists( 'elementary_blocks_render_info_box_item' ) ) {
	/**
	 * Renders an individual Info Box card item inside an isolated scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param string               $content    Rendered InnerBlocks HTML.
	 */
	function elementary_blocks_render_info_box_item( array $attributes, string $content ): void {
		$safe_align = elementary_blocks_sanitize_enum(
			$attributes['verticalAlign'] ?? '',
			array( 'flex-start', 'center', 'flex-end', 'space-between' ),
			''
		);

		$raw_url   = isset( $attributes['cardLinkUrl'] ) && is_string( $attributes['cardLinkUrl'] )
			? trim( $attributes['cardLinkUrl'] )
			: '';
		$clean_url = '' !== $raw_url ? esc_url( $raw_url ) : '';

		$new_tab    = ! empty( $attributes['cardLinkNewTab'] );
		$aria_label = isset( $attributes['cardLinkAriaLabel'] ) && is_string( $attributes['cardLinkAriaLabel'] )
			? sanitize_text_field( trim( $attributes['cardLinkAriaLabel'] ) )
			: '';

		$classes = array( 'eb-infobox-item', 'swiper-slide' );
		if ( '' !== $clean_url ) {
			$classes[] = 'eb-infobox-item--has-link';
		}

		$extra_attrs = array(
			'class' => implode( ' ', $classes ),
		);

		if ( '' !== $safe_align ) {
			$extra_attrs['style'] = '--eb-ib-item-justify:' . $safe_align;
		}

		$wrapper_attributes = get_block_wrapper_attributes( $extra_attrs );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<div class="eb-infobox-card">
				<div class="eb-infobox-card__inner">
					<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered InnerBlocks HTML from WordPress core block parser. ?>
				</div>
				<?php if ( '' !== $clean_url ) : ?>
					<a
						class="eb-infobox-card__overlay-link"
						href="<?php echo esc_url( $clean_url ); ?>"
						<?php if ( $new_tab ) : ?>
							target="_blank" rel="noopener noreferrer"
						<?php endif; ?>
						<?php if ( '' !== $aria_label ) : ?>
							aria-label="<?php echo esc_attr( $aria_label ); ?>"
						<?php endif; ?>
					></a>
				<?php endif; ?>
			</div>
		</div>
		<?php
	}
}

elementary_blocks_render_info_box_item(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $content ) && is_string( $content ) ? $content : ''
);