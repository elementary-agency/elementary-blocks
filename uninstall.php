<?php
/**
 * Fired when the plugin is uninstalled.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'elementary_blocks_active_modules' );