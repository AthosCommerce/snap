marked.use(markedAlert());
import('./docs/documents.js').then(function (_) {
	const documents = _.default;
	const replaces = flattenDocumentLinks(documents)
		.filter((link) => link.type === 'markdown')
		.map((link) => {
			return [
				{ a: `(https://athoscommerce.github.io/snap${link.route}`, b: `(.${link.route}` },
				// prefix entry (no closing paren) so plain and #anchored GitHub links to the page both map
				{ a: `(https://github.com/athoscommerce/snap/blob/main/${link.url.replace(/^\.\//, '')}`, b: `(.${link.route}` },
			];
		})
		.flat()
		.concat([
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Search)', b: '(./reference-store-search)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Autocomplete)', b: '(./reference-store-autocomplete)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Recommendation)', b: '(./reference-store-recommendation)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Finder)', b: '(./reference-store-finder)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-toolbox/src/StorageStore)', b: '(./reference-store-storage)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Abstract)', b: '(./reference-store-abstract)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Cart)', b: '(./reference-store-cart)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-store-mobx/src/Meta)', b: '(./reference-store-meta)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-controller/src/Search)', b: '(./reference-controller-search)' },
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-controller/src/Autocomplete)',
				b: '(./reference-controller-autocomplete)',
			},
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-controller/src/Finder)', b: '(./reference-controller-finder)' },
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-controller/src/Recommendation)',
				b: '(./reference-controller-recommendation)',
			},
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-url-manager)', b: '(./reference-url-manager)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-event-manager)', b: '(./reference-event-manager)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-logger)', b: '(./reference-logger)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-tracker)', b: '(./reference-tracker)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/docs/SNAP_TRACKING.md)', b: '(./snap-tracking)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-client)', b: '(./snap-client)' },
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-url-manager/src/Translators)',
				b: '(./reference-url-manager-translators)',
			},
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-url-manager/src/Translators/Url)',
				b: '(./reference-snap-preact-url-translator)',
			},
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-url-manager/src/Translators/QueryString)',
				b: '(./reference-url-manager-query-string-translator)',
			},
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-url-manager/src/linkers/react)',
				b: '(./reference-url-manager-react-linker)',
			},
			{
				a: '(https://github.com/athoscommerce/snap/tree/main/docs/REFERENCE_CONFIGURATION_MIDDLEWARE.md)',
				b: '(./reference-snap-preact-middleware)',
			},
			{ a: '(https://github.com/athoscommerce/snap/tree/main/docs/REFERENCE_VARIANTS.md)', b: '(./reference-variants)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-preact/components)', b: '(./preact-components)' },
			{ a: '(https://athoscommerce.github.io/snap/preact-components)', b: '(./preact-components)' },
			{ a: '(https://athoscommerce.github.io/snap/preact-components?params=', b: '(./preact-components?params=' },

			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-platforms/common)', b: '(./package-platforms-common)' },

			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-platforms/shopify)', b: '(./reference-platforms-shopify)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-platforms/magento2)', b: '(./reference-platforms-magento2)' },
			{ a: '(https://github.com/athoscommerce/snap/tree/main/packages/snap-platforms/bigcommerce)', b: '(./reference-platforms-bigcommerce)' },
		]);

	const systemDarkMode = window.matchMedia('(prefers-color-scheme: dark)');

	// where this site is served from, shared by the router and image URLs - GitHub Pages serves it under the repo
	// name (`/snap/`), every other host (localhost, 127.0.0.1, ...) from `/`. Only trust the first path segment on
	// GitHub Pages, or a deep-route reload served through 404.html would take the route itself as the base
	const siteBase = window.location.hostname.endsWith('github.io') ? `/${window.location.pathname.split('/')[1]}/` : '/';
	const siteRoot = `${window.location.origin}${siteBase}`;

	// images are referenced by their GitHub URL so they also render on GitHub - serve them from this site's
	// own copy instead, so the docs site shows the images of the checkout it was built from (dev, branch or main)
	const imageUrl =
		/https:\/\/(?:github\.com\/athoscommerce\/snap\/(?:blob|raw)\/main|raw\.githubusercontent\.com\/athoscommerce\/snap\/main|athoscommerce\.github\.io\/snap)\/images\/([^"'\s)?]+)(?:\?raw=true)?/gi;

	const modifyLinks = (markdown) => {
		replaces.forEach(function (replace) {
			markdown = markdown.replaceAll(replace.a, replace.b);
		});
		return markdown.replace(imageUrl, (_, path) => `${siteRoot}images/${path}`);
	};

	// the generated changelog uses `#` for minor and major releases but `##` for patches - give every version the
	// same level so they all render alike and show in the legend (which lists h2/h3); the page title stays `#`
	const changelogVersionHeading = /^# (?=\[?\d+\.\d+\.\d+)/gm;
	const prepareMarkdown = (file, markdown) => {
		if (/(^|\/)CHANGELOG\.md$/.test(file)) {
			markdown = markdown.replace(changelogVersionHeading, '## ');
		}
		return modifyLinks(markdown);
	};
	const App = {
		data() {
			return {
				documents,
				// an explicit choice from the toggle wins, otherwise follow the system setting
				darkMode: localStorage.getItem('darkMode') !== null ? localStorage.getItem('darkMode') === 'true' : systemDarkMode.matches,
				latestVersion: null,
				showVersionModal: false,
				versionCommandCopied: false,
			};
		},
		mounted() {
			this.applyDarkMode();

			// keep following the system setting until the toggle is used
			systemDarkMode.addEventListener('change', (e) => {
				if (localStorage.getItem('darkMode') !== null) return;
				this.darkMode = e.matches;
				this.applyDarkMode();
			});

			fetch('https://registry.npmjs.org/@athoscommerce/snap-preact/latest')
				.then((response) => response.json())
				.then((data) => {
					if (!data?.version) return;
					this.latestVersion = data.version;
					if (localStorage.getItem('versionModalDismissed') !== data.version) {
						setTimeout(() => {
							this.showVersionModal = true;
						}, 2000);
					}
				})
				.catch(() => {
					// silently ignore - banner just won't show if the registry is unreachable
				});
		},
		watch: {
			showVersionModal(open) {
				if (open) {
					document.addEventListener('keydown', this.onVersionModalKeydown);
					this.$nextTick(() => document.getElementById('version-modal-close')?.focus());
				} else {
					document.removeEventListener('keydown', this.onVersionModalKeydown);
				}
			},
		},
		methods: {
			toggleDarkMode() {
				this.darkMode = !this.darkMode;
				localStorage.setItem('darkMode', this.darkMode);
				this.applyDarkMode();
			},
			applyDarkMode() {
				document.body.classList.toggle('dark-mode', this.darkMode);
				window.renderMermaid?.({ redraw: true });
			},
			dismissVersionModal() {
				this.showVersionModal = false;
				localStorage.setItem('versionModalDismissed', this.latestVersion);
			},
			onVersionModalKeydown(e) {
				if (e.key === 'Escape') this.dismissVersionModal();
			},
			copyVersionCommand() {
				copyToClipboard('npm install @athoscommerce/snap-preact@latest')
					.then(() => {
						this.versionCommandCopied = true;
						setTimeout(() => {
							this.versionCommandCopied = false;
						}, 1500);
					})
					.catch(() => {
						// clipboard unavailable or denied - leave the button in its default state
					});
			},
		},
		computed: {
			routes() {
				const routeMap = this.documents.reduce((acc, section) => {
					section?.links?.forEach((link) => {
						if (link.route) {
							acc[link.route] = link;
						}

						link?.links?.forEach((sublink) => {
							if (sublink.route) {
								acc[sublink.route] = sublink;
							}
							if (sublink?.links) {
								sublink.links.forEach((subsublink) => {
									if (subsublink.route) {
										acc[subsublink.route] = subsublink;
									}
								});
							}
						});
					});

					return acc;
				}, {});

				return routeMap;
			},
		},
		template: `
            <div id="version-banner" v-if="latestVersion">
                <span>
                    <i class="fas fa-bolt"></i>
                    Snap is on version {{ latestVersion }} — run <code>npm install @athoscommerce/snap-preact@latest</code> to get the latest updates.
                </span>
            </div>
            <div id="app-body" :class="{ 'has-version-banner': latestVersion }">
                <Navigation :documents="documents"></Navigation>

                <div id="content-wrapper">
                    <router-view :routes="routes"></router-view>
                </div>
                <div class="theme-toggle">
                    <button @click="toggleDarkMode" :title="darkMode ? 'Switch to light mode' : 'Switch to dark mode'">
                        <i :class="darkMode ? 'fas fa-sun fa-2x' : 'fas fa-moon fa-2x'"></i>
                    </button>
                </div>
                <div id="ac-overlay"></div>
            </div>
            <div id="version-modal-overlay" v-if="showVersionModal" @click.self="dismissVersionModal">
                <div id="version-modal" role="dialog" aria-modal="true" aria-labelledby="version-modal-title">
                    <button id="version-modal-close" @click="dismissVersionModal" title="Dismiss" aria-label="Dismiss">
                        <i class="fas fa-times" aria-hidden="true"></i>
                    </button>
                    <i class="fas fa-bolt" aria-hidden="true"></i>
                    <h3 id="version-modal-title">Snap {{ latestVersion }} is available</h3>
                    <p>See what's new in the <router-link to="/changelog" @click="dismissVersionModal">changelog</router-link>, then run the following to update to the latest version:</p>
                    <div class="version-modal-code-wrapper">
                        <code>npm install @athoscommerce/snap-preact@latest</code>
                        <button type="button" class="copy-code-button" :class="{ copied: versionCommandCopied }" title="Copy to clipboard" @click="copyVersionCommand">
                            <i :class="versionCommandCopied ? 'fas fa-check' : 'fas fa-copy'"></i>
                        </button>
                    </div>
                </div>
            </div>
        `,
	};

	const app = Vue.createApp(App);

	app.component('Content', {
		props: ['routes'],
		template: `
            <div id="content" :class="{ 'markdown': routeData.type === 'markdown' }">
                <iframe v-if="routeData.type == 'iframe'" :src="routeData.url" id="frame" @load="onLoad"></iframe>
                <Markdown v-else-if="routeData.type == 'markdown'" :src="routeData.url" :prev="pagination.prev" :next="pagination.next" />
                <div id="searchWrapper"></div>
            </div>
        `,
		computed: {
			currentRoute() {
				return this.$route.path;
			},
			pagination() {
				return paginateDocs(documents, this.currentRoute);
			},
			routeData() {
				const params = this.$route.query.params || '';

				if (params && this.routes[this.currentRoute] && this.routes[this.currentRoute].url && this.routes[this.currentRoute].type === 'iframe') {
					const currentiFrameSrc = document.querySelector('iframe')?.src;
					let url = currentiFrameSrc || `${this.routes[this.currentRoute].url}${params}`;
					if (params.includes('&ac')) {
						url = `${this.routes[this.currentRoute].url}${params}`;
					}
					if (url.startsWith('http') && url.includes('/packages/')) {
						url = `./packages/${url.split('/packages/')[1]}`;
					}
					return { type: 'iframe', url };
				}

				return this.routes[this.currentRoute] || { type: 'markdown', url: './docs/404.md' };
			},
		},

		methods: {
			onLoad() {
				const mutations = [];
				// Select the node that will be observed for mutations
				const targetNode = document.getElementById('frame').contentWindow.document.querySelector('title');
				if (!targetNode) return;

				// Options for the observer (which mutations to observe)
				const config = { characterData: true, attributes: true, childList: true, subtree: true };

				// Callback function to execute when mutations are observed
				const callback = function (mutationsList) {
					mutations.push(mutationsList[0]);
					if (mutationsList.length && mutations.length > 1) {
						const url = mutationsList[0].target.baseURI;
						const params = encodeURIComponent(`?${url.split('?')[1]}`);
						const currentPath = window.location.pathname; // '/components-preact'
						const newRoute = `${currentPath}?params=${params}`;
						window.history.pushState({}, '', newRoute);
					}
				};

				// Create an observer instance linked to the callback function
				const observer = new MutationObserver(callback);

				// Start observing the target node for configured mutations
				observer.observe(targetNode, config);
			},
		},
	});

	app.component('Pagination', {
		props: ['prev', 'next'],
		template: `
            <div id="pagination" v-if="prev || next">
                <router-link v-if="prev" :to="prev.route" class="pagination-link pagination-prev">
                    <i class="fas fa-arrow-left"></i>
                    <span class="pagination-text">
                        <small>Previous</small>
                        {{ prev.label }}
                    </span>
                </router-link>
                <span v-else class="pagination-spacer"></span>

                <router-link v-if="next" :to="next.route" class="pagination-link pagination-next">
                    <span class="pagination-text">
                        <small>Next</small>
                        {{ next.label }}
                    </span>
                    <i class="fas fa-arrow-right"></i>
                </router-link>
                <span v-else class="pagination-spacer"></span>
            </div>
        `,
	});

	app.component('Markdown', {
		props: ['src', 'prev', 'next'],
		template: `
            <div id="markdown">
                <div v-html="markedHTML"></div>
                <Pagination :prev="prev" :next="next" />
            </div>
        `,
		data() {
			return {
				markdown: '',
			};
		},
		watch: {
			src() {
				this.getMarkdown(this.src);
			},
		},
		computed: {
			markedHTML() {
				return marked(this.markdown).replace(/<a\s+href=['"]https:\/\/[^'"]*['"]/g, (match) => {
					// external links should open in a new tab
					return match.replace('<a ', '<a target="_blank" rel="noopener noreferrer" ');
				});
			},
		},
		created() {
			this.getMarkdown(this.src);
		},
		updated() {
			window.postRenderModifications();
		},
		methods: {
			async getMarkdown(file) {
				if (Array.isArray(file)) {
					this.markdown = '';
					const markdowns = await Promise.all(
						file.map(async (file) => {
							const response = await fetch(file);
							let text = await response.text();
							return prepareMarkdown(file, text);
						})
					);
					this.markdown = markdowns.join('\n');
				} else {
					this.markdown = '';
					const response = await fetch(file);
					let text = await response.text();
					this.iframe = '';
					this.markdown = prepareMarkdown(file, text);
				}
			},
		},
	});

	app.component('Link', {
		props: ['link', 'active'],
		template: `
            <router-link v-if="link.route && !link.hidden" :key="link.route" :to="'' + link.route" :class="{ 'active': active }">
                {{link.label}}
            </router-link>
    
            <a v-else-if="link.type == 'external'" :href="link.url" target="_blank">
                {{link.label}}
                <i v-if="link.icon" :class="link.icon"></i>
            </a>
        `,
	});

	app.component('Navigation', {
		props: ['documents'],
		components: ['Link'],
		data() {
			return {
				navVisible: window.innerWidth < 768 ? false : true,
			};
		},
		computed: {
			currentRoute() {
				return this.$route.path;
			},
		},
		methods: {
			toggleNav() {
				this.navVisible = !this.navVisible;
			},
			inRoute(link) {
				if (link?.route) {
					const includedRoutes = [link.route];

					link.links?.forEach((sublink) => {
						includedRoutes.push(sublink.route);
						if (sublink?.links) {
							sublink.links.forEach((subsublink) => includedRoutes.push(subsublink.route));
						}
					});

					return includedRoutes.includes(this.currentRoute);
				}
			},
		},
		template: `
            <div id="navigation-wrapper">
                <router-link :key="'/'" :to="'/'">
                    <div id="header">
                        <div class="logo-container">
                            <img src="./images/logo-snap.svg"/>
                        </div>
                    </div>
                </router-link>
				<span class="collapseNav" @click="toggleNav"><i class="fas fa-bars fa-2x"></i></span>
                <div id="search-container">
				</div>
                <div id="navigation" :class="{ visible: navVisible }" >
                    <div v-for="section in documents" class="section">
                        <h3>{{ section.categoryName }}</h3>
                        <ul class="links">
                            <li v-for="link in section.links" :style="link.style">
                                <Link :link="link" :active="inRoute(link)" />

                                <ul v-if="link.links && inRoute(link)" class="sublinks">
                                    <li v-for="sublink in link.links" :style="sublink.style">
                                        <Link :link="sublink" :active="inRoute(sublink)"/>
                                        <ul v-if="sublink?.links && inRoute(sublink)" class="sublinks">
                                            <li v-for="subsublink in sublink.links" :style="subsublink.style">
                                                <Link :link="subsublink" :active="inRoute(subsublink)"/>
                                            </li>
                                        </ul>
                                    </li>
                                </ul>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        `,
	});

	const routes = [
		{ path: '/', component: app.component('Content') },
		// previously misspelled route, kept so existing links still resolve
		{ path: '/build-deploy-ckecklist', redirect: '/build-deploy-checklist' },
		// routes dropped in the docs overhaul, kept so existing links still resolve
		{ path: '/reference-instantiator-recommendation', redirect: '/reference-snap-preact-instantiators' },
		{ path: '/reference-platforms', redirect: '/package-platforms-common' },
		// changelog route removed in 2025, restored as `/changelog`
		{ path: '/dev-changelog', redirect: '/changelog' },
		{ path: '/:path', component: app.component('Content') },
		{ path: '/:pathMatch(.*)', component: app.component('Content') },
	];

	const router = VueRouter.createRouter({
		history: VueRouter.createWebHistory(siteBase),
		routes,
	});
	router.afterEach((to, from) => {
		if (to.path !== from.path) {
			// close navigation on mobile upon changing routes (not applicable to initial load)
			if (window.innerWidth < 768 && document.getElementById('navigation')?.classList.contains('visible')) {
				document.querySelector('.collapseNav')?.click();
			}

			// invoked here to handle removal when iframe is rendered
			document.querySelector('.legend')?.remove();
		}
	});

	app.use(router);

	app.mount('#app');

	const SCROLL_TO_HEADING_DELAY = 2000;
	const DEBOUNCE_DELAY = 100;
	let removeLegendScrollListener;
	let headingObservers = [];
	window.postRenderModifications = function () {
		// observers from the previous render would keep updating the legend with stale state
		headingObservers.forEach((observer) => observer.disconnect());
		headingObservers = [];

		let headingIdsInView = [];
		// page scroll position a legend click or URL hash left the reader at - its heading stays active until they scroll away
		let legendPinScrollTop = null;
		let hashId = window.location.hash.split('#')[1];
		if (hashId) {
			// browsers percent-encode non-ASCII characters (eg. emoji) in the URL fragment;
			// heading ids are plain unicode text, so decode before matching against them
			try {
				hashId = decodeURIComponent(hashId);
			} catch {
				// malformed percent-encoding - fall back to the raw value
			}
		}
		// prevents the legend from updating while scrolling to the url hash heading (only set once that heading is found)
		let preventLegendUpdate = false;
		// heading the url hash points to - scrolled to at the end, once the legend and other page changes have settled the layout
		let hashHeading = null;
		if (hashId) {
			const heading = document.getElementById(hashId);
			if (heading && createHeadingId(heading) === hashId) {
				hashHeading = heading;
				preventLegendUpdate = true;
			} else {
				// handle redirects of old routes
				if (hashId === '/') {
					router.replace('/');
				} else if (hashId.match(/^\/components-preact/)) {
					router.replace(hashId.replace(/^\/components-preact/, '/preact-components'));
				} else if (hashId.match(/^\/integration-recommendations/)) {
					router.replace('/snap-recommendations-integration');
				} else if (hashId.match(/^\/snap-recommendations-legacy/)) {
					router.replace('/snap-recommendations-legacy');
				} else if (hashId.match(/^\/start-preact/)) {
					router.replace('/getting-started');
				} else if (hashId.match(/^\/start-preact-events/)) {
					router.replace('/reference-snap-preact-middleware');
				} else if (hashId.match(/^\/start-github/)) {
					router.replace('/build-deploy');
				} else if (hashId.match(/^\/start-setup/)) {
					router.replace('/snap-setup');
				}
			}
		}

		// render ```mermaid blocks as diagrams (before highlighting, which would otherwise color them as code)
		renderMermaid();

		// highlight code blocks
		document.querySelectorAll('pre code').forEach((block) => {
			hljs.highlightElement(block);
		});

		// add copy-to-clipboard buttons to code blocks
		document.querySelectorAll('#markdown pre').forEach((pre) => {
			if (pre.querySelector('.copy-code-button')) return;

			const button = document.createElement('button');
			button.type = 'button';
			button.className = 'copy-code-button';
			button.title = 'Copy to clipboard';
			button.innerHTML = '<i class="fas fa-copy"></i>';

			button.addEventListener('click', () => {
				const code = pre.querySelector('code')?.innerText ?? pre.innerText;
				copyToClipboard(code)
					.then(() => {
						button.innerHTML = '<i class="fas fa-check"></i>';
						button.classList.add('copied');
						window.setTimeout(() => {
							button.innerHTML = '<i class="fas fa-copy"></i>';
							button.classList.remove('copied');
						}, 1500);
					})
					.catch(() => {
						// clipboard unavailable or denied - leave the button in its default state
					});
			});

			pre.appendChild(button);
		});

		// make GFM task-list checkboxes interactive and persist checked state per page
		const checklistStorageKey = (checkbox) => `checklist:${window.location.pathname}:${checkbox.closest('li').textContent.trim()}`;
		const checklistBoxes = document.querySelectorAll('#markdown li input[type="checkbox"]');
		if (checklistBoxes.length) {
			checklistBoxes.forEach((checkbox) => {
				if (checkbox.dataset.checklistInit) return;
				checkbox.dataset.checklistInit = 'true';
				checkbox.disabled = false;

				const item = checkbox.closest('li');
				checkbox.checked = localStorage.getItem(checklistStorageKey(checkbox)) === 'true';
				item.classList.toggle('checked', checkbox.checked);

				checkbox.addEventListener('change', () => {
					localStorage.setItem(checklistStorageKey(checkbox), checkbox.checked);
					item.classList.toggle('checked', checkbox.checked);
					updateChecklistProgress();
				});
			});

			updateChecklistProgress();
		}

		function updateChecklistProgress() {
			const boxes = document.querySelectorAll('#markdown li input[type="checkbox"]');
			const total = boxes.length;
			if (!total) return;
			const checked = document.querySelectorAll('#markdown li input[type="checkbox"]:checked').length;

			let bar = document.getElementById('checklist-progress');
			if (!bar) {
				bar = document.createElement('div');
				bar.id = 'checklist-progress';
				bar.innerHTML = `
                    <div class="checklist-progress-track"><div class="checklist-progress-fill"></div></div>
                    <span class="checklist-progress-text"></span>
                    <button type="button" class="checklist-reset-button" title="Uncheck all items">
                        <i class="fas fa-rotate-left"></i> Reset
                    </button>
                `;
				document.querySelector('#markdown h1')?.after(bar);

				bar.querySelector('.checklist-reset-button').addEventListener('click', () => {
					document.querySelectorAll('#markdown li input[type="checkbox"]').forEach((box) => {
						localStorage.removeItem(checklistStorageKey(box));
						box.checked = false;
						box.closest('li').classList.remove('checked');
					});
					updateChecklistProgress();
				});
			}

			bar.querySelector('.checklist-progress-fill').style.width = `${(checked / total) * 100}%`;
			bar.querySelector('.checklist-progress-text').textContent = `${checked} / ${total} complete`;
		}

		// the content scrolls inside `#content-wrapper` where the legend shows, and the document scrolls on mobile
		function getContentScroller() {
			const wrapper = document.getElementById('content-wrapper');
			return wrapper && wrapper.scrollHeight > wrapper.clientHeight ? wrapper : document.scrollingElement;
		}

		// reaching the bottom doesn't always change which headings are in view, so re-check on scroll too
		const handleScroll = debounce(() => updateLegend(), DEBOUNCE_DELAY);
		removeLegendScrollListener?.();
		const contentWrapper = document.getElementById('content-wrapper');
		contentWrapper?.addEventListener('scroll', handleScroll);
		window.addEventListener('scroll', handleScroll);
		removeLegendScrollListener = () => {
			contentWrapper?.removeEventListener('scroll', handleScroll);
			window.removeEventListener('scroll', handleScroll);
		};

		function updateLegend(id) {
			if (preventLegendUpdate && !id) return;

			const scroller = getContentScroller();
			if (!id && legendPinScrollTop !== null) {
				if (scroller.scrollTop === legendPinScrollTop) return;
				legendPinScrollTop = null;
			}

			const previousItem = document.querySelector('.legend a.active');
			document.querySelectorAll(`.legend a`).forEach((item) => {
				item.classList.remove('active');
			});
			// the last section can't scroll up far enough to be the first heading in view, so at the bottom it's the active one
			const atBottom = scroller.scrollHeight > scroller.clientHeight && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
			const activeHeadingId = id || (atBottom ? headingsRaw[headingsRaw.length - 1]?.id : headingIdsInView[0]);
			const legendItem = document.querySelector(`.legend a[data-id="${activeHeadingId}"]`);
			if (legendItem) {
				legendItem.classList.add('active');
				// only follow changes, so a reader scrolling the legend themselves isn't pulled back
				if (legendItem !== previousItem) scrollLegendToItem(legendItem);
			}
		}

		// scrolls the legend's own list (never the page) so a long legend follows the active item,
		// centering it when it's out of view so the sections around it show too
		function scrollLegendToItem(item, behavior = 'smooth') {
			const container = item.closest('.legend-container');
			if (!container || container.scrollHeight <= container.clientHeight) return;

			const itemRect = item.getBoundingClientRect();
			const containerRect = container.getBoundingClientRect();
			if (itemRect.top >= containerRect.top && itemRect.bottom <= containerRect.bottom) return;

			const offset = itemRect.top - containerRect.top - (container.clientHeight - itemRect.height) / 2;
			container.scrollTo({ top: container.scrollTop + offset, behavior });
		}

		// update active legend item when clicked
		// setTimeout is needed to prevent the legend from updating if observer fires
		window.updateLegend = (id) => {
			router.push({ hash: '#' + id });
			document.getElementById(id).scrollIntoView({ behavior: 'instant' });
			legendPinScrollTop = getContentScroller().scrollTop;
			setTimeout(() => updateLegend(id), 1);
		};

		// adds an id to a heading for permalinks and handles clicks to copy to clipboard
		const addPermalink = (heading) => {
			heading.role = 'link';
			const id = createHeadingId(heading);
			heading.id = id;
			// re-renders that keep the same markdown (eg. two routes sharing one README) reuse the heading elements
			if (heading.dataset.permalink) return id;
			heading.dataset.permalink = 'true';
			heading.addEventListener('click', () => {
				const url = window.location.origin + window.location.pathname + '#' + id;
				router.push({ hash: '#' + id });
				copyToClipboard(url)
					.then(() => {
						const span = document.createElement('span');
						span.textContent = 'Permalink copied!';
						span.classList.add('permalink');
						heading.prepend(span);
						window.setTimeout(function () {
							span.remove();
						}, SCROLL_TO_HEADING_DELAY);
					})
					.catch(() => {
						// clipboard unavailable or denied - the URL hash still updates, just skip the "copied" note
					});
			});
			return id;
		};

		// the page title is linkable too, but shows as the legend title rather than a legend item
		const titleHeading = document.querySelector('#content h1');
		const titleId = titleHeading ? addPermalink(titleHeading) : null;

		const headingsRaw = Array.from(document.querySelectorAll('#content h2, #content h3'));
		const headings = headingsRaw.map((heading) => {
			addPermalink(heading);
			const observer = new IntersectionObserver((entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						headingIdsInView.push(entry.target.id);
					} else {
						headingIdsInView = headingIdsInView.filter((item) => item !== entry.target.id);
					}
					headingIdsInView.sort((a, b) => {
						const aIndex = headingsRaw.findIndex((h) => h.id === a);
						const bIndex = headingsRaw.findIndex((h) => h.id === b);
						return aIndex - bIndex;
					});
					updateLegend();
				});
			});
			observer.observe(heading);
			headingObservers.push(observer);
			return heading;
		});

		// adds a legend to the top of the page with links to the headings
		if (headings.length) {
			const legend = document.createElement('div');
			legend.classList.add('legend');
			legend.innerHTML =
				`<div class="legend-container">` +
				(titleHeading
					? `<div class="legend-title"><a href="javascript:void(0)" onclick="updateLegend('${titleId}')">${titleHeading.textContent}</a></div>`
					: '') +
				`
						<ul>
							${headings
								.map((h) => {
									const id = h.id;
									const text = h.textContent;
									const level = h.tagName.toLowerCase();
									return `<li class="${level}" onclick="updateLegend('${id}')"><a href="javascript:void(0)" data-id="${id}" class="${
										hashId === id ? 'active' : ''
									}">${text}</a></li>`;
								})
								.join('')}
						</ul>
				</div>`;
			document.getElementById('content').prepend(legend);
			// scroll active legend item into view
			const activeLegendItem = document.querySelector('.legend a.active');
			if (activeLegendItem) {
				scrollLegendToItem(activeLegendItem, 'instant');
			}
		}

		// scroll to the url hash heading last - adding the legend narrows the content and makes the page taller,
		// so a scroll started before it is capped at the shorter page and stops short of headings near the bottom
		if (hashHeading) {
			hashHeading.scrollIntoView({ behavior: 'smooth' });
			hashHeading.classList.add('scrolled-to');
			window.setTimeout(function () {
				hashHeading.classList.remove('scrolled-to');
				preventLegendUpdate = false;
				legendPinScrollTop = getContentScroller().scrollTop;
			}, SCROLL_TO_HEADING_DELAY);
		}
	};

	// navigator.clipboard only exists in secure contexts (https, localhost), and a write can still be denied
	function copyToClipboard(text) {
		if (!navigator.clipboard) return Promise.reject(new Error('clipboard unavailable'));
		return navigator.clipboard.writeText(text);
	}

	function debounce(func, wait) {
		let timeout;
		return function executedFunction(...args) {
			const later = () => {
				clearTimeout(timeout);
				func(...args);
			};
			clearTimeout(timeout);
			timeout = setTimeout(later, wait);
		};
	}

	// converts `pre > code.language-mermaid` blocks into diagrams, keeping the source so they can be redrawn for a theme change
	// mermaid is large, so it is only loaded the first time a page has a diagram
	const MERMAID_SRC = 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js';
	let mermaidLoading;
	function loadMermaid() {
		mermaidLoading ??= new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = MERMAID_SRC;
			script.onload = resolve;
			script.onerror = () => {
				// allow a later page to retry
				mermaidLoading = undefined;
				reject(new Error('failed to load mermaid'));
			};
			document.head.appendChild(script);
		});
		return mermaidLoading;
	}

	function renderMermaid({ redraw = false } = {}) {
		document.querySelectorAll('#markdown pre > code.language-mermaid').forEach((code) => {
			const diagram = document.createElement('div');
			diagram.className = 'mermaid';
			diagram.dataset.source = code.textContent;
			diagram.textContent = code.textContent;
			code.parentElement.replaceWith(diagram);
		});

		const diagrams = Array.from(document.querySelectorAll('#markdown .mermaid')).filter((diagram) => redraw || !diagram.dataset.processed);
		if (!diagrams.length) return;

		diagrams.forEach((diagram) => {
			diagram.removeAttribute('data-processed');
			diagram.textContent = diagram.dataset.source;
		});
		loadMermaid()
			.then(() => {
				window.mermaid.initialize({ startOnLoad: false, theme: document.body.classList.contains('dark-mode') ? 'dark' : 'default' });
				return window.mermaid.run({ nodes: diagrams });
			})
			.catch((err) => console.error('mermaid render failed', err));
	}
	window.renderMermaid = renderMermaid;

	function createHeadingId(heading) {
		return heading.id || 'id-' + heading.textContent.toLowerCase().replace(/ /g, '-');
	}
});
