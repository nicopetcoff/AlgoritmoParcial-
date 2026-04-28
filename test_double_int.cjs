const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  const f = 'x^2 + y^2';
  const intX = nerdamer(`integrate(${f}, x)`).text();
  const intY = nerdamer(`integrate(${intX}, y)`).text();
  console.log('intX:', intX);
  console.log('intY:', intY);

  const F_xb = nerdamer(intX).evaluate({ x: 1 }).text();
  const F_xa = nerdamer(intX).evaluate({ x: 0 }).text();
  const defIntX = nerdamer(`${F_xb} - (${F_xa})`).text();
  console.log('defIntX:', defIntX);

  const defIntXY = nerdamer(`integrate(${defIntX}, y)`).text();
  console.log('defIntXY:', defIntXY);

  const F_yb = nerdamer(defIntXY).evaluate({ y: 1 }).text();
  const F_ya = nerdamer(defIntXY).evaluate({ y: 0 }).text();
  const final = nerdamer(`${F_yb} - (${F_ya})`).evaluate().text();
  console.log('Final value:', final);

} catch (e) {
  console.error(e);
}
