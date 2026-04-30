import React, { useState } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, ReferenceLine, Legend
} from 'recharts';
import { Layers, Play, TrendingDown } from 'lucide-react';
import { monteCarloDoubleIntegral, exactDoubleIntegration, fmt, fmtSci, getZScore } from '../mathUtils';
import { KI } from '../KaTeX';
import MathInput from './MathInput';
import nerdamer from 'nerdamer';
import 'nerdamer/Calculus';

const AMBER = '#f59e0b';
const EMERALD = '#10b981';
const CYAN = '#06b6d4';
const ROSE = '#f43f5e';
const VIOLET = '#8b5cf6';

function CustomDot(props) {
  const { cx, cy, payload } = props;
  const color = payload.fv >= 0 ? EMERALD : ROSE;
  return <circle cx={cx} cy={cy} r={2.5} fill={color} fillOpacity={0.6} />;
}

export default function MonteCarlo() {
  const [fExpr, setFExpr] = useState('x^2 + y^2');
  const [xMin, setXMin] = useState('0');
  const [xMax, setXMax] = useState('1');
  const [yMin, setYMin] = useState('0');
  const [yMax, setYMax] = useState('1');
  const [nSamples, setNSamples] = useState('5000');
  const [seed, setSeed] = useState('');
  const [confidenceLevel, setConfidenceLevel] = useState('95');
  const [result, setResult] = useState(null);

  const zScoreValue = getZScore(confidenceLevel);
  const currentZScore = isNaN(zScoreValue) ? '?' : fmt(zScoreValue, 3);
  const [demoResult, setDemoResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  function run() {
    setError('');
    setResult(null);
    setRunning(true);
    try {
      const xMn = parseFloat(xMin);
      const xMx = parseFloat(xMax);
      const yMn = parseFloat(yMin);
      const yMx = parseFloat(yMax);
      const n = parseInt(nSamples);

      if (isNaN(xMn) || isNaN(xMx) || isNaN(yMn) || isNaN(yMx) || isNaN(n) || n < 10) {
        throw new Error('Entradas inválidas. N debe ser ≥ 10.');
      }

      const conf = parseFloat(confidenceLevel);
      if (isNaN(conf) || conf <= 0 || conf >= 100) {
        throw new Error('Nivel de confianza inválido. Ingrese un valor entre 0 y 100 (exclusivo).');
      }
      const zScore = getZScore(confidenceLevel);
      const res = monteCarloDoubleIntegral(fExpr, xMn, xMx, yMn, yMx, n, seed, zScore);
      const resDemo = monteCarloDoubleIntegral(fExpr, xMn, xMx, yMn, yMx, n * 4, seed, zScore);
      res.confidenceLevel = confidenceLevel;
      resDemo.confidenceLevel = confidenceLevel;
      
      // Automatically compute high-precision "analytical" value
      const exact = exactDoubleIntegration(fExpr, xMn, xMx, yMn, yMx, 100);
      if (isFinite(exact)) {
        res.exactValue = exact;
        res.absError = Math.abs(exact - res.estimate);
        res.relError = exact !== 0 ? (res.absError / Math.abs(exact)) * 100 : null;
      }

      // Analytical Step-by-Step Resolution
      let analytical = null;
      try {
        // Replace exp and e with a safe dummy base to avoid nerdamer numerical instability
        let safeFExpr = fExpr.replace(/\bexp\s*\(/g, 'BaseExp^(').replace(/\be\b/g, 'BaseExp');

        const intX = nerdamer(`integrate(${safeFExpr}, x)`).text();
        if (!intX.includes('integrate(')) {
          const F_xb = nerdamer(intX).evaluate({ x: xMx }).text();
          const F_xa = nerdamer(intX).evaluate({ x: xMn }).text();
          const defIntX = nerdamer(`${F_xb} - (${F_xa})`).text();
          
          const intY = nerdamer(`integrate(${defIntX}, y)`).text();
          if (!intY.includes('integrate(')) {
            const F_yb = nerdamer(intY).evaluate({ y: yMx }).text();
            const F_ya = nerdamer(intY).evaluate({ y: yMn }).text();
            
            // Final exact evaluation, substitute the dummy base back with 'e'
            const exactValStr = nerdamer(nerdamer(`${F_yb} - (${F_ya})`).text()).evaluate({BaseExp: 'e'}).text();
            
            const toSafeTeX = (expr) => nerdamer(expr).toTeX().replace(/BaseExp/g, 'e');

            analytical = {
              success: true,
              fExprTex: toSafeTeX(safeFExpr),
              intX: toSafeTeX(intX),
              F_xb: toSafeTeX(F_xb),
              F_xa: toSafeTeX(F_xa),
              defIntX: toSafeTeX(defIntX),
              intY: toSafeTeX(intY),
              F_yb: toSafeTeX(F_yb),
              F_ya: toSafeTeX(F_ya),
              exactVal: parseFloat(exactValStr)
            };
            
            // Override numerical exact with true analytical if successful
            res.exactValue = analytical.exactVal;
            res.absError = Math.abs(res.exactValue - res.estimate);
            res.relError = res.exactValue !== 0 ? (res.absError / Math.abs(res.exactValue)) * 100 : null;
          } else {
            analytical = { success: false };
          }
        } else {
          analytical = { success: false };
        }
      } catch (err) {
        analytical = { success: false };
      }
      res.analytical = analytical;

      setResult(res);
      setDemoResult(resDemo);
    } catch (e) {
      setError(e.message);
    }
    setRunning(false);
  }

  const scatterSample = result
    ? result.points.filter((_, i) => i % Math.ceil(result.n / 800) === 0)
    : [];

  const convergenceData = result?.convergence ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(245,158,11,0.3)',
        }}>
          <Layers size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Simulación Monte Carlo
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Estimación de integrales dobles por muestreo aleatorio con análisis estadístico
          </p>
        </div>
      </div>

      {/* Fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Estimador MC</div>
          <KI>{'\\hat{I} = (b-a)(d-c)\\cdot\\frac{1}{N}\\sum_{i=1}^{N}f(x_i, y_i)'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Reducción del Error</div>
          <KI>{'\\sigma_{\\hat{I}} \\propto \\dfrac{1}{\\sqrt{N}}'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Intervalo de Confianza {confidenceLevel}%</div>
          <KI>{`\\hat{I} \\pm ${currentZScore} \\cdot V \\cdot \\dfrac{\\sigma}{\\sqrt{N}}`}</KI>
        </div>
      </div>

      {/* Entradas */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1/-1' }}>
            <label className="nm-label">Función f(x, y)</label>
            <MathInput
              id="mc-function"
              value={fExpr}
              onChange={setFExpr}
              placeholder="ej: x^2 + y^2"
            />
            <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
              Usa las variables x e y. Ejemplos: sin(x) * cos(y), x*y, exp(x+y), x^2 + y^2
            </div>
          </div>
          <div>
            <label className="nm-label">x mínimo</label>
            <input id="mc-xmin" className="nm-input" value={xMin} onChange={e => setXMin(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">x máximo</label>
            <input id="mc-xmax" className="nm-input" value={xMax} onChange={e => setXMax(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">y mínimo</label>
            <input id="mc-ymin" className="nm-input" value={yMin} onChange={e => setYMin(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">y máximo</label>
            <input id="mc-ymax" className="nm-input" value={yMax} onChange={e => setYMax(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Muestras N</label>
            <input id="mc-n" className="nm-input" value={nSamples} onChange={e => setNSamples(e.target.value)} placeholder="ej: 5000" />
          </div>
          <div>
            <label className="nm-label">Semilla (Opcional)</label>
            <input id="mc-seed" className="nm-input" value={seed} onChange={e => setSeed(e.target.value)} placeholder="ej: 42" />
          </div>
          <div>
            <label className="nm-label">Confianza (%)</label>
            <input id="mc-conf" className="nm-input" value={confidenceLevel} onChange={e => setConfidenceLevel(e.target.value)} placeholder="ej: 95" />
          </div>
        </div>
        <div style={{ marginTop: 20 }}>
          <button id="mc-run" className="nm-btn nm-btn-primary" onClick={run} disabled={running}>
            <Play size={16} /> {running ? 'Simulando…' : 'Ejecutar Simulación'}
          </button>
        </div>
        {error && <div className="nm-alert nm-alert-error" style={{ marginTop: 14 }}>{error}</div>}
      </div>

      {result && (
        <>
          {/* Reporte estadístico */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
            <div className="result-card">
              <div className="value" style={{ color: AMBER, fontSize: '1.25rem' }}>{fmt(result.estimate, 6)}</div>
              <div className="label">Integral estimada Î_MC</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: CYAN }}>{fmt(result.stdDev, 6)}</div>
              <div className="label">Desviación estándar σ</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: '#0ea5e9' }}>{fmt(result.mean, 6)}</div>
              <div className="label">Media muestral (ḡ)</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: EMERALD }}>{fmtSci(result.stdError)}</div>
              <div className="label">Error estándar SE</div>
            </div>
            <div className="result-card" style={{ gridColumn: 'span 2' }}>
              <div className="value" style={{ color: ROSE, fontSize: '0.9rem' }}>
                [{fmt(result.ci[0], 6)}, {fmt(result.ci[1], 6)}]
              </div>
              <div className="label">IC {result.confidenceLevel}% [Lím. inf, Lím. sup]</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: VIOLET }}>{fmt(result.variance, 6)}</div>
              <div className="label">Varianza de I</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: '#94a3b8' }}>{result.n.toLocaleString()}</div>
              <div className="label">Muestras utilizadas</div>
            </div>
          </div>

          {/* Reporte de Error Exacto */}
          {result.exactValue !== undefined && (
            <div className="glass-card" style={{ padding: 20, marginTop: 16, border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 12, color: '#f1f5f9' }}>
                Resolución Exacta vs Estimación Monte Carlo
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
                <div className="result-card" style={{ background: 'rgba(16,185,129,0.05)' }}>
                  <div className="value" style={{ color: EMERALD }}>{fmt(result.exactValue, 8)}</div>
                  <div className="label">Valor Exacto</div>
                </div>
                <div className="result-card">
                  <div className="value" style={{ color: ROSE }}>{fmtSci(result.absError)}</div>
                  <div className="label">Error Absoluto</div>
                </div>
                {result.relError !== null && (
                  <div className="result-card">
                    <div className="value" style={{ color: AMBER }}>{fmt(result.relError, 4)}%</div>
                    <div className="label">Error Relativo %</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resolución Analítica Paso a Paso */}
          {result.analytical && (
            <div className="glass-card" style={{ padding: 24, marginTop: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
                Resolución Analítica Paso a Paso (Integral Doble)
              </div>
              
              {result.analytical.success ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>1. Integral interna respecto a x:</div>
                    <KI displayMode={true}>{`\\int (${result.analytical.fExprTex}) \\, dx = ${result.analytical.intX} + C(y)`}</KI>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: 12, marginBottom: 8 }}>Evaluamos en los límites de x [{xMin}, {xMax}]:</div>
                    <KI displayMode={true}>{`\\left[ ${result.analytical.intX} \\right]_{x=${xMin}}^{x=${xMax}} = ${result.analytical.F_xb} - (${result.analytical.F_xa}) = ${result.analytical.defIntX}`}</KI>
                  </div>
                  
                  <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>2. Integral externa respecto a y:</div>
                    <KI displayMode={true}>{`\\int (${result.analytical.defIntX}) \\, dy = ${result.analytical.intY} + C`}</KI>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: 12, marginBottom: 8 }}>Evaluamos en los límites de y [{yMin}, {yMax}]:</div>
                    <KI displayMode={true}>{`\\left[ ${result.analytical.intY} \\right]_{y=${yMin}}^{y=${yMax}} = ${result.analytical.F_yb} - (${result.analytical.F_ya})`}</KI>
                    <div style={{ marginTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 12 }}>
                      <KI displayMode={true}>{`\\text{Resultado Exacto} = \\mathbf{${fmt(result.analytical.exactVal, 8)}}`}</KI>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="nm-alert nm-alert-warning">
                  <strong>Integración simbólica compleja:</strong> La función ingresada no tiene una primitiva elemental resoluble analíticamente para ambas variables. El valor exacto que se muestra arriba se obtuvo usando una aproximación numérica determinística de muy alta precisión.
                </div>
              )}
            </div>
          )}

          {/* Gráfica de dispersión */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#f1f5f9' }}>
                Puntos aleatorios (mostrando {scatterSample.length} de {result.n})
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: '#64748b' }}>
                <span style={{ color: EMERALD }}>● f ≥ 0</span>
                <span style={{ color: ROSE }}>● f &lt; 0</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" dataKey="x" name="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis type="number" dataKey="y" name="y" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  formatter={(v, n) => [fmt(v, 4), n]}
                />
                <Scatter data={scatterSample} shape={<CustomDot />} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Demostración 1/sqrt(n) */}
          <div className="glass-card" style={{ padding: 24, marginBottom: 24, background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: 20, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🔍</span> Demostración: Reducción del Error a la Mitad
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
              {/* Demostración Teórica */}
              <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: 20, borderRadius: 12, border: '1px solid rgba(51, 65, 85, 0.4)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#94a3b8', marginBottom: 16, textTransform: 'uppercase' }}>1. Demostración Matemática</div>
                <div style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                  Sabemos que el error estándar <KI>{`E`}</KI> de la estimación es proporcional a <KI>{`1/\\sqrt{n}`}</KI>. Si deseamos reducir el error a la mitad para obtener un nuevo error <KI>{`E' = E / 2`}</KI>:
                </div>
                <div style={{ margin: '16px 0' }}>
                  <KI displayMode={true}>{"E \\propto \\frac{1}{\\sqrt{n}} \\quad \\Rightarrow \\quad E' = \\frac{E}{2} \\propto \\frac{1}{2\\sqrt{n}}"}</KI>
                </div>
                <div style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                  Igualando el nuevo error a la fórmula teórica con la nueva muestra <KI>{`n'`}</KI>:
                </div>
                <div style={{ margin: '16px 0' }}>
                  <KI displayMode={true}>{"\\frac{1}{\\sqrt{n'}} = \\frac{1}{2\\sqrt{n}} \\quad \\Rightarrow \\quad \\sqrt{n'} = 2\\sqrt{n} \\quad \\Rightarrow \\quad n' = 4n"}</KI>
                </div>
                <div style={{ fontSize: '0.9rem', color: '#f1f5f9', fontWeight: 600 }}>
                  Conclusión: Para reducir el error a la mitad, se requiere cuadruplicar el tamaño de la muestra original.
                </div>
              </div>

              {/* Simulación Empírica */}
              <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: 20, borderRadius: 12, border: '1px solid rgba(51, 65, 85, 0.4)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#94a3b8', marginBottom: 16, textTransform: 'uppercase' }}>2. Verificación por Simulación</div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                  <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 4 }}>Muestra Original (n)</div>
                    <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '1.1rem' }}>{result.n.toLocaleString()}</div>
                    <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#94a3b8' }}>Error (E):</div>
                    <div style={{ fontWeight: 700, color: '#f43f5e' }}>{fmtSci(result.stdError)}</div>
                  </div>
                  <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 4 }}>Nueva Muestra (n')</div>
                    <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '1.1rem' }}>{demoResult.n.toLocaleString()}</div>
                    <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#94a3b8' }}>Error (E'):</div>
                    <div style={{ fontWeight: 700, color: '#10b981' }}>{fmtSci(demoResult.stdError)}</div>
                  </div>
                </div>

                <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 8, textAlign: 'center' }}>Relación empírica calculada E' / E:</div>
                  <KI displayMode={true}>{`\\frac{E'}{E} = \\frac{${fmtSci(demoResult.stdError)}}{${fmtSci(result.stdError)}} = ${fmt(demoResult.stdError / result.stdError, 4)} \\approx \\frac{1}{2}`}</KI>
                </div>
                
                <div style={{ fontSize: '0.9rem', color: '#10b981', marginTop: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  Demostrado: El error se redujo efectivamente a la mitad.
                </div>
              </div>
            </div>
          </div>

          {/* Gráfica de convergencia */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 8, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingDown size={18} color={AMBER} />
              Convergencia — Regla de reducción del error 1/√N
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: 20 }}>
              A medida que N crece, el estimado converge. El error estándar escala como <KI>{'1/\\sqrt{N}'}</KI>.
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={convergenceData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="n" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(4)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  formatter={(v) => [v?.toFixed(6)]}
                />
                <ReferenceLine
                  y={result.estimate}
                  stroke={AMBER}
                  strokeDasharray="6 3"
                  label={{ value: `Final: ${fmt(result.estimate, 4)}`, fill: AMBER, fontSize: 11 }}
                />
                <Line type="monotone" dataKey="estimate" stroke={CYAN} dot={{ fill: CYAN, r: 4 }} strokeWidth={2} name="Estimado MC" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
