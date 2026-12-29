import { __, sprintf } from '@wordpress/i18n';
import { useState, useMemo } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import {
	InspectorControls,
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	RangeControl,
	ToggleControl,
	FocalPointPicker,
	Button,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import { BLOCK_ICONS } from '../../shared/icons';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useFontLibraryOptions,
	resolveShadowPresetCss,
	buildWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	EntranceMotionControl,
	StateTabs,
	ThemeColorControl,
} from '../../shared/components';

const RATIO_OPTIONS = [
	{
		label: __( '1:1 Square', 'elementary-blocks' ),
		value: '1-1',
		short: '1:1',
	},
	{
		label: __( '4:5 Catalog Portrait', 'elementary-blocks' ),
		value: '4-5',
		short: '4:5',
	},
	{
		label: __( '3:4 Portrait', 'elementary-blocks' ),
		value: '3-4',
		short: '3:4',
	},
	{
		label: __( '2:3 Tall Portrait', 'elementary-blocks' ),
		value: '2-3',
		short: '2:3',
	},
	{
		label: __( '9:16 Vertical Strip', 'elementary-blocks' ),
		value: '9-16',
		short: '9:16',
	},
	{
		label: __( '4:3 Standard', 'elementary-blocks' ),
		value: '4-3',
		short: '4:3',
	},
	{
		label: __( '3:2 Classic Landscape', 'elementary-blocks' ),
		value: '3-2',
		short: '3:2',
	},
	{
		label: __( '16:9 Wide', 'elementary-blocks' ),
		value: '16-9',
		short: '16:9',
	},
	{
		label: __( '21:9 Cinema Banner', 'elementary-blocks' ),
		value: '21-9',
		short: '21:9',
	},
];

const SHADOW_OPTIONS = [
	{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
	{ label: __( 'Small (SM)', 'elementary-blocks' ), value: 'sm' },
	{ label: __( 'Medium (MD)', 'elementary-blocks' ), value: 'md' },
	{ label: __( 'Large (LG)', 'elementary-blocks' ), value: 'lg' },
];

const FOCAL_PLACEHOLDER_SVG =
	'data:image/svg+xml;utf8,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
			'<rect width="400" height="300" fill="#f1f5f9"/>' +
			'<line x1="133" y1="0" x2="133" y2="300" stroke="#cbd5e1" stroke-dasharray="4 4"/>' +
			'<line x1="266" y1="0" x2="266" y2="300" stroke="#cbd5e1" stroke-dasharray="4 4"/>' +
			'<line x1="0" y1="100" x2="400" y2="100" stroke="#cbd5e1" stroke-dasharray="4 4"/>' +
			'<line x1="0" y1="200" x2="400" y2="200" stroke="#cbd5e1" stroke-dasharray="4 4"/>' +
			'<rect x="1" y="1" width="398" height="298" fill="none" stroke="#94a3b8" stroke-width="2"/>' +
			'</svg>'
	);

function extractMetaImageCandidate( rawValue ) {
	if ( ! rawValue ) {
		return { id: 0, url: '' };
	}
	if ( typeof rawValue === 'number' && rawValue > 0 ) {
		return { id: Math.floor( rawValue ), url: '' };
	}
	if ( typeof rawValue === 'string' ) {
		const trimmed = rawValue.trim();
		if ( /^\d+$/.test( trimmed ) ) {
			return { id: parseInt( trimmed, 10 ), url: '' };
		}
		if (
			trimmed.startsWith( 'http://' ) ||
			trimmed.startsWith( 'https://' )
		) {
			return { id: 0, url: trimmed };
		}
	}
	if ( Array.isArray( rawValue ) && rawValue.length > 0 ) {
		return extractMetaImageCandidate( rawValue[ 0 ] );
	}
	if ( typeof rawValue === 'object' ) {
		const candidateId = Number( rawValue.ID || rawValue.id || 0 );
		const candidateUrl =
			typeof rawValue.url === 'string' ? rawValue.url.trim() : '';
		return {
			id: candidateId > 0 ? Math.floor( candidateId ) : 0,
			url: candidateUrl,
		};
	}
	return { id: 0, url: '' };
}

