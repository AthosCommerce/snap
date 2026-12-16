import type { UrlManager } from '@athoscommerce/snap-url-manager';
import type { RecommendRequestModel } from '@athoscommerce/snap-client';
import type { Tracker } from '@athoscommerce/snap-tracker';

import type { QuickviewConfig } from './QuickView/QuickviewStore';
import type {
	SearchResponseModelFacetValueAllOfValues,
	AutocompleteRequestModel,
	SearchRequestModel,
	MetaResponseModelBadgeTag,
	SearchResponseModelResultBadges,
} from '@athoscommerce/snapi-types';

export type BeaconSettings = {
	enabled: boolean;
};

// Abstract
export type StoreConfig = {
	id: string;
	beacon?: BeaconSettings;
	asyncState?: {
		product?: {
			price?: boolean;
		};
	};
	[any: string]: unknown;
};

export type SearchStoreConfigSettings = {
	redirects?: {
		merchandising?: boolean;
		singleResult?: boolean;
	};
	facets?: FacetStoreConfig & {
		fields?: {
			[field: string]: FacetStoreConfig;
		};
	};
	filters?: FilterStoreConfig & {
		fields?: {
			[field: string]: FilterStoreConfig;
		};
	};
	infinite?: {
		enabled?: boolean;
		backfill?: number;
	};
	restorePosition?: {
		enabled: boolean;
		onPageShow?: boolean;
	};
	variants?: VariantConfig;
	history?: {
		url?: string;
		max?: number;
	};
	pagination?: {
		pageSizeOptions?: {
			label: string;
			value: number;
		}[];
	};
	quickview?: QuickviewConfig;
};

export type VariantConfigFilterTypes = 'first' | 'unaltered';

export type VariantConfig = {
	realtime?: {
		enabled: boolean;
		filters?: VariantConfigFilterTypes[];
	};
	options?: {
		[optionField: string]: VariantOptionConfig;
	};
	showDisabledSelectionValues?: boolean;
	autoSelect?: boolean;
};

export type VariantOptionConfig = {
	label?: string;
	preSelected?: string[];
	thumbnailBackgroundImages?: boolean;
	mappings?: VariantOptionConfigMappings;
};

export type VariantOptionConfigMappings = {
	[optionValue: string]: {
		label?: string;
		background?: string;
		backgroundImageUrl?: string;
	};
};

// Search Config
export type SearchStoreConfig = StoreConfig & {
	globals?: Partial<SearchRequestModel>;
	settings?: SearchStoreConfigSettings;
};

export type FilterStoreConfig = {
	rangeFormatValue?: string;
	hierarchy?: {
		enabled?: boolean;
		displayDelimiter?: string;
		showFullPath?: boolean;
	};
};

export type FacetStoreConfig = {
	trim?: boolean;
	pinFiltered?: boolean;
	storeRange?: boolean;
	autoOpenActive?: boolean;
};

// Finder Config
export type FinderStoreConfig = StoreConfig & {
	globals?: any;
	url?: string;
	fields: FinderFieldConfig[];
	persist?: {
		enabled: boolean;
		lockSelections?: boolean;
		expiration?: number;
	};
};

export type FinderFieldConfig = {
	field: string;
	label?: string;
	levels?: string[];
};

export type AutocompleteStoreConfigSettings = {
	initializeFromUrl?: boolean;
	syncInputs?: boolean;
	serializeForm?: boolean;
	disableClickOutside?: boolean;
	facets?: FacetStoreConfig & {
		fields?: {
			[field: string]: FacetStoreConfig;
		};
	};
	trending?: {
		enabled?: boolean;
		limit?: number;
		showResults?: boolean;
	};
	variants?: VariantConfig;
	history?: {
		enabled?: boolean;
		limit?: number;
		showResults?: boolean;
		max?: number;
		url?: string;
	};
	redirects?: {
		merchandising?: boolean;
		singleResult?: boolean;
	};
	bind?: {
		input?: boolean;
		submit?: boolean;
	};
	// ignores submits while true - managed by Snap Templates so that only the active autocomplete tab submits
	disableSubmit?: boolean;
	quickview?: QuickviewConfig;
};

// Autocomplete config
export type AutocompleteStoreConfig = StoreConfig & {
	globals?: Partial<AutocompleteRequestModel>;
	selector: string;
	action?: string;
	settings?: AutocompleteStoreConfigSettings;
};

// Recommendation config
export type RecommendationStoreConfig = StoreConfig & {
	globals?: Partial<RecommendRequestModel>;
	tag: string;
	branch?: string;
	realtime?: boolean;
	batched?: boolean;
	order?: number;
	batchId?: number;
	settings?: {
		variants?: VariantConfig;
		searchOnPageShow?: boolean;
		quickview?: QuickviewConfig;
	};
};

export type StoreConfigs = SearchStoreConfig | AutocompleteStoreConfig | FinderStoreConfig | RecommendationStoreConfig;

export type QuickviewStoreConfig = StoreConfig & {
	settings?: QuickviewConfig;
};

// One product field to display as a label / value row — the shape consumed by the
// ProductDetailTable component's and the quickview config's `displayFields`.
export type DisplayFieldConfig = {
	// Explicit dot-path (e.g. `attributes.brand`) or bare field key resolved via `mappings.core` then `attributes`.
	field: string;
	// Display label (falls back to the raw field key; the quickview modal falls back to
	// `meta.facets[field].label` first).
	label?: string;
	// How to render the resolved value: `price` → Price, `rating` → Rating, `image` → Image,
	// `html` → rich HTML, `text` (default) → plain text.
	type?: 'price' | 'image' | 'html' | 'rating' | 'text';
};

export type StoreServices = {
	urlManager: UrlManager;
	tracker?: Tracker;
};

export enum ErrorType {
	WARNING = 'warning',
	INFO = 'info',
	ERROR = 'error',
}

export type SelectedSelection = {
	selected: string;
	data: SearchResponseModelFacetValueAllOfValues[];
	facet: any;
};

export type ResultBadge = MetaResponseModelBadgeTag & SearchResponseModelResultBadges;
