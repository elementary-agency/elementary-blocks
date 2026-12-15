/**
 * Elementary Blocks — Conditional & Hybrid Responsive Info Box Carousel Controller.
 * Consumes the shared `window.ElementaryBlocksSwiper` bundle loaded only when Carousel is active.
 */
( function () {
	'use strict';

	function getActiveBreakpoint( width ) {
		if ( width >= 1025 ) {
			return 'Desktop';
		}
		if ( width >= 768 ) {
			return 'Tablet';
		}
		return 'Mobile';
	}

	function initInfoBoxInstance( rootEl ) {
		if ( rootEl.dataset.ebInfoboxReady === 'true' ) {
			return;
		}

		const swiperPkg = window.ElementaryBlocksSwiper;
		if ( ! swiperPkg || ! swiperPkg.Swiper ) {
			return;
		}

		const rawConfig = rootEl.getAttribute( 'data-eb-infobox-config' );
		if ( ! rawConfig ) {
			return;
		}

		let config;
		try {
			config = JSON.parse( rawConfig );
		} catch ( err ) {
			return;
		}

		const viewportEl = rootEl.querySelector( '.eb-infobox-viewport' );
		const prevBtn = rootEl.querySelector( '.eb-infobox-arrow--prev' );
		const nextBtn = rootEl.querySelector( '.eb-infobox-arrow--next' );
		const paginationEl = rootEl.querySelector( '.eb-infobox-pagination' );

		if ( ! viewportEl ) {
			return;
		}

		rootEl.dataset.ebInfoboxReady = 'true';

		const { Swiper, Navigation, Pagination, Autoplay, Keyboard, A11y } =
			swiperPkg;

		let swiperInstance = null;
		let currentMountedBp = null;

		const destroyCarousel = () => {
			if ( swiperInstance ) {
				swiperInstance.destroy( true, true );
				swiperInstance = null;
			}
			currentMountedBp = null;
			rootEl.classList.remove( 'eb-infobox--swiper-mounted' );
		};

		const mountCarouselForBreakpoint = ( bp ) => {
			const cols = Number( config[ `columns${ bp }` ] ) || 1;
			const spg = Number( config[ `slidesPerGroup${ bp }` ] ) || 1;
			const gap = Number( config[ `gap${ bp }` ] ) ?? 16;
			const totalItems = Number( config.itemCount ) || 0;

			const isMobilePeek =
				bp === 'Mobile' && Boolean( config.mobilePeek ) && cols === 1;
			const slidesPerView = isMobilePeek ? 1.15 : cols;

			const canLoop =
				Boolean( config.infiniteLoop ) &&
				totalItems > Math.ceil( slidesPerView ) + spg;

			swiperInstance = new Swiper( viewportEl, {
				modules: [ Navigation, Pagination, Autoplay, Keyboard, A11y ],
				slidesPerView,
				slidesPerGroup: spg,
				spaceBetween: gap,
				speed: Number( config.transitionSpeed ) || 500,
				loop: canLoop,
				watchOverflow: true,
				grabCursor: true,
				keyboard: {
					enabled: true,
					onlyInViewport: true,
				},
				a11y: config.a11y || undefined,
				navigation:
					prevBtn && nextBtn
						? {
								prevEl: prevBtn,
								nextEl: nextBtn,
						  }
						: false,
				pagination: paginationEl
					? {
							el: paginationEl,
							clickable: true,
							bulletElement: 'button',
							bulletClass: 'eb-infobox-dot',
							bulletActiveClass: 'is-active',
					  }
					: false,
				autoplay: config.autoplay
					? {
							delay: Number( config.autoplayDelay ) || 4000,
							disableOnInteraction: false,
							pauseOnMouseEnter: Boolean( config.pauseOnHover ),
					  }
					: false,
			} );

			currentMountedBp = bp;
			rootEl.classList.add( 'eb-infobox--swiper-mounted' );
		};

		const evaluateLayout = () => {
			const bp = getActiveBreakpoint( window.innerWidth );
			const targetMode = config[ `mode${ bp }` ] || 'grid';

			if ( targetMode !== 'carousel' ) {
				destroyCarousel();
				return;
			}

			if ( swiperInstance && currentMountedBp === bp ) {
				swiperInstance.update();
				return;
			}

			destroyCarousel();
			mountCarouselForBreakpoint( bp );
		};

		evaluateLayout();

		const mqDesktop = window.matchMedia( '(min-width: 1025px)' );
		const mqTablet = window.matchMedia(
			'(min-width: 768px) and (max-width: 1024px)'
		);
		const mqMobile = window.matchMedia( '(max-width: 767px)' );

		[ mqDesktop, mqTablet, mqMobile ].forEach( ( mq ) => {
			if ( typeof mq.addEventListener === 'function' ) {
				mq.addEventListener( 'change', evaluateLayout );
			} else if ( typeof mq.addListener === 'function' ) {
				mq.addListener( evaluateLayout );
			}
		} );
	}

	function bootAllInfoBoxes() {
		const roots = document.querySelectorAll(
			'.eb-infobox[data-eb-infobox-config]'
		);
		roots.forEach( initInfoBoxInstance );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', bootAllInfoBoxes );
	} else {
		bootAllInfoBoxes();
	}
} )();