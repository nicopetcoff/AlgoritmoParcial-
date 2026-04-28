const nerdamer = require('nerdamer');
require('nerdamer/Calculus');

try {
  let fExpr = 'x * exp(-cos(x)) + y * sin(x)';
  
  // Replace exp(..) with E^(..) to avoid numeric collapse inside nerdamer during intermediate steps if needed
  // Actually, let's just see if nerdamer can do partial derivatives first.
  
  const dFdy = nerdamer(`diff(${fExpr}, y)`).text();
  console.log('dFdy (which is -P(x)):', dFdy);
  
  const Px = nerdamer(`-(${dFdy})`).text();
  console.log('P(x):', Px);
  
  const Qx = nerdamer(fExpr).sub('y', '0').text();
  console.log('Q(x):', Qx);
  
  // Check if P(x) contains y. If it does, it's not linear in y!
  const Px_vars = nerdamer(Px).variables();
  console.log('Px vars:', Px_vars);
  
  // 1. Integrating factor mu(x) = exp(integral(P(x) dx))
  const intPx = nerdamer(`integrate(${Px}, x)`).text();
  console.log('intPx:', intPx);
  const muX = `e^(${intPx})`;
  console.log('muX:', muX);
  
  // 2. RHS = mu(x) * Q(x)
  const RHS = nerdamer(`${muX} * (${Qx})`).text();
  console.log('RHS:', RHS);
  
  // 3. Integrate RHS
  const intRHS = nerdamer(`integrate(${RHS}, x)`).text();
  console.log('intRHS:', intRHS);
  
  // 4. General solution: y = (intRHS + C) / mu(x)
  const y_general = nerdamer(`(${intRHS} + C) / (${muX})`).text();
  console.log('y_general:', y_general);
  
  // 5. Solve for C using y(0) = 1
  // We need to evaluate y_general at x = 0, set equal to 1, and solve for C.
  // Wait, evaluating muX at x=0 might convert e to fraction?
  const y0_expr = nerdamer(y_general).sub('x', '0').text();
  console.log('y0_expr (at x=0):', y0_expr);
  
  // We have y0_expr = 1. So C can be solved algebraically!
  // solve(y0_expr = y0, C)
  const C_sol = nerdamer(`solve(${y0_expr} = 1, C)`).text();
  console.log('C_sol:', C_sol);
  
} catch (e) {
  console.error(e.message);
}
