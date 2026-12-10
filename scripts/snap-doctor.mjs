#!/usr/bin/env node
// snap-doctor: checks that the monorepo dev environment, and any snapps co-developed under
// packages/snapps/*, are set up so local @athoscommerce/* packages are actually the ones in use.
//
// Usage:
//   npm run doctor                      # environment + every snapp
//   npm run doctor -- --snapp <name>    # environment + one snapp
//   npm run doctor -- --json            # machine-readable (for assistants)
//   npm run doctor -- --live            # also the browser for live-storefront checks (testing/manual.md §4)
//
// Read-only: it never installs, builds, edits or deletes anything. Each failing check prints the
// command that fixes it. Procedure and background: docs/skills/setup/README.md and setup/snapps.md.

import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const snappArgIndex = args.indexOf('--snapp');
const ONLY_SNAPP = snappArgIndex >= 0 ? args[snappArgIndex + 1] : undefined;
const LIVE = args.includes('--live');

const results = [];
const record = (scope, check, status, detail, fix) => results.push({ scope, check, status, detail, fix });

const readJson = (file) => {
	try {
		return JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch {
		return undefined;
	}
};
const exists = (file) => fs.existsSync(file);
const isSymlink = (file) => {
	try {
		return fs.lstatSync(file).isSymbolicLink();
	} catch {
		return false;
	}
};
const sh = (cmd, cwd = ROOT) => {
	try {
		return execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'ignore'] })
			.toString()
			.trim();
	} catch {
		return undefined;
	}
};
const portInUse = (port) =>
	new Promise((resolve) => {
		const server = net.createServer();
		server.once('error', () => resolve(true));
		server.once('listening', () => server.close(() => resolve(false)));
		server.listen(port, '127.0.0.1');
	});
const newestMtime = (dir) => {
	let newest = 0;
	const walk = (current) => {
		let entries = [];
		try {
			entries = fs.readdirSync(current, { withFileTypes: true });
		} catch {
			return;
		}
		for (const entry of entries) {
			if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
			const full = path.join(current, entry.name);
			if (entry.isDirectory()) walk(full);
			else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) newest = Math.max(newest, fs.statSync(full).mtimeMs);
		}
	};
	walk(dir);
	return newest;
};

// ---------------------------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------------------------
const lerna = readJson(path.join(ROOT, 'lerna.json'));
const rootPkg = readJson(path.join(ROOT, 'package.json'));
const snapVersion = lerna?.version;

const nodeMajor = Number(process.versions.node.split('.')[0]);
record(
	'env',
	'Node.js version',
	nodeMajor >= 24 ? 'pass' : 'fail',
	`node ${process.versions.node} (CI uses 24, see .github/workflows/test.yml)`,
	'Install Node 24 (e.g. `nvm install 24 && nvm use 24`).'
);

const npmVersion = sh('npm -v');
const npmMajor = Number((npmVersion || '0').split('.')[0]);
record(
	'env',
	'npm version',
	npmMajor >= 10 ? 'pass' : 'warn',
	`npm ${npmVersion ?? 'not found'} (docs/SNAP_SETUP.md recommends 10+)`,
	'Upgrade npm: `npm i -g npm@latest`.'
);

const nativeTs = readJson(path.join(ROOT, 'node_modules/@typescript/native/package.json'));
record(
	'env',
	'Root install (npm ci)',
	exists(path.join(ROOT, 'node_modules/.bin/tsc')) && nativeTs ? 'pass' : 'fail',
	nativeTs
		? `local tsc resolves to @typescript/native ${nativeTs.version}`
		: 'node_modules missing or incomplete; npx tsc would fall through to a global compiler',
	'Run `npm ci` at the repo root (never `npm install` unless co-developing a snapp, see setup/snapps.md).'
);

const huskyInstalled = exists(path.join(ROOT, '.husky/_/husky.sh'));
record(
	'env',
	'Husky pre-commit hook',
	huskyInstalled ? 'pass' : 'warn',
	huskyInstalled ? 'lint-staged runs on commit' : '.husky/_ missing, so lint-staged will not run on commit',
	'Run `npm run prepare` (husky install).'
);

