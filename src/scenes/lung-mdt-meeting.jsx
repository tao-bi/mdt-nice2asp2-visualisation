import { useState, useEffect, useRef } from "react";

// ─── COLOUR TOKENS ────────────────────────────────────────────────────────────
const C = {
  bg:       "#080E14",
  surface:  "#0D1520",
  raised:   "#111E2D",
  border:   "#1A2B3C",
  borderHi: "#243B55",
  muted:    "#2A3F55",
  text:     "#D4E2EF",
  textDim:  "#5E7A94",
  textFade: "#3A5068",
  blue:     "#3B82F6",
  blueDim:  "#1D4ED8",
  cyan:     "#22D3EE",
  green:    "#22C55E",
  amber:    "#F59E0B",
  red:      "#EF4444",
  violet:   "#A78BFA",
  rose:     "#FB7185",
};

// ─── MDT ATTENDEES ────────────────────────────────────────────────────────────
const ATTENDEES = [
  { id: "a1", name: "Dr. Aisha Oyelaran",   role: "Thoracic Oncologist",     initials: "AO", colour: "#3B82F6", chair: true,  present: true  },
  { id: "a2", name: "Mr. James Whitfield",  role: "Thoracic Surgeon",        initials: "JW", colour: "#22C55E", chair: false, present: true  },
  { id: "a3", name: "Dr. Priya Mehta",      role: "Interventional Radiology",initials: "PM", colour: "#22D3EE", chair: false, present: true  },
  { id: "a4", name: "Dr. Samuel Adeyinka",  role: "Histopathology",          initials: "SA", colour: "#A78BFA", chair: false, present: true  },
  { id: "a5", name: "Dr. Claire Rousseau",  role: "Clinical Oncology",       initials: "CR", colour: "#F59E0B", chair: false, present: true  },
  { id: "a6", name: "Ms. Fatima Hussain",   role: "Lung Cancer Nurse Spec.", initials: "FH", colour: "#FB7185", chair: false, present: true  },
  { id: "a7", name: "Dr. Tom Baxter",       role: "Palliative Medicine",     initials: "TB", colour: "#34D399", chair: false, present: false },
  { id: "a8", name: "Dr. Helen Park",       role: "Nuclear Medicine",        initials: "HP", colour: "#818CF8", chair: false, present: true  },
];

