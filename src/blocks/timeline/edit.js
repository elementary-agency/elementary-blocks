import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useSelect, useDispatch } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	BlockControls,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	RangeControl,
	ToggleControl,
	Button,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	buildWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
	ThemeColorControl,
	EntranceMotionControl,
} from '../../shared/components';

const ALLOWED_BLOCKS = [ 'elementary/timeline-item' ];

const INITIAL_TEMPLATE = [
	[
		'elementary/timeline-item',
		{},
		[
			[ 'core/paragraph', { content: 'Nov ’26' } ],
			[ 'core/heading', { level: 4, content: 'Milestone One' } ],
		],
	],
	[
		'elementary/timeline-item',
		{},
		[
			[ 'core/paragraph', { content: 'Dec ’26' } ],
			[ 'core/heading', { level: 4, content: 'Milestone Two' } ],
		],
	],
	[
		'elementary/timeline-item',
		{},
		[
			[ 'core/paragraph', { content: 'Feb ’27' } ],
			[ 'core/heading', { level: 4, content: 'Milestone Three' } ],
		],
	],
	[
		'elementary/timeline-item',
		{},
		[
			[ 'core/paragraph', { content: 'May ’27' } ],
			[ 'core/heading', { level: 4, content: 'Milestone Four' } ],
		],
	],
];

const MODE_OPTIONS = [
	{
		label: __(
			'Horizontal Alternating (Zigzag)',
			'elementary-blocks'
		),
		value: 'horizontal-zigzag',
	},
	{
		label: __(
			'Horizontal Zigzag Swipe (Scroll Snap + Peek)',
			'elementary-blocks'
		),
		value: 'horizontal-zigzag-swipe',
	},
	{
		label: __(
			'Horizontal Single Side (Cards Above Line)',
			'elementary-blocks'
		),
		value: 'horizontal-top',
	},
	{
		label: __(
			'Horizontal Single Side (Cards Below Line)',
			'elementary-blocks'
		),
		value: 'horizontal-bottom',
	},
	{
		label: __(
			'Horizontal Swipe (Scroll Snap + Peek)',
			'elementary-blocks'
		),
		value: 'horizontal-swipe',
	},
	{
		label: __(
			'Vertical Single Side (Line on Left)',
			'elementary-blocks'
		),
		value: 'vertical-left',
	},
	{
		label: __(
			'Vertical Alternating (Center Line)',
			'elementary-blocks'
		),
		value: 'vertical-zigzag',
	},
];

const MODE_SHORT_LABELS = {
	'horizontal-zigzag': 'H-Zigzag',
	'horizontal-zigzag-swipe': 'H-Zigzag-Swipe',
	'horizontal-top': 'H-Top',
	'horizontal-bottom': 'H-Bottom',
	'horizontal-swipe': 'H-Swipe',
	'vertical-left': 'V-Left',
	'vertical-zigzag': 'V-Zigzag',
};

