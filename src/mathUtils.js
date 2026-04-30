import * as math from 'mathjs';
import nerdamer from 'nerdamer';

/**
 * Safely evaluate a math expression string at a given x (and optionally y).
 * Returns NaN on error.
 */
export function evalFn(expr, x, y = 0) {
  try {
    return math.evaluate(expr, { x, y });
  } catch {
    return NaN;
  }
}

/**
 * Compute derivative expression string using mathjs symbolic differentiation.
 */
export function derivativeExpr(expr, variable = 'x') {
  try {
    const node = math.parse(expr);
    const derived = math.derivative(node, variable);
    return derived.toString();
  } catch {
    return null;
  }
}

/**
 * Newton-Raphson root finding.
 */
export function newtonRaphson(fExpr, x0, tol = 1e-7, maxIter = 50) {
  const fPrimeExpr = derivativeExpr(fExpr);
  if (!fPrimeExpr) throw new Error('Could not differentiate function');

  const steps = [];
  let x = x0;

  for (let n = 0; n < maxIter; n++) {
    const fx = evalFn(fExpr, x);
    const fpx = evalFn(fPrimeExpr, x);
    if (Math.abs(fpx) < 1e-15) throw new Error('Derivative too close to zero at x=' + x);

    const xNew = x - fx / fpx;
    const error = Math.abs(xNew - x);

    steps.push({ n, x, fx, fpx, xNew, error });

    if (error < tol) {
      steps[steps.length - 1].converged = true;
      break;
    }
    x = xNew;
  }

  return { steps, root: steps[steps.length - 1].xNew, fPrimeExpr };
}

/**
 * Steffensen-Aitken accelerated fixed-point iteration.
 *
 * Requires an explicit g(x) obtained by algebraically isolating x from f(x)=0,
 * such that |g'(x)| < 1 on the interval (Lipschitz / contraction condition).
 *
 * Algorithm per iteration:
 *   x1 = g(x)
 *   x2 = g(x1)
 *   xAitken = x - (x1 - x)^2 / (x2 - 2*x1 + x)   [Aitken Δ² acceleration]
 *
 * @param {string} gExpr - Fixed-point function g(x) such that g(x*)=x*
 * @param {number} x0    - Initial seed
 * @param {number} tol   - Convergence tolerance
 * @param {number} maxIter
 */
export function steffensenAitken(gExpr, x0, tol = 1e-7, maxIter = 50) {
  const steps = [];
  let x = x0;

  for (let n = 0; n < maxIter; n++) {
    const gx  = evalFn(gExpr, x);       // x1 = g(x)
    const x1  = gx;
    const gx1 = evalFn(gExpr, x1);      // x2 = g(x1)
    const x2  = gx1;

    const denom = x2 - 2 * x1 + x;
    if (Math.abs(denom) < 1e-15) {
      steps.push({ n, x, gx, x1, x2, xAitken: x2, error: Math.abs(x2 - x) });
      break;
    }

    // Aitken Δ² acceleration
    const xAitken = x - ((x1 - x) ** 2) / denom;
    const error   = Math.abs(xAitken - x);

    steps.push({ n, x, gx, x1, x2, xAitken, error,
      converged: error < tol });

    if (error < tol) break;
    x = xAitken;
  }

  return { steps, root: steps[steps.length - 1].xAitken };
}

/**
 * Bolzano check: does f change sign on [a, b]?
 */
export function bolzanoCheck(fExpr, a, b) {
  const fa = evalFn(fExpr, a);
  const fb = evalFn(fExpr, b);
  return {
    fa,
    fb,
    signChange: fa * fb < 0,
  };
}

/**
 * Lipschitz analysis for the Steffensen-Aitken fixed-point iteration.
 *
 * The user provides g(x) obtained by algebraically isolating x from f(x)=0.
 * For convergence (Banach contraction theorem) the condition is:
 *   |g'(x)| ≤ L < 1  for all x ∈ [a, b]
 *
 * This function:
 *  1. Computes g'(x) symbolically via mathjs differentiation of gExpr.
 *  2. Samples |g'(x)| numerically on [a,b] to find L = max|g'(x)|.
 *  3. Returns verdict satisfied = (L < 1).
 *
 * @param {string} gExpr   - The fixed-point function g(x) entered by the user
 * @param {string} fExpr   - Original f(x), kept only for the g(x) label display
 * @param {number} a       - Left endpoint of the interval
 * @param {number} b       - Right endpoint
 * @param {number} nSamples
 */
