<?php

add_action('init', function() {
	remove_theme_support('core-block-patterns');
});

add_theme_support( 'wp-block-styles' );

function pixelated_render_footer_copyright() {
	$current_year = wp_date('Y');

	return sprintf(
		'<p>Copyright %s | <a href="%s">Pixelated</a> WordPress Theme</p>',
		esc_html($current_year),
		esc_url('https://www.pixelated.tech')
	);
}

// Initialize information content
// require_once trailingslashit(get_template_directory()) . 'inc/vendor/autoload.php';

add_action("init", function () {
	register_block_pattern_category(
		'pixelated',
		array( 'label' => __( 'Pixelated', 'pixelated' ) )
	);

	register_block_type_from_metadata(get_template_directory() . '/blocks/footer-copyright', array(
		'render_callback' => 'pixelated_render_footer_copyright',
	));

});

add_action( 'template_redirect', 'pixelated_cleanup_redirects', 1 );

function pixelated_cleanup_redirects() {
	$request_uri = isset( $_SERVER['REQUEST_URI'] )
		? wp_unslash( $_SERVER['REQUEST_URI'] )
		: '';

	$request_path = wp_parse_url( $request_uri, PHP_URL_PATH );
	$query_string = wp_parse_url( $request_uri, PHP_URL_QUERY );

	if (
		'/feed/' === trailingslashit( $request_path )
		&& is_string( $query_string )
		&& preg_match( '/(^|&)attachment_id=/i', $query_string )
	) {
		wp_safe_redirect( home_url( '/' ), 301 );
		exit;
	}

	if (
		is_string( $query_string )
		&& preg_match( '/(^|&)share=/i', $query_string )
	) {
		wp_safe_redirect( home_url( trailingslashit( $request_path ) ), 301 );
		exit;
	}
}
