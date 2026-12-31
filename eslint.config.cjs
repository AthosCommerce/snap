const tsPlugin = require('@typescript-eslint/eslint-plugin');
const prettierConfig = require('eslint-config-prettier');
const snapConfigPlugin = require('@athoscommerce/snap-preact/eslintplugin');

const testFiles = ['**/*.test.ts', '**/*.test.tsx'];

// the parts of the selectors for tests that check nothing, in the last config below
const EXPECT = 'CallExpression[callee.name="expect"]';
const EXPECT_CHAIN =
	'MemberExpression:matches([object.callee.name="expect"], [object.object.callee.name="expect"], [object.object.object.callee.name="expect"])';
const MODIFIER = '/^(not|resolves|rejects)$/';
const FOR_EACH = 'CallExpression[callee.property.name="forEach"]';

module.exports = [
	{
		ignores: [
			// the unit tests in a test/ folder are linted, and its other files are not
			'**/test/**/*',
			'!**/test/**/',
			...testFiles.map((pattern) => `!**/test/${pattern}`),
			'**/.*',
			'**/.*/**',
			'**/docs',
			'**/dist/**',
			'packages/snapps/**',
			'**/coverage/**',
			'**/tests/**',
			'**/mocks/**',
			'**/__tests__/**',
			'**/__mocks__/**',
			'**/jest.config.js',
		],
	},
	// tests get the parser and the plugin, and none of the rules: only the last config below is for them
	...tsPlugin.configs['flat/recommended'].map((config) => (config.rules ? { ...config, ignores: testFiles } : config)),
	{
		ignores: testFiles,
		languageOptions: {
			ecmaVersion: 2020,
		},
		settings: {
			preact: {
				pragma: 'h',
			},
		},
		rules: {
			'no-debugger': 'error',
			'@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': 'allow-with-description' }],
			'@typescript-eslint/no-explicit-any': 'off',

			// todo turn these on
			'@typescript-eslint/no-non-null-assertion': 'off',
			'@typescript-eslint/no-non-null-asserted-optional-chain': 'off',

			'@typescript-eslint/no-empty-function': 'error',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					varsIgnorePattern: '^(h|jsx|_+)$',
					// typescript-eslint v8 changed the default to 'all'
					caughtErrors: 'none',
				},
			],
			// added to recommended in typescript-eslint v8; codebase relies on short-circuit expression statements
			'@typescript-eslint/no-unused-expressions': 'off',
		},
	},
	{
		// disables ESLint rules from @typescript-eslint/eslint-plugin that would conflict with prettier —
		// applied after the base rules above so it wins the cascade for any overlapping rule
		rules: prettierConfig.rules,
	},
	{
		// the Snap config rules and their severities, registered under the 'snap-config' name they use
		files: ['**/index.ts', '**/index.tsx'],
		...snapConfigPlugin.configs.recommended,
	},
	{
		// Only these files actually author `theme.overrides` config today. Typed linting
		// (parserOptions.project) is scoped narrowly here, not onto the broad **/index.ts
		// glob above, since it requires building a real ts.Program for every matching file -
		// fine for a couple of app entry points, wasteful across the whole monorepo's ~150
		// index.ts/tsx barrel files. It powers override-selectors' ADVISORY typed checks
		// (inline squiggles on bad theme-override selectors/props at the exact location);
		// correctness does not depend on it - the compiler enforces the same rules through
		// validateTemplatesConfig's conditional return type. Without typed linting those
		// squiggles silently no-op - see packages/snap-preact/eslint/src/rules/override-selectors.cjs.
		files: ['packages/snap-preact-demo/*/src/index.{ts,tsx}'],
		languageOptions: {
			parserOptions: {
				project: './packages/snap-preact-demo/tsconfig.json',
				tsconfigRootDir: __dirname,
			},
		},
	},
	{
		// Preact packages: `react` only resolves through the preact/compat bundler alias
		files: ['packages/snap-preact/**', 'packages/snap-preact-demo/**'],
		ignores: testFiles,
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{ name: 'react', message: "Import from 'preact' or 'preact/hooks' instead." },
						{ name: 'react-dom', message: "Import from 'preact' instead." },
					],
					patterns: [{ group: ['react/*', 'react-dom/*'], message: "Import from 'preact' instead." }],
				},
			],
		},
	},
	{
		// build-time webpack helpers consumed via require() by project webpack configs — must remain CommonJS
		files: ['packages/snap-preact/webpack/**/*.js'],
		languageOptions: {
			sourceType: 'script',
		},
		rules: {
			'@typescript-eslint/no-require-imports': 'off',
		},
	},
	{
		// .cjs files are CommonJS by definition — require() is their import mechanism
		files: ['**/*.cjs'],
		languageOptions: {
			sourceType: 'commonjs',
		},
		rules: {
			'@typescript-eslint/no-require-imports': 'off',
		},
	},
	{
		// Tests get this rule only. It finds the ones that pass whatever the code does.
		files: testFiles,
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector: `:not(MemberExpression, CallExpression) > ${EXPECT_CHAIN}[property.name!=${MODIFIER}]`,
					message: 'This matcher is never called, so it checks nothing. Add the parentheses: `expect(a).toBeDefined()`.',
				},
				{
					selector: `:matches(ExpressionStatement, AwaitExpression, CallExpression > ArrowFunctionExpression) > :matches(${EXPECT}, ${EXPECT_CHAIN}[property.name=${MODIFIER}])`,
					message: 'This `expect` has no matcher, so it checks nothing. Add one: `expect(a).toBe(5)`, not `expect(a == 5)`.',
				},
				{
					selector: `${FOR_EACH} > :function[async=true]`,
					message: '`forEach` does not wait for an async callback, so the test can end before its checks run. Write a `for...of` loop.',
				},
				{
					selector: `:matches(ExpressionStatement, ${FOR_EACH} > ArrowFunctionExpression) > CallExpression[callee.name="waitFor"]`,
					message: 'Nothing waits for this `waitFor`, so the test can end before its checks run. Write `await waitFor(...)`.',
				},
			],
		},
	},
];