export default function Edit( { attributes, setAttributes, context } ) {
	const {
		sourceMode,
		mediaId,
		mediaUrl,
		mediaAlt,
		mediaCaption,
		metaKey,
		altFallback,
		imageSize,
		loadingMode,
		constrainMaxWidth,
		maxWidthPx,
		alignDesktop,
		alignTablet,
		alignMobile,
		aspectRatio,
		objectFit,
		focalPoint,
		clickAction,
		linkUrl,
		linkNewTab,
		linkRel,
		linkAriaLabel,
		captionSource,
		captionCustomText,
		captionMetaKey,
		captionPlacement,
		captionOverlayVisibility,
		captionAlign,
		captionFontFamily,
		captionFontSize,
		captionFontWeight,
		captionPaddingY,
		captionPaddingX,
		captionGap,
		captionTextColor,
		captionTextHoverColor,
		captionBgColor,
		captionBgHoverColor,
		frameBgColor,
		borderWidth,
		borderRadius,
		borderColor,
		borderHoverColor,
		shadowPreset,
		hoverShadowPreset,
		enableHoverZoom,
		hoverZoomScale,
		hoverDuration,
		enableHoverLift,
		hoverLiftOffset,
		enableOverlay,
		overlayColor,
		overlayHoverColor,
	} = attributes;

	const [ frameStateTab, setFrameStateTab ] = useState( 'normal' );
	const [ captionStateTab, setCaptionStateTab ] = useState( 'normal' );

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const palettes = useEditorColorPalettes();
	const fontOptions = useFontLibraryOptions();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const effectiveSource =
		sourceMode === 'media' || sourceMode === 'meta'
			? sourceMode
			: metaKey && ! mediaId
			? 'meta'
			: 'media';

	const activeAlignAttr = `align${ activeDevice }`;
	const activeAlignVal = attributes[ activeAlignAttr ] || '';
	const effAlignT = alignTablet || alignDesktop || '';
	const effAlignM = alignMobile || effAlignT || '';

	const legacyRatio =
		aspectRatio && aspectRatio !== 'auto' ? aspectRatio : 'auto';

	const resolveDeviceHeightMode = ( deviceName ) => {
		const raw = attributes[ `heightMode${ deviceName }` ] || '';
		if ( raw ) {
			return raw;
		}
		return legacyRatio !== 'auto' ? 'ratio' : 'original';
	};

	const resolveDeviceRatio = ( deviceName ) => {
		const raw = attributes[ `aspectRatio${ deviceName }` ] || '';
		if ( raw ) {
			return raw;
		}
		return legacyRatio !== 'auto' ? legacyRatio : '4-3';
	};

	const modeDesktop = resolveDeviceHeightMode( 'Desktop' );
	const modeTablet = resolveDeviceHeightMode( 'Tablet' );
	const modeMobile = resolveDeviceHeightMode( 'Mobile' );
	const activeHeightMode = resolveDeviceHeightMode( activeDevice );
	const activeRatioValue = resolveDeviceRatio( activeDevice );
	const activeCustomUnit =
		attributes[ `customHeightUnit${ activeDevice }` ] || 'px';
	const activeCustomVal =
		attributes[ `customHeight${ activeDevice }` ] ??
		( activeCustomUnit === 'vh'
			? 60
			: activeDevice === 'Desktop'
			? 480
			: activeDevice === 'Tablet'
			? 380
			: 280 );
	const activeFillMinH =
		attributes[ `fillMinHeight${ activeDevice }` ] ??
		( activeDevice === 'Desktop'
			? 320
			: activeDevice === 'Tablet'
			? 280
			: 240 );

	const hasAnyFramedMode =
		modeDesktop !== 'original' ||
		modeTablet !== 'original' ||
		modeMobile !== 'original';

	const contextPostId = context?.postId ? Number( context.postId ) : 0;
	const contextPostType = context?.postType || '';

	const { resolvedMediaRecord, dynamicPreviewUrl, dynamicCaptionValue } =
		useSelect(
			( select ) => {
				const coreStore = select( 'core' );
				if ( ! coreStore ) {
					return {
						resolvedMediaRecord: null,
						dynamicPreviewUrl: '',
						dynamicCaptionValue: '',
					};
				}

				let mediaRec = null;
				let dynUrl = '';
				let dynCap = '';

				if ( effectiveSource === 'media' && mediaId > 0 ) {
					mediaRec = coreStore.getMedia( mediaId ) || null;
				}

				if (
					contextPostId > 0 &&
					contextPostType &&
					( ( effectiveSource === 'meta' && metaKey ) ||
						( captionSource === 'meta' && captionMetaKey ) )
				) {
					const postRec = coreStore.getEntityRecord(
						'postType',
						contextPostType,
						contextPostId
					);
					const postMeta = postRec?.meta || {};

					if (
						effectiveSource === 'meta' &&
						metaKey &&
						postMeta[ metaKey ] !== undefined
					) {
						const candidate = extractMetaImageCandidate(
							postMeta[ metaKey ]
						);
						if ( candidate.id > 0 ) {
							mediaRec =
								coreStore.getMedia( candidate.id ) || null;
						} else if ( candidate.url ) {
							dynUrl = candidate.url;
						}
					}

					if (
						captionSource === 'meta' &&
						captionMetaKey &&
						postMeta[ captionMetaKey ] !== undefined
					) {
						const rawCap = postMeta[ captionMetaKey ];
						if (
							typeof rawCap === 'string' ||
							typeof rawCap === 'number'
						) {
							dynCap = String( rawCap );
						}
					}
				}

				return {
					resolvedMediaRecord: mediaRec,
					dynamicPreviewUrl: dynUrl,
					dynamicCaptionValue: dynCap,
				};
			},
			[
				effectiveSource,
				mediaId,
				metaKey,
				captionSource,
				captionMetaKey,
				contextPostId,
				contextPostType,
			]
		);

	const previewImageUrl = useMemo( () => {
		const sizeKey = imageSize || 'full';
		if ( resolvedMediaRecord ) {
			const sized =
				resolvedMediaRecord?.media_details?.sizes?.[ sizeKey ]
					?.source_url;
			if ( sized ) {
				return sized;
			}
			if ( resolvedMediaRecord?.source_url ) {
				return resolvedMediaRecord.source_url;
			}
		}
		if ( effectiveSource === 'media' && mediaUrl ) {
			return mediaUrl;
		}
		if ( effectiveSource === 'meta' && dynamicPreviewUrl ) {
			return dynamicPreviewUrl;
		}
		return '';
	}, [
		resolvedMediaRecord,
		imageSize,
		effectiveSource,
		mediaUrl,
		dynamicPreviewUrl,
	] );

	const previewCaptionText = useMemo( () => {
		if ( captionSource === 'none' ) {
			return '';
		}
		if ( captionSource === 'custom' ) {
			return ( captionCustomText || '' ).trim();
		}
		if ( captionSource === 'media' ) {
			const rawFromRecord =
				resolvedMediaRecord?.caption?.raw ||
				resolvedMediaRecord?.caption?.rendered ||
				'';
			const cleanRecord = String( rawFromRecord )
				.replace( /<[^>]+>/g, '' )
				.trim();
			return cleanRecord || ( mediaCaption || '' ).trim();
		}
		if ( captionSource === 'meta' ) {
			if ( dynamicCaptionValue ) {
				return dynamicCaptionValue.trim();
			}
			return captionMetaKey
				? sprintf(
						/* translators: %s: Post meta key for caption. */
						__( '[Meta: %s]', 'elementary-blocks' ),
						captionMetaKey
				  )
				: '';
		}
		return '';
	}, [
		captionSource,
		captionCustomText,
		resolvedMediaRecord,
		mediaCaption,
		dynamicCaptionValue,
		captionMetaKey,
	] );

	const onSelectMedia = ( media ) => {
		if ( ! media || ! media.id ) {
			return;
		}
		const extractedCaption =
			typeof media.caption === 'string'
				? media.caption
				: media.caption?.raw || media.caption?.rendered || '';

		setAttributes( {
			sourceMode: 'media',
			mediaId: media.id,
			mediaUrl: media.url || '',
			mediaAlt: media.alt || '',
			mediaCaption: String( extractedCaption )
				.replace( /<[^>]+>/g, '' )
				.trim(),
		} );
	};

	const fpX =
		typeof focalPoint?.x === 'number'
			? Math.max( 0, Math.min( 1, focalPoint.x ) )
			: 0.5;
	const fpY =
		typeof focalPoint?.y === 'number'
			? Math.max( 0, Math.min( 1, focalPoint.y ) )
			: 0.5;

	const styleVars = {
		...widthVars,
	};

	if ( constrainMaxWidth ) {
		styleVars[ '--eb-dynimg-max' ] = `${ maxWidthPx || 480 }px`;
	}

	const devicesMap = [
		{ name: 'Desktop', short: 'd', mode: modeDesktop },
		{ name: 'Tablet', short: 't', mode: modeTablet },
		{ name: 'Mobile', short: 'm', mode: modeMobile },
	];

	devicesMap.forEach( ( { name, short, mode } ) => {
		if ( mode === 'ratio' ) {
			const rSlug = resolveDeviceRatio( name );
			styleVars[ `--eb-dynimg-ratio-${ short }` ] = rSlug.replace(
				'-',
				' / '
			);
		} else if ( mode === 'custom' ) {
			const unit = attributes[ `customHeightUnit${ name }` ] || 'px';
			const rawVal =
				attributes[ `customHeight${ name }` ] ??
				( unit === 'vh' ? 60 : 420 );
			if ( unit === 'vh' ) {
				styleVars[ `--eb-dynimg-h-${ short }` ] = `${ rawVal }vh`;
				styleVars[ `--eb-dynimg-h-svh-${ short }` ] = `${ rawVal }svh`;
			} else {
				styleVars[ `--eb-dynimg-h-${ short }` ] = `${ rawVal }px`;
			}
		} else if ( mode === 'fill' ) {
			const minH = attributes[ `fillMinHeight${ name }` ] ?? 280;
			styleVars[ `--eb-dynimg-min-h-${ short }` ] = `${ minH }px`;
		}
	} );

	if ( hasAnyFramedMode ) {
		styleVars[ '--eb-dynimg-fit' ] = objectFit || 'cover';
		if ( ( objectFit || 'cover' ) === 'cover' ) {
			styleVars[ '--eb-dynimg-pos' ] = `${ Number(
				( fpX * 100 ).toFixed( 1 )
			) }% ${ Number( ( fpY * 100 ).toFixed( 1 ) ) }%`;
		}
	}

	if ( ( borderWidth ?? 0 ) > 0 ) {
		styleVars[ '--eb-dynimg-bw' ] = `${ borderWidth }px`;
		styleVars[ '--eb-dynimg-border' ] = borderColor || 'transparent';
		if ( borderHoverColor ) {
			styleVars[ '--eb-dynimg-border-hover' ] = borderHoverColor;
		}
	}
	if ( ( borderRadius ?? 0 ) > 0 ) {
		styleVars[ '--eb-dynimg-radius' ] = `${ borderRadius }px`;
	}
	if ( frameBgColor && frameBgColor !== 'transparent' ) {
		styleVars[ '--eb-dynimg-bg' ] = frameBgColor;
	}

	const normalShadowCss = resolveShadowPresetCss( shadowPreset );
	const hoverShadowCss = resolveShadowPresetCss( hoverShadowPreset );
	if ( normalShadowCss !== 'none' ) {
		styleVars[ '--eb-dynimg-shadow' ] = normalShadowCss;
	}
	if ( hoverShadowCss !== 'none' ) {
		styleVars[ '--eb-dynimg-shadow-hover' ] = hoverShadowCss;
	}
	if ( ( hoverDuration ?? 400 ) !== 400 ) {
		styleVars[ '--eb-dynimg-dur' ] = `${ hoverDuration }ms`;
	}
	if ( enableHoverZoom ) {
		styleVars[ '--eb-dynimg-zoom-scale' ] = String(
			hoverZoomScale ?? 1.06
		);
	}
	if ( enableHoverLift ) {
		styleVars[ '--eb-dynimg-lift' ] = `${ hoverLiftOffset ?? 4 }px`;
	}
	if ( enableOverlay ) {
		styleVars[ '--eb-dynimg-overlay' ] = overlayColor || 'transparent';
		styleVars[ '--eb-dynimg-overlay-hover' ] =
			overlayHoverColor || overlayColor || 'transparent';
	}

	if ( previewCaptionText ) {
		styleVars[ '--eb-dynimg-cap-align' ] = captionAlign || 'left';
		styleVars[ '--eb-dynimg-cap-py' ] = `${ captionPaddingY ?? 10 }px`;
		styleVars[ '--eb-dynimg-cap-px' ] = `${ captionPaddingX ?? 14 }px`;
		if ( ( captionPlacement || 'below' ) === 'below' ) {
			styleVars[ '--eb-dynimg-cap-gap' ] = `${ captionGap ?? 8 }px`;
		}
		if ( captionFontFamily ) {
			styleVars[ '--eb-dynimg-cap-ff' ] = captionFontFamily;
		}
		if ( captionFontSize ) {
			styleVars[ '--eb-dynimg-cap-fs' ] = /^\d+(\.\d+)?$/.test(
				captionFontSize.trim()
			)
				? `${ captionFontSize.trim() }px`
				: captionFontSize.trim();
		}
		if ( captionFontWeight ) {
			styleVars[ '--eb-dynimg-cap-fw' ] = captionFontWeight;
		}
		if ( captionTextColor ) {
			styleVars[ '--eb-dynimg-cap-color' ] = captionTextColor;
		}
		if ( captionTextHoverColor ) {
			styleVars[ '--eb-dynimg-cap-color-hover' ] = captionTextHoverColor;
		}
		if ( captionBgColor ) {
			styleVars[ '--eb-dynimg-cap-bg' ] = captionBgColor;
		}
		if ( captionBgHoverColor ) {
			styleVars[ '--eb-dynimg-cap-bg-hover' ] = captionBgHoverColor;
		}
	}

	const isPlaceholder = ! previewImageUrl;

	const rootClasses = [
		'eb-dynimg',
		'eb-editor-root',
		widthClass,
		isPlaceholder ? 'eb-dynimg--is-placeholder' : '',
		constrainMaxWidth ? 'eb-dynimg--has-max-w' : '',
		alignDesktop ? `eb-dynimg--align-d-${ alignDesktop }` : '',
		effAlignT ? `eb-dynimg--align-t-${ effAlignT }` : '',
		effAlignM ? `eb-dynimg--align-m-${ effAlignM }` : '',
		`eb-dynimg--d-${ modeDesktop }`,
		`eb-dynimg--t-${ modeTablet }`,
		`eb-dynimg--m-${ modeMobile }`,
		hoverShadowCss !== 'none' ? 'eb-dynimg--has-hover-shadow' : '',
		enableHoverZoom ? 'eb-dynimg--hover-zoom' : '',
		enableHoverLift ? 'eb-dynimg--hover-lift' : '',
		previewCaptionText ? 'eb-dynimg--has-caption' : '',
		previewCaptionText
			? `eb-dynimg--cap-${ captionPlacement || 'below' }`
			: '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const hasAnyHoverTransition =
		enableHoverZoom ||
		enableHoverLift ||
		enableOverlay ||
		hoverShadowCss !== 'none' ||
		Boolean( borderHoverColor ) ||
		( captionSource !== 'none' &&
			captionPlacement === 'overlay' &&
			captionOverlayVisibility === 'hover' );

	const summaryParts = [];
	if ( activeHeightMode === 'ratio' ) {
		const matched = RATIO_OPTIONS.find(
			( r ) => r.value === activeRatioValue
		);
		summaryParts.push( matched?.short || activeRatioValue );
	} else if ( activeHeightMode === 'custom' ) {
		summaryParts.push( `${ activeCustomVal }${ activeCustomUnit }` );
	} else if ( activeHeightMode === 'fill' ) {
		summaryParts.push( __( 'Fill 100%', 'elementary-blocks' ) );
	} else {
		summaryParts.push( __( 'Original', 'elementary-blocks' ) );
	}
	summaryParts.push( ( imageSize || 'full' ).toUpperCase() );
	summaryParts.push( ( loadingMode || 'auto' ).toUpperCase() );

	return (
		<>
			{ effectiveSource === 'media' && mediaId > 0 && (
				<BlockControls>
					<ToolbarGroup>
						<MediaUploadCheck>
							<MediaUpload
								onSelect={ onSelectMedia }
								allowedTypes={ [ 'image' ] }
								value={ mediaId }
								render={ ( { open } ) => (
									<ToolbarButton onClick={ open }>
										{ __( 'Replace', 'elementary-blocks' ) }
									</ToolbarButton>
								) }
							/>
						</MediaUploadCheck>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __( 'Image Source', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<StateTabs
						value={ effectiveSource }
						onChange={ ( nextMode ) =>
							setAttributes( { sourceMode: nextMode } )
						}
						options={ [
							{
								label: __(
									'Media Library',
									'elementary-blocks'
								),
								value: 'media',
							},
							{
								label: __(
									'Dynamic Meta',
									'elementary-blocks'
								),
								value: 'meta',
							},
						] }
						ariaLabel={ __(
							'Image source mode',
							'elementary-blocks'
						) }
					/>

					{ effectiveSource === 'media' ? (
						<div style={ { marginTop: '14px' } }>
							<MediaUploadCheck>
								<MediaUpload
									onSelect={ onSelectMedia }
									allowedTypes={ [ 'image' ] }
									value={ mediaId }
									render={ ( { open } ) => (
										<div
											style={ {
												display: 'flex',
												gap: '8px',
												flexWrap: 'wrap',
											} }
										>
											<Button
												variant="secondary"
												onClick={ open }
											>
												{ mediaId > 0
													? __(
															'Replace Image',
															'elementary-blocks'
													  )
													: __(
															'Select Image',
															'elementary-blocks'
													  ) }
											</Button>
											{ mediaId > 0 && (
												<Button
													variant="tertiary"
													isDestructive={ true }
													onClick={ () =>
														setAttributes( {
															mediaId: 0,
															mediaUrl: '',
															mediaAlt: '',
															mediaCaption: '',
														} )
													}
												>
													{ __(
														'Remove',
														'elementary-blocks'
													) }
												</Button>
											) }
										</div>
									) }
								/>
							</MediaUploadCheck>

							{ mediaId > 0 && (
								<>
									<div style={ { marginTop: '14px' } }>
										<SelectControl
											label={ __(
												'Resolution',
												'elementary-blocks'
											) }
											value={ imageSize || 'full' }
											options={ [
												{
													label: __(
														'Full (Original Resolution)',
														'elementary-blocks'
													),
													value: 'full',
												},
												{
													label: __(
														'Large',
														'elementary-blocks'
													),
													value: 'large',
												},
												{
													label: __(
														'Medium Large',
														'elementary-blocks'
													),
													value: 'medium_large',
												},
												{
													label: __(
														'Medium',
														'elementary-blocks'
													),
													value: 'medium',
												},
											] }
											onChange={ ( val ) =>
												setAttributes( {
													imageSize: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									<div style={ { marginTop: '14px' } }>
										<TextControl
											label={ __(
												'Alt Text Override',
												'elementary-blocks'
											) }
											help={ __(
												'Leave empty to inherit the alt text saved in the Media Library.',
												'elementary-blocks'
											) }
											value={ mediaAlt || '' }
											onChange={ ( val ) =>
												setAttributes( {
													mediaAlt: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>
								</>
							) }
						</div>
					) : (
						<div style={ { marginTop: '14px' } }>
							<TextControl
								label={ __(
									'Custom Field Key (Meta Key)',
									'elementary-blocks'
								) }
								help={ __(
									'Enter the public post meta key storing the attachment ID, image array or direct URL.',
									'elementary-blocks'
								) }
								value={ metaKey || '' }
								placeholder="gallery_img_1"
								onChange={ ( val ) =>
									setAttributes( {
										sourceMode: 'meta',
										metaKey: val,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Resolution',
										'elementary-blocks'
									) }
									value={ imageSize || 'full' }
									options={ [
										{
											label: __(
												'Full (Original Resolution)',
												'elementary-blocks'
											),
											value: 'full',
										},
										{
											label: __(
												'Large',
												'elementary-blocks'
											),
											value: 'large',
										},
										{
											label: __(
												'Medium Large',
												'elementary-blocks'
											),
											value: 'medium_large',
										},
										{
											label: __(
												'Medium',
												'elementary-blocks'
											),
											value: 'medium',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { imageSize: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<TextControl
									label={ __(
										'Fallback Alt Text',
										'elementary-blocks'
									) }
									help={ __(
										'Used when the resolved image has no Media Library alt attribute.',
										'elementary-blocks'
									) }
									value={ altFallback || '' }
									onChange={ ( val ) =>
										setAttributes( { altFallback: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __( 'Layout & Dimensions', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
						centered={ activeAlignVal === 'center' }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Constrain Max Width (px)',
								'elementary-blocks'
							) }
							checked={ Boolean( constrainMaxWidth ) }
							onChange={ ( val ) =>
								setAttributes( { constrainMaxWidth: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ constrainMaxWidth && (
						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Max Width (px)',
									'elementary-blocks'
								) }
								value={ maxWidthPx ?? 480 }
								onChange={ ( val ) =>
									setAttributes( {
										maxWidthPx: val ?? 480,
									} )
								}
								min={ 40 }
								max={ 2000 }
								step={ 10 }
								allowReset={ true }
								resetFallbackValue={ 480 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<div style={ { marginTop: '14px', marginBottom: '6px' } }>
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
							'Responsive frame alignment',
							'elementary-blocks'
						) }
					/>

					<hr className="eb-divider" />

					<SelectControl
						label={
							<ResponsiveLabel
								label={ __(
									'Height Mode',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeHeightMode }
						options={ [
							{
								label: __(
									'Original (Natural Proportions)',
									'elementary-blocks'
								),
								value: 'original',
							},
							{
								label: __(
									'Aspect Ratio',
									'elementary-blocks'
								),
								value: 'ratio',
							},
							{
								label: __(
									'Custom Height (px / vh)',
									'elementary-blocks'
								),
								value: 'custom',
							},
							{
								label: __(
									'Fill Container (100% Stretch)',
									'elementary-blocks'
								),
								value: 'fill',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( {
								[ `heightMode${ activeDevice }` ]: val,
							} )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ activeHeightMode === 'ratio' && (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={
									<ResponsiveLabel
										label={ __(
											'Aspect Ratio',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeRatioValue }
								options={ RATIO_OPTIONS.map(
									( { label, value } ) => ( {
										label,
										value,
									} )
								) }
								onChange={ ( val ) =>
									setAttributes( {
										[ `aspectRatio${ activeDevice }` ]: val,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ activeHeightMode === 'custom' && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={
										<ResponsiveLabel
											label={ __(
												'Height Unit',
												'elementary-blocks'
											) }
											activeDevice={ activeDevice }
											onSelectDevice={ setPreviewDevice }
										/>
									}
									value={ activeCustomUnit }
									options={ [
										{
											label: __(
												'Pixels (px)',
												'elementary-blocks'
											),
											value: 'px',
										},
										{
											label: __(
												'Viewport Height (vh / svh)',
												'elementary-blocks'
											),
											value: 'vh',
										},
									] }
									onChange={ ( nextUnit ) => {
										const updates = {
											[ `customHeightUnit${ activeDevice }` ]:
												nextUnit,
										};
										if (
											nextUnit === 'vh' &&
											activeCustomVal > 100
										) {
											updates[
												`customHeight${ activeDevice }`
											] = 65;
										} else if (
											nextUnit === 'px' &&
											activeCustomVal <= 100
										) {
											updates[
												`customHeight${ activeDevice }`
											] = 480;
										}
										setAttributes( updates );
									} }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={
										<ResponsiveLabel
											label={
												activeCustomUnit === 'vh'
													? __(
															'Frame Height (vh)',
															'elementary-blocks'
													  )
													: __(
															'Frame Height (px)',
															'elementary-blocks'
													  )
											}
											activeDevice={ activeDevice }
											onSelectDevice={ setPreviewDevice }
										/>
									}
									value={ activeCustomVal }
									onChange={ ( val ) =>
										setAttributes( {
											[ `customHeight${ activeDevice }` ]:
												val ??
												( activeCustomUnit === 'vh'
													? 60
													: 480 ),
										} )
									}
									min={ activeCustomUnit === 'vh' ? 10 : 40 }
									max={
										activeCustomUnit === 'vh' ? 100 : 1600
									}
									step={ activeCustomUnit === 'vh' ? 1 : 5 }
									help={
										activeCustomUnit === 'vh'
											? __(
													'Outputs svh fallback automatically to prevent mobile address bar height jumps.',
													'elementary-blocks'
											  )
											: undefined
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }

					{ activeHeightMode === 'fill' && (
						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Minimum Height (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeFillMinH }
								onChange={ ( val ) =>
									setAttributes( {
										[ `fillMinHeight${ activeDevice }` ]:
											val ?? 240,
									} )
								}
								min={ 0 }
								max={ 1200 }
								step={ 10 }
								help={ __(
									'Prevents frame collapse when parent columns stack vertically on smaller screens.',
									'elementary-blocks'
								) }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ hasAnyFramedMode && (
						<>
							<hr className="eb-divider" />

							<SelectControl
								label={ __( 'Image Fit', 'elementary-blocks' ) }
								value={ objectFit || 'cover' }
								options={ [
									{
										label: __(
											'Cover (Fill Frame Completely)',
											'elementary-blocks'
										),
										value: 'cover',
									},
									{
										label: __(
											'Contain (Show Full Uncropped Image)',
											'elementary-blocks'
										),
										value: 'contain',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { objectFit: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							{ ( objectFit || 'cover' ) === 'cover' && (
								<div style={ { marginTop: '14px' } }>
									<FocalPointPicker
										label={ __(
											'Focal Point',
											'elementary-blocks'
										) }
										url={
											previewImageUrl ||
											FOCAL_PLACEHOLDER_SVG
										}
										value={ { x: fpX, y: fpY } }
										onChange={ ( nextPoint ) =>
											setAttributes( {
												focalPoint: nextPoint,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>
							) }
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __( 'Link & Loading', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Click Action', 'elementary-blocks' ) }
						value={ clickAction || 'none' }
						options={ [
							{
								label: __( 'None', 'elementary-blocks' ),
								value: 'none',
							},
							{
								label: __( 'Custom Link', 'elementary-blocks' ),
								value: 'link',
							},
							{
								label: __(
									'Fullscreen Lightbox',
									'elementary-blocks'
								),
								value: 'lightbox',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { clickAction: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ clickAction === 'link' && (
						<>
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

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Loading Priority', 'elementary-blocks' ) }
						value={ loadingMode || 'auto' }
						options={ [
							{
								label: __(
									'Auto (Smart LCP Default)',
									'elementary-blocks'
								),
								value: 'auto',
							},
							{
								label: __(
									'Lazy (Below the Fold)',
									'elementary-blocks'
								),
								value: 'lazy',
							},
							{
								label: __(
									'Eager (Above the Fold / Hero)',
									'elementary-blocks'
								),
								value: 'eager',
							},
						] }
						help={ __(
							'Auto lets WordPress prioritize above-the-fold LCP images and lazy-load lower sections automatically.',
							'elementary-blocks'
						) }
						onChange={ ( val ) =>
							setAttributes( { loadingMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Caption', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Caption Source', 'elementary-blocks' ) }
						value={ captionSource || 'none' }
						options={ [
							{
								label: __( 'None', 'elementary-blocks' ),
								value: 'none',
							},
							{
								label: __(
									'Media Library Caption',
									'elementary-blocks'
								),
								value: 'media',
							},
							{
								label: __( 'Custom Text', 'elementary-blocks' ),
								value: 'custom',
							},
							{
								label: __(
									'Dynamic Post Meta',
									'elementary-blocks'
								),
								value: 'meta',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { captionSource: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ captionSource === 'custom' && (
						<div style={ { marginTop: '14px' } }>
							<TextControl
								label={ __(
									'Custom Caption',
									'elementary-blocks'
								) }
								value={ captionCustomText || '' }
								onChange={ ( val ) =>
									setAttributes( { captionCustomText: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ captionSource === 'meta' && (
						<div style={ { marginTop: '14px' } }>
							<TextControl
								label={ __(
									'Caption Meta Key',
									'elementary-blocks'
								) }
								value={ captionMetaKey || '' }
								placeholder="photo_credit"
								onChange={ ( val ) =>
									setAttributes( { captionMetaKey: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ captionSource && captionSource !== 'none' && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __(
										'Placement',
										'elementary-blocks'
									) }
									value={ captionPlacement || 'below' }
									options={ [
										{
											label: __(
												'Below Image',
												'elementary-blocks'
											),
											value: 'below',
										},
										{
											label: __(
												'Overlay (Bottom Bar)',
												'elementary-blocks'
											),
											value: 'overlay',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( {
											captionPlacement: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							{ captionPlacement === 'overlay' && (
								<div style={ { marginTop: '14px' } }>
									<SelectControl
										label={ __(
											'Overlay Visibility',
											'elementary-blocks'
										) }
										value={
											captionOverlayVisibility || 'always'
										}
										options={ [
											{
												label: __(
													'Always Visible',
													'elementary-blocks'
												),
												value: 'always',
											},
											{
												label: __(
													'Reveal on Hover',
													'elementary-blocks'
												),
												value: 'hover',
											},
										] }
										onChange={ ( val ) =>
											setAttributes( {
												captionOverlayVisibility: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							) }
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
					title={ __( 'Frame & Hover', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __( 'Border Width (px)', 'elementary-blocks' ) }
						value={ borderWidth ?? 0 }
						onChange={ ( val ) =>
							setAttributes( { borderWidth: val ?? 0 } )
						}
						min={ 0 }
						max={ 24 }
						step={ 1 }
						allowReset={ true }
						resetFallbackValue={ 0 }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<RangeControl
							label={ __(
								'Border Radius (px)',
								'elementary-blocks'
							) }
							value={ borderRadius ?? 0 }
							onChange={ ( val ) =>
								setAttributes( { borderRadius: val ?? 0 } )
							}
							min={ 0 }
							max={ 160 }
							step={ 1 }
							allowReset={ true }
							resetFallbackValue={ 0 }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<ThemeColorControl
							label={ __(
								'Frame Background',
								'elementary-blocks'
							) }
							value={ frameBgColor }
							defaultValue="transparent"
							palettes={ palettes }
							onChange={ ( val ) =>
								setAttributes( { frameBgColor: val } )
							}
						/>
					</div>

					<hr className="eb-divider" />

					<StateTabs
						value={ frameStateTab }
						onChange={ setFrameStateTab }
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
							'Frame border and shadow state',
							'elementary-blocks'
						) }
					/>

					{ frameStateTab === 'normal' ? (
						<div style={ { marginTop: '12px' } }>
							{ ( borderWidth ?? 0 ) > 0 && (
								<div style={ { marginBottom: '12px' } }>
									<ThemeColorControl
										label={ __(
											'Border Color',
											'elementary-blocks'
										) }
										value={ borderColor }
										defaultValue="transparent"
										palettes={ palettes }
										onChange={ ( val ) =>
											setAttributes( {
												borderColor: val,
											} )
										}
									/>
								</div>
							) }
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
						</div>
					) : (
						<div style={ { marginTop: '12px' } }>
							{ ( borderWidth ?? 0 ) > 0 && (
								<div style={ { marginBottom: '12px' } }>
									<ThemeColorControl
										label={ __(
											'Hover Border Color',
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
							) }
							<SelectControl
								label={ __(
									'Hover Shadow',
									'elementary-blocks'
								) }
								value={ hoverShadowPreset || 'none' }
								options={ SHADOW_OPTIONS }
								onChange={ ( val ) =>
									setAttributes( { hoverShadowPreset: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<hr className="eb-divider" />

					<ToggleControl
						label={ __( 'Hover Image Zoom', 'elementary-blocks' ) }
						checked={ Boolean( enableHoverZoom ) }
						onChange={ ( val ) =>
							setAttributes( { enableHoverZoom: val } )
						}
						__nextHasNoMarginBottom={ true }
					/>

					{ enableHoverZoom && (
						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Zoom Scale',
									'elementary-blocks'
								) }
								value={ hoverZoomScale ?? 1.06 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverZoomScale: val ?? 1.06,
									} )
								}
								min={ 1.01 }
								max={ 1.3 }
								step={ 0.01 }
								allowReset={ true }
								resetFallbackValue={ 1.06 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Hover Frame Lift',
								'elementary-blocks'
							) }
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
								value={ hoverLiftOffset ?? 4 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverLiftOffset: val ?? 4,
									} )
								}
								min={ 1 }
								max={ 24 }
								step={ 1 }
								allowReset={ true }
								resetFallbackValue={ 4 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __( 'Color Overlay', 'elementary-blocks' ) }
							checked={ Boolean( enableOverlay ) }
							onChange={ ( val ) =>
								setAttributes( { enableOverlay: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ enableOverlay && (
						<div
							className="eb-color-group"
							style={ { marginTop: '12px', marginBottom: 0 } }
						>
							<ThemeColorControl
								label={ __(
									'Normal Overlay',
									'elementary-blocks'
								) }
								value={ overlayColor }
								defaultValue="transparent"
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { overlayColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Hover Overlay',
									'elementary-blocks'
								) }
								value={ overlayHoverColor }
								defaultValue="rgba(15, 23, 42, 0.28)"
								palettes={ palettes }
								onChange={ ( val ) =>
									setAttributes( { overlayHoverColor: val } )
								}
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
								value={ hoverDuration ?? 400 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverDuration: val ?? 400,
									} )
								}
								min={ 100 }
								max={ 1500 }
								step={ 50 }
								allowReset={ true }
								resetFallbackValue={ 400 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>

				{ captionSource && captionSource !== 'none' && (
					<PanelBody
						title={ __( 'Caption Styling', 'elementary-blocks' ) }
						initialOpen={ false }
					>
						<StateTabs
							value={ captionAlign || 'left' }
							onChange={ ( val ) =>
								setAttributes( { captionAlign: val } )
							}
							options={ [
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
								'Caption text alignment',
								'elementary-blocks'
							) }
						/>

						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Font Family',
									'elementary-blocks'
								) }
								value={ captionFontFamily || '' }
								options={ fontOptions }
								onChange={ ( val ) =>
									setAttributes( { captionFontFamily: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '14px' } }>
							<TextControl
								label={ __( 'Font Size', 'elementary-blocks' ) }
								value={ captionFontSize || '' }
								placeholder="0.875rem"
								onChange={ ( val ) =>
									setAttributes( { captionFontSize: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Font Weight',
									'elementary-blocks'
								) }
								value={ captionFontWeight || '' }
								options={ [
									{
										label: __(
											'Inherit',
											'elementary-blocks'
										),
										value: '',
									},
									{ label: '300', value: '300' },
									{ label: '400', value: '400' },
									{ label: '500', value: '500' },
									{ label: '600', value: '600' },
									{ label: '700', value: '700' },
									{ label: '800', value: '800' },
								] }
								onChange={ ( val ) =>
									setAttributes( { captionFontWeight: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={ __(
									'Vertical Padding (px)',
									'elementary-blocks'
								) }
								value={ captionPaddingY ?? 10 }
								onChange={ ( val ) =>
									setAttributes( {
										captionPaddingY: val ?? 10,
									} )
								}
								min={ 0 }
								max={ 60 }
								step={ 1 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={ __(
									'Horizontal Padding (px)',
									'elementary-blocks'
								) }
								value={ captionPaddingX ?? 14 }
								onChange={ ( val ) =>
									setAttributes( {
										captionPaddingX: val ?? 14,
									} )
								}
								min={ 0 }
								max={ 80 }
								step={ 1 }
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						{ ( captionPlacement || 'below' ) === 'below' && (
							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Top Gap (px)',
										'elementary-blocks'
									) }
									value={ captionGap ?? 8 }
									onChange={ ( val ) =>
										setAttributes( {
											captionGap: val ?? 8,
										} )
									}
									min={ 0 }
									max={ 48 }
									step={ 1 }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						) }

						<hr className="eb-divider" />

						<StateTabs
							value={ captionStateTab }
							onChange={ setCaptionStateTab }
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
								'Caption color state',
								'elementary-blocks'
							) }
						/>

						{ captionStateTab === 'normal' ? (
							<div
								className="eb-color-group"
								style={ {
									marginTop: '12px',
									marginBottom: 0,
								} }
							>
								<ThemeColorControl
									label={ __(
										'Text Color',
										'elementary-blocks'
									) }
									value={ captionTextColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											captionTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Background Color',
										'elementary-blocks'
									) }
									value={ captionBgColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( { captionBgColor: val } )
									}
								/>
							</div>
						) : (
							<div
								className="eb-color-group"
								style={ {
									marginTop: '12px',
									marginBottom: 0,
								} }
							>
								<ThemeColorControl
									label={ __(
										'Hover Text Color',
										'elementary-blocks'
									) }
									value={ captionTextHoverColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											captionTextHoverColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Background',
										'elementary-blocks'
									) }
									value={ captionBgHoverColor }
									defaultValue=""
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											captionBgHoverColor: val,
										} )
									}
								/>
							</div>
						) }
					</PanelBody>
				) }
			</InspectorControls>

			<figure { ...blockProps }>
				<div className="eb-dynimg__frame">
					{ previewImageUrl ? (
						<div className="eb-dynimg__media">
							<img
								className="eb-dynimg__img"
								src={ previewImageUrl }
								alt={
									effectiveSource === 'media'
										? mediaAlt || ''
										: altFallback || ''
								}
							/>
							{ enableOverlay && (
								<span
									className="eb-dynimg__overlay"
									aria-hidden="true"
								/>
							) }
							{ effectiveSource === 'meta' && metaKey && (
								<span className="eb-dynimg__badge">
									{ sprintf(
										/* translators: %s: Post meta key. */
										__( 'Meta: %s', 'elementary-blocks' ),
										metaKey
									) }
								</span>
							) }
						</div>
					) : (
						<div className="eb-dynimg__placeholder">
							<span
								className="eb-dynimg__icon"
								aria-hidden="true"
							>
								{ BLOCK_ICONS.dynamicImage }
							</span>
							<span className="eb-dynimg__label">
								{ effectiveSource === 'meta'
									? metaKey
										? sprintf(
												/* translators: %s: Custom field (post meta) key name. */
												__(
													'Dynamic Meta: %s',
													'elementary-blocks'
												),
												metaKey
										  )
										: __(
												'Dynamic Meta — Enter Meta Key in Sidebar',
												'elementary-blocks'
										  )
									: __(
											'Elementary Dynamic Image',
											'elementary-blocks'
									  ) }
							</span>
							<span className="eb-dynimg__meta">
								{ summaryParts.join( ' · ' ) }
							</span>

							{ effectiveSource === 'media' && (
								<div className="eb-dynimg__actions">
									<MediaUploadCheck>
										<MediaUpload
											onSelect={ onSelectMedia }
											allowedTypes={ [ 'image' ] }
											value={ mediaId }
											render={ ( { open } ) => (
												<Button
													variant="primary"
													size="small"
													onClick={ open }
												>
													{ __(
														'Select Image',
														'elementary-blocks'
													) }
												</Button>
											) }
										/>
									</MediaUploadCheck>
									<Button
										variant="secondary"
										size="small"
										onClick={ () =>
											setAttributes( {
												sourceMode: 'meta',
											} )
										}
									>
										{ __(
											'Use Dynamic Meta',
											'elementary-blocks'
										) }
									</Button>
								</div>
							) }
						</div>
					) }
				</div>

				{ previewCaptionText && (
					<figcaption
						className={ `eb-dynimg__caption eb-dynimg__caption--${
							captionPlacement || 'below'
						}` }
					>
						{ previewCaptionText }
					</figcaption>
				) }
			</figure>
		</>
	);
}