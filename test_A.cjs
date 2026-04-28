const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  const fExpr = 'A^(3*(x-y))';
  const xMn = 0, xMx = 1, yMn = 0, yMx = 2;

  const intX = nerdamer(`integrate(${fExpr}, x)`).text();
  console.log('intX', intX);
  const F_xb = nerdamer(intX).evaluate({ x: xMx }).text();
  const F_xa = nerdamer(intX).evaluate({ x: xMn }).text();
  console.log('Fb, Fa', F_xb, F_xa);
  const defIntX = nerdamer(`${F_xb} - (${F_xa})`).text();
  console.log('defIntX', defIntX);

  const intY = nerdamer(`integrate(${defIntX}, y)`).text();
  console.log('intY', intY);
  const F_yb = nerdamer(intY).evaluate({ y: yMx }).text();
  const F_ya = nerdamer(intY).evaluate({ y: yMn }).text();
  console.log('Fyb, Fya', F_yb, F_ya);
  
  // Substitute A with e
  const exactValStr = nerdamer(nerdamer(`${F_yb} - (${F_ya})`).text()).evaluate({A: 'e'}).text();
  console.log('exactValStr', exactValStr);
} catch (e) {
  console.error(e);
}