export function lipschitzAnalysis(gExpr, fExpr, a, b, nSamples = 300) {
  // --- Compute g'(x) symbolically ---
  const gPrimeExpr = derivativeExpr(gExpr);
  if (!gPrimeExpr) throw new Error('No se pudo calcular g\'(x) para el análisis de Lipschitz.');

  // --- Sample g(x) and g'(x) numerically on [a, b] ---
  const step = (b - a) / nSamples;
  const samples = [];
  let L = 0;
  let criticalX = a;

  for (let i = 0; i <= nSamples; i++) {
    const x   = a + i * step;
    const gx  = evalFn(gExpr, x);
    const gpx = evalFn(gPrimeExpr, x);

    if (isFinite(gx) && isFinite(gpx)) {
      samples.push({ x: +x.toFixed(6), gx: +gx.toFixed(8), gpx: +gpx.toFixed(8) });
      if (Math.abs(gpx) > L) {
        L = Math.abs(gpx);
        criticalX = x;
      }
    }
  }

  return {
    gExpr,
    gPrimeExpr,
    fExpr,
    L,
    satisfied: L < 1,
    samples,
    criticalX,
  };
}

/**
 * Generate plot data for f(x) on [a, b] with n points.
 */
export function generatePlotData(fExpr, a, b, n = 300) {
  const data = [];
  const step = (b - a) / n;
  for (let i = 0; i <= n; i++) {
    const x = a + i * step;
    const y = evalFn(fExpr, x);
    if (isFinite(y) && Math.abs(y) < 1e8) {
      data.push({ x: +x.toFixed(6), y: +y.toFixed(8) });
    }
  }
  return data;
}

/**
 * Lagrange Interpolation.
 * nodes: [{x, y}, ...]
 * Returns a function that evaluates at any x.
 */
export function lagrangeInterpolate(nodes) {
  const polyFn = (xi) => {
    let result = 0;
    const n = nodes.length;
    for (let i = 0; i < n; i++) {
      let term = nodes[i].y;
      for (let j = 0; j < n; j++) {
        if (j !== i) {
          term *= (xi - nodes[j].x) / (nodes[i].x - nodes[j].x);
        }
      }
      result += term;
    }
    return result;
  };

  try {
    const n = nodes.length;
    let terms = [];
    let stepByStep = [];
    
    for (let i = 0; i < n; i++) {
      const xi = nodes[i].x;
      const yi = nodes[i].y;
      
      let numStr = [];
      let denVal = 1;
      
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          numStr.push(`(x - (${nodes[j].x}))`);
          denVal *= (xi - nodes[j].x);
        }
      }
      
      let LiTex = '1';
      let termTex = `${yi}`;
      
      if (numStr.length > 0) {
        const numRaw = numStr.join(' * ');
        const numTex = math.parse(numRaw).toTex({ parenthesis: 'auto' });
        LiTex = `L_{${i}}(x) = \\frac{${numTex}}{${denVal}}`;
        termTex = `${yi} \\cdot \\left( \\frac{${numTex}}{${denVal}} \\right)`;
        if (yi !== 0) {
          terms.push(`( (${yi}) / (${denVal}) ) * ${numRaw}`);
        }
      } else {
        LiTex = `L_{${i}}(x) = 1`;
        if (yi !== 0) {
          terms.push(`(${yi})`);
        }
      }
      
      stepByStep.push({ i, xi, yi, LiTex, termTex });
    }
    
    const rawExpr = terms.length > 0 ? terms.join(' + ') : '0';
    const expanded = nerdamer(rawExpr).expand().toString();
    const expandedTex = math.parse(expanded).toTex({ parenthesis: 'auto' });
    
    let polyDerivativeExpr = '';
    let polyDerivativeTex = '';
    try {
      const derivedNode = math.simplify(math.derivative(math.parse(expanded), 'x'));
      polyDerivativeExpr = derivedNode.toString();
      polyDerivativeTex = derivedNode.toTex({ parenthesis: 'auto' });
    } catch (err) {
      // Fallback
    }
    
    polyFn.rawExpr = rawExpr;
    polyFn.expandedExpr = expanded;
    polyFn.expandedTex = expandedTex;
    polyFn.stepByStep = stepByStep;
    polyFn.polyDerivativeExpr = polyDerivativeExpr;
    polyFn.polyDerivativeTex = polyDerivativeTex;
  } catch (e) {
    // Fallback if polynomial construction fails
  }

  return polyFn;
}

