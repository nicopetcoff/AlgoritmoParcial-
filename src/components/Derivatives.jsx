import React, { useState, useMemo } from 'react';
import { FunctionSquare, Calculator } from 'lucide-react';
import * as math from 'mathjs';
import MathInput from './MathInput';
import { KB } from '../KaTeX';
import { evalFn, fmt } from '../mathUtils';

export default function Derivatives() {
  const [fExpr, setFExpr] = useState('(x^2 - 1) / (x + 2)');
  const [evalPoint, setEvalPoint] = useState('');
  const [order, setOrder] = useState(1);

  // Compute the symbolic derivative and format it in LaTeX
  const result = useMemo(() => {
    let currentExprStr = fExpr;
    let node;
    try {
      node = math.parse(currentExprStr);
    } catch {
      return { error: 'Función f(x) inválida' };
    }

    try {
      let currentExpr = node;
      for (let i = 0; i < order; i++) {
        currentExpr = math.derivative(currentExpr, 'x');
      }

      // We simplify the expression for a cleaner LaTeX output
      const simplifiedExpr = math.simplify(currentExpr);
      const originalTex = node.toTex();
      const derivativeTex = simplifiedExpr.toTex();

      let evalResult = null;
      if (evalPoint !== '' && !isNaN(parseFloat(evalPoint))) {
        const xVal = parseFloat(evalPoint);
        evalResult = evalFn(simplifiedExpr.toString(), xVal);
      }

      return {
        originalTex,
        derivativeTex,
        derivativeExprStr: simplifiedExpr.toString(),
        evalResult
      };
    } catch (e) {
      return { error: 'No se pudo calcular la derivada. Asegúrate de que la función es derivable.' };
    }
  }, [fExpr, order, evalPoint]);

  return (
    <div className="nm-card fade-in">
      <div className="nm-card-header">
        <FunctionSquare size={20} color="#3b82f6" />
        <h2 className="nm-card-title">Cálculo de Derivadas</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
        {/* Panel de Configuración */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="nm-label">Función f(x)</label>
            <MathInput
              value={fExpr}
              onChange={setFExpr}
              id="f-expr"
              placeholder="Ej: (x^2 - 1) / (x + 2)"
            />
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <label className="nm-label">Orden de la Derivada</label>
              <select 
                className="nm-input" 
                value={order} 
                onChange={(e) => setOrder(Number(e.target.value))}
              >
                <option value={1}>1ª Derivada f'(x)</option>
                <option value={2}>2ª Derivada f''(x)</option>
                <option value={3}>3ª Derivada f'''(x)</option>
                <option value={4}>4ª Derivada f''''(x)</option>
              </select>
            </div>
            
            <div style={{ flex: 1 }}>
              <label className="nm-label">Punto a Evaluar (Opcional)</label>
              <input
                type="number"
                className="nm-input"
                value={evalPoint}
                onChange={e => setEvalPoint(e.target.value)}
                placeholder="Ej: 2"
              />
            </div>
          </div>
        </div>

        {/* Panel de Resultados */}
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.4)', 
          border: '1px solid rgba(51, 65, 85, 0.4)', 
          borderRadius: 12, 
          padding: 20 
        }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '0.875rem', fontWeight: 600, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={16} />
            Resultado Analítico
          </h3>

          {result.error ? (
            <div style={{ color: '#ef4444', fontSize: '0.875rem', background: '#7f1d1d20', padding: 12, borderRadius: 8, border: '1px solid #ef444440' }}>
              {result.error}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 8, fontWeight: 500 }}>
                  FUNCIÓN ORIGINAL
                </div>
                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: 8, overflowX: 'auto' }}>
                  <KB>{`f(x) = ${result.originalTex}`}</KB>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 8, fontWeight: 500, textTransform: 'uppercase' }}>
                  {order === 1 ? '1ª Derivada' : `${order}ª Derivada`}
                </div>
                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: 8, overflowX: 'auto', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                  <KB>{`f^{${'\\prime'.repeat(order)}}(x) = ${result.derivativeTex}`}</KB>
                </div>
              </div>

              {result.evalResult !== null && (
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 8, fontWeight: 500 }}>
                    EVALUACIÓN EN x = {evalPoint}
                  </div>
                  <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <KB>{`f^{${'\\prime'.repeat(order)}}(${evalPoint}) = `}</KB>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#60a5fa' }}>
                      {fmt(result.evalResult, 6)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
