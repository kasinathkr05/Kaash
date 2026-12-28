// Where the built files are. Build first: npm run build
const path = require('path'), { pathToFileURL } = require('url'), at = (...p) => path.join(__dirname, '..', ...p);
module.exports = {
  phone: at('ios/Kaash/index.html'),
  page: pathToFileURL(at('ios/Kaash/index.html')).href,
  web: at('dist/web.html'),
  src: at('app/src.html'),
  rules: at('app/rules.js'),
  font: at('node_modules/@fontsource-variable/anek-latin/files/anek-latin-')
};
