import { useLayoutEffect } from 'preact/hooks';

// Number of mounted, open users of each body class. A class stays on `body` until the last
// overlay using it closes, so nested overlays (gallery inside quickview) or two sources of the
// same class (Search + FacetsHorizontal sidebars) don't remove each other's class.
const bodyClassCounts = new Map<string, number>();

/**
 * Adds `className` to `document.body` while `isOpen` is true, and removes it on close or unmount.
 * Only the given class is touched; other classes on `body` are left alone.
 *
 * A layout effect so the class is applied in the same frame the overlay paints.
 */
export function useBodyClass(className: string | undefined, isOpen: boolean): void {
	useLayoutEffect(() => {
		if (!className || !isOpen || typeof document === 'undefined') return;

		bodyClassCounts.set(className, (bodyClassCounts.get(className) || 0) + 1);
		document.body.classList.add(className);

		return () => {
			const remaining = Math.max((bodyClassCounts.get(className) || 0) - 1, 0);
			if (remaining === 0) {
				bodyClassCounts.delete(className);
				document.body.classList.remove(className);
			} else {
				bodyClassCounts.set(className, remaining);
			}
		};
	}, [className, isOpen]);
}
