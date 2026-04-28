import React, { useState, useRef } from 'react';
import { Keyboard } from 'lucide-react';
import MathKeyboard from './MathKeyboard';

/**
 * MathInput — input de texto + teclado matemático integrado
 *
 * Props:
 *   value       string   — valor controlado
 *   onChange    fn(val)  — callback de cambio
 *   id          string   — id del input
 *   placeholder string
 *   label       string   — etiqueta visible (opcional, si se pone aquí)
 */
export default function MathInput({ value, onChange, id, placeholder, style }) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  return (
    <div style={{ position: 'relative', ...style }}>
      {/* Input + botón teclado */}
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          ref={inputRef}
          className="nm-input"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ paddingRight: 44 }}
          spellCheck={false}
          autoComplete="off"
        />
        <button
          type="button"
          title={open ? 'Cerrar teclado' : 'Abrir teclado matemático'}
          onClick={() => {
            setOpen(o => !o);
            if (!open) {
              setTimeout(() => inputRef.current?.focus(), 50);
            }
          }}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 30,
            height: 30,
            borderRadius: 6,
            border: '1px solid',
            borderColor: open ? 'rgba(99,102,241,0.6)' : 'rgba(51,65,85,0.6)',
            background: open ? 'rgba(99,102,241,0.2)' : 'rgba(15,23,42,0.6)',
            color: open ? '#a5b4fc' : '#475569',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s',
            flexShrink: 0,
          }}
          onMouseEnter={e => {
            if (!open) {
              e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)';
              e.currentTarget.style.color = '#a5b4fc';
            }
          }}
          onMouseLeave={e => {
            if (!open) {
              e.currentTarget.style.borderColor = 'rgba(51,65,85,0.6)';
              e.currentTarget.style.color = '#475569';
            }
          }}
        >
          <Keyboard size={14} />
        </button>
      </div>

      {/* Teclado desplegable */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          zIndex: 200,
          animation: 'fadeIn 0.15s ease-out',
        }}>
          <MathKeyboard
            inputRef={inputRef}
            value={value}
            onChange={onChange}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
