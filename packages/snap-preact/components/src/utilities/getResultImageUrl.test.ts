import { SearchResultStore } from '@athoscommerce/snap-store-mobx';
import { MockData } from '@athoscommerce/snap-shared';
import type { Product } from '@athoscommerce/snap-store-mobx';

import { getResultImageUrl } from './getResultImageUrl';

const OWN = 'https://example.com/own.jpg';
const MATCHED = 'https://example.com/matched.jpg';

const searchResponse = new MockData().searchMeta();

const createProduct = (core: Record<string, unknown>, variantImageUrl?: string): Product => {
	const response = JSON.parse(JSON.stringify(searchResponse));
	const result = response.search.results[0];
	delete result.mappings.core.imageUrl;
	Object.assign(result.mappings.core, core);
	if (variantImageUrl) {
		result.variants = {
			data: [
				{
					mappings: { core: { uid: 'variant-1', available: true, imageUrl: variantImageUrl } },
					badges: [],
					options: { color: { value: 'blue' } },
				},
			],
			optionConfig: { color: { id: 123 } },
		};
	}
	const results = new SearchResultStore({
		config: { id: 'test' },
		state: { loaded: false },
		data: { search: response.search, meta: response.meta },
	});
	return results[0] as Product;
};

describe('getResultImageUrl', () => {
	it('returns an empty string without a result', () => {
		expect(getResultImageUrl(undefined)).toEqual('');
		expect(getResultImageUrl(undefined, { useMatchedImage: true })).toEqual('');
	});

	it('returns imageUrl when useMatchedImage is off', () => {
		const product = createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED });

		expect(getResultImageUrl(product)).toEqual(OWN);
		expect(getResultImageUrl(product, {})).toEqual(OWN);
		expect(getResultImageUrl(product, { useMatchedImage: false })).toEqual(OWN);
	});

	it('returns matchedImageUrl when useMatchedImage is on', () => {
		expect(getResultImageUrl(createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED }), { useMatchedImage: true })).toEqual(MATCHED);
		expect(getResultImageUrl(createProduct({ matchedImageUrl: MATCHED }), { useMatchedImage: true })).toEqual(MATCHED);
	});

	it('returns imageUrl when there is no usable matchedImageUrl', () => {
		expect(getResultImageUrl(createProduct({ imageUrl: OWN }), { useMatchedImage: true })).toEqual(OWN);
		expect(getResultImageUrl(createProduct({ imageUrl: OWN, matchedImageUrl: '' }), { useMatchedImage: true })).toEqual(OWN);
		expect(getResultImageUrl(createProduct({ imageUrl: OWN, matchedImageUrl: 123 }), { useMatchedImage: true })).toEqual(OWN);
	});

	it("returns the active variant's image", () => {
		const product = createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED }, 'https://example.com/variant.jpg');
		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual(MATCHED);

		product.variants!.setActive(product.variants!.data[0]);

		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual('https://example.com/variant.jpg');
	});

	it("returns the active variant's image when it is the same file as the result's own image", () => {
		const product = createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED }, OWN);
		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual(MATCHED);

		product.variants!.setActive(product.variants!.data[0]);

		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual(OWN);
	});

	it('returns an image set through the mask, and the matched image again after a reset', () => {
		const product = createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED });

		product.mask.merge({ mappings: { core: { imageUrl: 'https://example.com/mask.jpg' } } });
		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual('https://example.com/mask.jpg');

		product.mask.reset();
		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual(MATCHED);
	});

	it('does not detect an image set directly on mappings.core', () => {
		const product = createProduct({ imageUrl: OWN, matchedImageUrl: MATCHED });

		product.mappings.core!.imageUrl = 'https://example.com/direct.jpg';

		expect(getResultImageUrl(product, { useMatchedImage: true })).toEqual(MATCHED);
		expect(getResultImageUrl(product)).toEqual('https://example.com/direct.jpg');
	});
});
