import { __, sprintf } from '@wordpress/i18n';
import { useState, useMemo } from '@wordpress/element';
import {
	SelectControl,
	RangeControl,
	TextControl,
	Button,
	Dropdown,
	ColorPalette,
	ColorIndicator,
	Notice,
} from '@wordpress/components';
import { isTransparentColor } from './editor-utils';
import { BUNDLED_FLAGS, getLocalFlagUrl } from './flags-data';

export function ResponsiveLabel( { label, activeDevice, onSelectDevice } ) {
	const devices = [
		{
			id: 'Desktop',
			label: __( 'Desktop (1025px+)', 'elementary-blocks' ),
			short: 'D',
		},
		{
			id: 'Tablet',
			label: __( 'Tablet (768px–1024px)', 'elementary-blocks' ),
			short: 'T',
		},
		{
			id: 'Mobile',
			label: __( 'Mobile (0–767px)', 'elementary-blocks' ),
			short: 'M',
		},
	];

	return (
		<span className="eb-responsive-label">
			<span className="eb-responsive-label__text">{ label }</span>
			<span
				className="eb-device-pills"
				role="group"
				aria-label={ __(
					'Responsive device selector',
					'elementary-blocks'
				) }
			>
				{ devices.map( ( device ) => {
					const isActive = activeDevice === device.id;
					const switchLabel = sprintf(
						/* translators: %s: Device name. */
						__( 'Switch to %s', 'elementary-blocks' ),
						device.label
					);
					return (
						<button
							key={ device.id }
							type="button"
							className={ `eb-device-pill${
								isActive ? ' is-active' : ''
							}` }
							onClick={ () => onSelectDevice( device.id ) }
							title={ switchLabel }
							aria-label={ switchLabel }
							aria-pressed={ isActive }
						>
							{ device.short }
						</button>
					);
				} ) }
			</span>
		</span>
	);
}

export function ContainerWidthControl( {
	attributes,
	setAttributes,
	activeDevice,
	onSelectDevice,
	min = 10,
	allowAutoMode = false,
	autoLabel,
} ) {
	const attrKey = `width${ activeDevice }`;
	const currentVal = attributes[ attrKey ] ?? 100;
	const wD = attributes.widthDesktop ?? 100;
	const wT = attributes.widthTablet ?? 100;
	const wM = attributes.widthMobile ?? 100;

	if ( allowAutoMode ) {
		const widthMode = attributes.widthMode || 'auto';

		return (
			<div className="eb-width-control">
				<SelectControl
					label={ __(
						'Container Width Mode',
						'elementary-blocks'
					) }
					value={ widthMode }
					options={ [
						{
							label:
								autoLabel ||
								__(
									'Auto Fit (Recommended for Header & Nav)',
									'elementary-blocks'
								),
							value: 'auto',
						},
						{
							label: __(
								'Full Width (100%)',
								'elementary-blocks'
							),
							value: 'full',
						},
						{
							label: __(
								'Custom Responsive Width (%)',
								'elementary-blocks'
							),
							value: 'custom',
						},
					] }
					onChange={ ( value ) =>
						setAttributes( { widthMode: value } )
					}
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>

				{ widthMode === 'custom' && (
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={
								<ResponsiveLabel
									label={ __(
										'Container Width (%)',
										'elementary-blocks'
									) }
									activeDevice={ activeDevice }
									onSelectDevice={ onSelectDevice }
								/>
							}
							value={ currentVal }
							onChange={ ( val ) =>
								setAttributes( { [ attrKey ]: val ?? 100 } )
							}
							min={ min }
							max={ 100 }
							step={ 1 }
							allowReset={ true }
							resetFallbackValue={ 100 }
							help={ sprintf(
								/* translators: 1: Desktop width %, 2: Tablet width %, 3: Mobile width %. */
								__(
									'Centered container width — D: %1$d%% · T: %2$d%% · M: %3$d%%',
									'elementary-blocks'
								),
								wD,
								wT,
								wM
							) }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
				) }
			</div>
		);
	}

	return (
		<RangeControl
			label={
				<ResponsiveLabel
					label={ __( 'Container Width (%)', 'elementary-blocks' ) }
					activeDevice={ activeDevice }
					onSelectDevice={ onSelectDevice }
				/>
			}
			value={ currentVal }
			onChange={ ( val ) =>
				setAttributes( { [ attrKey ]: val ?? 100 } )
			}
			min={ min }
			max={ 100 }
			step={ 1 }
			allowReset={ true }
			resetFallbackValue={ 100 }
			help={ sprintf(
				/* translators: 1: Desktop width %, 2: Tablet width %, 3: Mobile width %. */
				__(
					'Centered container width — D: %1$d%% · T: %2$d%% · M: %3$d%%',
					'elementary-blocks'
				),
				wD,
				wT,
				wM
			) }
			__nextHasNoMarginBottom={ true }
			__next40pxDefaultSize={ true }
		/>
	);
}

