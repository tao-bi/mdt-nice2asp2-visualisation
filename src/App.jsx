import { useState } from 'react'
import Storyboard from './scenes/mdt-storyboard.jsx'
import Explainability from './scenes/asp-explainability.jsx'
import CBKSystem from './scenes/nice2asp2-cbk-system.jsx'
import MDTMeeting from './scenes/lung-mdt-meeting.jsx'

const C = {
  void:    '#06080C',
  surface: '#0B0F18',
  border:  '#1C2A3A',
  mist:    '#5A7898',
  text:    '#C8DCF0',
  blue:    '#4C9EFF',
  cyan:    '#00C8C0',
  dim:     '#304860',
}

const VIEWS = [
  {
    id: 'storyboard',
    label: 'MDT Storyboard',
    sub: 'End-to-end workflow narrative',
    icon: '◉',
    colour: '#9878F8',
    component: Storyboard,
  },
  {
    id: 'explainability',
    label: 'ASP Explainability',
    sub: 'Why-query provenance chains',
    icon: '⊢',
    colour: '#C8960A',
    component: Explainability,
  },
  {
    id: 'cbk',
    label: 'CBK System',
    sub: 'D2K / K2P pipeline explorer',
    icon: '⊕',
    colour: '#4C9EFF',
    component: CBKSystem,
  },
  {
    id: 'mdt',
    label: 'MDT Meeting Room',
    sub: 'Live decision support',
    icon: '⊞',
    colour: '#10C870',
    component: MDTMeeting,
  },
]

export default function App() {
  const [active, setActive] = useState(null)

  // If a view is selected, render it full-screen with a back button
  if (active) {
    const view = VIEWS.find(v => v.id === active)
    const Component = view.component
    return (
      <div style={{ position: 'relative', minHeight: '100vh', background: C.void }}>
        {/* Back button */}
        <button
          onClick={() => setActive(null)}
          style={{
            position: 'fixed', top: 12, left: 12, zIndex: 9999,
            background: C.surface, border: `1px solid ${C.border}`,
            color: C.mist, padding: '6px 14px', borderRadius: 6,
            fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          ← Back
        </button>
        <Component />
      </div>
    )
  }

  // Landing page
  return (
    <div style={{
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      background: C.void,
      minHeight: '100vh',
      color: C.text,
      display: 'flex',
      flexDirection: 'column',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #06080C; }
        .card:hover { border-color: var(--card-colour) !important; transform: translateY(-2px); }
        .card { transition: all 0.2s; cursor: pointer; }
      `}</style>

      {/* Header */}
      <div style={{
        background: '#08090E',
        borderBottom: `1px solid ${C.border}`,
        padding: '0 48px', height: 64,
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9,
          background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18,
        }}>⊕</div>
        <div>
          <div style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: 18, lineHeight: 1.2,
          }}>
            NICE2ASP²
            <span style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 13, color: C.mist, fontWeight: 400, marginLeft: 8,
            }}>
              Computational Biomedical Knowledge Base
            </span>
          </div>
          <div style={{ fontSize: 10, color: C.dim, letterSpacing: '0.12em' }}>
            LUNG CANCER · NICE NG122 · ASP CLINICAL DECISION SUPPORT
          </div>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <a
            href="https://github.com/YOUR-USERNAME/nice2asp2-mdt"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12, color: C.mist,
              background: '#111820',
              border: `1px solid ${C.border}`,
              padding: '6px 14px', borderRadius: 6,
              textDecoration: 'none',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            ⌥ GitHub
          </a>
        </div>
      </div>

      {/* Hero */}
      <div style={{ padding: '64px 48px 48px', maxWidth: 900 }}>
        <div style={{
          fontSize: 11, fontWeight: 700, letterSpacing: '0.14em',
          color: C.mist, marginBottom: 12,
        }}>
          RESEARCH SYSTEM · EXPLAINABLE CLINICAL AI
        </div>
        <h1 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: 42, lineHeight: 1.15, marginBottom: 20, color: '#E8F4FF',
        }}>
          Formal, computable<br />
          <span style={{ color: C.cyan }}>clinical guidelines</span><br />
          as knowledge bases.
        </h1>
        <p style={{
          fontSize: 15, color: C.mist, lineHeight: 1.85, maxWidth: 620,
        }}>
          NICE2ASP² converts NICE clinical guidelines into Answer Set Programming
          rules — enabling patient-specific recommendations that are human-readable,
          guideline-citable, and fully traceable. Not a probability. A proof.
        </p>
      </div>

      {/* Interface cards */}
      <div style={{
        padding: '0 48px 64px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 16,
        maxWidth: 1200,
      }}>
        {VIEWS.map(v => (
          <div
            key={v.id}
            className="card"
            onClick={() => setActive(v.id)}
            style={{
              '--card-colour': v.colour,
              background: '#0F1820',
              border: `1px solid ${C.border}`,
              borderRadius: 12,
              padding: 24,
            }}
          >
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: v.colour + '22',
              border: `1.5px solid ${v.colour}55`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, color: v.colour, marginBottom: 16,
            }}>
              {v.icon}
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#E8F4FF', marginBottom: 4 }}>
              {v.label}
            </div>
            <div style={{ fontSize: 12, color: C.mist, marginBottom: 20, lineHeight: 1.5 }}>
              {v.sub}
            </div>
            <div style={{
              fontSize: 11, color: v.colour, fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              Open interface →
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        marginTop: 'auto',
        borderTop: `1px solid ${C.border}`,
        padding: '16px 48px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{ fontSize: 11, color: C.dim }}>
          NICE2ASP² · Lung Cancer CBK · NICE NG122 · clingo ASP solver
        </div>
        <div style={{ fontSize: 11, color: C.dim }}>
          For research and demonstration purposes only
        </div>
      </div>
    </div>
  )
}
