# NICE2ASP² — Computational Biomedical Knowledge Base

> Formal, computable representations of NICE clinical guidelines as Answer Set Programming knowledge bases — enabling patient-specific recommendations that are human-readable, guideline-citable, and fully traceable.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR-USERNAME/nice2asp2-mdt)

---

## What This Is

NICE2ASP² converts NICE clinical guidelines into **Answer Set Programming (ASP)** rules. Unlike neural approaches that produce probability distributions with no explanation, every recommendation in this system:

- Derives from a **named, citable rule**
- References a specific **NICE guideline section**
- Has body conditions that can be **inspected and verified**
- Supports **consistency checking** via integrity constraints

This repository contains four interactive demonstration interfaces built as a React application.

---

## Interfaces

| Interface | Description |
|-----------|-------------|
| **MDT Storyboard** | End-to-end cinematic narrative of the CBK system in a lung cancer MDT workflow — from overnight batch processing through the patient voice agent to audit documentation |
| **ASP Explainability** | Interactive why-query provenance chains — click any recommendation to trace it back through the ASP rule to the NICE guideline text |
| **CBK System** | D2K/K2P pipeline explorer — constants extraction, predicate definitions, ASP rule generation, structural evaluation, and K2P accuracy metrics |
| **MDT Meeting Room** | Live decision support simulation — five patient cases with real-time flag toggling, treatment recommendations, and outcome recording |

---

## Clinical Domain

- **Lung Cancer**: NICE NG122 — full D2K pipeline with structural evaluation
- **Pancreatic Cancer**: NICE NG85 — D2K + K2P pipeline with vignette evaluation (F1: 0.87)

---

## Pipeline

```
NICE Guideline Text
      ↓
  [D2K Pipeline]
  1. Constants extraction     (medical entities)
  2. Predicate identification (logical relationships)  
  3. ASP rule generation      (formal knowledge base)
  4. Structural evaluation    (vs. ground truth)
      ↓
  ASP Knowledge Base (CBK)
      ↓
  [K2P Pipeline]
  5. Patient vignettes        (clinical facts as ASP atoms)
  6. ASP inference            (clingo solver)
  7. Accuracy evaluation      (precision / recall / F1)
      ↓
  Patient-Specific Recommendations
```

---

## Run Locally

**Requirements:** Node.js 18+

```bash
# Clone the repository
git clone https://github.com/YOUR-USERNAME/nice2asp2-mdt.git
cd nice2asp2-mdt

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Deploy

**Vercel (recommended — one click):**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR-USERNAME/nice2asp2-mdt)

**Manual build:**

```bash
npm run build
# Output is in /dist — deploy to any static host
```

---

## Project Structure

```
nice2asp2-mdt/
├── src/
│   ├── scenes/
│   │   ├── mdt-storyboard.jsx        # MDT workflow storyboard (8 scenes)
│   │   ├── asp-explainability.jsx    # ASP explainability interface
│   │   ├── nice2asp2-cbk-system.jsx  # CBK system & pipeline explorer
│   │   └── lung-mdt-meeting.jsx      # MDT meeting room
│   ├── App.jsx                       # Top-level navigator
│   └── main.jsx                      # React entry point
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

---

## Target Users

- **Researchers** — studying clinical guideline formalisation and LLM capabilities
- **Guideline Developers** — testing and validating guideline consistency
- **Knowledge Engineers** — building computable clinical knowledge bases
- **AI in Healthcare Researchers** — developing explainable clinical decision support systems

---

## Technical Stack

- **Frontend**: React 18 + Vite
- **ASP Solver**: clingo v5.7 (referenced; not bundled in demo)
- **Guidelines**: NICE NG122 (Lung Cancer), NICE NG85 (Pancreatic Cancer)
- **LLM Backends**: GPT-4o, Claude Sonnet, Llama 3.1 (D2K pipeline)

---

## Important Note

This is a **research demonstration**. All patient data is synthetic. Clinical recommendations shown are for illustrative purposes only and should not be used for actual clinical decision-making.

---

## Citation

If you use this work, please cite:

```
@software{nice2asp2,
  title  = {NICE2ASP²: Computational Biomedical Knowledge Base},
  year   = {2026},
  note   = {Lung Cancer MDT Decision Support — NICE NG122}
}
```
