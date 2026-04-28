const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  const expr1 = 'x^2 + sin(x)';
  const int1 = nerdamer(`integrate(${expr1}, x)`).text();
  console.log(`Integral of ${expr1}:`, int1);

  const expr2 = 'x^(2*x)';
  const int2 = nerdamer(`integrate(${expr2}, x)`).text();
  console.log(`Integral of ${expr2}:`, int2);
} catch (e) {
  console.error(e);
}