export function EntranceMotionControl( { attributes, setAttributes } ) {
	const animation = attributes.motionAnimation || 'none';
	const duration = attributes.motionDuration ?? 600;
	const delay = attributes.motionDelay ?? 0;

	return (
		<div className="eb-motion-control">
			<SelectControl
				label={ __( 'Entrance Animation', 'elementary-blocks' ) }
				value={ animation }
				options={ [
					{
						label: __(
							'None (0 KB Frontend Assets)',
							'elementary-blocks'
						),
						value: 'none',
					},
					{
						label: __( 'Fade In', 'elementary-blocks' ),
						value: 'fade-in',
					},
					{
						label: __( 'Fade Up', 'elementary-blocks' ),
						value: 'fade-up',
					},
					{
						label: __( 'Fade Down', 'elementary-blocks' ),
						value: 'fade-down',
					},
					{
						label: __( 'Zoom In', 'elementary-blocks' ),
						value: 'zoom-in',
					},
					{
						label: __( 'Zoom Out', 'elementary-blocks' ),
						value: 'zoom-out',
					},
				] }
				onChange={ ( val ) =>
					setAttributes( { motionAnimation: val || 'none' } )
				}
				__nextHasNoMarginBottom={ true }
				__next40pxDefaultSize={ true }
			/>

			{ animation !== 'none' && (
				<>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Duration (ms)',
								'elementary-blocks'
							) }
							value={ duration }
							onChange={ ( val ) =>
								setAttributes( {
									motionDuration: val ?? 600,
								} )
							}
							min={ 150 }
							max={ 2000 }
							step={ 50 }
							allowReset={ true }
							resetFallbackValue={ 600 }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __( 'Delay (ms)', 'elementary-blocks' ) }
							value={ delay }
							onChange={ ( val ) =>
								setAttributes( {
									motionDelay: val ?? 0,
								} )
							}
							min={ 0 }
							max={ 3000 }
							step={ 50 }
							allowReset={ true }
							resetFallbackValue={ 0 }
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div style={ { marginTop: '12px' } }>
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Avoid entrance animations on above-the-fold hero elements so initial opacity does not delay Largest Contentful Paint (LCP).',
								'elementary-blocks'
							) }
						</Notice>
					</div>
				</>
			) }
		</div>
	);
}

export function StateTabs( { value, onChange, options, ariaLabel } ) {
	return (
		<div className="eb-state-tabs">
			<div
				role="group"
				className="components-button-group"
				aria-label={ ariaLabel }
			>
				{ options.map( ( opt ) => {
					const isActive = value === opt.value;
					return (
						<Button
							key={ opt.value }
							variant={ isActive ? 'primary' : 'secondary' }
							size="small"
							aria-pressed={ isActive }
							onClick={ () => onChange( opt.value ) }
						>
							{ opt.label }
						</Button>
					);
				} ) }
			</div>
		</div>
	);
}

