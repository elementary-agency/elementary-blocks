import { __, sprintf } from '@wordpress/i18n';
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { PanelBody, TextControl, SelectControl } from '@wordpress/components';
import { BLOCK_ICONS } from '../../shared/icons';
import { usePreviewDevice, buildWidthVars } from '../../shared/editor-utils';
import { ContainerWidthControl } from '../../shared/components';

const RATIO_OPTIONS = [
	{
		label: __( 'Original (Auto)', 'elementary-blocks' ),
		value: 'auto',
		short: __( 'Original', 'elementary-blocks' ),
	},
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
];

export default function Edit( { attributes, setAttributes } ) {
	const { metaKey, aspectRatio, objectFit, imageSize, loadingMode } =
		attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const hasFixedRatio = aspectRatio && aspectRatio !== 'auto';
	const matchedRatio = RATIO_OPTIONS.find( ( r ) => r.value === aspectRatio );
	const ratioLabel =
		matchedRatio?.short || __( 'Original', 'elementary-blocks' );

	const effectiveLoading = loadingMode || 'auto';

	const summaryParts = [ ratioLabel ];
	if ( hasFixedRatio ) {
		summaryParts.push(
			objectFit === 'contain'
				? __( 'Contain', 'elementary-blocks' )
				: __( 'Cover', 'elementary-blocks' )
		);
	}
	summaryParts.push( ( imageSize || 'full' ).toUpperCase() );
	summaryParts.push( effectiveLoading.toUpperCase() );

	const rootClasses = [
		'eb-dynimg',
		'eb-editor-root',
		'eb-dynimg--editor',
		widthClass,
		hasFixedRatio ? 'eb-dynimg--has-ratio' : '',
		hasFixedRatio ? `eb-dynimg--ratio-${ aspectRatio }` : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: widthVars,
		'data-eb-device': deviceLower,
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Image Source & Framing', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<TextControl
						label={ __(
							'Custom Field Key (Meta Key)',
							'elementary-blocks'
						) }
						help={ __(
							'Enter the post meta key storing the Media Library image ID or local URL (e.g. gallery_img_1).',
							'elementary-blocks'
						) }
						value={ metaKey }
						placeholder="gallery_img_1"
						onChange={ ( value ) =>
							setAttributes( { metaKey: value } )
						}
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

					<SelectControl
						label={ __( 'Aspect Ratio', 'elementary-blocks' ) }
						value={ aspectRatio }
						options={ RATIO_OPTIONS.map( ( { label, value } ) => ( {
							label,
							value,
						} ) ) }
						onChange={ ( value ) =>
							setAttributes( { aspectRatio: value } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					{ hasFixedRatio && (
						<div style={ { marginTop: '14px' } }>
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
											'Contain (Show Whole Image)',
											'elementary-blocks'
										),
										value: 'contain',
									},
								] }
								onChange={ ( value ) =>
									setAttributes( { objectFit: value } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					) }

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={ __( 'Resolution', 'elementary-blocks' ) }
							value={ imageSize }
							options={ [
								{
									label: __(
										'Full (Original Resolution)',
										'elementary-blocks'
									),
									value: 'full',
								},
								{
									label: __( 'Large', 'elementary-blocks' ),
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
									label: __( 'Medium', 'elementary-blocks' ),
									value: 'medium',
								},
							] }
							onChange={ ( value ) =>
								setAttributes( { imageSize: value } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={ __(
								'Loading Priority',
								'elementary-blocks'
							) }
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
								'Auto lets WordPress prioritize above-the-fold LCP images and lazy-load lower Query Loop rows automatically.',
								'elementary-blocks'
							) }
							onChange={ ( value ) =>
								setAttributes( { loadingMode: value } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
				</PanelBody>
			</InspectorControls>

			<figure { ...blockProps }>
				<div className="eb-dynimg__placeholder">
					<span className="eb-dynimg__icon" aria-hidden="true">
						{ BLOCK_ICONS.dynamicImage }
					</span>
					<span className="eb-dynimg__label">
						{ metaKey
							? sprintf(
									/* translators: %s: Custom field (post meta) key name. */
									__( 'Meta Key: %s', 'elementary-blocks' ),
									metaKey
							  )
							: __(
									'Dynamic Image — Set Meta Key in Sidebar',
									'elementary-blocks'
							  ) }
					</span>
					<span className="eb-dynimg__meta">
						{ summaryParts.join( ' · ' ) }
					</span>
				</div>
			</figure>
		</>
	);
}