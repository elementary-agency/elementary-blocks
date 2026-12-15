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

const DEFAULT_CARD_TEMPLATE = [
	[
		'core/heading',
		{
			level: 3,
			placeholder: __( 'Card Title…', 'elementary-blocks' ),
		},
	],
	[
		'core/paragraph',
		{
			placeholder: __(
				'Add text, images, icons, or buttons inside this card…',
				'elementary-blocks'
			),
		},
	],
];

const VERTICAL_ALIGN_OPTIONS = [
	{
		label: __( 'Inherit from Info Box', 'elementary-blocks' ),
		value: '',
	},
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
		label: __( 'Space Between (Push last item down)', 'elementary-blocks' ),
		value: 'space-between',
	},
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		verticalAlign,
		cardLinkUrl,
		cardLinkNewTab,
		cardLinkAriaLabel,
	} = attributes;

	const { hasChildBlocks, parentClientId, cardIndex, siblingCount } =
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
					cardIndex: siblings.indexOf( clientId ),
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
		const newCard = createBlock( 'elementary/info-box-item' );
		insertBlock( newCard, cardIndex + 1, parentClientId, true );
		selectBlock( newCard.clientId );
	};

	const itemClasses = [
		'eb-infobox-item',
		'swiper-slide',
		cardLinkUrl ? 'eb-infobox-item--has-link' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const inlineStyle = verticalAlign
		? { '--eb-ib-item-justify': verticalAlign }
		: undefined;

	const blockProps = useBlockProps( {
		className: itemClasses,
		style: inlineStyle,
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'eb-infobox-card__inner' },
		{
			template: DEFAULT_CARD_TEMPLATE,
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
								'Select Parent Info Box',
								'elementary-blocks'
							) }
						>
							{ __( 'Info Box Settings', 'elementary-blocks' ) }
						</ToolbarButton>
					) }
					<ToolbarButton
						onClick={ handleInsertAfter }
						label={ __(
							'Insert New Card After',
							'elementary-blocks'
						) }
					>
						{ __( '+ Add Card', 'elementary-blocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				<PanelBody
					title={ __( 'Card Settings', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __(
							'Content Vertical Alignment',
							'elementary-blocks'
						) }
						value={ verticalAlign || '' }
						options={ VERTICAL_ALIGN_OPTIONS }
						onChange={ ( value ) =>
							setAttributes( { verticalAlign: value } )
						}
						help={
							siblingCount > 0
								? __(
										'Overrides the parent vertical alignment for this specific card.',
										'elementary-blocks'
								  )
								: undefined
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div style={ { marginTop: '14px' } }>
						<TextControl
							label={ __(
								'Whole Card Link URL (Optional)',
								'elementary-blocks'
							) }
							value={ cardLinkUrl || '' }
							onChange={ ( value ) =>
								setAttributes( { cardLinkUrl: value } )
							}
							placeholder="https://"
							help={ __(
								'Makes the entire card surface clickable via an accessible overlay link.',
								'elementary-blocks'
							) }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					{ cardLinkUrl && (
						<>
							<div style={ { marginTop: '14px' } }>
								<ToggleControl
									label={ __(
										'Open in New Tab',
										'elementary-blocks'
									) }
									checked={ Boolean( cardLinkNewTab ) }
									onChange={ ( value ) =>
										setAttributes( {
											cardLinkNewTab: value,
										} )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>
							<div style={ { marginTop: '14px' } }>
								<TextControl
									label={ __(
										'Accessible Link Label',
										'elementary-blocks'
									) }
									value={ cardLinkAriaLabel || '' }
									onChange={ ( value ) =>
										setAttributes( {
											cardLinkAriaLabel: value,
										} )
									}
									placeholder={ __(
										'e.g. Learn more about Web Design',
										'elementary-blocks'
									) }
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-infobox-card">
					<div { ...innerBlocksProps } />
				</div>
			</div>
		</>
	);
}