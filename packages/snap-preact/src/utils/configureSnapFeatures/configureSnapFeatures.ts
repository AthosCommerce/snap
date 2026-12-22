import type { TrackerEvents } from '@athoscommerce/snap-tracker';
import type { SnapConfig } from '../../Snap';

// the Shopify Web Pixel App writes one of these session storage entries - `athosWebPixel` when the siteId starts with 'at', otherwise `ssWebPixel`
export const SHOPIFY_WEBPIXEL_STORAGE_KEY = 'ssWebPixel';
export const SHOPIFY_WEBPIXEL_ATHOS_STORAGE_KEY = 'athosWebPixel';

export function configureSnapFeatures(config: SnapConfig) {
	/* configure snap features by mutating the config as needed */

	configureTracking(config);
}

function configureTracking(config: SnapConfig) {
	// Athos' Shopify Web Pixel App compatibility
	const webPixelEnabled = [SHOPIFY_WEBPIXEL_ATHOS_STORAGE_KEY, SHOPIFY_WEBPIXEL_STORAGE_KEY].some(isWebPixelEnabled);

	// when enabled, add certain events to doNotTrack list
	if (webPixelEnabled) {
		const doNotTrack: TrackerEvents[] = ['product.view', 'cart.view', 'order.transaction'];

		config.tracker = config.tracker || {};
		config.tracker.config = config.tracker.config || {};
		config.tracker.config.doNotTrack = (config.tracker.config.doNotTrack || []).concat(doNotTrack);
	}
}

function isWebPixelEnabled(storageKey: string): boolean {
	try {
		const webPixel = window.sessionStorage?.getItem(storageKey);
		if (!webPixel) return false;

		const webPixelData: { enabled?: unknown } | null = JSON.parse(webPixel);
		return Boolean(webPixelData?.enabled);
	} catch {
		// storage not enabled or the entry is not valid JSON
		return false;
	}
}