/**
 * Central Finite Difference approximation of derivative.
 * Uses polynomial from Lagrange interpolation, or discrete data.
 */
export function centralFiniteDiff(nodes, x, h = null) {
  const sorted = [...nodes].sort((a, b) => a.x - b.x);
  const poly = lagrangeInterpolate(sorted);

  // Auto-choose h if not given
  if (h === null) {
    const xs = sorted.map(n => n.x);
    const gaps = xs.slice(1).map((v, i) => v - xs[i]);
    h = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  }

  const pPlus = poly(x + h);
  const pMinus = poly(x - h);
  const forward = (pPlus - pMinus) / (2 * h);
  return { derivative: forward, h, poly, pPlus, pMinus, xPlus: x + h, xMinus: x - h };
}

/**
 * Trapezoidal rule numerical integration.
 */
export function trapezoidalRule(fExpr, a, b, n) {
  const h = (b - a) / n;
  let sum = evalFn(fExpr, a) + evalFn(fExpr, b);
  const points = [{ x: a, y: evalFn(fExpr, a) }];

  for (let i = 1; i < n; i++) {
    const xi = a + i * h;
    sum += 2 * evalFn(fExpr, xi);
    points.push({ x: xi, y: evalFn(fExpr, xi) });
  }
  points.push({ x: b, y: evalFn(fExpr, b) });

  const result = (h / 2) * sum;
  return { result, h, points };
}

/**
 * Simpson's 1/3 rule numerical integration.
 * n must be even.
 */
export function simpsons13Rule(fExpr, a, b, n) {
  if (n % 2 !== 0) n += 1; // force even
  const h = (b - a) / n;
  let sum = evalFn(fExpr, a) + evalFn(fExpr, b);
  const points = [{ x: a, y: evalFn(fExpr, a) }];

  for (let i = 1; i < n; i++) {
    const xi = a + i * h;
    const yi = evalFn(fExpr, xi);
    sum += (i % 2 === 0 ? 2 : 4) * yi;
    points.push({ x: xi, y: yi });
  }
  points.push({ x: b, y: evalFn(fExpr, b) });

  const result = (h / 3) * sum;
  return { result, h, n, points };
}

/**
 * Truncation error for Trapezoidal: E = -(b-a)^3 / (12*n^2) * f''(xi)
 * Truncation error for Simpson: E = -(b-a)^5 / (180*n^4) * f''''(xi)
 */
export function truncationErrors(fExpr, a, b, n, xi) {
  const d2 = derivativeExpr(derivativeExpr(fExpr));
  const d4 = d2 ? derivativeExpr(derivativeExpr(d2)) : null;

  const f2xi = d2 ? evalFn(d2, xi) : NaN;
  const f4xi = d4 ? evalFn(d4, xi) : NaN;

  const trapError = isFinite(f2xi)
    ? -((b - a) ** 3 / (12 * n * n)) * f2xi
    : NaN;

  const nSimpson = n % 2 === 0 ? n : n + 1;
  const simpError = isFinite(f4xi)
    ? -((b - a) ** 5 / (180 * nSimpson ** 4)) * f4xi
    : NaN;

  return { trapError, simpError, f2xi, f4xi, d2Expr: d2, d4Expr: d4 };
}

/**
 * Calculates the Z-score for a given confidence level (in percentage, e.g., 95).
 */
export function getZScore(confidenceLevel) {
  const c = parseFloat(confidenceLevel);
  if (isNaN(c) || c <= 0 || c >= 100) return NaN;
  
  const p = 1 - (1 - c / 100) / 2;
  const t = Math.sqrt(-2.0 * Math.log(1.0 - p));
  
  const c0 = 2.515517;
  const c1 = 0.802853;
  const c2 = 0.010328;
  const d1 = 1.432788;
  const d2 = 0.189269;
  const d3 = 0.001308;
  
  const num = c0 + c1 * t + c2 * t * t;
  const den = 1.0 + d1 * t + d2 * t * t + d3 * t * t * t;
  return t - num / den;
}

