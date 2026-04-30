import React, { useState, useCallback } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { Activity, Plus, Trash2, Play, HelpCircle, CheckCircle2 } from 'lucide-react';
import { lagrangeInterpolate, centralFiniteDiff, fmt, interpolationErrorAnalysis, finiteDiffErrorAnalysis, fmtSci, evalFn } from '../mathUtils';
import { KI, KB } from '../KaTeX';
import MathInput from './MathInput';

const ACCENT = '#06b6d4';
const VIOLET = '#8b5cf6';
const EMERALD = '#10b981';
const AMBER = '#f59e0b';

export default function Interpolation() {
  const [nodes, setNodes] = useState([
    { x: '0', y: '2' },
    { x: '1', y: '6' },
    { x: '2', y: 'k' },
    { x: '3', y: '12' },
    { x: '4', y: '16' },
  ]);
  const [unknownIdx, setUnknownIdx] = useState(2); // index of the node with unknown y (k)
  const [evalX, setEvalX] = useState('2');
  const [diffX, setDiffX] = useState('2');
  const [diffH, setDiffH] = useState('');
  const [fExpr, setFExpr] = useState(''); // Optional, for theoretical error
  const [xi, setXi] = useState('1.5'); // Xi for local error
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const kMode = unknownIdx !== null;

  function addNode() {
    setNodes([...nodes, { x: '', y: '' }]);
  }
  function removeNode(i) {
    setNodes(nodes.filter((_, idx) => idx !== i));
  }
  function updateNode(i, field, val) {
    const updated = [...nodes];
    updated[i] = { ...updated[i], [field]: val };
    setNodes(updated);
  }

  const compute = useCallback(() => {
    setError('');
    setResult(null);
    try {
      // Separate known nodes from the unknown one
      const knownNodes = nodes
        .filter((_, i) => i !== unknownIdx)
        .map(n => ({ x: parseFloat(n.x), y: parseFloat(n.y) }))
        .filter(n => isFinite(n.x) && isFinite(n.y))
        .sort((a, b) => a.x - b.x);

      if (knownNodes.length < 2) throw new Error('Se necesitan al menos 2 nodos conocidos.');

      const poly = lagrangeInterpolate(knownNodes);

      // If k-mode: evaluate at the unknown node's x to find k
      let kValue = null;
      let kX = null;
      let kBasisInfo = [];
      if (kMode && unknownIdx !== null) {
        kX = parseFloat(nodes[unknownIdx].x);
        if (!isFinite(kX)) throw new Error('El nodo marcado como desconocido debe tener un valor x válido.');
        kValue = poly(kX);
        // Basis values at kX
        kBasisInfo = knownNodes.map((node, i) => {
          let Li = 1;
          let numStr = [];
          let denStr = [];
          for (let j = 0; j < knownNodes.length; j++) {
            if (j !== i) {
              Li *= (kX - knownNodes[j].x) / (node.x - knownNodes[j].x);
              numStr.push(`(${fmt(kX, 4)} - ${fmt(knownNodes[j].x, 4)})`);
              denStr.push(`(${fmt(node.x, 4)} - ${fmt(knownNodes[j].x, 4)})`);
            }
          }
          return {
            i,
            xi: node.x,
            yi: node.y,
            Li: +Li.toFixed(6),
            term: +(Li * node.y).toFixed(6),
            numTex: numStr.length > 0 ? numStr.join(' \\cdot ') : '1',
            denTex: denStr.length > 0 ? denStr.join(' \\cdot ') : '1'
          };
        });
      }

      // For the full interpolation evaluation (use all nodes if k is found)
      const allNodes = kMode && kValue !== null
        ? [...knownNodes, { x: kX, y: kValue }].sort((a, b) => a.x - b.x)
        : knownNodes;
      const fullPoly = lagrangeInterpolate(allNodes);

      const evalXn = parseFloat(evalX);
      const diffXn = parseFloat(diffX);
      const hVal = diffH.trim() !== '' ? parseFloat(diffH) : null;
      const evalResult = fullPoly(evalXn);
      const { derivative, h: hDiff, pPlus, pMinus, xPlus, xMinus } = centralFiniteDiff(allNodes, diffXn, hVal);
      const h = hDiff;

      // Plot data
      const xMin = allNodes[0].x;
      const xMax = allNodes[allNodes.length - 1].x;
      const span = xMax - xMin;
      const plotPoints = [];
      for (let i = 0; i <= 400; i++) {
        const xi = xMin - span * 0.15 + (i / 400) * (span * 1.3);
        plotPoints.push({ x: +xi.toFixed(4), y: +fullPoly(xi).toFixed(6) });
      }

      // Basis info at evalXn (using all nodes)
      const basisInfo = allNodes.map((node, i) => {
        let Li = 1;
        for (let j = 0; j < allNodes.length; j++) {
          if (j !== i) Li *= (evalXn - allNodes[j].x) / (node.x - allNodes[j].x);
        }
        return { i, xi: node.x, yi: node.y, Li: +Li.toFixed(6), term: +(Li * node.y).toFixed(6) };
      });

      // Error Analysis (Optional)
      let lagrangeError = null;
      let diffError = null;

      if (fExpr.trim() !== '') {
        try {
          const xin = parseFloat(xi);
          if (!isFinite(xin)) throw new Error("El valor de ξ debe ser un número válido.");

          lagrangeError = interpolationErrorAnalysis(fExpr, allNodes, evalXn, xin, xMin, xMax);
          diffError = finiteDiffErrorAnalysis(fExpr, hVal !== null ? hVal : h, xin, xMin, xMax);
        } catch (err) {
          lagrangeError = { error: err.message };
        }
      }

      const exactPolyDerivative = fullPoly.polyDerivativeExpr
        ? evalFn(fullPoly.polyDerivativeExpr, diffXn)
        : null;

      setResult({
        knownNodes, allNodes, poly: fullPoly,
        evalXn, evalResult, derivative, h, plotPoints, basisInfo, diffXn,
        kValue, kX, kBasisInfo,
        lagrangeError, diffError, xin: parseFloat(xi),
        pPlus, pMinus, xPlus, xMinus, exactPolyDerivative,
      });
    } catch (e) {
      setError(e.message);
    }
  }, [nodes, unknownIdx, evalX, diffX, diffH, kMode]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(6,182,212,0.3)',
        }}>
          <Activity size={22} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Interpolación y Diferenciación
          </h1>
          <p style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Polinomio de Lagrange e interpolación y diferencia central finita
          </p>
        </div>
      </div>

      {/* Fórmulas */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 260 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Polinomio de Lagrange</div>
          <KI>{'P(x) = \\sum_{i=0}^{n} y_i \\prod_{j \\neq i} \\frac{x - x_j}{x_i - x_j}'}</KI>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', flex: 1, minWidth: 260 }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Diferencia Finita Central</div>
          <KI>{"f'(x) \\approx \\frac{P(x+h) - P(x-h)}{2h}"}</KI>
        </div>
      </div>

      {/* Tabla de nodos */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#f1f5f9' }}>
            Nodos de interpolación
          </div>
          <button className="nm-btn nm-btn-secondary" style={{ padding: '7px 14px' }} onClick={addNode}>
            <Plus size={14} /> Agregar nodo
          </button>
        </div>
        <div className="nm-alert nm-alert-info" style={{ marginBottom: 14, padding: '8px 14px' }}>
          <HelpCircle size={13} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.78rem' }}>
            Marcá <strong>un nodo como desconocido (k)</strong> con el botón <strong style={{ color: '#f59e0b' }}>?</strong> para que el sistema lo calcule automáticamente usando Lagrange sobre los demás nodos. Dejá el campo y con cualquier valor (se ignorará).
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr auto auto', gap: '8px 10px', alignItems: 'center' }}>
          <div style={{ color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>#</div>
          <div style={{ color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>x</div>
          <div style={{ color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>y (o k)</div>
          <div style={{ color: '#475569', fontSize: '0.75rem', fontWeight: 600, textAlign: 'center' }}>?</div>
          <div />
          {nodes.map((node, i) => {
            const isUnknown = unknownIdx === i;
            return (
              <React.Fragment key={i}>
                <div className="num-chip" style={isUnknown ? { background: '#f59e0b22', color: '#f59e0b', border: '1px solid #f59e0b44' } : {}}>{i}</div>
                <input
                  className="nm-input"
                  value={node.x}
                  onChange={e => updateNode(i, 'x', e.target.value)}
                  placeholder="x"
                />
                <input
                  className="nm-input"
                  value={isUnknown ? 'k  (desconocido)' : node.y}
                  onChange={e => !isUnknown && updateNode(i, 'y', e.target.value)}
                  placeholder="y"
                  readOnly={isUnknown}
                  style={isUnknown ? { color: '#f59e0b', background: 'rgba(245,158,11,0.08)', fontStyle: 'italic' } : {}}
                />
                <button
                  title={isUnknown ? 'Quitar desconocido' : 'Marcar como k desconocido'}
                  onClick={() => setUnknownIdx(isUnknown ? null : i)}
                  style={{
                    width: 32, height: 32, borderRadius: 8, border: 'none', cursor: 'pointer',
                    background: isUnknown ? '#f59e0b' : 'rgba(245,158,11,0.15)',
                    color: isUnknown ? '#fff' : '#f59e0b',
                    fontWeight: 800, fontSize: '0.85rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}
                >k</button>
                <button
                  className="nm-btn nm-btn-danger"
                  style={{ padding: '8px 10px' }}
                  onClick={() => { removeNode(i); if (unknownIdx === i) setUnknownIdx(null); }}
                >
                  <Trash2 size={13} />
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="nm-divider" />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div>
            <label className="nm-label">Evaluar P(x) en x =</label>
            <input id="interp-evalx" className="nm-input" value={evalX} onChange={e => setEvalX(e.target.value)} placeholder="valor de x" />
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
              Punto donde calcular P(x) (opcional)
            </div>
          </div>

          <div>
            <label className="nm-label">Derivada f′ en x =</label>
            <input id="interp-diffx" className="nm-input" value={diffX} onChange={e => setDiffX(e.target.value)} placeholder="valor de x" />
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
              Diferencia Finita Central
            </div>
          </div>

          <div>
            <label className="nm-label">Paso h (vacío = automático)</label>
            <input id="interp-h" className="nm-input" value={diffH} onChange={e => setDiffH(e.target.value)} placeholder="auto" />
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
              Tamaño de paso para f'(x)
            </div>
          </div>

          <div style={{ gridColumn: '1 / -1', marginTop: 8, padding: 16, background: 'rgba(99,102,241,0.05)', borderRadius: 10, border: '1px solid rgba(99,102,241,0.15)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#6366f1', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>▸</span> Análisis de Error Teórico (Opcional)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
              <div>
                <label className="nm-label" style={{ color: '#94a3b8' }}>Función f(x)</label>
                <MathInput value={fExpr} onChange={setFExpr} placeholder="Ej: sin(x)" />
                <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
                  Necesaria para derivar y calcular el error teórico.
                </div>
              </div>
              <div>
                <label className="nm-label" style={{ color: '#94a3b8' }}>Valor de ξ (para error local)</label>
                <input className="nm-input" value={xi} onChange={e => setXi(e.target.value)} placeholder="xi" />
              </div>
            </div>
          </div>
        </div>


        <button id="interp-compute" className="nm-btn nm-btn-primary" onClick={compute}>
          <Play size={16} /> Calcular
        </button>
        {error && (
          <div className="nm-alert nm-alert-error" style={{ marginTop: 14 }}>
            {error}
          </div>
        )}
      </div>

      {result && (
        <>
          {/* k result panel */}
          {result.kValue !== null && (
            <div className="glass-card" style={{
              padding: 24,
              border: '1px solid rgba(245,158,11,0.35)',
              boxShadow: '0 0 30px rgba(245,158,11,0.08)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <CheckCircle2 size={20} color={AMBER} />
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f1f5f9' }}>
                  Valor de k hallado por interpolación de Lagrange en x = {result.kX}
                </div>
              </div>

              {/* Step-by-step basis at kX */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 10 }}>
                  Se construye P_{result.knownNodes.length - 1}(x) con los {result.knownNodes.length} nodos conocidos y se evalúa en x = {result.kX}:
                </div>
                <KI>{`P_{${result.knownNodes.length - 1}}(${result.kX}) = \\sum_{i=0}^{${result.knownNodes.length - 1}} y_i \\cdot L_i(${result.kX})`}</KI>
              </div>

              <details style={{ marginBottom: 16 }}>
                <summary style={{
                  cursor: 'pointer', fontSize: '0.85rem', color: '#94a3b8',
                  fontWeight: 600, userSelect: 'none', listStyle: 'none',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: 6,
                    background: 'rgba(245,158,11,0.15)', color: '#f59e0b',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 800,
                  }}>▸</span>
                  Ver paso a paso del cálculo numérico de k
                </summary>
                
                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {result.kBasisInfo.map(row => (
                    <div key={row.i} style={{ background: 'rgba(15, 23, 42, 0.4)', padding: 14, borderRadius: 8, border: '1px solid rgba(51, 65, 85, 0.4)', overflowX: 'auto' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 6, textTransform: 'uppercase', fontWeight: 700 }}>
                        Término i = {row.i}
                      </div>
                      <KI displayMode={true}>{`L_{${row.i}}(${result.kX}) = \\frac{${row.numTex}}{${row.denTex}} = ${fmt(row.Li, 6)}`}</KI>
                      <div style={{ marginTop: 8 }}>
                        <KI displayMode={true}>{`y_{${row.i}} \\cdot L_{${row.i}}(${result.kX}) = ${fmt(row.yi, 4)} \\cdot (${fmt(row.Li, 6)}) = ${fmt(row.term, 6)}`}</KI>
                      </div>
                    </div>
                  ))}
                  <div style={{ background: 'rgba(245,158,11,0.1)', padding: 14, borderRadius: 8, border: '1px solid rgba(245,158,11,0.2)', overflowX: 'auto' }}>
                    <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginBottom: 6, textTransform: 'uppercase', fontWeight: 700 }}>
                      Suma Final
                    </div>
                    <KI displayMode={true}>{`k = \\sum y_i \\cdot L_i(${result.kX}) = ${fmt(result.kValue, 6)}`}</KI>
                  </div>
                </div>
              </details>

              <div style={{ overflowX: 'auto', marginBottom: 16 }}>
                <table className="nm-table">
                  <thead>
                    <tr>
                      <th>i</th><th>xᵢ</th><th>yᵢ</th>
                      <th>Lᵢ({result.kX})</th>
                      <th>yᵢ · Lᵢ({result.kX})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.kBasisInfo.map(row => (
                      <tr key={row.i}>
                        <td>{row.i}</td>
                        <td>{fmt(row.xi, 4)}</td>
                        <td style={{ color: '#06b6d4' }}>{fmt(row.yi, 6)}</td>
                        <td style={{ color: '#06b6d4' }}>{fmt(row.Li, 6)}</td>
                        <td style={{ color: '#8b5cf6' }}>{fmt(row.term, 6)}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: '1px solid #334155' }}>
                      <td colSpan={4} style={{ textAlign: 'right', color: '#94a3b8', fontWeight: 600 }}>k = P({result.kX}) =</td>
                      <td style={{ color: '#f59e0b', fontWeight: 800, fontSize: '1.1rem' }}>{fmt(result.kValue, 6)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <div className="result-card" style={{ padding: '10px 24px', border: '1px solid rgba(245,158,11,0.4)' }}>
                  <div className="value" style={{ color: AMBER, fontSize: '2rem' }}>{fmt(result.kValue, 4)}</div>
                  <div className="label">k = P({result.kX})</div>
                </div>
                <div className="result-card" style={{ padding: '10px 20px' }}>
                  <div className="value" style={{ color: EMERALD }}>{result.knownNodes.length}</div>
                  <div className="label">Nodos usados</div>
                </div>
                <div className="result-card" style={{ padding: '10px 20px' }}>
                  <div className="value" style={{ color: '#8b5cf6' }}>{result.knownNodes.length - 1}</div>
                  <div className="label">Grado del polinomio</div>
                </div>
              </div>
            </div>
          )}

          {/* Resumen de resultados */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
            <div className="result-card">
              <div className="value" style={{ color: ACCENT }}>{fmt(result.evalResult, 6)}</div>
              <div className="label">P({result.evalXn})</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: VIOLET }}>{fmt(result.derivative, 6)}</div>
              <div className="label">f′({result.diffXn})</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: EMERALD }}>{result.allNodes.length}</div>
              <div className="label">Nodos totales</div>
            </div>
            <div className="result-card">
              <div className="value" style={{ color: AMBER }}>{fmt(result.h, 4)}</div>
              <div className="label">Paso h utilizado</div>
            </div>
          </div>

          {/* Pasos de Diferencia Finita */}
          {result.derivative !== undefined && isFinite(result.derivative) && (
            <div className="glass-card" style={{ padding: 32, border: '1px solid rgba(139, 92, 246, 0.3)', background: '#111827' }}>
              <div style={{ fontWeight: 400, fontSize: '1.25rem', marginBottom: 20, color: '#e2e8f0', borderBottom: '1px solid #334155', paddingBottom: 16 }}>
                Parte b) — f'({result.diffXn}) por diferencias finitas centrales
              </div>
              
              <div style={{ fontSize: '1.05rem', color: '#e2e8f0', marginBottom: 16 }}>
                La fórmula de diferencia central es:
              </div>
              
              <div style={{ marginBottom: 32 }}>
                <KI displayMode={true}>{`f'(x) \\approx \\frac{f(x+h) - f(x-h)}{2h}`}</KI>
              </div>

              <div style={{ fontSize: '1.05rem', color: '#e2e8f0', marginBottom: 24, lineHeight: 1.6 }}>
                Como <KI>{`x = ${result.diffXn}`}</KI> no es un nodo de la tabla, tomamos <KI>{`h = ${fmt(result.h, 4)}`}</KI> usando los nodos más cercanos <KI>{`x = ${fmt(result.xMinus, 4)}`}</KI> y <KI>{`x = ${fmt(result.xPlus, 4)}`}</KI>:
              </div>

              <div style={{ marginBottom: 40 }}>
                <KI displayMode={true}>{`f'(${result.diffXn}) \\approx \\frac{p(${fmt(result.xPlus, 4)}) - p(${fmt(result.xMinus, 4)})}{2 \\times ${fmt(result.h, 4)}} = \\frac{${fmt(result.pPlus, 6)} - (${fmt(result.pMinus, 6)})}{${fmt(2 * result.h, 4)}} = \\fbox{${fmt(result.derivative, 6)}}`}</KI>
              </div>

              {result.exactPolyDerivative !== null && (
                <>
                  <div style={{ fontSize: '1.05rem', color: '#e2e8f0', marginBottom: 16 }}>
                    Verificación con la derivada exacta:
                  </div>
                  <div style={{ marginBottom: 32 }}>
                    <KI displayMode={true}>{`p'(x) = ${result.poly.polyDerivativeTex} \\quad \\Rightarrow \\quad p'(${result.diffXn}) \\approx ${fmt(result.exactPolyDerivative, 6)}`}</KI>
                  </div>
                  <div style={{ fontSize: '1.05rem', color: '#e2e8f0', lineHeight: 1.6 }}>
                    El error de la aproximación es <KI>{`|${fmt(result.derivative, 6)} - ${fmt(result.exactPolyDerivative, 6)}| \\approx ${fmt(Math.abs(result.derivative - result.exactPolyDerivative), 6)}`}</KI>, lo cual es esperable para diferencias centrales de orden <KI>{`\\mathcal{O}(h^2)`}</KI> con <KI>{`h = ${fmt(result.h, 4)}`}</KI>.
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tabla de bases */}
          <div className="glass-card" style={{ padding: 20, overflowX: 'auto' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 14, color: '#f1f5f9' }}>
              Bases de Lagrange en x = {result.evalXn}
            </div>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>i</th>
                  <th>xᵢ</th>
                  <th>yᵢ</th>
                  <th>Lᵢ(x)</th>
                  <th>yᵢ · Lᵢ(x)</th>
                </tr>
              </thead>
              <tbody>
                {result.basisInfo.map(row => (
                  <tr key={row.i}>
                    <td>{row.i}</td>
                    <td>{fmt(row.xi, 4)}</td>
                    <td>{fmt(row.yi, 6)}</td>
                    <td style={{ color: ACCENT }}>{fmt(row.Li, 6)}</td>
                    <td style={{ color: VIOLET }}>{fmt(row.term, 6)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '1px solid #334155' }}>
                  <td colSpan={4} style={{ textAlign: 'right', color: '#94a3b8', fontWeight: 600 }}>P({result.evalXn}) =</td>
                  <td style={{ color: ACCENT, fontWeight: 700 }}>{fmt(result.evalResult, 6)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Análisis de Error */}
          {result.lagrangeError && !result.lagrangeError.error && (
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16, color: '#f1f5f9' }}>
                Análisis de Error Teórico en ξ = {result.xin}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {/* Error de Lagrange */}
                <div style={{ background: 'rgba(15, 23, 42, 0.4)', borderRadius: 12, padding: 20, border: '1px solid rgba(51, 65, 85, 0.4)' }}>
                  <div style={{ fontSize: '0.8rem', color: '#06b6d4', fontWeight: 700, marginBottom: 12, textTransform: 'uppercase' }}>Error del Polinomio de Lagrange</div>

                  <KI>{`E_${result.lagrangeError.n}(x) = \\frac{f^{(${result.lagrangeError.n + 1})}(\\xi)}{(${result.lagrangeError.n + 1})!} \\prod_{i=0}^{${result.lagrangeError.n}} (x - x_i)`}</KI>

                  <div style={{ marginTop: 12, marginBottom: 12, fontSize: '0.8rem', color: '#94a3b8' }}>
                    Derivada de orden {result.lagrangeError.n + 1}: <br />
                    <KI>{`f^{(${result.lagrangeError.n + 1})}(x) = ${result.lagrangeError.dTex}`}</KI>
                  </div>

                  <div style={{ display: 'grid', gap: 10 }}>
                    <div className="result-card" style={{ padding: '10px 16px', border: '1px solid rgba(6, 182, 212, 0.3)' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Error Local en x = {result.evalXn}</div>
                      <div style={{ fontWeight: 800, color: '#06b6d4', fontSize: '1.2rem' }}>{fmtSci(Math.abs(result.lagrangeError.localError))}</div>
                    </div>

                    <div className="result-card" style={{ padding: '10px 16px', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Cota de Error Global en el intervalo</div>
                      <div style={{ fontWeight: 800, color: '#8b5cf6', fontSize: '1.2rem' }}>≤ {fmtSci(result.lagrangeError.globalBound)}</div>
                    </div>
                  </div>
                </div>

                {/* Error de Diferencia Finita */}
                {result.diffError && (
                  <div style={{ background: 'rgba(15, 23, 42, 0.4)', borderRadius: 12, padding: 20, border: '1px solid rgba(51, 65, 85, 0.4)' }}>
                    <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 700, marginBottom: 12, textTransform: 'uppercase' }}>Error de Diferencia Finita Central</div>

                    <KI>{`E_{diff} = -\\frac{h^2}{6} f'''(\\xi)`}</KI>

                    <div style={{ marginTop: 12, marginBottom: 12, fontSize: '0.8rem', color: '#94a3b8' }}>
                      Derivada tercera: <br />
                      <KI>{`f'''(x) = ${result.diffError.dTex}`}</KI>
                    </div>

                    <div style={{ display: 'grid', gap: 10 }}>
                      <div className="result-card" style={{ padding: '10px 16px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Error Local (h={fmt(result.h, 4)})</div>
                        <div style={{ fontWeight: 800, color: '#10b981', fontSize: '1.2rem' }}>{fmtSci(Math.abs(result.diffError.localError))}</div>
                      </div>

                      <div className="result-card" style={{ padding: '10px 16px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Cota de Error Global en el intervalo</div>
                        <div style={{ fontWeight: 800, color: '#f59e0b', fontSize: '1.2rem' }}>≤ {fmtSci(result.diffError.globalBound)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {result.lagrangeError && result.lagrangeError.error && (
            <div className="nm-alert nm-alert-warning" style={{ marginTop: 14 }}>
              <strong>Aviso de Error:</strong> {result.lagrangeError.error}
            </div>
          )}

          {/* Polinomio Resultante */}
          {result.poly.expandedTex && (
            <div className="glass-card" style={{ padding: 24, marginBottom: 24, border: '1px solid rgba(6, 182, 212, 0.3)', background: 'rgba(6, 182, 212, 0.05)' }}>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 16, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: '#06b6d4' }}>✨</span> Polinomio Interpolante de Lagrange
              </div>

              <details style={{ marginBottom: 16 }}>
                <summary style={{
                  cursor: 'pointer', fontSize: '0.85rem', color: '#94a3b8',
                  fontWeight: 600, userSelect: 'none', listStyle: 'none',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: 6,
                    background: 'rgba(6,182,212,0.15)', color: '#06b6d4',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 800,
                  }}>▸</span>
                  Ver paso a paso de la obtención del polinomio
                </summary>

                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {result.poly.stepByStep && result.poly.stepByStep.map(step => (
                    <div key={step.i} style={{ background: 'rgba(15, 23, 42, 0.4)', padding: 16, borderRadius: 10, border: '1px solid rgba(51, 65, 85, 0.4)', overflowX: 'auto' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 8, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                        Término i = {step.i} (x = {step.xi}, y = {step.yi})
                      </div>
                      <KI displayMode={true}>{step.LiTex}</KI>
                      <div style={{ marginTop: 8 }}>
                        <KI displayMode={true}>{`y_{${step.i}} \\cdot L_{${step.i}}(x) = ${step.termTex}`}</KI>
                      </div>
                    </div>
                  ))}
                  <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: 16, borderRadius: 10, border: '1px solid rgba(51, 65, 85, 0.4)', overflowX: 'auto' }}>
                    <div style={{ fontSize: '0.75rem', color: '#06b6d4', marginBottom: 8, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                      Suma y Simplificación
                    </div>
                    <KI displayMode={true}>{`P(x) = \\sum_{i=0}^{${result.poly.stepByStep?.length - 1}} y_i \\cdot L_i(x)`}</KI>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 12 }}>Al sumar y expandir todos los términos, se obtiene el polinomio simplificado.</div>
                  </div>
                </div>
              </details>

              <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '20px', borderRadius: '12px', border: '1px solid #1e293b', overflowX: 'auto' }}>
                <KI displayMode={true}>{`P(x) = ${result.poly.expandedTex}`}</KI>
              </div>
            </div>
          )}

          {/* Gráfica */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 20, color: '#f1f5f9' }}>
              Polinomio Interpolante de Lagrange + Nodos
              {result.kValue !== null && ` · k = ${fmt(result.kValue, 4)} en x = ${result.kX}`}
            </div>
            <ResponsiveContainer width="100%" height={360}>
              <LineChart margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="x" type="number" domain={['auto', 'auto']} stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => v.toFixed(2)} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(v) => [v?.toFixed(6)]}
                />
                <Legend />
                {result.kValue !== null && (
                  <ReferenceLine x={result.kX} stroke={AMBER} strokeDasharray="5 3" strokeWidth={1.5}
                    label={{ value: `k=${fmt(result.kValue, 3)}`, fill: AMBER, fontSize: 11 }} />
                )}
                <Line
                  data={result.plotPoints}
                  type="monotone" dataKey="y" stroke={ACCENT}
                  dot={false} strokeWidth={2.5} name="P(x) — Polinomio"
                />
                <Line
                  data={result.knownNodes.map(n => ({ x: n.x, y: n.y }))}
                  type="monotone" dataKey="y" stroke={EMERALD}
                  dot={{ fill: EMERALD, r: 7, stroke: '#fff', strokeWidth: 2 }}
                  strokeWidth={0} name="Nodos conocidos"
                />
                {result.kValue !== null && (
                  <Line
                    data={[{ x: result.kX, y: result.kValue }]}
                    type="monotone" dataKey="y" stroke={AMBER}
                    dot={{ fill: AMBER, r: 9, stroke: '#fff', strokeWidth: 2 }}
                    strokeWidth={0} name={`Nodo k = ${fmt(result.kValue, 4)}`}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
