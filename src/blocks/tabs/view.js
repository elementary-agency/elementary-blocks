/**
 * Elementary Blocks — Zero-Dependency Accessible Tabs & Accordion Controller.
 * Synchronizes D / T / M Horizontal Tabs, Vertical Tabs, and Accordion modes,
 * keyboard navigation (Arrow/Home/End), ARIA attributes, and URL #hash deep-linking.
 */
( function () {
	'use strict';

	function getViewportMode( config ) {
		const width = window.innerWidth;
		if ( width >= 1025 ) {
			return config.layoutDesktop || 'horizontal';
		}
		if ( width >= 768 ) {
			return config.layoutTablet || 'horizontal';
		}
		return config.layoutMobile || 'accordion';
	}

	function notifyNestedComponents() {
		window.requestAnimationFrame( function () {
			window.dispatchEvent( new Event( 'resize' ) );
		} );
	}

	function initTabsBlock( root ) {
		if ( ! root || root.dataset.ebTabsReady === 'true' ) {
			return;
		}
		root.dataset.ebTabsReady = 'true';

		let config = {};
		try {
			config = JSON.parse(
				root.getAttribute( 'data-eb-tabs-config' ) || '{}'
			);
		} catch ( err ) {
			config = {};
		}

		const nav = root.querySelector(
			':scope > .eb-tabs-shell > .eb-tabs-nav'
		);
		const panelsWrap = root.querySelector(
			':scope > .eb-tabs-shell > .eb-tabs-panels'
		);
		if ( ! nav || ! panelsWrap ) {
			return;
		}

		const tabBtns = Array.from(
			nav.querySelectorAll( ':scope > .eb-tabs-btn' )
		);
		const items = Array.from(
			panelsWrap.querySelectorAll( ':scope > .eb-tabs-item' )
		);
		const total = items.length;

		if ( total === 0 || tabBtns.length !== total ) {
			return;
		}

		const accBtns = items.map( function ( item ) {
			return item.querySelector( ':scope > .eb-tabs-acc-btn' );
		} );
		const panels = items.map( function ( item ) {
			return item.querySelector( ':scope > .eb-tabs-panel' );
		} );
		const slugs = items.map( function ( item ) {
			return item.getAttribute( 'data-eb-slug' ) || '';
		} );

		let activeTabIndex = Math.min(
			total - 1,
			Math.max( 0, parseInt( config.defaultActiveTab, 10 ) || 0 )
		);

		const openAccSet = new Set();
		if ( config.mobileInitial === 'first' ) {
			openAccSet.add( 0 );
		} else if ( config.mobileInitial === 'default' ) {
			openAccSet.add( activeTabIndex );
		}

		function syncDom() {
			const mode = getViewportMode( config );
			const isAccordion = mode === 'accordion';

			nav.setAttribute(
				'aria-orientation',
				mode === 'vertical' ? 'vertical' : 'horizontal'
			);

			for ( let i = 0; i < total; i++ ) {
				const isTabActive = i === activeTabIndex;
				const isAccOpen = openAccSet.has( i );

				const tabBtn = tabBtns[ i ];
				const item = items[ i ];
				const accBtn = accBtns[ i ];
				const panel = panels[ i ];

				if ( tabBtn ) {
					tabBtn.classList.toggle( 'is-active', isTabActive );
					tabBtn.setAttribute(
						'aria-selected',
						isTabActive ? 'true' : 'false'
					);
					tabBtn.setAttribute( 'tabindex', isTabActive ? '0' : '-1' );
				}

				if ( item ) {
					item.classList.toggle( 'is-tab-active', isTabActive );
					item.classList.toggle( 'is-acc-open', isAccOpen );
				}

				if ( accBtn ) {
					accBtn.setAttribute(
						'aria-expanded',
						isAccOpen ? 'true' : 'false'
					);
				}

				if ( panel ) {
					const labelId = isAccordion
						? accBtn && accBtn.id
						: tabBtn && tabBtn.id;
					if ( labelId ) {
						panel.setAttribute( 'aria-labelledby', labelId );
					}
				}
			}
		}

		function updateUrlHash( index ) {
			if ( ! config.enableUrlHash ) {
				return;
			}
			const slug = slugs[ index ];
			if ( ! slug || ! window.history || ! window.history.replaceState ) {
				return;
			}
			window.history.replaceState( null, '', '#' + slug );
		}

		function activateTab( index, focusTrigger, updateHash ) {
			if ( index < 0 || index >= total ) {
				return;
			}
			activeTabIndex = index;
			syncDom();
			notifyNestedComponents();

			if ( focusTrigger && tabBtns[ index ] ) {
				tabBtns[ index ].focus();
			}
			if ( updateHash ) {
				updateUrlHash( index );
			}
		}

		function scrollHeaderIntoViewIfNeeded( btnEl ) {
			if ( ! config.scrollToMobile || ! btnEl ) {
				return;
			}
			const offset = Math.max(
				0,
				parseInt( config.scrollOffset, 10 ) || 80
			);
			const durationVar =
				parseInt(
					window
						.getComputedStyle( root )
						.getPropertyValue( '--eb-tabs-duration' ),
					10
				) || 280;

			window.setTimeout( function () {
				const rect = btnEl.getBoundingClientRect();
				if ( rect.top < offset || rect.bottom > window.innerHeight ) {
					const targetY = window.scrollY + rect.top - offset;
					window.scrollTo( {
						top: Math.max( 0, targetY ),
						behavior: 'smooth',
					} );
				}
			}, durationVar + 25 );
		}

		function toggleAccordion( index, updateHash ) {
			if ( index < 0 || index >= total ) {
				return;
			}

			const currentlyOpen = openAccSet.has( index );

			if ( currentlyOpen ) {
				if ( config.toggleClose === false && openAccSet.size <= 1 ) {
					return;
				}
				openAccSet.delete( index );
			} else {
				if ( ! config.multipleOpen ) {
					openAccSet.clear();
				}
				openAccSet.add( index );
				activeTabIndex = index;
			}

			syncDom();
			notifyNestedComponents();

			if ( ! currentlyOpen ) {
				if ( updateHash ) {
					updateUrlHash( index );
				}
				if ( window.innerWidth <= 767 ) {
					scrollHeaderIntoViewIfNeeded( accBtns[ index ] );
				}
			}
		}

		function applyHashFromLocation( shouldScroll ) {
			if ( ! config.enableUrlHash || ! window.location.hash ) {
				return;
			}
			let rawHash = '';
			try {
				rawHash = decodeURIComponent(
					window.location.hash.replace( /^#/, '' )
				).trim();
			} catch ( err ) {
				rawHash = window.location.hash.replace( /^#/, '' ).trim();
			}
			if ( ! rawHash ) {
				return;
			}

			const matchedIndex = slugs.indexOf( rawHash );
			if ( matchedIndex === -1 ) {
				return;
			}

			activeTabIndex = matchedIndex;
			if ( ! config.multipleOpen ) {
				openAccSet.clear();
			}
			openAccSet.add( matchedIndex );
			syncDom();
			notifyNestedComponents();

			if ( shouldScroll ) {
				const mode = getViewportMode( config );
				const targetEl =
					mode === 'accordion' ? items[ matchedIndex ] : root;
				if ( targetEl ) {
					const offset = Math.max(
						0,
						parseInt( config.scrollOffset, 10 ) || 80
					);
					window.requestAnimationFrame( function () {
						const rect = targetEl.getBoundingClientRect();
						window.scrollTo( {
							top: Math.max(
								0,
								window.scrollY + rect.top - offset
							),
							behavior: 'smooth',
						} );
					} );
				}
			}
		}

		tabBtns.forEach( function ( btn, index ) {
			btn.addEventListener( 'click', function () {
				activateTab( index, false, true );
			} );

			btn.addEventListener( 'keydown', function ( event ) {
				let nextIndex = null;
				if ( event.key === 'ArrowRight' || event.key === 'ArrowDown' ) {
					nextIndex = ( index + 1 ) % total;
				} else if (
					event.key === 'ArrowLeft' ||
					event.key === 'ArrowUp'
				) {
					nextIndex = ( index - 1 + total ) % total;
				} else if ( event.key === 'Home' ) {
					nextIndex = 0;
				} else if ( event.key === 'End' ) {
					nextIndex = total - 1;
				}

				if ( nextIndex !== null ) {
					event.preventDefault();
					activateTab( nextIndex, true, true );
				}
			} );
		} );

		accBtns.forEach( function ( btn, index ) {
			if ( ! btn ) {
				return;
			}
			btn.addEventListener( 'click', function () {
				toggleAccordion( index, true );
			} );

			btn.addEventListener( 'keydown', function ( event ) {
				let focusIndex = null;
				if ( event.key === 'ArrowDown' ) {
					focusIndex = ( index + 1 ) % total;
				} else if ( event.key === 'ArrowUp' ) {
					focusIndex = ( index - 1 + total ) % total;
				} else if ( event.key === 'Home' ) {
					focusIndex = 0;
				} else if ( event.key === 'End' ) {
					focusIndex = total - 1;
				}

				if ( focusIndex !== null && accBtns[ focusIndex ] ) {
					event.preventDefault();
					accBtns[ focusIndex ].focus();
				}
			} );
		} );

		let lastMode = getViewportMode( config );
		window.addEventListener( 'resize', function () {
			const nextMode = getViewportMode( config );
			if ( nextMode !== lastMode ) {
				lastMode = nextMode;
				syncDom();
			}
		} );

		if ( config.enableUrlHash ) {
			window.addEventListener( 'hashchange', function () {
				applyHashFromLocation( true );
			} );
		}

		syncDom();
		applyHashFromLocation( true );
	}

	function initAll() {
		const blocks = document.querySelectorAll(
			'.eb-tabs[data-eb-tabs-config]'
		);
		blocks.forEach( initTabsBlock );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initAll );
	} else {
		initAll();
	}
} )();