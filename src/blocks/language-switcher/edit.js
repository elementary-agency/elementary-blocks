import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToggleControl,
	RangeControl,
	TextControl,
	Button,
	Notice,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import { BLOCK_ICONS } from '../../shared/icons';
import { getLocalFlagUrl } from '../../shared/flags-data';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useFontLibraryOptions,
	buildAutoWidthVars,
	resolveEditorContextColor,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
	ThemeColorControl,
	FlagPickerControl,
} from '../../shared/components';

const BUTTON_SHADOWS = {
	none: 'none',
	sm: '0 1px 3px rgba(15, 23, 42, 0.08)',
	md: '0 4px 12px rgba(15, 23, 42, 0.12)',
	lg: '0 10px 24px rgba(15, 23, 42, 0.16)',
};

const DROPDOWN_SHADOWS = {
	none: 'none',
	sm: '0 4px 12px rgba(15, 23, 42, 0.08)',
	md: '0 10px 28px -4px rgba(15, 23, 42, 0.14)',
	lg: '0 18px 40px -6px rgba(15, 23, 42, 0.20)',
	xl: '0 24px 54px -10px rgba(15, 23, 42, 0.26)',
};

const MODE_OPTIONS = [
	{
		label: __( 'Dropdown Menu', 'elementary-blocks' ),
		value: 'dropdown',
	},
	{
		label: __( 'Single Button (Target Language)', 'elementary-blocks' ),
		value: 'button',
	},
	{
		label: __( 'Inline List (Side by Side)', 'elementary-blocks' ),
		value: 'inline',
	},
];

const ALIGN_OPTIONS = [
	{ label: __( 'Left', 'elementary-blocks' ), value: 'left' },
	{ label: __( 'Center', 'elementary-blocks' ), value: 'center' },
	{ label: __( 'Right', 'elementary-blocks' ), value: 'right' },
];

const WEIGHT_OPTIONS = [
	{
		label: __( 'Inherit from Header / Theme', 'elementary-blocks' ),
		value: '',
	},
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra-Bold)', value: '800' },
];

function parseOverridesEditor( raw ) {
	if ( ! raw || typeof raw !== 'string' ) {
		return {};
	}
	const map = {};
	raw.split( /[,;\n]+/ ).forEach( ( pair ) => {
		const parts = pair.trim().split( /[:=]/ );
		if ( parts.length === 2 ) {
			const k = parts[ 0 ].trim().toLowerCase();
			const v = parts[ 1 ].trim().toLowerCase();
			if ( k && v ) {
				map[ k ] = v;
			}
		}
	} );
	return map;
}

