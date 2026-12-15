import { __, sprintf } from '@wordpress/i18n';
import {
	useState,
	useEffect,
	useMemo,
	useRef,
	useCallback,
} from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	RangeControl,
	ToggleControl,
	TextControl,
	Button,
	Spinner,
	Notice,
	Dropdown,
	ColorPalette,
	ColorIndicator,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useFontLibraryOptions,
	buildWidthVars,
	isTransparentColor,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
} from '../../shared/components';

const WEIGHT_OPTIONS = [
	{ label: __( 'Default', 'elementary-blocks' ), value: '' },
	{ label: '100', value: '100' },
	{ label: '200', value: '200' },
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra Bold)', value: '800' },
	{ label: '900 (Black)', value: '900' },
];

const STYLE_OPTIONS = [
	{ label: __( 'Default', 'elementary-blocks' ), value: '' },
	{ label: __( 'Normal', 'elementary-blocks' ), value: 'normal' },
	{ label: __( 'Italic', 'elementary-blocks' ), value: 'italic' },
];

const TRANSFORM_OPTIONS = [
	{ label: __( 'Default', 'elementary-blocks' ), value: '' },
	{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
	{ label: __( 'UPPERCASE', 'elementary-blocks' ), value: 'uppercase' },
	{ label: __( 'Capitalize', 'elementary-blocks' ), value: 'capitalize' },
	{ label: __( 'lowercase', 'elementary-blocks' ), value: 'lowercase' },
];

const BOX_SHADOW_MAP = {
	sm: '0 2px 10px -1px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.07))',
	md: '0 10px 28px -4px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.11))',
	lg: '0 20px 42px -8px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.16))',
	xl: '0 28px 60px -12px var(--eb-form-box-shadow-color, rgba(15, 23, 42, 0.22))',
	glow: '0 0 28px 0 var(--eb-form-box-shadow-color, rgba(99, 102, 241, 0.24))',
};

const INPUT_SHADOW_MAP = {
	inset: 'inset 0 1px 3px rgba(15, 23, 42, 0.08)',
	sm: '0 1px 4px rgba(15, 23, 42, 0.06)',
	md: '0 4px 12px rgba(15, 23, 42, 0.09)',
};

const BUTTON_SHADOW_MAP = {
	sm: '0 2px 8px -1px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.16))',
	md: '0 8px 20px -3px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.22))',
	lg: '0 14px 30px -4px var(--eb-form-btn-shadow-color, rgba(15, 23, 42, 0.28))',
	glow: '0 6px 24px -2px var(--eb-form-btn-shadow-color, rgba(99, 102, 241, 0.42))',
};

function cleanCssToken( raw ) {
	if ( typeof raw !== 'string' ) {
		return '';
	}
	const trimmed = raw.trim();
	if ( ! trimmed || /[;{}<>"'\\]/.test( trimmed ) ) {
		return '';
	}
	return trimmed;
}

function normalizeCssSize( raw ) {
	if ( raw === undefined || raw === null || raw === '' ) {
		return '';
	}
	const str = String( raw ).trim();
	if ( ! str || /[;{}<>"'\\]/.test( str ) ) {
		return '';
	}
	if ( /^\d+(\.\d+)?$/.test( str ) ) {
		return Number( str ) > 0 ? `${ str }px` : '';
	}
	return str;
}

function OptionalRange( {
	label,
	value,
	min,
	max,
	step = 1,
	help,
	onChange,
} ) {
	const hasValue = typeof value === 'number' && value >= 0;
	return (
		<RangeControl
			label={ label }
			help={ help }
			value={ hasValue ? value : undefined }
			min={ min }
			max={ max }
			step={ step }
			allowReset={ true }
			onChange={ ( next ) =>
				onChange(
					next === undefined || next === null ? -1 : Number( next )
				)
			}
			__nextHasNoMarginBottom={ true }
			__next40pxDefaultSize={ true }
		/>
	);
}

function FormColorControl( {
	label,
	value,
	palettes,
	allowTransparent = true,
	onChange,
} ) {
	const isUnset = ! value || String( value ).trim() === '';
	const transparentActive = ! isUnset && isTransparentColor( value );

	let displayValue = __( 'Default', 'elementary-blocks' );
	if ( transparentActive ) {
		displayValue = __( 'Transparent', 'elementary-blocks' );
	} else if ( ! isUnset ) {
		displayValue = value;
	}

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
								isUnset
									? undefined
									: transparentActive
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
								{ allowTransparent && (
									<Button
										variant={
											transparentActive
												? 'secondary'
												: 'tertiary'
										}
										size="small"
										onClick={ () =>
											onChange( 'transparent' )
										}
									>
										{ __(
											'Transparent',
											'elementary-blocks'
										) }
									</Button>
								) }
								<Button
									variant="tertiary"
									size="small"
									disabled={ isUnset }
									onClick={ () => onChange( '' ) }
								>
									{ __( 'Default', 'elementary-blocks' ) }
								</Button>
							</div>
						</div>
						<ColorPalette
							colors={ palettes }
							value={ isUnset ? undefined : value }
							onChange={ ( nextColor ) =>
								onChange( nextColor || '' )
							}
							enableAlpha={ true }
							clearable={ false }
						/>
					</div>
				) }
			/>
		</div>
	);
}

