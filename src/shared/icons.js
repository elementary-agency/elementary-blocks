const SVG_BASE = {
	viewBox: '0 0 24 24',
	fill: 'none',
	style: { fill: 'none' },
	xmlns: 'http://www.w3.org/2000/svg',
	'aria-hidden': 'true',
};

const STROKE_BASE = {
	fill: 'none',
	stroke: '#6431f6',
	strokeWidth: '1.5',
	strokeLinecap: 'round',
	strokeLinejoin: 'round',
};

export const BLOCK_ICONS = {
	gallery: (
		<svg { ...SVG_BASE }>
			<rect
				{ ...STROKE_BASE }
				x="6.5"
				y="4.75"
				width="11"
				height="14.5"
				rx="2"
			/>
			<path
				{ ...STROKE_BASE }
				d="M3.25 8.25V15.75M20.75 8.25V15.75"
			/>
			<path
				{ ...STROKE_BASE }
				d="M6.75 15.25L10.25 12L13 14.5L15 12.75L17.25 15"
			/>
		</svg>
	),
	infoBox: (
		<svg { ...SVG_BASE }>
			<rect
				{ ...STROKE_BASE }
				x="3.75"
				y="5"
				width="7.25"
				height="14"
				rx="1.75"
			/>
			<rect
				{ ...STROKE_BASE }
				x="13"
				y="5"
				width="7.25"
				height="14"
				rx="1.75"
			/>
			<path { ...STROKE_BASE } d="M6.25 8.5H8.5M15.5 8.5H17.75" />
		</svg>
	),
	infoBoxItem: (
		<svg { ...SVG_BASE }>
			<rect
				{ ...STROKE_BASE }
				x="5"
				y="4.25"
				width="14"
				height="15.5"
				rx="2.25"
			/>
			<circle { ...STROKE_BASE } cx="9.25" cy="8.75" r="1.35" />
			<path { ...STROKE_BASE } d="M8 13H16M8 15.75H12.75" />
		</svg>
	),
	tabs: (
		<svg { ...SVG_BASE }>
			<rect
				{ ...STROKE_BASE }
				x="3.75"
				y="5.25"
				width="16.5"
				height="13.5"
				rx="2"
			/>
			<path
				{ ...STROKE_BASE }
				d="M9.5 5.25V9.5H20.25M14.75 5.25V9.5"
			/>
		</svg>
	),
	tabItem: (
		<svg { ...SVG_BASE }>
			<path
				{ ...STROKE_BASE }
				d="M4 8.5V6.75C4 5.78 4.78 5 5.75 5H9.75L11.5 7.25H18.25C19.22 7.25 20 8.03 20 9V17.25C20 18.22 19.22 19 18.25 19H5.75C4.78 19 4 18.22 4 17.25V8.5Z"
			/>
			<path { ...STROKE_BASE } d="M8 13.25H16" />
		</svg>
	),
	form: (
		<svg { ...SVG_BASE }>
			<rect
				{ ...STROKE_BASE }
				x="4"
				y="4.75"
				width="16"
				height="4"
				rx="1.35"
			/>
			<rect
				{ ...STROKE_BASE }
				x="4"
				y="11"
				width="16"
				height="4"
				rx="1.35"
			/>
			<rect
				{ ...STROKE_BASE }
				x="4"
				y="17.25"
				width="7.5"
				height="2.5"
				rx="1.25"
			/>
		</svg>
	),
	dynamicImage: (
		<svg { ...SVG_BASE }>
			<path
				{ ...STROKE_BASE }
				d="M13.25 5.25H6C4.76 5.25 3.75 6.26 3.75 7.5V17.25C3.75 18.49 4.76 19.5 6 19.5H16.5C17.74 19.5 18.75 18.49 18.75 17.25V10.75"
			/>
			<circle { ...STROKE_BASE } cx="8.25" cy="9.5" r="1.25" />
			<path
				{ ...STROKE_BASE }
				d="M4.25 17.25L8.75 13L12 16L14.75 13.75L18.25 17.25"
			/>
			<path { ...STROKE_BASE } d="M18 3.5V8M15.75 5.75H20.25" />
		</svg>
	),
	dynamicText: (
		<svg { ...SVG_BASE }>
			<path { ...STROKE_BASE } d="M4.25 6.5H13.25M8.75 6.5V18.25" />
			<path { ...STROKE_BASE } d="M18 4.25V8.25M16 6.25H20" />
			<path { ...STROKE_BASE } d="M13.75 13.5H19.75M13.75 17.25H17.75" />
		</svg>
	),
	languageSwitcher: (
		<svg { ...SVG_BASE }>
			<circle { ...STROKE_BASE } cx="12" cy="12" r="8.25" />
			<path { ...STROKE_BASE } d="M4 12H20" />
			<ellipse { ...STROKE_BASE } cx="12" cy="12" rx="3.5" ry="8.25" />
		</svg>
	),
	marquee: (
		<svg { ...SVG_BASE }>
			<path { ...STROKE_BASE } d="M3.75 7.25H20.25M3.75 16.75H20.25" />
			<path
				{ ...STROKE_BASE }
				d="M15.5 12H6.25M6.25 12L8.75 9.5M6.25 12L8.75 14.5M18.75 12H19.5"
			/>
		</svg>
	),
	timeline: (
		<svg { ...SVG_BASE }>
			<path
				{ ...STROKE_BASE }
				d="M3.25 12H4.75M8.25 12H10.25M13.75 12H15.75M19.25 12H20.75"
			/>
			<circle { ...STROKE_BASE } cx="6.5" cy="12" r="1.75" />
			<circle { ...STROKE_BASE } cx="12" cy="12" r="1.75" />
			<circle { ...STROKE_BASE } cx="17.5" cy="12" r="1.75" />
			<path
				{ ...STROKE_BASE }
				d="M6.5 7.25V10.25M5.25 7.25H7.75M12 13.75V16.75M10.75 16.75H13.25M17.5 7.25V10.25M16.25 7.25H18.75"
			/>
		</svg>
	),
	timelineItem: (
		<svg { ...SVG_BASE }>
			<path
				{ ...STROKE_BASE }
				d="M4.5 18.25H10.25M13.75 18.25H19.5M12 14.25V16.5"
			/>
			<circle { ...STROKE_BASE } cx="12" cy="18.25" r="1.75" />
			<rect
				{ ...STROKE_BASE }
				x="6"
				y="4.75"
				width="12"
				height="9.5"
				rx="2"
			/>
			<path { ...STROKE_BASE } d="M9 8.5H15M9 11.25H12.75" />
		</svg>
	),
	globe: (
		<svg { ...SVG_BASE } focusable="false">
			<circle { ...STROKE_BASE } stroke="currentColor" cx="12" cy="12" r="8.5" />
			<path { ...STROKE_BASE } stroke="currentColor" d="M3.75 12H20.25" />
			<ellipse { ...STROKE_BASE } stroke="currentColor" cx="12" cy="12" rx="3.6" ry="8.5" />
		</svg>
	),
};