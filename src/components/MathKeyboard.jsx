import React, { useState, useRef, useCallback } from 'react';
import { Keyboard, X } from 'lucide-react';

// ─── Definición de teclas ───────────────────────────────────────────────────
const TABS = [
  {
    id: 'basico',
    label: 'Básico',
    rows: [
      [
        { label: 'x',   insert: 'x',    tip: 'Variable x' },
        { label: 'y',   insert: 'y',    tip: 'Variable y' },
        { label: 'π',   insert: 'pi',   tip: 'Pi (3.14159…)' },
        { label: 'e',   insert: 'e',    tip: 'Euler (2.71828…)' },
        { label: '(',   insert: '(' },
        { label: ')',   insert: ')' },
      ],
      [
        { label: '7', insert: '7' },
        { label: '8', insert: '8' },
        { label: '9', insert: '9' },
        { label: '÷',   insert: '/',  tip: 'División' },
        { label: 'xⁿ',  insert: '^',  tip: 'Potencia' },
        { label: 'x²',  insert: '^2', tip: 'Cuadrado' },
      ],
      [
        { label: '4', insert: '4' },
        { label: '5', insert: '5' },
        { label: '6', insert: '6' },
        { label: '×',   insert: '*',  tip: 'Multiplicación' },
        { label: '√',   insert: 'sqrt(', tip: 'Raíz cuadrada' },
        { label: '|x|', insert: 'abs(',  tip: 'Valor absoluto' },
      ],
      [
        { label: '1', insert: '1' },
        { label: '2', insert: '2' },
        { label: '3', insert: '3' },
        { label: '−',   insert: '-' },
        { label: '+',   insert: '+' },
        { label: '.',   insert: '.' },
      ],
      [
        { label: '0', insert: '0', wide: true },
        { label: '±',   insert: '-', tip: 'Negativo' },
        { label: 'SPACE', insert: ' ', label2: '␣' },
        { label: '⌫', action: 'backspace', danger: true, tip: 'Borrar' },
        { label: 'C',  action: 'clear',     danger: true, tip: 'Limpiar todo' },
      ],
    ],
  },
  {
    id: 'trig',
    label: 'Trigonometría',
    rows: [
      [
        { label: 'sin',  insert: 'sin('  },
        { label: 'cos',  insert: 'cos('  },
        { label: 'tan',  insert: 'tan('  },
        { label: 'cot',  insert: 'cot('  },
      ],
      [
        { label: 'asin', insert: 'asin(', tip: 'Arcoseno' },
        { label: 'acos', insert: 'acos(', tip: 'Arcocoseno' },
        { label: 'atan', insert: 'atan(', tip: 'Arcotangente' },
        { label: 'atan2',insert: 'atan2(', tip: 'Arcotangente 2' },
      ],
      [
        { label: 'sinh', insert: 'sinh(', tip: 'Seno hiperbólico' },
        { label: 'cosh', insert: 'cosh(', tip: 'Coseno hiperbólico' },
        { label: 'tanh', insert: 'tanh(', tip: 'Tangente hiperbólica' },
        { label: 'sech', insert: 'sech(', tip: 'Secante hiperbólica' },
      ],
      [
        { label: 'sec',  insert: 'sec('  },
        { label: 'csc',  insert: 'csc('  },
        { label: 'π/2',  insert: 'pi/2'  },
        { label: '2π',   insert: '2*pi'  },
      ],
    ],
  },
  {
    id: 'funciones',
    label: 'Funciones',
    rows: [
      [
        { label: 'sqrt',    insert: 'sqrt(',    tip: 'Raíz cuadrada' },
        { label: 'cbrt',    insert: 'cbrt(',    tip: 'Raíz cúbica' },
        { label: 'nthRoot', insert: 'nthRoot(', tip: 'Raíz n-ésima' },
        { label: 'exp',     insert: 'exp(',     tip: 'Exponencial eˣ' },
      ],
      [
        { label: 'log',   insert: 'log(',    tip: 'Logaritmo natural (ln)' },
        { label: 'log2',  insert: 'log2(',   tip: 'Logaritmo base 2' },
        { label: 'log10', insert: 'log10(',  tip: 'Logaritmo base 10' },
        { label: 'logb',  insert: 'log(',    tip: 'log(x, base)' },
      ],
      [
        { label: 'abs',     insert: 'abs(',   tip: 'Valor absoluto' },
        { label: 'sign',    insert: 'sign(',  tip: 'Signo' },
        { label: 'ceil',    insert: 'ceil(',  tip: 'Techo' },
        { label: 'floor',   insert: 'floor(', tip: 'Piso' },
      ],
      [
        { label: 'round',   insert: 'round(' },
        { label: 'max',     insert: 'max('   },
        { label: 'min',     insert: 'min('   },
        { label: 'mod',     insert: ' mod '  },
      ],
      [
        { label: 'fact',  insert: 'factorial(', tip: 'Factorial' },
        { label: 'gcd',   insert: 'gcd(',       tip: 'MCD' },
        { label: 'lcm',   insert: 'lcm(',       tip: 'MCM' },
        { label: 'pow',   insert: 'pow(',       tip: 'Potencia pow(x,n)' },
      ],
    ],
  },
];