export default function Edit( { attributes, setAttributes, context } ) {
	const {
		sourceMode,
		items,
		hideCurrent,
		pllHideUntranslated,
		pllForceHome,
		pllHideEmpty,
		englishFlag,
		flagOverrides,
		modeDesktop,
		modeTablet,
		modeMobile,
		alignDesktop,
		alignTablet,
		alignMobile,
		labelFormat,
		showFlag,
		flagPosition,
		flagShape,
		flagSize,
		itemGap,
		showGlobeFallback,
		dropdownOpenOnHover,
		showChevron,
		chevronSize,
		chevronStrokeWidth,
		dropdownAlign,
		dropdownOffset,
		dropdownMinWidth,
		inlineGap,
		inlineSeparator,
		inlineSeparatorColor,
		fontFamily,
		fontSize,
		fontWeight,
		fontStyle,
		lineHeight,
		letterSpacing,
		textTransform,
		dropdownFontSize,
		dropdownFontWeight,
		btnPaddingY,
		btnPaddingX,
		btnBorderWidth,
		btnBorderRadius,
		btnShadow,
		btnTextColor,
		btnBgColor,
		btnBorderColor,
		btnHoverTextColor,
		btnHoverBgColor,
		btnHoverBorderColor,
		inlineActiveTextColor,
		inlineActiveBgColor,
		inlineActiveBorderColor,
		adaptMobileDrawer,
		drawerTextColor,
		drawerBgColor,
		drawerBorderColor,
		dropdownPadding,
		dropdownItemPaddingY,
		dropdownItemPaddingX,
		dropdownItemGap,
		dropdownBorderWidth,
		dropdownBorderRadius,
		dropdownItemRadius,
		dropdownShadow,
		dropdownBgColor,
		dropdownBorderColor,
		dropdownTextColor,
		dropdownHoverTextColor,
		dropdownHoverBgColor,
		dropdownActiveTextColor,
		dropdownActiveBgColor,
		ariaLabel,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const colorPalettes = useEditorColorPalettes();
	const fontFamilies = useFontLibraryOptions();
	const { widthClass, widthVars } = buildAutoWidthVars( attributes, 10 );

	const initialConfig =
		( typeof window !== 'undefined' &&
			window.elementaryBlocksLangConfig ) ||
		{};

	const [ pllContext, setPllContext ] = useState( {
		loaded: false,
		polylangActive: Boolean( initialConfig.polylangActive ),
		flagsBaseUrl: initialConfig.flagsBaseUrl || '',
		languages: [],
	} );

	const [ previewDropdownOpen, setPreviewDropdownOpen ] = useState( false );
	const [ btnStateTab, setBtnStateTab ] = useState( 'normal' );
	const [ ddStateTab, setDdStateTab ] = useState( 'normal' );

	useEffect( () => {
		let isMounted = true;
		apiFetch( { path: '/elementary-blocks/v1/language-context' } )
			.then( ( res ) => {
				if ( isMounted && res && typeof res === 'object' ) {
					setPllContext( {
						loaded: true,
						polylangActive: Boolean( res.polylangActive ),
						flagsBaseUrl:
							res.flagsBaseUrl ||
							initialConfig.flagsBaseUrl ||
							'',
						languages: Array.isArray( res.languages )
							? res.languages
							: [],
					} );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setPllContext( ( prev ) => ( { ...prev, loaded: true } ) );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ initialConfig.flagsBaseUrl ] );

	const safeManualItems = useMemo( () => {
		if ( ! Array.isArray( items ) ) {
			return [];
		}
		return items.map( ( it, idx ) => ( {
			code: it?.code ?? '',
			label: it?.label ?? '',
			url: it?.url ?? '',
			flagCode: it?.flagCode ?? '',
			customFlagId: Number( it?.customFlagId ) || 0,
			customFlagUrl: it?.customFlagUrl ?? '',
			isCurrent: Boolean( it?.isCurrent ),
			openInNewTab: Boolean( it?.openInNewTab ),
			_idx: idx,
		} ) );
	}, [ items ] );

	const updateManualItem = ( index, patch ) => {
		const next = safeManualItems.map( ( item, idx ) => {
			const clean = { ...item };
			delete clean._idx;
			if ( idx === index ) {
				return { ...clean, ...patch };
			}
			if ( patch.isCurrent === true ) {
				return { ...clean, isCurrent: false };
			}
			return clean;
		} );
		setAttributes( { items: next } );
	};

	const addManualItem = () => {
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		clean.push( {
			code: 'DE',
			label: 'Deutsch',
			url: '/de/',
			flagCode: 'de',
			customFlagId: 0,
			customFlagUrl: '',
			isCurrent: clean.length === 0,
			openInNewTab: false,
		} );
		setAttributes( { items: clean } );
	};

	const removeManualItem = ( index ) => {
		if ( safeManualItems.length <= 1 ) {
			return;
		}
		const clean = safeManualItems
			.filter( ( _, idx ) => idx !== index )
			.map( ( { _idx, ...rest } ) => rest );
		setAttributes( { items: clean } );
	};

	const moveManualItem = ( index, direction ) => {
		const target = index + direction;
		if ( target < 0 || target >= safeManualItems.length ) {
			return;
		}
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		const temp = clean[ index ];
		clean[ index ] = clean[ target ];
		clean[ target ] = temp;
		setAttributes( { items: clean } );
	};

	const previewAllItems = useMemo( () => {
		if ( sourceMode === 'polylang' ) {
			const overridesMap = parseOverridesEditor( flagOverrides );
			const baseList =
				pllContext.languages.length > 0
					? pllContext.languages
					: [
							{
								slug: 'tr',
								code: 'TR',
								label: 'Türkçe',
								url: '#',
								flagCode: 'tr',
								isCurrent: true,
							},
							{
								slug: 'en',
								code: 'EN',
								label: 'English',
								url: '#',
								flagCode: englishFlag === 'gb' ? 'gb' : 'us',
								isCurrent: false,
							},
					  ];

			return baseList.map( ( lang ) => {
				const slug = String( lang.slug || lang.code || '' )
					.trim()
					.toLowerCase();
				let resolvedFlag = lang.flagCode || slug;
				if (
					slug === 'en' &&
					( englishFlag === 'us' || englishFlag === 'gb' )
				) {
					resolvedFlag = englishFlag;
				}
				if ( slug && overridesMap[ slug ] ) {
					resolvedFlag = overridesMap[ slug ];
				}
				return {
					...lang,
					flagCode: resolvedFlag,
				};
			} );
		}

		return safeManualItems.filter(
			( it ) =>
				String( it.code ).trim() !== '' ||
				String( it.label ).trim() !== ''
		);
	}, [
		sourceMode,
		pllContext.languages,
		englishFlag,
		flagOverrides,
		safeManualItems,
	] );

	const { currentItem, dropdownItems, inlineItems, buttonTarget } =
		useMemo( () => {
			if ( previewAllItems.length === 0 ) {
				return {
					currentItem: null,
					dropdownItems: [],
					inlineItems: [],
					buttonTarget: null,
				};
			}

			let curr = null;
			const others = [];
			previewAllItems.forEach( ( it ) => {
				if ( ! curr && it.isCurrent ) {
					curr = it;
				} else {
					others.push( it );
				}
			} );

			if ( ! curr ) {
				curr = previewAllItems[ 0 ];
				others.splice( 0, others.length, ...previewAllItems.slice( 1 ) );
			}

			let btnTarget = null;
			if ( others.length > 0 ) {
				btnTarget = others[ 0 ];
			} else if (
				previewAllItems.length === 1 &&
				( ! previewAllItems[ 0 ].isCurrent || ! hideCurrent )
			) {
				btnTarget = previewAllItems[ 0 ];
			}

			return {
				currentItem: curr,
				dropdownItems: hideCurrent ? others : previewAllItems,
				inlineItems: hideCurrent ? others : previewAllItems,
				buttonTarget: btnTarget,
			};
		}, [ previewAllItems, hideCurrent ] );

	const activeMode = attributes[ `mode${ activeDevice }` ] || 'dropdown';
	const activeAlign = attributes[ `align${ activeDevice }` ] || 'right';

	const anyDropdown =
		modeDesktop === 'dropdown' ||
		modeTablet === 'dropdown' ||
		modeMobile === 'dropdown';
	const anyInline =
		modeDesktop === 'inline' ||
		modeTablet === 'inline' ||
		modeMobile === 'inline';

	const isSquareFlag = flagShape === 'circle' || flagShape === 'square';
	const normalizedFontSize =
		fontSize && /^\d+(\.\d+)?$/.test( fontSize.trim() )
			? `${ fontSize.trim() }px`
			: fontSize;
	const normalizedDdFontSize =
		dropdownFontSize && /^\d+(\.\d+)?$/.test( dropdownFontSize.trim() )
			? `${ dropdownFontSize.trim() }px`
			: dropdownFontSize;

	const navOverlayBg = resolveEditorContextColor(
		context?.overlayBackgroundColor,
		context?.customOverlayBackgroundColor
	);
	const navOverlayText = resolveEditorContextColor(
		context?.overlayTextColor,
		context?.customOverlayTextColor
	);

	const styleVars = {
		...widthVars,
		'--eb-lang-flag-w': `${ flagSize }px`,
		'--eb-lang-flag-h': isSquareFlag
			? `${ flagSize }px`
			: `${ Math.round( flagSize * 0.75 ) }px`,
		'--eb-lang-item-gap': `${ itemGap }px`,
		'--eb-lang-chev-size': `${ chevronSize }px`,
		'--eb-lang-inline-gap': `${ inlineGap }px`,
		'--eb-lang-btn-py': `${ btnPaddingY }px`,
		'--eb-lang-btn-px': `${ btnPaddingX }px`,
		'--eb-lang-btn-bw': `${ btnBorderWidth }px`,
		'--eb-lang-btn-radius': `${ btnBorderRadius }px`,
		'--eb-lang-dd-offset': `${ dropdownOffset }px`,
		'--eb-lang-dd-min-w': `${ dropdownMinWidth }px`,
		'--eb-lang-dd-pad': `${ dropdownPadding }px`,
		'--eb-lang-dd-item-py': `${ dropdownItemPaddingY }px`,
		'--eb-lang-dd-item-px': `${ dropdownItemPaddingX }px`,
		'--eb-lang-dd-item-gap': `${ dropdownItemGap }px`,
		'--eb-lang-dd-bw': `${ dropdownBorderWidth }px`,
		'--eb-lang-dd-radius': `${ dropdownBorderRadius }px`,
		'--eb-lang-dd-item-radius': `${ dropdownItemRadius }px`,
		'--eb-lang-dd-shadow':
			DROPDOWN_SHADOWS[ dropdownShadow ] || DROPDOWN_SHADOWS.md,
	};

	if ( navOverlayBg ) {
		styleVars[ '--eb-lang-nav-overlay-bg' ] = navOverlayBg;
	}
	if ( navOverlayText ) {
		styleVars[ '--eb-lang-nav-overlay-color' ] = navOverlayText;
	}

	if ( btnShadow && btnShadow !== 'none' && BUTTON_SHADOWS[ btnShadow ] ) {
		styleVars[ '--eb-lang-btn-shadow' ] = BUTTON_SHADOWS[ btnShadow ];
	}
	if ( fontFamily ) {
		styleVars[ '--eb-lang-ff' ] = fontFamily;
	}
	if ( normalizedFontSize ) {
		styleVars[ '--eb-lang-fs' ] = normalizedFontSize;
	}
	if ( fontWeight ) {
		styleVars[ '--eb-lang-fw' ] = fontWeight;
	}
	if ( fontStyle ) {
		styleVars[ '--eb-lang-fst' ] = fontStyle;
	}
	if ( lineHeight ) {
		styleVars[ '--eb-lang-lh' ] = lineHeight;
	}
	if ( letterSpacing ) {
		styleVars[ '--eb-lang-ls' ] = letterSpacing;
	}
	if ( textTransform ) {
		styleVars[ '--eb-lang-tt' ] = textTransform;
	}
	if ( normalizedDdFontSize ) {
		styleVars[ '--eb-lang-dd-fs' ] = normalizedDdFontSize;
	}
	if ( dropdownFontWeight ) {
		styleVars[ '--eb-lang-dd-fw' ] = dropdownFontWeight;
	}

	const colorPairs = [
		[ 'btnTextColor', '--eb-lang-btn-color' ],
		[ 'btnBgColor', '--eb-lang-btn-bg' ],
		[ 'btnBorderColor', '--eb-lang-btn-border' ],
		[ 'btnHoverTextColor', '--eb-lang-btn-hover-color' ],
		[ 'btnHoverBgColor', '--eb-lang-btn-hover-bg' ],
		[ 'btnHoverBorderColor', '--eb-lang-btn-hover-border' ],
		[ 'inlineActiveTextColor', '--eb-lang-inline-active-color' ],
		[ 'inlineActiveBgColor', '--eb-lang-inline-active-bg' ],
		[ 'inlineActiveBorderColor', '--eb-lang-inline-active-border' ],
		[ 'inlineSeparatorColor', '--eb-lang-sep-color' ],
		[ 'drawerTextColor', '--eb-lang-drawer-color' ],
		[ 'drawerBgColor', '--eb-lang-drawer-bg' ],
		[ 'drawerBorderColor', '--eb-lang-drawer-border' ],
		[ 'dropdownBgColor', '--eb-lang-dd-bg' ],
		[ 'dropdownBorderColor', '--eb-lang-dd-border' ],
		[ 'dropdownTextColor', '--eb-lang-dd-color' ],
		[ 'dropdownHoverTextColor', '--eb-lang-dd-hover-color' ],
		[ 'dropdownHoverBgColor', '--eb-lang-dd-hover-bg' ],
		[ 'dropdownActiveTextColor', '--eb-lang-dd-active-color' ],
		[ 'dropdownActiveBgColor', '--eb-lang-dd-active-bg' ],
	];
	colorPairs.forEach( ( [ key, cssVar ] ) => {
		if ( attributes[ key ] ) {
			styleVars[ cssVar ] = attributes[ key ];
		}
	} );

	const rootClasses = [
		'eb-lang',
		'eb-editor-root',
		'eb-lang--editor',
		widthClass,
		adaptMobileDrawer ? 'eb-lang--adapt-drawer' : '',
		`eb-lang--editor-align-${ activeAlign }`,
		`eb-lang--flag-${ flagShape }`,
		`eb-lang--dd-${ dropdownAlign }`,
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const renderFlagOrGlobe = ( item, useGlobe = false ) => {
		if ( useGlobe ) {
			return (
				<span className="eb-lang__globe" aria-hidden="true">
					{ BLOCK_ICONS.globe }
				</span>
			);
		}
		if ( ! showFlag || ! item ) {
			return null;
		}
		if ( item.customFlagUrl ) {
			return (
				<span className="eb-lang__flag" aria-hidden="true">
					<img
						src={ item.customFlagUrl }
						alt=""
						className="eb-lang__flag-img"
					/>
				</span>
			);
		}
		const svgUrl = getLocalFlagUrl(
			item.flagCode,
			flagShape,
			pllContext.flagsBaseUrl
		);
		if ( ! svgUrl ) {
			return null;
		}
		return (
			<span className="eb-lang__flag" aria-hidden="true">
				<img src={ svgUrl } alt="" className="eb-lang__flag-img" />
			</span>
		);
	};

	const renderItemInner = ( item, useGlobe = false ) => {
		if ( ! item ) {
			return null;
		}
		const iconNode = renderFlagOrGlobe( item, useGlobe );
		let textVal = '';
		if ( labelFormat === 'full' ) {
			textVal = item.label || item.code;
		} else if ( labelFormat === 'code' ) {
			textVal = item.code || item.label;
		}
		if ( ! textVal && ! iconNode ) {
			textVal = item.code || item.label || 'LANG';
		}
		const textNode = textVal ? (
			<span className="eb-lang__text">{ textVal }</span>
		) : null;

		return flagPosition === 'right' ? (
			<>
				{ textNode }
				{ iconNode }
			</>
		) : (
			<>
				{ iconNode }
				{ textNode }
			</>
		);
	};

	const sepCharMap = {
		none: '',
		pipe: '|',
		slash: '/',
		dot: '·',
	};
	const sepChar = sepCharMap[ inlineSeparator ] || '';

	const modeShortLabel = ( m ) =>
		m === 'dropdown'
			? __( 'Dropdown', 'elementary-blocks' )
			: m === 'button'
			? __( 'Button', 'elementary-blocks' )
			: __( 'Inline', 'elementary-blocks' );

	const btnStateOptions = useMemo( () => {
		const opts = [
			{ label: __( 'Normal', 'elementary-blocks' ), value: 'normal' },
			{ label: __( 'Hover', 'elementary-blocks' ), value: 'hover' },
		];
		if ( anyInline ) {
			opts.push( {
				label: __( 'Active', 'elementary-blocks' ),
				value: 'active',
			} );
		}
		opts.push( {
			label: __( 'Drawer', 'elementary-blocks' ),
			value: 'drawer',
		} );
		return opts;
	}, [ anyInline ] );

	return (
		<>
			{ activeMode === 'dropdown' && (
				<BlockControls>
					<ToolbarGroup>
						<ToolbarButton
							isPressed={ previewDropdownOpen }
							onClick={ () =>
								setPreviewDropdownOpen( ( prev ) => ! prev )
							}
						>
							{ previewDropdownOpen
								? __(
										'Close Menu Preview',
										'elementary-blocks'
								  )
								: __(
										'Preview Menu Open',
										'elementary-blocks'
								  ) }
						</ToolbarButton>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __(
						'Language Source & Items',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Data Source', 'elementary-blocks' ) }
						value={ sourceMode }
						options={ [
							{
								label: __(
									'Manual Links (Standalone)',
									'elementary-blocks'
								),
								value: 'manual',
							},
							{
								label: __(
									'Polylang (Automatic Sync)',
									'elementary-blocks'
								),
								value: 'polylang',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { sourceMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Hide Active / Current Language',
								'elementary-blocks'
							) }
							help={ __(
								'Hides the active language from the dropdown/inline list, or turns a 2-language setup into a single direct switch button.',
								'elementary-blocks'
							) }
							checked={ Boolean( hideCurrent ) }
							onChange={ ( val ) =>
								setAttributes( { hideCurrent: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<hr className="eb-divider" />

					{ sourceMode === 'polylang' ? (
						<div className="eb-lang-polylang-settings">
							{ pllContext.polylangActive ? (
								<Notice
									status="success"
									isDismissible={ false }
									className="eb-lang-editor-notice"
								>
									{ pllContext.languages.length > 0
										? sprintf(
												/* translators: %s: Comma-separated detected Polylang languages. */
												__(
													'Polylang detected (%s). Page translations link automatically.',
													'elementary-blocks'
												),
												pllContext.languages
													.map( ( l ) => l.code )
													.join( ' · ' )
										  )
										: __(
												'Polylang is active. Add languages under Languages → Languages.',
												'elementary-blocks'
										  ) }
								</Notice>
							) : (
								<Notice
									status="warning"
									isDismissible={ false }
									className="eb-lang-editor-notice"
								>
									{ __(
										'Polylang is not active on this site. Showing sample TR / EN preview in the editor; block outputs nothing on the frontend until Polylang is activated or switched to Manual Links.',
										'elementary-blocks'
									) }
								</Notice>
							) }

							<SelectControl
								label={ __(
									'English Flag Style',
									'elementary-blocks'
								) }
								value={ englishFlag }
								options={ [
									{
										label: __(
											'United States (US)',
											'elementary-blocks'
										),
										value: 'us',
									},
									{
										label: __(
											'United Kingdom (GB)',
											'elementary-blocks'
										),
										value: 'gb',
									},
									{
										label: __(
											'Auto (Match Polylang Locale)',
											'elementary-blocks'
										),
										value: 'auto',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { englishFlag: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Flag Overrides (Optional)',
										'elementary-blocks'
									) }
									help={ __(
										'Map language slugs to bundled flag codes, e.g. en:us, ar:ae, pt:br',
										'elementary-blocks'
									) }
									placeholder="en:us, ar:ae"
									value={ flagOverrides }
									onChange={ ( val ) =>
										setAttributes( { flagOverrides: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<ToggleControl
									label={ __(
										'Link to Homepage if Untranslated',
										'elementary-blocks'
									) }
									checked={ Boolean( pllForceHome ) }
									onChange={ ( val ) =>
										setAttributes( { pllForceHome: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages Missing Translation',
										'elementary-blocks'
									) }
									checked={ Boolean( pllHideUntranslated ) }
									onChange={ ( val ) =>
										setAttributes( {
											pllHideUntranslated: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages with No Published Posts',
										'elementary-blocks'
									) }
									checked={ Boolean( pllHideEmpty ) }
									onChange={ ( val ) =>
										setAttributes( { pllHideEmpty: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>
						</div>
					) : (
						<div className="eb-lang-manual-list">
							{ safeManualItems.map( ( item, idx ) => (
								<div key={ idx } className="eb-lang-manual-card">
									<div className="eb-lang-manual-card__header">
										<span className="eb-lang-manual-card__badge">
											{ item.code || `#${ idx + 1 }` }
											{ item.isCurrent
												? ` · ${ __(
														'Active',
														'elementary-blocks'
												  ) }`
												: '' }
										</span>
										<div className="eb-lang-manual-card__actions">
											<button
												type="button"
												className="eb-lang-mini-btn"
												disabled={ idx === 0 }
												onClick={ () =>
													moveManualItem( idx, -1 )
												}
												aria-label={ __(
													'Move up',
													'elementary-blocks'
												) }
											>
												↑
											</button>
											<button
												type="button"
												className="eb-lang-mini-btn"
												disabled={
													idx ===
													safeManualItems.length - 1
												}
												onClick={ () =>
													moveManualItem( idx, 1 )
												}
												aria-label={ __(
													'Move down',
													'elementary-blocks'
												) }
											>
												↓
											</button>
											<button
												type="button"
												className="eb-lang-mini-btn is-danger"
												disabled={
													safeManualItems.length <= 1
												}
												onClick={ () =>
													removeManualItem( idx )
												}
												aria-label={ __(
													'Remove language',
													'elementary-blocks'
												) }
											>
												×
											</button>
										</div>
									</div>

									<div className="eb-lang-manual-card__row-2">
										<TextControl
											label={ __(
												'Code',
												'elementary-blocks'
											) }
											value={ item.code }
											placeholder="EN"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													code: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
										<TextControl
											label={ __(
												'Label',
												'elementary-blocks'
											) }
											value={ item.label }
											placeholder="English"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													label: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									<TextControl
										label={ __(
											'Target URL',
											'elementary-blocks'
										) }
										value={ item.url }
										placeholder="/en/"
										onChange={ ( val ) =>
											updateManualItem( idx, {
												url: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>

									<div className="eb-lang-manual-card__flag">
										<span className="eb-lang-manual-card__sublabel">
											{ __(
												'Flag Icon',
												'elementary-blocks'
											) }
										</span>
										<FlagPickerControl
											value={ item.flagCode }
											flagsBaseUrl={
												pllContext.flagsBaseUrl
											}
											onChange={ ( val ) =>
												updateManualItem( idx, {
													flagCode: val,
												} )
											}
										/>

										<MediaUploadCheck>
											<MediaUpload
												onSelect={ ( media ) =>
													updateManualItem( idx, {
														customFlagId:
															media?.id || 0,
														customFlagUrl:
															media?.sizes
																?.thumbnail
																?.url ||
															media?.url ||
															'',
													} )
												}
												allowedTypes={ [ 'image' ] }
												value={ item.customFlagId }
												render={ ( { open } ) => (
													<div className="eb-lang-custom-flag-bar">
														<Button
															variant="tertiary"
															size="small"
															onClick={ open }
														>
															{ item.customFlagId
																? __(
																		'Replace Custom Icon',
																		'elementary-blocks'
																  )
																: __(
																		'Upload Custom Icon',
																		'elementary-blocks'
																  ) }
														</Button>
														{ item.customFlagId >
															0 && (
															<Button
																variant="tertiary"
																size="small"
																isDestructive={
																	true
																}
																onClick={ () =>
																	updateManualItem(
																		idx,
																		{
																			customFlagId: 0,
																			customFlagUrl:
																				'',
																		}
																	)
																}
															>
																{ __(
																	'Clear',
																	'elementary-blocks'
																) }
															</Button>
														) }
													</div>
												) }
											/>
										</MediaUploadCheck>
									</div>

									<div className="eb-lang-manual-card__toggles">
										<ToggleControl
											label={ __(
												'Current Page Language',
												'elementary-blocks'
											) }
											checked={ item.isCurrent }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													isCurrent: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
										<ToggleControl
											label={ __(
												'Open in New Tab',
												'elementary-blocks'
											) }
											checked={ item.openInNewTab }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													openInNewTab: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
									</div>
								</div>
							) ) }

							<Button
								variant="secondary"
								onClick={ addManualItem }
								className="eb-lang-add-btn"
							>
								{ __( '+ Add Language', 'elementary-blocks' ) }
							</Button>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Responsive Mode & Layout',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={
							<ResponsiveLabel
								label={ __(
									'Display Mode',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeMode }
						options={ MODE_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( {
								[ `mode${ activeDevice }` ]: val,
							} )
						}
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'Current setup — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							modeShortLabel( modeDesktop ),
							modeShortLabel( modeTablet ),
							modeShortLabel( modeMobile )
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={
								<ResponsiveLabel
									label={ __(
										'Alignment',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeAlign }
							options={ ALIGN_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( {
									[ `align${ activeDevice }` ]: val,
								} )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="eb-divider" />

					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
						allowAutoMode={ true }
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Flag & Label Format', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Label Format', 'elementary-blocks' ) }
						value={ labelFormat }
						options={ [
							{
								label: __(
									'Full Name (English / Türkçe)',
									'elementary-blocks'
								),
								value: 'full',
							},
							{
								label: __(
									'Short Code (EN / TR)',
									'elementary-blocks'
								),
								value: 'code',
							},
							{
								label: __(
									'Flag Only (No Text)',
									'elementary-blocks'
								),
								value: 'none',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { labelFormat: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Show Country Flag',
								'elementary-blocks'
							) }
							checked={ Boolean( showFlag ) }
							onChange={ ( val ) =>
								setAttributes( { showFlag: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ anyDropdown && (
						<div style={ { marginTop: '10px' } }>
							<ToggleControl
								label={ __(
									'Use Globe Icon on Dropdown Trigger',
									'elementary-blocks'
								) }
								checked={ Boolean( showGlobeFallback ) }
								onChange={ ( val ) =>
									setAttributes( { showGlobeFallback: val } )
								}
								__nextHasNoMarginBottom={ true }
							/>
						</div>
					) }

					{ ( showFlag || showGlobeFallback ) && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Flag Shape',
										'elementary-blocks'
									) }
									value={ flagShape }
									options={ [
										{
											label: __(
												'Rounded Rectangle (4:3)',
												'elementary-blocks'
											),
											value: 'rounded',
										},
										{
											label: __(
												'Sharp Rectangle (4:3)',
												'elementary-blocks'
											),
											value: 'rect',
										},
										{
											label: __(
												'Circle (1:1)',
												'elementary-blocks'
											),
											value: 'circle',
										},
										{
											label: __(
												'Square (1:1)',
												'elementary-blocks'
											),
											value: 'square',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagShape: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Icon Position',
										'elementary-blocks'
									) }
									value={ flagPosition }
									options={ [
										{
											label: __(
												'Left of Text',
												'elementary-blocks'
											),
											value: 'left',
										},
										{
											label: __(
												'Right of Text',
												'elementary-blocks'
											),
											value: 'right',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagPosition: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Flag / Icon Size (px)',
										'elementary-blocks'
									) }
									value={ flagSize }
									min={ 12 }
									max={ 40 }
									onChange={ ( val ) =>
										setAttributes( { flagSize: val ?? 20 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Icon-to-Text Gap (px)',
										'elementary-blocks'
									) }
									value={ itemGap }
									min={ 2 }
									max={ 24 }
									onChange={ ( val ) =>
										setAttributes( { itemGap: val ?? 8 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				{ ( anyDropdown || anyInline ) && (
					<PanelBody
						title={ __(
							'Dropdown & Inline Behavior',
							'elementary-blocks'
						) }
						initialOpen={ false }
					>
						{ anyDropdown && (
							<>
								<ToggleControl
									label={ __(
										'Preview Dropdown Open in Editor',
										'elementary-blocks'
									) }
									checked={ previewDropdownOpen }
									onChange={ setPreviewDropdownOpen }
									__nextHasNoMarginBottom={ true }
								/>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Open Dropdown on Hover (Desktop)',
											'elementary-blocks'
										) }
										checked={ Boolean(
											dropdownOpenOnHover
										) }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOpenOnHover: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Show Chevron Arrow',
											'elementary-blocks'
										) }
										checked={ Boolean( showChevron ) }
										onChange={ ( val ) =>
											setAttributes( {
												showChevron: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								{ showChevron && (
									<>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Size (px)',
													'elementary-blocks'
												) }
												value={ chevronSize }
												min={ 10 }
												max={ 24 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronSize: val ?? 14,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Stroke Width',
													'elementary-blocks'
												) }
												value={ chevronStrokeWidth }
												min={ 1 }
												max={ 3.5 }
												step={ 0.25 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronStrokeWidth:
															val ?? 2,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
									</>
								) }

								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Dropdown Menu Alignment',
											'elementary-blocks'
										) }
										value={ dropdownAlign }
										options={ ALIGN_OPTIONS }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownAlign: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Top Offset (px)',
											'elementary-blocks'
										) }
										value={ dropdownOffset }
										min={ 0 }
										max={ 32 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOffset: val ?? 8,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Min Width (px)',
											'elementary-blocks'
										) }
										value={ dropdownMinWidth }
										min={ 80 }
										max={ 360 }
										step={ 5 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownMinWidth: val ?? 150,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }

						{ anyDropdown && anyInline && (
							<hr className="eb-divider" />
						) }

						{ anyInline && (
							<>
								<RangeControl
									label={ __(
										'Inline List Gap (px)',
										'elementary-blocks'
									) }
									value={ inlineGap }
									min={ 0 }
									max={ 32 }
									onChange={ ( val ) =>
										setAttributes( {
											inlineGap: val ?? 10,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Inline Separator',
											'elementary-blocks'
										) }
										value={ inlineSeparator }
										options={ [
											{
												label: __(
													'None',
													'elementary-blocks'
												),
												value: 'none',
											},
											{
												label: __(
													'Vertical Bar ( | )',
													'elementary-blocks'
												),
												value: 'pipe',
											},
											{
												label: __(
													'Slash ( / )',
													'elementary-blocks'
												),
												value: 'slash',
											},
											{
												label: __(
													'Middle Dot ( · )',
													'elementary-blocks'
												),
												value: 'dot',
											},
										] }
										onChange={ ( val ) =>
											setAttributes( {
												inlineSeparator: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }
					</PanelBody>
				) }

				<PanelBody
					title={ __( 'Accessibility', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __(
							'Accessible Switcher Label',
							'elementary-blocks'
						) }
						placeholder={ __(
							'Language switcher',
							'elementary-blocks'
						) }
						value={ ariaLabel }
						onChange={ ( val ) =>
							setAttributes( { ariaLabel: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Typography (WP Font Library)',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Font Family', 'elementary-blocks' ) }
						value={ fontFamily }
						options={ fontFamilies }
						onChange={ ( val ) =>
							setAttributes( { fontFamily: val } )
						}
						help={ __(
							'Reads installed theme.json & WP Font Library fonts with zero external requests.',
							'elementary-blocks'
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Font Size', 'elementary-blocks' ) }
							placeholder={ __(
								'Inherit (e.g. 15px)',
								'elementary-blocks'
							) }
							value={ fontSize }
							onChange={ ( val ) =>
								setAttributes( { fontSize: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Font Weight', 'elementary-blocks' ) }
							value={ fontWeight }
							options={ WEIGHT_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( { fontWeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Font Style', 'elementary-blocks' ) }
							value={ fontStyle }
							options={ [
								{
									label: __( 'Inherit', 'elementary-blocks' ),
									value: '',
								},
								{
									label: __( 'Normal', 'elementary-blocks' ),
									value: 'normal',
								},
								{
									label: __( 'Italic', 'elementary-blocks' ),
									value: 'italic',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { fontStyle: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Letter Case', 'elementary-blocks' ) }
							value={ textTransform }
							options={ [
								{
									label: __( 'Inherit', 'elementary-blocks' ),
									value: '',
								},
								{
									label: __( 'None', 'elementary-blocks' ),
									value: 'none',
								},
								{
									label: __(
										'UPPERCASE',
										'elementary-blocks'
									),
									value: 'uppercase',
								},
								{
									label: __(
										'lowercase',
										'elementary-blocks'
									),
									value: 'lowercase',
								},
								{
									label: __(
										'Capitalize',
										'elementary-blocks'
									),
									value: 'capitalize',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { textTransform: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Line Height', 'elementary-blocks' ) }
							placeholder="1.25"
							value={ lineHeight }
							onChange={ ( val ) =>
								setAttributes( { lineHeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<TextControl
							label={ __(
								'Letter Spacing',
								'elementary-blocks'
							) }
							placeholder="0px"
							value={ letterSpacing }
							onChange={ ( val ) =>
								setAttributes( { letterSpacing: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ anyDropdown && (
						<>
							<hr className="eb-divider" />
							<div className="eb-grid-2">
								<TextControl
									label={ __(
										'Dropdown Font Size',
										'elementary-blocks'
									) }
									placeholder={ __(
										'Inherit',
										'elementary-blocks'
									) }
									value={ dropdownFontSize }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontSize: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<SelectControl
									label={ __(
										'Dropdown Weight',
										'elementary-blocks'
									) }
									value={ dropdownFontWeight }
									options={ WEIGHT_OPTIONS }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontWeight: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Button, Trigger & Nav Color Sync',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __(
							'Vertical Padding (px)',
							'elementary-blocks'
						) }
						value={ btnPaddingY }
						min={ 0 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { btnPaddingY: val ?? 7 } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Horizontal Padding (px)',
								'elementary-blocks'
							) }
							value={ btnPaddingX }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { btnPaddingX: val ?? 12 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Border Width (px)',
								'elementary-blocks'
							) }
							value={ btnBorderWidth }
							min={ 0 }
							max={ 6 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderWidth: val ?? 0 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Border Radius (px)',
								'elementary-blocks'
							) }
							value={ btnBorderRadius }
							min={ 0 }
							max={ 50 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderRadius: val ?? 8 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Button Shadow', 'elementary-blocks' ) }
							value={ btnShadow }
							options={ [
								{
									label: __( 'None', 'elementary-blocks' ),
									value: 'none',
								},
								{
									label: __(
										'Subtle (SM)',
										'elementary-blocks'
									),
									value: 'sm',
								},
								{
									label: __(
										'Medium (MD)',
										'elementary-blocks'
									),
									value: 'md',
								},
								{
									label: __(
										'Large (LG)',
										'elementary-blocks'
									),
									value: 'lg',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { btnShadow: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<StateTabs
						value={ btnStateTab }
						onChange={ setBtnStateTab }
						ariaLabel={ __(
							'Button color state',
							'elementary-blocks'
						) }
						options={ btnStateOptions }
					/>

					<div className="eb-color-group">
						{ btnStateTab === 'normal' && (
							<>
								<ThemeColorControl
									label={ __(
										'Text Color',
										'elementary-blocks'
									) }
									value={ btnTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnTextColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Background',
										'elementary-blocks'
									) }
									value={ btnBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Border Color',
										'elementary-blocks'
									) }
									value={ btnBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBorderColor: val } )
									}
								/>
							</>
						) }

						{ btnStateTab === 'hover' && (
							<>
								<ThemeColorControl
									label={ __(
										'Hover Text Color',
										'elementary-blocks'
									) }
									value={ btnHoverTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Background',
										'elementary-blocks'
									) }
									value={ btnHoverBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Border Color',
										'elementary-blocks'
									) }
									value={ btnHoverBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ btnStateTab === 'active' && anyInline && (
							<>
								<ThemeColorControl
									label={ __(
										'Active Text (Inline)',
										'elementary-blocks'
									) }
									value={ inlineActiveTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Background',
										'elementary-blocks'
									) }
									value={ inlineActiveBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Border',
										'elementary-blocks'
									) }
									value={ inlineActiveBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ btnStateTab === 'drawer' && (
							<>
								<ToggleControl
									label={ __(
										'Adapt Inside Mobile Nav Drawer',
										'elementary-blocks'
									) }
									help={ __(
										'Automatically adapts button colors to the open core/navigation mobile overlay so light header buttons stay legible on light drawers.',
										'elementary-blocks'
									) }
									checked={ Boolean( adaptMobileDrawer ) }
									onChange={ ( val ) =>
										setAttributes( {
											adaptMobileDrawer: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
								/>
								{ adaptMobileDrawer && (
									<>
										<ThemeColorControl
											label={ __(
												'Drawer Text',
												'elementary-blocks'
											) }
											value={ drawerTextColor }
											defaultValue=""
											palettes={ colorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													drawerTextColor: val,
												} )
											}
										/>
										<ThemeColorControl
											label={ __(
												'Drawer Background',
												'elementary-blocks'
											) }
											value={ drawerBgColor }
											defaultValue=""
											palettes={ colorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													drawerBgColor: val,
												} )
											}
										/>
										<ThemeColorControl
											label={ __(
												'Drawer Border',
												'elementary-blocks'
											) }
											value={ drawerBorderColor }
											defaultValue=""
											palettes={ colorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													drawerBorderColor: val,
												} )
											}
										/>
									</>
								) }
							</>
						) }

						{ anyInline && inlineSeparator !== 'none' && (
							<ThemeColorControl
								label={ __(
									'Separator Color',
									'elementary-blocks'
								) }
								value={ inlineSeparatorColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										inlineSeparatorColor: val,
									} )
								}
							/>
						) }
					</div>
				</PanelBody>

				{ anyDropdown && (
					<PanelBody
						title={ __(
							'Dropdown Menu Styling',
							'elementary-blocks'
						) }
						initialOpen={ false }
					>
						<ToggleControl
							label={ __(
								'Keep Dropdown Open on Canvas',
								'elementary-blocks'
							) }
							checked={ previewDropdownOpen }
							onChange={ setPreviewDropdownOpen }
							__nextHasNoMarginBottom={ true }
						/>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Inner Padding (px)',
									'elementary-blocks'
								) }
								value={ dropdownPadding }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownPadding: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Vertical Padding (px)',
									'elementary-blocks'
								) }
								value={ dropdownItemPaddingY }
								min={ 2 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingY: val ?? 8,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Horizontal Padding (px)',
									'elementary-blocks'
								) }
								value={ dropdownItemPaddingX }
								min={ 4 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingX: val ?? 12,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Gap Between Items (px)',
									'elementary-blocks'
								) }
								value={ dropdownItemGap }
								min={ 0 }
								max={ 16 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemGap: val ?? 2,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Width (px)',
									'elementary-blocks'
								) }
								value={ dropdownBorderWidth }
								min={ 0 }
								max={ 6 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderWidth: val ?? 1,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Radius (px)',
									'elementary-blocks'
								) }
								value={ dropdownBorderRadius }
								min={ 0 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderRadius: val ?? 10,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Border Radius (px)',
									'elementary-blocks'
								) }
								value={ dropdownItemRadius }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemRadius: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<SelectControl
								label={ __(
									'Dropdown Box Shadow',
									'elementary-blocks'
								) }
								value={ dropdownShadow }
								options={ [
									{
										label: __(
											'None',
											'elementary-blocks'
										),
										value: 'none',
									},
									{
										label: __(
											'Subtle (SM)',
											'elementary-blocks'
										),
										value: 'sm',
									},
									{
										label: __(
											'Medium (MD)',
											'elementary-blocks'
										),
										value: 'md',
									},
									{
										label: __(
											'Large (LG)',
											'elementary-blocks'
										),
										value: 'lg',
									},
									{
										label: __(
											'Extra Large (XL)',
											'elementary-blocks'
										),
										value: 'xl',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { dropdownShadow: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<hr className="eb-divider" />

						<div className="eb-color-group">
							<ThemeColorControl
								label={ __(
									'Menu Box Background',
									'elementary-blocks'
								) }
								value={ dropdownBgColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( { dropdownBgColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Menu Box Border',
									'elementary-blocks'
								) }
								value={ dropdownBorderColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderColor: val,
									} )
								}
							/>
						</div>

						<StateTabs
							value={ ddStateTab }
							onChange={ setDdStateTab }
							ariaLabel={ __(
								'Dropdown item color state',
								'elementary-blocks'
							) }
							options={ [
								{
									label: __( 'Normal', 'elementary-blocks' ),
									value: 'normal',
								},
								{
									label: __( 'Hover', 'elementary-blocks' ),
									value: 'hover',
								},
								{
									label: __( 'Active', 'elementary-blocks' ),
									value: 'active',
								},
							] }
						/>

						<div className="eb-color-group">
							{ ddStateTab === 'normal' && (
								<ThemeColorControl
									label={ __(
										'Item Text Color',
										'elementary-blocks'
									) }
									value={ dropdownTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownTextColor: val,
										} )
									}
								/>
							) }

							{ ddStateTab === 'hover' && (
								<>
									<ThemeColorControl
										label={ __(
											'Hover Text Color',
											'elementary-blocks'
										) }
										value={ dropdownHoverTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Hover Background',
											'elementary-blocks'
										) }
										value={ dropdownHoverBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverBgColor: val,
											} )
										}
									/>
								</>
							) }

							{ ddStateTab === 'active' && (
								<>
									<ThemeColorControl
										label={ __(
											'Active Item Text',
											'elementary-blocks'
										) }
										value={ dropdownActiveTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Active Item Background',
											'elementary-blocks'
										) }
										value={ dropdownActiveBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveBgColor: val,
											} )
										}
									/>
								</>
							) }
						</div>
					</PanelBody>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				{ activeMode === 'dropdown' && currentItem && (
					<div className="eb-lang__view eb-lang__view--editor-active">
						<div
							className={ `eb-lang__dropdown${
								previewDropdownOpen ? ' is-open' : ''
							}` }
						>
							<button
								type="button"
								className="eb-lang__btn eb-lang__trigger"
								aria-expanded={ previewDropdownOpen }
								onClick={ () =>
									setPreviewDropdownOpen( ( prev ) => ! prev )
								}
							>
								{ renderItemInner(
									currentItem,
									showGlobeFallback
								) }
								{ showChevron && (
									<span
										className="eb-lang__chevron"
										aria-hidden="true"
									>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											xmlns="http://www.w3.org/2000/svg"
										>
											<path
												d="M6 9L12 15L18 9"
												stroke="currentColor"
												strokeWidth={
													chevronStrokeWidth
												}
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</svg>
									</span>
								) }
							</button>

							{ previewDropdownOpen &&
								dropdownItems.length > 0 && (
									<ul className="eb-lang__menu" role="list">
										{ dropdownItems.map( ( ddItem, i ) => (
											<li
												key={ i }
												className="eb-lang__menu-item"
											>
												<span
													className={ `eb-lang__menu-link${
														ddItem.isCurrent
															? ' is-active'
															: ''
													}` }
												>
													{ renderItemInner(
														ddItem,
														false
													) }
												</span>
											</li>
										) ) }
									</ul>
								) }
						</div>
					</div>
				) }

				{ activeMode === 'button' && (
					<div className="eb-lang__view eb-lang__view--editor-active">
						{ buttonTarget ? (
							<span className="eb-lang__btn eb-lang__single-link">
								{ renderItemInner( buttonTarget, false ) }
							</span>
						) : (
							<span className="eb-lang-editor-empty-hint">
								{ __(
									'Add a target language or disable "Hide Active Language".',
									'elementary-blocks'
								) }
							</span>
						) }
					</div>
				) }

				{ activeMode === 'inline' && (
					<div className="eb-lang__view eb-lang__view--editor-active">
						{ inlineItems.length > 0 ? (
							<ul className="eb-lang__inline" role="list">
								{ inlineItems.map( ( inItem, idx ) => (
									<li
										key={ idx }
										className="eb-lang__inline-item-wrap"
									>
										{ idx > 0 && sepChar && (
											<span
												className="eb-lang__sep"
												aria-hidden="true"
											>
												{ sepChar }
											</span>
										) }
										<span
											className={ `eb-lang__btn eb-lang__inline-link${
												inItem.isCurrent
													? ' is-active'
													: ''
											}` }
										>
											{ renderItemInner( inItem, false ) }
										</span>
									</li>
								) ) }
							</ul>
						) : (
							<span className="eb-lang-editor-empty-hint">
								{ __(
									'No visible languages for Inline List.',
									'elementary-blocks'
								) }
							</span>
						) }
					</div>
				) }
			</div>
		</>
	);
}