import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(root, 'website/src/content/docs');
const read = async (path) =>
  (await readFile(resolve(root, path), 'utf8')).replaceAll('\r\n', '\n');
const slug = (name) => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

// Both GitHub and the website use the same short, hand-written reference.
// Check the public props, including compound parts, against their declarations.
function checkReference(name, body, types) {
  const [, reference, duplicate] = body.split(/^## API Reference$/m);
  if (!reference || duplicate !== undefined)
    throw new Error(name + ' needs exactly one API Reference section.');
  const file = ts.createSourceFile('common.ts', types, ts.ScriptTarget.Latest);
  const props = new Set([name === 'Attachment' ? name : name + 'Props']);
  if (name === 'Message')
    for (const part of ['Sender', 'Body', 'Meta', 'Time'])
      props.add(name + part + 'Props');
  if (name === 'DialogCard') props.add('DialogSummary');

  for (const node of file.statements) {
    if (!ts.isInterfaceDeclaration(node) && !ts.isTypeAliasDeclaration(node))
      continue;
    const typeName = node.name.text;
    if (!props.delete(typeName)) continue;
    const part = typeName
      .replace(/Props$/, '')
      .replace(/^Message(Sender|Body|Meta|Time)$/, 'Message.$1');
    const section =
      name === 'Message' || part === 'DialogSummary'
        ? reference.split('### ' + part + '\n')[1]?.split('\n### ')[0]
        : reference;
    if (
      !section ||
      !/\|\s*Prop\s*\|\s*Type\s*\|\s*Default\s*\|\s*Description\s*\|/.test(
        section,
      )
    )
      throw new Error('Missing API table for ' + part);
    if (!ts.isInterfaceDeclaration(node)) continue;
    const rows = new Map(
      Array.from(
        section.matchAll(/^\|\s*`([^`]+)`\s*\|(.+)$/gm),
        ([, key, row]) => [key, row],
      ),
    );
    for (const prop of node.members.filter(ts.isPropertySignature)) {
      const key = prop.name.getText(file);
      const row = rows.get(key);
      const required = !prop.questionToken;
      if (!row || row.includes('**Required**') !== required)
        throw new Error(
          'Check the API row and required flag for ' + part + '.' + key,
        );
    }
  }
  if (props.size)
    throw new Error('Missing declarations for ' + [...props].join(', '));
}

// Follow re-exports so a new public helper or type needs a place in the index.
function checkExportIndex(markdown) {
  const entry = resolve(root, 'src/index.ts');
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const symbol = checker.getSymbolAtLocation(program.getSourceFile(entry));
  const names = checker.getExportsOfModule(symbol).map((item) => item.name);
  const missing = names.filter(
    (name) =>
      !markdown.includes('[' + name + ']') &&
      !markdown.includes('`' + name + '`') &&
      !markdown.includes('`' + name + '('),
  );
  if (missing.length)
    throw new Error('Add to guides/api-reference.md: ' + missing.join(', '));
  console.log('Checked ' + names.length + ' public exports.');
}

checkExportIndex(
  await read('website/src/content/docs/guides/api-reference.md'),
);

const home = await read('README.md');
const components = home.matchAll(
  /^\|\s*\[(\w+)\]\(([^)]+\/components\/[^)]+)\)\s*\|/gm,
);
await mkdir(resolve(output, 'components'), { recursive: true });

let order = 0;
for (const [, name, url] of components) {
  if (!url.endsWith('/components/' + slug(name) + '/'))
    throw new Error('Check the README link for ' + name);
  const dir = 'src/components/' + name;
  const source = (await read(dir + '/README.md')).trim();
  const [, summary, body] =
    source.match(/^# [^\n]+\n+([^\n]+)\n+(## Usage\n[\s\S]+)$/) || [];
  if (!body) throw new Error(name + ' requires a summary and a Usage section.');
  const sources = [dir + '/types/common.ts'];
  if (name === 'Message')
    for (const part of ['Body', 'Sender', 'Time', 'Meta'])
      sources.push('src/components/Message' + part + '/types/common.ts');
  if (name === 'DialogCard') sources.push('src/types/dialog.ts');
  checkReference(name, body, (await Promise.all(sources.map(read))).join('\n'));
  const article = body
    .replace(
      /\(\.\.\/(\w+)(?:\/README\.md)?(#[\w-]+)?\)/g,
      (_, target, hash) =>
        '(/components/' + slug(target) + '/' + (hash ?? '') + ')',
    )
    .replace(/\]\((\.\.?\/[^)]+)\)/g, (_, path) => {
      const base = 'https://github.com/reglyph/chats/blob/master/';
      return '](' + new URL(path, base + dir + '/').href + ')';
    });
  const page = [
    '---',
    'title: ' + name,
    'description: ' + JSON.stringify(summary),
    'sidebar:',
    '  order: ' + ++order,
    '---',
    '',
    "import ComponentDemo from '../../../components/ComponentDemo';",
    "import ExampleFrame from '../../../components/ExampleFrame.astro';",
    "import source from '../../../examples/" + name + ".tsx?raw';",
    '',
    summary,
    '',
    '<ExampleFrame source={source}>',
    '  <ComponentDemo name="' + name + '" client:visible />',
    '</ExampleFrame>',
    '',
    article,
    '',
  ].join('\n');
  await writeFile(resolve(output, 'components', slug(name) + '.mdx'), page);
}
if (!order) throw new Error('No components found in the README table.');
checkReference(
  'Attachment',
  await read('website/src/content/docs/guides/attachments.mdx'),
  await read('src/types/attachment.ts'),
);

const changes = (await read('CHANGELOG.md')).replace(
  /^# Changelog\n/,
  '---\ntitle: Changelog\n---\n',
);
await writeFile(resolve(output, 'changelog.md'), changes);
console.log('Prepared ' + order + ' component pages and the changelog.');
