import React, { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend,
  ReferenceArea,
} from 'recharts';
import { GitMerge, Play, AlertTriangle, CheckCircle2, XCircle, Info, BookOpen } from 'lucide-react';
import {
  newtonRaphson, steffensenAitken, bolzanoCheck, lipschitzAnalysis, generatePlotData, fmt, fmtSci
} from '../mathUtils';
import { KI } from '../KaTeX';
import MathInput from './MathInput';

const ACCENT = '#6366f1';
const CYAN = '#06b6d4';
const ROSE = '#f43f5e';
const EMERALD = '#10b981';
const AMBER = '#f59e0b';

export default function RootFinding() {
  const [fExpr, setFExpr] = useState('x^3 - x - 2');
  const [gExpr, setGExpr] = useState('(x + 2)^(1/3)');
  const [x0, setX0] = useState('1.5');
  const [a, setA] = useState('1');
  const [b, setB] = useState('2');
  const [tol, setTol] = useState('1e-7');
  const [method, setMethod] = useState('newton');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function solve() {
    setError('');
    setResult(null);
    try {
      const x0n = parseFloat(x0);
      const an = parseFloat(a);
      const bn = parseFloat(b);
      const toln = parseFloat(tol);

      const bolzano = bolzanoCheck(fExpr, an, bn);
      const plotData = generatePlotData(fExpr, an - (bn - an) * 0.3, bn + (bn - an) * 0.3, 300);

      let methodResult;
      let lipschitz = null;
      if (method === 'newton') {
        methodResult = newtonRaphson(fExpr, x0n, toln);
      } else {
        if (!gExpr.trim()) throw new Error('Ingresá g(x): despe já x de f(x)=0 para obtener x = g(x).');
        // Run Steffensen using the proper fixed-point g(x) provided by the user
        methodResult = steffensenAitken(gExpr, x0n, toln);
        // Verify Lipschitz condition for that g(x) on [a, b]
        lipschitz = lipschitzAnalysis(gExpr, fExpr, an, bn);
      }

      setResult({ bolzano, plotData, methodResult, an, bn, lipschitz });
    } catch (e) {
      setError(e.message);
    }
  }

  const lastRow = result?.methodResult?.steps?.at(-1);
  const root = result?.methodResult?.root;

  const rootPlotData = result?.plotData?.map(p => ({
    ...p,
    zero: 0,
  })) ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(99,102,241,0.3)',
        }}>
          <GitMerge size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Búsqueda de Raíces
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Newton-Raphson (con derivación automática) y aceleración Steffensen-Aitken
          </p>
        </div>
      </div>

      {/* Tarjetas de fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Newton-Raphson</div>
          <KI>{'x_{n+1} = x_n - \\dfrac{f(x_n)}{f\'(x_n)}'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Steffensen-Aitken (Δ²)</div>
          <KI>{'\\hat{x} = x_n - \\dfrac{(x_{n+1}-x_n)^2}{x_{n+2}-2x_{n+1}+x_n}'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Teorema de Bolzano</div>
          <KI>{'f(a) \\cdot f(b) < 0 \\Rightarrow \\exists\\, c \\in (a,b): f(c)=0'}</KI>
        </div>
      </div>

      {/* Entradas */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1/-1' }}>
            <label className="nm-label">Función f(x)</label>
            <MathInput
              id="rf-function"
              value={fExpr}
              onChange={setFExpr}
              placeholder="ej: x^3 - x - 2"
            />
            <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
              Sintaxis mathjs: x^2, sqrt(x), sin(x), exp(x), log(x), pi, e · Presioná el ⌨ para abrir el teclado
            </div>
          </div>
          <div>
            <label className="nm-label">Semilla inicial x₀</label>
            <input id="rf-x0" className="nm-input" value={x0} onChange={e => setX0(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Extremo izquierdo a</label>
            <input id="rf-a" className="nm-input" value={a} onChange={e => setA(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Extremo derecho b</label>
            <input id="rf-b" className="nm-input" value={b} onChange={e => setB(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Tolerancia</label>
            <input id="rf-tol" className="nm-input" value={tol} onChange={e => setTol(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Método</label>
            <select id="rf-method" className="nm-select" style={{ width: '100%' }} value={method} onChange={e => setMethod(e.target.value)}>
              <option value="newton">Newton-Raphson</option>
              <option value="steffensen">Steffensen-Aitken</option>
            </select>
          </div>
          {/* g(x) field — only shown for Steffensen */}
          {method === 'steffensen' && (
            <div style={{ gridColumn: '1/-1' }}>
              <label className="nm-label">
                Función de punto fijo g(x)
                <span style={{ color: '#f59e0b', marginLeft: 8, fontWeight: 400, fontSize: '0.75rem' }}>
                  ⚠️ Despe já x de f(x)=0 → x = g(x), con |g′(x)| &lt; 1
                </span>
              </label>
              <MathInput
                id="rf-g-function"
                value={gExpr}
                onChange={setGExpr}
                placeholder="ej: (x + 2)^(1/3)  ←  de x³ - x - 2 = 0"
              />
              <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
                Ejemplo: f(x) = x³ - sin(x) - 5 ⇒ g(x) = (5 + sin(x))^(1/3)
              </div>
            </div>
          )}
        </div>
        <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
          <button id="rf-solve" className="nm-btn nm-btn-primary" onClick={solve}>
            <Play size={16} /> Resolver
          </button>
          {result && (
            <button className="nm-btn nm-btn-secondary" onClick={() => setResult(null)}>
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
          {/* Verificación de Bolzano */}
          <div className="glass-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 12, color: '#f1f5f9' }}>
              Verificación del Teorema de Bolzano en [{result.an}, {result.bn}]
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="result-card" style={{ padding: '12px 20px' }}>
                <div className="value">{fmt(result.bolzano.fa, 6)}</div>
                <div className="label">f(a) = f({result.an})</div>
              </div>
              <div className="result-card" style={{ padding: '12px 20px' }}>
                <div className="value">{fmt(result.bolzano.fb, 6)}</div>
                <div className="label">f(b) = f({result.bn})</div>
              </div>
              {result.bolzano.signChange ? (
                <div className="nm-badge nm-badge-success" style={{ fontSize: '0.875rem', padding: '8px 16px' }}>
                  <CheckCircle2 size={14} style={{ marginRight: 6 }} />
                  Cambio de signo detectado — raíz garantizada en el intervalo
                </div>
              ) : (
                <div className="nm-badge nm-badge-warning" style={{ fontSize: '0.875rem', padding: '8px 16px' }}>
                  <XCircle size={14} style={{ marginRight: 6 }} />
                  Sin cambio de signo — raíz no garantizada en este intervalo
                </div>
              )}
            </div>
            {method === 'newton' && result.methodResult.fPrimeExpr && (
              <div className="nm-alert nm-alert-info" style={{ marginTop: 14 }}>
                <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ fontSize: '0.8125rem' }}>
                  Derivada calculada automáticamente: <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: 4 }}>{result.methodResult.fPrimeExpr}</code>
                </span>
              </div>
            )}
          </div>

          {/* ── Lipschitz panel — only for Steffensen ── */}
          {method === 'steffensen' && result.lipschitz && (() => {
            const lz = result.lipschitz;
            const L = lz.L;
            const sat = lz.satisfied;
            return (
              <div className="glass-card" style={{
                padding: 24,
                border: `1px solid ${sat ? 'rgba(16,185,129,0.25)' : 'rgba(244,63,94,0.25)'}`,
                boxShadow: `0 0 28px ${sat ? 'rgba(16,185,129,0.07)' : 'rgba(244,63,94,0.07)'}`,
              }}>
                {/* Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <BookOpen size={18} color={ACCENT} />
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f1f5f9' }}>
                    Obtención de g(x) y Condición de Lipschitz — Steffensen-Aitken
                  </div>
                </div>

                {/* Step 1 — Fixed-point formulation */}
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 18 }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 800, color: 'white',
                  }}>1</div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.875rem', marginBottom: 6 }}>
                      Reformulación como punto fijo
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.7 }}>
                      Se despeja <KI inline>{'x'}</KI> algebraicamente de <KI inline>{'f(x)=0'}</KI>
                      para obtener una función <KI inline>{'g(x)'}</KI> tal que <KI inline>{'x^* = g(x^*)'}</KI>.
                      Esta función <strong style={{ color: '#e2e8f0' }}>debe elegirse cuidadosamente</strong> para que
                      satisfaga la condición de contracción <KI inline>{'|g\'(x)| < 1'}</KI>.
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>g(x) ingresada:</span>
                      <code style={{
                        fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85rem',
                        background: 'rgba(99,102,241,0.14)', padding: '4px 10px', borderRadius: 6,
                        color: '#a5b4fc', fontWeight: 600,
                      }}>{lz.gExpr}</code>
                    </div>
                  </div>
                </div>

                {/* Step 2 — Derivative g'(x) */}
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 18 }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                    background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 800, color: 'white',
                  }}>2</div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.875rem', marginBottom: 6 }}>
                      Derivada de g(x) — condición de contracción
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.7 }}>
                      El Teorema de Punto Fijo de Banach exige que exista
                      <KI inline>{'L < 1'}</KI> tal que <KI inline>{'|g(x)-g(y)| \\leq L|x-y|'}</KI>
                      para todo <KI inline>{'x,y \\in [a,b]'}</KI>.
                      Si <KI inline>{'g'}</KI> es diferenciable, basta verificar <KI inline>{'|g\'(x)| \\leq L < 1'}</KI>.
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <KI>{'g\'(x) = \\dfrac{d}{dx}[x - f(x)] = 1 - f\'(x)'}</KI>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>f′(x) calculada:</span>
                      <code style={{
                        fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem',
                        background: 'rgba(6,182,212,0.1)', padding: '3px 8px', borderRadius: 6,
                        color: '#67e8f9',
                      }}>{lz.fPrimeExpr}</code>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>g′(x) calculada:</span>
                      <code style={{
                        fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem',
                        background: 'rgba(6,182,212,0.1)', padding: '3px 8px', borderRadius: 6,
                        color: '#67e8f9',
                      }}>{lz.gPrimeExpr}</code>
                    </div>
                  </div>
                </div>

                {/* Step 3 — Lipschitz constant L */}
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 20 }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                    background: sat
                      ? 'linear-gradient(135deg, #10b981, #059669)'
                      : 'linear-gradient(135deg, #f43f5e, #e11d48)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 800, color: 'white',
                  }}>3</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.875rem', marginBottom: 6 }}>
                      Constante de Lipschitz L = max |g′(x)| en [{result.an}, {result.bn}]
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.7, marginBottom: 10 }}>
                      Se evalúa numéricamente <KI inline>{'|g\'(x)|'}</KI> en 300 puntos del intervalo
                      para encontrar el máximo (peor caso). La condición de Lipschitz se satisface si y solo si
                      <KI inline>{'L < 1'}</KI>.
                    </div>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                      <div className="result-card" style={{ padding: '10px 18px' }}>
                        <div className="value" style={{ color: sat ? EMERALD : ROSE, fontSize: '1.4rem' }}>
                          {L.toFixed(6)}
                        </div>
                        <div className="label">L = max|g′(x)| en [a,b]</div>
                      </div>
                      <div className="result-card" style={{ padding: '10px 18px' }}>
                        <div className="value" style={{ color: AMBER }}>{fmt(lz.criticalX, 6)}</div>
                        <div className="label">x crítico (máx. |g′|)</div>
                      </div>
                      <div className="result-card" style={{ padding: '10px 18px' }}>
                        <div className="value" style={{ color: CYAN }}>
                          {fmt(lz.samples.find(s => Math.abs(s.x - lz.criticalX) < 0.01)?.gpx ?? 0, 6)}
                        </div>
                        <div className="label">g′(x crítico)</div>
                      </div>
                    </div>
                    {sat ? (
                      <div className="nm-badge nm-badge-success" style={{ fontSize: '0.875rem', padding: '10px 18px', display: 'inline-flex' }}>
                        <CheckCircle2 size={15} style={{ marginRight: 8 }} />
                        L = {L.toFixed(6)} {'<'} 1 — Condición de Lipschitz <strong style={{ marginLeft: 4 }}>SATISFECHA</strong> · convergencia garantizada
                      </div>
                    ) : (
                      <div className="nm-badge nm-badge-warning" style={{ fontSize: '0.875rem', padding: '10px 18px', display: 'inline-flex' }}>
                        <XCircle size={15} style={{ marginRight: 8 }} />
                        L = {L.toFixed(6)} ≥ 1 — Condición de Lipschitz <strong style={{ marginLeft: 4 }}>NO satisfecha</strong> en este intervalo
                      </div>
                    )}
                  </div>
                </div>

                {/* Chart: g(x) and g'(x) */}
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 12 }}>
                    Gráfica de <KI inline>{'g(x) = x - f(x)'}</KI> (azul) y <KI inline>{'g\'(x) = 1 - f\'(x)'}</KI> (violeta)
                    sobre el intervalo [{result.an}, {result.bn}]. Las líneas horizontales indican L = ±1.
                  </div>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={lz.samples} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                      <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                      <Tooltip
                        contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                        labelStyle={{ color: '#94a3b8' }}
                        formatter={(v, n) => [v?.toFixed(6), n]}
                      />
                      <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
                      {/* Lipschitz bounds */}
                      <ReferenceLine y={1}  stroke={ROSE} strokeWidth={1.5} strokeDasharray="6 3" label={{ value: 'L=+1', fill: ROSE, fontSize: 10 }} />
                      <ReferenceLine y={-1} stroke={ROSE} strokeWidth={1.5} strokeDasharray="6 3" label={{ value: 'L=−1', fill: ROSE, fontSize: 10 }} />
                      <ReferenceLine y={0}  stroke="#334155" strokeWidth={1} strokeDasharray="4 4" />
                      {/* x critical */}
                      <ReferenceLine x={lz.criticalX} stroke={AMBER} strokeWidth={1.5} strokeDasharray="4 3"
                        label={{ value: `x*`, fill: AMBER, fontSize: 10 }} />
                      {/* Shaded Lipschitz band */}
                      <ReferenceArea y1={-1} y2={1} fill={EMERALD} fillOpacity={0.05} />
                      <Line type="monotone" dataKey="gx"  stroke={CYAN}   dot={false} strokeWidth={2} name="g(x) = x − f(x)" />
                      <Line type="monotone" dataKey="gpx" stroke={ACCENT} dot={false} strokeWidth={2} name="g′(x) = 1 − f′(x)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })()}

          {/* Resumen de resultados */}
          {root !== undefined && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
              <div className="result-card">
                <div className="value" style={{ color: ACCENT }}>{fmt(root, 10)}</div>
                <div className="label">Raíz x*</div>
              </div>
              <div className="result-card">
                <div className="value" style={{ color: CYAN }}>{fmtSci(lastRow?.error)}</div>
                <div className="label">Error final |xₙ₊₁ - xₙ|</div>
              </div>
              <div className="result-card">
                <div className="value" style={{ color: EMERALD }}>{result.methodResult.steps.length}</div>
                <div className="label">Iteraciones</div>
              </div>
              <div className="result-card">
                <div className="value" style={{ color: AMBER }}>{fmtSci(lastRow?.fx ?? 0)}</div>
                <div className="label">f(x*) ≈</div>
              </div>
            </div>
          )}

          {/* Tabla de iteraciones */}
          <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 16, color: '#f1f5f9' }}>
              Tabla de Iteraciones — {method === 'newton' ? 'Newton-Raphson' : 'Steffensen-Aitken'}
            </div>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>n</th>
                  <th>xₙ</th>
                  {method === 'newton' && <th>f(xₙ)</th>}
                  {method === 'newton' && <th>f′(xₙ)</th>}
                  {method === 'newton' && <th>xₙ₊₁</th>}
                  {method === 'steffensen' && <th>g(xₙ) = x₁</th>}
                  {method === 'steffensen' && <th>g(x₁) = x₂</th>}
                  {method === 'steffensen' && <th>x̂ Aitken (Δ²)</th>}
                  <th>|Error|</th>
                </tr>
              </thead>
              <tbody>
                {result.methodResult.steps.map((row, i) => (
                  <tr key={i} className={row.converged ? 'highlight' : ''}>
                    <td>{row.n}</td>
                    <td>{fmt(row.x, 8)}</td>
                    {method === 'newton' && <td>{fmtSci(row.fx)}</td>}
                    {method === 'newton' && <td>{fmtSci(row.fpx)}</td>}
                    {method === 'newton' && <td>{fmt(row.xNew, 8)}</td>}
                    {method === 'steffensen' && <td style={{ color: CYAN }}>{fmt(row.gx, 8)}</td>}
                    {method === 'steffensen' && <td>{fmt(row.x2, 8)}</td>}
                    {method === 'steffensen' && <td style={{ color: ACCENT, fontWeight: 600 }}>{fmt(row.xAitken, 8)}</td>}
                    <td style={{ color: row.converged ? EMERALD : '#f1f5f9' }}>{fmtSci(row.error)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Gráfica */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 20, color: '#f1f5f9' }}>
              Gráfica de f(x) — Raíz en x* ≈ {fmt(root, 6)}
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={rootPlotData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(v, n) => [v?.toFixed(6), n]}
                />
                <ReferenceLine y={0} stroke="#334155" strokeWidth={1.5} strokeDasharray="6 3" />
                {root !== undefined && (
                  <ReferenceLine x={root} stroke={ACCENT} strokeWidth={2} strokeDasharray="5 3"
                    label={{ value: `x*≈${fmt(root, 4)}`, fill: ACCENT, fontSize: 11 }} />
                )}
                <Line type="monotone" dataKey="y" stroke={CYAN} dot={false} strokeWidth={2.5} name="f(x)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
