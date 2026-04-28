const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  let expr = 'e^3 - e^0';
  let ev = nerdamer(expr).evaluate().text();
  console.log('e^3 evaluate:', ev);

  expr = 'exp(3) - exp(0)';
  ev = nerdamer(expr).evaluate().text();
  console.log('exp(3) evaluate:', ev);
} catch (e) {
  console.error(e);
}