export function ThemeColorControl( {
	label,
	value,
	defaultValue = 'transparent',
	palettes,
	enableAlpha = true,
	onChange,
} ) {
	const isUnset =
		value === undefined || value === null || String( value ).trim() === '';
	const transparentActive = ! isUnset && isTransparentColor( value );
	const displayValue = isUnset
		? defaultValue === ''
			? __( 'Inherit', 'elementary-blocks' )
			: __( 'Transparent', 'elementary-blocks' )
		: transparentActive
		? __( 'Transparent', 'elementary-blocks' )
		: value;

	return (
		<div className="eb-color-row">
			<span className="eb-color-row__label">{ label }</span>
			<Dropdown
				popoverProps={ { placement: 'left-start' } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className={ `eb-color-row__trigger${
							isUnset || transparentActive
								? ' is-transparent'
								: ''
						}` }
						onClick={ onToggle }
						aria-expanded={ isOpen }
						aria-label={ sprintf(
							/* translators: %s: Color control label. */
							__( 'Select %s', 'elementary-blocks' ),
							label
						) }
					>
						<ColorIndicator
							colorValue={
								isUnset || transparentActive
									? 'transparent'
									: value
							}
						/>
						<span className="eb-color-row__value">
							{ displayValue }
						</span>
					</button>
				) }
				renderContent={ () => (
					<div className="eb-color-popover">
						<div className="eb-color-popover__header">
							<span>{ label }</span>
							<div className="eb-color-popover__actions">
								<Button
									variant={
										transparentActive
											? 'secondary'
											: 'tertiary'
									}
									size="small"
									onClick={ () => onChange( 'transparent' ) }
								>
									{ __( 'Transparent', 'elementary-blocks' ) }
								</Button>
								<Button
									variant="tertiary"
									size="small"
									onClick={ () => onChange( defaultValue ) }
								>
									{ defaultValue === ''
										? __( 'Inherit', 'elementary-blocks' )
										: __( 'Reset', 'elementary-blocks' ) }
								</Button>
							</div>
						</div>
						<ColorPalette
							colors={ palettes }
							value={ isUnset ? undefined : value }
							onChange={ ( nextColor ) =>
								onChange( nextColor ?? defaultValue )
							}
							enableAlpha={ enableAlpha }
							clearable={ false }
						/>
					</div>
				) }
			/>
		</div>
	);
}

export function FlagPickerControl( { value, flagsBaseUrl, onChange } ) {
	const [ search, setSearch ] = useState( '' );

	const filteredFlags = useMemo( () => {
		const term = search.trim().toLowerCase();
		if ( ! term ) {
			return BUNDLED_FLAGS;
		}
		return BUNDLED_FLAGS.filter(
			( f ) =>
				f.code.includes( term ) ||
				f.name.toLowerCase().includes( term )
		);
	}, [ search ] );

	const selectedMeta = BUNDLED_FLAGS.find( ( f ) => f.code === value );
	const currentSvg = getLocalFlagUrl( value, 'rounded', flagsBaseUrl );

	return (
		<Dropdown
			popoverProps={ { placement: 'left-start' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<button
					type="button"
					className="eb-flag-picker-trigger"
					onClick={ onToggle }
					aria-expanded={ isOpen }
				>
					{ currentSvg ? (
						<img
							src={ currentSvg }
							alt=""
							className="eb-flag-picker-trigger__img"
						/>
					) : (
						<span className="eb-flag-picker-trigger__none">—</span>
					) }
					<span className="eb-flag-picker-trigger__text">
						{ selectedMeta
							? `${
									selectedMeta.name
							  } (${ selectedMeta.code.toUpperCase() })`
							: __( 'No Flag', 'elementary-blocks' ) }
					</span>
				</button>
			) }
			renderContent={ ( { onClose } ) => (
				<div className="eb-flag-popover">
					<TextControl
						placeholder={ __(
							'Search country or code (tr, us, gb…)',
							'elementary-blocks'
						) }
						value={ search }
						onChange={ setSearch }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div className="eb-flag-popover__grid">
						<button
							type="button"
							className={ `eb-flag-option${
								! value ? ' is-selected' : ''
							}` }
							onClick={ () => {
								onChange( '' );
								onClose();
							} }
						>
							<span className="eb-flag-option__code">NONE</span>
						</button>
						{ filteredFlags.map( ( flag ) => {
							const url = getLocalFlagUrl(
								flag.code,
								'rounded',
								flagsBaseUrl
							);
							const isSelected = value === flag.code;
							return (
								<button
									key={ flag.code }
									type="button"
									className={ `eb-flag-option${
										isSelected ? ' is-selected' : ''
									}` }
									title={ flag.name }
									onClick={ () => {
										onChange( flag.code );
										onClose();
									} }
								>
									{ url && (
										<img
											src={ url }
											alt=""
											className="eb-flag-option__img"
										/>
									) }
									<span className="eb-flag-option__code">
										{ flag.code.toUpperCase() }
									</span>
								</button>
							);
						} ) }
					</div>
				</div>
			) }
		/>
	);
}