import type { SnapConfig } from '../../Snap';
import { configureSnapFeatures, SHOPIFY_WEBPIXEL_STORAGE_KEY, SHOPIFY_WEBPIXEL_ATHOS_STORAGE_KEY } from './configureSnapFeatures';

const WEBPIXEL_DO_NOT_TRACK = ['product.view', 'cart.view', 'order.transaction'];

const createConfig = (): SnapConfig => ({
	client: {
		globals: {
			siteId: 'xxxxxx',
		},
	},
});

describe('configureSnapFeatures', () => {
	afterEach(() => {
		window.sessionStorage.clear();
	});

	describe('Shopify web pixel tracking', () => {
		it('has the storage keys the web pixel writes', () => {
			expect(SHOPIFY_WEBPIXEL_STORAGE_KEY).toBe('ssWebPixel');
			expect(SHOPIFY_WEBPIXEL_ATHOS_STORAGE_KEY).toBe('athosWebPixel');
		});

		it('adds doNotTrack events when only the athosWebPixel entry is enabled', () => {
			window.sessionStorage.setItem('athosWebPixel', '{"enabled":true,"pixelConfigSiteId":"atabc1","siteId":"atabc1","version":"0.1.1"}');
			expect(window.sessionStorage.getItem('ssWebPixel')).toBeNull();

			const config = createConfig();
			expect(config.tracker).toBeUndefined();

			configureSnapFeatures(config);

			expect(config.tracker?.config?.doNotTrack).toStrictEqual(WEBPIXEL_DO_NOT_TRACK);
		});

		it('adds doNotTrack events when only the ssWebPixel entry is enabled', () => {
			window.sessionStorage.setItem('ssWebPixel', '{"enabled":true,"pixelConfigSiteId":"abc123","siteId":"abc123","version":"0.1.1"}');
			expect(window.sessionStorage.getItem('athosWebPixel')).toBeNull();

			const config = createConfig();
			expect(config.tracker).toBeUndefined();

			configureSnapFeatures(config);

			expect(config.tracker?.config?.doNotTrack).toStrictEqual(WEBPIXEL_DO_NOT_TRACK);
		});

		it('adds doNotTrack events once when both entries are enabled and keeps existing doNotTrack events', () => {
			window.sessionStorage.setItem('athosWebPixel', '{"enabled":true}');
			window.sessionStorage.setItem('ssWebPixel', '{"enabled":true}');

			const config = createConfig();
			config.tracker = { config: { doNotTrack: ['error'] } };

			configureSnapFeatures(config);

			expect(config.tracker?.config?.doNotTrack).toStrictEqual(['error', ...WEBPIXEL_DO_NOT_TRACK]);
		});

		it('does not modify the config when neither entry exists', () => {
			expect(window.sessionStorage.getItem('athosWebPixel')).toBeNull();
			expect(window.sessionStorage.getItem('ssWebPixel')).toBeNull();

			const config = createConfig();
			configureSnapFeatures(config);

			expect(config).toStrictEqual(createConfig());
		});

		it('does not modify the config when the entries are not enabled', () => {
			window.sessionStorage.setItem('athosWebPixel', '{"enabled":false,"siteId":"atabc1"}');
			window.sessionStorage.setItem('ssWebPixel', '{"siteId":"abc123"}');

			const config = createConfig();
			configureSnapFeatures(config);

			expect(config).toStrictEqual(createConfig());
		});

		it('does not modify the config when the entries are malformed', () => {
			window.sessionStorage.setItem('athosWebPixel', '{"enabled":true');
			window.sessionStorage.setItem('ssWebPixel', 'null');

			const config = createConfig();
			configureSnapFeatures(config);

			expect(config).toStrictEqual(createConfig());
		});

		it('uses an enabled entry when the other entry is malformed', () => {
			window.sessionStorage.setItem('athosWebPixel', 'not json');
			window.sessionStorage.setItem('ssWebPixel', '{"enabled":true}');

			const config = createConfig();
			configureSnapFeatures(config);

			expect(config.tracker?.config?.doNotTrack).toStrictEqual(WEBPIXEL_DO_NOT_TRACK);
		});

		it('does not modify the config when session storage is unavailable', () => {
			const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
				throw new Error('storage not enabled');
			});

			const config = createConfig();
			configureSnapFeatures(config);

			expect(getItem).toHaveBeenCalled();
			expect(config).toStrictEqual(createConfig());

			getItem.mockRestore();
		});
	});
});
