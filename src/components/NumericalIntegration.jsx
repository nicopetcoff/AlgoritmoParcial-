import React, { useState } from 'react';
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, Legend
} from 'recharts';
import { BarChart2, Play, Info } from 'lucide-react';
import { trapezoidalRule, simpsons13Rule, truncationErrors, evalFn, fmt, fmtSci } from '../mathUtils';
import { KI } from '../KaTeX';
import MathInput from './MathInput';
import nerdamer from 'nerdamer';
import 'nerdamer/Calculus';

const EMERALD = '#10b981';
const VIOLET = '#8b5cf6';
const AMBER = '#f59e0b';
const CYAN = '#06b6d4';
const ROSE = '#f43f5e';

// Detect common exponent syntax pitfalls, e.g. x^2x should be x^(2*x)
function detectSyntaxWarning(expr) {
  // Pattern: ^ followed by digits then a letter without parens
  if (/\^\d+[a-zA-Z]/.test(expr)) {
    return 'Advertencia: "x^2x" se interpreta como "x^2 * x = x^3". Si querés x^(2x), escribí x^(2*x) con paréntesis.';
  }
  return null;
}

export default function NumericalIntegration() {
  const [fExpr, setFExpr] = useState('x^2 * sin(x)');
  const [a, setA] = useState('0');
  const [b, setB] = useState('3.14159');
  const [n, setN] = useState('8');
  const [xi, setXi] = useState('1.5707');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function compute() {
    setError('');
    setResult(null);
    try {
      const an = parseFloat(a);
      const bn = parseFloat(b);
      const nn = parseInt(n);
      const xin = parseFloat(xi);

      if (isNaN(an) || isNaN(bn) || isNaN(nn) || nn < 2) {
        throw new Error('Entradas inválidas. n debe ser ≥ 2.');
      }

      const trap = trapezoidalRule(fExpr, an, bn, nn);
      const simp = simpsons13Rule(fExpr, an, bn, nn);
      const errors = truncationErrors(fExpr, an, bn, nn, xin);
      const h = (bn - an) / nn;

      // Build unified node table (same nodes, different coefficients)
      const nodeTable = trap.points.map((p, i) => {
        const trapCoeff = i === 0 || i === trap.points.length - 1 ? 1 : 2;
        const simpCoeff = i === 0 || i === simp.points.length - 1 ? 1 : i % 2 === 1 ? 4 : 2;
        return {
          i,
          x: p.x,
          fx: p.y,
          trapCoeff,
          simpCoeff,
          trapTerm: p.y * trapCoeff,
          simpTerm: p.y * simpCoeff,
        };
      });

      const trapSum = nodeTable.reduce((s, r) => s + r.trapTerm, 0);
      const simpSum = nodeTable.reduce((s, r) => s + r.simpTerm, 0);

      let trapTermsStr = '';
      let simpTermsStr = '';
      if (nn <= 8) {
        const tTerms = nodeTable.map(r => r.trapCoeff === 1 ? fmt(r.fx, 5) : `${r.trapCoeff}(${fmt(r.fx, 5)})`);
        trapTermsStr = tTerms.join(' + ');

        const sTerms = nodeTable.map(r => r.simpCoeff === 1 ? fmt(r.fx, 5) : `${r.simpCoeff}(${fmt(r.fx, 5)})`);
        simpTermsStr = sTerms.join(' + ');
      } else {
        trapTermsStr = `f(x_0) + 2f(x_1) + \\dots + f(x_{${nn}})`;
        simpTermsStr = `f(x_0) + 4f(x_1) + 2f(x_2) + \\dots + f(x_{${nn}})`;
      }

      // Analytical Resolution
      let analytical = null;
      try {
        const intExpr = nerdamer(`integrate(${fExpr}, x)`).text();
        if (!intExpr.includes('integrate(')) {
          const Fb = nerdamer(intExpr).evaluate({ x: bn }).text();
          const Fa = nerdamer(intExpr).evaluate({ x: an }).text();
          const exactVal = nerdamer(`${Fb} - (${Fa})`).evaluate().text();
          
          analytical = {
            success: true,
            intExpr: nerdamer(intExpr).toTeX(),
            Fb: nerdamer(Fb).toTeX(),
            Fa: nerdamer(Fa).toTeX(),
            exactVal: parseFloat(exactVal)
          };
        } else {
          analytical = { success: false };
        }
      } catch (err) {
        analytical = { success: false };
      }

      setResult({ trap, simp, errors, an, bn, nn, xin, fExpr, h, nodeTable, trapSum, simpSum, trapTermsStr, simpTermsStr, analytical });
    } catch (e) {
      setError(e.message);
    }
  }

  const comparison = result ? [
    { method: 'Trapecio', value: result.trap.result, error: result.errors.trapError },
    { method: 'Simpson 1/3', value: result.simp.result, error: result.errors.simpError },
  ] : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #10b981, #059669)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(16,185,129,0.3)',
        }}>
          <BarChart2 size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Integración Numérica
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Regla del Trapecio y Regla de Simpson 1/3 con análisis del error de truncamiento
          </p>
        </div>
      </div>

      {/* Tarjetas de fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Regla del Trapecio</div>
          <KI>{'I \\approx \\frac{h}{2}\\left[f(x_0) + 2\\sum_{i=1}^{n-1}f(x_i) + f(x_n)\\right]'}</KI>
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#64748b' }}>
            Error: <KI>{'E_T = -\\frac{(b-a)^3}{12n^2}f\'\'(\\xi)'}</KI>
          </div>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Regla de Simpson 1/3</div>
          <KI>{'I \\approx \\frac{h}{3}\\left[f(x_0) + 4\\sum_{\\text{impar}}f(x_i) + 2\\sum_{\\text{par}}f(x_i) + f(x_n)\\right]'}</KI>
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#64748b' }}>
            Error: <KI>{"E_S = -\\frac{(b-a)^5}{180n^4}f^{(4)}(\\xi)"}</KI>
          </div>
        </div>
      </div>

      {/* Entradas */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1/-1' }}>
            <label className="nm-label">Función f(x)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
              <MathInput id="ni-function" value={fExpr} onChange={setFExpr} placeholder="ej: (x^2 - 1)/(x + 2)" />
              <div style={{ 
                background: 'rgba(15, 23, 42, 0.4)', 
                border: '1px solid rgba(51, 65, 85, 0.4)', 
                borderRadius: 8, 
                padding: '12px 16px',
                minHeight: '44px',
                display: 'flex',
                alignItems: 'center',
                overflowX: 'auto'
              }}>
                {(() => {
                  try {
                    // Solo renderizamos si no está vacío y es parseable
                    if (!fExpr.trim()) return <span style={{color: '#64748b', fontSize: '0.85rem'}}>Vista previa...</span>;
                    const tex = nerdamer(fExpr).toTeX();
                    return <KI>{`f(x) = ${tex}`}</KI>;
                  } catch (e) {
                    return <span style={{color: '#ef4444', fontSize: '0.85rem'}}>Expresión incompleta...</span>;
                  }
                })()}
              </div>
            </div>
          </div>
          <div>
            <label className="nm-label">Límite inferior a</label>
            <input id="ni-a" className="nm-input" value={a} onChange={e => setA(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Límite superior b</label>
            <input id="ni-b" className="nm-input" value={b} onChange={e => setB(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">Segmentos n</label>
            <input id="ni-n" className="nm-input" value={n} onChange={e => setN(e.target.value)} placeholder="número par" />
          </div>
          <div>
            <label className="nm-label">ξ para el error (punto medio)</label>
            <input id="ni-xi" className="nm-input" value={xi} onChange={e => setXi(e.target.value)} placeholder="xi" />
          </div>
        </div>
        <div style={{ marginTop: 20, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button id="ni-compute" className="nm-btn nm-btn-primary" onClick={compute}>
            <Play size={16} /> Integrar
          </button>
          {result && (
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
              h = (b−a)/n = ({parseFloat(b)}−{parseFloat(a)})/{parseInt(n)} = <strong style={{ color: '#94a3b8' }}>{((parseFloat(b)-parseFloat(a))/parseInt(n)).toFixed(6)}</strong>
            </span>
          )}
        </div>
        {/* Syntax warning */}
        {detectSyntaxWarning(fExpr) && (
          <div className="nm-alert nm-alert-warning" style={{ marginTop: 14 }}>
            <Info size={14} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.82rem' }}>{detectSyntaxWarning(fExpr)}</span>
          </div>
        )}
        {error && <div className="nm-alert nm-alert-error" style={{ marginTop: 14 }}>{error}</div>}
      </div>

      {result && (
        <>
          {/* Resultados rápidos */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
            <div className="result-card">
              <div className="value" style={{ color: EMERALD }}>{fmt(result.trap.result, 8)}</div>
              <div className="label">Resultado Trapecio</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: VIOLET }}>{fmt(result.simp.result, 8)}</div>
              <div className="label">Resultado Simpson 1/3</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: AMBER }}>{fmtSci(result.errors.trapError)}</div>
              <div className="label">Error Trapecio Eᵀ</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: CYAN }}>{fmtSci(result.errors.simpError)}</div>
              <div className="label">Error Simpson Eₛ</div>
            </div>
          </div>

          {/* Tabla de nodos unificada */}
          <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 6, color: '#f1f5f9' }}>
              Tabla de nodos — h = {fmt(result.h, 6)}, n = {result.nn}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 14 }}>
              Coeficientes del Trapecio: 1, 2, 2, …, 2, 1 &nbsp;·&nbsp; Coeficientes de Simpson 1/3: 1, 4, 2, 4, …, 4, 1
            </div>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>i</th>
                  <th>xᵢ</th>
                  <th>f(xᵢ)</th>
                  <th style={{ color: EMERALD }}>cᵀ</th>
                  <th style={{ color: EMERALD }}>cᵀ · f(xᵢ)</th>
                  <th style={{ color: VIOLET }}>cₛ</th>
                  <th style={{ color: VIOLET }}>cₛ · f(xᵢ)</th>
                </tr>
              </thead>
              <tbody>
                {result.nodeTable.map(row => (
                  <tr key={row.i}>
                    <td>{row.i}</td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace' }}>{fmt(row.x, 6)}</td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', color: '#e2e8f0' }}>{fmt(row.fx, 8)}</td>
                    <td style={{ color: EMERALD, fontWeight: 600 }}>×{row.trapCoeff}</td>
                    <td style={{ color: EMERALD }}>{fmt(row.trapTerm, 8)}</td>
                    <td style={{ color: row.simpCoeff === 4 ? VIOLET : row.simpCoeff === 2 ? CYAN : '#f1f5f9', fontWeight: 600 }}>×{row.simpCoeff}</td>
                    <td style={{ color: row.simpCoeff === 4 ? VIOLET : row.simpCoeff === 2 ? CYAN : '#f1f5f9' }}>{fmt(row.simpTerm, 8)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid #334155', fontWeight: 700 }}>
                  <td colSpan={4} style={{ textAlign: 'right', color: '#94a3b8' }}>Σ =</td>
                  <td style={{ color: EMERALD }}>{fmt(result.trapSum, 8)}</td>
                  <td />
                  <td style={{ color: VIOLET }}>{fmt(result.simpSum, 8)}</td>
                </tr>
                <tr style={{ fontWeight: 700 }}>
                  <td colSpan={4} style={{ textAlign: 'right', color: '#94a3b8' }}>× h/2 ó h/3 =</td>
                  <td style={{ color: EMERALD, fontSize: '1.05rem' }}>{fmt(result.trap.result, 8)}</td>
                  <td />
                  <td style={{ color: VIOLET, fontSize: '1.05rem' }}>{fmt(result.simp.result, 8)}</td>
                </tr>
              </tbody>
            </table>

            {/* Fórmulas expandidas */}
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ padding: '16px 20px', borderRadius: 10, background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', overflowX: 'auto' }}>
                <div style={{ fontSize: '0.75rem', color: EMERALD, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Construcción de la Ecuación — Trapecio</div>
                <KI displayMode={true}>{`T = \\frac{${fmt(result.h, 4)}}{2} \\left[ ${result.trapTermsStr} \\right]`}</KI>
                <div style={{ marginTop: 8 }}>
                  <KI displayMode={true}>{`T = \\frac{${fmt(result.h, 4)}}{2} [ ${fmt(result.trapSum, 6)} ] = ${fmt(result.trap.result, 8)}`}</KI>
                </div>
              </div>
              <div style={{ padding: '16px 20px', borderRadius: 10, background: 'rgba(139,92,246,0.07)', border: '1px solid rgba(139,92,246,0.2)', overflowX: 'auto' }}>
                <div style={{ fontSize: '0.75rem', color: VIOLET, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Construcción de la Ecuación — Simpson 1/3</div>
                <KI displayMode={true}>{`S = \\frac{${fmt(result.h, 4)}}{3} \\left[ ${result.simpTermsStr} \\right]`}</KI>
                <div style={{ marginTop: 8 }}>
                  <KI displayMode={true}>{`S = \\frac{${fmt(result.h, 4)}}{3} [ ${fmt(result.simpSum, 6)} ] = ${fmt(result.simp.result, 8)}`}</KI>
                </div>
              </div>
            </div>
          </div>

          {/* Analytical Resolution Panel */}
          {result.analytical && (
            <div className="glass-card" style={{ padding: 24, marginTop: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
                Resolución Analítica Paso a Paso
              </div>
              
              {result.analytical.success ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>1. Calculamos la integral indefinida:</div>
                    <KI displayMode={true}>{`\\int (${nerdamer(result.fExpr).toTeX()}) \\, dx = ${result.analytical.intExpr} + C`}</KI>
                  </div>
                  <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>2. Evaluamos los límites de integración [a={result.an}, b={result.bn}] mediante la Regla de Barrow:</div>
                    <KI displayMode={true}>{`F(b) - F(a) = \\left[ ${result.analytical.intExpr} \\right]_{${result.an}}^{${result.bn}}`}</KI>
                    <KI displayMode={true}>{`F(${result.bn}) = ${result.analytical.Fb}`}</KI>
                    <KI displayMode={true}>{`F(${result.an}) = ${result.analytical.Fa}`}</KI>
                    <div style={{ marginTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 12 }}>
                      <KI displayMode={true}>{`\\text{Resultado Exacto} = ${result.analytical.Fb} - (${result.analytical.Fa}) = \\mathbf{${fmt(result.analytical.exactVal, 8)}}`}</KI>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="nm-alert nm-alert-warning">
                  <strong>Función sin primitiva elemental:</strong> La función ingresada (ej. <KI>{nerdamer(result.fExpr).toTeX()}</KI>) no tiene una integral que pueda expresarse simbólicamente mediante funciones elementales. Por lo tanto, no se puede resolver analíticamente y su valor real debe obtenerse mediante los métodos numéricos mostrados arriba.
                </div>
              )}
            </div>
          )}

          {/* Análisis del error con fórmulas paso a paso */}
          <div className="glass-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 16, color: '#f1f5f9' }}>
              Análisis del Error de Truncamiento en ξ = {result.xin}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* Trapecio error */}
              <div>
                <div style={{ fontSize: '0.78rem', color: EMERALD, fontWeight: 700, marginBottom: 10, textTransform: 'uppercase' }}>Trapecio</div>
                <KI>{'E_T = -\\dfrac{(b-a)\\,h^2}{12}\\,f\'\'(\\xi)'}</KI>
                <div style={{ marginTop: 10 }}>
                  <KI>{`E_T = -\\dfrac{(${fmt(result.bn-result.an,4)})(${fmt(result.h,4)})^2}{12}\\cdot f''(${result.xin})`}</KI>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="result-card" style={{ padding: '8px 14px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>f″(ξ)</div>
                    <div style={{ fontWeight: 700, color: '#e2e8f0' }}>{fmt(result.errors.f2xi, 6)}</div>
                    {result.errors.d2Expr && <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: 2 }}>via: {result.errors.d2Expr}</div>}
                  </div>
                  <div className="result-card" style={{ padding: '8px 14px', border: '1px solid rgba(245,158,11,0.3)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Eᵀ =</div>
                    <div style={{ fontWeight: 800, color: AMBER, fontSize: '1.1rem' }}>{fmtSci(result.errors.trapError)}</div>
                  </div>
                </div>
              </div>
              {/* Simpson error */}
              <div>
                <div style={{ fontSize: '0.78rem', color: VIOLET, fontWeight: 700, marginBottom: 10, textTransform: 'uppercase' }}>Simpson 1/3</div>
                <KI>{"E_S = -\\dfrac{(b-a)\\,h^4}{180}\\,f^{(4)}(\\xi)"}</KI>
                <div style={{ marginTop: 10 }}>
                  <KI>{`E_S = -\\dfrac{(${fmt(result.bn-result.an,4)})(${fmt(result.h,4)})^4}{180}\\cdot f^{(4)}(${result.xin})`}</KI>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="result-card" style={{ padding: '8px 14px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>f⁻⁴⟨(ξ)</div>
                    <div style={{ fontWeight: 700, color: '#e2e8f0' }}>{fmt(result.errors.f4xi, 6)}</div>
                    {result.errors.d4Expr && <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: 2 }}>via: {result.errors.d4Expr}</div>}
                  </div>
                  <div className="result-card" style={{ padding: '8px 14px', border: '1px solid rgba(6,182,212,0.3)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Eₛ =</div>
                    <div style={{ fontWeight: 800, color: CYAN, fontSize: '1.1rem' }}>{fmtSci(result.errors.simpError)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Área bajo la curva */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 20, color: '#f1f5f9' }}>
              Área Bajo la Curva — f(x) en [{result.an.toFixed(3)}, {result.bn.toFixed(3)}]
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={result.trap.points} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={VIOLET} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={VIOLET} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  formatter={(v) => [v?.toFixed(6), 'f(x)']}
                />
                <Area type="monotone" dataKey="y" stroke={VIOLET} fill="url(#areaGrad)" strokeWidth={2.5} name="f(x)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
