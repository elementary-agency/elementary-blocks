import { registerBlockType } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InnerBlocks,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, TextControl } from '@wordpress/components';
import metadata from './block.json';
import { BLOCK_ICONS } from '../../shared/icons';

const ITEM_TEMPLATE = [
	[
		'core/paragraph',
		{
			placeholder: __(
				'Add tab content here (headings, paragraphs, lists, buttons, images, or galleries)…',
				'elementary-blocks'
			),
		},
	],
];

function EditTabItem( { attributes, setAttributes, clientId } ) {
	const { title, subtitle, anchorSlug } = attributes;

	const blockProps = useBlockProps( {
		className: 'eb-tabs-editor-item',
		'data-eb-tab-client-id': clientId,
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Tab Item Settings', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<TextControl
						label={ __(
							'Tab / Accordion Title',
							'elementary-blocks'
						) }
						value={ title }
						onChange={ ( val ) => setAttributes( { title: val } ) }
						placeholder={ __(
							'e.g. Brand Development & Strategy',
							'elementary-blocks'
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div style={ { marginTop: '14px' } }>
						<TextControl
							label={ __(
								'Optional Subtitle',
								'elementary-blocks'
							) }
							value={ subtitle }
							onChange={ ( val ) =>
								setAttributes( { subtitle: val } )
							}
							placeholder={ __(
								'Optional short subtitle',
								'elementary-blocks'
							) }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '14px' } }>
						<TextControl
							label={ __(
								'Custom URL Hash (#slug)',
								'elementary-blocks'
							) }
							value={ anchorSlug }
							onChange={ ( val ) =>
								setAttributes( { anchorSlug: val } )
							}
							placeholder={ __(
								'e.g. brand-strategy',
								'elementary-blocks'
							) }
							help={ __(
								'Optional URL #hash for direct linking. Automatically generated from the title if left empty.',
								'elementary-blocks'
							) }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="eb-tabs-editor-fields">
					<div className="eb-tabs-editor-field">
						<label
							className="eb-tabs-editor-field__label"
							htmlFor={ `eb-tab-title-${ clientId }` }
						>
							{ __(
								'Tab / Accordion Heading',
								'elementary-blocks'
							) }
						</label>
						<input
							id={ `eb-tab-title-${ clientId }` }
							type="text"
							className="eb-tabs-editor-field__input"
							value={ title }
							onChange={ ( e ) =>
								setAttributes( { title: e.target.value } )
							}
							placeholder={ __(
								'Enter tab heading…',
								'elementary-blocks'
							) }
						/>
					</div>
					<div className="eb-tabs-editor-field eb-tabs-editor-field--sub">
						<label
							className="eb-tabs-editor-field__label"
							htmlFor={ `eb-tab-sub-${ clientId }` }
						>
							{ __( 'Subtitle (Optional)', 'elementary-blocks' ) }
						</label>
						<input
							id={ `eb-tab-sub-${ clientId }` }
							type="text"
							className="eb-tabs-editor-field__input"
							value={ subtitle }
							onChange={ ( e ) =>
								setAttributes( { subtitle: e.target.value } )
							}
							placeholder={ __(
								'Optional…',
								'elementary-blocks'
							) }
						/>
					</div>
				</div>

				<div className="eb-tabs-editor-item-body">
					<InnerBlocks
						template={ ITEM_TEMPLATE }
						templateLock={ false }
						renderAppender={ InnerBlocks.ButtonBlockAppender }
					/>
				</div>
			</div>
		</>
	);
}

registerBlockType( metadata.name, {
	icon: BLOCK_ICONS.tabItem,
	edit: EditTabItem,
	save: () => <InnerBlocks.Content />,
} );