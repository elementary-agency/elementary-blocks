<?php
/**
 * Contact Form 7 markup helper and Block Editor REST API endpoints for Elementary Form.
 *
 * @package ElementaryBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Safely renders the inner Contact Form 7 HTML for a published form ID.
 *
 * @param int $form_id Contact Form 7 post ID.
 * @return string Rendered HTML or empty string.
 */
function elementary_blocks_render_cf7_markup( int $form_id ): string {
	if ( $form_id <= 0 || ! elementary_blocks_is_cf7_active() ) {
		return '';
	}

	$form_post = get_post( $form_id );
	if (
		! ( $form_post instanceof WP_Post ) ||
		'wpcf7_contact_form' !== $form_post->post_type ||
		'publish' !== $form_post->post_status
	) {
		return '';
	}

	$rendered = do_shortcode( sprintf( '[contact-form-7 id="%d"]', $form_id ) );
	return is_string( $rendered ) ? trim( $rendered ) : '';
}

/**
 * Permission check for Elementary Form editor REST endpoints.
 *
 * @return bool
 */
function elementary_blocks_form_rest_can_edit(): bool {
	return current_user_can( 'edit_posts' );
}

/**
 * Returns Contact Form 7 status, active site body font token, and published CF7 forms.
 *
 * @return WP_REST_Response
 */
function elementary_blocks_form_rest_get_forms(): WP_REST_Response {
	$cf7_active = elementary_blocks_is_cf7_active();
	$forms_list = array();

	if ( $cf7_active ) {
		$posts = get_posts(
			array(
				'post_type'      => 'wpcf7_contact_form',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
				'orderby'        => 'title',
				'order'          => 'ASC',
				'no_found_rows'  => true,
			)
		);

		foreach ( $posts as $form_post ) {
			if ( $form_post instanceof WP_Post ) {
				$title        = '' !== trim( $form_post->post_title )
					? $form_post->post_title
					: sprintf(
						/* translators: %d: Contact Form 7 form ID. */
						__( 'Untitled Form #%d', 'elementary-blocks' ),
						$form_post->ID
					);
				$forms_list[] = array(
					'id'    => absint( $form_post->ID ),
					'title' => sanitize_text_field( $title ),
				);
			}
		}
	}

	return rest_ensure_response(
		array(
			'cf7Active'      => $cf7_active,
			'siteFontFamily' => elementary_blocks_get_site_font_family(),
			'forms'          => $forms_list,
		)
	);
}

/**
 * Returns pure inner Contact Form 7 HTML for live 1:1 editor canvas previewing.
 *
 * @param WP_REST_Request $request REST request object.
 * @return WP_REST_Response
 */
function elementary_blocks_form_rest_get_preview( WP_REST_Request $request ): WP_REST_Response {
	$form_id = absint( $request->get_param( 'id' ) );
	$html    = elementary_blocks_render_cf7_markup( $form_id );

	return rest_ensure_response(
		array(
			'html' => $html,
		)
	);
}

/**
 * Registers block editor REST API routes when the Elementary Form module is enabled.
 */
function elementary_blocks_register_form_rest_routes(): void {
	if ( ! elementary_blocks_is_module_active( 'form' ) ) {
		return;
	}

	register_rest_route(
		'elementary-blocks/v1',
		'/forms',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'elementary_blocks_form_rest_get_forms',
			'permission_callback' => 'elementary_blocks_form_rest_can_edit',
		)
	);

	register_rest_route(
		'elementary-blocks/v1',
		'/form-preview/(?P<id>\d+)',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'elementary_blocks_form_rest_get_preview',
			'permission_callback' => 'elementary_blocks_form_rest_can_edit',
			'args'                => array(
				'id' => array(
					'required'          => true,
					'sanitize_callback' => 'absint',
					'validate_callback' => static function ( $param ): bool {
						return is_numeric( $param ) && intval( $param ) > 0;
					},
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'elementary_blocks_register_form_rest_routes' );