import React from 'react';
import katex from 'katex';

function renderKatex(math, displayMode = false) {
  try {
    return katex.renderToString(math, {
      displayMode,
      throwOnError: false,
      output: 'html',
      strict: false,
    });
  } catch (e) {
    return `<code style="color:#94a3b8;font-family:monospace">${math}</code>`;
  }
}

/** Fórmula inline */
export function KI({ children }) {
  return (
    <span
      dangerouslySetInnerHTML={{ __html: renderKatex(children, false) }}
    />
  );
}

/** Fórmula en bloque */
export function KB({ children }) {
  return (
    <div
      style={{ overflowX: 'auto' }}
      dangerouslySetInnerHTML={{ __html: renderKatex(children, true) }}
    />
  );
}

/** Alias seguro para compatibilidad */
export function SafeKI({ math }) {
  return <KI>{math}</KI>;
}
