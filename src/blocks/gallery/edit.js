import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { parse } from '@wordpress/blocks';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
	MediaPlaceholder,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	RangeControl,
	ToggleControl,
	TextControl,
	Button,
	ToolbarGroup,
	ToolbarButton,
	Notice,
} from '@wordpress/components';
import { BLOCK_ICONS } from '../../shared/icons';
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

const RATIO_OPTIONS = [
	{
		label: __( 'Original (Uncropped / Mosaic)', 'elementary-blocks' ),
		value: 'original',
	},
	{ label: __( '1:1 Square', 'elementary-blocks' ), value: '1:1' },
	{ label: __( '4:5 Catalog Portrait', 'elementary-blocks' ), value: '4:5' },
	{ label: __( '3:4 Portrait', 'elementary-blocks' ), value: '3:4' },
	{ label: __( '2:3 Tall Portrait', 'elementary-blocks' ), value: '2:3' },
	{ label: __( '4:3 Standard', 'elementary-blocks' ), value: '4:3' },
	{ label: __( '3:2 Classic Landscape', 'elementary-blocks' ), value: '3:2' },
	{ label: __( '16:9 Wide', 'elementary-blocks' ), value: '16:9' },
];

const ALLOWED_RATIO_VALUES = RATIO_OPTIONS.map( ( r ) => r.value );

const ASYM_ALIGN_MAP = {
	top: 'flex-start',
	center: 'center',
	bottom: 'flex-end',
};

