// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Normalise line endings across the tree: CRLF everywhere, LF for the files a
 * shell reads directly (`.gitattributes` names them). Editors and generators
 * write LF by default, so this is run before a commit rather than trusted to
 * every tool's settings.
 *
 * Only files git would track are touched (tracked plus untracked-but-not-ignored),
 * and anything holding a NUL byte is taken for binary and skipped.
 */

const LF_PATTERNS = [
	/^\.github\/.*\.ya?ml$/,
	/(^|\/)Dockerfile$/,
	/(^|\/)\.dockerignore$/,
	/\.sh$/,
];

const BINARY_EXTENSIONS = /\.(png|webp|jpe?g|gif|ico|woff2?|ttf|otf|gz|tgz|whl|zip|jar|lockb)$/i;

const listing = Bun.spawnSync(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
	cwd: `${import.meta.dir}/..`,
});

const files = new TextDecoder().decode(listing.stdout).split('\0').filter(Boolean);
let changed = 0;

for (const file of files) {
	// a nested repository is listed as its directory
	if (BINARY_EXTENSIONS.test(file) || file.endsWith('/')) {
		continue;
	}

	const path = `${import.meta.dir}/../${file}`;
	const bytes = new Uint8Array(await Bun.file(path).arrayBuffer());

	if (bytes.includes(0)) {
		continue;
	}

	const text = new TextDecoder().decode(bytes);
	const lf = text.replace(/\r\n/g, '\n');
	const wanted = LF_PATTERNS.some((pattern) => pattern.test(file))
		? lf
		: lf.replace(/\n/g, '\r\n');

	if (wanted !== text) {
		await Bun.write(path, wanted);
		changed += 1;
	}
}

console.log(`line endings: ${changed} of ${files.length} files rewritten`);
