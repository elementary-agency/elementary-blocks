import './lightbox.scss';

const TRIGGER_SELECTOR =
	'.eb-lightbox-trigger, [data-eb-lightbox-item="true"]';

let overlayEl = null;
let imgEl = null;
let counterEl = null;
let prevBtn = null;
let nextBtn = null;
let closeBtn = null;
let stageEl = null;

let activeItems = [];
let activeIndex = 0;
let showCounter = true;
let lastFocusedTrigger = null;
let pointerStartX = null;
let pointerStartY = null;

function preloadNeighbors( index ) {
	if ( activeItems.length <= 1 ) {
		return;
	}
	const prevIdx = ( index - 1 + activeItems.length ) % activeItems.length;
	const nextIdx = ( index + 1 ) % activeItems.length;

	[ prevIdx, nextIdx ].forEach( ( idx ) => {
		const src = activeItems[ idx ]?.src;
		if ( src ) {
			const preloader = new window.Image();
			preloader.src = src;
		}
	} );
}

function renderCurrentSlide() {
	if ( ! overlayEl || activeItems.length === 0 ) {
		return;
	}

	const item = activeItems[ activeIndex ];
	if ( ! item ) {
		return;
	}

	imgEl.classList.add( 'is-loading' );
	imgEl.alt = item.alt || '';
	imgEl.src = item.src;

	const hasMultiple = activeItems.length > 1;
	prevBtn.hidden = ! hasMultiple;
	nextBtn.hidden = ! hasMultiple;

	if ( showCounter && hasMultiple ) {
		counterEl.textContent = `${ activeIndex + 1 } / ${ activeItems.length }`;
		counterEl.hidden = false;
	} else {
		counterEl.textContent = '';
		counterEl.hidden = true;
	}

	preloadNeighbors( activeIndex );
}

function stepSlide( delta ) {
	if ( activeItems.length <= 1 ) {
		return;
	}
	activeIndex =
		( activeIndex + delta + activeItems.length ) % activeItems.length;
	renderCurrentSlide();
}

function closeLightbox() {
	if ( ! overlayEl || overlayEl.hidden ) {
		return;
	}

	overlayEl.classList.remove( 'is-open' );
	overlayEl.hidden = true;
	document.documentElement.classList.remove( 'eb-lightbox-scroll-lock' );
	document.removeEventListener( 'keydown', handleKeyDown );

	imgEl.removeAttribute( 'src' );
	activeItems = [];

	document.dispatchEvent( new window.CustomEvent( 'eb:lightbox-close' ) );

	if (
		lastFocusedTrigger &&
		lastFocusedTrigger.isConnected &&
		typeof lastFocusedTrigger.focus === 'function'
	) {
		lastFocusedTrigger.focus( { preventScroll: true } );
	}
	lastFocusedTrigger = null;
}

function handleKeyDown( event ) {
	if ( ! overlayEl || overlayEl.hidden ) {
		return;
	}

	if ( event.key === 'Escape' ) {
		event.preventDefault();
		closeLightbox();
		return;
	}

	if ( event.key === 'ArrowLeft' ) {
		event.preventDefault();
		stepSlide( -1 );
		return;
	}

	if ( event.key === 'ArrowRight' ) {
		event.preventDefault();
		stepSlide( 1 );
		return;
	}

	if ( event.key === 'Tab' ) {
		const focusables = [ closeBtn, prevBtn, nextBtn ].filter(
			( btn ) => btn && ! btn.hidden
		);
		if ( focusables.length === 0 ) {
			return;
		}
		const first = focusables[ 0 ];
		const last = focusables[ focusables.length - 1 ];
		const active = window.document.activeElement;

		if ( event.shiftKey && active === first ) {
			event.preventDefault();
			last.focus();
		} else if ( ! event.shiftKey && active === last ) {
			event.preventDefault();
			first.focus();
		}
	}
}

