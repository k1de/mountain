'use strict';
// Bundle the browser sources into a single page for static hosting and offline play.
const fs = require('node:fs');
const path = require('node:path');
const src = path.join(__dirname, 'src');
const read = file => fs.readFileSync(path.join(src, file), 'utf8');
const output = path.resolve(process.argv[2] || path.join(__dirname, 'index.html'));
if (output.startsWith(src + path.sep)) throw Error('Choose an output path outside src/');

const page = read('game.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace(/<script src="([\w./-]+)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '\n</script>');

if (/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(page)) {
  throw Error('Unbundled script or stylesheet');
}
fs.writeFileSync(output, page);
