import { useLayoutEffect } from 'preact/hooks';

type BodyClassEntry = {
	// mounted, open users of the class
	count: number;
	// the class was on `body` before the first of them opened, so it belongs to the site
	preexisting: boolean;
};

// A class stays on `body` until the last overlay using it closes, so nested overlays (gallery
// inside quickview) or two sources of the same class (Search + FacetsHorizontal sidebars) don't
// remove each other's class.
const bodyClasses = new Map<string, BodyClassEntry>();

const addBodyClass = (name: string): void => {
	const entry = bodyClasses.get(name);
	if (entry) {
		entry.count++;
	} else {
		bodyClasses.set(name, { count: 1, preexisting: document.body.classList.contains(name) });
	}
	document.body.classList.add(name);
};

const removeBodyClass = (name: string): void => {
	const entry = bodyClasses.get(name);
	if (!entry) return;

	entry.count--;
	if (entry.count > 0) return;

	bodyClasses.delete(name);
	if (!entry.preexisting) document.body.classList.remove(name);
};

/**
 * Adds `className` to `document.body` while `isOpen` is true, and removes it on close or unmount.
 * Only the given class is touched; a class that was already on `body` is left in place on close.
 *
 * `classList` throws on whitespace and `className` can come from a theme, so the value is split
 * and each class is tracked on its own.
 *
 * A layout effect so the class is applied in the same frame the overlay paints.
 */
export function useBodyClass(className: string | undefined, isOpen: boolean): void {
	useLayoutEffect(() => {
		if (!className || !isOpen || typeof document === 'undefined') return;

		// a Set so a repeated name is only counted once
		const names = [...new Set(className.split(/\s+/).filter(Boolean))];
		names.forEach(addBodyClass);

		return () => names.forEach(removeBodyClass);
	}, [className, isOpen]);
}