/**
 * Monte Carlo double integral estimation.
 */
export function monteCarloDoubleIntegral(fExpr, xMin, xMax, yMin, yMax, nSamples, seed = null, zScore = 1.96) {
  const vol = (xMax - xMin) * (yMax - yMin);
  const values = [];

  // LCG parameters for seeded random
  let z = seed !== null && seed !== '' ? parseInt(seed, 10) : null;
  const useSeed = z !== null && !isNaN(z);
  
  const rand = () => {
    if (useSeed) {
      z = (z * 1664525 + 1013904223) >>> 0;
      return z / 4294967296;
    }
    return Math.random();
  };

  for (let i = 0; i < nSamples; i++) {
    const rx = xMin + rand() * (xMax - xMin);
    const ry = yMin + rand() * (yMax - yMin);
    const fv = evalFn(fExpr, rx, ry);
    if (isFinite(fv)) values.push({ x: rx, y: ry, fv });
  }

  const n = values.length;
  const mean = values.reduce((s, v) => s + v.fv, 0) / n;
  const estimate = vol * mean;

  const sampleVariance = values.reduce((s, v) => s + (v.fv - mean) ** 2, 0) / (n - 1); // Use sample variance (n-1)
  const variance = vol * vol * sampleVariance; // Variance of the integral I = V * g
  const stdDev = Math.sqrt(variance);
  const stdError = stdDev / Math.sqrt(n);
  const ci = [estimate - zScore * stdError, estimate + zScore * stdError];

  // Convergence: sample at increasing n
  const convergence = [];
  const checkpoints = [50, 100, 250, 500, 1000, 2500, 5000].filter(cp => cp <= nSamples);
  for (const cp of checkpoints) {
    const sub = values.slice(0, cp);
    const subMean = sub.reduce((s, v) => s + v.fv, 0) / sub.length;
    convergence.push({ n: cp, estimate: vol * subMean });
  }
  convergence.push({ n, estimate });

  return { estimate, mean, variance, stdDev, stdError, ci, points: values, n, vol, convergence, zScore };
}

/**
 * High-precision double integration (Simpson's 1/3 rule in 2D)
 * Used to provide an "exact/analytical" reference value for Monte Carlo.
 */
export function exactDoubleIntegration(fExpr, xMin, xMax, yMin, yMax, n = 100) {
  if (n % 2 !== 0) n++;
  const hx = (xMax - xMin) / n;
  const hy = (yMax - yMin) / n;
  
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const xi = xMin + i * hx;
    const wx = (i === 0 || i === n) ? 1 : (i % 2 === 1 ? 4 : 2);
    for (let j = 0; j <= n; j++) {
      const yj = yMin + j * hy;
      const wy = (j === 0 || j === n) ? 1 : (j % 2 === 1 ? 4 : 2);
      const fv = evalFn(fExpr, xi, yj);
      if (isFinite(fv)) {
        sum += wx * wy * fv;
      }
    }
  }
  return sum * (hx * hy / 9);
}

/**
 * Euler method for ODE dy/dx = f(x,y), y(x0)=y0.
 */
export function eulerMethod(fExpr, x0, y0, xEnd, h) {
  const steps = [];
  let x = x0;
  let y = y0;

  while (x <= xEnd + 1e-10) {
    const fx = evalFn(fExpr, x, y);
    steps.push({ x: +x.toFixed(8), y: +y.toFixed(8), fy: +fx.toFixed(8) });
    y = y + h * fx;
    x = x + h;
  }

  return steps;
}

/**
 * Runge-Kutta 4 for ODE dy/dx = f(x,y), y(x0)=y0.
 */
