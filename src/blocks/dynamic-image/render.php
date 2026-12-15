<?php
/**
 * Server-side dynamic renderer for Elementary Dynamic Image (elementary/dynamic-image).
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
	 * Resolves a raw post meta value into a valid Media Library attachment ID.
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
			if ( isset( $raw_value[0] ) && is_numeric( $raw_value[0] ) ) {
				return absint( $raw_value[0] );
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

if ( ! function_exists( 'elementary_blocks_render_dynamic_image' ) ) {
	/**
	 * Renders the Dynamic Image block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @param WP_Block|null        $block      Block instance.
	 */
	function elementary_blocks_render_dynamic_image( array $attributes, ?WP_Block $block ): void {
		$meta_key = isset( $attributes['metaKey'] ) && is_string( $attributes['metaKey'] )
			? sanitize_text_field( trim( $attributes['metaKey'] ) )
			: '';

		if ( '' === $meta_key || 0 === strpos( $meta_key, '_' ) || is_protected_meta( $meta_key, 'post' ) ) {
			return;
		}

		$post_id = 0;
		if ( $block instanceof WP_Block && isset( $block->context['postId'] ) && absint( $block->context['postId'] ) > 0 ) {
			$post_id = absint( $block->context['postId'] );
		} elseif ( get_the_ID() ) {
			$post_id = absint( get_the_ID() );
		}

		if ( 0 === $post_id ) {
			return;
		}

		$target_post = get_post( $post_id );
		if (
			! ( $target_post instanceof WP_Post ) ||
			! is_post_type_viewable( $target_post->post_type ) ||
			post_password_required( $target_post )
		) {
			return;
		}

		if ( 'publish' !== $target_post->post_status && ! current_user_can( 'read_post', $post_id ) ) {
			return;
		}

		$raw_meta      = get_post_meta( $post_id, $meta_key, true );
		$attachment_id = elementary_blocks_resolve_dynamic_image_id( $raw_meta );

		if ( 0 === $attachment_id ) {
			return;
		}

		$attachment_post = get_post( $attachment_id );
		if (
			! ( $attachment_post instanceof WP_Post ) ||
			'attachment' !== $attachment_post->post_type ||
			! in_array( $attachment_post->post_status, array( 'inherit', 'publish' ), true ) ||
			! wp_attachment_is_image( $attachment_post )
		) {
			return;
		}

		$aspect_ratio = elementary_blocks_sanitize_enum(
			$attributes['aspectRatio'] ?? 'auto',
			array( 'auto', '1-1', '4-5', '3-4', '2-3', '4-3', '3-2', '16-9' ),
			'auto'
		);
		$object_fit   = elementary_blocks_sanitize_enum(
			$attributes['objectFit'] ?? 'cover',
			array( 'cover', 'contain' ),
			'cover'
		);
		$image_size   = elementary_blocks_sanitize_enum(
			$attributes['imageSize'] ?? 'full',
			array( 'full', 'large', 'medium_large', 'medium' ),
			'full'
		);
		$loading_mode = elementary_blocks_sanitize_enum(
			$attributes['loadingMode'] ?? 'lazy',
			array( 'lazy', 'eager' ),
			'lazy'
		);

		$img_attr = array(
			'class'    => 'eb-dynimg__img',
			'decoding' => 'async',
			'loading'  => $loading_mode,
		);

		if ( 'eager' === $loading_mode ) {
			$img_attr['fetchpriority'] = 'high';
		}

		$image_html = wp_get_attachment_image( $attachment_id, $image_size, false, $img_attr );
		if ( '' === $image_html ) {
			return;
		}

		$width_ctx       = elementary_blocks_build_width_context( $attributes, 10 );
		$wrapper_classes = array( 'eb-dynimg' );

		if ( '' !== $width_ctx['class'] ) {
			$wrapper_classes[] = $width_ctx['class'];
		}

		if ( 'auto' !== $aspect_ratio ) {
			$wrapper_classes[] = 'eb-dynimg--has-ratio';
			$wrapper_classes[] = 'eb-dynimg--ratio-' . $aspect_ratio;
			$wrapper_classes[] = 'eb-dynimg--fit-' . $object_fit;
		}

		$extra_attrs = array(
			'class' => implode( ' ', $wrapper_classes ),
		);

		if ( $width_ctx['has_custom'] ) {
			$style_chunks = array();
			foreach ( $width_ctx['vars'] as $prop => $val ) {
				$style_chunks[] = $prop . ':' . $val;
			}
			$extra_attrs['style'] = implode( ';', $style_chunks );
		}

		$wrapper_attributes = get_block_wrapper_attributes( $extra_attrs );
		?>
		<figure <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<?php echo $image_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
		</figure>
		<?php
	}
}

elementary_blocks_render_dynamic_image(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array(),
	isset( $block ) && $block instanceof WP_Block ? $block : null
);