/**
 * Elementary Blocks — Conditional & Hybrid Responsive Gallery Carousel Controller.
 * Mounts Swiper strictly on breakpoints set to 'carousel', destroys cleanly on 'gallery'
 * (Mosaic / Fixed Grid) breakpoints, preserves asymmetric odd/even parity across shuffles
 * and Swiper v11 loop mutations, promotes shuffled initial slides for LCP, and syncs with Lightbox.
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

	function shuffleSlidesOnInit( wrapperEl, visibleCount ) {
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

		const sliceLimit = Math.max(
			1,
			Math.min( 4, Number( visibleCount ) || 1 )
		);
		const fragment = document.createDocumentFragment();

		slides.forEach( ( slideNode, idx ) => {
			if ( idx < sliceLimit ) {
				const imgEl = slideNode.querySelector( 'img[loading="lazy"]' );
				if ( imgEl ) {
					imgEl.removeAttribute( 'loading' );
				}
			}
			if (
				slideNode.classList.contains( 'eb-gallery-item--odd' ) ||
				slideNode.classList.contains( 'eb-gallery-item--even' )
			) {
				slideNode.classList.toggle(
					'eb-gallery-item--odd',
					idx % 2 === 0
				);
				slideNode.classList.toggle(
					'eb-gallery-item--even',
					idx % 2 === 1
				);
			}
			fragment.appendChild( slideNode );
		} );

		wrapperEl.appendChild( fragment );
	}

	function initGalleryInstance( rootEl ) {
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

		const stageEl = rootEl.querySelector( '.eb-gallery-stage' );
		const viewportEl = rootEl.querySelector( '.eb-gallery-viewport' );
		const wrapperEl = viewportEl
			? viewportEl.querySelector( '.eb-gallery-track' )
			: null;
		const prevEl = rootEl.querySelector( '.eb-gallery-arrow--prev' );
		const nextEl = rootEl.querySelector( '.eb-gallery-arrow--next' );
		const paginationEl = rootEl.querySelector( '.eb-gallery-pagination' );

		if ( ! viewportEl || ! wrapperEl ) {
			return;
		}

		rootEl.dataset.ebGalleryReady = 'true';

		const initialBp = getActiveBreakpoint();
		const initialProfile = config[ initialBp ] || config.desktop;

		// Shuffle DOM only when opening directly on a Carousel breakpoint to prevent static Mosaic CLS.
		if (
			config.shuffleOnInit === true &&
			initialProfile &&
			initialProfile.mode === 'carousel'
		) {
			shuffleSlidesOnInit( wrapperEl, initialProfile.slidesPerView );
		}

		const canonicalSlides = Array.from( wrapperEl.children ).filter(
			( node ) => node.classList.contains( 'swiper-slide' )
		);

		canonicalSlides.forEach( ( slideNode, index ) => {
			slideNode.dataset.ebOrder = String( index );
		} );

		const { Swiper, Navigation, Pagination, Autoplay, Keyboard } =
			swiperPkg;

		let swiperInstance = null;
		let currentBreakpoint = null;
		let isLightboxOpen = false;

		const destroyCarousel = () => {
			if ( swiperInstance ) {
				swiperInstance.destroy( true, true );
				swiperInstance = null;

				if ( canonicalSlides.length > 1 ) {
					const fragment = document.createDocumentFragment();
					canonicalSlides.forEach( ( slideNode ) => {
						slideNode.removeAttribute( 'style' );
						fragment.appendChild( slideNode );
					} );
					wrapperEl.removeAttribute( 'style' );
					wrapperEl.appendChild( fragment );
				}
			}

			rootEl.classList.remove( 'eb-gallery--swiper-mounted' );
			rootEl.removeAttribute( 'aria-roledescription' );

			if ( prevEl && nextEl ) {
				prevEl.hidden = true;
				nextEl.hidden = true;
			}
			if ( paginationEl ) {
				paginationEl.hidden = true;
				paginationEl.innerHTML = '';
			}
		};

		const mountForBreakpoint = ( breakpointKey ) => {
			const profile = config[ breakpointKey ] || config.desktop;
			if ( ! profile || profile.mode !== 'carousel' ) {
				destroyCarousel();
				return;
			}

			destroyCarousel();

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

			rootEl.setAttribute( 'aria-roledescription', 'carousel' );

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

			rootEl.classList.add( 'eb-gallery--swiper-mounted' );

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

	function initAllGalleries() {
		const blocks = document.querySelectorAll(
			'.eb-gallery[data-eb-gallery-config]'
		);
		blocks.forEach( initGalleryInstance );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initAllGalleries );
	} else {
		initAllGalleries();
	}
} )();