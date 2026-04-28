const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  let fExpr = 'e ^ (3 * (x - y))';
  fExpr = fExpr.replace(/\bexp\s*\(/g, 'BaseExp^(').replace(/\be\b/g, 'BaseExp');
  console.log(fExpr);

  const xMn = 0, xMx = 1, yMn = 0, yMx = 2;

  const intX = nerdamer(`integrate(${fExpr}, x)`).text();
  const F_xb = nerdamer(intX).evaluate({ x: xMx }).text();
  const F_xa = nerdamer(intX).evaluate({ x: xMn }).text();
  const defIntX = nerdamer(`${F_xb} - (${F_xa})`).text();

  const intY = nerdamer(`integrate(${defIntX}, y)`).text();
  const F_yb = nerdamer(intY).evaluate({ y: yMx }).text();
  const F_ya = nerdamer(intY).evaluate({ y: yMn }).text();
  
  const exactValStr = nerdamer(nerdamer(`${F_yb} - (${F_ya})`).text()).evaluate({BaseExp: 'e'}).text();
  console.log('exactValStr', exactValStr);
  console.log('toTeX', nerdamer(intX).toTeX().replace(/BaseExp/g, 'e'));
} catch (e) {
  console.error(e);
}
