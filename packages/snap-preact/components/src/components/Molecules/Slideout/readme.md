# Slideout

Renders a slideout with a background overlay. Typically used for a mobile menu slideout. 

## Sub-components
- Overlay

## Usage
```tsx
import { Slideout } from '@athoscommerce/snap-preact/components';
```

### buttonContent
The `buttonContent` prop accepts a string or JSX element to render a clickable button that toggles the slideout visibility. 

When using the `buttonContent` prop, render the component where you want the button to render. The slideout content position is fixed, therefore, the location of the component is only for the render location of the button itself. 

```tsx
<Slideout buttonContent={'click me'}>
	<div>slideout content</div>
</Slideout>
```

### children
The children provided to the component will be displayed within the slideout - the slideout content. When using a component here, it will be passed additional props (`active` and `toggleActive`) from the slideout component which can be used for referencing and toggling of the `active` state.

```tsx
<Slideout buttonContent={'click me'}>
	<span>slideout content (children)</span>
</Slideout>
```

```tsx
const SlideoutContent = (props) => {
	return (
		<div>
			<button onClick={() => props.toggleActive()}>close slideout</button>
			<div>the slideout is { props.active ? 'open' : 'closed' }</div>
		</div>
	)
}

<Slideout buttonContent={'click me'}>
	<SlideoutContent />
</Slideout>
```

### width
The `width` prop is the width of the slideout.

```tsx
<Slideout width={'300px'}>
	<div>slideout content</div>
</Slideout>
```

### displayAt
The `displayAt` prop specifies a CSS media query for when the component will render. By default, the component will always render. 

```tsx
<Slideout displayAt={'(max-width: 600px)'}>
	<div>slideout content</div>
</Slideout>
```

### transitionSpeed
The `transitionSpeed` prop changes the CSS transition speed animation for the slideout and overlay.

```tsx
<Slideout transitionSpeed={'0.5s'}>
	<div>slideout content</div>
</Slideout>
```


### overlayColor
The `overlayColor` prop sets the overlay color.

```tsx
<Slideout overlayColor={'rgba(0,0,0,0.7)'}>
	<div>slideout content</div>
</Slideout>
```


### slideDirection
The `slideDirection` prop sets the direction that the overlay slides in. Defaults to `left`. Available values are `left`, `right`, `top`, & `bottom`.

```tsx
<Slideout slideDirection={'right'}>
	<div>slideout content</div>
</Slideout>
```

### noButtonWrapper
The `noButtonWrapper` prop prevents the button wrapper div with className of `ss__slideout__button` from rendering. This element normally wraps `buttonContent` and handles toggling the `active` state via an onClick handler. By utilizing this prop, toggling of the `active` state must instead happen within the component passed into `buttonContent`. The `buttonContent` component will be passed additional props (`active` and `toggleActive`) from the slideout component which can be used for referencing and toggling of the `active` state.

```tsx

const ButtonComponent = (props) => {
	return (
		<div onClick={() => props.toggleActive()}>
			Button to Toggle the Slideout
		</div>
	)
}

<Slideout buttonContent={<ButtonComponent/>} noButtonWrapper>
	<div>slideout content</div>
</Slideout>
```

### active
The `active` prop is an optional way to specify the initial state of the slideout when rendered. It is recommended to let the component manage its own state internally by not using this prop.

```tsx
<Slideout active={true}>
	<div>Hello World</div>
</Slideout>
```

### rerender
The `rerender` prop determines whether the slideout content should be re-rendered each time the slideout is closed and reopened. By default, this behavior is enabled to ensure better accessibility compliance by avoiding rendering content when the slideout is closed.  

```tsx
<Slideout rerender={true}>
	<div>Hello World</div>
</Slideout>
```

### buttonSelector
The `buttonSelector` prop specifies a selector of an element to query for, to listen for clicks, to trigger the slideout. This is primarily used if you want to have an external element trigger the slide out. 

```tsx

<button value={'click me to open'} id="my-button">
<Slideout buttonSelector={'#my-button'}>
	<div>Hello World</div>
</Slideout>
```

### bodyClassName
The `bodyClassName` prop specifies the class added to the page's `body` element while the slideout is open and shown at the current screen width (see `displayAt`). It is removed when the slideout closes, is hidden by `displayAt`, or unmounts. Site CSS can use it to react to the open slideout. Defaults to `ssSlideoutOpen`. Like `className`, it can hold several class names separated by spaces. Other classes on `body` are left alone, and a class that was already on `body` stays there. If several open components use the same class, it stays until the last one closes. Pass an empty string to add no class.

Snap's own components pass their own class in place of the default: `AutocompleteSlideout` passes `ssAutocompleteOpen`, `QuickviewSlideout` passes `ssQuickviewOpen`, and the filters slideouts in `Search` and `FacetsHorizontal` pass `ssSidebarOpen`.

```tsx
<Slideout buttonContent={'click me'} bodyClassName={'mySlideoutOpen'}>
	<div>slideout content</div>
</Slideout>
```

```css
/* keep the site's sticky header below the open slideout */
body.mySlideoutOpen .site-header {
	z-index: 1;
}
```

### Events

#### onChange
The `onChange` prop is called with the new `active` state whenever the slideout is toggled.

```tsx
<Slideout buttonContent={'click me'} onChange={(active) => console.log(active)}>
	<div>slideout content</div>
</Slideout>
```