export function rungeKutta4(fExpr, x0, y0, xEnd, h) {
  const steps = [];
  let x = x0;
  let y = y0;

  while (x <= xEnd + 1e-10) {
    const k1 = evalFn(fExpr, x, y);
    const k2 = evalFn(fExpr, x + h / 2, y + (h / 2) * k1);
    const k3 = evalFn(fExpr, x + h / 2, y + (h / 2) * k2);
    const k4 = evalFn(fExpr, x + h, y + h * k3);

    steps.push({
      x: +x.toFixed(8),
      y: +y.toFixed(8),
      k1: +k1.toFixed(8),
      k2: +k2.toFixed(8),
      k3: +k3.toFixed(8),
      k4: +k4.toFixed(8),
    });

    y = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    x = x + h;
  }

  return steps;
}

export function fmt(n, decimals = 8) {
  if (!isFinite(n)) return '—';
  return Number(n).toFixed(decimals);
}

export function fmtSci(n) {
  if (!isFinite(n)) return '—';
  return Number(n).toExponential(4);
}

/**
 * Calculates Lagrange interpolation error (local and global bound).
 */
export function interpolationErrorAnalysis(fExpr, nodes, evalX, xi, a, b) {
  let n = nodes.length - 1; // degree of polynomial
  let currentExprStr = fExpr;
  let derivativeNode;
  
  try {
    let expr = math.parse(fExpr);
    for (let i = 0; i <= n; i++) {
      expr = math.derivative(expr, 'x');
    }
    derivativeNode = math.simplify(expr);
  } catch (e) {
    throw new Error('No se pudo calcular la derivada analítica de orden ' + (n + 1) + '. Verificá la función f(x).');
  }

  const dExpr = derivativeNode.toString();
  const dTex = derivativeNode.toTex();
  
  // Local error
  const f_n_plus_1_xi = evalFn(dExpr, xi);
  let W_evalX = 1;
  for (let i = 0; i <= n; i++) {
    W_evalX *= (evalX - nodes[i].x);
  }
  
  // n+1 factorial
  let fact = 1;
  for (let i = 1; i <= n + 1; i++) fact *= i;

  const localError = (f_n_plus_1_xi / fact) * W_evalX;

  // Global bound (sample to find max on [a, b])
  let maxDerivative = 0;
  let maxW = 0;
  const nSamples = 1000;
  const step = (b - a) / nSamples;
  for (let i = 0; i <= nSamples; i++) {
    const x = a + i * step;
    
    // sample derivative
    const dVal = Math.abs(evalFn(dExpr, x));
    if (isFinite(dVal) && dVal > maxDerivative) maxDerivative = dVal;
    
    // sample W(x)
    let wVal = 1;
    for (let j = 0; j <= n; j++) {
      wVal *= (x - nodes[j].x);
    }
    const absW = Math.abs(wVal);
    if (isFinite(absW) && absW > maxW) maxW = absW;
  }
  
  const globalBound = (maxDerivative / fact) * maxW;

  return {
    n,
    dExpr,
    dTex,
    f_n_plus_1_xi,
    W_evalX,
    fact,
    localError,
    maxDerivative,
    maxW,
    globalBound
  };
}

/**
 * Calculates Central Finite Difference error (local and global bound).
 */
export function finiteDiffErrorAnalysis(fExpr, h, xi, a, b) {
  let derivativeNode;
  try {
    let expr = math.parse(fExpr);
    expr = math.derivative(expr, 'x'); // 1st
    expr = math.derivative(expr, 'x'); // 2nd
    expr = math.derivative(expr, 'x'); // 3rd
    derivativeNode = math.simplify(expr);
  } catch (e) {
    throw new Error('No se pudo calcular la derivada analítica de orden 3. Verificá la función f(x).');
  }

  const dExpr = derivativeNode.toString();
  const dTex = derivativeNode.toTex();

  // Local error
  const f_3_xi = evalFn(dExpr, xi);
  const localError = -((h ** 2) / 6) * f_3_xi;

  // Global bound
  let maxDerivative = 0;
  const nSamples = 1000;
  const step = (b - a) / nSamples;
  for (let i = 0; i <= nSamples; i++) {
    const x = a + i * step;
    const dVal = Math.abs(evalFn(dExpr, x));
    if (isFinite(dVal) && dVal > maxDerivative) maxDerivative = dVal;
  }

  const globalBound = ((h ** 2) / 6) * maxDerivative;

  return {
    dExpr,
    dTex,
    f_3_xi,
    localError,
    maxDerivative,
    globalBound
  };
}

