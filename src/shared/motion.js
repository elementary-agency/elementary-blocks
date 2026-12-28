/**
 * Elementary Blocks — Lightweight IntersectionObserver Entrance Motion Controller.
 * Conditionally enqueued only when a rendered block uses data-eb-motion.
 */
import './motion.scss';

( function () {
	'use strict';

	function parseMsVar( el, propName, fallback ) {
		const raw = window.getComputedStyle( el ).getPropertyValue( propName );
		if ( ! raw ) {
			return fallback;
		}
		const trimmed = raw.trim();
		const num = parseFloat( trimmed );
		if ( Number.isNaN( num ) || num < 0 ) {
			return fallback;
		}
		if ( trimmed.endsWith( 's' ) && ! trimmed.endsWith( 'ms' ) ) {
			return Math.round( num * 1000 );
		}
		return Math.round( num );
	}

	function revealElement( el ) {
		if ( el.classList.contains( 'is-eb-visible' ) ) {
			return;
		}

		el.classList.add( 'is-eb-visible' );

		const duration = parseMsVar( el, '--eb-motion-duration', 600 );
		const delay = parseMsVar( el, '--eb-motion-delay', 0 );

		window.setTimeout(
			() => {
				el.classList.add( 'is-eb-motion-complete' );
			},
			duration + delay + 80
		);
	}

	function initEntranceMotion() {
		const targets = document.querySelectorAll(
			'[data-eb-motion]:not(.eb-editor-root):not(.is-eb-visible)'
		);

		if ( ! targets.length ) {
			return;
		}

		const prefersReduced =
			typeof window.matchMedia === 'function' &&
			window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

		if (
			prefersReduced ||
			typeof window.IntersectionObserver !== 'function'
		) {
			targets.forEach( ( el ) => {
				el.classList.add( 'is-eb-visible', 'is-eb-motion-complete' );
			} );
			return;
		}

		const observer = new window.IntersectionObserver(
			( entries, obs ) => {
				entries.forEach( ( entry ) => {
					if ( entry.isIntersecting || entry.intersectionRatio > 0 ) {
						revealElement( entry.target );
						obs.unobserve( entry.target );
					}
				} );
			},
			{
				root: null,
				rootMargin: '0px 0px -28px 0px',
				threshold: 0.08,
			}
		);

		targets.forEach( ( el ) => observer.observe( el ) );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initEntranceMotion );
	} else {
		initEntranceMotion();
	}
} )();