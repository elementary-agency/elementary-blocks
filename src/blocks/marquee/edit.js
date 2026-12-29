import { __ } from '@wordpress/i18n';
import { useState, useEffect, useRef } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	BlockControls,
	InnerBlocks,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	RangeControl,
	ToggleControl,
	TextControl,
	ToolbarGroup,
	ToolbarButton,
	Notice,
} from '@wordpress/components';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useFontLibraryOptions,
	buildWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
	ThemeColorControl,
	EntranceMotionControl,
} from '../../shared/components';

const INITIAL_TEMPLATE = [
	[
		'core/paragraph',
		{
			placeholder: __(
				'Type announcement or slogan text or insert headings, badges and logos…',
				'elementary-blocks'
			),
		},
	],
];

const SEPARATOR_MAP = {
	none: '',
	dot: '•',
	star: '✦',
	sparkle: '✧',
	diamond: '◆',
	slash: '/',
	dash: '—',
};

const SHADOW_PRESETS = {
	none: 'none',
	sm: '0 2px 8px rgba(15, 23, 42, 0.06)',
	md: '0 8px 24px rgba(15, 23, 42, 0.08)',
	lg: '0 16px 36px rgba(15, 23, 42, 0.12)',
};

const WEIGHT_OPTIONS = [
	{ label: __( 'Inherit', 'elementary-blocks' ), value: '' },
	{ label: '100 (Thin)', value: '100' },
	{ label: '200 (Extra Light)', value: '200' },
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra Bold)', value: '800' },
];

