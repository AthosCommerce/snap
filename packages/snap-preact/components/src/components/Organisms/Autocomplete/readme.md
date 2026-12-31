# Autocomplete

Renders an autocomplete popup that binds to an `<input>` element.

The autocomplete layout renders terms, facets, banners, and results.

## Components Used
- Facets
- Banner
- Results
- Icon

## Usage
```tsx
import { Autocomplete } from '@athoscommerce/snap-preact/components';
```

### input
The required `input` prop expects either:

- a string CSS selector that targets `<input>` element(s) to bind to

- an `<input>` element to bind to

```tsx
<Autocomplete controller={controller} input={'#searchInput'} />
```

### controller
The required `controller` prop specifies a reference to the autocomplete controller.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} />
```

### width
The `width` prop specifies a width for the overall component. The default value is '100%'.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} width="800px" />
```

### horizontalTerms
The `horizontalTerms` prop will alter autocomplete's CSS to display terms horizontally.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} horizontalTerms={true} />
```

### vertical
The `vertical` prop will alter autocomplete's CSS to display in a vertical layout.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} vertical={true} />
```

### termsTitle
The `termsTitle` prop will display the given text above the autocomplete terms area. The default value is blank and does not affect the trending terms title `trendingTitle`.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} termsTitle={'Terms'} />
```

### trendingTitle
The `trendingTitle` prop will display the given text above the autocomplete terms area when trending terms are displayed. The default value is 'Popular Searches' and does not affect non-trending terms title `termsTitle`. Also requires `controller.config.settings.trending.limit` to be configured)

```tsx
<Autocomplete controller={controller} input={'#searchInput'} trendingTitle={'Trending'} />
```

### historyTitle
The `historyTitle` prop will display the given text above the autocomplete historical terms area when historical terms are displayed. The default value is 'Previously Searched' and does not affect trending/non-trending terms title `termsTitle` & `trendingTitle`. Also requires `controller.config.settings.history.limit` to be configured.)

```tsx
<Autocomplete controller={controller} input={'#searchInput'} historyTitle={'History'} />
```

### facetsTitle
The `facetsTitle` prop will display the given text above the autocomplete facets area. (default is blank)

```tsx
<Autocomplete controller={controller} input={'#searchInput'} facetsTitle={'Filter By'} />
```

### contentTitle
The `contentTitle` prop will display the given text above the autocomplete content area. (default is blank)

```tsx
<Autocomplete controller={controller} input={'#searchInput'} contentTitle={'Results'} />
```

### seeMoreButtonIcon
The `seeMoreButtonIcon` prop will display the given icon in the see more button.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} seeMoreButtonIcon={'angle-right'} />
```

### seeMoreButtonText
The `seeMoreButtonText` prop will display the given text in the see more button. It can also take a function returning a string. The function is passed the Autocomplete controller. 

```tsx
<Autocomplete controller={controller} input={'#searchInput'} seeMoreButtonText={'See More!'} />
```

The `seeMoreButtonText` prop can also take a function returning a string. The function is pased the Autocomplete controller. 

```tsx

const seeMoreButtonText = (controller) => {
    const { pagination, filters, search } = controller.store;

    return `See ${pagination.totalResults} ${filters.length > 0 ? 'filtered' : ''} result${pagination.totalResults == 1 ? '' : 's'} for "${search.query?.string}"`;
}

<Autocomplete controller={controller} input={'#searchInput'} seeMoreButtonText={seeMoreButtonText} />
```

### viewportMaxHeight
The `viewportMaxHeight` prop will restrict autocomplete from overflowing the viewport. The max height of autocomplete will always be visible in the viewport. 

```tsx
<Autocomplete controller={controller} input={'#searchInput'} viewportMaxHeight={true} />
```

### termsSlot
The `termsSlot` prop accepts a custom JSX element to render instead of the default terms section. This will also replace the trending terms.

The following props are available to be used within your custom component: `terms`, `trending`, `termsTitle`, `trendingTitle`, `showTrending`, `history`, `historyTitle`, `valueProps`, `emIfy`, `onTermClick`, `controller`, `treePath`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} termsSlot={<CustomTermsComponent />} />
```

### facetsSlot
The `facetsSlot` prop accepts a custom JSX element to render instead of the default facets section. 

The following props are available to be used within your custom component: `facets`, `merchandising`, `facetsTitle`, `hideBanners`, `controller`, `valueProps`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} facetsSlot={<CustomFacetsComponent />} />
```

### contentSlot
The `contentSlot` prop accepts a custom JSX element to render instead of the default content section. 

The following props are available to be used within your custom component: `results`, `merchandising`, `search`, `pagination`, `filters`, `controller`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} contentSlot={<CustomContentComponent />} />
```

### resultsSlot
The `resultsSlot` prop accepts a custom JSX element to render instead of the default results section. 

The following props are available to be used within your custom component: `results`, `contentTitle`, `controller`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} resultsSlot={<CustomResultsComponent />} />
```

### resultComponent
The `resultComponent` prop specifies a custom result component to render.

```tsx

const CustomResult = ({
	controller 
	result
	theme
}) => {
	return <div>{result.mappings.core?.name}</div>
}

<Autocomplete controller={controller} input={'#searchInput'} resultComponent={CustomResult} />
```

### noResultsSlot
The `noResultsSlot` prop accepts a custom JSX element to render instead of the default no results section. 

