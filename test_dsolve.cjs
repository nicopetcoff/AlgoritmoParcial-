const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  // Test if dsolve exists
  const sol = nerdamer("dsolve(diff(y, x) = x * exp(-cos(x)) + y * sin(x), y, x)").text();
  console.log("Sol:", sol);
} catch (e) {
  console.error(e.message);
}
