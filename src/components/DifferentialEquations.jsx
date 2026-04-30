import React, { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { Zap, Play } from 'lucide-react';
import { eulerMethod, rungeKutta4, fmt, fmtSci, evalFn } from '../mathUtils';
import { evaluate } from 'mathjs';
import { KI } from '../KaTeX';
import MathInput from './MathInput';
import nerdamer from 'nerdamer';
import 'nerdamer/Calculus';

const ROSE = '#f43f5e';
const CYAN = '#06b6d4';
const AMBER = '#f59e0b';
const EMERALD = '#10b981';
const VIOLET = '#8b5cf6';

export default function DifferentialEquations() {
  const [fExpr, setFExpr] = useState('x * exp(-cos(x)) + y * sin(x)');
  const [exactExpr, setExactExpr] = useState('exp(-cos(x)) * (x^2 / 2 + exp(1))');
  const [x0, setX0] = useState('0');
  const [y0, setY0] = useState('1');
  const [xEnd, setXEnd] = useState('pi');
  const [h, setH] = useState('pi/4');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('plot');

  function solve() {
    setError('');
    setResult(null);
    try {
      const x0n = evaluate(x0);
      const y0n = evaluate(y0);
      const xEndn = evaluate(xEnd);
      const hn = evaluate(h);

      if (isNaN(x0n) || isNaN(y0n) || isNaN(xEndn) || isNaN(hn) || hn <= 0 || xEndn <= x0n) {
        throw new Error('Entradas inválidas. Asegúrese de que h > 0 y x_final > x_0.');
      }
      if ((xEndn - x0n) / hn > 1000) {
        throw new Error('Demasiados pasos (> 1000). Aumente el valor de h.');
      }

      const eulerSteps = eulerMethod(fExpr, x0n, y0n, xEndn, hn);
      const rk4Steps = rungeKutta4(fExpr, x0n, y0n, xEndn, hn);

      // Attempt analytical resolution
      let autoExactExpr = exactExpr;
      let analyticalSteps = null;

      try {
        const safeF = fExpr.replace(/\bexp\s*\(/g, 'BaseExp^(').replace(/\be\b/g, 'BaseExp');
        const dFdy = nerdamer(`diff(${safeF}, y)`).text();
        const Px = nerdamer(`-(${dFdy})`).text();
        
        // Check linearity: Px should not contain y
        if (!nerdamer(Px).variables().includes('y')) {
          const Qx = nerdamer(safeF).sub('y', '0').text();
          const intPx = nerdamer(`integrate(${Px}, x)`).text();
          
          if (!intPx.includes('integrate(')) {
            const muX = `BaseExp^(${intPx})`;
            const RHS = nerdamer(`${muX} * (${Qx})`).text();
            
            const intRHS = nerdamer(`integrate(${RHS}, x)`).text();
            if (!intRHS.includes('integrate(')) {
               const muX0 = nerdamer(muX).sub('x', `(${x0n})`).text();
               const intRHS0 = nerdamer(intRHS).sub('x', `(${x0n})`).text();
               const C_val = nerdamer(`(${y0n}) * (${muX0}) - (${intRHS0})`).text();
               
               const y_specific = nerdamer(`(${intRHS} + ${C_val}) / (${muX})`).text();
               const final_y = y_specific.replace(/BaseExp/g, 'e');
               
               autoExactExpr = final_y;
               setExactExpr(final_y); // Update input field
               
               const toSafeTeX = (expr) => nerdamer(expr).toTeX().replace(/BaseExp/g, 'e');
               
               analyticalSteps = {
                 Px: toSafeTeX(Px),
                 Qx: toSafeTeX(Qx),
                 muX: toSafeTeX(muX),
                 intRHS: toSafeTeX(intRHS),
                 C_val: toSafeTeX(C_val),
                 final_y: toSafeTeX(y_specific)
               };
            }
          }
        }
      } catch (err) {
        // ignore error and proceed without auto analytical
      }

      let hasExact = false;
      try {
        if (autoExactExpr.trim() !== '') {
          evaluate(autoExactExpr, { x: x0n, e: Math.E });
          hasExact = true;
        }
      } catch (err) {
        hasExact = false;
      }

      // Add exact values to steps if available
      if (hasExact) {
        eulerSteps.forEach(s => {
          s.exact = evaluate(autoExactExpr, { x: s.x, e: Math.E });
          s.error = Math.abs(s.exact - s.y);
        });
        rk4Steps.forEach(s => {
          s.exact = evaluate(autoExactExpr, { x: s.x, e: Math.E });
          s.error = Math.abs(s.exact - s.y);
        });
      }

      const chartData = rk4Steps.map((rk, i) => ({
        x: rk.x,
        euler: eulerSteps[i]?.y ?? null,
        rk4: rk.y,
        exact: hasExact ? rk.exact : null,
      }));

      setResult({ eulerSteps, rk4Steps, chartData, hasExact, analyticalSteps, h: hn });
    } catch (e) {
      setError(e.message);
    }
  }

  const diffAtEnd = result
    ? Math.abs(result.rk4Steps.at(-1).y - result.eulerSteps.at(-1)?.y)
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #f43f5e, #e11d48)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(244,63,94,0.3)',
        }}>
          <Zap size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Ecuaciones Diferenciales
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Método de Euler y Runge-Kutta 4 — con tabla detallada de k₁, k₂, k₃, k₄
          </p>
        </div>
      </div>

      {/* Tarjetas de fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Método de Euler</div>
          <KI>{'y_{n+1} = y_n + h \\cdot f(x_n, y_n)'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 2, minWidth: 300 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Runge-Kutta 4 — Pendientes</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.85rem' }}>
            <KI>{'k_1 = f(x_n, y_n)'}</KI>
            {'   '}
            <KI>{'k_2 = f(x_n+\\frac{h}{2}, y_n+\\frac{h}{2}k_1)'}</KI>
            {'   '}
            <KI>{'k_3 = f(x_n+\\frac{h}{2}, y_n+\\frac{h}{2}k_2)'}</KI>
            {'   '}
            <KI>{'k_4 = f(x_n+h, y_n+hk_3)'}</KI>
          </div>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Actualización RK4</div>
          <KI>{'y_{n+1} = y_n + \\frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4)'}</KI>
        </div>
      </div>

      {/* Entradas */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1/-1', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label className="nm-label">EDO: dy/dx = f(x, y)</label>
              <MathInput
                id="ode-function"
                value={fExpr}
                onChange={setFExpr}
                placeholder="ej: x + y"
              />
              <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
                Usa las variables x e y.
              </div>
            </div>
            <div>
              <label className="nm-label" style={{ color: EMERALD }}>Solución analítica exacta y(x) (Opcional)</label>
              <MathInput
                id="ode-exact"
                value={exactExpr}
                onChange={setExactExpr}
                placeholder="ej: exp(x) - x - 1"
              />
              <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>
                Permite calcular errores reales vs numéricos.
              </div>
            </div>
          </div>
          <div>
            <label className="nm-label">x inicial x₀</label>
            <input id="ode-x0" className="nm-input" value={x0} onChange={e => setX0(e.target.value)} placeholder="Ej: 0, pi/2" />
          </div>
          <div>
            <label className="nm-label">Cond. inicial y(x₀) = y₀</label>
            <input id="ode-y0" className="nm-input" value={y0} onChange={e => setY0(e.target.value)} />
          </div>
          <div>
            <label className="nm-label">x final</label>
            <input id="ode-xend" className="nm-input" value={xEnd} onChange={e => setXEnd(e.target.value)} placeholder="Ej: pi" />
          </div>
          <div>
            <label className="nm-label">Paso h</label>
            <input id="ode-h" className="nm-input" value={h} onChange={e => setH(e.target.value)} placeholder="Ej: pi/4" />
          </div>
        </div>
        <div style={{ marginTop: 20 }}>
          <button id="ode-solve" className="nm-btn nm-btn-primary" onClick={solve}>
            <Play size={16} /> Resolver EDO
          </button>
        </div>
        {error && <div className="nm-alert nm-alert-error" style={{ marginTop: 14 }}>{error}</div>}
      </div>

      {result && (
        <>
          {/* Resumen */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
            <div className="result-card">
              <div className="value" style={{ color: ROSE }}>{fmt(result.eulerSteps.at(-1).y, 8)}</div>
              <div className="label">Euler y(x_final)</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: CYAN }}>{fmt(result.rk4Steps.at(-1).y, 8)}</div>
              <div className="label">RK4 y(x_final)</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: AMBER }}>{fmt(diffAtEnd, 8)}</div>
              <div className="label">|RK4 - Euler| en x_final</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: EMERALD }}>{result.rk4Steps.length}</div>
              <div className="label">Pasos totales</div>
            </div>
          </div>

          {/* Gráfica comparativa */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 20, color: '#f1f5f9' }}>
              Comparación de Soluciones Numéricas
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={result.chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="x" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(3)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  formatter={(v, n) => [v?.toFixed(8), n]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="euler"
                  stroke={ROSE}
                  dot={{ fill: ROSE, r: 3 }}
                  strokeWidth={2}
                  strokeDasharray="6 3"
                  name="Euler"
                />
                <Line
                  type="monotone"
                  dataKey="rk4"
                  stroke={CYAN}
                  dot={{ fill: CYAN, r: 3 }}
                  strokeWidth={2.5}
                  name="RK4"
                />
                {result.hasExact && (
                  <Line
                    type="monotone"
                    dataKey="exact"
                    stroke={EMERALD}
                    dot={false}
                    strokeWidth={2}
                    name="Valor Real Analítico"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Demostración Analítica */}
          {result.analyticalSteps && (
            <div className="glass-card" style={{ padding: 24, border: `1px solid rgba(16, 185, 129, 0.3)` }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: EMERALD }}>
                Demostración: Solución Analítica Paso a Paso (EDO Lineal 1er Orden)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>
                    1. Llevamos la EDO a la forma estándar y' + P(x)y = Q(x):
                  </div>
                  <KI displayMode={true}>{`P(x) = ${result.analyticalSteps.Px}`}</KI>
                  <KI displayMode={true}>{`Q(x) = ${result.analyticalSteps.Qx}`}</KI>
                </div>
                
                <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>
                    2. Calculamos el Factor Integrante mu(x):
                  </div>
                  <KI displayMode={true}>{`\\mu(x) = ${result.analyticalSteps.muX}`}</KI>
                </div>
                
                <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>
                    3. Integramos el lado derecho multiplicado por mu(x):
                  </div>
                  <KI displayMode={true}>{`\\int \\mu(x) Q(x) dx = ${result.analyticalSteps.intRHS}`}</KI>
                </div>
                
                <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>
                    4. Aplicamos la Condición Inicial $y(${x0}) = ${y0}$ para despejar $C$:
                  </div>
                  <KI displayMode={true}>{`C = y_0 \\mu(x_0) - \\left( \\int \\mu(x) Q(x) dx \\right)_{x=x_0}`}</KI>
                  <KI displayMode={true}>{`C = ${result.analyticalSteps.C_val}`}</KI>
                </div>
                
                <div style={{ padding: 16, background: 'rgba(16, 185, 129, 0.1)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.85rem', color: EMERALD, marginBottom: 8, fontWeight: 600 }}>
                    5. Solución Particular Final:
                  </div>
                  <KI displayMode={true}>{`y(x) = ${result.analyticalSteps.final_y}`}</KI>
                </div>
              </div>
            </div>
          )}

          {/* Pestañas */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`nm-tab ${activeTab === 'plot' ? 'active' : ''}`}
              onClick={() => setActiveTab('plot')}
              style={activeTab === 'plot' ? { background: `${CYAN}22`, color: CYAN, border: `1px solid ${CYAN}44` } : {}}
            >
              Tabla detallada RK4
            </button>
            <button
              className={`nm-tab ${activeTab === 'euler' ? 'active' : ''}`}
              onClick={() => setActiveTab('euler')}
              style={activeTab === 'euler' ? { background: `${ROSE}22`, color: ROSE, border: `1px solid ${ROSE}44` } : {}}
            >
              Tabla Euler
            </button>
          </div>

          {activeTab === 'plot' && (
            <>
              <div className="glass-card" style={{ padding: 20, marginBottom: 20, border: '1px solid rgba(6, 182, 212, 0.3)' }}>
                <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
                  Demostración: Primera y Segunda Iteración (Runge-Kutta 4)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {result.rk4Steps.slice(0, 2).map((step, i) => {
                    const next = result.rk4Steps[i + 1];
                    if (!next) return null;
                    return (
                      <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 8 }}>
                        <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Iteración n = {i}</div>
                        <KI displayMode={true}>{`x_{${i}} = ${fmt(step.x, 6)} \\quad \\text{;} \\quad y_{${i}} = ${fmt(step.y, 6)}`}</KI>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12, margin: '16px 0' }}>
                          <div style={{ padding: 8, background: 'rgba(6, 182, 212, 0.05)', borderRadius: 6 }}><KI displayMode={true}>{`k_1 = f(x_{${i}}, y_{${i}}) = ${fmt(step.k1, 6)}`}</KI></div>
                          <div style={{ padding: 8, background: 'rgba(6, 182, 212, 0.05)', borderRadius: 6 }}><KI displayMode={true}>{`k_2 = f(x_{${i}} + \\frac{h}{2}, y_{${i}} + \\frac{h}{2}k_1) = ${fmt(step.k2, 6)}`}</KI></div>
                          <div style={{ padding: 8, background: 'rgba(6, 182, 212, 0.05)', borderRadius: 6 }}><KI displayMode={true}>{`k_3 = f(x_{${i}} + \\frac{h}{2}, y_{${i}} + \\frac{h}{2}k_2) = ${fmt(step.k3, 6)}`}</KI></div>
                          <div style={{ padding: 8, background: 'rgba(6, 182, 212, 0.05)', borderRadius: 6 }}><KI displayMode={true}>{`k_4 = f(x_{${i}} + h, y_{${i}} + h k_3) = ${fmt(step.k4, 6)}`}</KI></div>
                        </div>
                        <KI displayMode={true}>{`y_{${i+1}} = y_{${i}} + \\frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4)`}</KI>
                        <div style={{ marginTop: 8 }}>
                          <KI displayMode={true}>{`y_{${i+1}} = ${fmt(step.y, 6)} + \\frac{${fmt(result.h, 6)}}{6}(${fmt(step.k1, 6)} + 2(${fmt(step.k2, 6)}) + 2(${fmt(step.k3, 6)}) + ${fmt(step.k4, 6)}) = \\mathbf{${fmt(next.y, 6)}}`}</KI>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 14, color: '#f1f5f9' }}>
                Runge-Kutta 4 — Tabla completa k₁, k₂, k₃, k₄
              </div>
              <table className="nm-table">
                <thead>
                  <tr>
                    <th>n</th>
                    <th>xₙ</th>
                    <th>yₙ (RK4)</th>
                    {result.hasExact && <th style={{ color: EMERALD }}>y(x) Real</th>}
                    {result.hasExact && <th style={{ color: ROSE }}>Error Absoluto</th>}
                    <th style={{ color: '#6ee7b7' }}>k₁</th>
                    <th style={{ color: '#67e8f9' }}>k₂</th>
                    <th style={{ color: '#a78bfa' }}>k₃</th>
                    <th style={{ color: '#fca5a5' }}>k₄</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rk4Steps.map((row, i) => (
                    <tr key={i}>
                      <td>{i}</td>
                      <td>{fmt(row.x, 6)}</td>
                      <td style={{ color: CYAN, fontWeight: 600 }}>{fmt(row.y, 8)}</td>
                      {result.hasExact && <td style={{ color: EMERALD }}>{fmt(row.exact, 8)}</td>}
                      {result.hasExact && <td style={{ color: ROSE }}>{fmtSci(row.error)}</td>}
                      <td style={{ color: EMERALD }}>{fmt(row.k1, 8)}</td>
                      <td style={{ color: CYAN }}>{fmt(row.k2, 8)}</td>
                      <td style={{ color: VIOLET }}>{fmt(row.k3, 8)}</td>
                      <td style={{ color: ROSE }}>{fmt(row.k4, 8)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

          {activeTab === 'euler' && (
            <>
              <div className="glass-card" style={{ padding: 20, marginBottom: 20, border: '1px solid rgba(244, 63, 94, 0.3)' }}>
                <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
                  Demostración: Primera y Segunda Iteración (Euler)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {result.eulerSteps.slice(0, 2).map((step, i) => {
                    const next = result.eulerSteps[i + 1];
                    if (!next) return null;
                    return (
                      <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 8 }}>
                        <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Iteración n = {i}</div>
                        <KI displayMode={true}>{`x_{${i}} = ${fmt(step.x, 6)} \\quad \\text{;} \\quad y_{${i}} = ${fmt(step.y, 6)}`}</KI>
                        <div style={{ margin: '12px 0' }}>
                          <KI displayMode={true}>{`f(x_{${i}}, y_{${i}}) = ${fmt(step.fy, 6)}`}</KI>
                        </div>
                        <KI displayMode={true}>{`y_{${i+1}} = y_{${i}} + h \\cdot f(x_{${i}}, y_{${i}})`}</KI>
                        <div style={{ marginTop: 8 }}>
                          <KI displayMode={true}>{`y_{${i+1}} = ${fmt(step.y, 6)} + (${fmt(result.h, 6)}) \\cdot (${fmt(step.fy, 6)}) = \\mathbf{${fmt(next.y, 6)}}`}</KI>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 14, color: '#f1f5f9' }}>
                Método de Euler — Tabla paso a paso
              </div>
              <table className="nm-table">
                <thead>
                  <tr>
                    <th>n</th>
                    <th>xₙ</th>
                    <th>yₙ (Euler)</th>
                    {result.hasExact && <th style={{ color: EMERALD }}>y(x) Real</th>}
                    {result.hasExact && <th style={{ color: ROSE }}>Error Absoluto</th>}
                    <th>f(xₙ, yₙ)</th>
                    <th>yₙ₊₁ = yₙ + h·f</th>
                  </tr>
                </thead>
                <tbody>
                  {result.eulerSteps.map((row, i) => {
                    const next = result.eulerSteps[i + 1];
                    return (
                      <tr key={i}>
                        <td>{i}</td>
                        <td>{fmt(row.x, 6)}</td>
                        <td style={{ color: ROSE, fontWeight: 600 }}>{fmt(row.y, 8)}</td>
                        {result.hasExact && <td style={{ color: EMERALD }}>{fmt(row.exact, 8)}</td>}
                        {result.hasExact && <td style={{ color: ROSE }}>{fmtSci(row.error)}</td>}
                        <td>{fmt(row.fy, 8)}</td>
                        <td style={{ color: next ? AMBER : '#475569' }}>
                          {next ? fmt(next.y, 8) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