// ─── PATIENT DATA ─────────────────────────────────────────────────────────────
const PATIENTS = [
  {
    id: "p1",
    name: "Margaret H.", age: 63, sex: "F", nhs: "485 621 3309",
    gp: "Dr. S. Okafor", referralDate: "24 Feb 2026",
    ps: 1, fev1Pct: 62, fev1L: 1.9, dlco: 68,
    histology: "Adenocarcinoma", grade: "G2",
    egfr: "Negative", alk: "Negative", pdl1: "45%",
    smoking: "Ex-smoker (30 pack-years)",
    stage: "IIIA", t: "T3", n: "N2", m: "M0",
    flags: {
      suspected_lung_cancer: true, known_lung_cancer: true,
      has_central_lesion: true, enlarged_intrathoracic_nodes: true,
      curative_intent_candidate: true, clinical_stage_iii_nsclc: true,
      has_cough: true, has_weight_loss: true, ever_smoked: true,
      has_peripheral_lesion: false,
    },
    imaging: [
      { type: "CT Chest/Abdo/Pelvis", date: "18 Feb 2026", result: "8.2cm RUL mass. Ipsilateral mediastinal nodes. No distant mets.", status: "done" },
      { type: "PET-CT", date: "22 Feb 2026", result: "Hypermetabolic RUL mass + right paratracheal nodes (SUVmax 14.2). No extrathoracic disease.", status: "done" },
      { type: "EBUS-TBNA", date: "25 Feb 2026", result: "4R positive. Adenocarcinoma confirmed.", status: "done" },
      { type: "Brain MRI", date: "–", result: "Not yet performed.", status: "missing" },
    ],
    missingData: ["Brain MRI (NICE 1.3.25 — required for stage III curative intent)", "Lung function full set (DLCO)"],
    status: "active",
    outcome: "",
    notes: "",
  },
  {
    id: "p2",
    name: "Derek F.", age: 71, sex: "M", nhs: "312 774 8821",
    gp: "Dr. L. Nwosu", referralDate: "20 Feb 2026",
    ps: 0, fev1Pct: 78, fev1L: 2.6, dlco: 82,
    histology: "Squamous Cell Carcinoma", grade: "G2",
    egfr: "N/A", alk: "N/A", pdl1: "10%",
    smoking: "Current smoker (45 pack-years)",
    stage: "IIA", t: "T2b", n: "N1", m: "M0",
    flags: {
      suspected_lung_cancer: false, known_lung_cancer: true,
      has_peripheral_lesion: true, clinical_stage_ii_nsclc: true,
      curative_intent_candidate: true, ever_smoked: true,
      enlarged_intrathoracic_nodes: false,
    },
    imaging: [
      { type: "CT Chest", date: "12 Feb 2026", result: "3.4cm RLL peripheral mass. Hilar nodal involvement.", status: "done" },
      { type: "PET-CT", date: "17 Feb 2026", result: "Hilar uptake confirmed. No mediastinal or distant disease.", status: "done" },
      { type: "Biopsy (CT-guided)", date: "19 Feb 2026", result: "Squamous cell carcinoma, G2.", status: "done" },
      { type: "Brain CT", date: "21 Feb 2026", result: "No intracranial metastases.", status: "done" },
    ],
    missingData: [],
    status: "pending",
    outcome: "",
    notes: "",
  },
  {
    id: "p3",
    name: "Yvonne T.", age: 58, sex: "F", nhs: "629 003 5512",
    gp: "Dr. R. Patel", referralDate: "19 Feb 2026",
    ps: 2, fev1Pct: 34, fev1L: 0.9, dlco: 41,
    histology: "Adenocarcinoma", grade: "G3",
    egfr: "Exon 19 del", alk: "Negative", pdl1: "2%",
    smoking: "Never smoker",
    stage: "IA2", t: "T1b", n: "N0", m: "M0",
    flags: {
      known_lung_cancer: true, has_peripheral_lesion: true,
      clinical_stage_i_nsclc: true, curative_intent_candidate: true,
      cannot_tolerate_invasive_tests: false, ever_smoked: false,
    },
    imaging: [
      { type: "CT Chest", date: "08 Feb 2026", result: "1.6cm GGO RUL. No nodal involvement.", status: "done" },
      { type: "PET-CT", date: "13 Feb 2026", result: "Low-grade FDG avidity. No nodal or distant disease.", status: "done" },
      { type: "VATS biopsy", date: "16 Feb 2026", result: "Adenocarcinoma G3, EGFR exon 19 deletion.", status: "done" },
    ],
    missingData: ["Formal EGFR/ALK reflex testing report (pending)", "Anaesthetic assessment (DLCO 41% — high surgical risk)"],
    status: "pending",
    outcome: "",
    notes: "",
  },
  {
    id: "p4",
    name: "Brian O.", age: 76, sex: "M", nhs: "771 450 2244",
    gp: "Dr. A. Singh", referralDate: "17 Feb 2026",
    ps: 3, fev1Pct: 28, fev1L: 0.7, dlco: 35,
    histology: "SCLC (Extensive)", grade: "–",
    egfr: "N/A", alk: "N/A", pdl1: "N/A",
    smoking: "Ex-smoker (60 pack-years)",
    stage: "Extensive", t: "T4", n: "N3", m: "M1c",
    flags: {
      known_lung_cancer: true, clinical_stage_iii_nsclc: false,
      has_neurological_symptoms: true, ever_smoked: true,
      curative_intent_candidate: false,
    },
    imaging: [
      { type: "CT Chest/Abdo/Pelvis", date: "10 Feb 2026", result: "Large central mass, bilateral mediastinal nodes, liver mets.", status: "done" },
      { type: "Brain MRI", date: "14 Feb 2026", result: "Multiple bilateral cerebral metastases (largest 18mm).", status: "done" },
      { type: "Biopsy (Endo-bronchial)", date: "15 Feb 2026", result: "SCLC confirmed.", status: "done" },
    ],
    missingData: ["Formal PS/frailty score documentation", "Social circumstances / carer support assessment"],
    status: "pending",
    outcome: "",
    notes: "",
  },
  {
    id: "p5",
    name: "Sarah K.", age: 47, sex: "F", nhs: "903 112 6670",
    gp: "Dr. M. Fitzgerald", referralDate: "25 Feb 2026",
    ps: 0, fev1Pct: 88, fev1L: 2.8, dlco: 91,
    histology: "Pending", grade: "–",
    egfr: "Pending", alk: "Pending", pdl1: "Pending",
    smoking: "Never smoker",
    stage: "?", t: "?", n: "?", m: "?",
    flags: {
      suspected_lung_cancer: true, has_peripheral_lesion: true,
      ever_smoked: false, has_cough: true, has_weight_loss: true,
    },
    imaging: [
      { type: "CT Chest", date: "23 Feb 2026", result: "2.1cm spiculated nodule LUL. No nodes. PET ordered.", status: "done" },
      { type: "PET-CT", date: "–", result: "Awaited.", status: "missing" },
      { type: "Biopsy", date: "–", result: "Not yet arranged.", status: "missing" },
    ],
    missingData: ["PET-CT (booked, awaited)", "Tissue diagnosis", "Full molecular profiling pending histology"],
    status: "deferred",
    outcome: "",
    notes: "",
  },
];

