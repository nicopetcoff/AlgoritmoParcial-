const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  const fExpr1 = 'e^(3*(x-y))';
  const fExpr2 = 'exp(3*(x-y))';

  console.log('e^ : ', nerdamer(`integrate(${fExpr1}, x)`).text());
  console.log('exp: ', nerdamer(`integrate(${fExpr2}, x)`).text());
} catch (e) {
  console.error(e);
}
