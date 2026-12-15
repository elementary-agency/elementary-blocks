import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect } from '@wordpress/element';
import { createBlock } from '@wordpress/blocks';
import { useSelect, useDispatch } from '@wordpress/data';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	RangeControl,
	ToggleControl,
	Button,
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

const DEFAULT_TABS_TEMPLATE = [
	[
		'elementary/tab-item',
		{ title: __( 'Brand Development & Strategy', 'elementary-blocks' ) },
	],
	[
		'elementary/tab-item',
		{ title: __( 'Web Design & Development', 'elementary-blocks' ) },
	],
	[
		'elementary/tab-item',
		{ title: __( 'Digital Marketing & Social Media', 'elementary-blocks' ) },
	],
];

const LAYOUT_OPTIONS = [
	{
		label: __( 'Horizontal Tabs', 'elementary-blocks' ),
		value: 'horizontal',
	},
	{
		label: __( 'Vertical Tabs', 'elementary-blocks' ),
		value: 'vertical',
	},
	{
		label: __( 'Accordion (Collapsible)', 'elementary-blocks' ),
		value: 'accordion',
	},
];

const FONT_WEIGHT_OPTIONS = [
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
];

function sanitizeEditorCssColor( rawColor, fallback ) {
	if ( typeof rawColor !== 'string' ) {
		return fallback;
	}
	const trimmed = rawColor.trim();
	if ( ! trimmed || /[;{}<>\\]/.test( trimmed ) ) {
		return fallback;
	}
	return trimmed;
}

function buildEditorScopedColorCss( uid, colors ) {
	if ( ! uid ) {
		return '';
	}

	const scope = `:is(html,#eb-tabs-s1):is(html,#eb-tabs-s2) .wp-block-elementary-tabs[data-eb-tabs-uid="${ uid }"]`;
	const tabText = sanitizeEditorCssColor( colors.tabTextColor, '#374151' );
	const tabHover = sanitizeEditorCssColor(
		colors.tabTextHoverColor,
		'#111827'
	);
	const tabActive = sanitizeEditorCssColor(
		colors.tabTextActiveColor,
		'#FFFFFF'
	);
	const accText = sanitizeEditorCssColor( colors.accTextColor, '#111827' );
	const accHover = sanitizeEditorCssColor(
		colors.accTextHoverColor,
		'#111827'
	);
	const accActive = sanitizeEditorCssColor(
		colors.accTextActiveColor,
		'#111827'
	);
	const accIcon = sanitizeEditorCssColor(
		colors.accIconColor,
		'currentColor'
	);
	const accIconActive = sanitizeEditorCssColor(
		colors.accIconActiveColor,
		'currentColor'
	);

	return `
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active),
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active) .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active) .eb-tabs-subtitle,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):focus .eb-tabs-subtitle {
	color: ${ tabText } !important;
	-webkit-text-fill-color: ${ tabText } !important;
}
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"]:not(.is-active):hover .eb-tabs-subtitle {
	color: ${ tabHover } !important;
	-webkit-text-fill-color: ${ tabHover } !important;
}
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus .eb-tabs-label,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active .eb-tabs-subtitle,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:hover .eb-tabs-subtitle,
${ scope } .eb-tabs-nav > button.eb-tabs-btn[type="button"].is-active:focus .eb-tabs-subtitle {
	color: ${ tabActive } !important;
	-webkit-text-fill-color: ${ tabActive } !important;
}
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open),
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):focus,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open) .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):focus .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open) .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):focus .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open) .eb-tabs-acc-subtitle,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):focus .eb-tabs-acc-subtitle {
	color: ${ accText } !important;
	-webkit-text-fill-color: ${ accText } !important;
}
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):hover,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):hover .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):hover .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open):hover .eb-tabs-acc-subtitle {
	color: ${ accHover } !important;
	-webkit-text-fill-color: ${ accHover } !important;
}
${ scope } button.eb-tabs-acc-btn[type="button"].is-open,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:hover,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:focus,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:hover .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:focus .eb-tabs-acc-heading,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:hover .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:focus .eb-tabs-acc-title,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open .eb-tabs-acc-subtitle,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:hover .eb-tabs-acc-subtitle,
${ scope } button.eb-tabs-acc-btn[type="button"].is-open:focus .eb-tabs-acc-subtitle {
	color: ${ accActive } !important;
	-webkit-text-fill-color: ${ accActive } !important;
}
${ scope } button.eb-tabs-acc-btn[type="button"]:not(.is-open) .eb-tabs-acc-icon {
	color: ${ accIcon } !important;
}
${ scope } button.eb-tabs-acc-btn[type="button"].is-open .eb-tabs-acc-icon {
	color: ${ accIconActive } !important;
}`;
}

