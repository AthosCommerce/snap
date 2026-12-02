import { h } from 'preact';

import { componentArgs } from '../../../utilities';
import { Snapify } from '../../../utilities/snapify';

import Readme from './readme.md';
import type { SearchController } from '@athoscommerce/snap-controller';
import { SearchHeader, SearchHeaderProps } from './SearchHeader';

export default {
	title: 'Atoms/SearchHeader',
	component: SearchHeader,
	parameters: {
		docs: {
			description: {
				component: Readme,
			},
		},
		actions: {
			disabled: true,
		},
	},
	decorators: [(Story: any) => <Story />],
	argTypes: {
		controller: {
			description: 'Search Controller reference',
			type: { required: false },
			table: {
				type: {
					summary: 'Search controller object',
				},
			},
			control: false,
		},
		query: {
			description: 'Search Query Store reference',
			type: { required: false },
			table: {
				type: {
					summary: 'Search Query Store object',
				},
			},
			control: false,
		},
		pagination: {
			description: 'Search Pagination Store reference',
			type: { required: false },
			table: {
				type: {
					summary: 'Search Pagination Store object',
				},
			},
			control: false,
		},
		merchandising: {
			description: 'Search Merchandising Store reference',
			type: { required: false },
			table: {
				type: {
					summary: 'Search Merchandising Store object',
				},
			},
			control: false,
		},
		titleText: {
			description: 'Search Title Text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
				defaultValue: {
					summary: 'Search result(s) for "<span class="ss__search-header__results-query">{query}</span>"',
				},
			},
			control: { type: 'text' },
		},
		subtitleText: {
			description: 'Search Subtitle Text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
			},
			control: { type: 'text' },
		},
		correctedQueryText: {
			description: 'Original query redirect text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
				defaultValue: {
					summary:
						'No results found for "<em>${search?.originalQuery?.string}</em>", showing results for "<em>${search?.query?.string}</em>" instead.',
				},
			},
			control: { type: 'text' },
		},
		noResultsText: {
			description: 'no results found text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
				defaultValue: { summary: '<span>No results for "<span class="ss__search-header__results-query">{query}</span>" found.</span>' },
			},
			control: { type: 'text' },
		},
		didYouMeanText: {
			description: '"Did you mean" text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
				defaultValue: { summary: 'Did you mean <a href=${search?.didYouMean?.url.href}>${search?.didYouMean?.string}</a>?' },
			},
			control: { type: 'text' },
		},
		expandedSearchText: {
			description: 'Expanded search text',
			table: {
				type: {
					summary: 'string | ((data: { pagination, search }) => string)',
				},
				category: 'Templates Legal',
				defaultValue: {
					summary:
						'We couldn\'t find an exact match for "<span class="ss__search-header__results-query">${search?.query?.string}</span>", but here\'s something similar:',
				},
			},
			control: { type: 'text' },
		},
		hideTitleText: {
			description: 'Hide title title',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideSubtitleText: {
			description: 'Hide subtitle',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideCorrectedQueryText: {
			description: 'Hide CorrectedQuery Text',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideExpandedSearchText: {
			description: 'Hide Expanded Search Text',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideNoResultsText: {
			description: 'Hide No Results Text',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		hideDidYouMeanText: {
			description: 'Hide Did You Mean Text',
			table: {
				type: {
					summary: 'boolean',
				},
				category: 'Templates Legal',
				defaultValue: { summary: false },
			},
			control: { type: 'boolean' },
		},
		titleTag: {
			description: 'Heading element used for every title variant (results, expanded search, no results, landing page)',
			table: {
				type: {
					summary: "'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'",
				},
				category: 'Templates Legal',
				defaultValue: { summary: 'h3' },
			},
			options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
			control: { type: 'select' },
		},
		...componentArgs,
	},
};

const snapInstance = Snapify.search({ id: 'SearchHeader', globals: { siteId: 'atkzs2', search: { query: { string: 'dress' } } } });

export const Default = {
	render: (args: SearchHeaderProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		return <SearchHeader {...args} controller={controller} />;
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

const NoResultsSnapInstance = Snapify.search({
	id: 'SearchHeader-noResults',
	globals: { siteId: 'atkzs2', search: { query: { string: 'pokemon' } } },
});

export const NoResults = {
	render: (args: SearchHeaderProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		return <SearchHeader {...args} controller={controller} />;
	},

	loaders: [
		async () => {
			await NoResultsSnapInstance.search();
			return {
				controller: NoResultsSnapInstance,
			};
		},
	],
};

const correctedSnapInstance = Snapify.search({
	id: 'SearchHeader-correctedResults',
	globals: { siteId: 'atkzs2', search: { query: { string: 'drezz' } } },
});

export const CorrectedResults = {
	render: (args: SearchHeaderProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		return <SearchHeader {...args} controller={controller} />;
	},

	loaders: [
		async () => {
			await correctedSnapInstance.search();
			return {
				controller: correctedSnapInstance,
			};
		},
	],
};

const dymSnapInstance = Snapify.search({
	id: 'SearchHeader-dymResults',
	globals: { siteId: 'atkzs2', search: { query: { string: 'dnfarwts' } } },
});

export const DidYouMeanResults = {
	render: (args: SearchHeaderProps, { loaded: { controller } }: { loaded: { controller: SearchController } }) => {
		return <SearchHeader {...args} controller={controller} />;
	},

	loaders: [
		async () => {
			dymSnapInstance.on('afterSearch', ({ response }: any) => {
				response.search.search.query = 'redd dress';
				response.search.search.didYouMean = 'red dress';
			});
			await dymSnapInstance.search();
			return {
				controller: dymSnapInstance,
			};
		},
	],
};
