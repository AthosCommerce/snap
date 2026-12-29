import type { Product } from '@athoscommerce/snap-store-mobx';

type ResultImageOptions = {
	useMatchedImage?: boolean;
};

// image shown by Result and OverlayResult
export function getResultImageUrl(result: Product | undefined, options?: ResultImageOptions): string {
	const core = result?.display?.mappings.core || result?.mappings?.core;
	const imageUrl = core?.imageUrl || '';

	if (!options?.useMatchedImage) {
		return imageUrl;
	}

	// matchedImageUrl is picked by the API per request, so it goes stale once the image changes in the browser:
	// - a variant becomes active (swatch pick or preselection). Checked directly, because a variant's image
	//   can be the same file as the result's own image and the comparison below would not see it
	// - a mask replaces the image (for example a hover image)
	const variantIsActive = Boolean(result?.variants?.active);
	const maskReplacedImage = core?.imageUrl !== result?.mappings?.core?.imageUrl;
	// narrowed by hand until the pinned snapi-types declares matchedImageUrl on the core mappings
	const matchedImageUrl = core && 'matchedImageUrl' in core && typeof core.matchedImageUrl == 'string' ? core.matchedImageUrl : '';

	return (!variantIsActive && !maskReplacedImage && matchedImageUrl) || imageUrl;
}
