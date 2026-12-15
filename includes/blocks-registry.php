<?php
/**
 * Central block module registry, category registration, and conditional asset loader.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'ELEMENTARY_BLOCKS_OPTION_KEY', 'elementary_blocks_active_modules' );

/**
 * Returns the canonical registry of all 5 toggleable block modules.
 *
 * @return array<string, array<string, mixed>>
 */
function elementary_blocks_get_modules(): array {
	return array(
		'gallery'       => array(
			'title'       => __( 'Elementary Gallery', 'elementary-blocks' ),
			'slug'        => 'elementary/gallery',
			'description' => __( 'Responsive image carousel, mosaic/grid gallery, dynamic From Page sourcing, and zero-dependency lightbox.', 'elementary-blocks' ),
			'dirs'        => array( 'gallery' ),
		),
		'info-box'      => array(
			'title'       => __( 'Elementary Info Box', 'elementary-blocks' ),
			'slug'        => 'elementary/info-box',
			'description' => __( 'Flexible InnerBlocks card container with per-device CSS Grid and hybrid Swiper Carousel switching.', 'elementary-blocks' ),
			'dirs'        => array( 'info-box-item', 'info-box' ),
		),
		'tabs'          => array(
			'title'       => __( 'Elementary Tabs', 'elementary-blocks' ),
			'slug'        => 'elementary/tabs',
			'description' => __( 'Unrestricted InnerBlocks content transforming between Horizontal Tabs, Vertical Tabs, and Accordion per device.', 'elementary-blocks' ),
			'dirs'        => array( 'tab-item', 'tabs' ),
		),
		'form'          => array(
			'title'       => __( 'Elementary Form', 'elementary-blocks' ),
			'slug'        => 'elementary/form',
			'description' => __( 'Visual FSE form styler for Contact Form 7 with WP Font Library typography, Turnstile cleanup, and live state simulator.', 'elementary-blocks' ),
			'dirs'        => array( 'form' ),
			'requires_cf7'=> true,
		),
		'dynamic-image' => array(
			'title'       => __( 'Elementary Dynamic Image', 'elementary-blocks' ),
			'slug'        => 'elementary/dynamic-image',
			'description' => __( 'Renders high-resolution images directly from native custom post meta fields inside FSE templates and Query Loops.', 'elementary-blocks' ),
			'dirs'        => array( 'dynamic-image' ),
		),
	);
}

/**
 * Returns active state map for all block modules (defaults all to true).
 *
 * @return array<string, bool>
 */
function elementary_blocks_get_active_modules(): array {
	$modules = elementary_blocks_get_modules();
	$saved   = get_option( ELEMENTARY_BLOCKS_OPTION_KEY, null );
	$active  = array();

	foreach ( array_keys( $modules ) as $key ) {
		if ( is_array( $saved ) && array_key_exists( $key, $saved ) ) {
			$active[ $key ] = (bool) $saved[ $key ];
		} else {
			$active[ $key ] = true;
		}
	}

	return $active;
}

/**
 * Checks whether a specific block module is currently enabled.
 *
 * @param string $module_key Module identifier ('gallery', 'info-box', 'tabs', 'form', 'dynamic-image').
 * @return bool
 */
function elementary_blocks_is_module_active( string $module_key ): bool {
	$active = elementary_blocks_get_active_modules();
	return ! empty( $active[ $module_key ] );
}

/**
 * Registers the shared "Elementary" block category at the top of the inserter.
 *
 * @param array<int, array<string, mixed>> $categories Existing block categories.
 * @return array<int, array<string, mixed>>
 */
function elementary_blocks_register_category( $categories ): array {
	if ( ! is_array( $categories ) ) {
		return array();
	}

	foreach ( $categories as $category ) {
		if ( isset( $category['slug'] ) && 'elementary' === $category['slug'] ) {
			return $categories;
		}
	}

	return array_merge(
		array(
			array(
				'slug'  => 'elementary',
				'title' => __( 'Elementary', 'elementary-blocks' ),
			),
		),
		$categories
	);
}
add_filter( 'block_categories_all', 'elementary_blocks_register_category', 10, 1 );

