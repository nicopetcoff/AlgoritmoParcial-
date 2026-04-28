import React, { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceArea, Legend,
} from 'recharts';
import { CheckCircle2, XCircle, Play, AlertTriangle, Info, Search } from 'lucide-react';
import { evalFn, generatePlotData, fmt, fmtSci } from '../mathUtils';
import { KI } from '../KaTeX';
import MathInput from './MathInput';

const VIOLET = '#8b5cf6';
const CYAN = '#06b6d4';
const EMERALD = '#10b981';
const ROSE = '#f43f5e';
const AMBER = '#f59e0b';

/**
 * Bisection method — direct application of Bolzano's theorem.
 * Returns step-by-step iterations.
 */
function bisectionMethod(fExpr, a, b, tol = 1e-7, maxIter = 60) {
  const fa = evalFn(fExpr, a);
  const fb = evalFn(fExpr, b);

  if (!isFinite(fa) || !isFinite(fb)) throw new Error('f(a) o f(b) no son finitos. Revisá la expresión.');
  if (fa * fb >= 0) throw new Error('No hay cambio de signo en [a, b]: Bolzano no garantiza raíz. Elegí otro intervalo.');

  const steps = [];
  let lo = a, hi = b;

  for (let n = 1; n <= maxIter; n++) {
    const mid = (lo + hi) / 2;
    const flo = evalFn(fExpr, lo);
    const fmid = evalFn(fExpr, mid);
    const fhi = evalFn(fExpr, hi);
    const error = (hi - lo) / 2;

    steps.push({ n, a: lo, b: hi, mid, fa: flo, fb: fhi, fmid, error, width: hi - lo });

    if (Math.abs(fmid) < 1e-15 || error < tol) {
      steps[steps.length - 1].converged = true;
      break;
    }

    if (flo * fmid < 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return steps;
}

export default function Bolzano() {
  const [fExpr, setFExpr] = useState('x^3 - x - 2');
  const [a, setA] = useState('1');
  const [b, setB] = useState('2');
  const [tol, setTol] = useState('1e-6');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [hoveredStep, setHoveredStep] = useState(null);

  function solve() {
    setError('');
    setResult(null);
    setHoveredStep(null);
    try {
      const an = parseFloat(a);
      const bn = parseFloat(b);
      const toln = parseFloat(tol);
      if (isNaN(an) || isNaN(bn) || isNaN(toln)) throw new Error('Valores de entrada inválidos.');
      if (an >= bn) throw new Error('El extremo izquierdo a debe ser menor que b.');

      const steps = bisectionMethod(fExpr, an, bn, toln);
      const plotA = an - (bn - an) * 0.5;
      const plotB = bn + (bn - an) * 0.5;
      const plotData = generatePlotData(fExpr, plotA, plotB, 400);
      const fa = evalFn(fExpr, an);
      const fb = evalFn(fExpr, bn);

      setResult({ steps, plotData, an, bn, fa, fb, root: steps.at(-1).mid });
    } catch (e) {
      setError(e.message);
    }
  }

  const displayStep = hoveredStep ?? result?.steps?.at(-1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(139,92,246,0.35)',
        }}>
          <Search size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Teorema de Bolzano
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Demostración de existencia de raíz · Método de Bisección paso a paso
          </p>
        </div>
      </div>

      {/* Teorema y fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 2, minWidth: 260 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Enunciado del Teorema</div>
          <KI>{'f \\in C[a,b],\\; f(a)\\cdot f(b)<0 \\;\\Rightarrow\\; \\exists\\, c\\in(a,b): f(c)=0'}</KI>
          <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 10, lineHeight: 1.6 }}>
            Si <em>f</em> es continua en [a, b] y los valores en los extremos tienen <strong style={{ color: '#f1f5f9' }}>signos opuestos</strong>, entonces existe al menos una raíz en el interior del intervalo.
          </p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Bisección (aplicación)</div>
          <KI>{'c_n = \\dfrac{a_n + b_n}{2}'}</KI>
          <div style={{ marginTop: 10 }}>
            <KI>{'\\varepsilon_n = \\dfrac{b-a}{2^n}'}</KI>
          </div>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Criterio de reducción</div>
          <KI>{'f(a_n)\\cdot f(c_n)<0 \\Rightarrow b_{n+1}=c_n'}</KI>
          <div style={{ marginTop: 10 }}>
            <KI>{'f(c_n)\\cdot f(b_n)<0 \\Rightarrow a_{n+1}=c_n'}</KI>
          </div>
        </div>
      </div>

      {/* Inputs */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1/-1' }}>
            <label className="nm-label">Función f(x)</label>
            <MathInput id="bz-function" value={fExpr} onChange={setFExpr} placeholder="ej: x^3 - x - 2" />
            <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
              Sintaxis mathjs: x^2, sqrt(x), sin(x), exp(x), log(x), pi, e
            </div>
          </div>
          <div>
            <label className="nm-label">Extremo izquierdo a</label>
            <input id="bz-a" className="nm-input" value={a} onChange={e => setA(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Extremo derecho b</label>
            <input id="bz-b" className="nm-input" value={b} onChange={e => setB(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Tolerancia</label>
            <input id="bz-tol" className="nm-input" value={tol} onChange={e => setTol(e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
          <button id="bz-solve" className="nm-btn nm-btn-primary" onClick={solve}
            style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}>
            <Play size={16} /> Demostrar
          </button>
          {result && (
            <button className="nm-btn nm-btn-secondary" onClick={() => { setResult(null); setHoveredStep(null); }}>
              Limpiar
            </button>
          )}
        </div>
        {error && (
          <div className="nm-alert nm-alert-error" style={{ marginTop: 16 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result && (
        <>
          {/* Demostración de Bolzano */}
          <div className="glass-card" style={{ padding: 24, border: '1px solid rgba(139,92,246,0.25)', boxShadow: '0 0 30px rgba(139,92,246,0.08)' }}>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
              📋 Demostración — Verificación del Teorema de Bolzano
            </div>

            {/* Paso 1 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 800, color: 'white', flexShrink: 0, marginTop: 2,
                }}>1</div>
                <div>
                  <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.9rem' }}>Continuidad</div>
                  <div style={{ color: '#94a3b8', fontSize: '0.82rem', marginTop: 4 }}>
                    Se asume que <KI inline>{'f(x)'}</KI> es continua en el intervalo cerrado <KI inline>{'[' + result.an + ',\\,' + result.bn + ']'}</KI>, condición necesaria del teorema.
                  </div>
                </div>
              </div>

              {/* Paso 2 */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 800, color: 'white', flexShrink: 0, marginTop: 2,
                }}>2</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.9rem' }}>Evaluación en los extremos</div>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
                    <div className="result-card" style={{ padding: '10px 18px', flex: 1, minWidth: 140 }}>
                      <div className="value" style={{ color: result.fa < 0 ? ROSE : EMERALD }}>{fmt(result.fa, 6)}</div>
                      <div className="label">f(a) = f({result.an})</div>
                    </div>
                    <div className="result-card" style={{ padding: '10px 18px', flex: 1, minWidth: 140 }}>
                      <div className="value" style={{ color: result.fb < 0 ? ROSE : EMERALD }}>{fmt(result.fb, 6)}</div>
                      <div className="label">f(b) = f({result.bn})</div>
                    </div>
                    <div className="result-card" style={{ padding: '10px 18px', flex: 1, minWidth: 200 }}>
                      <div className="value" style={{ color: VIOLET, fontSize: '0.95rem' }}>
                        {fmt(result.fa, 4)} × {fmt(result.fb, 4)} = {fmt(result.fa * result.fb, 6)}
                      </div>
                      <div className="label">f(a) · f(b)</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Paso 3 — Conclusión */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: result.fa * result.fb < 0
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #f43f5e, #e11d48)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 800, color: 'white', flexShrink: 0, marginTop: 2,
                }}>3</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.9rem' }}>Conclusión</div>
                  <div style={{ marginTop: 8 }}>
                    {result.fa * result.fb < 0 ? (
                      <div className="nm-badge nm-badge-success" style={{ fontSize: '0.875rem', padding: '10px 18px', display: 'inline-flex' }}>
                        <CheckCircle2 size={15} style={{ marginRight: 8 }} />
                        f(a) · f(b) {'<'} 0 → Cambio de signo detectado → <strong style={{ marginLeft: 4 }}>∃ c ∈ ({result.an}, {result.bn}): f(c) = 0</strong>
                      </div>
                    ) : (
                      <div className="nm-badge nm-badge-warning" style={{ fontSize: '0.875rem', padding: '10px 18px', display: 'inline-flex' }}>
                        <XCircle size={15} style={{ marginRight: 8 }} />
                        f(a) · f(b) ≥ 0 → Sin cambio de signo → Bolzano no garantiza raíz
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Resumen de resultados */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
            <div className="result-card">
              <div className="value" style={{ color: VIOLET }}>{fmt(result.root, 10)}</div>
              <div className="label">Raíz c*</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: CYAN }}>{fmtSci(result.steps.at(-1).error)}</div>
              <div className="label">Error final ε</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: EMERALD }}>{result.steps.length}</div>
              <div className="label">Iteraciones</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: AMBER }}>{fmtSci(evalFn(fExpr, result.root))}</div>
              <div className="label">f(c*) ≈</div>
            </div>
          </div>

          {/* Tabla de iteraciones */}
          <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 4, color: '#f1f5f9' }}>
              Tabla de Iteraciones — Método de Bisección
            </div>
            <div className="nm-alert nm-alert-info" style={{ marginBottom: 14, padding: '8px 14px' }}>
              <Info size={13} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.78rem' }}>Pasá el cursor sobre una fila para ver ese intervalo en la gráfica.</span>
            </div>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>n</th>
                  <th>aₙ</th>
                  <th>bₙ</th>
                  <th>cₙ = (aₙ+bₙ)/2</th>
                  <th>f(aₙ)</th>
                  <th>f(cₙ)</th>
                  <th>f(bₙ)</th>
                  <th>Nuevo intervalo</th>
                  <th>Error ε</th>
                </tr>
              </thead>
              <tbody>
                {result.steps.map((row, i) => {
                  const nextInterval = i < result.steps.length - 1
                    ? (row.fa * row.fmid < 0 ? `[${fmt(row.a,4)}, ${fmt(row.mid,4)}]` : `[${fmt(row.mid,4)}, ${fmt(row.b,4)}]`)
                    : '— convergido —';
                  return (
                    <tr
                      key={i}
                      className={row.converged ? 'highlight' : ''}
                      style={{ cursor: 'pointer', transition: 'background 0.15s' }}
                      onMouseEnter={() => setHoveredStep(row)}
                      onMouseLeave={() => setHoveredStep(null)}
                    >
                      <td>{row.n}</td>
                      <td>{fmt(row.a, 7)}</td>
                      <td>{fmt(row.b, 7)}</td>
                      <td style={{ color: VIOLET, fontWeight: 600 }}>{fmt(row.mid, 7)}</td>
                      <td style={{ color: row.fa < 0 ? ROSE : EMERALD }}>{fmtSci(row.fa)}</td>
                      <td style={{ color: row.fmid < 0 ? ROSE : EMERALD, fontWeight: 600 }}>{fmtSci(row.fmid)}</td>
                      <td style={{ color: row.fb < 0 ? ROSE : EMERALD }}>{fmtSci(row.fb)}</td>
                      <td style={{ color: CYAN, fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem' }}>{nextInterval}</td>
                      <td style={{ color: row.converged ? EMERALD : '#f1f5f9' }}>{fmtSci(row.error)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Gráfica */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 6, color: '#f1f5f9' }}>
              Gráfica — {displayStep
                ? `Iteración ${displayStep.n}: intervalo [${fmt(displayStep.a, 4)}, ${fmt(displayStep.b, 4)}]`
                : `Raíz encontrada: c* ≈ ${fmt(result.root, 7)}`}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 16 }}>
              La zona sombreada muestra el intervalo activo. La línea punteada vertical marca el punto medio cₙ.
            </div>
            <ResponsiveContainer width="100%" height={360}>
              <LineChart data={result.plotData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(v, n) => [v?.toFixed(6), n]}
                />
                <ReferenceLine y={0} stroke="#334155" strokeWidth={1.5} strokeDasharray="6 3" />

                {/* Intervalo activo sombreado */}
                {displayStep && (
                  <ReferenceArea
                    x1={displayStep.a}
                    x2={displayStep.b}
                    fill={VIOLET}
                    fillOpacity={0.12}
                    stroke={VIOLET}
                    strokeOpacity={0.3}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Punto medio actual */}
                {displayStep && (
                  <ReferenceLine
                    x={displayStep.mid}
                    stroke={VIOLET}
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    label={{ value: `c${displayStep.n}≈${fmt(displayStep.mid, 4)}`, fill: VIOLET, fontSize: 11 }}
                  />
                )}

                {/* Raíz final */}
                <ReferenceLine
                  x={result.root}
                  stroke={EMERALD}
                  strokeWidth={2}
                  label={{ value: `c*≈${fmt(result.root, 5)}`, fill: EMERALD, fontSize: 11 }}
                />

                {/* Extremos a y b originales */}
                <ReferenceLine x={result.an} stroke={CYAN} strokeWidth={1} strokeDasharray="3 3"
                  label={{ value: `a=${result.an}`, fill: CYAN, fontSize: 10 }} />
                <ReferenceLine x={result.bn} stroke={AMBER} strokeWidth={1} strokeDasharray="3 3"
                  label={{ value: `b=${result.bn}`, fill: AMBER, fontSize: 10 }} />

                <Line type="monotone" dataKey="y" stroke={CYAN} dot={false} strokeWidth={2.5} name="f(x)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
