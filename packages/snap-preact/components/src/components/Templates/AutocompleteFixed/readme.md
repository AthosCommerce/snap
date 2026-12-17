# AutocompleteFixed

Renders an autocomplete popup that binds to an `<input>` element.

The AutocompleteFixed component is very similar to the Autocomplete component in functionality, however the main difference is that the AutocompleteFixed components layout is determined by the layout prop, which specifies what child components render and where.

## Components Used
- autocompleteLayout
- SearchInput
- Modal
- Overlay

## Usage

### input
The required `input` prop expects either:

- a string CSS selector that targets `<input>` element(s) to bind to

- an `<input>` element to bind to

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} />
```

### controller
The required `controller` prop specifies a reference to the autocomplete controller.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} />
```

### layout
The `layout` prop is used to specify which child components render and where. It accepts either a **prebuilt layout string** or an **array of module names**.

#### Prebuilt Layouts

Instead of constructing a custom module array, you can pass one of the following string values:

| Prebuilt | Expands To | Description |
|---|---|---|
| `'terms'` | `[['termsList'], ['no-results'], ['_', 'button.see-more']]` | Terms list only — no product results grid |
| `'mobile'` | `[['termsList'], ['content'], ['_', 'button.see-more']]` | Compact view with terms and a small results section |
| `'tablet'` | `[['c1', 'c3']]` | Two-column layout (terms + results, no facets) |
| `'desktop'` | `[['c1', 'c2', 'c3']]` | Full three-column layout (terms, facets, results) |

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} layout={'terms'} />
```

#### Custom Layout Arrays

For full control, pass a 2-D array of module names. The order of these module names determines the order in which they will be rendered. Additionally you can pass arrays of modules to the array to specify new rows in the display.

There are also a few special module names - `c1`, `c2`, `c3`, `c4`, & `_` 

All of the `cx` modules represent Columns which also have their own layout array by default, and can be overwritten via their own layout props. IE - `c1` module can be overwritten via the `column1` prop. 

The `_` module is used as a separator module to center|left|right justify the other elements in the layout.

available modules to use in the layout are 

`c1`, `c2`, `c3`, `c4`, `termsList`, `terms.history`, `terms.trending`, `terms.suggestions`, `facets`, `facetsHorizontal`, `button.see-more`, `content`, `no-results`, `tabSelection`, `searchInput`, `_`, `banner.left`, `banner.banner`, `banner.footer`, `banner.header`

The `searchInput` module positions the rendered search input (see `renderInput` below).

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} layout={[['c1','c2','c3']]}/>
```

### column1
The `column1` prop specifies the layout to render in the `c1` module. Takes an object with the following properties, 

`width` which specifies how wide the column should be. This can be a string - `150px` or `auto`. If set to auto, the column will automatically grow and shrink based on its surroundings. 

`layout` which specifies an array of modules to render in the column. Defaults to `['termsList']`. All layout modules are available to use with the exception of the `cx` modules. Additional arrays for new rows are also supported.

`alignContent` (optional) which sets the CSS `align-content` of the column. Available values are `center`, `flex-start`, `flex-end` & `space-between`.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} column1={{
    width: '150px',
    layout: ['terms.history', 'terms.trending']
}}/>
```

### column2
The `column2` prop specifies a layout array to render in the `c2` module. Takes an object with the following properties, 

`width` which specifies how wide the column should be. This can be a string - `150px` or `auto`. If set to auto, the column will automatically grow and shrink based on its surroundings. 

`layout` which specifies an array of modules to render in the column. Defaults to `['facets']`. All layout modules are available to use with the exception of the `cx` modules. Additional arrays for new rows are also supported.

`alignContent` (optional) which sets the CSS `align-content` of the column. Available values are `center`, `flex-start`, `flex-end` & `space-between`.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} column2={{
    width: '150px',
    layout: ['facets']
}}/>
```

### column3
The `column3` prop specifies a layout array to render in the `c3` module. Takes an object with the following properties, 

`width` which specifies how wide the column should be. This can be a string - `150px` or `auto`. If set to auto, the column will automatically grow and shrink based on its surroundings. 

`layout` which specifies an array of modules to render in the column. Defaults to `[['tabSelection'], ['content'], ['_', 'button.see-more']]`. All layout modules are available to use with the exception of the `cx` modules. Additional arrays for new rows are also supported.

`alignContent` (optional) which sets the CSS `align-content` of the column. Available values are `center`, `flex-start`, `flex-end` & `space-between`. Defaults to `space-between`.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} column3={{
    width: '150px',
    layout: [['content'], ['_', 'button.see-more', '_']]
}}/>
```

### column4
The `column4` prop specifies a layout array to render in the `c4` module. Takes an object with the following properties, 

`width` which specifies how wide the column should be. This can be a string - `150px` or `auto`. If set to auto, the column will automatically grow and shrink based on its surroundings. 

`layout` which specifies an array of modules to render in the column. All layout modules are available to use with the exception of the `cx` modules. Additional arrays for new rows are also supported.

`alignContent` (optional) which sets the CSS `align-content` of the column. Available values are `center`, `flex-start`, `flex-end` & `space-between`.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} column4={{
width: '150px',
layout: ['facets']
}}/>
```

