# Result

Renders a single product card. 

## Sub-components
- OverlayBadge
- CalloutBadge
- Rating
- Button
- Icon
- VariantSelection
- Price
- Image

## Usage
```tsx
import { Result } from '@athoscommerce/snap-preact/components';
```

### result
The required `result` prop specifies a reference to a product object from the `results` store array.

```tsx
<Result result={controller.store.results[0]} />
```

### controller
The `controller` prop specifies a reference to the Search, Autocomplete or Recommendation controller. It is used by the add to cart button (`controller.addToCart`), the quickview button (`controller.quickview`) and the badges.

```tsx
<Result result={controller.store.results[0]} controller={controller} />
```

### hideBadge
The `hideBadge` prop will prevent the `<OverlayBadge />` and `<CalloutBadge />` components from rendering.

```tsx
<Result result={controller.store.results[0]} hideBadge={true} />
```

### hideTitle
The `hideTitle` prop will prevent to product title from rendering.

```tsx
<Result result={controller.store.results[0]} hideTitle={true} />
```

### hideRating
The `hideRating` prop will prevent to product rating from rendering.

```tsx
<Result result={controller.store.results[0]} hideRating={true} />
```

### hideAddToCartButton
The `hideAddToCartButton` prop will prevent to product add to cart button from rendering.

```tsx
<Result result={controller.store.results[0]} hideAddToCartButton={true} />
```

### addToCartButtonText
The `addToCartButtonText` prop will will change the text rendered in the add to cart button.

```tsx
<Result result={controller.store.results[0]} addToCartButtonText={'Add To Cart'} />
```

### hidePricing
The `hidePricing` prop will prevent the pricing from rendering.

```tsx
<Result result={controller.store.results[0]} hidePricing={true} />
```

### onAddToCartClick
The `onAddToCartClick` prop is a function to be called on add to cart button click. In addition to the built in platform addToCart function on the controller. 

```tsx

const clickFunc = (e, result) => {
	console.log('added!', e, result);
}

<Result result={controller.store.results[0]} onAddToCartClick={clickFunc} />
```

### hideVariantSelections
The `hideVariantSelections` prop will prevent the VariantSelections components from rendering.

```tsx
<Result result={controller.store.results[0]} hideVariantSelections={true} />
```

### addToCartButtonSuccessText
The `addToCartButtonSuccessText` prop will change the text rendered in the add to cart button temporarily after clicking.

```tsx
<Result result={controller.store.results[0]} addToCartButtonText={'Add To Cart'} addToCartButtonSuccessText={'added!'} />
```

### addToCartButtonSuccessTimeout
The `addToCartButtonSuccessTimeout` prop specifies the number of ms to show the success text in the add to cart button before reverting back to normal text.

```tsx
<Result result={controller.store.results[0]} addToCartButtonText={'Add To Cart'} addToCartButtonSuccessText={'added!'} addToCartButtonSuccessTimeout={4000} />
```

### hideQuickviewButton
The `hideQuickviewButton` prop prevents the quickview `<Button />` (with an eye `<Icon />`) from being rendered overlaid on the product image. Clicking the button (or pressing Enter/Space while focused) invokes `controller.quickview(result)`. Defaults to `true`. The button only renders when a `controller` prop has also been provided and the image is not hidden.

```tsx
<Result result={controller.store.results[0]} controller={controller} hideQuickviewButton={false} />
```

### onQuickviewClick
The `onQuickviewClick` prop is a function to be called on quickview button click. In addition to the built in quickview function on the controller.

```tsx

const clickFunc = (e, result) => {
	console.log('quickview!', e, result);
}

<Result result={controller.store.results[0]} controller={controller} hideQuickviewButton={false} onQuickviewClick={clickFunc} />
```

### hideImage
The `hideImage` prop will prevent the image from rendering.

```tsx
<Result result={controller.store.results[0]} hideImage={true} />
```

### detailSlot
The `detailSlot` prop is a JSX element to used display additional content below the title and pricing sections.

```js
const productDetails = (props) => {
	const listEntries = props?.product?.attributes?.descriptionList.split('|');
	return (
		listEntries && (
			<ul>
				{listEntries.map(entry => (
					<li>{entry}</li>
				))}
			</ul>
		)
	)
}
```

```tsx
<Result result={controller.store.results[0]} detailSlot={<ProductDetails product={controller.store.results[0]} />} />
```

### fallback
The `fallback` prop will be passed to the `<Image />` sub-component. If the primary image does not display, this fallback image will be displayed instead. 

```tsx
<Result result={controller.store.results[0]} fallback={'https://www.example.com/imgs/placeholder.jpg'} />
```

### layout
The `layout` prop specifies if this Result will be contained in a `grid` or `list` layout.

```tsx
<Result result={controller.store.results[0]} layout={'grid'} />
```

### truncateTitle
The `truncateTitle` prop utililizes the truncate filter from the snap-toolbox to allow you truncate the product title at a certain character length, and optionally append an additional string such as "..."

```tsx
<Result result={controller.store.results[0]} truncateTitle={{ limit: 5, append: '...' }} />
```

### discussProductIcon
The `discussProductIcon` prop renders a "discuss this product" button over the result image using the provided icon props. Clicking the button fires the `controller/chat/productQuery` event on the global `athos` event bus by default (opening the product discussion in an integrated Chat), or invokes `onDiscussClick` when provided.

```tsx
<Result result={controller.store.results[0]} discussProductIcon={{ icon: 'chat' }} />
```

### onDiscussClick
The `onDiscussClick` prop is a function called when the discuss product button is clicked (rendered via `discussProductIcon`). When provided it replaces the default behavior of firing the `controller/chat/productQuery` event on the global `athos` event bus. It receives the click event and the result.

```tsx
<Result result={controller.store.results[0]} discussProductIcon={{ icon: 'chat' }} onDiscussClick={(e, result) => console.log(result)} />
```

### onClick
The `onClick` prop is a function to be called when the result image or title link is clicked.

```tsx
<Result result={controller.store.results[0]} onClick={(e) => console.log(e)} />
```

## Lang

The `lang` prop allows you to override translatable text strings used by the Result component. All lang entries support a `value` (static string or function) and `attributes` (e.g. `aria-label`).

| Lang Key | Description | Data Provided |
|---|---|---|
| `addToCartButtonText` | Add to cart button text | `result` (Product), `controller` (SearchController \| AutocompleteController \| RecommendationController) |
| `addToCartButtonSuccessText` | Text shown after item is added to cart | `result` (Product), `controller` (SearchController \| AutocompleteController \| RecommendationController) |
| `quickviewButtonText` | Quickview button text/attributes (default `aria-label`: "Quick View") | `result` (Product), `controller` (SearchController \| AutocompleteController \| RecommendationController) |

### Example

```tsx
<Result
	result={controller.store.results[0]}
	lang={{
		addToCartButtonText: {
			value: 'Add to Bag',
		},
		addToCartButtonSuccessText: {
			value: 'Added!',
		},
	}}
/>
```
