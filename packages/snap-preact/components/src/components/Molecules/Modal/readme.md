# Modal

Renders a button and a modal. Clicking the button toggles modal visibility. By default any clicks outside of the modal will hide the content.

## Sub-components
- Overlay

## Usage

### content
The `content` prop specifies the modal contents. This can be a string or a JSX element. The Modal component also passes the current open state to the JSX component under the prop `open: boolean`, and a function to toggle it under the prop `toggleOpen`. 

```tsx
<Modal content={"Hello World!"} />
```
 
Or alternatively as children:

```tsx
<Modal>Hello World!</Modal>
```

### button
The `button` prop specifies the Modal trigger button. This button toggles the visibility of the modal when clicked. This can be a string or a JSX element.

```tsx
<Modal button={'click me!'}>Hello World!</Modal>
```

or alternatively you can use the `buttonSelector` prop 

### buttonSelector
The `buttonSelector` prop allows you to define a selector (or an `Element`) that identifies an element to listen for click events, which will trigger the modal to open.

```tsx
<Modal buttonSelector={'#someExistingButton'}>Hello World!</Modal>
```

### open
The `open` prop sets the modal visibility state. 

If specified, external state management is expected. Otherwise if not specified, the component will use its own internal state to toggle the visibility.

```tsx
<Modal open={true}>Hello World!</Modal>
```

### startOpen
The `startOpen` prop sets the modal initial internal state. Cannot be used with the `open` prop.

```tsx
<Modal startOpen>Hello World!</Modal>
```

### overlayColor
The `overlayColor` prop specifies the color of the overlay.

```tsx
<Modal overlayColor={'rgba(0,0,0,0.8)'} />
```

### onOverlayClick
The `onOverlayClick` prop specifies the a function to call on clicking of the overlay.

```tsx
<Modal onOverlayClick={clickfunc} />
```

### lockScroll
The `lockScroll` prop will lock the scroll on the body of the page while the modal is open. Defaults to `true`.

```tsx
<Modal lockScroll={false}>Hello World!</Modal>
```

### bodyClassName
The `bodyClassName` prop specifies the class added to the page's `body` element while the modal is open, and removed when it closes or unmounts. Site CSS can use it to react to the open modal. Defaults to `ssModalOpen`. Like `className`, it can hold several class names separated by spaces. Other classes on `body` are left alone, and a class that was already on `body` stays there. If several open components use the same class, it stays until the last one closes. Pass an empty string to add no class.

Snap's own components pass their own class in place of the default: `AutocompleteFixed` and `AutocompleteModal` pass `ssAutocompleteOpen`, and `QuickviewModal` passes `ssQuickviewOpen`.

```tsx
<Modal bodyClassName={'myModalOpen'}>Hello World!</Modal>
```

```css
/* keep the site's sticky header below the open modal */
body.myModalOpen .site-header {
	z-index: 1;
}
```

### disabled
The `disabled` prop will disable the button from toggling the visibility of the modal content, as well as preventing the `onClick` callback from being invoked.

```tsx
<Modal disabled>Hello World!</Modal>
```

### disableA11y
The `disableA11y` prop specifies a boolean to disable the autoset ally properties.

```tsx
<Modal disableA11y>Hello World!</Modal>
```


### disableClickOutside
The `disableClickOutside` prop by default is `false`. Setting this to `true` will not close the modal if a click event was registered outside the modal content.

```tsx
<Modal disableClickOutside>Hello World!</Modal>
```

### Events

#### onClick
The `onClick` prop allows for a custom callback function for when the modal button is clicked.

```tsx
<Modal onClick={(e)=>{console.log(e)}} >Hello World!</Modal>
```
