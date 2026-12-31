// Builds the game for the web into dist/: all JavaScript in one minified file.
// The source runs without this step, it only makes loading faster.
// SERVER_URL=https://play.example.org: where the server for races over the net is (compose.yaml). Without it there are none

import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

process.chdir( fileURLToPath( new URL( '..', import.meta.url ) ) );

const OUT = 'dist';
const BUNDLE = 'js/driftopia.min.js';

// The import map in index.html decides which libraries are used, here as well

const html = readFileSync( 'index.html', 'utf8' );
const TAGS = /<script type="importmap">([\s\S]*?)<\/script>\s*<script type="module" src="([^"]+)"><\/script>/;
const tags = html.match( TAGS );

if ( ! tags ) throw new Error( 'index.html: import map followed by the module script not found' );

const { imports } = JSON.parse( tags[ 1 ] );
const alias = Object.fromEntries( Object.entries( imports ).map( ( [ name, path ] ) => [ name, fileURLToPath( new URL( `../${ path }`, import.meta.url ) ) ] ) );

const { SERVER_URL } = process.env;
if (SERVER_URL && !/^https?:\/\/[^/\s]+$/.test(SERVER_URL)) throw new Error(`SERVER_URL has to be like https://play.example.org, without anything behind it, not ${SERVER_URL}`);

rmSync( OUT, { recursive: true, force: true } );
mkdirSync( OUT );

await build( {
	entryPoints: [ tags[ 2 ] ],
	outfile: `${ OUT }/${ BUNDLE }`,
	alias,
	define: SERVER_URL ? { SERVER_URL: JSON.stringify(SERVER_URL) } : {},
	bundle: true,
	minify: true,
	format: 'esm',
	target: 'es2022',
	sourcemap: true,
	legalComments: 'eof',
	banner: { js: '/* Driftopia. Licenses of the libraries: THIRD_PARTY.md and vendor/ */' },
	logLevel: 'warning'
} );

// The hash in the address makes browsers fetch a new version at once

const code = readFileSync( `${ OUT }/${ BUNDLE }` );
const hash = createHash( 'sha256' ).update( code ).digest( 'hex' ).slice( 0, 10 );

writeFileSync( `${ OUT }/index.html`, html.replace( TAGS, `<script type="module" src="${ BUNDLE }?v=${ hash }"></script>` ) );

// Of the libraries, only fonts and licenses are still needed

cpSync( 'THIRD_PARTY.md', `${ OUT }/THIRD_PARTY.md` );
cpSync( 'vendor', `${ OUT }/vendor`, { recursive: true, filter: path => ! path.endsWith( '.js' ) } );

const kb = bytes => `${ Math.round( bytes / 1000 ) } kB`;

console.log( `${ OUT }/${ BUNDLE }: ${ kb( code.length ) }, ${ kb( gzipSync( code ).length ) } compressed` );
