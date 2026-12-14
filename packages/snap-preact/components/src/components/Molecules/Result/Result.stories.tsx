import { h } from 'preact';
import { fn } from 'storybook/test';

import { Result, ResultProps } from './Result';
import { FALLBACK_IMAGE_URL } from '../../Atoms/Image';
import { componentArgs } from '../../../utilities';
import { Snapify } from '../../../utilities/snapify';
import Readme from '../Result/readme.md';
import { ResultsLayout } from '../../../types';
import type { SearchController } from '@athoscommerce/snap-controller';
import { Product } from '@athoscommerce/snap-store-mobx';

export default {
	title: 'Molecules/Result',
	component: Result,
	parameters: {
		docs: {
			description: {
				component: Readme,
			},
		},
	},
	decorators: [(Story: any) => <Story />],
	args: {
		onAddToCartClick: fn(),
		onQuickviewClick: fn(),
		onClick: fn(),
	},
	argTypes: {
		result: {
			description: 'Result store Product reference',
			type: { required: true },
			table: {
				type: {
					summary: 'result store Product object',
				},
			},
			control: false,
		},
		controller: {
			description: 'Controller reference',
			table: {
				type: {
					summary: 'Controller',
				},
			},
			control: false,
		},
		hideBadge: {
			description: 'Hide badge',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideVariantSelections: {
			description: 'Hide variant Selections',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideTitle: {
			description: 'Hide title',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hidePricing: {
			description: 'Hide pricing',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideImage: {
			description: 'Hide image',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideRating: {
			description: 'Hide ratings',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: true },
			},
			control: { type: 'boolean' },
		},
		hideAddToCartButton: {
			description: 'Hide add to cart button',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: true },
			},
			control: { type: 'boolean' },
		},
		addToCartButtonText: {
			description: 'add to cart button text',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'Add To Cart' },
			},
			control: { type: 'text' },
		},
		addToCartButtonSuccessText: {
			description: 'add to cart button text to show after adding to cart',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'Added!' },
			},
			control: { type: 'text' },
		},
		addToCartButtonSuccessTimeout: {
			description: 'time in ms to show the success button text before reverting back to standard text',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'number',
				},
				defaultValue: { summary: 2000 },
			},
			control: { type: 'number' },
		},
		hideQuickviewButton: {
			description: 'Hide quickview button overlaid on the result image',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: true },
			},
			control: { type: 'boolean' },
		},
		onQuickviewClick: {
			description: 'function to run on quickview button click',
			table: {
				category: 'Templates Legal',
				type: {
					summary: '(e: React.MouseEvent, result: Product) => void',
				},
			},
		},
		onAddToCartClick: {
			description: 'function to run on add to cart button click',
			table: {
				category: 'Templates Legal',
				type: {
					summary: '(e: React.MouseEvent, result: Product) => void',
				},
			},
			control: false,
		},
		detailSlot: {
			description: 'Slot for more product details (under price)',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'JSX.Element | JSX.Element[]',
				},
			},
			control: { type: 'text' },
		},
		fallback: {
			defaultValue: '',
			description: 'Fallback image url',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'string',
				},
				defaultValue: { summary: FALLBACK_IMAGE_URL },
			},
			control: { type: 'text' },
		},
		truncateTitle: {
			defaultValue: {},
			description: 'truncate title options object',
			table: {
				category: 'Templates Legal',
				type: {
					summary: '{ limit: number, append?: string }',
				},
			},
			control: {
				type: 'object',
			},
		},
		discussProductIcon: {
			description: 'icon props for the discuss product button rendered over the result image',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'object',
				},
			},
			control: {
				type: 'object',
			},
		},
		onDiscussClick: {
			description:
				'function to run on discuss product button click (defaults to firing the controller/chat/productQuery event on the athos event bus)',
			table: {
				category: 'Templates Legal',
				type: {
					summary: 'function',
				},
			},
			control: { type: 'none' },
			action: 'onDiscussClick',
		},
		layout: {
			description: 'Results layout',
			defaultValue: ResultsLayout.grid,
			table: {
				category: 'Templates Legal',
				type: {
					summary: '"grid" | "list"',
				},
				defaultValue: { summary: 'grid' },
			},
			options: [ResultsLayout.grid, ResultsLayout.list],
			control: {
				type: 'select',
			},
		},
		onClick: {
			description: 'Custom onClick event handler',
			table: {
				category: 'Templates Legal',
				type: {
					summary: '(e: React.MouseEvent) => void',
				},
			},
			control: false,
		},
		...componentArgs,
	},
};

const snapInstance = Snapify.search({ id: 'Result', globals: { siteId: 'atkzs2' } });

export const Default = {
	render: (args: ResultProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		const resultToUse = controller?.store?.results[7] as Product;
		//force a rating to show up for the demo since ratings are hidden by default and not all products have ratings
		resultToUse.display.mappings.core = {
			...resultToUse.display.mappings.core,
			rating: 4.5,
		};
		return (
			<div style={{ maxWidth: args?.layout == 'list' ? '650px' : '300px' }}>
				<Result {...args} result={resultToUse} />
			</div>
		);
	},

	loaders: [
		async () => {
			await snapInstance.search();
			return {
				controller: snapInstance,
			};
		},
	],
};

export const hideSections = {
	render: (args: ResultProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		const resultToUse = controller?.store?.results[7] as Product;
		//force a rating to show up for the demo since ratings are hidden by default and not all products have ratings
		resultToUse.display.mappings.core = {
			...resultToUse.display.mappings.core,
			rating: 4.5,
		};
		return (
			<div style={{ maxWidth: args?.layout == 'list' ? '650px' : '300px' }}>
				<Result {...args} result={resultToUse} />
			</div>
		);
	},

	loaders: [
		async () => {
			await snapInstance.search();
			return {
				controller: snapInstance,
			};
		},
	],

	args: {
		hideBadge: true,
		hideTitle: true,
		hidePricing: true,
	},
};

export const truncateTitle = {
	render: (args: ResultProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		const resultToUse = controller?.store?.results[7] as Product;
		//force a rating to show up for the demo since ratings are hidden by default and not all products have ratings
		resultToUse.display.mappings.core = {
			...resultToUse.display.mappings.core,
			rating: 4.5,
		};
		return (
			<div style={{ maxWidth: args?.layout == 'list' ? '650px' : '300px' }}>
				<Result {...args} result={resultToUse} />
			</div>
		);
	},

	loaders: [
		async () => {
			await snapInstance.search();
			return {
				controller: snapInstance,
			};
		},
	],

	args: {
		truncateTitle: { limit: 5, append: '...' },
	},
};
