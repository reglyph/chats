import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '../dist');
const repository = resolve(import.meta.dirname, '../..');
const files = new Set(
  (await readdir(root, { recursive: true })).map((path) =>
    path.split(sep).join('/'),
  ),
);
const anchors = new Map();
const links = new Map();
const origin = 'https://docs.invalid';
let references = 0;
let examples = 0;

// Check the code readers see, including collapsed component examples.
function checkExample(pre, file) {
  const lines = pre.querySelectorAll('.ec-line .code');
  // Expressive Code puts a newline inside otherwise empty lines.
  const code = Array.from(lines, (line) =>
    line.textContent === '\n' ? '' : line.textContent,
  ).join('\n');
  if (!code.trim()) throw new Error('Empty JSX example in ' + file);
  const source = ts.createSourceFile(
    'example.tsx',
    code,
    ts.ScriptTarget.Latest,
  );

  function visit(node, inJsx = false) {
    if (
      inJsx &&
      (ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node) ||
        ts.isMethodDeclaration(node))
    ) {
      const { line } = source.getLineAndCharacterOfPosition(
        node.getStart(source),
      );
      throw new Error(
        `${file} — move this JSX callback into a named function\n${lines[line].textContent.trim()}`,
      );
    }
    const inline =
      inJsx || ts.isJsxExpression(node) || ts.isJsxSpreadAttribute(node);
    ts.forEachChild(node, (child) => visit(child, inline));
  }

  visit(source);
  examples++;
}

async function checkLink(url, file) {
  if (url.origin === 'https://github.com') {
    const source = url.pathname.match(
      /^\/reglyph\/chats\/(blob|tree)\/master\/(.+)$/,
    );
    if (!source) return;
    const [, kind, relative] = source;
    const path = resolve(repository, decodeURIComponent(relative));
    const entry = path.startsWith(repository + sep)
      ? await stat(path).catch(() => null)
      : null;
    if (kind === 'blob' ? !entry?.isFile() : !entry?.isDirectory())
      throw new Error(file + ' links to missing source ' + url.href);
    return;
  }
  let path = url.pathname;
  if (url.origin === 'https://docs.reglyph.dev' && path.startsWith('/chats/')) {
    // The production site has a prefix. Storybook is a separate build.
    path = path.slice('/chats'.length);
    if (path.startsWith('/storybook/')) return;
  } else if (url.origin !== origin) return;
  const target = path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
  links.set(target + url.hash, file);
}

const { version } = JSON.parse(
  await readFile(resolve(repository, 'package.json'), 'utf8'),
);
const readme = await readFile(resolve(repository, 'README.md'), 'utf8');
for (const [, href] of readme.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)) {
  await checkLink(new URL(href), 'README.md');
}

for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const { window } = new JSDOM(await readFile(resolve(root, file), 'utf8'), {
    url: origin + '/' + file,
  });
  const doc = window.document;
  for (const pre of doc.querySelectorAll(
    'main pre:is([data-language="tsx"], [data-language="jsx"])',
  ))
    checkExample(pre, file);
  if (
    !file.startsWith('demos/') &&
    doc.querySelector('.wordmark .version')?.textContent.trim() !==
      'Docs ' + version
  )
    throw new Error('Check the documentation version in ' + file);
  if (
    file.startsWith('components/') ||
    file === 'guides/attachments/index.html'
  ) {
    // Usage guides can include comparison tables before the API reference.
    const tables = [];
    let inReference = false;
    for (const node of doc.querySelectorAll(
      'main .sl-markdown-content :is(h2, table)',
    )) {
      if (node.tagName === 'H2') inReference = node.id === 'api-reference';
      else if (inReference) tables.push(node);
      else if (!node.tHead?.rows.length || !node.tBodies[0]?.rows.length)
        throw new Error('Empty guide table in ' + file);
    }
    const source = doc.querySelector('.example-footer pre')?.textContent;
    if (
      doc.querySelectorAll('h2#api-reference').length !== 1 ||
      !doc.querySelector('main a[href="#api-reference"]') ||
      !doc.querySelector('main .rg-example') ||
      !source?.includes('@reglyph/chats') ||
      !tables.length
    )
      throw new Error(
        'Missing component preview, source or API Reference in ' + file,
      );
    for (const table of tables) {
      const headers = Array.from(
        table.querySelectorAll('th'),
        (cell) => cell.textContent,
      );
      if (
        headers.join('/') !== 'Prop/Type/Default/Description' ||
        !table.tBodies[0]?.rows.length
      )
        throw new Error('Malformed API table in ' + file);
    }
    references++;
  }
  for (const paragraph of doc.querySelectorAll('main p')) {
    if (/---+\s*\|\s*:?---+/.test(paragraph.textContent)) {
      throw new Error('Unrendered Markdown table in ' + file);
    }
  }
  anchors.set(
    file,
    new Set(Array.from(doc.querySelectorAll('[id]'), (node) => node.id)),
  );
  for (const node of doc.querySelectorAll(
    'a[href], link[href], iframe[src], img[src], script[src]',
  )) {
    const url = new URL(
      node.getAttribute('href') ?? node.getAttribute('src'),
      doc.baseURI,
    );
    await checkLink(url, file);
  }
  window.close();
}

const block = JSON.parse(
  await readFile(resolve(root, 'r/support-thread.json'), 'utf8'),
);
if (
  block.type !== 'registry:block' ||
  block.files.length !== 2 ||
  !block.dependencies.includes('@reglyph/chats@^' + version) ||
  !block.registryDependencies.includes('button')
)
  throw new Error(
    'Check the shadcn files, package version and Button dependency',
  );
for (const suffix of ['tsx', 'css']) {
  const name = 'support-thread.' + suffix;
  const entry = block.files.find(
    (file) => file.target === '@components/' + name,
  );
  const source = await readFile(
    resolve(repository, 'examples/shadcn', name),
    'utf8',
  );
  if (
    entry?.content?.replaceAll('\r\n', '\n') !== source.replaceAll('\r\n', '\n')
  )
    throw new Error('Check registry content for ' + name);
}

if (!anchors.has('index.html'))
  throw new Error('Build the website before checking links.');
if (!references) throw new Error('No references found.');
if (!examples) throw new Error('No JSX examples found.');
console.log('Checked ' + examples + ' JSX examples.');
console.log('Checked ' + references + ' interactive API references.');
for (const [link, source] of links) {
  const [file, hash] = link.split('#');
  if (
    !files.has(file) ||
    (hash && !anchors.get(file)?.has(decodeURIComponent(hash)))
  ) {
    console.error(source + ' links to missing target ' + link);
    process.exitCode = 1;
  }
}
console.log(
  'Checked ' +
    links.size +
    ' internal destinations in ' +
    anchors.size +
    ' HTML files.',
);
