import { __, sprintf } from '@wordpress/i18n';
import {
	RangeControl,
	Button,
	Dropdown,
	ColorPalette,
	ColorIndicator,
} from '@wordpress/components';
import { isTransparentColor } from './editor-utils';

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
} ) {
	const attrKey = `width${ activeDevice }`;
	const currentVal = attributes[ attrKey ] ?? 100;
	const wD = attributes.widthDesktop ?? 100;
	const wT = attributes.widthTablet ?? 100;
	const wM = attributes.widthMobile ?? 100;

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
	const transparentActive = isTransparentColor( value );
	const displayValue = transparentActive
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
							transparentActive ? ' is-transparent' : ''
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
								transparentActive ? 'transparent' : value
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
									{ __( 'Reset', 'elementary-blocks' ) }
								</Button>
							</div>
						</div>
						<ColorPalette
							colors={ palettes }
							value={ value }
							onChange={ ( nextColor ) =>
								onChange( nextColor || defaultValue )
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