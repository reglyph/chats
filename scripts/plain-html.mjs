import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { testArchive } from './package/archive.mjs';

function packagedScript() {
  const temp = mkdtempSync(join(tmpdir(), 'reglyph-widget-'));
  try {
    const archive = join(temp, testArchive(temp));
    return execFileSync('tar', ['-xOf', archive, 'package/dist/widget.js']);
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function plainHtml(test, api) {
  const script = test
    ? packagedScript()
    : (
        await build({
          configFile: 'vite.widget.config.ts',
          build: { write: false },
        })
      )[0].output[0].code;
  const hostStyles = readFileSync('examples/plain-html/page.css', 'utf8');
  const files = new Map([
    ['/plain-html/', 'index.html'],
    ['/plain-html/manual.html', 'manual.html'],
    ['/adapter.js', 'adapter.js'],
  ]);

  function configure({ middlewares }) {
    // Serve these files before Vite can inject its own client or transform the tag.
    middlewares.use((request, response, next) => {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname === '/widget.js') {
        response.writeHead(200, { 'Content-Type': 'text/javascript' });
        return response.end(script);
      }
      const filename = files.get(url.pathname);
      if (!filename) return next();
      const page = filename.endsWith('.html');
      const room = url.searchParams.get('room');
      const nonce = randomBytes(18).toString('base64');
      let content = readFileSync(
        'examples/plain-html/' + filename,
        'utf8',
      ).replace('http://127.0.0.1:4191', api);
      if (page) {
        if (room && /^[a-zA-Z0-9_-]{1,64}$/.test(room)) {
          content = content
            .replace('data-widget-id="store"', 'data-widget-id="' + room + '"')
            .replace('identity=agent"', 'identity=agent&amp;room=' + room + '"')
            .replace(
              /href="(\.\/(?:manual\.html)?)"/,
              'href="$1?room=' + room + '"',
            );
        }
        content = content.replace(
          '</head>',
          '<style nonce="' + nonce + '">' + hostStyles + '</style></head>',
        );
        content = content.replace(
          /<script(?=\s)/g,
          '<script nonce="' + nonce + '"',
        );
        response.setHeader(
          'Content-Security-Policy',
          `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src ${api}; img-src blob: data:; base-uri 'none'`,
        );
      }
      response.setHeader('Cache-Control', 'no-store');
      response.writeHead(200, {
        'Content-Type': page ? 'text/html; charset=utf-8' : 'text/javascript',
      });
      response.end(content);
    });
  }

  return {
    name: 'plain-html',
    configureServer: configure,
    configurePreviewServer: configure,
  };
}
