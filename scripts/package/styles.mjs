import { writeFileSync } from 'node:fs';
import { compile } from 'sass';
import { transform } from 'lightningcss';

const { css } = compile('styles/styles.scss', {
  style: 'compressed',
  charset: false,
});
const { code } = transform({
  filename: 'styles.css',
  code: Buffer.from(css),
  minify: true,
});

writeFileSync('dist/styles.css', code);
