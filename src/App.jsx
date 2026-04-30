import React, { useState } from 'react';
import { Activity, GitMerge, BarChart2, Layers, Zap, BookOpen, ChevronRight, SearchCode, TrendingUp } from 'lucide-react';
import RootFinding from './components/RootFinding';
import Interpolation from './components/Interpolation';
import NumericalIntegration from './components/NumericalIntegration';
import MonteCarlo from './components/MonteCarlo';
import DifferentialEquations from './components/DifferentialEquations';
import Bolzano from './components/Bolzano';
import Derivatives from './components/Derivatives';
import './index.css';

const modules = [
  {
    id: 'root',
    label: 'Raíces',
    sublabel: 'Newton-Raphson y Steffensen',
    icon: GitMerge,
    color: '#6366f1',
    glow: 'rgba(99,102,241,0.3)',
    component: RootFinding,
  },
  {
    id: 'interp',
    label: 'Interpolación',
    sublabel: 'Lagrange y Diferencias Finitas',
    icon: Activity,
    color: '#06b6d4',
    glow: 'rgba(6,182,212,0.3)',
    component: Interpolation,
  },
  {
    id: 'integration',
    label: 'Integración',
    sublabel: 'Trapecio y Simpson 1/3',
    icon: BarChart2,
    color: '#10b981',
    glow: 'rgba(16,185,129,0.3)',
    component: NumericalIntegration,
  },
  {
    id: 'montecarlo',
    label: 'Monte Carlo',
    sublabel: 'Integral Doble por Simulación',
    icon: Layers,
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.3)',
    component: MonteCarlo,
  },
  {
    id: 'ode',
    label: 'Ec. Diferenciales',
    sublabel: 'Euler y Runge-Kutta 4',
    icon: Zap,
    color: '#f43f5e',
    glow: 'rgba(244,63,94,0.3)',
    component: DifferentialEquations,
  },
  {
    id: 'bolzano',
    label: 'Bolzano',
    sublabel: 'Demostración · Bisección',
    icon: SearchCode,
    color: '#8b5cf6',
    glow: 'rgba(139,92,246,0.3)',
    component: Bolzano,
  },
  {
    id: 'derivatives',
    label: 'Derivadas',
    sublabel: 'Cálculo Simbólico',
    icon: TrendingUp,
    color: '#ec4899',
    glow: 'rgba(236,72,153,0.3)',
    component: Derivatives,
  },
];

export default function App() {
  const [activeModule, setActiveModule] = useState('root');

  const active = modules.find(m => m.id === activeModule);
  const ActiveComponent = active?.component;

  return (
    <div className="hero-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Encabezado superior */}
      <header style={{
        borderBottom: '1px solid #1e293b',
        background: 'rgba(10, 15, 30, 0.9)',
        backdropFilter: 'blur(20px)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(99,102,241,0.4)',
              flexShrink: 0,
            }}>
              <BookOpen size={18} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                NumerIQ Suite
              </div>
              <div style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Métodos Numéricos
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {modules.map(m => {
              const Icon = m.icon;
              const isActive = activeModule === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveModule(m.id)}
                  className="nm-tab"
                  style={isActive ? {
                    background: `${m.color}22`,
                    color: m.color,
                    border: `1px solid ${m.color}44`,
                  } : {}}
                >
                  <Icon size={14} style={{ display: 'inline', marginRight: 5 }} />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div style={{ maxWidth: 1440, margin: '0 auto', padding: '16px 24px 0', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontSize: '0.8125rem' }}>
          <span>Módulos</span>
          <ChevronRight size={14} />
          <span style={{ color: active?.color || '#6366f1', fontWeight: 600 }}>{active?.label}</span>
          <span style={{ color: '#334155' }}>—</span>
          <span style={{ color: '#64748b' }}>{active?.sublabel}</span>
        </div>
      </div>

      {/* Contenido principal */}
      <main style={{ flex: 1, maxWidth: 1440, margin: '0 auto', padding: '20px 24px 40px', width: '100%' }}>
        {ActiveComponent && (
          <div key={activeModule} className="fade-in">
            <ActiveComponent />
          </div>
        )}
      </main>

      {/* Pie de página */}
      <footer style={{
        borderTop: '1px solid #1e293b',
        padding: '16px 24px',
        textAlign: 'center',
        color: '#334155',
        fontSize: '0.75rem',
      }}>
        NumerIQ Suite — Resolvedor de Métodos Numéricos · Desarrollado con Math.js + Recharts
      </footer>
    </div>
  );
}
