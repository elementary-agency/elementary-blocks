<?php
/**
 * Dynamic passthrough renderer for child Tab Item inner blocks (elementary/tab-item).
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered inner blocks HTML.
 * @var WP_Block $block      Block instance.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered InnerBlocks HTML from WordPress core block parser.