function ensureLightboxDom() {
	if ( overlayEl ) {
		return;
	}

	overlayEl = document.createElement( 'div' );
	overlayEl.className = 'eb-lightbox';
	overlayEl.setAttribute( 'role', 'dialog' );
	overlayEl.setAttribute( 'aria-modal', 'true' );
	overlayEl.setAttribute( 'aria-label', 'Fullscreen image viewer' );
	overlayEl.hidden = true;

	overlayEl.innerHTML = `
		<div class="eb-lightbox__topbar">
			<div class="eb-lightbox__counter" aria-live="polite"></div>
			<button type="button" class="eb-lightbox__btn eb-lightbox__close" aria-label="Close fullscreen viewer">
				<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
					<path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</button>
		</div>
		<div class="eb-lightbox__stage">
			<button type="button" class="eb-lightbox__btn eb-lightbox__nav eb-lightbox__prev" aria-label="Previous image">
				<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
					<path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</button>
			<figure class="eb-lightbox__figure">
				<img class="eb-lightbox__image" alt="" draggable="false" decoding="async" />
			</figure>
			<button type="button" class="eb-lightbox__btn eb-lightbox__nav eb-lightbox__next" aria-label="Next image">
				<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
					<path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</button>
		</div>
	`;

	document.body.appendChild( overlayEl );

	imgEl = overlayEl.querySelector( '.eb-lightbox__image' );
	counterEl = overlayEl.querySelector( '.eb-lightbox__counter' );
	prevBtn = overlayEl.querySelector( '.eb-lightbox__prev' );
	nextBtn = overlayEl.querySelector( '.eb-lightbox__next' );
	closeBtn = overlayEl.querySelector( '.eb-lightbox__close' );
	stageEl = overlayEl.querySelector( '.eb-lightbox__stage' );

	imgEl.addEventListener( 'load', () => {
		imgEl.classList.remove( 'is-loading' );
	} );
	imgEl.addEventListener( 'error', () => {
		imgEl.classList.remove( 'is-loading' );
	} );

	closeBtn.addEventListener( 'click', closeLightbox );
	prevBtn.addEventListener( 'click', ( event ) => {
		event.stopPropagation();
		stepSlide( -1 );
	} );
	nextBtn.addEventListener( 'click', ( event ) => {
		event.stopPropagation();
		stepSlide( 1 );
	} );

	overlayEl.addEventListener( 'click', ( event ) => {
		if (
			event.target === overlayEl ||
			event.target === stageEl ||
			event.target.classList.contains( 'eb-lightbox__figure' )
		) {
			closeLightbox();
		}
	} );

	stageEl.addEventListener( 'pointerdown', ( event ) => {
		if ( event.target.closest( 'button' ) ) {
			return;
		}
		pointerStartX = event.clientX;
		pointerStartY = event.clientY;
	} );

	stageEl.addEventListener( 'pointerup', ( event ) => {
		if ( pointerStartX === null || pointerStartY === null ) {
			return;
		}
		const dx = event.clientX - pointerStartX;
		const dy = event.clientY - pointerStartY;
		pointerStartX = null;
		pointerStartY = null;

		if ( Math.abs( dx ) > 45 && Math.abs( dx ) > Math.abs( dy ) * 1.2 ) {
			stepSlide( dx < 0 ? 1 : -1 );
		}
	} );

	stageEl.addEventListener( 'pointercancel', () => {
		pointerStartX = null;
		pointerStartY = null;
	} );
}

function openLightbox( items, startIndex, counterFlag, triggerEl ) {
	if ( ! Array.isArray( items ) || items.length === 0 ) {
		return;
	}

	ensureLightboxDom();

	activeItems = items;
	activeIndex = Math.max( 0, Math.min( startIndex, items.length - 1 ) );
	showCounter = counterFlag;
	lastFocusedTrigger = triggerEl || null;

	document.dispatchEvent( new window.CustomEvent( 'eb:lightbox-open' ) );

	overlayEl.hidden = false;
	window.requestAnimationFrame( () => {
		if ( overlayEl ) {
			overlayEl.classList.add( 'is-open' );
		}
	} );

	document.documentElement.classList.add( 'eb-lightbox-scroll-lock' );
	document.addEventListener( 'keydown', handleKeyDown );

	renderCurrentSlide();
	closeBtn.focus( { preventScroll: true } );
}

