import { __, sprintf } from '@wordpress/i18n';
import { useState, useMemo } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import {
	InspectorControls,
	BlockControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	RangeControl,
	ToggleControl,
	ToolbarGroup,
	ToolbarDropdownMenu,
} from '@wordpress/components';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useFontLibraryOptions,
	resolveShadowPresetCss,
	buildAutoWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	EntranceMotionControl,
	StateTabs,
	ThemeColorControl,
} from '../../shared/components';

const TAG_OPTIONS = [
	{ label: 'H1', value: 'h1' },
	{ label: 'H2', value: 'h2' },
	{ label: 'H3', value: 'h3' },
	{ label: 'H4', value: 'h4' },
	{ label: 'H5', value: 'h5' },
	{ label: 'H6', value: 'h6' },
	{ label: __( 'Paragraph (p)', 'elementary-blocks' ), value: 'p' },
	{ label: __( 'Inline Span (span)', 'elementary-blocks' ), value: 'span' },
	{ label: __( 'Container (div)', 'elementary-blocks' ), value: 'div' },
];

const SHADOW_OPTIONS = [
	{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
	{ label: __( 'Small (SM)', 'elementary-blocks' ), value: 'sm' },
	{ label: __( 'Medium (MD)', 'elementary-blocks' ), value: 'md' },
	{ label: __( 'Large (LG)', 'elementary-blocks' ), value: 'lg' },
];

const INLINE_FORMATS_WITH_LINK = [
	'core/bold',
	'core/italic',
	'core/link',
	'core/text-color',
	'core/strikethrough',
	'core/code',
	'core/subscript',
	'core/superscript',
];

const INLINE_FORMATS_NO_LINK = [
	'core/bold',
	'core/italic',
	'core/text-color',
	'core/strikethrough',
	'core/code',
	'core/subscript',
	'core/superscript',
];

function stringifyPreviewMeta( rawValue ) {
	if ( rawValue === null || rawValue === undefined || rawValue === false ) {
		return '';
	}
	if ( typeof rawValue === 'boolean' ) {
		return rawValue ? '1' : '';
	}
	if ( typeof rawValue === 'string' || typeof rawValue === 'number' ) {
		return String( rawValue ).trim();
	}
	if ( Array.isArray( rawValue ) ) {
		const parts = [];
		rawValue.forEach( ( item ) => {
			if (
				typeof item === 'string' ||
				typeof item === 'number' ||
				typeof item === 'boolean'
			) {
				const str = String( item ).trim();
				if ( str ) {
					parts.push( str );
				}
			} else if ( item && typeof item === 'object' ) {
				const nested =
					item.label ?? item.title ?? item.name ?? item.value ?? '';
				if (
					typeof nested === 'string' ||
					typeof nested === 'number'
				) {
					const str = String( nested ).trim();
					if ( str ) {
						parts.push( str );
					}
				}
			}
		} );
		return parts.join( ', ' );
	}
	if ( typeof rawValue === 'object' ) {
		const preferred =
			rawValue.label ??
			rawValue.title ??
			rawValue.name ??
			rawValue.value ??
			rawValue.url ??
			'';
		if (
			typeof preferred === 'string' ||
			typeof preferred === 'number'
		) {
			return String( preferred ).trim();
		}
	}
	return '';
}

function evaluatePreviewTruthy( rawValue ) {
	if ( typeof rawValue === 'boolean' ) {
		return rawValue;
	}
	if ( typeof rawValue === 'number' ) {
		return rawValue !== 0;
	}
	if ( typeof rawValue === 'string' ) {
		const lower = rawValue.trim().toLowerCase();
		return ! [ '', '0', 'false', 'no', 'off', 'null' ].includes( lower );
	}
	if ( Array.isArray( rawValue ) ) {
		return rawValue.length > 0;
	}
	return Boolean( rawValue );
}

function normalizeFontSizeCss( rawVal ) {
	if ( typeof rawVal !== 'string' ) {
		return '';
	}
	const trimmed = rawVal.trim();
	if ( ! trimmed ) {
		return '';
	}
	if (
		/^var\(\s*--wp--preset--font-size--[a-zA-Z0-9_-]+\s*\)$/.test( trimmed )
	) {
		return trimmed;
	}
	if ( /^\d+(?:\.\d+)?$/.test( trimmed ) ) {
		return parseFloat( trimmed ) > 0 ? `${ trimmed }px` : '';
	}
	if ( /^\d+(?:\.\d+)?(?:px|rem|em|%)$/.test( trimmed ) ) {
		return parseFloat( trimmed ) > 0 ? trimmed : '';
	}
	return '';
}

function normalizeLetterSpacingInput( rawVal ) {
	if ( typeof rawVal !== 'string' ) {
		return '';
	}
	const trimmed = rawVal.trim();
	if ( ! trimmed ) {
		return '';
	}
	if ( trimmed === '0' ) {
		return '0px';
	}
	if ( /^-?\d+(?:\.\d+)?$/.test( trimmed ) ) {
		return `${ trimmed }px`;
	}
	return trimmed;
}

export default function Edit( { attributes, setAttributes, context } ) {
	const {
		sourceMode,
		staticText,
		dynamicSource,
		metaKey,
		shortcodeText,
		contextMode,
		specificId,
		valueFormat,
		booleanTrueText,
		booleanFalseText,
		hideWhenFalse,
		emptyBehavior,
		fallbackText,
		enablePrefixSuffix,
		prefixText,
		suffixText,
		affixGap,
		displayRole,
		tagName,
		buttonFullWidth,
		linkMode,
		linkUrl,
		linkMetaKey,
		linkScheme,
		linkNewTab,
		linkRel,
		linkAriaLabel,
		alignDesktop,
		alignTablet,
		alignMobile,
		fontFamily,
		fontSizeDesktop,
		fontSizeTablet,
		fontSizeMobile,
		fontWeight,
		lineHeight,
		letterSpacing,
		textTransform,
		linkDecoration,
		textColor,
		textHoverColor,
		bgColor,
		bgHoverColor,
		enablePadding,
		paddingY,
		paddingX,
		enableBorder,
		borderWidth,
		borderRadius,
		borderColor,
		borderHoverColor,
		shadowPreset,
		hoverShadowPreset,
		enableHoverLift,
		hoverLiftOffset,
		hoverDuration,
	} = attributes;

	const [ colorStateTab, setColorStateTab ] = useState( 'normal' );
	const [ customFsOpen, setCustomFsOpen ] = useState( false );

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const palettes = useEditorColorPalettes();
	const fontOptions = useFontLibraryOptions();

	const widthNormalizedAttrs = {
		...attributes,
		widthMode: attributes.widthMode || 'full',
	};
	const { widthClass, widthVars } = buildAutoWidthVars(
		widthNormalizedAttrs,
		10
	);

	const contextPostId = context?.postId ? Number( context.postId ) : 0;
	const contextPostType = context?.postType || '';
	const contextTermId = context?.termId ? Number( context.termId ) : 0;
	const contextTaxonomy = context?.taxonomy || '';

	const { fontSizePresets, liveMetaRaw, hasMetaRecord } = useSelect(
		( select ) => {
			const blockEditorSettings =
				select( 'core/block-editor' )?.getSettings?.() || {};
			const rawSizes =
				blockEditorSettings?.typography?.fontSizes ||
				blockEditorSettings?.__experimentalFeatures?.typography
					?.fontSizes ||
				{};

			const presetItems = [];
			const seenSlugs = new Set();
			[ 'theme', 'custom', 'default' ].forEach( ( origin ) => {
				const list = Array.isArray( rawSizes[ origin ] )
					? rawSizes[ origin ]
					: [];
				list.forEach( ( item ) => {
					if ( ! item || ! item.slug ) {
						return;
					}
					const cleanSlug = String( item.slug )
						.trim()
						.replace( /[^a-zA-Z0-9_-]/g, '' );
					if ( ! cleanSlug || seenSlugs.has( cleanSlug ) ) {
						return;
					}
					seenSlugs.add( cleanSlug );
					presetItems.push( {
						label: item.name
							? `${ item.name } (${ item.size || cleanSlug })`
							: cleanSlug,
						value: `var(--wp--preset--font-size--${ cleanSlug })`,
					} );
				} );
			} );

			let resolvedMeta;
			let recordLoaded = false;

			if ( sourceMode === 'dynamic' && metaKey ) {
				const coreStore = select( 'core' );
				const editorStore = select( 'core/editor' );

				if ( coreStore && dynamicSource === 'post_meta' ) {
					const editorPostId = Number(
						editorStore?.getCurrentPostId?.() || 0
					);
					const editorPostType =
						editorStore?.getCurrentPostType?.() || '';

					const targetId =
						contextMode === 'specific' && specificId > 0
							? Number( specificId )
							: contextPostId || editorPostId;
					const targetType =
						contextMode === 'specific' && specificId > 0
							? contextPostType || editorPostType || 'post'
							: contextPostType || editorPostType;

					if ( targetId > 0 && targetType ) {
						const rec = coreStore.getEntityRecord(
							'postType',
							targetType,
							targetId
						);
						if (
							rec?.meta &&
							Object.prototype.hasOwnProperty.call(
								rec.meta,
								metaKey
							)
						) {
							resolvedMeta = rec.meta[ metaKey ];
							recordLoaded = true;
						}
					}
				} else if (
					coreStore &&
					dynamicSource === 'term_meta' &&
					contextTermId > 0 &&
					contextTaxonomy
				) {
					const targetTermId =
						contextMode === 'specific' && specificId > 0
							? Number( specificId )
							: contextTermId;
					const termRec = coreStore.getEntityRecord(
						'taxonomy',
						contextTaxonomy,
						targetTermId
					);
					if (
						termRec?.meta &&
						Object.prototype.hasOwnProperty.call(
							termRec.meta,
							metaKey
						)
					) {
						resolvedMeta = termRec.meta[ metaKey ];
						recordLoaded = true;
					}
				}
			}

			return {
				fontSizePresets: presetItems,
				liveMetaRaw: resolvedMeta,
				hasMetaRecord: recordLoaded,
			};
		},
		[
			sourceMode,
			dynamicSource,
			metaKey,
			contextMode,
			specificId,
			contextPostId,
			contextPostType,
			contextTermId,
			contextTaxonomy,
		]
	);

	const dynamicPreview = useMemo( () => {
		if ( sourceMode !== 'dynamic' ) {
			return { text: '', isPlaceholder: false, badge: '' };
		}

		if ( dynamicSource === 'shortcode' ) {
			const cleanSc = ( shortcodeText || '' ).trim();
			return {
				text:
					cleanSc ||
					__( '[Enter shortcode in sidebar]', 'elementary-blocks' ),
				isPlaceholder: ! cleanSc,
				badge: __( 'Shortcode', 'elementary-blocks' ),
			};
		}

		const sourceLabel =
			dynamicSource === 'term_meta'
				? __( 'Term Meta', 'elementary-blocks' )
				: __( 'Post Meta', 'elementary-blocks' );
		const cleanKey = ( metaKey || '' ).trim();

		if ( ! cleanKey ) {
			return {
				text: __(
					'Enter custom field key in sidebar…',
					'elementary-blocks'
				),
				isPlaceholder: true,
				badge: sourceLabel,
			};
		}

		if ( hasMetaRecord ) {
			if ( valueFormat === 'boolean' ) {
				const truthy = evaluatePreviewTruthy( liveMetaRaw );
				const tLabel = ( booleanTrueText || 'Yes' ).trim();
				const fLabel = ( booleanFalseText || 'No' ).trim();
				return {
					text: truthy ? tLabel : fLabel,
					isPlaceholder: false,
					badge: cleanKey,
				};
			}

			const str = stringifyPreviewMeta( liveMetaRaw );
			if ( str ) {
				return {
					text: str.replace( /<[^>]+>/g, '' ),
					isPlaceholder: false,
					badge: cleanKey,
				};
			}

			if (
				emptyBehavior === 'fallback' &&
				( fallbackText || '' ).trim()
			) {
				return {
					text: fallbackText.trim(),
					isPlaceholder: false,
					badge: cleanKey,
				};
			}
		}

		if ( emptyBehavior === 'fallback' && ( fallbackText || '' ).trim() ) {
			return {
				text: fallbackText.trim(),
				isPlaceholder: false,
				badge: cleanKey,
			};
		}

		return {
			text: `{${ cleanKey }}`,
			isPlaceholder: true,
			badge: sourceLabel,
		};
	}, [
		sourceMode,
		dynamicSource,
		metaKey,
		shortcodeText,
		hasMetaRecord,
		liveMetaRaw,
		valueFormat,
		booleanTrueText,
		booleanFalseText,
		emptyBehavior,
		fallbackText,
	] );

	const role = displayRole === 'button' ? 'button' : 'text';
	const semanticTag = TAG_OPTIONS.some( ( t ) => t.value === tagName )
		? tagName
		: 'p';

	const hasConfiguredLink =
		( linkMode === 'static' && Boolean( ( linkUrl || '' ).trim() ) ) ||
		( linkMode === 'meta' &&
			Boolean(
				( linkMetaKey || '' ).trim() ||
					( sourceMode === 'dynamic' &&
						dynamicSource !== 'shortcode' &&
						( metaKey || '' ).trim() )
			) );

	const hasAffix =
		Boolean( enablePrefixSuffix ) &&
		( Boolean( prefixText ) || Boolean( suffixText ) );

	const activeAlignAttr = `align${ activeDevice }`;
	const activeAlignVal = attributes[ activeAlignAttr ] || '';

	const effAlignT = alignTablet || alignDesktop || '';
	const effAlignM = alignMobile || effAlignT || '';

	const activeFsAttr = `fontSize${ activeDevice }`;
	const activeFsVal = attributes[ activeFsAttr ] || '';
	const isPresetFs = fontSizePresets.some(
		( opt ) => opt.value === activeFsVal
	);
	const isCustomFs = Boolean( activeFsVal && ! isPresetFs ) || customFsOpen;

	const fsD = normalizeFontSizeCss( fontSizeDesktop );
	const fsT = normalizeFontSizeCss( fontSizeTablet ) || fsD;
	const fsM = normalizeFontSizeCss( fontSizeMobile ) || fsT;

	const normalShadowCss = resolveShadowPresetCss( shadowPreset );
	const hoverShadowCss = resolveShadowPresetCss( hoverShadowPreset );

	const styleVars = {
		...widthVars,
	};

	if ( hasAffix ) {
		styleVars[ '--eb-dyntext-affix-gap' ] = `${ affixGap ?? 4 }px`;
	}
	if ( fontFamily ) {
		styleVars[ '--eb-dyntext-ff' ] = fontFamily;
	}
	if ( fsD ) {
		styleVars[ '--eb-dyntext-fs-d' ] = fsD;
	}
	if ( fsT ) {
		styleVars[ '--eb-dyntext-fs-t' ] = fsT;
	}
	if ( fsM ) {
		styleVars[ '--eb-dyntext-fs-m' ] = fsM;
	}
	if ( fontWeight ) {
		styleVars[ '--eb-dyntext-fw' ] = fontWeight;
	}
	if ( ( lineHeight || '' ).trim() ) {
		styleVars[ '--eb-dyntext-lh' ] = lineHeight.trim();
	}
	if ( ( letterSpacing || '' ).trim() ) {
		styleVars[ '--eb-dyntext-ls' ] =
			normalizeLetterSpacingInput( letterSpacing );
	}
	if ( textTransform ) {
		styleVars[ '--eb-dyntext-tt' ] = textTransform;
	}
	if ( textColor ) {
		styleVars[ '--eb-dyntext-color' ] = textColor;
	}
	if ( textHoverColor ) {
		styleVars[ '--eb-dyntext-color-hover' ] = textHoverColor;
	}
	if ( bgColor ) {
		styleVars[ '--eb-dyntext-bg' ] = bgColor;
	}
	if ( bgHoverColor ) {
		styleVars[ '--eb-dyntext-bg-hover' ] = bgHoverColor;
	}
	if ( enablePadding ) {
		styleVars[ '--eb-dyntext-py' ] = `${ paddingY ?? 10 }px`;
		styleVars[ '--eb-dyntext-px' ] = `${ paddingX ?? 18 }px`;
	}
	if ( enableBorder ) {
		styleVars[ '--eb-dyntext-bw' ] = `${ borderWidth ?? 1 }px`;
		styleVars[ '--eb-dyntext-radius' ] = `${ borderRadius ?? 8 }px`;
		styleVars[ '--eb-dyntext-border' ] = borderColor || 'currentColor';
		if ( borderHoverColor ) {
			styleVars[ '--eb-dyntext-border-hover' ] = borderHoverColor;
		}
	}
	if ( normalShadowCss !== 'none' ) {
		styleVars[ '--eb-dyntext-shadow' ] = normalShadowCss;
	}
	if ( hoverShadowCss !== 'none' ) {
		styleVars[ '--eb-dyntext-shadow-hover' ] = hoverShadowCss;
	}
	if ( enableHoverLift ) {
		styleVars[ '--eb-dyntext-lift' ] = `${ hoverLiftOffset ?? 3 }px`;
	}
	if ( ( hoverDuration ?? 280 ) !== 280 ) {
		styleVars[ '--eb-dyntext-dur' ] = `${ hoverDuration }ms`;
	}

	const rootClasses = [
		'eb-dyntext',
		'eb-editor-root',
		`eb-dyntext--role-${ role }`,
		widthClass,
		hasAffix ? 'eb-dyntext--has-affix' : '',
		role === 'button' && buttonFullWidth ? 'eb-dyntext--btn-stretch' : '',
		alignDesktop ? `eb-dyntext--align-d-${ alignDesktop }` : '',
		effAlignT ? `eb-dyntext--align-t-${ effAlignT }` : '',
		effAlignM ? `eb-dyntext--align-m-${ effAlignM }` : '',
		fontFamily ? 'eb-dyntext--has-ff' : '',
		fsD ? 'eb-dyntext--has-fs-d' : '',
		fsT ? 'eb-dyntext--has-fs-t' : '',
		fsM ? 'eb-dyntext--has-fs-m' : '',
		fontWeight ? 'eb-dyntext--has-fw' : '',
		( lineHeight || '' ).trim() ? 'eb-dyntext--has-lh' : '',
		( letterSpacing || '' ).trim() ? 'eb-dyntext--has-ls' : '',
		textTransform ? 'eb-dyntext--has-tt' : '',
		role === 'text' && hasConfiguredLink && linkDecoration
			? `eb-dyntext--decor-${ linkDecoration }`
			: '',
		textColor ? 'eb-dyntext--has-color' : '',
		textHoverColor ? 'eb-dyntext--has-hover-color' : '',
		bgColor ? 'eb-dyntext--has-bg' : '',
		bgHoverColor ? 'eb-dyntext--has-hover-bg' : '',
		enablePadding ? 'eb-dyntext--has-pad' : '',
		enableBorder ? 'eb-dyntext--has-border' : '',
		enableBorder && borderHoverColor ? 'eb-dyntext--has-hover-border' : '',
		normalShadowCss !== 'none' ? 'eb-dyntext--has-shadow' : '',
		hoverShadowCss !== 'none' ? 'eb-dyntext--has-hover-shadow' : '',
		enableHoverLift ? 'eb-dyntext--hover-lift' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const hasAnyHoverTransition =
		Boolean( textHoverColor ) ||
		Boolean( bgHoverColor ) ||
		( enableBorder && Boolean( borderHoverColor ) ) ||
		hoverShadowCss !== 'none' ||
		Boolean( enableHoverLift );

	const renderInnerContent = () => {
		const prefixNode =
			enablePrefixSuffix && prefixText ? (
				<span className="eb-dyntext__prefix">{ prefixText }</span>
			) : null;
		const suffixNode =
			enablePrefixSuffix && suffixText ? (
				<span className="eb-dyntext__suffix">{ suffixText }</span>
			) : null;

		if ( sourceMode === 'static' ) {
			return (
				<>
					{ prefixNode }
					<RichText
						tagName="span"
						identifier="staticText"
						className="eb-dyntext__value"
						style={ {
							display: 'inline-block',
							minWidth: '1ch',
							maxWidth: '100%',
							pointerEvents: 'auto',
							userSelect: 'text',
							WebkitUserSelect: 'text',
							cursor: 'text',
						} }
						value={ staticText }
						onChange={ ( val ) =>
							setAttributes( { staticText: val } )
						}
						allowedFormats={
							linkMode !== 'none'
								? INLINE_FORMATS_NO_LINK
								: INLINE_FORMATS_WITH_LINK
						}
						placeholder={
							role === 'button'
								? __(
										'Write button label…',
										'elementary-blocks'
								  )
								: __( 'Write text…', 'elementary-blocks' )
						}
					/>
					{ suffixNode }
				</>
			);
		}

		return (
			<>
				{ prefixNode }
				<span
					className={ `eb-dyntext__value${
						dynamicPreview.isPlaceholder
							? ' eb-dyntext__empty-token'
							: ''
					}` }
				>
					{ dynamicPreview.text }
				</span>
				{ suffixNode }
				{ dynamicPreview.badge && (
					<span
						className="eb-dyntext__dynamic-pill"
						contentEditable={ false }
					>
						{ dynamicPreview.badge }
					</span>
				) }
			</>
		);
	};

	const RootTag = role === 'button' ? 'div' : semanticTag;

	return (
		<>
			{ role === 'text' && (
				<BlockControls>
					<ToolbarGroup>
						<ToolbarDropdownMenu
							icon={ null }
							label={ sprintf(
								/* translators: %s: Active HTML tag name. */
								__( 'HTML Tag (%s)', 'elementary-blocks' ),
								semanticTag.toUpperCase()
							) }
							text={ semanticTag.toUpperCase() }
							controls={ TAG_OPTIONS.map( ( opt ) => ( {
								title: opt.label,
								isActive: semanticTag === opt.value,
								onClick: () =>
									setAttributes( { tagName: opt.value } ),
							} ) ) }
						/>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __(
						'Content & Data Source',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<StateTabs
						value={ sourceMode || 'static' }
						onChange={ ( nextMode ) =>
							setAttributes( { sourceMode: nextMode } )
						}
						options={ [
							{
								label: __( 'Static Text', 'elementary-blocks' ),
								value: 'static',
							},
							{
								label: __( 'Dynamic', 'elementary-blocks' ),
								value: 'dynamic',
							},
						] }
						ariaLabel={ __(
							'Text content source',
							'elementary-blocks'
						) }
					/>

					{ sourceMode === 'dynamic' && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Dynamic Source',
										'elementary-blocks'
									) }
									value={ dynamicSource || 'post_meta' }
									options={ [
										{
											label: __(
												'Post Meta (Custom Field)',
												'elementary-blocks'
											),
											value: 'post_meta',
										},
										{
											label: __(
												'Term Meta (Archive / Taxonomy)',
												'elementary-blocks'
											),
											value: 'term_meta',
										},
										{
											label: __(
												'Contextual Shortcode',
												'elementary-blocks'
											),
											value: 'shortcode',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { dynamicSource: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							{ dynamicSource !== 'shortcode' ? (
								<>
									<div style={ { marginTop: '14px' } }>
										<TextControl
											label={ __(
												'Custom Field Key (Meta Key)',
												'elementary-blocks'
											) }
											help={ __(
												'Supports native WordPress meta keys as well as scalar or simple array fields saved by ACF and Meta Box.',
												'elementary-blocks'
											) }
											value={ metaKey || '' }
											placeholder="price_per_night"
											onChange={ ( val ) =>
												setAttributes( {
													metaKey: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									<div style={ { marginTop: '14px' } }>
										<SelectControl
											label={ __(
												'Value Format',
												'elementary-blocks'
											) }
											value={ valueFormat || 'plain' }
											options={ [
												{
													label: __(
														'Plain Text',
														'elementary-blocks'
													),
													value: 'plain',
												},
												{
													label: __(
														'Safe HTML',
														'elementary-blocks'
													),
													value: 'html',
												},
												{
													label: __(
														'Boolean (True / False Labels)',
														'elementary-blocks'
													),
													value: 'boolean',
												},
											] }
											onChange={ ( val ) =>
												setAttributes( {
													valueFormat: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									{ valueFormat === 'boolean' && (
										<>
											<div style={ { marginTop: '12px' } }>
												<TextControl
													label={ __(
														'True Label',
														'elementary-blocks'
													) }
													value={
														booleanTrueText ?? 'Yes'
													}
													onChange={ ( val ) =>
														setAttributes( {
															booleanTrueText:
																val,
														} )
													}
													__nextHasNoMarginBottom={
														true
													}
													__next40pxDefaultSize={
														true
													}
												/>
											</div>

											<div style={ { marginTop: '12px' } }>
												<ToggleControl
													label={ __(
														'Hide Block When False',
														'elementary-blocks'
													) }
													checked={ Boolean(
														hideWhenFalse
													) }
													onChange={ ( val ) =>
														setAttributes( {
															hideWhenFalse: val,
														} )
													}
													__nextHasNoMarginBottom={
														true
													}
												/>
											</div>

											{ ! hideWhenFalse && (
												<div
													style={ {
														marginTop: '12px',
													} }
												>
													<TextControl
														label={ __(
															'False Label',
															'elementary-blocks'
														) }
														value={
															booleanFalseText ??
															'No'
														}
														onChange={ ( val ) =>
															setAttributes( {
																booleanFalseText:
																	val,
															} )
														}
														__nextHasNoMarginBottom={
															true
														}
														__next40pxDefaultSize={
															true
														}
													/>
												</div>
											) }
										</>
									) }
								</>
							) : (
								<div style={ { marginTop: '14px' } }>
									<TextControl
										label={ __(
											'Shortcode',
											'elementary-blocks'
										) }
										help={ __(
											'Evaluates with the active Query Loop post context restored automatically on the frontend.',
											'elementary-blocks'
										) }
										value={ shortcodeText || '' }
										placeholder="[my_custom_shortcode]"
										onChange={ ( val ) =>
											setAttributes( {
												shortcodeText: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							) }

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Record Context',
										'elementary-blocks'
									) }
									value={ contextMode || 'current' }
									options={ [
										{
											label: __(
												'Current Item (Query Loop / Archive)',
												'elementary-blocks'
											),
											value: 'current',
										},
										{
											label: __(
												'Specific Post or Term ID',
												'elementary-blocks'
											),
											value: 'specific',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { contextMode: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							{ contextMode === 'specific' && (
								<div style={ { marginTop: '12px' } }>
									<TextControl
										type="number"
										label={ __(
											'Target ID',
											'elementary-blocks'
										) }
										value={
											specificId > 0
												? String( specificId )
												: ''
										}
										placeholder="123"
										onChange={ ( val ) => {
											const parsed = parseInt( val, 10 );
											setAttributes( {
												specificId:
													! Number.isNaN( parsed ) &&
													parsed > 0
														? parsed
														: 0,
											} );
										} }
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							) }

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'When Field Is Empty',
										'elementary-blocks'
									) }
									value={ emptyBehavior || 'hide' }
									options={ [
										{
											label: __(
												'Hide Block Completely (Including Prefix & Suffix)',
												'elementary-blocks'
											),
											value: 'hide',
										},
										{
											label: __(
												'Show Fallback Text',
												'elementary-blocks'
											),
											value: 'fallback',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { emptyBehavior: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							{ emptyBehavior === 'fallback' && (
								<div style={ { marginTop: '12px' } }>
									<TextControl
										label={ __(
											'Fallback Text',
											'elementary-blocks'
										) }
										value={ fallbackText || '' }
										onChange={ ( val ) =>
											setAttributes( {
												fallbackText: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							) }
						</>
					) }

					<hr className="eb-divider" />

					<ToggleControl
						label={ __( 'Prefix & Suffix', 'elementary-blocks' ) }
						checked={ Boolean( enablePrefixSuffix ) }
						onChange={ ( val ) =>
							setAttributes( { enablePrefixSuffix: val } )
						}
						__nextHasNoMarginBottom={ true }
					/>

					{ enablePrefixSuffix && (
						<>
							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __( 'Prefix', 'elementary-blocks' ) }
									value={ prefixText || '' }
									placeholder="$"
									onChange={ ( val ) =>
										setAttributes( { prefixText: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __( 'Suffix', 'elementary-blocks' ) }
									value={ suffixText || '' }
									placeholder="/ night"
									onChange={ ( val ) =>
										setAttributes( { suffixText: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Affix Spacing (px)',
										'elementary-blocks'
									) }
									value={ affixGap ?? 4 }
									onChange={ ( val ) =>
										setAttributes( {
											affixGap: val ?? 4,
										} )
									}
									min={ 0 }
									max={ 32 }
									step={ 1 }
									allowReset={ true }
									resetFallbackValue={ 4 }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __( 'Element, Tag & Layout', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<StateTabs
						value={ role }
						onChange={ ( nextRole ) =>
							setAttributes( { displayRole: nextRole } )
						}
						options={ [
							{
								label: __(
									'Text / Heading',
									'elementary-blocks'
								),
								value: 'text',
							},
							{
								label: __( 'Theme Button', 'elementary-blocks' ),
								value: 'button',
							},
						] }
						ariaLabel={ __(
							'Visual display role',
							'elementary-blocks'
						) }
					/>

					{ role === 'text' ? (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __( 'HTML Tag', 'elementary-blocks' ) }
								value={ semanticTag }
								options={ TAG_OPTIONS }
								help={ __(
									'Inherits active theme.json typography and spacing for the chosen tag until overridden in Styles.',
									'elementary-blocks'
								) }
								onChange={ ( val ) =>
									setAttributes( { tagName: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) : (
						<div style={ { marginTop: '14px' } }>
							<ToggleControl
								label={ __(
									'Stretch Button to Container Width',
									'elementary-blocks'
								) }
								checked={ Boolean( buttonFullWidth ) }
								onChange={ ( val ) =>
									setAttributes( { buttonFullWidth: val } )
								}
								__nextHasNoMarginBottom={ true }
							/>
						</div>
					) }

					<hr className="eb-divider" />

					<ContainerWidthControl
						attributes={ widthNormalizedAttrs }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
						allowAutoMode={ true }
						autoLabel={ __(
							'Auto Fit (Inline Badge / Button)',
							'elementary-blocks'
						) }
					/>

					<hr className="eb-divider" />

					<div style={ { marginBottom: '8px' } }>
						<ResponsiveLabel
							label={ __( 'Alignment', 'elementary-blocks' ) }
							activeDevice={ activeDevice }
							onSelectDevice={ setPreviewDevice }
						/>
					</div>

					<StateTabs
						value={ activeAlignVal }
						onChange={ ( val ) =>
							setAttributes( {
								[ activeAlignAttr ]: val,
							} )
						}
						options={ [
							{
								label: __( 'Inherit', 'elementary-blocks' ),
								value: '',
							},
							{
								label: __( 'Left', 'elementary-blocks' ),
								value: 'left',
							},
							{
								label: __( 'Center', 'elementary-blocks' ),
								value: 'center',
							},
							{
								label: __( 'Right', 'elementary-blocks' ),
								value: 'right',
							},
						] }
						ariaLabel={ __(
							'Responsive text alignment',
							'elementary-blocks'
						) }
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Link Destination', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Link Source', 'elementary-blocks' ) }
						value={ linkMode || 'none' }
						options={ [
							{
								label: __( 'None', 'elementary-blocks' ),
								value: 'none',
							},
							{
								label: __( 'Static URL', 'elementary-blocks' ),
								value: 'static',
							},
							{
								label: __(
									'Dynamic Meta (URL, File, Email or Phone)',
									'elementary-blocks'
								),
								value: 'meta',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { linkMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ linkMode === 'static' && (
						<div style={ { marginTop: '14px' } }>
							<TextControl
								label={ __(
									'Destination URL',
									'elementary-blocks'
								) }
								value={ linkUrl || '' }
								placeholder="https://"
								onChange={ ( val ) =>
									setAttributes( { linkUrl: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ linkMode === 'meta' && (
						<>
							<div style={ { marginTop: '14px' } }>
								<TextControl
									label={ __(
										'Link Meta Key',
										'elementary-blocks'
									) }
									help={ __(
										'Leave empty to reuse the primary Meta Key when Dynamic Source is set to a custom field.',
										'elementary-blocks'
									) }
									value={ linkMetaKey || '' }
									placeholder="brochure_pdf"
									onChange={ ( val ) =>
										setAttributes( { linkMetaKey: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<SelectControl
									label={ __(
										'URL Scheme',
										'elementary-blocks'
									) }
									value={ linkScheme || 'auto' }
									options={ [
										{
											label: __(
												'Auto (URL, Attachment ID or Email)',
												'elementary-blocks'
											),
											value: 'auto',
										},
										{
											label: __(
												'Email Address (mailto:)',
												'elementary-blocks'
											),
											value: 'mailto',
										},
										{
											label: __(
												'Phone Number (tel:)',
												'elementary-blocks'
											),
											value: 'tel',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { linkScheme: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }

					{ linkMode && linkMode !== 'none' && (
						<>
							<div style={ { marginTop: '12px' } }>
								<ToggleControl
									label={ __(
										'Open in New Tab',
										'elementary-blocks'
									) }
									checked={ Boolean( linkNewTab ) }
									onChange={ ( val ) =>
										setAttributes( { linkNewTab: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Link Rel Attributes',
										'elementary-blocks'
									) }
									value={ linkRel || '' }
									placeholder="nofollow sponsored"
									onChange={ ( val ) =>
										setAttributes( { linkRel: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Accessible Link Label (aria-label)',
										'elementary-blocks'
									) }
									value={ linkAriaLabel || '' }
									onChange={ ( val ) =>
										setAttributes( { linkAriaLabel: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __( 'Entrance Motion', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<EntranceMotionControl
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __( 'Color', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<StateTabs
						value={ colorStateTab }
						onChange={ setColorStateTab }
						options={ [
							{
								label: __( 'Normal', 'elementary-blocks' ),
								value: 'normal',
							},
							{
								label: __( 'Hover', 'elementary-blocks' ),
								value: 'hover',
							},
						] }
						ariaLabel={ __(
							'Text and background color state',
							'elementary-blocks'
						) }
					/>

					{ colorStateTab === 'normal' ? (
						<div
							className="eb-color-group"
							style={ { marginBottom: 0 } }
						>
							<ThemeColorControl
								label={ __( 'Text', 'elementary-blocks' ) }
								value={ textColor }
								defaultValue=""
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { textColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Background',
									'elementary-blocks'
								) }
								value={ bgColor }
								defaultValue=""
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { bgColor: val } )
								}
							/>
							{ enableBorder && (
								<ThemeColorControl
									label={ __(
										'Border',
										'elementary-blocks'
									) }
									value={ borderColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( { borderColor: val } )
									}
								/>
							) }
						</div>
					) : (
						<div
							className="eb-color-group"
							style={ { marginBottom: 0 } }
						>
							<ThemeColorControl
								label={ __(
									'Text Hover',
									'elementary-blocks'
								) }
								value={ textHoverColor }
								defaultValue=""
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { textHoverColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Background Hover',
									'elementary-blocks'
								) }
								value={ bgHoverColor }
								defaultValue=""
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { bgHoverColor: val } )
								}
							/>
							{ enableBorder && (
								<ThemeColorControl
									label={ __(
										'Border Hover',
										'elementary-blocks'
									) }
									value={ borderHoverColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											borderHoverColor: val,
										} )
									}
								/>
							) }
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __( 'Typography', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Font Family', 'elementary-blocks' ) }
						value={ fontFamily || '' }
						options={ fontOptions }
						onChange={ ( val ) =>
							setAttributes( { fontFamily: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={
								<ResponsiveLabel
									label={ __(
										'Font Size',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={
								isCustomFs ? '__custom__' : activeFsVal || ''
							}
							options={ [
								{
									label: __(
										'Inherit (Theme Tag Default)',
										'elementary-blocks'
									),
									value: '',
								},
								...fontSizePresets,
								{
									label: __(
										'Custom Size (px / rem / em)…',
										'elementary-blocks'
									),
									value: '__custom__',
								},
							] }
							onChange={ ( val ) => {
								if ( val === '__custom__' ) {
									setCustomFsOpen( true );
									if ( isPresetFs ) {
										setAttributes( {
											[ activeFsAttr ]: '',
										} );
									}
								} else {
									setCustomFsOpen( false );
									setAttributes( {
										[ activeFsAttr ]: val,
									} );
								}
							} }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ isCustomFs && (
						<div style={ { marginTop: '10px' } }>
							<TextControl
								label={
									<ResponsiveLabel
										label={ __(
											'Custom Font Size',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ isPresetFs ? '' : activeFsVal }
								placeholder="1.25rem or 20px"
								onChange={ ( val ) =>
									setAttributes( {
										[ activeFsAttr ]: val,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={ __( 'Font Weight', 'elementary-blocks' ) }
							value={ fontWeight || '' }
							options={ [
								{
									label: __(
										'Inherit (Theme Tag Default)',
										'elementary-blocks'
									),
									value: '',
								},
								{ label: '300 (Light)', value: '300' },
								{ label: '400 (Regular)', value: '400' },
								{ label: '500 (Medium)', value: '500' },
								{ label: '600 (Semi-Bold)', value: '600' },
								{ label: '700 (Bold)', value: '700' },
								{ label: '800 (Extra-Bold)', value: '800' },
							] }
							onChange={ ( val ) =>
								setAttributes( { fontWeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<TextControl
							label={ __( 'Line Height', 'elementary-blocks' ) }
							value={ lineHeight || '' }
							placeholder={ __(
								'Inherit (e.g. 1.35)',
								'elementary-blocks'
							) }
							onChange={ ( val ) =>
								setAttributes( { lineHeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<TextControl
							label={ __(
								'Letter Spacing',
								'elementary-blocks'
							) }
							value={ letterSpacing || '' }
							placeholder={ __(
								'Inherit (e.g. 0.04em or 1px)',
								'elementary-blocks'
							) }
							onChange={ ( val ) =>
								setAttributes( { letterSpacing: val } )
							}
							onBlur={ () => {
								const normalized =
									normalizeLetterSpacingInput(
										letterSpacing
									);
								if ( normalized !== ( letterSpacing || '' ) ) {
									setAttributes( {
										letterSpacing: normalized,
									} );
								}
							} }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={ __(
								'Text Transform',
								'elementary-blocks'
							) }
							value={ textTransform || '' }
							options={ [
								{
									label: __(
										'Inherit (Theme Tag Default)',
										'elementary-blocks'
									),
									value: '',
								},
								{
									label: __( 'None', 'elementary-blocks' ),
									value: 'none',
								},
								{
									label: __(
										'Uppercase',
										'elementary-blocks'
									),
									value: 'uppercase',
								},
								{
									label: __(
										'Lowercase',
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

					{ role === 'text' && linkMode && linkMode !== 'none' && (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Link Underline',
									'elementary-blocks'
								) }
								value={ linkDecoration || '' }
								options={ [
									{
										label: __(
											'Inherit Theme Default',
											'elementary-blocks'
										),
										value: '',
									},
									{
										label: __(
											'No Underline',
											'elementary-blocks'
										),
										value: 'none',
									},
									{
										label: __(
											'Always Underline',
											'elementary-blocks'
										),
										value: 'underline',
									},
									{
										label: __(
											'Underline on Hover',
											'elementary-blocks'
										),
										value: 'hover-underline',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { linkDecoration: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Box, Border & Effects',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<ToggleControl
						label={ __(
							'Custom Box Padding',
							'elementary-blocks'
						) }
						checked={ Boolean( enablePadding ) }
						onChange={ ( val ) =>
							setAttributes( { enablePadding: val } )
						}
						__nextHasNoMarginBottom={ true }
					/>

					{ enablePadding && (
						<>
							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Vertical Padding (px)',
										'elementary-blocks'
									) }
									value={ paddingY ?? 10 }
									onChange={ ( val ) =>
										setAttributes( {
											paddingY: val ?? 10,
										} )
									}
									min={ 0 }
									max={ 80 }
									step={ 1 }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Horizontal Padding (px)',
										'elementary-blocks'
									) }
									value={ paddingX ?? 18 }
									onChange={ ( val ) =>
										setAttributes( {
											paddingX: val ?? 18,
										} )
									}
									min={ 0 }
									max={ 120 }
									step={ 1 }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Custom Border & Radius',
								'elementary-blocks'
							) }
							checked={ Boolean( enableBorder ) }
							onChange={ ( val ) =>
								setAttributes( { enableBorder: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ enableBorder && (
						<>
							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Border Width (px)',
										'elementary-blocks'
									) }
									value={ borderWidth ?? 1 }
									onChange={ ( val ) =>
										setAttributes( {
											borderWidth: val ?? 1,
										} )
									}
									min={ 0 }
									max={ 16 }
									step={ 1 }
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
									value={ borderRadius ?? 8 }
									onChange={ ( val ) =>
										setAttributes( {
											borderRadius: val ?? 8,
										} )
									}
									min={ 0 }
									max={ 200 }
									step={ 1 }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div
								className="eb-color-group"
								style={ {
									marginTop: '12px',
									marginBottom: 0,
								} }
							>
								<ThemeColorControl
									label={ __(
										'Border Color',
										'elementary-blocks'
									) }
									value={ borderColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( { borderColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Border Hover',
										'elementary-blocks'
									) }
									value={ borderHoverColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											borderHoverColor: val,
										} )
									}
								/>
							</div>
						</>
					) }

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Shadow', 'elementary-blocks' ) }
						value={ shadowPreset || 'none' }
						options={ SHADOW_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( { shadowPreset: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Hover Shadow', 'elementary-blocks' ) }
							value={ hoverShadowPreset || 'none' }
							options={ SHADOW_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( { hoverShadowPreset: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __( 'Hover Lift', 'elementary-blocks' ) }
							checked={ Boolean( enableHoverLift ) }
							onChange={ ( val ) =>
								setAttributes( { enableHoverLift: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ enableHoverLift && (
						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Lift Offset (px)',
									'elementary-blocks'
								) }
								value={ hoverLiftOffset ?? 3 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverLiftOffset: val ?? 3,
									} )
								}
								min={ 1 }
								max={ 20 }
								step={ 1 }
								allowReset={ true }
								resetFallbackValue={ 3 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ hasAnyHoverTransition && (
						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={ __(
									'Hover Transition Duration (ms)',
									'elementary-blocks'
								) }
								value={ hoverDuration ?? 280 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverDuration: val ?? 280,
									} )
								}
								min={ 100 }
								max={ 1500 }
								step={ 20 }
								allowReset={ true }
								resetFallbackValue={ 280 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>
			</InspectorControls>

			<RootTag
				{ ...blockProps }
				onClick={ ( event ) => {
					if ( sourceMode !== 'static' ) {
						return;
					}
					if ( event.target?.closest?.( '[contenteditable="true"]' ) ) {
						return;
					}
					const editable = event.currentTarget?.querySelector?.(
						'.eb-dyntext__value[contenteditable="true"]'
					);
					if ( editable ) {
						editable.focus();
					}
				} }
				onPasteCapture={ ( event ) => {
					if ( sourceMode !== 'static' ) {
						return;
					}
					if ( event.target?.closest?.( '[contenteditable="true"]' ) ) {
						return;
					}
					const pasted = event.clipboardData?.getData( 'text/plain' );
					if ( pasted ) {
						event.preventDefault();
						event.stopPropagation();
						const escaped = pasted
							.replace( /&/g, '&amp;' )
							.replace( /</g, '&lt;' )
							.replace( />/g, '&gt;' )
							.replace( /\r?\n/g, '<br>' );
						setAttributes( {
							staticText: ( staticText || '' ) + escaped,
						} );
					}
				} }
			>
				{ role === 'button' ? (
					<span className="eb-dyntext__btn wp-element-button">
						{ renderInnerContent() }
					</span>
				) : hasConfiguredLink ? (
					<span className="eb-dyntext__link">
						{ renderInnerContent() }
					</span>
				) : (
					renderInnerContent()
				) }
			</RootTag>
		</>
	);
}