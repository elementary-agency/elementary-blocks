import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo } from '@wordpress/element';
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
	RangeControl,
	ToggleControl,
	SelectControl,
	Button,
	ToolbarGroup,
	ToolbarButton,
	Notice,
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
} from '../../shared/components';

const ALLOWED_BLOCKS = [ 'elementary/info-box-item' ];

const INITIAL_GRID_TEMPLATE = [
	[
		'elementary/info-box-item',
		{},
		[
			[
				'core/heading',
				{
					level: 3,
					placeholder: __( 'Feature One', 'elementary-blocks' ),
				},
			],
			[
				'core/paragraph',
				{
					placeholder: __(
						'Describe your first feature or service with any Gutenberg blocks.',
						'elementary-blocks'
					),
				},
			],
		],
	],
	[
		'elementary/info-box-item',
		{},
		[
			[
				'core/heading',
				{
					level: 3,
					placeholder: __( 'Feature Two', 'elementary-blocks' ),
				},
			],
			[
				'core/paragraph',
				{
					placeholder: __(
						'Add icons, italic subtitles, images, or buttons freely.',
						'elementary-blocks'
					),
				},
			],
		],
	],
	[
		'elementary/info-box-item',
		{},
		[
			[
				'core/heading',
				{
					level: 3,
					placeholder: __( 'Feature Three', 'elementary-blocks' ),
				},
			],
			[
				'core/paragraph',
				{
					placeholder: __(
						'Switch between Grid and Carousel per device.',
						'elementary-blocks'
					),
				},
			],
		],
	],
];