The following props are available to be used within your custom component: `search`, `pagination`, `controller`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} noResultsSlot={<CustomNoResultsComponent />} />
```

### linkSlot
The `linkSlot` prop accepts a custom JSX element to render instead of the default "see n results for keyword" link section. 

The following props are available to be used within your custom component: `search`, `results`, `pagination`, `filters`, `controller`

```tsx
<Autocomplete controller={controller} input={'#searchInput'} linkSlot={<CustomLinkComponent />} />
```

### hideFacets
The `hideFacets` prop specifies if the facets within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideFacets={true} />
```

### hideTerms
The `hideTerms` prop specifies if the terms section within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideTerms={true} />
```

### hideHistory
The `hideHistory` prop specifies if the historical terms and results within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideHistory={true} />
```

### hideTrending
The `hideTrending` prop specifies if the trending terms and results within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideTrending={true} />
```

### hideContent
The `hideContent` prop specifies if the content area within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideContent={true} />
```

### hideBanners
The `hideBanners` prop specifies if the banners within autocomplete should be rendered. (inline banners not affected)

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideBanners={true} />
```

### hideLink
The `hideLink` prop specifies if the "see n results for keyword" text within autocomplete should be rendered.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} hideLink={true} />
```

### retainTrending
The `retainTrending` prop specifies if the trending terms within autocomplete should be rendered when there is a query.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} retainTrending={true} />
```

### retainHistory
The `retainHistory` prop specifies if the historical terms within autocomplete should be rendered when there is a query. 

```tsx
<Autocomplete controller={controller} input={'#searchInput'} retainHistory={true} />
```

### breakpoints
The `breakpoints` prop contains a breakpoints object that is passed to the `<Results />` sub-component.
When the viewport is between the Object's key value, those props will be merged with any exisiting Autocomplete component props.

Default Autocomplete `breakpoints` object:

```js
const breakpoints = {
    0: {
        columns: 2,
        rows: 1,
        hideFacets: true,
        vertical: true,
        hideHistory: true,
        hideTrending: true,
    },
    540: {
        columns: 3,
        rows: 1,
        vertical: true,
        hideHistory: true,
        hideTrending: true,
    },
    768: {
        columns: 2,
        rows: 3,
    },
};
```

See `<Results />` component documentation for further details.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} breakpoints={breakpoints} />
```


### bodyClassName
The `bodyClassName` prop specifies the class added to the page's `body` element while the autocomplete is visible, and removed when it closes or unmounts. Site CSS can use it to react to the open autocomplete, for example to hide the site's own search suggestions. Defaults to `ssAutocompleteOpen`. Like `className`, it can hold several class names separated by spaces. Other classes on `body` are left alone, and a class that was already on `body` stays there. If several open components use the same class, it stays until the last one closes. Pass an empty string to add no class.

```tsx
<Autocomplete controller={controller} input={'#searchInput'} bodyClassName={'myAutocompleteOpen'} />
```

### onFacetOptionClick
The `onFacetOptionClick` prop contains a custom onClick event handler for facet options. Function is passed the click event. 


```js
const CustomOnClickFunc = (e) => {
    console.log('You Clicked a Facet Option!' , e)
};
```

```tsx
<Autocomplete controller={controller} input={'#searchInput'} onFacetOptionClick={CustomOnClickFunc} />
```

### onTermClick
The `onTermClick` prop contains a custom onClick event handler for Suggested & Trending Terms. Function is passed the click event. 


```js
const customOnClickFunc = (e) => {
    console.log('You Clicked a term!' , e)
};
```

```tsx
<Autocomplete controller={controller} input={'#searchInput'} onTermClick={customOnClickFunc} />
```
## Lang

The `lang` prop allows you to override translatable text strings used by the Autocomplete component. All lang entries support a `value` (static string or function) and `attributes` (e.g. `aria-label`).

| Lang Key | Description | Data Provided |
|---|---|---|
| `termsTitle` | Suggestion terms section title | `controller` (AutocompleteController) |
| `trendingTitle` | Trending terms section title | `controller` (AutocompleteController) |
| `historyTitle` | Search history section title | `controller` (AutocompleteController) |
| `facetsTitle` | Facets section title | `controller` (AutocompleteController) |
| `contentTitle` | Content/results section title | `controller` (AutocompleteController) |
| `closeButton` | Close button text | `controller` (AutocompleteController) |
| `trendingTerm` | Individual trending term text/attributes | `controller` (AutocompleteController), `term` (Term), `index` (number) |
| `suggestionsTerm` | Individual suggestion term text/attributes | `controller` (AutocompleteController), `term` (Term), `index` (number) |
| `historyTerm` | Individual history term text/attributes | `controller` (AutocompleteController), `term` (Term), `index` (number) |
| `noResultsText` | No results message | `controller` (AutocompleteController) |
| `seeMoreButton` | See more results button text | `controller` (AutocompleteController) |

### Example

```tsx
<Autocomplete
	controller={controller}
	input={'#searchInput'}
	lang={{
		termsTitle: {
			value: 'Suggestions',
		},
		trendingTitle: {
			value: 'Popular Searches',
		},
		historyTitle: {
			value: 'Recent Searches',
		},
		closeButton: {
			value: 'Close',
			attributes: {
				'aria-label': 'close autocomplete',
			},
		},
		noResultsText: {
			value: (data) => `<p>No results found for "${data.controller?.store?.search?.query?.string}".</p>`,
		},
		seeMoreButton: {
			value: (data) => `See all ${data.controller?.store?.pagination.totalResults} results`,
		},
	}}
/>
```
