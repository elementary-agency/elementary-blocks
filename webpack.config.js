const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );
const fs = require( 'fs' );

const CANDIDATE_ENTRIES = {
	'shared/swiper': 'src/shared/swiper.js',
	'shared/lightbox': 'src/shared/lightbox.js',
	'blocks/dynamic-image/index': 'src/blocks/dynamic-image/index.js',
	'blocks/tabs/index': 'src/blocks/tabs/index.js',
	'blocks/tabs/view': 'src/blocks/tabs/view.js',
	'blocks/tab-item/index': 'src/blocks/tab-item/index.js',
	'blocks/info-box/index': 'src/blocks/info-box/index.js',
	'blocks/info-box/view': 'src/blocks/info-box/view.js',
	'blocks/info-box-item/index': 'src/blocks/info-box-item/index.js',
	'blocks/gallery/index': 'src/blocks/gallery/index.js',
	'blocks/gallery/view': 'src/blocks/gallery/view.js',
	'blocks/form/index': 'src/blocks/form/index.js',
};

const activeEntries = {};

Object.entries( CANDIDATE_ENTRIES ).forEach( ( [ outputName, relPath ] ) => {
	const fullPath = path.resolve( process.cwd(), relPath );
	if ( fs.existsSync( fullPath ) && fs.statSync( fullPath ).size > 0 ) {
		activeEntries[ outputName ] = fullPath;
	}
} );

module.exports = {
	...defaultConfig,
	entry: activeEntries,
};