const SHADOW_PRESETS = {
	none: 'none',
	sm: '0 2px 8px rgba(15, 23, 42, 0.06)',
	md: '0 8px 24px rgba(15, 23, 42, 0.08)',
	lg: '0 16px 36px rgba(15, 23, 42, 0.12)',
	xl: '0 24px 48px rgba(15, 23, 42, 0.16)',
};

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		modeDesktop,
		modeTablet,
		modeMobile,
		columnsDesktop,
		columnsTablet,
		columnsMobile,
		gapDesktop,
		gapTablet,
		gapMobile,
		equalHeight,
		cardVerticalAlign,
		cardMinHeightDesktop,
		cardMinHeightTablet,
		cardMinHeightMobile,
		cardPaddingDesktop,
		cardPaddingTablet,
		cardPaddingMobile,
		cardContentGap,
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
		infiniteLoop,
		autoplay,
		autoplayDelay,
		transitionSpeed,
		pauseOnHover,
		mobilePeek,
		showArrowsDesktop,
		showArrowsTablet,
		showArrowsMobile,
		arrowPositionDesktop,
		arrowPositionTablet,
		arrowPositionMobile,
		arrowButtonSizeDesktop,
		arrowButtonSizeTablet,
		arrowButtonSizeMobile,
		arrowIconSizeDesktop,
		arrowIconSizeTablet,
		arrowIconSizeMobile,
		arrowIconStrokeWidth,
		arrowEdgeOffsetDesktop,
		arrowEdgeOffsetTablet,
		arrowEdgeOffsetMobile,
		arrowIconColor,
		arrowIconHoverColor,
		arrowBgColor,
		arrowBgHoverColor,
		arrowBorderColor,
		arrowBorderHoverColor,
		arrowBorderWidth,
		arrowBorderRadius,
		dotSize,
		dotSpacing,
		dotTopSpacing,
		dotInactiveColor,
		dotActiveColor,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const editorColorPalettes = useEditorColorPalettes();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );
	const { insertBlock, selectBlock } = useDispatch( 'core/block-editor' );

	const [ cardColorTab, setCardColorTab ] = useState( 'normal' );
	const [ arrowColorTab, setArrowColorTab ] = useState( 'normal' );
	const [ previewIndex, setPreviewIndex ] = useState( 0 );

	const { itemCount, selectedChildIndex } = useSelect(
		( select ) => {
			const blockEditor = select( 'core/block-editor' );
			const childIds = blockEditor?.getBlockOrder?.( clientId ) || [];
			const selectedId = blockEditor?.getSelectedBlockClientId?.();

			let foundChildIdx = -1;
			if ( selectedId ) {
				const directIdx = childIds.indexOf( selectedId );
				if ( directIdx !== -1 ) {
					foundChildIdx = directIdx;
				} else {
					const parents =
						blockEditor?.getBlockParents?.( selectedId ) || [];
					const matchingCardId = childIds.find( ( id ) =>
						parents.includes( id )
					);
					if ( matchingCardId ) {
						foundChildIdx = childIds.indexOf( matchingCardId );
					}
				}
			}

			return {
				itemCount: childIds.length,
				selectedChildIndex: foundChildIdx,
			};
		},
		[ clientId ]
	);

	const getResponsiveValue = ( baseName ) =>
		attributes[ `${ baseName }${ activeDevice }` ];

	const setResponsiveValue = ( baseName, nextValue ) => {
		setAttributes( {
			[ `${ baseName }${ activeDevice }` ]: nextValue,
		} );
	};

	const activeMode = getResponsiveValue( 'mode' ) || 'grid';
	const activeColumns = getResponsiveValue( 'columns' ) || 1;
	const activeSlidesPerGroup = getResponsiveValue( 'slidesPerGroup' ) || 1;
	const activeGap = getResponsiveValue( 'gap' ) ?? 24;
	const activeCardPadding = getResponsiveValue( 'cardPadding' ) ?? 24;
	const activeCardMinHeight = getResponsiveValue( 'cardMinHeight' ) ?? 0;
	const activeShowArrows = getResponsiveValue( 'showArrows' );
	const activeArrowPosition = getResponsiveValue( 'arrowPosition' );
	const activeShowDots = getResponsiveValue( 'showDots' );

	const anyCarouselEnabled =
		modeDesktop === 'carousel' ||
		modeTablet === 'carousel' ||
		modeMobile === 'carousel';

	const isActiveCarousel = activeMode === 'carousel';
	const canSlideActive = itemCount > activeColumns;
	const maxStartIndex = Math.max( 0, itemCount - activeColumns );

	useEffect( () => {
		if ( previewIndex > maxStartIndex ) {
			setPreviewIndex( maxStartIndex );
		}
	}, [ previewIndex, maxStartIndex ] );

	useEffect( () => {
		if ( ! isActiveCarousel || selectedChildIndex < 0 ) {
			return;
		}
		if ( selectedChildIndex < previewIndex ) {
			setPreviewIndex( selectedChildIndex );
		} else if ( selectedChildIndex >= previewIndex + activeColumns ) {
			setPreviewIndex(
				Math.min(
					maxStartIndex,
					selectedChildIndex - activeColumns + 1
				)
			);
		}
	}, [
		isActiveCarousel,
		selectedChildIndex,
		previewIndex,
		activeColumns,
		maxStartIndex,
	] );

	const handleAddCard = () => {
		const newCard = createBlock( 'elementary/info-box-item' );
		insertBlock( newCard, itemCount, clientId, true );
		selectBlock( newCard.clientId );
	};

	const handlePrevSlide = () => {
		if ( ! canSlideActive ) {
			return;
		}
		setPreviewIndex( ( current ) => {
			const next = current - activeSlidesPerGroup;
			if ( next < 0 ) {
				return infiniteLoop ? maxStartIndex : 0;
			}
			return next;
		} );
	};

	const handleNextSlide = () => {
		if ( ! canSlideActive ) {
			return;
		}
		setPreviewIndex( ( current ) => {
			const next = current + activeSlidesPerGroup;
			if ( next > maxStartIndex ) {
				return infiniteLoop ? 0 : maxStartIndex;
			}
			return next;
		} );
	};

	const pageSnapIndices = useMemo( () => {
		if ( ! canSlideActive ) {
			return [];
		}
		const snaps = [];
		for (
			let idx = 0;
			idx <= maxStartIndex;
			idx += activeSlidesPerGroup
		) {
			snaps.push( idx );
		}
		if ( snaps[ snaps.length - 1 ] !== maxStartIndex ) {
			snaps.push( maxStartIndex );
		}
		return snaps;
	}, [ canSlideActive, maxStartIndex, activeSlidesPerGroup ] );

	const canSlideDesktop = itemCount > columnsDesktop;
	const canSlideTablet = itemCount > columnsTablet;
	const canSlideMobile = itemCount > columnsMobile;

	const safePadDesktop =
		modeDesktop === 'carousel' &&
		showArrowsDesktop &&
		canSlideDesktop &&
		arrowPositionDesktop === 'outside'
			? `${ arrowButtonSizeDesktop + arrowEdgeOffsetDesktop }px`
			: '0px';
	const safePadTablet =
		modeTablet === 'carousel' &&
		showArrowsTablet &&
		canSlideTablet &&
		arrowPositionTablet === 'outside'
			? `${ arrowButtonSizeTablet + arrowEdgeOffsetTablet }px`
			: '0px';
	const safePadMobile =
		modeMobile === 'carousel' &&
		showArrowsMobile &&
		canSlideMobile &&
		arrowPositionMobile === 'outside'
			? `${ arrowButtonSizeMobile + arrowEdgeOffsetMobile }px`
			: '0px';

	const effectiveCardBg = cardBgColor || 'transparent';
	const effectiveCardBgHover =
		cardBgHoverColor && cardBgHoverColor !== ''
			? cardBgHoverColor
			: effectiveCardBg;
	const effectiveCardBorder = cardBorderColor || 'transparent';
	const effectiveCardBorderHover =
		cardBorderHoverColor && cardBorderHoverColor !== ''
			? cardBorderHoverColor
			: effectiveCardBorder;
	const effectiveShadow = SHADOW_PRESETS[ cardShadow ] || 'none';
	const effectiveHoverShadow =
		SHADOW_PRESETS[ cardHoverShadow ] || effectiveShadow;
	const effectiveStrokeWidth = arrowIconStrokeWidth ?? 2;

	const cssVariables = {
		...widthVars,
		'--eb-ib-cols-desktop': String( columnsDesktop ),
		'--eb-ib-cols-tablet': String( columnsTablet ),
		'--eb-ib-cols-mobile': String( columnsMobile ),
		'--eb-ib-gap-desktop': `${ gapDesktop }px`,
		'--eb-ib-gap-tablet': `${ gapTablet }px`,
		'--eb-ib-gap-mobile': `${ gapMobile }px`,
		'--eb-ib-card-pad-desktop': `${ cardPaddingDesktop }px`,
		'--eb-ib-card-pad-tablet': `${ cardPaddingTablet }px`,
		'--eb-ib-card-pad-mobile': `${ cardPaddingMobile }px`,
		'--eb-ib-card-min-h-desktop':
			cardMinHeightDesktop > 0 ? `${ cardMinHeightDesktop }px` : '0px',
		'--eb-ib-card-min-h-tablet':
			cardMinHeightTablet > 0 ? `${ cardMinHeightTablet }px` : '0px',
		'--eb-ib-card-min-h-mobile':
			cardMinHeightMobile > 0 ? `${ cardMinHeightMobile }px` : '0px',
		'--eb-ib-card-justify': cardVerticalAlign || 'flex-start',
		'--eb-ib-card-content-gap': `${ cardContentGap ?? 12 }px`,
		'--eb-ib-card-bg': effectiveCardBg,
		'--eb-ib-card-hover-bg': effectiveCardBgHover,
		'--eb-ib-card-border-color': effectiveCardBorder,
		'--eb-ib-card-border-hover-color': effectiveCardBorderHover,
		'--eb-ib-card-border-width': `${ cardBorderWidth ?? 1 }px`,
		'--eb-ib-card-radius': `${ cardBorderRadius ?? 16 }px`,
		'--eb-ib-card-shadow': effectiveShadow,
		'--eb-ib-card-hover-shadow': effectiveHoverShadow,
		'--eb-ib-hover-lift': enableHoverLift
			? `-${ hoverLiftOffset ?? 4 }px`
			: '0px',
		'--eb-ib-stage-pad-desktop': safePadDesktop,
		'--eb-ib-stage-pad-tablet': safePadTablet,
		'--eb-ib-stage-pad-mobile': safePadMobile,
		'--eb-ib-arrow-pos-desktop':
			arrowPositionDesktop === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetDesktop }px`,
		'--eb-ib-arrow-pos-tablet':
			arrowPositionTablet === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetTablet }px`,
		'--eb-ib-arrow-pos-mobile':
			arrowPositionMobile === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetMobile }px`,
		'--eb-ib-arrow-size-desktop': `${ arrowButtonSizeDesktop }px`,
		'--eb-ib-arrow-size-tablet': `${ arrowButtonSizeTablet }px`,
		'--eb-ib-arrow-size-mobile': `${ arrowButtonSizeMobile }px`,
		'--eb-ib-arrow-icon-desktop': `${ arrowIconSizeDesktop }px`,
		'--eb-ib-arrow-icon-tablet': `${ arrowIconSizeTablet }px`,
		'--eb-ib-arrow-icon-mobile': `${ arrowIconSizeMobile }px`,
		'--eb-ib-arrow-stroke-width': String( effectiveStrokeWidth ),
		'--eb-ib-arrow-color': arrowIconColor || 'transparent',
		'--eb-ib-arrow-hover-color': arrowIconHoverColor || 'transparent',
		'--eb-ib-arrow-bg': arrowBgColor || 'transparent',
		'--eb-ib-arrow-hover-bg': arrowBgHoverColor || 'transparent',
		'--eb-ib-arrow-border-color': arrowBorderColor || 'transparent',
		'--eb-ib-arrow-hover-border-color':
			arrowBorderHoverColor || 'transparent',
		'--eb-ib-arrow-border-width': `${ arrowBorderWidth }px`,
		'--eb-ib-arrow-radius': `${ arrowBorderRadius }%`,
		'--eb-ib-dot-size': `${ dotSize }px`,
		'--eb-ib-dot-spacing': `${ dotSpacing }px`,
		'--eb-ib-dot-top-spacing': `${ dotTopSpacing }px`,
		'--eb-ib-dot-inactive-color': dotInactiveColor || 'transparent',
		'--eb-ib-dot-active-color': dotActiveColor || 'transparent',
		'--eb-ib-transition-speed': `${ transitionSpeed }ms`,
		'--eb-ib-preview-index': String( previewIndex ),
	};

	const rootClasses = [
		'eb-infobox',
		'eb-editor-root',
		'eb-infobox--editor',
		widthClass,
		`eb-infobox--d-${ modeDesktop }`,
		`eb-infobox--t-${ modeTablet }`,
		`eb-infobox--m-${ modeMobile }`,
		isActiveCarousel
			? 'eb-infobox--editor-carousel'
			: 'eb-infobox--editor-grid',
		equalHeight ? 'eb-infobox--equal-height' : '',
		enableHoverLift ? 'eb-infobox--hover-lift' : '',
		mobilePeek && modeMobile === 'carousel' && columnsMobile === 1
			? 'eb-infobox--mobile-peek'
			: '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: cssVariables,
		'data-eb-device': deviceLower,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'eb-infobox-track swiper-wrapper',
		},
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: INITIAL_GRID_TEMPLATE,
			orientation: 'horizontal',
			renderAppender: false,
		}
	);

	const effectiveArrowsActive =
		isActiveCarousel && activeShowArrows && canSlideActive;
	const effectiveDotsActive =
		isActiveCarousel && activeShowDots && canSlideActive;

	const carouselLabel = __( 'Carousel', 'elementary-blocks' );
	const gridLabel = __( 'Grid', 'elementary-blocks' );

	const shadowOptions = [
		{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
		{ label: __( 'Subtle (SM)', 'elementary-blocks' ), value: 'sm' },
		{ label: __( 'Medium (MD)', 'elementary-blocks' ), value: 'md' },
		{ label: __( 'Large (LG)', 'elementary-blocks' ), value: 'lg' },
		{ label: __( 'Extra Large (XL)', 'elementary-blocks' ), value: 'xl' },
	];

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton
						onClick={ handleAddCard }
						label={ __(
							'Add New Info Box Card',
							'elementary-blocks'
						) }
					>
						{ __( '+ Add Card', 'elementary-blocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				<PanelBody
					title={ __(
						'Responsive Layout & Mode',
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
						options={ [
							{
								label: __(
									'Grid (Static)',
									'elementary-blocks'
								),
								value: 'grid',
							},
							{
								label: __(
									'Carousel (Slider)',
									'elementary-blocks'
								),
								value: 'carousel',
							},
						] }
						onChange={ ( value ) =>
							setResponsiveValue( 'mode', value )
						}
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'Current setup — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							modeDesktop === 'carousel'
								? carouselLabel
								: gridLabel,
							modeTablet === 'carousel'
								? carouselLabel
								: gridLabel,
							modeMobile === 'carousel'
								? carouselLabel
								: gridLabel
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
								label={
									isActiveCarousel
										? __(
												'Cards Per View',
												'elementary-blocks'
										  )
										: __( 'Columns', 'elementary-blocks' )
								}
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeColumns }
						onChange={ ( value ) =>
							setResponsiveValue( 'columns', value ?? 1 )
						}
						min={ 1 }
						max={ 6 }
						step={ 1 }
					/>

					{ isActiveCarousel && (
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Slides Per Group',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeSlidesPerGroup }
							onChange={ ( value ) =>
								setResponsiveValue(
									'slidesPerGroup',
									value ?? 1
								)
							}
							min={ 1 }
							max={ 6 }
							step={ 1 }
						/>
					) }

					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Card Gap (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeGap }
						onChange={ ( value ) =>
							setResponsiveValue( 'gap', value ?? 0 )
						}
						min={ 0 }
						max={ 80 }
						step={ 1 }
					/>

					<ToggleControl
						label={ __(
							'Equal Height Cards',
							'elementary-blocks'
						) }
						help={ __(
							'Stretches all cards in the same row or carousel track to match the tallest card.',
							'elementary-blocks'
						) }
						checked={ Boolean( equalHeight ) }
						onChange={ ( value ) =>
							setAttributes( { equalHeight: value } )
						}
					/>

					<SelectControl
						label={ __(
							'Card Content Vertical Alignment',
							'elementary-blocks'
						) }
						value={ cardVerticalAlign || 'flex-start' }
						options={ [
							{
								label: __( 'Top', 'elementary-blocks' ),
								value: 'flex-start',
							},
							{
								label: __( 'Center', 'elementary-blocks' ),
								value: 'center',
							},
							{
								label: __( 'Bottom', 'elementary-blocks' ),
								value: 'flex-end',
							},
							{
								label: __(
									'Space Between',
									'elementary-blocks'
								),
								value: 'space-between',
							},
						] }
						onChange={ ( value ) =>
							setAttributes( { cardVerticalAlign: value } )
						}
					/>

					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Min Card Height (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeCardMinHeight }
						onChange={ ( value ) =>
							setResponsiveValue( 'cardMinHeight', value ?? 0 )
						}
						min={ 0 }
						max={ 600 }
						step={ 10 }
						help={ __(
							'0 = automatic height based on content.',
							'elementary-blocks'
						) }
					/>

					<div className="eb-infobox-panel-add">
						<Button
							variant="secondary"
							onClick={ handleAddCard }
							className="eb-infobox-panel-add__btn"
						>
							{ sprintf(
								/* translators: %d: Current number of cards. */
								__(
									'+ Add New Card (%d total)',
									'elementary-blocks'
								),
								itemCount
							) }
						</Button>
					</div>
				</PanelBody>

				{ anyCarouselEnabled && (
					<>
						<PanelBody
							title={ __(
								'Carousel Behavior',
								'elementary-blocks'
							) }
							initialOpen={ false }
						>
							{ isActiveCarousel &&
								itemCount > 0 &&
								! canSlideActive && (
									<Notice
										status="info"
										isDismissible={ false }
										className="eb-infobox-notice"
									>
										{ __(
											'Navigation is automatically hidden on this device because total cards do not exceed Cards Per View.',
											'elementary-blocks'
										) }
									</Notice>
								) }
							<ToggleControl
								label={ __(
									'Infinite Loop',
									'elementary-blocks'
								) }
								checked={ Boolean( infiniteLoop ) }
								onChange={ ( value ) =>
									setAttributes( { infiniteLoop: value } )
								}
							/>
							<ToggleControl
								label={ __( 'Autoplay', 'elementary-blocks' ) }
								checked={ Boolean( autoplay ) }
								onChange={ ( value ) =>
									setAttributes( { autoplay: value } )
								}
							/>
							<RangeControl
								label={ __(
									'Autoplay Delay (ms)',
									'elementary-blocks'
								) }
								value={ autoplayDelay }
								onChange={ ( value ) =>
									setAttributes( {
										autoplayDelay: value ?? 4000,
									} )
								}
								min={ 1000 }
								max={ 15000 }
								step={ 100 }
								disabled={ ! autoplay }
							/>
							<RangeControl
								label={ __(
									'Transition Speed (ms)',
									'elementary-blocks'
								) }
								value={ transitionSpeed }
								onChange={ ( value ) =>
									setAttributes( {
										transitionSpeed: value ?? 500,
									} )
								}
								min={ 100 }
								max={ 2000 }
								step={ 50 }
							/>
							<ToggleControl
								label={ __(
									'Pause on Hover',
									'elementary-blocks'
								) }
								checked={ Boolean( pauseOnHover ) }
								onChange={ ( value ) =>
									setAttributes( { pauseOnHover: value } )
								}
								disabled={ ! autoplay }
							/>
							{ modeMobile === 'carousel' &&
								columnsMobile === 1 && (
									<ToggleControl
										label={ __(
											'Mobile Next-Card Peek (1.15x)',
											'elementary-blocks'
										) }
										help={ __(
											'Shows a subtle edge of the next card on mobile to hint swipeability.',
											'elementary-blocks'
										) }
										checked={ Boolean( mobilePeek ) }
										onChange={ ( value ) =>
											setAttributes( {
												mobilePeek: value,
											} )
										}
									/>
								) }
						</PanelBody>

						<PanelBody
							title={ __(
								'Navigation & Pagination Visibility',
								'elementary-blocks'
							) }
							initialOpen={ false }
						>
							<ToggleControl
								label={
									<ResponsiveLabel
										label={ __(
											'Show Arrows',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								checked={ Boolean( activeShowArrows ) }
								onChange={ ( value ) =>
									setResponsiveValue( 'showArrows', value )
								}
							/>
							<SelectControl
								label={
									<ResponsiveLabel
										label={ __(
											'Arrow Position',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeArrowPosition }
								options={ [
									{
										label: __(
											'Inside',
											'elementary-blocks'
										),
										value: 'inside',
									},
									{
										label: __(
											'Outside',
											'elementary-blocks'
										),
										value: 'outside',
									},
								] }
								onChange={ ( value ) =>
									setResponsiveValue( 'arrowPosition', value )
								}
								disabled={ ! activeShowArrows }
							/>
							<ToggleControl
								label={
									<ResponsiveLabel
										label={ __(
											'Show Pagination Dots',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								checked={ Boolean( activeShowDots ) }
								onChange={ ( value ) =>
									setResponsiveValue( 'showDots', value )
								}
							/>
						</PanelBody>
					</>
				) }
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __( 'Card Appearance', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Card Inner Padding (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeCardPadding }
						onChange={ ( value ) =>
							setResponsiveValue( 'cardPadding', value ?? 0 )
						}
						min={ 0 }
						max={ 64 }
						step={ 2 }
					/>
					<RangeControl
						label={ __(
							'Inner Blocks Vertical Gap (px)',
							'elementary-blocks'
						) }
						value={ cardContentGap ?? 12 }
						onChange={ ( value ) =>
							setAttributes( { cardContentGap: value ?? 12 } )
						}
						min={ 0 }
						max={ 48 }
						step={ 2 }
					/>
					<RangeControl
						label={ __(
							'Card Border Width (px)',
							'elementary-blocks'
						) }
						value={ cardBorderWidth ?? 1 }
						onChange={ ( value ) =>
							setAttributes( { cardBorderWidth: value ?? 0 } )
						}
						min={ 0 }
						max={ 8 }
						step={ 1 }
					/>
					<RangeControl
						label={ __(
							'Card Border Radius (px)',
							'elementary-blocks'
						) }
						value={ cardBorderRadius ?? 16 }
						onChange={ ( value ) =>
							setAttributes( { cardBorderRadius: value ?? 0 } )
						}
						min={ 0 }
						max={ 64 }
						step={ 1 }
					/>

					<StateTabs
						value={ cardColorTab }
						onChange={ setCardColorTab }
						ariaLabel={ __(
							'Card appearance state',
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

					{ cardColorTab === 'normal' ? (
						<div className="eb-color-group">
							<ThemeColorControl
								label={ __(
									'Card Background',
									'elementary-blocks'
								) }
								value={ cardBgColor }
								defaultValue="#FFFFFF"
								palettes={ editorColorPalettes }
								onChange={ ( value ) =>
									setAttributes( { cardBgColor: value } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Card Border Color',
									'elementary-blocks'
								) }
								value={ cardBorderColor }
								defaultValue="#E5E7EB"
								palettes={ editorColorPalettes }
								onChange={ ( value ) =>
									setAttributes( { cardBorderColor: value } )
								}
							/>
							<SelectControl
								label={ __(
									'Box Shadow',
									'elementary-blocks'
								) }
								value={ cardShadow || 'none' }
								options={ shadowOptions }
								onChange={ ( value ) =>
									setAttributes( { cardShadow: value } )
								}
							/>
						</div>
					) : (
						<div className="eb-color-group">
							<ThemeColorControl
								label={ __(
									'Hover Background',
									'elementary-blocks'
								) }
								value={ cardBgHoverColor || cardBgColor }
								defaultValue="#FFFFFF"
								palettes={ editorColorPalettes }
								onChange={ ( value ) =>
									setAttributes( { cardBgHoverColor: value } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Hover Border Color',
									'elementary-blocks'
								) }
								value={
									cardBorderHoverColor || cardBorderColor
								}
								defaultValue="#111827"
								palettes={ editorColorPalettes }
								onChange={ ( value ) =>
									setAttributes( {
										cardBorderHoverColor: value,
									} )
								}
							/>
							<SelectControl
								label={ __(
									'Hover Box Shadow',
									'elementary-blocks'
								) }
								value={ cardHoverShadow || 'md' }
								options={ shadowOptions }
								onChange={ ( value ) =>
									setAttributes( { cardHoverShadow: value } )
								}
							/>
							<ToggleControl
								label={ __(
									'Hover Lift Effect',
									'elementary-blocks'
								) }
								checked={ Boolean( enableHoverLift ) }
								onChange={ ( value ) =>
									setAttributes( { enableHoverLift: value } )
								}
							/>
							{ enableHoverLift && (
								<RangeControl
									label={ __(
										'Lift Distance (px)',
										'elementary-blocks'
									) }
									value={ hoverLiftOffset ?? 4 }
									onChange={ ( value ) =>
										setAttributes( {
											hoverLiftOffset: value ?? 4,
										} )
									}
									min={ 1 }
									max={ 16 }
									step={ 1 }
								/>
							) }
						</div>
					) }
				</PanelBody>

				{ anyCarouselEnabled && (
					<>
						<PanelBody
							title={ __( 'Arrows Style', 'elementary-blocks' ) }
							initialOpen={ false }
						>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Arrow Button Size (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ getResponsiveValue(
									'arrowButtonSize'
								) }
								onChange={ ( value ) =>
									setResponsiveValue(
										'arrowButtonSize',
										value ?? 40
									)
								}
								min={ 24 }
								max={ 72 }
								step={ 1 }
							/>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Arrow Icon Size (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ getResponsiveValue( 'arrowIconSize' ) }
								onChange={ ( value ) =>
									setResponsiveValue(
										'arrowIconSize',
										value ?? 18
									)
								}
								min={ 12 }
								max={ 40 }
								step={ 1 }
							/>
							<RangeControl
								label={ __(
									'Arrow Icon Stroke Width',
									'elementary-blocks'
								) }
								value={ effectiveStrokeWidth }
								onChange={ ( value ) =>
									setAttributes( {
										arrowIconStrokeWidth: value ?? 2,
									} )
								}
								min={ 0.5 }
								max={ 4 }
								step={ 0.25 }
							/>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Arrow Edge Offset (px)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ getResponsiveValue(
									'arrowEdgeOffset'
								) }
								onChange={ ( value ) =>
									setResponsiveValue(
										'arrowEdgeOffset',
										value ?? 12
									)
								}
								min={ 0 }
								max={ 48 }
								step={ 1 }
							/>

							<StateTabs
								value={ arrowColorTab }
								onChange={ setArrowColorTab }
								ariaLabel={ __(
									'Arrow style state',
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

							{ arrowColorTab === 'normal' ? (
								<div className="eb-color-group">
									<ThemeColorControl
										label={ __(
											'Icon Color',
											'elementary-blocks'
										) }
										value={ arrowIconColor }
										defaultValue="#111827"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowIconColor: value,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Background Color',
											'elementary-blocks'
										) }
										value={ arrowBgColor }
										defaultValue="#FFFFFF"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowBgColor: value,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Border Color',
											'elementary-blocks'
										) }
										value={ arrowBorderColor }
										defaultValue="#E5E7EB"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowBorderColor: value,
											} )
										}
									/>
								</div>
							) : (
								<div className="eb-color-group">
									<ThemeColorControl
										label={ __(
											'Icon Color (Hover)',
											'elementary-blocks'
										) }
										value={ arrowIconHoverColor }
										defaultValue="#FFFFFF"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowIconHoverColor: value,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Background (Hover)',
											'elementary-blocks'
										) }
										value={ arrowBgHoverColor }
										defaultValue="#111827"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowBgHoverColor: value,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Border (Hover)',
											'elementary-blocks'
										) }
										value={ arrowBorderHoverColor }
										defaultValue="#111827"
										palettes={ editorColorPalettes }
										onChange={ ( value ) =>
											setAttributes( {
												arrowBorderHoverColor: value,
											} )
										}
									/>
								</div>
							) }

							<RangeControl
								label={ __(
									'Border Width (px)',
									'elementary-blocks'
								) }
								value={ arrowBorderWidth }
								onChange={ ( value ) =>
									setAttributes( {
										arrowBorderWidth: value ?? 1,
									} )
								}
								min={ 0 }
								max={ 6 }
								step={ 1 }
							/>
							<RangeControl
								label={ __(
									'Border Radius (%)',
									'elementary-blocks'
								) }
								value={ arrowBorderRadius }
								onChange={ ( value ) =>
									setAttributes( {
										arrowBorderRadius: value ?? 50,
									} )
								}
								min={ 0 }
								max={ 50 }
								step={ 1 }
							/>
						</PanelBody>

						<PanelBody
							title={ __(
								'Pagination Dots Style',
								'elementary-blocks'
							) }
							initialOpen={ false }
						>
							<RangeControl
								label={ __(
									'Dot Size (px)',
									'elementary-blocks'
								) }
								value={ dotSize }
								onChange={ ( value ) =>
									setAttributes( { dotSize: value ?? 8 } )
								}
								min={ 4 }
								max={ 20 }
								step={ 1 }
							/>
							<RangeControl
								label={ __(
									'Dot Spacing (px)',
									'elementary-blocks'
								) }
								value={ dotSpacing }
								onChange={ ( value ) =>
									setAttributes( { dotSpacing: value ?? 8 } )
								}
								min={ 2 }
								max={ 24 }
								step={ 1 }
							/>
							<RangeControl
								label={ __(
									'Top Spacing (px)',
									'elementary-blocks'
								) }
								value={ dotTopSpacing }
								onChange={ ( value ) =>
									setAttributes( {
										dotTopSpacing: value ?? 20,
									} )
								}
								min={ 0 }
								max={ 48 }
								step={ 1 }
							/>
							<div className="eb-color-group">
								<ThemeColorControl
									label={ __(
										'Inactive Color',
										'elementary-blocks'
									) }
									value={ dotInactiveColor }
									defaultValue="#D1D5DB"
									palettes={ editorColorPalettes }
									onChange={ ( value ) =>
										setAttributes( {
											dotInactiveColor: value,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Color',
										'elementary-blocks'
									) }
									value={ dotActiveColor }
									defaultValue="#111827"
									palettes={ editorColorPalettes }
									onChange={ ( value ) =>
										setAttributes( {
											dotActiveColor: value,
										} )
									}
								/>
							</div>
						</PanelBody>
					</>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-infobox-shell">
					<div className="eb-infobox-stage">
						<div className="eb-infobox-viewport swiper">
							<div { ...innerBlocksProps } />
						</div>

						{ effectiveArrowsActive && (
							<>
								<button
									type="button"
									className="eb-infobox-arrow eb-infobox-arrow--prev"
									onClick={ handlePrevSlide }
									aria-label={ __(
										'Previous card',
										'elementary-blocks'
									) }
								>
									<svg
										viewBox="0 0 24 24"
										fill="none"
										xmlns="http://www.w3.org/2000/svg"
										aria-hidden="true"
									>
										<path
											d="M15 18L9 12L15 6"
											stroke="currentColor"
											strokeWidth={ effectiveStrokeWidth }
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
									</svg>
								</button>
								<button
									type="button"
									className="eb-infobox-arrow eb-infobox-arrow--next"
									onClick={ handleNextSlide }
									aria-label={ __(
										'Next card',
										'elementary-blocks'
									) }
								>
									<svg
										viewBox="0 0 24 24"
										fill="none"
										xmlns="http://www.w3.org/2000/svg"
										aria-hidden="true"
									>
										<path
											d="M9 6L15 12L9 18"
											stroke="currentColor"
											strokeWidth={ effectiveStrokeWidth }
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
									</svg>
								</button>
							</>
						) }
					</div>

					{ effectiveDotsActive && pageSnapIndices.length > 1 && (
						<div
							className="eb-infobox-pagination"
							role="tablist"
							aria-label={ __(
								'Carousel pagination',
								'elementary-blocks'
							) }
						>
							{ pageSnapIndices.map( ( snapIdx, bulletIndex ) => {
								const isActive = previewIndex === snapIdx;
								return (
									<button
										key={ snapIdx }
										type="button"
										className={ `eb-infobox-dot${
											isActive ? ' is-active' : ''
										}` }
										onClick={ () =>
											setPreviewIndex( snapIdx )
										}
										aria-label={ sprintf(
											/* translators: %d: Slide group number. */
											__(
												'Go to slide %d',
												'elementary-blocks'
											),
											bulletIndex + 1
										) }
										aria-selected={ isActive }
									/>
								);
							} ) }
						</div>
					) }

					<div className="eb-infobox-editor-footer">
						<button
							type="button"
							className="eb-infobox-editor-add-btn"
							onClick={ handleAddCard }
						>
							<span aria-hidden="true">+</span>
							<span>
								{ __( 'Add Card', 'elementary-blocks' ) }
							</span>
						</button>
					</div>
				</div>
			</div>
		</>
	);
}