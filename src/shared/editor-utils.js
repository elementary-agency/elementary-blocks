import { __ } from '@wordpress/i18n';
import { useMemo, useCallback } from '@wordpress/element';
import { useSelect, useRegistry } from '@wordpress/data';

const WP_CORE_FALLBACK_DEFAULTS = [
	{ name: __( 'Black', 'elementary-blocks' ), color: '#000000' },
	{ name: __( 'Cyan bluish gray', 'elementary-blocks' ), color: '#abb8c3' },
	{ name: __( 'White', 'elementary-blocks' ), color: '#ffffff' },
	{ name: __( 'Pale pink', 'elementary-blocks' ), color: '#f78da7' },
	{ name: __( 'Vivid red', 'elementary-blocks' ), color: '#cf2e2e' },
	{
		name: __( 'Luminous vivid orange', 'elementary-blocks' ),
		color: '#ff6900',
	},
	{
		name: __( 'Luminous vivid amber', 'elementary-blocks' ),
		color: '#fcb900',
	},
	{ name: __( 'Light green cyan', 'elementary-blocks' ), color: '#7bdcb5' },
	{ name: __( 'Vivid green cyan', 'elementary-blocks' ), color: '#00d084' },
	{ name: __( 'Pale cyan blue', 'elementary-blocks' ), color: '#8ed1fc' },
	{ name: __( 'Vivid cyan blue', 'elementary-blocks' ), color: '#0693e3' },
	{ name: __( 'Vivid purple', 'elementary-blocks' ), color: '#9b51e0' },
];

export function isTransparentColor( colorValue ) {
	if ( ! colorValue ) {
		return true;
	}
	const normalized = String( colorValue ).trim().toLowerCase();
	return (
		normalized === 'transparent' ||
		normalized === 'rgba(0, 0, 0, 0)' ||
		normalized === 'rgba(0,0,0,0)' ||
		/^#[0-9a-f]{6}00$/.test( normalized )
	);
}

/**
 * Resolves a WordPress preset color slug or custom color value from block context
 * into a safe CSS value for 1:1 editor canvas previewing.
 *
 * @param {string|undefined} presetSlug  Theme color slug (e.g. 'contrast' or 'base').
 * @param {string|undefined} customColor Custom color string.
 * @return {string} CSS color value or empty string.
 */
