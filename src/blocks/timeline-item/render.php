<?php
/**
 * Server-side inner content passthrough for Timeline Stop (elementary/timeline-item).
 * Canonical wrapper, axis line, marker badge, and card framing are rendered by parent elementary/timeline.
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

echo isset( $content ) && is_string( $content ) ? $content : ''; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered InnerBlocks HTML from WordPress core block parser.