### offset
The `offset` prop accepts an object to fine-tune the position of the autocomplete modal. It can include `top`, `left`, and `width` properties, each specified as numbers representing pixel adjustments.

```tsx
const offset = {
    top: 10,
	left: 15,
	width: 500,
}
<AutocompleteFixed controller={controller} input={'#searchInput'} offset={offset} />
```

### buttonSelector
The `buttonSelector` prop defines a CSS selector for the element that triggers the Modal to open. By default, it uses the selector provided in the `input` prop.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} buttonSelector={".openSearchButton"} />
```

### overlayColor
The `overlayColor` prop specifies the color of the overlay.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} overlayColor={'rgba(0,0,0,0.8)'} />
```

### renderInput
The `renderInput` prop specifies whether the Search Input should be rendered. 

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} renderInput={false} />
```

#### Positioning the search input
By default the rendered search input sits above the layout. Add the `searchInput` module to the `layout` prop (or to one of the column layouts) to render the input at that position instead. The layout stays rendered while the component is open so the input is never lost, while the other modules (except `_` spacers) still only render once the input is focused and there are terms to show or a search has loaded. `renderInput={false}` disables the rendered input in both cases.

Leaving `c2` out of the layout also drops the left merchandising banner that the facets column renders, so this example places `banner.left` in the first column.

```tsx
<AutocompleteFixed
	controller={controller}
	input={'#searchInput'}
	layout={[['c1', 'c3']]}
	column1={{ width: '300px', layout: [['searchInput'], ['termsList'], ['banner.left']] }}
	column3={{ width: 'auto', layout: [['content'], ['_', 'button.see-more']] }}
/>
```

### width
The `width` prop specifies a width for the overall component. The default value is '100%'.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} width="800px" />
```

### excludeBanners
The `excludeBanners` prop specifies if the Autocomplete should automatically include banners. 

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} excludeBanners={true} />
```

### facetsTitle
The `facetsTitle` prop will display the given text above the facets area.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} facetsTitle={'Facets'} />
```

### contentTitle
The `contentTitle` prop will display the given text above the content area.

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} contentTitle={'Search Results'} />
```

### viewportMaxHeight
The `viewportMaxHeight` prop will restrict autocomplete from overflowing the viewport. The max height of autocomplete will always be visible in the viewport. 

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} viewportMaxHeight={true} />
```

### resultComponent
The `resultComponent` prop specifies a custom result component to render.

```tsx
const CustomResult = ({ controller, result, theme }) => {
	return <div>{result.mappings.core?.name}</div>
};

<AutocompleteFixed controller={controller} input={'#searchInput'} resultComponent={CustomResult} />
```

### templates
The `templates` prop configures recommendations that render in the content area when a search has no results. It is only used in Snap Templates. `templates.recommendation.enabled` defaults to `true` (and is always `false` when `layout` is `'terms'`). The optional `component` (`'Recommendation'` or `'RecommendationGrid'`, defaults to `'RecommendationGrid'`) and `resultComponent` (defaults to `'Result'`) name the template components to use, and `config` is merged into the recommendation controller config (defaults to the `'no-results'` tag).

```tsx
<AutocompleteFixed controller={controller} input={'#searchInput'} templates={{ recommendation: { enabled: true, component: 'Recommendation', config: { tag: 'no-results' } } }} />
```

## Body Class

While it is open, `AutocompleteFixed` adds the `ssAutocompleteOpen` class to the page's `body` element, and removes it on close. Site CSS can use it to react, for example `body.ssAutocompleteOpen .site-header { z-index: 1; }`.

The class is the `bodyClassName` of the `Modal` this component renders. See the [Modal readme](https://github.com/athoscommerce/snap/blob/main/packages/snap-preact/components/src/components/Molecules/Modal/readme.md) for how the class behaves and how to change it.

## Lang

The `lang` prop is forwarded to `AutocompleteLayout` and allows you to override its translatable text strings. All lang entries support a `value` (static string or function) and `attributes` (e.g. `aria-label`).

| Lang Key | Description | Data Provided |
|---|---|---|
| `facetsTitle` | Facets section title | `controller` (AutocompleteController) |
| `contentTitle` | Content/results section title | `controller` (AutocompleteController) |
| `closeButton` | Close button text | `controller` (AutocompleteController) |
| `noResultsText` | No results message | `controller` (AutocompleteController) |
| `seeMoreButton` | See more results button text | `controller` (AutocompleteController) |