// ─── TREATMENT PATHWAY ENGINE ─────────────────────────────────────────────────
function getTreatmentRecommendations(p) {
  const recs = [];
  const { stage, ps, fev1Pct, histology, egfr, alk, pdl1, flags } = p;

  // SCLC
  if (histology.includes("SCLC")) {
    if (stage === "Limited") {
      recs.push({ priority: "primary", label: "Concurrent Chemo-Radiotherapy", detail: "Cisplatin/etoposide × 4–6 cycles + thoracic RT (45 Gy/30fr CHART or 66 Gy/33fr). Prophylactic cranial irradiation if CR.", evidence: "NICE NG122 §1.8 / ESMO 2022", icon: "⚗" });
    } else {
      recs.push({ priority: "primary", label: "Platinum-Doublet Chemotherapy", detail: ps <= 2 ? "Carboplatin/etoposide ± atezolizumab (IMpower133). 4–6 cycles. Assess for PCI if response." : "Etoposide monotherapy or BSC given PS 3.", evidence: "NICE NG122 §1.8 / IMpower133", icon: "⚗" });
      if (p.flags.has_neurological_symptoms) {
        recs.push({ priority: "urgent", label: "Urgent WBRT for Brain Metastases", detail: "20 Gy/5fr whole brain radiotherapy. Dexamethasone 8mg BD initiated.", evidence: "NICE NG122 §1.10", icon: "⚡" });
      }
    }
    return recs;
  }

  // NSCLC Stage I/II — Surgery vs SABR
  if (stage.startsWith("I") || stage.startsWith("II")) {
    const surgical = ps <= 1 && fev1Pct >= 40;
    const highRiskSurgery = ps <= 2 && fev1Pct >= 30 && fev1Pct < 40;

    if (surgical) {
      recs.push({ priority: "primary", label: "Surgical Resection", detail: stage.startsWith("II") ? "Anatomic lobectomy + systematic nodal dissection. Adjuvant platinum-doublet chemo (×4 cycles) for pN1/pN2. Osimertinib adjuvant if EGFR+." : "Anatomic lobectomy preferred. Consider VATS approach. Adjuvant therapy per final pathology.", evidence: "NICE NG122 §1.4 / ESMO 2023", icon: "✦" });
      recs.push({ priority: "alternative", label: "SABR (if patient declines / unfit for surgery)", detail: "54–60 Gy in 3–8 fractions. Radiobiological equivalent dose ≥100 Gy. MDT discuss prior.", evidence: "NICE NG122 §1.4.9", icon: "◎" });
    } else if (highRiskSurgery) {
      recs.push({ priority: "primary", label: "SABR — Recommended (High Surgical Risk)", detail: `FEV1 ${fev1Pct}% — high surgical risk. 54–60 Gy in 3–8 fractions. Refer to clinical oncology.`, evidence: "NICE NG122 §1.4.9", icon: "◎" });
      recs.push({ priority: "alternative", label: "Limited Resection (Segmentectomy)", detail: "Discuss with thoracic surgeon if functionally borderline. Intraoperative frozen section nodal assessment.", evidence: "NICE NG122 §1.4", icon: "✦" });
    } else {
      recs.push({ priority: "primary", label: "SABR or Radical RT", detail: `PS ${ps} / FEV1 ${fev1Pct}% — not fit for surgery. SABR if technically feasible; radical RT (60–66 Gy) otherwise.`, evidence: "NICE NG122 §1.4.9", icon: "◎" });
    }

    if (egfr && egfr.toLowerCase().includes("del") || egfr === "Exon 19 del" || egfr === "L858R") {
      recs.push({ priority: "adjuvant", label: "Adjuvant Osimertinib (EGFR+)", detail: "Osimertinib 80mg OD × 3 years post-resection. ADAURA trial: 83% DFS improvement at 4 years.", evidence: "NICE TA761 / ADAURA", icon: "⊕" });
    }
  }

  // NSCLC Stage III
  if (stage === "IIIA" || stage === "IIIB" || stage === "IIIC") {
    if (ps <= 1) {
      recs.push({ priority: "primary", label: "Concurrent Chemo-Radiotherapy (cCRT)", detail: "Cisplatin 50mg/m² D1,8 + vinorelbine 25mg/m² D1,8,15,22 × 2 cycles concurrent with RT 60–66 Gy/30–33fr. Followed by durvalumab 10mg/kg Q2W × 12 months if PD-L1 ≥1% (PACIFIC trial).", evidence: "NICE TA578 / PACIFIC / ESMO 2023", icon: "⚗" });
      recs.push({ priority: "consider", label: "Durvalumab Consolidation (if PD-L1 ≥1%)", detail: `PD-L1 ${pdl1}. ${parseFloat(pdl1) >= 1 ? "Eligible for durvalumab post-cCRT. Check no residual toxicity ≥ G2." : "PD-L1 <1% — not eligible. Discuss enrolment in clinical trial."}`, evidence: "NICE TA578 / PACIFIC", icon: "⊕" });
      if (stage === "IIIA") {
        recs.push({ priority: "alternative", label: "Consider Surgery (Selected IIIA)", detail: "Selected T3N1–T4N0: discuss resectability with thoracic surgeon. Induction chemo preferred pre-op. N2 single station — surgical discussion warranted.", evidence: "NICE NG122 §1.4 / ESMO", icon: "✦" });
      }
    } else {
      recs.push({ priority: "primary", label: "Sequential Chemo-RT or RT Alone", detail: `PS ${ps} — not fit for concurrent CRT. Sequential carboplatin/paclitaxel × 2 cycles then RT 60 Gy/30fr, or RT alone 60–66 Gy.`, evidence: "NICE NG122 §1.6", icon: "⚗" });
    }
  }

  // Stage IV
  if (stage.startsWith("IV")) {
    if (egfr === "Exon 19 del" || egfr === "L858R") {
      recs.push({ priority: "primary", label: "Osimertinib 1st Line (EGFR+)", detail: "Osimertinib 80mg OD until progression. FLAURA: 18.9 months mPFS vs 10.2 chemo. Reassess at progression for T790M / exon 20.", evidence: "NICE TA612 / FLAURA", icon: "⊕" });
    } else if (alk === "Positive") {
      recs.push({ priority: "primary", label: "Alectinib 1st Line (ALK+)", detail: "Alectinib 600mg BD. ALEX: 34.8 months mPFS. CNS penetration superior to crizotinib.", evidence: "NICE TA637 / ALEX", icon: "⊕" });
    } else {
      const pdlNum = parseFloat(pdl1) || 0;
      if (pdlNum >= 50) {
        recs.push({ priority: "primary", label: "Pembrolizumab Monotherapy (PD-L1 ≥50%)", detail: `PD-L1 ${pdl1} — KEYNOTE-024: pembrolizumab 200mg Q3W vs chemo. 45% vs 28% ORR. Exclude EGFR/ALK first.`, evidence: "NICE TA447 / KEYNOTE-024", icon: "⊕" });
      } else if (pdlNum >= 1) {
        recs.push({ priority: "primary", label: "Chemo-Immunotherapy Combination", detail: "Pembrolizumab + pemetrexed + carboplatin (non-squamous) or pembrolizumab + paclitaxel + carboplatin ± bevacizumab (squamous). KEYNOTE-189/407.", evidence: "NICE TA600/TA620 / KEYNOTE-189/407", icon: "⚗" });
      } else {
        recs.push({ priority: "primary", label: "Platinum-Doublet Chemotherapy", detail: "Pemetrexed + cisplatin (non-squamous) or gemcitabine + cisplatin (squamous). 4–6 cycles.", evidence: "NICE NG122 §1.7", icon: "⚗" });
      }
    }
    recs.push({ priority: "supportive", label: "Early Palliative Care Referral", detail: "ASCO/ESMO: early PC integration improves OS and QoL. Refer to palliative medicine. Assess for SACT suitability score.", evidence: "NEJM 2010 / ESMO 2022", icon: "♡" });
  }

  // Missing data alert
  if (p.missingData.length > 0) {
    recs.push({ priority: "gap", label: `${p.missingData.length} Data Gap(s) Before Decision`, detail: p.missingData.join(" · "), evidence: "NICE NG122", icon: "⚠" });
  }

  return recs;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const statusStyle = {
  active:   { bg: "#0C2340", border: C.blue,   dot: C.blue,   label: "PRESENTING" },
  pending:  { bg: "#111E2D", border: C.border, dot: C.textFade, label: "QUEUED" },
  done:     { bg: "#0A1A12", border: "#1A3A28", dot: C.green,  label: "DISCUSSED" },
  deferred: { bg: "#1A150A", border: "#3A2A0A", dot: C.amber,  label: "DEFERRED" },
};

const priorityStyle = {
  primary:    { border: C.blue,   badge: "#1D4ED8", text: "#93C5FD", label: "PRIMARY",    icon: "◈" },
  alternative:{ border: C.muted,  badge: "#1A2B3C", text: "#7DD3FC", label: "ALTERNATIVE",icon: "◇" },
  consider:   { border: C.amber,  badge: "#78350F", text: "#FCD34D", label: "CONSIDER",   icon: "◎" },
  adjuvant:   { border: C.violet, badge: "#3B0764", text: "#C4B5FD", label: "ADJUVANT",   icon: "⊕" },
  supportive: { border: C.green,  badge: "#14532D", text: "#86EFAC", label: "SUPPORTIVE", icon: "♡" },
  urgent:     { border: C.red,    badge: "#7F1D1D", text: "#FCA5A5", label: "URGENT",     icon: "⚡" },
  gap:        { border: C.amber,  badge: "#78350F", text: "#FCD34D", label: "DATA GAP",   icon: "⚠" },
};

const OUTCOMES = ["Surgical referral", "SABR referral", "Systemic therapy", "Chemo-RT", "Palliative pathway", "Further investigations required", "Deferred — incomplete data", "Clinical trial referral", "Best supportive care"];

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Tag({ children, colour = C.textDim, bg = C.raised }) {
  return (
    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", background: bg, color: colour, padding: "2px 7px", borderRadius: 3, fontFamily: "'DM Mono', monospace", whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function StageBadge({ stage }) {
  const map = {
    "IA1":"#1D4ED8","IA2":"#1D4ED8","IA3":"#1D4ED8","IB":"#1E40AF",
    "IIA":"#065F46","IIB":"#065F46",
    "IIIA":"#78350F","IIIB":"#7C2D12","IIIC":"#7F1D1D",
    "IVA":"#4C1D95","IVB":"#4C1D95",
    "Extensive":"#881337", "Limited":"#065F46", "?":"#1A2B3C",
  };
  const bg = map[stage] || "#1A2B3C";
  return (
    <span style={{ fontFamily:"'DM Mono',monospace", fontWeight:700, fontSize:13, background: bg, color:"#fff", padding:"3px 10px", borderRadius:4, letterSpacing:"0.04em" }}>
      {stage}
    </span>
  );
}

function AttendeeChip({ a }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 8px", borderRadius:6, background: a.present ? C.raised : "transparent", border:`1px solid ${a.present ? C.border : "transparent"}`, opacity: a.present ? 1 : 0.35 }}>
      <div style={{ width:28, height:28, borderRadius:"50%", background: a.colour + "33", border:`2px solid ${a.colour}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, color: a.colour, flexShrink:0 }}>
        {a.initials}
      </div>
      <div>
        <div style={{ fontSize:11, fontWeight:600, color: C.text, lineHeight:1.3 }}>{a.name}</div>
        <div style={{ fontSize:10, color: C.textDim }}>{a.role}{a.chair ? " · Chair" : ""}</div>
      </div>
      {a.present && <div style={{ marginLeft:"auto", width:6, height:6, borderRadius:"50%", background: C.green, flexShrink:0 }} />}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function MDTMeeting() {
  const [patients, setPatients] = useState(PATIENTS);
  const [activeId, setActiveId] = useState("p1");
  const [tab, setTab] = useState("treatment");
  const [elapsed, setElapsed] = useState(0);
  const [caseTimer, setCaseTimer] = useState(0);
  const [minutes, setMinutes] = useState({});
  const [outcomes, setOutcomes] = useState({});
  const [expandedRec, setExpandedRec] = useState(null);
  const [showAttendees, setShowAttendees] = useState(true);
  const timerRef = useRef(null);
  const caseRef = useRef(null);

  const patient = patients.find(p => p.id === activeId);
  const recs = getTreatmentRecommendations(patient);

  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    caseRef.current = setInterval(() => setCaseTimer(e => e + 1), 1000);
    return () => { clearInterval(timerRef.current); clearInterval(caseRef.current); };
  }, []);

  const selectCase = (id) => {
    setActiveId(id);
    setCaseTimer(0);
    setTab("treatment");
    setExpandedRec(null);
  };

  const markOutcome = (patientId, outcome) => {
    setOutcomes(o => ({ ...o, [patientId]: outcome }));
    setPatients(ps => ps.map(p => p.id === patientId ? { ...p, status: "done", outcome } : p));
  };

  const fmtTime = (s) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const totalDone = patients.filter(p => p.status === "done").length;

  return (
    <div style={{ fontFamily:"'DM Sans','Segoe UI',sans-serif", background: C.bg, minHeight:"100vh", color: C.text, display:"flex", flexDirection:"column", fontSize:13 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;}
        ::-webkit-scrollbar-thumb{background:#1A2B3C;border-radius:2px;}
        .hover-row:hover{background:${C.raised}!important;cursor:pointer;}
        .tab-btn{transition:all 0.15s;cursor:pointer;border:none;outline:none;}
        .tab-btn:hover{opacity:0.9;}
        .rec-card{transition:all 0.2s;}
        .rec-card:hover{border-color:${C.borderHi}!important;cursor:pointer;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}
        .fade-up{animation:fadeUp 0.35s ease both;}
        @keyframes pulseGreen{0%,100%{box-shadow:0 0 0 0 #22C55E44;}50%{box-shadow:0 0 0 4px #22C55E11;}}
        .live-pulse{animation:pulseGreen 2.5s infinite;}
        select,textarea{font-family:'DM Sans','Segoe UI',sans-serif;font-size:12px;}
      `}</style>

      {/* ── HEADER ── */}
      <div style={{ background: C.surface, borderBottom:`1px solid ${C.border}`, padding:"0 20px", height:52, display:"flex", alignItems:"center", gap:20, flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:30, height:30, background:`linear-gradient(135deg,${C.blue},${C.cyan})`, borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, fontWeight:700 }}>⊕</div>
          <div>
            <div style={{ fontWeight:700, fontSize:14, letterSpacing:"0.01em" }}>ClinAI · Lung MDT</div>
            <div style={{ fontSize:10, color: C.textDim, letterSpacing:"0.05em" }}>LUNG CANCER MULTIDISCIPLINARY TEAM MEETING</div>
          </div>
        </div>
        <div style={{ width:1, height:30, background: C.border }} />
        <div style={{ fontSize:11, color: C.textDim }}>Thursday 26 February 2026 · 08:00</div>
        <div style={{ fontSize:11, color: C.textDim }}>Royal Northern Hospital · Level 4 MDT Suite</div>
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:16 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div className="live-pulse" style={{ width:8, height:8, borderRadius:"50%", background: C.green }} />
            <span style={{ fontSize:11, color: C.green, fontWeight:600 }}>LIVE</span>
          </div>
          <div style={{ fontFamily:"'DM Mono',monospace", fontSize:14, color: C.cyan, fontWeight:600 }}>{fmtTime(elapsed)}</div>
          <div style={{ fontSize:11, color: C.textDim, background: C.raised, padding:"3px 10px", borderRadius:12, border:`1px solid ${C.border}` }}>
            {totalDone}/{patients.length} discussed
          </div>
          <div style={{ fontSize:11, color: C.textDim, background: C.raised, padding:"3px 10px", borderRadius:12, border:`1px solid ${C.border}` }}>
            {ATTENDEES.filter(a => a.present).length} attendees
          </div>
          <button onClick={() => setShowAttendees(s => !s)} style={{ background: showAttendees ? C.raised : "transparent", border:`1px solid ${C.border}`, color: C.textDim, fontSize:11, padding:"3px 10px", borderRadius:12, cursor:"pointer" }}>
            {showAttendees ? "Hide" : "Show"} Attendees
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ display:"flex", flex:1, overflow:"hidden", height:"calc(100vh - 52px)" }}>

        {/* ── CASE LIST ── */}
        <div style={{ width:220, background: C.surface, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", flexShrink:0 }}>
          <div style={{ padding:"12px 14px 8px", borderBottom:`1px solid ${C.border}` }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade }}>CASE LIST · {patients.length} PATIENTS</div>
          </div>
          <div style={{ flex:1, overflowY:"auto" }}>
            {patients.map((p, i) => {
              const ss = statusStyle[p.status] || statusStyle.pending;
              const isActive = p.id === activeId;
              return (
                <div key={p.id} className="hover-row"
                  onClick={() => selectCase(p.id)}
                  style={{ padding:"10px 14px", borderBottom:`1px solid ${C.border}`, background: isActive ? ss.bg : "transparent", borderLeft: isActive ? `3px solid ${ss.border}` : "3px solid transparent", transition:"all 0.15s" }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <div style={{ width:6, height:6, borderRadius:"50%", background: ss.dot, flexShrink:0 }} />
                      <span style={{ fontSize:11, fontWeight:700, color: isActive ? C.text : C.textDim }}>{p.name}</span>
                    </div>
                    <StageBadge stage={p.stage} />
                  </div>
                  <div style={{ fontSize:10, color: C.textFade, marginLeft:12 }}>{p.age}y {p.sex} · {p.histology.split(" ")[0]}</div>
                  <div style={{ marginLeft:12, marginTop:3 }}>
                    <Tag colour={ss.dot}>{ss.label}</Tag>
                  </div>
                  {p.missingData.length > 0 && (
                    <div style={{ marginLeft:12, marginTop:4 }}>
                      <Tag colour={C.amber} bg="#1A150A">⚠ {p.missingData.length} GAPS</Tag>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── MAIN PANEL ── */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

          {/* Patient header */}
          <div style={{ background: C.surface, borderBottom:`1px solid ${C.border}`, padding:"12px 20px", flexShrink:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:16, flexWrap:"wrap" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:42, height:42, borderRadius:10, background:`linear-gradient(135deg,${C.blueDim},${C.blue}44)`, border:`1.5px solid ${C.blue}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:700 }}>{patient.name[0]}</div>
                <div>
                  <div style={{ fontWeight:700, fontSize:17 }}>{patient.name}</div>
                  <div style={{ fontSize:11, color: C.textDim }}>NHS {patient.nhs} · {patient.age}y {patient.sex} · Ref: {patient.referralDate}</div>
                </div>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                <StageBadge stage={patient.stage} />
                <Tag colour={C.text}>{patient.t} {patient.n} {patient.m}</Tag>
                <Tag colour={C.cyan}>{patient.histology}</Tag>
                <Tag colour={C.textDim}>PS {patient.ps}</Tag>
                <Tag colour={C.textDim}>FEV₁ {patient.fev1Pct}%</Tag>
                {patient.egfr !== "N/A" && patient.egfr !== "Pending" && <Tag colour={patient.egfr.includes("del") || patient.egfr === "L858R" ? C.green : C.textDim}>EGFR {patient.egfr}</Tag>}
                {patient.pdl1 !== "N/A" && patient.pdl1 !== "Pending" && <Tag colour={parseFloat(patient.pdl1) >= 50 ? C.green : parseFloat(patient.pdl1) >= 1 ? C.amber : C.textDim}>PD-L1 {patient.pdl1}</Tag>}
              </div>
              <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ fontSize:11, color: C.textDim }}>Case timer</div>
                <div style={{ fontFamily:"'DM Mono',monospace", fontSize:15, color: C.amber, fontWeight:600 }}>{fmtTime(caseTimer)}</div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ background: C.surface, borderBottom:`1px solid ${C.border}`, padding:"0 20px", display:"flex", gap:0, flexShrink:0 }}>
            {[["treatment","Treatment Plan"],["staging","Staging & Imaging"],["gaps","Data Gaps " + (patient.missingData.length > 0 ? `(${patient.missingData.length})` : "")],["minutes","MDT Minutes"]].map(([key, label]) => (
              <button key={key} className="tab-btn"
                onClick={() => setTab(key)}
                style={{ background:"transparent", color: tab===key ? C.cyan : C.textDim, padding:"10px 16px", fontSize:12, fontWeight: tab===key ? 600 : 400, borderBottom: tab===key ? `2px solid ${C.cyan}` : "2px solid transparent", letterSpacing:"0.02em" }}>
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ flex:1, overflowY:"auto", padding:20 }}>

            {/* ── TREATMENT TAB ── */}
            {tab === "treatment" && (
              <div className="fade-up">
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade }}>AI TREATMENT RECOMMENDATIONS · NICE NG122 + ESMO 2023</div>
                  <div style={{ flex:1, height:1, background: C.border }} />
                  <Tag colour={C.textDim}>{patient.smoking}</Tag>
                </div>

                {recs.length === 0 && (
                  <div style={{ color: C.textFade, textAlign:"center", paddingTop:60 }}>No recommendations could be generated — please check patient flags.</div>
                )}

                <div style={{ display:"grid", gap:10 }}>
                  {recs.map((rec, i) => {
                    const ps = priorityStyle[rec.priority];
                    const expanded = expandedRec === i;
                    return (
                      <div key={i} className="rec-card"
                        onClick={() => setExpandedRec(expanded ? null : i)}
                        style={{ background: C.raised, border:`1px solid ${expanded ? ps.border : C.border}`, borderRadius:8, overflow:"hidden", animationDelay:`${i*60}ms` }}>
                        <div style={{ display:"flex", alignItems:"stretch" }}>
                          <div style={{ width:3, background: ps.border, flexShrink:0 }} />
                          <div style={{ flex:1, padding:"12px 14px" }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6, flexWrap:"wrap" }}>
                              <span style={{ fontSize:11, fontWeight:700, color: ps.text, background: ps.badge + "66", padding:"2px 8px", borderRadius:10, border:`1px solid ${ps.border}44` }}>{ps.icon} {ps.label}</span>
                              <span style={{ fontFamily:"'DM Mono',monospace", fontSize:10, color: C.textFade, background: C.surface, padding:"1px 6px", borderRadius:3 }}>{rec.evidence}</span>
                              <span style={{ marginLeft:"auto", fontSize:10, color: C.textFade }}>{expanded ? "▲ collapse" : "▼ details"}</span>
                            </div>
                            <div style={{ fontWeight:600, fontSize:14, color: C.text, marginBottom: expanded ? 8 : 0 }}>{rec.icon} {rec.label}</div>
                            {expanded && (
                              <div style={{ fontSize:12, color:"#94A3B8", lineHeight:1.75, borderTop:`1px solid ${C.border}`, marginTop:8, paddingTop:8 }}>
                                {rec.detail}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Outcome capture */}
                <div style={{ marginTop:24, padding:16, background: C.raised, borderRadius:8, border:`1px solid ${C.border}` }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:10 }}>MDT OUTCOME DECISION</div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:10 }}>
                    {OUTCOMES.map(o => (
                      <button key={o} onClick={() => markOutcome(patient.id, o)}
                        style={{ fontSize:11, padding:"5px 12px", borderRadius:16, border:`1px solid ${outcomes[patient.id] === o ? C.blue : C.border}`, background: outcomes[patient.id] === o ? C.blueDim+"44" : "transparent", color: outcomes[patient.id] === o ? C.cyan : C.textDim, cursor:"pointer", transition:"all 0.15s" }}>
                        {outcomes[patient.id] === o ? "✓ " : ""}{o}
                      </button>
                    ))}
                  </div>
                  {outcomes[patient.id] && (
                    <div style={{ fontSize:12, color: C.green }}>✓ Outcome recorded: <strong>{outcomes[patient.id]}</strong> · {new Date().toLocaleTimeString("en-GB")}</div>
                  )}
                </div>
              </div>
            )}

            {/* ── STAGING TAB ── */}
            {tab === "staging" && (
              <div className="fade-up">
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
                  <div style={{ background: C.raised, borderRadius:8, border:`1px solid ${C.border}`, padding:16 }}>
                    <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:12 }}>STAGING SUMMARY</div>
                    {[
                      ["Histology", patient.histology],
                      ["Grade", patient.grade],
                      ["Stage", patient.stage],
                      ["T / N / M", `${patient.t} / ${patient.n} / ${patient.m}`],
                      ["EGFR", patient.egfr],
                      ["ALK", patient.alk],
                      ["PD-L1", patient.pdl1],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:`1px solid ${C.border}` }}>
                        <span style={{ fontSize:11, color: C.textDim }}>{k}</span>
                        <span style={{ fontSize:11, fontWeight:600, fontFamily:"'DM Mono',monospace", color: C.text }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: C.raised, borderRadius:8, border:`1px solid ${C.border}`, padding:16 }}>
                    <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:12 }}>PERFORMANCE & FUNCTION</div>
                    {[
                      ["Performance Status (ECOG)", `PS ${patient.ps}`],
                      ["FEV₁", `${patient.fev1Pct}% (${patient.fev1L}L)`],
                      ["DLCO", `${patient.dlco}%`],
                      ["Smoking history", patient.smoking],
                      ["Surgical candidate", patient.ps <= 1 && patient.fev1Pct >= 40 ? "Yes" : "Borderline/No"],
                      ["Curative intent", patient.flags.curative_intent_candidate ? "Yes" : "No"],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:`1px solid ${C.border}` }}>
                        <span style={{ fontSize:11, color: C.textDim }}>{k}</span>
                        <span style={{ fontSize:11, fontWeight:600, fontFamily:"'DM Mono',monospace", color: v === "Yes" ? C.green : v === "No" ? C.red : C.text }}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ background: C.raised, borderRadius:8, border:`1px solid ${C.border}`, padding:16 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:12 }}>INVESTIGATIONS</div>
                  {patient.imaging.map((img, i) => (
                    <div key={i} style={{ display:"flex", alignItems:"flex-start", gap:12, padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                      <div style={{ width:8, height:8, borderRadius:"50%", background: img.status === "done" ? C.green : C.amber, marginTop:4, flexShrink:0 }} />
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:2 }}>
                          <span style={{ fontWeight:600, fontSize:12 }}>{img.type}</span>
                          <span style={{ fontSize:10, color: C.textDim, fontFamily:"'DM Mono',monospace" }}>{img.date}</span>
                          <Tag colour={img.status === "done" ? C.green : C.amber} bg={img.status === "done" ? "#0A1A12" : "#1A150A"}>
                            {img.status === "done" ? "DONE" : "MISSING"}
                          </Tag>
                        </div>
                        <div style={{ fontSize:11, color: C.textDim, lineHeight:1.5 }}>{img.result}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── GAPS TAB ── */}
            {tab === "gaps" && (
              <div className="fade-up">
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:14 }}>MISSING DATA BEFORE TREATMENT DECISION</div>
                {patient.missingData.length === 0 ? (
                  <div style={{ background: C.raised, border:`1px solid #1A3A28`, borderRadius:8, padding:16, color: C.green, fontSize:13 }}>
                    ✓ All required investigations complete. Treatment decision can proceed.
                  </div>
                ) : patient.missingData.map((gap, i) => (
                  <div key={i} style={{ background: "#1A150A", border:`1px solid #3A2A0A`, borderRadius:8, padding:14, marginBottom:10, display:"flex", gap:12 }}>
                    <span style={{ color: C.amber, fontSize:18 }}>⚠</span>
                    <div>
                      <div style={{ fontWeight:600, color: C.text, marginBottom:3 }}>{gap}</div>
                      <div style={{ fontSize:11, color: C.textDim }}>Treatment decision should be deferred until this information is available or risk explicitly acknowledged by MDT chair.</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── MINUTES TAB ── */}
            {tab === "minutes" && (
              <div className="fade-up">
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:14 }}>MDT MINUTES — {patient.name}</div>
                <textarea
                  placeholder="Type MDT discussion notes here... (e.g. Surgeon feels patient is borderline operable; oncologist recommends curative CRT first, reassess for consolidation durvalumab...)"
                  value={minutes[patient.id] || ""}
                  onChange={e => setMinutes(m => ({ ...m, [patient.id]: e.target.value }))}
                  style={{ width:"100%", minHeight:200, background: C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:14, color: C.text, resize:"vertical", outline:"none", lineHeight:1.7, fontSize:12 }}
                />
                {outcomes[patient.id] && (
                  <div style={{ marginTop:12, padding:12, background:"#0A1A12", border:`1px solid #1A3A28`, borderRadius:6, fontSize:12, color: C.green }}>
                    <strong>Recorded outcome:</strong> {outcomes[patient.id]} · {patient.name} · {new Date().toLocaleDateString("en-GB")}
                  </div>
                )}
                {minutes[patient.id] && (
                  <div style={{ marginTop:8, fontSize:11, color: C.textFade }}>Auto-save enabled · {minutes[patient.id].length} characters</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL — Attendees ── */}
        {showAttendees && (
          <div style={{ width:240, background: C.surface, borderLeft:`1px solid ${C.border}`, display:"flex", flexDirection:"column", flexShrink:0 }}>
            <div style={{ padding:"12px 14px 8px", borderBottom:`1px solid ${C.border}` }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade }}>ATTENDEES · {ATTENDEES.filter(a => a.present).length} PRESENT</div>
            </div>
            <div style={{ flex:1, overflowY:"auto", padding:8 }}>
              {ATTENDEES.map(a => <AttendeeChip key={a.id} a={a} />)}
            </div>
            <div style={{ borderTop:`1px solid ${C.border}`, padding:"10px 14px" }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: C.textFade, marginBottom:8 }}>MEETING PROGRESS</div>
              <div style={{ background: C.raised, borderRadius:4, height:4, overflow:"hidden", marginBottom:6 }}>
                <div style={{ height:"100%", background:`linear-gradient(90deg,${C.blue},${C.cyan})`, width:`${(totalDone/patients.length)*100}%`, transition:"width 0.5s" }} />
              </div>
              <div style={{ fontSize:11, color: C.textDim }}>{totalDone} of {patients.length} cases discussed</div>
              <div style={{ fontSize:11, color: C.textDim, marginTop:4 }}>Total elapsed: <span style={{ fontFamily:"'DM Mono',monospace", color: C.text }}>{fmtTime(elapsed)}</span></div>
            </div>
            <div style={{ borderTop:`1px solid ${C.border}`, padding:"10px 14px" }}>
              <div style={{ fontSize:9, color: C.textFade, lineHeight:1.7 }}>AI recommendations based on NICE NG122 · ESMO 2023 · KEYNOTE/PACIFIC/ADAURA/FLAURA/ALEX trials. Clinical judgement takes precedence.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
