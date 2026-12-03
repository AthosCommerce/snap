# Templates Theming
Theming in Snap Templates is the primary method of customizing a template. A theme configuration defines a theme from the library to extend, theme variables, component props and responsive changes via overrides as well as global styles and a global result (product card) component.

```tsx
new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		style: globalStyles,
		variables: { ... },
		overrides: { ... },
	},
	search: {
		targets: [
			{
				selector: '#athos-templates',
				component: 'Search',
			},
		],
	},
	autocomplete: {
		targets: [
			{
				inputSelector: 'input#search-input',
				component: 'AutocompleteFixed',
			},
		],
	},
	...
}));
```

### Theme Configuration Overview
The project theme contains the following properties:

| Configuration Option | Description | Type | Required |
|----------------------|-------------|------|---------|
| `theme` | Theme configurations | Object | ✔️ |
| `theme.extends` | Base theme to extend | String | ✔️ |
| `theme.variables` | Theme variables (colors, breakpoints, etc.) | Object | ➖ |
| `theme.style` | Global styles | Function | ➖ |
| `theme.globalResultComponent` | Global result renderer applied across templates | String | ➖ |
| `theme.overrides` | Component overrides | Object | ➖ |


### Theme `extends`
The `extends` property is the name of the library theme to start from: `'base'`, `'pike'` or `'denali'` (no other values are accepted). The theme already contains variables, breakpoint overrides, and component props by default.

The library themes are:

| Theme | Look |
|-------|------|
| `base` | Minimal component styling, a starting point for fully custom designs |
| `pike` | Square corners, bordered controls and neutral gray surfaces |
| `denali` | Rounded: pill buttons and chips, circular controls, and rounded facet cards and images |

### Theme `variables`
Each theme includes a common set of shared variables (for example, colors and breakpoints) that remain compatible when switching between themes.

```tsx
new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		variables: {
			breakpoints: { mobile: 768, tablet: 1024, desktop: 1280 },
			colors: {
				primary: '#202223',
				secondary: '#6d7175',
				accent: '#000000',
			},
		},
	},
	...
}));
```

The three colors each have one job, and the library themes use them the same way:

| Color | Role | Used for |
|-------|------|----------|
| `primary` | Brand | Filled main actions (the filters' Apply, the quickview's More info, a bundle's add to cart) and every selected, active or current state - selected options and their checks, the current page, crumb, tab and term, selected tiles and swatches, and the price slider |
| `secondary` | Structure | Titles, icons and chevrons, text actions and links (show more, no results), and every other button |
| `accent` | Highlight | The query in the results header and in a spelling correction, the untyped part of each autocomplete suggestion, sale prices and rating stars |

Every color defaults to `currentColor`, so a theme follows the page's text color until these are set. Setting `primary` alone brands every action and selection. The colors are used as set, as text, outlines and icons on the page background, so choose colors that read there; filled controls switch their text to black or white to suit the fill.

### Theme `style`
Specifies a function that returns [emotion object styles](https://emotion.sh/docs/object-styles). This function receives an object with the theme `name` and `variables` (including its `breakpoints` and `colors`), so styles can use theme colors and respond to specific breakpoints. The resulting styles are injected into the document's `<head>` element, nested under the `.ss__theme__global` class that wraps Snap's rendered templates, so they only match elements inside those templates (`'.ss__result'` below becomes `.ss__theme__global .ss__result`). Type the function as `GlobalThemeStyleScript`.

```tsx
import type { GlobalThemeStyleScript } from '@athoscommerce/snap-preact';

const globalStyles: GlobalThemeStyleScript = ({ variables }) => ({
	'.ss__result': {
		background: variables.colors.primary,
	},
});

new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		style: globalStyles,
	},
	...
}));
```

See [Using Theme Variables in Styles](https://github.com/athoscommerce/snap/blob/main/docs/TEMPLATES_HOW_TO_THEME_VARIABLES.md) for a worked example that builds media queries from `variables.breakpoints`.

### Theme `globalResultComponent`

`globalResultComponent` is a global convenience for result rendering and is closely related to `resultComponent`.

Use `theme.globalResultComponent` when you want one result component applied everywhere result cards render (search, recommendation, and autocomplete templates), without repeating `resultComponent` on each template override.

It accepts the same names you would use for result rendering:

- Built-in result component names: `Result`, `OverlayResult`
- Any component registered in `components.result`

If a more specific template-level override is set with `resultComponent`, that specific override remains the source of truth for that template.

**Usage Example:**

```tsx
new SnapTemplates(validateTemplatesConfig({
	config: { ... },
	components: {
		result: {
			GlobalResult: async () => (await import('./components/Result')).GlobalResult,
		},
	},
	theme: {
		extends: 'base',
		globalResultComponent: 'GlobalResult',
		overrides: {
			default: {
				// Optional: keep template-specific control where needed.
				recommendationEmail: {
					resultComponent: 'Result',
				},
			},
		},
	},
}));
```

### Theme `overrides`
Themes and components provide their own default component prop configurations. The `overrides` property in a theme configuration allows you to customize these defaults.

`overrides` is organized by breakpoint keys:

1. `default`: Base component overrides that apply to all viewport sizes.
2. Responsive keys such as `mobile`, `tablet`, and `desktop`: Breakpoint-specific overrides that are merged on top of `default`.


#### Typed Override Selectors with `validateTemplatesConfig`

Wrapping the config in `validateTemplatesConfig` makes TypeScript verify override selectors and their props — including selectors that carry an open, site-specific name such as `facet.<field>` or `recommendation.<profile>` (the exceptions are listed under [Checking limitations](https://github.com/athoscommerce/snap/blob/main/docs/REFERENCE_CONFIG_VALIDATION.md#checking-limitations)). Write the config object inside the `validateTemplatesConfig(...)` call, as below. Mistakes the IDE cannot flag while you type are reported where the config is passed to `new SnapTemplates(...)`:

```tsx
import { SnapTemplates, validateTemplatesConfig } from '@athoscommerce/snap-preact';

const templatesConfig = validateTemplatesConfig({
	config: { ... },
	theme: {
		extends: 'base',
		overrides: {
			default: {
				'facet.price': {
					clearAllIcon: 'cog', // ✓ checked as Facet props
					showTicks: false, // ✗ not a Facet prop - `new SnapTemplates(templatesConfig)` below errors
				},
				'facet.price facetSlider': {
					showTicks: false, // ✓ checked as FacetSlider props
				},
			},
		},
	},
});

new SnapTemplates(templatesConfig);
```

> [!IMPORTANT]
> Enable the Snap config ESLint rules with typed linting (both prewired in snapfu-scaffolded projects) — they mark override mistakes on the exact line, with the valid props listed in the message. See [Config Validation & Linting](https://github.com/athoscommerce/snap/blob/main/docs/REFERENCE_CONFIG_VALIDATION.md) for the setup, how to read the type errors, and the checking limitations.

For an unlocked configuration (`unlocked: true`, see [Unlocked Configuration](https://github.com/athoscommerce/snap/blob/main/docs/TEMPLATES_CONFIG.md#unlocked-configuration)), import `validateTemplatesConfigUnlocked` instead — it checks selectors the same way, additionally allowing the `customComponent` field that unlocked configs support. On an override that sets `customComponent`, the other props are not checked, since the custom component defines its own props.


#### Templates Legal Props

When customizing components via theme overrides, not all component props are available. Each component defines a subset of its props as "templates legal" — these are the props that are safe and supported for use within theme configuration. Props that are not templates legal are restricted to internal use and cannot be configured through the theme.

This distinction exists to provide a stable, supported API surface for template customization while preventing access to internal props that could lead to unexpected behavior or break compatibility with future updates.

To see the full list of templates legal props for each component, refer to the **Storybook component library**. A component's documentation in Storybook lists the props available for use in theme overrides under the "Templates Legal" category. An unlocked configuration does not unlock more props: it accepts the same templates legal props and only adds `customComponent`. See [Unlocked Configuration](https://github.com/athoscommerce/snap/blob/main/docs/TEMPLATES_CONFIG.md#unlocked-configuration) for more details.


```tsx
import { SnapTemplates, validateTemplatesConfig } from '@athoscommerce/snap-preact';

new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		overrides: {
			default: {
				image: {
					lazy: false,
				},
				button: {
					native: true,
				},
			},
		},
	},
	...
}));
```


#### Theme `overrides` with Cascading Component Props
While the previous example demonstrated overriding all instances of image and button components, you may often need to target specific sub-components within a larger component or template. This is where cascading component props come into play.

Cascading component props within override groups such as `overrides.default` (and breakpoint groups like `overrides.mobile`) are available as TypeScript types. It's strongly recommended to use your IDE's IntelliSense (code completion) feature to explore available cascading component prop selectors and values.

Some components contain multiple subcomponents of the same type. For instance, the `<Pagination>` component includes icons for both `<Icon name='next'>` and `<Icon name='prev'>`. To target a specific icon, you can add a "class-like" suffix to the component selector, which will target that particular icon by its `name` attribute. When named, components will contain a `ss-name` attribute in the DOM with the available name to target.

Here's an example that demonstrates targeting specific subcomponents:

```tsx
new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		overrides: {
			default: {
				'carousel icon.next': {
					icon: 'angle-right',
				},
				'carousel icon.prev': {
					icon: 'angle-left',
				},
				'autocompleteFixed image': {
					lazy: false,
				},
				'autocompleteFixed button': {
					native: true,
				},
			},
		},
	},
	...
}));
```

##### Nesting Overrides with `$children`

Tree path selectors can get long and repetitive when several overrides target components inside the same parent. Every override supports a `$children` property that nests child selectors under the parent instead — the two forms below are equivalent:

```tsx
// tree path form
overrides: {
	default: {
		'carousel icon.next': { icon: 'angle-right' },
		'carousel icon.prev': { icon: 'angle-left' },
	},
},
```

```tsx
// $children form
overrides: {
	default: {
		carousel: {
			$children: {
				'icon.next': { icon: 'angle-right' },
				'icon.prev': { icon: 'angle-left' },
			},
		},
	},
},
```

At construction time each child selector is prefixed with its parent's selector (`'icon.next'` under `carousel` becomes `'carousel icon.next'`), so the behavior is identical to writing the tree paths out flat — `$children` is purely an authoring convenience for organizing large override lists. (The `$children` form also leaves a `carousel` entry with no props, which changes nothing.) The parent override can still carry its own props alongside `$children`, nesting can go multiple levels deep, and child selectors are type-checked the same way as top-level ones.

`$children` is especially useful under open-named selectors, where it scopes overrides to one specific instance:

```tsx
overrides: {
	default: {
		// only the palette inside the "color" facet
		'facet.color': {
			$children: {
				facetPaletteOptions: { columns: 3 },
			},
		},
	},
},
```

Two details worth knowing:

- A comma-separated parent distributes over its children: `'search facets, searchHorizontal facets'` with a child `icon` targets the icon in both templates.
- If a `$children` entry flattens to exactly the same selector string as a tree path selector written out flat, their props are shallow-merged and, for a prop set in both, the one defined last wins — prefer one form per target. (Different selectors that match the same component are not merged; they are applied by selector priority.)

##### Grouping Selectors with Commas

Just like CSS, several selectors can share one override object by separating them with commas. This is useful when the same component appears in multiple templates and should be configured identically in each:

```tsx
new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		overrides: {
			default: {
				// the `facets` component in BOTH the search and searchHorizontal templates
				'search facets, searchHorizontal facets': {
					limit: 4,
				},
			},
		},
	},
	...
}));
```

Every selector in the group must target the **same type of component** — the component named by the last segment of each comma-separated part (`facet.color` counts as `facet`, `toolbar.middle` as `toolbar`). This is required because the group shares one set of override props, and those props can only be validated against a single component. A group that mixes component types — such as `'search, searchHorizontal'` — is rejected (see [Config Validation & Linting](https://github.com/athoscommerce/snap/blob/main/docs/REFERENCE_CONFIG_VALIDATION.md)). To apply the same props to different component types, write them as separate selectors, each with its own override object.

##### The `resultComponent` Override Prop

Template components support a `resultComponent` prop to control which result card component is rendered.

`resultComponent` is available in locked configuration (default mode), so you can safely customize result rendering without enabling unlocked mode.

Use this prop on template overrides such as `search`, `autocompleteFixed`, `autocompleteModal`, `autocompleteSlideout`, and recommendation templates.

Valid values are:

- Snap supplied result component names: `Result`, `OverlayResult`
- Custom result component names registered in `components.result`

**Usage Example (Locked Configuration):**

```tsx
new SnapTemplates(validateTemplatesConfig({
	config: { ... },
	components: {
		result: {
			SearchResult: async () => (await import('./components/Result')).SearchResult,
			AutocompleteResult: async () => (await import('./components/Result')).AutocompleteResult,
		},
	},
	theme: {
		extends: 'base',
		overrides: {
			default: {
				search: {
					resultComponent: 'SearchResult',
				},
				autocompleteFixed: {
					resultComponent: 'AutocompleteResult',
				},
				recommendation: {
					resultComponent: 'Result',
				},
			},
		},
	},
}));
```

##### The `customComponent` Override Prop

Most Atom, Molecule and Organism components support a `customComponent` prop that allows you to completely replace a component with your own custom implementation. This is particularly useful when you need more control than what standard prop overrides provide.

The `customComponent` prop accepts a string that references a component registered in your configuration's `components` section. When specified, the entire component is replaced with your custom component, which receives all of the original component's props.

Unlike `resultComponent`, `customComponent` does not use built-in fallback names. The value must be explicitly registered in `components` for the component section you are overriding (for example, `components.sortBy` for `sortBy` overrides).

> [!NOTE]
> When using a locked configuration (the default), only the `resultComponent` prop is available. To use `customComponent`, you must use an unlocked configuration. See [Unlocked Configuration](https://github.com/athoscommerce/snap/blob/main/docs/TEMPLATES_CONFIG.md#unlocked-configuration) for more details.

> [!IMPORTANT]
> `customComponent` has no effect on these components, in locked or unlocked configurations:
> - `result` - to swap out result rendering, use [`resultComponent`](#the-resultcomponent-override-prop) on a parent template (`search`, `autocompleteFixed`, a recommendation template, etc.) or the [`globalResultComponent`](#theme-globalresultcomponent) theme setting instead.
> - The template components themselves (`search`, `searchCollapsible`, `searchHorizontal`, `autocompleteFixed`, `autocompleteModal`, `autocompleteSlideout`, the recommendation templates and the quickview templates) and the `autocompleteLayout` component. An unlocked configuration does not report `customComponent` on these as a type error - it is ignored when the template renders.

**Usage Example:**

Register your custom component under its component type in `components`, then reference it with `customComponent`:

```tsx
import { SnapTemplates, validateTemplatesConfigUnlocked } from '@athoscommerce/snap-preact';

new SnapTemplates(validateTemplatesConfigUnlocked({
	unlocked: true,
	config: { ... },
	components: {
		sortBy: {
			CustomSortBy: async () => (await import('./components/SortBy')).CustomSortBy,
		},
	},
	theme: {
		extends: 'base',
		overrides: {
			default: {
				// Replace all SortBy components with CustomSortBy
				sortBy: {
					customComponent: 'CustomSortBy',
				},
			},
		},
	},
	// ...
}));
```

`resultComponent` and `customComponent` can be used together in the same overrides - template components take `resultComponent`, and the other components take `customComponent`:

```tsx
new SnapTemplates(validateTemplatesConfigUnlocked({
	unlocked: true,
	config: { ... },
	components: {
		result: {
			SearchResult: async () => (await import('./components/Result')).SearchResult,
		},
		sortBy: {
			CustomSortBy: async () => (await import('./components/SortBy')).CustomSortBy,
		},
	},
	theme: {
		extends: 'base',
		overrides: {
			default: {
				search: {
					resultComponent: 'SearchResult',
				},
				sortBy: {
					customComponent: 'CustomSortBy',
				},
			},
		},
	},
	// ...
}));
```

See [Custom Component Overrides](https://github.com/athoscommerce/snap/blob/main/docs/TEMPLATES_HOW_TO_CUSTOM_COMPONENTS.md) for a full walkthrough, including writing the custom component, which props it receives, and targeting specific instances.


#### Responsive Theme Overrides
Responsive overrides in the `overrides` property allow you to define theme configurations for different screen sizes, such as mobile, tablet, and desktop. These settings adapt your theme to various viewport sizes, enabling responsive designs.

The breakpoints for these overrides are defined in `theme.variables.breakpoints`. For instance, if `theme.variables.breakpoints` is set to `{ mobile: 768, tablet: 1024, desktop: 1280 }`, the `mobile` overrides will apply for viewports between `0-768px`, `tablet` overrides for `769-1024px`, and `desktop` overrides for `1025-1280px`. Viewports wider than the `desktop` breakpoint (above `1280px` here) use only the `default` overrides. The viewport width is `window.innerWidth`. Overrides specified in `default` apply across all screen sizes, while the active responsive overrides (based on the current viewport) take precedence.

Each responsive override object can define additional prop configurations that build on top of the `default` overrides for the applicable breakpoints.

Only the four keys `default`, `mobile`, `tablet`, and `desktop` are valid override groups — any other key is a type error on that key's line, as long as `theme.overrides` is written inside the `validateTemplatesConfig(...)` call (see [Checking limitations](https://github.com/athoscommerce/snap/blob/main/docs/REFERENCE_CONFIG_VALIDATION.md#checking-limitations)).

In the following example, the number of columns for the `search results` component is adjusted for each breakpoint. The default configuration sets the number of columns to 4, but this is overridden for mobile (1 column), tablet (2 columns), and desktop (3 columns) based on the viewport size.

```tsx
new SnapTemplates(validateTemplatesConfig({
	...
	theme: {
		extends: 'base',
		overrides: {
			default: {
				'search results': {
					columns: 4,
				},
			},
			mobile: {
				'search results': {
					columns: 1,
				},
			},
			tablet: {
				'search results': {
					columns: 2,
				},
			},
			desktop: {
				'search results': {
					columns: 3,
				},
			},
		},
	},
	...
}));
```