function resolveOrderedTriggers( containerRoot ) {
	const rawTriggers = Array.from(
		containerRoot.querySelectorAll( TRIGGER_SELECTOR )
	).filter( ( btn ) => ! btn.closest( '.swiper-slide-duplicate' ) );

	if ( rawTriggers.length <= 1 ) {
		return rawTriggers;
	}

	const hasCarouselOrder = rawTriggers.some( ( btn ) => {
		const slide = btn.closest( '.swiper-slide' );
		return slide && slide.dataset.ebOrder !== undefined;
	} );

	if ( ! hasCarouselOrder ) {
		return rawTriggers;
	}

	const seenOrders = new Set();
	const orderedUnique = [];

	rawTriggers
		.slice()
		.sort( ( a, b ) => {
			const orderA = Number(
				a.closest( '.swiper-slide' )?.dataset.ebOrder ?? 0
			);
			const orderB = Number(
				b.closest( '.swiper-slide' )?.dataset.ebOrder ?? 0
			);
			return orderA - orderB;
		} )
		.forEach( ( btn ) => {
			const orderKey =
				btn.closest( '.swiper-slide' )?.dataset.ebOrder ?? '';
			if ( orderKey !== '' ) {
				if ( seenOrders.has( orderKey ) ) {
					return;
				}
				seenOrders.add( orderKey );
			}
			orderedUnique.push( btn );
		} );

	return orderedUnique;
}

function bindLightboxContainer( containerRoot ) {
	if ( containerRoot.dataset.ebLightboxReady === 'true' ) {
		return;
	}
	containerRoot.dataset.ebLightboxReady = 'true';

	let downX = null;
	let downY = null;
	let wasDragged = false;

	containerRoot.addEventListener( 'pointerdown', ( event ) => {
		downX = event.clientX;
		downY = event.clientY;
		wasDragged = false;
	} );

	containerRoot.addEventListener( 'pointermove', ( event ) => {
		if ( downX === null || downY === null || wasDragged ) {
			return;
		}
		if (
			Math.abs( event.clientX - downX ) > 8 ||
			Math.abs( event.clientY - downY ) > 8
		) {
			wasDragged = true;
		}
	} );

	const clearPointer = () => {
		downX = null;
		downY = null;
	};

	containerRoot.addEventListener( 'pointerup', clearPointer );
	containerRoot.addEventListener( 'pointercancel', clearPointer );

	containerRoot.addEventListener( 'click', ( event ) => {
		const triggerBtn = event.target.closest( TRIGGER_SELECTOR );
		if ( ! triggerBtn || ! containerRoot.contains( triggerBtn ) ) {
			return;
		}

		if ( wasDragged && event.detail !== 0 ) {
			wasDragged = false;
			event.preventDefault();
			return;
		}
		wasDragged = false;
		event.preventDefault();

		const orderedTriggers = resolveOrderedTriggers( containerRoot );
		if ( orderedTriggers.length === 0 ) {
			return;
		}

		let startIndex = orderedTriggers.indexOf( triggerBtn );
		if ( startIndex === -1 ) {
			const clickedOrder =
				triggerBtn.closest( '.swiper-slide' )?.dataset.ebOrder;
			if ( clickedOrder !== undefined ) {
				startIndex = orderedTriggers.findIndex(
					( btn ) =>
						btn.closest( '.swiper-slide' )?.dataset.ebOrder ===
						clickedOrder
				);
			}
		}
		if ( startIndex === -1 ) {
			startIndex = 0;
		}

		const items = orderedTriggers.map( ( btn ) => {
			const fallbackImg = btn.querySelector( 'img' );
			return {
				src:
					btn.getAttribute( 'data-eb-full-src' ) ||
					btn.getAttribute( 'data-eb-lightbox-src' ) ||
					fallbackImg?.currentSrc ||
					fallbackImg?.src ||
					'',
				alt:
					btn.getAttribute( 'data-eb-alt' ) ||
					btn.getAttribute( 'data-eb-lightbox-alt' ) ||
					fallbackImg?.alt ||
					'',
			};
		} );

		const counterEnabled =
			containerRoot.getAttribute( 'data-eb-lightbox-counter' ) !==
			'false';

		openLightbox( items, startIndex, counterEnabled, triggerBtn );
	} );
}

function initAllLightboxes() {
	const containers = document.querySelectorAll( '[data-eb-lightbox="true"]' );
	containers.forEach( bindLightboxContainer );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', initAllLightboxes );
} else {
	initAllLightboxes();
}