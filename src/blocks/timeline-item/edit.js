import { __ } from '@wordpress/i18n';
import { useSelect, useDispatch } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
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
	TextControl,
	ToggleControl,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import { useEditorColorPalettes } from '../../shared/editor-utils';
import { ThemeColorControl } from '../../shared/components';

const DEFAULT_STOP_TEMPLATE = [
	[
		'core/paragraph',
		{
			placeholder: __( 'Date or Phase (e.g. Nov ’26)…', 'elementary-blocks' ),
		},
	],
	[
		'core/heading',
		{
			level: 4,
			placeholder: __( 'Milestone Title…', 'elementary-blocks' ),
		},
	],
];

export default function Edit( { attributes, setAttributes, clientId, context } ) {
	const {
		markerText,
		accentColor,
		textAlign,
		itemLinkUrl,
		itemLinkNewTab,
		itemLinkAriaLabel,
	} = attributes;

	const editorColorPalettes = useEditorColorPalettes();
	const parentMarkerStyle = context?.[ 'elementary/timelineMarkerStyle' ] || 'dot';

	const { hasChildBlocks, parentClientId, itemIndex, siblingCount } =
		useSelect(
			( select ) => {
				const blockEditor = select( 'core/block-editor' );
				const children = blockEditor.getBlocks( clientId );
				const rootId = blockEditor.getBlockRootClientId( clientId );
				const siblings = rootId
					? blockEditor.getBlockOrder( rootId )
					: [];
				return {
					hasChildBlocks: children.length > 0,
					parentClientId: rootId,
					itemIndex: siblings.indexOf( clientId ),
					siblingCount: siblings.length,
				};
			},
			[ clientId ]
		);

	const { insertBlock, selectBlock } = useDispatch( 'core/block-editor' );

	const handleInsertAfter = () => {
		if ( ! parentClientId ) {
			return;
		}
		const nextStop = createBlock( 'elementary/timeline-item' );
		insertBlock( nextStop, itemIndex + 1, parentClientId, true );
		selectBlock( nextStop.clientId );
	};

	const safeIndex = itemIndex >= 0 ? itemIndex : 0;
	const isOdd = safeIndex % 2 === 0;
	const isFirst = safeIndex === 0;
	const isLast = siblingCount > 0 && safeIndex === siblingCount - 1;

	const trimmedMarkerText = ( markerText || '' ).trim();
	const resolvedBadge =
		trimmedMarkerText !== ''
			? trimmedMarkerText
			: parentMarkerStyle === 'number'
			? String( safeIndex + 1 )
			: '';

	const itemClasses = [
		'eb-timeline-item',
		isOdd ? 'eb-timeline-item--odd' : 'eb-timeline-item--even',
		isFirst ? 'eb-timeline-item--first' : '',
		isLast ? 'eb-timeline-item--last' : '',
		resolvedBadge ? 'eb-timeline-item--has-badge' : '',
		accentColor ? 'eb-timeline-item--has-accent' : '',
		itemLinkUrl ? 'eb-timeline-item--has-link' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const inlineVars = {};
	if ( accentColor ) {
		inlineVars[ '--eb-tl-item-accent' ] = accentColor;
	}
	if ( textAlign ) {
		inlineVars[ '--eb-tl-item-align' ] = textAlign;
	}

	const blockProps = useBlockProps( {
		className: itemClasses,
		style: Object.keys( inlineVars ).length > 0 ? inlineVars : undefined,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'eb-timeline-card__inner' },
		{
			template: DEFAULT_STOP_TEMPLATE,
			templateLock: false,
			renderAppender: hasChildBlocks
				? undefined
				: InnerBlocks.ButtonBlockAppender,
		}
	);

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					{ parentClientId && (
						<ToolbarButton
							onClick={ () => selectBlock( parentClientId ) }
							label={ __(
								'Select Parent Timeline',
								'elementary-blocks'
							) }
						>
							{ __( 'Timeline Settings', 'elementary-blocks' ) }
						</ToolbarButton>
					) }
					<ToolbarButton
						onClick={ handleInsertAfter }
						label={ __(
							'Insert New Timeline Stop After',
							'elementary-blocks'
						) }
					>
						{ __( '+ Add Stop', 'elementary-blocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				<PanelBody
					title={ __( 'Timeline Stop Settings', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<TextControl
						label={ __(
							'Custom Marker Badge (Optional)',
							'elementary-blocks'
						) }
						help={ __(
							'Short text inside the axis marker (e.g. 1, ’27, ★). Leave empty to use the parent Marker Style.',
							'elementary-blocks'
						) }
						value={ markerText || '' }
						placeholder={
							parentMarkerStyle === 'number'
								? String( safeIndex + 1 )
								: ''
						}
						onChange={ ( val ) =>
							setAttributes( {
								markerText: val.slice( 0, 6 ),
							} )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div
						className="eb-color-group"
						style={ { marginTop: '14px' } }
					>
						<ThemeColorControl
							label={ __(
								'Spotlight Marker & Border Color',
								'elementary-blocks'
							) }
							value={ accentColor }
							defaultValue=""
							palettes={ editorColorPalettes }
							onChange={ ( val ) =>
								setAttributes( { accentColor: val } )
							}
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={ __(
								'Text Alignment Override',
								'elementary-blocks'
							) }
							value={ textAlign || '' }
							options={ [
								{
									label: __(
										'Inherit from Timeline',
										'elementary-blocks'
									),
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
							onChange={ ( val ) =>
								setAttributes( { textAlign: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="eb-divider" />

					<TextControl
						label={ __(
							'Whole Stop Link URL (Optional)',
							'elementary-blocks'
						) }
						value={ itemLinkUrl || '' }
						placeholder="https://"
						help={ __(
							'Makes the entire milestone card clickable via an accessible overlay link.',
							'elementary-blocks'
						) }
						onChange={ ( val ) =>
							setAttributes( { itemLinkUrl: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ itemLinkUrl && (
						<>
							<div style={ { marginTop: '12px' } }>
								<ToggleControl
									label={ __(
										'Open in New Tab',
										'elementary-blocks'
									) }
									checked={ Boolean( itemLinkNewTab ) }
									onChange={ ( val ) =>
										setAttributes( { itemLinkNewTab: val } )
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
									value={ itemLinkAriaLabel || '' }
									placeholder={ __(
										'e.g. View festival details',
										'elementary-blocks'
									) }
									onChange={ ( val ) =>
										setAttributes( {
											itemLinkAriaLabel: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-timeline-item__axis" aria-hidden="true">
					<span className="eb-timeline-item__dot">
						{ resolvedBadge && (
							<span className="eb-timeline-item__num">
								{ resolvedBadge }
							</span>
						) }
					</span>
				</div>
				<div className="eb-timeline-item__body">
					<div className="eb-timeline-card">
						<div { ...innerBlocksProps } />
					</div>
				</div>
			</div>
		</>
	);
}