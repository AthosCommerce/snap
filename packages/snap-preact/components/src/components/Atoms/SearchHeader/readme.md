# Search Header

Will render a series of heading elements to build a search header. Depending on current store data, it may show verbiage for the search title, corrected and original search query, no results title, or even a landing page title from the merchandising store.

## Usage

### controller
The `controller` prop specifies a reference to the search controller.

```tsx
<SearchHeader controller={controller} />
```

### Store Props
Alternatively to using the `controller` prop, you can pass each of the required stores individually as props. The `query` prop specifies a reference to the SearchQueryStore, the `pagination` prop specifies a reference to the SearchPaginationStore, and the `merchandising` prop specifies a reference to the SearchMerchandisingStore. 

```tsx
<SearchHeader query={SearchQueryStore} pagination={SearchPaginationStore} merchandising={SearchMerchandisingStore} />
```

### titleText
The `titleText` prop specifies the text to render in the title. This can be either a string, or a function that returns a string, functions are passed the pagination and query store for reference to build out custom text.

```tsx
<SearchHeader controller={controller} titleText={'Search Results'}/>
```

### subtitleText
The `subtitleText` prop specifies an optional subtitle to render under the the rest of the headings. This can be either a string, or a function that returns a string, functions are passed the pagination and query store for reference to build out custom text.

```tsx
<SearchHeader controller={controller} subtitleText={'Narrow your search!'} />
```

### correctedQueryText
The `correctedQueryText` prop specifies the text to show when there is an originalQuery. This can be either a string, or a function that returns a string, functions are passed the pagination and query store for reference to build out custom text.

```tsx
const getCorrected = (data) => {
	const { pagination, search } = data;
	return `<div class="ss__search-header__corrected">No results found for "<em>${search?.originalQuery?.string}</em>", showing results for "<em>${search?.query?.string}</em>" instead.</div>`
}
<SearchHeader controller={controller} correctedQueryText={getCorrected} />
```

### noResultsText
The `noResultsText` prop specifies the text to show when the totalResults count is 0. This can be either a string, or a function that returns a string, functions are passed the pagination and query store for reference to build out custom text.

```tsx
<SearchHeader controller={controller} noResultsText={'No Results Found, Please try another term'} />
```


### didYouMeanText
The `didYouMeanText` prop specifies the text to show when there is a "didYouMean" query. This can be either a string, or a function that returns a string, functions are passed the pagination and query store for reference to build out custom text.

```tsx
const getDym = (data) => {
	const { search } = data;
	return `<div class="ss__search-header__dym">Sorry, but did you mean "<em><a href=${search?.didYouMean?.url.href}>${search?.didYouMean?.string}</a></em>"</div>`
}
<SearchHeader controller={controller} didYouMeanText={getDym} />
```

### expandedSearchText
The `expandedSearchText` prop specifies the text to show when the search matchType equals 'expanded'.
```tsx
<SearchHeader controller={controller} expandedSearchText={"We couldn't find an exact match for that, but heres something similar:"} />
```

### hideTitleText
The `hideTitleText` prop hides the title text.

```tsx
<SearchHeader controller={controller} hideTitleText={true} />
```

### hideSubtitleText
The `hideSubtitleText` prop hides the subtitle text.

```tsx
<SearchHeader controller={controller} hideSubtitleText={true} />
```

### hideCorrectedQueryText
The `hideCorrectedQueryText` prop hides the corrected query text.

```tsx
<SearchHeader controller={controller} hideCorrectedQueryText={true} />
```

### hideNoResultsText
The `hideNoResultsText` prop hides the no results text.

```tsx
<SearchHeader controller={controller} hideNoResultsText={true} />
```

### hideDidYouMeanText
The `hideDidYouMeanText` prop hides did you mean text.

```tsx
<SearchHeader controller={controller} hideDidYouMeanText={true} />
```

### hideExpandedSearchText
The `hideExpandedSearchText` prop hides the expanded search text.

```tsx
<SearchHeader controller={controller} hideExpandedSearchText={true} />
```

### titleTag
The `titleTag` prop sets the heading element used for the title. It applies to every title variant: search results, expanded search, no results and the landing page title. The default is `h3`. Supported values are `h1`, `h2`, `h3` and `h4`. Subtitles (the subtitle, corrected query and "did you mean" text) always render as `h5`, one level or more below the title.

Use this when the search header is the page's main heading, for example to render it as an `h1` for SEO:

```tsx
<SearchHeader controller={controller} titleTag={'h1'} />
```

In a Snap Templates config, set it with a theme override:

```ts
theme: {
	extends: 'pike',
	overrides: {
		default: {
			searchHeader: {
				titleTag: 'h1',
			},
		},
	},
},
```

## Lang

The `lang` prop allows you to override translatable text strings used by the SearchHeader component. All lang entries support a `value` (static string or function) and `attributes` (e.g. `aria-label`).

| Lang Key | Description | Data Provided |
|---|---|---|
| `titleText` | The main search heading text | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |
| `correctedQueryText` | Text shown when query was auto-corrected | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |
| `noResultsText` | Text shown when no results are found | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |
| `didYouMeanText` | "Did you mean" suggestion text | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |
| `expandedSearchText` | Text shown when search was expanded | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |
| `subtitleText` | Optional subtitle text | `pagination` (SearchPaginationStore), `search` (SearchQueryStore) |

### Example

```tsx
<SearchHeader
	controller={controller}
	lang={{
		titleText: {
			value: (data) => `Results for "${data.search?.query?.string}"`,
		},
		noResultsText: {
			value: (data) => `No results found for "${data.search?.query?.string}"`,
		},
	}}
/>
```
