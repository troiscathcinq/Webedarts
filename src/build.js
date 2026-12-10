// Compile src/app.js en ES5 (Safari iOS 9) et produit index.html à la racine.
// Usage : NODE_PATH=<dossier avec @babel/core, @babel/preset-env, acorn> node src/build.js
const fs = require('fs'), path = require('path');
const babel = require('@babel/core'), acorn = require('acorn');
const src = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const out = babel.transformSync(src, {
  babelrc: false, configFile: false, compact: true, comments: false,
  presets: [[require.resolve('@babel/preset-env'), { targets: { ios: '9' }, forceAllTransforms: true, modules: false }]]
}).code;
acorn.parse(out, { ecmaVersion: 5 }); // échoue si de la syntaxe post-ES5 subsiste
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const html = tpl.replace('/*__APP__*/', () => out.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), html);
console.log('index.html :', html.length, 'octets');