function AccordionIconPreview( { iconStyle, strokeWidth } ) {
	if ( iconStyle === 'none' ) {
		return null;
	}

	return (
		<span className="eb-tabs-acc-icon" aria-hidden="true">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				{ iconStyle === 'chevron' ? (
					<path
						d="M6 9L12 15L18 9"
						stroke="currentColor"
						strokeWidth={ strokeWidth }
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				) : (
					<>
						<path
							className="eb-tabs-icon-line eb-tabs-icon-line--h"
							d="M5 12H19"
							stroke="currentColor"
							strokeWidth={ strokeWidth }
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
						<path
							className="eb-tabs-icon-line eb-tabs-icon-line--v"
							d="M12 5V19"
							stroke="currentColor"
							strokeWidth={ strokeWidth }
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</>
				) }
			</svg>
		</span>
	);
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		layoutDesktop,
		layoutTablet,
		layoutMobile,
		defaultActiveTab,
		mobileInitialState,
		accordionMultipleOpen,
		accordionToggleClose,
		enableUrlHash,
		scrollToActiveMobile,
		scrollOffset,
		transitionDuration,
		tabAlignment,
		verticalNavPosition,
		verticalNavWidth,
		verticalGap,
		tabGap,
		tabNavMarginBottom,
		tabPaddingY,
		tabPaddingX,
		tabFontSizeDesktop,
		tabFontSizeTablet,
		tabFontWeight,
		tabBorderWidth,
		tabBorderRadius,
		tabIndicatorHeight,
		showNavBorder,
		tabTextColor,
		tabTextHoverColor,
		tabTextActiveColor,
		tabBgColor,
		tabBgHoverColor,
		tabBgActiveColor,
		tabBorderColor,
		tabBorderHoverColor,
		tabBorderActiveColor,
		tabIndicatorColor,
		navBorderColor,
		accGap,
		accPaddingY,
		accPaddingX,
		accFontSize,
		accFontWeight,
		accBorderWidth,
		accBorderRadius,
		accIconStyle,
		accIconPosition,
		accIconSize,
		accIconStrokeWidth,
		accIconGap,
		accPanelDivider,
		accTextColor,
		accTextHoverColor,
		accTextActiveColor,
		accBgColor,
		accBgHoverColor,
		accBgActiveColor,
		accBorderColor,
		accBorderHoverColor,
		accBorderActiveColor,
		accIconColor,
		accIconActiveColor,
		panelPaddingDesktop,
		panelPaddingTablet,
		panelPaddingMobile,
		panelBgColor,
		panelBorderColor,
		panelBorderWidth,
		panelBorderRadius,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const colorPalettes = useEditorColorPalettes();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const [ activeClientId, setActiveClientId ] = useState( null );
	const [ tabColorState, setTabColorState ] = useState( 'normal' );
	const [ accColorState, setAccColorState ] = useState( 'normal' );

	const { childBlocks, selectedChildId } = useSelect(
		( select ) => {
			const editor = select( 'core/block-editor' );
			const children = editor.getBlocks( clientId );
			const selectedId = editor.getSelectedBlockClientId();
			let matchedId = null;

			if ( selectedId ) {
				const direct = children.find(
					( b ) => b.clientId === selectedId
				);
				if ( direct ) {
					matchedId = direct.clientId;
				} else {
					const parents = editor.getBlockParentsByBlockName(
						selectedId,
						'elementary/tab-item'
					);
					if ( Array.isArray( parents ) && parents.length > 0 ) {
						const parentMatch = children.find( ( b ) =>
							parents.includes( b.clientId )
						);
						if ( parentMatch ) {
							matchedId = parentMatch.clientId;
						}
					}
				}
			}

			return {
				childBlocks: children,
				selectedChildId: matchedId,
			};
		},
		[ clientId ]
	);

	const { insertBlock, moveBlocksUp, moveBlocksDown, removeBlock } =
		useDispatch( 'core/block-editor' );

	useEffect( () => {
		if ( selectedChildId && selectedChildId !== activeClientId ) {
			setActiveClientId( selectedChildId );
		}
	}, [ selectedChildId, activeClientId ] );

	useEffect( () => {
		if ( childBlocks.length === 0 ) {
			return;
		}
		const exists = childBlocks.some(
			( b ) => b.clientId === activeClientId
		);
		if ( ! exists ) {
			const safeIdx = Math.min(
				childBlocks.length - 1,
				Math.max( 0, defaultActiveTab || 0 )
			);
			setActiveClientId(
				childBlocks[ safeIdx ]?.clientId || childBlocks[ 0 ].clientId
			);
		}
	}, [ childBlocks, activeClientId, defaultActiveTab ] );

	const activeIndex = Math.max(
		0,
		childBlocks.findIndex( ( b ) => b.clientId === activeClientId )
	);
	const effectiveActiveId = childBlocks[ activeIndex ]?.clientId || null;

	const handleAddTab = () => {
		const nextNum = childBlocks.length + 1;
		const newTab = createBlock( 'elementary/tab-item', {
			title: sprintf(
				/* translators: %d: new sequential tab number. */
				__( 'Tab %d', 'elementary-blocks' ),
				nextNum
			),
		} );
		insertBlock( newTab, childBlocks.length, clientId, false );
		setActiveClientId( newTab.clientId );
	};

	const handleMovePrev = () => {
		if ( effectiveActiveId && activeIndex > 0 ) {
			moveBlocksUp( [ effectiveActiveId ], clientId );
		}
	};

	const handleMoveNext = () => {
		if ( effectiveActiveId && activeIndex < childBlocks.length - 1 ) {
			moveBlocksDown( [ effectiveActiveId ], clientId );
		}
	};

	const handleRemoveActive = () => {
		if ( ! effectiveActiveId || childBlocks.length <= 1 ) {
			return;
		}
		const fallbackIndex = activeIndex > 0 ? activeIndex - 1 : 1;
		const nextFocusId = childBlocks[ fallbackIndex ]?.clientId || null;
		removeBlock( effectiveActiveId, false );
		setActiveClientId( nextFocusId );
	};

	const activeLayoutKey = `layout${ activeDevice }`;
	const activeMode = attributes[ activeLayoutKey ] || 'horizontal';

	const activePanelPadKey = `panelPadding${ activeDevice }`;
	const currentPanelPadding = attributes[ activePanelPadKey ] ?? 24;

	const currentTabFontSize =
		activeDevice === 'Desktop' ? tabFontSizeDesktop : tabFontSizeTablet;

	const styleVars = {
		...widthVars,
		'--eb-tabs-vnav-width': `${ verticalNavWidth }px`,
		'--eb-tabs-vgap': `${ verticalGap }px`,
		'--eb-tabs-gap': `${ tabGap }px`,
		'--eb-tabs-nav-mb': `${ tabNavMarginBottom }px`,
		'--eb-tabs-py': `${ tabPaddingY }px`,
		'--eb-tabs-px': `${ tabPaddingX }px`,
		'--eb-tabs-fs-current': `${ currentTabFontSize }px`,
		'--eb-tabs-fw': tabFontWeight,
		'--eb-tabs-bw': `${ tabBorderWidth }px`,
		'--eb-tabs-radius': `${ tabBorderRadius }px`,
		'--eb-tabs-indicator-h': `${ tabIndicatorHeight }px`,
		'--eb-tabs-color': tabTextColor,
		'--eb-tabs-hover-color': tabTextHoverColor,
		'--eb-tabs-active-color': tabTextActiveColor,
		'--eb-tabs-bg': tabBgColor,
		'--eb-tabs-hover-bg': tabBgHoverColor,
		'--eb-tabs-active-bg': tabBgActiveColor,
		'--eb-tabs-border': tabBorderColor,
		'--eb-tabs-hover-border': tabBorderHoverColor,
		'--eb-tabs-active-border': tabBorderActiveColor,
		'--eb-tabs-indicator': tabIndicatorColor,
		'--eb-tabs-nav-border': navBorderColor,
		'--eb-tabs-acc-gap': `${ accGap }px`,
		'--eb-tabs-acc-py': `${ accPaddingY }px`,
		'--eb-tabs-acc-px': `${ accPaddingX }px`,
		'--eb-tabs-acc-fs': `${ accFontSize }px`,
		'--eb-tabs-acc-fw': accFontWeight,
		'--eb-tabs-acc-bw': `${ accBorderWidth }px`,
		'--eb-tabs-acc-radius': `${ accBorderRadius }px`,
		'--eb-tabs-acc-icon-size': `${ accIconSize }px`,
		'--eb-tabs-acc-icon-gap': `${ accIconGap }px`,
		'--eb-tabs-acc-color': accTextColor,
		'--eb-tabs-acc-hover-color': accTextHoverColor,
		'--eb-tabs-acc-active-color': accTextActiveColor,
		'--eb-tabs-acc-bg': accBgColor,
		'--eb-tabs-acc-hover-bg': accBgHoverColor,
		'--eb-tabs-acc-active-bg': accBgActiveColor,
		'--eb-tabs-acc-border': accBorderColor,
		'--eb-tabs-acc-hover-border': accBorderHoverColor,
		'--eb-tabs-acc-active-border': accBorderActiveColor,
		'--eb-tabs-acc-icon-color': accIconColor,
		'--eb-tabs-acc-icon-active': accIconActiveColor,
		'--eb-tabs-panel-pad-current': `${ currentPanelPadding }px`,
		'--eb-tabs-panel-bg': panelBgColor,
		'--eb-tabs-panel-border': panelBorderColor,
		'--eb-tabs-panel-bw': `${ panelBorderWidth }px`,
		'--eb-tabs-panel-radius': `${ panelBorderRadius }px`,
		'--eb-tabs-duration': `${ transitionDuration }ms`,
	};

	const rootClasses = [
		'eb-tabs',
		'eb-editor-root',
		'eb-tabs--editor',
		widthClass,
		`eb-tabs--preview-${ activeMode }`,
		`eb-tabs--align-${ tabAlignment }`,
		`eb-tabs--vpos-${ verticalNavPosition }`,
		`eb-tabs--icon-${ accIconStyle }`,
		`eb-tabs--icon-pos-${ accIconPosition }`,
		showNavBorder ? 'eb-tabs--has-nav-border' : '',
		accPanelDivider ? 'eb-tabs--has-acc-divider' : '',
		tabIndicatorHeight > 0 ? 'eb-tabs--has-indicator' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const safeUid =
		String( clientId || 'ebtabs' ).replace( /[^a-zA-Z0-9_-]/g, '' ) ||
		'ebtabs';

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-eb-device': deviceLower,
		'data-eb-tabs-uid': safeUid,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'eb-tabs-editor-panels',
			style:
				activeMode === 'accordion'
					? { order: activeIndex * 2 + 1 }
					: undefined,
		},
		{
			allowedBlocks: [ 'elementary/tab-item' ],
			template: DEFAULT_TABS_TEMPLATE,
			templateLock: false,
			renderAppender: false,
		}
	);

	const scopedColorCss = buildEditorScopedColorCss( safeUid, {
		tabTextColor,
		tabTextHoverColor,
		tabTextActiveColor,
		accTextColor,
		accTextHoverColor,
		accTextActiveColor,
		accIconColor,
		accIconActiveColor,
	} );

	const inactiveCssRules = childBlocks
		.filter( ( b ) => b.clientId !== effectiveActiveId )
		.map(
			( b ) =>
				`[data-eb-tab-client-id="${ b.clientId }"] { display: none !important; }`
		)
		.join( '\n' );

	const editorDynamicCss = [ scopedColorCss, inactiveCssRules ]
		.filter( Boolean )
		.join( '\n' );

	const defaultTabSelectOptions = childBlocks.map( ( b, idx ) => {
		const rawTitle = b.attributes?.title?.trim();
		const labelTitle =
			rawTitle ||
			sprintf(
				/* translators: %d: sequential tab number. */
				__( 'Tab %d', 'elementary-blocks' ),
				idx + 1
			);
		return {
			label: `${ idx + 1 }. ${ labelTitle }`,
			value: String( idx ),
		};
	} );

	const anyHorizontal =
		layoutDesktop === 'horizontal' ||
		layoutTablet === 'horizontal' ||
		layoutMobile === 'horizontal';
	const anyVertical =
		layoutDesktop === 'vertical' ||
		layoutTablet === 'vertical' ||
		layoutMobile === 'vertical';

	const modeName = ( val ) =>
		val === 'accordion'
			? __( 'Accordion', 'elementary-blocks' )
			: val === 'vertical'
			? __( 'Vertical', 'elementary-blocks' )
			: __( 'Horizontal', 'elementary-blocks' );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __(
						'Responsive Layout & Width',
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
						options={ LAYOUT_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( { [ activeLayoutKey ]: val } )
						}
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'Current setup — D: %1$s · T: %2$s · M: %3$s',
								'elementary-blocks'
							),
							modeName( layoutDesktop ),
							modeName( layoutTablet ),
							modeName( layoutMobile )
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

					{ anyHorizontal && (
						<>
							<hr className="eb-divider" />
							<SelectControl
								label={ __(
									'Horizontal Tab Alignment',
									'elementary-blocks'
								) }
								value={ tabAlignment }
								options={ [
									{
										label: __( 'Left', 'elementary-blocks' ),
										value: 'left',
									},
									{
										label: __(
											'Center',
											'elementary-blocks'
										),
										value: 'center',
									},
									{
										label: __(
											'Right',
											'elementary-blocks'
										),
										value: 'right',
									},
									{
										label: __(
											'Stretch Equal Width',
											'elementary-blocks'
										),
										value: 'stretch',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { tabAlignment: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</>
					) }

					{ anyVertical && (
						<>
							<hr className="eb-divider" />
							<SelectControl
								label={ __(
									'Vertical Nav Position',
									'elementary-blocks'
								) }
								value={ verticalNavPosition }
								options={ [
									{
										label: __(
											'Left Column',
											'elementary-blocks'
										),
										value: 'left',
									},
									{
										label: __(
											'Right Column',
											'elementary-blocks'
										),
										value: 'right',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( {
										verticalNavPosition: val,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Vertical Nav Width (px)',
										'elementary-blocks'
									) }
									value={ verticalNavWidth }
									min={ 140 }
									max={ 520 }
									onChange={ ( val ) =>
										setAttributes( {
											verticalNavWidth: val ?? 280,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Vertical Nav-to-Panel Gap (px)',
										'elementary-blocks'
									) }
									value={ verticalGap }
									min={ 0 }
									max={ 80 }
									onChange={ ( val ) =>
										setAttributes( {
											verticalGap: val ?? 28,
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
					title={ __( 'Behavior & Mobile UX', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					{ defaultTabSelectOptions.length > 0 && (
						<SelectControl
							label={ __(
								'Default Active Tab (Tabs Mode)',
								'elementary-blocks'
							) }
							value={ String(
								Math.min(
									defaultTabSelectOptions.length - 1,
									Math.max( 0, defaultActiveTab || 0 )
								)
							) }
							options={ defaultTabSelectOptions }
							onChange={ ( val ) =>
								setAttributes( {
									defaultActiveTab: parseInt( val, 10 ) || 0,
								} )
							}
						/>
					) }

					<SelectControl
						label={ __(
							'Accordion Initial State',
							'elementary-blocks'
						) }
						value={ mobileInitialState }
						options={ [
							{
								label: __(
									'All Closed (Clean Stack)',
									'elementary-blocks'
								),
								value: 'closed',
							},
							{
								label: __(
									'First Item Open',
									'elementary-blocks'
								),
								value: 'first',
							},
							{
								label: __(
									'Match Default Active Tab',
									'elementary-blocks'
								),
								value: 'default',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { mobileInitialState: val } )
						}
					/>

					<ToggleControl
						label={ __(
							'Allow Multiple Accordion Items Open',
							'elementary-blocks'
						) }
						checked={ accordionMultipleOpen }
						onChange={ ( val ) =>
							setAttributes( { accordionMultipleOpen: val } )
						}
					/>

					<ToggleControl
						label={ __(
							'Allow Closing Active Accordion Item on Click',
							'elementary-blocks'
						) }
						checked={ accordionToggleClose }
						onChange={ ( val ) =>
							setAttributes( { accordionToggleClose: val } )
						}
					/>

					<ToggleControl
						label={ __(
							'Enable URL #hash Deep-Linking',
							'elementary-blocks'
						) }
						checked={ enableUrlHash }
						onChange={ ( val ) =>
							setAttributes( { enableUrlHash: val } )
						}
					/>

					<ToggleControl
						label={ __(
							'Auto-Scroll to Header on Mobile Open',
							'elementary-blocks'
						) }
						checked={ scrollToActiveMobile }
						onChange={ ( val ) =>
							setAttributes( { scrollToActiveMobile: val } )
						}
					/>

					{ scrollToActiveMobile && (
						<RangeControl
							label={ __(
								'Sticky Header Scroll Offset (px)',
								'elementary-blocks'
							) }
							value={ scrollOffset }
							min={ 0 }
							max={ 300 }
							onChange={ ( val ) =>
								setAttributes( { scrollOffset: val ?? 80 } )
							}
						/>
					) }

					<RangeControl
						label={ __(
							'Transition Duration (ms)',
							'elementary-blocks'
						) }
						value={ transitionDuration }
						min={ 0 }
						max={ 800 }
						step={ 20 }
						onChange={ ( val ) =>
							setAttributes( { transitionDuration: val ?? 280 } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Tabs Bar Styling & Colors',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __(
							'Gap Between Tabs (px)',
							'elementary-blocks'
						) }
						value={ tabGap }
						min={ 0 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { tabGap: val ?? 8 } )
						}
					/>
					<RangeControl
						label={ __(
							'Bottom Margin Below Tab Bar (px)',
							'elementary-blocks'
						) }
						value={ tabNavMarginBottom }
						min={ 0 }
						max={ 64 }
						onChange={ ( val ) =>
							setAttributes( { tabNavMarginBottom: val ?? 24 } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Vertical Padding (px)',
							'elementary-blocks'
						) }
						value={ tabPaddingY }
						min={ 4 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { tabPaddingY: val ?? 12 } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Horizontal Padding (px)',
							'elementary-blocks'
						) }
						value={ tabPaddingX }
						min={ 6 }
						max={ 56 }
						onChange={ ( val ) =>
							setAttributes( { tabPaddingX: val ?? 20 } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Font Size – Desktop (px)',
							'elementary-blocks'
						) }
						value={ tabFontSizeDesktop }
						min={ 12 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { tabFontSizeDesktop: val ?? 16 } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Font Size – Tablet & Mobile (px)',
							'elementary-blocks'
						) }
						value={ tabFontSizeTablet }
						min={ 12 }
						max={ 30 }
						onChange={ ( val ) =>
							setAttributes( { tabFontSizeTablet: val ?? 15 } )
						}
					/>
					<SelectControl
						label={ __( 'Tab Font Weight', 'elementary-blocks' ) }
						value={ tabFontWeight }
						options={ FONT_WEIGHT_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( { tabFontWeight: val } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Border Width (px)',
							'elementary-blocks'
						) }
						value={ tabBorderWidth }
						min={ 0 }
						max={ 6 }
						onChange={ ( val ) =>
							setAttributes( { tabBorderWidth: val ?? 1 } )
						}
					/>
					<RangeControl
						label={ __(
							'Tab Border Radius (px)',
							'elementary-blocks'
						) }
						value={ tabBorderRadius }
						min={ 0 }
						max={ 50 }
						onChange={ ( val ) =>
							setAttributes( { tabBorderRadius: val ?? 6 } )
						}
					/>
					<RangeControl
						label={ __(
							'Active Bottom Indicator Bar (px)',
							'elementary-blocks'
						) }
						value={ tabIndicatorHeight }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { tabIndicatorHeight: val ?? 0 } )
						}
					/>
					<ToggleControl
						label={ __(
							'Show Full Bottom Line Under Tab Bar',
							'elementary-blocks'
						) }
						checked={ showNavBorder }
						onChange={ ( val ) =>
							setAttributes( { showNavBorder: val } )
						}
					/>

					<StateTabs
						value={ tabColorState }
						onChange={ setTabColorState }
						ariaLabel={ __(
							'Tab color state',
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
						{ tabColorState === 'normal' && (
							<>
								<ThemeColorControl
									label={ __(
										'Tab Text',
										'elementary-blocks'
									) }
									value={ tabTextColor }
									defaultValue="#374151"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { tabTextColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Background',
										'elementary-blocks'
									) }
									value={ tabBgColor }
									defaultValue="transparent"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { tabBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Border',
										'elementary-blocks'
									) }
									value={ tabBorderColor }
									defaultValue="#E5E7EB"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { tabBorderColor: val } )
									}
								/>
							</>
						) }

						{ tabColorState === 'hover' && (
							<>
								<ThemeColorControl
									label={ __(
										'Tab Text (Hover)',
										'elementary-blocks'
									) }
									value={ tabTextHoverColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabTextHoverColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Background (Hover)',
										'elementary-blocks'
									) }
									value={ tabBgHoverColor }
									defaultValue="#F3F4F6"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabBgHoverColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Border (Hover)',
										'elementary-blocks'
									) }
									value={ tabBorderHoverColor }
									defaultValue="#D1D5DB"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabBorderHoverColor: val,
										} )
									}
								/>
							</>
						) }

						{ tabColorState === 'active' && (
							<>
								<ThemeColorControl
									label={ __(
										'Tab Text (Active)',
										'elementary-blocks'
									) }
									value={ tabTextActiveColor }
									defaultValue="#FFFFFF"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabTextActiveColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Background (Active)',
										'elementary-blocks'
									) }
									value={ tabBgActiveColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabBgActiveColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Tab Border (Active)',
										'elementary-blocks'
									) }
									value={ tabBorderActiveColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											tabBorderActiveColor: val,
										} )
									}
								/>
							</>
						) }

						{ tabIndicatorHeight > 0 && (
							<ThemeColorControl
								label={ __(
									'Active Indicator Color',
									'elementary-blocks'
								) }
								value={ tabIndicatorColor }
								defaultValue="#111827"
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( { tabIndicatorColor: val } )
								}
							/>
						) }

						{ showNavBorder && (
							<ThemeColorControl
								label={ __(
									'Tab Bar Bottom Line',
									'elementary-blocks'
								) }
								value={ navBorderColor }
								defaultValue="#E5E7EB"
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( { navBorderColor: val } )
								}
							/>
						) }
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Accordion & Icon Styling',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __(
							'Accordion Icon Style',
							'elementary-blocks'
						) }
						value={ accIconStyle }
						options={ [
							{
								label: __(
									'+ to × (Smooth Rotate)',
									'elementary-blocks'
								),
								value: 'plus-x',
							},
							{
								label: __(
									'+ to − (Plus / Minus)',
									'elementary-blocks'
								),
								value: 'plus-minus',
							},
							{
								label: __(
									'Chevron Arrow',
									'elementary-blocks'
								),
								value: 'chevron',
							},
							{
								label: __( 'No Icon', 'elementary-blocks' ),
								value: 'none',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { accIconStyle: val } )
						}
					/>

					{ accIconStyle !== 'none' && (
						<>
							<SelectControl
								label={ __(
									'Icon Position',
									'elementary-blocks'
								) }
								value={ accIconPosition }
								options={ [
									{
										label: __(
											'Left of Title',
											'elementary-blocks'
										),
										value: 'left',
									},
									{
										label: __(
											'Right of Title',
											'elementary-blocks'
										),
										value: 'right',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { accIconPosition: val } )
								}
							/>
							<RangeControl
								label={ __(
									'Icon Size (px)',
									'elementary-blocks'
								) }
								value={ accIconSize }
								min={ 14 }
								max={ 40 }
								onChange={ ( val ) =>
									setAttributes( { accIconSize: val ?? 24 } )
								}
							/>
							<RangeControl
								label={ __(
									'Icon Stroke Thickness',
									'elementary-blocks'
								) }
								value={ accIconStrokeWidth }
								min={ 1 }
								max={ 4 }
								step={ 0.25 }
								onChange={ ( val ) =>
									setAttributes( {
										accIconStrokeWidth: val ?? 2.5,
									} )
								}
							/>
							<RangeControl
								label={ __(
									'Space Between Icon & Title (px)',
									'elementary-blocks'
								) }
								value={ accIconGap }
								min={ 6 }
								max={ 36 }
								onChange={ ( val ) =>
									setAttributes( { accIconGap: val ?? 14 } )
								}
							/>
						</>
					) }

					<RangeControl
						label={ __(
							'Gap Between Accordion Items (px)',
							'elementary-blocks'
						) }
						value={ accGap }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { accGap: val ?? 12 } )
						}
					/>
					<RangeControl
						label={ __(
							'Accordion Header Vertical Padding (px)',
							'elementary-blocks'
						) }
						value={ accPaddingY }
						min={ 6 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { accPaddingY: val ?? 16 } )
						}
					/>
					<RangeControl
						label={ __(
							'Accordion Header Horizontal Padding (px)',
							'elementary-blocks'
						) }
						value={ accPaddingX }
						min={ 8 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { accPaddingX: val ?? 18 } )
						}
					/>
					<RangeControl
						label={ __(
							'Accordion Font Size (px)',
							'elementary-blocks'
						) }
						value={ accFontSize }
						min={ 13 }
						max={ 30 }
						onChange={ ( val ) =>
							setAttributes( { accFontSize: val ?? 17 } )
						}
					/>
					<SelectControl
						label={ __(
							'Accordion Font Weight',
							'elementary-blocks'
						) }
						value={ accFontWeight }
						options={ FONT_WEIGHT_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( { accFontWeight: val } )
						}
					/>
					<RangeControl
						label={ __(
							'Accordion Border Width (px)',
							'elementary-blocks'
						) }
						value={ accBorderWidth }
						min={ 0 }
						max={ 6 }
						onChange={ ( val ) =>
							setAttributes( { accBorderWidth: val ?? 1 } )
						}
					/>
					<RangeControl
						label={ __(
							'Accordion Border Radius (px)',
							'elementary-blocks'
						) }
						value={ accBorderRadius }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { accBorderRadius: val ?? 4 } )
						}
					/>
					<ToggleControl
						label={ __(
							'Show Divider Line Above Open Content',
							'elementary-blocks'
						) }
						checked={ accPanelDivider }
						onChange={ ( val ) =>
							setAttributes( { accPanelDivider: val } )
						}
					/>

					<StateTabs
						value={ accColorState }
						onChange={ setAccColorState }
						ariaLabel={ __(
							'Accordion color state',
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
								label: __( 'Open', 'elementary-blocks' ),
								value: 'open',
							},
						] }
					/>

					<div className="eb-color-group">
						{ accColorState === 'normal' && (
							<>
								<ThemeColorControl
									label={ __(
										'Accordion Text',
										'elementary-blocks'
									) }
									value={ accTextColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { accTextColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Background',
										'elementary-blocks'
									) }
									value={ accBgColor }
									defaultValue="transparent"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { accBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Border',
										'elementary-blocks'
									) }
									value={ accBorderColor }
									defaultValue="#D1D5DB"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { accBorderColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Icon Color',
										'elementary-blocks'
									) }
									value={ accIconColor }
									defaultValue="currentColor"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { accIconColor: val } )
									}
								/>
							</>
						) }

						{ accColorState === 'hover' && (
							<>
								<ThemeColorControl
									label={ __(
										'Accordion Text (Hover)',
										'elementary-blocks'
									) }
									value={ accTextHoverColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accTextHoverColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Background (Hover)',
										'elementary-blocks'
									) }
									value={ accBgHoverColor }
									defaultValue="rgba(0, 0, 0, 0.03)"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accBgHoverColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Border (Hover)',
										'elementary-blocks'
									) }
									value={ accBorderHoverColor }
									defaultValue="#9CA3AF"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accBorderHoverColor: val,
										} )
									}
								/>
							</>
						) }

						{ accColorState === 'open' && (
							<>
								<ThemeColorControl
									label={ __(
										'Accordion Text (Open)',
										'elementary-blocks'
									) }
									value={ accTextActiveColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accTextActiveColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Background (Open)',
										'elementary-blocks'
									) }
									value={ accBgActiveColor }
									defaultValue="transparent"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accBgActiveColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Accordion Border (Open)',
										'elementary-blocks'
									) }
									value={ accBorderActiveColor }
									defaultValue="#111827"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accBorderActiveColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Icon Color (Open)',
										'elementary-blocks'
									) }
									value={ accIconActiveColor }
									defaultValue="currentColor"
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											accIconActiveColor: val,
										} )
									}
								/>
							</>
						) }
					</div>
				</PanelBody>

				<PanelBody
					title={ __( 'Content Panel Styling', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Panel Inner Padding (px)',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ currentPanelPadding }
						min={ 0 }
						max={ 96 }
						onChange={ ( val ) =>
							setAttributes( {
								[ activePanelPadKey ]: val ?? 24,
							} )
						}
					/>
					<RangeControl
						label={ __(
							'Panel Border Width (px)',
							'elementary-blocks'
						) }
						value={ panelBorderWidth }
						min={ 0 }
						max={ 6 }
						onChange={ ( val ) =>
							setAttributes( { panelBorderWidth: val ?? 1 } )
						}
					/>
					<RangeControl
						label={ __(
							'Panel Border Radius (px)',
							'elementary-blocks'
						) }
						value={ panelBorderRadius }
						min={ 0 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { panelBorderRadius: val ?? 8 } )
						}
					/>
					<div className="eb-color-group">
						<ThemeColorControl
							label={ __(
								'Panel Background',
								'elementary-blocks'
							) }
							value={ panelBgColor }
							defaultValue="transparent"
							palettes={ colorPalettes }
							onChange={ ( val ) =>
								setAttributes( { panelBgColor: val } )
							}
						/>
						<ThemeColorControl
							label={ __( 'Panel Border', 'elementary-blocks' ) }
							value={ panelBorderColor }
							defaultValue="#E5E7EB"
							palettes={ colorPalettes }
							onChange={ ( val ) =>
								setAttributes( { panelBorderColor: val } )
							}
						/>
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				{ editorDynamicCss && <style>{ editorDynamicCss }</style> }

				<div className="eb-tabs-shell">
					<div className="eb-tabs-editor-topbar">
						<div className="eb-tabs-editor-topbar__left">
							<span className="eb-tabs-editor-badge">
								{ __( 'Elementary Tabs', 'elementary-blocks' ) }
							</span>
							<ResponsiveLabel
								label=""
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
							<span className="eb-tabs-editor-mode-hint">
								{ activeMode === 'accordion'
									? __(
											'Accordion View',
											'elementary-blocks'
									  )
									: activeMode === 'vertical'
									? __( 'Vertical Tabs', 'elementary-blocks' )
									: __(
											'Horizontal Tabs',
											'elementary-blocks'
									  ) }
							</span>
						</div>

						<div className="eb-tabs-editor-topbar__actions">
							<Button
								variant="secondary"
								size="small"
								onClick={ handleMovePrev }
								disabled={ activeIndex <= 0 }
								label={ __(
									'Move Active Tab Back',
									'elementary-blocks'
								) }
							>
								←
							</Button>
							<Button
								variant="secondary"
								size="small"
								onClick={ handleMoveNext }
								disabled={
									activeIndex >= childBlocks.length - 1
								}
								label={ __(
									'Move Active Tab Forward',
									'elementary-blocks'
								) }
							>
								→
							</Button>
							<Button
								variant="secondary"
								size="small"
								isDestructive={ true }
								onClick={ handleRemoveActive }
								disabled={ childBlocks.length <= 1 }
							>
								{ __( 'Remove', 'elementary-blocks' ) }
							</Button>
							<Button
								variant="primary"
								size="small"
								onClick={ handleAddTab }
							>
								{ __( '+ Add Tab', 'elementary-blocks' ) }
							</Button>
						</div>
					</div>

					<div className="eb-tabs-editor-stage">
						{ activeMode !== 'accordion' ? (
							<div className="eb-tabs-nav" role="tablist">
								{ childBlocks.map( ( child, idx ) => {
									const isCurrent =
										child.clientId === effectiveActiveId;
									const itemTitle =
										child.attributes?.title?.trim() ||
										sprintf(
											/* translators: %d: sequential tab number. */
											__( 'Tab %d', 'elementary-blocks' ),
											idx + 1
										);
									const itemSub =
										child.attributes?.subtitle?.trim() ||
										'';

									return (
										<button
											key={ child.clientId }
											type="button"
											className={ `eb-tabs-btn${
												isCurrent ? ' is-active' : ''
											}` }
											onClick={ () =>
												setActiveClientId(
													child.clientId
												)
											}
										>
											<span className="eb-tabs-label">
												{ itemTitle }
											</span>
											{ itemSub && (
												<span className="eb-tabs-subtitle">
													{ itemSub }
												</span>
											) }
										</button>
									);
								} ) }
							</div>
						) : (
							childBlocks.map( ( child, idx ) => {
								const isCurrent =
									child.clientId === effectiveActiveId;
								const itemTitle =
									child.attributes?.title?.trim() ||
									sprintf(
										/* translators: %d: sequential tab number. */
										__( 'Tab %d', 'elementary-blocks' ),
										idx + 1
									);
								const itemSub =
									child.attributes?.subtitle?.trim() || '';

								return (
									<button
										key={ child.clientId }
										type="button"
										style={ { order: idx * 2 } }
										className={ `eb-tabs-acc-btn eb-tabs-editor-acc-trigger${
											isCurrent ? ' is-open' : ''
										}` }
										onClick={ () =>
											setActiveClientId( child.clientId )
										}
									>
										{ accIconPosition === 'left' && (
											<AccordionIconPreview
												iconStyle={ accIconStyle }
												strokeWidth={
													accIconStrokeWidth
												}
											/>
										) }
										<span className="eb-tabs-acc-heading">
											<span className="eb-tabs-acc-title">
												{ itemTitle }
											</span>
											{ itemSub && (
												<span className="eb-tabs-acc-subtitle">
													{ itemSub }
												</span>
											) }
										</span>
										{ accIconPosition === 'right' && (
											<AccordionIconPreview
												iconStyle={ accIconStyle }
												strokeWidth={
													accIconStrokeWidth
												}
											/>
										) }
									</button>
								);
							} )
						) }

						<div key="eb-tabs-inner-panels" { ...innerBlocksProps } />
					</div>
				</div>
			</div>
		</>
	);
}