/**
 * Registers shared conditional frontend assets (Swiper, Lightbox, View controllers)
 * and registers all enabled Gutenberg blocks from compiled metadata.
 */
function elementary_blocks_register_all(): void {
	$build_dir = ELEMENTARY_BLOCKS_PATH . 'build';
	$build_url = ELEMENTARY_BLOCKS_URL . 'build';

	// 1. Shared Conditional Swiper Engine (used by Gallery & Info Box only when Carousel is active).
	$swiper_asset_file = $build_dir . '/shared/swiper.asset.php';
	$swiper_asset      = file_exists( $swiper_asset_file )
		? require $swiper_asset_file
		: array(
			'dependencies' => array(),
			'version'      => ELEMENTARY_BLOCKS_VERSION,
		);

	if ( file_exists( $build_dir . '/shared/swiper.js' ) ) {
		wp_register_script(
			'elementary-blocks-swiper',
			$build_url . '/shared/swiper.js',
			$swiper_asset['dependencies'],
			$swiper_asset['version'],
			true
		);
	}

	if ( file_exists( $build_dir . '/shared/swiper.css' ) ) {
		wp_register_style(
			'elementary-blocks-swiper',
			$build_url . '/shared/swiper.css',
			array(),
			$swiper_asset['version']
		);
		wp_style_add_data( 'elementary-blocks-swiper', 'rtl', 'replace' );
	}

	// 2. Shared Conditional Lightbox Engine.
	$lightbox_asset_file = $build_dir . '/shared/lightbox.asset.php';
	$lightbox_asset      = file_exists( $lightbox_asset_file )
		? require $lightbox_asset_file
		: array(
			'dependencies' => array(),
			'version'      => ELEMENTARY_BLOCKS_VERSION,
		);

	if ( file_exists( $build_dir . '/shared/lightbox.js' ) ) {
		wp_register_script(
			'elementary-blocks-lightbox',
			$build_url . '/shared/lightbox.js',
			$lightbox_asset['dependencies'],
			$lightbox_asset['version'],
			true
		);
	}

	if ( file_exists( $build_dir . '/shared/lightbox.css' ) ) {
		wp_register_style(
			'elementary-blocks-lightbox',
			$build_url . '/shared/lightbox.css',
			array(),
			$lightbox_asset['version']
		);
	}

	// 3. Conditional Block View Scripts (Gallery, Info Box, Tabs).
	$conditional_views = array(
		'gallery'  => array( 'elementary-blocks-swiper' ),
		'info-box' => array( 'elementary-blocks-swiper' ),
		'tabs'     => array(),
	);

	foreach ( $conditional_views as $block_slug => $extra_deps ) {
		$view_js_path = $build_dir . '/blocks/' . $block_slug . '/view.js';
		if ( ! file_exists( $view_js_path ) ) {
			continue;
		}

		$view_asset_path = $build_dir . '/blocks/' . $block_slug . '/view.asset.php';
		$view_asset      = file_exists( $view_asset_path )
			? require $view_asset_path
			: array(
				'dependencies' => array(),
				'version'      => ELEMENTARY_BLOCKS_VERSION,
			);

		$merged_deps = array_values( array_unique( array_merge( $view_asset['dependencies'], $extra_deps ) ) );

		wp_register_script(
			'elementary-blocks-' . $block_slug . '-view',
			$build_url . '/blocks/' . $block_slug . '/view.js',
			$merged_deps,
			$view_asset['version'],
			true
		);
	}

	// 4. Register Enabled Block Types.
	$modules = elementary_blocks_get_modules();
	$active  = elementary_blocks_get_active_modules();

	foreach ( $modules as $module_key => $module_meta ) {
		if ( empty( $active[ $module_key ] ) ) {
			continue;
		}

		foreach ( $module_meta['dirs'] as $dir_name ) {
			$block_dir = $build_dir . '/blocks/' . $dir_name;
			if ( ! file_exists( $block_dir . '/block.json' ) ) {
				continue;
			}

			$args = array();
			if ( 'tabs' === $dir_name ) {
				$args['skip_inner_blocks'] = true;
			}

			register_block_type( $block_dir, $args );
		}
	}
}
add_action( 'init', 'elementary_blocks_register_all' );