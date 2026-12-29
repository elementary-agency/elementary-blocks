const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );
const fs = require( 'fs' );

const CANDIDATE_ENTRIES = {
	'shared/swiper': 'src/shared/swiper.js',
	'shared/lightbox': 'src/shared/lightbox.js',
	'shared/motion': 'src/shared/motion.js',
	'blocks/dynamic-image/index': 'src/blocks/dynamic-image/index.js',
	'blocks/dynamic-text/index': 'src/blocks/dynamic-text/index.js',
	'blocks/tabs/index': 'src/blocks/tabs/index.js',
	'blocks/tabs/view': 'src/blocks/tabs/view.js',
	'blocks/tab-item/index': 'src/blocks/tab-item/index.js',
	'blocks/info-box/index': 'src/blocks/info-box/index.js',
	'blocks/info-box/view': 'src/blocks/info-box/view.js',
	'blocks/info-box-item/index': 'src/blocks/info-box-item/index.js',
	'blocks/gallery/index': 'src/blocks/gallery/index.js',
	'blocks/gallery/view': 'src/blocks/gallery/view.js',
	'blocks/form/index': 'src/blocks/form/index.js',
	'blocks/language-switcher/index': 'src/blocks/language-switcher/index.js',
	'blocks/language-switcher/view': 'src/blocks/language-switcher/view.js',
	'blocks/marquee/index': 'src/blocks/marquee/index.js',
	'blocks/timeline/index': 'src/blocks/timeline/index.js',
	'blocks/timeline-item/index': 'src/blocks/timeline-item/index.js',
};

const activeEntries = {};

Object.entries( CANDIDATE_ENTRIES ).forEach( ( [ outputName, relPath ] ) => {
	const fullPath = path.resolve( process.cwd(), relPath );
	if ( fs.existsSync( fullPath ) && fs.statSync( fullPath ).size > 0 ) {
		activeEntries[ outputName ] = fullPath;
	}
} );

const swiperPkgPath = path.resolve(
	process.cwd(),
	'node_modules/swiper/package.json'
);
const swiperVersion = fs.existsSync( swiperPkgPath )
	? JSON.parse( fs.readFileSync( swiperPkgPath, 'utf8' ) ).version
	: '';

class PreserveSwiperBannerPlugin {
	apply( compiler ) {
		if ( ! swiperVersion ) {
			return;
		}

		const { Compilation, sources } = compiler.webpack;
		const banner = [
			'/**',
			` * Swiper ${ swiperVersion }`,
			' * Most modern mobile touch slider and framework with hardware accelerated transitions',
			' * https://swiperjs.com',
			' *',
			' * Copyright 2014-2026 Vladimir Kharlampidi',
			' *',
			' * Released under the MIT License',
			' */',
			'',
		].join( '\n' );

		compiler.hooks.thisCompilation.tap(
			'PreserveSwiperBannerPlugin',
			( compilation ) => {
				compilation.hooks.processAssets.tap(
					{
						name: 'PreserveSwiperBannerPlugin',
						stage: Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE,
					},
					( assets ) => {
						[
							'shared/swiper.js',
							'shared/swiper.css',
							'shared/swiper-rtl.css',
						].forEach( ( assetName ) => {
							if ( assets[ assetName ] ) {
								compilation.updateAsset(
									assetName,
									( oldSource ) =>
										new sources.ConcatSource(
											banner,
											oldSource
										)
								);
							}
						} );
					}
				);
			}
		);
	}
}

module.exports = {
	...defaultConfig,
	entry: activeEntries,
	plugins: [
		...( defaultConfig.plugins || [] ),
		new PreserveSwiperBannerPlugin(),
	],
};