// Build output: Jest needs none, but Cypress, the demo and every snapp consume packages/*/dist.
const libraryPackages = fs
	.readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && entry.name.startsWith('snap-') && entry.name !== 'snap-preact-demo')
	.map((entry) => entry.name);
const missingDist = [];
const staleDist = [];
for (const name of libraryPackages) {
	const pkgDir = path.join(ROOT, 'packages', name);
	const distDir = path.join(pkgDir, 'dist', 'esm');
	if (!exists(distDir)) {
		missingDist.push(name);
		continue;
	}
	const distTime = fs.statSync(distDir).mtimeMs;
	if (newestMtime(pkgDir) > distTime) staleDist.push(name);
}
record(
	'env',
	'Package builds (dist/esm)',
	missingDist.length ? 'fail' : staleDist.length ? 'warn' : 'pass',
	missingDist.length
		? `no dist for: ${missingDist.join(', ')}`
		: staleDist.length
		? `source newer than dist for: ${staleDist.join(', ')}`
		: `${libraryPackages.length} packages built`,
	'Run `npm run build` (ESM-only, enough for Cypress, the demo and snapps), or keep `npm run dev` watchers running.'
);

const ports = { 2222: 'demo dev server', 3333: 'snapp dev server', 6006: 'Storybook', 6007: 'Storybook matrix' };
const busy = [];
for (const [port, label] of Object.entries(ports)) if (await portInUse(Number(port))) busy.push(`${port} (${label})`);
record(
	'env',
	'Dev ports',
	busy.length ? 'info' : 'pass',
	busy.length ? `in use: ${busy.join(', ')}. Fine if that is your own running server` : 'all free',
	'Stop the other process, or set SNAP_DEV_PORT for the demo / change devServer.port in the snapp webpack.dev.js.'
);

// ---------------------------------------------------------------------------------------------
// Snapps
// ---------------------------------------------------------------------------------------------
const snappsDir = path.join(ROOT, 'packages/snapps');
const snapps = exists(snappsDir)
	? fs
			.readdirSync(snappsDir, { withFileTypes: true })
			.filter((entry) => entry.isDirectory() && exists(path.join(snappsDir, entry.name, 'package.json')))
			.map((entry) => entry.name)
			.filter((name) => !ONLY_SNAPP || name === ONLY_SNAPP)
	: [];

if (ONLY_SNAPP && !snapps.length)
	record(
		`snapp:${ONLY_SNAPP}`,
		'Snapp present',
		'fail',
		`packages/snapps/${ONLY_SNAPP}/package.json not found`,
		'Clone it: `git clone git@github.com:snap-implementations/<site>.git packages/snapps/<site>`.'
	);
if (!snapps.length && !ONLY_SNAPP)
	record(
		'snapps',
		'Snapps present',
		'info',
		'no snapps under packages/snapps/ (only needed for implementation co-development)',
		'See docs/skills/setup/snapps.md.'
	);

const overrides = rootPkg?.overrides || {};
const snapPreactPeers = readJson(path.join(ROOT, 'packages/snap-preact/package.json'))?.peerDependencies || {};
const portsSeen = new Map();