export function resolveEditorContextColor( presetSlug, customColor ) {
	if ( typeof presetSlug === 'string' && presetSlug.trim() !== '' ) {
		const cleanSlug = presetSlug
			.trim()
			.toLowerCase()
			.replace( /[^a-z0-9_-]/g, '' );
		if ( cleanSlug ) {
			return `var(--wp--preset--color--${ cleanSlug })`;
		}
	}
	if ( typeof customColor === 'string' && customColor.trim() !== '' ) {
		const trimmed = customColor.trim();
		if ( ! /[;{}<>"'\\]/.test( trimmed ) ) {
			return trimmed;
		}
	}
	return '';
}

export function buildEditorColorPalettes( blockEditorSettings ) {
	const rawFeaturesPalette =
		blockEditorSettings?.color?.palette ||
		blockEditorSettings?.__experimentalFeatures?.color?.palette ||
		{};

	const normalizeList = ( list ) => {
		if ( ! Array.isArray( list ) ) {
			return [];
		}
		return list
			.filter(
				( item ) =>
					item &&
					typeof item.color === 'string' &&
					item.color.trim() !== ''
			)
			.map( ( item ) => ( {
				name: item.name || item.slug || item.color,
				color: item.color,
			} ) );
	};

	const themeOrigins = normalizeList( rawFeaturesPalette.theme );
	const defaultOrigins = normalizeList( rawFeaturesPalette.default );
	const customOrigins = normalizeList( rawFeaturesPalette.custom );
	const legacyColors = normalizeList( blockEditorSettings?.colors );

	const themePalette =
		themeOrigins.length > 0 ? themeOrigins : legacyColors;
	const knownColors = new Set(
		[ ...themePalette, ...customOrigins ].map( ( c ) =>
			c.color.toLowerCase()
		)
	);
	const extraLegacy = legacyColors.filter(
		( c ) => ! knownColors.has( c.color.toLowerCase() )
	);
	const customPalette = [ ...customOrigins, ...extraLegacy ];
	const defaultPalette =
		defaultOrigins.length > 0
			? defaultOrigins
			: WP_CORE_FALLBACK_DEFAULTS;

	const groups = [];
	if ( themePalette.length > 0 ) {
		groups.push( {
			name: __( 'Theme', 'elementary-blocks' ),
			colors: themePalette,
		} );
	}
	if ( defaultPalette.length > 0 ) {
		groups.push( {
			name: __( 'Default', 'elementary-blocks' ),
			colors: defaultPalette,
		} );
	}
	if ( customPalette.length > 0 ) {
		groups.push( {
			name: __( 'Custom', 'elementary-blocks' ),
			colors: customPalette,
		} );
	}

	return groups;
}

/**
 * Two-way sync hook with Gutenberg's Desktop / Tablet / Mobile preview switcher.
 */
export function usePreviewDevice() {
	const registry = useRegistry();

	const activeDevice = useSelect( ( select ) => {
		let current = 'Desktop';
		const editorStore = select( 'core/editor' );

		if ( editorStore && typeof editorStore.getDeviceType === 'function' ) {
			current = editorStore.getDeviceType() || 'Desktop';
		} else {
			const editPost = select( 'core/edit-post' );
			const editSite = select( 'core/edit-site' );
			if (
				editPost &&
				typeof editPost.__experimentalGetPreviewDeviceType ===
					'function'
			) {
				current =
					editPost.__experimentalGetPreviewDeviceType() || 'Desktop';
			} else if (
				editSite &&
				typeof editSite.__experimentalGetPreviewDeviceType ===
					'function'
			) {
				current =
					editSite.__experimentalGetPreviewDeviceType() || 'Desktop';
			}
		}

		return [ 'Desktop', 'Tablet', 'Mobile' ].includes( current )
			? current
			: 'Desktop';
	}, [] );

	const setPreviewDevice = useCallback(
		( nextDevice ) => {
			const normalized =
				nextDevice === 'tablet' || nextDevice === 'Tablet'
					? 'Tablet'
					: nextDevice === 'mobile' || nextDevice === 'Mobile'
					? 'Mobile'
					: 'Desktop';

			const editorDispatch = registry.dispatch( 'core/editor' );
			if (
				editorDispatch &&
				typeof editorDispatch.setDeviceType === 'function'
			) {
				editorDispatch.setDeviceType( normalized );
				return;
			}
			const editPostDispatch = registry.dispatch( 'core/edit-post' );
			if (
				editPostDispatch &&
				typeof editPostDispatch.__experimentalSetPreviewDeviceType ===
					'function'
			) {
				editPostDispatch.__experimentalSetPreviewDeviceType(
					normalized
				);
				return;
			}
			const editSiteDispatch = registry.dispatch( 'core/edit-site' );
			if (
				editSiteDispatch &&
				typeof editSiteDispatch.__experimentalSetPreviewDeviceType ===
					'function'
			) {
				editSiteDispatch.__experimentalSetPreviewDeviceType(
					normalized
				);
			}
		},
		[ registry ]
	);

	return {
		activeDevice,
		deviceLower: activeDevice.toLowerCase(),
		setPreviewDevice,
	};
}

/**
 * Returns multi-origin FSE color palettes from the active Block Editor store.
 */
export function useEditorColorPalettes() {
	const settings = useSelect(
		( select ) => select( 'core/block-editor' )?.getSettings?.() || {},
		[]
	);

	return useMemo( () => buildEditorColorPalettes( settings ), [ settings ] );
}

/**
 * Extracts installed WP Font Library, theme.json presets and clean system font stacks.
 */
export function useFontLibraryOptions() {
	const settings = useSelect(
		( select ) => select( 'core/block-editor' )?.getSettings?.() || {},
		[]
	);

	return useMemo( () => {
		const rawFamilies =
			settings?.typography?.fontFamilies ||
			settings?.__experimentalFeatures?.typography?.fontFamilies ||
			{};

		const options = [
			{
				label: __(
					'Inherit (Site / Theme Default)',
					'elementary-blocks'
				),
				value: '',
			},
		];
		const seenSlugs = new Set();

		[ 'theme', 'custom', 'default' ].forEach( ( origin ) => {
			const list = Array.isArray( rawFamilies[ origin ] )
				? rawFamilies[ origin ]
				: [];
			list.forEach( ( font ) => {
				if ( ! font || ! font.slug ) {
					return;
				}
				const slug = String( font.slug )
					.trim()
					.replace( /[^a-zA-Z0-9_-]/g, '' );
				if ( ! slug || seenSlugs.has( slug ) ) {
					return;
				}
				seenSlugs.add( slug );
				options.push( {
					label: font.name || slug,
					value: `var(--wp--preset--font-family--${ slug })`,
				} );
			} );
		} );

		options.push(
			{
				label: __( 'System Sans-Serif', 'elementary-blocks' ),
				value: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
			},
			{
				label: __( 'System Serif', 'elementary-blocks' ),
				value: 'Georgia, Cambria, Times New Roman, Times, serif',
			},
			{
				label: __( 'System Monospace', 'elementary-blocks' ),
				value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
			}
		);

		return options;
	}, [ settings ] );
}

/**
 * Maps an Elementary shadow preset key ('none', 'sm', 'md', 'lg') to a CSS box-shadow string for editor previews.
 *
 * @param {string|undefined} preset Shadow preset key.
 * @return {string} CSS box-shadow value.
 */
export function resolveShadowPresetCss( preset ) {
	switch ( preset ) {
		case 'sm':
			return '0 2px 6px rgba(15, 23, 42, 0.07)';
		case 'md':
			return '0 10px 24px -4px rgba(15, 23, 42, 0.12)';
		case 'lg':
			return '0 20px 38px -8px rgba(15, 23, 42, 0.18)';
		default:
			return 'none';
	}
}

/**
 * Computes responsive width CSS variables and custom-width flag for editor previews.
 *
 * @param {Object} attributes Block attributes.
 * @param {number} min        Minimum allowed percentage.
 * @return {Object} Width class and CSS custom properties.
 */
export function buildWidthVars( attributes, min = 10 ) {
	const clamp = ( val ) => {
		const num = Number( val );
		if ( Number.isNaN( num ) || num <= 0 ) {
			return 100;
		}
		return Math.max( min, Math.min( 100, Math.round( num ) ) );
	};

	const wD = clamp( attributes.widthDesktop ?? 100 );
	const wT = clamp( attributes.widthTablet ?? 100 );
	const wM = clamp( attributes.widthMobile ?? 100 );
	const hasCustomWidth = wD < 100 || wT < 100 || wM < 100;

	return {
		hasCustomWidth,
		widthClass: hasCustomWidth ? 'eb-has-custom-width' : '',
		widthVars: {
			'--eb-width-d': `${ wD }%`,
			'--eb-width-t': `${ wT }%`,
			'--eb-width-m': `${ wM }%`,
			'--eb-w-scale-d': String( Number( ( wD / 100 ).toFixed( 2 ) ) ),
			'--eb-w-scale-t': String( Number( ( wT / 100 ).toFixed( 2 ) ) ),
			'--eb-w-scale-m': String( Number( ( wM / 100 ).toFixed( 2 ) ) ),
		},
	};
}

/**
 * Computes responsive container width class and CSS variables for blocks
 * supporting 'auto' shrink-wrap alongside 'full' and 'custom' D/T/M %.
 *
 * @param {Object} attributes Block attributes.
 * @param {number} min        Minimum allowed percentage.
 * @return {Object} Width mode, class and CSS custom properties.
 */
export function buildAutoWidthVars( attributes, min = 10 ) {
	const mode = attributes.widthMode || 'auto';

	if ( mode === 'auto' ) {
		return {
			widthMode: 'auto',
			widthClass: 'eb-width-auto',
			widthVars: {},
		};
	}

	if ( mode === 'full' ) {
		return {
			widthMode: 'full',
			widthClass: 'eb-width-full',
			widthVars: {},
		};
	}

	const clamp = ( val ) => {
		const num = Number( val );
		if ( Number.isNaN( num ) || num <= 0 ) {
			return 100;
		}
		return Math.max( min, Math.min( 100, Math.round( num ) ) );
	};

	const wD = clamp( attributes.widthDesktop ?? 100 );
	const wT = clamp( attributes.widthTablet ?? 100 );
	const wM = clamp( attributes.widthMobile ?? 100 );

	return {
		widthMode: 'custom',
		widthClass: 'eb-has-custom-width',
		widthVars: {
			'--eb-width-d': `${ wD }%`,
			'--eb-width-t': `${ wT }%`,
			'--eb-width-m': `${ wM }%`,
		},
	};
}