const SHADOW_PRESETS = {
	none: 'none',
	sm: '0 2px 8px rgba(15, 23, 42, 0.06)',
	md: '0 8px 24px rgba(15, 23, 42, 0.08)',
	lg: '0 16px 36px rgba(15, 23, 42, 0.12)',
};

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		modeDesktop,
		modeTablet,
		modeMobile,
		zigzagSpan,
		swipeColumnsDesktop,
		swipeColumnsTablet,
		swipeColumnsMobile,
		swipePeekDesktop,
		swipePeekTablet,
		swipePeekMobile,
		swipeCardPlacement,
		swipeSnapAlign,
		swipeShowScrollbar,
		gapDesktop,
		gapTablet,
		gapMobile,
		stemGapDesktop,
		stemGapTablet,
		stemGapMobile,
		lineCap,
		lineStyle,
		lineWidth,
		lineColor,
		showConnectorStem,
		markerStyle,
		dotSizeDesktop,
		dotSizeTablet,
		dotSizeMobile,
		dotBgColor,
		dotTextColor,
		dotBorderWidth,
		dotBorderColor,
		dotRingSize,
		dotRingColor,
		verticalDotOffset,
		cardSurface,
		cardTextAlign,
		cardContentGap,
		cardPaddingDesktop,
		cardPaddingTablet,
		cardPaddingMobile,
		cardBgColor,
		cardBgHoverColor,
		cardBorderColor,
		cardBorderHoverColor,
		cardBorderWidth,
		cardBorderRadius,
		cardShadow,
		cardHoverShadow,
		enableHoverLift,
		hoverLiftOffset,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const editorColorPalettes = useEditorColorPalettes();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const [ cardColorTab, setCardColorTab ] = useState( 'normal' );

	const itemCount = useSelect(
		( select ) =>
			select( 'core/block-editor' )?.getBlockCount?.( clientId ) || 0,
		[ clientId ]
	);

	const { insertBlock, selectBlock } = useDispatch( 'core/block-editor' );

	const handleAppendStop = () => {
		const nextStop = createBlock( 'elementary/timeline-item' );
		insertBlock( nextStop, itemCount, clientId, true );
		selectBlock( nextStop.clientId );
	};

	const getResponsiveValue = ( baseName ) =>
		attributes[ `${ baseName }${ activeDevice }` ];

	const setResponsiveValue = ( baseName, nextValue ) => {
		setAttributes( {
			[ `${ baseName }${ activeDevice }` ]: nextValue,
		} );
	};

	const effModeD = modeDesktop || 'horizontal-zigzag';
	const effModeT = modeTablet || 'vertical-left';
	const effModeM = modeMobile || 'vertical-left';

	const activeMode =
		activeDevice === 'Mobile'
			? effModeM
			: activeDevice === 'Tablet'
			? effModeT
			: effModeD;

	const isSwipeMode = ( m ) =>
		m === 'horizontal-swipe' || m === 'horizontal-zigzag-swipe';

	const anySwipeEnabled =
		isSwipeMode( effModeD ) ||
		isSwipeMode( effModeT ) ||
		isSwipeMode( effModeM );

	const anySingleSideSwipe =
		effModeD === 'horizontal-swipe' ||
		effModeT === 'horizontal-swipe' ||
		effModeM === 'horizontal-swipe';

	const anyZigzagEnabled =
		effModeD === 'horizontal-zigzag' ||
		effModeT === 'horizontal-zigzag' ||
		effModeM === 'horizontal-zigzag' ||
		effModeD === 'horizontal-zigzag-swipe' ||
		effModeT === 'horizontal-zigzag-swipe' ||
		effModeM === 'horizontal-zigzag-swipe' ||
		( anySingleSideSwipe && swipeCardPlacement === 'zigzag' );

	const anyVerticalEnabled =
		effModeD.startsWith( 'vertical-' ) ||
		effModeT.startsWith( 'vertical-' ) ||
		effModeM.startsWith( 'vertical-' );

	const activeGap = getResponsiveValue( 'gap' ) ?? 24;
	const activeStemGap = getResponsiveValue( 'stemGap' ) ?? 20;
	const activeDotSize = getResponsiveValue( 'dotSize' ) ?? 18;
	const activeCardPad = getResponsiveValue( 'cardPadding' ) ?? 20;
	const activeSwipeCols = getResponsiveValue( 'swipeColumns' ) ?? 1;
	const activeSwipePeek = getResponsiveValue( 'swipePeek' ) ?? 18;

	const isFramed = ( cardSurface || 'framed' ) === 'framed';

	const minMarkerD =
		markerStyle === 'number'
			? Math.max( 26, dotSizeDesktop ?? 18 )
			: dotSizeDesktop ?? 18;
	const minMarkerT =
		markerStyle === 'number'
			? Math.max( 24, dotSizeTablet ?? 16 )
			: dotSizeTablet ?? 16;
	const minMarkerM =
		markerStyle === 'number'
			? Math.max( 24, dotSizeMobile ?? 16 )
			: dotSizeMobile ?? 16;

	const clampPeek = ( val, fallback ) =>
		Math.max( 10, Math.min( 38, Number( val ) || fallback ) );

	const styleVars = {
		...widthVars,
		'--eb-tl-gap-desktop': `${ gapDesktop ?? 24 }px`,
		'--eb-tl-gap-tablet': `${ gapTablet ?? 20 }px`,
		'--eb-tl-gap-mobile': `${ gapMobile ?? 16 }px`,
		'--eb-tl-stem-desktop': `${ stemGapDesktop ?? 22 }px`,
		'--eb-tl-stem-tablet': `${ stemGapTablet ?? 18 }px`,
		'--eb-tl-stem-mobile': `${ stemGapMobile ?? 16 }px`,
		'--eb-tl-dot-desktop': `${ minMarkerD }px`,
		'--eb-tl-dot-tablet': `${ minMarkerT }px`,
		'--eb-tl-dot-mobile': `${ minMarkerM }px`,
		'--eb-tl-swipe-cols-desktop': String( swipeColumnsDesktop ?? 3 ),
		'--eb-tl-swipe-cols-tablet': String( swipeColumnsTablet ?? 2 ),
		'--eb-tl-swipe-cols-mobile': String( swipeColumnsMobile ?? 1 ),
		'--eb-tl-swipe-peek-desktop': `${ clampPeek( swipePeekDesktop, 14 ) }%`,
		'--eb-tl-swipe-peek-tablet': `${ clampPeek( swipePeekTablet, 16 ) }%`,
		'--eb-tl-swipe-peek-mobile': `${ clampPeek( swipePeekMobile, 18 ) }%`,
		'--eb-tl-snap-align': swipeSnapAlign || 'start',
		'--eb-tl-line-w': `${ lineWidth ?? 2 }px`,
		'--eb-tl-line-style': lineStyle || 'solid',
		'--eb-tl-line-color': lineColor || '#CBD5E1',
		'--eb-tl-dot-bg':
			markerStyle === 'ring' ? dotBorderColor || '#FFFFFF' : dotBgColor || '#111827',
		'--eb-tl-dot-color': dotTextColor || '#FFFFFF',
		'--eb-tl-dot-bw': `${
			markerStyle === 'ring'
				? Math.max( 2, dotBorderWidth ?? 3 )
				: dotBorderWidth ?? 3
		}px`,
		'--eb-tl-dot-border':
			markerStyle === 'ring'
				? dotBgColor || '#111827'
				: dotBorderColor || '#FFFFFF',
		'--eb-tl-dot-ring': `${ dotRingSize ?? 0 }px`,
		'--eb-tl-dot-ring-color': dotRingColor || 'rgba(17, 24, 39, 0.12)',
		'--eb-tl-v-offset': `${ verticalDotOffset ?? 6 }px`,
		'--eb-tl-card-align': cardTextAlign || 'left',
		'--eb-tl-card-inner-gap': `${ cardContentGap ?? 10 }px`,
		'--eb-tl-card-pad-desktop': isFramed
			? `${ cardPaddingDesktop ?? 22 }px`
			: '0px',
		'--eb-tl-card-pad-tablet': isFramed
			? `${ cardPaddingTablet ?? 18 }px`
			: '0px',
		'--eb-tl-card-pad-mobile': isFramed
			? `${ cardPaddingMobile ?? 16 }px`
			: '0px',
		'--eb-tl-card-bg': isFramed ? cardBgColor || '#FFFFFF' : 'transparent',
		'--eb-tl-card-hover-bg': isFramed
			? cardBgHoverColor || cardBgColor || '#FFFFFF'
			: 'transparent',
		'--eb-tl-card-border': isFramed
			? cardBorderColor || '#E5E7EB'
			: 'transparent',
		'--eb-tl-card-hover-border': isFramed
			? cardBorderHoverColor || cardBorderColor || '#111827'
			: 'transparent',
		'--eb-tl-card-bw': isFramed ? `${ cardBorderWidth ?? 1 }px` : '0px',
		'--eb-tl-card-radius': isFramed
			? `${ cardBorderRadius ?? 14 }px`
			: '0px',
		'--eb-tl-card-shadow': isFramed
			? SHADOW_PRESETS[ cardShadow ] || 'none'
			: 'none',
		'--eb-tl-card-hover-shadow': isFramed
			? SHADOW_PRESETS[ cardHoverShadow ] ||
			  SHADOW_PRESETS[ cardShadow ] ||
			  'none'
			: 'none',
		'--eb-tl-lift': `${ hoverLiftOffset ?? 3 }px`,
	};

	const rootClasses = [
		'eb-timeline',
		'eb-editor-root',
		'eb-timeline--editor',
		widthClass,
		`eb-timeline--d-${ effModeD }`,
		`eb-timeline--t-${ effModeT }`,
		`eb-timeline--m-${ effModeM }`,
		`eb-timeline--editor-${ activeMode }`,
		`eb-timeline--cap-${ lineCap || 'full' }`,
		`eb-timeline--marker-${ markerStyle || 'dot' }`,
		`eb-timeline--surface-${ isFramed ? 'framed' : 'unframed' }`,
		`eb-timeline--swipe-cards-${ swipeCardPlacement || 'bottom' }`,
		zigzagSpan === 'expanded' ? 'eb-timeline--zigzag-expanded' : '',
		showConnectorStem ? 'eb-timeline--has-stem' : '',
		swipeShowScrollbar ? 'eb-timeline--show-scrollbar' : '',
		enableHoverLift ? 'eb-timeline--hover-lift' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'eb-timeline__track' },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: INITIAL_TEMPLATE,
			templateLock: false,
			renderAppender: false,
		}
	);

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton onClick={ handleAppendStop }>
						{ __( '+ Add Stop', 'elementary-blocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				<PanelBody
					title={ __(
						'Responsive Timeline Layout',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={
							<ResponsiveLabel
								label={ __(
									'Layout Mode',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeMode }
						options={ MODE_OPTIONS }
						onChange={ ( val ) => setResponsiveValue( 'mode', val ) }
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'Current setup — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							MODE_SHORT_LABELS[ effModeD ] || effModeD,
							MODE_SHORT_LABELS[ effModeT ] || effModeT,
							MODE_SHORT_LABELS[ effModeM ] || effModeM
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<hr className="eb-divider" />

					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
					/>

					<hr className="eb-divider" />

					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Stop Spacing / Gap (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeGap }
						min={ 0 }
						max={ 96 }
						step={ 2 }
						onChange={ ( val ) =>
							setResponsiveValue( 'gap', val ?? 24 )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Distance from Line to Content (px)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeStemGap }
							min={ 8 }
							max={ 72 }
							step={ 2 }
							onChange={ ( val ) =>
								setResponsiveValue( 'stemGap', val ?? 20 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ anyZigzagEnabled && (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Horizontal Zigzag Item Width',
									'elementary-blocks'
								) }
								help={ __(
									'Expanded Span lets interior alternating items breathe into empty staggered space so multi-word titles stay on a single line.',
									'elementary-blocks'
								) }
								value={ zigzagSpan || 'column' }
								options={ [
									{
										label: __(
											'Uniform Column Width',
											'elementary-blocks'
										),
										value: 'column',
									},
									{
										label: __(
											'Expanded Alternating Span',
											'elementary-blocks'
										),
										value: 'expanded',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { zigzagSpan: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					{ anyVerticalEnabled && (
						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={ __(
									'Vertical Marker Top Offset (px)',
									'elementary-blocks'
								) }
								value={ verticalDotOffset ?? 6 }
								min={ 0 }
								max={ 64 }
								step={ 2 }
								onChange={ ( val ) =>
									setAttributes( {
										verticalDotOffset: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>

				{ anySwipeEnabled && (
					<PanelBody
						title={ __(
							'Horizontal Swipe & Peek',
							'elementary-blocks'
						) }
						initialOpen={ isSwipeMode( activeMode ) }
					>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Visible Full Stops',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeSwipeCols }
							min={ 1 }
							max={ 5 }
							step={ 1 }
							onChange={ ( val ) =>
								setResponsiveValue( 'swipeColumns', val ?? 1 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>

						<div style={ { marginTop: '14px' } }>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Next-Stop Peek Width (%)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								help={ __(
									'Keeps a visible peek of the upcoming stop on screen so touch users immediately recognize horizontal scrolling.',
									'elementary-blocks'
								) }
								value={ clampPeek( activeSwipePeek, 18 ) }
								min={ 10 }
								max={ 38 }
								step={ 1 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'swipePeek',
										clampPeek( val, 18 )
									)
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

{ anySingleSideSwipe && activeMode !== 'horizontal-zigzag-swipe' && (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Swipe Card Placement',
									'elementary-blocks'
								) }
								value={ swipeCardPlacement || 'bottom' }
								options={ [
									{
										label: __(
											'Below Horizontal Line (Compact)',
											'elementary-blocks'
										),
										value: 'bottom',
									},
									{
										label: __(
											'Above Horizontal Line',
											'elementary-blocks'
										),
										value: 'top',
									},
									{
										label: __(
											'Alternating (Zigzag)',
											'elementary-blocks'
										),
										value: 'zigzag',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { swipeCardPlacement: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
						) }

						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Scroll Snap Alignment',
									'elementary-blocks'
								) }
								value={ swipeSnapAlign || 'start' }
								options={ [
									{
										label: __(
											'Leading Edge (Start + Right Peek)',
											'elementary-blocks'
										),
										value: 'start',
									},
									{
										label: __(
											'Centered Stop',
											'elementary-blocks'
										),
										value: 'center',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { swipeSnapAlign: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '14px' } }>
							<ToggleControl
								label={ __(
									'Show Thin Track Scrollbar',
									'elementary-blocks'
								) }
								checked={ Boolean( swipeShowScrollbar ) }
								onChange={ ( val ) =>
									setAttributes( { swipeShowScrollbar: val } )
								}
								__nextHasNoMarginBottom={ true }
							/>
						</div>
					</PanelBody>
				) }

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
						'Axis Line & Milestone Markers',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Line Endpoints', 'elementary-blocks' ) }
						value={ lineCap || 'full' }
						options={ [
							{
								label: __(
									'Full Span (Extends Past First & Last Dots)',
									'elementary-blocks'
								),
								value: 'full',
							},
							{
								label: __(
									'Between First & Last Dots Only',
									'elementary-blocks'
								),
								value: 'between-dots',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { lineCap: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Line Pattern', 'elementary-blocks' ) }
							value={ lineStyle || 'solid' }
							options={ [
								{
									label: __( 'Solid', 'elementary-blocks' ),
									value: 'solid',
								},
								{
									label: __( 'Dashed', 'elementary-blocks' ),
									value: 'dashed',
								},
								{
									label: __( 'Dotted', 'elementary-blocks' ),
									value: 'dotted',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { lineStyle: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>

						<RangeControl
							label={ __( 'Thickness (px)', 'elementary-blocks' ) }
							value={ lineWidth ?? 2 }
							min={ 1 }
							max={ 8 }
							onChange={ ( val ) =>
								setAttributes( { lineWidth: val ?? 2 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '12px' } }>
						<ToggleControl
							label={ __(
								'Show Perpendicular Connector Stem to Cards',
								'elementary-blocks'
							) }
							checked={ Boolean( showConnectorStem ) }
							onChange={ ( val ) =>
								setAttributes( { showConnectorStem: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<div
						className="eb-color-group"
						style={ { marginTop: '12px' } }
					>
						<ThemeColorControl
							label={ __( 'Axis Line Color', 'elementary-blocks' ) }
							value={ lineColor }
							defaultValue="#CBD5E1"
							palettes={ editorColorPalettes }
							onChange={ ( val ) =>
								setAttributes( { lineColor: val } )
							}
						/>
					</div>

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Marker Style', 'elementary-blocks' ) }
						value={ markerStyle || 'dot' }
						options={ [
							{
								label: __(
									'Solid Circle Dot',
									'elementary-blocks'
								),
								value: 'dot',
							},
							{
								label: __(
									'Hollow Outlined Ring',
									'elementary-blocks'
								),
								value: 'ring',
							},
							{
								label: __(
									'Numbered Step Badge (1, 2, 3…)',
									'elementary-blocks'
								),
								value: 'number',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { markerStyle: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Marker Size (px)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeDotSize }
							min={ markerStyle === 'number' ? 24 : 8 }
							max={ 52 }
							step={ 2 }
							onChange={ ( val ) =>
								setResponsiveValue( 'dotSize', val ?? 18 )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="eb-grid-2" style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Border (px)',
								'elementary-blocks'
							) }
							value={ dotBorderWidth ?? 3 }
							min={ 0 }
							max={ 8 }
							onChange={ ( val ) =>
								setAttributes( { dotBorderWidth: val ?? 3 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<RangeControl
							label={ __(
								'Outer Halo (px)',
								'elementary-blocks'
							) }
							value={ dotRingSize ?? 0 }
							min={ 0 }
							max={ 12 }
							onChange={ ( val ) =>
								setAttributes( { dotRingSize: val ?? 0 } )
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
							label={
								markerStyle === 'ring'
									? __(
											'Ring Stroke Color',
											'elementary-blocks'
									  )
									: __(
											'Marker Fill Color',
											'elementary-blocks'
									  )
							}
							value={ dotBgColor }
							defaultValue="#111827"
							palettes={ editorColorPalettes }
							onChange={ ( val ) =>
								setAttributes( { dotBgColor: val } )
							}
						/>
						<ThemeColorControl
							label={
								markerStyle === 'ring'
									? __(
											'Ring Center Fill',
											'elementary-blocks'
									  )
									: __(
											'Marker Border Color',
											'elementary-blocks'
									  )
							}
							value={ dotBorderColor }
							defaultValue="#FFFFFF"
							palettes={ editorColorPalettes }
							onChange={ ( val ) =>
								setAttributes( { dotBorderColor: val } )
							}
						/>
						{ markerStyle === 'number' && (
							<ThemeColorControl
								label={ __(
									'Badge Text Color',
									'elementary-blocks'
								) }
								value={ dotTextColor }
								defaultValue="#FFFFFF"
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { dotTextColor: val } )
								}
							/>
						) }
						{ ( dotRingSize ?? 0 ) > 0 && (
							<ThemeColorControl
								label={ __(
									'Outer Halo Color',
									'elementary-blocks'
								) }
								value={ dotRingColor }
								defaultValue="rgba(17, 24, 39, 0.12)"
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { dotRingColor: val } )
								}
							/>
						) }
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Stop Surface & Card Style',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<StateTabs
						value={ isFramed ? 'framed' : 'unframed' }
						onChange={ ( nextSurface ) =>
							setAttributes( {
								cardSurface: nextSurface,
								...( nextSurface === 'unframed' &&
								cardTextAlign === 'left' &&
								effModeD.startsWith( 'horizontal-' )
									? { cardTextAlign: 'center' }
									: {} ),
							} )
						}
						ariaLabel={ __(
							'Stop surface style',
							'elementary-blocks'
						) }
						options={ [
							{
								label: __( 'Framed Card', 'elementary-blocks' ),
								value: 'framed',
							},
							{
								label: __(
									'Unframed (Editorial)',
									'elementary-blocks'
								),
								value: 'unframed',
							},
						] }
					/>

					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __(
								'Content Alignment',
								'elementary-blocks'
							) }
							value={ cardTextAlign || 'left' }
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
							onChange={ ( val ) =>
								setAttributes( { cardTextAlign: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Inner Block Spacing (px)',
								'elementary-blocks'
							) }
							value={ cardContentGap ?? 10 }
							min={ 0 }
							max={ 40 }
							step={ 2 }
							onChange={ ( val ) =>
								setAttributes( { cardContentGap: val ?? 10 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ isFramed && (
						<>
							<hr className="eb-divider" />

							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Card Padding (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeCardPad }
								min={ 0 }
								max={ 64 }
								step={ 2 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'cardPadding',
										val ?? 20
									)
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							<div
								className="eb-grid-2"
								style={ { marginTop: '12px' } }
							>
								<RangeControl
									label={ __(
										'Border (px)',
										'elementary-blocks'
									) }
									value={ cardBorderWidth ?? 1 }
									min={ 0 }
									max={ 8 }
									onChange={ ( val ) =>
										setAttributes( {
											cardBorderWidth: val ?? 1,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<RangeControl
									label={ __(
										'Radius (px)',
										'elementary-blocks'
									) }
									value={ cardBorderRadius ?? 14 }
									min={ 0 }
									max={ 48 }
									onChange={ ( val ) =>
										setAttributes( {
											cardBorderRadius: val ?? 14,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<StateTabs
								value={ cardColorTab }
								onChange={ setCardColorTab }
								ariaLabel={ __(
									'Card color state',
									'elementary-blocks'
								) }
								options={ [
									{
										label: __(
											'Normal',
											'elementary-blocks'
										),
										value: 'normal',
									},
									{
										label: __(
											'Hover',
											'elementary-blocks'
										),
										value: 'hover',
									},
								] }
							/>

							<div className="eb-color-group">
								{ cardColorTab === 'normal' ? (
									<>
										<ThemeColorControl
											label={ __(
												'Card Background',
												'elementary-blocks'
											) }
											value={ cardBgColor }
											defaultValue="#FFFFFF"
											palettes={ editorColorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													cardBgColor: val,
												} )
											}
										/>
										<ThemeColorControl
											label={ __(
												'Card Border',
												'elementary-blocks'
											) }
											value={ cardBorderColor }
											defaultValue="#E5E7EB"
											palettes={ editorColorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													cardBorderColor: val,
												} )
											}
										/>
										<SelectControl
											label={ __(
												'Card Shadow',
												'elementary-blocks'
											) }
											value={ cardShadow || 'none' }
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
														'Small (SM)',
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
												setAttributes( {
													cardShadow: val,
												} )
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
											value={
												cardBgHoverColor || cardBgColor
											}
											defaultValue="#FFFFFF"
											palettes={ editorColorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													cardBgHoverColor: val,
												} )
											}
										/>
										<ThemeColorControl
											label={ __(
												'Hover Border',
												'elementary-blocks'
											) }
											value={
												cardBorderHoverColor ||
												cardBorderColor
											}
											defaultValue="#111827"
											palettes={ editorColorPalettes }
											onChange={ ( val ) =>
												setAttributes( {
													cardBorderHoverColor: val,
												} )
											}
										/>
										<SelectControl
											label={ __(
												'Hover Shadow',
												'elementary-blocks'
											) }
											value={ cardHoverShadow || 'sm' }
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
														'Small (SM)',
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
												setAttributes( {
													cardHoverShadow: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</>
								) }
							</div>
						</>
					) }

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
								min={ 1 }
								max={ 12 }
								onChange={ ( val ) =>
									setAttributes( {
										hoverLiftOffset: val ?? 3,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-timeline__shell">
					<div className="eb-timeline__viewport">
						<div { ...innerBlocksProps } />
					</div>
				</div>
				<div className="eb-timeline-editor-footer">
					<Button
						variant="secondary"
						size="small"
						onClick={ handleAppendStop }
					>
						{ __( '+ Add Timeline Stop', 'elementary-blocks' ) }
					</Button>
				</div>
			</div>
		</>
	);
}