for (const name of snapps) {
	const scope = `snapp:${name}`;
	const dir = path.join(snappsDir, name);
	const pkg = readJson(path.join(dir, 'package.json')) || {};
	const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
	const meta = pkg.athos || pkg.searchspring || {};

	// 1. Snap version must equal lerna.json, or npm installs a registry copy instead of linking.
	const athosDeps = Object.entries(deps).filter(([dep]) => dep.startsWith('@athoscommerce/snap'));
	const mismatched = athosDeps.filter(([, version]) => version.replace(/^[\^~]/, '') !== snapVersion);
	record(
		scope,
		'Snap version matches lerna.json',
		!athosDeps.length ? 'warn' : mismatched.length ? 'fail' : 'pass',
		!athosDeps.length
			? 'no @athoscommerce/snap-* dependency found'
			: mismatched.length
			? `${mismatched.map(([d, v]) => `${d}@${v}`).join(', ')} vs lerna.json ${snapVersion}`
			: `all @athoscommerce/snap-* at ${snapVersion}`,
		`Set each @athoscommerce/snap-* dependency in packages/snapps/${name}/package.json to "${snapVersion}", then \`npm install\` at the repo root.`
	);

	// 2. Runtime pins must match root overrides / snap-preact peers (one preact, one mobx).
	const runtimeIssues = [];
	for (const dep of ['preact', 'mobx', 'mobx-react-lite']) {
		const want = overrides[dep] || snapPreactPeers[dep];
		if (deps[dep] && want && deps[dep].replace(/^[\^~]/, '') !== want.replace(/^[\^~]/, ''))
			runtimeIssues.push(`${dep} ${deps[dep]} (root wants ${want})`);
	}
	record(
		scope,
		'preact / mobx aligned with root',
		runtimeIssues.length ? 'fail' : 'pass',
		runtimeIssues.length ? runtimeIssues.join(', ') : 'aligned',
		'Match the versions in root package.json `overrides` and snap-preact `peerDependencies`.'
	);

	// 3. Linked, not installed: there must be no nested @athoscommerce copy shadowing the workspace link.
	const nested = path.join(dir, 'node_modules/@athoscommerce');
	const rootLink = path.join(ROOT, 'node_modules/@athoscommerce/snap-preact');
	const linked = !exists(nested) && isSymlink(rootLink);
	record(
		scope,
		'Uses local packages (workspace link)',
		linked ? 'pass' : 'fail',
		linked
			? '@athoscommerce/* resolve to packages/snap-* via root node_modules symlinks'
			: exists(nested)
			? `nested registry copy at packages/snapps/${name}/node_modules/@athoscommerce shadows the local packages`
			: 'root node_modules/@athoscommerce/snap-preact is not a workspace symlink',
		'Fix the versions (check above), then `npm run clean && npm install` at the repo root.'
	);

	// 4. No duplicate runtimes inside the snapp.
	const dupes = ['preact', 'mobx', 'mobx-react-lite'].filter((dep) => exists(path.join(dir, 'node_modules', dep)));
	record(
		scope,
		'No duplicate preact / mobx',
		dupes.length ? 'fail' : 'pass',
		dupes.length ? `nested copies: ${dupes.join(', ')}. Two runtimes break hooks and observers` : 'single hoisted runtime',
		'Align versions with root overrides, then reinstall at the root.'
	);

	// 5. Metadata the snapfu tooling relies on.
	const siteIds = Object.keys(meta.siteId || {});
	const isTemplates = meta.distribution === 'templates';
	record(
		scope,
		'package.json athos block',
		siteIds.length ? 'pass' : 'warn',
		siteIds.length
			? `siteId ${siteIds.join(', ')} · ${isTemplates ? 'Snap Templates' : 'standard Snap'} · scaffold ${meta.scaffold ?? 'unknown'}`
			: 'no athos.siteId; snapfu commands will not know the site',
		'Add the `athos.siteId` map (see docs/BUILD_DEPLOY.md).'
	);

	// 6. Universal bundles: babel include must cover symlink realpaths.
	const universal = path.join(dir, 'webpack.universal.js');
	if (exists(universal)) {
		const source = fs.readFileSync(universal, 'utf8');
		const ok = source.includes("path.resolve(__dirname, '../../')") || source.includes('universalTranspilationRule');
		record(
			scope,
			'Universal build transpiles local packages',
			ok ? 'pass' : 'warn',
			ok
				? 'include covers workspace realpaths'
				: 'babel-loader include only matches node_modules/@athoscommerce; symlinked packages resolve to packages/snap-*, so universal builds skip transpiling them',
			"Only when testing universal bundles: add path.resolve(__dirname, '../../') to the babel-loader include (packages/snapps/README.md). Do not commit it to the implementation."
		);
	}

	// 7. Unique dev port per snapp.
	const devConfig = path.join(dir, 'webpack.dev.js');
	if (exists(devConfig)) {
		const port = (fs.readFileSync(devConfig, 'utf8').match(/port:\s*(\d+)/) || [])[1];
		if (port) portsSeen.set(port, [...(portsSeen.get(port) || []), name]);
	}

	// 8. Own git repo, ignored by the monorepo.
	const ownGit = exists(path.join(dir, '.git'));
	const ignored = sh(`git check-ignore -q packages/snapps/${name} && echo yes`) === 'yes';
	record(
		scope,
		'Separate git repo, ignored by monorepo',
		ownGit && ignored ? 'pass' : 'warn',
		`${ownGit ? 'has its own .git' : 'no .git (changes cannot be pushed to the implementation)'}; ${
			ignored ? 'gitignored by snap' : 'NOT gitignored by snap'
		}`,
		'Clone implementations from snap-implementations into packages/snapps/<site>.'
	);

	// 9. Mockup page loads the dev bundle.
	const publicDir = path.join(dir, 'public');
	const pages = exists(publicDir) ? fs.readdirSync(publicDir).filter((file) => file.endsWith('.html')) : [];
	const withBundle = pages.filter((file) => /src=["'][^"']*bundle\.js/.test(fs.readFileSync(path.join(publicDir, file), 'utf8')));
	record(
		scope,
		'Mockup pages load bundle.js',
		withBundle.length ? 'pass' : 'info',
		withBundle.length
			? `${withBundle.join(', ')}`
			: 'no public/*.html loads bundle.js; use the Snapfu Chrome extension against the live site instead',
		'Add a mockup with `<script src="bundle.js" id="athos-context">` and the config target selectors.'
	);
}

for (const [port, names] of portsSeen) {
	if (names.length > 1)
		record(
			'snapps',
			'Unique snapp dev ports',
			'warn',
			`port ${port} shared by ${names.join(', ')}`,
			'Give each snapp a different devServer.port in webpack.dev.js while co-developing.'
		);
}

// Lockfile hygiene: installing a snapp rewrites the root package-lock.json.
if (snapps.length) {
	const lockDirty = sh('git status --porcelain package-lock.json');
	record(
		'snapps',
		'Root package-lock.json untouched',
		lockDirty ? 'warn' : 'pass',
		lockDirty ? 'package-lock.json has local changes (expected after installing a snapp)' : 'clean',
		'Never commit snapp entries in the root lockfile: `git checkout package-lock.json` before committing Snap changes.'
	);
}

// ---------------------------------------------------------------------------------------------
// Live-storefront browser (--live): Playwright's Chromium with the Snapfu extension, registered as a
// local override of the `playwright` MCP server. Procedure: docs/skills/testing/manual.md §4.
// ---------------------------------------------------------------------------------------------
if (LIVE) {
	const scope = 'live';
	const home = os.homedir();
	const mcpArgs = readJson(path.join(ROOT, '.mcp.json'))?.mcpServers?.playwright?.args ?? [];
	const mcpPackage = mcpArgs.find((arg) => arg.startsWith('@playwright/mcp@')) ?? '@playwright/mcp@<version in .mcp.json>';

	// 1. The override config, and the Snapfu folder it loads.
	const configPath = path.join(home, '.config/playwright-mcp/snap-snapfu.json');
	const config = readJson(configPath);
	const launchArgs = config?.browser?.launchOptions?.args ?? [];
	const loadArg = launchArgs.find((arg) => arg.startsWith('--load-extension='));
	const configured = config?.browser?.browserName === 'chromium' && Boolean(loadArg) && config?.browser?.contextOptions?.ignoreHTTPSErrors === true;
	record(
		scope,
		'Override config',
		configured ? 'pass' : 'fail',
		config ? (configured ? configPath : `${configPath} is missing chromium, --load-extension or ignoreHTTPSErrors`) : `${configPath} not found`,
		'Write it as in docs/skills/testing/manual.md §4, step 3, with absolute paths.'
	);

	const extensionDir =
		loadArg?.slice('--load-extension='.length) ??
		[
			process.env.SNAPFU_EXTENSION,
			path.join(ROOT, '../snapfu-extension/release'),
			path.join(ROOT, '../../snapfu-extension/release'),
			path.join(home, 'snapfu-extension/release'),
		].find((dir) => dir && exists(dir));
	const extensionManifest = extensionDir ? readJson(path.join(extensionDir, 'manifest.json')) : undefined;
	record(
		scope,
		'Snapfu extension',
		extensionManifest ? 'pass' : 'fail',
		extensionManifest
			? `${extensionManifest.name ?? 'extension'} ${extensionManifest.version ?? ''} at ${extensionDir}`
			: `no manifest.json in ${extensionDir ?? 'any known location'}`,
		'`git clone git@github.com:AthosCommerce/snapfu-extension.git ../snapfu-extension` and point --load-extension at its release folder.'
	);

	// 2. Playwright's Chromium (Google Chrome 137+ ignores --load-extension).
	const browsersDir =
		process.env.PLAYWRIGHT_BROWSERS_PATH ||
		(process.platform === 'darwin'
			? path.join(home, 'Library/Caches/ms-playwright')
			: process.platform === 'win32'
			? path.join(process.env.LOCALAPPDATA ?? home, 'ms-playwright')
			: path.join(home, '.cache/ms-playwright'));
	const chromiums = exists(browsersDir) ? fs.readdirSync(browsersDir).filter((name) => /^chromium-\d+$/.test(name)) : [];
	record(
		scope,
		'Playwright Chromium',
		chromiums.length ? 'pass' : 'fail',
		chromiums.length ? `${chromiums.join(', ')} in ${browsersDir}` : `none in ${browsersDir}`,
		`\`npx -y -p ${mcpPackage} playwright install chromium\` (same version as .mcp.json).`
	);

	// 3. Registered for this user as a local override of the project server.
	const mcpGet = sh('claude mcp get playwright');
	const overridden = Boolean(mcpGet && mcpGet.includes('--config') && mcpGet.includes(mcpPackage));
	record(
		scope,
		'Claude Code uses the override',
		mcpGet === undefined ? 'info' : overridden ? 'pass' : 'fail',
		mcpGet === undefined
			? 'claude CLI not found; only needed when Claude runs the live check'
			: overridden
			? `local server with --config and ${mcpPackage}`
			: 'the playwright server is the project one (Google Chrome, no Snapfu)',
		`\`claude mcp add playwright -s local -- npx -y ${mcpPackage} --config ${configPath}\`, then restart Claude Code (a manual step).`
	);

	// 4. Something to inject: the snapp dev server.
	const bundleUp = await portInUse(3333);
	record(
		scope,
		'Snapp dev server (3333)',
		bundleUp ? 'pass' : 'info',
		bundleUp ? 'port 3333 in use: https://localhost:3333/bundle.js should be your snapp' : 'not running; start it before a live check',
		'`cd packages/snapps/<site> && npm run dev`, then open https://localhost:3333/bundle.js once.'
	);
}

// ---------------------------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------------------------
if (JSON_OUT) {
	console.log(JSON.stringify({ snapVersion, results }, null, 2));
} else {
	const icon = { pass: '✔', fail: '✖', warn: '!', info: 'i' };
	let lastScope;
	for (const r of results) {
		if (r.scope !== lastScope) {
			console.log(`\n${r.scope === 'env' ? 'Environment' : r.scope}`);
			lastScope = r.scope;
		}
		console.log(`  ${icon[r.status]} ${r.check}: ${r.detail}`);
		if (r.status === 'fail' || r.status === 'warn') console.log(`      fix: ${r.fix}`);
	}
	const fails = results.filter((r) => r.status === 'fail').length;
	const warns = results.filter((r) => r.status === 'warn').length;
	console.log(`\n${fails} failing, ${warns} warnings (Snap ${snapVersion})`);
}
process.exitCode = results.some((r) => r.status === 'fail') ? 1 : 0;