function normalizeAnchorInput( raw ) {
	if ( typeof raw !== 'string' ) {
		return '';
	}
	return raw.trim().replace( /^#+/, '' ).trim();
}

function collectImagesFromEditorBlocks( blocks, targetAnchor, collected, seen ) {
	if ( ! Array.isArray( blocks ) ) {
		return;
	}

	blocks.forEach( ( block ) => {
		if ( ! block || typeof block !== 'object' ) {
			return;
		}

		if (
			block.name === 'elementary/gallery' ||
			block.name === 'elementary/fse-carousel'
		) {
			const attrs = block.attributes || {};
			const srcMode = attrs.imageSource || 'manual';

			if ( srcMode === 'manual' && Array.isArray( attrs.images ) ) {
				let anchorOk = true;
				if ( targetAnchor ) {
					const blockAnchor = normalizeAnchorInput(
						attrs.anchor || ''
					);
					anchorOk =
						Boolean( blockAnchor ) && blockAnchor === targetAnchor;
				}

				if ( anchorOk ) {
					attrs.images.forEach( ( img ) => {
						if ( ! img || typeof img !== 'object' ) {
							return;
						}
						const key = img.id
							? `id:${ img.id }`
							: img.url
							? `url:${ img.url }`
							: '';
						if ( key && ! seen.has( key ) ) {
							seen.add( key );
							collected.push( img );
						}
					} );
				}
			}
		}

		if (
			Array.isArray( block.innerBlocks ) &&
			block.innerBlocks.length > 0
		) {
			collectImagesFromEditorBlocks(
				block.innerBlocks,
				targetAnchor,
				collected,
				seen
			);
		}
	} );
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		modeDesktop,
		modeTablet,
		modeMobile,
		imageSource,
		sourcePageId,
		sourceAnchor,
		itemLimit,
		itemOrder,
		images,
		imageSize,
		loadingMode,
		aspectRatio,
		aspectRatioDesktop,
		aspectRatioTablet,
		aspectRatioMobile,
		asymmetricCarousel,
		secondaryAspectRatioDesktop,
		secondaryAspectRatioTablet,
		secondaryAspectRatioMobile,
		asymmetricAlign,
		objectFit,
		columnsDesktop,
		columnsTablet,
		columnsMobile,
		enableLightbox,
		showLightboxCounter,
		slidesPerViewDesktop,
		slidesPerViewTablet,
		slidesPerViewMobile,
		slidesPerGroupDesktop,
		slidesPerGroupTablet,
		slidesPerGroupMobile,
		infiniteLoop,
		autoplay,
		autoplayDelay,
		transitionSpeed,
		pauseOnHover,
		enableHoverZoom,
		zoomScale,
		zoomDuration,
		showArrowsDesktop,
		showArrowsTablet,
		showArrowsMobile,
		arrowPositionDesktop,
		arrowPositionTablet,
		arrowPositionMobile,
		showDotsDesktop,
		showDotsTablet,
		showDotsMobile,
		slideGapDesktop,
		slideGapTablet,
		slideGapMobile,
		imageBorderRadius,
		enableImageShadow,
		cardPadding,
		cardBgColor,
		cardBorderColor,
		cardBorderHoverColor,
		cardBorderWidth,
		cardBorderRadius,
		showTitle,
		enableItemLinks,
		openLinksInNewTab,
		titleAlign,
		titleFontSize,
		titleFontWeight,
		titleColor,
		titleHoverColor,
		titleSpacingTop,
		titleSpacingBottom,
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

	const [ previewIndex, setPreviewIndex ] = useState( 0 );
	const [ selectedImageIdx, setSelectedImageIdx ] = useState( 0 );
	const [ dragIdx, setDragIdx ] = useState( null );
	const [ dragOverIdx, setDragOverIdx ] = useState( null );
	const [ cardColorTab, setCardColorTab ] = useState( 'normal' );
	const [ arrowColorTab, setArrowColorTab ] = useState( 'normal' );

	const { publishedPages, currentPostId } = useSelect(
		( select ) => {
			const editorStore = select( 'core/editor' );
			const curId = editorStore?.getCurrentPostId?.() || 0;
			const pagesList =
				imageSource === 'from_page'
					? select( 'core' )?.getEntityRecords?.(
							'postType',
							'page',
							{
								per_page: 100,
								status: 'publish',
								context: 'edit',
							}
					  ) || []
					: [];

			return {
				publishedPages: pagesList,
				currentPostId: curId,
			};
		},
		[ imageSource ]
	);

	const fromPageResolvedImages = useMemo( () => {
		if ( imageSource !== 'from_page' || ! sourcePageId ) {
			return [];
		}
		const targetPage = publishedPages.find(
			( p ) => Number( p.id ) === Number( sourcePageId )
		);
		const rawContent = targetPage?.content?.raw || '';
		if ( ! rawContent ) {
			return [];
		}

		let parsed = [];
		try {
			parsed = parse( rawContent );
		} catch ( err ) {
			return [];
		}

		const collected = [];
		const seen = new Set();
		collectImagesFromEditorBlocks(
			parsed,
			normalizeAnchorInput( sourceAnchor ),
			collected,
			seen
		);

		let ordered = collected.slice();
		if ( itemOrder === 'reverse' ) {
			ordered.reverse();
		}

		if ( itemLimit > 0 && ordered.length > itemLimit ) {
			ordered = ordered.slice( 0, itemLimit );
		}

		return ordered;
	}, [
		imageSource,
		sourcePageId,
		sourceAnchor,
		itemOrder,
		itemLimit,
		publishedPages,
	] );

	const previewImages =
		imageSource === 'from_page' ? fromPageResolvedImages : images || [];
	const totalItems = previewImages.length;

	useEffect( () => {
		if ( selectedImageIdx >= ( images?.length || 0 ) ) {
			setSelectedImageIdx( Math.max( 0, ( images?.length || 1 ) - 1 ) );
		}
	}, [ images, selectedImageIdx ] );

	const resolveDeviceRatio = ( rawVal ) =>
		rawVal && ALLOWED_RATIO_VALUES.includes( rawVal )
			? rawVal
			: ALLOWED_RATIO_VALUES.includes( aspectRatio )
			? aspectRatio
			: 'original';

	const resolveSecondaryRatio = ( rawVal ) =>
		rawVal && ALLOWED_RATIO_VALUES.includes( rawVal ) ? rawVal : '1:1';

	const ratioDesktop = resolveDeviceRatio( aspectRatioDesktop );
	const ratioTablet = resolveDeviceRatio( aspectRatioTablet );
	const ratioMobile = resolveDeviceRatio( aspectRatioMobile );

	const altRatioDesktop = resolveSecondaryRatio(
		secondaryAspectRatioDesktop
	);
	const altRatioTablet = resolveSecondaryRatio( secondaryAspectRatioTablet );
	const altRatioMobile = resolveSecondaryRatio( secondaryAspectRatioMobile );

	const activeRatio =
		activeDevice === 'Mobile'
			? ratioMobile
			: activeDevice === 'Tablet'
			? ratioTablet
			: ratioDesktop;

	const activeAltRatio =
		activeDevice === 'Mobile'
			? altRatioMobile
			: activeDevice === 'Tablet'
			? altRatioTablet
			: altRatioDesktop;

	const setActiveDeviceRatio = ( nextVal ) => {
		setAttributes( {
			[ `aspectRatio${ activeDevice }` ]: nextVal,
		} );
	};

	const setActiveDeviceAltRatio = ( nextVal ) => {
		setAttributes( {
			[ `secondaryAspectRatio${ activeDevice }` ]: nextVal,
		} );
	};

	const getResponsiveValue = ( baseName ) =>
		attributes[ `${ baseName }${ activeDevice }` ];

	const setResponsiveValue = ( baseName, nextValue ) => {
		setAttributes( {
			[ `${ baseName }${ activeDevice }` ]: nextValue,
		} );
	};

	const effectiveModeD = modeDesktop || 'gallery';
	const effectiveModeT = modeTablet || 'gallery';
	const effectiveModeM = modeMobile || 'carousel';

	const activeMode =
		activeDevice === 'Mobile'
			? effectiveModeM
			: activeDevice === 'Tablet'
			? effectiveModeT
			: effectiveModeD;

	const isActiveCarousel = activeMode === 'carousel';
	const anyCarouselEnabled =
		effectiveModeD === 'carousel' ||
		effectiveModeT === 'carousel' ||
		effectiveModeM === 'carousel';

	const isActiveAsym = isActiveCarousel && Boolean( asymmetricCarousel );

	const activeSpv =
		activeDevice === 'Mobile'
			? slidesPerViewMobile
			: activeDevice === 'Tablet'
			? slidesPerViewTablet
			: slidesPerViewDesktop;
	const activeSpg =
		activeDevice === 'Mobile'
			? slidesPerGroupMobile
			: activeDevice === 'Tablet'
			? slidesPerGroupTablet
			: slidesPerGroupDesktop;
	const activeCols =
		activeDevice === 'Mobile'
			? columnsMobile
			: activeDevice === 'Tablet'
			? columnsTablet
			: columnsDesktop;

	const activeGap = getResponsiveValue( 'slideGap' ) ?? 24;
	const activeShowArrows = getResponsiveValue( 'showArrows' );
	const activeArrowPosition = getResponsiveValue( 'arrowPosition' );
	const activeShowDots = getResponsiveValue( 'showDots' );

	const canSlideActive = isActiveCarousel && totalItems > activeSpv;
	const maxStartIndex = Math.max( 0, totalItems - activeSpv );

	useEffect( () => {
		if ( previewIndex > maxStartIndex ) {
			setPreviewIndex( maxStartIndex );
		}
	}, [ previewIndex, maxStartIndex ] );

	const pageSnapIndices = useMemo( () => {
		if ( ! canSlideActive ) {
			return [];
		}
		const snaps = [];
		for ( let idx = 0; idx <= maxStartIndex; idx += activeSpg ) {
			snaps.push( idx );
		}
		if ( snaps[ snaps.length - 1 ] !== maxStartIndex ) {
			snaps.push( maxStartIndex );
		}
		return snaps;
	}, [ canSlideActive, maxStartIndex, activeSpg ] );

	const handleSelectMedia = ( mediaList ) => {
		if ( ! Array.isArray( mediaList ) ) {
			return;
		}
		const existingById = new Map();
		( images || [] ).forEach( ( item ) => {
			if ( item?.id ) {
				existingById.set( Number( item.id ), item );
			}
		} );

		const nextImages = mediaList
			.filter( ( m ) => m && ( m.id || m.url ) )
			.map( ( media ) => {
				const id = Number( media.id ) || 0;
				const prev = id ? existingById.get( id ) : null;
				const chosenUrl =
					media?.sizes?.[ imageSize ]?.url ||
					media?.sizes?.large?.url ||
					media?.url ||
					prev?.url ||
					'';
				const thumbUrl =
					media?.sizes?.thumbnail?.url ||
					media?.sizes?.medium?.url ||
					chosenUrl;

				return {
					id,
					url: chosenUrl,
					thumbUrl,
					alt: media.alt ?? prev?.alt ?? '',
					title:
						prev && prev.title !== undefined
							? prev.title
							: media.title || '',
					linkUrl: prev?.linkUrl || '',
				};
			} );

		setAttributes( { images: nextImages } );
	};

	const moveManualImage = ( fromIndex, toIndex ) => {
		if (
			! Array.isArray( images ) ||
			toIndex < 0 ||
			toIndex >= images.length ||
			fromIndex === toIndex
		) {
			return;
		}
		const copy = images.slice();
		const [ moved ] = copy.splice( fromIndex, 1 );
		copy.splice( toIndex, 0, moved );
		setAttributes( { images: copy } );
		setSelectedImageIdx( toIndex );
	};

	const removeManualImage = ( targetIndex ) => {
		if ( ! Array.isArray( images ) ) {
			return;
		}
		const copy = images.filter( ( _, idx ) => idx !== targetIndex );
		setAttributes( { images: copy } );
	};

	const updateManualImageField = ( targetIndex, field, value ) => {
		if ( ! Array.isArray( images ) || ! images[ targetIndex ] ) {
			return;
		}
		const copy = images.slice();
		copy[ targetIndex ] = {
			...copy[ targetIndex ],
			[ field ]: value,
		};
		setAttributes( { images: copy } );
	};

	const handlePrevSlide = () => {
		if ( ! canSlideActive ) {
			return;
		}
		setPreviewIndex( ( current ) => {
			const next = current - activeSpg;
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
			const next = current + activeSpg;
			if ( next > maxStartIndex ) {
				return infiniteLoop ? 0 : maxStartIndex;
			}
			return next;
		} );
	};

	const ratioToCss = ( r ) =>
		r && r !== 'original' ? r.replace( ':', ' / ' ) : 'auto';

	const canSlideD = totalItems > slidesPerViewDesktop;
	const canSlideT = totalItems > slidesPerViewTablet;
	const canSlideM = totalItems > slidesPerViewMobile;

	const stagePadD =
		effectiveModeD === 'carousel' &&
		showArrowsDesktop &&
		canSlideD &&
		arrowPositionDesktop === 'outside'
			? `${ arrowButtonSizeDesktop + arrowEdgeOffsetDesktop }px`
			: '0px';
	const stagePadT =
		effectiveModeT === 'carousel' &&
		showArrowsTablet &&
		canSlideT &&
		arrowPositionTablet === 'outside'
			? `${ arrowButtonSizeTablet + arrowEdgeOffsetTablet }px`
			: '0px';
	const stagePadM =
		effectiveModeM === 'carousel' &&
		showArrowsMobile &&
		canSlideM &&
		arrowPositionMobile === 'outside'
			? `${ arrowButtonSizeMobile + arrowEdgeOffsetMobile }px`
			: '0px';

	const effectiveStroke = arrowIconStrokeWidth ?? 2;
	const effectiveLoading = loadingMode || 'auto';
	const asymAlignCss = ASYM_ALIGN_MAP[ asymmetricAlign ] || 'center';

	const styleVars = {
		...widthVars,
		'--eb-gal-cols-desktop': String( columnsDesktop ),
		'--eb-gal-cols-tablet': String( columnsTablet ),
		'--eb-gal-cols-mobile': String( columnsMobile ),
		'--eb-gal-spv-desktop': String( slidesPerViewDesktop ),
		'--eb-gal-spv-tablet': String( slidesPerViewTablet ),
		'--eb-gal-spv-mobile': String( slidesPerViewMobile ),
		'--eb-gal-gap-desktop': `${ slideGapDesktop }px`,
		'--eb-gal-gap-tablet': `${ slideGapTablet }px`,
		'--eb-gal-gap-mobile': `${ slideGapMobile }px`,
		'--eb-gal-ratio-desktop': ratioToCss( ratioDesktop ),
		'--eb-gal-ratio-tablet': ratioToCss( ratioTablet ),
		'--eb-gal-ratio-mobile': ratioToCss( ratioMobile ),
		'--eb-gal-ratio-alt-desktop': ratioToCss( altRatioDesktop ),
		'--eb-gal-ratio-alt-tablet': ratioToCss( altRatioTablet ),
		'--eb-gal-ratio-alt-mobile': ratioToCss( altRatioMobile ),
		'--eb-gal-asym-align': asymAlignCss,
		'--eb-gal-object-fit': objectFit || 'cover',
		'--eb-gal-image-radius': `${ imageBorderRadius ?? 8 }px`,
		'--eb-gal-card-padding': `${ cardPadding ?? 0 }px`,
		'--eb-gal-card-bg': cardBgColor || 'transparent',
		'--eb-gal-card-border-color': cardBorderColor || 'transparent',
		'--eb-gal-card-border-hover-color':
			cardBorderHoverColor || cardBorderColor || 'transparent',
		'--eb-gal-card-border-width': `${ cardBorderWidth ?? 0 }px`,
		'--eb-gal-card-radius': `${ cardBorderRadius ?? 12 }px`,
		'--eb-gal-title-align': titleAlign || 'center',
		'--eb-gal-title-size': `${ titleFontSize ?? 16 }px`,
		'--eb-gal-title-weight': titleFontWeight || '500',
		'--eb-gal-title-color': titleColor || '#374151',
		'--eb-gal-title-hover-color': titleHoverColor || titleColor || '#374151',
		'--eb-gal-title-top': `${ titleSpacingTop ?? 16 }px`,
		'--eb-gal-title-bottom': `${ titleSpacingBottom ?? 4 }px`,
		'--eb-gal-zoom-scale': String( zoomScale ?? 1.05 ),
		'--eb-gal-zoom-duration': `${ zoomDuration ?? 300 }ms`,
		'--eb-gal-stage-pad-desktop': stagePadD,
		'--eb-gal-stage-pad-tablet': stagePadT,
		'--eb-gal-stage-pad-mobile': stagePadM,
		'--eb-gal-arrow-pos-desktop':
			arrowPositionDesktop === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetDesktop }px`,
		'--eb-gal-arrow-pos-tablet':
			arrowPositionTablet === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetTablet }px`,
		'--eb-gal-arrow-pos-mobile':
			arrowPositionMobile === 'outside'
				? '0px'
				: `${ arrowEdgeOffsetMobile }px`,
		'--eb-gal-arrow-size-desktop': `${ arrowButtonSizeDesktop }px`,
		'--eb-gal-arrow-size-tablet': `${ arrowButtonSizeTablet }px`,
		'--eb-gal-arrow-size-mobile': `${ arrowButtonSizeMobile }px`,
		'--eb-gal-arrow-icon-desktop': `${ arrowIconSizeDesktop }px`,
		'--eb-gal-arrow-icon-tablet': `${ arrowIconSizeTablet }px`,
		'--eb-gal-arrow-icon-mobile': `${ arrowIconSizeMobile }px`,
		'--eb-gal-arrow-stroke-width': String( effectiveStroke ),
		'--eb-gal-arrow-color': arrowIconColor || '#111827',
		'--eb-gal-arrow-hover-color': arrowIconHoverColor || '#FFFFFF',
		'--eb-gal-arrow-bg': arrowBgColor || '#FFFFFF',
		'--eb-gal-arrow-hover-bg': arrowBgHoverColor || '#111827',
		'--eb-gal-arrow-border-color': arrowBorderColor || '#E5E7EB',
		'--eb-gal-arrow-hover-border-color': arrowBorderHoverColor || '#111827',
		'--eb-gal-arrow-border-width': `${ arrowBorderWidth ?? 1 }px`,
		'--eb-gal-arrow-radius': `${ arrowBorderRadius ?? 50 }%`,
		'--eb-gal-dot-size': `${ dotSize ?? 8 }px`,
		'--eb-gal-dot-spacing': `${ dotSpacing ?? 8 }px`,
		'--eb-gal-dot-top-spacing': `${ dotTopSpacing ?? 16 }px`,
		'--eb-gal-dot-inactive-color': dotInactiveColor || '#D1D5DB',
		'--eb-gal-dot-active-color': dotActiveColor || '#111827',
		'--eb-gal-transition-speed': `${ transitionSpeed ?? 500 }ms`,
		'--eb-gal-preview-index': String( previewIndex ),
	};

	const rootClasses = [
		'eb-gallery',
		'eb-editor-root',
		'eb-gallery--editor',
		widthClass,
		`eb-gallery--d-${ effectiveModeD }`,
		`eb-gallery--t-${ effectiveModeT }`,
		`eb-gallery--m-${ effectiveModeM }`,
		isActiveCarousel
			? 'eb-gallery--editor-carousel'
			: 'eb-gallery--editor-gallery',
		ratioDesktop === 'original'
			? 'eb-gallery--mosaic-d'
			: 'eb-gallery--fixed-d',
		ratioTablet === 'original'
			? 'eb-gallery--mosaic-t'
			: 'eb-gallery--fixed-t',
		ratioMobile === 'original'
			? 'eb-gallery--mosaic-m'
			: 'eb-gallery--fixed-m',
		activeRatio !== 'original' ? 'eb-gallery--editor-has-ratio' : '',
		isActiveAsym ? 'eb-gallery--editor-asym' : '',
		isActiveAsym && activeAltRatio !== 'original'
			? 'eb-gallery--editor-has-alt-ratio'
			: '',
		enableHoverZoom ? 'eb-gallery--hover-zoom' : '',
		enableImageShadow ? 'eb-gallery--image-shadow' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
	} );

	const pageSelectOptions = useMemo( () => {
		const opts = [
			{
				label: __( '— Select a Published Page —', 'elementary-blocks' ),
				value: '0',
			},
		];
		publishedPages
			.filter( ( p ) => Number( p.id ) !== Number( currentPostId ) )
			.forEach( ( p ) => {
				const rawTitle =
					p?.title?.raw ||
					p?.title?.rendered ||
					sprintf(
						/* translators: %d: Page ID. */
						__( 'Page #%d', 'elementary-blocks' ),
						p.id
					);
				opts.push( {
					label: `${ rawTitle } (#${ p.id })`,
					value: String( p.id ),
				} );
			} );
		return opts;
	}, [ publishedPages, currentPostId ] );

	const activeManualItem =
		imageSource === 'manual' && Array.isArray( images )
			? images[ selectedImageIdx ] || null
			: null;

	const anyFixedRatio =
		ratioDesktop !== 'original' ||
		ratioTablet !== 'original' ||
		ratioMobile !== 'original' ||
		( Boolean( asymmetricCarousel ) &&
			anyCarouselEnabled &&
			( ( effectiveModeD === 'carousel' &&
				altRatioDesktop !== 'original' ) ||
				( effectiveModeT === 'carousel' &&
					altRatioTablet !== 'original' ) ||
				( effectiveModeM === 'carousel' &&
					altRatioMobile !== 'original' ) ) );

	const carouselLabel = __( 'Carousel', 'elementary-blocks' );
	const galleryLabel = __( 'Gallery', 'elementary-blocks' );

	return (
		<>
			{ imageSource === 'manual' && ( images?.length || 0 ) > 0 && (
				<BlockControls>
					<ToolbarGroup>
						<MediaUploadCheck>
							<MediaUpload
								onSelect={ handleSelectMedia }
								allowedTypes={ [ 'image' ] }
								multiple={ true }
								gallery={ true }
								value={ images.map( ( img ) => img.id ) }
								render={ ( { open } ) => (
									<ToolbarButton onClick={ open }>
										{ __(
											'Edit Gallery',
											'elementary-blocks'
										) }
									</ToolbarButton>
								) }
							/>
						</MediaUploadCheck>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __(
						'Responsive Mode & Image Source',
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
									'Gallery (Static Mosaic / Grid)',
									'elementary-blocks'
								),
								value: 'gallery',
							},
							{
								label: __(
									'Carousel (Interactive Slider)',
									'elementary-blocks'
								),
								value: 'carousel',
							},
						] }
						onChange={ ( val ) => setResponsiveValue( 'mode', val ) }
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'Current setup — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							effectiveModeD === 'carousel'
								? carouselLabel
								: galleryLabel,
							effectiveModeT === 'carousel'
								? carouselLabel
								: galleryLabel,
							effectiveModeM === 'carousel'
								? carouselLabel
								: galleryLabel
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<hr className="eb-divider" />

					<SelectControl
						label={ __( 'Image Source', 'elementary-blocks' ) }
						value={ imageSource }
						options={ [
							{
								label: __(
									'Manual Selection (Media Library)',
									'elementary-blocks'
								),
								value: 'manual',
							},
							{
								label: __(
									'From Page (Dynamic Single Source)',
									'elementary-blocks'
								),
								value: 'from_page',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { imageSource: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ imageSource === 'manual' ? (
						<div style={ { marginTop: '14px' } }>
							<MediaUploadCheck>
								<div className="eb-gallery-media-actions">
									<MediaUpload
										onSelect={ handleSelectMedia }
										allowedTypes={ [ 'image' ] }
										multiple={ true }
										gallery={ true }
										value={ ( images || [] ).map(
											( img ) => img.id
										) }
										render={ ( { open } ) => (
											<Button
												variant="secondary"
												size="small"
												onClick={ open }
											>
												{ ( images?.length || 0 ) > 0
													? sprintf(
															/* translators: %d: Number of selected images. */
															__(
																'Edit Images (%d)',
																'elementary-blocks'
															),
															images.length
													  )
													: __(
															'Select Images',
															'elementary-blocks'
													  ) }
											</Button>
										) }
									/>
									{ ( images?.length || 0 ) > 0 && (
										<Button
											variant="tertiary"
											size="small"
											isDestructive={ true }
											onClick={ () =>
												setAttributes( { images: [] } )
											}
										>
											{ __(
												'Clear All',
												'elementary-blocks'
											) }
										</Button>
									) }
								</div>
							</MediaUploadCheck>

							{ ( images?.length || 0 ) > 0 && (
								<>
									<div className="eb-gallery-sortable-grid">
										{ images.map( ( img, idx ) => {
											const isSelectedThumb =
												idx === selectedImageIdx;
											return (
												<div
													key={ `${
														img.id || 'u'
													}-${ idx }` }
													className={ `eb-gallery-sortable-item${
														isSelectedThumb
															? ' is-selected'
															: ''
													}${
														dragIdx === idx
															? ' is-dragging'
															: ''
													}${
														dragOverIdx === idx
															? ' is-drag-over'
															: ''
													}` }
													draggable={ true }
													onClick={ () =>
														setSelectedImageIdx(
															idx
														)
													}
													onDragStart={ () =>
														setDragIdx( idx )
													}
													onDragOver={ ( e ) => {
														e.preventDefault();
														setDragOverIdx( idx );
													} }
													onDrop={ ( e ) => {
														e.preventDefault();
														if (
															dragIdx !== null &&
															dragIdx !== idx
														) {
															moveManualImage(
																dragIdx,
																idx
															);
														}
														setDragIdx( null );
														setDragOverIdx( null );
													} }
													onDragEnd={ () => {
														setDragIdx( null );
														setDragOverIdx( null );
													} }
												>
													<img
														src={
															img.thumbUrl ||
															img.url
														}
														alt={ img.alt || '' }
														className="eb-gallery-sortable-item__img"
													/>
													<div className="eb-gallery-sortable-item__controls">
														<button
															type="button"
															className="eb-gallery-sortable-btn"
															disabled={
																idx === 0
															}
															onClick={ ( e ) => {
																e.stopPropagation();
																moveManualImage(
																	idx,
																	idx - 1
																);
															} }
															aria-label={ __(
																'Move previous',
																'elementary-blocks'
															) }
														>
															←
														</button>
														<button
															type="button"
															className="eb-gallery-sortable-btn"
															disabled={
																idx ===
																images.length -
																	1
															}
															onClick={ ( e ) => {
																e.stopPropagation();
																moveManualImage(
																	idx,
																	idx + 1
																);
															} }
															aria-label={ __(
																'Move next',
																'elementary-blocks'
															) }
														>
															→
														</button>
														<button
															type="button"
															className="eb-gallery-sortable-btn is-remove"
															onClick={ ( e ) => {
																e.stopPropagation();
																removeManualImage(
																	idx
																);
															} }
															aria-label={ __(
																'Remove image',
																'elementary-blocks'
															) }
														>
															×
														</button>
													</div>
												</div>
											);
										} ) }
									</div>

									{ ( showTitle || enableItemLinks ) &&
										activeManualItem && (
											<div className="eb-gallery-item-meta">
												<span className="eb-gallery-item-meta__heading">
													{ sprintf(
														/* translators: %d: 1-based selected image number. */
														__(
															'Image #%d Details',
															'elementary-blocks'
														),
														selectedImageIdx + 1
													) }
												</span>
												{ showTitle && (
													<TextControl
														label={ __(
															'Card Title',
															'elementary-blocks'
														) }
														value={
															activeManualItem.title ??
															''
														}
														onChange={ ( val ) =>
															updateManualImageField(
																selectedImageIdx,
																'title',
																val
															)
														}
														__nextHasNoMarginBottom={
															true
														}
														__next40pxDefaultSize={
															true
														}
													/>
												) }
												{ enableItemLinks && (
													<div
														style={ {
															marginTop: showTitle
																? '10px'
																: 0,
														} }
													>
														<TextControl
															label={ __(
																'Custom Link URL',
																'elementary-blocks'
															) }
															value={
																activeManualItem.linkUrl ??
																''
															}
															placeholder="https://"
															onChange={ (
																val
															) =>
																updateManualImageField(
																	selectedImageIdx,
																	'linkUrl',
																	val
																)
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
											</div>
										) }
								</>
							) }
						</div>
					) : (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Source Gallery Page',
									'elementary-blocks'
								) }
								value={ String( sourcePageId || 0 ) }
								options={ pageSelectOptions }
								onChange={ ( val ) =>
									setAttributes( {
										sourcePageId: parseInt( val, 10 ) || 0,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Optional HTML Anchor Filter',
										'elementary-blocks'
									) }
									value={ sourceAnchor }
									placeholder="e.g. portfolio-main"
									help={ __(
										'Pull images only from a gallery block with this HTML Anchor on the target page.',
										'elementary-blocks'
									) }
									onChange={ ( val ) =>
										setAttributes( { sourceAnchor: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
							<div style={ { marginTop: '12px' } }>
								<SelectControl
									label={ __(
										'Image Order',
										'elementary-blocks'
									) }
									value={ itemOrder }
									options={ [
										{
											label: __(
												'Hybrid Random (Cache-Friendly)',
												'elementary-blocks'
											),
											value: 'random',
										},
										{
											label: __(
												'Original Order',
												'elementary-blocks'
											),
											value: 'original',
										},
										{
											label: __(
												'Reverse Order',
												'elementary-blocks'
											),
											value: 'reverse',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { itemOrder: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
							<div style={ { marginTop: '12px' } }>
								<RangeControl
									label={ __(
										'Max Images Limit (0 = All)',
										'elementary-blocks'
									) }
									value={ itemLimit }
									min={ 0 }
									max={ 100 }
									step={ 1 }
									onChange={ ( val ) =>
										setAttributes( {
											itemLimit: val ?? 20,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Responsive Layout & Framing',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
					/>

					<hr className="eb-divider" />

					{ isActiveCarousel && (
						<ToggleControl
							label={ __(
								'Asymmetric Alternating Ratios',
								'elementary-blocks'
							) }
							help={ __(
								'Alternates Primary (odd slides) and Secondary (even slides) aspect ratios exclusively on Carousel breakpoints.',
								'elementary-blocks'
							) }
							checked={ Boolean( asymmetricCarousel ) }
							onChange={ ( val ) => {
								const nextAttrs = {
									asymmetricCarousel: val,
								};
								if ( val ) {
									if (
										effectiveModeD === 'carousel' &&
										ratioDesktop === 'original'
									) {
										nextAttrs.aspectRatioDesktop = '3:4';
									}
									if (
										effectiveModeT === 'carousel' &&
										ratioTablet === 'original'
									) {
										nextAttrs.aspectRatioTablet = '3:4';
									}
									if (
										effectiveModeM === 'carousel' &&
										ratioMobile === 'original'
									) {
										nextAttrs.aspectRatioMobile = '3:4';
									}
								}
								setAttributes( nextAttrs );
							} }
						/>
					) }

					<SelectControl
						label={
							<ResponsiveLabel
								label={
									isActiveAsym
										? __(
												'Primary Aspect Ratio (Odd Slides)',
												'elementary-blocks'
										  )
										: __(
												'Aspect Ratio',
												'elementary-blocks'
										  )
								}
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeRatio }
						options={ RATIO_OPTIONS }
						onChange={ setActiveDeviceRatio }
						help={ sprintf(
							/* translators: 1: Desktop ratio, 2: Tablet ratio, 3: Mobile ratio. */
							__(
								'Active ratios — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							ratioDesktop,
							ratioTablet,
							ratioMobile
						) }
					/>

					{ isActiveAsym && (
						<>
							<SelectControl
								label={
									<ResponsiveLabel
										label={ __(
											'Secondary Aspect Ratio (Even Slides)',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeAltRatio }
								options={ RATIO_OPTIONS }
								onChange={ setActiveDeviceAltRatio }
								help={ sprintf(
									/* translators: 1: Desktop secondary ratio, 2: Tablet secondary ratio, 3: Mobile secondary ratio. */
									__(
										'Active secondary ratios — D: %1$s · T: %2$s · M: %3$s',
										'elementary-blocks'
									),
									altRatioDesktop,
									altRatioTablet,
									altRatioMobile
								) }
							/>

							<SelectControl
								label={ __(
									'Asymmetric Vertical Alignment',
									'elementary-blocks'
								) }
								value={ asymmetricAlign || 'center' }
								options={ [
									{
										label: __(
											'Center (Balanced)',
											'elementary-blocks'
										),
										value: 'center',
									},
									{
										label: __(
											'Top',
											'elementary-blocks'
										),
										value: 'top',
									},
									{
										label: __(
											'Bottom (Baseline)',
											'elementary-blocks'
										),
										value: 'bottom',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { asymmetricAlign: val } )
								}
							/>

							{ infiniteLoop &&
								totalItems > 1 &&
								totalItems % 2 !== 0 && (
									<Notice
										status="info"
										isDismissible={ false }
										className="eb-gallery-notice"
									>
										{ __(
											'Tip: With Infinite Loop enabled, an even number of images keeps the alternating tall/short rhythm continuous at the loop wrap point.',
											'elementary-blocks'
										) }
									</Notice>
								) }
						</>
					) }

					{ anyFixedRatio && (
						<SelectControl
							label={ __( 'Image Fit', 'elementary-blocks' ) }
							value={ objectFit }
							options={ [
								{
									label: __(
										'Cover (Fill Frame)',
										'elementary-blocks'
									),
									value: 'cover',
								},
								{
									label: __(
										'Contain (Uncropped Inside Frame)',
										'elementary-blocks'
									),
									value: 'contain',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { objectFit: val } )
							}
						/>
					) }

					{ isActiveCarousel ? (
						<>
							<RangeControl
								label={
									<ResponsiveLabel
										label={ __(
											'Slides Per View',
											'elementary-blocks'
										) }
										activeDevice={ activeDevice }
										onSelectDevice={ setPreviewDevice }
									/>
								}
								value={ activeSpv }
								min={ 1 }
								max={ 8 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'slidesPerView',
										val ?? 1
									)
								}
							/>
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
								value={ activeSpg }
								min={ 1 }
								max={ 8 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'slidesPerGroup',
										val ?? 1
									)
								}
							/>
						</>
					) : (
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Columns',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeCols }
							min={ 1 }
							max={ 8 }
							onChange={ ( val ) =>
								setResponsiveValue( 'columns', val ?? 4 )
							}
						/>
					) }

					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Item Gap (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeGap }
						min={ 0 }
						max={ 80 }
						onChange={ ( val ) =>
							setResponsiveValue( 'slideGap', val ?? 24 )
						}
					/>

					<SelectControl
						label={ __( 'Image Resolution', 'elementary-blocks' ) }
						value={ imageSize }
						options={ [
							{
								label: __( 'Large', 'elementary-blocks' ),
								value: 'large',
							},
							{
								label: __(
									'Full (Original)',
									'elementary-blocks'
								),
								value: 'full',
							},
							{
								label: __(
									'Medium Large',
									'elementary-blocks'
								),
								value: 'medium_large',
							},
							{
								label: __( 'Medium', 'elementary-blocks' ),
								value: 'medium',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { imageSize: val } )
						}
					/>

					<SelectControl
						label={ __( 'Loading Priority', 'elementary-blocks' ) }
						value={ effectiveLoading }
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
							'Auto & Eager protect LCP by prioritizing only the initial visible slice and lazy-loading offscreen items.',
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
					title={ __(
						'Lightbox, Titles & Links',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<ToggleControl
						label={ __(
							'Show Card Titles Below Images',
							'elementary-blocks'
						) }
						checked={ Boolean( showTitle ) }
						onChange={ ( val ) =>
							setAttributes( { showTitle: val } )
						}
					/>

					<ToggleControl
						label={ __(
							'Enable Custom Per-Card Links',
							'elementary-blocks'
						) }
						help={ __(
							'Click any thumbnail in the Mode & Image Source panel to edit its title or custom link URL.',
							'elementary-blocks'
						) }
						checked={ Boolean( enableItemLinks ) }
						onChange={ ( val ) =>
							setAttributes( {
								enableItemLinks: val,
								...( val ? { enableLightbox: false } : {} ),
							} )
						}
					/>

					{ enableItemLinks && (
						<ToggleControl
							label={ __(
								'Open Custom Links in New Tab',
								'elementary-blocks'
							) }
							checked={ Boolean( openLinksInNewTab ) }
							onChange={ ( val ) =>
								setAttributes( { openLinksInNewTab: val } )
							}
						/>
					) }

					<ToggleControl
						label={ __(
							'Enable Fullscreen Lightbox',
							'elementary-blocks'
						) }
						checked={
							Boolean( enableLightbox ) && ! enableItemLinks
						}
						disabled={ Boolean( enableItemLinks ) }
						onChange={ ( val ) =>
							setAttributes( { enableLightbox: val } )
						}
					/>

					{ enableLightbox && ! enableItemLinks && (
						<ToggleControl
							label={ __(
								'Show "1 / N" Counter in Lightbox',
								'elementary-blocks'
							) }
							checked={ Boolean( showLightboxCounter ) }
							onChange={ ( val ) =>
								setAttributes( { showLightboxCounter: val } )
							}
						/>
					) }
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
								totalItems > 0 &&
								! canSlideActive && (
									<Notice
										status="info"
										isDismissible={ false }
										className="eb-gallery-notice"
									>
										{ __(
											'Navigation is automatically hidden on this device because total images do not exceed Slides Per View.',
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
								onChange={ ( val ) =>
									setAttributes( { infiniteLoop: val } )
								}
							/>
							<ToggleControl
								label={ __( 'Autoplay', 'elementary-blocks' ) }
								checked={ Boolean( autoplay ) }
								onChange={ ( val ) =>
									setAttributes( { autoplay: val } )
								}
							/>
							<RangeControl
								label={ __(
									'Autoplay Delay (ms)',
									'elementary-blocks'
								) }
								value={ autoplayDelay }
								min={ 1000 }
								max={ 15000 }
								step={ 100 }
								disabled={ ! autoplay }
								onChange={ ( val ) =>
									setAttributes( {
										autoplayDelay: val ?? 3500,
									} )
								}
							/>
							<RangeControl
								label={ __(
									'Transition Speed (ms)',
									'elementary-blocks'
								) }
								value={ transitionSpeed }
								min={ 100 }
								max={ 2000 }
								step={ 50 }
								onChange={ ( val ) =>
									setAttributes( {
										transitionSpeed: val ?? 500,
									} )
								}
							/>
							<ToggleControl
								label={ __(
									'Pause Autoplay on Hover',
									'elementary-blocks'
								) }
								checked={ Boolean( pauseOnHover ) }
								disabled={ ! autoplay }
								onChange={ ( val ) =>
									setAttributes( { pauseOnHover: val } )
								}
							/>
						</PanelBody>

						<PanelBody
							title={ __(
								'Navigation & Pagination Visibility',
								'elementary-blocks'
							) }
							initialOpen={ false }
						>
							{ ! isActiveCarousel && (
								<Notice
									status="info"
									isDismissible={ false }
									className="eb-gallery-notice"
								>
									{ __(
										'Active device is set to Gallery mode. Switch device preview to a Carousel breakpoint (e.g. Mobile) to preview arrows and dots.',
										'elementary-blocks'
									) }
								</Notice>
							) }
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
								onChange={ ( val ) =>
									setResponsiveValue( 'showArrows', val )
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
								disabled={ ! activeShowArrows }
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
								onChange={ ( val ) =>
									setResponsiveValue( 'arrowPosition', val )
								}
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
								onChange={ ( val ) =>
									setResponsiveValue( 'showDots', val )
								}
							/>
						</PanelBody>
					</>
				) }
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Image, Zoom & Card Frame',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __(
							'Image Border Radius (px)',
							'elementary-blocks'
						) }
						value={ imageBorderRadius }
						min={ 0 }
						max={ 64 }
						onChange={ ( val ) =>
							setAttributes( { imageBorderRadius: val ?? 8 } )
						}
					/>
					<ToggleControl
						label={ __( 'Image Soft Shadow', 'elementary-blocks' ) }
						checked={ Boolean( enableImageShadow ) }
						onChange={ ( val ) =>
							setAttributes( { enableImageShadow: val } )
						}
					/>
					<ToggleControl
						label={ __( 'Image Hover Zoom', 'elementary-blocks' ) }
						checked={ Boolean( enableHoverZoom ) }
						onChange={ ( val ) =>
							setAttributes( { enableHoverZoom: val } )
						}
					/>
					{ enableHoverZoom && (
						<>
							<RangeControl
								label={ __(
									'Zoom Scale',
									'elementary-blocks'
								) }
								value={ zoomScale }
								min={ 1.01 }
								max={ 1.3 }
								step={ 0.01 }
								onChange={ ( val ) =>
									setAttributes( { zoomScale: val ?? 1.05 } )
								}
							/>
							<RangeControl
								label={ __(
									'Zoom Duration (ms)',
									'elementary-blocks'
								) }
								value={ zoomDuration }
								min={ 100 }
								max={ 1000 }
								step={ 50 }
								onChange={ ( val ) =>
									setAttributes( { zoomDuration: val ?? 300 } )
								}
							/>
						</>
					) }

					<hr className="eb-divider" />

					<RangeControl
						label={ __(
							'Card Frame Padding (px)',
							'elementary-blocks'
						) }
						value={ cardPadding }
						min={ 0 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { cardPadding: val ?? 0 } )
						}
					/>
					<RangeControl
						label={ __(
							'Card Frame Border Width (px)',
							'elementary-blocks'
						) }
						value={ cardBorderWidth }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { cardBorderWidth: val ?? 0 } )
						}
					/>
					<RangeControl
						label={ __(
							'Card Frame Border Radius (px)',
							'elementary-blocks'
						) }
						value={ cardBorderRadius }
						min={ 0 }
						max={ 64 }
						onChange={ ( val ) =>
							setAttributes( { cardBorderRadius: val ?? 12 } )
						}
					/>

					<StateTabs
						value={ cardColorTab }
						onChange={ setCardColorTab }
						ariaLabel={ __(
							'Card frame color state',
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
						{ cardColorTab === 'normal' ? (
							<>
								<ThemeColorControl
									label={ __(
										'Card Background',
										'elementary-blocks'
									) }
									value={ cardBgColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( { cardBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Card Border',
										'elementary-blocks'
									) }
									value={ cardBorderColor }
									defaultValue="transparent"
									palettes={ editorColorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											cardBorderColor: val,
										} )
									}
								/>
							</>
						) : (
							<ThemeColorControl
								label={ __(
									'Card Border (Hover)',
									'elementary-blocks'
								) }
								value={ cardBorderHoverColor }
								defaultValue="transparent"
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										cardBorderHoverColor: val,
									} )
								}
							/>
						) }
					</div>
				</PanelBody>

				{ showTitle && (
					<PanelBody
						title={ __(
							'Card Title Typography',
							'elementary-blocks'
						) }
						initialOpen={ false }
					>
						<SelectControl
							label={ __(
								'Title Alignment',
								'elementary-blocks'
							) }
							value={ titleAlign }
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
								setAttributes( { titleAlign: val } )
							}
						/>
						<RangeControl
							label={ __(
								'Title Font Size (px)',
								'elementary-blocks'
							) }
							value={ titleFontSize }
							min={ 10 }
							max={ 36 }
							onChange={ ( val ) =>
								setAttributes( { titleFontSize: val ?? 16 } )
							}
						/>
						<SelectControl
							label={ __(
								'Title Font Weight',
								'elementary-blocks'
							) }
							value={ titleFontWeight }
							options={ [
								{ label: '400 (Regular)', value: '400' },
								{ label: '500 (Medium)', value: '500' },
								{ label: '600 (Semi-Bold)', value: '600' },
								{ label: '700 (Bold)', value: '700' },
							] }
							onChange={ ( val ) =>
								setAttributes( { titleFontWeight: val } )
							}
						/>
						<RangeControl
							label={ __(
								'Top Spacing (px)',
								'elementary-blocks'
							) }
							value={ titleSpacingTop }
							min={ 0 }
							max={ 48 }
							onChange={ ( val ) =>
								setAttributes( { titleSpacingTop: val ?? 16 } )
							}
						/>
						<RangeControl
							label={ __(
								'Bottom Spacing (px)',
								'elementary-blocks'
							) }
							value={ titleSpacingBottom }
							min={ 0 }
							max={ 48 }
							onChange={ ( val ) =>
								setAttributes( {
									titleSpacingBottom: val ?? 4,
								} )
							}
						/>
						<div className="eb-color-group">
							<ThemeColorControl
								label={ __(
									'Title Color',
									'elementary-blocks'
								) }
								value={ titleColor }
								defaultValue="#374151"
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { titleColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __(
									'Title Color (Hover)',
									'elementary-blocks'
								) }
								value={ titleHoverColor || titleColor }
								defaultValue="#374151"
								palettes={ editorColorPalettes }
								onChange={ ( val ) =>
									setAttributes( { titleHoverColor: val } )
								}
							/>
						</div>
					</PanelBody>
				) }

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
								min={ 24 }
								max={ 72 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'arrowButtonSize',
										val ?? 40
									)
								}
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
								min={ 12 }
								max={ 40 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'arrowIconSize',
										val ?? 18
									)
								}
							/>
							<RangeControl
								label={ __(
									'Arrow Icon Stroke Width',
									'elementary-blocks'
								) }
								value={ effectiveStroke }
								min={ 0.5 }
								max={ 4 }
								step={ 0.25 }
								onChange={ ( val ) =>
									setAttributes( {
										arrowIconStrokeWidth: val ?? 2,
									} )
								}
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
								min={ 0 }
								max={ 48 }
								onChange={ ( val ) =>
									setResponsiveValue(
										'arrowEdgeOffset',
										val ?? 12
									)
								}
							/>

							<StateTabs
								value={ arrowColorTab }
								onChange={ setArrowColorTab }
								ariaLabel={ __(
									'Arrow color state',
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowIconColor: val,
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowBgColor: val,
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowBorderColor: val,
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowIconHoverColor: val,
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowBgHoverColor: val,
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
										onChange={ ( val ) =>
											setAttributes( {
												arrowBorderHoverColor: val,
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
								min={ 0 }
								max={ 6 }
								onChange={ ( val ) =>
									setAttributes( {
										arrowBorderWidth: val ?? 1,
									} )
								}
							/>
							<RangeControl
								label={ __(
									'Border Radius (%)',
									'elementary-blocks'
								) }
								value={ arrowBorderRadius }
								min={ 0 }
								max={ 50 }
								onChange={ ( val ) =>
									setAttributes( {
										arrowBorderRadius: val ?? 50,
									} )
								}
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
								min={ 4 }
								max={ 20 }
								onChange={ ( val ) =>
									setAttributes( { dotSize: val ?? 8 } )
								}
							/>
							<RangeControl
								label={ __(
									'Dot Spacing (px)',
									'elementary-blocks'
								) }
								value={ dotSpacing }
								min={ 2 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( { dotSpacing: val ?? 8 } )
								}
							/>
							<RangeControl
								label={ __(
									'Top Spacing (px)',
									'elementary-blocks'
								) }
								value={ dotTopSpacing }
								min={ 0 }
								max={ 48 }
								onChange={ ( val ) =>
									setAttributes( {
										dotTopSpacing: val ?? 16,
									} )
								}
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
									onChange={ ( val ) =>
										setAttributes( {
											dotInactiveColor: val,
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
									onChange={ ( val ) =>
										setAttributes( { dotActiveColor: val } )
									}
								/>
							</div>
						</PanelBody>
					</>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				{ totalItems === 0 ? (
					imageSource === 'manual' ? (
						<MediaPlaceholder
							icon={ BLOCK_ICONS.gallery }
							labels={ {
								title: __(
									'Elementary Gallery',
									'elementary-blocks'
								),
								instructions: __(
									'Select images from the Media Library, upload new visuals, or switch Image Source to "From Page" in the sidebar.',
									'elementary-blocks'
								),
							} }
							onSelect={ handleSelectMedia }
							accept="image/*"
							allowedTypes={ [ 'image' ] }
							multiple={ true }
						/>
					) : (
						<div className="eb-setup-card">
							<span className="eb-setup-card__title">
								{ __(
									'Elementary Gallery — Dynamic From Page Source',
									'elementary-blocks'
								) }
							</span>
							<p className="eb-setup-card__desc">
								{ sourcePageId > 0
									? __(
											'No manual Elementary Gallery images matched on the selected page/anchor yet. Check the Source Page and HTML Anchor settings in the sidebar.',
											'elementary-blocks'
									  )
									: __(
											'Select a published Source Gallery Page in the block sidebar to dynamically display its images.',
											'elementary-blocks'
									  ) }
							</p>
						</div>
					)
				) : (
					<div className="eb-gallery-shell">
						<div className="eb-gallery-stage">
							<div className="eb-gallery-viewport">
								<div className="eb-gallery-track">
									{ previewImages.map( ( item, idx ) => (
										<div
											key={ `${
												item.id || 'img'
											}-${ idx }` }
											className={ `eb-gallery-item ${
												idx % 2 === 0
													? 'eb-gallery-item--odd'
													: 'eb-gallery-item--even'
											}` }
											onClick={ () => {
												if (
													imageSource === 'manual'
												) {
													setSelectedImageIdx( idx );
												}
											} }
										>
											<div className="eb-gallery-card">
												<div className="eb-gallery-card__media">
													<img
														src={ item.url }
														alt={ item.alt || '' }
														className="eb-gallery-card__image"
														draggable="false"
													/>
												</div>
												{ showTitle && item.title && (
													<div className="eb-gallery-card__title">
														{ item.title }
													</div>
												) }
											</div>
										</div>
									) ) }
								</div>
							</div>

							{ isActiveCarousel &&
								activeShowArrows &&
								canSlideActive && (
									<>
										<button
											type="button"
											className="eb-gallery-arrow eb-gallery-arrow--prev"
											onClick={ handlePrevSlide }
											aria-label={ __(
												'Previous slide',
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
													strokeWidth={
														effectiveStroke
													}
													strokeLinecap="round"
													strokeLinejoin="round"
												/>
											</svg>
										</button>
										<button
											type="button"
											className="eb-gallery-arrow eb-gallery-arrow--next"
											onClick={ handleNextSlide }
											aria-label={ __(
												'Next slide',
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
													strokeWidth={
														effectiveStroke
													}
													strokeLinecap="round"
													strokeLinejoin="round"
												/>
											</svg>
										</button>
									</>
								) }
						</div>

						{ isActiveCarousel &&
							activeShowDots &&
							canSlideActive &&
							pageSnapIndices.length > 1 && (
								<div className="eb-gallery-pagination">
									{ pageSnapIndices.map(
										( snapIdx, bulletIdx ) => {
											const isActive =
												previewIndex === snapIdx;
											return (
												<button
													key={ snapIdx }
													type="button"
													className={ `eb-gallery-dot${
														isActive
															? ' is-active'
															: ''
													}` }
													onClick={ () =>
														setPreviewIndex(
															snapIdx
														)
													}
													aria-label={ sprintf(
														/* translators: %d: Slide number. */
														__(
															'Go to slide %d',
															'elementary-blocks'
														),
														bulletIdx + 1
													) }
												/>
											);
										}
									) }
								</div>
							) }
					</div>
				) }
			</div>
		</>
	);
}