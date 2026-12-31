import { h } from 'preact';
import { fn } from 'storybook/test';

import { Autocomplete, AutocompleteProps } from './Autocomplete';
import { componentArgs } from '../../../utilities';
import { Snapify } from '../../../utilities/snapify';
import Readme from '../Autocomplete/readme.md';
import type { AutocompleteController } from '@athoscommerce/snap-controller';
import { iconPaths } from '../../Atoms/Icon';
import { AutocompleteTermStore } from '@athoscommerce/snap-store-mobx';
import { UrlManager } from '@athoscommerce/snap-url-manager';
import type { AutocompleteRequestModelSearchSourceEnum } from '@athoscommerce/snapi-types';
import { useState } from 'preact/hooks';

export default {
	title: 'Organisms/Autocomplete',
	component: Autocomplete,
	parameters: {
		docs: {
			description: {
				component: Readme,
			},
		},
	},
	decorators: [
		(Story: any) => (
			<div
				style={{
					maxWidth: '1200px',
					position: 'relative',
				}}
			>
				<input
					type="text"
					id="searchInput"
					placeholder="try me!"
					autoComplete="off"
					style={{
						width: '100%',
						padding: '10px',
						boxSizing: 'border-box',
						border: '1px solid #ebebeb',
					}}
				/>
				<Story />
			</div>
		),
	],
	args: {
		onFacetOptionClick: fn(),
		onTermClick: fn(),
	},
	argTypes: {
		controller: {
			description: 'Autocomplete controller reference',
			type: { required: true },
			table: {
				type: {
					summary: 'Autocomplete controller object',
				},
			},
			control: false,
		},
		input: {
			description: 'input element reference',
			type: { required: true },
			table: {
				type: {
					summary: 'Element or String as CSS Selector',
				},
			},
			control: false,
		},
		width: {
			defaultValue: '100%',
			description: 'Change width of the component',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: '100%' },
			},
			control: { type: 'text' },
		},
		hideTerms: {
			defaultValue: false,
			description: 'prevent all terms from rendering (also applicable to trending and history terms)',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideHistory: {
			defaultValue: false,
			description: 'prevent historical terms and results from rendering',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideTrending: {
			defaultValue: false,
			description: 'prevent trending terms and results from rendering',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		retainHistory: {
			defaultValue: false,
			description: 'allow history terms to render even when there is a query in the input',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		retainTrending: {
			defaultValue: false,
			description: 'allow trending terms to render even when there is a query in the input',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideFacets: {
			defaultValue: false,
			description: 'prevent facets from rendering',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideContent: {
			defaultValue: false,
			description: 'prevent content area from rendering',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideBanners: {
			defaultValue: false,
			description: 'prevent merchandising banners from rendering (inline banners not affected)',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideLink: {
			defaultValue: false,
			description: 'prevent the "see n results for keyword" link from rendering (hideContent will also hide this)',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		horizontalTerms: {
			defaultValue: false,
			description: 'display terms horizontally, (not required if vertical prop is true)',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		vertical: {
			defaultValue: false,
			description: 'use a vertical (single column) layout',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		termsTitle: {
			defaultValue: '',
			description: 'Change terms header title',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: '' },
			},
			control: { type: 'text' },
		},
		trendingTitle: {
			defaultValue: 'Popular Searches',
			description: 'Change trending terms header title',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'Popular Searches' },
			},
			control: { type: 'text' },
		},
		historyTitle: {
			defaultValue: 'Previously Searched',
			description: 'Change historical terms header title',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'Previously Searched' },
			},
			control: { type: 'text' },
		},
		facetsTitle: {
			defaultValue: '',
			description: 'Change facets header title',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: '' },
			},
			control: { type: 'text' },
		},
		contentTitle: {
			defaultValue: '',
			description: 'Change content header title',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: '' },
			},
			control: { type: 'text' },
		},
		seeMoreButtonText: {
			description: 'Text to render in the see more button',
			table: {
				type: {
					summary: 'string | ((controller: AutocompleteController) => string)',
				},
				defaultValue: { summary: 'See ${pagination.totalResults} [filtered] result(s) for "${search.query.string}"' },
			},
			control: { type: 'text' },
		},
		seeMoreButtonIcon: {
			description: 'See more button Icon',
			table: {
				type: {
					summary: 'IconType | Partial<IconProps> | boolean',
				},
				defaultValue: { summary: 'angle-right' },
			},
			options: [...Object.keys(iconPaths)],
			control: {
				type: 'select',
			},
		},
		viewportMaxHeight: {
			defaultValue: false,
			description: 'Autocomplete fully visible in viewport',
			table: {
				type: {
					summary: 'boolean',
				},
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		termsSlot: {
			description: 'Slot for custom terms component',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		facetsSlot: {
			description: 'Slot for custom facets component',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		contentSlot: {
			description: 'Slot for custom content component',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		linkSlot: {
			description: 'Slot for custom "see n results for keyword" link component',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		resultsSlot: {
			description: 'Slot for custom results component & title.',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		resultComponent: {
			description: 'Slot for custom result component',
			table: {
				type: {
					summary: 'component',
				},
			},
		},
		noResultsSlot: {
			description: 'Slot for custom no-results component.',
			table: {
				type: {
					summary: 'component',
				},
			},
			control: false,
		},
		breakpoints: {
			description: 'Breakpoints options object',
			table: {
				type: {
					summary: 'object',
				},
				defaultValue: { summary: 'Breakpoint object' },
			},
			control: false,
		},
		bodyClassName: {
			description: 'Class name(s) added to the body element while the autocomplete is visible',
			table: {
				type: {
					summary: 'string',
				},
				defaultValue: { summary: 'ssAutocompleteOpen' },
			},
			control: { type: 'text' },
		},
		onFacetOptionClick: {
			description: 'Custom onClick event handler for facet options.',
			table: {
				type: {
					summary: 'function',
				},
			},
			control: false,
		},
		onTermClick: {
			description: 'Custom onClick event handler for Suggested & Trending Terms',
			table: {
				type: {
					summary: 'function',
				},
			},
			control: false,
		},
		...componentArgs,
	},
};

const snapInstance = Snapify.autocomplete({
	id: 'Autocomplete',
	selector: '#searchInput',
	globals: {
		siteId: 'atkzs2',
	},
	settings: {
		trending: {
			limit: 5,
		},
	},
});

export const Default = {
	render: (args: AutocompleteProps, { loaded: { controller } }: { loaded: { controller: AutocompleteController } }) => {
		// bind after input exists
		const [termState, setTermState] = useState('');

		const mockTerms: AutocompleteTermStore = [
			{
				active: termState === 'dress',
				preview: () => setTermState('dress'),
				value: 'dress',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
			{
				active: termState === 'shirt',
				preview: () => setTermState('shirt'),
				value: 'shirt',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
			{
				active: termState === 'shoes',
				preview: () => setTermState('shoes'),
				value: 'shoes',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
			{
				active: termState === 'hat',
				preview: () => setTermState('hat'),
				value: 'hat',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
			{
				active: termState === 'pants',
				preview: () => setTermState('pants'),
				value: 'pants',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
			{
				active: termState === 'socks',
				preview: () => setTermState('socks'),
				value: 'socks',
				type: 'suggested' as AutocompleteRequestModelSearchSourceEnum,
				url: {
					href: '#',
				} as UrlManager,
			},
		];

		controller.store.history = mockTerms;

		setTimeout(() => {
			controller.bind();
		});
		return <Autocomplete {...args} controller={controller} input={controller?.config.selector} />;
	},

	loaders: [
		async () => ({
			controller: await snapInstance,
		}),
	],
};