function TypographyControls( {
	prefix,
	attributes,
	setAttributes,
	fontOptions,
} ) {
	const ffKey = `${ prefix }FontFamily`;
	const fsKey = `${ prefix }FontSize`;
	const fwKey = `${ prefix }FontWeight`;
	const fstKey = `${ prefix }FontStyle`;
	const lhKey = `${ prefix }LineHeight`;
	const lsKey = `${ prefix }LetterSpacing`;
	const ttKey = `${ prefix }Transform`;

	return (
		<div className="eb-form-typo-box">
			<SelectControl
				label={ __(
					'Font Family (WP Font Library)',
					'elementary-blocks'
				) }
				value={ attributes[ ffKey ] || '' }
				options={ fontOptions }
				onChange={ ( val ) => setAttributes( { [ ffKey ]: val } ) }
				__nextHasNoMarginBottom={ true }
				__next40pxDefaultSize={ true }
			/>
			<div className="eb-grid-2">
				<TextControl
					label={ __( 'Font Size', 'elementary-blocks' ) }
					placeholder="e.g. 15px or 0.95rem"
					value={ attributes[ fsKey ] || '' }
					onChange={ ( val ) => setAttributes( { [ fsKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
				<SelectControl
					label={ __( 'Weight', 'elementary-blocks' ) }
					value={ attributes[ fwKey ] || '' }
					options={ WEIGHT_OPTIONS }
					onChange={ ( val ) => setAttributes( { [ fwKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
			</div>
			<div className="eb-grid-2">
				<TextControl
					label={ __( 'Line Height', 'elementary-blocks' ) }
					placeholder="e.g. 1.5"
					value={ attributes[ lhKey ] || '' }
					onChange={ ( val ) => setAttributes( { [ lhKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
				<TextControl
					label={ __( 'Letter Spacing', 'elementary-blocks' ) }
					placeholder="e.g. 0.02em"
					value={ attributes[ lsKey ] || '' }
					onChange={ ( val ) => setAttributes( { [ lsKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
			</div>
			<div className="eb-grid-2">
				<SelectControl
					label={ __( 'Style', 'elementary-blocks' ) }
					value={ attributes[ fstKey ] || '' }
					options={ STYLE_OPTIONS }
					onChange={ ( val ) => setAttributes( { [ fstKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
				<SelectControl
					label={ __( 'Transform', 'elementary-blocks' ) }
					value={ attributes[ ttKey ] || '' }
					options={ TRANSFORM_OPTIONS }
					onChange={ ( val ) => setAttributes( { [ ttKey ]: val } ) }
					__nextHasNoMarginBottom={ true }
					__next40pxDefaultSize={ true }
				/>
			</div>
		</div>
	);
}

function buildEditorFormContext(
	attributes,
	activeDevice,
	siteFontFamily,
	widthVars,
	widthClass
) {
	const classes = [
		'eb-form',
		'eb-editor-root',
		'eb-form--editor',
		widthClass,
	];
	const style = { ...widthVars };

	if ( siteFontFamily ) {
		style[ '--eb-form-site-ff' ] = siteFontFamily;
	}

	const activeCols = attributes[ `columns${ activeDevice }` ] || '1';
	if ( activeCols === '2' ) {
		classes.push( 'eb-form--editor-cols-2' );
	}

	const boxHoverBorder = cleanCssToken( attributes.boxHoverBorderColor );
	if ( boxHoverBorder ) {
		classes.push( 'eb-form--has-box-hover-border' );
		style[ '--eb-form-box-hover-border' ] = boxHoverBorder;
	}

	const boxShadowColor = cleanCssToken( attributes.boxShadowColor );
	if ( boxShadowColor ) {
		style[ '--eb-form-box-shadow-color' ] = boxShadowColor;
	}

	if ( BOX_SHADOW_MAP[ attributes.boxShadow ] ) {
		classes.push( 'eb-form--has-box-shadow' );
		style[ '--eb-form-box-shadow' ] =
			BOX_SHADOW_MAP[ attributes.boxShadow ];
	}

	if ( BOX_SHADOW_MAP[ attributes.boxHoverShadow ] ) {
		classes.push( 'eb-form--has-box-hover-shadow' );
		style[ '--eb-form-box-hover-shadow' ] =
			BOX_SHADOW_MAP[ attributes.boxHoverShadow ];
	}

	if ( INPUT_SHADOW_MAP[ attributes.inputShadow ] ) {
		style[ '--eb-form-input-shadow' ] =
			INPUT_SHADOW_MAP[ attributes.inputShadow ];
	}

	const btnWidthMode = attributes.buttonWidthMode || 'auto';
	if ( btnWidthMode === 'full' ) {
		classes.push( 'eb-form--btn-width-full' );
	} else if ( btnWidthMode === 'custom' ) {
		classes.push( 'eb-form--btn-width-custom' );
		if (
			typeof attributes.buttonMinWidth === 'number' &&
			attributes.buttonMinWidth >= 80
		) {
			style[ '--eb-form-btn-min-w' ] = `${ Math.min(
				600,
				Math.max( 80, Math.round( attributes.buttonMinWidth ) )
			) }px`;
		}
	}

	const btnAlign = [ 'left', 'center', 'right' ].includes(
		attributes.buttonAlign
	)
		? attributes.buttonAlign
		: 'left';
	classes.push( `eb-form--btn-align-${ btnAlign }` );

	const btnShadowColor = cleanCssToken( attributes.buttonShadowColor );
	if ( btnShadowColor ) {
		style[ '--eb-form-btn-shadow-color' ] = btnShadowColor;
	}

	if ( BUTTON_SHADOW_MAP[ attributes.buttonShadow ] ) {
		style[ '--eb-form-btn-shadow' ] =
			BUTTON_SHADOW_MAP[ attributes.buttonShadow ];
	}

	if ( BUTTON_SHADOW_MAP[ attributes.buttonHoverShadow ] ) {
		style[ '--eb-form-btn-hover-shadow' ] =
			BUTTON_SHADOW_MAP[ attributes.buttonHoverShadow ];
	}

	if ( attributes.buttonHoverLift ) {
		classes.push( 'eb-form--btn-hover-lift' );
	}

	if (
		typeof attributes.captchaTopSpacing === 'number' &&
		attributes.captchaTopSpacing >= 0
	) {
		classes.push( 'eb-form--has-captcha-mt' );
		style[ '--eb-form-captcha-mt' ] = `${ Math.min(
			64,
			Math.max( 0, Math.round( attributes.captchaTopSpacing ) )
		) }px`;
	}

	if (
		typeof attributes.buttonTopSpacing === 'number' &&
		attributes.buttonTopSpacing >= 0
	) {
		classes.push( 'eb-form--has-btn-mt' );
		style[ '--eb-form-btn-mt' ] = `${ Math.min(
			64,
			Math.max( 0, Math.round( attributes.buttonTopSpacing ) )
		) }px`;
	}

	const tokenMap = {
		labelFontFamily: '--eb-form-label-ff',
		inputFontFamily: '--eb-form-input-ff',
		buttonFontFamily: '--eb-form-btn-ff',
		noticeFontFamily: '--eb-form-notice-ff',
		labelFontWeight: '--eb-form-label-fw',
		inputFontWeight: '--eb-form-input-fw',
		buttonFontWeight: '--eb-form-btn-fw',
		labelFontStyle: '--eb-form-label-fst',
		inputFontStyle: '--eb-form-input-fst',
		buttonFontStyle: '--eb-form-btn-fst',
		labelLineHeight: '--eb-form-label-lh',
		inputLineHeight: '--eb-form-input-lh',
		buttonLineHeight: '--eb-form-btn-lh',
		labelLetterSpacing: '--eb-form-label-ls',
		inputLetterSpacing: '--eb-form-input-ls',
		buttonLetterSpacing: '--eb-form-btn-ls',
		labelTransform: '--eb-form-label-tt',
		inputTransform: '--eb-form-input-tt',
		buttonTransform: '--eb-form-btn-tt',
		labelColor: '--eb-form-label-color',
		inputTextColor: '--eb-form-input-color',
		inputPlaceholderColor: '--eb-form-placeholder-color',
		inputBgColor: '--eb-form-input-bg',
		inputBorderColor: '--eb-form-input-border-color',
		inputHoverBgColor: '--eb-form-input-hover-bg',
		inputHoverBorderColor: '--eb-form-input-hover-border',
		inputFocusTextColor: '--eb-form-focus-color',
		inputFocusBgColor: '--eb-form-focus-bg',
		inputFocusBorderColor: '--eb-form-focus-border-color',
		inputFocusRingColor: '--eb-form-focus-ring-color',
		accentColor: '--eb-form-accent-color',
		optionTextColor: '--eb-form-option-color',
		buttonTextColor: '--eb-form-btn-color',
		buttonBgColor: '--eb-form-btn-bg',
		buttonBorderColor: '--eb-form-btn-border-color',
		buttonHoverTextColor: '--eb-form-btn-hover-color',
		buttonHoverBgColor: '--eb-form-btn-hover-bg',
		buttonHoverBorderColor: '--eb-form-btn-hover-border-color',
		fieldErrorColor: '--eb-form-tip-color',
		fieldErrorBorderColor: '--eb-form-invalid-border',
		successTextColor: '--eb-form-success-color',
		successBgColor: '--eb-form-success-bg',
		successBorderColor: '--eb-form-success-border',
		errorTextColor: '--eb-form-error-color',
		errorBgColor: '--eb-form-error-bg',
		errorBorderColor: '--eb-form-error-border',
	};

	Object.entries( tokenMap ).forEach( ( [ attrKey, cssVar ] ) => {
		const clean = cleanCssToken( attributes[ attrKey ] );
		if ( clean ) {
			style[ cssVar ] = clean;
		}
	} );

	const sizeMap = {
		labelFontSize: '--eb-form-label-fs',
		inputFontSize: '--eb-form-input-fs',
		buttonFontSize: '--eb-form-btn-fs',
		fieldErrorFontSize: '--eb-form-tip-fs',
		noticeFontSize: '--eb-form-notice-fs',
	};

	Object.entries( sizeMap ).forEach( ( [ attrKey, cssVar ] ) => {
		const cleanSize = normalizeCssSize( attributes[ attrKey ] );
		if ( cleanSize ) {
			style[ cssVar ] = cleanSize;
		}
	} );

	const pxMap = {
		fieldGap: [ '--eb-form-field-gap', 0, 80 ],
		columnGap: [ '--eb-form-col-gap', 0, 80 ],
		labelSpacing: [ '--eb-form-label-gap', 0, 32 ],
		inputBorderWidth: [ '--eb-form-input-bw', 0, 8 ],
		inputBorderRadius: [ '--eb-form-input-radius', 0, 50 ],
		inputPaddingY: [ '--eb-form-input-py', 0, 40 ],
		inputPaddingX: [ '--eb-form-input-px', 0, 48 ],
		inputFocusRingWidth: [ '--eb-form-focus-ring-w', 0, 10 ],
		textareaMinHeight: [ '--eb-form-textarea-min-h', 60, 500 ],
		buttonBorderWidth: [ '--eb-form-btn-bw', 0, 8 ],
		buttonBorderRadius: [ '--eb-form-btn-radius', 0, 60 ],
		buttonPaddingY: [ '--eb-form-btn-py', 0, 40 ],
		buttonPaddingX: [ '--eb-form-btn-px', 0, 80 ],
		noticeRadius: [ '--eb-form-notice-radius', 0, 40 ],
		noticePaddingY: [ '--eb-form-notice-py', 0, 40 ],
		noticePaddingX: [ '--eb-form-notice-px', 0, 48 ],
	};

	Object.entries( pxMap ).forEach( ( [ attrKey, [ cssVar, min, max ] ] ) => {
		const rawVal = attributes[ attrKey ];
		if ( typeof rawVal === 'number' && rawVal >= 0 ) {
			const clamped = Math.min( max, Math.max( min, Math.round( rawVal ) ) );
			style[ cssVar ] = `${ clamped }px`;
		}
	} );

	return {
		className: classes.filter( Boolean ).join( ' ' ),
		style,
	};
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		formId,
		columnsDesktop,
		columnsTablet,
		columnsMobile,
		fieldGap,
		columnGap,
		captchaTopSpacing,
		boxHoverBorderColor,
		boxShadow,
		boxHoverShadow,
		boxShadowColor,
		labelColor,
		labelSpacing,
		inputTextColor,
		inputPlaceholderColor,
		inputBgColor,
		inputBorderColor,
		inputHoverBgColor,
		inputHoverBorderColor,
		inputBorderWidth,
		inputBorderRadius,
		inputPaddingY,
		inputPaddingX,
		inputShadow,
		inputFocusTextColor,
		inputFocusBgColor,
		inputFocusBorderColor,
		inputFocusRingColor,
		inputFocusRingWidth,
		textareaMinHeight,
		accentColor,
		optionTextColor,
		buttonTopSpacing,
		buttonWidthMode,
		buttonMinWidth,
		buttonAlign,
		buttonTextColor,
		buttonBgColor,
		buttonBorderColor,
		buttonHoverTextColor,
		buttonHoverBgColor,
		buttonHoverBorderColor,
		buttonBorderWidth,
		buttonBorderRadius,
		buttonPaddingY,
		buttonPaddingX,
		buttonShadow,
		buttonHoverShadow,
		buttonShadowColor,
		buttonHoverLift,
		noticeFontFamily,
		fieldErrorFontSize,
		fieldErrorColor,
		fieldErrorBorderColor,
		noticeFontSize,
		noticeRadius,
		noticePaddingY,
		noticePaddingX,
		successTextColor,
		successBgColor,
		successBorderColor,
		errorTextColor,
		errorBgColor,
		errorBorderColor,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const palettes = useEditorColorPalettes();
	const fontOptions = useFontLibraryOptions();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const [ cf7Data, setCf7Data ] = useState( {
		loading: true,
		cf7Active: true,
		siteFontFamily: '',
		forms: [],
		error: '',
	} );
	const [ previewHtml, setPreviewHtml ] = useState( '' );
	const [ previewLoading, setPreviewLoading ] = useState( false );
	const [ refreshCounter, setRefreshCounter ] = useState( 0 );

	const [ previewState, setPreviewState ] = useState( 'normal' );
	const [ inputColorTab, setInputColorTab ] = useState( 'normal' );
	const [ buttonColorTab, setButtonColorTab ] = useState( 'normal' );
	const [ noticeColorTab, setNoticeColorTab ] = useState( 'success' );

	const previewStageRef = useRef( null );

	const fetchFormsList = useCallback( () => {
		setCf7Data( ( prev ) => ( { ...prev, loading: true, error: '' } ) );
		apiFetch( { path: '/elementary-blocks/v1/forms' } )
			.then( ( res ) => {
				setCf7Data( {
					loading: false,
					cf7Active: Boolean( res?.cf7Active ),
					siteFontFamily:
						typeof res?.siteFontFamily === 'string'
							? res.siteFontFamily
							: '',
					forms: Array.isArray( res?.forms ) ? res.forms : [],
					error: '',
				} );
			} )
			.catch( ( err ) => {
				setCf7Data( {
					loading: false,
					cf7Active: true,
					siteFontFamily: '',
					forms: [],
					error:
						err?.message ||
						__(
							'Unable to load Contact Form 7 forms.',
							'elementary-blocks'
						),
				} );
			} );
	}, [] );

	useEffect( () => {
		fetchFormsList();
	}, [ fetchFormsList ] );

	useEffect( () => {
		if ( ! formId || formId <= 0 || ! cf7Data.cf7Active ) {
			setPreviewHtml( '' );
			return;
		}

		let cancelled = false;
		setPreviewLoading( true );

		apiFetch( {
			path: `/elementary-blocks/v1/form-preview/${ Number( formId ) }`,
		} )
			.then( ( res ) => {
				if ( ! cancelled ) {
					setPreviewHtml(
						typeof res?.html === 'string' ? res.html : ''
					);
					setPreviewLoading( false );
				}
			} )
			.catch( () => {
				if ( ! cancelled ) {
					setPreviewHtml( '' );
					setPreviewLoading( false );
				}
			} );

		return () => {
			cancelled = true;
		};
	}, [ formId, cf7Data.cf7Active, refreshCounter ] );

	useEffect( () => {
		const container = previewStageRef.current;
		if ( ! container || ! previewHtml ) {
			return;
		}

		// Prevent accidental typing/submitting inside live preview inputs.
		container
			.querySelectorAll( 'input, textarea, select' )
			.forEach( ( field ) => {
				if (
					field.tagName === 'INPUT' &&
					[
						'submit',
						'button',
						'reset',
						'checkbox',
						'radio',
					].includes(
						( field.getAttribute( 'type' ) || '' ).toLowerCase()
					)
				) {
					return;
				}
				field.readOnly = true;
			} );

		// Inject 1:1 65px Cloudflare Turnstile visual preview box if Turnstile markup exists.
		container
			.querySelectorAll(
				'.cf-turnstile, .cf7-cf-turnstile, .wpcf7-turnstile'
			)
			.forEach( ( turnstileEl ) => {
				if (
					turnstileEl.querySelector( '.eb-form-turnstile-preview' ) ||
					turnstileEl.parentElement?.closest(
						'.cf7-cf-turnstile, .wpcf7-turnstile'
					)
				) {
					return;
				}
				turnstileEl.innerHTML = `
					<div class="eb-form-turnstile-preview" aria-hidden="true">
						<span class="eb-form-turnstile-preview__left">
							<span class="eb-form-turnstile-preview__check">✓</span>
							<span>Success!</span>
						</span>
						<span class="eb-form-turnstile-preview__brand">Turnstile</span>
					</div>
				`;
			} );

		// Reset previous state simulation artifacts.
		container
			.querySelectorAll( '.eb-form-sim-tip' )
			.forEach( ( el ) => el.remove() );
		container
			.querySelectorAll( '.wpcf7-not-valid' )
			.forEach( ( el ) => el.classList.remove( 'wpcf7-not-valid' ) );

		const formEl = container.querySelector( '.wpcf7-form' );
		if ( ! formEl ) {
			return;
		}

		let responseBox = formEl.querySelector( '.wpcf7-response-output' );
		if ( ! responseBox ) {
			responseBox = document.createElement( 'div' );
			responseBox.className = 'wpcf7-response-output';
			formEl.appendChild( responseBox );
		}

		formEl.classList.remove( 'invalid', 'unaccepted', 'failed', 'sent' );
		formEl.classList.add( 'init' );
		responseBox.textContent = '';

		if ( previewState === 'error' ) {
			formEl.classList.remove( 'init' );
			formEl.classList.add( 'invalid' );

			const wraps = formEl.querySelectorAll( '.wpcf7-form-control-wrap' );
			let injectedCount = 0;
			wraps.forEach( ( wrap ) => {
				if ( injectedCount >= 2 ) {
					return;
				}
				const ctrl = wrap.querySelector(
					'input:not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), textarea, select'
				);
				if ( ctrl ) {
					ctrl.classList.add( 'wpcf7-not-valid' );
					const tip = document.createElement( 'span' );
					tip.className = 'wpcf7-not-valid-tip eb-form-sim-tip';
					tip.textContent = __(
						'Please fill out this required field.',
						'elementary-blocks'
					);
					wrap.appendChild( tip );
					injectedCount++;
				}
			} );

			responseBox.textContent = __(
				'One or more fields have an error. Please check and try again.',
				'elementary-blocks'
			);
		} else if ( previewState === 'success' ) {
			formEl.classList.remove( 'init' );
			formEl.classList.add( 'sent' );
			responseBox.textContent = __(
				'Thank you for your message. It has been sent.',
				'elementary-blocks'
			);
		}
	}, [ previewHtml, previewState ] );

	const formOptions = useMemo( () => {
		const list = [
			{
				label: __(
					'— Select a Contact Form 7 Form —',
					'elementary-blocks'
				),
				value: '0',
			},
		];
		cf7Data.forms.forEach( ( f ) => {
			list.push( {
				label: `${ f.title } (#${ f.id })`,
				value: String( f.id ),
			} );
		} );
		return list;
	}, [ cf7Data.forms ] );

	const activeColsKey = `columns${ activeDevice }`;
	const activeCols = attributes[ activeColsKey ] || '1';

	const editorContext = useMemo(
		() =>
			buildEditorFormContext(
				attributes,
				activeDevice,
				cf7Data.siteFontFamily,
				widthVars,
				widthClass
			),
		[
			attributes,
			activeDevice,
			cf7Data.siteFontFamily,
			widthVars,
			widthClass,
		]
	);

	const blockProps = useBlockProps( {
		className: editorContext.className,
		style: editorContext.style,
		'data-eb-device': deviceLower,
	} );

	const handleRefresh = () => {
		fetchFormsList();
		setRefreshCounter( ( c ) => c + 1 );
	};

	const stateSimulatorOptions = [
		{ label: __( 'Normal', 'elementary-blocks' ), value: 'normal' },
		{ label: __( 'Error', 'elementary-blocks' ), value: 'error' },
		{ label: __( 'Success', 'elementary-blocks' ), value: 'success' },
	];

	const boxShadowOptions = [
		{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
		{ label: __( 'Small (SM)', 'elementary-blocks' ), value: 'sm' },
		{ label: __( 'Medium (MD)', 'elementary-blocks' ), value: 'md' },
		{ label: __( 'Large (LG)', 'elementary-blocks' ), value: 'lg' },
		{ label: __( 'Extra Large (XL)', 'elementary-blocks' ), value: 'xl' },
		{ label: __( 'Soft Glow', 'elementary-blocks' ), value: 'glow' },
	];

	const buttonShadowOptions = [
		{ label: __( 'None', 'elementary-blocks' ), value: 'none' },
		{ label: __( 'Small (SM)', 'elementary-blocks' ), value: 'sm' },
		{ label: __( 'Medium (MD)', 'elementary-blocks' ), value: 'md' },
		{ label: __( 'Large (LG)', 'elementary-blocks' ), value: 'lg' },
		{ label: __( 'Accent Glow', 'elementary-blocks' ), value: 'glow' },
	];

	return (
		<>
			{ formId > 0 && cf7Data.cf7Active && (
				<BlockControls>
					<ToolbarGroup>
						{ stateSimulatorOptions.map( ( st ) => (
							<ToolbarButton
								key={ st.value }
								isPressed={ previewState === st.value }
								onClick={ () => setPreviewState( st.value ) }
							>
								{ st.label }
							</ToolbarButton>
						) ) }
					</ToolbarGroup>
					<ToolbarGroup>
						<ToolbarButton
							icon="update"
							label={ __(
								'Refresh Form Markup',
								'elementary-blocks'
							) }
							onClick={ handleRefresh }
						/>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __(
						'Form & Responsive Layout',
						'elementary-blocks'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __(
							'Contact Form 7 Form',
							'elementary-blocks'
						) }
						value={ String( formId || 0 ) }
						options={ formOptions }
						onChange={ ( val ) =>
							setAttributes( {
								formId: parseInt( val, 10 ) || 0,
							} )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div className="eb-form-inline-actions">
						<Button
							variant="secondary"
							size="small"
							onClick={ handleRefresh }
						>
							{ __( 'Refresh List', 'elementary-blocks' ) }
						</Button>
						{ formId > 0 && (
							<Button
								variant="tertiary"
								size="small"
								href={ `admin.php?page=wpcf7&post=${ formId }&action=edit` }
								target="_blank"
								rel="noopener noreferrer"
							>
								{ __( 'Edit in CF7 ↗', 'elementary-blocks' ) }
							</Button>
						) }
					</div>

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
						label={
							<ResponsiveLabel
								label={ __(
									'Form Columns',
									'elementary-blocks'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeCols }
						options={ [
							{
								label: __( '1 Column', 'elementary-blocks' ),
								value: '1',
							},
							{
								label: __(
									'2 Columns (Auto)',
									'elementary-blocks'
								),
								value: '2',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { [ activeColsKey ]: val } )
						}
						help={ sprintf(
							/* translators: 1: Desktop cols, 2: Tablet cols, 3: Mobile cols. */
							__(
								'Columns — D: %1$s · T: %2$s · M: %3$s (or use .eb-form-row / .ef-row inside CF7)',
								'elementary-blocks'
							),
							columnsDesktop,
							columnsTablet,
							columnsMobile
						) }
					/>

					<OptionalRange
						label={ __(
							'Vertical Field Gap (px)',
							'elementary-blocks'
						) }
						value={ fieldGap }
						min={ 0 }
						max={ 80 }
						onChange={ ( val ) =>
							setAttributes( { fieldGap: val } )
						}
					/>

					<div style={ { marginTop: '14px' } }>
						<OptionalRange
							label={ __(
								'Horizontal Column Gap (px)',
								'elementary-blocks'
							) }
							value={ columnGap }
							min={ 0 }
							max={ 80 }
							onChange={ ( val ) =>
								setAttributes( { columnGap: val } )
							}
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<OptionalRange
							label={ __(
								'Captcha / Turnstile Top Spacing (px)',
								'elementary-blocks'
							) }
							value={ captchaTopSpacing }
							min={ 0 }
							max={ 64 }
							onChange={ ( val ) =>
								setAttributes( { captchaTopSpacing: val } )
							}
						/>
					</div>

					<div style={ { marginTop: '14px' } }>
						<OptionalRange
							label={ __(
								'Submit Button Top Spacing (px)',
								'elementary-blocks'
							) }
							value={ buttonTopSpacing }
							min={ 0 }
							max={ 64 }
							onChange={ ( val ) =>
								setAttributes( { buttonTopSpacing: val } )
							}
						/>
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Submit Button Width & Alignment',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Button Width Mode', 'elementary-blocks' ) }
						value={ buttonWidthMode }
						options={ [
							{
								label: __( 'Auto', 'elementary-blocks' ),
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
									'Custom Min-Width',
									'elementary-blocks'
								),
								value: 'custom',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { buttonWidthMode: val } )
						}
					/>

					{ buttonWidthMode === 'custom' && (
						<OptionalRange
							label={ __(
								'Button Min-Width (px)',
								'elementary-blocks'
							) }
							value={ buttonMinWidth }
							min={ 80 }
							max={ 600 }
							step={ 10 }
							onChange={ ( val ) =>
								setAttributes( { buttonMinWidth: val } )
							}
						/>
					) }

					{ buttonWidthMode !== 'full' && (
						<div style={ { marginTop: '14px' } }>
							<SelectControl
								label={ __(
									'Button Alignment',
									'elementary-blocks'
								) }
								value={ buttonAlign }
								options={ [
									{
										label: __(
											'Left',
											'elementary-blocks'
										),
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
								] }
								onChange={ ( val ) =>
									setAttributes( { buttonAlign: val } )
								}
							/>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Live Canvas State Simulator',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<p className="eb-form-help-note">
						{ __(
							'Simulate validation errors and submission success live inside the editor without submitting the form.',
							'elementary-blocks'
						) }
					</p>
					<StateTabs
						value={ previewState }
						onChange={ setPreviewState }
						options={ stateSimulatorOptions }
						ariaLabel={ __(
							'Live form state simulator',
							'elementary-blocks'
						) }
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Container Shadows & Hover Border',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __(
							'Container Box Shadow',
							'elementary-blocks'
						) }
						value={ boxShadow }
						options={ boxShadowOptions }
						onChange={ ( val ) =>
							setAttributes( { boxShadow: val } )
						}
					/>
					<SelectControl
						label={ __(
							'Container Hover Box Shadow',
							'elementary-blocks'
						) }
						value={ boxHoverShadow }
						options={ boxShadowOptions }
						onChange={ ( val ) =>
							setAttributes( { boxHoverShadow: val } )
						}
					/>
					<div className="eb-color-group">
						<FormColorControl
							label={ __(
								'Custom Shadow Color',
								'elementary-blocks'
							) }
							value={ boxShadowColor }
							palettes={ palettes }
							onChange={ ( val ) =>
								setAttributes( { boxShadowColor: val } )
							}
						/>
						<FormColorControl
							label={ __(
								'Container Hover Border',
								'elementary-blocks'
							) }
							value={ boxHoverBorderColor }
							palettes={ palettes }
							onChange={ ( val ) =>
								setAttributes( { boxHoverBorderColor: val } )
							}
						/>
					</div>
				</PanelBody>

				<PanelBody
					title={ __( 'Field Labels', 'elementary-blocks' ) }
					initialOpen={ true }
				>
					<TypographyControls
						prefix="label"
						attributes={ attributes }
						setAttributes={ setAttributes }
						fontOptions={ fontOptions }
					/>
					<div className="eb-color-group">
						<FormColorControl
							label={ __( 'Label Color', 'elementary-blocks' ) }
							value={ labelColor }
							palettes={ palettes }
							allowTransparent={ false }
							onChange={ ( val ) =>
								setAttributes( { labelColor: val } )
							}
						/>
					</div>
					<OptionalRange
						label={ __(
							'Label-to-Input Spacing (px)',
							'elementary-blocks'
						) }
						value={ labelSpacing }
						min={ 0 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { labelSpacing: val } )
						}
					/>
				</PanelBody>

				<PanelBody
					title={ __(
						'Inputs, Select & Textarea',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<TypographyControls
						prefix="input"
						attributes={ attributes }
						setAttributes={ setAttributes }
						fontOptions={ fontOptions }
					/>

					<StateTabs
						value={ inputColorTab }
						onChange={ setInputColorTab }
						ariaLabel={ __(
							'Input color state',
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
								label: __( 'Focus', 'elementary-blocks' ),
								value: 'focus',
							},
						] }
					/>

					<div className="eb-color-group">
						{ inputColorTab === 'normal' && (
							<>
								<FormColorControl
									label={ __(
										'Input Text',
										'elementary-blocks'
									) }
									value={ inputTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) =>
										setAttributes( { inputTextColor: val } )
									}
								/>
								<FormColorControl
									label={ __(
										'Placeholder',
										'elementary-blocks'
									) }
									value={ inputPlaceholderColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) =>
										setAttributes( {
											inputPlaceholderColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Input Background',
										'elementary-blocks'
									) }
									value={ inputBgColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( { inputBgColor: val } )
									}
								/>
								<FormColorControl
									label={ __(
										'Input Border',
										'elementary-blocks'
									) }
									value={ inputBorderColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ inputColorTab === 'hover' && (
							<>
								<FormColorControl
									label={ __(
										'Hover Background',
										'elementary-blocks'
									) }
									value={ inputHoverBgColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputHoverBgColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Hover Border',
										'elementary-blocks'
									) }
									value={ inputHoverBorderColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ inputColorTab === 'focus' && (
							<>
								<FormColorControl
									label={ __(
										'Focus Text',
										'elementary-blocks'
									) }
									value={ inputFocusTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusTextColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Focus Background',
										'elementary-blocks'
									) }
									value={ inputFocusBgColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusBgColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Focus Border',
										'elementary-blocks'
									) }
									value={ inputFocusBorderColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusBorderColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Focus Ring Color',
										'elementary-blocks'
									) }
									value={ inputFocusRingColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusRingColor: val,
										} )
									}
								/>
								<OptionalRange
									label={ __(
										'Focus Ring Width (px)',
										'elementary-blocks'
									) }
									value={ inputFocusRingWidth }
									min={ 0 }
									max={ 10 }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusRingWidth: val,
										} )
									}
								/>
							</>
						) }
					</div>

					<SelectControl
						label={ __( 'Input Shadow', 'elementary-blocks' ) }
						value={ inputShadow }
						options={ [
							{
								label: __( 'None', 'elementary-blocks' ),
								value: 'none',
							},
							{
								label: __(
									'Subtle Inset',
									'elementary-blocks'
								),
								value: 'inset',
							},
							{
								label: __(
									'Small Drop (SM)',
									'elementary-blocks'
								),
								value: 'sm',
							},
							{
								label: __(
									'Medium Drop (MD)',
									'elementary-blocks'
								),
								value: 'md',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { inputShadow: val } )
						}
					/>

					<OptionalRange
						label={ __(
							'Input Border Width (px)',
							'elementary-blocks'
						) }
						value={ inputBorderWidth }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { inputBorderWidth: val } )
						}
					/>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Input Border Radius (px)',
								'elementary-blocks'
							) }
							value={ inputBorderRadius }
							min={ 0 }
							max={ 50 }
							onChange={ ( val ) =>
								setAttributes( { inputBorderRadius: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Input Vertical Padding (px)',
								'elementary-blocks'
							) }
							value={ inputPaddingY }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { inputPaddingY: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Input Horizontal Padding (px)',
								'elementary-blocks'
							) }
							value={ inputPaddingX }
							min={ 0 }
							max={ 48 }
							onChange={ ( val ) =>
								setAttributes( { inputPaddingX: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Textarea Starting Height (px)',
								'elementary-blocks'
							) }
							value={ textareaMinHeight }
							min={ 60 }
							max={ 500 }
							step={ 10 }
							onChange={ ( val ) =>
								setAttributes( { textareaMinHeight: val } )
							}
						/>
					</div>

					<hr className="eb-divider" />

					<div className="eb-color-group">
						<FormColorControl
							label={ __(
								'Checkbox & Radio Accent',
								'elementary-blocks'
							) }
							value={ accentColor }
							palettes={ palettes }
							allowTransparent={ false }
							onChange={ ( val ) =>
								setAttributes( { accentColor: val } )
							}
						/>
						<FormColorControl
							label={ __(
								'Checkbox & Radio Option Text',
								'elementary-blocks'
							) }
							value={ optionTextColor }
							palettes={ palettes }
							allowTransparent={ false }
							onChange={ ( val ) =>
								setAttributes( { optionTextColor: val } )
							}
						/>
					</div>
				</PanelBody>

				<PanelBody
					title={ __( 'Submit Button Style', 'elementary-blocks' ) }
					initialOpen={ false }
				>
					<TypographyControls
						prefix="button"
						attributes={ attributes }
						setAttributes={ setAttributes }
						fontOptions={ fontOptions }
					/>

					<StateTabs
						value={ buttonColorTab }
						onChange={ setButtonColorTab }
						ariaLabel={ __(
							'Submit button color state',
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
						{ buttonColorTab === 'normal' ? (
							<>
								<FormColorControl
									label={ __(
										'Button Text',
										'elementary-blocks'
									) }
									value={ buttonTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) =>
										setAttributes( {
											buttonTextColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Button Background',
										'elementary-blocks'
									) }
									value={ buttonBgColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( { buttonBgColor: val } )
									}
								/>
								<FormColorControl
									label={ __(
										'Button Border',
										'elementary-blocks'
									) }
									value={ buttonBorderColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonBorderColor: val,
										} )
									}
								/>
							</>
						) : (
							<>
								<FormColorControl
									label={ __(
										'Hover Text',
										'elementary-blocks'
									) }
									value={ buttonHoverTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverTextColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Hover Background',
										'elementary-blocks'
									) }
									value={ buttonHoverBgColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverBgColor: val,
										} )
									}
								/>
								<FormColorControl
									label={ __(
										'Hover Border',
										'elementary-blocks'
									) }
									value={ buttonHoverBorderColor }
									palettes={ palettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }
					</div>

					<SelectControl
						label={ __( 'Button Shadow', 'elementary-blocks' ) }
						value={ buttonShadow }
						options={ buttonShadowOptions }
						onChange={ ( val ) =>
							setAttributes( { buttonShadow: val } )
						}
					/>
					<SelectControl
						label={ __(
							'Button Hover Shadow',
							'elementary-blocks'
						) }
						value={ buttonHoverShadow }
						options={ buttonShadowOptions }
						onChange={ ( val ) =>
							setAttributes( { buttonHoverShadow: val } )
						}
					/>
					<div className="eb-color-group">
						<FormColorControl
							label={ __(
								'Button Shadow Color',
								'elementary-blocks'
							) }
							value={ buttonShadowColor }
							palettes={ palettes }
							onChange={ ( val ) =>
								setAttributes( { buttonShadowColor: val } )
							}
						/>
					</div>

					<ToggleControl
						label={ __(
							'Button Hover Lift (-2px)',
							'elementary-blocks'
						) }
						checked={ Boolean( buttonHoverLift ) }
						onChange={ ( val ) =>
							setAttributes( { buttonHoverLift: val } )
						}
					/>

					<OptionalRange
						label={ __(
							'Button Border Width (px)',
							'elementary-blocks'
						) }
						value={ buttonBorderWidth }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { buttonBorderWidth: val } )
						}
					/>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Button Border Radius (px)',
								'elementary-blocks'
							) }
							value={ buttonBorderRadius }
							min={ 0 }
							max={ 60 }
							onChange={ ( val ) =>
								setAttributes( { buttonBorderRadius: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Button Vertical Padding (px)',
								'elementary-blocks'
							) }
							value={ buttonPaddingY }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { buttonPaddingY: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Button Horizontal Padding (px)',
								'elementary-blocks'
							) }
							value={ buttonPaddingX }
							min={ 0 }
							max={ 80 }
							onChange={ ( val ) =>
								setAttributes( { buttonPaddingX: val } )
							}
						/>
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Validation & Response Notices',
						'elementary-blocks'
					) }
					initialOpen={ false }
				>
					<StateTabs
						value={ previewState }
						onChange={ setPreviewState }
						options={ stateSimulatorOptions }
						ariaLabel={ __(
							'Preview form state',
							'elementary-blocks'
						) }
					/>

					<SelectControl
						label={ __(
							'Notices Font Family',
							'elementary-blocks'
						) }
						value={ noticeFontFamily || '' }
						options={ fontOptions }
						onChange={ ( val ) =>
							setAttributes( { noticeFontFamily: val } )
						}
					/>

					<div className="eb-grid-2" style={ { marginBottom: '12px' } }>
						<TextControl
							label={ __( 'Field Tip Size', 'elementary-blocks' ) }
							placeholder="0.825rem"
							value={ fieldErrorFontSize || '' }
							onChange={ ( val ) =>
								setAttributes( { fieldErrorFontSize: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<TextControl
							label={ __( 'Banner Size', 'elementary-blocks' ) }
							placeholder="0.92rem"
							value={ noticeFontSize || '' }
							onChange={ ( val ) =>
								setAttributes( { noticeFontSize: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="eb-color-group">
						<FormColorControl
							label={ __(
								'Inline Error Tip Text',
								'elementary-blocks'
							) }
							value={ fieldErrorColor }
							palettes={ palettes }
							allowTransparent={ false }
							onChange={ ( val ) => {
								setAttributes( { fieldErrorColor: val } );
								if ( previewState === 'normal' ) {
									setPreviewState( 'error' );
								}
							} }
						/>
						<FormColorControl
							label={ __(
								'Invalid Field Border',
								'elementary-blocks'
							) }
							value={ fieldErrorBorderColor }
							palettes={ palettes }
							allowTransparent={ false }
							onChange={ ( val ) => {
								setAttributes( { fieldErrorBorderColor: val } );
								if ( previewState === 'normal' ) {
									setPreviewState( 'error' );
								}
							} }
						/>
					</div>

					<StateTabs
						value={ noticeColorTab }
						onChange={ ( tab ) => {
							setNoticeColorTab( tab );
							setPreviewState( tab );
						} }
						ariaLabel={ __(
							'Response banner type',
							'elementary-blocks'
						) }
						options={ [
							{
								label: __(
									'Success Banner',
									'elementary-blocks'
								),
								value: 'success',
							},
							{
								label: __(
									'Error Banner',
									'elementary-blocks'
								),
								value: 'error',
							},
						] }
					/>

					<div className="eb-color-group">
						{ noticeColorTab === 'success' ? (
							<>
								<FormColorControl
									label={ __(
										'Success Text',
										'elementary-blocks'
									) }
									value={ successTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) => {
										setAttributes( {
											successTextColor: val,
										} );
										setPreviewState( 'success' );
									} }
								/>
								<FormColorControl
									label={ __(
										'Success Background',
										'elementary-blocks'
									) }
									value={ successBgColor }
									palettes={ palettes }
									onChange={ ( val ) => {
										setAttributes( { successBgColor: val } );
										setPreviewState( 'success' );
									} }
								/>
								<FormColorControl
									label={ __(
										'Success Border',
										'elementary-blocks'
									) }
									value={ successBorderColor }
									palettes={ palettes }
									onChange={ ( val ) => {
										setAttributes( {
											successBorderColor: val,
										} );
										setPreviewState( 'success' );
									} }
								/>
							</>
						) : (
							<>
								<FormColorControl
									label={ __(
										'Error Banner Text',
										'elementary-blocks'
									) }
									value={ errorTextColor }
									palettes={ palettes }
									allowTransparent={ false }
									onChange={ ( val ) => {
										setAttributes( { errorTextColor: val } );
										setPreviewState( 'error' );
									} }
								/>
								<FormColorControl
									label={ __(
										'Error Banner Background',
										'elementary-blocks'
									) }
									value={ errorBgColor }
									palettes={ palettes }
									onChange={ ( val ) => {
										setAttributes( { errorBgColor: val } );
										setPreviewState( 'error' );
									} }
								/>
								<FormColorControl
									label={ __(
										'Error Banner Border',
										'elementary-blocks'
									) }
									value={ errorBorderColor }
									palettes={ palettes }
									onChange={ ( val ) => {
										setAttributes( {
											errorBorderColor: val,
										} );
										setPreviewState( 'error' );
									} }
								/>
							</>
						) }
					</div>

					<OptionalRange
						label={ __(
							'Banner Border Radius (px)',
							'elementary-blocks'
						) }
						value={ noticeRadius }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { noticeRadius: val } )
						}
					/>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Banner Vertical Padding (px)',
								'elementary-blocks'
							) }
							value={ noticePaddingY }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { noticePaddingY: val } )
							}
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<OptionalRange
							label={ __(
								'Banner Horizontal Padding (px)',
								'elementary-blocks'
							) }
							value={ noticePaddingX }
							min={ 0 }
							max={ 48 }
							onChange={ ( val ) =>
								setAttributes( { noticePaddingX: val } )
							}
						/>
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				{ cf7Data.loading && formId <= 0 ? (
					<div className="eb-form-loading">
						<Spinner />
						<span>
							{ __(
								'Checking Contact Form 7…',
								'elementary-blocks'
							) }
						</span>
					</div>
				) : ! cf7Data.cf7Active ? (
					<div className="eb-setup-card">
						<span className="eb-setup-card__title">
							{ __(
								'Elementary Form — Contact Form 7 Required',
								'elementary-blocks'
							) }
						</span>
						<p className="eb-setup-card__desc">
							{ __(
								'Contact Form 7 is not active on this site. Install and activate Contact Form 7 to select and visually style your forms.',
								'elementary-blocks'
							) }
						</p>
						<Button
							variant="secondary"
							size="small"
							onClick={ fetchFormsList }
						>
							{ __( 'Check Again', 'elementary-blocks' ) }
						</Button>
					</div>
				) : cf7Data.forms.length === 0 ? (
					<div className="eb-setup-card">
						<span className="eb-setup-card__title">
							{ __(
								'Elementary Form — No Forms Found',
								'elementary-blocks'
							) }
						</span>
						<p className="eb-setup-card__desc">
							{ __(
								'No published Contact Form 7 forms were found. Create a form in Contact Form 7 first, then click Refresh.',
								'elementary-blocks'
							) }
						</p>
						<div className="eb-form-setup-actions">
							<Button
								variant="primary"
								size="small"
								href="admin.php?page=wpcf7-new"
								target="_blank"
								rel="noopener noreferrer"
							>
								{ __(
									'Create Form in CF7 ↗',
									'elementary-blocks'
								) }
							</Button>
							<Button
								variant="secondary"
								size="small"
								onClick={ fetchFormsList }
							>
								{ __( 'Refresh', 'elementary-blocks' ) }
							</Button>
						</div>
					</div>
				) : formId <= 0 ? (
					<div className="eb-setup-card">
						<span className="eb-setup-card__title">
							{ __( 'Elementary Form', 'elementary-blocks' ) }
						</span>
						<p className="eb-setup-card__desc">
							{ __(
								'Choose a Contact Form 7 form to load its live 1:1 preview and customize typography, layout, and colors.',
								'elementary-blocks'
							) }
						</p>
						<div className="eb-form-setup-select">
							<SelectControl
								label={ __(
									'Select a Form',
									'elementary-blocks'
								) }
								hideLabelFromVision={ true }
								value={ String( formId || 0 ) }
								options={ formOptions }
								onChange={ ( val ) =>
									setAttributes( {
										formId: parseInt( val, 10 ) || 0,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>
					</div>
				) : (
					<div
						className={ `eb-form-editor-stage${
							previewLoading ? ' is-loading' : ''
						}` }
						onSubmit={ ( e ) => e.preventDefault() }
						onClick={ ( e ) => {
							const tag = e.target?.tagName;
							const type = (
								e.target?.getAttribute?.( 'type' ) || ''
							).toLowerCase();
							if (
								tag === 'A' ||
								tag === 'BUTTON' ||
								( tag === 'INPUT' &&
									[ 'submit', 'button', 'reset' ].includes(
										type
									) )
							) {
								e.preventDefault();
							}
						} }
					>
						{ previewState !== 'normal' && (
							<div
								className={ `eb-form-state-pill is-${ previewState }` }
							>
								<span>
									{ previewState === 'error'
										? __(
												'Simulating: Validation Error State',
												'elementary-blocks'
										  )
										: __(
												'Simulating: Submission Success State',
												'elementary-blocks'
										  ) }
								</span>
								<button
									type="button"
									onClick={ () =>
										setPreviewState( 'normal' )
									}
								>
									{ __( 'Reset view', 'elementary-blocks' ) }
								</button>
							</div>
						) }

						{ previewLoading && ! previewHtml && (
							<div className="eb-form-loading">
								<Spinner />
								<span>
									{ __(
										'Rendering form preview…',
										'elementary-blocks'
									) }
								</span>
							</div>
						) }

						{ cf7Data.error && (
							<Notice status="warning" isDismissible={ false }>
								{ cf7Data.error }
							</Notice>
						) }

						{ previewHtml && (
							<div
								ref={ previewStageRef }
								className="eb-form-preview-markup"
								dangerouslySetInnerHTML={ {
									__html: previewHtml,
								} }
							/>
						) }
					</div>
				) }
			</div>
		</>
	);
}