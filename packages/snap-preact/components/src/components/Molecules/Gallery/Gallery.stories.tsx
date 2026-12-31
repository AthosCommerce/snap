import { h } from 'preact';
import { fn } from 'storybook/test';
import { useState } from 'preact/hooks';

import { Gallery, GalleryProps } from './Gallery';
import { componentArgs } from '../../../utilities';
import Readme from './readme.md';

export default {
	title: 'Molecules/Gallery',
	component: Gallery,
	parameters: {
		docs: {
			description: {
				component: Readme,
			},
		},
	},
	args: {
		onClose: fn(),
	},
	argTypes: {
		images: {
			description: 'Array of image URLs to display in the gallery',
			type: { required: true },
			table: {
				type: {
					summary: 'string[]',
				},
			},
			control: { type: 'object' },
		},
		open: {
			description: 'Controls visibility of the gallery overlay',
			type: { required: true },
			table: {
				type: {
					summary: 'boolean',
				},
			},
			control: { type: 'boolean' },
		},
		startIndex: {
			description: 'Index of the image to display when the gallery opens',
			table: {
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 0 },
			},
			control: { type: 'number', min: 0 },
		},
		onClose: {
			description: 'Callback invoked when the gallery is closed',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'function',
				},
			},
			control: { type: 'none' },
		},
		alt: {
			description: 'Alt text applied to the displayed image',
			table: {
				type: {
					summary: 'string',
				},
			},
			control: { type: 'text' },
		},
		zoomMin: {
			description: 'Minimum zoom level',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 1 },
			},
			control: { type: 'number', min: 0.1, step: 0.1 },
		},
		zoomMax: {
			description: 'Maximum zoom level',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 4 },
			},
			control: { type: 'number', min: 0.1, step: 0.1 },
		},
		zoomStep: {
			description: 'Zoom increment applied per zoom in/out action',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 0.5 },
			},
			control: { type: 'number', min: 0.1, step: 0.1 },
		},
		swipeThreshold: {
			description: 'Pixels of horizontal touch travel required before a swipe paginates',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 40 },
			},
			control: { type: 'number', min: 0 },
		},
		bodyClassName: {
			description: 'Class name(s) added to the body element while the gallery is open',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'ssGalleryOpen' },
			},
			control: { type: 'text' },
		},
		lang: {
			description:
				'Custom language keys for the accessible labels (`gallery`, `zoomOutButton`, `zoomInButton`, `closeButton`, `prevButton`, `nextButton`)',
			table: {
				type: {
					summary: 'Partial<GalleryLang>',
				},
			},
			control: { type: 'object' },
		},
		...componentArgs,
	},
};

const sampleImages = [
	'https://picsum.photos/800/600?random=1',
	'https://picsum.photos/800/600?random=2',
	'https://picsum.photos/800/600?random=3',
	'https://picsum.photos/800/600?random=4',
	'https://picsum.photos/800/600?random=5',
];

export const Default = {
	render: (args: GalleryProps) => {
		const [open, setOpen] = useState(false);

		return (
			<div>
				<button onClick={() => setOpen(true)}>Open Gallery</button>
				<Gallery {...args} open={open} onClose={() => setOpen(false)} />
			</div>
		);
	},

	args: {
		images: sampleImages,
		startIndex: 0,
		alt: 'Gallery image',
	},
};

export const StartAtIndex = {
	render: (args: GalleryProps) => {
		const [open, setOpen] = useState(false);

		return (
			<div>
				<button onClick={() => setOpen(true)}>Open at Image 3</button>
				<Gallery {...args} open={open} onClose={() => setOpen(false)} />
			</div>
		);
	},

	args: {
		images: sampleImages,
		startIndex: 2,
		alt: 'Gallery image',
	},
};

export const SingleImage = {
	render: (args: GalleryProps) => {
		const [open, setOpen] = useState(false);

		return (
			<div>
				<button onClick={() => setOpen(true)}>Open Single Image</button>
				<Gallery {...args} open={open} onClose={() => setOpen(false)} />
			</div>
		);
	},

	args: {
		images: ['https://picsum.photos/800/600?random=10'],
		alt: 'Single gallery image',
	},
};

export const ThumbnailTrigger = {
	render: (args: GalleryProps) => {
		const [open, setOpen] = useState(false);
		const [startIndex, setStartIndex] = useState(0);

		return (
			<div>
				<div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
					{sampleImages.map((src, i) => (
						<img
							src={src}
							alt={`Thumbnail ${i + 1}`}
							style={{ width: '100px', height: '75px', objectFit: 'cover', cursor: 'pointer', borderRadius: '4px' }}
							onClick={() => {
								setStartIndex(i);
								setOpen(true);
							}}
						/>
					))}
				</div>
				<Gallery {...args} images={sampleImages} open={open} startIndex={startIndex} onClose={() => setOpen(false)} />
			</div>
		);
	},

	args: {
		alt: 'Product image',
	},
};
