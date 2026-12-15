/**
 * Elementary Blocks — Conditional Gallery Carousel Frontend Controller.
 * Consumes `window.ElementaryBlocksSwiper` and syncs with `shared/lightbox.js`.
 */
( function () {
	'use strict';

	function getActiveBreakpoint() {
		if ( window.matchMedia( '(max-width: 767px)' ).matches ) {
			return 'mobile';
		}
		if ( window.matchMedia( '(max-width: 1024px)' ).matches ) {
			return 'tablet';
		}
		return 'desktop';
	}

	function bindMediaQuery( mql, callback ) {
		if ( typeof mql.addEventListener === 'function' ) {
			mql.addEventListener( 'change', callback );
		} else if ( typeof mql.addListener === 'function' ) {
			mql.addListener( callback );
		}
	}

	function shuffleSlidesOnInit( viewportEl ) {
		const wrapperEl = viewportEl.querySelector( '.swiper-wrapper' );
		if ( ! wrapperEl ) {
			return;
		}

		const slides = Array.from( wrapperEl.children ).filter( ( node ) =>
			node.classList.contains( 'swiper-slide' )
		);

		if ( slides.length <= 1 ) {
			return;
		}

		for ( let i = slides.length - 1; i > 0; i-- ) {
			const j = Math.floor( Math.random() * ( i + 1 ) );
			if ( j !== i ) {
				const temp = slides[ i ];
				slides[ i ] = slides[ j ];
				slides[ j ] = temp;
			}
		}

		const fragment = document.createDocumentFragment();
		slides.forEach( ( slideNode ) => {
			fragment.appendChild( slideNode );
		} );
		wrapperEl.appendChild( fragment );
	}

	function initCarouselInstance( rootEl ) {
		if ( rootEl.dataset.ebGalleryReady === 'true' ) {
			return;
		}

		const swiperPkg = window.ElementaryBlocksSwiper;
		if ( ! swiperPkg || ! swiperPkg.Swiper ) {
			return;
		}

		const rawConfig = rootEl.getAttribute( 'data-eb-gallery-config' );
		if ( ! rawConfig ) {
			return;
		}

		let config;
		try {
			config = JSON.parse( rawConfig );
		} catch ( error ) {
			return;
		}

		const stageEl = rootEl.querySelector( '.eb-gallery-carousel-stage' );
		const viewportEl = rootEl.querySelector(
			'.eb-gallery-carousel-viewport'
		);
		const prevEl = rootEl.querySelector( '.eb-gallery-arrow--prev' );
		const nextEl = rootEl.querySelector( '.eb-gallery-arrow--next' );
		const paginationEl = rootEl.querySelector( '.eb-gallery-pagination' );

		if ( ! viewportEl ) {
			return;
		}

		rootEl.dataset.ebGalleryReady = 'true';

		if ( config.shuffleOnInit === true ) {
			shuffleSlidesOnInit( viewportEl );
		}

		const wrapperEl = viewportEl.querySelector( '.swiper-wrapper' );
		const canonicalSlides = wrapperEl
			? Array.from( wrapperEl.children ).filter( ( node ) =>
					node.classList.contains( 'swiper-slide' )
			  )
			: [];

		canonicalSlides.forEach( ( slideNode, index ) => {
			slideNode.dataset.ebOrder = String( index );
		} );

		const { Swiper, Navigation, Pagination, Autoplay, Keyboard } =
			swiperPkg;

		let swiperInstance = null;
		let currentBreakpoint = null;
		let isLightboxOpen = false;

		const mountForBreakpoint = ( breakpointKey ) => {
			const profile = config[ breakpointKey ] || config.desktop;
			if ( ! profile ) {
				return;
			}

			if ( swiperInstance ) {
				swiperInstance.destroy( true, true );
				swiperInstance = null;

				if ( wrapperEl && canonicalSlides.length > 1 ) {
					const fragment = document.createDocumentFragment();
					canonicalSlides.forEach( ( slideNode ) => {
						fragment.appendChild( slideNode );
					} );
					wrapperEl.appendChild( fragment );
				}
			}

			const spv = Math.max( 1, Number( profile.slidesPerView ) || 1 );
			const rawSpg = Math.max( 1, Number( profile.slidesPerGroup ) || 1 );
			const gap = Math.max( 0, Number( profile.gap ) || 0 );
			const totalSlides = Number( config.totalSlides ) || 0;

			const canSlide = totalSlides > spv;
			const enableLoop = Boolean( config.infiniteLoop && canSlide );

			const effectiveSpg = ! canSlide
				? 1
				: enableLoop
				? Math.max( 1, Math.min( rawSpg, totalSlides - spv ) )
				: Math.max( 1, Math.min( rawSpg, totalSlides ) );

			const enableArrows = Boolean(
				profile.showArrows && canSlide && prevEl && nextEl
			);
			const enableDots = Boolean(
				profile.showDots && canSlide && paginationEl
			);
			const enableAutoplay = Boolean( config.autoplay && canSlide );

			if ( prevEl && nextEl ) {
				prevEl.hidden = ! enableArrows;
				nextEl.hidden = ! enableArrows;
			}
			if ( paginationEl ) {
				paginationEl.hidden = ! enableDots;
				if ( ! enableDots ) {
					paginationEl.innerHTML = '';
				}
			}

			swiperInstance = new Swiper( viewportEl, {
				modules: [ Navigation, Pagination, Autoplay, Keyboard ],
				slidesPerView: spv,
				slidesPerGroup: effectiveSpg,
				spaceBetween: gap,
				speed: Number( config.transitionSpeed ) || 500,
				loop: enableLoop,
				watchOverflow: true,
				allowTouchMove: canSlide,
				grabCursor: canSlide,
				preventClicks: true,
				preventClicksPropagation: true,
				keyboard: {
					enabled: canSlide,
					onlyInViewport: true,
				},
				navigation: enableArrows
					? {
							prevEl,
							nextEl,
					  }
					: false,
				pagination: enableDots
					? {
							el: paginationEl,
							clickable: true,
							renderBullet: ( index, className ) =>
								`<button type="button" class="eb-gallery-dot ${ className }" aria-label="Go to slide ${
									index + 1
								}"></button>`,
					  }
					: false,
				autoplay: enableAutoplay
					? {
							delay: Number( config.autoplayDelay ) || 3500,
							disableOnInteraction: false,
							pauseOnMouseEnter: false,
					  }
					: false,
			} );

			if ( isLightboxOpen && swiperInstance?.autoplay ) {
				swiperInstance.autoplay.stop();
			}
		};

		if ( config.autoplay && config.pauseOnHover && stageEl ) {
			stageEl.addEventListener( 'pointerenter', ( event ) => {
				if (
					event.pointerType === 'mouse' &&
					swiperInstance?.params?.autoplay &&
					swiperInstance?.autoplay
				) {
					swiperInstance.autoplay.stop();
				}
			} );
			stageEl.addEventListener( 'pointerleave', ( event ) => {
				if (
					! isLightboxOpen &&
					event.pointerType === 'mouse' &&
					swiperInstance?.params?.autoplay &&
					swiperInstance?.autoplay
				) {
					swiperInstance.autoplay.start();
				}
			} );
		}

		if ( config.autoplay ) {
			document.addEventListener( 'eb:lightbox-open', () => {
				isLightboxOpen = true;
				if (
					swiperInstance?.params?.autoplay &&
					swiperInstance?.autoplay
				) {
					swiperInstance.autoplay.stop();
				}
			} );
			document.addEventListener( 'eb:lightbox-close', () => {
				isLightboxOpen = false;
				if (
					swiperInstance?.params?.autoplay &&
					swiperInstance?.autoplay
				) {
					swiperInstance.autoplay.start();
				}
			} );
		}

		const syncBreakpoint = () => {
			const nextBreakpoint = getActiveBreakpoint();
			if ( nextBreakpoint !== currentBreakpoint ) {
				currentBreakpoint = nextBreakpoint;
				mountForBreakpoint( nextBreakpoint );
			}
		};

		syncBreakpoint();
		bindMediaQuery(
			window.matchMedia( '(max-width: 767px)' ),
			syncBreakpoint
		);
		bindMediaQuery(
			window.matchMedia( '(min-width: 1025px)' ),
			syncBreakpoint
		);
	}

	function initAllCarousels() {
		const blocks = document.querySelectorAll(
			'.eb-gallery[data-eb-gallery-config]'
		);
		blocks.forEach( initCarouselInstance );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initAllCarousels );
	} else {
		initAllCarousels();
	}
} )();