// ─── Componente Tecla ────────────────────────────────────────────────────────
function Key({ data, onPress }) {
  const isDanger = data.danger;
  const isAction = !!data.action;

  return (
    <button
      type="button"
      title={data.tip || data.label}
      onClick={() => onPress(data)}
      style={{
        padding: '8px 4px',
        borderRadius: 8,
        border: '1px solid',
        borderColor: isDanger ? 'rgba(244,63,94,0.3)' : 'rgba(51,65,85,0.8)',
        background: isDanger
          ? 'rgba(244,63,94,0.12)'
          : isAction
            ? 'rgba(30,41,59,0.9)'
            : 'rgba(15,23,42,0.8)',
        color: isDanger ? '#f43f5e' : isAction ? '#94a3b8' : '#f1f5f9',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '0.78rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        flex: data.wide ? 2 : 1,
        minWidth: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        letterSpacing: '-0.01em',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = isDanger
          ? 'rgba(244,63,94,0.25)'
          : 'rgba(99,102,241,0.2)';
        e.currentTarget.style.borderColor = isDanger ? 'rgba(244,63,94,0.5)' : '#6366f1';
        e.currentTarget.style.color = '#fff';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = isDanger
          ? 'rgba(244,63,94,0.12)'
          : isAction
            ? 'rgba(30,41,59,0.9)'
            : 'rgba(15,23,42,0.8)';
        e.currentTarget.style.borderColor = isDanger ? 'rgba(244,63,94,0.3)' : 'rgba(51,65,85,0.8)';
        e.currentTarget.style.color = isDanger ? '#f43f5e' : isAction ? '#94a3b8' : '#f1f5f9';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {data.label2 || data.label}
    </button>
  );
}

// ─── Componente principal MathKeyboard ────────────────────────────────────────
export default function MathKeyboard({ inputRef, value, onChange, onClose }) {
  const [activeTab, setActiveTab] = useState('basico');

  const insertAt = useCallback((text) => {
    const el = inputRef?.current;
    if (!el) {
      onChange(value + text);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end   = el.selectionEnd   ?? value.length;
    const newVal = value.slice(0, start) + text + value.slice(end);
    onChange(newVal);
    // Restore cursor position after React re-render
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + text.length;
      el.setSelectionRange(pos, pos);
    });
  }, [inputRef, value, onChange]);

  const handleBackspace = useCallback(() => {
    const el = inputRef?.current;
    if (!el) {
      onChange(value.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end   = el.selectionEnd   ?? value.length;
    let newVal, pos;
    if (start === end && start > 0) {
      newVal = value.slice(0, start - 1) + value.slice(end);
      pos = start - 1;
    } else {
      newVal = value.slice(0, start) + value.slice(end);
      pos = start;
    }
    onChange(newVal);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  }, [inputRef, value, onChange]);

  const handleKey = useCallback((key) => {
    if (key.action === 'backspace') return handleBackspace();
    if (key.action === 'clear')     return onChange('');
    if (key.insert !== undefined)   return insertAt(key.insert);
  }, [handleBackspace, insertAt, onChange]);

  const tab = TABS.find(t => t.id === activeTab);

  return (
    <div style={{
      background: 'rgba(10, 15, 30, 0.97)',
      border: '1px solid #1e293b',
      borderRadius: 14,
      padding: 14,
      boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1)',
      backdropFilter: 'blur(20px)',
      width: '100%',
      userSelect: 'none',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '5px 12px',
                borderRadius: 7,
                border: '1px solid',
                borderColor: activeTab === t.id ? 'rgba(99,102,241,0.5)' : 'rgba(51,65,85,0.5)',
                background: activeTab === t.id ? 'rgba(99,102,241,0.2)' : 'transparent',
                color: activeTab === t.id ? '#a5b4fc' : '#64748b',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid rgba(51,65,85,0.5)',
              background: 'transparent',
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Teclas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tab?.rows.map((row, ri) => (
          <div key={ri} style={{ display: 'flex', gap: 6 }}>
            {row.map((key, ki) => (
              <Key key={ki} data={key} onPress={handleKey} />
            ))}
          </div>
        ))}
      </div>

      {/* Vista previa */}
      {value && (
        <div style={{
          marginTop: 10,
          padding: '6px 10px',
          borderRadius: 8,
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.15)',
          fontSize: '0.8rem',
          fontFamily: 'JetBrains Mono, monospace',
          color: '#a5b4fc',
          wordBreak: 'break-all',
        }}>
          {value}
        </div>
      )}
    </div>
  );
}
