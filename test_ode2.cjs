const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  let fExpr = 'x * exp(-cos(x)) + y * sin(x)';
  const x0 = 0;
  const y0 = 1;
  
  // Clean exp
  const safeF = fExpr.replace(/\bexp\s*\(/g, 'BaseExp^(').replace(/\be\b/g, 'BaseExp');
  
  const dFdy = nerdamer(`diff(${safeF}, y)`).text();
  const Px = nerdamer(`-(${dFdy})`).text();
  const Qx = nerdamer(safeF).sub('y', '0').text();
  
  // 1. Integrating factor mu(x) = exp(integral(P(x) dx))
  const intPx = nerdamer(`integrate(${Px}, x)`).text();
  const muX = `BaseExp^(${intPx})`;
  
  // 2. RHS = mu(x) * Q(x)
  const RHS = nerdamer(`${muX} * (${Qx})`).text();
  
  // 3. Integrate RHS
  const intRHS = nerdamer(`integrate(${RHS}, x)`).text();
  
  // 4. Calculate C
  const muX0 = nerdamer(muX).sub('x', `(${x0})`).text();
  const intRHS0 = nerdamer(intRHS).sub('x', `(${x0})`).text();
  
  // C = y0 * mu(x0) - intRHS(x0)
  const C_val = nerdamer(`(${y0}) * (${muX0}) - (${intRHS0})`).text();
  console.log('C_val:', C_val);
  
  // 5. Final specific solution
  const y_specific = nerdamer(`(${intRHS} + ${C_val}) / (${muX})`).text();
  console.log('y_specific (BaseExp):', y_specific);
  
  // Revert BaseExp to e
  const final_y = y_specific.replace(/BaseExp/g, 'e');
  console.log('Final y:', final_y);
  
} catch (e) {
  console.error(e.message);
}
