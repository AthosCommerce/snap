# Body Classes

While a Snap overlay is open, Snap adds a class to the page's `body` element and removes it when the overlay closes. Use these classes to adjust your own site's CSS while Snap UI is on screen, for example to lower a sticky header's `z-index` or to hide the site's own search dropdown.

This applies to both Snap Templates and custom Snap integrations that use the Snap Preact components listed below.

| Class                | Set while open by                                                                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ssAutocompleteOpen` | `AutocompleteFixed`, `AutocompleteModal` and `AutocompleteSlideout` templates, and the `Autocomplete` organism while its dropdown is visible                                                              |
| `ssQuickviewOpen`    | `QuickviewModal` and `QuickviewSlideout` templates                                                                                                                                                        |
| `ssGalleryOpen`      | `Gallery` overlay                                                                                                                                                                                         |
| `ssSidebarOpen`      | The mobile filters slideout in the `Search` template (and `SearchCollapsible` and `SearchHorizontal`, which are built on it), and the "more filters" slideout in `FacetsHorizontal` at every screen width |

The desktop `Search` sidebar is part of the page rather than an overlay, so it does not set `ssSidebarOpen`.

```css
/* keep the site's sticky header below Snap overlays */
body.ssAutocompleteOpen .site-header,
body.ssQuickviewOpen .site-header {
	z-index: 1;
}

/* hide the site's own search suggestions while Snap autocomplete is open */
body.ssAutocompleteOpen .site-search-suggestions {
	display: none;
}
```

## Behavior

- The class is added when the overlay opens and removed on every way it closes: overlay click, Escape, a breakpoint change that hides it, or the component unmounting.
- A Slideout only sets its class while it is open _and_ shown at the current screen width (its `displayAt` media query).
- When two overlays share a class or are open at the same time, such as the gallery inside a quickview, closing one leaves the other's class in place. A class is removed only when the last overlay using it closes.
- Snap only adds and removes its own class. Other classes on `body` are never changed, and a class that was already on `body` when the overlay opened stays there when it closes.

## Custom Modal and Slideout usage

To set a body class on your own `Modal` or `Slideout`, pass the `bodyClassName` prop. It takes a single class name, without spaces. See the [Modal](https://github.com/athoscommerce/snap/blob/main/packages/snap-preact/components/src/components/Molecules/Modal/readme.md) and [Slideout](https://github.com/athoscommerce/snap/blob/main/packages/snap-preact/components/src/components/Molecules/Slideout/readme.md) readmes.

The `AutocompleteFixed`, `AutocompleteModal`, `AutocompleteSlideout`, `QuickviewModal` and `QuickviewSlideout` templates and the filters slideouts above set their class through the same prop. If you override `bodyClassName` on the `Modal` or `Slideout` inside one of them, for example in a Snap Templates theme override, your class replaces Snap's, so CSS that relies on the Snap class stops applying.

The `Autocomplete` organism and `Gallery` always set `ssAutocompleteOpen` and `ssGalleryOpen`. They have no `bodyClassName` prop, so their class can't be renamed or turned off.

If you replace one of the components above with your own, Snap doesn't add its class for you (except for `Gallery`, which still sets `ssGalleryOpen`). Set `bodyClassName` on the `Modal` or `Slideout` your component renders, for example `bodyClassName="ssSidebarOpen"` on a custom filters slideout.