function normalizeCssFontSize( raw ) {
	if ( ! raw || typeof raw !== 'string' ) {
		return '';
	}
	const trimmed = raw.trim();
	if ( ! trimmed ) {
		return '';
	}
	if ( /^\d+(\.\d+)?$/.test( trimmed ) ) {
		return `${ trimmed }px`;
	}
	return trimmed;
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		direction,
		durationDesktop,
		durationTablet,
		durationMobile,
		pauseOnHover,
		repeatCount,
		gapDesktop,
		gapTablet,
		gapMobile,
		preventTextWrap,
		edgeFade,
		edgeFadeWidthDesktop,
		edgeFadeWidthTablet,
		edgeFadeWidthMobile,
		separatorType,
		separatorCustom,
		separatorSize,
		separatorColor,
		mediaHeightDesktop,
		mediaHeightTablet,
		mediaHeightMobile,
		grayscaleMedia,
		mediaOpacity,
		linkUrl,
		linkNewTab,
		linkAriaLabel,
		paddingYDesktop,
		paddingYTablet,
		paddingYMobile,
		paddingXDesktop,
		paddingXTablet,
		paddingXMobile,
		bgColor,
		bgHoverColor,
		borderMode,
		borderWidth,
		borderRadius,
		borderColor,
		borderHoverColor,
		boxShadow,
		boxHoverShadow,
		fontFamily,
		fontSizeDesktop,
		fontSizeTablet,
		fontSizeMobile,
		fontWeight,
		letterSpacing,
		textTransform,
		textColor,
		textHoverColor,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const editorColorPalettes = useEditorColorPalettes();
	const fontFamilies = useFontLibraryOptions();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const [ previewMotion, setPreviewMotion ] = useState( false );
	const [ boxStateTab, setBoxStateTab ] = useState( 'normal' );
	const [ textStateTab, setTextStateTab ] = useState( 'normal' );

	const viewportRef = useRef( null );
	const primaryGroupRef = useRef( null );

	const { hasChildBlocks, hasSelectedInnerBlock, childSnapshot } = useSelect(
		( select ) => {
			const blockEditor = select( 'core/block-editor' );
			const children = blockEditor?.getBlocks?.( clientId ) || [];
			const innerSelected =
				blockEditor?.hasSelectedInnerBlock?.( clientId, true ) || false;

			return {
				hasChildBlocks: children.length > 0,
				hasSelectedInnerBlock: innerSelected,
				childSnapshot: JSON.stringify(
					children.map( ( b ) => [ b.clientId, b.attributes ] )
				),
			};
		},
		[ clientId ]
	);

	const isPreviewRunning =
		previewMotion && hasChildBlocks && ! hasSelectedInnerBlock;

	useEffect( () => {
		const viewportEl = viewportRef.current;
		const primaryEl = primaryGroupRef.current;
		if ( ! isPreviewRunning || ! viewportEl || ! primaryEl ) {
			return undefined;
		}

		const clones = [];
		const copies = Math.max( 1, ( repeatCount || 5 ) - 1 );

		for ( let i = 0; i < copies; i++ ) {
			const clone = primaryEl.cloneNode( true );
			clone.classList.remove( 'eb-marquee__group--primary' );
			clone.classList.add( 'eb-marquee__group--clone' );
			clone.setAttribute( 'aria-hidden', 'true' );
			clone
				.querySelectorAll( '[id]' )
				.forEach( ( el ) => el.removeAttribute( 'id' ) );
			clone
				.querySelectorAll( '.block-list-appender' )
				.forEach( ( el ) => el.remove() );
			viewportEl.appendChild( clone );
			clones.push( clone );
		}

		return () => {
			clones.forEach( ( clone ) => {
				if ( clone.parentNode === viewportEl ) {
					viewportEl.removeChild( clone );
				}
			} );
		};
	}, [ isPreviewRunning, repeatCount, childSnapshot, separatorType, separatorCustom ] );

	const getResponsiveValue = ( baseName ) =>
		attributes[ `${ baseName }${ activeDevice }` ];

	const setResponsiveValue = ( baseName, nextValue ) => {
		setAttributes( {
			[ `${ baseName }${ activeDevice }` ]: nextValue,
		} );
	};

	const activeDuration = getResponsiveValue( 'duration' ) ?? 24;
	const activeGap = getResponsiveValue( 'gap' ) ?? 56;
	const activeFadeWidth = getResponsiveValue( 'edgeFadeWidth' ) ?? 64;
	const activeMediaHeight = getResponsiveValue( 'mediaHeight' ) ?? 0;
	const activePadY = getResponsiveValue( 'paddingY' ) ?? 14;
	const activePadX = getResponsiveValue( 'paddingX' ) ?? 0;
	const activeFontSize = getResponsiveValue( 'fontSize' ) || '';

	const resolvedSepChar =
		separatorType === 'custom'
			? ( separatorCustom || '' ).trim()
			: SEPARATOR_MAP[ separatorType ] || '';

	const hasSeparator = Boolean(
		separatorType !== 'none' && resolvedSepChar !== ''
	);

	const effectiveBg = bgColor || 'transparent';
	const effectiveBgHover = bgHoverColor || effectiveBg;
	const effectiveBorder = borderColor || 'transparent';
	const effectiveBorderHover = borderHoverColor || effectiveBorder;
	const effectiveShadow = SHADOW_PRESETS[ boxShadow ] || 'none';
	const effectiveHoverShadow =
		SHADOW_PRESETS[ boxHoverShadow ] || effectiveShadow;

	const fsD = normalizeCssFontSize( fontSizeDesktop );
	const fsT = normalizeCssFontSize( fontSizeTablet ) || fsD;
	const fsM = normalizeCssFontSize( fontSizeMobile ) || fsT || fsD;

	const styleVars = {
		...widthVars,
		'--eb-mq-dur-desktop': `${ durationDesktop ?? 24 }s`,
		'--eb-mq-dur-tablet': `${ durationTablet ?? 20 }s`,
		'--eb-mq-dur-mobile': `${ durationMobile ?? 16 }s`,
		'--eb-mq-gap-desktop': `${ gapDesktop ?? 56 }px`,
		'--eb-mq-gap-tablet': `${ gapTablet ?? 40 }px`,
		'--eb-mq-gap-mobile': `${ gapMobile ?? 28 }px`,
		'--eb-mq-fade-desktop': `${ edgeFadeWidthDesktop ?? 64 }px`,
		'--eb-mq-fade-tablet': `${ edgeFadeWidthTablet ?? 44 }px`,
		'--eb-mq-fade-mobile': `${ edgeFadeWidthMobile ?? 28 }px`,
		'--eb-mq-media-h-desktop':
			mediaHeightDesktop > 0 ? `${ mediaHeightDesktop }px` : 'auto',
		'--eb-mq-media-h-tablet':
			mediaHeightTablet > 0 ? `${ mediaHeightTablet }px` : 'auto',
		'--eb-mq-media-h-mobile':
			mediaHeightMobile > 0 ? `${ mediaHeightMobile }px` : 'auto',
		'--eb-mq-media-opacity': String(
			Math.max( 10, Math.min( 100, mediaOpacity ?? 100 ) ) / 100
		),
		'--eb-mq-py-desktop': `${ paddingYDesktop ?? 14 }px`,
		'--eb-mq-py-tablet': `${ paddingYTablet ?? 12 }px`,
		'--eb-mq-py-mobile': `${ paddingYMobile ?? 10 }px`,
		'--eb-mq-px-desktop': `${ paddingXDesktop ?? 0 }px`,
		'--eb-mq-px-tablet': `${ paddingXTablet ?? 0 }px`,
		'--eb-mq-px-mobile': `${ paddingXMobile ?? 0 }px`,
		'--eb-mq-bg': effectiveBg,
		'--eb-mq-hover-bg': effectiveBgHover,
		'--eb-mq-border-color': effectiveBorder,
		'--eb-mq-border-hover-color': effectiveBorderHover,
		'--eb-mq-bw': `${ borderWidth ?? 0 }px`,
		'--eb-mq-radius': `${ borderRadius ?? 0 }px`,
		'--eb-mq-shadow': effectiveShadow,
		'--eb-mq-hover-shadow': effectiveHoverShadow,
		'--eb-mq-sep-size': `${ separatorSize ?? 16 }px`,
	};

	if ( hasSeparator ) {
		const escapedCssChar = resolvedSepChar
			.replace( /\\/g, '\\\\' )
			.replace( /"/g, '\\"' );
		styleVars[ '--eb-mq-sep-content' ] = `"${ escapedCssChar }"`;
	}
	if ( separatorColor ) {
		styleVars[ '--eb-mq-sep-color' ] = separatorColor;
	}
	if ( fontFamily ) {
		styleVars[ '--eb-mq-ff' ] = fontFamily;
	}
	if ( fsD ) {
		styleVars[ '--eb-mq-fs-desktop' ] = fsD;
	}
	if ( fsT ) {
		styleVars[ '--eb-mq-fs-tablet' ] = fsT;
	}
	if ( fsM ) {
		styleVars[ '--eb-mq-fs-mobile' ] = fsM;
	}
	if ( fontWeight ) {
		styleVars[ '--eb-mq-fw' ] = fontWeight;
	}
	if ( letterSpacing ) {
		styleVars[ '--eb-mq-ls' ] = letterSpacing;
	}
	if ( textTransform ) {
		styleVars[ '--eb-mq-tt' ] = textTransform;
	}
	if ( textColor ) {
		styleVars[ '--eb-mq-color' ] = textColor;
	}
	if ( textHoverColor ) {
		styleVars[ '--eb-mq-hover-color' ] = textHoverColor;
	}

	const hasActiveMediaHeight =
		( activeDevice === 'Desktop' && mediaHeightDesktop > 0 ) ||
		( activeDevice === 'Tablet' && mediaHeightTablet > 0 ) ||
		( activeDevice === 'Mobile' && mediaHeightMobile > 0 );

	const rootClasses = [
		'eb-marquee',
		'eb-editor-root',
		'eb-marquee--editor',
		widthClass,
		`eb-marquee--dir-${ direction || 'left' }`,
		`eb-marquee--border-${ borderMode || 'all' }`,
		pauseOnHover ? 'eb-marquee--pause-hover' : '',
		preventTextWrap ? 'eb-marquee--nowrap' : '',
		edgeFade ? 'eb-marquee--edge-fade' : '',
		hasSeparator ? 'eb-marquee--has-sep' : '',
		grayscaleMedia ? 'eb-marquee--grayscale' : '',
		hasActiveMediaHeight ? 'eb-marquee--editor-fixed-media' : '',
		isPreviewRunning
			? 'eb-marquee--editor-running'
			: 'eb-marquee--editor-static',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{
			ref: primaryGroupRef,
			className: 'eb-marquee__group eb-marquee__group--primary',
		},
		{
			template: INITIAL_TEMPLATE,
			templateLock: false,
			orientation: 'horizontal',
			renderAppender: InnerBlocks.ButtonBlockAppender,
		}
	);

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton
						isPressed={ previewMotion }
						onClick={ () =>
							setPreviewMotion( ( current ) => ! current )
						}
					>
						{ previewMotion
							? __( '⏸ Edit Static', 'elementary-blocks' )
							: __( '▶ Preview Motion', 'elementary-blocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				<PanelBody
					title={ __(
						'Marquee Motion & Layout',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<ToggleControl
						label={ __(
							'Preview Live Animation in Editor',
							'elementary-blocks'
						) }
						help={ __(
							'Automatically pauses whenever you click an inner block to edit its content.',
							'elementary-blocks'
						) }
						checked={ previewMotion }
						onChange={ setPreviewMotion }
						__nextHasNoMarginBottom={ true }
					/>

					{ previewMotion && hasSelectedInnerBlock && (
						<div style={ { marginTop: '10px' } }>
							<Notice
								status="info"
								isDismissible={ false }
								className="eb-marquee-notice"
							>
								{ __(
									'Preview paused while editing inner block. Select the parent Marquee block to resume motion.',
									'elementary-blocks'
								) }
							</Notice>
						</div>
					) }

					<hr className="eb-divider" />

					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
					/>

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Scroll Direction', 'elementary-blocks' ) }
						value={ direction || 'left' }
						options={ [
							{
								label: __(
									'Right to Left (← Standard)',
									'elementary-blocks'
								),
								value: 'left',
							},
							{
								label: __(
									'Left to Right (→ Reverse)',
									'elementary-blocks'
								),
								value: 'right',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { direction: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Cycle Duration (sec — lower is faster)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeDuration }
							min={ 3 }
							max={ 120 }
							step={ 1 }
							onChange={ ( val ) =>
								setResponsiveValue( 'duration', val ?? 24 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Item & Repeat Gap (px)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeGap }
							min={ 8 }
							max={ 180 }
							step={ 2 }
							onChange={ ( val ) =>
								setResponsiveValue( 'gap', val ?? 56 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<RangeControl
							label={ __(
								'Seamless Track Copies',
								'elementary-blocks'
							) }
							help={ __(
								'Use 5–8 copies for short single phrases on wide screens; 2–4 copies is plenty for multi-logo strips.',
								'elementary-blocks'
							) }
							value={ repeatCount ?? 5 }
							min={ 2 }
							max={ 10 }
							step={ 1 }
							onChange={ ( val ) =>
								setAttributes( { repeatCount: val ?? 5 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Pause on Hover & Keyboard Focus',
								'elementary-blocks'
							) }
							checked={ Boolean( pauseOnHover ) }
							onChange={ ( val ) =>
								setAttributes( { pauseOnHover: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<div style={ { marginTop: '10px' } }>
						<ToggleControl
							label={ __(
								'Keep Text Single-Line (No Wrap)',
								'elementary-blocks'
							) }
							checked={ Boolean( preventTextWrap ) }
							onChange={ ( val ) =>
								setAttributes( { preventTextWrap: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<div style={ { marginTop: '10px' } }>
						<ToggleControl
							label={ __(
								'Soft Edge Fade Mask',
								'elementary-blocks'
							) }
							checked={ Boolean( edgeFade ) }
							onChange={ ( val ) =>
								setAttributes( { edgeFade: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ edgeFade && (
						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Edge Fade Width (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeFadeWidth }
								min={ 12 }
								max={ 200 }
								step={ 4 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'edgeFadeWidth',
										val ?? 64
									)
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Separators, Logos & Strip Link',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __(
							'Auto Separator Between Items',
							'elementary-blocks'
						) }
						value={ separatorType || 'none' }
						options={ [
							{
								label: __(
									'None (Gap Only)',
									'elementary-blocks'
								),
								value: 'none',
							},
							{
								label: __( 'Bullet Dot ( • )', 'elementary-blocks' ),
								value: 'dot',
							},
							{
								label: __( 'Four-Point Star ( ✦ )', 'elementary-blocks' ),
								value: 'star',
							},
							{
								label: __( 'Outline Sparkle ( ✧ )', 'elementary-blocks' ),
								value: 'sparkle',
							},
							{
								label: __( 'Diamond ( ◆ )', 'elementary-blocks' ),
								value: 'diamond',
							},
							{
								label: __( 'Slash ( / )', 'elementary-blocks' ),
								value: 'slash',
							},
							{
								label: __( 'Em Dash ( — )', 'elementary-blocks' ),
								value: 'dash',
							},
							{
								label: __(
									'Custom Symbol / Text',
									'elementary-blocks'
								),
								value: 'custom',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { separatorType: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ separatorType === 'custom' && (
						<div style={ { marginTop: '12px' } }>
							<TextControl
								label={ __(
									'Custom Separator Text',
									'elementary-blocks'
								) }
								value={ separatorCustom || '' }
								placeholder="•"
								onChange={ ( val ) =>
									setAttributes( {
										separatorCustom: val.slice( 0, 12 ),
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ separatorType !== 'none' && (
						<>
							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Separator Size (px)',
										'elementary-blocks'
									) }
									value={ separatorSize ?? 16 }
									min={ 8 }
									max={ 64 }
									onChange={ ( val ) =>
										setAttributes( {
											separatorSize: val ?? 16,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
							<div
								className="eb-color-group"
								style={ { marginTop: '12px' } }
							>
								<ThemeColorControl
									label={ __(
										'Separator Color',
										'elementary-blocks'
									) }
									value={ separatorColor }
									defaultValue=""
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											separatorColor: val,
										} )
									}
								/>
							</div>
						</>
					) }

					<hr className="eb-divider" />

					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Uniform Media / Logo Height (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						help={ __(
							'0 = keep original image dimensions. Set e.g. 36px to normalize client logos into a uniform ticker.',
							'elementary-blocks'
						) }
						value={ activeMediaHeight }
						min={ 0 }
						max={ 220 }
						step={ 2 }
						onChange={ ( val ) =>
							setResponsiveValue( 'mediaHeight', val ?? 0 )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<ToggleControl
							label={ __(
								'Grayscale Media (Full Color on Hover)',
								'elementary-blocks'
							) }
							checked={ Boolean( grayscaleMedia ) }
							onChange={ ( val ) =>
								setAttributes( { grayscaleMedia: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Media Resting Opacity (%)',
								'elementary-blocks'
							) }
							value={ mediaOpacity ?? 100 }
							min={ 20 }
							max={ 100 }
							step={ 5 }
							onChange={ ( val ) =>
								setAttributes( { mediaOpacity: val ?? 100 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="eb-divider" />

					<TextControl
						label={ __(
							'Whole Strip Link URL (Optional)',
							'elementary-blocks'
						) }
						value={ linkUrl || '' }
						placeholder="https://"
						help={ __(
							'Turns the entire announcement bar into a clickable link.',
							'elementary-blocks'
						) }
						onChange={ ( val ) =>
							setAttributes( { linkUrl: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ linkUrl && (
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
										'Accessible Link Label',
										'elementary-blocks'
									) }
									value={ linkAriaLabel || '' }
									placeholder={ __(
										'e.g. View current promotion',
										'elementary-blocks'
									) }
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
					title={ __(
						'Strip Container & Borders',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Vertical Padding (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activePadY }
						min={ 0 }
						max={ 120 }
						step={ 2 }
						onChange={ ( val ) =>
							setResponsiveValue( 'paddingY', val ?? 14 )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Horizontal Outer Padding (px)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activePadX }
							min={ 0 }
							max={ 120 }
							step={ 2 }
							onChange={ ( val ) =>
								setResponsiveValue( 'paddingX', val ?? 0 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Border Placement', 'elementary-blocks' ) }
						value={ borderMode || 'all' }
						options={ [
							{
								label: __(
									'All 4 Sides (Box / Pill)',
									'elementary-blocks'
								),
								value: 'all',
							},
							{
								label: __(
									'Top & Bottom Only (Editorial Strip)',
									'elementary-blocks'
								),
								value: 'top-bottom',
							},
							{
								label: __( 'Top Border Only', 'elementary-blocks' ),
								value: 'top',
							},
							{
								label: __(
									'Bottom Border Only',
									'elementary-blocks'
								),
								value: 'bottom',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { borderMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Border Width (px)',
								'elementary-blocks'
							) }
							value={ borderWidth ?? 0 }
							min={ 0 }
							max={ 8 }
							onChange={ ( val ) =>
								setAttributes( { borderWidth: val ?? 0 } )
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
							value={ borderRadius ?? 0 }
							min={ 0 }
							max={ 999 }
							onChange={ ( val ) =>
								setAttributes( { borderRadius: val ?? 0 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<StateTabs
						value={ boxStateTab }
						onChange={ setBoxStateTab }
						ariaLabel={ __(
							'Strip container color state',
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
						] }
					/>

					<div className="eb-color-group">
						{ boxStateTab === 'normal' ? (
							<>
								<ThemeColorControl
									label={ __(
										'Background',
										'elementary-blocks'
									) }
									value={ bgColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( { bgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Border Color',
										'elementary-blocks'
									) }
									value={ borderColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( { borderColor: val } )
									}
								/>
								<SelectControl
									label={ __(
										'Box Shadow',
										'elementary-blocks'
									) }
									value={ boxShadow || 'none' }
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
									] }
									onChange={ ( val ) =>
										setAttributes( { boxShadow: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</>
						) : (
							<>
								<ThemeColorControl
									label={ __(
										'Hover Background',
										'elementary-blocks'
									) }
									value={ bgHoverColor || bgColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( { bgHoverColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Border Color',
										'elementary-blocks'
									) }
									value={ borderHoverColor || borderColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											borderHoverColor: val,
										} )
									}
								/>
								<SelectControl
									label={ __(
										'Hover Box Shadow',
										'elementary-blocks'
									) }
									value={ boxHoverShadow || 'none' }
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
									] }
									onChange={ ( val ) =>
										setAttributes( { boxHoverShadow: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</>
						) }
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Strip Typography & Text Color',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __(
							'Font Family (WP Font Library)',
							'elementary-blocks'
						) }
						value={ fontFamily }
						options={ fontFamilies }
						onChange={ ( val ) =>
							setAttributes( { fontFamily: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<TextControl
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
							placeholder={ __(
								'Inherit (e.g. 42px or 2.5rem)',
								'elementary-blocks'
							) }
							value={ activeFontSize }
							onChange={ ( val ) =>
								setResponsiveValue( 'fontSize', val )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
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
						<SelectControl
							label={ __( 'Letter Case', 'elementary-blocks' ) }
							value={ textTransform }
							options={ [
								{
									label: __(
										'Inherit',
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

					<div style={ { marginTop: '12px' } }>
						<TextControl
							label={ __(
								'Letter Spacing',
								'elementary-blocks'
							) }
							placeholder="e.g. 0.04em or -0.5px"
							value={ letterSpacing }
							onChange={ ( val ) =>
								setAttributes( { letterSpacing: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<StateTabs
						value={ textStateTab }
						onChange={ setTextStateTab }
						ariaLabel={ __(
							'Strip text color state',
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
						] }
					/>

					<div className="eb-color-group">
						{ textStateTab === 'normal' ? (
							<ThemeColorControl
								label={ __(
									'Text Color',
									'elementary-blocks'
								) }
								value={ textColor }
								defaultValue=""
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { textColor: val } )
								}
							/>
						) : (
							<ThemeColorControl
								label={ __(
									'Hover Text Color',
									'elementary-blocks'
								) }
								value={ textHoverColor || textColor }
								defaultValue=""
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { textHoverColor: val } )
								}
							/>
						) }
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-marquee__shell">
					<div className="eb-marquee__viewport" ref={ viewportRef }>
						<div { ...innerBlocksProps } />
					</div>
				</div>
			</div>
		</>
	);
}