<?php
/**
 * Plugin Name:       Elementary Blocks – Lightweight FSE Block Suite
 * Plugin URI:        https://github.com/elementary-agency/elementary-blocks
 * Description:       Lightweight, modular FSE Gutenberg block suite featuring Gallery, Info Box, Tabs, Form Styler, Language Switcher, Dynamic Image Frame and Dynamic Text.
 * Version:           1.2.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Elementary Agency
 * Author URI:        https://elementary.com.tr
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       elementary-blocks
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'ELEMENTARY_BLOCKS_VERSION', '1.2.0' );
define( 'ELEMENTARY_BLOCKS_FILE', __FILE__ );
define( 'ELEMENTARY_BLOCKS_PATH', plugin_dir_path( __FILE__ ) );
define( 'ELEMENTARY_BLOCKS_URL', plugin_dir_url( __FILE__ ) );

require_once ELEMENTARY_BLOCKS_PATH . 'includes/sanitize.php';
require_once ELEMENTARY_BLOCKS_PATH . 'includes/flags.php';
require_once ELEMENTARY_BLOCKS_PATH . 'includes/polylang-bridge.php';
require_once ELEMENTARY_BLOCKS_PATH . 'includes/blocks-registry.php';
require_once ELEMENTARY_BLOCKS_PATH . 'includes/admin-settings.php';
require_once ELEMENTARY_BLOCKS_PATH . 'includes/rest-form.php';